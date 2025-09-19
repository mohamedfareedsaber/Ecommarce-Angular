import { Routes } from '@angular/router';
import { SellerDashboardComponent } from './pages/seller/seller-dashboard/seller-dashboard';
import { LoginComponent } from './pages/login/login';
import { AddProductComponent } from './pages/seller/add-product/add-product';
import { GetProductComponent } from './pages/seller/get-product/get-product';
import { RoleGuard } from './guards/auth.guard';
import { ViewProductComponent } from './pages/seller/view-product/view-product';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  {
    path: 'seller-dashboard',
    component: SellerDashboardComponent,
    canActivate: [RoleGuard],
    data: { roles: ['seller'] }
  },
  {
    path: 'seller-dashboard/add-product',
    component: AddProductComponent,
    canActivate: [RoleGuard],
    data: { roles: ['seller'] }
  },
    {
    path: 'seller-dashboard/get-product',
    component: GetProductComponent,
    canActivate: [RoleGuard],
    data: { roles: ['seller'] }
  },
  { path: 'seller-dashboard/view-product/:id',
     component: ViewProductComponent,
     canActivate: [RoleGuard],
    data: { roles: ['seller'] }
     },
  { path: '**', redirectTo: 'login' }
];
