import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { EmployeeService } from '@core/services/employee.service';
import { ToastService } from '@core/services/toast.service';
import { EmployeeRequest } from '@core/models/employee.model';

@Component({
  selector: 'app-employee-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Nuevo Empleado</h2>
    <mat-dialog-content>
      <h4 class="section-title">Identificación</h4>
      <div class="form-row">
        <div class="form-group">
          <label>Tipo Documento *</label>
          <select [(ngModel)]="form.documentType">
            <option value="CC">CC - Cédula de Ciudadanía</option>
            <option value="CE">CE - Cédula de Extranjería</option>
            <option value="TI">TI - Tarjeta de Identidad</option>
            <option value="PP">PP - Pasaporte</option>
            <option value="NIT">NIT</option>
          </select>
        </div>
        <div class="form-group">
          <label>Número Documento *</label>
          <input [(ngModel)]="form.documentNumber" placeholder="1234567890">
        </div>
      </div>

      <h4 class="section-title">Datos Personales</h4>
      <div class="form-row">
        <div class="form-group"><label>Nombres *</label><input [(ngModel)]="form.firstName" placeholder="Juan Carlos"></div>
        <div class="form-group"><label>Apellidos *</label><input [(ngModel)]="form.lastName" placeholder="García López"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Email *</label><input [(ngModel)]="form.email" type="email" placeholder="jgarcia&#64;empresa.com"></div>
        <div class="form-group"><label>Teléfono</label><input [(ngModel)]="form.phone" placeholder="+57 310 123 4567"></div>
      </div>

      <h4 class="section-title">Información Laboral</h4>
      <div class="form-row">
        <div class="form-group"><label>Cargo *</label><input [(ngModel)]="form.position" placeholder="Desarrollador Senior"></div>
        <div class="form-group"><label>Departamento *</label><input [(ngModel)]="form.department" placeholder="Tecnología"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Salario Base (COP) *</label><input [(ngModel)]="form.baseSalary" type="number" placeholder="4500000"></div>
        <div class="form-group">
          <label>Tipo Contrato *</label>
          <select [(ngModel)]="form.contractType">
            <option value="INDEFINIDO">Indefinido</option>
            <option value="FIJO">Fijo</option>
            <option value="OBRA_LABOR">Obra o Labor</option>
            <option value="PRESTACION_SERVICIOS">Prestación de Servicios</option>
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>Fecha de Ingreso *</label>
        <input [(ngModel)]="form.hireDate" type="date">
      </div>

      <h4 class="section-title">Datos Bancarios</h4>
      <div class="form-row">
        <div class="form-group">
          <label>Banco</label>
          <select [(ngModel)]="form.bankName">
            <option value="">-- Seleccionar --</option>
            <option>Bancolombia</option>
            <option>Davivienda</option>
            <option>BBVA Colombia</option>
            <option>Banco de Bogotá</option>
            <option>Banco de Occidente</option>
            <option>Banco Popular</option>
            <option>Scotiabank Colpatria</option>
            <option>Banco AV Villas</option>
            <option>Banco Caja Social</option>
            <option>Banco Agrario</option>
            <option>Nequi</option>
            <option>Daviplata</option>
          </select>
        </div>
        <div class="form-group">
          <label>Tipo Cuenta</label>
          <select [(ngModel)]="form.bankAccountType">
            <option value="">-- Seleccionar --</option>
            <option value="AHORROS">Ahorros</option>
            <option value="CORRIENTE">Corriente</option>
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>Número de Cuenta</label>
        <input [(ngModel)]="form.bankAccountNumber" placeholder="12345678901">
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button class="btn btn-outline" (click)="dialogRef.close()">Cancelar</button>
      <button class="btn btn-primary" (click)="save()" [disabled]="saving">{{ saving ? 'Guardando...' : 'Crear Empleado' }}</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .section-title { font-size: 13px; font-weight: 700; color: var(--primary, #1a237e); margin: 16px 0 8px; padding-bottom: 4px; border-bottom: 1px solid #f1f5f9;
      &:first-of-type { margin-top: 0; }
    }
    .form-group { margin-bottom: 12px; }
    .form-group label { display: block; font-size: 12px; font-weight: 600; color: var(--text-secondary, #64748b); margin-bottom: 4px; }
    .form-group input, .form-group select { width: 100%; padding: 9px 12px; border: 1.5px solid var(--border, #e2e8f0); border-radius: 8px; font-size: 14px; font-family: inherit; box-sizing: border-box; }
    .form-group input:focus, .form-group select:focus { outline: none; border-color: var(--primary, #1a237e); }
    .form-group input::placeholder { color: #cbd5e1; }
    .form-row { display: flex; gap: 14px; }
    .form-row .form-group { flex: 1; }
    .btn { padding: 10px 20px; border: none; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; font-family: inherit; }
    .btn-primary { background: var(--primary, #1a237e); color: #fff; &:disabled { opacity: 0.5; cursor: not-allowed; } }
    .btn-outline { background: transparent; border: 1.5px solid var(--border, #e2e8f0); color: var(--text-secondary, #64748b); }
    mat-dialog-content { max-height: 65vh !important; }
  `]
})
export class EmployeeDialogComponent {

  readonly data = inject<{ companyId: number }>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<EmployeeDialogComponent>);
  private employeeService = inject(EmployeeService);
  private toast = inject(ToastService);

  saving = false;

  form: EmployeeRequest = {
    companyId: this.data.companyId,
    documentType: 'CC',
    documentNumber: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    position: '',
    department: '',
    baseSalary: 0,
    hireDate: new Date().toISOString().slice(0, 10),
    contractType: 'INDEFINIDO',
    bankName: '',
    bankAccountType: '',
    bankAccountNumber: ''
  };

  save(): void {
    if (!this.form.firstName || !this.form.lastName || !this.form.documentNumber || !this.form.email || !this.form.position || !this.form.department || !this.form.baseSalary) {
      this.toast.error('Completa todos los campos obligatorios (*)');
      return;
    }
    this.saving = true;
    this.employeeService.create(this.form).subscribe({
      next: () => { this.toast.success('Empleado creado exitosamente'); this.dialogRef.close(true); },
      error: err => {
        const msg = err?.error?.validationErrors
          ? Object.values(err.error.validationErrors).join(', ')
          : (err?.error?.message ?? 'Error creando empleado');
        this.toast.error(msg);
        this.saving = false;
      }
    });
  }
}