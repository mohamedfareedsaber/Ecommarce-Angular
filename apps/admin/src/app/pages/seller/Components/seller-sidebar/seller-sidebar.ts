import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';

interface NavItem {
  id: number;
  title: string;
  icon: string;
  path: string;
}

@Component({
  selector: 'app-seller-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './seller-sidebar.html',
  styleUrls: ['./seller-sidebar.css']
})
export class SellerSidebarComponent {

  navItems: NavItem[] = [];

  constructor(private router: Router) {}

  ngOnInit(): void {
    const role = this.getCookie('role');
    if (role === 'seller') {
      this.navItems = [
        { id: 1, title: 'Dashboard', icon: 'dashboard', path: '/seller-dashboard' },
        { id: 2, title: 'Add Product', icon: 'plus', path: '/seller-dashboard/add-product' },
        { id: 3, title: 'All Product', icon: 'product', path: '/seller-dashboard/get-product' },
        { id: 4, title: 'Discount Product', icon: 'discount', path: '/seller-dashboard/discount-products' },
        { id: 5, title: 'Orders', icon: 'shopping-cart', path: '/seller-dashboard/orders' },
        { id: 6, title: 'Payments', icon: 'dollar', path: '/seller-dashboard/payments' },
        { id: 7, title: 'Chat Customer', icon: 'chat', path: '/seller-dashboard/chat-customer' },
        { id: 8, title: 'Chat Support', icon: 'chat-support', path: '/seller-dashboard/chat-support' },
        { id: 9, title: 'Profile', icon: 'user', path: '/seller-dashboard/profile' },
      ];
    }
  }

  getCookie(name: string): string | null {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? match[2] : null;
  }

  navigateTo(path: string): void {
    this.router.navigate([path]);
  }
}
