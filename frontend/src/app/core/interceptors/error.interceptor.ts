import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { catchError, throwError } from 'rxjs';
import { API_URL } from '../config/app-config';
import { ToastService } from '../services/toast.service';
import { toApiError } from '../services/api-error';
import { SKIP_ERROR_TOAST } from './http-context';

/**
 * Registered first so it sees the final outcome of a call (after token refresh has been tried).
 * Turns HttpErrorResponse into ApiError and toasts the errors a form cannot explain
 * (network down, 403, 5xx). 400/404/409/422 are left to the caller.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  const transloco = inject(TranslocoService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || !req.url.startsWith(API_URL)) {
        return throwError(() => error);
      }

      const apiError = toApiError(error);

      if (!req.context.get(SKIP_ERROR_TOAST)) {
        if (apiError.status === 0) {
          toast.error(transloco.translate('errors.network'));
        } else if (apiError.status === 403) {
          toast.error(transloco.translate('errors.forbidden'));
        } else if (apiError.status >= 500) {
          toast.error(transloco.translate('errors.server'));
        }
      }

      return throwError(() => apiError);
    }),
  );
};
