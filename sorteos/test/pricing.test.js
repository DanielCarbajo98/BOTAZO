'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { TIERS, MANUAL_PRICE, tierFor, net, minProfitFor, CFG } = require('../src/pricing');
const { isValidPayment } = require('../server');

test('cada tramo deja al menos el beneficio mínimo en el peor caso', () => {
  assert.ok(TIERS.length >= 5);
  for (const t of TIERS) {
    const worstCost = t.maxComments * CFG.costPerComment + CFG.quoteCost; // Apify cobra como mucho esto (tope)
    const profit = net(t.price) - worstCost;
    assert.ok(profit >= minProfitFor(t.price) - 1e-9, `${t.price}€ deja ${profit}`);
    assert.ok(profit >= 1, `${t.price}€ deja menos de 1€`);
    assert.ok(t.apifyBudgetUsd <= t.maxComments * CFG.costPerComment + 1e-9);
  }
});

test('pegar a mano deja al menos 1€', () => {
  assert.ok(net(MANUAL_PRICE) >= 1);
});

test('el tramo elegido cubre los comentarios con margen', () => {
  assert.strictEqual(tierFor(10).price, TIERS[0].price);
  const t = tierFor(400);
  assert.ok(t.maxComments >= 400 * 1.15);
  assert.strictEqual(tierFor(10_000_000), null);
});

test('solo se acepta un pago completo y de ese sorteo', () => {
  const g = { id: 'abc', price_cents: 249 };
  const ok = { payment_status: 'paid', metadata: { giveaway_id: 'abc' }, currency: 'eur', amount_total: 249 };
  assert.ok(isValidPayment(ok, g));
  assert.ok(!isValidPayment({ ...ok, amount_total: 149 }, g));
  assert.ok(!isValidPayment({ ...ok, metadata: { giveaway_id: 'otro' } }, g));
  assert.ok(!isValidPayment({ ...ok, payment_status: 'unpaid' }, g));
});
