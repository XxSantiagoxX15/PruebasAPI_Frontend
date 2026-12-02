import { Routes } from '@angular/router';
import { authGuard, adminGuard } from '@core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: '',
    loadComponent: () => import('./layouts/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'companies',
        loadComponent: () => import('./features/companies/companies.component').then(m => m.CompaniesComponent)
      },
      {
        path: 'employees',
        loadComponent: () => import('./features/employees/employees.component').then(m => m.EmployeesComponent)
      },
      {
        path: 'planillas',
        loadComponent: () => import('./features/planillas/planillas.component').then(m => m.PlanillasComponent)
      },
      {
        path: 'api-tester',
        loadComponent: () => import('./features/api-tester/api-tester.component').then(m => m.ApiTesterComponent)
      },
      // --- Admin routes ---
      {
        path: 'admin/users',
        loadComponent: () => import('./features/admin/users/users.component').then(m => m.UsersComponent),
        canActivate: [adminGuard]
      },
      {
        path: 'admin/roles',
        loadComponent: () => import('./features/admin/roles/roles.component').then(m => m.RolesComponent),
        canActivate: [adminGuard]
      },
      {
        path: 'admin/auth-config',
        loadComponent: () => import('./features/admin/auth-config/auth-config.component').then(m => m.AuthConfigComponent),
        canActivate: [adminGuard]
      },
      {
        path: 'admin/audit',
        loadComponent: () => import('./features/admin/audit/audit.component').then(m => m.AuditComponent),
        canActivate: [adminGuard]
      },
      {
        path: 'payment-gateway/:sessionId',
        loadComponent: () => import('./features/payment-gateway/payment-gateway.component').then(m => m.PaymentGatewayComponent)
      }
    ]
  },
  { path: '**', redirectTo: 'login' }
];
