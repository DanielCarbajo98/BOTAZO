export type LatLng = { latitude: number; longitude: number };

/** Ray casting: ¿está el punto dentro del polígono? */
export function inPolygon(p: LatLng, poly: LatLng[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    const cross = a.latitude > p.latitude !== b.latitude > p.latitude &&
      p.longitude < ((b.longitude - a.longitude) * (p.latitude - a.latitude)) / (b.latitude - a.latitude) + a.longitude;
    if (cross) inside = !inside;
  }
  return inside;
}

export function centroid(poly: LatLng[]): LatLng {
  const n = poly.length;
  return {
    latitude: poly.reduce((s, p) => s + p.latitude, 0) / n,
    longitude: poly.reduce((s, p) => s + p.longitude, 0) / n,
  };
}

/** Distancia en metros (haversine). */
export function distance(a: LatLng, b: LatLng): number {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad, dLng = (b.longitude - a.longitude) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
