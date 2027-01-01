import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, remember, hasChanged } from '../store.js';
import { encodePeople, decodePeople } from '../transfer.js';
import { LANGUAGES, cardFor } from '../card.js';
import { ALLERGENS } from '../allergens.js';

test('migra el perfil antiguo', () => {
  const d = parse(null, '{"allergens":["walnut"],"custom":["kiwi"]}');
  assert.deepEqual(d.people, [{ id: '1', name: '', allergens: ['walnut'], custom: ['kiwi'], strict: false }]);
  assert.deepEqual(parse('basura', null), { people: [], history: [] });
  assert.deepEqual(parse('{"people":[],"history":[]}', '{"allergens":["walnut"],"custom":[]}').people, []);
});

test('historial: sin duplicados, con límite y sin perder favoritos', () => {
  let h = remember([], {}, 'fav', 0);
  h[0].fav = true;
  for (let i = 1; i <= 150; i++) h = remember(h, {}, String(i), i);
  assert.equal(h.length, 101);
  assert.ok(h.some((x) => x.code === 'fav'));
  h = remember(h, { a: 1 }, 'fav', 200);
  assert.equal(h[0].code, 'fav');
  assert.equal(h[0].fav, true);
  assert.equal(h.length, 101);
});

test('detecta cambios en la ficha', () => {
  assert.equal(hasChanged({ ingredients_text: 'a' }, { ingredients_text: 'a', product_name: 'x' }), false);
  assert.equal(hasChanged({ traces_tags: [] }, { traces_tags: ['en:nuts'] }), true);
});

test('pasa las alergias por enlace y rechaza enlaces dañados', () => {
  const people = [{ name: 'Íñigo', allergens: ['walnut'], custom: ['plátano'], strict: true }];
  const code = encodePeople(people);
  assert.match(code, /^[\w-]+$/);
  assert.deepEqual(decodePeople(code), people);
  assert.equal(decodePeople(code.slice(0, -6)), null);
  assert.equal(decodePeople(encodePeople([{ ...people[0], allergens: ['inventado'] }])), null);
});

test('la tarjeta traduce todos los alérgenos', () => {
  for (const lang of Object.keys(LANGUAGES)) {
    const { items } = cardFor({ allergens: ALLERGENS.map((a) => a.id), custom: ['kiwi'] }, lang);
    assert.equal(items.length, ALLERGENS.length + 1);
    assert.ok(items.every(Boolean));
  }
});
