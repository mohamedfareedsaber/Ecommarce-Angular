import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-prient-product',
  templateUrl: './prient-product.html',
  styleUrls: ['./prient-product.css']
})
export class PrientProductComponent implements OnInit {
  products: any[] = [];

  ngOnInit(): void {
    const data = localStorage.getItem('printProducts');
    if (data) {
      this.products = JSON.parse(data);
    }
    setTimeout(() => {
      window.print(); // يعمل الطباعة أوتوماتيك
    }, 500);
  }
}
