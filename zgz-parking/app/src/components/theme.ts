import { useColorScheme } from 'react-native';

const light = {
  bg: '#eef1f6', card: '#ffffff', ink: '#0d1220', mute: '#5b6478', line: '#e2e6ee',
  blueSoft: '#e6ecff', orangeSoft: '#fff0e5', freeSoft: '#e3f6ea',
};
const dark = {
  bg: '#0b0f1a', card: '#151b2b', ink: '#eef1f8', mute: '#9aa3b8', line: '#252d40',
  blueSoft: '#1b2756', orangeSoft: '#3a2411', freeSoft: '#123322',
};
export const brand = { blue: '#1546e8', orange: '#ff7a1a', orangeInk: '#c25000', ok: '#0f9d58', warn: '#d93025' };
export type Theme = typeof light & typeof brand;

export function useTheme(): Theme {
  return { ...(useColorScheme() === 'dark' ? dark : light), ...brand };
}

export const zoneColor = (k: 'blue' | 'orange') => (k === 'blue' ? brand.blue : brand.orange);
