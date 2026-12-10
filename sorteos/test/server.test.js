'use strict';
const test = require('node:test');
const assert = require('node:assert');
delete process.env.STRIPE_SECRET_KEY;
delete process.env.APIFY_TOKEN;
const { createApp } = require('../server');
const { openDb } = require('../src/db');

test('flujo completo en modo prueba', async () => {
  const app = createApp({ db: openDb(':memory:') });
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}`;
  const post = (p, b) => fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  try {
    const bad = await post('/api/giveaways', { postUrl: 'https://x.com', comments: 'ana hola' });
    assert.strictEqual(bad.status, 400);

    const none = await post('/api/giveaways', { postUrl: 'https://www.instagram.com/p/AbCdE12/', comments: 'ana hola', conditions: { minMentions: 1 } });
    assert.strictEqual(none.status, 400);

    const r = await post('/api/giveaways', {
      postUrl: 'https://www.instagram.com/p/AbCdE12/', title: 'Navidad',
      comments: '@ana yo @b\n@bea yo @c\n@ana otra @d\n@carl sin mención',
      conditions: { winners: 1, alternates: 1, minMentions: 1 },
    });
    const { id, checkoutUrl } = await r.json();
    assert.strictEqual(checkoutUrl, `/demo-pay/${id}`);

    let g = await (await fetch(`${base}/api/giveaways/${id}`)).json();
    assert.strictEqual(g.status, 'pending_payment');

    await fetch(base + checkoutUrl, { redirect: 'manual' });
    await app.locals.runDraw(id);
    g = await (await fetch(`${base}/api/giveaways/${id}`)).json();
    assert.strictEqual(g.status, 'drawn');
    const names = [...g.result.winners, ...g.result.alternates].map((w) => w.username).sort();
    assert.deepStrictEqual(names, ['ana', 'bea']);
    assert.strictEqual(g.result.stats.valid, 2);

    const list = await (await fetch(`${base}/api/giveaways/${id}/participantes`)).json();
    assert.strictEqual(list.entries.length, 2);
    assert.strictEqual((await fetch(`${base}/sorteo/${id}`)).status, 200);
  } finally {
    server.close();
  }
});
