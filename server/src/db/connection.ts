import Database from 'better-sqlite3';
import { SCHEMA_SQL } from './schema.js';

export type Db = Database.Database;

/**
 * Opens a SQLite database and makes sure the schema exists.
 * Defaults to an in-memory database, which is what the tests use.
 */
export function openDatabase(filename = ':memory:'): Db {
  const db = new Database(filename);
  // SQLite does not enforce foreign keys unless this is turned on for each connection.
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA_SQL);
  return db;
}