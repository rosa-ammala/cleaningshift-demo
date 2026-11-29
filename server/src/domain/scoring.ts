import { getProximity, travelMinutes, type NeighborMap } from './areas.js';
import { formatHours, rangesOverlap, toMinutes } from './time.js';
import { PET_LABELS, SKILL_LABELS, type Cleaner, type Customer, type Visit } from './types.js';

/** Points for soft factors. Tuning the weights only requires changing these. */
export const POINTS = {
  familiarCustomer: 3,
  sameArea: 2,
  neighborArea: 1,
  lightDay: 2,
  moderateDay: 1,
} as const;

/** Share of max daily minutes (including the new visit) that counts as a light / moderate day. */
export const LOAD_THRESHOLDS = {
  light: 0.5,
  moderate: 0.8,
} as const;

export interface ScoringInput {
  visit: Visit;  /** The visit that needs a cleaner. When rescheduling, its date and time are the proposed ones. */
  customer: Customer;
  cleaners: Cleaner[];
  assignedVisits: Visit[];  /** Visits on the same date that already have a cleaner. */
  customerAreas: Map<number, number>;  /** Customer id -> area id, used for travel between visits. */
  areaNames: Map<number, string>;  /** Area id -> name, used in the reason texts. */
  neighbors: NeighborMap;
  absentCleanerIds: Set<number>;  /** Cleaners who are absent on the visit's date. */
  familiarity: Map<number, number>;  /** Cleaner id -> number of past visits to this customer. */
}

export interface ScoreReason {
  points: number;
  text: string;
}

export interface Candidate {
  cleaner: Cleaner;
  score: number;
  reasons: ScoreReason[];
}

export interface RejectedCandidate {
  cleaner: Cleaner;
  reasons: string[];
}

export interface ScoringResult {
  candidates: Candidate[];  /** Suitable cleaners, best first. */
  rejected: RejectedCandidate[];  /** Cleaners who break at least one hard constraint, with every reason. */
}

/**
 * Evaluates every cleaner for the given visit. Hard constraints reject a cleaner;
 * soft factors give points to the remaining ones. Pure function: no database access.
 */
export function evaluateCandidates(input: ScoringInput): ScoringResult {
  const candidates: Candidate[] = [];
  const rejected: RejectedCandidate[] = [];

  for (const cleaner of input.cleaners) {
    const ownVisits = input.assignedVisits
      .filter((v) => v.cleanerId === cleaner.id && v.id !== input.visit.id)
      .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));

    const rejections = checkHardConstraints(cleaner, ownVisits, input);
    if (rejections.length > 0) {
      rejected.push({ cleaner, reasons: rejections });
    } else {
      const reasons = scoreSoftFactors(cleaner, ownVisits, input);
      const score = reasons.reduce((sum, r) => sum + r.points, 0);
      candidates.push({ cleaner, score, reasons });
    }
  }

  const byName = (a: { cleaner: Cleaner }, b: { cleaner: Cleaner }) =>
    a.cleaner.name.localeCompare(b.cleaner.name, 'fi');
  candidates.sort((a, b) => b.score - a.score || byName(a, b));
  rejected.sort(byName);

  return { candidates, rejected };
}

function checkHardConstraints(cleaner: Cleaner, ownVisits: Visit[], input: ScoringInput): string[] {
  const { visit, customer } = input;
  const start = toMinutes(visit.startTime);
  const end = toMinutes(visit.endTime);
  const reasons: string[] = [];

  if (input.absentCleanerIds.has(cleaner.id)) {
    reasons.push('Poissa tänä päivänä');
  }

  const missingSkills = visit.requiredSkills.filter((s) => !cleaner.skills.includes(s));
  if (missingSkills.length > 0) {
    reasons.push(`Ei vaadittua taitoa: ${missingSkills.map((s) => SKILL_LABELS[s]).join(', ')}`);
  }

  const allergies = customer.pets.filter((p) => cleaner.allergies.includes(p));
  if (allergies.length > 0) {
    reasons.push(`Allergia asiakkaan lemmikille: ${allergies.map((p) => PET_LABELS[p]).join(', ')}`);
  }

  if (start < toMinutes(cleaner.workStart) || end > toMinutes(cleaner.workEnd)) {
    reasons.push(`Käynti on työajan ulkopuolella (työaika ${cleaner.workStart}–${cleaner.workEnd})`);
  }

  for (const other of ownVisits) {
    if (rangesOverlap(start, end, toMinutes(other.startTime), toMinutes(other.endTime))) {
      reasons.push(`Päällekkäinen käynti klo ${other.startTime}–${other.endTime}`);
    }
  }

  const previous = findPrevious(ownVisits, start);
  if (previous) {
    const gap = start - toMinutes(previous.endTime);
    const needed = travelMinutes(input.neighbors, areaOf(previous, input), customer.areaId);
    if (gap < needed) {
      reasons.push(`Liian lyhyt siirtymä edelliseltä käynniltä (${gap} min, tarvitaan ${needed} min)`);
    }
  }

  const next = findNext(ownVisits, end);
  if (next) {
    const gap = toMinutes(next.startTime) - end;
    const needed = travelMinutes(input.neighbors, customer.areaId, areaOf(next, input));
    if (gap < needed) {
      reasons.push(`Liian lyhyt siirtymä seuraavalle käynnille (${gap} min, tarvitaan ${needed} min)`);
    }
  }

  const totalMinutes = sumMinutes(ownVisits) + durationOf(visit);
  if (totalMinutes > cleaner.maxDailyMinutes) {
    reasons.push(
      `Päivän enimmäistyöaika ylittyisi (${formatHours(totalMinutes)} / ${formatHours(cleaner.maxDailyMinutes)})`,
    );
  }

  return reasons;
}

function scoreSoftFactors(cleaner: Cleaner, ownVisits: Visit[], input: ScoringInput): ScoreReason[] {
  const { visit, customer } = input;
  const reasons: ScoreReason[] = [];

  // Familiar cleaner: customers value continuity.
  const pastVisits = input.familiarity.get(cleaner.id) ?? 0;
  if (pastVisits > 0) {
    const visitsText = pastVisits === 1 ? '1 aiempi käynti' : `${pastVisits} aiempaa käyntiä`;
    reasons.push({ points: POINTS.familiarCustomer, text: `Tuttu siivooja asiakkaalle (${visitsText})` });
  }

  // Proximity: where the cleaner comes from (previous visit of the day, or home if this is the first one).
  const previous = findPrevious(ownVisits, toMinutes(visit.startTime));
  const fromArea = previous ? areaOf(previous, input) : cleaner.homeAreaId;
  const fromLabel = previous ? 'Edellinen käynti' : 'Kotialue';
  const areaName = input.areaNames.get(fromArea) ?? 'tuntematon alue';

  switch (getProximity(input.neighbors, fromArea, customer.areaId)) {
    case 'same':
      reasons.push({ points: POINTS.sameArea, text: `${fromLabel} samalla alueella (${areaName})` });
      break;
    case 'neighbor':
      reasons.push({ points: POINTS.neighborArea, text: `${fromLabel} viereisellä alueella (${areaName})` });
      break;
    case 'far':
      reasons.push({ points: 0, text: `${fromLabel} kauempana (${areaName})` });
      break;
  }

  // Workload: prefer cleaners with room in their day, to keep the load even.
  const totalMinutes = sumMinutes(ownVisits) + durationOf(visit);
  const ratio = totalMinutes / cleaner.maxDailyMinutes;
  const loadText = `${formatHours(totalMinutes)} / ${formatHours(cleaner.maxDailyMinutes)}`;

  if (ratio <= LOAD_THRESHOLDS.light) {
    reasons.push({ points: POINTS.lightDay, text: `Kevyt päivä (${loadText})` });
  } else if (ratio <= LOAD_THRESHOLDS.moderate) {
    reasons.push({ points: POINTS.moderateDay, text: `Kohtuullinen kuormitus (${loadText})` });
  } else {
    reasons.push({ points: 0, text: `Lähes täysi päivä (${loadText})` });
  }

  return reasons;
}

// --- helpers ---

function areaOf(visit: Visit, input: ScoringInput): number {
  const areaId = input.customerAreas.get(visit.customerId);
  if (areaId === undefined) throw new Error(`Area missing for customer ${visit.customerId}`);
  return areaId;
}

function durationOf(visit: Visit): number {
  return toMinutes(visit.endTime) - toMinutes(visit.startTime);
}

function sumMinutes(visits: Visit[]): number {
  return visits.reduce((sum, v) => sum + durationOf(v), 0);
}

/** Last visit that ends at or before the given minute. `visits` must be sorted by start time. */
function findPrevious(visits: Visit[], startMinute: number): Visit | undefined {
  return visits.filter((v) => toMinutes(v.endTime) <= startMinute).at(-1);
}

/** First visit that starts at or after the given minute. `visits` must be sorted by start time. */
function findNext(visits: Visit[], endMinute: number): Visit | undefined {
  return visits.find((v) => toMinutes(v.startTime) >= endMinute);
}