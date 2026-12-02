import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { PlanillaService } from '@core/services/planilla.service';
import { CompanyService } from '@core/services/company.service';
import { ToastService } from '@core/services/toast.service';
import { Company } from '@core/models/company.model';
import {
  TIPOS_PLANILLA, TIPOS_APORTANTE, TIPOS_NOMINA,
  FORMAS_PRESENTACION, NovedadConfig
} from '@core/models/planilla.model';

@Component({
  selector: 'app-generate-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    <div class="dialog-header">
      <div class="header-icon"><mat-icon>receipt_long</mat-icon></div>
      <div>
        <h2>Generar Planilla de Nómina</h2>
        <p class="header-sub">Sistema Integrado de Liquidación de Aportes — PILA</p>
      </div>
    </div>

    <!-- Stepper -->
    <div class="stepper">
      @for (s of steps; track s.num; let i = $index) {
        <div class="step" [class.active]="step() === s.num" [class.done]="step() > s.num" (click)="goStep(s.num)">
          <div class="step-circle">
            @if (step() > s.num) { <mat-icon>check</mat-icon> } @else { {{ s.num }} }
          </div>
          <span class="step-label">{{ s.label }}</span>
        </div>
        @if (i < steps.length - 1) { <div class="step-line" [class.done]="step() > s.num"></div> }
      }
    </div>

    <mat-dialog-content>
      <!-- PASO 1: Empresa y Periodo -->
      @if (step() === 1) {
        <div class="section">
          <h3><mat-icon>business</mat-icon> Empresa y Período</h3>

          <div class="form-row">
            <div class="form-group flex-2">
              <label>Empresa / Razón Social <span class="req">*</span></label>
              <select [(ngModel)]="companyId" class="select-pro">
                <option [ngValue]="0" disabled>-- Seleccione empresa --</option>
                @for (c of companies(); track c.id) {
                  <option [ngValue]="c.id">{{ c.name }} — NIT {{ c.nit }}</option>
                }
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Período de Cotización <span class="req">*</span></label>
              <input type="month" [(ngModel)]="period" class="input-pro">
              <span class="hint">Mes y año de la liquidación</span>
            </div>
            <div class="form-group">
              <label>Fecha Límite Pago Aportes</label>
              <input type="date" [(ngModel)]="fechaPagoAportes" class="input-pro">
              <span class="hint">Según calendario PILA vigente</span>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Sucursal / Centro de Costo</label>
              <input type="text" [(ngModel)]="sucursal" placeholder="Ej: Principal, Bogotá-Norte" class="input-pro">
            </div>
            <div class="form-group">
              <label>Forma de Presentación</label>
              <div class="radio-group">
                @for (f of formasPresentacion; track f.code) {
                  <label class="radio-card" [class.active]="formaPresentacion === f.code" (click)="formaPresentacion = f.code">
                    <input type="radio" name="forma" [value]="f.code" [(ngModel)]="formaPresentacion">
                    <strong>{{ f.name }}</strong>
                    <small>{{ f.desc }}</small>
                  </label>
                }
              </div>
            </div>
          </div>
        </div>
      }

      <!-- PASO 2: Tipo Planilla y Aportante -->
      @if (step() === 2) {
        <div class="section">
          <h3><mat-icon>description</mat-icon> Tipo de Planilla — PILA</h3>
          <div class="tipo-grid">
            @for (t of tiposPlanilla; track t.code) {
              <div class="tipo-card" [class.active]="tipoPlanilla === t.code" (click)="tipoPlanilla = t.code">
                <div class="tipo-code">{{ t.code }}</div>
                <div class="tipo-info">
                  <strong>{{ t.name }}</strong>
                  <small>{{ t.desc }}</small>
                </div>
                @if (tipoPlanilla === t.code) { <mat-icon class="check-icon">check_circle</mat-icon> }
              </div>
            }
          </div>
        </div>

        <div class="section">
          <h3><mat-icon>badge</mat-icon> Tipo de Aportante</h3>
          <select [(ngModel)]="tipoAportante" class="select-pro">
            @for (a of tiposAportante; track a.code) {
              <option [value]="a.code">{{ a.code }} — {{ a.name }}</option>
            }
          </select>
          <span class="hint">Clasificación según Resolución 2388 de 2016 — Ministerio de Salud</span>
        </div>

        <div class="section">
          <h3><mat-icon>payments</mat-icon> Tipo de Nómina</h3>
          <div class="nomina-cards">
            @for (n of tiposNomina; track n.code) {
              <div class="nomina-card" [class.active]="tipoNomina === n.code" (click)="tipoNomina = n.code">
                <mat-icon>{{ n.icon }}</mat-icon>
                <strong>{{ n.name }}</strong>
                <p>{{ n.desc }}</p>
                @if (tipoNomina === n.code) { <div class="card-check"><mat-icon>check</mat-icon></div> }
              </div>
            }
          </div>

          @if (tipoNomina === 'INTEGRAL') {
            <div class="info-box warn">
              <mat-icon>info</mat-icon>
              <div>
                <strong>Salario Integral (Art. 132 CST)</strong>
                <p>El salario integral debe ser ≥ 13 SMLMV (2024: $16,900,000). Incluye factor prestacional del 30%.
                   Base de cotización: 70% del salario integral. No genera prestaciones sociales adicionales.</p>
              </div>
            </div>
          }
        </div>
      }

      <!-- PASO 3: Novedades y Configuración -->
      @if (step() === 3) {
        <div class="section">
          <h3><mat-icon>tune</mat-icon> Novedades a Incluir</h3>
          <p class="section-desc">Seleccione las novedades que aplican para este período de liquidación</p>

          <div class="novedades-grid">
            <label class="novedad-item" [class.active]="novedades.incapacidades">
              <input type="checkbox" [(ngModel)]="novedades.incapacidades">
              <mat-icon>local_hospital</mat-icon>
              <div>
                <strong>Incapacidades</strong>
                <small>EPS, ARL — EG, AT, EL</small>
              </div>
            </label>

            <label class="novedad-item" [class.active]="novedades.licencias">
              <input type="checkbox" [(ngModel)]="novedades.licencias">
              <mat-icon>event_available</mat-icon>
              <div>
                <strong>Licencias</strong>
                <small>Maternidad, paternidad, luto, calamidad</small>
              </div>
            </label>

            <label class="novedad-item" [class.active]="novedades.vacaciones">
              <input type="checkbox" [(ngModel)]="novedades.vacaciones">
              <mat-icon>beach_access</mat-icon>
              <div>
                <strong>Vacaciones</strong>
                <small>Disfrutadas y compensadas</small>
              </div>
            </label>

            <label class="novedad-item" [class.active]="novedades.horasExtras">
              <input type="checkbox" [(ngModel)]="novedades.horasExtras">
              <mat-icon>schedule</mat-icon>
              <div>
                <strong>Horas Extras</strong>
                <small>Diurnas, nocturnas, dominicales, festivas</small>
              </div>
            </label>

            <label class="novedad-item" [class.active]="novedades.recargosNocturnos">
              <input type="checkbox" [(ngModel)]="novedades.recargosNocturnos">
              <mat-icon>nightlight</mat-icon>
              <div>
                <strong>Recargos Nocturnos</strong>
                <small>35% sobre hora ordinaria (9pm-6am)</small>
              </div>
            </label>

            <label class="novedad-item" [class.active]="novedades.comisiones">
              <input type="checkbox" [(ngModel)]="novedades.comisiones">
              <mat-icon>trending_up</mat-icon>
              <div>
                <strong>Comisiones</strong>
                <small>Variables del período</small>
              </div>
            </label>

            <label class="novedad-item" [class.active]="novedades.bonificaciones">
              <input type="checkbox" [(ngModel)]="novedades.bonificaciones">
              <mat-icon>card_giftcard</mat-icon>
              <div>
                <strong>Bonificaciones</strong>
                <small>Salariales y no salariales</small>
              </div>
            </label>

            <label class="novedad-item" [class.active]="novedades.libranzas">
              <input type="checkbox" [(ngModel)]="novedades.libranzas">
              <mat-icon>account_balance</mat-icon>
              <div>
                <strong>Libranzas</strong>
                <small>Créditos de libranza vigentes</small>
              </div>
            </label>

            <label class="novedad-item" [class.active]="novedades.embargos">
              <input type="checkbox" [(ngModel)]="novedades.embargos">
              <mat-icon>gavel</mat-icon>
              <div>
                <strong>Embargos Judiciales</strong>
                <small>Alimentos, cooperativos, otros</small>
              </div>
            </label>

            <label class="novedad-item" [class.active]="novedades.retroactivos">
              <input type="checkbox" [(ngModel)]="novedades.retroactivos">
              <mat-icon>history</mat-icon>
              <div>
                <strong>Retroactivos</strong>
                <small>Ajustes salariales, incrementos</small>
              </div>
            </label>
          </div>
        </div>

        <div class="section">
          <h3><mat-icon>note</mat-icon> Observaciones</h3>
          <textarea [(ngModel)]="notes" rows="3" class="input-pro textarea-pro"
            placeholder="Notas adicionales para esta liquidación..."></textarea>
        </div>
      }

      <!-- PASO 4: Resumen y Confirmar -->
      @if (step() === 4) {
        <div class="section">
          <h3><mat-icon>fact_check</mat-icon> Resumen de Liquidación</h3>
          <div class="summary-card">
            <div class="summary-row">
              <span class="summary-label">Empresa</span>
              <span class="summary-value">{{ getCompanyName() }}</span>
            </div>
            <div class="summary-row">
              <span class="summary-label">Período</span>
              <span class="summary-value">{{ period }}</span>
            </div>
            <div class="summary-row">
              <span class="summary-label">Tipo Planilla</span>
              <span class="summary-value chip">{{ tipoPlanilla }} — {{ getTipoPlanillaName() }}</span>
            </div>
            <div class="summary-row">
              <span class="summary-label">Tipo Aportante</span>
              <span class="summary-value">{{ tipoAportante }} — {{ getTipoAportanteName() }}</span>
            </div>
            <div class="summary-row">
              <span class="summary-label">Tipo Nómina</span>
              <span class="summary-value chip accent">{{ getTipoNominaName() }}</span>
            </div>
            <div class="summary-row">
              <span class="summary-label">Presentación</span>
              <span class="summary-value">{{ getFormaPresentacionName() }}</span>
            </div>
            @if (sucursal) {
              <div class="summary-row">
                <span class="summary-label">Sucursal</span>
                <span class="summary-value">{{ sucursal }}</span>
              </div>
            }
            @if (fechaPagoAportes) {
              <div class="summary-row">
                <span class="summary-label">Fecha Pago Aportes</span>
                <span class="summary-value">{{ fechaPagoAportes }}</span>
              </div>
            }

            <div class="summary-divider"></div>

            <div class="summary-row">
              <span class="summary-label">Novedades activas</span>
              <span class="summary-value">{{ getActiveNovedadesCount() }} de 10</span>
            </div>
            <div class="novedades-tags">
              @for (n of getActiveNovedades(); track n) {
                <span class="tag">{{ n }}</span>
              }
              @if (getActiveNovedadesCount() === 0) {
                <span class="tag muted">Ninguna novedad seleccionada</span>
              }
            </div>

            @if (notes) {
              <div class="summary-divider"></div>
              <div class="summary-row">
                <span class="summary-label">Observaciones</span>
                <span class="summary-value">{{ notes }}</span>
              </div>
            }
          </div>

          <div class="info-box info">
            <mat-icon>info</mat-icon>
            <div>
              <strong>Bases de cotización a aplicar</strong>
              <p>Pensión: 16% — Salud: 12.5% — ARL: según clase de riesgo — Parafiscales: 9%
                (SENA 2%, ICBF 3%, CCF 4%). Fondo de Solidaridad Pensional aplica si IBC > 4 SMLMV.</p>
            </div>
          </div>
        </div>
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button class="btn btn-outline" (click)="dialogRef.close()">Cancelar</button>
      @if (step() > 1) {
        <button class="btn btn-outline" (click)="prevStep()">
          <mat-icon>arrow_back</mat-icon> Anterior
        </button>
      }
      @if (step() < 4) {
        <button class="btn btn-primary" (click)="nextStep()" [disabled]="!canAdvance()">
          Siguiente <mat-icon>arrow_forward</mat-icon>
        </button>
      } @else {
        <button class="btn btn-success" (click)="generate()" [disabled]="saving">
          @if (saving) {
            <mat-spinner diameter="18"></mat-spinner> Generando...
          } @else {
            <mat-icon>play_circle</mat-icon> Generar Planilla
          }
        </button>
      }
    </mat-dialog-actions>
  `,
  styles: [`
    :host { display: block; }

    /* Header */
    .dialog-header {
      display: flex; align-items: center; gap: 16px;
      padding: 20px 24px 12px; border-bottom: 1px solid var(--border, #e2e8f0);
    }
    .header-icon {
      width: 48px; height: 48px; border-radius: 12px;
      background: linear-gradient(135deg, #1a237e, #3949ab);
      display: flex; align-items: center; justify-content: center;
      mat-icon { color: white; font-size: 24px; width: 24px; height: 24px; }
    }
    .dialog-header h2 { margin: 0; font-size: 18px; font-weight: 700; color: var(--text, #1e293b); }
    .header-sub { margin: 2px 0 0; font-size: 12px; color: var(--text-secondary, #64748b); letter-spacing: 0.3px; }

    /* Stepper */
    .stepper {
      display: flex; align-items: center; padding: 16px 24px;
      gap: 0; justify-content: center;
    }
    .step {
      display: flex; flex-direction: column; align-items: center; gap: 4px; cursor: pointer;
      min-width: 70px;
    }
    .step-circle {
      width: 32px; height: 32px; border-radius: 50%; border: 2px solid #cbd5e1;
      display: flex; align-items: center; justify-content: center;
      font-size: 13px; font-weight: 700; color: #94a3b8; transition: all 0.2s;
      mat-icon { font-size: 16px; width: 16px; height: 16px; }
    }
    .step.active .step-circle { border-color: #1a237e; background: #1a237e; color: white; }
    .step.done .step-circle { border-color: #059669; background: #059669; color: white; }
    .step-label { font-size: 11px; color: #94a3b8; font-weight: 600; white-space: nowrap; }
    .step.active .step-label { color: #1a237e; }
    .step.done .step-label { color: #059669; }
    .step-line { flex: 1; height: 2px; background: #e2e8f0; min-width: 24px; max-width: 60px; margin-top: -12px; }
    .step-line.done { background: #059669; }

    /* Content */
    mat-dialog-content { padding: 0 24px 16px !important; max-height: 55vh; }
    .section { margin-bottom: 20px; }
    .section h3 {
      display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 700;
      color: var(--text, #1e293b); margin: 0 0 12px; padding-bottom: 8px; border-bottom: 1px solid #f1f5f9;
      mat-icon { font-size: 18px; width: 18px; height: 18px; color: #3949ab; }
    }
    .section-desc { font-size: 13px; color: var(--text-secondary, #64748b); margin: -8px 0 12px; }

    /* Form elements */
    .form-row { display: flex; gap: 16px; margin-bottom: 14px; }
    .form-row .form-group { flex: 1; }
    .flex-2 { flex: 2 !important; }
    .form-group { margin-bottom: 0; }
    .form-group label {
      display: block; font-size: 12px; font-weight: 600; color: var(--text, #1e293b);
      margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.4px;
    }
    .req { color: #ef4444; }
    .hint { font-size: 11px; color: var(--text-secondary, #94a3b8); margin-top: 4px; display: block; }

    .input-pro, .select-pro {
      width: 100%; padding: 10px 14px; border: 1.5px solid #e2e8f0; border-radius: 8px;
      font-size: 14px; font-family: inherit; color: var(--text, #1e293b);
      background: var(--surface, #fff); transition: border-color 0.2s, box-shadow 0.2s; box-sizing: border-box;
      &:focus { outline: none; border-color: #3949ab; box-shadow: 0 0 0 3px rgba(57,73,171,0.1); }
    }
    .select-pro { cursor: pointer; appearance: auto; }
    .textarea-pro { resize: vertical; min-height: 60px; }

    /* Radio cards */
    .radio-group { display: flex; gap: 10px; }
    .radio-card {
      flex: 1; display: flex; flex-direction: column; gap: 2px; padding: 10px 14px;
      border: 1.5px solid #e2e8f0; border-radius: 8px; cursor: pointer; transition: all 0.2s;
      input { display: none; }
      strong { font-size: 13px; color: var(--text, #1e293b); }
      small { font-size: 11px; color: var(--text-secondary, #64748b); }
      &.active { border-color: #3949ab; background: rgba(57,73,171,0.04); }
      &:hover { border-color: #3949ab; }
    }

    /* Tipo planilla grid */
    .tipo-grid {
      display: grid; grid-template-columns: 1fr 1fr; gap: 8px;
      max-height: 220px; overflow-y: auto; padding-right: 4px;
    }
    .tipo-card {
      display: flex; align-items: center; gap: 10px; padding: 10px 12px;
      border: 1.5px solid #e2e8f0; border-radius: 8px; cursor: pointer; transition: all 0.2s;
      position: relative;
      &:hover { border-color: #93a3d0; background: #f8fafc; }
      &.active { border-color: #1a237e; background: rgba(26,35,126,0.04); }
    }
    .tipo-code {
      width: 32px; height: 32px; border-radius: 8px; background: #f1f5f9;
      display: flex; align-items: center; justify-content: center;
      font-weight: 800; font-size: 14px; color: #475569; flex-shrink: 0;
    }
    .tipo-card.active .tipo-code { background: #1a237e; color: white; }
    .tipo-info strong { font-size: 12px; display: block; line-height: 1.2; color: var(--text, #1e293b); }
    .tipo-info small { font-size: 10px; color: var(--text-secondary, #94a3b8); line-height: 1.3; }
    .check-icon { position: absolute; top: 6px; right: 6px; font-size: 16px; width: 16px; height: 16px; color: #059669; }

    /* Nómina cards */
    .nomina-cards { display: flex; gap: 12px; }
    .nomina-card {
      flex: 1; padding: 16px; border: 1.5px solid #e2e8f0; border-radius: 10px;
      cursor: pointer; transition: all 0.2s; text-align: center; position: relative;
      mat-icon { font-size: 28px; width: 28px; height: 28px; color: #64748b; display: block; margin: 0 auto 8px; }
      strong { font-size: 13px; display: block; margin-bottom: 4px; color: var(--text, #1e293b); }
      p { font-size: 11px; color: var(--text-secondary, #94a3b8); margin: 0; line-height: 1.3; }
      &:hover { border-color: #3949ab; transform: translateY(-1px); }
      &.active { border-color: #1a237e; background: rgba(26,35,126,0.04); box-shadow: 0 2px 8px rgba(26,35,126,0.1); }
      &.active mat-icon { color: #1a237e; }
      .card-check {
        position: absolute; top: 8px; right: 8px; width: 20px; height: 20px; border-radius: 50%;
        background: #059669; display: flex; align-items: center; justify-content: center;
        mat-icon { font-size: 14px; width: 14px; height: 14px; color: white; margin: 0; }
      }
    }

    /* Info box */
    .info-box {
      display: flex; gap: 12px; padding: 14px 16px; border-radius: 10px; margin-top: 14px;
      mat-icon { flex-shrink: 0; font-size: 20px; width: 20px; height: 20px; margin-top: 1px; }
      strong { font-size: 13px; display: block; margin-bottom: 4px; }
      p { font-size: 12px; margin: 0; line-height: 1.5; }
      &.warn { background: #fffbeb; border: 1px solid #fde68a; mat-icon { color: #d97706; } strong { color: #92400e; } p { color: #78350f; } }
      &.info { background: #eff6ff; border: 1px solid #bfdbfe; mat-icon { color: #2563eb; } strong { color: #1e40af; } p { color: #1e3a5f; } }
    }

    /* Novedades grid */
    .novedades-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .novedad-item {
      display: flex; align-items: center; gap: 10px; padding: 10px 14px;
      border: 1.5px solid #e2e8f0; border-radius: 8px; cursor: pointer; transition: all 0.2s;
      input { display: none; }
      mat-icon { font-size: 20px; width: 20px; height: 20px; color: #94a3b8; flex-shrink: 0; }
      strong { font-size: 12px; display: block; color: var(--text, #1e293b); }
      small { font-size: 10px; color: var(--text-secondary, #94a3b8); }
      &:hover { border-color: #93a3d0; }
      &.active { border-color: #059669; background: rgba(5,150,105,0.04); mat-icon { color: #059669; } }
    }

    /* Summary */
    .summary-card {
      background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px 20px;
    }
    .summary-row {
      display: flex; justify-content: space-between; align-items: center;
      padding: 8px 0; font-size: 13px;
    }
    .summary-label { color: var(--text-secondary, #64748b); font-weight: 500; }
    .summary-value { color: var(--text, #1e293b); font-weight: 600; text-align: right; }
    .summary-divider { height: 1px; background: #e2e8f0; margin: 6px 0; }
    .chip {
      display: inline-block; padding: 2px 10px; border-radius: 20px;
      background: #1a237e; color: white; font-size: 12px;
    }
    .chip.accent { background: #059669; }
    .novedades-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
    .tag {
      display: inline-block; padding: 3px 10px; border-radius: 6px;
      background: #e0f2fe; color: #0369a1; font-size: 11px; font-weight: 600;
    }
    .tag.muted { background: #f1f5f9; color: #94a3b8; }

    /* Actions */
    mat-dialog-actions {
      padding: 12px 24px 20px !important; gap: 10px; border-top: 1px solid #f1f5f9;
    }
    .btn {
      padding: 10px 20px; border: none; border-radius: 8px; font-size: 13px; font-weight: 600;
      cursor: pointer; font-family: inherit; display: inline-flex; align-items: center; gap: 6px;
      transition: all 0.2s;
      mat-icon { font-size: 16px; width: 16px; height: 16px; }
    }
    .btn-primary {
      background: linear-gradient(135deg, #1a237e, #3949ab); color: #fff;
      &:hover { box-shadow: 0 2px 8px rgba(26,35,126,0.3); }
      &:disabled { opacity: 0.5; cursor: not-allowed; }
    }
    .btn-success {
      background: linear-gradient(135deg, #047857, #059669); color: #fff;
      &:hover { box-shadow: 0 2px 8px rgba(5,150,105,0.3); }
      &:disabled { opacity: 0.5; cursor: not-allowed; }
      ::ng-deep .mat-mdc-progress-spinner circle { stroke: white !important; }
    }
    .btn-outline {
      background: transparent; border: 1.5px solid #e2e8f0; color: var(--text-secondary, #64748b);
      &:hover { border-color: #94a3b8; }
    }
  `]
})
export class GeneratePlanillaDialogComponent implements OnInit {
  readonly dialogRef = inject(MatDialogRef<GeneratePlanillaDialogComponent>);
  private planillaService = inject(PlanillaService);
  private companyService = inject(CompanyService);
  private toast = inject(ToastService);

  companies = signal<Company[]>([]);
  step = signal(1);
  saving = false;

  // Paso 1
  companyId = 0;
  period = new Date().toISOString().slice(0, 7);
  fechaPagoAportes = '';
  sucursal = '';
  formaPresentacion = 'U';

  // Paso 2
  tipoPlanilla = 'E';
  tipoAportante = '1';
  tipoNomina = 'NORMAL';

  // Paso 3
  novedades: NovedadConfig = {
    incapacidades: false, licencias: false, vacaciones: false,
    libranzas: false, embargos: false, retroactivos: false,
    horasExtras: true, recargosNocturnos: false, comisiones: false,
    bonificaciones: false
  };
  notes = '';

  // Catálogos
  readonly tiposPlanilla = TIPOS_PLANILLA;
  readonly tiposAportante = TIPOS_APORTANTE;
  readonly tiposNomina = TIPOS_NOMINA;
  readonly formasPresentacion = FORMAS_PRESENTACION;

  readonly steps = [
    { num: 1, label: 'Empresa' },
    { num: 2, label: 'Tipo PILA' },
    { num: 3, label: 'Novedades' },
    { num: 4, label: 'Confirmar' },
  ];

  ngOnInit(): void {
    this.companyService.getAll().subscribe({
      next: list => {
        this.companies.set(list);
        if (list.length) this.companyId = list[0].id;
      }
    });
  }

  goStep(n: number): void {
    if (n < this.step()) this.step.set(n);
  }

  nextStep(): void {
    if (this.canAdvance()) this.step.update(s => s + 1);
  }

  prevStep(): void {
    this.step.update(s => Math.max(1, s - 1));
  }

  canAdvance(): boolean {
    if (this.step() === 1) return this.companyId > 0 && !!this.period;
    return true;
  }

  getCompanyName(): string {
    return this.companies().find(c => c.id === this.companyId)?.name ?? '—';
  }

  getTipoPlanillaName(): string {
    return this.tiposPlanilla.find(t => t.code === this.tipoPlanilla)?.name ?? '';
  }

  getTipoAportanteName(): string {
    return this.tiposAportante.find(t => t.code === this.tipoAportante)?.name ?? '';
  }

  getTipoNominaName(): string {
    return this.tiposNomina.find(t => t.code === this.tipoNomina)?.name ?? '';
  }

  getFormaPresentacionName(): string {
    return this.formasPresentacion.find(f => f.code === this.formaPresentacion)?.name ?? '';
  }

  getActiveNovedadesCount(): number {
    return Object.values(this.novedades).filter(Boolean).length;
  }

  getActiveNovedades(): string[] {
    const labels: Record<string, string> = {
      incapacidades: 'Incapacidades', licencias: 'Licencias', vacaciones: 'Vacaciones',
      horasExtras: 'Horas Extras', recargosNocturnos: 'Recargos Noct.', comisiones: 'Comisiones',
      bonificaciones: 'Bonificaciones', libranzas: 'Libranzas', embargos: 'Embargos',
      retroactivos: 'Retroactivos'
    };
    return Object.entries(this.novedades)
      .filter(([_, v]) => v)
      .map(([k]) => labels[k] ?? k);
  }

  generate(): void {
    this.saving = true;
    this.planillaService.createAndGenerate({
      companyId: this.companyId,
      period: this.period,
      notes: this.notes,
      tipoPlanilla: this.tipoPlanilla,
      tipoAportante: this.tipoAportante,
      tipoNomina: this.tipoNomina,
      sucursal: this.sucursal,
      formaPresentacion: this.formaPresentacion,
      fechaPagoAportes: this.fechaPagoAportes,
      incluirNovedades: this.getActiveNovedadesCount() > 0,
      novedades: this.novedades
    }).subscribe({
      next: () => { this.toast.success('Planilla de nómina generada exitosamente'); this.dialogRef.close(true); },
      error: (err: any) => { this.toast.error(err?.error?.message ?? 'Error generando planilla'); this.saving = false; }
    });
  }
}