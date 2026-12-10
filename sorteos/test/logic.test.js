'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { parseComments } = require('../src/parser');
const { applyConditions, drawWinners } = require('../src/draw');
const { parsePostUrl } = require('../src/instagram');

test('parsea líneas, CSV y JSON', () => {
  assert.deepStrictEqual(parseComments('@Ana_1: hola @b\nPEDRO.x - participo'), [
    { username: 'ana_1', text: 'hola @b' }, { username: 'pedro.x', text: 'participo' },
  ]);
  assert.deepStrictEqual(parseComments('username,text\nana,"hola, @b"'), [{ username: 'ana', text: 'hola, @b' }]);
  assert.deepStrictEqual(parseComments('[{"ownerUsername":"Ana","text":"x"}]'), [{ username: 'ana', text: 'x' }]);
});

test('aplica condiciones', () => {
  const c = parseComments('ana @b @c #sorteo\nana @b @c #sorteo\nluis @luis @b\nmia @b @c\nshop @a @b #sorteo');
  const { entries, stats } = applyConditions(c, { minMentions: 2, keyword: '#sorteo', excluded: ['@shop'] });
  assert.deepStrictEqual(entries.map((e) => e.username), ['ana']);
  assert.strictEqual(stats.excluded, 1);
  assert.strictEqual(stats.mentions, 1); // luis se menciona a sí mismo: solo 1 válida
  assert.strictEqual(stats.keyword, 1);
  const multi = applyConditions(parseComments('ana x\nana y\nbea z'), { uniqueUsers: false });
  assert.strictEqual(multi.entries.length, 3);
});

test('sorteo reproducible y sin ganadores repetidos', () => {
  const entries = ['a', 'a', 'a', 'b', 'c', 'd'].map((u) => ({ username: u, text: '' }));
  const r1 = drawWinners(entries, { winners: 2, alternates: 2 });
  const r2 = drawWinners(entries, { winners: 2, alternates: 2, seed: r1.seed });
  assert.deepStrictEqual(r1, r2);
  const all = [...r1.winners, ...r1.alternates].map((w) => w.username);
  assert.strictEqual(new Set(all).size, 4);
  const few = drawWinners(entries.slice(0, 3), { winners: 3 });
  assert.strictEqual(few.winners.length, 1);
});

test('sorteo uniforme', () => {
  const entries = ['a', 'b', 'c', 'd'].map((u) => ({ username: u, text: '' }));
  const counts = {};
  for (let i = 0; i < 4000; i++) {
    const w = drawWinners(entries).winners[0].username;
    counts[w] = (counts[w] || 0) + 1;
  }
  for (const k of 'abcd') assert.ok(counts[k] > 850 && counts[k] < 1150, JSON.stringify(counts));
});

test('valida enlaces de Instagram', () => {
  assert.strictEqual(parsePostUrl('https://www.instagram.com/p/C1abcDEF/?igsh=x').canonicalUrl, 'https://www.instagram.com/p/C1abcDEF/');
  assert.strictEqual(parsePostUrl('instagram.com/reels/AbCdE12/').shortcode, 'AbCdE12');
  assert.strictEqual(parsePostUrl('https://instagram.com/reels/AbCdE12').canonicalUrl, 'https://www.instagram.com/reel/AbCdE12/');
  assert.strictEqual(parsePostUrl('https://www.instagram.com/usuario/p/AbCdE12/').shortcode, 'AbCdE12');
  assert.strictEqual(parsePostUrl('https://evil.com/p/AbCdE12/'), null);
});
