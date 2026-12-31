// Supabase config is placeholder-only until the owner fills .env (see supabase/README.md).
// Missing config is a supported state: Guest mode works, Google sign-in explains setup.
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as WebBrowser from 'expo-web-browser';
import type { Entry, Expense, Truck } from './domain';
import { applyRemote, getMeta, outboxDone, outboxFail, outboxRows, setMeta } from './db';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const anon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const supabaseConfigured =
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) && anon.length > 20 && !anon.includes('YOUR_');

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient | null {
  if (!supabaseConfigured) return null;
  client ??= createClient(url, anon, {
    auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false, flowType: 'pkce' },
  });
  return client;
}

export async function signInWithGoogle(): Promise<{ email: string; userId: string }> {
  const sb = supabase();
  if (!sb) throw new Error('not-configured');
  const redirectTo = 'adakhata://auth/callback';
  const { data, error } = await sb.auth.signInWithOAuth({
    provider: 'google', options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error || !data.url) throw error ?? new Error('oauth-url-missing');
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') throw new Error('cancelled');
  const code = new URL(result.url).searchParams.get('code');
  if (!code) throw new Error('no-code');
  const { data: session, error: exErr } = await sb.auth.exchangeCodeForSession(code);
  if (exErr || !session.user) throw exErr ?? new Error('no-session');
  return { email: session.user.email ?? '', userId: session.user.id };
}

// Local camelCase <-> remote snake_case mapping. Remote tables: trucks, ledger_entries, expenses.
const REMOTE_TABLE: Record<string, string> = { trucks: 'trucks', entries: 'ledger_entries', expenses: 'expenses' };
function toRemote(entity: string, r: Truck & Entry & Expense, userId: string) {
  const base = { id: r.id, user_id: userId, created_at: r.createdAt, updated_at: r.updatedAt, deleted_at: r.deletedAt };
  if (entity === 'trucks') return { ...base, name: r.name, gaari_number: r.gaariNumber, phone: r.phone || null,
    cnic: r.cnic || null, status: r.status, note: r.note, arrived_at: r.arrivedAt, departed_at: r.departedAt };
  if (entity === 'entries') return { ...base, truck_id: r.truckId, direction: r.direction, amount: r.amount,
    note: r.note, date: r.date, is_opening: r.isOpening };
  return { ...base, amount: r.amount, category: r.category, note: r.note, date: r.date };
}
function fromRemote(entity: string, r: Record<string, unknown>, scope: string): Truck | Entry | Expense {
  const base = { id: r.id as string, scope, createdAt: r.created_at as string,
    updatedAt: r.updated_at as string, deletedAt: (r.deleted_at as string) ?? null };
  if (entity === 'trucks') return { ...base, name: r.name as string, gaariNumber: r.gaari_number as string,
    phone: (r.phone as string) ?? '', cnic: (r.cnic as string) ?? '', status: r.status as Truck['status'],
    note: (r.note as string) ?? '', arrivedAt: (r.arrived_at as string) ?? null, departedAt: (r.departed_at as string) ?? null };
  if (entity === 'entries') return { ...base, truckId: r.truck_id as string, direction: r.direction as Entry['direction'],
    amount: r.amount as number, note: (r.note as string) ?? '', date: r.date as string, isOpening: !!r.is_opening };
  return { ...base, amount: r.amount as number, category: r.category as Expense['category'],
    note: (r.note as string) ?? '', date: r.date as string };
}

// Push outbox in order, then pull with a composite (updated_at, id) cursor so tied
// timestamps are never skipped. Server trigger stamps updated_at, so conflict rule is
// "last accepted by server wins" — deterministic regardless of device clock skew.
export async function syncNow(userId: string): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  let pushError: Error | null = null;
  for (const row of outboxRows(userId)) {
    const payload = JSON.parse(row.payload);
    const { error } = await sb.from(REMOTE_TABLE[row.entity]).upsert(toRemote(row.entity, payload, userId) as never);
    if (error) { outboxFail(row.id, error.message); pushError = error; continue; }
    outboxDone(row.id);
  }
  const pendingIds = new Set(outboxRows(userId).map((r) => r.recordId));
  for (const entity of ['trucks', 'entries', 'expenses']) {
    const cursorKey = `cursor:${userId}:${entity}`;
    let cursor = getMeta(cursorKey) ?? '1970-01-01T00:00:00.000Z|';
    for (;;) {
      const [ts, lastId] = cursor.split('|');
      const { data, error } = await sb.from(REMOTE_TABLE[entity]).select('*')
        .or(`updated_at.gt.${ts},and(updated_at.eq.${ts},id.gt.${lastId || '00000000-0000-0000-0000-000000000000'})`)
        .order('updated_at').order('id').limit(500);
      if (error) throw error;
      if (!data?.length) break;
      for (const r of data) if (!pendingIds.has(r.id as string)) applyRemote(entity, fromRemote(entity, r, userId));
      const last = data[data.length - 1];
      cursor = `${last.updated_at}|${last.id}`;
      setMeta(cursorKey, cursor);
      if (data.length < 500) break;
    }
  }
  if (pushError) throw pushError;
}
export const backoffMs = (attempts: number) => Math.min(60_000, 1000 * 2 ** Math.min(attempts, 6));
