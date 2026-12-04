import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../core/config/app-config';
import { PageRequest, PagedResult } from '../../core/models/api.models';
import { buildParams, pageParams } from '../../core/utils/http-params';
import { PatientDto, PatientFilters, PatientLookup, SavePatientRequest, UpdatePatientRequest } from './patient.models';

@Injectable({ providedIn: 'root' })
export class PatientsApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/patients`;

  list(request: PageRequest, filters: PatientFilters): Observable<PagedResult<PatientDto>> {
    return this.http.get<PagedResult<PatientDto>>(this.url, {
      params: pageParams(request, { gender: filters.gender, isActive: filters.isActive }),
    });
  }

  /** At most 20 matches by name or file number; used by the appointment booking form. */
  lookup(search: string): Observable<PatientLookup[]> {
    return this.http.get<PatientLookup[]>(`${this.url}/lookup`, { params: buildParams({ search: search.trim() }) });
  }

  get(id: string): Observable<PatientDto> {
    return this.http.get<PatientDto>(`${this.url}/${id}`);
  }

  create(body: SavePatientRequest): Observable<PatientDto> {
    return this.http.post<PatientDto>(this.url, body);
  }

  update(id: string, body: UpdatePatientRequest): Observable<PatientDto> {
    return this.http.put<PatientDto>(`${this.url}/${id}`, body);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
