import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env';
import {
  PaymentInitRequest,
  PaymentInitResponse,
  PaymentConfirmRequest,
  PaymentConfirmResponse,
  PaymentStatusResponse,
  OtpSendRequest,
  OtpSendResponse,
  OtpVerifyRequest,
  OtpVerifyResponse
} from '../models/payment.model';

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/api/payments`;

  initiatePayment(request: PaymentInitRequest): Observable<PaymentInitResponse> {
    return this.http.post<PaymentInitResponse>(`${this.baseUrl}/initiate`, request);
  }

  confirmPayment(request: PaymentConfirmRequest): Observable<PaymentConfirmResponse> {
    return this.http.post<PaymentConfirmResponse>(`${this.baseUrl}/confirm`, request);
  }

  getPaymentStatus(sessionId: string): Observable<PaymentStatusResponse> {
    return this.http.get<PaymentStatusResponse>(`${this.baseUrl}/${sessionId}/status`);
  }

  updatePaymentMethod(sessionId: string, paymentMethod: string): Observable<PaymentStatusResponse> {
    return this.http.patch<PaymentStatusResponse>(
      `${this.baseUrl}/${sessionId}/method?paymentMethod=${paymentMethod}`, {}
    );
  }

  // ══════ OTP ══════
  sendOtp(request: OtpSendRequest): Observable<OtpSendResponse> {
    return this.http.post<OtpSendResponse>(`${this.baseUrl}/otp/send`, request);
  }

  verifyOtp(request: OtpVerifyRequest): Observable<OtpVerifyResponse> {
    return this.http.post<OtpVerifyResponse>(`${this.baseUrl}/otp/verify`, request);
  }
}