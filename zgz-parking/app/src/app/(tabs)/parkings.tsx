import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../components/theme';
import { Card, Chip } from '../../components/ui';
import { GARAGES } from '../../data/garages';
import { ZARAGOZA } from '../../data/zones';
import { distance, LatLng } from '../../lib/geo';
import { duration, euros } from '../../lib/tariff';

const STAYS = [60, 120, 240, 480];

export default function GaragesScreen() {
  const t = useTheme();
  const [stay, setStay] = useState(120);
  const [me, setMe] = useState<LatLng>(ZARAGOZA);
  const [booked, setBooked] = useState<string[]>([]);

  useEffect(() => {
    Location.getForegroundPermissionsAsync()
      .then((p) => (p.granted ? Location.getLastKnownPositionAsync() : null))
      .then((pos) => pos && setMe(pos.coords))
      .catch(() => {});
  }, []);

  const list = GARAGES.map((g) => ({ ...g, d: distance(me, g.coord), total: (g.eurosPerHour * stay) / 60 }))
    .sort((a, b) => a.total - b.total);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }} edges={['top']}>
      <FlatList
        data={list}
        keyExtractor={(g) => g.id}
        contentContainerStyle={{ padding: 18, gap: 10 }}
        ListHeaderComponent={
          <View style={{ gap: 10, marginBottom: 4 }}>
            <Text style={[styles.h1, { color: t.ink }]}>Parkings cerca</Text>
            <Text style={{ color: t.mute }}>Precio total para tu estancia, plazas libres y reserva con precio cerrado. Datos de ejemplo.</Text>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {STAYS.map((m) => <Chip key={m} label={duration(m)} selected={stay === m} onPress={() => setStay(m)} />)}
            </View>
          </View>
        }
        renderItem={({ item: g }) => (
          <Card style={{ gap: 8 }}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.ink, fontWeight: '700', fontSize: 16 }}>{g.name}</Text>
                <Text style={{ color: t.mute }}>{g.d < 1000 ? `${Math.round(g.d)} m` : `${(g.d / 1000).toFixed(1)} km`} · {g.free} libres de {g.capacity}</Text>
              </View>
              <Text style={{ color: t.ink, fontWeight: '800', fontSize: 20 }}>{euros(g.total)}</Text>
            </View>
            <View style={[styles.bar, { backgroundColor: t.line }]}>
              <View style={{ width: `${(g.free / g.capacity) * 100}%`, height: '100%', backgroundColor: g.free < 20 ? t.warn : t.ok }} />
            </View>
            <Chip
              label={booked.includes(g.id) ? 'Reservado ✓' : `Reservar ${duration(stay)}`}
              selected={booked.includes(g.id)}
              onPress={() => {
                if (booked.includes(g.id)) return;
                setBooked([...booked, g.id]);
                Alert.alert('Plaza reservada', `${g.name}\n${duration(stay)} · ${euros(g.total)}\nLa barrera leerá tu matrícula.`);
              }}
            />
          </Card>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  h1: { fontSize: 30, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bar: { height: 6, borderRadius: 6, overflow: 'hidden' },
});
