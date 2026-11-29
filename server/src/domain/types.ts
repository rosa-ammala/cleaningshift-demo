// Domain types shared by the database layer, scoring logic and API.

/* Date in ISO format: 'YYYY-MM-DD'. */
export type IsoDate = string;
/* Time of day in 24h format: 'HH:MM'. */
export type TimeOfDay = string;

export const SKILLS = ['windows', 'deep_cleaning'] as const;
export type Skill = (typeof SKILLS)[number];

export const PETS = ['cat', 'dog'] as const;
export type Pet = (typeof PETS)[number];

/* Finnish labels for the UI and for human-readable scoring reasons. */
export const SKILL_LABELS: Record<Skill, string> = {
  windows: 'ikkunanpesu',
  deep_cleaning: 'suursiivous',
};

export const PET_LABELS: Record<Pet, string> = {
  cat: 'kissa',
  dog: 'koira',
};

export interface Area {
  id: number;
  name: string;
  postalCode: string;
}

export interface Cleaner {
  id: number;
  name: string;
  homeAreaId: number;
  workStart: TimeOfDay;
  workEnd: TimeOfDay;
  maxDailyMinutes: number;
  skills: Skill[];
  allergies: Pet[];
}

export interface Customer {
  id: number;
  name: string;
  address: string;
  areaId: number;
  pets: Pet[];
}

export interface Visit {
  id: number;
  customerId: number;
  cleanerId: number | null;  /* null = the visit has no cleaner and needs action. */
  originalCleanerId: number | null;  /* The cleaner originally assigned before an absence, if any. */
  date: IsoDate;
  startTime: TimeOfDay;
  endTime: TimeOfDay;
  requiredSkills: Skill[];
  rescheduledFrom: IsoDate | null;  /* Original date if the visit was moved to another day. */
}

export interface Absence {
  id: number;
  cleanerId: number;
  startDate: IsoDate;
  endDate: IsoDate;
  reason: string;
}