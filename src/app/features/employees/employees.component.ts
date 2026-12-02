import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CompanyService } from '@core/services/company.service';
import { EmployeeService } from '@core/services/employee.service';
import { CopCurrencyPipe } from '@shared/pipes/cop-currency.pipe';
import { Company } from '@core/models/company.model';
import { Employee } from '@core/models/employee.model';
import { EmployeeDialogComponent } from './employee-dialog.component';

@Component({
  selector: 'app-employees',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatDialogModule, MatProgressSpinnerModule, CopCurrencyPipe],
  templateUrl: './employees.component.html'
})
export class EmployeesComponent implements OnInit {

  private companyService = inject(CompanyService);
  private employeeService = inject(EmployeeService);
  private dialog = inject(MatDialog);

  companies = signal<Company[]>([]);
  employees = signal<Employee[]>([]);
  selectedCompanyId = signal<number>(0);
  loading = signal(true);

  ngOnInit(): void {
    this.companyService.getAll().subscribe({
      next: list => {
        this.companies.set(list);
        if (list.length) {
          this.selectedCompanyId.set(list[0].id);
          this.loadEmployees(list[0].id);
        } else {
          this.loading.set(false);
        }
      },
      error: () => this.loading.set(false)
    });
  }

  loadEmployees(companyId: number): void {
    this.selectedCompanyId.set(companyId);
    this.loading.set(true);
    this.employeeService.getByCompany(companyId).subscribe({
      next: list => { this.employees.set(list); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  openDialog(): void {
    const ref = this.dialog.open(EmployeeDialogComponent, {
      width: '600px',
      data: { companyId: this.selectedCompanyId() }
    });
    ref.afterClosed().subscribe(result => {
      if (result) this.loadEmployees(this.selectedCompanyId());
    });
  }
}
