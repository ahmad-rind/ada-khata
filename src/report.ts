// Pure report builders shared by PDF/XLSX/CSV so totals always match the screens.
import type { Entry, Expense, Truck } from './domain';
import { balanceLabel, fmtAmount, kharchaSummary, ledgerRows, live, maskCnic, maskPhone, movements, truckBalance } from './domain';
import { t, type Lang } from './i18n';

export interface Report {
  title: string; subtitle: string; headers: string[];
  rows: (string | number)[][]; totals: [string, string][];
}
const balText = (lang: Lang, b: number) =>
  b === 0 ? t(lang, 'barabar') : `${fmtAmount(Math.abs(b))} ${t(lang, b > 0 ? 'lena' : 'dena')}`;

export function truckListReport(lang: Lang, trucks: Truck[], entries: Entry[], fullCnic: boolean): Report {
  const rows = live(trucks).sort((a, b) => a.name.localeCompare(b.name));
  let lena = 0, dena = 0;
  const out = rows.map((truck) => {
    const b = truckBalance(entries, truck.id);
    if (b > 0) lena += b; else dena += -b;
    return [truck.name, truck.gaariNumber, fullCnic ? truck.phone : maskPhone(truck.phone),
      fullCnic ? truck.cnic : maskCnic(truck.cnic),
      truck.status === 'ada' ? t(lang, 'adaPe') : t(lang, 'chaliGayi'),
      (truck.status === 'ada' ? truck.arrivedAt : truck.departedAt)?.slice(0, 10) ?? '',
      Math.abs(b), t(lang, balanceLabel(b) === 'barabar' ? 'barabar' : balanceLabel(b))];
  });
  return { title: t(lang, 'truckList'), subtitle: `${rows.length} ${t(lang, 'gaariyan')}`,
    headers: [t(lang, 'name'), t(lang, 'gaariNumber'), t(lang, 'phone'), t(lang, 'cnic'), t(lang, 'status'), t(lang, 'tareekh'), t(lang, 'baqaya'), ''],
    rows: out, totals: [[t(lang, 'lena'), fmtAmount(lena)], [t(lang, 'dena'), fmtAmount(dena)]] };
}

export function ledgerReport(lang: Lang, truck: Truck, entries: Entry[], from?: string, to?: string, fullCnic = false): Report {
  const { opening, rows, closing } = ledgerRows(entries, truck.id, from, to);
  let diye = 0, liye = 0;
  const out = rows.map(({ entry, running }) => {
    if (entry.direction === 'diye') diye += entry.amount; else liye += entry.amount;
    return [entry.date, entry.note, entry.direction === 'diye' ? entry.amount : '',
      entry.direction === 'liye' ? entry.amount : '', running];
  });
  return {
    title: t(lang, 'ledgerStatement'),
    subtitle: `${truck.name} · ${truck.gaariNumber} · ${fullCnic ? truck.phone : maskPhone(truck.phone)} · ${fullCnic ? truck.cnic : maskCnic(truck.cnic)}`,
    headers: [t(lang, 'tareekh'), t(lang, 'note'), t(lang, 'diye'), t(lang, 'liye'), t(lang, 'baqaya')],
    rows: out,
    totals: [[t(lang, 'opening'), fmtAmount(opening)], [t(lang, 'diye'), fmtAmount(diye)],
      [t(lang, 'liye'), fmtAmount(liye)], [t(lang, 'closing'), balText(lang, closing)]],
  };
}

export function kharchaReport(lang: Lang, expenses: Expense[], from: string, to: string): Report {
  const { total, byCategory, rows } = kharchaSummary(expenses, from, to);
  return { title: t(lang, 'kharchaStatement'), subtitle: `${from} — ${to}`,
    headers: [t(lang, 'tareekh'), t(lang, 'category'), t(lang, 'note'), t(lang, 'raqam')],
    rows: rows.map((r) => [r.date, r.category, r.note, r.amount]),
    totals: [...byCategory.map((c): [string, string] => [c.category, fmtAmount(c.total)]),
      [t(lang, 'total'), fmtAmount(total)]] };
}

export function roznamchaReport(lang: Lang, trucks: Truck[], entries: Entry[], expenses: Expense[], from: string, to: string): Report {
  const ms = movements(trucks, entries, expenses, from, to);
  let aaya = 0, gaya = 0, running = 0;
  const rows = ms.map((m) => {
    if (m.kind === 'liye') { aaya += m.amount; running += m.amount; } else { gaya += m.amount; running -= m.amount; }
    return [m.date, `${m.title}${m.note ? ' — ' + m.note : ''}`,
      m.kind === 'liye' ? m.amount : '', m.kind === 'liye' ? '' : m.amount, running];
  });
  return { title: t(lang, 'roznamcha'), subtitle: `${from} — ${to}`,
    headers: [t(lang, 'tareekh'), t(lang, 'note'), t(lang, 'cashAaya'), t(lang, 'cashGaya'), t(lang, 'net')],
    rows, totals: [[t(lang, 'cashAaya'), fmtAmount(aaya)], [t(lang, 'cashGaya'), fmtAmount(gaya)],
      [t(lang, 'net'), fmtAmount(aaya - gaya)]] };
}

export function baqayaReport(lang: Lang, trucks: Truck[], entries: Entry[]): Report {
  const rows = live(trucks).map((truck) => ({ truck, b: truckBalance(entries, truck.id) }))
    .filter((r) => r.b !== 0).sort((a, b) => Math.abs(b.b) - Math.abs(a.b));
  const lena = rows.filter((r) => r.b > 0).reduce((s, r) => s + r.b, 0);
  const dena = rows.filter((r) => r.b < 0).reduce((s, r) => s - r.b, 0);
  return { title: t(lang, 'baqayaList'), subtitle: `${rows.length} ${t(lang, 'gaariyan')}`,
    headers: [t(lang, 'name'), t(lang, 'gaariNumber'), t(lang, 'phone'), t(lang, 'baqaya'), ''],
    rows: rows.map(({ truck, b }) => [truck.name, truck.gaariNumber, maskPhone(truck.phone),
      Math.abs(b), t(lang, b > 0 ? 'lena' : 'dena')]),
    totals: [[t(lang, 'lena'), fmtAmount(lena)], [t(lang, 'dena'), fmtAmount(dena)]] };
}

export function toCsv(report: Report): string {
  const esc = (v: string | number) => {
    let s = String(v);
    if (/^[=+\-@]/.test(s)) s = "'" + s; // spreadsheet formula injection guard
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const lines = [[report.title], [report.subtitle], report.headers,
    ...(report.rows.length ? report.rows : [['No records']]),
    [], ...report.totals.map(([k, v]) => [k, v])];
  return '﻿' + lines.map((l) => l.map(esc).join(',')).join('\r\n');
}

export interface Backup {
  app: 'ada-khata'; version: 1; exportedAt: string;
  trucks: Truck[]; entries: Entry[]; expenses: Expense[];
}
export function makeBackup(trucks: Truck[], entries: Entry[], expenses: Expense[]): Backup {
  return { app: 'ada-khata', version: 1, exportedAt: new Date().toISOString(), trucks, entries, expenses };
}
export function parseBackup(json: string): Backup {
  const b = JSON.parse(json) as Backup;
  if (b.app !== 'ada-khata' || b.version !== 1 || !Array.isArray(b.trucks)
    || !Array.isArray(b.entries) || !Array.isArray(b.expenses)) throw new Error('invalid-backup');
  const okAmount = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n > 0;
  for (const t of b.trucks) if (!t.id || !t.name || !t.gaariNumber) throw new Error('invalid-backup');
  for (const e of b.entries) if (!e.id || !e.truckId || !okAmount(e.amount)
    || !['diye', 'liye'].includes(e.direction) || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)) throw new Error('invalid-backup');
  for (const x of b.expenses) if (!x.id || !okAmount(x.amount) || !x.category
    || !/^\d{4}-\d{2}-\d{2}$/.test(x.date)) throw new Error('invalid-backup');
  return b;
}
