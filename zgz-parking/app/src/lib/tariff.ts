/**
 * Reglas del estacionamiento regulado de Zaragoza.
 * Fuente: Z+M UTE, zmute.com (horarios, tarifas y anulación de denuncias, dic. 2026).
 *
 * Todo es configurable: cuando entre la ordenanza de pago por minuto (prevista 2027)
 * basta con cambiar la tarifa a { kind: 'perMinute' } sin tocar las pantallas.
 */

export type ZoneKind = 'blue' | 'orange';

export type Tariff =
  | { kind: 'steps'; points: [minutes: number, euros: number][] }
  | { kind: 'perMinute'; minMinutes: number; minEuros: number; eurosPerMinute: number };

export interface ZoneRules {
  name: string;
  code: string;
  maxMinutes: number;
  tariff: Tariff;
  /** Tiques de residente: [días, euros] */
  resident?: [days: number, euros: number][];
}

export const RULES: Record<ZoneKind, ZoneRules> = {
  blue: {
    name: 'Zona azul',
    code: 'ESRO',
    maxMinutes: 120,
    tariff: { kind: 'steps', points: [[25, 0.25], [60, 0.7], [120, 1.45]] },
  },
  orange: {
    name: 'Zona naranja',
    code: 'ESRE',
    maxMinutes: 60,
    tariff: { kind: 'steps', points: [[25, 0.25], [45, 0.75], [60, 1.15]] },
    resident: [[1, 0.7], [5, 2.5], [20, 10]],
  },
};

/** Franjas reguladas en minutos desde medianoche (lunes a viernes no festivos). */
export const WINDOWS: [number, number][] = [
  [9 * 60, 14 * 60],
  [17 * 60, 20 * 60],
];

export const MIN_MINUTES = 25;

const round5 = (v: number) => Math.round(v * 20) / 20;

/** Precio en euros de `minutes` minutos en una zona. Interpola entre los tramos oficiales. */
export function price(zone: ZoneKind, minutes: number): number {
  const t = RULES[zone].tariff;
  const m = Math.min(Math.max(minutes, 0), RULES[zone].maxMinutes);
  if (t.kind === 'perMinute') {
    return m <= t.minMinutes ? t.minEuros : round5(t.minEuros + (m - t.minMinutes) * t.eurosPerMinute);
  }
  const p = t.points;
  if (m <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) {
    const [m0, v0] = p[i - 1];
    const [m1, v1] = p[i];
    if (m <= m1) return round5(v0 + ((v1 - v0) * (m - m0)) / (m1 - m0));
  }
  return p[p.length - 1][1];
}

/* ---------------- Calendario ---------------- */

/** Domingo de Pascua (algoritmo anónimo gregoriano). */
export function easter(year: number): Date {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/** Festivos fijos: nacionales, Aragón (23-abr) y locales de Zaragoza (29-ene, 5-mar). */
export const FIXED_HOLIDAYS = ['01-01', '01-06', '01-29', '03-05', '04-23', '05-01', '08-15', '10-12', '11-01', '12-06', '12-08', '12-25'];
/** Fechas extra o traslados publicados cada año (AAAA-MM-DD). */
export const EXTRA_HOLIDAYS: string[] = [];

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function isHoliday(d: Date): boolean {
  const md = `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  if (FIXED_HOLIDAYS.includes(md) || EXTRA_HOLIDAYS.includes(ymd(d))) return true;
  const e = easter(d.getFullYear());
  const thu = new Date(e.getFullYear(), e.getMonth(), e.getDate() - 3);
  const fri = new Date(e.getFullYear(), e.getMonth(), e.getDate() - 2);
  return ymd(d) === ymd(thu) || ymd(d) === ymd(fri); // Jueves y Viernes Santo (Aragón)
}

export const isRegulatedDay = (d: Date) => d.getDay() > 0 && d.getDay() < 6 && !isHoliday(d);

/** Franjas reguladas a partir de `from` (la primera puede empezar en `from`). */
export function windowsFrom(from: Date, days = 14): [Date, Date][] {
  const out: [Date, Date][] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    if (!isRegulatedDay(d)) continue;
    for (const [a, b] of WINDOWS) {
      const s = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, a);
      const e = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, b);
      if (e > from) out.push([s < from ? from : s, e]);
    }
  }
  return out;
}

export interface EndInfo {
  /** Hora real en la que caduca el tique. */
  end: Date;
  /** Primer instante en que el tique empieza a consumirse. */
  firstCharged: Date;
  /** true si el tique atraviesa una pausa (14–17, noche, festivo). */
  crossesPause: boolean;
}

/** Calcula cuándo termina un tique de `minutes` minutos de pago comprado en `start`. */
export function endTime(start: Date, minutes: number): EndInfo {
  let rem = minutes;
  let first: Date | null = null;
  let crossesPause = false;
  for (const [s, e] of windowsFrom(start)) {
    first = first ?? s;
    const avail = (e.getTime() - s.getTime()) / 60000;
    if (rem <= avail) return { end: new Date(s.getTime() + rem * 60000), firstCharged: first, crossesPause };
    rem -= avail;
    crossesPause = true;
  }
  return { end: start, firstCharged: start, crossesPause: false };
}

/** Minutos regulados transcurridos entre `start` y `now` (los que cuentan para pagar). */
export function chargedMinutes(start: Date, now: Date): number {
  let m = 0;
  for (const [a, b] of windowsFrom(start, 40)) {
    if (a >= now) break;
    m += ((b < now ? b : now).getTime() - a.getTime()) / 60000;
  }
  return Math.max(0, Math.floor(m));
}

export type RegStatus =
  | { regulated: true; until: Date }
  | { regulated: false; from: Date | null };

export function regulationStatus(now: Date): RegStatus {
  const w = windowsFrom(now)[0];
  if (!w) return { regulated: false, from: null };
  return w[0] <= now ? { regulated: true, until: w[1] } : { regulated: false, from: w[0] };
}

/* ---------------- Denuncias ---------------- */

export type FineReason = 'excess' | 'noTicket' | 'residentYesterday';

/** Importe de anulación según motivo y minutos desde la denuncia; null si ya no se puede anular. */
export function fineCancellation(reason: FineReason, minutesSince: number, sameDay = true): number | null {
  if (minutesSince < 0 || !sameDay) return null;
  switch (reason) {
    case 'residentYesterday':
      return minutesSince <= 30 ? 3.5 : null;
    case 'excess':
      return minutesSince <= 30 ? 3.5 : 8;
    case 'noTicket':
      return 20;
  }
}

/* ---------------- Formato ---------------- */

export const euros = (v: number) => v.toFixed(2).replace('.', ',') + ' €';
export const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const duration = (m: number) =>
  m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`;
const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const dayName = (d: Date) => DAYS[d.getDay()];
export const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
/** "a las 17:30" u "el lunes a las 09:00" respecto a `now`. */
export const when = (d: Date, now: Date) => (sameDay(d, now) ? '' : `el ${dayName(d)} `) + `a las ${hhmm(d)}`;
