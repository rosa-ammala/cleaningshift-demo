import { DatePipe } from '@angular/common';
import { Component, ElementRef, effect, input, output, signal, untracked, viewChild } from '@angular/core';
import type { CleanerDayView } from '../../core/models';

export interface AbsenceFormValue {
  reason: string;
  /** Length of the absence in weekdays, starting from the shown date. */
  days: number;
}

const REASONS = ['Sairaus', 'Lapsen sairaus', 'Muu poissaolo'];
const LENGTHS = [
  { days: 1, label: 'Vain tämä päivä' },
  { days: 2, label: '2 arkipäivää' },
  { days: 3, label: '3 arkipäivää' },
  { days: 5, label: '5 arkipäivää' },
];

@Component({
  selector: 'app-absence-dialog',
  imports: [DatePipe],
  templateUrl: './absence-dialog.html',
})
export class AbsenceDialog {
  /* The cleaner to mark absent. The dialog is open while this is set. */
  readonly cleaner = input<CleanerDayView | null>(null);
  readonly date = input.required<string>();
  readonly saving = input(false);
  readonly error = input<string | null>(null);

  readonly confirmed = output<AbsenceFormValue>();
  readonly closed = output<void>();

  protected readonly reasons = REASONS;
  protected readonly lengths = LENGTHS;
  protected readonly reason = signal(REASONS[0]);
  protected readonly days = signal(1);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    // Open and close the native <dialog> to match the `cleaner` input.
    effect(() => {
      const element = this.dialog().nativeElement;
      const cleaner = this.cleaner();
      if (cleaner && !element.open) {
        untracked(() => {
          this.reason.set(REASONS[0]);
          this.days.set(1);
        });
        element.showModal();
      } else if (!cleaner && element.open) {
        element.close();
      }
    });
  }

  protected onReasonChange(event: Event): void {
    this.reason.set((event.target as HTMLSelectElement).value);
  }

  protected onDaysChange(event: Event): void {
    this.days.set(Number((event.target as HTMLSelectElement).value));
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.confirmed.emit({ reason: this.reason(), days: this.days() });
  }
}