import { describe, expect, it } from '@jest/globals';
import {
  chargedMinutes, easter, endTime, fineCancellation, isHoliday, price, regulationStatus,
} from '../src/lib/tariff';

const at = (s: string) => new Date(s); // hora local

describe('precio', () => {
  it('respeta los tramos oficiales de zona azul', () => {
    expect(price('blue', 25)).toBe(0.25);
    expect(price('blue', 60)).toBe(0.7);
    expect(price('blue', 120)).toBe(1.45);
    expect(price('blue', 10)).toBe(0.25); // mínimo
    expect(price('blue', 500)).toBe(1.45); // nunca pasa del máximo
  });
  it('respeta los tramos de zona naranja', () => {
    expect(price('orange', 45)).toBe(0.75);
    expect(price('orange', 60)).toBe(1.15);
  });
  it('interpola entre tramos redondeando a 5 céntimos', () => {
    expect(price('blue', 90)).toBe(1.1);
  });
});

describe('calendario', () => {
  it('calcula la Pascua', () => {
    expect(easter(2027).toDateString()).toBe(new Date(2027, 2, 28).toDateString());
  });
  it('conoce festivos fijos, locales y de Semana Santa', () => {
    expect(isHoliday(at('2026-10-12T10:00'))).toBe(true); // Pilar
    expect(isHoliday(at('2027-01-29T10:00'))).toBe(true); // San Valero
    expect(isHoliday(at('2027-03-25T10:00'))).toBe(true); // Jueves Santo 2027
    expect(isHoliday(at('2026-12-17T10:00'))).toBe(false);
  });
});

describe('fin del tique', () => {
  it('termina dentro de la misma franja', () => {
    expect(endTime(at('2026-12-17T10:00'), 60).end).toEqual(at('2026-12-17T11:00'));
  });
  it('se congela de 14 a 17', () => {
    const r = endTime(at('2026-12-17T13:30'), 60);
    expect(r.end).toEqual(at('2026-12-17T17:30'));
    expect(r.crossesPause).toBe(true);
    expect(r.firstCharged).toEqual(at('2026-12-17T13:30'));
  });
  it('si pagas en fin de semana empieza el lunes', () => {
    const r = endTime(at('2026-12-19T11:00'), 60); // sábado
    expect(r.firstCharged).toEqual(at('2026-12-21T09:00'));
    expect(r.end).toEqual(at('2026-12-21T10:00'));
  });
  it('salta el festivo del Pilar', () => {
    expect(endTime(at('2026-10-09T19:30'), 60).end).toEqual(at('2026-10-13T09:30')); // viernes → martes
  });
});

describe('minutos cobrados', () => {
  it('solo cuenta tiempo regulado', () => {
    expect(chargedMinutes(at('2026-12-17T13:30'), at('2026-12-17T17:10'))).toBe(40);
  });
});

describe('estado de regulación', () => {
  it('detecta la pausa de mediodía', () => {
    const s = regulationStatus(at('2026-12-17T15:00'));
    expect(s.regulated).toBe(false);
    if (!s.regulated) expect(s.from).toEqual(at('2026-12-17T17:00'));
  });
});

describe('anulación de denuncias', () => {
  it('aplica los importes de Z+M', () => {
    expect(fineCancellation('excess', 20)).toBe(3.5);
    expect(fineCancellation('excess', 45)).toBe(8);
    expect(fineCancellation('noTicket', 300)).toBe(20);
    expect(fineCancellation('residentYesterday', 40)).toBeNull();
    expect(fineCancellation('excess', 10, false)).toBeNull();
  });
});
