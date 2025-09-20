import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HttpClient, HttpClientModule, HttpErrorResponse } from '@angular/common/http';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import { SellerSidebarComponent } from '../../Components/seller-sidebar/seller-sidebar';

interface Category {
  _id: string;
  name: string;
}

interface Size {
  size: string;
  quantity: number;
}

interface StockVariant {
  color: string;
  colorName: string;
  sizes: Size[];
}

interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  discount: number;
  brand: string;
  category: string;
  stock: StockVariant[];
  images: string[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  sku?: string;
}

interface ApiResponse<T> {
  product: T;
  message?: string;
}

@Component({
  selector: 'app-product-update',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    HttpClientModule,
    RouterModule,
    SellerSidebarComponent
  ],
  templateUrl: './edite-product.html',
  styleUrls: ['./edite-product.css']
})
export class ProductUpdateComponent implements OnInit, OnDestroy {
  updateProductForm!: FormGroup;
  
  productId: string = '';
  product!: Product;
  categories: Category[] = [];
  loading: boolean = false;
  saving: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';
  maxImages: number = 8;
  imagePreviews: string[] = [];
  removedImages: string[] = [];
  newImages: File[] = [];
  currentStep: number = 1;
  totalSteps: number = 3;

  private destroy$ = new Subject<void>();

  colorNames: { [key: string]: string } = {
    "#ffffff": "White", "#000000": "Black", "#ff0000": "Red",
    "#00ff00": "Green", "#0000ff": "Blue", "#ffff00": "Yellow",
    "#ffa500": "Orange", "#800080": "Purple", "#ffc0cb": "Pink",
    "#a52a2a": "Brown", "#808080": "Gray", "#008000": "Green",
    "#000080": "Navy", "#ff00ff": "Magenta", "#00ffff": "Cyan"
  };

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.productId = this.route.snapshot.paramMap.get('id') || '';
    
    if (!this.productId) {
      this.errorMessage = 'Product ID is required';
      return;
    }

    this.initializeForm();
    this.setupFormListeners();
    this.getCategories();
    this.getProductDetails();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  initializeForm(): void {
    this.updateProductForm = this.fb.group({
      name: ['', [
        Validators.required, 
        Validators.minLength(3),
        Validators.maxLength(100),
        this.noSpecialCharactersValidator()
      ]],
      description: ['', [
        Validators.required,
        Validators.minLength(10),
        Validators.maxLength(1000)
      ]],
      price: [0, [
        Validators.required, 
        Validators.min(0.01),
        Validators.max(10000),
        this.priceValidator()
      ]],
      discount: [0, [
        Validators.min(0), 
        Validators.max(99),
        this.discountValidator()
      ]],
      brand: ['', [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(50),
        this.noSpecialCharactersValidator()
      ]],
      category: ['', Validators.required],
      sku: ['', [
        Validators.maxLength(20),
        this.skuValidator()
      ]],
      stock: this.fb.array([], [this.stockArrayValidator()]),
      removedImages: [[]]
    });
  }

  setupFormListeners(): void {
    // Debounced auto-save for description
    this.updateProductForm.get('description')?.valueChanges
      .pipe(
        debounceTime(1000),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        this.autoSaveDraft();
      });

    // Real-time validation for price
    this.updateProductForm.get('price')?.valueChanges
      .pipe(
        debounceTime(300),
        takeUntil(this.destroy$)
      )
      .subscribe(value => {
        this.validatePrice(value);
      });
  }

  // Custom Validators
  noSpecialCharactersValidator() {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;
      
      const regex = /^[a-zA-Z0-9\s\-\.\,]*$/;
      return regex.test(value) ? null : { specialCharacters: true };
    };
  }

  priceValidator() {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (value === null || value === '') return null;
      
      const numValue = parseFloat(value);
      if (isNaN(numValue)) return { invalidPrice: true };
      if (numValue < 0.01) return { minPrice: true };
      if (numValue > 10000) return { maxPrice: true };
      
      return null;
    };
  }

  discountValidator() {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (value === null || value === '') return null;
      
      const numValue = parseInt(value);
      if (isNaN(numValue)) return { invalidDiscount: true };
      if (numValue < 0) return { minDiscount: true };
      if (numValue > 99) return { maxDiscount: true };
      
      return null;
    };
  }

  skuValidator() {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;
      
      const regex = /^[A-Z0-9\-]*$/;
      return regex.test(value) ? null : { invalidSku: true };
    };
  }

  stockArrayValidator() {
    return (control: AbstractControl): ValidationErrors | null => {
      const stockArray = control as FormArray;
      if (stockArray.length === 0) {
        return { noVariants: true };
      }

      for (let i = 0; i < stockArray.length; i++) {
        const variant = stockArray.at(i) as FormGroup;
        const sizes = variant.get('sizes') as FormArray;
        
        if (sizes.length === 0) {
          return { noSizes: true };
        }

        for (let j = 0; j < sizes.length; j++) {
          const sizeGroup = sizes.at(j) as FormGroup;
          if (sizeGroup.invalid) {
            return { invalidSizes: true };
          }
        }
      }

      return null;
    };
  }

  get stock(): FormArray {
    return this.updateProductForm.get('stock') as FormArray;
  }

  sizes(stockIndex: number): FormArray {
    return this.stock.at(stockIndex).get('sizes') as FormArray;
  }

  createStock(color: string = '#000000', colorName: string = 'Black', sizes: Size[] = []): FormGroup {
    const sizeFormArray = this.fb.array(
      sizes.map(size => this.createSize(size.size, size.quantity))
    );

    if (sizes.length === 0) {
      sizeFormArray.push(this.createSize());
    }

    return this.fb.group({
      color: [color, [Validators.required, this.colorValidator()]],
      colorName: [colorName, [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(20),
        this.noSpecialCharactersValidator()
      ]],
      sizes: sizeFormArray
    });
  }

  colorValidator() {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;
      
      const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
      return hexRegex.test(value) ? null : { invalidColor: true };
    };
  }

  createSize(size: string = '', quantity: number = 0): FormGroup {
    return this.fb.group({
      size: [size, [
        Validators.required,
        Validators.minLength(1),
        Validators.maxLength(10),
        this.sizeValidator()
      ]],
      quantity: [quantity, [
        Validators.required,
        Validators.min(0),
        Validators.max(1000),
        this.quantityValidator()
      ]]
    });
  }

  sizeValidator() {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;
      
      const regex = /^[a-zA-Z0-9]*$/;
      return regex.test(value) ? null : { invalidSize: true };
    };
  }

  quantityValidator() {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (value === null || value === '') return null;
      
      const numValue = parseInt(value);
      if (isNaN(numValue)) return { invalidQuantity: true };
      if (numValue < 0) return { minQuantity: true };
      if (numValue > 1000) return { maxQuantity: true };
      
      return null;
    };
  }

  // Navigation Methods
  nextStep(): void {
    if (this.currentStep < this.totalSteps) {
      this.currentStep++;
    }
  }

  prevStep(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
    }
  }

  goToStep(step: number): void {
    if (step >= 1 && step <= this.totalSteps) {
      this.currentStep = step;
    }
  }

  isStepValid(step: number): boolean {
    switch (step) {
      case 1:
        return this.isStep1Valid();
      case 2:
        return this.isStep2Valid();
      case 3:
        return this.isStep3Valid();
      default:
        return false;
    }
  }

  isStep1Valid(): boolean {
    const controls = ['name', 'brand', 'category', 'price'];
    return controls.every(control => 
      this.updateProductForm.get(control)?.valid
    );
  }

  isStep2Valid(): boolean {
    return this.stock.valid && this.stock.length > 0;
  }

  isStep3Valid(): boolean {
    return !!this.updateProductForm.get('description')?.valid && 
           this.imagePreviews.length > 0;
  }

  // Data Methods
  getProductDetails(): void {
    this.loading = true;
    this.errorMessage = '';

    const token = this.getCookie('accessToken');
    const headers = { Authorization: `Bearer ${token}` };

    this.http.get<ApiResponse<Product>>(`http://localhost:5000/api/product-get/${this.productId}`, { headers })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.product = response.product;
          this.populateForm(this.product);
          this.loading = false;
        },
        error: (error: HttpErrorResponse) => {
          console.error('Error fetching product:', error);
          this.errorMessage = error.error?.error || 'Failed to load product details';
          this.loading = false;
        }
      });
  }

  populateForm(product: Product): void {
    this.updateProductForm.patchValue({
      name: product.name || '',
      description: product.description || '',
      price: product.price || 0,
      discount: product.discount || 0,
      brand: product.brand || '',
      category: product.category || '',
      sku: product.sku || ''
    });

    // Clear existing stock array
    while (this.stock.length) {
      this.stock.removeAt(0);
    }

    // Populate stock variants
    if (product.stock && Array.isArray(product.stock)) {
      product.stock.forEach(variant => {
        const safeVariant = {
          color: variant.color || '#000000',
          colorName: variant.colorName || 'Black',
          sizes: variant.sizes && Array.isArray(variant.sizes) 
            ? variant.sizes.map(size => ({
                size: size.size || '',
                quantity: size.quantity || 0
              }))
            : []
        };
        this.stock.push(this.createStock(safeVariant.color, safeVariant.colorName, safeVariant.sizes));
      });
    } else {
      this.stock.push(this.createStock());
    }

    // Set image previews
    this.imagePreviews = product.images && Array.isArray(product.images) 
      ? [...product.images] 
      : [];
  }

  getCategories(): void {
    const token = this.getCookie('accessToken');
    const headers = { Authorization: `Bearer ${token}` };

    this.http.get<{ categories: Category[] }>('http://localhost:5000/api/get-all-category', { headers })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => this.categories = res.categories || [],
        error: (err) => console.error('Error fetching categories', err)
      });
  }

  // Image Methods
  onImageSelected(event: any): void {
    const files = Array.from(event.target.files) as File[];
    
    if (files.length + this.imagePreviews.length > this.maxImages) {
      this.errorMessage = `Maximum ${this.maxImages} images allowed`;
      return;
    }

    files.forEach((file: File) => {
      if (!this.isValidImageFile(file)) {
        this.errorMessage = 'Please select valid image files (JPG, PNG, GIF, WEBP)';
        return;
      }

      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        this.errorMessage = 'Image size must be less than 5MB';
        return;
      }

      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.imagePreviews.push(e.target.result);
        this.newImages.push(file);
        this.errorMessage = '';
      };
      reader.readAsDataURL(file);
    });

    event.target.value = ''; // Reset file input
  }

  isValidImageFile(file: File): boolean {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    return allowedTypes.includes(file.type);
  }

  removeImage(index: number): void {
    const removedImage = this.imagePreviews[index];
    
    if (removedImage.startsWith('http')) {
      this.removedImages.push(removedImage);
    }
    
    this.imagePreviews.splice(index, 1);
    
    if (this.product?.images && index >= this.product.images.length) {
      this.newImages.splice(index - this.product.images.length, 1);
    }
  }

  // Stock Management Methods
  addStockField(): void {
    if (this.stock.length < 10) { // Limit to 10 variants
      this.stock.push(this.createStock());
    } else {
      this.errorMessage = 'Maximum 10 color variants allowed';
    }
  }

  removeStockField(index: number): void {
    if (this.stock.length > 1) {
      this.stock.removeAt(index);
    }
  }

  addSizeField(stockIndex: number): void {
    const sizesArray = this.sizes(stockIndex);
    if (sizesArray.length < 20) { // Limit to 20 sizes per variant
      sizesArray.push(this.createSize());
    } else {
      this.errorMessage = 'Maximum 20 sizes per color variant allowed';
    }
  }

  removeSizeField(stockIndex: number, sizeIndex: number): void {
    const sizesArray = this.sizes(stockIndex);
    if (sizesArray.length > 1) {
      sizesArray.removeAt(sizeIndex);
    }
  }

  updateColorName(stockIndex: number): void {
    const colorControl = this.stock.at(stockIndex).get('color');
    const colorNameControl = this.stock.at(stockIndex).get('colorName');

    if (colorControl && colorNameControl) {
      const hex = colorControl.value?.toLowerCase();
      if (hex && this.colorNames[hex]) {
        colorNameControl.setValue(this.colorNames[hex]);
      }
    }
  }

  getTotalStock(): number {
    let total = 0;
    this.stock.controls.forEach(variant => {
      const sizes = variant.get('sizes') as FormArray;
      sizes.controls.forEach(size => {
        total += parseInt(size.get('quantity')?.value) || 0;
      });
    });
    return total;
  }

  // Validation Methods
  validatePrice(value: any): void {
    const priceControl = this.updateProductForm.get('price');
    if (!priceControl) return;

    const numValue = parseFloat(value);
    if (isNaN(numValue)) {
      priceControl.setValue(0.01, { emitEvent: false });
    } else if (numValue < 0.01) {
      priceControl.setValue(0.01, { emitEvent: false });
    } else if (numValue > 10000) {
      priceControl.setValue(10000, { emitEvent: false });
    }
  }

  formatPrice(): void {
    const priceControl = this.updateProductForm.get('price');
    if (priceControl && priceControl.value) {
      const value = parseFloat(priceControl.value).toFixed(2);
      priceControl.setValue(value, { emitEvent: false });
    }
  }

  autoSaveDraft(): void {
    // Implement auto-save functionality here
    console.log('Auto-saving draft...');
  }

  // Utility Methods
  getCookie(name: string): string | null {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? match[2] : null;
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      } else if (control instanceof FormArray) {
        control.controls.forEach(arrayControl => {
          if (arrayControl instanceof FormGroup) {
            this.markFormGroupTouched(arrayControl);
          }
        });
      }
    });
  }

  // Submit Method
  submit(): void {
    if (this.updateProductForm.invalid) {
      this.markFormGroupTouched(this.updateProductForm);
      this.errorMessage = 'Please fix all validation errors before submitting';
      return;
    }

    if (this.imagePreviews.length === 0) {
      this.errorMessage = 'At least one image is required';
      return;
    }

    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';

    const formValue = this.updateProductForm.value;
    const formData = new FormData();

    formData.append('productId', this.productId);
    formData.append('name', formValue.name.trim());
    formData.append('description', formValue.description.trim());
    formData.append('price', formValue.price.toString());
    formData.append('discount', formValue.discount.toString());
    formData.append('brand', formValue.brand.trim());
    formData.append('category', formValue.category);
    formData.append('sku', formValue.sku?.trim() || '');
    formData.append('stock', JSON.stringify(formValue.stock));
    formData.append('removedImages', JSON.stringify(this.removedImages));

    this.newImages.forEach((file: File) => {
      formData.append('newImages', file);
    });

    const token = this.getCookie('accessToken');
    const headers = { Authorization: `Bearer ${token}` };

    this.http.put('http://localhost:5000/api/product-update', formData, { headers })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          this.saving = false;
          this.successMessage = response.message || 'Product updated successfully!';
          
          setTimeout(() => {
            this.router.navigate(['/seller-dashboard/products']);
          }, 2000);
        },
        error: (error: HttpErrorResponse) => {
          console.error('Error updating product:', error);
          this.errorMessage = error.error?.error || 'Failed to update product';
          this.saving = false;
        }
      });
  }

  cancel(): void {
    if (confirm('Are you sure you want to cancel? All unsaved changes will be lost.')) {
      this.router.navigate(['/seller-dashboard/products']);
    }
  }

  // Helper methods for template
  getCategoryName(categoryId: string): string {
    const category = this.categories.find(cat => cat._id === categoryId);
    return category ? category.name : 'Unknown Category';
  }

  clearError(): void {
    this.errorMessage = '';
  }

  clearSuccess(): void {
    this.successMessage = '';
  }
}