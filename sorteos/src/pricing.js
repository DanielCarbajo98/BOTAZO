'use strict';

// Precios por tramos que garantizan beneficio en cada sorteo.
// Todos los costes se calculan en el PEOR caso (configurables por variables de entorno):
//   - Stripe: tarjeta no europea = 3,25% + 0,25€  (europea real: 1,5% + 0,25€)
//   - Apify: plan gratuito = 2,60 $ / 1.000 comentarios, y tomamos 1 $ = 1 € (el $ vale menos)
//   - Consulta previa del nº de comentarios: ~0,003 $
// Para cada precio, el nº máximo de comentarios es el que deja al menos
// max(MIN_PROFIT_EUR, MIN_MARGIN × precio) de beneficio.

const env = (k, d) => (process.env[k] !== undefined && process.env[k] !== '' ? Number(process.env[k]) : d);

const CFG = {
  stripePct: env('STRIPE_FEE_PCT', 0.0325),
  stripeFixed: env('STRIPE_FEE_FIXED', 0.25),
  costPerComment: env('APIFY_COST_PER_COMMENT', 0.0026),
  quoteCost: env('APIFY_QUOTE_COST', 0.005),
  minProfit: env('MIN_PROFIT_EUR', 1),      // beneficio mínimo en euros…
  minMargin: env('MIN_MARGIN', 0.25),        // …y como % del precio (se usa el mayor)
  growth: env('COMMENTS_GROWTH_BUFFER', 0.15), // margen por si llegan comentarios entre la consulta y el sorteo
};
const PRICE_POINTS = String(process.env.PRICE_POINTS || '1.49,2.49,3.99,5.99,9.99,14.99,24.99,49.99')
  .split(',').map(Number).filter((n) => n > 0).sort((a, b) => a - b);

const round2 = (n) => Math.round(n * 100) / 100;
const net = (price) => price * (1 - CFG.stripePct) - CFG.stripeFixed;
const minProfitFor = (price) => Math.max(CFG.minProfit, price * CFG.minMargin);

function maxCommentsFor(price) {
  const budget = net(price) - minProfitFor(price) - CFG.quoteCost;
  const n = Math.floor(budget / CFG.costPerComment);
  const nice = n >= 1000 ? Math.floor(n / 100) * 100 : Math.floor(n / 10) * 10; // número redondo, siempre hacia abajo
  return Math.max(0, nice);
}

// Tramos: [{ price, maxComments, apifyBudgetUsd, profitMin }]
const TIERS = PRICE_POINTS.map((price) => {
  const maxComments = maxCommentsFor(price);
  const apifyBudgetUsd = round2(maxComments * CFG.costPerComment);
  return {
    price,
    priceCents: Math.round(price * 100),
    maxComments,
    apifyBudgetUsd,
    profitMin: round2(net(price) - apifyBudgetUsd - CFG.quoteCost),
  };
}).filter((t) => t.maxComments > 0);

// Pegar a mano no cuesta nada en Apify: el precio mínimo que deja el beneficio mínimo.
const MANUAL_PRICE = PRICE_POINTS.find((p) => net(p) - minProfitFor(p) >= 0) ?? PRICE_POINTS[PRICE_POINTS.length - 1];

/** Tramo más barato que cubre `comments` (con margen de crecimiento). null si no hay. */
function tierFor(comments) {
  const needed = Math.ceil(Math.max(0, comments) * (1 + CFG.growth)) + 5;
  return TIERS.find((t) => t.maxComments >= needed) || null;
}

function tierByPrice(price) {
  return TIERS.find((t) => t.price === Number(price)) || null;
}

module.exports = { TIERS, MANUAL_PRICE, PRICE_POINTS, tierFor, tierByPrice, net, minProfitFor, CFG };
