import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError } from '../../../core/models/api.models';
import { AuthCardComponent } from '../../../shared/components/auth-card.component';
import { controlError } from '../../../shared/validators/form-errors';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TranslocoPipe, AuthCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './forgot-password.component.html',
})
export class ForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(256)]],
  });

  protected readonly loading = signal(false);
  protected readonly sent = signal(false);
  protected readonly rateLimited = signal(false);

  /** Only filled by the API in development, where no mail server is connected. */
  protected readonly devToken = signal<string | null>(null);

  protected emailError(): string | null {
    return controlError(this.form.controls.email);
  }

  protected submit(): void {
    this.rateLimited.set(false);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { email } = this.form.getRawValue();
    this.loading.set(true);
    this.auth.forgotPassword(email).subscribe({
      next: (response) => {
        this.loading.set(false);
        this.devToken.set(response.resetToken);
        this.sent.set(true);
      },
      error: (error: ApiError) => {
        this.loading.set(false);
        this.rateLimited.set(error.status === 429);
      },
    });
  }

  protected resetQuery(): Record<string, string> {
    return { email: this.form.getRawValue().email.trim().toLowerCase(), token: this.devToken() ?? '' };
  }
}
