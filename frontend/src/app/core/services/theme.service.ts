import { Injectable, effect, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'medicore.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly state = signal<Theme>(this.initialTheme());

  readonly theme = this.state.asReadonly();

  constructor() {
    effect(() => {
      const theme = this.state();
      document.documentElement.dataset['theme'] = theme;
      try {
        localStorage.setItem(STORAGE_KEY, theme);
      } catch {
        // Preference is simply not remembered.
      }
    });
  }

  toggle(): void {
    this.state.update((theme) => (theme === 'dark' ? 'light' : 'dark'));
  }

  private initialTheme(): Theme {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'light' || stored === 'dark') {
        return stored;
      }
    } catch {
      // Fall through to the system preference.
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
}
