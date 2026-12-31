import React, { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from './store';
import { radius, shadow } from './theme';
import { balanceLabel, fmtRs, isValidDate, karachiToday } from './domain';
import type { ExportFormat } from './exports';

export function Screen({ children, scroll = true }: { children: React.ReactNode; scroll?: boolean }) {
  const { theme } = useStore();
  if (!scroll) return <View style={[styles.screen, { backgroundColor: theme.bg }]}>{children}</View>;
  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">{children}</ScrollView>
  );
}
export function Title({ children, sub }: { children: string; sub?: string }) {
  const { theme, rtl } = useStore();
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={[styles.title, { color: theme.text, textAlign: rtl ? 'right' : 'left' }]}>{children}</Text>
      {sub ? <Text style={{ color: theme.text2, fontSize: 13, textAlign: rtl ? 'right' : 'left' }}>{sub}</Text> : null}
    </View>
  );
}
export function Card({ children, style }: { children: React.ReactNode; style?: object }) {
  const { theme } = useStore();
  return <View style={[styles.card, shadow, { backgroundColor: theme.surface }, style]}>{children}</View>;
}
export function Btn({ label, onPress, kind = 'primary', disabled, icon }: {
  label: string; onPress: () => void; kind?: 'primary' | 'orange' | 'outline' | 'danger' | 'quiet';
  disabled?: boolean; icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { theme } = useStore();
  const bg = kind === 'primary' ? theme.primary : kind === 'orange' ? theme.negative : 'transparent';
  const fg = kind === 'primary' || kind === 'orange' ? theme.onPrimary
    : kind === 'danger' ? theme.danger : theme.primary;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.btn, {
        backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
        borderWidth: kind === 'outline' ? 1.5 : 0, borderColor: theme.primary,
      }]}>
      {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Text style={{ color: fg, fontWeight: '700', fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}
export function Field({ label, value, onChangeText, placeholder, keyboardType, error, autoCapitalize }: {
  label: string; value: string; onChangeText: (v: string) => void; placeholder?: string;
  keyboardType?: 'default' | 'numeric' | 'phone-pad'; error?: string; autoCapitalize?: 'none' | 'words' | 'characters';
}) {
  const { theme, rtl } = useStore();
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={[styles.label, { color: theme.text, textAlign: rtl ? 'right' : 'left' }]}>{label}</Text>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder}
        placeholderTextColor={theme.text3} keyboardType={keyboardType} autoCapitalize={autoCapitalize}
        accessibilityLabel={label}
        style={[styles.input, { backgroundColor: theme.surface, borderColor: error ? theme.danger : theme.border, color: theme.text }]} />
      {error ? <Text style={{ color: theme.danger, fontSize: 12, marginTop: 4 }}>{error}</Text> : null}
    </View>
  );
}
export function Chips<T extends string>({ options, value, onChange }: {
  options: readonly T[]; value: T; onChange: (v: T) => void;
}) {
  const { theme, rtl } = useStore();
  return (
    <View style={[styles.chipRow, rtl && { flexDirection: 'row-reverse' }]}>
      {options.map((o) => {
        const active = o === value;
        return (
          <Pressable key={o} accessibilityRole="button" accessibilityState={{ selected: active }}
            onPress={() => onChange(o)}
            style={[styles.chip, { backgroundColor: active ? theme.primary : theme.surface, borderColor: theme.border }]}>
            <Text style={{ color: active ? theme.onPrimary : theme.text, fontWeight: '600', fontSize: 13 }}>{o}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
export function Segmented<T extends string>({ options, value, onChange }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  const { theme, rtl } = useStore();
  return (
    <View style={[styles.segmented, { backgroundColor: theme.surfaceSoft }, rtl && { flexDirection: 'row-reverse' }]}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={[styles.segment, active && { backgroundColor: theme.primary }]}>
            <Text style={{ color: active ? theme.onPrimary : theme.text2, fontWeight: '700', fontSize: 14 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
export function BalanceText({ balance, size = 16 }: { balance: number; size?: number }) {
  const { theme, tr } = useStore();
  const kind = balanceLabel(balance);
  const color = kind === 'lena' ? theme.positive : kind === 'dena' ? theme.negative : theme.text2;
  return (
    <View style={{ alignItems: 'flex-end' }}>
      <Text style={{ color, fontWeight: '800', fontSize: size, fontVariant: ['tabular-nums'] }}>
        {kind === 'barabar' ? tr('barabar') : fmtRs(Math.abs(balance))}
      </Text>
      {kind !== 'barabar' ? <Text style={{ color, fontSize: 11, fontWeight: '600' }}>{tr(kind)}</Text> : null}
    </View>
  );
}
export function IconWell({ icon, tone = 'green' }: { icon: keyof typeof Ionicons.glyphMap; tone?: 'green' | 'orange' }) {
  const { theme } = useStore();
  return (
    <View style={[styles.well, { backgroundColor: tone === 'green' ? theme.positiveTint : theme.negativeTint }]}>
      <Ionicons name={icon} size={20} color={tone === 'green' ? theme.positive : theme.negative} />
    </View>
  );
}
export function SyncBadge() {
  const { theme, tr, syncState, data } = useStore();
  const label = syncState === 'guest' ? tr('guestLocal')
    : syncState === 'syncing' ? tr('syncing')
    : syncState === 'error' ? tr('syncError')
    : syncState === 'offline' ? tr('offline') : tr('synced');
  const color = syncState === 'synced' ? theme.positive : syncState === 'guest' ? theme.warning : theme.negative;
  return (
    <View style={[styles.badge, { backgroundColor: theme.surface }]}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      <Text style={{ color: theme.text2, fontSize: 12, fontWeight: '600' }}>
        {label}{data.pending > 0 ? ` · ${data.pending} ${tr('pending')}` : ''}
      </Text>
    </View>
  );
}
export function Confirm({ visible, title, body, confirmLabel, onCancel, onConfirm }: {
  visible: boolean; title: string; body?: string; confirmLabel: string;
  onCancel: () => void; onConfirm: () => void;
}) {
  const { theme, tr } = useStore();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: theme.surfaceRaised }]}>
          <Text style={[styles.sheetTitle, { color: theme.text }]}>{title}</Text>
          {body ? <Text style={{ color: theme.text2, marginBottom: 12 }}>{body}</Text> : null}
          <Btn label={confirmLabel} kind="danger" onPress={onConfirm} />
          <View style={{ height: 8 }} />
          <Btn label={tr('cancel')} kind="quiet" onPress={onCancel} />
        </View>
      </View>
    </Modal>
  );
}

export interface ExportChoice { format: ExportFormat; from?: string; to?: string; fullCnic: boolean }
export function ExportSheet({ visible, title, withPeriod, withCnic, onClose, onGenerate }: {
  visible: boolean; title: string; withPeriod?: boolean; withCnic?: boolean;
  onClose: () => void; onGenerate: (c: ExportChoice) => Promise<void>;
}) {
  const { theme, tr } = useStore();
  const [format, setFormat] = useState<ExportFormat>('pdf');
  const [period, setPeriod] = useState<'all' | 'month' | 'custom'>('all');
  const [from, setFrom] = useState(karachiToday().slice(0, 8) + '01');
  const [to, setTo] = useState(karachiToday());
  const [fullCnic, setFullCnic] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wasVisible, setWasVisible] = useState(false);
  if (visible && !wasVisible) { setWasVisible(true); setFullCnic(false); }
  if (!visible && wasVisible) setWasVisible(false);
  const [err, setErr] = useState('');
  const generate = async () => {
    if (period === 'custom' && (!isValidDate(from) || !isValidDate(to) || from > to)) { setErr(tr('badDate')); return; }
    setBusy(true); setErr('');
    try {
      await onGenerate({
        format, fullCnic,
        from: period === 'all' ? undefined : period === 'month' ? karachiToday().slice(0, 8) + '01' : from,
        to: period === 'all' ? undefined : to,
      });
      onClose();
    } catch { setErr(tr('error')); } finally { setBusy(false); }
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdropBottom}>
        <View style={[styles.sheet, { backgroundColor: theme.surfaceRaised }]}>
          <Text style={[styles.sheetTitle, { color: theme.text }]}>{tr('export')} — {title}</Text>
          <Text style={[styles.label, { color: theme.text }]}>{tr('format')}</Text>
          <Segmented value={format} onChange={setFormat} options={[
            { value: 'pdf', label: 'PDF' }, { value: 'xlsx', label: 'Excel' }, { value: 'csv', label: 'CSV' }]} />
          {withPeriod ? <>
            <Text style={[styles.label, { color: theme.text, marginTop: 12 }]}>{tr('period')}</Text>
            <Segmented value={period} onChange={setPeriod} options={[
              { value: 'all', label: tr('allTime') }, { value: 'month', label: tr('thisMonth') },
              { value: 'custom', label: tr('custom') }]} />
            {period === 'custom' ? <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              <View style={{ flex: 1 }}><Field label={tr('from')} value={from} onChangeText={setFrom} /></View>
              <View style={{ flex: 1 }}><Field label={tr('to')} value={to} onChangeText={setTo} /></View>
            </View> : null}
          </> : null}
          {withCnic ? <View style={styles.switchRow}>
            <Text style={{ color: theme.text, fontWeight: '600' }}>{tr('includeCnic')}</Text>
            <Switch value={fullCnic} onValueChange={setFullCnic} trackColor={{ true: theme.primary }} />
          </View> : null}
          {err ? <Text style={{ color: theme.danger, marginVertical: 8 }}>{err}</Text> : null}
          {busy ? <ActivityIndicator color={theme.primary} style={{ marginVertical: 12 }} />
            : <Btn label={tr('generateShare')} icon="share-outline" onPress={generate} />}
          <View style={{ height: 8 }} />
          <Btn label={tr('cancel')} kind="quiet" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: '800' },
  card: { borderRadius: radius.card, padding: 16, marginBottom: 12 },
  btn: { minHeight: 50, borderRadius: radius.button, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 16 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 6 },
  input: { minHeight: 52, borderRadius: radius.field, borderWidth: 1, paddingHorizontal: 14, fontSize: 16 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: radius.chip, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  segmented: { flexDirection: 'row', borderRadius: radius.field, padding: 4, gap: 4 },
  segment: { flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  well: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 },
  backdropBottom: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { borderRadius: 20, padding: 20 },
  sheetTitle: { fontSize: 18, fontWeight: '800', marginBottom: 14 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 52 },
});
