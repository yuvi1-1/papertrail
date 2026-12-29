import { readFileSync } from 'node:fs';
import Database from 'better-sqlite3';
import { ORDERS_FILE } from './config.js';
import { parseOrders } from './import.js';

/** Injection token, so tests can swap in an in-memory database. */
export const DATABASE = Symbol('DATABASE');
export type Db = Database.Database;

// The CHECKs are a last line of defence. The rules themselves live in server/rules.
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS orders (
    reference    TEXT PRIMARY KEY,
    customerName TEXT NOT NULL,
    email        TEXT NOT NULL,
    service      TEXT NOT NULL CHECK (service IN ('POLICE_CERT', 'APOSTILLE', 'FINGERPRINT')),
    receivedOn   TEXT NOT NULL,
    stage        TEXT NOT NULL CHECK (stage IN ('RECEIVED', 'DOCS_CHECKED', 'SUBMITTED', 'ISSUED', 'DELIVERED', 'ON_HOLD')),
    stageSince   TEXT NOT NULL,
    neededBy     TEXT,
    heldFrom     TEXT CHECK (heldFrom IN ('RECEIVED', 'DOCS_CHECKED', 'SUBMITTED', 'ISSUED')),
    holdReason   TEXT,
    CHECK ((stage = 'ON_HOLD') = (heldFrom IS NOT NULL))
  );

  CREATE TABLE IF NOT EXISTS history (
    id        INTEGER PRIMARY KEY,
    reference TEXT NOT NULL REFERENCES orders (reference),
    changedAt TEXT NOT NULL,
    changedBy TEXT NOT NULL,
    fromStage TEXT NOT NULL,
    toStage   TEXT NOT NULL,
    reason    TEXT
  );
`;

/** Opens the database and loads the sample orders the first time. */
export function openDatabase(file: string): Db {
  const db = new Database(file);
  db.exec(SCHEMA);
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM orders').get() as { count: number };
  if (count === 0) loadSampleOrders(db);
  return db;
}

function loadSampleOrders(db: Db) {
  const orders = parseOrders(JSON.parse(readFileSync(ORDERS_FILE, 'utf8')));
  const insert = db.prepare(`
    INSERT INTO orders VALUES (
      @reference, @customerName, @email, @service, @receivedOn,
      @stage, @stageSince, @neededBy, @heldFrom, @holdReason
    )`);
  // All or nothing, so a bad file never leaves half the orders behind.
  db.transaction(() => orders.forEach((order) => insert.run(order)))();
}
