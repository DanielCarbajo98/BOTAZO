import { ALLERGENS, allergenNames, isValidBarcode } from './allergens.js';
import { load, save, remember, hasChanged } from './store.js';
import { el, icon, judge, verdictBand, ingredientsNode } from './verdict.js';
import { LANGUAGES, cardFor } from './card.js';
import { renderCard } from './card-view.js';
import { encodePeople, decodePeople } from './transfer.js';

const API = 'https://world.openfoodfacts.org/api/v2/product/';
const FIELDS = ['code', 'lang', 'product_name', 'product_name_es', 'product_name_fr', 'brands', 'image_front_small_url',
  'ingredients_text', 'ingredients_text_es', 'ingredients_text_en', 'ingredients_text_fr', 'allergens_tags', 'traces_tags', 'last_modified_t'];
const TABS = ['escanear', 'historial', 'personas', 'tarjeta'];
const WORST = ['danger', 'unknown', 'warning', 'clear'];
const LABELS = { danger: 'No es apto', warning: 'Precaución', unknown: 'No se puede saber', clear: 'No se ha detectado' };
const STAR = 'M12 3.500l2.600 5.500 6 .800-4.400 4.200 1.100 6L12 17.100 6.700 20l1.100-6L3.400 9.800l6-.800z';

const $ = (id) => document.getElementById(id);
const data = load();
let shown = null;   // { product, code, note, changed, fromLabel }
let scanner = null;
let request = 0;
let editing = null; // id de la persona que se edita; '' si es nueva

const message = (text) => { $('message').textContent = text; };
const persist = () => save(data);
const nameOf = (p) => p.product_name_es || p.product_name || p.product_name_fr || 'Producto sin nombre';
const day = (ms) => new Date(ms).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const avoids = (p) => [...ALLERGENS.filter((a) => p.allergens.includes(a.id)).map((a) => a.name), ...p.custom].join(', ');

// --- Navegación ---
function route() {
  let tab = location.hash.slice(1);
  if (tab.startsWith('alergias=')) return receivePeople(tab.slice(9));
  if (!TABS.includes(tab)) tab = 'escanear';
  // La primera vez se empieza por guardar las alergias.
  if (!data.people.length) tab = 'personas';
  for (const t of TABS) $(t).hidden = t !== tab;
  for (const a of document.querySelectorAll('.tabs a')) {
    if (a.hash === `#${tab}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  if (tab !== 'escanear') stopScanner();
  if (tab !== 'personas') closeEditor();
  ({ escanear: renderScan, historial: renderHistory, personas: renderPeople, tarjeta: renderCardTab })[tab]();
  scrollTo(0, 0);
}
addEventListener('hashchange', route);

// --- Escanear ---
function renderScan() {
  const named = data.people.filter((p) => p.name);
  $('people-summary').textContent = data.people.length === 1
    ? `${named[0] ? `${named[0].name} evita` : 'Evitas'}: ${avoids(data.people[0])}.`
    : `Se comprueba para ${data.people.map((p) => p.name || 'ti').join(', ')}.`;
  if (shown) renderResult();
}

const scanLabel = (text) => { $('scan').querySelector('span').textContent = text; };
async function stopScanner() {
  const s = scanner;
  scanner = null;
  scanLabel('Escanear producto');
  if (!s) return;
  try { await s.stop(); } catch { /* ya estaba parada */ }
  try { s.clear(); } catch { /* sin nada que limpiar */ }
}

function clearResult() {
  request++; // descarta una búsqueda anterior que siga en curso
  shown = null;
  $('result').hidden = true;
  message('');
}

function newReader() {
  const F = Html5QrcodeSupportedFormats;
  return new Html5Qrcode('reader', { formatsToSupport: [F.EAN_13, F.EAN_8, F.UPC_A], useBarCodeDetectorIfSupported: true });
}

$('scan').addEventListener('click', async () => {
  if (scanner) return stopScanner();
  clearResult();
  const current = newReader();
  scanner = current;
  scanLabel('Cancelar');
  $('scan').disabled = true;
  try {
    await current.start({ facingMode: 'environment' },
      { fps: 10, qrbox: (w, h) => ({ width: Math.floor(w * 0.85), height: Math.floor(Math.max(50, h * 0.4)) }) },
      (code) => {
        if (scanner !== current || !isValidBarcode(code)) return;
        navigator.vibrate?.(60);
        stopScanner().then(() => lookup(code));
      }, () => {});
    // Se cambió de pestaña mientras arrancaba la cámara.
    if (scanner !== current) { try { await current.stop(); current.clear(); } catch { /* ya parada */ } }
  } catch {
    if (scanner === current) scanner = null;
    $('reader').replaceChildren();
    scanLabel('Escanear producto');
    message('No se pudo abrir la cámara. Revisa el permiso en el navegador o usa una foto o el número.');
    $('other').open = true;
  } finally {
    $('scan').disabled = false;
  }
});

$('photo-button').addEventListener('click', () => $('photo').click());
$('photo').addEventListener('change', async () => {
  const file = $('photo').files[0];
  $('photo').value = '';
  if (!file) return;
  await stopScanner();
  clearResult();
  const mine = request;
  message('Leyendo la foto…');
  const code = await readPhoto(file);
  if (mine !== request) return;
  if (code) lookup(code);
  else message('No se ha encontrado un código en la foto. Acércate más, con el código horizontal y bien enfocado.');
});

// El lector falla con fotos enormes o con fondos de color: se prueban recortes del centro
// a tamaño moderado, primero en blanco y negro y luego tal cual.
async function readPhoto(file) {
  let bitmap;
  try { bitmap = await createImageBitmap(file); } catch { return null; }
  for (const [crop, size] of [[1, 1000], [0.6, 1000], [0.4, 800], [1, 1800]]) {
    const w = bitmap.width * crop;
    const h = bitmap.height * crop;
    const scale = Math.min(1, size / Math.max(w, h));
    const canvas = el('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const draw = canvas.getContext('2d', { willReadFrequently: true });
    for (const mono of [true, false]) {
      draw.drawImage(bitmap, (bitmap.width - w) / 2, (bitmap.height - h) / 2, w, h, 0, 0, canvas.width, canvas.height);
      if (mono) blackAndWhite(draw, canvas.width, canvas.height);
      const blob = await new Promise((done) => canvas.toBlob(done, 'image/png'));
      const reader = newReader();
      try {
        const code = await reader.scanFile(new File([blob], 'codigo.png', { type: 'image/png' }), false);
        if (isValidBarcode(code)) return code;
      } catch { /* se prueba la siguiente variante */ } finally {
        try { reader.clear(); } catch { /* sin nada que limpiar */ }
        $('reader').replaceChildren();
      }
    }
  }
  return null;
}

// Separa tinta y fondo con el umbral de Otsu.
function blackAndWhite(draw, width, height) {
  const image = draw.getImageData(0, 0, width, height);
  const px = image.data;
  const count = new Array(256).fill(0);
  for (let i = 0; i < px.length; i += 4) {
    px[i] = Math.round(px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11);
    count[px[i]]++;
  }
  const total = px.length / 4;
  const sum = count.reduce((s, n, v) => s + n * v, 0);
  let below = 0, belowSum = 0, best = -1, limit = 127;
  for (let v = 0; v < 255; v++) {
    below += count[v];
    belowSum += count[v] * v;
    if (!below || below === total) continue;
    const gap = belowSum / below - (sum - belowSum) / (total - below);
    const score = below * (total - below) * gap * gap;
    if (score > best) { best = score; limit = v; }
  }
  for (let i = 0; i < px.length; i += 4) px[i] = px[i + 1] = px[i + 2] = px[i] > limit ? 255 : 0;
  draw.putImageData(image, 0, 0);
}

$('manual').addEventListener('submit', async (e) => {
  e.preventDefault();
  clearResult();
  const code = $('code').value.replace(/\s/g, '');
  if (!isValidBarcode(code)) return message('Ese número no es un código de barras válido. Revisa las cifras.');
  await stopScanner();
  lookup(code);
});

$('label-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  clearResult();
  const text = $('label-text').value.trim();
  if (!text) return message('Escribe o pega primero la lista de ingredientes.');
  await stopScanner();
  shown = { product: { product_name: 'Etiqueta escrita por ti', ingredients_text: text, lang: 'es' }, fromLabel: true };
  renderResult(true);
});

async function lookup(code) {
  clearResult();
  const mine = request;
  const saved = data.history.find((h) => h.code === code);
  message('Buscando el producto…');
  try {
    const res = await fetch(`${API}${code}.json?fields=${FIELDS.join(',')}`, { signal: AbortSignal.timeout(15000) });
    if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (mine !== request) return;
    if (!json.product) {
      $('code').value = code;
      $('other').open = true;
      return message(`El producto ${code} no está en la base de datos. Abajo puedes revisar los ingredientes de su etiqueta.`);
    }
    const product = Object.fromEntries(FIELDS.filter((k) => json.product[k] != null).map((k) => [k, json.product[k]]));
    shown = { product, code, changed: !!saved && hasChanged(saved.product, product) };
    data.history = remember(data.history, product, code, Date.now());
    persist();
    message('');
    renderResult(true);
  } catch {
    if (mine !== request) return;
    if (!saved) return message('No se pudo consultar el producto. Comprueba la conexión y vuelve a intentarlo.');
    message(`Sin conexión: esta es la ficha que guardaste el ${day(saved.time)}.`);
    shown = { product: saved.product, code };
    renderResult(true);
  }
}

function renderResult(scroll) {
  const { product, code, changed, fromLabel } = shown;
  const info = el('div', '', 'info');
  const head = el('div', '', 'product');
  if (/^https:\/\/images\.openfoodfacts\.org\//.test(product.image_front_small_url ?? '')) {
    const img = el('img');
    img.src = product.image_front_small_url;
    img.alt = '';
    img.addEventListener('error', () => img.remove());
    head.append(img);
  }
  const title = el('div');
  title.style.flex = '1';
  title.append(el('h3', nameOf(product)), el('p', product.brands, 'soft'));
  head.append(title);
  const entry = data.history.find((h) => h.code === code);
  if (entry) head.append(favButton(entry));
  if (changed) info.append(el('p', 'La ficha ha cambiado desde la última vez que lo miraste. Repasa los ingredientes.', 'change'));
  info.append(head);

  const block = (heading, content) => {
    const d = el('div');
    d.append(el('h4', heading), typeof content === 'string' ? el('p', content) : content);
    info.append(d);
  };
  const text = judge(product, data.people[0]).ingredients;
  block('Ingredientes', text ? ingredientsNode(text, data.people) : 'La ficha no los incluye.');
  if (!fromLabel) {
    block('Alérgenos en la ficha', allergenNames(product.allergens_tags).join(', ') || 'Ninguno apuntado');
    block('Trazas en la ficha', allergenNames(product.traces_tags).join(', ') || 'Ninguna apuntada');
    const source = el('p', product.last_modified_t ? `Ficha modificada el ${day(product.last_modified_t * 1000)}. ` : '', 'soft');
    const link = el('a', 'Ver o corregir en Open Food Facts');
    link.href = `https://world.openfoodfacts.org/product/${code}`;
    source.append(link);
    info.append(source);
  }
  $('result').replaceChildren(...data.people.map((p) => verdictBand(product, p, 'h2', data.people.length > 1)), info);
  $('result').hidden = false;
  if (scroll) $('result').scrollIntoView({ block: 'start' });
}

function favButton(entry) {
  const b = el('button', '', 'icon');
  b.type = 'button';
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}"/></svg>`;
  const paint = () => {
    b.setAttribute('aria-pressed', entry.fav);
    b.setAttribute('aria-label', `Favorito: ${nameOf(entry.product)}`);
  };
  b.addEventListener('click', () => { entry.fav = !entry.fav; persist(); paint(); });
  paint();
  return b;
}

// --- Productos ---
function renderHistory() {
  const fav = document.querySelector('[name=filter]:checked').value === 'fav';
  const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const q = fold($('search').value.trim());
  const items = data.history.filter((h) => (!fav || h.fav) && fold(`${nameOf(h.product)} ${h.product.brands ?? ''}`).includes(q));
  $('filters').hidden = !data.history.length;
  $('clear-history').hidden = !data.history.some((h) => !h.fav);
  $('history-empty').hidden = items.length > 0;
  $('history-empty').textContent = !data.history.length ? 'Aquí aparecerán los productos que escanees.'
    : q ? 'Ningún producto coincide con la búsqueda.' : 'Pulsa la estrella de un producto para tenerlo aquí.';
  $('history-list').replaceChildren(...items.map((h) => {
    const verdicts = data.people.map((p) => judge(h.product, p).status);
    const status = WORST.find((s) => verdicts.includes(s));
    const open = el('button', '', 'open');
    open.type = 'button';
    const dot = el('span', '', `dot ${status}`);
    dot.append(icon(status));
    const text = el('span');
    text.append(el('strong', nameOf(h.product)), el('small', [LABELS[status], h.product.brands, day(h.time)].filter(Boolean).join(' · ')));
    open.append(dot, text);
    open.addEventListener('click', () => { location.hash = 'escanear'; lookup(h.code); });
    const li = el('li', '', 'item');
    li.append(open, favButton(h));
    return li;
  }));
}
$('filters').addEventListener('input', renderHistory);
$('clear-history').addEventListener('click', () => {
  if (!confirm('¿Borrar el historial? Los favoritos se conservan.')) return;
  data.history = data.history.filter((h) => h.fav);
  persist();
  renderHistory();
});

// --- Alergias ---
for (const a of ALLERGENS) {
  const label = el('label', '', 'pick');
  const box = el('input');
  box.type = 'checkbox';
  box.value = a.id;
  label.append(box, el('span', a.name));
  $('allergens').append(label);
}

const peopleMessage = (text) => { $('people-message').textContent = text; $('people-message').hidden = !text; };

function renderPeople() {
  const first = !data.people.length;
  if (first && editing === null) openEditor(null);
  const open = editing !== null;
  $('people-title').textContent = first ? 'Empieza por tus alergias' : 'Alergias';
  $('people-list').hidden = open;
  $('people-actions').hidden = open;
  $('editor').hidden = !open;
  $('editor-intro').hidden = !first;
  $('cancel').hidden = first;
  $('remove').hidden = !editing;
  $('people-list').replaceChildren(...data.people.map((p) => {
    const b = el('button', '', 'open');
    b.type = 'button';
    const text = el('span');
    text.append(el('strong', p.name || 'Tú'), el('small', `${avoids(p)}${p.strict ? ' · también trazas' : ''}`));
    b.append(text, el('span', 'Editar', 'soft'));
    b.lastChild.style.flex = 'none';
    text.style.flex = '1';
    b.addEventListener('click', () => { peopleMessage(''); openEditor(p); renderPeople(); });
    const li = el('li', '', 'item');
    li.append(b);
    return li;
  }));
}

function openEditor(p) {
  editing = p?.id ?? '';
  for (const box of $('allergens').querySelectorAll('input')) box.checked = !!p?.allergens.includes(box.value);
  $('custom').value = p?.custom.join(', ') ?? '';
  $('strict').checked = !!p?.strict;
  $('name').value = p?.name ?? '';
  $('editor-error').hidden = true;
}
function closeEditor() { editing = null; }

$('add-person').addEventListener('click', () => { peopleMessage(''); openEditor(null); renderPeople(); });
$('cancel').addEventListener('click', () => { closeEditor(); renderPeople(); });
$('remove').addEventListener('click', () => {
  const p = data.people.find((x) => x.id === editing);
  if (!confirm(`¿Eliminar ${p.name ? `a ${p.name}` : 'estas alergias'}?`)) return;
  data.people = data.people.filter((x) => x !== p);
  if (!data.people.length) { shown = null; $('result').hidden = true; }
  persist();
  closeEditor();
  route();
});
$('editor').addEventListener('submit', (e) => {
  e.preventDefault();
  const fail = (text) => { $('editor-error').textContent = text; $('editor-error').hidden = false; };
  const person = {
    id: editing || String(Date.now()),
    name: $('name').value.trim(),
    allergens: [...$('allergens').querySelectorAll('input:checked')].map((i) => i.value),
    custom: $('custom').value.split(',').map((s) => s.trim()).filter(Boolean),
    strict: $('strict').checked,
  };
  if (!person.allergens.length && !person.custom.length) return fail('Elige al menos un alérgeno o escribe un ingrediente.');
  if (!person.name && data.people.some((p) => p.id !== editing && !p.name)) return fail('Ponle un nombre para distinguirla de las demás.');
  const first = !data.people.length;
  data.people = editing ? data.people.map((p) => (p.id === editing ? person : p)) : [...data.people, person];
  const ok = persist();
  navigator.storage?.persist?.().catch(() => {});
  closeEditor();
  if (first && ok) {
    message('Alergias guardadas. Ya puedes escanear.');
    if (location.hash === '#escanear') route(); else location.hash = 'escanear';
    return;
  }
  peopleMessage(ok ? 'Guardado.' : 'El navegador no permite guardar datos. Sal del modo privado para no tener que repetirlo.');
  renderPeople();
});

$('share-people').addEventListener('click', async () => {
  const url = `${location.origin}${location.pathname}#alergias=${encodePeople(data.people)}`;
  await share({ title: 'Alergias en Traza', text: 'Abre este enlace para guardar estas alergias en Traza:', url },
    () => peopleMessage('Enlace copiado. Contiene las alergias: envíalo solo a quien deba tenerlas.'));
});

function receivePeople(code) {
  history.replaceState(null, '', location.pathname); // que no quede en la barra ni en el historial
  const people = decodePeople(code);
  if (!people) alert('El enlace de alergias está incompleto. Pide que te lo envíen otra vez.');
  else if (confirm(`¿Guardar en este dispositivo?\n\n${people.map((p) => `${p.name || 'Sin nombre'}: ${avoids(p)}`).join('\n')}`)) {
    people.forEach((p, i) => {
      if (!p.name && data.people.length) p.name = `Persona ${data.people.length + 1}`;
      // Un mismo nombre se actualiza en vez de duplicarse.
      const same = data.people.findIndex((x) => x.name === p.name);
      const next = { ...p, id: same < 0 ? `${Date.now()}-${i}` : data.people[same].id };
      if (same < 0) data.people.push(next); else data.people[same] = next;
    });
    persist();
  }
  route();
}

// --- Tarjeta ---
for (const [id, l] of Object.entries(LANGUAGES)) $('card-lang').append(Object.assign(el('option', l.label), { value: id }));
$('card-lang').value = 'fr';
const currentCard = () => cardFor(data.people.find((p) => p.id === $('card-person').value) ?? data.people[0], $('card-lang').value);

function renderCardTab() {
  const keep = $('card-person').value;
  $('card-person').replaceChildren(...data.people.map((p) => Object.assign(el('option', p.name || 'Tú'), { value: p.id })));
  if (data.people.some((p) => p.id === keep)) $('card-person').value = keep;
  $('card-person-field').hidden = data.people.length < 2;
  paintCard();
}
function paintCard() {
  renderCard($('card'), currentCard());
  const person = data.people.find((p) => p.id === $('card-person').value);
  $('card-note').hidden = !person?.custom.length || $('card-lang').value === 'es';
}
$('card-person').addEventListener('change', paintCard);
$('card-lang').addEventListener('change', paintCard);
$('card-print').addEventListener('click', () => print());
$('card-share').addEventListener('click', () => {
  const c = currentCard();
  const b = $('card-share');
  share({ text: [c.title, c.avoid, ...c.items.map((i) => `• ${i}`), c.ask].join('\n') },
    () => { b.textContent = 'Copiado'; setTimeout(() => { b.textContent = 'Compartir'; }, 2000); });
});

async function share(content, copied) {
  if (navigator.share) {
    try { await navigator.share(content); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const text = [content.text, content.url].filter(Boolean).join('\n');
  try { await navigator.clipboard.writeText(text); copied(); } catch { prompt('Copia este texto:', text); }
}

route();
