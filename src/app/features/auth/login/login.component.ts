import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '@core/services/auth.service';
import { ToastService } from '@core/services/toast.service';
import { AuthMethod } from '@core/models/user.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {

  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  username = 'admin';
  password = 'admin123';
  authMethod: AuthMethod = 'JWT';
  loading = signal(false);
  errorMsg = signal('');
  showPassword = signal(false);

  // OAuth2 fields
  clientId = 'client_nomina_app_2024';
  clientSecret = 'secret_nomina_2024_xyz';

  // API Key field
  apiKeyInput = '';

  readonly authMethods = [
    { value: 'JWT' as AuthMethod, label: 'JWT Bearer', icon: 'token', desc: 'JSON Web Token' },
    { value: 'OAUTH2' as AuthMethod, label: 'OAuth 2.0', icon: 'cloud', desc: 'Client Credentials' },
    { value: 'API_KEY' as AuthMethod, label: 'API Key', icon: 'key', desc: 'Header X-API-Key' },
    { value: 'BASIC' as AuthMethod, label: 'Basic', icon: 'vpn_key', desc: 'HTTP Basic Auth' },
    { value: 'SESSION' as AuthMethod, label: 'Session', icon: 'cookie', desc: 'Cookie/Session' },
  ];

  readonly testUsers = [
    { user: 'admin', pass: 'admin123', role: 'ADMIN' },
    { user: 'contador', pass: 'contador123', role: 'CONTADOR' },
    { user: 'usuario', pass: 'user123', role: 'USUARIO' },
    { user: 'auditor', pass: 'auditor123', role: 'AUDITOR' },
  ];

  togglePassword(): void {
    this.showPassword.update(v => !v);
  }

  login(): void {
    this.loading.set(true);
    this.errorMsg.set('');

    const onSuccess = (label?: string) => {
      this.loading.set(false);
      this.toast.success(`Autenticado vía ${label || this.authMethod}`);
      this.router.navigate(['/dashboard']);
    };

    const onError = (err: any) => {
      this.loading.set(false);
      this.errorMsg.set(err?.error?.message ?? 'Error de autenticación. Verifique credenciales.');
    };

    const req = { username: this.username, password: this.password };

    switch (this.authMethod) {
      case 'JWT':
        this.auth.loginJwt(req).subscribe({ next: () => onSuccess('JWT Bearer Token'), error: onError });
        break;
      case 'SESSION':
        this.auth.loginSession(req).subscribe({ next: () => onSuccess('Session'), error: onError });
        break;
      case 'BASIC':
        this.auth.loginBasic(req).subscribe({ next: () => onSuccess('Basic Auth'), error: onError });
        break;
      case 'OAUTH2':
        this.auth.loginOAuth2({
          clientId: this.clientId,
          clientSecret: this.clientSecret,
          grantType: 'client_credentials'
        }).subscribe({ next: () => onSuccess('OAuth 2.0'), error: onError });
        break;
      case 'API_KEY':
        this.auth.loginApiKey(this.apiKeyInput).subscribe({ next: () => onSuccess('API Key'), error: onError });
        break;
    }
  }

  fillUser(user: string, pass: string): void {
    this.username = user;
    this.password = pass;
  }
}