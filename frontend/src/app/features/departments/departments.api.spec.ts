import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '../../core/config/app-config';
import { DepartmentsApi } from './departments.api';

describe('DepartmentsApi', () => {
  let api: DepartmentsApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(DepartmentsApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends paging, sorting and the active filter as query params', () => {
    api
      .list({ page: 2, pageSize: 10, search: ' cardio ', sortBy: 'name', sortDescending: true }, { isActive: true })
      .subscribe();

    const request = http.expectOne((r) => r.url === `${API_URL}/departments`);
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('search')).toBe('cardio');
    expect(request.request.params.get('sortBy')).toBe('name');
    expect(request.request.params.get('sortDescending')).toBe('true');
    expect(request.request.params.get('isActive')).toBe('true');
    request.flush({ items: [], totalCount: 0, page: 2, pageSize: 10, totalPages: 0, hasNextPage: false, hasPreviousPage: true });
  });

  it('leaves out filters that are not set', () => {
    api.list({ page: 1, pageSize: 10, search: '', sortBy: null, sortDescending: false }, { isActive: null }).subscribe();

    const request = http.expectOne((r) => r.url === `${API_URL}/departments`);
    expect(request.request.params.has('isActive')).toBe(false);
    expect(request.request.params.has('search')).toBe(false);
    expect(request.request.params.has('sortBy')).toBe(false);
    request.flush({ items: [], totalCount: 0, page: 1, pageSize: 10, totalPages: 0, hasNextPage: false, hasPreviousPage: false });
  });
});
