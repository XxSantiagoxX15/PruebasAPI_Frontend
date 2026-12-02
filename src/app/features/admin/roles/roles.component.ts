import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '@core/services/auth.service';
import { AuthType, Role } from '@core/models/user.model';

@Component({
  selector: 'app-roles',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './roles.component.html'
})
export class RolesComponent implements OnInit {

  private authService = inject(AuthService);

  authTypes = signal<AuthType[]>([]);
  roles = signal<Role[]>([]);
  loading = signal(true);

  readonly allMethods = ['BASIC', 'API_KEY', 'JWT', 'OAUTH2', 'SESSION'];

  ngOnInit(): void {
    this.authService.getAuthTypes().subscribe({
      next: res => {
        this.authTypes.set(res.authTypes || []);
        this.roles.set(res.roles || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  hasMethod(role: Role, method: string): boolean {
    return role.allowedAuthTypes?.some(a => a.code === method) ?? false;
  }
}
