import { describe, expect, it } from 'vitest';
import { buildNeighborMap } from '../src/domain/areas.js';
import { evaluateCandidates, POINTS, type ScoringInput, type ScoringResult } from '../src/domain/scoring.js';
import type { Cleaner, Customer, Visit } from '../src/domain/types.js';

// --- Fixtures ----------------------------------------------------------------
// Kallio and Kamppi are neighbours; Vuosaari is far from both.
const KALLIO = 1;
const KAMPPI = 2;
const VUOSAARI = 3;

// Customer ids. CUSTOMER_ID is the customer of the visit being evaluated.
const CUSTOMER_ID = 1;
const OTHER_KALLIO = 2;
const OTHER_KAMPPI = 3;
const OTHER_VUOSAARI = 4;

const DATE = '2026-12-07';
const TARGET_VISIT_ID = 100;

const customer: Customer = {
  id: CUSTOMER_ID,
  name: 'Testiasiakas',
  address: 'Testikatu 1',
  areaId: KALLIO,
  pets: [],
};

function makeCleaner(overrides: Partial<Cleaner> = {}): Cleaner {
  return {
    id: 1,
    name: 'Testi Siivooja',
    homeAreaId: KALLIO,
    workStart: '08:00',
    workEnd: '16:00',
    maxDailyMinutes: 420,
    skills: [],
    allergies: [],
    ...overrides,
  };
}

/** The visit being evaluated: Kallio, 10:00–12:00, no cleaner. */
function makeVisit(overrides: Partial<Visit> = {}): Visit {
  return {
    id: TARGET_VISIT_ID,
    customerId: CUSTOMER_ID,
    cleanerId: null,
    originalCleanerId: null,
    date: DATE,
    startTime: '10:00',
    endTime: '12:00',
    requiredSkills: [],
    rescheduledFrom: null,
    ...overrides,
  };
}

/** A visit the cleaner already has on the same day. */
function existingVisit(id: number, customerId: number, startTime: string, endTime: string, cleanerId = 1): Visit {
  return makeVisit({ id, customerId, cleanerId, startTime, endTime });
}

function evaluate(cleaners: Cleaner[], overrides: Partial<ScoringInput> = {}): ScoringResult {
  return evaluateCandidates({
    visit: makeVisit(),
    customer,
    cleaners,
    assignedVisits: [],
    customerAreas: new Map([
      [CUSTOMER_ID, KALLIO],
      [OTHER_KALLIO, KALLIO],
      [OTHER_KAMPPI, KAMPPI],
      [OTHER_VUOSAARI, VUOSAARI],
    ]),
    areaNames: new Map([
      [KALLIO, 'Kallio'],
      [KAMPPI, 'Kamppi'],
      [VUOSAARI, 'Vuosaari'],
    ]),
    neighbors: buildNeighborMap([[KALLIO, KAMPPI]]),
    absentCleanerIds: new Set(),
    familiarity: new Map(),
    ...overrides,
  });
}

/** Rejection reasons for a single cleaner, or [] if the cleaner is a candidate. */
function rejectionsOf(cleaner: Cleaner, overrides: Partial<ScoringInput> = {}): string[] {
  return evaluate([cleaner], overrides).rejected[0]?.reasons ?? [];
}

/** Soft-factor reasons for a single cleaner. Fails if the cleaner was rejected. */
function reasonsOf(cleaner: Cleaner, overrides: Partial<ScoringInput> = {}) {
  const result = evaluate([cleaner], overrides);
  expect(result.rejected).toEqual([]);
  return result.candidates[0].reasons;
}

// --- Tests -------------------------------------------------------------------

describe('evaluateCandidates: hard constraints', () => {
  it('accepts a free cleaner with no conflicts', () => {
    expect(rejectionsOf(makeCleaner())).toEqual([]);
  });

  it('rejects an absent cleaner', () => {
    expect(rejectionsOf(makeCleaner(), { absentCleanerIds: new Set([1]) })).toEqual(['Poissa tänä päivänä']);
  });

  it('rejects a cleaner without a required skill and accepts one with it', () => {
    const visit = makeVisit({ requiredSkills: ['windows'] });
    expect(rejectionsOf(makeCleaner(), { visit })).toEqual(['Ei vaadittua taitoa: ikkunanpesu']);
    expect(rejectionsOf(makeCleaner({ skills: ['windows'] }), { visit })).toEqual([]);
  });

  it("rejects a cleaner allergic to the customer's pet, but not to other pets", () => {
    const catOwner = { ...customer, pets: ['cat' as const] };
    expect(rejectionsOf(makeCleaner({ allergies: ['cat'] }), { customer: catOwner })).toEqual([
      'Allergia asiakkaan lemmikille: kissa',
    ]);
    expect(rejectionsOf(makeCleaner({ allergies: ['dog'] }), { customer: catOwner })).toEqual([]);
  });

  it('rejects a visit outside working hours', () => {
    expect(rejectionsOf(makeCleaner({ workEnd: '11:00' }))).toEqual([
      'Käynti on työajan ulkopuolella (työaika 08:00–11:00)',
    ]);
  });

  it('accepts a visit that exactly fills the working hours', () => {
    expect(rejectionsOf(makeCleaner({ workStart: '10:00', workEnd: '12:00' }))).toEqual([]);
  });

  it('rejects an overlapping visit', () => {
    const assignedVisits = [existingVisit(1, OTHER_KALLIO, '11:00', '13:00')];
    expect(rejectionsOf(makeCleaner(), { assignedVisits })).toEqual(['Päällekkäinen käynti klo 11:00–13:00']);
  });

  it('rejects too little travel time from the previous visit', () => {
    // Vuosaari -> Kallio needs 40 min, gap is 10 min
    const assignedVisits = [existingVisit(1, OTHER_VUOSAARI, '08:00', '09:50')];
    expect(rejectionsOf(makeCleaner(), { assignedVisits })).toEqual([
      'Liian lyhyt siirtymä edelliseltä käynniltä (10 min, tarvitaan 40 min)',
    ]);
  });

  it('accepts a gap that exactly equals the travel time', () => {
    // Same area needs 15 min, gap is 15 min
    const assignedVisits = [existingVisit(1, OTHER_KALLIO, '08:00', '09:45')];
    expect(rejectionsOf(makeCleaner(), { assignedVisits })).toEqual([]);
  });

  it('rejects too little travel time to the next visit', () => {
    // Kallio -> Kamppi needs 25 min, gap is 20 min
    const assignedVisits = [existingVisit(1, OTHER_KAMPPI, '12:20', '14:00')];
    expect(rejectionsOf(makeCleaner(), { assignedVisits })).toEqual([
      'Liian lyhyt siirtymä seuraavalle käynnille (20 min, tarvitaan 25 min)',
    ]);
  });

  it('rejects when the maximum daily working time would be exceeded', () => {
    // 90 min existing + 120 min new = 210 min > 180 min
    const assignedVisits = [existingVisit(1, OTHER_KALLIO, '08:00', '09:30')];
    expect(rejectionsOf(makeCleaner({ maxDailyMinutes: 180 }), { assignedVisits })).toEqual([
      'Päivän enimmäistyöaika ylittyisi (3,5 h / 3 h)',
    ]);
  });

  it('lists every reason, not just the first one', () => {
    const reasons = rejectionsOf(makeCleaner({ allergies: ['cat'] }), {
      absentCleanerIds: new Set([1]),
      visit: makeVisit({ requiredSkills: ['windows'] }),
      customer: { ...customer, pets: ['cat'] },
    });
    expect(reasons).toEqual([
      'Poissa tänä päivänä',
      'Ei vaadittua taitoa: ikkunanpesu',
      'Allergia asiakkaan lemmikille: kissa',
    ]);
  });

  it("ignores other cleaners' visits", () => {
    const assignedVisits = [existingVisit(1, OTHER_KALLIO, '10:00', '12:00', 2)];
    expect(rejectionsOf(makeCleaner(), { assignedVisits })).toEqual([]);
  });

  it('ignores the evaluated visit itself if it is in the list', () => {
    const assignedVisits = [makeVisit({ cleanerId: 1 })];
    expect(rejectionsOf(makeCleaner(), { assignedVisits })).toEqual([]);
  });
});

describe('evaluateCandidates: soft factors', () => {
  it('gives points to a familiar cleaner', () => {
    expect(reasonsOf(makeCleaner(), { familiarity: new Map([[1, 12]]) })).toContainEqual({
      points: POINTS.familiarCustomer,
      text: 'Tuttu siivooja asiakkaalle (12 aiempaa käyntiä)',
    });
  });

  it('uses the singular form for one past visit', () => {
    expect(reasonsOf(makeCleaner(), { familiarity: new Map([[1, 1]]) })).toContainEqual({
      points: POINTS.familiarCustomer,
      text: 'Tuttu siivooja asiakkaalle (1 aiempi käynti)',
    });
  });

  it('gives no familiarity points to an unfamiliar cleaner', () => {
    const reasons = reasonsOf(makeCleaner());
    expect(reasons.some((r) => r.text.startsWith('Tuttu'))).toBe(false);
  });

  it('scores proximity from the home area when the cleaner has no earlier visit', () => {
    expect(reasonsOf(makeCleaner({ homeAreaId: KALLIO }))).toContainEqual({
      points: POINTS.sameArea,
      text: 'Kotialue samalla alueella (Kallio)',
    });
    expect(reasonsOf(makeCleaner({ homeAreaId: KAMPPI }))).toContainEqual({
      points: POINTS.neighborArea,
      text: 'Kotialue viereisellä alueella (Kamppi)',
    });
    expect(reasonsOf(makeCleaner({ homeAreaId: VUOSAARI }))).toContainEqual({
      points: 0,
      text: 'Kotialue kauempana (Vuosaari)',
    });
  });

  it('scores proximity from the previous visit instead of the home area', () => {
    const assignedVisits = [existingVisit(1, OTHER_KAMPPI, '08:00', '09:30')];
    expect(reasonsOf(makeCleaner({ homeAreaId: VUOSAARI }), { assignedVisits })).toContainEqual({
      points: POINTS.neighborArea,
      text: 'Edellinen käynti viereisellä alueella (Kamppi)',
    });
  });

  it('prefers cleaners with a lighter day', () => {
    // 120 / 420 min
    expect(reasonsOf(makeCleaner())).toContainEqual({ points: POINTS.lightDay, text: 'Kevyt päivä (2 h / 7 h)' });

    // 180 + 120 = 300 / 420 min
    const moderate = [existingVisit(1, OTHER_KALLIO, '12:30', '15:30')];
    expect(reasonsOf(makeCleaner(), { assignedVisits: moderate })).toContainEqual({
      points: POINTS.moderateDay,
      text: 'Kohtuullinen kuormitus (5 h / 7 h)',
    });

    // 60 + 120 = 180 / 200 min
    const full = [existingVisit(1, OTHER_KALLIO, '13:00', '14:00')];
    const loadReason = reasonsOf(makeCleaner({ maxDailyMinutes: 200 }), { assignedVisits: full }).find((r) =>
      r.text.startsWith('Lähes täysi päivä'),
    );
    expect(loadReason?.points).toBe(0);
  });

  it('sets the score to the sum of the reason points', () => {
    const result = evaluate([makeCleaner()], { familiarity: new Map([[1, 5]]) });
    expect(result.candidates[0].score).toBe(POINTS.familiarCustomer + POINTS.sameArea + POINTS.lightDay);
  });
});

describe('evaluateCandidates: result', () => {
  it('sorts candidates by score, best first', () => {
    const far = makeCleaner({ id: 1, name: 'Kaukana', homeAreaId: VUOSAARI });
    const near = makeCleaner({ id: 2, name: 'Lähellä', homeAreaId: KALLIO });
    const familiar = makeCleaner({ id: 3, name: 'Tuttu', homeAreaId: KALLIO });

    const result = evaluate([far, near, familiar], { familiarity: new Map([[3, 5]]) });
    expect(result.candidates.map((c) => c.cleaner.id)).toEqual([3, 2, 1]);
  });

  it('breaks ties alphabetically', () => {
    const pekka = makeCleaner({ id: 1, name: 'Pekka' });
    const aino = makeCleaner({ id: 2, name: 'Aino' });
    expect(evaluate([pekka, aino]).candidates.map((c) => c.cleaner.name)).toEqual(['Aino', 'Pekka']);
  });

  it('returns no candidates when nobody fits (the exception path)', () => {
    const result = evaluate([makeCleaner({ id: 1, name: 'Ville' }), makeCleaner({ id: 2, name: 'Anna' })], {
      visit: makeVisit({ requiredSkills: ['windows'] }),
    });
    expect(result.candidates).toEqual([]);
    expect(result.rejected.map((r) => r.cleaner.name)).toEqual(['Anna', 'Ville']);
  });
});