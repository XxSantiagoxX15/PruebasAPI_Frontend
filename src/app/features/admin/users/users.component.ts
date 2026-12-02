import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '@core/services/auth.service';
import { ToastService } from '@core/services/toast.service';
import { Role } from '@core/models/user.model';
import { RegisterDialogComponent } from './register-dialog.component';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatDialogModule, MatProgressSpinnerModule],
  templateUrl: './users.component.html'
})
export class UsersComponent implements OnInit {

  private authService = inject(AuthService);
  private dialog = inject(MatDialog);

  roles = signal<Role[]>([]);
  loading = signal(true);

  readonly defaultUsers = [
    { username: 'admin', roleCode: 'ADMIN' },
    { username: 'contador', roleCode: 'CONTADOR' },
    { username: 'usuario', roleCode: 'USUARIO' },
    { username: 'auditor', roleCode: 'AUDITOR' }
  ];

  ngOnInit(): void {
    this.authService.getAuthTypes().subscribe({
      next: res => { this.roles.set(res.roles || []); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  getAuthTypes(roleCode: string): string[] {
    const role = this.roles().find(r => r.code === roleCode);
    return role ? role.allowedAuthTypes.map(a => a.code) : [];
  }

  openRegister(): void {
    const ref = this.dialog.open(RegisterDialogComponent, { width: '450px' });
    ref.afterClosed().subscribe(r => { if (r) this.ngOnInit(); });
  }
}
