import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { AbsenceDialog, type AbsenceFormValue } from '../../components/absence-dialog/absence-dialog';
import { CleanerTimeline } from '../../components/cleaner-timeline/cleaner-timeline';
import {
  NotificationDialog,
  type CustomerNotification,
} from '../../components/notification-dialog/notification-dialog';
import { SuggestionsPanel } from '../../components/suggestions-panel/suggestions-panel';
import { UnassignedList } from '../../components/unassigned-list/unassigned-list';
import { ApiService, apiErrorMessage } from '../../core/api.service';
import { addWeekdays, todayLocal } from '../../core/dates';
import type { CandidateView, CleanerDayView, DayView, SuggestionsResult, VisitView } from '../../core/models';

@Component({
  selector: 'app-day-page',
  imports: [DatePipe, CleanerTimeline, UnassignedList, SuggestionsPanel, AbsenceDialog, NotificationDialog],
  templateUrl: './day-page.html',
  styleUrl: './day-page.scss',
})
export class DayPage {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  /* Optional `?date=YYYY-MM-DD` query parameter, bound by the router. */
  readonly date = input<string>();

  protected readonly demoDate = signal<string | null>(null);
  /* The shown date: the query parameter if given, otherwise the demo date. */
  protected readonly selectedDate = computed(() => this.date() ?? this.demoDate());
  protected readonly isDemoDay = computed(() => {
    const selected = this.selectedDate();
    return selected !== null && selected === this.demoDate();
  });
  /* On weekends the demo shows the next Monday. */
  protected readonly showsUpcomingDemoDay = computed(() => {
    const demo = this.demoDate();
    return this.isDemoDay() && demo !== null && demo > todayLocal();
  });

  protected readonly day = signal<DayView | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);

  protected readonly visitCount = computed(() => {
    const day = this.day();
    if (!day) return 0;
    return day.unassigned.length + day.cleaners.reduce((sum, c) => sum + c.visits.length, 0);
  });

  // Absence dialog
  protected readonly absenceTarget = signal<CleanerDayView | null>(null);
  protected readonly savingAbsence = signal(false);
  protected readonly absenceError = signal<string | null>(null);

  // Substitute suggestions for the selected visit
  protected readonly selectedVisitId = signal<number | null>(null);
  protected readonly suggestions = signal<SuggestionsResult | null>(null);
  protected readonly suggestionsLoading = signal(false);
  protected readonly suggestionsError = signal<string | null>(null);
  protected readonly assigningId = signal<number | null>(null);

  // Draft message to the customer
  protected readonly notification = signal<CustomerNotification | null>(null);

  constructor() {
    this.api.getDemo().subscribe({
      next: ({ demoDate }) => this.demoDate.set(demoDate),
      error: (e) => this.error.set(apiErrorMessage(e)),
    });

    // Load the day whenever the selected date changes.
    effect(() => {
      const date = this.selectedDate();
      if (date) {
        untracked(() => {
          this.clearSelection();
          this.loadDay(date);
        });
      }
    });
  }

  protected loadDay(date: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getDay(date).subscribe({
      next: (day) => {
        this.loading.set(false);
        // Ignore a late response if the user has already moved to another date.
        if (this.selectedDate() !== date) return;
        this.day.set(day);
        this.refreshSelection(day);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(e));
      },
    });
  }

  // --- Date navigation ---

  protected previousDay(): void {
    const current = this.selectedDate();
    if (current) this.goToDate(addWeekdays(current, -1));
  }

  protected nextDay(): void {
    const current = this.selectedDate();
    if (current) this.goToDate(addWeekdays(current, 1));
  }

  protected goToDemoDay(): void {
    this.notice.set(null);
    void this.router.navigate([], { queryParams: {} });
  }

  private goToDate(date: string): void {
    this.notice.set(null);
    void this.router.navigate([], { queryParams: { date } });
  }

  // --- Absence ---

  protected openAbsenceDialog(cleaner: CleanerDayView): void {
    this.absenceError.set(null);
    this.absenceTarget.set(cleaner);
  }

  protected closeAbsenceDialog(): void {
    this.absenceTarget.set(null);
    this.absenceError.set(null);
  }

  protected submitAbsence(value: AbsenceFormValue): void {
    const cleaner = this.absenceTarget();
    const date = this.selectedDate();
    if (!cleaner || !date) return;

    this.savingAbsence.set(true);
    this.absenceError.set(null);

    this.api
      .markAbsent({
        cleanerId: cleaner.id,
        startDate: date,
        endDate: addWeekdays(date, value.days - 1),
        reason: value.reason,
      })
      .subscribe({
        next: (result) => {
          this.savingAbsence.set(false);
          this.absenceTarget.set(null);
          const count = result.unassignedVisitIds.length;
          const visitsText = count === 1 ? '1 käynti siirtyi' : `${count} käyntiä siirtyi`;
          this.notice.set(`${cleaner.name} merkitty poissaolevaksi. ${visitsText} "Vaatii toimenpiteitä" -listaan.`);
          this.loadDay(date);
        },
        error: (e) => {
          this.savingAbsence.set(false);
          this.absenceError.set(apiErrorMessage(e));
        },
      });
  }

  // --- Substitute suggestions ---

  protected selectVisit(visit: VisitView): void {
    this.notice.set(null);
    this.selectedVisitId.set(visit.id);
    this.suggestions.set(null);
    this.loadSuggestions(visit.id);
  }

  protected clearSelection(): void {
    this.selectedVisitId.set(null);
    this.suggestions.set(null);
    this.suggestionsError.set(null);
  }

  /* Suggestions are always computed from the current data, so refresh them when the day changes. */
  private refreshSelection(day: DayView): void {
    const visitId = this.selectedVisitId();
    if (visitId === null) return;
    if (day.unassigned.some((v) => v.id === visitId)) {
      this.loadSuggestions(visitId);
    } else {
      this.clearSelection();
    }
  }

  private loadSuggestions(visitId: number): void {
    this.suggestionsLoading.set(true);
    this.suggestionsError.set(null);
    this.api.getSuggestions(visitId).subscribe({
      next: (result) => {
        this.suggestionsLoading.set(false);
        if (this.selectedVisitId() === visitId) this.suggestions.set(result);
      },
      error: (e) => {
        this.suggestionsLoading.set(false);
        this.suggestionsError.set(apiErrorMessage(e));
      },
    });
  }

  protected assign(candidate: CandidateView): void {
    const suggestions = this.suggestions();
    const date = this.selectedDate();
    if (!suggestions || !date) return;

    const visit = suggestions.visit;
    this.assigningId.set(candidate.cleanerId);
    this.suggestionsError.set(null);

    this.api.assign(visit.id, candidate.cleanerId).subscribe({
      next: (result) => {
        this.assigningId.set(null);
        this.clearSelection();
        this.notice.set(
          `Käynti klo ${visit.startTime}–${visit.endTime} (${visit.customer.name}) annettiin siivoojalle ${candidate.cleanerName}.`,
        );
        this.notification.set({ title: `Ilmoitus asiakkaalle: ${visit.customer.name}`, text: result.notification });
        this.loadDay(date);
      },
      error: (e) => {
        this.assigningId.set(null);
        // The situation may have changed since the suggestions were loaded: refresh them and show why.
        this.loadSuggestions(visit.id);
        this.suggestionsError.set(apiErrorMessage(e));
      },
    });
  }
}