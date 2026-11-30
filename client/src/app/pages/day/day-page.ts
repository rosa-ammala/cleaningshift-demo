import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { ApiService, apiErrorMessage } from '../../core/api.service';
import type { DayView } from '../../core/models';

@Component({
  selector: 'app-day-page',
  imports: [DatePipe],
  templateUrl: './day-page.html',
  styleUrl: './day-page.scss',
})
export class DayPage {
  private readonly api = inject(ApiService);

  /* Optional `?date=YYYY-MM-DD` query parameter, bound by the router. */
  readonly date = input<string>();

  protected readonly demoDate = signal<string | null>(null);
  /* The shown date: the query parameter if given, otherwise the demo date. */
  protected readonly selectedDate = computed(() => this.date() ?? this.demoDate());

  protected readonly day = signal<DayView | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly visitCount = computed(() => {
    const day = this.day();
    if (!day) return 0;
    return day.unassigned.length + day.cleaners.reduce((sum, c) => sum + c.visits.length, 0);
  });

  constructor() {
    this.api.getDemo().subscribe({
      next: ({ demoDate }) => this.demoDate.set(demoDate),
      error: (e) => this.error.set(apiErrorMessage(e)),
    });

    // Load the day whenever the selected date changes.
    effect(() => {
      const date = this.selectedDate();
      if (date) untracked(() => this.loadDay(date));
    });
  }

  protected loadDay(date: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getDay(date).subscribe({
      next: (day) => {
        // Ignore a late response if the user has already moved to another date.
        if (this.selectedDate() === date) this.day.set(day);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(apiErrorMessage(e));
        this.loading.set(false);
      },
    });
  }
}