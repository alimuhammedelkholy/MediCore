import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { permissionGuard } from './permission.guard';

class FakeAuthService {
  permissions: string[] = [];
  hasAnyPermission = (required: string | string[]) => {
    const list = Array.isArray(required) ? required : [required];
    return list.length === 0 || list.some((p) => this.permissions.includes(p));
  };
}

describe('permissionGuard', () => {
  let auth: FakeAuthService;

  beforeEach(() => {
    auth = new FakeAuthService();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
  });

  const run = (data: Record<string, unknown>) =>
    TestBed.runInInjectionContext(() =>
      permissionGuard({ data } as unknown as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  it('allows routes that declare no permission', () => {
    expect(run({})).toBe(true);
  });

  it('allows users who hold the required permission', () => {
    auth.permissions = ['patients.view'];

    expect(run({ permission: 'patients.view' })).toBe(true);
  });

  it('allows users who hold any permission from a list', () => {
    auth.permissions = ['patients.edit'];

    expect(run({ permission: ['patients.view', 'patients.edit'] })).toBe(true);
  });

  it('redirects users without the permission to /forbidden', () => {
    const result = run({ permission: 'salaries.view' }) as UrlTree;

    expect(result.toString()).toBe('/forbidden');
  });
});
