import { HttpParams } from '@angular/common/http';
import { PageRequest } from '../models/api.models';

type ParamValue = string | number | boolean | null | undefined;

/** Builds query params and silently skips empty values, so filters left on "All" are not sent. */
export function buildParams(values: Record<string, ParamValue>): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(values)) {
    if (value === null || value === undefined || value === '') {
      continue;
    }
    params = params.set(key, String(value));
  }
  return params;
}

export function pageParams(request: PageRequest, extra: Record<string, ParamValue> = {}): HttpParams {
  return buildParams({
    page: request.page,
    pageSize: request.pageSize,
    search: request.search.trim(),
    sortBy: request.sortBy,
    sortDescending: request.sortBy ? request.sortDescending : null,
    ...extra,
  });
}
