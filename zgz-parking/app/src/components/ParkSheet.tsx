import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Zone } from '../data/zones';
import { scheduleWarning } from '../lib/notifications';
import { PaymentMethod, payments } from '../lib/payments';
import {
  duration, endTime, euros, hhmm, MIN_MINUTES, price, regulationStatus, RULES, when,
} from '../lib/tariff';
import { Mode, useStore } from '../store/useStore';
import { Button, Chip, Plate, Segmented, Tag } from './ui';
import { useTheme } from './theme';

const METHODS: PaymentMethod[] = ['Apple Pay', 'Google Pay', 'Bizum', 'Tarjeta'];

export function ParkSheet({ zone, now }: { zone?: Zone; now: Date }) {
  const t = useTheme();
  const st = useStore();
  const [minutes, setMinutes] = useState(60);
  const [mode, setMode] = useState<Mode>('time');
  const [days, setDays] = useState(1);
  const [paying, setPaying] = useState(false);
  const plate = st.plates[st.activePlate] ?? '';

  if (!zone) {
    return (
      <View style={[styles.sheet, { backgroundColor: t.card }]}>
        <Text style={[styles.title, { color: t.ink }]}>No estás en zona regulada</Text>
        <Text style={{ color: t.mute, marginTop: 6 }}>Aquí se aparca gratis. Si crees que sí lo es, toca la zona en el mapa.</Text>
      </View>
    );
  }

  const rules = RULES[zone.kind];
  const residentMode = st.resident && zone.kind === 'orange' && !!rules.resident;
  const effMode: Mode = residentMode ? 'resident' : mode;
  const m = Math.min(minutes, rules.maxMinutes);
  const status = regulationStatus(now);
  const info = endTime(now, m);
  const later = info.firstCharged.getTime() - now.getTime() > 60000;
  const cost = effMode === 'resident' ? rules.resident!.find((r) => r[0] === days)![1] : effMode === 'use' ? 0 : price(zone.kind, m);
  const quick = zone.kind === 'blue' ? [25, 60, 120] : [25, 45, 60];

  async function pay() {
    if (!plate) return Alert.alert('Añade tu matrícula', 'Ve a Cuenta y añade el coche que vas a aparcar.');
    setPaying(true);
    try {
      const minutesPaid = effMode === 'resident' ? days * 480 : effMode === 'use' ? rules.maxMinutes : m;
      const end = effMode === 'resident'
        ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + days - 1, 20)
        : endTime(now, minutesPaid).end;
      if (effMode !== 'use') {
        const r = await payments.charge({ amount: cost, method: st.method, concept: `${rules.code} ${zone!.street} ${plate}` });
        if (!r.ok) return Alert.alert('No se ha podido pagar', r.error ?? 'Inténtalo de nuevo.');
      }
      const session = { zoneId: zone!.id, plate, mode: effMode, start: now.getTime(), end: end.getTime(), minutes: minutesPaid, cost };
      st.startSession(session);
      if (st.warnBefore) {
        const s = useStore.getState().session!;
        scheduleWarning(s).then((id) => st.setNotification(id)).catch(() => {});
      }
    } finally {
      setPaying(false);
    }
  }

  return (
    <ScrollView style={[styles.sheet, { backgroundColor: t.card }]} contentContainerStyle={{ gap: 10, paddingBottom: 20 }}>
      <View style={styles.row}>
        <View style={{ flex: 1, gap: 4 }}>
          <Tag label={`${rules.name} · ${rules.code}`} color={zone.kind === 'blue' ? t.blue : t.orangeInk} bg={zone.kind === 'blue' ? t.blueSoft : t.orangeSoft} />
          <Text style={[styles.title, { color: t.ink }]}>{zone.street}</Text>
        </View>
        <Pressable onPress={() => st.setActivePlate((st.activePlate + 1) % Math.max(1, st.plates.length))} accessibilityLabel="Cambiar vehículo">
          <Plate plate={plate} />
        </Pressable>
      </View>

      <View style={[styles.status, { backgroundColor: t.bg }]}>
        <Text style={{ color: t.ink, fontWeight: '700' }}>
          {status.regulated ? `De pago ahora · hasta las ${hhmm(status.until)}` : status.from ? `Gratis ahora · se paga desde ${when(status.from, now)}` : 'Gratis'}
        </Text>
        <Text style={{ color: t.mute }}>{status.regulated ? `Máximo ${duration(rules.maxMinutes)} seguidos.` : 'Puedes dejarlo pagado: empezará a contar entonces.'}</Text>
      </View>

      {residentMode ? (
        <Segmented
          options={rules.resident!.map(([d, v]) => ({ value: String(d), label: `${d} día${d > 1 ? 's' : ''} · ${euros(v)}` }))}
          value={String(days)}
          onChange={(v) => setDays(Number(v))}
        />
      ) : (
        <Segmented
          options={[{ value: 'time', label: 'Tiempo fijo' }, { value: 'use', label: 'Pago por uso' }]}
          value={mode}
          onChange={(v) => setMode(v as Mode)}
        />
      )}

      {effMode === 'time' && (
        <>
          <View style={styles.row}>
            <RoundBtn label="−" disabled={m <= MIN_MINUTES} onPress={() => setMinutes(Math.max(MIN_MINUTES, m - 5))} />
            <View style={{ alignItems: 'center' }}>
              <Text style={[styles.big, { color: t.ink }]}>{duration(m)}</Text>
              <Text style={{ color: t.mute }}>termina {when(info.end, now)}</Text>
            </View>
            <RoundBtn label="+" disabled={m >= rules.maxMinutes} onPress={() => setMinutes(Math.min(rules.maxMinutes, m + 5))} />
          </View>
          <View style={[styles.row, { justifyContent: 'center', gap: 8 }]}>
            {quick.map((q) => <Chip key={q} label={duration(q) + (q === rules.maxMinutes ? ' máx' : '')} selected={q === m} onPress={() => setMinutes(q)} />)}
          </View>
          {(later || info.crossesPause) && (
            <Text style={{ color: t.mute, textAlign: 'center', fontSize: 13 }}>
              {later ? `Empieza a contar ${when(info.firstCharged, now)}. ` : ''}
              {info.crossesPause ? 'El reloj se para cuando no se paga (14:00–17:00, noches y festivos).' : ''}
            </Text>
          )}
        </>
      )}
      {effMode === 'use' && (
        <Text style={{ color: t.mute }}>
          Aparca y vete. Al volver pulsa Parar y pagas solo los minutos de pago usados (mínimo {MIN_MINUTES} min). Te avisamos antes del máximo de {duration(rules.maxMinutes)}.
        </Text>
      )}

      <Button
        title={effMode === 'use' ? 'Empezar a aparcar' : `${status.regulated ? 'Pagar' : 'Dejar pagado ·'} ${euros(cost)}`}
        onPress={pay}
        loading={paying}
      />
      <View style={[styles.row, { justifyContent: 'center', gap: 6, flexWrap: 'wrap' }]}>
        {METHODS.map((x) => <Chip key={x} label={x} selected={st.method === x} onPress={() => st.setMethod(x)} />)}
      </View>
    </ScrollView>
  );
}

function RoundBtn({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label === '+' ? 'Más tiempo' : 'Menos tiempo'} onPress={onPress} disabled={disabled}
      style={[styles.round, { backgroundColor: t.bg, opacity: disabled ? 0.35 : 1 }]}>
      <Text style={{ fontSize: 28, color: t.ink, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, maxHeight: '62%' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 24, fontWeight: '800' },
  status: { borderRadius: 14, padding: 12, gap: 2 },
  big: { fontSize: 40, fontWeight: '800' },
  round: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
});
