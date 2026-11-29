import type { IsoDate } from './types.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Dates are handled as UTC midnights so daylight saving time never shifts a day.
function toUtcDate(date: IsoDate): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function fromUtcDate(date: Date): IsoDate {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return fromUtcDate(new Date(toUtcDate(date).getTime() + days * MS_PER_DAY));
}

export function isWeekend(date: IsoDate): boolean {
  const weekday = toUtcDate(date).getUTCDay();
  return weekday === 0 || weekday === 6;
}

/* Returns the date itself if it is a weekday, otherwise the following Monday. */
export function weekdayOnOrAfter(date: IsoDate): IsoDate {
  let current = date;
  while (isWeekend(current)) current = addDays(current, 1);
  return current;
}

/* Returns the next `count` weekdays after the given date. */
export function weekdaysAfter(date: IsoDate, count: number): IsoDate[] {
  const result: IsoDate[] = [];
  let current = date;
  while (result.length < count) {
    current = addDays(current, 1);
    if (!isWeekend(current)) result.push(current);
  }
  return result;
}

/* Today's date in Finland, regardless of the server's time zone. */
export function todayInHelsinki(now: Date = new Date()): IsoDate {
  // The sv-SE locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Helsinki' }).format(now);
}

const WEEKDAYS_FI = ['su', 'ma', 'ti', 'ke', 'to', 'pe', 'la'];

/* '2026-12-08' -> 'ti 8.12.' */
export function formatFinnishDate(date: IsoDate): string {
  const d = toUtcDate(date);
  return `${WEEKDAYS_FI[d.getUTCDay()]} ${d.getUTCDate()}.${d.getUTCMonth() + 1}.`;
}