import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CompanyService } from '@core/services/company.service';
import { ToastService } from '@core/services/toast.service';
import { Company, CompanyRequest } from '@core/models/company.model';
import { CompanyDialogComponent } from './company-dialog.component';

@Component({
  selector: 'app-companies',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatDialogModule, MatProgressSpinnerModule],
  templateUrl: './companies.component.html'
})
export class CompaniesComponent implements OnInit {

  private companyService = inject(CompanyService);
  private toast = inject(ToastService);
  private dialog = inject(MatDialog);

  companies = signal<Company[]>([]);
  loading = signal(true);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.companyService.getAll().subscribe({
      next: list => { this.companies.set(list); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  openDialog(company?: Company): void {
    const ref = this.dialog.open(CompanyDialogComponent, {
      width: '500px',
      data: { company }
    });
    ref.afterClosed().subscribe(result => {
      if (result) this.load();
    });
  }
}
