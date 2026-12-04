import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/models/api.models';
import { describeError } from '../../core/services/error-message';
import { ToastService } from '../../core/services/toast.service';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { controlError, fieldsMatch, strongPassword } from '../../shared/validators/form-errors';

/** The signed-in user's own page: who they are and a form to change the password. */
@Component({
  selector: 'app-account',
  standalone: true,
  imports: [ReactiveFormsModule, TranslocoPipe, AvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account.component.html',
})
export class AccountComponent {
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  protected readonly auth = inject(AuthService);

  readonly form = this.fb.nonNullable.group(
    {
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(100), strongPassword]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: fieldsMatch('newPassword', 'confirmPassword') },
  );

  protected readonly saving = signal(false);
  protected readonly errorText = signal<string | null>(null);

  protected error(name: 'currentPassword' | 'newPassword' | 'confirmPassword'): string | null {
    const control = this.form.controls[name];
    if (name === 'confirmPassword' && control.touched && !control.hasError('required') && this.form.hasError('mismatch')) {
      return 'auth.passwordMismatch';
    }
    return controlError(control);
  }

  protected submit(): void {
    this.errorText.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { currentPassword, newPassword } = this.form.getRawValue();
    this.saving.set(true);
    this.auth.changePassword({ currentPassword, newPassword }).subscribe({
      next: () => {
        // The API ends every session of this user, so sign in again with the new password.
        this.toast.success(this.transloco.translate('account.changed'));
        this.auth.logout(false);
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.errorText.set(
          error.status === 422 || error.status === 400 ? describeError(error, this.transloco) : null,
        );
      },
    });
  }
}
