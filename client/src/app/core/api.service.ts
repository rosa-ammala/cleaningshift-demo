import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  AbsenceInput,
  AbsenceResult,
  ChangeResult,
  DayView,
  DemoInfo,
  RescheduleOptionsResult,
  SuggestionsResult,
} from './models';

/* All calls to the backend REST API. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api';

  getDemo(): Observable<DemoInfo> {
    return this.http.get<DemoInfo>(`${this.base}/demo`);
  }

  resetDemo(): Observable<DemoInfo> {
    return this.http.post<DemoInfo>(`${this.base}/demo/reset`, {});
  }

  getDay(date: string): Observable<DayView> {
    return this.http.get<DayView>(`${this.base}/days/${encodeURIComponent(date)}`);
  }

  markAbsent(input: AbsenceInput): Observable<AbsenceResult> {
    return this.http.post<AbsenceResult>(`${this.base}/absences`, input);
  }

  getSuggestions(visitId: number): Observable<SuggestionsResult> {
    return this.http.get<SuggestionsResult>(`${this.base}/visits/${visitId}/suggestions`);
  }

  assign(visitId: number, cleanerId: number): Observable<ChangeResult> {
    return this.http.post<ChangeResult>(`${this.base}/visits/${visitId}/assign`, { cleanerId });
  }

  getRescheduleOptions(visitId: number): Observable<RescheduleOptionsResult> {
    return this.http.get<RescheduleOptionsResult>(`${this.base}/visits/${visitId}/reschedule-options`);
  }

  reschedule(visitId: number, date: string, cleanerId: number): Observable<ChangeResult> {
    return this.http.post<ChangeResult>(`${this.base}/visits/${visitId}/reschedule`, { date, cleanerId });
  }
}

interface ApiErrorBody {
  error?: unknown;
  details?: unknown;
}

function hasReasons(details: unknown): details is { reasons: string[] } {
  return typeof details === 'object' && details !== null && Array.isArray((details as { reasons?: unknown }).reasons);
}

/* Turns an HTTP error into a message for the user. */
export function apiErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) return 'Tuntematon virhe';

  if (error.status === 0) {
    return 'Palvelimeen ei saatu yhteyttä. Ilmainen palvelin voi käynnistyä hetken, jos demo on ollut käyttämättä – yritä hetken päästä uudelleen.';
  }

  const body = error.error as ApiErrorBody | null;
  if (body && typeof body.error === 'string') {
    return hasReasons(body.details) ? `${body.error}: ${body.details.reasons.join(', ')}` : body.error;
  }
  return `Virhe ${error.status}`;
}