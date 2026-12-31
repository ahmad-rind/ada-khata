import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import { useStore } from '../../store';
import { Btn, Card, Confirm, ExportSheet, IconWell, Screen } from '../../components';
import { balanceLabel, fmtAmount, fmtRs, ledgerRows, maskCnic, maskPhone } from '../../domain';
import { nowIso, upsertEntry, upsertTruck } from '../../db';
import { ledgerReport } from '../../report';
import { exportReport } from '../../exports';
import { radius, shadow } from '../../theme';

export default function Hisab() {
  const { theme, tr, data, lang, refresh, hasPin, verifyPin, settings } = useStore();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const truck = data.trucks.find((t) => t.id === id && !t.deletedAt);
  const [revealed, setRevealed] = useState(false);
  const [pinAsk, setPinAsk] = useState(false);
  const [pin, setPin] = useState('');
  const [exporting, setExporting] = useState(false);
  const [deleteTruck, setDeleteTruck] = useState(false);
  const [deleteEntryId, setDeleteEntryId] = useState<string | null>(null);
  if (!truck) return (
    <Screen>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()}
        style={{ minHeight: 48, justifyContent: 'center' }}>
        <Ionicons name="arrow-back" size={24} color={theme.text} />
      </Pressable>
      <Text style={{ color: theme.text2 }}>{tr('noRecords')}</Text>
    </Screen>
  );

  const { rows, closing } = ledgerRows(data.entries, truck.id);
  const kind = balanceLabel(closing);
  const reveal = async () => {
    if (revealed) { setRevealed(false); return; }
    if (!hasPin) { setRevealed(true); return; }
    if (settings.biometric) {
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: tr('unlock') });
      if (r.success) { setRevealed(true); return; }
    }
    setPinAsk(true);
  };
  const toggleStatus = () => {
    const now = nowIso();
    const next = truck.status === 'ada' ? 'left' : 'ada';
    upsertTruck({ ...truck, status: next, updatedAt: now,
      arrivedAt: next === 'ada' ? now : truck.arrivedAt,
      departedAt: next === 'left' ? now : null });
    refresh();
  };
  return (
    <Screen>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()}
        style={{ minHeight: 48, justifyContent: 'center' }}>
        <Ionicons name="arrow-back" size={24} color={theme.text} />
      </Pressable>
      <Text style={{ color: theme.text, fontSize: 24, fontWeight: '800' }}>{truck.name}</Text>
      <Text style={{ color: theme.text2, marginBottom: 14 }}>
        {truck.gaariNumber} · {truck.status === 'ada' ? tr('adaPe') : tr('chaliGayi')}
        {truck.arrivedAt ? ` · ${tr('arrived')} ${truck.arrivedAt.slice(0, 10)}` : ''}
        {truck.departedAt ? ` · ${tr('departed')} ${truck.departedAt.slice(0, 10)}` : ''}
      </Text>

      <Card>
        <View style={styles.line}>
          <IconWell icon="person-outline" />
          <View style={{ flex: 1 }}>
            <Text style={{ color: theme.text2, fontSize: 12 }}>{tr('phone')}</Text>
            <Text style={{ color: theme.text, fontWeight: '700' }}>{revealed ? truck.phone : maskPhone(truck.phone)}</Text>
            <Text style={{ color: theme.text2, fontSize: 12, marginTop: 6 }}>{tr('cnic')}</Text>
            <Text style={{ color: theme.text, fontWeight: '700' }}>{revealed ? truck.cnic : maskCnic(truck.cnic)}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('reveal')} onPress={reveal}
            style={{ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={revealed ? 'eye-off-outline' : 'eye-outline'} size={22} color={theme.primary} />
          </Pressable>
        </View>
      </Card>

      <View style={[styles.hero, shadow, { backgroundColor: theme.hero }]}>
        <Text style={{ color: '#D9EBE0', fontWeight: '600' }}>
          {tr('baqaya')} — {tr(kind === 'barabar' ? 'barabar' : kind)}
        </Text>
        <View style={styles.line}>
          <Text style={{ color: '#fff', fontSize: 38, fontWeight: '800', flex: 1 }}>
            {kind === 'barabar' ? tr('barabar') : fmtRs(Math.abs(closing))}
          </Text>
          <Ionicons name="car-outline" size={56} color="rgba(255,255,255,0.35)" />
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
        <View style={{ flex: 1 }}>
          <Btn label={tr('diye')} kind="orange" icon="arrow-down-outline"
            onPress={() => router.push({ pathname: '/entry-form', params: { truckId: truck.id, direction: 'diye' } })} />
        </View>
        <View style={{ flex: 1 }}>
          <Btn label={tr('liye')} icon="arrow-up-outline"
            onPress={() => router.push({ pathname: '/entry-form', params: { truckId: truck.id, direction: 'liye' } })} />
        </View>
      </View>

      <Text style={{ color: theme.text, fontSize: 17, fontWeight: '800', marginBottom: 10 }}>{tr('hisabTareekh')}</Text>
      {rows.length === 0 ? <Text style={{ color: theme.text2 }}>{tr('noRecords')}</Text> : null}
      {[...rows].reverse().map(({ entry, running }) => (
        <Pressable key={entry.id} accessibilityRole="button"
          onPress={() => router.push({ pathname: '/entry-form', params: { truckId: truck.id, entryId: entry.id } })}
          onLongPress={() => setDeleteEntryId(entry.id)}>
          <Card style={{ paddingVertical: 12 }}>
            <View style={styles.line}>
              <IconWell icon={entry.direction === 'diye' ? 'arrow-down-outline' : 'arrow-up-outline'}
                tone={entry.direction === 'diye' ? 'orange' : 'green'} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontWeight: '700' }}>{entry.note || tr(entry.direction)}</Text>
                <Text style={{ color: theme.text2, fontSize: 12 }}>
                  {entry.date} · {tr('baqaya')} {fmtAmount(running)}
                </Text>
              </View>
              <Text style={{ color: entry.direction === 'diye' ? theme.negative : theme.positive, fontWeight: '800', fontSize: 16 }}>
                {entry.direction === 'diye' ? '+' : '-'} {fmtRs(entry.amount)}
              </Text>
            </View>
          </Card>
        </Pressable>
      ))}

      <View style={{ gap: 10, marginTop: 8 }}>
        <Btn label={tr('pdfStatement')} kind="outline" icon="document-outline" onPress={() => setExporting(true)} />
        <Btn label={tr('editGaari')} kind="quiet"
          onPress={() => router.push({ pathname: '/truck-form', params: { id: truck.id } })} />
        <Btn label={truck.status === 'ada' ? tr('chaliGayi') : tr('adaPe')} kind="quiet" onPress={toggleStatus} />
        <Btn label={tr('deleteGaari')} kind="danger" onPress={() => setDeleteTruck(true)} />
      </View>

      <ExportSheet visible={exporting} title={tr('ledgerStatement')} withPeriod withCnic
        onClose={() => setExporting(false)}
        onGenerate={async (c) => {
          await exportReport(lang, ledgerReport(lang, truck, data.entries, c.from, c.to, c.fullCnic),
            c.format, `Ledger_${truck.gaariNumber.replace(/[^A-Za-z0-9]/g, '')}`);
        }} />
      <Confirm visible={deleteTruck} title={tr('deleteGaari')} body={tr('deleteTruckWarn')}
        confirmLabel={tr('delete')} onCancel={() => setDeleteTruck(false)}
        onConfirm={() => {
          upsertTruck({ ...truck, deletedAt: nowIso(), updatedAt: nowIso() });
          refresh(); router.back();
        }} />
      <Confirm visible={!!deleteEntryId} title={tr('deleteEntry')} confirmLabel={tr('delete')}
        onCancel={() => setDeleteEntryId(null)}
        onConfirm={() => {
          const e = data.entries.find((x) => x.id === deleteEntryId);
          if (e) upsertEntry({ ...e, deletedAt: nowIso(), updatedAt: nowIso() });
          setDeleteEntryId(null); refresh();
        }} />
      <Modal visible={pinAsk} transparent animationType="fade" onRequestClose={() => setPinAsk(false)}>
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: theme.surfaceRaised }]}>
            <Text style={{ color: theme.text, fontWeight: '800', fontSize: 17, marginBottom: 12 }}>{tr('enterPin')}</Text>
            <TextInput value={pin} onChangeText={(v) => setPin(v.replace(/\D/g, '').slice(0, 4))}
              keyboardType="numeric" secureTextEntry accessibilityLabel={tr('enterPin')}
              style={[styles.pin, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }]} />
            <Btn label={tr('unlock')} disabled={pin.length !== 4} onPress={async () => {
              if (await verifyPin(pin)) { setRevealed(true); setPinAsk(false); setPin(''); }
            }} />
            <View style={{ height: 8 }} />
            <Btn label={tr('cancel')} kind="quiet" onPress={() => setPinAsk(false)} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hero: { borderRadius: radius.hero, padding: 20, marginBottom: 14 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 },
  sheet: { borderRadius: 20, padding: 20 },
  pin: { minHeight: 56, borderRadius: 14, borderWidth: 1, textAlign: 'center', fontSize: 24, letterSpacing: 6, marginBottom: 14 },
});
