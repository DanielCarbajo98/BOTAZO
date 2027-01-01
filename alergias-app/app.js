import { ALLERGENS, evaluate, allergenNames, isValidBarcode } from './allergens.js';

const API = 'https://world.openfoodfacts.org/api/v2/product/';
const FIELDS = ['code', 'lang', 'product_name', 'product_name_es', 'product_name_fr', 'brands', 'image_front_small_url',
  'ingredients_text', 'ingredients_text_es', 'ingredients_text_en', 'ingredients_text_fr', 'allergens_tags', 'traces_tags'].join(',');
const STORE = 'perfil-alergias';
const VERDICTS = {
  danger: 'No es apto para ti',
  warning: 'Precaución',
  unknown: 'No se puede saber',
  clear: 'No se han detectado tus alérgenos',
};

const $ = (id) => document.getElementById(id);
const el = (tag, text, className) => {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (className) n.className = className;
  return n;
};

let profile = loadProfile();
let product = null;
let scanner = null;
let request = 0;

function loadProfile() {
  try {
    const p = JSON.parse(localStorage.getItem(STORE));
    if (Array.isArray(p?.allergens) && Array.isArray(p?.custom)) return p;
  } catch { /* perfil dañado o almacenamiento bloqueado: se empieza de cero */ }
  return { allergens: [], custom: [] };
}

const hasProfile = () => profile.allergens.length + profile.custom.length > 0;

function renderProfile() {
  const names = ALLERGENS.filter((a) => profile.allergens.includes(a.id)).map((a) => a.name);
  $('summary').textContent = [...names, ...profile.custom].join(', ') || 'sin configurar';
}

for (const a of ALLERGENS) {
  const label = el('label');
  const box = el('input');
  box.type = 'checkbox';
  box.value = a.id;
  box.checked = profile.allergens.includes(a.id);
  label.append(box, a.name);
  $('allergens').append(label);
}
$('custom').value = profile.custom.join(', ');
$('profile').open = !hasProfile();
renderProfile();

$('save').addEventListener('click', () => {
  profile = {
    allergens: [...document.querySelectorAll('#allergens input:checked')].map((i) => i.value),
    custom: $('custom').value.split(',').map((s) => s.trim()).filter(Boolean),
  };
  let saved = true;
  try { localStorage.setItem(STORE, JSON.stringify(profile)); } catch { saved = false; }
  renderProfile();
  $('profile').open = !hasProfile();
  if (!hasProfile()) message('Marca al menos una alergia o añade un ingrediente.');
  else message(saved ? '' : 'El navegador no permite guardar: tendrás que marcarlas otra vez la próxima vez.');
  if (product) hasProfile() ? renderResult() : ($('result').hidden = true);
});

function message(text) { $('message').textContent = text; }

function requireProfile() {
  if (hasProfile()) return true;
  $('profile').open = true;
  message('Primero marca tus alergias y pulsa Guardar.');
  return false;
}

async function stopScanner() {
  const s = scanner;
  scanner = null;
  $('scan').textContent = 'Escanear código de barras';
  if (s) {
    try { await s.stop(); } catch { /* ya estaba parada */ }
    s.clear();
  }
}

$('scan').addEventListener('click', async () => {
  if (scanner) return stopScanner();
  if (!requireProfile()) return;
  request++; // descarta una búsqueda anterior que siga en curso
  product = null;
  $('result').hidden = true;
  message('');
  const F = Html5QrcodeSupportedFormats;
  const current = new Html5Qrcode('reader', {
    formatsToSupport: [F.EAN_13, F.EAN_8, F.UPC_A],
    useBarCodeDetectorIfSupported: true,
  });
  scanner = current;
  $('scan').textContent = 'Cancelar';
  $('scan').disabled = true;
  try {
    await current.start({ facingMode: 'environment' },
      { fps: 10, qrbox: (w, h) => ({ width: Math.floor(w * 0.85), height: Math.floor(Math.max(50, h * 0.4)) }) },
      (code) => {
        if (scanner !== current || !isValidBarcode(code)) return;
        stopScanner().then(() => lookup(code));
      }, () => {});
  } catch {
    scanner = null;
    $('reader').replaceChildren();
    $('scan').textContent = 'Escanear código de barras';
    message('No se pudo abrir la cámara. Revisa el permiso del navegador (hace falta HTTPS) o escribe el número.');
  } finally {
    $('scan').disabled = false;
  }
});

$('manual').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!requireProfile()) return;
  const code = $('code').value.replace(/\s/g, '');
  if (!isValidBarcode(code)) {
    request++;
    $('result').hidden = true;
    return message('Ese número no es un código de barras válido. Revisa las cifras.');
  }
  await stopScanner();
  lookup(code);
});

async function lookup(code) {
  const mine = ++request;
  product = null;
  $('result').hidden = true;
  $('code').value = code;
  message('Buscando el producto…');
  try {
    const res = await fetch(`${API}${code}.json?fields=${FIELDS}`, { signal: AbortSignal.timeout(15000) });
    if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (mine !== request) return;
    if (!data.product) return message(`El producto ${code} no está en la base de datos. Lee la etiqueta del envase.`);
    product = data.product;
    message('');
    renderResult();
  } catch {
    if (mine === request) message('No se pudo consultar el producto. Comprueba la conexión y vuelve a intentarlo.');
  }
}

function renderResult() {
  const r = evaluate(product, profile);
  const verdict = el('div', '', `verdict ${r.status}`);
  verdict.append(el('h2', r.status === 'warning' && r.mayContain.length ? 'Puede contener trazas' : VERDICTS[r.status]));
  if (r.contains.length) verdict.append(el('p', `Contiene: ${r.contains.map((c) => c.word && c.word !== c.name.toLowerCase() ? `${c.name} (${c.word})` : c.name).join(', ')}`));
  if (r.mayContain.length) verdict.append(el('p', `Trazas de: ${r.mayContain.map((c) => c.name).join(', ')}`));
  for (const m of r.missing) verdict.append(el('p', m));
  if (r.status !== 'danger') verdict.append(el('p', 'Confírmalo en la etiqueta antes de consumirlo.'));

  const body = el('div', '', 'body');
  const head = el('div', '', 'product');
  if (/^https:\/\/images\.openfoodfacts\.org\//.test(product.image_front_small_url ?? '')) {
    const img = el('img');
    img.src = product.image_front_small_url;
    img.alt = '';
    head.append(img);
  }
  const title = el('div');
  title.append(el('h3', product.product_name_es || product.product_name || product.product_name_fr || 'Producto sin nombre'),
    el('p', product.brands, 'muted'));
  head.append(title);
  body.append(head);
  const block = (heading, text) => body.append(el('h4', heading), el('p', text));
  block('Alérgenos registrados', allergenNames(product.allergens_tags).join(', ') || 'Ninguno registrado');
  block('Trazas registradas', allergenNames(product.traces_tags).join(', ') || 'Ninguna registrada');
  block('Ingredientes', r.ingredients.replaceAll('_', '') || 'Sin datos');

  $('result').replaceChildren(verdict, body);
  $('result').hidden = false;
  $('result').scrollIntoView({ block: 'start' });
}
