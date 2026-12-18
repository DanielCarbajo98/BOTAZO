import { Alert, Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { zoneById } from '../data/zones';
import { centroid } from '../lib/geo';
import { cancelWarning, scheduleWarning } from '../lib/notifications';
import { payments } from '../lib/payments';
import { chargedMinutes, duration, euros, hhmm, price, regulationStatus, RULES } from '../lib/tariff';
import { finalCost, Session, useStore } from '../store/useStore';
import { Button } from './ui';
import { useTheme } from './theme';

export function Ticket({ session: s, now }: { session: Session; now: Date }) {
  const t = useTheme();
  const st = useStore();
  const zone = zoneById(s.zoneId)!;
  const rules = RULES[zone.kind];
  const used = chargedMinutes(new Date(s.start), now);
  const resident = s.mode === 'resident';
  const left = resident ? Math.max(0, (s.end - now.getTime()) / 60000) : Math.max(0, s.minutes - used);
  const total = resident ? Math.max(1, (s.end - s.start) / 60000) : s.minutes;
  const live = finalCost(s, now);
  const paused = !regulationStatus(now).regulated;
  const big = resident ? `${Math.ceil(left / 1440)} d` : left >= 60 ? `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}` : `${Math.ceil(left)} min`;
  const color = zone.kind === 'blue' ? t.blue : t.orange;

  async function extend() {
    const before = useStore.getState().session!;
    const nextCost = price(zone.kind, Math.min(rules.maxMinutes, before.minutes + 15));
    const extra = Math.round((nextCost - before.cost) * 100) / 100;
    if (before.minutes >= rules.maxMinutes) {
      return Alert.alert('Has llegado al máximo', `En ${rules.name.toLowerCase()} no se puede estar más de ${duration(rules.maxMinutes)} seguidos. Busca otra calle o un parking.`);
    }
    const r = await payments.charge({ amount: extra, method: st.method, concept: `Ampliación ${zone.street}` });
    if (!r.ok) return Alert.alert('No se ha podido pagar', r.error ?? '');
    st.extend(15);
    await cancelWarning(before.notificationId);
    const after = useStore.getState().session;
    if (after && st.warnBefore) st.setNotification(await scheduleWarning(after));
  }

  async function stop() {
    const { cost } = finalCost(s, new Date());
    if (s.mode === 'use') {
      const r = await payments.charge({ amount: cost, method: st.method, concept: `${rules.code} ${zone.street} ${s.plate}` });
      if (!r.ok) return Alert.alert('No se ha podido pagar', r.error ?? '');
    }
    await cancelWarning(s.notificationId);
    const item = st.stop(new Date());
    if (item) Alert.alert('Aparcamiento terminado', `${duration(item.minutes)} · ${euros(item.cost)}. Te enviamos la factura por correo.`);
  }

  function walk() {
    const c = centroid(zone.polygon);
    const url = Platform.select({
      ios: `http://maps.apple.com/?daddr=${c.latitude},${c.longitude}&dirflg=w`,
      default: `https://www.google.com/maps/dir/?api=1&destination=${c.latitude},${c.longitude}&travelmode=walking`,
    });
    Linking.openURL(url).catch(() => {});
  }

  return (
    <View style={{ gap: 12 }}>
      <View style={[styles.ticket, { backgroundColor: color }]}>
        <View style={styles.row}>
          <Text style={styles.w}>{rules.name}</Text>
          <Text style={[styles.w, styles.plate]}>{s.plate}</Text>
        </View>
        <Text style={styles.big}>{big}</Text>
        <Text style={[styles.w, { textAlign: 'center' }]}>
          {left <= 0 ? 'Tiempo agotado' : paused ? 'En pausa · ahora no se paga' : resident ? 'restantes' : 'de pago restantes'}
        </Text>
        <View style={styles.bar}><View style={[styles.fill, { width: `${Math.min(100, (left / total) * 100)}%` }]} /></View>
        <View style={styles.row}><Text style={styles.w}>{zone.street}</Text><Text style={styles.w}>hasta {hhmm(new Date(s.end))}</Text></View>
        <View style={styles.row}>
          <Text style={styles.w}>{s.mode === 'use' ? `Llevas ${duration(used)} de pago` : 'Pagado'}</Text>
          <Text style={[styles.w, { fontWeight: '800' }]}>{euros(live.cost)}</Text>
        </View>
      </View>
      {s.mode === 'time' && (
        <Button variant="dark" title={`+15 min · ${euros(Math.max(0, price(zone.kind, Math.min(rules.maxMinutes, s.minutes + 15)) - s.cost))}`}
          disabled={s.minutes >= rules.maxMinutes} onPress={extend} />
      )}
      <Button variant="ghost" title="Ir a mi coche andando" onPress={walk} />
      <Button variant={s.mode === 'use' ? 'primary' : 'ghost'} title={s.mode === 'use' ? `Parar y pagar ${euros(live.cost)}` : 'He vuelto · terminar'} onPress={stop} />
    </View>
  );
}

const styles = StyleSheet.create({
  ticket: { borderRadius: 24, padding: 20, gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  w: { color: '#fff', fontSize: 15 },
  plate: { borderWidth: 2, borderColor: '#fff', borderRadius: 6, paddingHorizontal: 6, fontWeight: '800' },
  big: { color: '#fff', fontSize: 64, fontWeight: '800', textAlign: 'center', marginTop: 8 },
  bar: { height: 8, borderRadius: 8, backgroundColor: 'rgba(255,255,255,.3)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#fff' },
});
