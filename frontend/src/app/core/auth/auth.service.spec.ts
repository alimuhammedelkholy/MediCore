import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_URL } from '../config/app-config';
import { AuthResponse } from '../models/auth.models';
import { AuthService } from './auth.service';

@Component({ standalone: true, template: '' })
class BlankComponent {}

const session: AuthResponse = {
  accessToken: 'access-1',
  refreshToken: 'refresh-1',
  expiresAtUtc: '2030-01-01T00:00:00Z',
  user: { id: '1', fullName: 'Dr. Test', email: 'test@example.com', roles: ['Doctor'], permissions: ['patients.view'] },
};

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', component: BlankComponent }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const login = () => {
    service.login({ email: 'test@example.com', password: 'secret' }).subscribe();
    const request = http.expectOne(`${API_URL}/auth/login`);
    request.flush(session);
    return request;
  };

  it('stores the session after a successful login', () => {
    const request = login();

    expect(request.request.method).toBe('POST');
    expect(service.isAuthenticated()).toBe(true);
    expect(service.accessToken()).toBe('access-1');
    expect(service.user()?.fullName).toBe('Dr. Test');
  });

  it('answers permission and role checks from the signed-in user', () => {
    login();

    expect(service.hasPermission('patients.view')).toBe(true);
    expect(service.hasPermission('salaries.view')).toBe(false);
    expect(service.hasAnyPermission(['salaries.view', 'patients.view'])).toBe(true);
    expect(service.hasRole('Doctor')).toBe(true);
  });

  it('is not authenticated before login', () => {
    expect(service.isAuthenticated()).toBe(false);
    expect(service.hasPermission('patients.view')).toBe(false);
  });

  it('logout clears the session and revokes the refresh token on the server', () => {
    login();

    service.logout();

    const request = http.expectOne(`${API_URL}/auth/logout`);
    expect(request.request.body).toEqual({ refreshToken: 'refresh-1' });
    request.flush(null);
    expect(service.isAuthenticated()).toBe(false);
    expect(service.accessToken()).toBeNull();
  });
});
