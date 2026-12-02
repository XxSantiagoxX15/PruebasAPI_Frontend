export interface PaymentInitRequest {
  planillaId: number;
  paymentMethod: string;
  returnUrl?: string;
}

export interface PaymentInitResponse {
  paymentSessionId: string;
  gatewayUrl: string;
  amount: number;
  currency: string;
  status: string;
  expiresAt: string;
  planillaCode: string;
  companyName: string;
}

export interface PaymentConfirmRequest {
  paymentSessionId: string;
  cardHolderName?: string;
  cardNumber?: string;
  authorizationCode?: string;
  phoneNumber?: string;
}

export interface PaymentConfirmResponse {
  paymentSessionId: string;
  paymentId: number;
  status: string;
  authorizationCode?: string;
  transactionReference?: string;
  amountPaid?: number;
  paidAt?: string;
  planillaId: number;
  planillaStatus: string;
  message: string;
}

export interface PaymentStatusResponse {
  paymentSessionId: string;
  status: string;
  amount: number;
  paymentMethod: string;
  planillaCode: string;
  createdAt: string;
  paidAt?: string;
  transactionReference?: string;
}

// ══════ OTP Models ══════
export interface OtpSendRequest {
  paymentSessionId: string;
  phoneNumber: string;
  walletType: 'NEQUI' | 'DAVIPLATA';
}

export interface OtpSendResponse {
  message: string;
  maskedPhone: string;
  expiresInSeconds: number;
  walletType: string;
  paymentSessionId: string;
  otpCode?: string; // Código OTP directo (modo pruebas)
}

export interface OtpVerifyRequest {
  paymentSessionId: string;
  otpCode: string;
  walletType: 'NEQUI' | 'DAVIPLATA';
}

export interface OtpVerifyResponse {
  verified: boolean;
  message: string;
  paymentSessionId: string;
}

export const PAYMENT_METHODS = [
  { value: 'CREDIT_CARD', label: 'Tarjeta de Crédito', icon: 'credit_card' },
  { value: 'DEBIT_CARD', label: 'Tarjeta de Débito', icon: 'credit_card' },
  { value: 'PSE', label: 'PSE (Débito Bancario)', icon: 'account_balance' },
  { value: 'BANK_TRANSFER', label: 'Transferencia Bancaria', icon: 'account_balance' },
  { value: 'NEQUI', label: 'Nequi', icon: 'phone_android' },
  { value: 'DAVIPLATA', label: 'Daviplata', icon: 'phone_android' },
];