import type { Db } from '../db/connection.js';
import { getDemoDate } from '../db/repository.js';
import { seedDatabase } from '../db/seed.js';
import { todayInHelsinki, weekdayOnOrAfter } from '../domain/dates.js';
import type { IsoDate } from '../domain/types.js';

/* Today in Helsinki, or the next Monday on weekends. */
function currentDemoDate(): IsoDate {
  return weekdayOnOrAfter(todayInHelsinki());
}

/* Restores the demo data to its initial state. */
export function resetDemo(db: Db, demoDate: IsoDate = currentDemoDate()): IsoDate {
  seedDatabase(db, demoDate);
  return demoDate;
}

/* Seeds the database if it is empty or the stored demo date is in the past. */
export function ensureFreshDemoData(db: Db): IsoDate {
  const stored = getDemoDate(db);
  const expected = currentDemoDate();
  if (stored === null || stored < expected) return resetDemo(db, expected);
  return stored;
}