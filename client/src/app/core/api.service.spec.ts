import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiService, apiErrorMessage } from './api.service';
import type { DayView } from './models';

describe('ApiService', () => {
  let api: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads a day view', () => {
    let received: DayView | undefined;
    api.getDay('2026-12-07').subscribe((day) => (received = day));

    const req = http.expectOne('/api/days/2026-12-07');
    expect(req.request.method).toBe('GET');
    req.flush({ date: '2026-12-07', cleaners: [], unassigned: [] });

    expect(received?.date).toBe('2026-12-07');
  });

  it('posts the chosen cleaner when assigning', () => {
    api.assign(5, 3).subscribe();

    const req = http.expectOne('/api/visits/5/assign');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ cleanerId: 3 });
    req.flush({});
  });

  it('posts the new date and cleaner when rescheduling', () => {
    api.reschedule(5, '2026-12-08', 1).subscribe();

    const req = http.expectOne('/api/visits/5/reschedule');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ date: '2026-12-08', cleanerId: 1 });
    req.flush({});
  });
});

describe('apiErrorMessage', () => {
  it('uses the server message and lists rejection reasons', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: {
        error: 'Leena Korhonen ei voi ottaa käyntiä',
        details: { reasons: ['Allergia asiakkaan lemmikille: kissa'] },
      },
    });
    expect(apiErrorMessage(error)).toBe('Leena Korhonen ei voi ottaa käyntiä: Allergia asiakkaan lemmikille: kissa');
  });

  it('explains a connection failure', () => {
    expect(apiErrorMessage(new HttpErrorResponse({ status: 0 }))).toContain('ei saatu yhteyttä');
  });
});