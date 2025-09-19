import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import axios from 'axios';
import Cookies from 'js-cookie';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css'], // صححت styleUrls بدل styleUrl
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  sellerRegisterForm: FormGroup;
  currentRole: 'admin' | 'seller' = 'admin';
  showSellerRequest = false;
  showSellerRegister = false;

  constructor(private fb: FormBuilder, private router: Router) {
    // Login form
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
      role: ['admin', Validators.required],
    });

    // Seller registration form
    this.sellerRegisterForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });
  }

ngOnInit(): void {
  // Check if token exists in cookie
  const token = Cookies.get('accessToken');
  const role = Cookies.get('role') as 'admin' | 'seller' | undefined;

  if (token && role) {
    // Redirect automatically based on role
    if (role === 'admin') {
      this.router.navigate(['/admin-dashboard']);
    } else if (role === 'seller') {
      this.router.navigate(['/seller-dashboard']);
    }
  }

  // Update currentRole dynamically when user switches role
  this.loginForm.get('role')?.valueChanges.subscribe((role) => {
    this.currentRole = role;
    this.showSellerRequest = role === 'seller';
    this.showSellerRegister = false;
  });
}


  // Switch role manually
  switchRole(role: 'admin' | 'seller'): void {
    this.loginForm.get('role')?.setValue(role);
  }

  // Seller request button
  requestSellerAccount() {
    this.showSellerRegister = true;
    this.showSellerRequest = false;
  }

  // Login
  async onSubmit() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const { email, password, role } = this.loginForm.value;

    const url =
      role === 'admin'
        ? 'http://localhost:5000/api/admin-login'
        : 'http://localhost:5000/api/seller-login';

    try {
      const res = await axios.post(url, { email, password }, { withCredentials: true });
      if (res.data.token) {
        Cookies.set('accessToken', res.data.token, { expires: 7 });
        Cookies.set('role', role, { expires: 7 });

        if (role === 'admin') {
          this.router.navigate(['/admin-dashboard']);
        } else {
          this.router.navigate(['/seller-dashboard']);
        }
      }
    } catch (err: any) {
      console.error(err.response?.data || err.message);
      alert(err.response?.data?.error || 'Login failed');
    }
  }
  
// Method to return to seller login
backToSellerLogin() {
  this.showSellerRegister = false;
  this.showSellerRequest = true;
  this.loginForm.get('role')?.setValue('seller');
}

  // Register seller
  async registerSeller() {
    if (this.sellerRegisterForm.invalid) {
      this.sellerRegisterForm.markAllAsTouched();
      return;
    }

    const { name, email, password } = this.sellerRegisterForm.value;

    try {
      const res = await axios.post('http://localhost:5000/api/seller-register', { name, email, password }, { withCredentials: true });
      alert('Seller registered successfully!');
      this.showSellerRegister = false;
      this.loginForm.get('role')?.setValue('seller');
    } catch (err: any) {
      console.error(err.response?.data || err.message);
      alert(err.response?.data?.error || 'Registration failed');
    }
  }
}
