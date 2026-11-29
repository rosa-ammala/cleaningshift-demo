import { beforeEach, describe, expect, it } from 'vitest';
import { openDatabase, type Db } from '../src/db/connection.js';
import { seedDatabase } from '../src/db/seed.js';

const MONDAY = '2026-12-07';
const FRIDAY = '2026-12-11';

function count(db: Db, sql: string, ...params: unknown[]): number {
  return (db.prepare(sql).get(...params) as { n: number }).n;
}

describe('seedDatabase', () => {
  let db: Db;

  beforeEach(() => {
    db = openDatabase();
    seedDatabase(db, MONDAY);
  });

  it('creates the demo data', () => {
    expect(count(db, 'SELECT COUNT(*) AS n FROM areas')).toBe(7);
    expect(count(db, 'SELECT COUNT(*) AS n FROM area_neighbors')).toBe(8);
    expect(count(db, 'SELECT COUNT(*) AS n FROM cleaners')).toBe(8);
    expect(count(db, 'SELECT COUNT(*) AS n FROM customers')).toBe(18);
    expect(count(db, 'SELECT COUNT(*) AS n FROM visits WHERE date = ?', MONDAY)).toBe(18);
    expect(count(db, 'SELECT COUNT(*) AS n FROM visits')).toBe(25);
  });

  it('stores the demo date', () => {
    const row = db.prepare("SELECT value FROM meta WHERE key = 'demo_date'").get() as { value: string };
    expect(row.value).toBe(MONDAY);
  });

  it('replaces existing data when run again instead of duplicating it', () => {
    seedDatabase(db, MONDAY);
    expect(count(db, 'SELECT COUNT(*) AS n FROM cleaners')).toBe(8);
    expect(count(db, 'SELECT COUNT(*) AS n FROM visits')).toBe(25);
  });

  it('places later visits on the following weekdays, skipping the weekend', () => {
    seedDatabase(db, FRIDAY);
    const dates = (db.prepare('SELECT DISTINCT date FROM visits ORDER BY date').all() as { date: string }[]).map(
      (r) => r.date,
    );
    expect(dates).toEqual(['2026-12-11', '2026-12-14', '2026-12-15']);
  });

  it('gives Aino three visits on the demo day, one of which needs window cleaning', () => {
    const visits = db
      .prepare(
        `SELECT v.id, v.start_time,
                EXISTS (SELECT 1 FROM visit_required_skills s WHERE s.visit_id = v.id AND s.skill = 'windows') AS needs_windows
         FROM visits v JOIN cleaners c ON c.id = v.cleaner_id
         WHERE c.name = 'Aino Laine' AND v.date = ?
         ORDER BY v.start_time`,
      )
      .all(MONDAY) as { start_time: string; needs_windows: number }[];

    expect(visits.map((v) => v.start_time)).toEqual(['08:00', '10:30', '13:30']);
    expect(visits.map((v) => v.needs_windows)).toEqual([0, 1, 0]);
  });
});