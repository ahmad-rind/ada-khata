import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../store';
import { Btn, Card, ExportSheet, IconWell, Screen, Title } from '../../components';
import { addDays, fmtRs, karachiToday, kharchaSummary, monthEnd, monthStart, movements, roznamcha, weekStart } from '../../domain';
import { kharchaReport, roznamchaReport } from '../../report';
import { exportReport } from '../../exports';

export default function Roznamcha() {
  const { theme, tr, data, lang, rtl } = useStore();
  const router = useRouter();
  const [date, setDate] = useState(karachiToday());
  const [exporting, setExporting] = useState<'roznamcha' | 'kharcha' | null>(null);
  const day = roznamcha(data.entries, data.expenses, date, date);
  const month = roznamcha(data.entries, data.expenses, monthStart(date), monthEnd(date));
  const ms = movements(data.trucks, data.entries, data.expenses, date, date);
  const today = karachiToday();
  const periods = [
    { label: tr('today'), s: kharchaSummary(data.expenses, today, today) },
    { label: tr('thisWeek'), s: kharchaSummary(data.expenses, weekStart(today), today) },
    { label: tr('thisMonth'), s: kharchaSummary(data.expenses, monthStart(today), today) },
  ];
  const rowDir = rtl ? 'row-reverse' as const : 'row' as const;
  return (
    <Screen>
      <View style={[styles.head, { flexDirection: rowDir }]}>
        <Title sub={`${tr('aaj')}, ${today}`}>{tr('roznamcha')}</Title>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('export')} onPress={() => setExporting('roznamcha')}
          style={[styles.iconBtn, { backgroundColor: theme.surface }]}>
          <Ionicons name="share-outline" size={20} color={theme.primary} />
        </Pressable>
      </View>
      <View style={[styles.dateRow, { flexDirection: rowDir }]}>
        <Pressable accessibilityLabel="Previous day" onPress={() => setDate(addDays(date, -1))} style={styles.navBtn}>
          <Ionicons name="chevron-back" size={24} color={theme.primary} />
        </Pressable>
        <Text style={{ color: theme.text, fontWeight: '800', fontSize: 16 }}>{date}</Text>
        <Pressable accessibilityLabel="Next day" disabled={date >= today}
          onPress={() => setDate(addDays(date, 1))} style={styles.navBtn}>
          <Ionicons name="chevron-forward" size={24} color={date >= today ? theme.text3 : theme.primary} />
        </Pressable>
        {date !== today ? <Pressable onPress={() => setDate(today)} style={{ minHeight: 48, justifyContent: 'center' }}>
          <Text style={{ color: theme.primary, fontWeight: '700' }}>{tr('aaj')}</Text></Pressable> : null}
      </View>

      <View style={{ flexDirection: rowDir, gap: 12 }}>
        <Card style={{ flex: 1, marginBottom: 0 }}>
          <IconWell icon="arrow-down-outline" tone="green" />
          <Text style={[styles.label, { color: theme.text2 }]}>{tr('cashAaya')}</Text>
          <Text style={{ color: theme.positive, fontSize: 22, fontWeight: '800' }}>{fmtRs(day.cashAaya)}</Text>
        </Card>
        <Card style={{ flex: 1, marginBottom: 0 }}>
          <IconWell icon="arrow-up-outline" tone="orange" />
          <Text style={[styles.label, { color: theme.text2 }]}>{tr('cashGaya')}</Text>
          <Text style={{ color: theme.negative, fontSize: 22, fontWeight: '800' }}>{fmtRs(day.cashGaya)}</Text>
        </Card>
      </View>
      <Card style={{ marginTop: 12 }}>
        <View style={[styles.line, { flexDirection: rowDir }]}>
          <Text style={{ color: theme.text2, fontWeight: '600' }}>{tr('net')} ({date})</Text>
          <Text style={{ color: day.net >= 0 ? theme.positive : theme.negative, fontWeight: '800', fontSize: 17 }}>{fmtRs(day.net)}</Text>
        </View>
        <View style={[styles.line, { flexDirection: rowDir, marginTop: 6 }]}>
          <Text style={{ color: theme.text2, fontWeight: '600' }}>{tr('monthNet')}</Text>
          <Text style={{ color: month.net >= 0 ? theme.positive : theme.negative, fontWeight: '800', fontSize: 17 }}>{fmtRs(month.net)}</Text>
        </View>
      </Card>

      <Text style={[styles.section, { color: theme.text }]}>
        {tr('aajEntries')} <Text style={{ color: theme.text2, fontSize: 13 }}>· {ms.length} {tr('entries')}</Text>
      </Text>
      {ms.length === 0 ? <Text style={{ color: theme.text2 }}>{tr('noRecords')}</Text> : null}
      {ms.map((m) => (
        <Pressable key={m.id} accessibilityRole="button" onPress={() => {
          if (m.expenseId) router.push({ pathname: '/kharcha-form', params: { expenseId: m.expenseId } });
          else if (m.truckId) router.push(`/hisab/${m.truckId}`);
        }}>
          <Card style={{ paddingVertical: 12 }}>
            <View style={[styles.line, { flexDirection: rowDir }]}>
              <IconWell icon={m.kind === 'liye' ? 'arrow-down-outline' : m.kind === 'diye' ? 'arrow-up-outline' : 'receipt-outline'}
                tone={m.kind === 'liye' ? 'green' : 'orange'} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontWeight: '700' }}>{m.title}</Text>
                <Text style={{ color: theme.text2, fontSize: 12 }}>{m.note}</Text>
              </View>
              <Text style={{ color: m.kind === 'liye' ? theme.positive : theme.negative, fontWeight: '800', fontSize: 16 }}>
                {m.kind === 'liye' ? '+' : '-'} {fmtRs(m.amount)}
              </Text>
            </View>
          </Card>
        </Pressable>
      ))}

      <Text style={[styles.section, { color: theme.text }]}>{tr('kharchaSummary')}</Text>
      <Card>
        {periods.map((p) => (
          <View key={p.label} style={[styles.line, { flexDirection: rowDir, paddingVertical: 4 }]}>
            <Text style={{ color: theme.text2, fontWeight: '600' }}>{p.label}</Text>
            <Text style={{ color: theme.text, fontWeight: '800' }}>{fmtRs(p.s.total)}</Text>
          </View>
        ))}
        {periods[2].s.byCategory.map((c) => (
          <View key={c.category} style={[styles.line, { flexDirection: rowDir, paddingVertical: 3 }]}>
            <Text style={{ color: theme.text2, fontSize: 13 }}>· {c.category}</Text>
            <Text style={{ color: theme.text2, fontSize: 13 }}>{fmtRs(c.total)}</Text>
          </View>
        ))}
        <View style={{ height: 10 }} />
        <Btn label={`${tr('export')} — ${tr('kharchaStatement')}`} kind="outline"
          onPress={() => setExporting('kharcha')} />
      </Card>

      <Btn label={tr('kharchaAdd')} icon="add-circle-outline" onPress={() => router.push('/kharcha-form')} />
      <ExportSheet visible={exporting !== null}
        title={exporting === 'kharcha' ? tr('kharchaStatement') : tr('roznamcha')}
        withPeriod onClose={() => setExporting(null)}
        onGenerate={async (c) => {
          const from = c.from ?? '1970-01-01'; const to = c.to ?? today;
          if (exporting === 'kharcha')
            await exportReport(lang, kharchaReport(lang, data.expenses, from, to), c.format, 'Kharcha');
          else
            await exportReport(lang, roznamchaReport(lang, data.trucks, data.entries, data.expenses, from, to), c.format, 'Roznamcha');
        }} />
    </Screen>
  );
}
const styles = StyleSheet.create({
  head: { justifyContent: 'space-between', alignItems: 'flex-start' },
  iconBtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  dateRow: { alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 12 },
  navBtn: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 13, fontWeight: '600', marginTop: 10 },
  line: { alignItems: 'center', gap: 12, justifyContent: 'space-between' },
  section: { fontSize: 17, fontWeight: '800', marginVertical: 14 },
});
