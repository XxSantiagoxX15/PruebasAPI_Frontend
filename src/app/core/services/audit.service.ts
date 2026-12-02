import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '@env';
import { AuditLog } from '@core/models/audit.model';
import { PageResponse } from '@core/models/api.model';

@Injectable({ providedIn: 'root' })
export class AuditService {

  private readonly url = `${environment.apiUrl}/api/audit`;

  constructor(private http: HttpClient) {}

  getAll(page = 0, size = 50): Observable<PageResponse<AuditLog>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<any>(this.url, { params }).pipe(
      map(res => {
        if (Array.isArray(res)) {
          return { content: res, totalPages: 1, totalElements: res.length, number: 0, size: res.length } as PageResponse<AuditLog>;
        }
        return res as PageResponse<AuditLog>;
      })
    );
  }
}
