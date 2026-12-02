import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FormsModule } from '@angular/forms';
import { AuditService } from '@core/services/audit.service';
import { AuditLog } from '@core/models/audit.model';

@Component({
  selector: 'app-audit',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatProgressSpinnerModule, FormsModule],
  templateUrl: './audit.component.html',
  styleUrl: './audit.component.scss'
})
export class AuditComponent implements OnInit {
  logs = signal<AuditLog[]>([]);
  loading = signal(false);
  page = signal(0);
  totalPages = signal(0);
  totalElements = signal(0);
  searchTerm = signal('');
  pageSize = 20;

  constructor(private auditService: AuditService) {}

  ngOnInit() {
    this.loadLogs();
  }

  loadLogs() {
    this.loading.set(true);
    this.auditService.getAll(this.page(), this.pageSize).subscribe({
      next: (res) => {
        this.logs.set(res.content);
        this.totalPages.set(res.totalPages);
        this.totalElements.set(res.totalElements);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  nextPage() {
    if (this.page() < this.totalPages() - 1) {
      this.page.set(this.page() + 1);
      this.loadLogs();
    }
  }

  prevPage() {
    if (this.page() > 0) {
      this.page.set(this.page() - 1);
      this.loadLogs();
    }
  }

  getMethodClass(method: string): string {
    const map: Record<string, string> = {
      GET: 'method-get', POST: 'method-post',
      PUT: 'method-put', DELETE: 'method-delete',
      PATCH: 'method-patch'
    };
    return map[method] || '';
  }

  getStatusClass(status: number): string {
    if (status >= 200 && status < 300) return 'status-success';
    if (status >= 400 && status < 500) return 'status-warn';
    return 'status-error';
  }

  filteredLogs(): AuditLog[] {
    const term = this.searchTerm().toLowerCase();
    if (!term) return this.logs();
    return this.logs().filter(l =>
      (l.username || '').toLowerCase().includes(term) ||
      (l.endpoint || '').toLowerCase().includes(term) ||
      (l.action || '').toLowerCase().includes(term)
    );
  }
}
