import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '@core/services/auth.service';

interface NavItem {
  icon: string;
  label: string;
  route: string;
  adminOnly?: boolean;
}

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, MatTooltipModule],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss'
})
export class MainLayoutComponent {

  readonly auth = inject(AuthService);

  mainNav: NavItem[] = [
    { icon: 'dashboard', label: 'Dashboard', route: '/dashboard' },
  ];

  gestionNav: NavItem[] = [
    { icon: 'business', label: 'Empresas', route: '/companies' },
    { icon: 'people', label: 'Empleados', route: '/employees' },
    { icon: 'receipt_long', label: 'Planillas', route: '/planillas' },
  ];

  adminNav: NavItem[] = [
    { icon: 'manage_accounts', label: 'Usuarios', route: '/admin/users', adminOnly: true },
    { icon: 'admin_panel_settings', label: 'Roles y Permisos', route: '/admin/roles', adminOnly: true },
    { icon: 'security', label: 'Autenticación', route: '/admin/auth-config', adminOnly: true },
    { icon: 'history', label: 'Auditoría', route: '/admin/audit', adminOnly: true },
  ];

  toolsNav: NavItem[] = [
    { icon: 'api', label: 'API Tester', route: '/api-tester' },
  ];

  openSwagger(): void {
    window.open('https://pruebasapi-backend.onrender.com/swagger-ui/index.html', '_blank');
  }

  logout(): void {
    this.auth.logout();
  }
}
