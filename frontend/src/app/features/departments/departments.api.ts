import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../core/config/app-config';
import { PageRequest, PagedResult } from '../../core/models/api.models';
import { pageParams } from '../../core/utils/http-params';
import {
  CreateDepartmentRequest,
  DepartmentDto,
  DepartmentFilters,
  DepartmentLookup,
  UpdateDepartmentRequest,
} from './department.models';

@Injectable({ providedIn: 'root' })
export class DepartmentsApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/departments`;

  list(request: PageRequest, filters: DepartmentFilters): Observable<PagedResult<DepartmentDto>> {
    return this.http.get<PagedResult<DepartmentDto>>(this.url, {
      params: pageParams(request, { isActive: filters.isActive }),
    });
  }

  /** Active departments only, for dropdowns. */
  lookup(): Observable<DepartmentLookup[]> {
    return this.http.get<DepartmentLookup[]>(`${this.url}/lookup`);
  }

  create(body: CreateDepartmentRequest): Observable<DepartmentDto> {
    return this.http.post<DepartmentDto>(this.url, body);
  }

  update(id: string, body: UpdateDepartmentRequest): Observable<DepartmentDto> {
    return this.http.put<DepartmentDto>(`${this.url}/${id}`, body);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
