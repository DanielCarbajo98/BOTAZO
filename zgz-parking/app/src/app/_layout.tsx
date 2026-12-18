import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { EXTEND_ACTION, cancelWarning, scheduleWarning, setupNotifications } from '../lib/notifications';
import { payments } from '../lib/payments';
import { price } from '../lib/tariff';
import { zoneById } from '../data/zones';
import { useStore } from '../store/useStore';

/** "+15 min" desde la notificación, sin abrir la app (como PayByPhone). */
async function extendFromNotification() {
  const st = useStore.getState();
  const s = st.session;
  if (!s || s.mode !== 'time') return;
  const zone = zoneById(s.zoneId);
  if (!zone) return;
  const extra = price(zone.kind, s.minutes + 15) - s.cost;
  const r = await payments.charge({ amount: Math.max(0, extra), method: st.method, concept: `Ampliación ${zone.street}` });
  if (!r.ok || st.extend(15) === null) return;
  await cancelWarning(s.notificationId);
  const after = useStore.getState().session;
  if (after) st.setNotification(await scheduleWarning(after));
}

export default function RootLayout() {
  useEffect(() => {
    setupNotifications().catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      if (r.actionIdentifier === EXTEND_ACTION) extendFromNotification();
    });
    return () => sub.remove();
  }, []);

  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
