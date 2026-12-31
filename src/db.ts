// Local SQLite = source of truth. Guest scope never syncs; user scope writes an
// outbox row in the same transaction as every mutation.
import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import type { Entry, Expense, Truck } from './domain';
import { addDays, karachiToday } from './domain';

export const GUEST_SCOPE = 'guest';
const db = SQLite.openDatabaseSync('adakhata.db');

db.execSync(`
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS trucks (
  id TEXT NOT NULL, scope TEXT NOT NULL, name TEXT NOT NULL, gaari_number TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '', cnic TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'ada',
  note TEXT NOT NULL DEFAULT '', arrived_at TEXT, departed_at TEXT,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT, PRIMARY KEY (scope, id));
CREATE TABLE IF NOT EXISTS entries (
  id TEXT NOT NULL, scope TEXT NOT NULL, truck_id TEXT NOT NULL, direction TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0), note TEXT NOT NULL DEFAULT '', date TEXT NOT NULL,
  is_opening INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT, PRIMARY KEY (scope, id));
CREATE TABLE IF NOT EXISTS expenses (
  id TEXT NOT NULL, scope TEXT NOT NULL, amount INTEGER NOT NULL CHECK (amount > 0),
  category TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', date TEXT NOT NULL,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT, PRIMARY KEY (scope, id));
CREATE TABLE IF NOT EXISTS outbox (
  id TEXT PRIMARY KEY, scope TEXT NOT NULL, entity TEXT NOT NULL, record_id TEXT NOT NULL,
  payload TEXT NOT NULL, created_at TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, last_error TEXT);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_trucks_scope ON trucks(scope, deleted_at);
CREATE INDEX IF NOT EXISTS idx_entries_scope ON entries(scope, truck_id, date);
CREATE INDEX IF NOT EXISTS idx_expenses_scope ON expenses(scope, date);
CREATE INDEX IF NOT EXISTS idx_outbox_scope ON outbox(scope, created_at);
`);

// Migrate databases created before the composite (scope,id) primary key.
for (const table of ['trucks', 'entries', 'expenses']) {
  const row = db.getFirstSync<{ sql: string }>(
    "SELECT sql FROM sqlite_master WHERE type='table' AND name=?", [table]);
  if (row && !row.sql.includes('PRIMARY KEY (scope, id)')) {
    const cols = db.getAllSync<{ name: string }>(`PRAGMA table_info(${table})`).map((c) => c.name).join(',');
    db.execSync(`ALTER TABLE ${table} RENAME TO ${table}_old;`);
    db.execSync(row.sql.replace(`CREATE TABLE ${table}`, `CREATE TABLE ${table}`)
      .replace('id TEXT PRIMARY KEY', 'id TEXT NOT NULL')
      .replace(/deleted_at TEXT\)/, 'deleted_at TEXT, PRIMARY KEY (scope, id))'));
    db.execSync(`INSERT OR IGNORE INTO ${table}(${cols}) SELECT ${cols} FROM ${table}_old;
                 DROP TABLE ${table}_old;`);
  }
}
db.execSync(`CREATE INDEX IF NOT EXISTS idx_trucks_scope ON trucks(scope, deleted_at);
CREATE INDEX IF NOT EXISTS idx_entries_scope ON entries(scope, truck_id, date);
CREATE INDEX IF NOT EXISTS idx_expenses_scope ON expenses(scope, date);`);
export const uuid = () => Crypto.randomUUID();
export const nowIso = () => new Date().toISOString();
export function getMeta(key: string): string | null {
  const r = db.getFirstSync<{ value: string }>('SELECT value FROM meta WHERE key = ?', [key]);
  return r?.value ?? null;
}
export const setMeta = (key: string, value: string) =>
  db.runSync('INSERT INTO meta(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [key, value]);

type Row = Record<string, unknown>;
const toTruck = (r: Row): Truck => ({
  id: r.id as string, scope: r.scope as string, name: r.name as string, gaariNumber: r.gaari_number as string,
  phone: r.phone as string, cnic: r.cnic as string, status: r.status as Truck['status'], note: r.note as string,
  arrivedAt: (r.arrived_at as string) ?? null, departedAt: (r.departed_at as string) ?? null,
  createdAt: r.created_at as string, updatedAt: r.updated_at as string, deletedAt: (r.deleted_at as string) ?? null,
});
const toEntry = (r: Row): Entry => ({
  id: r.id as string, scope: r.scope as string, truckId: r.truck_id as string,
  direction: r.direction as Entry['direction'], amount: r.amount as number, note: r.note as string,
  date: r.date as string, isOpening: (r.is_opening as number) === 1,
  createdAt: r.created_at as string, updatedAt: r.updated_at as string, deletedAt: (r.deleted_at as string) ?? null,
});
const toExpense = (r: Row): Expense => ({
  id: r.id as string, scope: r.scope as string, amount: r.amount as number,
  category: r.category as Expense['category'], note: r.note as string, date: r.date as string,
  createdAt: r.created_at as string, updatedAt: r.updated_at as string, deletedAt: (r.deleted_at as string) ?? null,
});

export interface Snapshot { trucks: Truck[]; entries: Entry[]; expenses: Expense[]; pending: number }
export function loadSnapshot(scope: string): Snapshot {
  return {
    trucks: db.getAllSync<Row>('SELECT * FROM trucks WHERE scope = ?', [scope]).map(toTruck),
    entries: db.getAllSync<Row>('SELECT * FROM entries WHERE scope = ?', [scope]).map(toEntry),
    expenses: db.getAllSync<Row>('SELECT * FROM expenses WHERE scope = ?', [scope]).map(toExpense),
    pending: db.getFirstSync<{ c: number }>('SELECT COUNT(*) c FROM outbox WHERE scope = ?', [scope])?.c ?? 0,
  };
}

function enqueue(scope: string, entity: string, recordId: string, payload: unknown) {
  if (scope === GUEST_SCOPE) return; // guest rows must never sync
  db.runSync('INSERT INTO outbox(id,scope,entity,record_id,payload,created_at) VALUES(?,?,?,?,?,?)',
    [uuid(), scope, entity, recordId, JSON.stringify(payload), nowIso()]);
}

export function upsertTruck(t: Truck) {
  db.withTransactionSync(() => {
    db.runSync(`INSERT INTO trucks VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(scope, id) DO UPDATE SET name=excluded.name, gaari_number=excluded.gaari_number,
      phone=excluded.phone, cnic=excluded.cnic, status=excluded.status, note=excluded.note,
      arrived_at=excluded.arrived_at, departed_at=excluded.departed_at,
      updated_at=excluded.updated_at, deleted_at=excluded.deleted_at`,
      [t.id, t.scope, t.name, t.gaariNumber, t.phone, t.cnic, t.status, t.note,
       t.arrivedAt, t.departedAt, t.createdAt, t.updatedAt, t.deletedAt]);
    enqueue(t.scope, 'trucks', t.id, t);
  });
}
export function upsertEntry(e: Entry) {
  db.withTransactionSync(() => {
    db.runSync(`INSERT INTO entries VALUES(?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(scope, id) DO UPDATE SET truck_id=excluded.truck_id, direction=excluded.direction,
      amount=excluded.amount, note=excluded.note, date=excluded.date, is_opening=excluded.is_opening,
      updated_at=excluded.updated_at, deleted_at=excluded.deleted_at`,
      [e.id, e.scope, e.truckId, e.direction, e.amount, e.note, e.date, e.isOpening ? 1 : 0,
       e.createdAt, e.updatedAt, e.deletedAt]);
    enqueue(e.scope, 'entries', e.id, e);
  });
}
export function upsertExpense(x: Expense) {
  db.withTransactionSync(() => {
    db.runSync(`INSERT INTO expenses VALUES(?,?,?,?,?,?,?,?,?)
      ON CONFLICT(scope, id) DO UPDATE SET amount=excluded.amount, category=excluded.category,
      note=excluded.note, date=excluded.date, updated_at=excluded.updated_at, deleted_at=excluded.deleted_at`,
      [x.id, x.scope, x.amount, x.category, x.note, x.date, x.createdAt, x.updatedAt, x.deletedAt]);
    enqueue(x.scope, 'expenses', x.id, x);
  });
}
// Remote apply: no outbox row (it came from the server).
export function applyRemote(entity: string, record: Truck | Entry | Expense) {
  const scope = record.scope;
  db.withTransactionSync(() => {
    if (entity === 'trucks') { const t = record as Truck;
      db.runSync(`INSERT INTO trucks VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(scope, id) DO UPDATE SET
        name=excluded.name, gaari_number=excluded.gaari_number, phone=excluded.phone, cnic=excluded.cnic,
        status=excluded.status, note=excluded.note, arrived_at=excluded.arrived_at,
        departed_at=excluded.departed_at, updated_at=excluded.updated_at, deleted_at=excluded.deleted_at`,
        [t.id, scope, t.name, t.gaariNumber, t.phone, t.cnic, t.status, t.note, t.arrivedAt, t.departedAt, t.createdAt, t.updatedAt, t.deletedAt]);
    } else if (entity === 'entries') { const e = record as Entry;
      db.runSync(`INSERT INTO entries VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(scope, id) DO UPDATE SET
        truck_id=excluded.truck_id, direction=excluded.direction, amount=excluded.amount, note=excluded.note,
        date=excluded.date, is_opening=excluded.is_opening, updated_at=excluded.updated_at, deleted_at=excluded.deleted_at`,
        [e.id, scope, e.truckId, e.direction, e.amount, e.note, e.date, e.isOpening ? 1 : 0, e.createdAt, e.updatedAt, e.deletedAt]);
    } else { const x = record as Expense;
      db.runSync(`INSERT INTO expenses VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(scope, id) DO UPDATE SET
        amount=excluded.amount, category=excluded.category, note=excluded.note, date=excluded.date,
        updated_at=excluded.updated_at, deleted_at=excluded.deleted_at`,
        [x.id, scope, x.amount, x.category, x.note, x.date, x.createdAt, x.updatedAt, x.deletedAt]);
    }
  });
}

export interface OutboxRow { id: string; entity: string; recordId: string; payload: string; attempts: number }
export const outboxRows = (scope: string): OutboxRow[] =>
  db.getAllSync<Row>('SELECT * FROM outbox WHERE scope = ? ORDER BY rowid', [scope])
    .map((r) => ({ id: r.id as string, entity: r.entity as string, recordId: r.record_id as string, payload: r.payload as string, attempts: r.attempts as number }));
export const outboxDone = (id: string) => db.runSync('DELETE FROM outbox WHERE id = ?', [id]);
export const outboxFail = (id: string, err: string) =>
  db.runSync('UPDATE outbox SET attempts = attempts + 1, last_error = ? WHERE id = ?', [err.slice(0, 300), id]);

export function wipeScope(scope: string) {
  db.withTransactionSync(() => {
    for (const table of ['trucks', 'entries', 'expenses', 'outbox'])
      db.runSync(`DELETE FROM ${table} WHERE scope = ?`, [scope]);
  });
}

// Fictional sample data so every screen can be evaluated in Guest mode immediately.
export function seedGuest(force = false) {
  if (!force && getMeta('guest_seeded')) return;
  if (force) wipeScope(GUEST_SCOPE);
  const today = karachiToday(); const now = nowIso();
  const mk = (name: string, num: string, phone: string, status: Truck['status'], daysAgo: number): Truck => ({
    id: uuid(), scope: GUEST_SCOPE, name, gaariNumber: num, phone, cnic: '35202-1234567-1',
    status, note: '', arrivedAt: addDays(today, -daysAgo) + 'T08:00:00.000Z',
    departedAt: status === 'left' ? addDays(today, -1) + 'T18:00:00.000Z' : null,
    createdAt: now, updatedAt: now, deletedAt: null,
  });
  const aslam = mk('Muhammad Aslam', 'LES-4821', '0300-1234567', 'ada', 4);
  const ramzan = mk('Haji Ramzan', 'TKX-739', '0321-7654321', 'ada', 2);
  const shahid = mk('Shahid Khan', 'LWN-2210', '0333-1112233', 'left', 9);
  const ditta = mk('Allah Ditta', 'LES-9054', '0300-1234567', 'ada', 1); // same phone, second gaari
  const entries: Entry[] = [];
  const add = (truck: Truck, direction: Entry['direction'], amount: number, note: string, daysAgo: number, opening = false) =>
    entries.push({ id: uuid(), scope: GUEST_SCOPE, truckId: truck.id, direction, amount, note,
      date: addDays(today, -daysAgo), isOpening: opening, createdAt: now, updatedAt: now, deletedAt: null });
  add(aslam, 'diye', 3000, 'Ada fee', 3); add(aslam, 'diye', 10000, 'Diesel udhar', 2); add(aslam, 'liye', 1000, 'Jama', 0);
  add(ramzan, 'diye', 20000, 'Opening balance', 6, true); add(ramzan, 'liye', 25500, 'Jama', 1);
  add(shahid, 'diye', 5000, 'Ada fee', 8); add(shahid, 'liye', 5000, 'Hisab clear', 1);
  add(ditta, 'diye', 8250, 'Repair udhar', 1);
  const expenses: Expense[] = ([
    [850, 'Khana', 'Dopahar ka khana', 0], [2000, 'Mazdoor', 'Loading mazdoor', 0],
    [400, 'Chai Pani', 'Mehman chai', 0], [1500, 'Diesel', 'Generator diesel', 1],
    [1200, 'Bijli', 'Ada bijli bill', 3],
  ] as const).map(([amount, category, note, daysAgo]) => ({
    id: uuid(), scope: GUEST_SCOPE, amount, category, note, date: addDays(today, -daysAgo),
    createdAt: now, updatedAt: now, deletedAt: null,
  }));
  for (const t of [aslam, ramzan, shahid, ditta]) upsertTruck(t);
  for (const e of entries) upsertEntry(e);
  for (const x of expenses) upsertExpense(x);
  setMeta('guest_seeded', '1');
}
