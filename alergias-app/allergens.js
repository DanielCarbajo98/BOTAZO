// Lógica de detección, sin DOM ni red, para poder probarla aislada.
// Regla general: ante la duda, avisar. Nunca se afirma que un producto es seguro.

// Los 14 alérgenos de declaración obligatoria en la UE (Reglamento 1169/2011).
// `tag` es el identificador de Open Food Facts; `words`, términos ES/EN/FR ya sin tildes.
export const ALLERGENS = [
  { id: 'gluten', name: 'Gluten', tag: 'en:gluten', words: ['gluten', 'trigo', 'cebada', 'centeno', 'avena', 'espelta', 'kamut', 'triticale', 'semola', 'cuscus', 'bulgur', 'seitan', 'malta', 'wheat', 'barley', 'rye', 'oat', 'spelt', 'semolina', 'malt', 'couscous', 'ble', 'froment', 'orge', 'seigle', 'avoine', 'epeautre', 'semoule', 'boulgour'] },
  { id: 'crustaceans', name: 'Crustáceos', tag: 'en:crustaceans', words: ['crustaceo', 'gamba', 'langostino', 'cangrejo', 'langosta', 'bogavante', 'cigala', 'camaron', 'krill', 'surimi', 'crustacean', 'shrimp', 'prawn', 'crab', 'lobster', 'crayfish', 'crustace', 'crevette', 'crabe', 'homard', 'langouste', 'langoustine', 'ecrevisse'] },
  { id: 'eggs', name: 'Huevo', tag: 'en:eggs', words: ['huevo', 'ovoalbumina', 'albumina', 'ovomucoide', 'yema', 'clara', 'mayonesa', 'lisozima', 'e1105', 'egg', 'albumin', 'albumen', 'mayonnaise', 'lysozyme', 'oeuf', 'albumine'] },
  { id: 'fish', name: 'Pescado', tag: 'en:fish', words: ['pescado', 'atun', 'salmon', 'bacalao', 'merluza', 'anchoa', 'boqueron', 'sardina', 'caballa', 'trucha', 'surimi', 'fish', 'tuna', 'cod', 'hake', 'anchovy', 'anchovies', 'sardine', 'mackerel', 'trout', 'poisson', 'thon', 'saumon', 'cabillaud', 'morue', 'merlu', 'colin', 'lieu noir', 'anchois', 'maquereau', 'truite', 'hareng'] },
  { id: 'peanuts', name: 'Cacahuete', tag: 'en:peanuts', words: ['cacahuete', 'cacahuate', 'mani', 'peanut', 'groundnut', 'arachide', 'cacahouete'] },
  { id: 'soybeans', name: 'Soja', tag: 'en:soybeans', words: ['soja', 'soya', 'tofu', 'edamame', 'tempeh', 'miso', 'soy', 'soybean'] },
  { id: 'milk', name: 'Leche', tag: 'en:milk', words: ['leche', 'lacteo', 'lactea', 'lactosa', 'lactosuero', 'suero lacteo', 'caseina', 'caseinato', 'lactoalbumina', 'lactoglobulina', 'mantequilla', 'nata', 'queso', 'yogur', 'kefir', 'cuajada', 'milk', 'lactose', 'whey', 'casein', 'caseinate', 'butter', 'buttermilk', 'cream', 'cheese', 'yogurt', 'yoghurt', 'ghee', 'lait', 'laitier', 'laitiere', 'lactoserum', 'beurre', 'babeurre', 'creme', 'fromage', 'yaourt', 'caseine', 'emmental', 'mozzarella', 'parmesan', 'mascarpone', 'ricotta'] },
  { id: 'nuts', name: 'Frutos de cáscara', tag: 'en:nuts', words: ['frutos de cascara', 'frutos secos', 'almendra', 'avellana', 'nuez', 'nueces', 'anacardo', 'pistacho', 'pacana', 'macadamia', 'praline', 'mazapan', 'nut', 'almond', 'hazelnut', 'walnut', 'cashew', 'pistachio', 'pecan', 'marzipan', 'fruits a coque', 'fruit a coque', 'amande', 'noisette', 'noix', 'cajou', 'pistache', 'massepain'] },
  // Alergia concreta a la nuez (de nogal). Incluye la pacana por su alta reactividad cruzada.
  // `group`: si solo consta el grupo general, no se puede descartar y se avisa.
  { id: 'walnut', name: 'Nuez', tag: 'en:walnuts', group: 'nuts', words: ['nuez', 'nueces', 'nogal', 'pacana', 'pecan', 'pecana', 'walnut', 'noix'], except: /(?:nuez|nueces|noix) (?:de |del |du )?(?:brasil|bresil|cajou|macadamia|anacardo|caju|para)(?![a-z])/g },
  { id: 'celery', name: 'Apio', tag: 'en:celery', words: ['apio', 'apionabo', 'celery', 'celeriac', 'celeri'] },
  { id: 'mustard', name: 'Mostaza', tag: 'en:mustard', words: ['mostaza', 'mustard', 'moutarde'] },
  { id: 'sesame', name: 'Sésamo', tag: 'en:sesame-seeds', words: ['sesamo', 'ajonjoli', 'tahini', 'tahin', 'sesame'] },
  { id: 'sulphites', name: 'Sulfitos', tag: 'en:sulphur-dioxide-and-sulphites', words: ['sulfito', 'bisulfito', 'metabisulfito', 'dioxido de azufre', 'anhidrido sulfuroso', 'sulphite', 'sulfite', 'bisulphite', 'bisulfite', 'metabisulphite', 'metabisulfite', 'sulphur dioxide', 'sulfur dioxide', 'e220', 'e221', 'e222', 'e223', 'e224', 'e225', 'e226', 'e227', 'e228', 'disulfite', 'anhydride sulfureux', 'dioxyde de soufre', 'dioxyde de sulfure'] },
  { id: 'lupin', name: 'Altramuces', tag: 'en:lupin', words: ['altramuz', 'altramuces', 'lupino', 'lupin'] },
  { id: 'molluscs', name: 'Moluscos', tag: 'en:molluscs', words: ['molusco', 'mejillon', 'almeja', 'ostra', 'calamar', 'pulpo', 'sepia', 'vieira', 'berberecho', 'caracol', 'mollusc', 'mollusk', 'mussel', 'clam', 'oyster', 'squid', 'octopus', 'scallop', 'cuttlefish', 'mollusque', 'moule', 'huitre', 'calmar', 'encornet', 'poulpe', 'seiche', 'palourde', 'bulot', 'escargot', 'saint jacques'] },
];

// Expresiones que contienen una palabra de la lista pero no son ese alérgeno.
const NOT_ALLERGENS = [
  'leche de coco', 'crema de coco', 'coconut milk', 'coconut cream',
  'mantequilla de cacao', 'cocoa butter', 'leche de arroz', 'rice milk',
  'nuez moscada', 'nueces moscadas', 'nuez de cola', 'cola nut', 'kola nut', 'sin gluten', 'gluten free',
  'leche de avena', 'oat milk', 'leche de soja', 'soy milk',
  'leche de almendras', 'almond milk', 'peanut butter',
  'trigo sarraceno', 'ble noir', 'cream of tartar', 'creme de tartre',
  'lait de noix de coco', 'creme de noix de coco', 'lait de coco', 'creme de coco', 'noix de coco',
  'beurre de cacao', 'lait de riz', 'noix de muscade', 'noix muscade', 'noix de cola', 'noix de kola',
  'noix de jambon', 'noix de veau', 'sans gluten', 'noix de saint jacques',
  'lait d avoine', 'lait de soja', 'lait d amande', 'beurre de cacahuete',
];
// Bebidas y cremas vegetales: no son lácteos, pero su ingrediente sí cuenta.
const KEEP = {
  'leche de avena': 'avena', 'oat milk': 'oat', 'leche de soja': 'soja', 'soy milk': 'soy',
  'leche de almendras': 'almendra', 'almond milk': 'almond', 'peanut butter': 'peanut',
  'lait d avoine': 'avoine', 'lait de soja': 'soja', 'lait d amande': 'amande',
  'beurre de cacahuete': 'cacahuete', 'noix de saint jacques': 'saint jacques',
};

export function normalize(text) {
  return String(text ?? '')
    .toLowerCase()
    .replaceAll('œ', 'oe').replaceAll('æ', 'ae') // NFD no separa las ligaduras
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\be[\s-](\d{3,4})/g, 'e$1') // "E-223" -> "e223"
    .replace(/_/g, '')                     // OFF marca alérgenos como _leche_
    .replace(/[^a-z0-9.;\n]+/g, ' ')
    .trim();
}

function wordRegex(word) {
  // Admite plurales simples: huevo/huevos, mejillon/mejillones.
  return new RegExp(`(?<![a-z0-9])${word}(?:s|es)?(?![a-z0-9])`);
}

function mask(text) {
  return NOT_ALLERGENS.reduce(
    (t, phrase) => t.replaceAll(phrase, KEEP[phrase] ?? ' '), text);
}

// Separa lo que el fabricante declara como posible traza del resto.
function splitTraces(text) {
  const traces = [];
  const main = text.replace(
    /(?:puede(?:n)? contener|trazas?|may (?:also )?contain|traces?|(?:peut|peuvent) (?:egalement |aussi )?contenir|susceptibles? de contenir|presence (?:eventuelle|possible))(?![a-z])[^.;\n]*/g,
    (m) => { traces.push(m); return ' '; });
  return { main, traces: traces.join(' . ') };
}

const tagText = (tag) => mask(normalize(tag.replace(/^[a-z]{2,3}:/, '').replaceAll('-', ' ')));

function findIn(text, words) {
  return words.find((w) => wordRegex(w).test(text));
}

// Los campos por idioma de Open Food Facts a veces traen otro idioma o texto basura,
// así que se comprueba el contenido en vez de fiarse del nombre del campo.
const LANGUAGE_HINTS = {
  es: 'agua azucar azucares sal aceite harina leche trigo almidon jarabe zumo arroz vinagre acido huevo huevos conservador emulgente aromas especias y con maiz cebolla ajo',
  en: 'water sugar salt oil flour milk wheat starch syrup juice rice vinegar acid egg eggs preservative emulsifier flavouring flavourings flavoring spices and with corn onion garlic',
  fr: 'eau sucre sel huile farine lait ble amidon sirop jus riz vinaigre acide oeuf oeufs conservateur emulsifiant aromes epices et avec mais oignon ail poudre',
  pt: 'agua acucar acucares sal oleo farinha leite trigo amido xarope sumo arroz vinagre acido ovo ovos conservante emulsionante aromas especiarias e com milho cebola alho',
  it: 'acqua zucchero sale olio farina latte grano frumento amido sciroppo succo riso aceto acido uovo uova conservante emulsionante aromi spezie e con mais cipolla aglio',
  de: 'wasser zucker salz ol mehl milch weizen starke sirup saft reis essig saure ei eier konservierungsstoff emulgator aromen gewurze und mit mais zwiebel knoblauch',
};
const HINTS = Object.entries(LANGUAGE_HINTS).map(([lang, w]) => [lang, new Set(w.split(' '))]);

// Devuelve 'es', 'en', 'fr' o null. `declared` solo sirve para desempatar.
function readableLanguage(text, declared) {
  const words = new Set(normalize(text).split(/[^a-z0-9]+/));
  const scores = HINTS.map(([lang, set]) => [lang, [...words].filter((w) => set.has(w)).length]);
  const max = Math.max(...scores.map(([, n]) => n));
  if (!max) return null;
  const best = scores.filter(([, n]) => n === max).map(([lang]) => lang);
  const lang = best.length === 1 ? best[0] : best.find((l) => l === declared);
  return ['es', 'en', 'fr'].includes(lang) ? lang : null;
}

/**
 * status:
 *  - danger:  contiene algo del perfil
 *  - warning: posibles trazas, o consta el grupo general del alérgeno
 *  - unknown: faltan datos para decidir
 *  - clear:   no se ha encontrado nada (no equivale a "seguro")
 */
export function evaluate(product, profile) {
  const ids = profile.allergens ?? [];
  const custom = (profile.custom ?? []).map((name) => ({
    id: `custom:${name}`, name, words: [normalize(name).replace(/[.;\n]/g, '')], custom: true,
  })).filter((c) => c.words[0]);
  const selected = [...ALLERGENS.filter((a) => ids.includes(a.id)), ...custom];

  const texts = [
    [product.ingredients_text_es, 'es'],
    [product.ingredients_text_en, 'en'],
    [product.ingredients_text_fr, 'fr'],
    [product.ingredients_text, product.lang],
  ].filter(([text]) => text?.trim());
  const inLanguage = (lang) => texts.find(([t, declared]) => readableLanguage(t, declared) === lang)?.[0];
  const es = inLanguage('es');
  const en = inLanguage('en');
  const fr = inLanguage('fr');
  const all = [...new Set(texts.map(([text]) => text))].join('\n');
  const { main, traces } = splitTraces(mask(normalize(all)));

  const find = (text, a) => findIn(a.except ? text.replace(a.except, ' ') : text, a.words);
  const inTags = (tags, a) => (tags ?? []).some((t) => t === a.tag || find(tagText(t), a));

  const contains = [];
  const mayContain = [];
  const related = [];
  for (const a of selected) {
    const word = find(main, a);
    const group = ALLERGENS.find((g) => g.id === a.group);
    if (word || inTags(product.allergens_tags, a)) contains.push({ name: a.name, word });
    else if (find(traces, a) || inTags(product.traces_tags, a)) mayContain.push({ name: a.name });
    else if (group && (find(main, group) || inTags(product.allergens_tags, group))) {
      related.push(`Lleva ${group.name.toLowerCase()}: no se puede descartar ${a.name.toLowerCase()}.`);
    } else if (group && (find(traces, group) || inTags(product.traces_tags, group))) {
      mayContain.push({ name: `${group.name} (podría incluir ${a.name.toLowerCase()})` });
    }
  }

  // Sin lista de ingredientes en un idioma que sepamos leer no se puede descartar nada.
  const missing = [];
  if (!all) missing.push('No hay lista de ingredientes registrada.');
  else if (!es && !en && !fr) missing.push('La lista de ingredientes no se reconoce como español, inglés o francés.');
  else if (custom.length && !es) missing.push('Sin ingredientes en español no se pueden buscar los que has añadido a mano.');

  let status = 'clear';
  if (contains.length) status = 'danger';
  else if (mayContain.length || related.length) status = 'warning';
  else if (missing.length || !selected.length) status = 'unknown';
  return { status, contains, mayContain, missing: [...related, ...missing], ingredients: es || en || fr || product.ingredients_text || '' };
}

// Posiciones [inicio, fin, nombre] de los términos del perfil dentro del texto original.
// Solo sirve para subrayar el motivo: el veredicto lo decide evaluate().
export function highlights(text, profile) {
  let folded = '';
  const origin = [];
  [...text].reduce((pos, ch) => {
    const plain = ch.toLowerCase().replace('œ', 'oe').replace('æ', 'ae')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, ' ');
    for (const c of plain) { folded += c; origin.push([pos, pos + ch.length]); }
    return pos + ch.length;
  }, 0);
  const blank = (m) => ' '.repeat(m.length);
  for (const phrase of NOT_ALLERGENS) {
    folded = folded.replaceAll(phrase, (m) => {
      const keep = KEEP[phrase];
      if (!keep) return blank(m);
      const at = m.indexOf(keep);
      return ' '.repeat(at) + keep + ' '.repeat(m.length - at - keep.length);
    });
  }
  const selected = [
    ...ALLERGENS.filter((a) => profile.allergens.includes(a.id)),
    ...profile.custom.map((name) => ({ name, words: [normalize(name).replace(/[.;\n]/g, '')] })),
  ];
  const found = [];
  for (const a of selected) {
    const source = a.except ? folded.replace(a.except, blank) : folded;
    for (const word of a.words.filter(Boolean)) {
      for (const m of source.matchAll(new RegExp(wordRegex(word), 'g'))) {
        found.push([origin[m.index][0], origin[m.index + m[0].length - 1][1], a.name]);
      }
    }
  }
  found.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  return found.filter((r, i) => !found.slice(0, i).some((q) => r[0] < q[1]));
}

export function allergenNames(tags) {
  return [...new Set((tags ?? []).map((t) =>
    ALLERGENS.find((a) => a.tag === t)?.name ?? t.replace(/^[a-z]{2,3}:/, '').replaceAll('-', ' ')))];
}

// Dígito de control de EAN-8, UPC-A y EAN-13: evita consultar otro producto por una errata.
export function isValidBarcode(code) {
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(code)) return false;
  const digits = [...code].map(Number);
  const check = digits.pop();
  const sum = digits.reverse().reduce((s, d, i) => s + d * (i % 2 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10 === check;
}
