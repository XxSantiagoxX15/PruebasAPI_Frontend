export interface Company {
  id: number;
  nit: string;
  name: string;
  address?: string;
  phone?: string;
  email?: string;
  isActive: boolean;
  createdAt?: string;
}

export interface CompanyRequest {
  nit: string;
  name: string;
  address?: string;
  phone?: string;
  email?: string;
}
