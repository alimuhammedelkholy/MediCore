import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ConfirmService } from '../../core/services/confirm.service';

/** Native <dialog>: gives focus trapping, Esc handling and a backdrop without extra libraries. */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialog class="dialog" aria-labelledby="confirm-title" (cancel)="onCancel($event)" (click)="onBackdropClick($event)">
      @if (service.options(); as options) {
        <div class="dialog-body">
          <h2 id="confirm-title" class="dialog-title">{{ options.title }}</h2>
          <p class="dialog-message">{{ options.message }}</p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-secondary" (click)="service.resolve(false)">
              {{ options.cancelText ?? ('common.cancel' | transloco) }}
            </button>
            <button type="button" class="btn" [class.btn-danger]="options.danger" [class.btn-primary]="!options.danger"
                    (click)="service.resolve(true)">
              {{ options.confirmText ?? ('common.confirm' | transloco) }}
            </button>
          </div>
        </div>
      }
    </dialog>
  `,
})
export class ConfirmDialogComponent {
  protected readonly service = inject(ConfirmService);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const element = this.dialog()?.nativeElement;
      const shouldOpen = this.service.options() !== null;
      if (!element) {
        return;
      }
      if (shouldOpen && !element.open) {
        element.showModal();
      } else if (!shouldOpen && element.open) {
        element.close();
      }
    });
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.service.resolve(false);
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.service.resolve(false);
    }
  }
}
