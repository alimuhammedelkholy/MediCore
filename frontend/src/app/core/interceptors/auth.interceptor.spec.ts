import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TokenStorage } from '../auth/token-storage.service';
import { API_URL } from '../config/app-config';
import { AuthResponse } from '../models/auth.models';
import { authInterceptor } from './auth.interceptor';

@Component({ standalone: true, template: '' })
class BlankComponent {}

const session: AuthResponse = {
  accessToken: 'old-access',
  refreshToken: 'old-refresh',
  expiresAtUtc: '2030-01-01T00:00:00Z',
  user: { id: '1', fullName: 'Dr. Test', email: 'test@example.com', roles: [], permissions: [] },
};

describe('authInterceptor', () => {
  let client: HttpClient;
  let http: HttpTestingController;
  let storage: TokenStorage;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', component: BlankComponent }]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    storage = TestBed.inject(TokenStorage);
    storage.saveSession(session);
  });

  afterEach(() => http.verify());

  it('adds the bearer token to API requests', () => {
    client.get(`${API_URL}/patients`).subscribe();

    const request = http.expectOne(`${API_URL}/patients`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer old-access');
    request.flush([]);
  });

  it('does not add the token to requests outside the API', () => {
    client.get('/i18n/en.json').subscribe();

    const request = http.expectOne('/i18n/en.json');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });

  it('refreshes the token once on 401 and retries the original request', () => {
    let body: unknown;
    client.get(`${API_URL}/patients`).subscribe((response) => (body = response));

    http.expectOne(`${API_URL}/patients`).flush({}, { status: 401, statusText: 'Unauthorized' });

    const refresh = http.expectOne(`${API_URL}/auth/refresh`);
    expect(refresh.request.body).toEqual({ refreshToken: 'old-refresh' });
    refresh.flush({ ...session, accessToken: 'new-access', refreshToken: 'new-refresh' });

    const retry = http.expectOne(`${API_URL}/patients`);
    expect(retry.request.headers.get('Authorization')).toBe('Bearer new-access');
    retry.flush({ ok: true });

    expect(body).toEqual({ ok: true });
    expect(storage.refreshToken).toBe('new-refresh');
  });

  it('signs the user out when the refresh fails', () => {
    let failed = false;
    client.get(`${API_URL}/patients`).subscribe({ error: () => (failed = true) });

    http.expectOne(`${API_URL}/patients`).flush({}, { status: 401, statusText: 'Unauthorized' });
    http.expectOne(`${API_URL}/auth/refresh`).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(failed).toBe(true);
    expect(storage.accessToken).toBeNull();
  });
});
