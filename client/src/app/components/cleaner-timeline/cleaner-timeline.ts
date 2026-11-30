import { Component, computed, input, output } from '@angular/core';
import { formatDayShort } from '../../core/dates';
import { PET_LABELS, SKILL_LABELS, type CleanerDayView, type DayView, type VisitView } from '../../core/models';
import { hourTicks, positionInRange, toMinutes, type TimeRange } from '../../core/time';

const DEFAULT_RANGE: TimeRange = { start: 8 * 60, end: 16 * 60 };

@Component({
  selector: 'app-cleaner-timeline',
  templateUrl: './cleaner-timeline.html',
  styleUrl: './cleaner-timeline.scss',
})
export class CleanerTimeline {
  readonly day = input.required<DayView>();
  readonly markAbsent = output<CleanerDayView>();

  /* The shown time window: earliest work start to latest work end. */
  protected readonly range = computed<TimeRange>(() => {
    const cleaners = this.day().cleaners;
    if (cleaners.length === 0) return DEFAULT_RANGE;
    return {
      start: Math.min(...cleaners.map((c) => toMinutes(c.workStart))),
      end: Math.max(...cleaners.map((c) => toMinutes(c.workEnd))),
    };
  });

  protected readonly ticks = computed(() => hourTicks(this.range()));

  /* Everything the template needs, computed once per change instead of in template calls. */
  protected readonly rows = computed(() => {
    const range = this.range();
    return this.day().cleaners.map((cleaner) => ({
      cleaner,
      workHours: positionInRange(cleaner.workStart, cleaner.workEnd, range),
      tags: [
        ...cleaner.skills.map((s) => SKILL_LABELS[s]),
        ...cleaner.allergies.map((p) => `allergia: ${PET_LABELS[p]}`),
      ],
      visits: cleaner.visits.map((visit) => ({
        visit,
        position: positionInRange(visit.startTime, visit.endTime, range),
        title: describeVisit(visit),
        isSubstitute: visit.originalCleaner !== null && visit.originalCleaner.id !== cleaner.id,
      })),
    }));
  });
}

/* Full details shown as a tooltip. */
function describeVisit(visit: VisitView): string {
  const lines = [
    `${visit.startTime}–${visit.endTime} ${visit.customer.name}`,
    `${visit.customer.address}, ${visit.customer.areaName}`,
  ];
  if (visit.customer.pets.length > 0) {
    lines.push(`Lemmikit: ${visit.customer.pets.map((p) => PET_LABELS[p]).join(', ')}`);
  }
  if (visit.requiredSkills.length > 0) {
    lines.push(`Vaatii: ${visit.requiredSkills.map((s) => SKILL_LABELS[s]).join(', ')}`);
  }
  if (visit.originalCleaner) lines.push(`Alun perin: ${visit.originalCleaner.name}`);
  if (visit.rescheduledFrom) lines.push(`Siirretty päivältä ${formatDayShort(visit.rescheduledFrom)}`);
  return lines.join('\n');
}