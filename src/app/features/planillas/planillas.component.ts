import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { PlanillaService } from '@core/services/planilla.service';
import { PaymentService } from '@core/services/payment.service';
import { ToastService } from '@core/services/toast.service';
import { CopCurrencyPipe } from '@shared/pipes/cop-currency.pipe';
import { Planilla, PlanillaStatus, STATUS_TRANSITIONS } from '@core/models/planilla.model';
import { PAYMENT_METHODS } from '@core/models/payment.model';
import { GeneratePlanillaDialogComponent } from './generate-dialog.component';
import { StatusDialogComponent } from './status-dialog.component';
import { PlanillaDetailDialogComponent } from './planilla-detail-dialog.component';
import { PaymentMethodDialogComponent } from './payment-method-dialog.component';

@Component({
  selector: 'app-planillas',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatDialogModule, MatProgressSpinnerModule, CopCurrencyPipe],
  templateUrl: './planillas.component.html'
})
export class PlanillasComponent implements OnInit {

  private planillaService = inject(PlanillaService);
  private paymentService = inject(PaymentService);
  private dialog = inject(MatDialog);
  private router = inject(Router);
  private toast = inject(ToastService);

  planillas = signal<Planilla[]>([]);
  loading = signal(true);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.planillaService.getAll().subscribe({
      next: list => { this.planillas.set(list); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  openGenerate(): void {
    const ref = this.dialog.open(GeneratePlanillaDialogComponent, { width: '720px', maxHeight: '90vh' });
    ref.afterClosed().subscribe(r => { if (r) this.load(); });
  }

  openStatus(planilla: Planilla): void {
    const ref = this.dialog.open(PlanillaDetailDialogComponent, {
      width: '800px',
      maxHeight: '90vh',
      data: { planillaId: planilla.id }
    });
    ref.afterClosed().subscribe((r: any) => {
      if (r?.action === 'pay') {
        // User clicked "Procesar Pago" — reload list first, then pay with fresh data
        this.planillaService.getAll().subscribe(list => {
          this.planillas.set(list);
          const fresh = list.find(pl => pl.id === r.planillaId);
          if (fresh) this.openPayment(fresh);
        });
      } else if (r?.action === 'statusChanged' || r === true) {
        // Status changed in dialog — reload list to reflect new status
        this.load();
      }
    });
  }

  openPayment(planilla: Planilla): void {
    if (planilla.status !== 'APROBADA') {
      this.toast.error('Solo se pueden pagar planillas en estado APROBADA');
      return;
    }
    // Navigate to payment gateway with planilla ID — method selection is inside the gateway
    this.loading.set(true);
    this.paymentService.initiatePayment({
      planillaId: planilla.id,
      paymentMethod: 'PENDING',
      returnUrl: window.location.origin + '/planillas'
    }).subscribe({
      next: (response) => {
        this.loading.set(false);
        this.router.navigate(['/payment-gateway', response.paymentSessionId]);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.error(err.error?.message || 'Error al iniciar el pago');
      }
    });
  }
}