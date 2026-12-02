export interface AuthType {
  id: number;
  code: string;
  name: string;
  description?: string;
  isActive: boolean;
}

export interface Role {
  id: number;
  code: string;
  name: string;
  description?: string;
  allowedAuthTypes: AuthType[];
}

export interface User {
  id: number;
  username: string;
  email: string;
  apiKey?: string;
  isActive: boolean;
  role: Role;
  createdAt?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
  apiKey?: string;
}

export interface SessionLoginResponse {
  sessionId: string;
  user: User;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  roleCode: string;
}

export interface OAuth2TokenRequest {
  grantType: string;
  clientId: string;
  clientSecret: string;
  username?: string;
  password?: string;
  scope?: string;
}

export interface OAuth2TokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  scope: string;
}

export interface AuthTypesResponse {
  authTypes: AuthType[];
  roles: Role[];
}

export type AuthMethod = 'JWT' | 'BASIC' | 'API_KEY' | 'SESSION' | 'OAUTH2';
