import { ChangeDetectionStrategy, Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { ApiError } from '../../core/models/api.models';
import { describeError } from '../../core/services/error-message';
import { ToastService } from '../../core/services/toast.service';
import { emptyToNull } from '../../core/utils/dom';
import { ModalComponent } from '../../shared/components/modal.component';
import { controlError } from '../../shared/validators/form-errors';
import { DepartmentDto } from './department.models';
import { DepartmentsApi } from './departments.api';

@Component({
  selector: 'app-department-form',
  standalone: true,
  imports: [ReactiveFormsModule, TranslocoPipe, ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [title]="(department() ? 'departments.editTitle' : 'departments.addTitle') | transloco" (closed)="closed.emit()">
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="field">
          <label class="label" for="dep-name">{{ 'departments.name' | transloco }}</label>
          <input id="dep-name" class="input" formControlName="name" maxlength="100"
                 [attr.aria-invalid]="fieldError('name') ? 'true' : null" />
          @if (fieldError('name'); as key) {
            <p class="error-text" role="alert">{{ key | transloco }}</p>
          }
        </div>

        <div class="field-row">
          <div class="field">
            <label class="label" for="dep-code">{{ 'departments.code' | transloco }}</label>
            <input id="dep-code" class="input" formControlName="code" maxlength="20" autocapitalize="characters"
                   [attr.aria-invalid]="fieldError('code') ? 'true' : null" />
            @if (fieldError('code'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            } @else {
              <p class="hint">{{ (department() ? 'departments.codeLocked' : 'departments.codeHint') | transloco }}</p>
            }
          </div>
          <div class="field">
            <label class="label" for="dep-capacity">{{ 'departments.capacity' | transloco }}</label>
            <input id="dep-capacity" class="input" type="number" formControlName="capacity" min="0"
                   [attr.aria-invalid]="fieldError('capacity') ? 'true' : null" />
            @if (fieldError('capacity'); as key) {
              <p class="error-text" role="alert">{{ key | transloco }}</p>
            }
          </div>
        </div>

        <div class="field">
          <label class="label" for="dep-description">{{ 'departments.description' | transloco }}</label>
          <textarea id="dep-description" class="input textarea" rows="3" formControlName="description" maxlength="500"></textarea>
        </div>

        @if (department()) {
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
export class DepartmentFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(DepartmentsApi);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  /** Pass a department to edit it; leave null to create a new one. */
  readonly department = input<DepartmentDto | null>(null);
  readonly saved = output<void>();
  readonly closed = output<void>();

  protected readonly fieldError = (name: 'name' | 'code' | 'capacity') => controlError(this.form.controls[name]);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    code: ['', [Validators.required, Validators.maxLength(20), Validators.pattern(/^[A-Za-z0-9-]+$/)]],
    capacity: [0, [Validators.required, Validators.min(0), Validators.max(100000)]],
    description: ['', [Validators.maxLength(500)]],
    isActive: [true],
  });

  ngOnInit(): void {
    const existing = this.department();
    if (existing) {
      this.form.patchValue({
        name: existing.name,
        code: existing.code,
        capacity: existing.capacity,
        description: existing.description ?? '',
        isActive: existing.isActive,
      });
      // The code identifies the department and cannot change after creation.
      this.form.controls.code.disable();
    }
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const existing = this.department();
    const request$ = existing
      ? this.api.update(existing.id, {
          name: value.name.trim(),
          capacity: value.capacity,
          description: emptyToNull(value.description),
          isActive: value.isActive,
        })
      : this.api.create({
          name: value.name.trim(),
          code: value.code.trim(),
          capacity: value.capacity,
          description: emptyToNull(value.description),
        });

    this.saving.set(true);
    this.formError.set(null);
    request$.subscribe({
      next: () => {
        this.toast.success(this.transloco.translate(existing ? 'departments.updated' : 'departments.created'));
        this.saved.emit();
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.formError.set(describeError(error, this.transloco));
      },
    });
  }
}
