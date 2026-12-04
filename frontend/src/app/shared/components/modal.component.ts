import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, input, output, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconComponent } from './icon.component';

let nextId = 0;

/**
 * Modal built on the native <dialog>. Render it with @if and it opens itself; the parent removes it
 * when `closed` fires. Backdrop clicks do not close it, so a half-filled form is not lost by accident.
 */
@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [TranslocoPipe, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialog class="dialog modal" [class.modal-wide]="wide()" [attr.aria-labelledby]="titleId"
            (cancel)="onCancel($event)">
      <div class="modal-header">
        <h2 class="dialog-title" [id]="titleId">{{ title() }}</h2>
        <button type="button" class="btn btn-icon btn-sm" (click)="closed.emit()"
                [attr.aria-label]="'common.close' | transloco">
          <app-icon name="close" />
        </button>
      </div>
      <div class="modal-body">
        <ng-content />
      </div>
    </dialog>
  `,
})
export class ModalComponent {
  readonly title = input.required<string>();
  readonly wide = input(false);
  readonly closed = output<void>();

  protected readonly titleId = `modal-title-${nextId++}`;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.closed.emit();
  }
}
