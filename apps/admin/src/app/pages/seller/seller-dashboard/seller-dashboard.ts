import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { HttpClient, HttpHeaders, HttpClientModule } from '@angular/common/http';
import { SellerSidebarComponent } from '../Components/seller-sidebar/seller-sidebar';
import Chart from 'chart.js/auto';
import { interval, Subscription } from 'rxjs';

@Component({
  selector: 'app-seller-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, HttpClientModule, SellerSidebarComponent],
  templateUrl: './seller-dashboard.html',
  styleUrls: ['./seller-dashboard.css']
})
export class SellerDashboardComponent implements OnInit, OnDestroy {

  userInfo: any = {};
  role: string = '';
  token: string = '';

  totalSale = 0;
  totalProduct = 0;
  totalOrder = 0;
  totalPendingOrder = 0;

  recentMessages: Array<any> = [];
  recentOrders: Array<any> = [];

  chart: any;
  loading = true;

  shopForm: FormGroup;
  passwordForm: FormGroup;

  private updateSub: Subscription | null = null;

  constructor(private http: HttpClient, private fb: FormBuilder) {
    this.shopForm = this.fb.group({
      shopName: [''],
      division: [''],
      district: [''],
      subDistrict: ['']
    });

    this.passwordForm = this.fb.group({
      email: [''],
      oldPassword: [''],
      newPassword: ['']
    });
  }

  ngOnInit(): void {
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
      } catch (err) {
        console.error('Invalid token', err);
        this.redirectToLogin();
        return;
      }

      this.fetchDashboard();

      // تحديث تلقائي كل 30 ثانية
      this.updateSub = interval(30000).subscribe(() => this.fetchDashboard());

    }).catch(err => {
      console.error('Failed to load jwt-decode', err);
      this.redirectToLogin();
    });
  }

  ngOnDestroy(): void {
    if (this.updateSub) this.updateSub.unsubscribe();
  }

  redirectToLogin() {
    window.location.href = '/login';
  }

  fetchDashboard() {
    this.loading = true;
    const headers = new HttpHeaders().set('Authorization', `Bearer ${this.token}`);
    this.http.get<any>('http://localhost:5000/api/seller/get-dashboard-index-data', { headers })
      .subscribe(res => {
        this.totalSale = res.totalSale || 0;
        this.totalProduct = res.totalProduct || 0;
        this.totalOrder = res.totalOrder || 0;
        this.totalPendingOrder = res.totalPendingOrder || 0;
        this.recentMessages = res.messages || [];
        this.recentOrders = res.recentOrders || [];

        this.updateChart();
        this.loading = false;
      }, err => {
        console.error('Error fetching dashboard data:', err);
        this.loading = false;
      });
  }

  updateChart() {
    const ctx: any = document.getElementById('salesChart');
    if (!ctx) return;

    // لو فيه chart موجود، حدث الداتا بدل إنشاء جديد
    if (this.chart) {
      this.chart.data.datasets[0].data[0] = this.totalOrder;
      this.chart.data.datasets[1].data[0] = this.totalSale;
      this.chart.update();
      return;
    }

    this.chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [
          { label: 'Orders', data: [this.totalOrder, 15, 20, 10, 5, 12], backgroundColor: '#6a00f4' },
          { label: 'Revenue', data: [this.totalSale, 1200, 1500, 800, 400, 900], backgroundColor: '#00cfe8' }
        ]
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'top', labels: { color: '#fff' } } },
        scales: {
          x: { ticks: { color: '#fff' }, grid: { color: '#444' } },
          y: { ticks: { color: '#fff' }, grid: { color: '#444' } }
        }
      }
    });
  }

  submitShopForm() {
    if (this.shopForm.invalid) return;
    console.log('Shop Info:', this.shopForm.value);
  }

  submitPasswordForm() {
    if (this.passwordForm.invalid) return;
    const { email, oldPassword, newPassword } = this.passwordForm.value;
    const headers = new HttpHeaders().set('Authorization', `Bearer ${this.token}`);

    this.http.post<any>(
      'http://localhost:5000/api/seller/change-password',
      { email, oldPassword, newPassword },
      { headers }
    ).subscribe(
      res => {
        alert(res.message || 'Password changed successfully!');
        this.passwordForm.reset();
      },
      err => {
        console.error('Error changing password:', err);
        alert(err.error?.message || 'Failed to change password');
      }
    );
  }
}
