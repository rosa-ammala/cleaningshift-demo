/* A time window in minutes from midnight. */
export interface TimeRange {
  start: number;
  end: number;
}

/* '10:30' -> 630 */
export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/* Position of a time span inside a range, as percentages for CSS `left` and `width`. */
export function positionInRange(start: string, end: string, range: TimeRange): { left: number; width: number } {
  const total = range.end - range.start;
  const from = Math.max(toMinutes(start), range.start);
  const to = Math.min(toMinutes(end), range.end);
  return {
    left: ((from - range.start) / total) * 100,
    width: (Math.max(to - from, 0) / total) * 100,
  };
}

/* Full-hour labels inside the range, e.g. [{ label: '08:00', left: 0 }, ...]. */
export function hourTicks(range: TimeRange): { label: string; left: number }[] {
  const ticks: { label: string; left: number }[] = [];
  for (let hour = Math.ceil(range.start / 60); hour * 60 <= range.end; hour++) {
    ticks.push({
      label: `${String(hour).padStart(2, '0')}:00`,
      left: ((hour * 60 - range.start) / (range.end - range.start)) * 100,
    });
  }
  return ticks;
}