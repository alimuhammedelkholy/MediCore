import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { catchError, of } from 'rxjs';
import { ApiError } from '../../core/models/api.models';
import { describeError } from '../../core/services/error-message';
import { ToastService } from '../../core/services/toast.service';
import { emptyToNull } from '../../core/utils/dom';
import { ModalComponent } from '../../shared/components/modal.component';
import { controlError } from '../../shared/validators/form-errors';
import { DepartmentLookup } from '../departments/department.models';
import { DepartmentsApi } from '../departments/departments.api';
import { DoctorDto, SaveDoctorRequest } from './doctor.models';
import { DoctorsApi } from './doctors.api';

const PHONE_PATTERN = /^[+0-9\s()-]{7,20}$/;

type FieldName =
  | 'firstName'
  | 'lastName'
  | 'email'
  | 'phone'
  | 'specialty'
  | 'licenseNumber'
  | 'departmentId'
  | 'consultationFee';

@Component({
  selector: 'app-doctor-form',
  standalone: true,
  imports: [ReactiveFormsModule, TranslocoPipe, ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [title]="(doctor() ? 'doctors.editTitle' : 'doctors.addTitle') | transloco" [wide]="true" (closed)="closed.emit()">
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="field-row">
          <div class="field">
            <label class="label" for="doc-first">{{ 'doctors.firstName' | transloco }}</label>
            <input id="doc-first" class="input" formControlName="firstName" maxlength="60" autocomplete="off"
                   [attr.aria-invalid]="fieldError('firstName') ? 'true' : null" />
            @if (fieldError('firstName'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
          <div class="field">
            <label class="label" for="doc-last">{{ 'doctors.lastName' | transloco }}</label>
            <input id="doc-last" class="input" formControlName="lastName" maxlength="60" autocomplete="off"
                   [attr.aria-invalid]="fieldError('lastName') ? 'true' : null" />
            @if (fieldError('lastName'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
        </div>

        <div class="field-row">
          <div class="field">
            <label class="label" for="doc-email">{{ 'common.email' | transloco }}</label>
            <input id="doc-email" class="input" type="email" formControlName="email" maxlength="150" autocomplete="off"
                   [attr.aria-invalid]="fieldError('email') ? 'true' : null" />
            @if (fieldError('email'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
          <div class="field">
            <label class="label" for="doc-phone">{{ 'common.phone' | transloco }}</label>
            <input id="doc-phone" class="input" type="tel" formControlName="phone" maxlength="20" autocomplete="off"
                   [attr.aria-invalid]="fieldError('phone') ? 'true' : null" />
            @if (fieldError('phone'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
        </div>

        <div class="field-row">
          <div class="field">
            <label class="label" for="doc-specialty">{{ 'doctors.specialty' | transloco }}</label>
            <input id="doc-specialty" class="input" formControlName="specialty" maxlength="100"
                   [attr.aria-invalid]="fieldError('specialty') ? 'true' : null" />
            @if (fieldError('specialty'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
          <div class="field">
            <label class="label" for="doc-license">{{ 'doctors.licenseNumber' | transloco }}</label>
            <input id="doc-license" class="input" formControlName="licenseNumber" maxlength="50" autocomplete="off"
                   [attr.aria-invalid]="fieldError('licenseNumber') ? 'true' : null" />
            @if (fieldError('licenseNumber'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
        </div>

        <div class="field-row">
          <div class="field">
            <label class="label" for="doc-department">{{ 'doctors.department' | transloco }}</label>
            <select id="doc-department" class="input" formControlName="departmentId"
                    [attr.aria-invalid]="fieldError('departmentId') ? 'true' : null">
              <option value="">{{ 'doctors.selectDepartment' | transloco }}</option>
              @for (department of departmentOptions(); track department.id) {
                <option [value]="department.id">{{ department.name }}</option>
              }
            </select>
            @if (fieldError('departmentId'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
          <div class="field">
            <label class="label" for="doc-fee">{{ 'doctors.fee' | transloco }}</label>
            <input id="doc-fee" class="input" type="number" formControlName="consultationFee" min="0" step="0.01"
                   [attr.aria-invalid]="fieldError('consultationFee') ? 'true' : null" />
            @if (fieldError('consultationFee'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
        </div>

        <div class="field">
          <label class="label" for="doc-bio">{{ 'doctors.bio' | transloco }}</label>
          <textarea id="doc-bio" class="input textarea" rows="3" formControlName="bio" maxlength="1000"></textarea>
        </div>

        @if (doctor()) {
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
export class DoctorFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(DoctorsApi);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  /** Pass a doctor to edit; leave null to add a new one. */
  readonly doctor = input<DoctorDto | null>(null);
  readonly saved = output<void>();
  readonly closed = output<void>();

  private readonly activeDepartments = toSignal(
    inject(DepartmentsApi)
      .lookup()
      .pipe(catchError(() => of<DepartmentLookup[]>([]))),
    { initialValue: [] as DepartmentLookup[] },
  );

  /** The lookup only returns active departments, so keep the doctor's current one selectable. */
  protected readonly departmentOptions = computed(() => {
    const options = this.activeDepartments();
    const current = this.doctor();
    if (current && !options.some((d) => d.id === current.departmentId)) {
      return [...options, { id: current.departmentId, name: current.departmentName }];
    }
    return options;
  });

  protected readonly fieldError = (name: FieldName) => controlError(this.form.controls[name]);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(60)]],
    lastName: ['', [Validators.required, Validators.maxLength(60)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    specialty: ['', [Validators.required, Validators.maxLength(100)]],
    licenseNumber: ['', [Validators.required, Validators.maxLength(50)]],
    departmentId: ['', [Validators.required]],
    consultationFee: [0, [Validators.required, Validators.min(0), Validators.max(1000000)]],
    bio: ['', [Validators.maxLength(1000)]],
    isActive: [true],
  });

  ngOnInit(): void {
    const existing = this.doctor();
    if (existing) {
      this.form.patchValue({
        firstName: existing.firstName,
        lastName: existing.lastName,
        email: existing.email,
        phone: existing.phone,
        specialty: existing.specialty,
        licenseNumber: existing.licenseNumber,
        departmentId: existing.departmentId,
        consultationFee: existing.consultationFee,
        bio: existing.bio ?? '',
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
    const body: SaveDoctorRequest = {
      firstName: value.firstName.trim(),
      lastName: value.lastName.trim(),
      email: value.email.trim(),
      phone: value.phone.trim(),
      specialty: value.specialty.trim(),
      licenseNumber: value.licenseNumber.trim(),
      departmentId: value.departmentId,
      consultationFee: value.consultationFee,
      bio: emptyToNull(value.bio),
    };

    const existing = this.doctor();
    const request$ = existing
      ? this.api.update(existing.id, { ...body, isActive: value.isActive })
      : this.api.create(body);

    this.saving.set(true);
    this.formError.set(null);
    request$.subscribe({
      next: () => {
        this.toast.success(this.transloco.translate(existing ? 'doctors.updated' : 'doctors.created'));
        this.saved.emit();
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.formError.set(describeError(error, this.transloco));
      },
    });
  }
}
