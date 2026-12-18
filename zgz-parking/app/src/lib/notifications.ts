import * as Notifications from 'expo-notifications';
import { zoneById } from '../data/zones';
import type { Session } from '../store/useStore';
import { chargedMinutes, endTime, hhmm } from './tariff';

export const EXTEND_ACTION = 'extend-15';
export const TICKET_CATEGORY = 'ticket';

export async function setupNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  await Notifications.setNotificationCategoryAsync(TICKET_CATEGORY, [
    { identifier: EXTEND_ACTION, buttonTitle: '+15 min', options: { opensAppToForeground: false } },
  ]);
}

export async function ensurePermission(): Promise<boolean> {
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Programa el aviso 10 minutos de pago antes del final (respetando las pausas). */
export async function scheduleWarning(s: Session): Promise<string | undefined> {
  if (s.mode === 'resident') return undefined;
  const start = new Date(s.start);
  const warnAt = endTime(start, Math.max(0, s.minutes - 10)).end;
  if (warnAt.getTime() <= Date.now() || chargedMinutes(start, new Date()) >= s.minutes - 10) return undefined;
  if (!(await ensurePermission())) return undefined;
  const street = zoneById(s.zoneId)?.street ?? '';
  return Notifications.scheduleNotificationAsync({
    content: {
      title: s.mode === 'time' ? 'Te quedan 10 minutos' : 'Llegas al máximo en 10 minutos',
      body: s.mode === 'time'
        ? `${s.plate} en ${street}. Termina a las ${hhmm(new Date(s.end))}.`
        : `Mueve el coche o para el aparcamiento en ${street}.`,
      categoryIdentifier: s.mode === 'time' ? TICKET_CATEGORY : undefined,
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: warnAt },
  });
}

export async function cancelWarning(id?: string) {
  if (id) await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}
