import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { GUEST_SCOPE, loadSnapshot, seedGuest, type Snapshot } from './db';
import { t, type Key, type Lang } from './i18n';
import { dark, light, type Theme } from './theme';
import { supabase, supabaseConfigured, syncNow } from './supabase';

export type ThemePref = 'system' | 'light' | 'dark';
export type SyncState = 'guest' | 'offline' | 'syncing' | 'synced' | 'error';
interface Settings { lang: Lang; themePref: ThemePref; biometric: boolean; autoLockMin: number }
interface Ctx {
  ready: boolean; scope: string | null; email: string; isGuest: boolean;
  data: Snapshot; refresh: () => void;
  lang: Lang; rtl: boolean; tr: (k: Key) => string; theme: Theme;
  settings: Settings; updateSettings: (p: Partial<Settings>) => void;
  syncState: SyncState; runSync: () => Promise<void>;
  enterGuest: () => void; enterUser: (userId: string, email: string) => void; signOut: () => Promise<void>;
  hasPin: boolean; locked: boolean; setLocked: (v: boolean) => void;
  savePin: (pin: string | null) => Promise<void>; verifyPin: (pin: string) => Promise<boolean>;
}
const StoreCtx = createContext<Ctx | null>(null);
export const useStore = () => {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('store missing');
  return c;
};
const empty: Snapshot = { trucks: [], entries: [], expenses: [], pending: 0 };

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const [ready, setReady] = useState(false);
  const [scope, setScope] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [data, setData] = useState<Snapshot>(empty);
  const [settings, setSettings] = useState<Settings>({ lang: 'ru', themePref: 'system', biometric: false, autoLockMin: 5 });
  const [syncState, setSyncState] = useState<SyncState>('guest');
  const [hasPin, setHasPin] = useState(false);
  const [locked, setLocked] = useState(false);
  const backgroundAt = useRef<number | null>(null);
  const syncInFlight = useRef<Promise<void> | null>(null);
  const scopeRef = useRef<string | null>(null);
  useEffect(() => { scopeRef.current = scope; }, [scope]);

  const refresh = useCallback(() => {
    if (scopeRef.current) setData(loadSnapshot(scopeRef.current));
  }, []);

  const runSync = useCallback(async () => {
    if (syncInFlight.current) return syncInFlight.current;
    const run = (async () => {
    const s = scopeRef.current;
    if (!s || s === GUEST_SCOPE) { setSyncState('guest'); return; }
    const net = await NetInfo.fetch();
    if (!net.isConnected) { setSyncState('offline'); refresh(); return; }
    setSyncState('syncing');
    try { await syncNow(s); setSyncState('synced'); }
    catch { setSyncState('error'); }
    refresh();
    })();
    syncInFlight.current = run;
    try { await run; } finally { syncInFlight.current = null; }
  }, [refresh]);

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem('settings');
      if (raw) setSettings((p) => ({ ...p, ...JSON.parse(raw) }));
      const pin = await SecureStore.getItemAsync('pin_hash');
      setHasPin(!!pin); if (pin) setLocked(true);
      const sb = supabase();
      let sessionScope: string | null = null;
      if (sb) {
        const { data: { session } } = await sb.auth.getSession();
        if (session?.user) { sessionScope = session.user.id; setScope(session.user.id); setEmail(session.user.email ?? ''); }
      }
      if (!sessionScope) {
        const last = await AsyncStorage.getItem('last_scope');
        if (last === GUEST_SCOPE) { seedGuest(); setScope(GUEST_SCOPE); }
      }
      setReady(true);
    })();
  }, []);

  // Loading the SQLite snapshot into state when the account scope changes is
  // exactly an external-system sync; the setState is intentional.
  useEffect(() => { if (scope) { refresh(); void runSync(); } }, [scope, refresh, runSync]);

  useEffect(() => NetInfo.addEventListener((s) => { if (s.isConnected) void runSync(); }), [runSync]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') backgroundAt.current = Date.now();
      if (state === 'active') {
        void runSync();
        if (hasPin && settings.autoLockMin > 0 && backgroundAt.current
          && Date.now() - backgroundAt.current > settings.autoLockMin * 60_000) setLocked(true);
      }
    });
    return () => sub.remove();
  }, [hasPin, settings.autoLockMin, runSync]);

  const updateSettings = useCallback((p: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...p };
      void AsyncStorage.setItem('settings', JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo<Ctx>(() => ({
    ready, scope, email, isGuest: scope === GUEST_SCOPE, data, refresh,
    lang: settings.lang, rtl: settings.lang === 'ur',
    tr: (k) => t(settings.lang, k),
    theme: settings.themePref === 'system' ? (scheme === 'dark' ? dark : light)
      : settings.themePref === 'dark' ? dark : light,
    settings, updateSettings, syncState, runSync,
    enterGuest: () => { seedGuest(); void AsyncStorage.setItem('last_scope', GUEST_SCOPE); setScope(GUEST_SCOPE); },
    enterUser: (userId, em) => { setEmail(em); setScope(userId); },
    signOut: async () => {
      // Guest data is untouched; user-scope local data stays scoped to that user id
      // and is never shown to another account. Pending outbox is preserved.
      await supabase()?.auth.signOut();
      await AsyncStorage.removeItem('last_scope');
      setScope(null); setEmail(''); setData(empty);
    },
    hasPin, locked, setLocked,
    savePin: async (pin) => {
      if (!pin) { await SecureStore.deleteItemAsync('pin_hash'); await SecureStore.deleteItemAsync('pin_salt'); setHasPin(false); return; }
      const salt = Crypto.randomUUID();
      const hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, salt + pin);
      await SecureStore.setItemAsync('pin_salt', salt);
      await SecureStore.setItemAsync('pin_hash', hash);
      setHasPin(true);
    },
    verifyPin: async (pin) => {
      const [salt, hash] = await Promise.all([
        SecureStore.getItemAsync('pin_salt'), SecureStore.getItemAsync('pin_hash')]);
      if (!salt || !hash) return false;
      return (await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, salt + pin)) === hash;
    },
  }), [ready, scope, email, data, refresh, settings, scheme, updateSettings, syncState, runSync, hasPin, locked]);

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}
export { supabaseConfigured };
