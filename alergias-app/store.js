// Datos guardados en el dispositivo: personas y productos consultados.
const KEY = 'traza-datos';
const OLD_KEY = 'perfil-alergias'; // perfil único de las primeras versiones
const MAX_HISTORY = 100;

const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

export function parse(raw, oldRaw) {
  const read = (text) => { try { return JSON.parse(text); } catch { return null; } };
  const data = read(raw);
  if (Array.isArray(data?.people) && Array.isArray(data?.history)) {
    return {
      people: data.people.filter((p) => p && typeof p === 'object').map((p) => ({
        id: String(p.id), name: String(p.name ?? ''), allergens: list(p.allergens), custom: list(p.custom), strict: p.strict === true,
      })),
      history: data.history.filter((h) => h?.code && h.product),
    };
  }
  const old = read(oldRaw);
  const people = old && (list(old.allergens).length || list(old.custom).length)
    ? [{ id: '1', name: '', allergens: list(old.allergens), custom: list(old.custom), strict: false }]
    : [];
  return { people, history: [] };
}

export function load() {
  try { return parse(localStorage.getItem(KEY), localStorage.getItem(OLD_KEY)); } catch { return parse(null, null); }
}

export function save(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; }
}

// Pone el producto el primero, conserva si era favorito y limita el historial.
export function remember(history, product, code, time) {
  const before = history.find((h) => h.code === code);
  const next = [{ code, product, time, fav: before?.fav ?? false }, ...history.filter((h) => h.code !== code)];
  let room = MAX_HISTORY;
  return next.filter((h) => h.fav || room-- > 0);
}

const CONTENT = ['ingredients_text', 'ingredients_text_es', 'ingredients_text_en', 'ingredients_text_fr', 'allergens_tags', 'traces_tags'];
export const hasChanged = (a, b) => CONTENT.some((k) => String(a[k] ?? '') !== String(b[k] ?? ''));
