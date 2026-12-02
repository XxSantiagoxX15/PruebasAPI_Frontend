import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map, switchMap } from 'rxjs';
import { environment } from '@env';
import { Planilla, GeneratePlanillaRequest, PlanillaStatus } from '@core/models/planilla.model';

@Injectable({ providedIn: 'root' })
export class PlanillaService {

  private readonly url = `${environment.apiUrl}/api/planillas`;

  constructor(private http: HttpClient) {}

  getAll(page = 0, size = 100): Observable<Planilla[]> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<any>(this.url, { params }).pipe(
      map(res => Array.isArray(res) ? res : (res?.content ?? []))
    );
  }

  getById(id: number): Observable<Planilla> {
    return this.http.get<Planilla>(`${this.url}/${id}`);
  }

  create(data: any): Observable<Planilla> {
    return this.http.post<Planilla>(this.url, data);
  }

  generatePayroll(planillaId: number): Observable<any> {
    return this.http.post<any>(`${this.url}/generate-payroll`, { planillaId });
  }

  /** Crea la planilla y luego genera la nómina en un solo flujo */
  createAndGenerate(data: GeneratePlanillaRequest): Observable<any> {
    const now = new Date();
    const [year, month] = data.period.split('-').map(Number);
    const startDate = `${data.period}-01`;
    const endDate = `${year}-${String(month).padStart(2, '0')}-${new Date(year, month, 0).getDate()}`;

    const createReq = {
      type: 'MENSUAL',
      companyId: data.companyId,
      periodStart: startDate,
      periodEnd: endDate,
      notes: data.notes || `Nómina ${data.period}`
    };

    return this.create(createReq).pipe(
      switchMap(planilla => this.generatePayroll(planilla.id))
    );
  }

  changeStatus(id: number, status: PlanillaStatus): Observable<Planilla> {
    return this.http.patch<Planilla>(`${this.url}/${id}/status`, { newStatus: status });
  }
}