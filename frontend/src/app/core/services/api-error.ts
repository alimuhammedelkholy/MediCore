import { HttpErrorResponse } from '@angular/common/http';
import { ApiError, ProblemDetailsResponse } from '../models/api.models';

export function toApiError(error: HttpErrorResponse): ApiError {
  const body =
    typeof error.error === 'object' && error.error !== null ? (error.error as ProblemDetailsResponse) : null;

  return {
    status: error.status,
    title: body?.title ?? error.statusText,
    detail: body?.detail,
    code: body?.code,
    traceId: body?.traceId,
    errors: body?.errors,
  };
}
