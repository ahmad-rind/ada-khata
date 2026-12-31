import React, { useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useStore } from '../../store';
import { Btn, Card, Confirm, ExportSheet, Screen, Segmented, SyncBadge, Title } from '../../components';
import { seedGuest, upsertEntry, upsertExpense, upsertTruck } from '../../db';
import { baqayaReport, kharchaReport, makeBackup, parseBackup, roznamchaReport, truckListReport, type Backup } from '../../report';
import { exportBackupFiles, exportReport } from '../../exports';
import { karachiToday, maskCnic, maskPhone } from '../../domain';
import type { Lang } from '../../i18n';

export default function Settings() {
  const s = useStore();
  const { theme, tr, data, lang, settings, updateSettings, isGuest, email, refresh, scope } = s;
  const [exportKind, setExportKind] = useState<'trucks' | 'baqaya' | 'kharcha' | 'roznamcha' | null>(null);
  const [pinModal, setPinModal] = useState(false);
  const [pinRemove, setPinRemove] = useState(false);
  const [pin, setPin] = useState('');
  const [resetAsk, setResetAsk] = useState(false);
  const [restoreData, setRestoreData] = useState<Backup | null>(null);

  const section = (label: string) => (
    <Text style={[styles.section, { color: theme.text2 }]}>{label}</Text>
  );
  const row = (icon: keyof typeof Ionicons.glyphMap, label: string, right: React.ReactNode, onPress?: () => void) => (
    <Pressable key={label} accessibilityRole={onPress ? 'button' : undefined} onPress={onPress} style={styles.row}>
      <Ionicons name={icon} size={20} color={theme.primary} />
      <Text style={{ color: theme.text, fontWeight: '600', flex: 1 }}>{label}</Text>
      {right}
    </Pressable>
  );
  const chevron = <Ionicons name="chevron-forward" size={18} color={theme.text3} />;

  const doBackup = async () => {
    const backup = makeBackup(data.trucks, data.entries, data.expenses);
    await exportBackupFiles(JSON.stringify(backup, null, 2), {
      Trucks: [['Name', 'Gaari Number', 'Phone', 'CNIC', 'Status', 'Note'],
        ...data.trucks.filter((t) => !t.deletedAt).map((t) => [t.name, t.gaariNumber, maskPhone(t.phone), maskCnic(t.cnic), t.status, t.note])],
      'Ledger Entries': [['Truck ID', 'Direction', 'Amount', 'Note', 'Date'],
        ...data.entries.filter((e) => !e.deletedAt).map((e) => [e.truckId, e.direction, e.amount, e.note, e.date])],
      Expenses: [['Amount', 'Category', 'Note', 'Date'],
        ...data.expenses.filter((e) => !e.deletedAt).map((e) => [e.amount, e.category, e.note, e.date])],
    });
  };
  const pickRestore = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: 'application/json' });
    if (r.canceled || !r.assets[0]) return;
    try {
      const json = await FileSystem.readAsStringAsync(r.assets[0].uri);
      setRestoreData(parseBackup(json));
    } catch { Alert.alert('Ada Khata', tr('error')); }
  };
  const applyRestore = () => {
    if (!restoreData || !scope) return;
    try {
      // Safe merge-by-ID: upserts only, never deletes; newer local rows win.
      const newer = (id: string, rows: { id: string; updatedAt: string }[], at: string) =>
        rows.some((r) => r.id === id && r.updatedAt > at);
      for (const t of restoreData.trucks) if (!newer(t.id, data.trucks, t.updatedAt)) upsertTruck({ ...t, scope });
      for (const e of restoreData.entries) if (!newer(e.id, data.entries, e.updatedAt)) upsertEntry({ ...e, scope });
      for (const x of restoreData.expenses) if (!newer(x.id, data.expenses, x.updatedAt)) upsertExpense({ ...x, scope });
      setRestoreData(null); refresh();
      Alert.alert('Ada Khata', tr('saved'));
    } catch { Alert.alert('Ada Khata', tr('error')); }
  };

  return (
    <Screen>
      <Title>{tr('settings')}</Title>
      {section(tr('account'))}
      <Card>
        {row('person-circle-outline', isGuest ? tr('guestLocal') : email || 'Google', <SyncBadge />)}
        {isGuest ? <Text style={{ color: theme.text2, fontSize: 12, marginTop: 4 }}>{tr('guestNote')}</Text> : null}
        {row('log-out-outline', tr('signOut'), chevron, () => void s.signOut())}
      </Card>

      {section(tr('language'))}
      <Card>
        <Segmented value={lang} onChange={(v: Lang) => updateSettings({ lang: v })} options={[
          { value: 'en', label: 'English' }, { value: 'ur', label: 'اردو' }, { value: 'ru', label: 'Roman Urdu' }]} />
        <View style={{ height: 14 }} />
        <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13, marginBottom: 6 }}>{tr('theme')}</Text>
        <Segmented value={settings.themePref} onChange={(v) => updateSettings({ themePref: v })} options={[
          { value: 'system', label: tr('system') }, { value: 'light', label: tr('light') }, { value: 'dark', label: tr('dark') }]} />
      </Card>

      {section(tr('options'))}
      <Card>
        {row('lock-closed-outline', tr('pinLock'),
          <Switch value={s.hasPin} trackColor={{ true: theme.primary }}
            onValueChange={(v) => { setPinRemove(!v); setPinModal(true); }} />)}
        {row('finger-print-outline', tr('fingerprint'),
          <Switch value={settings.biometric} trackColor={{ true: theme.primary }}
            onValueChange={(v) => updateSettings({ biometric: v })} />)}
        {row('timer-outline', tr('autoLock'),
          <Pressable accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center' }}
            onPress={() => updateSettings({ autoLockMin: settings.autoLockMin === 0 ? 1 : settings.autoLockMin === 1 ? 5 : settings.autoLockMin === 5 ? 15 : 0 })}>
            <Text style={{ color: theme.primary, fontWeight: '700' }}>
              {settings.autoLockMin === 0 ? tr('never') : `${settings.autoLockMin} min`}
            </Text>
          </Pressable>)}
        {row('cloud-outline', tr('cloudSync'),
          isGuest ? <Text style={{ color: theme.warning, fontWeight: '700' }}>{tr('guestLocal')}</Text>
            : <Pressable accessibilityRole="button" onPress={() => void s.runSync()}
                style={{ minHeight: 48, justifyContent: 'center' }}>
                <Text style={{ color: theme.primary, fontWeight: '700' }}>{tr('syncNow')}</Text>
              </Pressable>)}
      </Card>

      {section(tr('exportCentre'))}
      <Card>
        {row('car-outline', tr('truckList'), chevron, () => setExportKind('trucks'))}
        {row('scale-outline', tr('baqayaList'), chevron, () => setExportKind('baqaya'))}
        {row('receipt-outline', tr('kharchaStatement'), chevron, () => setExportKind('kharcha'))}
        {row('book-outline', tr('roznamcha'), chevron, () => setExportKind('roznamcha'))}
        {row('archive-outline', tr('fullBackup'), chevron, () => void doBackup())}
        {row('refresh-outline', tr('restore'), chevron, () => void pickRestore())}
        {isGuest ? row('trash-outline', tr('resetSample'), chevron, () => setResetAsk(true)) : null}
      </Card>

      <ExportSheet visible={exportKind !== null} title={tr('export')}
        withPeriod={exportKind === 'kharcha' || exportKind === 'roznamcha'}
        withCnic={exportKind === 'trucks'} onClose={() => setExportKind(null)}
        onGenerate={async (c) => {
          const today = karachiToday();
          const from = c.from ?? '1970-01-01'; const to = c.to ?? today;
          if (exportKind === 'trucks')
            await exportReport(lang, truckListReport(lang, data.trucks, data.entries, c.fullCnic), c.format, 'TruckList');
          else if (exportKind === 'baqaya')
            await exportReport(lang, baqayaReport(lang, data.trucks, data.entries), c.format, 'Baqaya');
          else if (exportKind === 'kharcha')
            await exportReport(lang, kharchaReport(lang, data.expenses, from, to), c.format, 'Kharcha');
          else
            await exportReport(lang, roznamchaReport(lang, data.trucks, data.entries, data.expenses, from, to), c.format, 'Roznamcha');
        }} />
      <Confirm visible={resetAsk} title={tr('resetSample')} body={tr('resetWarn')}
        confirmLabel={tr('delete')} onCancel={() => setResetAsk(false)}
        onConfirm={() => { seedGuest(true); setResetAsk(false); refresh(); }} />
      <Confirm visible={!!restoreData} title={tr('restorePreview')}
        body={restoreData ? `${restoreData.trucks.length} ${tr('gaariyan')} · ${restoreData.entries.length} entries · ${restoreData.expenses.length} kharcha · ${restoreData.exportedAt.slice(0, 10)}\n${tr('restoreConfirm')}` : ''}
        confirmLabel={tr('restore')} onCancel={() => setRestoreData(null)} onConfirm={applyRestore} />
      <Modal visible={pinModal} transparent animationType="fade" onRequestClose={() => setPinModal(false)}>
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: theme.surfaceRaised }]}>
            <Text style={{ color: theme.text, fontWeight: '800', fontSize: 17, marginBottom: 12 }}>{pinRemove ? tr('enterPin') : tr('setPin')}</Text>
            <TextInput value={pin} onChangeText={(v) => setPin(v.replace(/\D/g, '').slice(0, 4))}
              keyboardType="numeric" secureTextEntry accessibilityLabel={tr('setPin')}
              style={[styles.pin, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }]} />
            <Btn label={pinRemove ? tr('removePin') : tr('save')} disabled={pin.length !== 4} onPress={async () => {
              if (pinRemove) { if (!(await s.verifyPin(pin))) { Alert.alert('Ada Khata', tr('wrongPin')); return; } await s.savePin(null); }
              else await s.savePin(pin);
              setPin(''); setPinModal(false);
            }} />
            <View style={{ height: 8 }} />
            <Btn label={tr('cancel')} kind="quiet" onPress={() => setPinModal(false)} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
const styles = StyleSheet.create({
  section: { fontSize: 12, fontWeight: '800', letterSpacing: 1, marginTop: 8, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 },
  sheet: { borderRadius: 20, padding: 20 },
  pin: { minHeight: 56, borderRadius: 14, borderWidth: 1, textAlign: 'center', fontSize: 24, letterSpacing: 6, marginBottom: 14 },
});
