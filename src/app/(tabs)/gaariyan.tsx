import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../store';
import { BalanceText, ExportSheet, IconWell, Title } from '../../components';
import { live, searchTrucks, truckBalance } from '../../domain';
import { truckListReport } from '../../report';
import { exportReport } from '../../exports';
import { radius, shadow } from '../../theme';

// One simple list of ALL trucks. No Ada Pe Hai / Chali Gayi tabs or status filter.
export default function Gaariyan() {
  const { theme, tr, data, lang, rtl } = useStore();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'name' | 'baqaya'>('name');
  const [exporting, setExporting] = useState(false);
  const rows = useMemo(() => {
    const found = searchTrucks(live(data.trucks), q);
    return found.sort((a, b) => sort === 'name'
      ? a.name.localeCompare(b.name)
      : Math.abs(truckBalance(data.entries, b.id)) - Math.abs(truckBalance(data.entries, a.id)));
  }, [data, q, sort]);
  const rowDir = rtl ? 'row-reverse' as const : 'row' as const;
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, padding: 16 }}>
      <View style={[styles.head, { flexDirection: rowDir }]}>
        <Title sub={tr('sabGaariyan')}>{tr('gaariyan')}</Title>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('export')} onPress={() => setExporting(true)}
          style={[styles.iconBtn, { backgroundColor: theme.surface }]}>
          <Ionicons name="share-outline" size={20} color={theme.primary} />
        </Pressable>
      </View>
      <View style={[styles.search, { backgroundColor: theme.surface, flexDirection: rowDir }]}>
        <Ionicons name="search-outline" size={19} color={theme.text2} />
        <TextInput value={q} onChangeText={setQ} placeholder={tr('search')} placeholderTextColor={theme.text3}
          accessibilityLabel={tr('search')} style={{ flex: 1, color: theme.text, fontSize: 15, minHeight: 48 }} />
        {q ? <Pressable onPress={() => setQ('')} accessibilityLabel="Clear search">
          <Ionicons name="close-circle" size={20} color={theme.text2} /></Pressable> : null}
      </View>
      <Pressable accessibilityRole="button" onPress={() => setSort(sort === 'name' ? 'baqaya' : 'name')}
        style={{ alignSelf: rtl ? 'flex-start' : 'flex-end', minHeight: 40, justifyContent: 'center' }}>
        <Text style={{ color: theme.primary, fontWeight: '700', fontSize: 13 }}>
          {sort === 'name' ? tr('sortName') : tr('sortBaqaya')} ⇅
        </Text>
      </Pressable>
      <FlatList data={rows} keyExtractor={(t) => t.id}
        ListEmptyComponent={<Text style={{ color: theme.text2, textAlign: 'center', marginTop: 40 }}>
          {q ? tr('noResults') : tr('noTrucks')}</Text>}
        renderItem={({ item }) => (
          <Pressable accessibilityRole="button" onPress={() => router.push(`/hisab/${item.id}`)}
            style={[styles.rowCard, shadow, { backgroundColor: theme.surface, flexDirection: rowDir }]}>
            <IconWell icon="car-outline" />
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.text, fontWeight: '700', fontSize: 16 }}>{item.name}</Text>
              <Text style={{ color: theme.text2, fontSize: 12 }}>
                {item.gaariNumber} · {item.status === 'ada' ? tr('adaPe') : tr('chaliGayi')}
              </Text>
            </View>
            <BalanceText balance={truckBalance(data.entries, item.id)} />
          </Pressable>
        )} />
      <Pressable accessibilityRole="button" accessibilityLabel={tr('gaariAdd')}
        onPress={() => router.push('/truck-form')}
        style={[styles.fab, shadow, { backgroundColor: theme.primary }]}>
        <Ionicons name="add" size={30} color="#fff" />
      </Pressable>
      <ExportSheet visible={exporting} title={tr('truckList')} withCnic onClose={() => setExporting(false)}
        onGenerate={async (c) => {
          await exportReport(lang, truckListReport(lang, rows, data.entries, c.fullCnic), c.format, 'TruckList');
        }} />
    </View>
  );
}
const styles = StyleSheet.create({
  head: { justifyContent: 'space-between', alignItems: 'flex-start' },
  iconBtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  search: { alignItems: 'center', gap: 8, borderRadius: radius.field, paddingHorizontal: 14 },
  rowCard: { alignItems: 'center', gap: 12, borderRadius: radius.card, padding: 14, marginBottom: 10 },
  fab: { position: 'absolute', right: 20, bottom: 24, width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
});
