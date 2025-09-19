import { Component, OnInit, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule, HttpHeaders } from '@angular/common/http';
import { RouterModule, Router } from '@angular/router';
import * as XLSX from 'xlsx';
import { ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SellerSidebarComponent } from '../Components/seller-sidebar/seller-sidebar';

interface Product {
  _id: string;
  name: string;
  brand: string;
  price: number;
  discount: number;
  category: any;
  stock: any;
  isActive: boolean;
  description?: string;
}

interface Category {
  _id: string;
  name: string;
}

@Component({
  selector: 'app-get-product',
  standalone: true,
  imports: [CommonModule, HttpClientModule, RouterModule, FormsModule, SellerSidebarComponent],
  templateUrl: './get-product.html',
  styleUrls: ['./get-product.css']
})
export class GetProductComponent implements OnInit {
  products: Product[] = [];
  categories: Category[] = [];   // ✅ Dynamic categories
  searchValue = '';
  category = '';
  loading = true;
  page = 1;
  parPage = 5;
  totalProducts = 0;
  totalPages = 0;

  constructor(
    private http: HttpClient,
    private router: Router,
    private cd: ChangeDetectorRef,
    private zone: NgZone
  ) {}

  ngOnInit(): void {
    this.getCategories();  
    this.getProducts();
  }

  getCookie(name: string): string | null {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : null;
  }

  getProducts() {
    const token = this.getCookie('accessToken');
    if (!token) {
      console.error('❌ No access token found');
      this.loading = false;
      return;
    }

    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    const url = `http://localhost:5000/api/products-get?page=${this.page}&parPage=${this.parPage}&searchValue=${this.searchValue}&category=${this.category}`;

    this.http.get<{ products: Product[]; totalProduct: number }>(url, { headers })
      .subscribe({
        next: (res) => {
          this.zone.run(() => {
            this.products = res.products;
            this.totalProducts = res.totalProduct;
            this.totalPages = Math.ceil(this.totalProducts / this.parPage);
            this.loading = false;
            this.cd.detectChanges();
          });
        },
        error: (err) => {
          console.error('⚠️ Error fetching products', err);
          this.loading = false;
        }
      });
  }

  getCategories() {
    const token = this.getCookie('accessToken');
    if (!token) {
      console.error('No access token found in cookies');
      return;
    }

    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);

    this.http.get<{ categories: Category[] }>('http://localhost:5000/api/get-all-category', { headers })
      .subscribe({
        next: (res) => {
          this.categories = res.categories;
        },
        error: (err) => console.error('Error fetching categories', err)
      });
  }

  nextPage() {
    if (this.page < this.totalPages) {
      this.page++;
      this.getProducts();
    }
  }

  prevPage() {
    if (this.page > 1) {
      this.page--;
      this.getProducts();
    }
  }

  editProduct(id: string) {
    this.router.navigate([`/update-product/${id}`]);
  }

  // ✅ فتح صفحة تفاصيل منتج واحد
  viewProduct(product: Product) {
    this.router.navigate([`seller-dashboard//view-product/${product._id}`]);
  }

  // ✅ Export Excel
  exportToExcel() {
    const worksheet = XLSX.utils.json_to_sheet(this.products);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Products");
    XLSX.writeFile(workbook, "products.xlsx");
  }

  // ✅ Print all products (filtered or all)
  printProducts() {
    const filtered = this.products.filter(p => p.isActive);
    const dataToPrint = filtered.length ? filtered : this.products;

    localStorage.setItem('printProducts', JSON.stringify(dataToPrint));
    window.open('/print-product', '_blank');
  }

  deactivateProduct(productId: string) {
    if (confirm("Are you sure you want to deactivate this product?")) {
      const token = this.getCookie('accessToken');
      if (!token) return;

      const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);

      this.http.put<any>("http://localhost:5000/api/product-update-deactive", { productId }, { headers })
        .subscribe({
          next: (res) => {
            console.log("✅ Product deactivated:", res);
            const product = this.products.find(p => p._id === productId);
            if (product) {
              product.isActive = false;
            }
          },
          error: (err) => {
            console.error("❌ Error deactivating product:", err);
          }
        });
    }
  }
}
