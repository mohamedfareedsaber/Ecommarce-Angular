import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule, HttpHeaders } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-view-product',
  standalone: true,
  imports: [CommonModule, HttpClientModule],
  templateUrl: './view-product.html',
  styleUrls: ['./view-product.css']
})
export class ViewProductComponent implements OnInit {
  product: any;
  loading = true; // ✅ لعرض لودينج في البداية

  constructor(
    private http: HttpClient,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.getProductById(id);
    } else {
      this.loading = false;
    }
  }

  getCookie(name: string): string | null {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : null;
  }

  getProductById(productId: string) {
    const token = this.getCookie('accessToken');
    if (!token) {
      console.error('❌ No access token found');
      this.loading = false;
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
          console.error('❌ Error fetching product:', err);
          this.loading = false;
        }
      });
  }

  printProduct() {
    window.print();
  }
}
