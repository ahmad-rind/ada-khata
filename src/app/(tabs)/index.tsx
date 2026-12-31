import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../store';
import { Card, IconWell, Screen, SyncBadge } from '../../components';
import { dashboard, fmtRs, karachiToday } from '../../domain';
import { radius, shadow } from '../../theme';

export default function Home() {
  const { theme, tr, data, rtl, isGuest } = useStore();
  const router = useRouter();
  const d = dashboard(data.trucks, data.entries, data.expenses, karachiToday());
  const row = rtl ? 'row-reverse' as const : 'row' as const;
  const quick = [
    { label: tr('gaariAdd'), icon: 'car-outline' as const, tone: 'green' as const, go: () => router.push('/truck-form') },
    { label: tr('kharchaAdd'), icon: 'wallet-outline' as const, tone: 'orange' as const, go: () => router.push('/kharcha-form') },
    { label: tr('hisabDekho'), icon: 'stats-chart-outline' as const, tone: 'green' as const, go: () => router.push('/(tabs)/gaariyan') },
  ];
  return (
    <Screen>
      <View style={[styles.head, { flexDirection: row }]}>
        <View>
          <Text style={{ color: theme.text, fontSize: 22, fontWeight: '800' }}>Ada Khata</Text>
          <Text style={{ color: theme.text2, fontSize: 13 }}>{tr('greeting')}{isGuest ? ` · ${tr('sampleData')}` : ''}</Text>
        </View>
        <SyncBadge />
      </View>

      <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/gaariyan')}
        style={[styles.hero, shadow, { backgroundColor: theme.hero }]}>
        <Text style={{ color: '#D9EBE0', fontWeight: '600' }}>{tr('atAda')}</Text>
        <View style={[styles.heroRow, { flexDirection: row }]}>
          <Text style={{ color: '#fff', fontSize: 52, fontWeight: '800' }}>{d.atAda}</Text>
          <Ionicons name="car-outline" size={72} color="rgba(255,255,255,0.35)" />
        </View>
        <Text style={{ color: '#D9EBE0' }}>{d.atAda} {tr('totalAtAda')}</Text>
        <View style={styles.pill}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>{tr('sabDekho')} ›</Text></View>
      </Pressable>

      <View style={{ flexDirection: row, gap: 12 }}>
        <Pressable style={{ flex: 1 }} onPress={() => router.push('/(tabs)/gaariyan')}>
          <Card style={{ marginBottom: 0 }}>
            <IconWell icon="arrow-down-outline" tone="green" />
            <Text style={[styles.metricLabel, { color: theme.text2 }]}>{tr('lena')}</Text>
            <Text style={{ color: theme.positive, fontSize: 24, fontWeight: '800' }}>{fmtRs(d.lena)}</Text>
          </Card>
        </Pressable>
        <Pressable style={{ flex: 1 }} onPress={() => router.push('/(tabs)/gaariyan')}>
          <Card style={{ marginBottom: 0 }}>
            <IconWell icon="arrow-up-outline" tone="orange" />
            <Text style={[styles.metricLabel, { color: theme.text2 }]}>{tr('dena')}</Text>
            <Text style={{ color: theme.negative, fontSize: 24, fontWeight: '800' }}>{fmtRs(d.dena)}</Text>
          </Card>
        </Pressable>
      </View>

      <Pressable onPress={() => router.push('/(tabs)/roznamcha')}>
        <Card style={{ marginTop: 12 }}>
          <View style={[styles.line, { flexDirection: row }]}>
            <IconWell icon="receipt-outline" tone="orange" />
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.text2, fontSize: 13 }}>{tr('todayKharcha')}</Text>
              <Text style={{ color: theme.text, fontSize: 20, fontWeight: '800' }}>{fmtRs(d.todayKharcha)}</Text>
            </View>
            <View>
              <Text style={{ color: theme.positive, fontWeight: '700' }}>{tr('cashAaya')} {fmtRs(d.cashAaya)}</Text>
              <Text style={{ color: theme.negative, fontWeight: '700' }}>{tr('cashGaya')} {fmtRs(d.cashGaya)}</Text>
            </View>
          </View>
        </Card>
      </Pressable>

      <Text style={[styles.section, { color: theme.text, textAlign: rtl ? 'right' : 'left' }]}>{tr('jaldi')}</Text>
      <View style={{ flexDirection: row, gap: 12 }}>
        {quick.map((q) => (
          <Pressable key={q.label} accessibilityRole="button" accessibilityLabel={q.label} onPress={q.go} style={{ flex: 1 }}>
            <Card style={{ marginBottom: 0, alignItems: 'center', paddingVertical: 18 }}>
              <IconWell icon={q.icon} tone={q.tone} />
              <Text style={{ color: theme.text, fontWeight: '700', fontSize: 12, marginTop: 8, textAlign: 'center' }}>{q.label}</Text>
            </Card>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
const styles = StyleSheet.create({
  head: { justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  hero: { borderRadius: radius.hero, padding: 20, marginBottom: 12 },
  heroRow: { justifyContent: 'space-between', alignItems: 'center' },
  pill: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, marginTop: 10 },
  metricLabel: { fontSize: 13, fontWeight: '600', marginTop: 10 },
  line: { alignItems: 'center', gap: 12 },
  section: { fontSize: 17, fontWeight: '800', marginVertical: 14 },
});
