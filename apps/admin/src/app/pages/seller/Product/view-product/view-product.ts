import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule, HttpHeaders } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { Location } from '@angular/common';
import { SellerSidebarComponent } from '../../Components/seller-sidebar/seller-sidebar';
@Component({
  selector: 'app-view-product',
  standalone: true,
  imports: [CommonModule, HttpClientModule,SellerSidebarComponent],
  templateUrl: './view-product.html',
  styleUrls: ['./view-product.css']
})
export class ViewProductComponent implements OnInit {
  product: any = null;
  loading = true;
  errorMessage = '';
  activeImageIndex = 0;

  constructor(
    private http: HttpClient,
    private route: ActivatedRoute,
    private router: Router,
    private location: Location
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.getProductById(id);
    } else {
      this.loading = false;
      this.errorMessage = 'Product ID not provided';
    }
  }

  private getCookie(name: string): string | null {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : null;
  }

  getProductById(productId: string): void {
    this.loading = true;
    const token = this.getCookie('accessToken');
    
    if (!token) {
      this.errorMessage = 'Authentication required';
      this.loading = false;
      this.router.navigate(['/login']);
      return;
    }

    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);

    this.http.get<{ product: any }>(`http://localhost:5000/api/product-get/${productId}`, { headers })
      .subscribe({
        next: (res) => {
          this.product = res.product;
          this.loading = false;
        },
        error: (err) => {
          console.error('Error fetching product:', err);
          this.errorMessage = 'Failed to load product details';
          this.loading = false;
        }
      });
  }

  setActiveImage(index: number): void {
    this.activeImageIndex = index;
  }

  printProduct(): void {
    window.print();
  }

  goBack(): void {
    this.location.back();
  }

  editProduct(): void {
    this.router.navigate([`/seller-dashboard/update-product/${this.product._id}`]);
  }

  getTotalStock(): number {
    if (!this.product?.stock) return 0;
    return this.product.stock.reduce((total: number, item: any) => {
      return total + item.sizes.reduce((sum: number, size: any) => sum + size.quantity, 0);
    }, 0);
  }

  getStockByColor(color: any): number {
    return color.sizes.reduce((sum: number, size: any) => sum + size.quantity, 0);
  }

  handleImageError(event: any): void {
    event.target.src = 'assets/images/placeholder-product.png';
  }
}