import type { TimeOfDay } from './types.js';

/** '10:30' -> 630 */
export function toMinutes(time: TimeOfDay): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * True if two time ranges overlap. Ranges are half-open [start, end):
 * a visit ending at 10:00 does not overlap one starting at 10:00.
 */
export function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/** 330 -> '5,5 h' (Finnish decimal comma) */
export function formatHours(minutes: number): string {
  return `${(minutes / 60).toLocaleString('fi-FI', { maximumFractionDigits: 1 })} h`;
}