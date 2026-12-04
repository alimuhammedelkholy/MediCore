import { ChangeDetectionStrategy, Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { ApiError } from '../../core/models/api.models';
import { describeError } from '../../core/services/error-message';
import { ToastService } from '../../core/services/toast.service';
import { emptyToNull } from '../../core/utils/dom';
import { todayInput } from '../../core/utils/datetime';
import { ModalComponent } from '../../shared/components/modal.component';
import { controlError, notInFuture } from '../../shared/validators/form-errors';
import { BLOOD_TYPES, BloodType, GENDERS, Gender, PatientDto, SavePatientRequest } from './patient.models';
import { PatientsApi } from './patients.api';

const PHONE_PATTERN = /^[+0-9\s()-]{7,20}$/;

type FieldName = 'firstName' | 'lastName' | 'dateOfBirth' | 'gender' | 'phone' | 'email' | 'emergencyContactPhone';

@Component({
  selector: 'app-patient-form',
  standalone: true,
  imports: [ReactiveFormsModule, TranslocoPipe, ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [title]="(patient() ? 'patients.editTitle' : 'patients.addTitle') | transloco" [wide]="true" (closed)="closed.emit()">
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <h3 class="form-section">{{ 'patients.sectionPersonal' | transloco }}</h3>
        <div class="field-row">
          <div class="field">
            <label class="label" for="pat-first">{{ 'doctors.firstName' | transloco }}</label>
            <input id="pat-first" class="input" formControlName="firstName" maxlength="60" autocomplete="off"
                   [attr.aria-invalid]="fieldError('firstName') ? 'true' : null" />
            @if (fieldError('firstName'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
          <div class="field">
            <label class="label" for="pat-last">{{ 'doctors.lastName' | transloco }}</label>
            <input id="pat-last" class="input" formControlName="lastName" maxlength="60" autocomplete="off"
                   [attr.aria-invalid]="fieldError('lastName') ? 'true' : null" />
            @if (fieldError('lastName'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
        </div>

        <div class="field-row field-row-3">
          <div class="field">
            <label class="label" for="pat-dob">{{ 'patients.dateOfBirth' | transloco }}</label>
            <input id="pat-dob" class="input" type="date" formControlName="dateOfBirth" [max]="today"
                   [attr.aria-invalid]="fieldError('dateOfBirth') ? 'true' : null" />
            @if (fieldError('dateOfBirth'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
          <div class="field">
            <label class="label" for="pat-gender">{{ 'patients.gender' | transloco }}</label>
            <select id="pat-gender" class="input" formControlName="gender"
                    [attr.aria-invalid]="fieldError('gender') ? 'true' : null">
              <option value="">{{ 'common.select' | transloco }}</option>
              @for (gender of genders; track gender) {
                <option [value]="gender">{{ 'gender.' + gender | transloco }}</option>
              }
            </select>
            @if (fieldError('gender'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
          <div class="field">
            <label class="label" for="pat-blood">{{ 'patients.bloodType' | transloco }}</label>
            <select id="pat-blood" class="input" formControlName="bloodType">
              <option value="">{{ 'patients.bloodUnknown' | transloco }}</option>
              @for (type of bloodTypes; track type) {
                <option [value]="type">{{ type }}</option>
              }
            </select>
          </div>
        </div>

        <h3 class="form-section">{{ 'patients.sectionContact' | transloco }}</h3>
        <div class="field-row">
          <div class="field">
            <label class="label" for="pat-phone">{{ 'common.phone' | transloco }}</label>
            <input id="pat-phone" class="input" type="tel" formControlName="phone" maxlength="20" autocomplete="off"
                   [attr.aria-invalid]="fieldError('phone') ? 'true' : null" />
            @if (fieldError('phone'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
          <div class="field">
            <label class="label" for="pat-email">{{ 'common.emailOptional' | transloco }}</label>
            <input id="pat-email" class="input" type="email" formControlName="email" maxlength="150" autocomplete="off"
                   [attr.aria-invalid]="fieldError('email') ? 'true' : null" />
            @if (fieldError('email'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
        </div>
        <div class="field-row">
          <div class="field">
            <label class="label" for="pat-address">{{ 'patients.address' | transloco }}</label>
            <input id="pat-address" class="input" formControlName="address" maxlength="250" />
          </div>
          <div class="field">
            <label class="label" for="pat-national">{{ 'patients.nationalId' | transloco }}</label>
            <input id="pat-national" class="input" formControlName="nationalId" maxlength="20" autocomplete="off" />
          </div>
        </div>

        <div class="field-row">
          <div class="field">
            <label class="label" for="pat-emergency-name">{{ 'patients.emergencyName' | transloco }}</label>
            <input id="pat-emergency-name" class="input" formControlName="emergencyContactName" maxlength="100" />
          </div>
          <div class="field">
            <label class="label" for="pat-emergency-phone">{{ 'patients.emergencyPhone' | transloco }}</label>
            <input id="pat-emergency-phone" class="input" type="tel" formControlName="emergencyContactPhone" maxlength="20"
                   [attr.aria-invalid]="fieldError('emergencyContactPhone') ? 'true' : null" />
            @if (fieldError('emergencyContactPhone'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
        </div>

        <h3 class="form-section">{{ 'patients.sectionMedical' | transloco }}</h3>
        <div class="field">
          <label class="label" for="pat-allergies">{{ 'patients.allergies' | transloco }}</label>
          <textarea id="pat-allergies" class="input textarea" rows="2" formControlName="allergies" maxlength="500"></textarea>
        </div>
        <div class="field">
          <label class="label" for="pat-notes">{{ 'common.notes' | transloco }}</label>
          <textarea id="pat-notes" class="input textarea" rows="3" formControlName="notes" maxlength="1000"></textarea>
        </div>

        @if (patient()) {
          <label class="checkbox">
            <input type="checkbox" formControlName="isActive" />
            <span>{{ 'common.active' | transloco }}</span>
          </label>
        }

        @if (formError(); as message) {
          <p class="form-error" role="alert">{{ message }}</p>
        }

        <div class="dialog-actions">
          <button type="button" class="btn btn-secondary" (click)="closed.emit()">{{ 'common.cancel' | transloco }}</button>
          <button type="submit" class="btn btn-primary" [disabled]="saving()">
            {{ (saving() ? 'common.saving' : 'common.save') | transloco }}
          </button>
        </div>
      </form>
    </app-modal>
  `,
})
export class PatientFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(PatientsApi);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  /** Pass a patient to edit; leave null to register a new one. */
  readonly patient = input<PatientDto | null>(null);
  readonly saved = output<void>();
  readonly closed = output<void>();

  protected readonly genders = GENDERS;
  protected readonly bloodTypes = BLOOD_TYPES;
  protected readonly today = todayInput();

  protected readonly fieldError = (name: FieldName) => controlError(this.form.controls[name]);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(60)]],
    lastName: ['', [Validators.required, Validators.maxLength(60)]],
    dateOfBirth: ['', [Validators.required, notInFuture]],
    gender: ['', [Validators.required]],
    bloodType: [''],
    phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    email: ['', [Validators.email, Validators.maxLength(150)]],
    address: ['', [Validators.maxLength(250)]],
    nationalId: ['', [Validators.maxLength(20)]],
    emergencyContactName: ['', [Validators.maxLength(100)]],
    emergencyContactPhone: ['', [Validators.pattern(PHONE_PATTERN)]],
    allergies: ['', [Validators.maxLength(500)]],
    notes: ['', [Validators.maxLength(1000)]],
    isActive: [true],
  });

  ngOnInit(): void {
    const existing = this.patient();
    if (existing) {
      this.form.patchValue({
        firstName: existing.firstName,
        lastName: existing.lastName,
        dateOfBirth: existing.dateOfBirth.slice(0, 10),
        gender: existing.gender,
        bloodType: existing.bloodType ?? '',
        phone: existing.phone,
        email: existing.email ?? '',
        address: existing.address ?? '',
        nationalId: existing.nationalId ?? '',
        emergencyContactName: existing.emergencyContactName ?? '',
        emergencyContactPhone: existing.emergencyContactPhone ?? '',
        allergies: existing.allergies ?? '',
        notes: existing.notes ?? '',
        isActive: existing.isActive,
      });
    }
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const body: SavePatientRequest = {
      firstName: value.firstName.trim(),
      lastName: value.lastName.trim(),
      dateOfBirth: value.dateOfBirth,
      gender: value.gender as Gender,
      phone: value.phone.trim(),
      email: emptyToNull(value.email),
      address: emptyToNull(value.address),
      nationalId: emptyToNull(value.nationalId),
      bloodType: (emptyToNull(value.bloodType) as BloodType | null),
      emergencyContactName: emptyToNull(value.emergencyContactName),
      emergencyContactPhone: emptyToNull(value.emergencyContactPhone),
      allergies: emptyToNull(value.allergies),
      notes: emptyToNull(value.notes),
    };

    const existing = this.patient();
    const request$ = existing
      ? this.api.update(existing.id, { ...body, isActive: value.isActive })
      : this.api.create(body);

    this.saving.set(true);
    this.formError.set(null);
    request$.subscribe({
      next: () => {
        this.toast.success(this.transloco.translate(existing ? 'patients.updated' : 'patients.created'));
        this.saved.emit();
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.formError.set(describeError(error, this.transloco));
      },
    });
  }
}
