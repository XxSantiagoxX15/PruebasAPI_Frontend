import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'copCurrency', standalone: true })
export class CopCurrencyPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    if (value == null) return '$0';
    return '$' + Number(value).toLocaleString('es-CO', { minimumFractionDigits: 0 });
  }
}
