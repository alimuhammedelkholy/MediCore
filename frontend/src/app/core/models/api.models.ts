/** Mirrors the backend PagedResult<T>. */
export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/** RFC 7807 body returned by the backend exception middleware. */
export interface ProblemDetailsResponse {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  /** Stable business error code, present on 422 responses. */
  code?: string;
  traceId?: string;
  /** Field errors, present on 400 validation responses. */
  errors?: Record<string, string[]>;
}

/** Normalised error handed to components and services. */
export interface ApiError {
  status: number;
  title: string;
  detail?: string;
  code?: string;
  traceId?: string;
  errors?: Record<string, string[]>;
}

/** What every list screen sends to a paged endpoint. */
export interface PageRequest {
  page: number;
  pageSize: number;
  search: string;
  sortBy: string | null;
  sortDescending: boolean;
}
