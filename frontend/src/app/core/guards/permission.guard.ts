import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';

/**
 * Reads the required permission(s) from route data, for example:
 *   { path: 'patients', canActivate: [permissionGuard], data: { permission: 'patients.view' } }
 * The server still enforces every permission; this only keeps users out of screens they cannot use.
 */
export const permissionGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const required = route.data['permission'] as string | string[] | undefined;
  if (required === undefined) {
    return true;
  }

  return auth.hasAnyPermission(required) ? true : router.createUrlTree(['/forbidden']);
};
