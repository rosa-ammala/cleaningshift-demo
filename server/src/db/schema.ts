import { PETS, SKILLS } from '../domain/types.js';

// Allowed values come from the domain types so they are defined in one place.
const skillList = SKILLS.map((s) => `'${s}'`).join(', ');
const petList = PETS.map((p) => `'${p}'`).join(', ');

const IS_TIME = `GLOB '[0-2][0-9]:[0-5][0-9]'`;
const IS_DATE = `GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'`;

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS areas (
  id          INTEGER PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,
  postal_code TEXT NOT NULL
);

-- Each neighbouring pair is stored once (smaller id first); code treats it as symmetric.
CREATE TABLE IF NOT EXISTS area_neighbors (
  area_id     INTEGER NOT NULL REFERENCES areas(id) ON DELETE CASCADE,
  neighbor_id INTEGER NOT NULL REFERENCES areas(id) ON DELETE CASCADE,
  PRIMARY KEY (area_id, neighbor_id),
  CHECK (area_id < neighbor_id)
);

CREATE TABLE IF NOT EXISTS cleaners (
  id                INTEGER PRIMARY KEY,
  name              TEXT NOT NULL,
  home_area_id      INTEGER NOT NULL REFERENCES areas(id),
  work_start        TEXT NOT NULL CHECK (work_start ${IS_TIME}),
  work_end          TEXT NOT NULL CHECK (work_end ${IS_TIME}),
  max_daily_minutes INTEGER NOT NULL CHECK (max_daily_minutes > 0),
  CHECK (work_start < work_end)
);

CREATE TABLE IF NOT EXISTS cleaner_skills (
  cleaner_id INTEGER NOT NULL REFERENCES cleaners(id) ON DELETE CASCADE,
  skill      TEXT NOT NULL CHECK (skill IN (${skillList})),
  PRIMARY KEY (cleaner_id, skill)
);

CREATE TABLE IF NOT EXISTS cleaner_allergies (
  cleaner_id INTEGER NOT NULL REFERENCES cleaners(id) ON DELETE CASCADE,
  pet        TEXT NOT NULL CHECK (pet IN (${petList})),
  PRIMARY KEY (cleaner_id, pet)
);

CREATE TABLE IF NOT EXISTS customers (
  id      INTEGER PRIMARY KEY,
  name    TEXT NOT NULL,
  address TEXT NOT NULL,
  area_id INTEGER NOT NULL REFERENCES areas(id)
);

CREATE TABLE IF NOT EXISTS customer_pets (
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  pet         TEXT NOT NULL CHECK (pet IN (${petList})),
  PRIMARY KEY (customer_id, pet)
);

-- How many times a cleaner has visited a customer ("familiar cleaner").
CREATE TABLE IF NOT EXISTS customer_cleaner_history (
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  cleaner_id  INTEGER NOT NULL REFERENCES cleaners(id) ON DELETE CASCADE,
  past_visits INTEGER NOT NULL CHECK (past_visits > 0),
  PRIMARY KEY (customer_id, cleaner_id)
);

-- cleaner_id NULL = the visit has no cleaner and needs action.
CREATE TABLE IF NOT EXISTS visits (
  id                  INTEGER PRIMARY KEY,
  customer_id         INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  cleaner_id          INTEGER REFERENCES cleaners(id),
  original_cleaner_id INTEGER REFERENCES cleaners(id),
  date                TEXT NOT NULL CHECK (date ${IS_DATE}),
  start_time          TEXT NOT NULL CHECK (start_time ${IS_TIME}),
  end_time            TEXT NOT NULL CHECK (end_time ${IS_TIME}),
  rescheduled_from    TEXT CHECK (rescheduled_from IS NULL OR rescheduled_from ${IS_DATE}),
  CHECK (start_time < end_time)
);
CREATE INDEX IF NOT EXISTS idx_visits_date ON visits(date);
CREATE INDEX IF NOT EXISTS idx_visits_cleaner_date ON visits(cleaner_id, date);

CREATE TABLE IF NOT EXISTS visit_required_skills (
  visit_id INTEGER NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
  skill    TEXT NOT NULL CHECK (skill IN (${skillList})),
  PRIMARY KEY (visit_id, skill)
);

CREATE TABLE IF NOT EXISTS absences (
  id         INTEGER PRIMARY KEY,
  cleaner_id INTEGER NOT NULL REFERENCES cleaners(id) ON DELETE CASCADE,
  start_date TEXT NOT NULL CHECK (start_date ${IS_DATE}),
  end_date   TEXT NOT NULL CHECK (end_date ${IS_DATE}),
  reason     TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (start_date <= end_date)
);
CREATE INDEX IF NOT EXISTS idx_absences_cleaner ON absences(cleaner_id, start_date, end_date);

-- Demo settings, e.g. key 'demo_date'.
CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;