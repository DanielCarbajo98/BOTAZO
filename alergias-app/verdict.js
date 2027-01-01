// Pinta veredictos e ingredientes. Lo comparten la app y la portada.
import { evaluate, highlights } from './allergens.js';

export const el = (tag, text, className) => {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (className) n.className = className;
  return n;
};

const ICONS = {
  danger: 'M7 7l10 10M17 7L7 17', warning: 'M12 6v7M12 17.5v.5',
  unknown: 'M8.5 9a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1-1.5 2M12 17.5v.5', clear: 'M6.5 12.5l3.5 3.5 7.5-8',
};
export function icon(status) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', ICONS[status]);
  svg.append(path);
  return svg;
}

export function judge(product, person) {
  const r = evaluate(product, person);
  const who = person.name || 'ti';
  // Con «evitar trazas», cualquier sospecha cuenta como no apto.
  const status = r.status === 'warning' && person.strict ? 'danger' : r.status;
  const title = {
    danger: `No es apto para ${who}`,
    warning: r.mayContain.length ? 'Puede contener trazas' : 'Precaución',
    unknown: 'No se puede saber',
    clear: 'No se ha detectado',
  }[status];
  const lines = [];
  if (r.contains.length) lines.push(`Contiene: ${r.contains.map((c) => c.name).join(', ')}.`);
  if (r.mayContain.length) lines.push(`Trazas de: ${r.mayContain.map((c) => c.name).join(', ')}.`);
  lines.push(...r.missing);
  if (status === 'clear') lines.push('Confírmalo en la etiqueta: la ficha puede estar incompleta.');
  return { status, title, lines, ingredients: r.ingredients };
}

export function verdictBand(product, person, heading = 'h2', several = false) {
  const v = judge(product, person);
  const band = el('div', '', `verdict ${v.status}`);
  const text = el('div');
  if ((person.name || several) && v.status !== 'danger') text.append(el('p', `Para ${person.name || 'ti'}`, 'who'));
  text.append(el(heading, v.title), ...v.lines.map((l) => el('p', l)));
  band.append(icon(v.status), text);
  return band;
}

export function ingredientsNode(text, people) {
  const clean = text.replaceAll('_', '');
  const p = el('p', '', 'ingredients');
  const all = { allergens: [...new Set(people.flatMap((x) => x.allergens))], custom: [...new Set(people.flatMap((x) => x.custom))] };
  let at = 0;
  for (const [start, end, name] of highlights(clean, all)) {
    const mark = el('mark', clean.slice(start, end));
    mark.title = name;
    p.append(clean.slice(at, start), mark);
    at = end;
  }
  p.append(clean.slice(at));
  return p;
}
