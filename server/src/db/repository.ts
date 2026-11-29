// All SQL lives here. Column aliases map rows straight to the domain types.
import type { Db } from './connection.js';
import type { Absence, Area, Cleaner, Customer, IsoDate, Pet, Skill, Visit } from '../domain/types.js';

interface OwnedValue<T> {
  owner: number;
  value: T;
}

/* Groups rows of a link table (e.g. cleaner_skills) by their owner id. */
function groupValues<T>(rows: OwnedValue<T>[]): Map<number, T[]> {
  const map = new Map<number, T[]>();
  for (const { owner, value } of rows) {
    const list = map.get(owner);
    if (list) list.push(value);
    else map.set(owner, [value]);
  }
  return map;
}

// --- Demo metadata ---

export function getDemoDate(db: Db): IsoDate | null {
  const row = db.prepare("SELECT value FROM meta WHERE key = 'demo_date'").get() as { value: string } | undefined;
  return row?.value ?? null;
}

// --- Areas ---

export function listAreas(db: Db): Area[] {
  return db.prepare('SELECT id, name, postal_code AS postalCode FROM areas ORDER BY name').all() as Area[];
}

export function listNeighborPairs(db: Db): [number, number][] {
  const rows = db.prepare('SELECT area_id AS a, neighbor_id AS b FROM area_neighbors').all() as {
    a: number;
    b: number;
  }[];
  return rows.map((r) => [r.a, r.b]);
}

// --- Cleaners and customers ---

export function listCleaners(db: Db): Cleaner[] {
  const rows = db
    .prepare(
      `SELECT id, name, home_area_id AS homeAreaId, work_start AS workStart, work_end AS workEnd,
              max_daily_minutes AS maxDailyMinutes
       FROM cleaners ORDER BY name`,
    )
    .all() as Omit<Cleaner, 'skills' | 'allergies'>[];

  const skills = groupValues(
    db.prepare('SELECT cleaner_id AS owner, skill AS value FROM cleaner_skills ORDER BY skill').all() as OwnedValue<Skill>[],
  );
  const allergies = groupValues(
    db.prepare('SELECT cleaner_id AS owner, pet AS value FROM cleaner_allergies ORDER BY pet').all() as OwnedValue<Pet>[],
  );

  return rows.map((r) => ({ ...r, skills: skills.get(r.id) ?? [], allergies: allergies.get(r.id) ?? [] }));
}

export function listCustomers(db: Db): Customer[] {
  const rows = db
    .prepare('SELECT id, name, address, area_id AS areaId FROM customers ORDER BY name')
    .all() as Omit<Customer, 'pets'>[];

  const pets = groupValues(
    db.prepare('SELECT customer_id AS owner, pet AS value FROM customer_pets ORDER BY pet').all() as OwnedValue<Pet>[],
  );

  return rows.map((r) => ({ ...r, pets: pets.get(r.id) ?? [] }));
}

/* Cleaner id -> number of past visits to the given customer. */
export function getFamiliarity(db: Db, customerId: number): Map<number, number> {
  const rows = db
    .prepare(
      'SELECT cleaner_id AS cleanerId, past_visits AS pastVisits FROM customer_cleaner_history WHERE customer_id = ?',
    )
    .all(customerId) as { cleanerId: number; pastVisits: number }[];
  return new Map(rows.map((r) => [r.cleanerId, r.pastVisits]));
}

// --- Visits ---

type VisitRow = Omit<Visit, 'requiredSkills'>;

const VISIT_SELECT = `
  SELECT id, customer_id AS customerId, cleaner_id AS cleanerId, original_cleaner_id AS originalCleanerId,
         date, start_time AS startTime, end_time AS endTime, rescheduled_from AS rescheduledFrom
  FROM visits`;

function withSkills(db: Db, rows: VisitRow[]): Visit[] {
  if (rows.length === 0) return [];
  const placeholders = rows.map(() => '?').join(', ');
  const skills = groupValues(
    db
      .prepare(`SELECT visit_id AS owner, skill AS value FROM visit_required_skills WHERE visit_id IN (${placeholders})`)
      .all(...rows.map((r) => r.id)) as OwnedValue<Skill>[],
  );
  return rows.map((r) => ({ ...r, requiredSkills: skills.get(r.id) ?? [] }));
}

export function getVisit(db: Db, id: number): Visit | undefined {
  const row = db.prepare(`${VISIT_SELECT} WHERE id = ?`).get(id) as VisitRow | undefined;
  return row ? withSkills(db, [row])[0] : undefined;
}

export function listVisitsByDate(db: Db, date: IsoDate): Visit[] {
  const rows = db.prepare(`${VISIT_SELECT} WHERE date = ? ORDER BY start_time, id`).all(date) as VisitRow[];
  return withSkills(db, rows);
}

export function assignVisit(db: Db, visitId: number, cleanerId: number): void {
  db.prepare('UPDATE visits SET cleaner_id = ? WHERE id = ?').run(cleanerId, visitId);
}

/* Moves a visit to another date. The first original date is kept in rescheduled_from. */
export function moveVisit(db: Db, visitId: number, newDate: IsoDate, cleanerId: number): void {
  db.prepare(
    `UPDATE visits
     SET rescheduled_from = COALESCE(rescheduled_from, date), date = ?, cleaner_id = ?
     WHERE id = ?`,
  ).run(newDate, cleanerId, visitId);
}

// --- Absences ---

export function listAbsencesOn(db: Db, date: IsoDate): Absence[] {
  return db
    .prepare(
      `SELECT id, cleaner_id AS cleanerId, start_date AS startDate, end_date AS endDate, reason
       FROM absences WHERE ? BETWEEN start_date AND end_date`,
    )
    .all(date) as Absence[];
}

export function hasOverlappingAbsence(db: Db, cleanerId: number, startDate: IsoDate, endDate: IsoDate): boolean {
  const row = db
    .prepare('SELECT 1 FROM absences WHERE cleaner_id = ? AND start_date <= ? AND end_date >= ? LIMIT 1')
    .get(cleanerId, endDate, startDate);
  return row !== undefined;
}

export function insertAbsence(db: Db, absence: Omit<Absence, 'id'>): number {
  const result = db
    .prepare('INSERT INTO absences (cleaner_id, start_date, end_date, reason) VALUES (?, ?, ?, ?)')
    .run(absence.cleanerId, absence.startDate, absence.endDate, absence.reason);
  return Number(result.lastInsertRowid);
}

/* Removes the cleaner from their visits in the date range. Returns the ids of the freed visits. */
export function unassignVisitsOfCleaner(db: Db, cleanerId: number, startDate: IsoDate, endDate: IsoDate): number[] {
  const rows = db
    .prepare(
      `UPDATE visits
       SET original_cleaner_id = cleaner_id, cleaner_id = NULL
       WHERE cleaner_id = ? AND date BETWEEN ? AND ?
       RETURNING id`,
    )
    .all(cleanerId, startDate, endDate) as { id: number }[];
  return rows.map((r) => r.id).sort((a, b) => a - b);
}