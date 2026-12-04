import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

/** Serves both /forbidden and the catch-all route; the variant comes from route data. */
@Component({
  selector: 'app-error-page',
  standalone: true,
  imports: [RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="auth-page">
      <div class="auth-card card center">
        <h1 class="auth-title">{{ 'errors.' + kind() + 'Title' | transloco }}</h1>
        <p class="muted">{{ 'errors.' + kind() + 'Text' | transloco }}</p>
        <a class="btn btn-primary" routerLink="/">{{ 'common.backToDashboard' | transloco }}</a>
      </div>
    </main>
  `,
})
export class ErrorPageComponent {
  /** Bound from route data via withComponentInputBinding(). */
  readonly kind = input<'notFound' | 'forbidden'>('notFound');
}
