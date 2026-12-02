import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { PAYMENT_METHODS } from '@core/models/payment.model';
import { CopCurrencyPipe } from '@shared/pipes/cop-currency.pipe';

@Component({
  selector: 'app-payment-method-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatIconModule, CopCurrencyPipe],
  template: `
    <h2 mat-dialog-title>
      <mat-icon>payment</mat-icon>
      Seleccionar medio de pago
    </h2>
    <mat-dialog-content>
      <div class="payment-info">
        <p><strong>Planilla:</strong> {{ data.planilla.code }}</p>
        <p><strong>Total neto:</strong> {{ data.planilla.totalNeto | copCurrency }}</p>
      </div>

      <div class="payment-methods">
        @for (method of paymentMethods; track method.value) {
          <button class="method-option"
                  [class.selected]="selectedMethod() === method.value"
                  (click)="selectedMethod.set(method.value)">
            <mat-icon>{{ method.icon }}</mat-icon>
            <span>{{ method.label }}</span>
            @if (selectedMethod() === method.value) {
              <mat-icon class="check">check_circle</mat-icon>
            }
          </button>
        }
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-dialog-close class="btn-cancel">Cancelar</button>
      <button class="btn-pay" [disabled]="!selectedMethod()" (click)="confirm()">
        <mat-icon>lock</mat-icon>
        Continuar al pago
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    h2 { display: flex; align-items: center; gap: 8px; margin: 0; padding: 16px 24px; }
    .payment-info {
      background: #f5f5f5; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px;
      p { margin: 4px 0; font-size: 14px; }
    }
    .payment-methods { display: flex; flex-direction: column; gap: 8px; }
    .method-option {
      display: flex; align-items: center; gap: 12px;
      padding: 14px 16px; border: 2px solid #e0e0e0; border-radius: 10px;
      background: white; cursor: pointer; font-size: 15px;
      transition: all 0.2s; text-align: left; width: 100%;
      &:hover { border-color: #90caf9; background: #f8f9ff; }
      &.selected { border-color: #1565c0; background: #e3f2fd; }
      .check { margin-left: auto; color: #1565c0; }
    }
    mat-dialog-actions { padding: 12px 24px 16px; }
    .btn-cancel {
      padding: 8px 20px; border: 1px solid #ccc; border-radius: 6px;
      background: white; cursor: pointer; margin-right: 8px;
    }
    .btn-pay {
      display: flex; align-items: center; gap: 6px;
      padding: 10px 24px; background: #1565c0; color: white;
      border: none; border-radius: 6px; cursor: pointer; font-weight: 600;
      &:disabled { opacity: 0.5; cursor: not-allowed; }
      &:hover:not(:disabled) { background: #0d47a1; }
    }
  `]
})
export class PaymentMethodDialogComponent {
  data = inject(MAT_DIALOG_DATA);
  private dialogRef = inject(MatDialogRef<PaymentMethodDialogComponent>);

  paymentMethods = PAYMENT_METHODS;
  selectedMethod = signal<string>('');

  confirm(): void {
    if (this.selectedMethod()) {
      this.dialogRef.close(this.selectedMethod());
    }
  }
}
