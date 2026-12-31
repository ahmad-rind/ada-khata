import {
  dashboard, duplicatePlate, fmtAmount, karachiToday, ledgerRows, maskCnic, maskPhone,
  roznamcha, searchTrucks, truckBalance, validCnic, validPhone, type Entry, type Expense, type Truck,
} from '../src/domain';

const truck = (id: string, over: Partial<Truck> = {}): Truck => ({
  id, scope: 'guest', name: id, gaariNumber: 'LES-1', phone: '0300-1234567', cnic: '35202-1234567-1',
  status: 'ada', note: '', arrivedAt: null, departedAt: null,
  createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z', deletedAt: null, ...over,
});
const entry = (truckId: string, direction: Entry['direction'], amount: number, date: string, over: Partial<Entry> = {}): Entry => ({
  id: Math.random().toString(36), scope: 'guest', truckId, direction, amount, note: '', date,
  isOpening: false, createdAt: date + 'T10:00:00Z', updatedAt: date + 'T10:00:00Z', deletedAt: null, ...over,
});
const expense = (amount: number, date: string): Expense => ({
  id: Math.random().toString(36), scope: 'guest', amount, category: 'Khana', note: '', date,
  createdAt: date + 'T12:00:00Z', updatedAt: date + 'T12:00:00Z', deletedAt: null,
});

test('balance sign convention: diye increases lena, liye reduces', () => {
  const es = [entry('a', 'diye', 10000, '2026-12-01'), entry('a', 'liye', 3000, '2026-12-02')];
  expect(truckBalance(es, 'a')).toBe(7000);
  expect(truckBalance([...es, entry('a', 'liye', 9000, '2026-12-03')], 'a')).toBe(-2000);
  expect(truckBalance([entry('a', 'diye', 5000, '2026-12-01'), entry('a', 'liye', 5000, '2026-12-01')], 'a')).toBe(0);
});

test('deleted entries excluded; backdated entry recalculates running balance', () => {
  const es = [
    entry('a', 'diye', 3000, '2026-12-03'),
    entry('a', 'diye', 10000, '2026-12-01'), // backdated
    entry('a', 'liye', 9999, '2026-12-02', { deletedAt: '2026-12-04T00:00:00Z' }),
  ];
  const { rows, closing } = ledgerRows(es, 'a');
  expect(rows.map((r) => r.running)).toEqual([10000, 13000]);
  expect(closing).toBe(13000);
});

test('ranged ledger opening balance', () => {
  const es = [entry('a', 'diye', 5000, '2026-11-15'), entry('a', 'liye', 2000, '2026-12-10')];
  const { opening, closing } = ledgerRows(es, 'a', '2026-12-01', '2026-12-31');
  expect(opening).toBe(5000);
  expect(closing).toBe(3000);
});

test('dashboard lena/dena aggregation', () => {
  const trucks = [truck('a'), truck('b', { status: 'left' })];
  const es = [entry('a', 'diye', 8000, '2026-12-31'), entry('b', 'liye', 2000, '2026-12-31')];
  const d = dashboard(trucks, es, [expense(500, '2026-12-31')], '2026-12-31');
  expect(d).toMatchObject({ atAda: 1, lena: 8000, dena: 2000, todayKharcha: 500, cashAaya: 2000, cashGaya: 8500 });
});

test('roznamcha: liye = aaya, diye + kharcha = gaya', () => {
  const es = [entry('a', 'liye', 1000, '2026-12-31'), entry('a', 'diye', 400, '2026-12-31')];
  expect(roznamcha(es, [expense(850, '2026-12-31')], '2026-12-31', '2026-12-31'))
    .toEqual({ cashAaya: 1000, cashGaya: 1250, net: -250 });
});

test('lakh grouping', () => {
  expect(fmtAmount(850)).toBe('850');
  expect(fmtAmount(12000)).toBe('12,000');
  expect(fmtAmount(125000)).toBe('1,25,000');
  expect(fmtAmount(12345678)).toBe('1,23,45,678');
  expect(fmtAmount(-5500)).toBe('-5,500');
});

test('validation and masking', () => {
  expect(validPhone('0300-1234567')).toBe(true);
  expect(validPhone('')).toBe(true); // optional
  expect(validPhone('12345')).toBe(false);
  expect(validCnic('35202-1234567-1')).toBe(true);
  expect(validCnic('35202-123')).toBe(false);
  expect(maskPhone('0300-1234567')).toBe('0300-***4567');
  expect(maskCnic('35202-1234567-1')).toBe('35202-*******-1');
});

test('search by name, plate, phone digits; duplicate plate warning', () => {
  const trucks = [truck('Muhammad Aslam', { gaariNumber: 'LES-4821' }), truck('Haji Ramzan', { gaariNumber: 'TKX-739', phone: '0321-7654321' })];
  expect(searchTrucks(trucks, 'aslam')).toHaveLength(1);
  expect(searchTrucks(trucks, 'les4821')).toHaveLength(1);
  expect(searchTrucks(trucks, '7654')).toHaveLength(1);
  expect(duplicatePlate(trucks, 'LES 4821')?.name).toBe('Muhammad Aslam');
  expect(duplicatePlate(trucks, 'LES-4821', trucks[0].id)).toBeUndefined();
});

test('karachi date is UTC+5', () => {
  expect(karachiToday(new Date('2026-12-31T20:00:00Z'))).toBe('2027-01-01');
  expect(karachiToday(new Date('2026-12-31T10:00:00Z'))).toBe('2026-12-31');
});
