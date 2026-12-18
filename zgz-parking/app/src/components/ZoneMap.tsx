import { StyleSheet } from 'react-native';
import MapView, { Marker, Polygon } from 'react-native-maps';
import { GARAGES } from '../data/garages';
import { ZARAGOZA, ZONES, zoneById } from '../data/zones';
import { centroid } from '../lib/geo';
import { zoneColor } from './theme';

export function ZoneMap({ selected, onSelect, carZoneId }: {
  selected?: string; onSelect?: (id: string) => void; carZoneId?: string;
}) {
  const car = carZoneId ? zoneById(carZoneId) : undefined;
  return (
    <MapView
      style={StyleSheet.absoluteFill}
      initialRegion={{ ...ZARAGOZA, latitudeDelta: 0.02, longitudeDelta: 0.02 }}
      showsUserLocation
      showsMyLocationButton
      toolbarEnabled={false}
    >
      {ZONES.map((z) => {
        const c = zoneColor(z.kind);
        const on = z.id === selected;
        return (
          <Polygon
            key={z.id}
            coordinates={z.polygon}
            fillColor={c + (on ? '70' : '33')}
            strokeColor={c}
            strokeWidth={on ? 3 : 1.5}
            tappable={!!onSelect}
            onPress={() => onSelect?.(z.id)}
          />
        );
      })}
      {GARAGES.map((g) => (
        <Marker key={g.id} coordinate={g.coord} title={g.name} description={`${g.free} plazas libres`} pinColor="#0d1220" />
      ))}
      {car && <Marker coordinate={centroid(car.polygon)} title="Tu coche" pinColor="#1546e8" />}
    </MapView>
  );
}
