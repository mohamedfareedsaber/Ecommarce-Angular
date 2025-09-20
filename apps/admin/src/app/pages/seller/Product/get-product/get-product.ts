import { Component, OnInit, NgZone, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule, HttpHeaders } from '@angular/common/http';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SellerSidebarComponent } from '../../Components/seller-sidebar/seller-sidebar';
import { ProductCardComponent } from '../../Components/product-card/product-card';
import { PaginationComponent } from '../../Components/pagination/pagination';
import { LoadingSpinnerComponent } from '../../Components/loading-spinner/loading-spinner';

interface Product {
  _id: string;
  name: string;
  brand: string;
  price: number;
  discount: number;
  category: string | { _id: string; name: string };
  stock: any[];
  isActive: boolean;
  description?: string;
  images?: string[];
  rating?: number;
  createdAt?: string;
}

interface Category {
  _id: string;
  name: string;
  slug: string;
}

interface ApiResponse {
  products: Product[];
  totalProduct: number;
  currentPage: number;
  totalPages: number;
}

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [
    CommonModule, 
    HttpClientModule, 
    RouterModule, 
    FormsModule, 
    SellerSidebarComponent,
    ProductCardComponent,
    PaginationComponent,
    LoadingSpinnerComponent
  ],
  templateUrl: './get-product.html',
  styleUrls: ['./get-product.css']
})
export class ProductListComponent implements OnInit {
  products: Product[] = [];
  categories: Category[] = [];
  searchValue = '';
  selectedCategory = '';
  sortBy = 'name';
  sortOrder: 'asc' | 'desc' = 'asc';
  loading = true;
  page = 1;
  itemsPerPage = 10;
  totalProducts = 0;
  totalPages = 0;
  errorMessage = '';
  viewMode: 'table' | 'grid' = 'table';

  constructor(
    public router: Router, // Changed from private to public for template access
    private http: HttpClient,
    private route: ActivatedRoute,
    private cd: ChangeDetectorRef,
    private zone: NgZone
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['page']) this.page = +params['page'];
      if (params['search']) this.searchValue = params['search'];
      if (params['category']) this.selectedCategory = params['category'];
      if (params['sortBy']) this.sortBy = params['sortBy'];
      if (params['sortOrder']) this.sortOrder = params['sortOrder'];
      
      this.getCategories();
      this.getProducts();
    });
  }

  private getCookie(name: string): string | null {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : null;
  }

  getProducts(): void {
    this.loading = true;
    this.errorMessage = '';
    
    const token = this.getCookie('accessToken');
    if (!token) {
      this.errorMessage = 'Authentication required. Please login again.';
      this.loading = false;
      this.router.navigate(['/login']);
      return;
    }

    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    
    const params = new URLSearchParams();
    params.set('page', this.page.toString());
    params.set('limit', this.itemsPerPage.toString());
    if (this.searchValue) params.set('search', this.searchValue);
    if (this.selectedCategory) params.set('category', this.selectedCategory);
    params.set('sortBy', this.sortBy);
    params.set('sortOrder', this.sortOrder);

    const url = `http://localhost:5000/api/products-get?${params.toString()}`;

    this.http.get<ApiResponse>(url, { headers })
      .subscribe({
        next: (res) => {
          this.zone.run(() => {
            this.products = res.products;
            this.totalProducts = res.totalProduct;
            this.totalPages = Math.ceil(this.totalProducts / this.itemsPerPage);
            this.loading = false;
            this.cd.detectChanges();
            this.updateUrl();
          });
        },
        error: (err) => {
          console.error('Error fetching products', err);
          this.errorMessage = 'Failed to load products. Please try again.';
          this.loading = false;
        }
      });
  }

  getCategories(): void {
    const token = this.getCookie('accessToken');
    if (!token) return;

    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);

    this.http.get<{ categories: Category[] }>('http://localhost:5000/api/get-all-category', { headers })
      .subscribe({
        next: (res) => {
          this.categories = res.categories;
        },
        error: (err) => console.error('Error fetching categories', err)
      });
  }

  onSearchChange(): void {
    this.page = 1;
    this.getProducts();
  }

  onCategoryChange(): void {
    this.page = 1;
    this.getProducts();
  }

  onSortChange(field: string): void {
    if (this.sortBy === field) {
      this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = field;
      this.sortOrder = 'asc';
    }
    this.getProducts();
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.page = page;
      this.getProducts();
    }
  }

  viewProduct(product: Product): void {
    this.router.navigate([`/seller-dashboard/view-product/${product._id}`]);
  }

  editProduct(product: Product): void {
    this.router.navigate([`/seller-dashboard/update-product/${product._id}`]);
  }

  toggleProductStatus(product: Product): void {
    const token = this.getCookie('accessToken');
    if (!token) return;

    const confirmMessage = product.isActive 
      ? 'Are you sure you want to deactivate this product?'
      : 'Are you sure you want to activate this product?';

    if (!confirm(confirmMessage)) return;

    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    const endpoint = product.isActive 
      ? 'http://localhost:5000/api/product-update-deactive'
      : 'http://localhost:5000/api/product-activate';

    this.http.put<any>(endpoint, { productId: product._id }, { headers })
      .subscribe({
        next: (res) => {
          product.isActive = !product.isActive;
          this.cd.detectChanges();
        },
        error: (err) => {
          console.error('Error updating product status:', err);
          alert('Failed to update product status');
        }
      });
  }

  exportToExcel(): void {
    import('xlsx').then(XLSX => {
      const worksheet = XLSX.utils.json_to_sheet(this.products.map(p => ({
        Name: p.name,
        Brand: p.brand,
        Price: p.price,
        Discount: `${p.discount}%`,
        Category: typeof p.category === 'object' ? p.category.name : p.category,
        Status: p.isActive ? 'Active' : 'Inactive',
        Stock: this.getTotalStock(p)
      })));
      
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Products');
      XLSX.writeFile(workbook, `products_export_${new Date().toISOString().split('T')[0]}.xlsx`);
    });
  }

  printProducts(): void {
    localStorage.setItem('printProducts', JSON.stringify(this.products));
    window.open('/print-products', '_blank');
  }

  private updateUrl(): void {
    const queryParams: any = {};
    if (this.page > 1) queryParams.page = this.page;
    if (this.searchValue) queryParams.search = this.searchValue;
    if (this.selectedCategory) queryParams.category = this.selectedCategory;
    if (this.sortBy !== 'name') queryParams.sortBy = this.sortBy;
    if (this.sortOrder !== 'asc') queryParams.sortOrder = this.sortOrder;

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge'
    });
  }

  getCategoryName(category: any): string {
    return typeof category === 'object' ? category.name : category;
  }

  getTotalStock(product: Product): number {
    return product.stock.reduce((total: number, item: any) => {
      return total + item.sizes.reduce((sum: number, size: any) => sum + size.quantity, 0);
    }, 0);
  }

  handleImageError(event: any): void {
    event.target.src = 'assets/images/placeholder-product.png';
  }

  toggleViewMode(): void {
    this.viewMode = this.viewMode === 'table' ? 'grid' : 'table';
  }

  // Helper method to get active products count for template
  getActiveProductsCount(): number {
    return this.products.filter((p: Product) => p.isActive).length;
  }
}