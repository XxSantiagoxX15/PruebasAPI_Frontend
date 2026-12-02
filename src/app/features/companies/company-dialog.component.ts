import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { CompanyService } from '@core/services/company.service';
import { ToastService } from '@core/services/toast.service';
import { Company, CompanyRequest } from '@core/models/company.model';

@Component({
  selector: 'app-company-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>{{ data.company ? 'Editar' : 'Nueva' }} Empresa</h2>
    <mat-dialog-content>
      <div class="form-group"><label>NIT</label><input [(ngModel)]="form.nit"></div>
      <div class="form-group"><label>Nombre</label><input [(ngModel)]="form.name"></div>
      <div class="form-group"><label>Dirección</label><input [(ngModel)]="form.address"></div>
      <div class="form-row">
        <div class="form-group"><label>Teléfono</label><input [(ngModel)]="form.phone"></div>
        <div class="form-group"><label>Email</label><input [(ngModel)]="form.email"></div>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button class="btn btn-outline" (click)="dialogRef.close()">Cancelar</button>
      <button class="btn btn-primary" (click)="save()" [disabled]="saving">{{ data.company ? 'Guardar' : 'Crear' }}</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form-group { margin-bottom: 16px; }
    .form-group label { display: block; font-size: 13px; font-weight: 500; color: var(--text-secondary); margin-bottom: 6px; }
    .form-group input { width: 100%; padding: 10px 14px; border: 1px solid var(--border); border-radius: var(--radius); font-size: 14px; font-family: inherit; }
    .form-group input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px rgba(26,115,232,0.1); }
    .form-row { display: flex; gap: 16px; }
    .form-row .form-group { flex: 1; }
    .btn { padding: 10px 20px; border: none; border-radius: 8px; font-size: 14px; font-weight: 500; cursor: pointer; font-family: inherit; }
    .btn-primary { background: var(--primary); color: #fff; }
    .btn-outline { background: transparent; border: 1px solid var(--border); }
  `]
})
export class CompanyDialogComponent {

  readonly data = inject<{ company?: Company }>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<CompanyDialogComponent>);
  private companyService = inject(CompanyService);
  private toast = inject(ToastService);

  saving = false;

  form: CompanyRequest = {
    nit: this.data.company?.nit ?? '',
    name: this.data.company?.name ?? '',
    address: this.data.company?.address ?? '',
    phone: this.data.company?.phone ?? '',
    email: this.data.company?.email ?? ''
  };

  save(): void {
    this.saving = true;
    const obs = this.data.company
      ? this.companyService.update(this.data.company.id, this.form)
      : this.companyService.create(this.form);

    obs.subscribe({
      next: () => {
        this.toast.success(`Empresa ${this.data.company ? 'actualizada' : 'creada'}`);
        this.dialogRef.close(true);
      },
      error: err => {
        this.toast.error(err?.error?.message ?? 'Error');
        this.saving = false;
      }
    });
  }
}
