import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { forkJoin } from 'rxjs';
import { CompanyService } from '@core/services/company.service';
import { PlanillaService } from '@core/services/planilla.service';
import { AuthService } from '@core/services/auth.service';
import { CopCurrencyPipe } from '@shared/pipes/cop-currency.pipe';
import { Company } from '@core/models/company.model';
import { Planilla } from '@core/models/planilla.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatProgressSpinnerModule, CopCurrencyPipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {

  private companyService = inject(CompanyService);
  private planillaService = inject(PlanillaService);
  readonly auth = inject(AuthService);

  companies = signal<Company[]>([]);
  planillas = signal<Planilla[]>([]);
  loading = signal(true);

  get totalNeto(): number {
    return this.planillas().reduce((s, p) => s + (p.totalNeto || 0), 0);
  }

  get aprobadas(): number {
    return this.planillas().filter(p => p.status === 'APROBADA' || p.status === 'PAGADA').length;
  }

  ngOnInit(): void {
    forkJoin({
      companies: this.companyService.getAll(),
      planillas: this.planillaService.getAll()
    }).subscribe({
      next: ({ companies, planillas }) => {
        this.companies.set(companies);
        this.planillas.set(planillas);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }
}
