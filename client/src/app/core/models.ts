// Types of the REST API responses. Mirrors server/src/services/views.ts.

export type Skill = 'windows' | 'deep_cleaning';
export type Pet = 'cat' | 'dog';

export const SKILL_LABELS: Record<Skill, string> = {
  windows: 'ikkunanpesu',
  deep_cleaning: 'suursiivous',
};

export const PET_LABELS: Record<Pet, string> = {
  cat: 'kissa',
  dog: 'koira',
};

export interface DemoInfo {
  demoDate: string;
}

export interface PersonRef {
  id: number;
  name: string;
}

export interface VisitView {
  id: number;
  date: string;
  startTime: string;
  endTime: string;
  requiredSkills: Skill[];
  rescheduledFrom: string | null;
  customer: { id: number; name: string; address: string; areaName: string; pets: Pet[] };
  cleaner: PersonRef | null;
  originalCleaner: PersonRef | null;
}

export interface CleanerDayView {
  id: number;
  name: string;
  homeArea: string;
  workStart: string;
  workEnd: string;
  skills: Skill[];
  allergies: Pet[];
  absence: { reason: string; startDate: string; endDate: string } | null;
  visits: VisitView[];
}

export interface DayView {
  date: string;
  cleaners: CleanerDayView[];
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

export interface SuggestionsResult {
  visit: VisitView;
  candidates: CandidateView[];
  rejected: RejectedView[];
}

export interface RescheduleOption {
  date: string;
  bestCandidate: CandidateView | null;
}

export interface RescheduleOptionsResult {
  visit: VisitView;
  options: RescheduleOption[];
}

export interface ChangeResult {
  visit: VisitView;
  /* Draft message to the customer. */
  notification: string;
}

export interface AbsenceInput {
  cleanerId: number;
  startDate: string;
  endDate?: string;
  reason?: string;
}

export interface AbsenceResult {
  absenceId: number;
  unassignedVisitIds: number[];
}