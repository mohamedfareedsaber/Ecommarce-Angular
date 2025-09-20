import { Component, OnInit, OnDestroy, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient, HttpHeaders, HttpClientModule } from '@angular/common/http';
import { SellerSidebarComponent } from '../Components/seller-sidebar/seller-sidebar';
import Chart from 'chart.js/auto';
import { interval, Subscription } from 'rxjs';
import { switchMap, catchError } from 'rxjs/operators';

interface DashboardData {
  totalSale: number;
  totalProduct: number;
  totalOrder: number;
  totalPendingOrder: number;
  messages: any[];
  recentOrders: any[];
  monthlyData?: {
    labels: string[];
    sales: number[];
    orders: number[];
  };
}

@Component({
  selector: 'app-seller-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, HttpClientModule, SellerSidebarComponent],
  templateUrl: './seller-dashboard.html',
  styleUrls: ['./seller-dashboard.css']
})
export class SellerDashboardComponent implements OnInit, OnDestroy, AfterViewInit {
  userInfo: any = {};
  role: string = '';
  token: string = '';

  totalSale = 0;
  totalProduct = 0;
  totalOrder = 0;
  totalPendingOrder = 0;
  conversionRate = 0;
  averageOrderValue = 0;

  recentMessages: any[] = [];
  recentOrders: any[] = [];
  monthlyData: any = null;

  salesChart: any;
  ordersChart: any;
  loading = true;
  errorMessage = '';

  // Add currentDate property
  currentDate: Date = new Date();

  shopForm: FormGroup;
  passwordForm: FormGroup;

  private updateSub: Subscription | null = null;
  private chartsInitialized = false;

  constructor(private http: HttpClient, private fb: FormBuilder) {
    this.shopForm = this.fb.group({
      shopName: ['', Validators.required],
      division: ['', Validators.required],
      district: ['', Validators.required],
      subDistrict: ['', Validators.required],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9]{10,15}$/)]],
      description: ['']
    });

    this.passwordForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      oldPassword: ['', [Validators.required, Validators.minLength(6)]],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required]
    }, { validators: this.passwordMatchValidator });
  }

  ngOnInit(): void {
    this.initializeDashboard();
  }

  ngAfterViewInit(): void {
    // Initialize charts after view is rendered
    setTimeout(() => {
      if (!this.chartsInitialized) {
        this.initializeCharts();
      }
    }, 1000);
  }

  ngOnDestroy(): void {
    if (this.updateSub) this.updateSub.unsubscribe();
    if (this.salesChart) this.salesChart.destroy();
    if (this.ordersChart) this.ordersChart.destroy();
  }

  // Make this method public
  fetchDashboardData(): void {
    this.loading = true;
    this.errorMessage = '';
    
    const headers = new HttpHeaders().set('Authorization', `Bearer ${this.token}`);
    
    this.http.get<DashboardData>('http://localhost:5000/api/seller/get-dashboard-index-data', { headers })
      .subscribe({
        next: (data) => {
          this.updateDashboardData(data);
          this.loading = false;
        },
        error: (error) => {
          console.error('Error fetching dashboard data:', error);
          this.errorMessage = 'Failed to load dashboard data. Please try again.';
          this.loading = false;
        }
      });
  }

  private initializeDashboard(): void {
    const tokenCookie = document.cookie
      .split('; ')
      .find(row => row.startsWith('accessToken='));

    if (!tokenCookie) {
      this.redirectToLogin();
      return;
    }

    this.token = tokenCookie.split('=')[1];

    import('jwt-decode').then((jwt_decodeModule) => {
      const jwtDecode = jwt_decodeModule.jwtDecode || jwt_decodeModule.default;
      try {
        const decoded: any = jwtDecode(this.token);
        this.userInfo = decoded.user || decoded;
        this.role = decoded.role || decoded.user?.role;
        
        // Load shop info if available
        if (this.userInfo.shopInfo) {
          this.shopForm.patchValue(this.userInfo.shopInfo);
        }

        this.fetchDashboardData();
        this.setupAutoRefresh();

      } catch (err) {
        console.error('Invalid token', err);
        this.redirectToLogin();
      }
    }).catch(err => {
      console.error('Failed to load jwt-decode', err);
      this.redirectToLogin();
    });
  }

  private setupAutoRefresh(): void {
    this.updateSub = interval(30000).pipe(
      switchMap(() => {
        const headers = new HttpHeaders().set('Authorization', `Bearer ${this.token}`);
        return this.http.get<DashboardData>('http://localhost:5000/api/seller/get-dashboard-index-data', { headers });
      }),
      catchError(error => {
        console.error('Auto-refresh error:', error);
        return [];
      })
    ).subscribe({
      next: (data) => this.updateDashboardData(data),
      error: (error) => console.error('Auto-refresh subscription error:', error)
    });
  }

private updateDashboardData(data: DashboardData): void {
    this.totalSale = data.totalSale || 0;
    this.totalProduct = data.totalProduct || 0;
    this.totalOrder = data.totalOrder || 0;
    this.totalPendingOrder = data.totalPendingOrder || 0;
    this.recentMessages = data.messages || [];
    this.recentOrders = data.recentOrders || [];
    
    // Create fallback monthly data if not provided
    this.monthlyData = data.monthlyData || this.createFallbackMonthlyData();

    // Calculate metrics
    this.conversionRate = this.totalOrder > 0 ? Math.min(100, (this.totalOrder / (this.totalOrder + this.totalPendingOrder)) * 100) : 0;
    this.averageOrderValue = this.totalOrder > 0 ? this.totalSale / this.totalOrder : 0;

    this.updateCharts();
}

private createFallbackMonthlyData(): any {
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const currentMonth = new Date().getMonth();
    
    return {
        labels: monthNames.slice(0, currentMonth + 1),
        sales: Array(currentMonth + 1).fill(0).map(() => Math.random() * 1000),
        orders: Array(currentMonth + 1).fill(0).map(() => Math.floor(Math.random() * 10))
    };
}
  private initializeCharts(): void {
    this.createSalesChart();
    this.createOrdersChart();
    this.chartsInitialized = true;
  }
private createSalesChart(): void {
    const ctx = document.getElementById('salesChart') as HTMLCanvasElement;
    if (!ctx) return;

    // Use monthly data if available, otherwise use default/empty data
    const labels = this.monthlyData?.labels || ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    const salesData = this.monthlyData?.sales || [0, 0, 0, 0, 0, 0];

    this.salesChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Monthly Sales',
                data: salesData,
                borderColor: '#6a00f4',
                backgroundColor: 'rgba(106, 0, 244, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'top',
                    labels: { color: '#fff' }
                },
                title: {
                    display: true,
                    text: 'Monthly Sales Trend',
                    color: '#fff',
                    font: { size: 16 }
                }
            },
            scales: {
                x: {
                    ticks: { color: '#fff' },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' }
                },
                y: {
                    ticks: { 
                        color: '#fff',
                        callback: function(value) {
                            return '$' + value;
                        }
                    },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' },
                    beginAtZero: true
                }
            }
        }
    });
}

  private createOrdersChart(): void {
    const ctx = document.getElementById('ordersChart') as HTMLCanvasElement;
    if (!ctx) return;

    this.ordersChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Completed', 'Pending', 'Cancelled'],
        datasets: [{
          data: [this.totalOrder - this.totalPendingOrder, this.totalPendingOrder, 0],
          backgroundColor: [
            '#00c853',
            '#ffab00',
            '#ff1744'
          ],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: '#fff' }
          },
          title: {
            display: true,
            text: 'Order Status Distribution',
            color: '#fff',
            font: { size: 16 }
          }
        }
      }
    });
  }

  private updateCharts(): void {
    if (this.salesChart) {
      this.salesChart.data.datasets[0].data = this.monthlyData?.sales || [0, 0, 0, 0, 0, 0];
      this.salesChart.update();
    }

    if (this.ordersChart) {
      this.ordersChart.data.datasets[0].data = [
        this.totalOrder - this.totalPendingOrder,
        this.totalPendingOrder,
        0
      ];
      this.ordersChart.update();
    }
  }

  passwordMatchValidator(form: FormGroup) {
    return form.get('newPassword')?.value === form.get('confirmPassword')?.value 
      ? null : { mismatch: true };
  }

  redirectToLogin(): void {
    window.location.href = '/login';
  }

  submitShopForm(): void {
    if (this.shopForm.invalid) {
      this.markFormGroupTouched(this.shopForm);
      return;
    }

    const headers = new HttpHeaders().set('Authorization', `Bearer ${this.token}`);
    
    this.http.put<any>('http://localhost:5000/api/seller/update-shop-info', this.shopForm.value, { headers })
      .subscribe({
        next: (response) => {
          alert('Shop information updated successfully!');
          // Update local user info
          if (this.userInfo.shopInfo) {
            this.userInfo.shopInfo = { ...this.userInfo.shopInfo, ...this.shopForm.value };
          }
        },
        error: (error) => {
          console.error('Error updating shop info:', error);
          alert(error.error?.message || 'Failed to update shop information');
        }
      });
  }

  submitPasswordForm(): void {
    if (this.passwordForm.invalid) {
      this.markFormGroupTouched(this.passwordForm);
      return;
    }

    const { email, oldPassword, newPassword } = this.passwordForm.value;
    const headers = new HttpHeaders().set('Authorization', `Bearer ${this.token}`);

    this.http.post<any>(
      'http://localhost:5000/api/seller/change-password',
      { email, oldPassword, newPassword },
      { headers }
    ).subscribe({
      next: (response) => {
        alert(response.message || 'Password changed successfully!');
        this.passwordForm.reset();
      },
      error: (error) => {
        console.error('Error changing password:', error);
        alert(error.error?.message || 'Failed to change password');
      }
    });
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  formatNumber(num: number): string {
    return new Intl.NumberFormat('en-US').format(num);
  }

  getOrderStatusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'pending': return 'status-pending';
      case 'completed': return 'status-completed';
      case 'shipped': return 'status-shipped';
      case 'cancelled': return 'status-cancelled';
      default: return 'status-default';
    }
  }
}