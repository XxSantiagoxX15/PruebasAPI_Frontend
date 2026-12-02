import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { AuthService } from '@core/services/auth.service';
import { ToastService } from '@core/services/toast.service';

@Component({
  selector: 'app-register-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Registrar Usuario</h2>
    <mat-dialog-content>
      <div class="form-group"><label>Username</label><input [(ngModel)]="username"></div>
      <div class="form-group"><label>Email</label><input [(ngModel)]="email" type="email"></div>
      <div class="form-group"><label>Contraseña</label><input [(ngModel)]="password" type="password"></div>
      <div class="form-group"><label>Rol</label>
        <select [(ngModel)]="roleCode">
          <option value="ADMIN">ADMIN</option>
          <option value="CONTADOR">CONTADOR</option>
          <option value="USUARIO">USUARIO</option>
          <option value="AUDITOR">AUDITOR</option>
        </select>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button class="btn btn-outline" (click)="dialogRef.close()">Cancelar</button>
      <button class="btn btn-primary" (click)="register()" [disabled]="saving">Registrar</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form-group { margin-bottom: 16px; }
    .form-group label { display: block; font-size: 13px; font-weight: 500; color: var(--text-secondary); margin-bottom: 6px; }
    .form-group input, .form-group select { width: 100%; padding: 10px 14px; border: 1px solid var(--border); border-radius: 8px; font-size: 14px; font-family: inherit; }
    .btn { padding: 10px 20px; border: none; border-radius: 8px; font-size: 14px; font-weight: 500; cursor: pointer; font-family: inherit; }
    .btn-primary { background: var(--primary); color: #fff; }
    .btn-outline { background: transparent; border: 1px solid var(--border); }
  `]
})
export class RegisterDialogComponent {
  readonly dialogRef = inject(MatDialogRef<RegisterDialogComponent>);
  private authService = inject(AuthService);
  private toast = inject(ToastService);

  username = '';
  email = '';
  password = '';
  roleCode = 'USUARIO';
  saving = false;

  register(): void {
    this.saving = true;
    this.authService.register({ username: this.username, email: this.email, password: this.password, roleCode: this.roleCode }).subscribe({
      next: () => { this.toast.success('Usuario registrado'); this.dialogRef.close(true); },
      error: err => { this.toast.error(err?.error?.message ?? 'Error al registrar'); this.saving = false; }
    });
  }
}
