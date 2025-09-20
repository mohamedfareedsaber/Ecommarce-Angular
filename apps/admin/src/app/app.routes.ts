import { Routes } from '@angular/router';
import { SellerDashboardComponent } from './pages/seller/seller-dashboard/seller-dashboard';
import { LoginComponent } from './pages/login/login';
import { AddProductComponent } from './pages/seller/Product/add-product/add-product';
import { ProductListComponent } from './pages/seller/Product/get-product/get-product'; // Changed import
import { RoleGuard } from './guards/auth.guard';
import { ViewProductComponent } from './pages/seller/Product/view-product/view-product';
import { ProductUpdateComponent } from './pages/seller/Product/edite-product/edite-product';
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
    component: ProductListComponent, // Changed component reference
    canActivate: [RoleGuard],
    data: { roles: ['seller'] }
  },
  { 
    path: 'seller-dashboard/view-product/:id',
    component: ViewProductComponent,
    canActivate: [RoleGuard],
    data: { roles: ['seller'] }
  },
    { 
    path: 'seller-dashboard/update-product/:id',
    component: ProductUpdateComponent,
    canActivate: [RoleGuard],
    data: { roles: ['seller'] }
  },
  
  { path: '**', redirectTo: 'login' }
];