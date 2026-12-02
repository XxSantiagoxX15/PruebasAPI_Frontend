export interface Employee {
  id: number;
  companyId: number;
  documentType: string;
  documentNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  position: string;
  department: string;
  baseSalary: number;
  hireDate: string;
  contractType: string;
  endDate?: string;
  bankName?: string;
  bankAccountType?: string;
  bankAccountNumber?: string;
  isActive: boolean;
  createdAt?: string;
}

export interface EmployeeRequest {
  companyId: number;
  documentType: string;
  documentNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  position: string;
  department: string;
  baseSalary: number;
  hireDate: string;
  contractType: string;
  bankName?: string;
  bankAccountType?: string;
  bankAccountNumber?: string;
}