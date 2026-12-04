import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError } from '../../../core/models/api.models';
import { describeError } from '../../../core/services/error-message';
import { ToastService } from '../../../core/services/toast.service';
import { AuthCardComponent } from '../../../shared/components/auth-card.component';
import { controlError, fieldsMatch, strongPassword } from '../../../shared/validators/form-errors';

/** Opened from the link in the reset e-mail: /reset-password?email=...&token=... */
@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TranslocoPipe, AuthCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reset-password.component.html',
})
export class ResetPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  protected readonly email = this.route.snapshot.queryParamMap.get('email') ?? '';
  private readonly token = this.route.snapshot.queryParamMap.get('token') ?? '';
  protected readonly linkIsComplete = this.email !== '' && this.token !== '';

  readonly form = this.fb.nonNullable.group(
    {
      newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(100), strongPassword]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: fieldsMatch('newPassword', 'confirmPassword') },
  );

  protected readonly loading = signal(false);
  protected readonly errorText = signal<string | null>(null);

  protected error(name: 'newPassword' | 'confirmPassword'): string | null {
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

    this.loading.set(true);
    this.auth
      .resetPassword({ email: this.email, token: this.token, newPassword: this.form.getRawValue().newPassword })
      .subscribe({
        next: () => {
          this.toast.success(this.transloco.translate('auth.resetDone'));
          void this.router.navigateByUrl('/login');
        },
        error: (error: ApiError) => {
          this.loading.set(false);
          this.errorText.set(
            error.status === 401
              ? this.transloco.translate('auth.resetInvalid')
              : error.status === 429
                ? this.transloco.translate('auth.tooManyAttempts')
                : error.status === 400
                  ? describeError(error, this.transloco)
                  : null,
          );
        },
      });
  }
}
