import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError } from '../../../core/models/api.models';
import { LanguageService } from '../../../core/services/language.service';
import { ThemeService } from '../../../core/services/theme.service';
import { environment } from '../../../../environments/environment';
import { ApiStatusComponent } from '../../../shared/components/api-status.component';
import { IconComponent } from '../../../shared/components/icon.component';

type FieldName = 'email' | 'password';

interface DemoAccount {
  labelKey: string;
  email: string;
  password: string;
}

/** Seeded by the API in Development. Shown only in development builds, never in production. */
const DEMO_ACCOUNTS: DemoAccount[] = [
  { labelKey: 'auth.demoAdmin', email: 'admin@medicore.local', password: 'Admin#12345' },
  { labelKey: 'auth.demoReception', email: 'reception@medicore.local', password: 'Reception#12345' },
  { labelKey: 'auth.demoDoctor', email: 'doctor@medicore.local', password: 'Doctor#12345' },
];

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TranslocoPipe, ApiStatusComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly language = inject(LanguageService);
  protected readonly theme = inject(ThemeService);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  protected readonly demoAccounts = environment.production ? [] : DEMO_ACCOUNTS;
  protected readonly loading = signal(false);
  protected readonly errorKey = signal<string | null>(null);

  protected fillDemo(account: DemoAccount): void {
    this.form.setValue({ email: account.email, password: account.password });
    this.errorKey.set(null);
  }

  /** Translation key of the first error on a touched field, or null. */
  fieldError(name: FieldName): string | null {
    const control = this.form.controls[name];
    if (!control.touched || control.valid) {
      return null;
    }
    if (control.hasError('required')) {
      return 'validation.required';
    }
    if (control.hasError('email')) {
      return 'validation.email';
    }
    return null;
  }

  submit(): void {
    this.errorKey.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        // Only follow in-app paths so a crafted link cannot redirect users to another site.
        const target = returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/';
        void this.router.navigateByUrl(target);
      },
      error: (error: ApiError) => {
        this.loading.set(false);
        this.errorKey.set(this.messageKeyFor(error));
      },
    });
  }

  private messageKeyFor(error: ApiError): string | null {
    switch (error.status) {
      case 400:
      case 401:
        return 'auth.invalidCredentials';
      case 423:
        return 'auth.accountLocked';
      case 429:
        return 'auth.tooManyAttempts';
      default:
        // Network and server errors are already shown as a toast by the error interceptor.
        return null;
    }
  }
}
