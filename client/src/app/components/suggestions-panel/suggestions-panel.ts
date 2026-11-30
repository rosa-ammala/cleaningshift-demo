import { Component, input, output } from '@angular/core';
import { formatPoints, visitTags } from '../../core/format';
import type { CandidateView, SuggestionsResult, VisitView } from '../../core/models';

@Component({
  selector: 'app-suggestions-panel',
  templateUrl: './suggestions-panel.html',
  styleUrl: './suggestions-panel.scss',
})
export class SuggestionsPanel {
  readonly suggestions = input<SuggestionsResult | null>(null);
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  /** Id of the cleaner being assigned right now, or null. */
  readonly assigningId = input<number | null>(null);

  readonly assign = output<CandidateView>();
  readonly closed = output<void>();
  readonly reschedule = output<VisitView>();

  protected readonly visitTags = visitTags;
  protected readonly formatPoints = formatPoints;
}