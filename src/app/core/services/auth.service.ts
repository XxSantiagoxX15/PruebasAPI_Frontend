import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, map, switchMap } from 'rxjs';
import { environment } from '@env';
import {
  User, LoginRequest, LoginResponse, SessionLoginResponse,
  RegisterRequest, AuthMethod, AuthTypesResponse
} from '@core/models/user.model';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly api = environment.apiUrl;

  // ---- Signals ----
  readonly currentUser = signal<User | null>(null);
  readonly authMethod = signal<AuthMethod>('JWT');
  readonly token = signal<string | null>(null);
  readonly sessionId = signal<string | null>(null);
  readonly apiKey = signal<string | null>(null);

  // Password needed for BASIC auth re-sending
  private _password = '';

  readonly isLoggedIn = computed(() => !!this.currentUser());
  readonly isAdmin = computed(() => this.currentUser()?.role?.code === 'ADMIN');
  readonly userRole = computed(() => this.currentUser()?.role?.code ?? '');

  constructor(
    private http: HttpClient,
    private router: Router
  ) {
    this.loadFromStorage();
  }

  // ---- Public getters for interceptor ----
  get currentAuthMethod(): AuthMethod { return this.authMethod(); }
  get currentToken(): string | null { return this.token(); }
  get currentSessionId(): string | null { return this.sessionId(); }
  get currentApiKey(): string | null { return this.apiKey(); }
  get currentPassword(): string { return this._password; }
  get currentUsername(): string { return this.currentUser()?.username ?? ''; }

  // ---- JWT Login ----
  loginJwt(req: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.api}/api/auth/login`, req).pipe(
      tap(res => {
        this.authMethod.set('JWT');
        this.token.set(res.accessToken);
        this._password = req.password;
        this.apiKey.set(res.apiKey ?? res.user?.apiKey ?? null);
        this.currentUser.set(res.user);
        this.saveToStorage();
      })
    );
  }

  // ---- Session Login ----
  loginSession(req: LoginRequest): Observable<SessionLoginResponse> {
    return this.http.post<SessionLoginResponse>(`${this.api}/api/auth/session/login`, req).pipe(
      tap(res => {
        this.authMethod.set('SESSION');
        this.sessionId.set(res.sessionId);
        this._password = req.password;
        this.currentUser.set(res.user);
        this.saveToStorage();
      })
    );
  }

  // ---- OAuth2 Client Credentials Login ----
  loginOAuth2(req: { clientId: string; clientSecret: string; grantType: string }): Observable<any> {
    return this.http.post<any>(`${this.api}/api/auth/oauth2/token`, {
      clientId: req.clientId,
      clientSecret: req.clientSecret,
      grantType: req.grantType
    }).pipe(
      tap(res => {
        this.authMethod.set('OAUTH2');
        this.token.set(res.accessToken);
        this.sessionId.set(null);
      }),
      switchMap(() => this.fetchMe()),
      tap(user => {
        this.currentUser.set(user);
        this.apiKey.set(user.apiKey ?? null);
        this.saveToStorage();
      })
    );
  }

  // ---- API Key Login ----
  loginApiKey(apiKey: string): Observable<User> {
    this.authMethod.set('API_KEY');
    this.apiKey.set(apiKey);
    this.token.set(null);
    this.sessionId.set(null);

    const headers = { 'X-API-Key': apiKey };
    return this.http.get<any>(`${this.api}/api/auth/me`, { headers }).pipe(
      map(res => res.user ?? res),
      tap(user => {
        this.currentUser.set(user);
        this.saveToStorage();
      })
    );
  }

  // ---- Basic Auth Login (uses /me to verify) ----
  loginBasic(req: LoginRequest): Observable<User> {
    this.authMethod.set('BASIC');
    this._password = req.password;
    this.token.set(null);
    this.sessionId.set(null);

    const headers = {
      'Authorization': 'Basic ' + btoa(`${req.username}:${req.password}`)
    };
    return this.http.get<any>(`${this.api}/api/auth/me`, { headers }).pipe(
      map(res => res.user ?? res),
      tap(user => {
        this.currentUser.set(user);
        this.apiKey.set(user.apiKey ?? null);
        this.saveToStorage();
      })
    );
  }

  // ---- Fetch current user ----
  fetchMe(): Observable<User> {
    return this.http.get<any>(`${this.api}/api/auth/me`).pipe(
      map(res => res.user ?? res),
      tap(user => {
        this.currentUser.set(user);
        this.apiKey.set(user.apiKey ?? null);
      })
    );
  }

  // ---- Register ----
  register(req: RegisterRequest): Observable<any> {
    return this.http.post(`${this.api}/api/auth/register`, req);
  }

  // ---- Auth Types ----
  getAuthTypes(): Observable<AuthTypesResponse> {
    return this.http.get<AuthTypesResponse>(`${this.api}/api/auth/types`);
  }

  // ---- Logout ----
  logout(): void {
    if (this.authMethod() === 'SESSION' && this.sessionId()) {
      this.http.post(`${this.api}/api/auth/session/logout`, {}).subscribe({ error: () => {} });
    }
    this.currentUser.set(null);
    this.token.set(null);
    this.sessionId.set(null);
    this.apiKey.set(null);
    this._password = '';
    localStorage.removeItem('nomina_auth');
    this.router.navigate(['/login']);
  }

  // ---- Storage ----
  private saveToStorage(): void {
    const data = {
      token: this.token(),
      sessionId: this.sessionId(),
      apiKey: this.apiKey(),
      method: this.authMethod(),
      user: this.currentUser(),
      password: btoa(this._password) // obfuscated only
    };
    localStorage.setItem('nomina_auth', JSON.stringify(data));
  }

  private loadFromStorage(): void {
    try {
      const raw = localStorage.getItem('nomina_auth');
      if (!raw) return;
      const data = JSON.parse(raw);
      this.token.set(data.token ?? null);
      this.sessionId.set(data.sessionId ?? null);
      this.apiKey.set(data.apiKey ?? null);
      this.authMethod.set(data.method ?? 'JWT');
      this.currentUser.set(data.user ?? null);
      this._password = data.password ? atob(data.password) : '';
    } catch {
      localStorage.removeItem('nomina_auth');
    }
  }
}