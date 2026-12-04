import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LanguageService } from '../../core/services/language.service';
import { ThemeService } from '../../core/services/theme.service';
import { IconComponent } from './icon.component';

/** The centred card used by the sign-in, sign-up and password pages: language/theme buttons, brand, title. */
@Component({
  selector: 'app-auth-card',
  standalone: true,
  imports: [TranslocoPipe, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="auth-page">
      <div class="auth-tools">
        <button type="button" class="btn btn-ghost" (click)="language.toggle()" [attr.aria-label]="'common.language' | transloco">
          <app-icon name="globe" /><span>{{ language.otherOption().label }}</span>
        </button>
        <button type="button" class="btn btn-icon" (click)="theme.toggle()" [attr.aria-label]="'common.toggleTheme' | transloco">
          <app-icon [name]="theme.theme() === 'dark' ? 'sun' : 'moon'" />
        </button>
      </div>

      <main class="auth-card card">
        <div class="brand brand-large">
          <span class="brand-mark"><app-icon name="plus" /></span>
          <div>
            <div class="brand-name">{{ 'app.name' | transloco }}</div>
            <small class="muted">{{ 'app.tagline' | transloco }}</small>
          </div>
        </div>

        <h1 class="auth-title">{{ titleKey() | transloco }}</h1>
        @if (subtitleKey(); as key) {
          <p class="muted">{{ key | transloco: subtitleParams() }}</p>
        }

        <ng-content />
      </main>
    </div>
  `,
})
export class AuthCardComponent {
  protected readonly language = inject(LanguageService);
  protected readonly theme = inject(ThemeService);

  readonly titleKey = input.required<string>();
  readonly subtitleKey = input<string | null>(null);
  readonly subtitleParams = input<Record<string, string>>({});
}
