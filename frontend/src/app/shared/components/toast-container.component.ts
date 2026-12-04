import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ToastService } from '../../core/services/toast.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [IconComponent, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (toast of toasts.toasts(); track toast.id) {
        <div class="toast" [class]="'toast toast-' + toast.type" [attr.role]="toast.type === 'error' ? 'alert' : 'status'">
          <span class="toast-message">{{ toast.message }}</span>
          <button type="button" class="btn btn-icon btn-sm" (click)="toasts.dismiss(toast.id)"
                  [attr.aria-label]="'common.dismiss' | transloco">
            <app-icon name="close" />
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  protected readonly toasts = inject(ToastService);
}
