import { Component, OnInit, HostListener } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';

interface NavItem {
  id: number;
  title: string;
  icon: string;
  path: string;
  badge?: number;
  badgeColor?: string;
}

@Component({
  selector: 'app-seller-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './seller-sidebar.html',
  styleUrls: ['./seller-sidebar.css']
})
export class SellerSidebarComponent implements OnInit {
  navItems: NavItem[] = [];
  isCollapsed = false;
  isMobile = false;
  activePath: string = '';

  constructor(public router: Router) {}

  ngOnInit(): void {
    this.checkScreenSize();
    this.initializeNavItems();
    this.activePath = this.router.url;
    
    // Listen for route changes
    this.router.events.subscribe(() => {
      this.activePath = this.router.url;
    });
  }

  @HostListener('window:resize', ['$event'])
  onResize(event: any) {
    this.checkScreenSize();
  }

  private checkScreenSize(): void {
    this.isMobile = window.innerWidth < 768;
    if (this.isMobile) {
      this.isCollapsed = true;
    }
  }

  private initializeNavItems(): void {
    const role = this.getCookie('role');
    if (role === 'seller') {
      this.navItems = [
        { 
          id: 1, 
          title: 'Dashboard', 
          icon: '📊', 
          path: '/seller-dashboard',
          badge: 3,
          badgeColor: 'primary'
        },
        { 
          id: 2, 
          title: 'Add Product', 
          icon: '➕', 
          path: '/seller-dashboard/add-product' 
        },
        { 
          id: 3, 
          title: 'All Products', 
          icon: '📦', 
          path: '/seller-dashboard/get-product',
          badge: 12
        },
        { 
          id: 4, 
          title: 'Discounts', 
          icon: '🎯', 
          path: '/seller-dashboard/discount-products',
          badge: 5,
          badgeColor: 'success'
        },
        { 
          id: 5, 
          title: 'Orders', 
          icon: '🛒', 
          path: '/seller-dashboard/orders',
          badge: 8,
          badgeColor: 'warning'
        },
        { 
          id: 6, 
          title: 'Payments', 
          icon: '💰', 
          path: '/seller-dashboard/payments' 
        },
        { 
          id: 7, 
          title: 'Customer Chat', 
          icon: '💬', 
          path: '/seller-dashboard/chat-customer',
          badge: 3,
          badgeColor: 'danger'
        },
        { 
          id: 8, 
          title: 'Support', 
          icon: '🛟', 
          path: '/seller-dashboard/chat-support' 
        },
        { 
          id: 9, 
          title: 'Profile', 
          icon: '👤', 
          path: '/seller-dashboard/profile' 
        },
        { 
          id: 10, 
          title: 'Analytics', 
          icon: '📈', 
          path: '/seller-dashboard/analytics' 
        },
        { 
          id: 11, 
          title: 'Settings', 
          icon: '⚙️', 
          path: '/seller-dashboard/settings' 
        }
      ];
    }
  }

  getCookie(name: string): string | null {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : null;
  }

  navigateTo(path: string): void {
    this.router.navigate([path]);
    if (this.isMobile) {
      this.isCollapsed = true;
    }
  }

  toggleSidebar(): void {
    this.isCollapsed = !this.isCollapsed;
  }

  logout(): void {
    // Clear cookies and redirect to login
    document.cookie = 'accessToken=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    document.cookie = 'role=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    this.router.navigate(['/login']);
  }

  isActive(path: string): boolean {
    return this.activePath === path || this.activePath.startsWith(path + '/');
  }
}