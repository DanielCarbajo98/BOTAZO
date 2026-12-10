'use strict';
const test = require('node:test');
const assert = require('node:assert');
delete process.env.STRIPE_SECRET_KEY;
process.env.APIFY_TOKEN = 'token-de-prueba';
const { createApp } = require('../server');
const { openDb } = require('../src/db');
const { tierFor } = require('../src/pricing');

test('modo automático: precio por nº de comentarios y tope de gasto en Apify', async () => {
  const realFetch = global.fetch;
  const calls = [];
  let commentsCount = 120;
  global.fetch = async (url, opts) => {
    if (String(url).startsWith('https://api.apify.com/')) {
      const u = new URL(url);
      calls.push({ path: u.pathname, qs: Object.fromEntries(u.searchParams), body: JSON.parse(opts.body) });
      if (u.pathname.includes('instagram-scraper')) return new Response(JSON.stringify([{ commentsCount }]));
      return new Response(JSON.stringify([
        { ownerUsername: 'Ana', text: 'yo @b' }, { ownerUsername: 'luis', text: 'yo @c' }, { ownerUsername: 'ana', text: 'otra @d' },
      ]));
    }
    return realFetch(url, opts);
  };
  const app = createApp({ db: openDb(':memory:') });
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}`;
  const post = (p, b) => realFetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  try {
    const url = 'https://www.instagram.com/reel/AbCdE12/';
    const q = await (await post('/api/quote', { postUrl: url })).json();
    const tier = tierFor(120);
    assert.deepStrictEqual(q, { count: 120, price: tier.price, maxComments: tier.maxComments, tooMany: false });

    const r = await (await post('/api/giveaways', { postUrl: url, source: 'auto', tierPrice: 0.01, conditions: { minMentions: 1 } })).json();
    assert.strictEqual(r.price, tier.price); // el cliente no puede bajar el precio
    await realFetch(base + r.checkoutUrl, { redirect: 'manual' });
    await app.locals.runDraw(r.id);
    const g = await (await realFetch(`${base}/api/giveaways/${r.id}`)).json();
    assert.strictEqual(g.status, 'drawn');
    assert.strictEqual(g.result.stats.uniqueUsers, 2);

    const scrape = calls.find((c) => c.path.includes('instagram-comment-scraper'));
    assert.strictEqual(scrape.body.resultsLimit, tier.maxComments);
    assert.strictEqual(scrape.qs.maxItems, String(tier.maxComments));
    assert.strictEqual(Number(scrape.qs.maxTotalChargeUsd), tier.apifyBudgetUsd);
    assert.strictEqual(calls.filter((c) => c.path.includes('instagram-scraper')).length, 1); // recuento cacheado

    commentsCount = 50_000_000;
    const big = await post('/api/giveaways', { postUrl: 'https://www.instagram.com/p/Grande123/', source: 'auto' });
    assert.strictEqual(big.status, 400);
  } finally {
    global.fetch = realFetch;
    server.close();
  }
});
