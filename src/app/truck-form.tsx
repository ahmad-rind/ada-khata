import React, { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store';
import { Btn, Field, Screen, Segmented, Title } from '../components';
import { duplicatePlate, karachiToday, validAmount, validCnic, validPhone, type Truck, type TruckStatus } from '../domain';
import { nowIso, upsertEntry, upsertTruck, uuid } from '../db';

export default function TruckForm() {
  const { theme, tr, data, scope, refresh } = useStore();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = data.trucks.find((t) => t.id === id && !t.deletedAt);
  const [name, setName] = useState(existing?.name ?? '');
  const [plate, setPlate] = useState(existing?.gaariNumber ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [cnic, setCnic] = useState(existing?.cnic ?? '');
  const [status, setStatus] = useState<TruckStatus>(existing?.status ?? 'ada');
  const [note, setNote] = useState(existing?.note ?? '');
  const [opening, setOpening] = useState('');
  const [openingDir, setOpeningDir] = useState<'lena' | 'dena'>('lena');
  const saving = useRef(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dup = plate.trim() ? duplicatePlate(data.trucks, plate, id) : undefined;

  const save = (thenEntry: boolean) => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = tr('required');
    if (!plate.trim()) e.plate = tr('required');
    if (!validPhone(phone)) e.phone = tr('badPhone');
    if (!validCnic(cnic)) e.cnic = tr('badCnic');
    if (opening && !validAmount(opening)) e.opening = tr('badAmount');
    setErrors(e);
    if (Object.keys(e).length || !scope || saving.current) return;
    saving.current = true;
    const now = nowIso();
    const statusChanged = existing && existing.status !== status;
    const truck: Truck = {
      id: existing?.id ?? uuid(), scope, name: name.trim(), gaariNumber: plate.trim().toUpperCase(),
      phone: phone.trim(), cnic: cnic.trim(), status, note: note.trim(),
      arrivedAt: status === 'ada'
        ? (statusChanged || !existing ? now : existing.arrivedAt)
        : existing?.arrivedAt ?? now,
      departedAt: status === 'left' ? (statusChanged || !existing ? now : existing.departedAt) : null,
      createdAt: existing?.createdAt ?? now, updatedAt: now, deletedAt: null,
    };
    upsertTruck(truck);
    const openingAmt = opening ? Number(opening) : 0;
    if (!existing && openingAmt !== 0) {
      upsertEntry({
        id: uuid(), scope, truckId: truck.id,
        direction: openingDir === 'lena' ? 'diye' : 'liye', amount: openingAmt,
        note: tr('openingNote'), date: karachiToday(), isOpening: true,
        createdAt: now, updatedAt: now, deletedAt: null,
      });
    }
    refresh();
    if (thenEntry) router.replace({ pathname: '/entry-form', params: { truckId: truck.id, direction: 'diye' } });
    else router.back();
  };

  return (
    <Screen>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()}
        style={{ minHeight: 48, justifyContent: 'center' }}>
        <Ionicons name="arrow-back" size={24} color={theme.text} />
      </Pressable>
      <Title>{existing ? tr('editGaari') : tr('gaariAdd')}</Title>
      <Field label={tr('name')} value={name} onChangeText={setName} error={errors.name} autoCapitalize="words" />
      <Field label={tr('gaariNumber')} value={plate} onChangeText={setPlate} error={errors.plate}
        placeholder="LES-4821" autoCapitalize="characters" />
      {dup ? <Text style={{ color: theme.warning, marginTop: -8, marginBottom: 12, fontWeight: '600' }}>
        {tr('dupPlate')} {dup.name} ({dup.gaariNumber}). {tr('dupStillSave')}</Text> : null}
      <Field label={tr('phone')} value={phone} onChangeText={setPhone} error={errors.phone}
        placeholder="0300-1234567" keyboardType="phone-pad" />
      <Field label={tr('cnic')} value={cnic} onChangeText={setCnic} error={errors.cnic}
        placeholder="35202-1234567-1" keyboardType="numeric" />
      <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13, marginBottom: 6 }}>{tr('status')}</Text>
      <Segmented value={status} onChange={setStatus} options={[
        { value: 'ada', label: tr('adaPe') }, { value: 'left', label: tr('chaliGayi') }]} />
      <View style={{ height: 14 }} />
      {!existing ? <>
        <Field label={tr('openingBalance')} value={opening}
          onChangeText={(v) => setOpening(v.replace(/\D/g, ''))}
          error={errors.opening} placeholder="0" keyboardType="numeric" />
        {opening ? <View style={{ marginTop: -6, marginBottom: 14 }}>
          <Segmented value={openingDir} onChange={setOpeningDir} options={[
            { value: 'lena', label: tr('lena') }, { value: 'dena', label: tr('dena') }]} />
        </View> : null}
      </> : null}
      <Field label={tr('noteOptional')} value={note} onChangeText={setNote} />
      <Btn label={tr('saveGaari')} onPress={() => save(false)} />
      {!existing ? <>
        <View style={{ height: 8 }} />
        <Btn label={tr('saveAndEntry')} kind="quiet" onPress={() => save(true)} />
      </> : null}
    </Screen>
  );
}
