import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError } from '../../../core/models/api.models';
import { describeError } from '../../../core/services/error-message';
import { AuthCardComponent } from '../../../shared/components/auth-card.component';
import { controlError, fieldsMatch, strongPassword } from '../../../shared/validators/form-errors';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TranslocoPipe, AuthCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './register.component.html',
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  readonly form = this.fb.nonNullable.group(
    {
      fullName: ['', [Validators.required, Validators.maxLength(150)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(256)]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(100), strongPassword]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: fieldsMatch('password', 'confirmPassword') },
  );

  protected readonly loading = signal(false);
  protected readonly errorText = signal<string | null>(null);

  protected error(name: 'fullName' | 'email' | 'password' | 'confirmPassword'): string | null {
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

    const { fullName, email, password } = this.form.getRawValue();
    this.loading.set(true);
    this.auth.register({ fullName, email, password }).subscribe({
      next: () => void this.router.navigateByUrl('/'),
      error: (error: ApiError) => {
        this.loading.set(false);
        this.errorText.set(this.messageFor(error));
      },
    });
  }

  private messageFor(error: ApiError): string | null {
    switch (error.status) {
      case 409:
        return this.transloco.translate('auth.emailTaken');
      case 403:
        return this.transloco.translate('auth.registrationDisabled');
      case 400:
      case 422:
        return describeError(error, this.transloco);
      case 429:
        return this.transloco.translate('auth.tooManyAttempts');
      default:
        // Network and server errors are already shown as a toast by the error interceptor.
        return null;
    }
  }
}
