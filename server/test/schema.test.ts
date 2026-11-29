import { beforeEach, describe, expect, it } from 'vitest';
import { openDatabase, type Db } from '../src/db/connection.js';

describe('database schema', () => {
  let db: Db;

  beforeEach(() => {
    db = openDatabase();
  });

  it('creates all tables', () => {
    const rows = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
      )
      .all() as { name: string }[];

    expect(rows.map((r) => r.name)).toEqual([
      'absences',
      'area_neighbors',
      'areas',
      'cleaner_allergies',
      'cleaner_skills',
      'cleaners',
      'customer_cleaner_history',
      'customer_pets',
      'customers',
      'meta',
      'visit_required_skills',
      'visits',
    ]);
  });

  it('can be opened twice without errors (schema is idempotent)', () => {
    expect(() => db.exec("SELECT 1")).not.toThrow();
    expect(() => openDatabase()).not.toThrow();
  });

  it('enforces foreign keys', () => {
    expect(() =>
      db
        .prepare(
          "INSERT INTO visits (customer_id, date, start_time, end_time) VALUES (999, '2026-12-01', '08:00', '10:00')",
        )
        .run(),
    ).toThrow(/FOREIGN KEY/);
  });

  describe('with a customer', () => {
    beforeEach(() => {
      db.prepare("INSERT INTO areas (id, name, postal_code) VALUES (1, 'Kallio', '00530')").run();
      db.prepare("INSERT INTO customers (id, name, address, area_id) VALUES (1, 'Testi', 'Testikatu 1', 1)").run();
    });

    it('rejects a visit that ends before it starts', () => {
      expect(() =>
        db
          .prepare(
            "INSERT INTO visits (customer_id, date, start_time, end_time) VALUES (1, '2026-12-01', '12:00', '10:00')",
          )
          .run(),
      ).toThrow(/CHECK/);
    });

    it('rejects an unknown pet type', () => {
      expect(() =>
        db.prepare("INSERT INTO customer_pets (customer_id, pet) VALUES (1, 'hamster')").run(),
      ).toThrow(/CHECK/);
    });

    it('rejects a badly formatted time', () => {
      expect(() =>
        db
          .prepare(
            "INSERT INTO visits (customer_id, date, start_time, end_time) VALUES (1, '2026-12-01', '8:00', '10:00')",
          )
          .run(),
      ).toThrow(/CHECK/);
    });
  });
});