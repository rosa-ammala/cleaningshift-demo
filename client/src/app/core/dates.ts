// Date helpers. Dates are 'YYYY-MM-DD' strings and are handled as UTC to avoid DST issues.

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const WEEKDAYS_FI = ['su', 'ma', 'ti', 'ke', 'to', 'pe', 'la'];

function toUtcDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function addDays(date: string, days: number): string {
  return new Date(toUtcDate(date).getTime() + days * MS_PER_DAY).toISOString().slice(0, 10);
}

export function isWeekend(date: string): boolean {
  const weekday = toUtcDate(date).getUTCDay();
  return weekday === 0 || weekday === 6;
}

/* Moves `count` weekdays forward (positive) or backward (negative), skipping weekends. */
export function addWeekdays(date: string, count: number): string {
  const step = count >= 0 ? 1 : -1;
  let remaining = Math.abs(count);
  let current = date;
  while (remaining > 0) {
    current = addDays(current, step);
    if (!isWeekend(current)) remaining--;
  }
  return current;
}

/* Today's date in the browser's time zone. */
export function todayLocal(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/* '2026-12-07' -> 'ma 7.12.' */
export function formatDayShort(date: string): string {
  const d = toUtcDate(date);
  return `${WEEKDAYS_FI[d.getUTCDay()]} ${d.getUTCDate()}.${d.getUTCMonth() + 1}.`;
}