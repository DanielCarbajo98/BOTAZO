'use strict';
const test = require('node:test');
const assert = require('node:assert');
delete process.env.STRIPE_SECRET_KEY;
process.env.APIFY_TOKEN = 'token-de-prueba';
process.env.MAX_COMMENTS = '3';
const { createApp } = require('../server');
const { openDb } = require('../src/db');

test('modo automático con Apify (respuesta simulada)', async () => {
  const realFetch = global.fetch;
  let apifyBody;
  global.fetch = async (url, opts) => {
    if (String(url).startsWith('https://api.apify.com/')) {
      assert.strictEqual(opts.headers.authorization, 'Bearer token-de-prueba');
      apifyBody = JSON.parse(opts.body);
      return new Response(JSON.stringify([
        { ownerUsername: 'Ana', text: 'yo @b' },
        { ownerUsername: 'luis', text: 'yo @c' },
        { ownerUsername: 'ana', text: 'otra @d' },
      ]));
    }
    return realFetch(url, opts);
  };
  const app = createApp({ db: openDb(':memory:') });
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}`;
  try {
    const cfg = await (await realFetch(base + '/api/config')).json();
    assert.strictEqual(cfg.autoFetch, true);
    const r = await realFetch(base + '/api/giveaways', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ postUrl: 'https://www.instagram.com/reel/AbCdE12/', source: 'auto', conditions: { minMentions: 1 } }),
    });
    const { id, checkoutUrl } = await r.json();
    await realFetch(base + checkoutUrl, { redirect: 'manual' });
    await app.locals.runDraw(id);
    const g = await (await realFetch(`${base}/api/giveaways/${id}`)).json();
    assert.deepStrictEqual(apifyBody, { directUrls: ['https://www.instagram.com/reel/AbCdE12/'], resultsLimit: 3 });
    assert.strictEqual(g.status, 'drawn');
    assert.strictEqual(g.result.stats.uniqueUsers, 2);
    assert.strictEqual(g.result.stats.truncated, true);
  } finally {
    global.fetch = realFetch;
    server.close();
  }
});
