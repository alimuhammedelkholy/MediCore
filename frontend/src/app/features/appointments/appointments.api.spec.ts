import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '../../core/config/app-config';
import { AppointmentsApi } from './appointments.api';

describe('AppointmentsApi', () => {
  let api: AppointmentsApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(AppointmentsApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends only the filters that are set', () => {
    api
      .list(
        { page: 1, pageSize: 10, search: '', sortBy: 'startsAt', sortDescending: false },
        { status: 'Confirmed', doctorId: null, patientId: 'p-1', from: '2030-01-01', to: null },
      )
      .subscribe();

    const request = http.expectOne((r) => r.url === `${API_URL}/appointments`);
    expect(request.request.params.get('status')).toBe('Confirmed');
    expect(request.request.params.get('patientId')).toBe('p-1');
    expect(request.request.params.get('from')).toBe('2030-01-01');
    expect(request.request.params.has('doctorId')).toBe(false);
    expect(request.request.params.has('to')).toBe(false);
    request.flush({ items: [], totalCount: 0, page: 1, pageSize: 10, totalPages: 0, hasNextPage: false, hasPreviousPage: false });
  });

  it('posts the cancellation reason', () => {
    api.cancel('a-1', 'Patient called').subscribe();

    const request = http.expectOne(`${API_URL}/appointments/a-1/cancel`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ reason: 'Patient called' });
    request.flush({});
  });

  it('uses the kebab-case route for no-show', () => {
    api.markNoShow('a-2').subscribe();

    http.expectOne(`${API_URL}/appointments/a-2/no-show`).flush({});
  });
});
