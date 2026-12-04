import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { HealthService } from '../../core/services/health.service';

type Status = 'checking' | 'online' | 'offline';

/** Calls GET /health so you can see at a glance that the frontend reaches the backend. */
@Component({
  selector: 'app-api-status',
  standalone: true,
  imports: [TranslocoPipe, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="status-row">
      <span class="status-dot" [class.online]="state() === 'online'" [class.offline]="state() === 'offline'" aria-hidden="true"></span>
      <span>{{ 'status.label' | transloco }}: <strong>{{ 'status.' + state() | transloco }}</strong></span>
      @if (serverTime(); as time) {
        <small class="muted">{{ 'status.serverTime' | transloco }}: {{ time | date: 'medium' : 'UTC' }}</small>
      }
      <button type="button" class="btn btn-ghost btn-sm" (click)="check()">{{ 'common.retry' | transloco }}</button>
    </div>
  `,
})
export class ApiStatusComponent {
  private readonly health = inject(HealthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly state = signal<Status>('checking');
  protected readonly serverTime = signal<string | null>(null);

  constructor() {
    this.check();
  }

  protected check(): void {
    this.state.set('checking');
    this.health
      .getHealth()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.serverTime.set(response.utcTime);
          this.state.set('online');
        },
        error: () => this.state.set('offline'),
      });
  }
}
