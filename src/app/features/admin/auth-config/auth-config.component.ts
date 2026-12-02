import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { environment } from '@env';
import { ToastService } from '@core/services/toast.service';

@Component({
  selector: 'app-auth-config',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatTabsModule, MatProgressSpinnerModule],
  templateUrl: './auth-config.component.html',
  styleUrl: './auth-config.component.scss'
})
export class AuthConfigComponent {

  private http = inject(HttpClient);
  private toast = inject(ToastService);
  private api = environment.apiUrl;

  readonly authMethods = [
    { code: 'BASIC', icon: 'password', desc: 'Username:Password en Base64' },
    { code: 'API_KEY', icon: 'vpn_key', desc: 'Header X-API-Key' },
    { code: 'JWT', icon: 'token', desc: 'Bearer Token' },
    { code: 'OAUTH2', icon: 'cloud', desc: 'Client Credentials' },
    { code: 'SESSION', icon: 'cookie', desc: 'Session ID / Cookie' }
  ];

  readonly passwords: Record<string, string> = {
    admin: 'admin123', contador: 'contador123', usuario: 'user123', auditor: 'auditor123'
  };

  // Test auth
  testUser = 'admin';
  testMethod = 'JWT';
  testResult = signal<{ ok: boolean; status: number; message: string } | null>(null);
  testLoading = signal(false);

  // OAuth2
  oauthClientId = 'client_nomina_app_2024';
  oauthClientSecret = 'secret_nomina_2024_xyz';
  oauthUsername = 'admin';
  oauthPassword = 'admin123';
  oauthResult = signal<string>('');
  oauthLoading = signal(false);

  async testAuth(): Promise<void> {
    this.testLoading.set(true);
    this.testResult.set(null);

    try {
      // First get JWT to have token/apiKey
      const login: any = await this.http.post(`${this.api}/api/auth/login`, {
        username: this.testUser, password: this.passwords[this.testUser]
      }).toPromise();

      let headers: Record<string, string> = { 'Content-Type': 'application/json' };

      switch (this.testMethod) {
        case 'JWT': headers['Authorization'] = `Bearer ${login.accessToken}`; break;
        case 'BASIC': headers['Authorization'] = 'Basic ' + btoa(`${this.testUser}:${this.passwords[this.testUser]}`); break;
        case 'API_KEY': headers['X-API-Key'] = login.apiKey || login.user?.apiKey || ''; break;
        case 'SESSION':
          const sess: any = await this.http.post(`${this.api}/api/auth/session/login`, {
            username: this.testUser, password: this.passwords[this.testUser]
          }).toPromise();
          headers['X-Session-Id'] = sess.sessionId;
          break;
      }

      const res = await fetch(`${this.api}/api/companies`, { headers });
      const data = await res.json().catch(() => null);

      this.testResult.set({
        ok: res.ok,
        status: res.status,
        message: res.ok ? `${this.testUser} (${this.testMethod}) puede acceder a los recursos.`
                        : (data?.message || 'Acceso denegado')
      });
    } catch (e: any) {
      this.testResult.set({ ok: false, status: 0, message: e.message || 'Error de conexión' });
    } finally {
      this.testLoading.set(false);
    }
  }

  async getOAuth2Token(): Promise<void> {
    this.oauthLoading.set(true);
    this.oauthResult.set('');

    try {
      const res: any = await this.http.post(`${this.api}/api/auth/oauth2/token`, {
        grantType: 'password',
        clientId: this.oauthClientId,
        clientSecret: this.oauthClientSecret,
        username: this.oauthUsername,
        password: this.oauthPassword,
        scope: 'read write'
      }).toPromise();

      if (res.accessToken) {
        this.oauthResult.set(JSON.stringify(res, null, 2));
        this.toast.success('Token OAuth2 obtenido');
      } else {
        this.oauthResult.set(JSON.stringify(res, null, 2));
      }
    } catch (e: any) {
      this.oauthResult.set(e?.error?.message || 'Error obteniendo token');
      this.toast.error('Error obteniendo token OAuth2');
    } finally {
      this.oauthLoading.set(false);
    }
  }
}
