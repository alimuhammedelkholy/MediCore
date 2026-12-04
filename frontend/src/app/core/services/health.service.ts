import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config/app-config';
import { SKIP_ERROR_TOAST } from '../interceptors/http-context';

export interface HealthResponse {
  status: string;
  utcTime: string;
}

@Injectable({ providedIn: 'root' })
export class HealthService {
  private readonly http = inject(HttpClient);

  getHealth(): Observable<HealthResponse> {
    // The status widget shows its own offline state, so no global toast here.
    const context = new HttpContext().set(SKIP_ERROR_TOAST, true);
    return this.http.get<HealthResponse>(`${API_URL}/health`, { context });
  }
}
