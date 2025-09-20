import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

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
}

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './product-card.html',
  styleUrls: ['./product-card.css']
})
export class ProductCardComponent {
  @Input() product!: Product;
  @Input() viewMode: 'grid' | 'list' = 'grid';

  constructor(private router: Router) {}

  getCategoryName(category: any): string {
    return typeof category === 'object' ? category.name : category;
  }

  getTotalStock(product: Product): number {
    return product.stock.reduce((total: number, item: any) => {
      return total + item.sizes.reduce((sum: number, size: any) => sum + size.quantity, 0);
    }, 0);
  }

  viewProduct(): void {
    this.router.navigate([`/seller-dashboard/view-product/${this.product._id}`]);
  }

  editProduct(): void {
    this.router.navigate([`/seller-dashboard/update-product/${this.product._id}`]);
  }

  handleImageError(event: any): void {
    event.target.src = 'assets/images/placeholder-product.png';
  }

  getDiscountPrice(): number {
    return this.product.price * (1 - this.product.discount / 100);
  }
}