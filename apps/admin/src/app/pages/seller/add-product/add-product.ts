import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { SellerSidebarComponent } from '../Components/seller-sidebar/seller-sidebar';
interface Category {
  _id: string;
  name: string;
}

@Component({
  selector: 'app-add-product',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, HttpClientModule, RouterModule,SellerSidebarComponent],
  templateUrl: './add-product.html',
  styleUrls: ['./add-product.css']
})
export class AddProductComponent implements OnInit {
  addProductForm!: FormGroup;
  currentStep: number = 1;
  maxImages: number = 8;
  imagePreviews: any[] = [];
  categories: Category[] = [];
  sellerId: string | null = null;

  // خريطة الألوان
  colorNames: { [key: string]: string } = {
    "#ffffff": "White",
    "#000000": "Black",
    "#ff0000": "Red",
    "#00ff00": "Green",
    "#0000ff": "Blue",
    "#ffff00": "Yellow",
    "#ffa500": "Orange",
    "#800080": "Purple"
    // يمكن إضافة ألوان أخرى هنا
  };

  constructor(private fb: FormBuilder, private http: HttpClient) {}

  ngOnInit(): void {
    const token = this.getCookie('accessToken');
    if (!token) {
      alert('Access token not found');
      return;
    }

    // فك التوكن مرة واحدة
    try {
const payloadBase64 = token.split('.')[1];
const payloadJson = atob(payloadBase64);
const payload = JSON.parse(payloadJson);

// بدل payload.sellerId استخدم payload.id
this.sellerId = payload.id;

    } catch (error) {
      console.error('Failed to decode token', error);
    }

    this.addProductForm = this.fb.group({
      name: ['', Validators.required],
      brand: ['', Validators.required],
      category: ['', Validators.required],
      price: [0, [Validators.required, Validators.min(0)]],
      discount: [0, [Validators.min(0), Validators.max(100)]],
      sku: [''],
      description: ['', Validators.required],
      stock: this.fb.array([this.createStock()]),
      images: [[], Validators.required]
    });

    this.getCategories();
  }

  getCookie(name: string): string | null {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? match[2] : null;
  }

  getCategories() {
    const token = this.getCookie('accessToken');
    if (!token) {
      console.error('No access token found in cookies');
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    this.http.get<{ categories: Category[] }>('http://localhost:5000/api/get-all-category', { headers })
      .subscribe({
        next: (res) => this.categories = res.categories,
        error: (err) => console.error('Error fetching categories', err)
      });
  }

  createStock(): FormGroup {
    return this.fb.group({
      color: ['#000000', Validators.required],
      colorName: ['Black', Validators.required],
      sizes: this.fb.array([this.createSize()])
    });
  }

  createSize(): FormGroup {
    return this.fb.group({
      size: ['', Validators.required],
      quantity: [0, [Validators.required, Validators.min(0)]]
    });
  }

  get stock(): FormArray {
    return this.addProductForm.get('stock') as FormArray;
  }

  sizes(index: number): FormArray {
    return this.stock.at(index).get('sizes') as FormArray;
  }

  nextStep() { this.currentStep = Math.min(this.currentStep + 1, 3); }
  prevStep() { this.currentStep = Math.max(this.currentStep - 1, 1); }

  onImageSelected(event: any) {
    const files = Array.from(event.target.files);
    if (files.length + this.imagePreviews.length > this.maxImages) {
      alert(`Maximum ${this.maxImages} images allowed`);
      return;
    }
    files.forEach((file: any) => {
      const reader = new FileReader();
      reader.onload = (e: any) => this.imagePreviews.push(e.target.result);
      reader.readAsDataURL(file);
    });
    const currentImages = this.addProductForm.get('images')?.value || [];
    this.addProductForm.patchValue({ images: [...currentImages, ...files] });
  }

  removeImage(index: number) {
    this.imagePreviews.splice(index, 1);
    const images = this.addProductForm.get('images')?.value;
    images.splice(index, 1);
    this.addProductForm.patchValue({ images });
  }

  addStockField() { this.stock.push(this.createStock()); }
  removeStockField(index: number) { if (this.stock.length > 1) this.stock.removeAt(index); }
  addSizeField(stockIndex: number) { this.sizes(stockIndex).push(this.createSize()); }
  removeSizeField(stockIndex: number, sizeIndex: number) {
    if (this.sizes(stockIndex).length > 1) this.sizes(stockIndex).removeAt(sizeIndex);
  }

  updateColorName(stockIndex: number) {
    const colorControl = this.stock.at(stockIndex).get('color');
    const colorNameControl = this.stock.at(stockIndex).get('colorName');

    if (colorControl && colorNameControl) {
      const hex = colorControl.value.toLowerCase();
      const name = this.colorNames[hex] || hex;
      colorNameControl.setValue(name);
    }
  }

  submit() {
    if (!this.sellerId) {
      alert('Seller ID not found');
      return;
    }

    if (this.addProductForm.invalid) return;

    const f = this.addProductForm.value;
    const formData = new FormData();

    formData.append('sellerId', this.sellerId);
    formData.append('name', f.name);
    formData.append('category', f.category);
    formData.append('description', f.description);
    formData.append('price', f.price);
    formData.append('discount', f.discount);
    formData.append('brand', f.brand);
    formData.append('stock', JSON.stringify(f.stock));

    f.images.forEach((img: File) => formData.append('images', img));

    // إنشاء slug تلقائي
    const slug = f.name.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now();
    formData.append('slug', slug);

    // إضافة shopName
    formData.append('shopName', 'MyShop');

    const headers = { Authorization: `Bearer ${this.getCookie('accessToken')}` };

    this.http.post('http://localhost:5000/api/product-add', formData, { headers })
      .subscribe({
        next: () => alert('Product added successfully'),
        error: (err) => {
          console.error('Error adding product', err);
          alert('Error adding product');
        }
      });
  }
}
