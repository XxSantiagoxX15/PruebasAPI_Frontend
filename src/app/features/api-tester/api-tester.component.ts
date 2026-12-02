import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '@env';

interface ApiResponse {
  status: number;
  statusText: string;
  body: string;
  time: number;
  headers: string;
}

@Component({
  selector: 'app-api-tester',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './api-tester.component.html',
  styleUrl: './api-tester.component.scss'
})
export class ApiTesterComponent {
  method = signal('GET');
  url = signal(`${environment.apiUrl}/api/empresas`);
  body = signal('');
  authType = signal('none');
  authValue = signal('');
  apiKey = signal('');

  loading = signal(false);
  response = signal<ApiResponse | null>(null);

  methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];

  endpoints = [
    { label: 'Empresas', url: '/api/empresas' },
    { label: 'Empleados por empresa', url: '/api/empleados/empresa/1' },
    { label: 'Planillas', url: '/api/planillas' },
    { label: 'Auth - Me', url: '/api/auth/me' },
    { label: 'Auth - Tipos', url: '/api/auth/types' },
    { label: 'Usuarios', url: '/api/auth/users' },
    { label: 'OAuth2 Token', url: '/oauth2/token' },
  ];

  bodyTemplates = [
    {
      label: 'Login JWT',
      body: JSON.stringify({ username: 'admin', password: 'admin123' }, null, 2)
    },
    {
      label: 'Nueva Empresa',
      body: JSON.stringify({
        nombre: 'Empresa Test', nit: '900123456-1',
        direccion: 'Calle 100 #15-20', telefono: '3001234567',
        email: 'test@empresa.com', sector: 'Tecnología'
      }, null, 2)
    },
    {
      label: 'OAuth2 Token',
      body: 'grant_type=client_credentials&client_id=client_nomina_app_2024&client_secret=secret_nomina_2024_xyz'
    }
  ];

  constructor(private http: HttpClient) {}

  selectEndpoint(ep: { url: string }) {
    this.url.set(`${environment.apiUrl}${ep.url}`);
  }

  applyTemplate(tpl: { body: string }) {
    this.body.set(tpl.body);
  }

  send() {
    this.loading.set(true);
    this.response.set(null);
    const start = performance.now();

    let headers = new HttpHeaders();

    if (this.authType() === 'bearer' && this.authValue()) {
      headers = headers.set('Authorization', `Bearer ${this.authValue()}`);
    } else if (this.authType() === 'basic' && this.authValue()) {
      headers = headers.set('Authorization', `Basic ${btoa(this.authValue())}`);
    } else if (this.authType() === 'apikey' && this.apiKey()) {
      headers = headers.set('X-API-Key', this.apiKey());
    }

    const isFormUrlEncoded = this.body().includes('grant_type=');
    if (this.method() !== 'GET' && this.body()) {
      if (isFormUrlEncoded) {
        headers = headers.set('Content-Type', 'application/x-www-form-urlencoded');
      } else {
        headers = headers.set('Content-Type', 'application/json');
      }
    }

    const options: any = {
      headers,
      observe: 'response' as const,
      responseType: 'text' as const
    };

    let req$;
    const url = this.url();
    const bodyStr = this.body();

    switch (this.method()) {
      case 'POST': req$ = this.http.post(url, bodyStr, options); break;
      case 'PUT': req$ = this.http.put(url, bodyStr, options); break;
      case 'DELETE': req$ = this.http.delete(url, options); break;
      case 'PATCH': req$ = this.http.patch(url, bodyStr, options); break;
      default: req$ = this.http.get(url, options);
    }

    req$.subscribe({
      next: (res: any) => {
        const elapsed = Math.round(performance.now() - start);
        let bodyText = res.body || '';
        try { bodyText = JSON.stringify(JSON.parse(bodyText), null, 2); } catch {}
        this.response.set({
          status: res.status,
          statusText: res.statusText,
          body: bodyText,
          time: elapsed,
          headers: (res.headers?.keys() || []).map((k: string) => `${k}: ${res.headers.get(k)}`).join('\n')
        });
        this.loading.set(false);
      },
      error: (err: any) => {
        const elapsed = Math.round(performance.now() - start);
        let errorBody = '';
        if (err.error) {
          try { errorBody = JSON.stringify(JSON.parse(err.error), null, 2); }
          catch { errorBody = err.error; }
        } else {
          errorBody = err.message || 'Error de conexión';
        }
        this.response.set({
          status: err.status || 0,
          statusText: err.statusText || 'Error',
          body: errorBody,
          time: elapsed,
          headers: ''
        });
        this.loading.set(false);
      }
    });
  }

  getStatusClass(): string {
    const s = this.response()?.status || 0;
    if (s >= 200 && s < 300) return 'status-success';
    if (s >= 400 && s < 500) return 'status-warn';
    return 'status-error';
  }
}
