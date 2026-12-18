import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ParkSheet } from '../../components/ParkSheet';
import { Ticket } from '../../components/Ticket';
import { ZoneMap } from '../../components/ZoneMap';
import { useTheme } from '../../components/theme';
import { Button } from '../../components/ui';
import { detectZone, zoneById } from '../../data/zones';
import { useNow } from '../../lib/useNow';
import { useStore } from '../../store/useStore';

export default function ParkScreen() {
  const t = useTheme();
  const now = useNow();
  const session = useStore((s) => s.session);
  const plates = useStore((s) => s.plates);
  const [zoneId, setZoneId] = useState<string | undefined>('coso');

  // Detecta la zona por GPS al abrir (EasyPark): el usuario no tiene que saber el sector.
  useEffect(() => {
    (async () => {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) return;
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const z = detectZone(pos.coords);
      setZoneId(z?.id);
    })().catch(() => {});
  }, []);

  if (session) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
        <View style={{ height: 200 }}><ZoneMap carZoneId={session.zoneId} /></View>
        <ScrollView contentContainerStyle={{ padding: 16 }}><Ticket session={session} now={now} /></ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flex: 1 }}><ZoneMap selected={zoneId} onSelect={setZoneId} /></View>
      {plates.length === 0 ? <FirstPlate /> : <ParkSheet zone={zoneId ? zoneById(zoneId) : undefined} now={now} />}
    </KeyboardAvoidingView>
  );
}

/** Sin registro previo: solo pedimos la matrícula. La cuenta se crea con el primer pago. */
function FirstPlate() {
  const t = useTheme();
  const addPlate = useStore((s) => s.addPlate);
  const [v, setV] = useState('');
  return (
    <View style={[styles.sheet, { backgroundColor: t.card }]}>
      <Text style={[styles.title, { color: t.ink }]}>¿Qué coche vas a aparcar?</Text>
      <Text style={{ color: t.mute }}>Solo necesitamos la matrícula. Sin formularios.</Text>
      <TextInput
        value={v}
        onChangeText={setV}
        placeholder="1234 ABC"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={10}
        style={[styles.input, { color: t.ink, borderColor: t.line, backgroundColor: t.bg }]}
        placeholderTextColor={t.mute}
        returnKeyType="done"
        onSubmitEditing={() => addPlate(v)}
      />
      <Button title="Continuar" disabled={v.trim().length < 4} onPress={() => addPlate(v)} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, gap: 10, paddingBottom: 24 },
  title: { fontSize: 24, fontWeight: '800' },
  input: { borderWidth: 1, borderRadius: 14, padding: 14, fontSize: 22, fontWeight: '800', letterSpacing: 2 },
});
