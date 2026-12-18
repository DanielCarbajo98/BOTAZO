import type { LatLng } from '../lib/geo';

export interface Garage {
  id: string;
  name: string;
  coord: LatLng;
  eurosPerHour: number;
  capacity: number;
  /** Plazas libres: en producción, en tiempo real desde el operador. */
  free: number;
}

/** DATOS DE EJEMPLO: precios y plazas libres inventados. */
export const GARAGES: Garage[] = [
  { id: 'pilar', name: 'Parking Plaza del Pilar', coord: { latitude: 41.6560, longitude: -0.8790 }, eurosPerHour: 2.95, capacity: 900, free: 212 },
  { id: 'independencia', name: 'Parking Independencia', coord: { latitude: 41.6455, longitude: -0.8875 }, eurosPerHour: 2.7, capacity: 650, free: 48 },
  { id: 'salamero', name: 'Parking Plaza de Salamero', coord: { latitude: 41.6517, longitude: -0.8840 }, eurosPerHour: 2.4, capacity: 500, free: 131 },
  { id: 'granvia', name: 'Parking Gran Vía', coord: { latitude: 41.6400, longitude: -0.8890 }, eurosPerHour: 2.1, capacity: 420, free: 9 },
];
