import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '@core/services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);

  // Skip auth header for login/register endpoints
  if (req.url.includes('/api/auth/login') ||
      req.url.includes('/api/auth/register') ||
      req.url.includes('/api/auth/session/login') ||
      req.url.includes('/api/auth/oauth2/token')) {
    return next(req);
  }

  // Skip if request already has Authorization header (e.g., Basic auth test)
  if (req.headers.has('Authorization') || req.headers.has('X-API-Key') || req.headers.has('X-Session-Id')) {
    return next(req);
  }

  let headers = req.headers;
  const method = auth.currentAuthMethod;

  switch (method) {
    case 'JWT':
    case 'OAUTH2':
      const token = auth.currentToken;
      if (token) {
        headers = headers.set('Authorization', `Bearer ${token}`);
      }
      break;

    case 'BASIC':
      const username = auth.currentUsername;
      const password = auth.currentPassword;
      if (username) {
        headers = headers.set('Authorization', 'Basic ' + btoa(`${username}:${password}`));
      }
      break;

    case 'API_KEY':
      const apiKey = auth.currentApiKey;
      if (apiKey) {
        headers = headers.set('X-API-Key', apiKey);
      }
      break;

    case 'SESSION':
      const sessionId = auth.currentSessionId;
      if (sessionId) {
        headers = headers.set('X-Session-Id', sessionId);
      }
      break;
  }

  return next(req.clone({ headers }));
};
