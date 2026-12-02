import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { PaymentService } from '@core/services/payment.service';
import { PaymentInitResponse, PaymentConfirmResponse, OtpSendResponse, PAYMENT_METHODS } from '@core/models/payment.model';

const COLOMBIAN_BANKS = [
  { code: 'BANCOLOMBIA', name: 'Bancolombia', color: '#FDDA24' },
  { code: 'DAVIVIENDA', name: 'Davivienda', color: '#ED1C24' },
  { code: 'BBVA', name: 'BBVA Colombia', color: '#004481' },
  { code: 'BOGOTA', name: 'Banco de Bogotá', color: '#00529B' },
  { code: 'OCCIDENTE', name: 'Banco de Occidente', color: '#003B71' },
  { code: 'POPULAR', name: 'Banco Popular', color: '#004F9E' },
  { code: 'SCOTIABANK', name: 'Scotiabank Colpatria', color: '#EC111A' },
  { code: 'ITAU', name: 'Itaú Colombia', color: '#FF6600' },
  { code: 'AVVILLAS', name: 'Banco AV Villas', color: '#1B3C6B' },
  { code: 'CAJA_SOCIAL', name: 'Banco Caja Social', color: '#00A651' },
  { code: 'AGRARIO', name: 'Banco Agrario', color: '#006633' },
  { code: 'FALABELLA', name: 'Banco Falabella', color: '#B9D734' },
  { code: 'GNB_SUDAMERIS', name: 'GNB Sudameris', color: '#00447C' },
  { code: 'PICHINCHA', name: 'Banco Pichincha', color: '#FFD100' },
  { code: 'NEQUI', name: 'Nequi', color: '#E6007E' },
  { code: 'DAVIPLATA', name: 'Daviplata', color: '#ED1C24' },
];

type PaymentStep = 'method' | 'form' | 'otp' | 'redirect' | 'processing' | 'success' | 'error' | 'expired';
type PaymentMethod = 'CREDIT_CARD' | 'DEBIT_CARD' | 'PSE' | 'NEQUI' | 'DAVIPLATA' | 'BANK_TRANSFER' | '';

@Component({
  selector: 'app-payment-gateway',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './payment-gateway.component.html',
  styleUrls: ['./payment-gateway.component.scss']
})
export class PaymentGatewayComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private paymentService = inject(PaymentService);

  step = signal<PaymentStep>('method');
  paymentSession = signal<PaymentInitResponse | null>(null);
  confirmResponse = signal<PaymentConfirmResponse | null>(null);
  errorMessage = signal('');
  loading = signal(false);
  selectedMethod = signal<PaymentMethod>('');

  // Card fields
  cardNumber = signal('');
  cardHolder = signal('');
  expiryMonth = signal('');
  expiryYear = signal('');
  cvv = signal('');
  debitPin = signal('');

  // PSE fields
  selectedBank = signal('');
  personType = signal<'natural' | 'juridica'>('natural');
  docType = signal('CC');
  docNumber = signal('');
  pseEmail = signal('');

  // Nequi/Daviplata fields
  phoneNumber = signal('');
  otpCode = signal('');
  otpSent = signal(false);
  otpCountdown = signal(0);
  otpMaskedPhone = signal('');
  otpVerified = signal(false);
  otpError = signal('');
  otpLoading = signal(false);
  otpAttemptsLeft = signal(3);
  otpReceivedCode = signal(''); // Código OTP del backend (modo pruebas)

  // Timer
  remainingTime = signal('');
  private timerInterval: any;
  private otpInterval: any;
  private processingTimeout: any;

  sessionId = '';
  paymentMethods = PAYMENT_METHODS;
  banks = COLOMBIAN_BANKS;
  Math = Math; // Expose for template

  formattedAmount = computed(() => {
    const session = this.paymentSession();
    if (!session) return '$0';
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(session.amount);
  });

  processingMessage = signal('');
  processingIcon = signal('');

  ngOnInit() {
    this.sessionId = this.route.snapshot.paramMap.get('sessionId') || '';
    if (this.sessionId) {
      this.loadPaymentSession();
    }
  }

  loadPaymentSession() {
    this.loading.set(true);
    this.paymentService.getPaymentStatus(this.sessionId).subscribe({
      next: (status) => {
        this.loading.set(false);
        if (status.status === 'COMPLETED') { this.step.set('success'); return; }
        if (status.status === 'EXPIRED') { this.step.set('expired'); return; }
        if (status.status === 'FAILED') { this.step.set('error'); this.errorMessage.set('El pago anterior fue rechazado.'); return; }
        this.paymentSession.set({
          paymentSessionId: status.paymentSessionId, gatewayUrl: '',
          amount: status.amount, currency: 'COP', status: status.status,
          expiresAt: '', planillaCode: status.planillaCode, companyName: ''
        });
        this.startTimer();
      },
      error: (err) => {
        this.loading.set(false);
        this.step.set('error');
        this.errorMessage.set(err.error?.message || 'Sesión de pago no encontrada');
      }
    });
  }

  selectMethod(method: PaymentMethod) {
    this.selectedMethod.set(method);
    this.loading.set(true);

    // Actualizar el método de pago en el backend
    this.paymentService.updatePaymentMethod(this.sessionId, method).subscribe({
      next: () => {
        this.loading.set(false);
        this.step.set('form');
      },
      error: (err) => {
        this.loading.set(false);
        // Si falla la actualización, seguir de todas formas (graceful degradation)
        console.warn('No se pudo actualizar método en backend:', err.error?.message);
        this.step.set('form');
      }
    });
  }

  goBackToMethods() {
    this.step.set('method');
    this.selectedMethod.set('');
  }

  // ══════ CARD HELPERS ══════
  formatCardNumber(value: string): string {
    const cleaned = value.replace(/\D/g, '').substring(0, 16);
    return cleaned.replace(/(\d{4})(?=\d)/g, '$1 ');
  }
  onCardNumberInput(event: Event) {
    const input = event.target as HTMLInputElement;
    const cleaned = input.value.replace(/\D/g, '').substring(0, 16);
    this.cardNumber.set(cleaned);
    input.value = this.formatCardNumber(cleaned);
  }
  onCvvInput(event: Event) {
    const input = event.target as HTMLInputElement;
    this.cvv.set(input.value.replace(/\D/g, '').substring(0, 4));
  }
  onPinInput(event: Event) {
    const input = event.target as HTMLInputElement;
    this.debitPin.set(input.value.replace(/\D/g, '').substring(0, 4));
  }
  onPhoneInput(event: Event) {
    const input = event.target as HTMLInputElement;
    this.phoneNumber.set(input.value.replace(/\D/g, '').substring(0, 10));
  }
  onOtpInput(event: Event) {
    const input = event.target as HTMLInputElement;
    this.otpCode.set(input.value.replace(/\D/g, '').substring(0, 6));
  }
  onDocInput(event: Event) {
    const input = event.target as HTMLInputElement;
    this.docNumber.set(input.value.replace(/\D/g, '').substring(0, 12));
  }

  getCardBrand(): string {
    const n = this.cardNumber();
    if (n.startsWith('4')) return 'Visa';
    if (n.startsWith('5')) return 'Mastercard';
    if (n.startsWith('3')) return 'Amex';
    return '';
  }

  get isCardFormValid(): boolean {
    return this.cardNumber().length >= 13 && this.cardHolder().trim().length >= 3 &&
           this.expiryMonth().length > 0 && this.expiryYear().length > 0 && this.cvv().length >= 3;
  }
  get isDebitFormValid(): boolean {
    return this.isCardFormValid && this.debitPin().length === 4;
  }
  get isPseFormValid(): boolean {
    return this.selectedBank().length > 0 && this.docNumber().length >= 5 && this.pseEmail().includes('@');
  }
  get isPhoneFormValid(): boolean {
    return this.phoneNumber().length === 10;
  }
  get isOtpValid(): boolean {
    return this.otpCode().length === 6;
  }

  // ══════ PROCESS ══════
  processCardPayment() {
    if (this.selectedMethod() === 'CREDIT_CARD' && !this.isCardFormValid) return;
    if (this.selectedMethod() === 'DEBIT_CARD' && !this.isDebitFormValid) return;

    this.processingMessage.set(this.selectedMethod() === 'CREDIT_CARD'
      ? 'Verificando tarjeta de crédito con la franquicia...'
      : 'Verificando tarjeta débito con su banco...');
    this.processingIcon.set('credit_card');
    this.step.set('processing');
    this.doConfirmPayment();
  }

  processPsePayment() {
    if (!this.isPseFormValid) return;
    this.processingMessage.set('Redirigiendo a su banco...');
    this.processingIcon.set('account_balance');
    this.step.set('redirect');

    // Simulate PSE redirect: show bank page for 3 seconds then process
    setTimeout(() => {
      this.processingMessage.set('Procesando débito desde su cuenta bancaria...');
      this.step.set('processing');
      this.doConfirmPayment();
    }, 4000);
  }

  sendOtp() {
    if (!this.isPhoneFormValid) return;
    this.otpLoading.set(true);
    this.otpError.set('');

    const walletType = this.selectedMethod() as 'NEQUI' | 'DAVIPLATA';

    this.paymentService.sendOtp({
      paymentSessionId: this.sessionId,
      phoneNumber: this.phoneNumber(),
      walletType
    }).subscribe({
      next: (response) => {
        this.otpLoading.set(false);
        this.otpSent.set(true);
        this.otpMaskedPhone.set(response.maskedPhone);
        this.otpReceivedCode.set(response.otpCode || '');
        this.otpVerified.set(false);
        this.otpCode.set('');
        this.otpAttemptsLeft.set(3);
        this.startOtpCountdown(response.expiresInSeconds || 300);
        this.step.set('otp');
      },
      error: (err) => {
        this.otpLoading.set(false);
        this.otpError.set(err.error?.message || 'Error al enviar el código OTP');
      }
    });
  }

  private startOtpCountdown(seconds: number) {
    this.otpCountdown.set(Math.min(seconds, 300));
    if (this.otpInterval) clearInterval(this.otpInterval);
    this.otpInterval = setInterval(() => {
      const c = this.otpCountdown();
      if (c <= 1) { clearInterval(this.otpInterval); this.otpCountdown.set(0); }
      else this.otpCountdown.set(c - 1);
    }, 1000);
  }

  confirmOtp() {
    if (!this.isOtpValid) return;
    this.otpLoading.set(true);
    this.otpError.set('');

    const walletType = this.selectedMethod() as 'NEQUI' | 'DAVIPLATA';

    this.paymentService.verifyOtp({
      paymentSessionId: this.sessionId,
      otpCode: this.otpCode(),
      walletType
    }).subscribe({
      next: (response) => {
        this.otpLoading.set(false);
        if (response.verified) {
          this.otpVerified.set(true);
          const app = walletType === 'NEQUI' ? 'Nequi' : 'Daviplata';
          this.processingMessage.set(`Procesando pago con ${app}...`);
          this.processingIcon.set('phone_android');
          this.step.set('processing');
          this.doConfirmPayment();
        } else {
          this.otpAttemptsLeft.set(this.otpAttemptsLeft() - 1);
          this.otpError.set(response.message || 'Código incorrecto');
          this.otpCode.set('');
          if (this.otpAttemptsLeft() <= 0) {
            this.otpError.set('Has agotado los intentos. Solicita un nuevo código.');
          }
        }
      },
      error: (err) => {
        this.otpLoading.set(false);
        const msg = err.error?.message || 'Error al verificar el código';
        this.otpError.set(msg);
        if (msg.includes('agotado') || msg.includes('máximo')) {
          this.otpAttemptsLeft.set(0);
        }
      }
    });
  }

  resendOtp() {
    if (this.otpCountdown() > 0) return;
    this.otpCode.set('');
    this.otpError.set('');
    this.otpVerified.set(false);
    this.step.set('form');
    this.sendOtp();
  }

  private doConfirmPayment() {
    const isWallet = this.selectedMethod() === 'NEQUI' || this.selectedMethod() === 'DAVIPLATA';

    this.processingTimeout = setTimeout(() => {
      this.paymentService.confirmPayment({
        paymentSessionId: this.sessionId,
        cardHolderName: this.cardHolder() || this.docNumber(),
        cardNumber: this.cardNumber() || undefined,
        phoneNumber: isWallet ? this.phoneNumber() : undefined
      }).subscribe({
        next: (response) => {
          this.confirmResponse.set(response);
          if (response.status === 'COMPLETED') this.step.set('success');
          else if (response.status === 'EXPIRED') this.step.set('expired');
          else { this.step.set('error'); this.errorMessage.set(response.message); }
          if (this.timerInterval) clearInterval(this.timerInterval);
        },
        error: (err) => {
          this.step.set('error');
          this.errorMessage.set(err.error?.message || 'Error al procesar el pago');
          if (this.timerInterval) clearInterval(this.timerInterval);
        }
      });
    }, 3000);
  }

  startTimer() {
    let remaining = 5 * 60;
    const update = () => {
      const mins = Math.floor(remaining / 60);
      const secs = remaining % 60;
      this.remainingTime.set(`${mins}:${secs.toString().padStart(2, '0')}`);
      remaining--;
      if (remaining < 0) { clearInterval(this.timerInterval); this.step.set('expired'); }
    };
    update();
    this.timerInterval = setInterval(update, 1000);
  }

  goToPlanillas() { this.router.navigate(['/planillas']); }

  retryPayment() {
    this.step.set('method');
    this.selectedMethod.set('');
    this.cardNumber.set(''); this.cardHolder.set('');
    this.expiryMonth.set(''); this.expiryYear.set('');
    this.cvv.set(''); this.debitPin.set('');
    this.phoneNumber.set(''); this.otpCode.set('');
    this.otpSent.set(false); this.otpVerified.set(false);
    this.otpError.set(''); this.otpLoading.set(false);
    this.otpMaskedPhone.set(''); this.otpAttemptsLeft.set(3); this.otpReceivedCode.set('');
    this.selectedBank.set(''); this.docNumber.set(''); this.pseEmail.set('');
  }

  getMethodLabel(): string {
    return this.paymentMethods.find(m => m.value === this.selectedMethod())?.label || '';
  }

  getBankName(): string {
    return this.banks.find(b => b.code === this.selectedBank())?.name || '';
  }

  getBankColor(): string {
    return this.banks.find(b => b.code === this.selectedBank())?.color || '#004481';
  }

  ngOnDestroy() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    if (this.otpInterval) clearInterval(this.otpInterval);
    if (this.processingTimeout) clearTimeout(this.processingTimeout);
  }
}