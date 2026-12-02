import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { PlanillaService } from '@core/services/planilla.service';
import { PaymentService } from '@core/services/payment.service';
import { ToastService } from '@core/services/toast.service';
import { CopCurrencyPipe } from '@shared/pipes/cop-currency.pipe';
import { PlanillaStatus, STATUS_TRANSITIONS } from '@core/models/planilla.model';

interface Transaction {
  id: number;
  employeeId: number;
  employeeName: string;
  type: string;
  category: string;
  concept: string;
  amount: number;
  isDeduction: boolean;
  reference: string;
}

interface EmployeeSummary {
  employeeId: number;
  employeeName: string;
  devengado: number;
  deducciones: number;
  neto: number;
  transactions: Transaction[];
  expanded: boolean;
}

interface PlanillaDetail {
  id: number;
  code: string;
  type: string;
  status: string;
  companyId: number;
  companyName: string;
  periodStart: string;
  periodEnd: string;
  paymentDate: string;
  totalDevengado: number;
  totalDeducciones: number;
  totalNeto: number;
  totalAportes: number;
  employeeCount: number;
  notes: string;
  transactions: Transaction[];
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: 'app-planilla-detail-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatIconModule, MatProgressSpinnerModule, CopCurrencyPipe],
  template: `
    <div class="detail-dialog">
      @if (loading()) {
        <div class="loading-state">
          <mat-spinner diameter="40"></mat-spinner>
          <p>Cargando planilla...</p>
        </div>
      } @else if (planilla()) {
        <!-- Header -->
        <div class="detail-header">
          <div class="header-left">
            <div class="header-icon" [attr.data-status]="planilla()!.status">
              <mat-icon>{{ getStatusIcon(planilla()!.status) }}</mat-icon>
            </div>
            <div>
              <h2>Planilla {{ planilla()!.code }}</h2>
              <p class="header-company">{{ planilla()!.companyName }}</p>
            </div>
          </div>
          <span class="status-chip" [attr.data-status]="planilla()!.status">
            {{ planilla()!.status }}
          </span>
        </div>

        <!-- Tabs -->
        <div class="tabs">
          <button class="tab" [class.active]="activeTab() === 'resumen'" (click)="activeTab.set('resumen')">
            <mat-icon>summarize</mat-icon> Resumen
          </button>
          <button class="tab" [class.active]="activeTab() === 'empleados'" (click)="activeTab.set('empleados')">
            <mat-icon>groups</mat-icon> Empleados ({{ employeeSummaries().length }})
          </button>
          <button class="tab" [class.active]="activeTab() === 'transacciones'" (click)="activeTab.set('transacciones')">
            <mat-icon>receipt_long</mat-icon> Transacciones ({{ planilla()!.transactions?.length || 0 }})
          </button>
        </div>

        <mat-dialog-content>
          <!-- TAB: Resumen -->
          @if (activeTab() === 'resumen') {
            <div class="summary-grid">
              <div class="summary-card main">
                <div class="card-header">
                  <mat-icon>payments</mat-icon>
                  <h4>Total Neto a Pagar</h4>
                </div>
                <div class="card-value big">{{ planilla()!.totalNeto | copCurrency }}</div>
              </div>

              <div class="summary-card">
                <div class="card-header"><mat-icon>trending_up</mat-icon><h4>Total Devengado</h4></div>
                <div class="card-value green">{{ planilla()!.totalDevengado | copCurrency }}</div>
              </div>

              <div class="summary-card">
                <div class="card-header"><mat-icon>trending_down</mat-icon><h4>Total Deducciones</h4></div>
                <div class="card-value red">{{ planilla()!.totalDeducciones | copCurrency }}</div>
              </div>

              <div class="summary-card">
                <div class="card-header"><mat-icon>account_balance</mat-icon><h4>Aportes Patronales</h4></div>
                <div class="card-value blue">{{ planilla()!.totalAportes | copCurrency }}</div>
              </div>

              <div class="summary-card">
                <div class="card-header"><mat-icon>people</mat-icon><h4>Empleados</h4></div>
                <div class="card-value">{{ planilla()!.employeeCount }}</div>
              </div>
            </div>

            <!-- Detalles -->
            <div class="info-section">
              <h4><mat-icon>info</mat-icon> Información General</h4>
              <div class="info-grid">
                <div class="info-item"><span class="info-label">Código</span><span class="info-value">{{ planilla()!.code }}</span></div>
                <div class="info-item"><span class="info-label">Tipo</span><span class="info-value">{{ planilla()!.type }}</span></div>
                <div class="info-item"><span class="info-label">Período</span><span class="info-value">{{ planilla()!.periodStart }} — {{ planilla()!.periodEnd }}</span></div>
                @if (planilla()!.paymentDate) {
                  <div class="info-item"><span class="info-label">Fecha Pago</span><span class="info-value">{{ planilla()!.paymentDate }}</span></div>
                }
                @if (planilla()!.notes) {
                  <div class="info-item full"><span class="info-label">Notas</span><span class="info-value">{{ planilla()!.notes }}</span></div>
                }
              </div>
            </div>

            <!-- Distribución visual -->
            <div class="info-section">
              <h4><mat-icon>pie_chart</mat-icon> Distribución de Costos</h4>
              <div class="cost-bars">
                <div class="cost-bar-item">
                  <div class="bar-label"><span>Salarios Netos</span><span>{{ getPercent(planilla()!.totalNeto, getTotalCost()) }}%</span></div>
                  <div class="bar-track"><div class="bar-fill green" [style.width.%]="getPercent(planilla()!.totalNeto, getTotalCost())"></div></div>
                </div>
                <div class="cost-bar-item">
                  <div class="bar-label"><span>Deducciones Empleado</span><span>{{ getPercent(planilla()!.totalDeducciones, getTotalCost()) }}%</span></div>
                  <div class="bar-track"><div class="bar-fill red" [style.width.%]="getPercent(planilla()!.totalDeducciones, getTotalCost())"></div></div>
                </div>
                <div class="cost-bar-item">
                  <div class="bar-label"><span>Aportes Patronales</span><span>{{ getPercent(planilla()!.totalAportes, getTotalCost()) }}%</span></div>
                  <div class="bar-track"><div class="bar-fill blue" [style.width.%]="getPercent(planilla()!.totalAportes, getTotalCost())"></div></div>
                </div>
              </div>
            </div>
          }

          <!-- TAB: Empleados -->
          @if (activeTab() === 'empleados') {
            <div class="employees-list">
              @for (emp of employeeSummaries(); track emp.employeeId) {
                <div class="employee-card" [class.expanded]="emp.expanded">
                  <div class="employee-header" (click)="emp.expanded = !emp.expanded">
                    <div class="emp-avatar">{{ emp.employeeName.charAt(0) }}</div>
                    <div class="emp-info">
                      <strong>{{ emp.employeeName }}</strong>
                      <small>ID: {{ emp.employeeId }} — {{ emp.transactions.length }} conceptos</small>
                    </div>
                    <div class="emp-amounts">
                      <span class="emp-neto">{{ emp.neto | copCurrency }}</span>
                      <small>Neto</small>
                    </div>
                    <mat-icon class="expand-icon">{{ emp.expanded ? 'expand_less' : 'expand_more' }}</mat-icon>
                  </div>

                  @if (emp.expanded) {
                    <div class="employee-detail">
                      <div class="emp-totals">
                        <div class="emp-total"><span>Devengado</span><span class="green">{{ emp.devengado | copCurrency }}</span></div>
                        <div class="emp-total"><span>Deducciones</span><span class="red">-{{ emp.deducciones | copCurrency }}</span></div>
                        <div class="emp-total highlight"><span>Neto a Pagar</span><span>{{ emp.neto | copCurrency }}</span></div>
                      </div>

                      <table class="txn-table">
                        <thead>
                          <tr><th>Concepto</th><th>Categoría</th><th>Tipo</th><th class="right">Monto</th></tr>
                        </thead>
                        <tbody>
                          @for (t of emp.transactions; track t.id) {
                            <tr>
                              <td>{{ t.concept }}</td>
                              <td><span class="cat-badge">{{ t.category }}</span></td>
                              <td><span class="type-badge" [class.deduction]="t.isDeduction">{{ t.type }}</span></td>
                              <td class="right" [class.text-red]="t.isDeduction" [class.text-green]="!t.isDeduction">
                                {{ t.isDeduction ? '-' : '' }}{{ t.amount | copCurrency }}
                              </td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  }
                </div>
              }

              @if (employeeSummaries().length === 0) {
                <div class="empty-state">
                  <mat-icon>people_outline</mat-icon>
                  <p>No hay empleados en esta planilla</p>
                </div>
              }
            </div>
          }

          <!-- TAB: Transacciones -->
          @if (activeTab() === 'transacciones') {
            <div class="txn-filters">
              <input type="text" [(ngModel)]="txnFilter" placeholder="Buscar por empleado o concepto..." class="filter-input">
              <select [(ngModel)]="txnTypeFilter" class="filter-select">
                <option value="">Todos los tipos</option>
                <option value="DEVENGADO">Devengados</option>
                <option value="DEDUCCION">Deducciones</option>
                <option value="APORTE_PATRONAL">Aportes Patronales</option>
              </select>
            </div>
            <table class="txn-table full">
              <thead>
                <tr>
                  <th>Empleado</th>
                  <th>Concepto</th>
                  <th>Categoría</th>
                  <th>Tipo</th>
                  <th class="right">Monto</th>
                </tr>
              </thead>
              <tbody>
                @for (t of filteredTransactions(); track t.id) {
                  <tr>
                    <td class="emp-name">{{ t.employeeName }}</td>
                    <td>{{ t.concept }}</td>
                    <td><span class="cat-badge">{{ t.category }}</span></td>
                    <td><span class="type-badge" [class.deduction]="t.isDeduction">{{ t.type }}</span></td>
                    <td class="right" [class.text-red]="t.isDeduction" [class.text-green]="!t.isDeduction">
                      {{ t.isDeduction ? '-' : '' }}{{ t.amount | copCurrency }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
            <div class="txn-count">{{ filteredTransactions().length }} transacciones</div>
          }
        </mat-dialog-content>

        <!-- Actions con cambio de estado -->
        <mat-dialog-actions>
          <div class="actions-left">
            @if (statusButtons().length > 0) {
              <div class="status-change">
                <label>Cambiar estado a:</label>
                <div class="status-buttons">
                  @for (s of statusButtons(); track s) {
                    <button class="status-btn" [attr.data-status]="s" (click)="changeStatus(s)" [disabled]="changingStatus()">
                      <mat-icon>{{ getStatusIcon(s) }}</mat-icon>
                      {{ s }}
                    </button>
                  }
                </div>
              </div>
            }
            @if (planilla()!.status === 'APROBADA') {
              <button class="btn btn-pay" (click)="initiatePayment()" [disabled]="changingStatus()">
                <mat-icon>payment</mat-icon> Procesar Pago
              </button>
            }
          </div>
          <button class="btn btn-outline" (click)="dialogRef.close(changed)">Cerrar</button>
        </mat-dialog-actions>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .detail-dialog { min-height: 300px; }

    .loading-state {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 60px 24px; gap: 16px;
      p { color: var(--text-secondary, #64748b); font-size: 14px; }
    }

    /* Header */
    .detail-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 20px 24px 12px;
    }
    .header-left { display: flex; align-items: center; gap: 14px; }
    .header-icon {
      width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center;
      mat-icon { font-size: 22px; width: 22px; height: 22px; color: white; }
    }
    .header-icon[data-status="BORRADOR"] { background: #64748b; }
    .header-icon[data-status="EN_REVISION"] { background: #2563eb; }
    .header-icon[data-status="APROBADA"] { background: #059669; }
    .header-icon[data-status="PAGADA"] { background: #7c3aed; }
    .header-icon[data-status="ANULADA"] { background: #dc2626; }
    .detail-header h2 { margin: 0; font-size: 18px; font-weight: 700; color: var(--text, #1e293b); }
    .header-company { margin: 2px 0 0; font-size: 13px; color: var(--text-secondary, #64748b); }
    .status-chip {
      padding: 6px 14px; border-radius: 20px; font-size: 12px; font-weight: 700; letter-spacing: 0.5px;
    }
    .status-chip[data-status="BORRADOR"] { background: #f1f5f9; color: #475569; }
    .status-chip[data-status="EN_REVISION"] { background: #dbeafe; color: #1d4ed8; }
    .status-chip[data-status="APROBADA"] { background: #dcfce7; color: #15803d; }
    .status-chip[data-status="PAGADA"] { background: #f3e8ff; color: #7c3aed; }
    .status-chip[data-status="ANULADA"] { background: #fee2e2; color: #dc2626; }

    /* Tabs */
    .tabs {
      display: flex; gap: 0; padding: 0 24px; border-bottom: 2px solid #f1f5f9;
    }
    .tab {
      display: flex; align-items: center; gap: 6px; padding: 10px 16px; border: none; background: none;
      font-size: 13px; font-weight: 600; color: #94a3b8; cursor: pointer;
      border-bottom: 2px solid transparent; margin-bottom: -2px; transition: all 0.2s;
      mat-icon { font-size: 16px; width: 16px; height: 16px; }
      &:hover { color: #475569; }
      &.active { color: #1a237e; border-bottom-color: #1a237e; }
    }

    mat-dialog-content { padding: 16px 24px !important; max-height: 50vh; }

    /* Summary grid */
    .summary-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px; }
    .summary-card {
      padding: 14px 16px; border: 1px solid #e2e8f0; border-radius: 10px; background: #fafbfc;
      &.main { grid-column: 1 / -1; background: linear-gradient(135deg, #1a237e, #3949ab); border: none; color: white;
        .card-header mat-icon { color: rgba(white, 0.7); } h4 { color: rgba(white, 0.85); }
      }
    }
    .card-header { display: flex; align-items: center; gap: 8px; margin-bottom: 6px;
      mat-icon { font-size: 16px; width: 16px; height: 16px; color: #94a3b8; }
      h4 { margin: 0; font-size: 11px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
    }
    .card-value { font-size: 18px; font-weight: 700; color: var(--text, #1e293b);
      &.big { font-size: 26px; color: white; }
      &.green { color: #059669; } &.red { color: #dc2626; } &.blue { color: #2563eb; }
    }

    /* Info section */
    .info-section { margin-bottom: 20px;
      h4 { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 700; color: var(--text, #1e293b);
        margin: 0 0 10px; padding-bottom: 8px; border-bottom: 1px solid #f1f5f9;
        mat-icon { font-size: 16px; width: 16px; height: 16px; color: #3949ab; }
      }
    }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; }
    .info-item { display: flex; flex-direction: column; gap: 2px; &.full { grid-column: 1 / -1; } }
    .info-label { font-size: 11px; color: #94a3b8; font-weight: 600; text-transform: uppercase; letter-spacing: 0.3px; }
    .info-value { font-size: 13px; color: var(--text, #1e293b); font-weight: 500; }

    /* Cost bars */
    .cost-bars { display: flex; flex-direction: column; gap: 10px; }
    .cost-bar-item { }
    .bar-label { display: flex; justify-content: space-between; font-size: 12px; color: #64748b; margin-bottom: 4px; font-weight: 500; }
    .bar-track { height: 8px; background: #f1f5f9; border-radius: 4px; overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 4px; transition: width 0.6s ease;
      &.green { background: #059669; } &.red { background: #dc2626; } &.blue { background: #2563eb; }
    }

    /* Employee list */
    .employees-list { display: flex; flex-direction: column; gap: 8px; }
    .employee-card {
      border: 1.5px solid #e2e8f0; border-radius: 10px; overflow: hidden; transition: all 0.2s;
      &.expanded { border-color: #3949ab; }
    }
    .employee-header {
      display: flex; align-items: center; gap: 12px; padding: 12px 16px; cursor: pointer;
      &:hover { background: #f8fafc; }
    }
    .emp-avatar {
      width: 36px; height: 36px; border-radius: 50%; background: #3949ab; color: white;
      display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px; flex-shrink: 0;
    }
    .emp-info { flex: 1; min-width: 0;
      strong { font-size: 13px; display: block; color: var(--text, #1e293b); }
      small { font-size: 11px; color: #94a3b8; }
    }
    .emp-amounts { text-align: right;
      .emp-neto { font-size: 15px; font-weight: 700; color: var(--text, #1e293b); display: block; }
      small { font-size: 10px; color: #94a3b8; text-transform: uppercase; }
    }
    .expand-icon { color: #94a3b8; font-size: 20px; width: 20px; height: 20px; transition: transform 0.2s; }

    .employee-detail { padding: 0 16px 16px; border-top: 1px solid #f1f5f9; }
    .emp-totals { display: flex; gap: 16px; padding: 12px 0; }
    .emp-total { display: flex; flex-direction: column; gap: 2px;
      span:first-child { font-size: 11px; color: #94a3b8; font-weight: 600; text-transform: uppercase; }
      span:last-child { font-size: 14px; font-weight: 700; }
      &.highlight span:last-child { color: #1a237e; }
    }
    .green { color: #059669; } .red { color: #dc2626; }

    /* Transaction table */
    .txn-table { width: 100%; border-collapse: collapse; font-size: 12px;
      &.full { margin-top: 8px; }
      th { text-align: left; padding: 8px 10px; background: #f8fafc; color: #64748b; font-weight: 600; font-size: 11px;
        text-transform: uppercase; letter-spacing: 0.3px; border-bottom: 1px solid #e2e8f0; }
      td { padding: 8px 10px; border-bottom: 1px solid #f1f5f9; color: var(--text, #1e293b); }
      .right { text-align: right; }
      .emp-name { font-weight: 600; max-width: 140px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    }
    .text-red { color: #dc2626 !important; } .text-green { color: #059669 !important; }
    .cat-badge { font-size: 10px; padding: 2px 8px; border-radius: 4px; background: #f1f5f9; color: #475569; font-weight: 600; white-space: nowrap; }
    .type-badge { font-size: 10px; padding: 2px 8px; border-radius: 4px; background: #dcfce7; color: #15803d; font-weight: 600;
      &.deduction { background: #fee2e2; color: #dc2626; }
    }

    .txn-filters { display: flex; gap: 10px; margin-bottom: 8px; }
    .filter-input, .filter-select {
      padding: 8px 12px; border: 1.5px solid #e2e8f0; border-radius: 8px; font-size: 13px; font-family: inherit;
      &:focus { outline: none; border-color: #3949ab; }
    }
    .filter-input { flex: 1; }
    .filter-select { min-width: 160px; }
    .txn-count { text-align: right; font-size: 11px; color: #94a3b8; padding: 8px 0 0; }

    .empty-state {
      text-align: center; padding: 40px; color: #94a3b8;
      mat-icon { font-size: 48px; width: 48px; height: 48px; }
      p { margin: 8px 0 0; font-size: 14px; }
    }

    /* Actions */
    mat-dialog-actions {
      padding: 14px 24px 20px !important; display: flex; align-items: center; justify-content: space-between;
      border-top: 1px solid #f1f5f9;
    }
    .actions-left { flex: 1; }
    .status-change {
      label { font-size: 11px; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.3px; display: block; margin-bottom: 6px; }
    }
    .status-buttons { display: flex; gap: 8px; flex-wrap: wrap; }
    .status-btn {
      display: inline-flex; align-items: center; gap: 5px; padding: 7px 14px; border: 1.5px solid #e2e8f0;
      border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; background: white;
      transition: all 0.2s; font-family: inherit;
      mat-icon { font-size: 14px; width: 14px; height: 14px; }
      &:hover { transform: translateY(-1px); }
      &:disabled { opacity: 0.5; cursor: not-allowed; }
    }
    .status-btn[data-status="EN_REVISION"] { border-color: #93c5fd; color: #2563eb; &:hover { background: #eff6ff; } }
    .status-btn[data-status="APROBADA"] { border-color: #86efac; color: #059669; &:hover { background: #f0fdf4; } }
    .status-btn[data-status="BORRADOR"] { border-color: #cbd5e1; color: #475569; &:hover { background: #f8fafc; } }
    .status-btn[data-status="PAGADA"] { border-color: #c4b5fd; color: #7c3aed; &:hover { background: #f5f3ff; } }
    .status-btn[data-status="ANULADA"] { border-color: #fca5a5; color: #dc2626; &:hover { background: #fef2f2; } }

    .btn { padding: 10px 20px; border: none; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; font-family: inherit;
      display: inline-flex; align-items: center; gap: 6px;
      mat-icon { font-size: 16px; width: 16px; height: 16px; }
      &:disabled { opacity: 0.5; cursor: not-allowed; }
    }
    .btn-outline { background: transparent; border: 1.5px solid #e2e8f0; color: var(--text-secondary, #64748b); &:hover { border-color: #94a3b8; } }
    .btn-pay { background: linear-gradient(135deg, #7c3aed, #9333ea); color: white; margin-top: 10px;
      &:hover { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(124, 58, 237, 0.3); }
    }
  `]
})
export class PlanillaDetailDialogComponent implements OnInit {
  readonly data = inject<{ planillaId: number }>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<PlanillaDetailDialogComponent>);
  private planillaService = inject(PlanillaService);
  private paymentService = inject(PaymentService);
  private router = inject(Router);
  private toast = inject(ToastService);

  planilla = signal<PlanillaDetail | null>(null);
  employeeSummaries = signal<EmployeeSummary[]>([]);
  loading = signal(true);
  changingStatus = signal(false);
  activeTab = signal<'resumen' | 'empleados' | 'transacciones'>('resumen');
  statusButtons = signal<PlanillaStatus[]>([]);

  availableStatuses: PlanillaStatus[] = [];
  changed = false;

  txnFilter = '';
  txnTypeFilter = '';

  ngOnInit(): void {
    this.loadPlanilla();
  }

  loadPlanilla(): void {
    this.loading.set(true);
    this.planillaService.getById(this.data.planillaId).subscribe({
      next: (p: any) => {
        this.planilla.set(p);
        this.availableStatuses = STATUS_TRANSITIONS[p.status] || [];
        // PAGADA goes through payment gateway, not direct status change
        this.statusButtons.set(this.availableStatuses.filter(s => s !== 'PAGADA'));
        this.buildEmployeeSummaries(p.transactions || []);
        this.loading.set(false);
      },
      error: () => {
        this.toast.error('Error cargando planilla');
        this.loading.set(false);
      }
    });
  }

  buildEmployeeSummaries(transactions: Transaction[]): void {
    const map = new Map<number, EmployeeSummary>();
    for (const t of transactions) {
      if (!map.has(t.employeeId)) {
        map.set(t.employeeId, {
          employeeId: t.employeeId,
          employeeName: t.employeeName,
          devengado: 0, deducciones: 0, neto: 0,
          transactions: [], expanded: false
        });
      }
      const emp = map.get(t.employeeId)!;
      emp.transactions.push(t);
      if (t.isDeduction) {
        emp.deducciones += t.amount;
      } else if (t.type !== 'APORTE_PATRONAL') {
        emp.devengado += t.amount;
      }
    }
    map.forEach(emp => emp.neto = emp.devengado - emp.deducciones);
    this.employeeSummaries.set(Array.from(map.values()).sort((a, b) => a.employeeName.localeCompare(b.employeeName)));
  }

  filteredTransactions(): Transaction[] {
    let txns = this.planilla()?.transactions || [];
    if (this.txnFilter) {
      const q = this.txnFilter.toLowerCase();
      txns = txns.filter(t => t.employeeName.toLowerCase().includes(q) || t.concept.toLowerCase().includes(q));
    }
    if (this.txnTypeFilter) {
      txns = txns.filter(t => t.type === this.txnTypeFilter);
    }
    return txns;
  }

  getTotalCost(): number {
    const p = this.planilla();
    return p ? (p.totalNeto + p.totalDeducciones + p.totalAportes) : 1;
  }

  getPercent(value: number, total: number): number {
    return total > 0 ? Math.round((value / total) * 100) : 0;
  }

  getStatusIcon(status: string): string {
    const icons: Record<string, string> = {
      BORRADOR: 'edit_note', EN_REVISION: 'rate_review', APROBADA: 'check_circle',
      PAGADA: 'paid', ANULADA: 'cancel'
    };
    return icons[status] || 'help';
  }

  changeStatus(newStatus: PlanillaStatus): void {
    this.changingStatus.set(true);
    this.planillaService.changeStatus(this.data.planillaId, newStatus).subscribe({
      next: () => {
        this.toast.success(`Estado cambiado a ${newStatus}`);
        this.changingStatus.set(false);
        // Close dialog and tell parent to reload the list
        this.dialogRef.close({ action: 'statusChanged', planillaId: this.data.planillaId, newStatus });
      },
      error: (err: any) => {
        this.toast.error(err?.error?.message ?? 'Error cambiando estado');
        this.changingStatus.set(false);
      }
    });
  }

  initiatePayment(): void {
    this.dialogRef.close({ action: 'pay', planillaId: this.data.planillaId });
  }
}