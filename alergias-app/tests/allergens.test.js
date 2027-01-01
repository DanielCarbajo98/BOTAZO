import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, highlights, isValidBarcode } from '../allergens.js';

const es = (text, extra = {}) => ({ lang: 'es', ingredients_text_es: text, ...extra });
const status = (p, allergens, custom = []) => evaluate(p, { allergens, custom }).status;

test('detecta por etiqueta y por texto', () => {
  assert.equal(status(es('azúcar', { allergens_tags: ['en:milk'] }), ['milk']), 'danger');
  assert.equal(status(es('Azúcar, _LECHE_ desnatada en polvo'), ['milk']), 'danger');
  assert.equal(status(es('caseinato sódico'), ['milk']), 'danger');
  assert.equal(status(es('mejillones, sal'), ['molluscs']), 'danger');
  assert.equal(status(es('conservador (E-223)'), ['sulphites']), 'danger');
  assert.equal(status(es('sal', { allergens_tags: ['es:leche'] }), ['milk']), 'danger');
});

test('distingue trazas de ingredientes', () => {
  assert.equal(status(es('cacao. Puede contener trazas de almendras y leche.'), ['nuts']), 'warning');
  assert.equal(status(es('almendras. Puede contener trazas de almendras.'), ['nuts']), 'danger');
  assert.equal(status(es('Puede contener soja. Leche en polvo'), ['milk']), 'danger');
  assert.equal(status(es('cacao, azúcar', { traces_tags: ['en:nuts'] }), ['nuts']), 'warning');
});

test('evita falsos positivos conocidos sin ocultar el alérgeno real', () => {
  assert.equal(status(es('agua, leche de coco, nuez moscada'), ['milk', 'nuts']), 'clear');
  assert.equal(status(es('leche de coco, leche entera'), ['milk']), 'danger');
  assert.equal(status(es('leche de avena'), ['gluten']), 'danger');
  assert.equal(status(es('almidón de trigo sin gluten'), ['gluten']), 'danger');
  assert.equal(status(es('water, coconut, buttermilk'), ['nuts']), 'clear');
});

test('sin datos suficientes no da visto bueno', () => {
  assert.equal(status({}, ['milk']), 'unknown');
  assert.equal(status({ allergens_tags: ['en:nuts'] }, ['milk']), 'unknown');
  assert.equal(status({ lang: 'de', ingredients_text: 'Zucker, Salz' }, ['milk']), 'unknown');
  assert.equal(status({ lang: 'en', ingredients_text: 'sugar, strawberry' }, [], ['fresa']), 'unknown');
  assert.equal(status(es('agua'), []), 'unknown');
});

test('ingredientes propios', () => {
  assert.equal(status(es('agua, Kiwis'), [], ['kiwi']), 'danger');
  assert.equal(status(es('agua, plátano'), [], ['Plátano']), 'danger');
  assert.equal(status(es('agua'), [], ['kiwi']), 'clear');
});

test('dígito de control', () => {
  assert.ok(isValidBarcode('3017620422003'));
  assert.ok(isValidBarcode('96385074'));
  assert.ok(!isValidBarcode('3017620422004'));
  assert.ok(!isValidBarcode('123'));
});

test('no se fía del idioma declarado (casos reales de Open Food Facts)', () => {
  const it = 'Farina di frumento, zucchero, olio di palma, sale, latte';
  assert.equal(status({ lang: 'it', ingredients_text: it, ingredients_text_en: '实验-Ingredients-EN' }, ['fish']), 'unknown');
  assert.equal(status({ lang: 'it', ingredients_text: it, ingredients_text_en: it }, ['fish']), 'unknown');
  assert.equal(status(es('Farinha, ovos, leite, sal'), ['eggs']), 'unknown');
  assert.equal(status({ lang: 'en', ingredients_text_en: 'Agua carbonatada, azúcar, acidulante' }, ['milk']), 'clear');
});

test('nuez por separado', () => {
  assert.equal(status(es('harina, nueces, sal'), ['walnut']), 'danger');
  assert.equal(status(es('harina, nuez pecana'), ['walnut']), 'danger');
  assert.equal(status(es('sal. Puede contener nueces'), ['walnut']), 'warning');
  assert.equal(status(es('sal', { allergens_tags: ['en:walnuts'] }), ['walnut']), 'danger');
  // Otros frutos de cáscara, o el grupo sin especificar: precaución, no visto bueno.
  assert.equal(status(es('azúcar, avellanas'), ['walnut']), 'warning');
  assert.equal(status(es('azúcar, nuez de Brasil'), ['walnut']), 'warning');
  assert.equal(status(es('azúcar', { allergens_tags: ['en:nuts'] }), ['walnut']), 'warning');
  assert.equal(status(es('azúcar. Puede contener trazas de frutos de cáscara'), ['walnut']), 'warning');
  assert.equal(status(es('sal, nuez moscada'), ['walnut']), 'clear');
  // La alergia general sigue detectando la nuez.
  assert.equal(status(es('harina, nueces'), ['nuts']), 'danger');
});

test('ingredientes en francés', () => {
  const f = (text, extra = {}) => ({ lang: 'fr', ingredients_text: text, ...extra });
  const base = f('Farine de blé, sucre, sel, lait écrémé en poudre. Peut contenir œuf et fruits à coque.');
  assert.equal(status(base, ['gluten']), 'danger');
  assert.equal(status(base, ['milk']), 'danger');
  assert.equal(status(base, ['eggs']), 'warning');
  assert.equal(status(base, ['walnut']), 'warning');
  assert.equal(status(base, ['fish']), 'clear');
  assert.equal(status(base, [], ['kiwi']), 'unknown');
  assert.equal(status(f("sucre, jaune d'ŒUF"), ['eggs']), 'danger');
  assert.equal(status(f('sucre, cerneaux de noix'), ['walnut']), 'danger');
  assert.equal(status(f('sucre, noix de cajou'), ['walnut']), 'warning');
  assert.equal(status(f('sucre, noix de cajou'), ['nuts']), 'danger');
  assert.equal(status(f('eau, lait de coco, noix de muscade, beurre de cacao, farine de blé noir'), ['milk', 'nuts', 'walnut', 'gluten']), 'clear');
  assert.equal(status(f('eau, noix de Saint-Jacques'), ['nuts']), 'clear');
  assert.equal(status(f('eau, noix de Saint-Jacques'), ['molluscs']), 'danger');
  assert.equal(status(f('sucre, huile. Traces éventuelles de lait'), ['milk']), 'warning');
});

test('trazas de nuez: declaradas o a través del grupo', () => {
  const traces = (text, extra) => evaluate(es(text, extra), { allergens: ['walnut'], custom: [] });
  assert.deepEqual(traces('azúcar. Puede contener trazas de nueces.').mayContain, [{ name: 'Nuez' }]);
  for (const r of [traces('azúcar. Puede contener trazas de frutos de cáscara.'), traces('azúcar', { traces_tags: ['en:nuts'] })]) {
    assert.equal(r.status, 'warning');
    assert.match(r.mayContain[0].name, /podría incluir nuez/);
  }
  assert.equal(traces('azúcar, avellanas').mayContain.length, 0);
});

test('subraya los términos en el texto original', () => {
  const words = (text, allergens, custom = []) => highlights(text, { allergens, custom }).map(([a, b]) => text.slice(a, b));
  assert.deepEqual(words('Azúcar, LECHE, leche de coco', ['milk']), ['LECHE']);
  assert.deepEqual(words("sucre, jaune d'ŒUF, sel", ['eggs']), ['ŒUF']);
  assert.deepEqual(words('leche de almendras', ['milk', 'nuts']), ['almendras'].map((w) => w.slice(0, -1)));
  assert.deepEqual(words('noix de cajou, noix', ['walnut']), ['noix']);
  assert.deepEqual(words('agua, Plátanos', [], ['plátano']), ['Plátanos']);
});
