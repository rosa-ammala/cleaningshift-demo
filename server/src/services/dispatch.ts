// Dispatcher operations: day view, absences, substitute suggestions, assignment and rescheduling.
import type { Db } from '../db/connection.js';
import * as repo from '../db/repository.js';
import { buildNeighborMap } from '../domain/areas.js';
import { isWeekend, weekdaysAfter } from '../domain/dates.js';
import { evaluateCandidates, type ScoringInput, type ScoringResult } from '../domain/scoring.js';
import type { IsoDate, Visit } from '../domain/types.js';
import { badRequest, conflict, notFound } from '../errors.js';
import { rescheduleNotice, substituteNotice } from './notifications.js';
import {
  toCandidateView,
  toRejectedView,
  toVisitView,
  type CandidateView,
  type DayView,
  type Lookups,
  type RejectedView,
  type VisitView,
} from './views.js';

/* How many weekdays ahead to look for a new date when no substitute is found. */
export const RESCHEDULE_SEARCH_DAYS = 5;

export interface AbsenceInput {
  cleanerId: number;
  startDate: IsoDate;
  endDate?: IsoDate;  /* Defaults to startDate (a one-day absence). */
  reason: string;
}

export interface AbsenceResult {
  absenceId: number;
  unassignedVisitIds: number[];
}

export interface SuggestionsResult {
  visit: VisitView;
  candidates: CandidateView[];
  rejected: RejectedView[];
}

export interface RescheduleOptionsResult {
  visit: VisitView;
  options: { date: IsoDate; bestCandidate: CandidateView | null }[];
}

export interface ChangeResult {
  visit: VisitView;
  notification: string;  /* Draft message to the customer. */
}

// --- helpers ---

function loadLookups(db: Db): Lookups {
  return {
    cleaners: new Map(repo.listCleaners(db).map((c) => [c.id, c])),
    customers: new Map(repo.listCustomers(db).map((c) => [c.id, c])),
    areaNames: new Map(repo.listAreas(db).map((a) => [a.id, a.name])),
  };
}

function requireUnassignedVisit(db: Db, visitId: number): Visit {
  const visit = repo.getVisit(db, visitId);
  if (!visit) throw notFound('Käyntiä ei löydy');
  if (visit.cleanerId !== null) throw conflict('Käynnillä on jo tekijä');
  return visit;
}

/* Throws unless the cleaner is one of the suitable candidates. */
function ensureCandidate(result: ScoringResult, cleanerId: number): void {
  if (result.candidates.some((c) => c.cleaner.id === cleanerId)) return;
  const rejected = result.rejected.find((r) => r.cleaner.id === cleanerId);
  if (!rejected) throw notFound('Siivoojaa ei löydy');
  throw conflict(`${rejected.cleaner.name} ei voi ottaa käyntiä`, { reasons: rejected.reasons });
}

/* Collects everything the scoring needs to evaluate `visit` on `date`. */
export function buildScoringInput(db: Db, visit: Visit, date: IsoDate): ScoringInput {
  const lookups = loadLookups(db);
  const customer = lookups.customers.get(visit.customerId);
  if (!customer) throw new Error(`Customer ${visit.customerId} not found`);

  return {
    visit: { ...visit, date },
    customer,
    cleaners: [...lookups.cleaners.values()],
    assignedVisits: repo.listVisitsByDate(db, date).filter((v) => v.cleanerId !== null),
    customerAreas: new Map([...lookups.customers.values()].map((c) => [c.id, c.areaId])),
    areaNames: lookups.areaNames,
    neighbors: buildNeighborMap(repo.listNeighborPairs(db)),
    absentCleanerIds: new Set(repo.listAbsencesOn(db, date).map((a) => a.cleanerId)),
    familiarity: repo.getFamiliarity(db, customer.id),
  };
}

// --- operations ---

export function getDay(db: Db, date: IsoDate): DayView {
  const lookups = loadLookups(db);
  const visits = repo.listVisitsByDate(db, date);
  const absences = new Map(repo.listAbsencesOn(db, date).map((a) => [a.cleanerId, a]));

  return {
    date,
    cleaners: [...lookups.cleaners.values()].map((cleaner) => {
      const absence = absences.get(cleaner.id);
      return {
        id: cleaner.id,
        name: cleaner.name,
        homeArea: lookups.areaNames.get(cleaner.homeAreaId) ?? '',
        workStart: cleaner.workStart,
        workEnd: cleaner.workEnd,
        skills: cleaner.skills,
        allergies: cleaner.allergies,
        absence: absence ? { reason: absence.reason, startDate: absence.startDate, endDate: absence.endDate } : null,
        visits: visits.filter((v) => v.cleanerId === cleaner.id).map((v) => toVisitView(v, lookups)),
      };
    }),
    unassigned: visits.filter((v) => v.cleanerId === null).map((v) => toVisitView(v, lookups)),
  };
}

export function getUnassignedVisits(db: Db, date: IsoDate): VisitView[] {
  const lookups = loadLookups(db);
  return repo
    .listVisitsByDate(db, date)
    .filter((v) => v.cleanerId === null)
    .map((v) => toVisitView(v, lookups));
}

/* Records an absence and frees the cleaner's visits in that period, in one transaction. */
export function markAbsent(db: Db, input: AbsenceInput): AbsenceResult {
  const endDate = input.endDate ?? input.startDate;
  if (endDate < input.startDate) throw badRequest('Loppupäivä ei voi olla ennen alkupäivää');

  return db.transaction(() => {
    if (!repo.listCleaners(db).some((c) => c.id === input.cleanerId)) throw notFound('Siivoojaa ei löydy');
    if (repo.hasOverlappingAbsence(db, input.cleanerId, input.startDate, endDate)) {
      throw conflict('Siivoojalle on jo merkitty poissaolo tälle ajalle');
    }

    const absenceId = repo.insertAbsence(db, {
      cleanerId: input.cleanerId,
      startDate: input.startDate,
      endDate,
      reason: input.reason,
    });
    const unassignedVisitIds = repo.unassignVisitsOfCleaner(db, input.cleanerId, input.startDate, endDate);
    return { absenceId, unassignedVisitIds };
  })();
}

export function getSuggestions(db: Db, visitId: number): SuggestionsResult {
  const visit = requireUnassignedVisit(db, visitId);
  const result = evaluateCandidates(buildScoringInput(db, visit, visit.date));

  return {
    visit: toVisitView(visit, loadLookups(db)),
    candidates: result.candidates.map(toCandidateView),
    rejected: result.rejected.map(toRejectedView),
  };
}

/* Assigns a substitute. The server re-checks the constraints instead of trusting the client. */
export function assignCleaner(db: Db, visitId: number, cleanerId: number): ChangeResult {
  return db.transaction(() => {
    const visit = requireUnassignedVisit(db, visitId);
    ensureCandidate(evaluateCandidates(buildScoringInput(db, visit, visit.date)), cleanerId);

    repo.assignVisit(db, visitId, cleanerId);

    const lookups = loadLookups(db);
    const view = toVisitView({ ...visit, cleanerId }, lookups);
    return {
      visit: view,
      notification: substituteNotice({
        customerName: view.customer.name,
        cleanerName: view.cleaner?.name ?? '',
        date: visit.date,
        startTime: visit.startTime,
        endTime: visit.endTime,
      }),
    };
  })();
}

/* For each of the next weekdays: the best cleaner for the visit at the same time, or null. */
export function getRescheduleOptions(db: Db, visitId: number): RescheduleOptionsResult {
  const visit = requireUnassignedVisit(db, visitId);

  const options = weekdaysAfter(visit.date, RESCHEDULE_SEARCH_DAYS).map((date) => {
    const best = evaluateCandidates(buildScoringInput(db, visit, date)).candidates[0];
    return { date, bestCandidate: best ? toCandidateView(best) : null };
  });

  return { visit: toVisitView(visit, loadLookups(db)), options };
}

/* Moves the visit to a later weekday (same time) with the given cleaner. */
export function rescheduleVisit(db: Db, visitId: number, newDate: IsoDate, cleanerId: number): ChangeResult {
  return db.transaction(() => {
    const visit = requireUnassignedVisit(db, visitId);
    if (newDate <= visit.date) throw badRequest('Uuden päivän pitää olla alkuperäisen päivän jälkeen');
    if (isWeekend(newDate)) throw badRequest('Käyntiä ei voi siirtää viikonlopulle');

    ensureCandidate(evaluateCandidates(buildScoringInput(db, visit, newDate)), cleanerId);
    repo.moveVisit(db, visitId, newDate, cleanerId);

    const updated = repo.getVisit(db, visitId);
    if (!updated) throw new Error(`Visit ${visitId} disappeared`);
    const view = toVisitView(updated, loadLookups(db));

    return {
      visit: view,
      notification: rescheduleNotice({
        customerName: view.customer.name,
        cleanerName: view.cleaner?.name ?? '',
        originalDate: visit.date,
        newDate,
        startTime: visit.startTime,
        endTime: visit.endTime,
      }),
    };
  })();
}