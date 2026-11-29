import type { Express } from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { openDatabase } from '../src/db/connection.js';
import { seedDatabase } from '../src/db/seed.js';
import type { DayView } from '../src/services/views.js';

const MONDAY = '2026-12-07';
const TUESDAY = '2026-12-08';

let app: Express;

beforeEach(() => {
  const db = openDatabase();
  seedDatabase(db, MONDAY);
  app = createApp(db);
});

// --- helpers -----------------------------------------------------------------

async function getDay(date = MONDAY): Promise<DayView> {
  const res = await request(app).get(`/api/days/${date}`).expect(200);
  return res.body as DayView;
}

async function cleanerIdOf(name: string): Promise<number> {
  const cleaner = (await getDay()).cleaners.find((c) => c.name === name);
  if (!cleaner) throw new Error(`No cleaner ${name}`);
  return cleaner.id;
}

async function visitIdOf(customerName: string, date = MONDAY): Promise<number> {
  const day = await getDay(date);
  const visit = [...day.unassigned, ...day.cleaners.flatMap((c) => c.visits)].find(
    (v) => v.customer.name === customerName,
  );
  if (!visit) throw new Error(`No visit for ${customerName} on ${date}`);
  return visit.id;
}

async function markAinoAbsent() {
  const aino = await cleanerIdOf('Aino Laine');
  return request(app).post('/api/absences').send({ cleanerId: aino, startDate: MONDAY }).expect(201);
}

// --- tests -------------------------------------------------------------------

describe('basic endpoints', () => {
  it('GET /api/health responds ok', async () => {
    const res = await request(app).get('/api/health').expect(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('GET /api/demo returns the demo date', async () => {
    const res = await request(app).get('/api/demo').expect(200);
    expect(res.body).toEqual({ demoDate: MONDAY });
  });

  it('GET /api/days/:date returns visits grouped by cleaner', async () => {
    const day = await getDay();

    expect(day.date).toBe(MONDAY);
    expect(day.cleaners).toHaveLength(8);
    expect(day.unassigned).toEqual([]);

    const aino = day.cleaners.find((c) => c.name === 'Aino Laine');
    expect(aino?.absence).toBeNull();
    expect(aino?.visits.map((v) => v.customer.name)).toEqual(['Kaisa Lindholm', 'Olli Rantanen', 'Maria Berg']);
    expect(aino?.visits[0].customer.areaName).toBe('Kallio');
  });

  it('returns 404 JSON for an unknown API route', async () => {
    const res = await request(app).get('/api/does-not-exist').expect(404);
    expect(res.body.error).toBe('Rajapintaa ei löydy');
  });

  it('returns 400 with a readable message for an invalid date', async () => {
    const res = await request(app).get('/api/days/7.12.2026').expect(400);
    expect(res.body.error).toBe('Virheellinen pyyntö');
    expect(res.body.details[0].message).toBe('Päivämäärän muoto on YYYY-MM-DD');
  });
});

describe('main path: a substitute is found', () => {
  it('absence -> needs-action list -> suggestions -> assign -> updated day view', async () => {
    // 1. Mark Aino absent
    const absence = await markAinoAbsent();
    expect(absence.body.unassignedVisitIds).toHaveLength(3);

    const dayAfterAbsence = await getDay();
    const aino = dayAfterAbsence.cleaners.find((c) => c.name === 'Aino Laine');
    expect(aino?.absence).toEqual({ reason: 'Sairaus', startDate: MONDAY, endDate: MONDAY });
    expect(aino?.visits).toEqual([]);

    // 2. Needs-action list
    const unassigned = await request(app).get(`/api/visits/unassigned?date=${MONDAY}`).expect(200);
    expect(unassigned.body).toHaveLength(3);

    // 3. Suggestions for Lindholm's visit
    const visitId = await visitIdOf('Kaisa Lindholm');
    const suggestions = await request(app).get(`/api/visits/${visitId}/suggestions`).expect(200);
    expect(suggestions.body.candidates[0].cleanerName).toBe('Jussi Nieminen');
    expect(suggestions.body.candidates[0].reasons.length).toBeGreaterThan(0);

    // 4. Assign the best candidate
    const jussi = suggestions.body.candidates[0].cleanerId;
    const assigned = await request(app).post(`/api/visits/${visitId}/assign`).send({ cleanerId: jussi }).expect(200);
    expect(assigned.body.visit.cleaner.name).toBe('Jussi Nieminen');
    expect(assigned.body.notification).toContain('siivoojana toimii Jussi');

    // 5. The day view reflects the change
    const dayAfterAssign = await getDay();
    expect(dayAfterAssign.unassigned).toHaveLength(2);
    const jussiDay = dayAfterAssign.cleaners.find((c) => c.name === 'Jussi Nieminen');
    expect(jussiDay?.visits.map((v) => v.customer.name)).toContain('Kaisa Lindholm');
  });
});

describe('exception path: no substitute is found', () => {
  it('no candidates -> reschedule options -> reschedule -> visit appears on the new date', async () => {
    await markAinoAbsent();
    const visitId = await visitIdOf('Olli Rantanen');

    // 1. Nobody fits, and every cleaner has a reason
    const suggestions = await request(app).get(`/api/visits/${visitId}/suggestions`).expect(200);
    expect(suggestions.body.candidates).toEqual([]);
    expect(suggestions.body.rejected).toHaveLength(8);

    // 2. Reschedule options for the next weekdays
    const options = await request(app).get(`/api/visits/${visitId}/reschedule-options`).expect(200);
    expect(options.body.options).toHaveLength(5);
    expect(options.body.options[0].date).toBe(TUESDAY);
    expect(options.body.options[0].bestCandidate.cleanerName).toBe('Aino Laine');

    // 3. Reschedule to Tuesday with Aino
    const aino = options.body.options[0].bestCandidate.cleanerId;
    const moved = await request(app)
      .post(`/api/visits/${visitId}/reschedule`)
      .send({ date: TUESDAY, cleanerId: aino })
      .expect(200);
    expect(moved.body.visit.date).toBe(TUESDAY);
    expect(moved.body.visit.rescheduledFrom).toBe(MONDAY);
    expect(moved.body.notification).toContain('ti 8.12.');

    // 4. Gone from Monday, visible on Tuesday
    expect((await getDay()).unassigned).toHaveLength(2);
    const ainoTuesday = (await getDay(TUESDAY)).cleaners.find((c) => c.name === 'Aino Laine');
    expect(ainoTuesday?.visits.map((v) => v.customer.name)).toContain('Olli Rantanen');
  });
});

describe('validation and conflicts', () => {
  it('rejects an absence without a cleaner id (400)', async () => {
    const res = await request(app).post('/api/absences').send({ startDate: MONDAY }).expect(400);
    expect(res.body.details[0].path).toBe('cleanerId');
  });

  it('rejects an absence for an unknown cleaner (404)', async () => {
    await request(app).post('/api/absences').send({ cleanerId: 999, startDate: MONDAY }).expect(404);
  });

  it('rejects an absence that ends before it starts (400)', async () => {
    const aino = await cleanerIdOf('Aino Laine');
    const res = await request(app)
      .post('/api/absences')
      .send({ cleanerId: aino, startDate: TUESDAY, endDate: MONDAY })
      .expect(400);
    expect(res.body.error).toBe('Loppupäivä ei voi olla ennen alkupäivää');
  });

  it('rejects an overlapping absence (409)', async () => {
    await markAinoAbsent();
    const aino = await cleanerIdOf('Aino Laine');
    await request(app).post('/api/absences').send({ cleanerId: aino, startDate: MONDAY }).expect(409);
  });

  it('refuses to assign a rejected cleaner and returns the reasons (409)', async () => {
    await markAinoAbsent();
    const visitId = await visitIdOf('Kaisa Lindholm');
    const leena = await cleanerIdOf('Leena Korhonen');

    const res = await request(app).post(`/api/visits/${visitId}/assign`).send({ cleanerId: leena }).expect(409);
    expect(res.body.error).toBe('Leena Korhonen ei voi ottaa käyntiä');
    expect(res.body.details.reasons).toContain('Allergia asiakkaan lemmikille: kissa');
  });

  it('refuses suggestions for a visit that already has a cleaner (409)', async () => {
    const visitId = await visitIdOf('Markku Hiltunen');
    const res = await request(app).get(`/api/visits/${visitId}/suggestions`).expect(409);
    expect(res.body.error).toBe('Käynnillä on jo tekijä');
  });

  it('returns 404 for an unknown visit and 400 for a non-numeric id', async () => {
    await request(app).get('/api/visits/9999/suggestions').expect(404);
    await request(app).get('/api/visits/abc/suggestions').expect(400);
  });

  it('refuses to reschedule to an earlier date or a weekend (400)', async () => {
    await markAinoAbsent();
    const visitId = await visitIdOf('Olli Rantanen');
    const aino = await cleanerIdOf('Aino Laine');

    const earlier = await request(app)
      .post(`/api/visits/${visitId}/reschedule`)
      .send({ date: '2026-12-04', cleanerId: aino })
      .expect(400);
    expect(earlier.body.error).toBe('Uuden päivän pitää olla alkuperäisen päivän jälkeen');

    const saturday = await request(app)
      .post(`/api/visits/${visitId}/reschedule`)
      .send({ date: '2026-12-12', cleanerId: aino })
      .expect(400);
    expect(saturday.body.error).toBe('Käyntiä ei voi siirtää viikonlopulle');
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/absences')
      .set('Content-Type', 'application/json')
      .send('{"cleanerId": ')
      .expect(400);
    expect(res.body.error).toBe('Virheellinen JSON');
  });
});

describe('demo reset', () => {
  it('POST /api/demo/reset clears absences and assignments', async () => {
    await markAinoAbsent();

    const res = await request(app).post('/api/demo/reset').expect(200);
    const demoDate: string = res.body.demoDate;
    expect(demoDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    // Reset uses the real current date, so read the day it returned
    const day = await getDay(demoDate);
    expect(day.unassigned).toEqual([]);
    expect(day.cleaners.every((c) => c.absence === null)).toBe(true);
  });
});