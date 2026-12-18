import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../components/theme';
import { Button, Segmented } from '../../components/ui';
import { payments } from '../../lib/payments';
import { duration, euros, FineReason, fineCancellation } from '../../lib/tariff';
import { useNow } from '../../lib/useNow';
import { useStore } from '../../store/useStore';

const REASONS: { value: FineReason; label: string }[] = [
  { value: 'excess', label: 'Exceso de tiempo' },
  { value: 'noTicket', label: 'Sin tique' },
  { value: 'residentYesterday', label: 'Tique de ayer' },
];

export default function FinesScreen() {
  const t = useTheme();
  const now = useNow();
  const method = useStore((s) => s.method);
  const [number, setNumber] = useState('');
  const [reason, setReason] = useState<FineReason>('excess');
  const [time, setTime] = useState('');
  const [paying, setPaying] = useState(false);

  const match = /^(\d{1,2})[:.](\d{2})$/.exec(time.trim());
  const at = match ? new Date(now.getFullYear(), now.getMonth(), now.getDate(), +match[1], +match[2]) : null;
  const since = at ? Math.floor((now.getTime() - at.getTime()) / 60000) : null;
  const amount = since === null ? null : fineCancellation(reason, since);

  async function pay() {
    if (amount === null) return;
    setPaying(true);
    const r = await payments.charge({ amount, method, concept: `Anulación denuncia ${number}` });
    setPaying(false);
    if (!r.ok) return Alert.alert('No se ha podido pagar', r.error ?? '');
    Alert.alert('Denuncia anulada', `Boletín ${number || 'sin número'} · ${euros(amount)}\nReferencia ${r.reference}`);
    setNumber(''); setTime('');
  }

  const input = [styles.input, { color: t.ink, borderColor: t.line, backgroundColor: t.card }];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 18, gap: 10 }} keyboardShouldPersistTaps="handled">
        <Text style={[styles.h1, { color: t.ink }]}>Anular denuncia</Text>
        <Text style={{ color: t.mute }}>¿Te han dejado un boletín en zona azul o naranja? Puedes anularlo hoy pagando una cantidad reducida, sin ir al parquímetro.</Text>
        <Text style={[styles.label, { color: t.ink }]}>Número de boletín</Text>
        <TextInput value={number} onChangeText={setNumber} keyboardType="number-pad" placeholder="Lo pone arriba del boletín" placeholderTextColor={t.mute} style={input} />
        <Text style={[styles.label, { color: t.ink }]}>Motivo</Text>
        <Segmented options={REASONS} value={reason} onChange={setReason} />
        <Text style={[styles.label, { color: t.ink }]}>Hora de la denuncia</Text>
        <TextInput value={time} onChangeText={setTime} keyboardType="numbers-and-punctuation" placeholder="13:45" placeholderTextColor={t.mute} style={input} maxLength={5} />
        <View style={[styles.result, { backgroundColor: t.card }]}>
          {since === null ? <Text style={{ color: t.mute }}>Escribe la hora que pone el boletín.</Text>
            : since < 0 ? <Text style={{ color: t.warn }}>La hora no puede ser posterior a ahora.</Text>
            : amount === null ? <><Text style={{ color: t.ink, fontWeight: '700' }}>Fuera de plazo</Text><Text style={{ color: t.mute }}>Ya no se puede anular. Podrás presentar alegaciones cuando recibas la notificación.</Text></>
            : <><Text style={{ color: t.mute }}>Hace {duration(since)}</Text><Text style={[styles.amount, { color: t.ink }]}>{euros(amount)}</Text><Text style={{ color: t.mute }}>en vez de la multa completa</Text></>}
        </View>
        <Button variant="orange" title={amount !== null && since !== null && since >= 0 ? `Anular por ${euros(amount)}` : 'Anular denuncia'} disabled={amount === null || (since ?? -1) < 0} loading={paying} onPress={pay} />
        <Text style={{ color: t.mute, fontSize: 13 }}>Importes oficiales Z+M: 3,50 € en los primeros 30 min por exceso de tiempo o tique de residente del día anterior; 8 € por exceso de más de 30 min; 20 € sin tique. Solo el mismo día.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  h1: { fontSize: 30, fontWeight: '800' },
  label: { fontWeight: '700', marginTop: 6 },
  input: { borderWidth: 1, borderRadius: 14, padding: 14, fontSize: 17 },
  result: { borderRadius: 18, padding: 16, gap: 2, marginTop: 6 },
  amount: { fontSize: 40, fontWeight: '800' },
});
