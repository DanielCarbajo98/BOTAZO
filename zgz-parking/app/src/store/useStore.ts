import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { zoneById } from '../data/zones';
import type { PaymentMethod } from '../lib/payments';
import { chargedMinutes, endTime, MIN_MINUTES, price, RULES } from '../lib/tariff';

export type Mode = 'time' | 'use' | 'resident';

export interface Session {
  id: string;
  zoneId: string;
  plate: string;
  mode: Mode;
  /** ms epoch */
  start: number;
  end: number;
  /** Minutos de pago comprados (o el máximo permitido en modo uso). */
  minutes: number;
  cost: number;
  reference?: string;
  notificationId?: string;
}

export interface HistoryItem {
  id: string;
  zoneId: string;
  plate: string;
  date: number;
  minutes: number;
  cost: number;
}

interface State {
  plates: string[];
  activePlate: number;
  method: PaymentMethod;
  resident: boolean;
  warnBefore: boolean;
  session: Session | null;
  history: HistoryItem[];
  addPlate(p: string): void;
  removePlate(i: number): void;
  setActivePlate(i: number): void;
  setMethod(m: PaymentMethod): void;
  setResident(v: boolean): void;
  setWarnBefore(v: boolean): void;
  startSession(s: Omit<Session, 'id'>): void;
  setNotification(id?: string): void;
  /** Amplía un tique de tiempo fijo. Devuelve el sobrecoste o null si llega al máximo. */
  extend(minutes: number): number | null;
  stop(now: Date): HistoryItem | null;
}

/** Coste final de una sesión al pararla. */
export function finalCost(s: Session, now: Date): { minutes: number; cost: number } {
  if (s.mode !== 'use') return { minutes: s.minutes, cost: s.cost };
  const zone = zoneById(s.zoneId)!;
  const used = Math.min(chargedMinutes(new Date(s.start), now), RULES[zone.kind].maxMinutes);
  return { minutes: used, cost: price(zone.kind, Math.max(MIN_MINUTES, used)) };
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      plates: [],
      activePlate: 0,
      method: 'Apple Pay',
      resident: false,
      warnBefore: true,
      session: null,
      history: [],
      addPlate: (p) => {
        const plate = p.toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (!plate || get().plates.includes(plate)) return;
        set((s) => ({ plates: [...s.plates, plate], activePlate: s.plates.length }));
      },
      removePlate: (i) => set((s) => ({ plates: s.plates.filter((_, j) => j !== i), activePlate: 0 })),
      setActivePlate: (i) => set({ activePlate: i }),
      setMethod: (method) => set({ method }),
      setResident: (resident) => set({ resident }),
      setWarnBefore: (warnBefore) => set({ warnBefore }),
      startSession: (s) => set({ session: { ...s, id: Date.now().toString(36) } }),
      setNotification: (notificationId) => set((st) => (st.session ? { session: { ...st.session, notificationId } } : {})),
      extend: (minutes) => {
        const s = get().session;
        if (!s || s.mode !== 'time') return null;
        const zone = zoneById(s.zoneId)!;
        const max = RULES[zone.kind].maxMinutes;
        const next = Math.min(max, s.minutes + minutes);
        if (next === s.minutes) return null;
        const cost = price(zone.kind, next);
        const extra = Math.round((cost - s.cost) * 100) / 100;
        set({ session: { ...s, minutes: next, cost, end: endTime(new Date(s.start), next).end.getTime() } });
        return extra;
      },
      stop: (now) => {
        const s = get().session;
        if (!s) return null;
        const { minutes, cost } = finalCost(s, now);
        const item: HistoryItem = { id: s.id, zoneId: s.zoneId, plate: s.plate, date: s.start, minutes, cost };
        set((st) => ({ session: null, history: [item, ...st.history].slice(0, 100) }));
        return item;
      },
    }),
    { name: 'cierzo', storage: createJSONStorage(() => AsyncStorage), version: 1 },
  ),
);
