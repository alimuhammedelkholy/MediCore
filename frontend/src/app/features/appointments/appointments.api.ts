import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../core/config/app-config';
import { PageRequest, PagedResult } from '../../core/models/api.models';
import { pageParams } from '../../core/utils/http-params';
import { AppointmentDto, AppointmentFilters, SaveAppointmentRequest } from './appointment.models';

@Injectable({ providedIn: 'root' })
export class AppointmentsApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/appointments`;

  list(request: PageRequest, filters: AppointmentFilters): Observable<PagedResult<AppointmentDto>> {
    return this.http.get<PagedResult<AppointmentDto>>(this.url, {
      params: pageParams(request, {
        status: filters.status,
        doctorId: filters.doctorId,
        patientId: filters.patientId,
        from: filters.from,
        to: filters.to,
      }),
    });
  }

  create(body: SaveAppointmentRequest): Observable<AppointmentDto> {
    return this.http.post<AppointmentDto>(this.url, body);
  }

  update(id: string, body: SaveAppointmentRequest): Observable<AppointmentDto> {
    return this.http.put<AppointmentDto>(`${this.url}/${id}`, body);
  }

  confirm(id: string): Observable<AppointmentDto> {
    return this.http.post<AppointmentDto>(`${this.url}/${id}/confirm`, {});
  }

  complete(id: string): Observable<AppointmentDto> {
    return this.http.post<AppointmentDto>(`${this.url}/${id}/complete`, {});
  }

  markNoShow(id: string): Observable<AppointmentDto> {
    return this.http.post<AppointmentDto>(`${this.url}/${id}/no-show`, {});
  }

  cancel(id: string, reason: string): Observable<AppointmentDto> {
    return this.http.post<AppointmentDto>(`${this.url}/${id}/cancel`, { reason });
  }
}
