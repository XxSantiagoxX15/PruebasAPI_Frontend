import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { PlanillaService } from '@core/services/planilla.service';
import { ToastService } from '@core/services/toast.service';
import { Planilla, PlanillaStatus, STATUS_TRANSITIONS } from '@core/models/planilla.model';

@Component({
  selector: 'app-status-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Cambiar Estado — Planilla #{{ data.planilla.id }}</h2>
    <mat-dialog-content>
      <p style="margin-bottom:16px;font-size:13px;">
        Estado actual: <span class="status-badge" [ngClass]="'status-' + data.planilla.status.toLowerCase()">{{ data.planilla.status }}</span>
      </p>
      <div class="form-group"><label>Nuevo Estado</label>
        <select [(ngModel)]="newStatus">
          @for (s of availableStatuses; track s) {
            <option [value]="s">{{ s }}</option>
          }
        </select>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button class="btn btn-outline" (click)="dialogRef.close()">Cancelar</button>
      <button class="btn btn-primary" (click)="change()" [disabled]="saving">Cambiar</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .form-group { margin-bottom: 16px; }
    .form-group label { display: block; font-size: 13px; font-weight: 500; color: var(--text-secondary); margin-bottom: 6px; }
    .form-group select { width: 100%; padding: 10px 14px; border: 1px solid var(--border); border-radius: 8px; font-size: 14px; font-family: inherit; }
    .btn { padding: 10px 20px; border: none; border-radius: 8px; font-size: 14px; font-weight: 500; cursor: pointer; font-family: inherit; }
    .btn-primary { background: var(--primary); color: #fff; }
    .btn-outline { background: transparent; border: 1px solid var(--border); }
  `]
})
export class StatusDialogComponent {
  readonly data = inject<{ planilla: Planilla }>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<StatusDialogComponent>);
  private planillaService = inject(PlanillaService);
  private toast = inject(ToastService);

  availableStatuses = STATUS_TRANSITIONS[this.data.planilla.status] || [];
  newStatus: PlanillaStatus = this.availableStatuses[0] ?? 'ANULADA';
  saving = false;

  change(): void {
    this.saving = true;
    this.planillaService.changeStatus(this.data.planilla.id, this.newStatus).subscribe({
      next: () => { this.toast.success('Estado actualizado'); this.dialogRef.close(true); },
      error: err => { this.toast.error(err?.error?.message ?? 'Error'); this.saving = false; }
    });
  }
}
