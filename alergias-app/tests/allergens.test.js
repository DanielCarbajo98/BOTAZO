import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, isValidBarcode } from '../allergens.js';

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
  const fr = 'Farine de blé 34,8 %, sucre, huiles végétales, sel, lait écrémé en poudre';
  assert.equal(status({ lang: 'fr', ingredients_text: fr, ingredients_text_en: '实验-Ingredients-EN' }, ['fish']), 'unknown');
  assert.equal(status({ lang: 'fr', ingredients_text: fr, ingredients_text_en: fr }, ['fish']), 'unknown');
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
