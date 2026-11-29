// Fictional demo data. All names and addresses are made up.
import type { Pet, Skill, TimeOfDay } from '../domain/types.js';

export const AREAS = [
  { name: 'Kamppi', postalCode: '00100' },
  { name: 'Töölö', postalCode: '00250' },
  { name: 'Kallio', postalCode: '00530' },
  { name: 'Pasila', postalCode: '00520' },
  { name: 'Munkkiniemi', postalCode: '00330' },
  { name: 'Pitäjänmäki', postalCode: '00370' },
  { name: 'Herttoniemi', postalCode: '00800' },
] as const;

export type AreaName = (typeof AREAS)[number]['name'];

export const AREA_NEIGHBORS: [AreaName, AreaName][] = [
  ['Kamppi', 'Töölö'],
  ['Kamppi', 'Kallio'],
  ['Töölö', 'Pasila'],
  ['Töölö', 'Munkkiniemi'],
  ['Kallio', 'Pasila'],
  ['Kallio', 'Herttoniemi'],
  ['Pasila', 'Pitäjänmäki'],
  ['Munkkiniemi', 'Pitäjänmäki'],
];

export interface SeedCleaner {
  name: string;
  homeArea: AreaName;
  workStart: TimeOfDay;
  workEnd: TimeOfDay;
  maxDailyMinutes: number;
  skills: Skill[];
  allergies: Pet[];
}

export const CLEANERS = {
  aino: { name: 'Aino Laine', homeArea: 'Kallio', workStart: '08:00', workEnd: '16:00', maxDailyMinutes: 420, skills: ['windows'], allergies: [] },
  mikko: { name: 'Mikko Salo', homeArea: 'Töölö', workStart: '08:00', workEnd: '16:00', maxDailyMinutes: 420, skills: ['windows'], allergies: ['dog'] },
  leena: { name: 'Leena Korhonen', homeArea: 'Kallio', workStart: '08:00', workEnd: '16:00', maxDailyMinutes: 420, skills: ['deep_cleaning'], allergies: ['cat'] },
  jussi: { name: 'Jussi Nieminen', homeArea: 'Pasila', workStart: '08:00', workEnd: '16:00', maxDailyMinutes: 420, skills: [], allergies: [] },
  sari: { name: 'Sari Mäkelä', homeArea: 'Herttoniemi', workStart: '08:00', workEnd: '16:00', maxDailyMinutes: 420, skills: ['windows', 'deep_cleaning'], allergies: [] },
  pekka: { name: 'Pekka Heikkinen', homeArea: 'Munkkiniemi', workStart: '08:00', workEnd: '13:00', maxDailyMinutes: 300, skills: [], allergies: [] },
  elina: { name: 'Elina Koskinen', homeArea: 'Pitäjänmäki', workStart: '08:00', workEnd: '16:00', maxDailyMinutes: 420, skills: ['deep_cleaning'], allergies: ['cat'] },
  hanna: { name: 'Hanna Lindqvist', homeArea: 'Kamppi', workStart: '08:00', workEnd: '16:00', maxDailyMinutes: 420, skills: [], allergies: [] },
} satisfies Record<string, SeedCleaner>;

export type CleanerKey = keyof typeof CLEANERS;

export interface SeedCustomer {
  name: string;
  address: string;
  area: AreaName;
  pets: Pet[];
  history: Partial<Record<CleanerKey, number>>; /* Number of past visits per cleaner ("familiar cleaner"). */
}

export const CUSTOMERS = {
  lindholm: { name: 'Kaisa Lindholm', address: 'Fleminginkatu 12', area: 'Kallio', pets: ['cat'], history: { aino: 12, jussi: 3 } },
  rantanen: { name: 'Olli Rantanen', address: 'Lapinlahdenkatu 5', area: 'Kamppi', pets: ['dog'], history: { aino: 6 } },
  berg: { name: 'Maria Berg', address: 'Helsinginkatu 20', area: 'Kallio', pets: [], history: { aino: 8, leena: 2 } },
  aalto: { name: 'Timo Aalto', address: 'Runeberginkatu 30', area: 'Töölö', pets: [], history: { mikko: 10 } },
  kivela: { name: 'Anna Kivelä', address: 'Töölönkatu 14', area: 'Töölö', pets: ['cat'], history: { mikko: 5 } },
  hakala: { name: 'Juha Hakala', address: 'Huopalahdentie 9', area: 'Munkkiniemi', pets: [], history: { mikko: 4 } },
  saarinen: { name: 'Liisa Saarinen', address: 'Kaarlenkatu 3', area: 'Kallio', pets: ['dog'], history: { leena: 7 } },
  hiltunen: { name: 'Markku Hiltunen', address: 'Ratapihantie 18', area: 'Pasila', pets: [], history: { jussi: 9 } },
  ojala: { name: 'Satu Ojala', address: 'Porthaninkatu 6', area: 'Kallio', pets: ['dog'], history: { jussi: 2, aino: 1 } },
  lehtonen: { name: 'Riikka Lehtonen', address: 'Hiihtäjäntie 4', area: 'Herttoniemi', pets: ['cat'], history: { sari: 11 } },
  vaisanen: { name: 'Kari Väisänen', address: 'Kettutie 7', area: 'Herttoniemi', pets: [], history: { sari: 6 } },
  pelkonen: { name: 'Heidi Pelkonen', address: 'Munkkiniemen puistotie 11', area: 'Munkkiniemi', pets: ['dog'], history: { pekka: 8 } },
  salminen: { name: 'Tiina Salminen', address: 'Laajalahdentie 10', area: 'Munkkiniemi', pets: [], history: { pekka: 3 } },
  strom: { name: 'Erik Ström', address: 'Pitäjänmäentie 15', area: 'Pitäjänmäki', pets: [], history: { elina: 5 } },
  toivonen: { name: 'Jari Toivonen', address: 'Konalantie 6', area: 'Pitäjänmäki', pets: [], history: { elina: 2 } },
  nurmi: { name: 'Paula Nurmi', address: 'Ilmalankatu 3', area: 'Pasila', pets: [], history: { elina: 3 } },
  gron: { name: 'Jenni Grön', address: 'Fredrikinkatu 40', area: 'Kamppi', pets: [], history: { hanna: 4 } },
  rautio: { name: 'Ville Rautio', address: 'Mechelininkatu 22', area: 'Töölö', pets: ['dog'], history: { hanna: 2 } },
} satisfies Record<string, SeedCustomer>;

export type CustomerKey = keyof typeof CUSTOMERS;

export interface SeedVisit {
  day: number;  /* 0 = demo day, 1 = next weekday, 2 = the weekday after that, ... */
  cleaner: CleanerKey;
  customer: CustomerKey;
  start: TimeOfDay;
  end: TimeOfDay;
  skills?: Skill[];
}

export const VISITS: SeedVisit[] = [
  // --- Demo day ---
  // Aino: marking her absent creates the three demo scenarios.
  { day: 0, cleaner: 'aino', customer: 'lindholm', start: '08:00', end: '10:00' }, // A1: clear best substitute
  { day: 0, cleaner: 'aino', customer: 'rantanen', start: '10:30', end: '13:00', skills: ['windows'] }, // A2: nobody fits
  { day: 0, cleaner: 'aino', customer: 'berg', start: '13:30', end: '15:30' }, // A3: several candidates

  { day: 0, cleaner: 'mikko', customer: 'aalto', start: '08:00', end: '10:00', skills: ['windows'] },
  { day: 0, cleaner: 'mikko', customer: 'kivela', start: '10:30', end: '12:30' },
  { day: 0, cleaner: 'mikko', customer: 'hakala', start: '13:30', end: '15:30' },

  { day: 0, cleaner: 'leena', customer: 'saarinen', start: '08:30', end: '11:30', skills: ['deep_cleaning'] },

  { day: 0, cleaner: 'jussi', customer: 'hiltunen', start: '10:30', end: '12:30' },
  { day: 0, cleaner: 'jussi', customer: 'ojala', start: '13:30', end: '15:00' },

  { day: 0, cleaner: 'sari', customer: 'lehtonen', start: '08:00', end: '10:00' },
  { day: 0, cleaner: 'sari', customer: 'vaisanen', start: '10:30', end: '13:00', skills: ['windows'] },

  { day: 0, cleaner: 'pekka', customer: 'pelkonen', start: '09:00', end: '11:00' },
  { day: 0, cleaner: 'pekka', customer: 'salminen', start: '11:30', end: '13:00' },

  { day: 0, cleaner: 'elina', customer: 'strom', start: '08:00', end: '11:00', skills: ['deep_cleaning'] },
  { day: 0, cleaner: 'elina', customer: 'nurmi', start: '12:00', end: '14:00' },
  { day: 0, cleaner: 'elina', customer: 'toivonen', start: '14:30', end: '16:00' },

  { day: 0, cleaner: 'hanna', customer: 'gron', start: '11:00', end: '13:00' },
  { day: 0, cleaner: 'hanna', customer: 'rautio', start: '14:00', end: '16:00' },

  // --- Next weekday: Sari is busy at A2's time, Aino is free if her absence is one day only ---
  { day: 1, cleaner: 'aino', customer: 'ojala', start: '08:00', end: '10:00' },
  { day: 1, cleaner: 'mikko', customer: 'kivela', start: '10:00', end: '12:00' },
  { day: 1, cleaner: 'jussi', customer: 'hiltunen', start: '09:00', end: '11:00' },
  { day: 1, cleaner: 'sari', customer: 'lehtonen', start: '10:00', end: '12:00' },

  // --- Weekday after that: Sari is free at A2's time ---
  { day: 2, cleaner: 'sari', customer: 'vaisanen', start: '08:00', end: '09:30' },
  { day: 2, cleaner: 'hanna', customer: 'gron', start: '12:00', end: '14:00' },
  { day: 2, cleaner: 'leena', customer: 'berg', start: '09:00', end: '11:00' },
];