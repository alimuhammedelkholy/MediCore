import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../core/config/app-config';
import { PageRequest, PagedResult } from '../../core/models/api.models';
import { buildParams, pageParams } from '../../core/utils/http-params';
import { DoctorDto, DoctorFilters, DoctorLookup, SaveDoctorRequest, UpdateDoctorRequest } from './doctor.models';

@Injectable({ providedIn: 'root' })
export class DoctorsApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/doctors`;

  list(request: PageRequest, filters: DoctorFilters): Observable<PagedResult<DoctorDto>> {
    return this.http.get<PagedResult<DoctorDto>>(this.url, {
      params: pageParams(request, { departmentId: filters.departmentId, isActive: filters.isActive }),
    });
  }

  /** Active doctors only, optionally limited to one department. */
  lookup(departmentId?: string | null): Observable<DoctorLookup[]> {
    return this.http.get<DoctorLookup[]>(`${this.url}/lookup`, { params: buildParams({ departmentId }) });
  }

  create(body: SaveDoctorRequest): Observable<DoctorDto> {
    return this.http.post<DoctorDto>(this.url, body);
  }

  update(id: string, body: UpdateDoctorRequest): Observable<DoctorDto> {
    return this.http.put<DoctorDto>(`${this.url}/${id}`, body);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
