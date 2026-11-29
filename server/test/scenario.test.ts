import { beforeEach, describe, expect, it } from 'vitest';
import { openDatabase, type Db } from '../src/db/connection.js';
import { listCleaners, listCustomers, listVisitsByDate } from '../src/db/repository.js';
import { seedDatabase } from '../src/db/seed.js';
import { evaluateCandidates } from '../src/domain/scoring.js';
import { HttpError } from '../src/errors.js';
import {
  assignCleaner,
  buildScoringInput,
  getRescheduleOptions,
  getSuggestions,
  getUnassignedVisits,
  markAbsent,
  rescheduleVisit,
} from '../src/services/dispatch.js';

const MONDAY = '2026-12-07';
const TUESDAY = '2026-12-08';
const WEDNESDAY = '2026-12-09';

let db: Db;

function cleanerId(name: string): number {
  const cleaner = listCleaners(db).find((c) => c.name === name);
  if (!cleaner) throw new Error(`No cleaner ${name}`);
  return cleaner.id;
}

/* Id of the visit of the given customer on the demo day. */
function visitOf(customerName: string): number {
  const customer = listCustomers(db).find((c) => c.name === customerName);
  const visit = listVisitsByDate(db, MONDAY).find((v) => v.customerId === customer?.id);
  if (!visit) throw new Error(`No visit for ${customerName}`);
  return visit.id;
}

function statusOf(fn: () => unknown): number | undefined {
  try {
    fn();
  } catch (e) {
    return e instanceof HttpError ? e.status : undefined;
  }
  return undefined;
}

beforeEach(() => {
  db = openDatabase();
  seedDatabase(db, MONDAY);
});

describe('seed data', () => {
  it('only contains assignments that satisfy every hard constraint', () => {
    const dates = [MONDAY, TUESDAY, WEDNESDAY];
    for (const date of dates) {
      for (const visit of listVisitsByDate(db, date)) {
        const result = evaluateCandidates(buildScoringInput(db, visit, date));
        const assignedIsValid = result.candidates.some((c) => c.cleaner.id === visit.cleanerId);
        expect(assignedIsValid, `visit ${visit.id} on ${date}`).toBe(true);
      }
    }
  });
});

describe('demo scenario: Aino is sick on the demo day', () => {
  beforeEach(() => {
    markAbsent(db, { cleanerId: cleanerId('Aino Laine'), startDate: MONDAY, reason: 'Sairaus' });
  });

  it('moves her three visits to the needs-action list', () => {
    expect(getUnassignedVisits(db, MONDAY).map((v) => v.customer.name)).toEqual([
      'Kaisa Lindholm',
      'Olli Rantanen',
      'Maria Berg',
    ]);
  });

  it('A1: suggests Jussi first, then Hanna', () => {
    const { candidates } = getSuggestions(db, visitOf('Kaisa Lindholm'));
    expect(candidates.map((c) => [c.cleanerName, c.score])).toEqual([
      ['Jussi Nieminen', 5],
      ['Hanna Lindqvist', 1],
    ]);
  });

  it('A2: finds no suitable cleaner and explains why', () => {
    const { candidates, rejected } = getSuggestions(db, visitOf('Olli Rantanen'));
    expect(candidates).toEqual([]);

    const reasonsOf = (name: string) => rejected.find((r) => r.cleanerName === name)?.reasons ?? [];
    expect(reasonsOf('Mikko Salo')).toContain('Allergia asiakkaan lemmikille: koira');
    expect(reasonsOf('Sari Mäkelä')).toContain('Päällekkäinen käynti klo 10:30–13:00');
    expect(reasonsOf('Jussi Nieminen')).toContain('Ei vaadittua taitoa: ikkunanpesu');
  });

  it('A2: offers the next weekday with Aino, who is back by then', () => {
    const { options } = getRescheduleOptions(db, visitOf('Olli Rantanen'));
    expect(options[0].date).toBe(TUESDAY);
    expect(options[0].bestCandidate?.cleanerName).toBe('Aino Laine');
  });

  it('A3: suggests Leena first, then Sari', () => {
    const { candidates } = getSuggestions(db, visitOf('Maria Berg'));
    expect(candidates.map((c) => [c.cleanerName, c.score])).toEqual([
      ['Leena Korhonen', 6],
      ['Sari Mäkelä', 1],
    ]);
  });

  it('assigning A1 to Jussi removes it from the list and drafts a notification', () => {
    const result = assignCleaner(db, visitOf('Kaisa Lindholm'), cleanerId('Jussi Nieminen'));

    expect(result.visit.cleaner?.name).toBe('Jussi Nieminen');
    expect(result.visit.originalCleaner?.name).toBe('Aino Laine');
    expect(result.notification).toContain('siivoojana toimii Jussi');
    expect(getUnassignedVisits(db, MONDAY)).toHaveLength(2);
  });

  it('refuses to assign a rejected cleaner', () => {
    // Leena is allergic to Lindholm's cat
    expect(statusOf(() => assignCleaner(db, visitOf('Kaisa Lindholm'), cleanerId('Leena Korhonen')))).toBe(409);
  });

  it('rescheduling A2 moves it to the new date and drafts a notification', () => {
    const result = rescheduleVisit(db, visitOf('Olli Rantanen'), TUESDAY, cleanerId('Aino Laine'));

    expect(result.visit.date).toBe(TUESDAY);
    expect(result.visit.rescheduledFrom).toBe(MONDAY);
    expect(result.notification).toContain('ti 8.12.');
    expect(getUnassignedVisits(db, MONDAY)).toHaveLength(2);
  });
});

describe('demo scenario: Aino is sick for three days', () => {
  it('A2: skips the next day (nobody fits) and offers Sari two days later', () => {
    markAbsent(db, { cleanerId: cleanerId('Aino Laine'), startDate: MONDAY, endDate: WEDNESDAY, reason: 'Sairaus' });

    // Aino's absence also frees her visit on Tuesday, so she has two lists to handle
    const { options } = getRescheduleOptions(db, visitOf('Olli Rantanen'));
    expect(options[0]).toEqual({ date: TUESDAY, bestCandidate: null });
    expect(options[1].date).toBe(WEDNESDAY);
    expect(options[1].bestCandidate?.cleanerName).toBe('Sari Mäkelä');
  });

  it('refuses a second, overlapping absence', () => {
    const aino = cleanerId('Aino Laine');
    markAbsent(db, { cleanerId: aino, startDate: MONDAY, endDate: WEDNESDAY, reason: 'Sairaus' });
    expect(statusOf(() => markAbsent(db, { cleanerId: aino, startDate: TUESDAY, reason: 'Sairaus' }))).toBe(409);
  });
});