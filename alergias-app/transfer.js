// Pasa las alergias a otro dispositivo dentro del enlace. Van tras la almohadilla (#),
// que el navegador no envía al servidor.
import { ALLERGENS } from './allergens.js';

export function encodePeople(people) {
  const bytes = new TextEncoder().encode(JSON.stringify(people.map((p) => [p.name, p.allergens, p.custom, p.strict ? 1 : 0])));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

// Devuelve null si el enlace está dañado: una lista a medias sería peligrosa.
export function decodePeople(code) {
  try {
    const raw = atob(code.replaceAll('-', '+').replaceAll('_', '/'));
    const rows = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
    const people = rows.map(([name, allergens, custom, strict]) => {
      if (typeof name !== 'string' || !custom.every((c) => typeof c === 'string')
        || !allergens.every((id) => ALLERGENS.some((a) => a.id === id)) || !(allergens.length + custom.length)) throw new Error('perfil');
      return { name: name.slice(0, 30), allergens, custom, strict: strict === 1 };
    });
    return people.length ? people : null;
  } catch { return null; }
}
