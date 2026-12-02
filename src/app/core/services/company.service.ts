import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '@env';
import { Company, CompanyRequest } from '@core/models/company.model';

@Injectable({ providedIn: 'root' })
export class CompanyService {

  private readonly url = `${environment.apiUrl}/api/companies`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<Company[]> {
    return this.http.get<any>(this.url).pipe(
      map(res => Array.isArray(res) ? res : (res?.content ?? []))
    );
  }

  getById(id: number): Observable<Company> {
    return this.http.get<Company>(`${this.url}/${id}`);
  }

  create(data: CompanyRequest): Observable<Company> {
    return this.http.post<Company>(this.url, data);
  }

  update(id: number, data: CompanyRequest): Observable<Company> {
    return this.http.put<Company>(`${this.url}/${id}`, data);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}