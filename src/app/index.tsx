import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store';
import { Btn } from '../components';
import { signInWithGoogle, supabaseConfigured } from '../supabase';

export default function Entry() {
  const { theme, tr, enterGuest, enterUser } = useStore();
  const [busy, setBusy] = useState(false);
  const google = async () => {
    if (!supabaseConfigured) { Alert.alert('Ada Khata', tr('configureSupabase')); return; }
    setBusy(true);
    try {
      const { userId, email } = await signInWithGoogle();
      enterUser(userId, email);
    } catch { Alert.alert('Ada Khata', tr('error')); } finally { setBusy(false); }
  };
  return (
    <View style={[styles.wrap, { backgroundColor: theme.bg }]}>
      <View style={[styles.logo, { backgroundColor: theme.primary }]}>
        <Ionicons name="car-outline" size={44} color="#fff" />
      </View>
      <Text style={{ color: theme.text, fontSize: 32, fontWeight: '800', marginTop: 18 }}>{tr('appName')}</Text>
      <Text style={{ color: theme.text2, textAlign: 'center', marginVertical: 10 }}>{tr('tagline')}</Text>
      <View style={{ width: '100%', marginTop: 26, gap: 12 }}>
        <Btn label={tr('guest')} icon="person-outline" onPress={enterGuest} />
        <Btn label={tr('signInGoogle')} kind="outline" icon="logo-google" disabled={busy} onPress={google} />
      </View>
      {!supabaseConfigured
        ? <Text style={[styles.note, { color: theme.warning }]}>{tr('configureSupabase')}</Text> : null}
      <Text style={[styles.note, { color: theme.text2 }]}>{tr('privacy')}</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  logo: { width: 92, height: 92, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  note: { textAlign: 'center', fontSize: 12, marginTop: 18, lineHeight: 18 },
});
