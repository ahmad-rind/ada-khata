import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store';
import { Btn, Card, Confirm, Field, Screen, Segmented, Title } from '../components';
import { isValidDate, karachiToday, validAmount, type Direction } from '../domain';
import { nowIso, upsertEntry, uuid } from '../db';

export default function EntryForm() {
  const { theme, tr, data, scope, refresh } = useStore();
  const router = useRouter();
  const params = useLocalSearchParams<{ truckId: string; direction?: Direction; entryId?: string }>();
  const existing = data.entries.find((e) => e.id === params.entryId && !e.deletedAt);
  const [direction, setDirection] = useState<Direction>(existing?.direction ?? params.direction ?? 'diye');
  const [amount, setAmount] = useState(existing ? String(existing.amount) : '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [date, setDate] = useState(existing?.date ?? karachiToday());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const saving = useRef(false);

  const save = () => {
    const e: Record<string, string> = {};
    const amt = validAmount(amount);
    if (!amt) e.amount = tr('badAmount');
    if (!isValidDate(date)) e.date = tr('badDate');
    else if (date > karachiToday()) e.date = tr('futureDate');
    setErrors(e);
    if (Object.keys(e).length || !scope || !amt || saving.current) return;
    saving.current = true;
    const now = nowIso();
    upsertEntry({
      id: existing?.id ?? uuid(), scope, truckId: params.truckId, direction, amount: amt,
      note: note.trim(), date, isOpening: existing?.isOpening ?? false,
      createdAt: existing?.createdAt ?? now, updatedAt: now, deletedAt: null,
    });
    refresh(); router.back();
  };
  return (
    <Screen>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()}
        style={{ minHeight: 48, justifyContent: 'center' }}>
        <Ionicons name="arrow-back" size={24} color={theme.text} />
      </Pressable>
      <Title>{existing ? tr('entryEdit') : tr('entryAdd')}</Title>
      <Segmented value={direction} onChange={setDirection} options={[
        { value: 'diye', label: tr('diye') }, { value: 'liye', label: tr('liye') }]} />
      <Card style={{ marginTop: 16, alignItems: 'center', paddingVertical: 24 }}>
        <Text style={{ color: theme.text2, fontWeight: '600' }}>{tr('raqam')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ color: theme.text2, fontSize: 24, fontWeight: '700' }}>Rs</Text>
          <TextInput value={amount} onChangeText={(v) => setAmount(v.replace(/\D/g, ''))}
            keyboardType="numeric" placeholder="0" placeholderTextColor={theme.text3}
            accessibilityLabel={tr('raqam')} autoFocus={!existing}
            style={[styles.amount, { color: theme.text }]} />
        </View>
        {errors.amount ? <Text style={{ color: theme.danger }}>{errors.amount}</Text> : null}
      </Card>
      <Field label={tr('note')} value={note} onChangeText={setNote} placeholder="Diesel udhar" />
      <Field label={`${tr('tareekh')} (YYYY-MM-DD)`} value={date} onChangeText={setDate} error={errors.date} />
      <Btn label={tr('entrySave')} icon="checkmark-circle-outline" onPress={save} />
      {existing ? <>
        <View style={{ height: 10 }} />
        <Btn label={tr('delete')} kind="danger" onPress={() => setConfirmDelete(true)} />
      </> : null}
      <Confirm visible={confirmDelete} title={tr('deleteEntry')} confirmLabel={tr('delete')}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          if (existing) upsertEntry({ ...existing, deletedAt: nowIso(), updatedAt: nowIso() });
          refresh(); router.back();
        }} />
    </Screen>
  );
}
const styles = StyleSheet.create({
  amount: { fontSize: 44, fontWeight: '800', minWidth: 140, textAlign: 'center', minHeight: 60 },
});
