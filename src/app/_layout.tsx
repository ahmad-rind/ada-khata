import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as LocalAuthentication from 'expo-local-authentication';
import { StoreProvider, useStore } from '../store';
import { Btn } from '../components';

function LockScreen() {
  const { theme, tr, verifyPin, setLocked, settings } = useStore();
  const [pin, setPin] = useState('');
  const [err, setErr] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [cooldown, setCooldown] = useState(false);
  const tryBiometric = async () => {
    if (!settings.biometric) return;
    const has = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (has && enrolled) {
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: tr('unlock') });
      if (r.success) setLocked(false);
    }
  };
  // Prompt once when the lock screen mounts; re-running would re-prompt on every render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void tryBiometric(); }, []);
  return (
    <View style={[styles.lock, { backgroundColor: theme.bg }]}>
      <Text style={{ color: theme.primary, fontSize: 28, fontWeight: '800' }}>Ada Khata</Text>
      <Text style={{ color: theme.text2, marginVertical: 10 }}>{tr('locked')}</Text>
      <TextInput value={pin} onChangeText={(v) => { setPin(v.replace(/\D/g, '').slice(0, 4)); setErr(false); }}
        keyboardType="numeric" secureTextEntry maxLength={4} accessibilityLabel={tr('enterPin')}
        placeholder="••••" placeholderTextColor={theme.text3}
        style={[styles.pin, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }]} />
      {err ? <Text style={{ color: theme.danger, marginBottom: 10 }}>{tr('wrongPin')}</Text> : null}
      <View style={{ width: '100%' }}>
        <Btn label={tr('unlock')} disabled={pin.length !== 4 || cooldown}
          onPress={async () => {
            if (await verifyPin(pin)) setLocked(false);
            else {
              setErr(true); setPin('');
              const n = attempts + 1; setAttempts(n);
              if (n >= 5) { setCooldown(true); setAttempts(0); setTimeout(() => setCooldown(false), 30_000); }
            }
          }} />
      </View>
      {settings.biometric ? (
        <Pressable onPress={tryBiometric} style={{ marginTop: 16, minHeight: 48, justifyContent: 'center' }}>
          <Text style={{ color: theme.primary, fontWeight: '700' }}>{tr('fingerprint')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Root() {
  const { ready, scope, locked, theme } = useStore();
  const segments = useSegments();
  const router = useRouter();
  useEffect(() => {
    if (!ready) return;
    const atEntry = (segments as string[]).length === 0;
    if (!scope && !atEntry) router.replace('/');
    if (scope && atEntry) router.replace('/(tabs)');
  }, [ready, scope, segments, router]);
  if (!ready) return <View style={{ flex: 1, backgroundColor: theme.bg }} />;
  if (locked) return <LockScreen />;
  return (
    <>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }} />
    </>
  );
}

export default function Layout() {
  return <StoreProvider><Root /></StoreProvider>;
}
const styles = StyleSheet.create({
  lock: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  pin: { width: 180, minHeight: 60, borderRadius: 14, borderWidth: 1, textAlign: 'center', fontSize: 28, letterSpacing: 8, marginBottom: 14 },
});
