import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { authGuard, guestGuard } from './auth.guard';

class FakeAuthService {
  authenticated = false;
  isAuthenticated = () => this.authenticated;
}

describe('auth guards', () => {
  let auth: FakeAuthService;

  beforeEach(() => {
    auth = new FakeAuthService();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
  });

  const run = (guard: CanActivateFn, url = '/patients') =>
    TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot));

  it('lets authenticated users reach protected routes', () => {
    auth.authenticated = true;

    expect(run(authGuard)).toBe(true);
  });

  it('redirects anonymous users to /login and remembers the requested url', () => {
    const result = run(authGuard) as UrlTree;

    expect(result.toString().startsWith('/login')).toBe(true);
    expect(result.queryParams['returnUrl']).toBe('/patients');
  });

  it('guestGuard lets anonymous users see the login page', () => {
    expect(run(guestGuard)).toBe(true);
  });

  it('guestGuard sends signed-in users to the app root', () => {
    auth.authenticated = true;

    const result = run(guestGuard) as UrlTree;

    expect(result.toString()).toBe('/');
  });
});
