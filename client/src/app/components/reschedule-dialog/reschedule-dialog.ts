import { Component, ElementRef, computed, effect, input, output, viewChild } from '@angular/core';
import { formatDayShort } from '../../core/dates';
import { formatPoints } from '../../core/format';
import type { RescheduleOption, VisitView } from '../../core/models';

/* Lets the dispatcher move a visit to one of the next weekdays. */
@Component({
  selector: 'app-reschedule-dialog',
  templateUrl: './reschedule-dialog.html',
  styleUrl: './reschedule-dialog.scss',
})
export class RescheduleDialog {
  /* The visit to move. The dialog is open while this is set. */
  readonly visit = input<VisitView | null>(null);
  readonly options = input<RescheduleOption[] | null>(null);
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  /* The date being saved right now, or null. */
  readonly savingDate = input<string | null>(null);

  readonly chosen = output<RescheduleOption>();
  readonly closed = output<void>();

  protected readonly formatDayShort = formatDayShort;
  protected readonly formatPoints = formatPoints;

  /* The earliest day with a suitable cleaner is recommended: the shortest delay for the customer. */
  protected readonly recommendedDate = computed(
    () => this.options()?.find((o) => o.bestCandidate !== null)?.date ?? null,
  );

  protected readonly nothingAvailable = computed(() => {
    const options = this.options();
    return options !== null && options.length > 0 && this.recommendedDate() === null;
  });

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const element = this.dialog().nativeElement;
      const shouldBeOpen = this.visit() !== null;
      if (shouldBeOpen && !element.open) element.showModal();
      else if (!shouldBeOpen && element.open) element.close();
    });
  }
}