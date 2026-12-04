import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { catchError, of } from 'rxjs';
import { ApiError } from '../../core/models/api.models';
import { describeError } from '../../core/services/error-message';
import { ToastService } from '../../core/services/toast.service';
import { emptyToNull } from '../../core/utils/dom';
import { toDateInput, todayInput, toTimeInput, toUtcIso } from '../../core/utils/datetime';
import { ModalComponent } from '../../shared/components/modal.component';
import { controlError } from '../../shared/validators/form-errors';
import { DoctorLookup } from '../doctors/doctor.models';
import { DoctorsApi } from '../doctors/doctors.api';
import { PatientLookup } from '../patients/patient.models';
import { PatientsApi } from '../patients/patients.api';
import { AppointmentDto, DURATION_OPTIONS, SaveAppointmentRequest } from './appointment.models';
import { AppointmentsApi } from './appointments.api';
import { PatientPickerComponent } from './patient-picker.component';

type FieldName = 'doctorId' | 'date' | 'time' | 'durationMinutes' | 'reason';

@Component({
  selector: 'app-appointment-form',
  standalone: true,
  imports: [ReactiveFormsModule, TranslocoPipe, ModalComponent, PatientPickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [title]="(appointment() ? 'appointments.editTitle' : 'appointments.bookTitle') | transloco" [wide]="true"
               (closed)="closed.emit()">
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="field">
          <app-patient-picker [(selected)]="patient" [locked]="appointment() !== null" [invalid]="patientMissing()" />
        </div>

        <div class="field">
          <label class="label" for="apt-doctor">{{ 'appointments.doctor' | transloco }}</label>
          <select id="apt-doctor" class="input" formControlName="doctorId" [attr.aria-invalid]="fieldError('doctorId') ? 'true' : null">
            <option value="">{{ 'appointments.selectDoctor' | transloco }}</option>
            @for (doctor of doctorOptions(); track doctor.id) {
              <option [value]="doctor.id">{{ doctor.name }} — {{ doctor.specialty }}</option>
            }
          </select>
          @if (fieldError('doctorId'); as key) {
            <p class="error-text" role="alert">{{ key | transloco }}</p>
          }
        </div>

        <div class="field-row field-row-3">
          <div class="field">
            <label class="label" for="apt-date">{{ 'appointments.date' | transloco }}</label>
            <input id="apt-date" class="input" type="date" formControlName="date" [min]="minDate"
                   [attr.aria-invalid]="fieldError('date') ? 'true' : null" />
            @if (fieldError('date'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
          <div class="field">
            <label class="label" for="apt-time">{{ 'appointments.time' | transloco }}</label>
            <input id="apt-time" class="input" type="time" formControlName="time" step="300"
                   [attr.aria-invalid]="fieldError('time') ? 'true' : null" />
            @if (fieldError('time'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
          <div class="field">
            <label class="label" for="apt-duration">{{ 'appointments.duration' | transloco }}</label>
            <select id="apt-duration" class="input" formControlName="durationMinutes">
              @for (minutes of durations(); track minutes) {
                <option [ngValue]="minutes">{{ 'appointments.minutes' | transloco: { count: minutes } }}</option>
              }
            </select>
          </div>
        </div>

        <div class="field">
          <label class="label" for="apt-reason">{{ 'appointments.reason' | transloco }}</label>
          <input id="apt-reason" class="input" formControlName="reason" maxlength="200" autocomplete="off"
                 [attr.aria-invalid]="fieldError('reason') ? 'true' : null" />
          @if (fieldError('reason'); as key) {
            <p class="error-text" role="alert">{{ key | transloco }}</p>
          }
        </div>

        <div class="field">
          <label class="label" for="apt-notes">{{ 'common.notes' | transloco }}</label>
          <textarea id="apt-notes" class="input textarea" rows="3" formControlName="notes" maxlength="500"></textarea>
        </div>

        @if (formError(); as message) {
          <p class="form-error" role="alert">{{ message }}</p>
        }

        <div class="dialog-actions">
          <button type="button" class="btn btn-secondary" (click)="closed.emit()">{{ 'common.cancel' | transloco }}</button>
          <button type="submit" class="btn btn-primary" [disabled]="saving()">
            {{ (saving() ? 'common.saving' : (appointment() ? 'common.save' : 'appointments.book')) | transloco }}
          </button>
        </div>
      </form>
    </app-modal>
  `,
})
export class AppointmentFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(AppointmentsApi);
  private readonly patientsApi = inject(PatientsApi);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  /** Pass an appointment to reschedule it; leave null to book a new one. */
  readonly appointment = input<AppointmentDto | null>(null);
  /** Patient to start with when booking from a patient's page. */
  readonly presetPatientId = input<string | null>(null);
  readonly saved = output<void>();
  readonly closed = output<void>();

  protected readonly patient = signal<PatientLookup | null>(null);
  protected readonly patientMissing = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly minDate = todayInput();

  private readonly activeDoctors = toSignal(
    inject(DoctorsApi)
      .lookup()
      .pipe(catchError(() => of<DoctorLookup[]>([]))),
    { initialValue: [] as DoctorLookup[] },
  );

  /** Deactivated doctors are not in the lookup; keep the current one selectable while editing. */
  protected readonly doctorOptions = computed(() => {
    const doctors = this.activeDoctors();
    const current = this.appointment();
    if (current && !doctors.some((d) => d.id === current.doctorId)) {
      return [...doctors, { id: current.doctorId, name: current.doctorName, specialty: current.specialty }];
    }
    return doctors;
  });

  protected readonly durations = computed(() => {
    const current = this.appointment()?.durationMinutes;
    return current && !DURATION_OPTIONS.includes(current) ? [...DURATION_OPTIONS, current].sort((a, b) => a - b) : DURATION_OPTIONS;
  });

  protected readonly fieldError = (name: FieldName) => controlError(this.form.controls[name]);

  protected readonly form = this.fb.nonNullable.group({
    doctorId: ['', [Validators.required]],
    date: [todayInput(), [Validators.required]],
    time: ['', [Validators.required]],
    durationMinutes: [30, [Validators.required]],
    reason: ['', [Validators.required, Validators.maxLength(200)]],
    notes: ['', [Validators.maxLength(500)]],
  });

  ngOnInit(): void {
    const existing = this.appointment();
    if (existing) {
      this.patient.set({ id: existing.patientId, fileNumber: existing.patientFileNumber, name: existing.patientName });
      this.form.patchValue({
        doctorId: existing.doctorId,
        date: toDateInput(existing.startsAt),
        time: toTimeInput(existing.startsAt),
        durationMinutes: existing.durationMinutes,
        reason: existing.reason,
        notes: existing.notes ?? '',
      });
      return;
    }

    const presetId = this.presetPatientId();
    if (presetId) {
      this.patientsApi.get(presetId).subscribe({
        next: (p) => this.patient.set({ id: p.id, fileNumber: p.fileNumber, name: p.fullName }),
        error: () => undefined,
      });
    }
  }

  protected submit(): void {
    const selectedPatient = this.patient();
    this.patientMissing.set(selectedPatient === null);

    if (this.form.invalid || !selectedPatient) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const startsAt = toUtcIso(value.date, value.time);
    const existing = this.appointment();

    // The server checks this too; catching it here saves a round trip and a confusing 422.
    if (!existing && new Date(startsAt).getTime() <= Date.now()) {
      this.formError.set(this.transloco.translate('errorCodes.AppointmentInThePast'));
      return;
    }

    const body: SaveAppointmentRequest = {
      patientId: selectedPatient.id,
      doctorId: value.doctorId,
      startsAt,
      durationMinutes: value.durationMinutes,
      reason: value.reason.trim(),
      notes: emptyToNull(value.notes),
    };

    this.saving.set(true);
    this.formError.set(null);
    const request$ = existing ? this.api.update(existing.id, body) : this.api.create(body);
    request$.subscribe({
      next: () => {
        this.toast.success(this.transloco.translate(existing ? 'appointments.updated' : 'appointments.booked'));
        this.saved.emit();
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.formError.set(describeError(error, this.transloco));
      },
    });
  }
}
