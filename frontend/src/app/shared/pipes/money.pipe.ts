import { Pipe, PipeTransform, inject } from '@angular/core';
import { LanguageService } from '../../core/services/language.service';

const CURRENCY = 'EGP';

/** 350 -> "EGP 350.00" in English or "350.00 ج.م." in Arabic. Impure so it follows the language switch. */
@Pipe({ name: 'money', standalone: true, pure: false })
export class MoneyPipe implements PipeTransform {
  private readonly language = inject(LanguageService);

  transform(value: number | null | undefined): string {
    if (value === null || value === undefined) {
      return '';
    }
    const locale = this.language.current() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB';
    return new Intl.NumberFormat(locale, { style: 'currency', currency: CURRENCY }).format(value);
  }
}
