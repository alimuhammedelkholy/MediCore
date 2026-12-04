import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import { ModalComponent } from '../../shared/components/modal.component';
import { LocalDatePipe } from '../../shared/pipes/local-date.pipe';
import { controlError } from '../../shared/validators/form-errors';
import { AppointmentDto } from './appointment.models';

/** Asks why an appointment is being cancelled; the reason is kept on the record. */
@Component({
  selector: 'app-cancel-appointment-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, TranslocoPipe, ModalComponent, LocalDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [title]="'appointments.cancelTitle' | transloco" (closed)="closed.emit()">
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <p>
          {{ 'appointments.cancelIntro' | transloco: { patient: appointment().patientName, when: (appointment().startsAt | localDate) } }}
        </p>
        <div class="field">
          <label class="label" for="cancel-reason">{{ 'appointments.cancelReason' | transloco }}</label>
          <textarea id="cancel-reason" class="input textarea" rows="3" formControlName="reason" maxlength="300"
                    [attr.aria-invalid]="reasonError() ? 'true' : null"></textarea>
          @if (reasonError(); as key) {
            <p class="error-text" role="alert">{{ key | transloco }}</p>
          }
        </div>
        <div class="dialog-actions">
          <button type="button" class="btn btn-secondary" (click)="closed.emit()">{{ 'appointments.keep' | transloco }}</button>
          <button type="submit" class="btn btn-danger">{{ 'appointments.cancelConfirm' | transloco }}</button>
        </div>
      </form>
    </app-modal>
  `,
})
export class CancelAppointmentDialogComponent {
  private readonly fb = inject(FormBuilder);

  readonly appointment = input.required<AppointmentDto>();
  readonly confirmed = output<string>();
  readonly closed = output<void>();

  protected readonly form = this.fb.nonNullable.group({
    reason: ['', [Validators.required, Validators.maxLength(300)]],
  });

  protected readonly reasonError = () => controlError(this.form.controls.reason);

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.confirmed.emit(this.form.controls.reason.value.trim());
  }
}
