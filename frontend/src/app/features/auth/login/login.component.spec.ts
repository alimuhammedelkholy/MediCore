import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoLoader, provideTransloco } from '@jsverse/transloco';
import { of } from 'rxjs';
import { API_URL } from '../../../core/config/app-config';
import { LoginComponent } from './login.component';

class EmptyLoader implements TranslocoLoader {
  getTranslation() {
    return of({});
  }
}

describe('LoginComponent form validation', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTransloco({
          config: { availableLangs: ['en', 'ar'], defaultLang: 'en', prodMode: true },
          loader: EmptyLoader,
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  it('shows required errors and does not call the API when the form is empty', () => {
    component.submit();

    expect(component.form.invalid).toBe(true);
    expect(component.fieldError('email')).toBe('validation.required');
    expect(component.fieldError('password')).toBe('validation.required');
    http.expectNone(`${API_URL}/auth/login`);
  });

  it('rejects a malformed email address', () => {
    component.form.setValue({ email: 'not-an-email', password: 'secret' });
    component.submit();

    expect(component.fieldError('email')).toBe('validation.email');
    http.expectNone(`${API_URL}/auth/login`);
  });

  it('posts the credentials when the form is valid', () => {
    component.form.setValue({ email: 'doctor@example.com', password: 'secret' });
    component.submit();

    const request = http.expectOne(`${API_URL}/auth/login`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ email: 'doctor@example.com', password: 'secret' });
  });
});
