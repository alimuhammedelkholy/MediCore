import { Injectable, computed, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

export type LanguageCode = 'en' | 'ar';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  dir: 'ltr' | 'rtl';
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', dir: 'ltr' },
  { code: 'ar', label: 'العربية', dir: 'rtl' },
];

const STORAGE_KEY = 'medicore.lang';

/** Owns the active language and keeps <html lang> and <html dir> in sync (RTL for Arabic). */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly transloco = inject(TranslocoService);
  private readonly state = signal<LanguageCode>(this.initialLanguage());

  readonly current = this.state.asReadonly();
  readonly option = computed(() => LANGUAGES.find((l) => l.code === this.state()) ?? LANGUAGES[0]);
  readonly otherOption = computed(() => LANGUAGES.find((l) => l.code !== this.state()) ?? LANGUAGES[0]);

  constructor() {
    this.apply(this.state());
  }

  use(code: LanguageCode): void {
    this.state.set(code);
    this.apply(code);
  }

  toggle(): void {
    this.use(this.otherOption().code);
  }

  private apply(code: LanguageCode): void {
    const option = LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
    this.transloco.setActiveLang(option.code);
    document.documentElement.lang = option.code;
    document.documentElement.dir = option.dir;
    try {
      localStorage.setItem(STORAGE_KEY, option.code);
    } catch {
      // Preference is simply not remembered.
    }
  }

  private initialLanguage(): LanguageCode {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'en' || stored === 'ar') {
        return stored;
      }
    } catch {
      // Fall through to the browser language.
    }
    return navigator.language.toLowerCase().startsWith('ar') ? 'ar' : 'en';
  }
}
