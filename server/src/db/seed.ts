import type { Db } from './connection.js';
import type { IsoDate } from '../domain/types.js';
import { weekdaysAfter } from '../domain/dates.js';
import {
  AREAS,
  AREA_NEIGHBORS,
  CLEANERS,
  CUSTOMERS,
  VISITS,
  type AreaName,
  type CleanerKey,
  type CustomerKey,
  type SeedCleaner,
  type SeedCustomer,
} from './seed-data.js';

// Child tables first, so foreign keys are never violated while clearing.
const TABLES_IN_DELETE_ORDER = [
  'visit_required_skills',
  'visits',
  'absences',
  'customer_cleaner_history',
  'customer_pets',
  'customers',
  'cleaner_allergies',
  'cleaner_skills',
  'cleaners',
  'area_neighbors',
  'areas',
  'meta',
] as const;

function lookup<K>(ids: Map<K, number>, key: K): number {
  const id = ids.get(key);
  if (id === undefined) throw new Error(`Unknown seed key: ${String(key)}`);
  return id;
}

/**
 * Replaces all data with the demo data. Visit days are relative to `demoDate`
 * (day 0 = demo date, day 1 = next weekday, ...). Runs in one transaction,
 * so a failure leaves the previous data untouched.
 */
export function seedDatabase(db: Db, demoDate: IsoDate): void {
  db.transaction(() => {
    for (const table of TABLES_IN_DELETE_ORDER) {
      db.prepare(`DELETE FROM ${table}`).run();
    }

    // Areas
    const areaIds = new Map<AreaName, number>();
    const insertArea = db.prepare('INSERT INTO areas (name, postal_code) VALUES (?, ?)');
    for (const area of AREAS) {
      areaIds.set(area.name, Number(insertArea.run(area.name, area.postalCode).lastInsertRowid));
    }

    const insertNeighbor = db.prepare('INSERT INTO area_neighbors (area_id, neighbor_id) VALUES (?, ?)');
    for (const [a, b] of AREA_NEIGHBORS) {
      const idA = lookup(areaIds, a);
      const idB = lookup(areaIds, b);
      insertNeighbor.run(Math.min(idA, idB), Math.max(idA, idB));
    }

    // Cleaners
    const cleanerIds = new Map<CleanerKey, number>();
    const insertCleaner = db.prepare(
      `INSERT INTO cleaners (name, home_area_id, work_start, work_end, max_daily_minutes)
       VALUES (?, ?, ?, ?, ?)`,
    );
    const insertSkill = db.prepare('INSERT INTO cleaner_skills (cleaner_id, skill) VALUES (?, ?)');
    const insertAllergy = db.prepare('INSERT INTO cleaner_allergies (cleaner_id, pet) VALUES (?, ?)');

    for (const [key, c] of Object.entries(CLEANERS) as [CleanerKey, SeedCleaner][]) {
      const id = Number(
        insertCleaner.run(c.name, lookup(areaIds, c.homeArea), c.workStart, c.workEnd, c.maxDailyMinutes)
          .lastInsertRowid,
      );
      cleanerIds.set(key, id);
      for (const skill of c.skills) insertSkill.run(id, skill);
      for (const pet of c.allergies) insertAllergy.run(id, pet);
    }

    // Customers
    const customerIds = new Map<CustomerKey, number>();
    const insertCustomer = db.prepare('INSERT INTO customers (name, address, area_id) VALUES (?, ?, ?)');
    const insertPet = db.prepare('INSERT INTO customer_pets (customer_id, pet) VALUES (?, ?)');
    const insertHistory = db.prepare(
      'INSERT INTO customer_cleaner_history (customer_id, cleaner_id, past_visits) VALUES (?, ?, ?)',
    );

    for (const [key, c] of Object.entries(CUSTOMERS) as [CustomerKey, SeedCustomer][]) {
      const id = Number(insertCustomer.run(c.name, c.address, lookup(areaIds, c.area)).lastInsertRowid);
      customerIds.set(key, id);
      for (const pet of c.pets) insertPet.run(id, pet);
      for (const [cleanerKey, pastVisits] of Object.entries(c.history) as [CleanerKey, number][]) {
        insertHistory.run(id, lookup(cleanerIds, cleanerKey), pastVisits);
      }
    }

    // Visits
    const maxDay = Math.max(...VISITS.map((v) => v.day));
    const dates = [demoDate, ...weekdaysAfter(demoDate, maxDay)];

    const insertVisit = db.prepare(
      `INSERT INTO visits (customer_id, cleaner_id, date, start_time, end_time)
       VALUES (?, ?, ?, ?, ?)`,
    );
    const insertVisitSkill = db.prepare('INSERT INTO visit_required_skills (visit_id, skill) VALUES (?, ?)');

    for (const v of VISITS) {
      const id = Number(
        insertVisit.run(
          lookup(customerIds, v.customer),
          lookup(cleanerIds, v.cleaner),
          dates[v.day],
          v.start,
          v.end,
        ).lastInsertRowid,
      );
      for (const skill of v.skills ?? []) insertVisitSkill.run(id, skill);
    }

    db.prepare("INSERT INTO meta (key, value) VALUES ('demo_date', ?)").run(demoDate);
  })();
}