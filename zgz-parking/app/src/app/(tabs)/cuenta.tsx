import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../components/theme';
import { Button, Card, Plate } from '../../components/ui';
import { zoneById } from '../../data/zones';
import { duration, euros } from '../../lib/tariff';
import { useStore } from '../../store/useStore';

export default function AccountScreen() {
  const t = useTheme();
  const st = useStore();
  const [plate, setPlate] = useState('');
  const spent = st.history.reduce((a, h) => a + h.cost, 0);

  const toggles: [string, boolean, (v: boolean) => void][] = [
    ['Avisarme 10 min antes del final', st.warnBefore, st.setWarnBefore],
    ['Soy residente (distintivo zona naranja)', st.resident, st.setResident],
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 18, gap: 10 }} keyboardShouldPersistTaps="handled">
        <Text style={[styles.h1, { color: t.ink }]}>Tu cuenta</Text>

        <Text style={[styles.label, { color: t.ink }]}>Vehículos</Text>
        {st.plates.map((p, i) => (
          <Pressable key={p} onPress={() => st.setActivePlate(i)} onLongPress={() => st.removePlate(i)} accessibilityHint="Mantén pulsado para borrar">
            <Card style={[styles.row, i === st.activePlate ? { borderColor: t.blue } : {}]}>
              <Plate plate={p} />
              <Text style={{ color: i === st.activePlate ? t.blue : t.mute, fontWeight: '600' }}>{i === st.activePlate ? 'Activo' : 'Usar'}</Text>
            </Card>
          </Pressable>
        ))}
        <View style={styles.row}>
          <TextInput value={plate} onChangeText={setPlate} placeholder="Nueva matrícula" autoCapitalize="characters" maxLength={10}
            placeholderTextColor={t.mute} style={[styles.input, { color: t.ink, borderColor: t.line, backgroundColor: t.card }]} />
          <Button variant="ghost" title="Añadir" disabled={plate.trim().length < 4} onPress={() => { st.addPlate(plate); setPlate(''); }} />
        </View>

        <Text style={[styles.label, { color: t.ink }]}>Ajustes</Text>
        {toggles.map(([label, value, set]) => (
          <View key={label} style={[styles.row, styles.toggle, { borderColor: t.line }]}>
            <Text style={{ color: t.ink, flex: 1 }}>{label}</Text>
            <Switch value={value} onValueChange={set} />
          </View>
        ))}

        <Text style={[styles.label, { color: t.ink }]}>Historial {st.history.length > 0 && `· ${euros(spent)} en total`}</Text>
        {st.history.length === 0 && <Text style={{ color: t.mute }}>Aún no has aparcado con Cierzo.</Text>}
        {st.history.slice(0, 30).map((h) => {
          const z = zoneById(h.zoneId);
          return (
            <Card key={h.id} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.ink, fontWeight: '700' }}>{z?.street ?? h.zoneId}</Text>
                <Text style={{ color: t.mute }}>{new Date(h.date).toLocaleDateString('es-ES')} · {duration(h.minutes)} · {h.plate}</Text>
              </View>
              <Text style={{ color: t.ink, fontWeight: '800', fontSize: 17 }}>{euros(h.cost)}</Text>
            </Card>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  h1: { fontSize: 30, fontWeight: '800' },
  label: { fontWeight: '700', marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  toggle: { paddingVertical: 12, borderBottomWidth: 1 },
  input: { flex: 1, borderWidth: 1, borderRadius: 14, padding: 14, fontSize: 17 },
});
