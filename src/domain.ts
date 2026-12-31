// Pure domain logic: no React Native, no storage. Shared by UI, exports and tests.
export type TruckStatus = 'ada' | 'left';
export type Direction = 'diye' | 'liye';
export const CATEGORIES = ['Khana', 'Diesel', 'Mazdoor', 'Repair', 'Chai Pani', 'Bijli', 'Other'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Truck {
  id: string; scope: string; name: string; gaariNumber: string;
  phone: string; cnic: string; status: TruckStatus; note: string;
  arrivedAt: string | null; departedAt: string | null;
  createdAt: string; updatedAt: string; deletedAt: string | null;
}
export interface Entry {
  id: string; scope: string; truckId: string; direction: Direction;
  amount: number; note: string; date: string; isOpening: boolean;
  createdAt: string; updatedAt: string; deletedAt: string | null;
}
export interface Expense {
  id: string; scope: string; amount: number; category: Category;
  note: string; date: string;
  createdAt: string; updatedAt: string; deletedAt: string | null;
}

export const live = <T extends { deletedAt: string | null }>(rows: T[]) => rows.filter((r) => !r.deletedAt);

// Balance = Diye - Liye. Positive = Lena Hai, negative = Dena Hai, 0 = Hisab Barabar.
export function truckBalance(entries: Entry[], truckId: string): number {
  return live(entries).filter((e) => e.truckId === truckId)
    .reduce((s, e) => s + (e.direction === 'diye' ? e.amount : -e.amount), 0);
}
export function balanceLabel(b: number): 'lena' | 'dena' | 'barabar' {
  return b > 0 ? 'lena' : b < 0 ? 'dena' : 'barabar';
}
export interface LedgerRow { entry: Entry; running: number }
export function ledgerRows(entries: Entry[], truckId: string, from?: string, to?: string): { opening: number; rows: LedgerRow[]; closing: number } {
  const sorted = live(entries).filter((e) => e.truckId === truckId)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  let opening = 0; const rows: LedgerRow[] = []; let running = 0;
  for (const e of sorted) {
    const delta = e.direction === 'diye' ? e.amount : -e.amount;
    if (from && e.date < from) { opening += delta; running += delta; continue; }
    if (to && e.date > to) continue;
    running += delta; rows.push({ entry: e, running });
  }
  return { opening, rows, closing: running };
}
export function dashboard(trucks: Truck[], entries: Entry[], expenses: Expense[], today: string) {
  const t = live(trucks);
  let lena = 0, dena = 0;
  for (const truck of t) { const b = truckBalance(entries, truck.id); if (b > 0) lena += b; else dena += -b; }
  const day = roznamcha(entries, expenses, today, today);
  return {
    atAda: t.filter((x) => x.status === 'ada').length,
    totalTrucks: t.length, lena, dena,
    todayKharcha: live(expenses).filter((e) => e.date === today).reduce((s, e) => s + e.amount, 0),
    cashAaya: day.cashAaya, cashGaya: day.cashGaya,
  };
}
export interface Movement { id: string; date: string; createdAt: string; kind: 'liye' | 'diye' | 'kharcha'; title: string; note: string; amount: number; truckId?: string; expenseId?: string; entryId?: string }
export function movements(trucks: Truck[], entries: Entry[], expenses: Expense[], from: string, to: string): Movement[] {
  const name = new Map(live(trucks).map((t) => [t.id, t.name]));
  const out: Movement[] = [];
  for (const e of live(entries)) if (e.date >= from && e.date <= to)
    out.push({ id: e.id, date: e.date, createdAt: e.createdAt, kind: e.direction, title: name.get(e.truckId) ?? 'Gaari', note: e.note, amount: e.amount, truckId: e.truckId, entryId: e.id });
  for (const x of live(expenses)) if (x.date >= from && x.date <= to)
    out.push({ id: x.id, date: x.date, createdAt: x.createdAt, kind: 'kharcha', title: x.category, note: x.note, amount: x.amount, expenseId: x.id });
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}
export function roznamcha(entries: Entry[], expenses: Expense[], from: string, to: string) {
  let cashAaya = 0, cashGaya = 0;
  for (const e of live(entries)) if (e.date >= from && e.date <= to) { if (e.direction === 'liye') cashAaya += e.amount; else cashGaya += e.amount; }
  for (const x of live(expenses)) if (x.date >= from && x.date <= to) cashGaya += x.amount;
  return { cashAaya, cashGaya, net: cashAaya - cashGaya };
}
export function kharchaSummary(expenses: Expense[], from: string, to: string) {
  const rows = live(expenses).filter((e) => e.date >= from && e.date <= to);
  const byCategory = CATEGORIES.map((c) => ({ category: c, total: rows.filter((r) => r.category === c).reduce((s, r) => s + r.amount, 0) })).filter((r) => r.total > 0);
  return { total: rows.reduce((s, r) => s + r.amount, 0), byCategory, rows: rows.sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)) };
}

// Pakistan lakh grouping: 125000 -> 1,25,000
export function fmtAmount(n: number): string {
  const neg = n < 0; const s = String(Math.abs(Math.trunc(n)));
  if (s.length <= 3) return (neg ? '-' : '') + s;
  const last3 = s.slice(-3); let rest = s.slice(0, -3); const parts: string[] = [];
  while (rest.length > 2) { parts.unshift(rest.slice(-2)); rest = rest.slice(0, -2); }
  if (rest) parts.unshift(rest);
  return (neg ? '-' : '') + [...parts, last3].join(',');
}
export const fmtRs = (n: number) => `Rs ${fmtAmount(n)}`;

export const digits = (s: string) => s.replace(/\D/g, '');
export const normPlate = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
export function validPhone(s: string): boolean { const d = digits(s); return d === '' || /^03\d{9}$/.test(d) || /^923\d{9}$/.test(d); }
export function validCnic(s: string): boolean { const d = digits(s); return d === '' || d.length === 13; }
export function formatCnic(s: string): string { const d = digits(s); return d.length === 13 ? `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}` : s; }
export function maskPhone(s: string): string { const d = digits(s); return d.length >= 7 ? `${d.slice(0, 4)}-***${d.slice(-4)}` : s ? '***' : ''; }
export function maskCnic(s: string): string { const d = digits(s); return d.length === 13 ? `${d.slice(0, 5)}-*******-${d.slice(12)}` : s ? '*****-*******-*' : ''; }
export function searchTrucks(trucks: Truck[], q: string): Truck[] {
  const needle = q.trim().toLowerCase(); const nd = digits(q); const np = normPlate(q);
  if (!needle) return trucks;
  return trucks.filter((t) => t.name.toLowerCase().includes(needle)
    || (np.length >= 2 && normPlate(t.gaariNumber).includes(np))
    || (nd.length >= 3 && digits(t.phone).includes(nd)));
}
export function duplicatePlate(trucks: Truck[], plate: string, excludeId?: string): Truck | undefined {
  const np = normPlate(plate);
  return live(trucks).find((t) => t.id !== excludeId && normPlate(t.gaariNumber) === np && np !== '');
}

// Asia/Karachi business date (UTC+5, no DST).
export function karachiToday(now = new Date()): string {
  return new Date(now.getTime() + 5 * 3600_000).toISOString().slice(0, 10);
}
export function addDays(date: string, days: number): string {
  const d = new Date(date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export const monthStart = (date: string) => date.slice(0, 8) + '01';
export function monthEnd(date: string): string {
  const [y, m] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}
export function weekStart(date: string): string { // Monday
  const dow = new Date(date + 'T00:00:00Z').getUTCDay();
  return addDays(date, -((dow + 6) % 7));
}
export function isValidDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
export function validAmount(s: string): number | null {
  if (!/^\d+$/.test(s.trim())) return null;
  const d = digits(s); if (!d) return null;
  const n = Number(d); return Number.isSafeInteger(n) && n > 0 ? n : null;
}
