import { baqayaReport, ledgerReport, makeBackup, parseBackup, toCsv, truckListReport } from '../src/report';
import type { Entry, Truck } from '../src/domain';

const truck: Truck = {
  id: 't1', scope: 'guest', name: 'Aslam, Muhammad', gaariNumber: 'LES-4821', phone: '0300-1234567',
  cnic: '35202-1234567-1', status: 'ada', note: '', arrivedAt: null, departedAt: null,
  createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z', deletedAt: null,
};
const entries: Entry[] = [
  { id: 'e1', scope: 'guest', truckId: 't1', direction: 'diye', amount: 13000, note: 'Diesel', date: '2026-12-29', isOpening: false, createdAt: '2026-12-29T10:00:00Z', updatedAt: '2026-12-29T10:00:00Z', deletedAt: null },
  { id: 'e2', scope: 'guest', truckId: 't1', direction: 'liye', amount: 1000, note: 'Jama', date: '2026-12-30', isOpening: false, createdAt: '2026-12-30T10:00:00Z', updatedAt: '2026-12-30T10:00:00Z', deletedAt: null },
];

test('ledger closing equals screen baqaya (12,000 Lena Hai)', () => {
  const r = ledgerReport('ru', truck, entries);
  expect(r.totals[r.totals.length - 1]).toEqual(['Closing Baqaya', '12,000 Lena Hai']);
  expect(r.subtitle).toContain('35202-*******-1'); // CNIC masked by default
});

test('truck list masks CNIC unless opted in', () => {
  expect(JSON.stringify(truckListReport('ru', [truck], entries, false))).not.toContain('35202-1234567-1');
  expect(JSON.stringify(truckListReport('ru', [truck], entries, true))).toContain('35202-1234567-1');
});

test('baqaya list excludes zero balances', () => {
  const settled = { ...truck, id: 't2', name: 'Settled' };
  const es = [...entries,
    { ...entries[0], id: 'e3', truckId: 't2', amount: 500 },
    { ...entries[1], id: 'e4', truckId: 't2', amount: 500 }];
  expect(baqayaReport('ru', [truck, settled], es).rows).toHaveLength(1);
});

test('CSV has BOM and escapes commas', () => {
  const csv = toCsv(truckListReport('en', [truck], entries, false));
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(csv).toContain('"Aslam, Muhammad"');
});

test('backup round-trip and validation', () => {
  const b = makeBackup([truck], entries, []);
  expect(parseBackup(JSON.stringify(b)).trucks).toHaveLength(1);
  expect(() => parseBackup('{"app":"other"}')).toThrow();
});
