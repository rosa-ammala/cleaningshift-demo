// Response shapes of the REST API. The client mirrors these types.
import type { Candidate, RejectedCandidate } from '../domain/scoring.js';
import type { Cleaner, Customer, IsoDate, Pet, Skill, TimeOfDay, Visit } from '../domain/types.js';

export interface PersonRef {
  id: number;
  name: string;
}

export interface VisitView {
  id: number;
  date: IsoDate;
  startTime: TimeOfDay;
  endTime: TimeOfDay;
  requiredSkills: Skill[];
  rescheduledFrom: IsoDate | null;
  customer: { id: number; name: string; address: string; areaName: string; pets: Pet[] };
  cleaner: PersonRef | null;
  originalCleaner: PersonRef | null;
}

export interface CleanerDayView {
  id: number;
  name: string;
  homeArea: string;
  workStart: TimeOfDay;
  workEnd: TimeOfDay;
  skills: Skill[];
  allergies: Pet[];
  absence: { reason: string; startDate: IsoDate; endDate: IsoDate } | null;
  visits: VisitView[];
}

export interface DayView {
  date: IsoDate;
  cleaners: CleanerDayView[];
  /* Visits without a cleaner: the "needs action" list. */
  unassigned: VisitView[];
}

export interface CandidateView {
  cleanerId: number;
  cleanerName: string;
  score: number;
  reasons: { points: number; text: string }[];
}

export interface RejectedView {
  cleanerId: number;
  cleanerName: string;
  reasons: string[];
}

/* Lookup tables loaded once per request. */
export interface Lookups {
  cleaners: Map<number, Cleaner>;
  customers: Map<number, Customer>;
  areaNames: Map<number, string>;
}

function personRef(id: number | null, lookups: Lookups): PersonRef | null {
  if (id === null) return null;
  const cleaner = lookups.cleaners.get(id);
  return cleaner ? { id: cleaner.id, name: cleaner.name } : null;
}

export function toVisitView(visit: Visit, lookups: Lookups): VisitView {
  const customer = lookups.customers.get(visit.customerId);
  if (!customer) throw new Error(`Customer ${visit.customerId} not found`);

  return {
    id: visit.id,
    date: visit.date,
    startTime: visit.startTime,
    endTime: visit.endTime,
    requiredSkills: visit.requiredSkills,
    rescheduledFrom: visit.rescheduledFrom,
    customer: {
      id: customer.id,
      name: customer.name,
      address: customer.address,
      areaName: lookups.areaNames.get(customer.areaId) ?? '',
      pets: customer.pets,
    },
    cleaner: personRef(visit.cleanerId, lookups),
    originalCleaner: personRef(visit.originalCleanerId, lookups),
  };
}

export function toCandidateView(candidate: Candidate): CandidateView {
  return {
    cleanerId: candidate.cleaner.id,
    cleanerName: candidate.cleaner.name,
    score: candidate.score,
    reasons: candidate.reasons,
  };
}

export function toRejectedView(rejected: RejectedCandidate): RejectedView {
  return {
    cleanerId: rejected.cleaner.id,
    cleanerName: rejected.cleaner.name,
    reasons: rejected.reasons,
  };
}