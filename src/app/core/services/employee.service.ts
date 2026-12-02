import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '@env';
import { Employee, EmployeeRequest } from '@core/models/employee.model';
import { PageResponse } from '@core/models/api.model';

@Injectable({ providedIn: 'root' })
export class EmployeeService {

  private readonly url = `${environment.apiUrl}/api/employees`;

  constructor(private http: HttpClient) {}

  getByCompany(companyId: number, page = 0, size = 100): Observable<Employee[]> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size);

    return this.http.get<any>(`${this.url}/company/${companyId}`, { params }).pipe(
      map(res => Array.isArray(res) ? res : (res?.content ?? []))
    );
  }

  getById(id: number): Observable<Employee> {
    return this.http.get<Employee>(`${this.url}/${id}`);
  }

  create(data: EmployeeRequest): Observable<Employee> {
    return this.http.post<Employee>(this.url, data);
  }

  update(id: number, data: EmployeeRequest): Observable<Employee> {
    return this.http.put<Employee>(`${this.url}/${id}`, data);
  }
}