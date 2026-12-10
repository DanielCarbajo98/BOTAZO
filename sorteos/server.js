'use strict';

const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');

const { openDb } = require('./src/db');
const { parsePostUrl } = require('./src/instagram');
const { parseComments, normalizeUsername } = require('./src/parser');
const { applyConditions, drawWinners } = require('./src/draw');
const { fetchComments, countComments, isAutoFetchEnabled } = require('./src/comments-provider');
const { TIERS, MANUAL_PRICE, tierFor, tierByPrice } = require('./src/pricing');

const PORT = Number(process.env.PORT) || 3000;
const BASE_URL = (process.env.BASE_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
const STRIPE_KEY = process.env.STRIPE_SECRET_KEY;
const stripe = STRIPE_KEY ? require('stripe')(STRIPE_KEY) : null;
// Sin Stripe se activa un "pago de prueba" para desarrollo. Nunca en producción.
const DEMO_PAYMENTS = !stripe && process.env.NODE_ENV !== 'production';

function createApp({ db = openDb(process.env.DB_PATH || path.join(__dirname, 'data', 'sorteazo.db')) } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // detrás del proxy del hosting, para la IP real
  const running = new Map();
  const quotes = new Map();   // shortcode -> { count, at }
  const quoteHits = new Map(); // ip -> [timestamps]   (límite de consultas: cuestan dinero)
  const QUOTE_TTL = 30 * 60_000;
  const QUOTES_PER_HOUR = Number(process.env.QUOTES_PER_HOUR) || 15;

  async function getCount(shortcode, postUrl) {
    const hit = quotes.get(shortcode);
    if (hit && Date.now() - hit.at < QUOTE_TTL) return hit.count;
    const count = await countComments(postUrl);
    quotes.set(shortcode, { count, at: Date.now() });
    return count;
  }
  function rateLimited(ip) {
    const now = Date.now();
    const list = (quoteHits.get(ip) || []).filter((t) => now - t < 3_600_000);
    if (list.length >= QUOTES_PER_HOUR) return true;
    list.push(now);
    quoteHits.set(ip, list);
    return false;
  }

  // ---------- Sorteo ----------
  async function runDraw(id) {
    if (running.has(id)) return running.get(id);
    const job = (async () => {
      const g = db.get(id);
      if (!g || g.status !== 'paid') return;
      try {
        const comments = g.source === 'auto'
          ? await fetchComments(g.post_url, { limit: g.comment_limit, budgetUsd: g.apify_budget })
          : g.comments || [];
        const { entries, stats } = applyConditions(comments, g.conditions);
        if (comments.truncated) stats.truncated = true;
        if (!entries.length) throw new Error('Ningún comentario cumple las condiciones.');
        const draw = drawWinners(entries, g.conditions);
        db.saveResult(id, {
          ...draw,
          stats,
          entries: entries.map((e) => [e.username, e.text]), // para verificar el hash
        });
      } catch (err) {
        console.error(`Sorteo ${id}:`, err.message);
        db.fail(id, err.message);
      }
    })().finally(() => running.delete(id));
    running.set(id, job);
    return job;
  }

  async function confirmPayment(id, sessionId) {
    const g = db.get(id);
    if (!g) return null;
    if (g.status === 'pending_payment' && stripe && sessionId && sessionId === g.stripe_session) {
      const s = await stripe.checkout.sessions.retrieve(sessionId);
      if (isValidPayment(s, g)) db.markPaid(id);
    }
    await runDraw(id);
    return db.get(id);
  }

  // Webhook de Stripe (necesita el cuerpo sin parsear)
  app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) return res.sendStatus(404);
    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
    } catch {
      return res.sendStatus(400);
    }
    if (event.type === 'checkout.session.completed' && event.data.object.payment_status === 'paid') {
      const id = event.data.object.metadata?.giveaway_id;
      const g = id && db.get(id);
      if (g && isValidPayment(event.data.object, g)) { db.markPaid(id); runDraw(id); }
    }
    res.sendStatus(200);
  });

  app.use(express.json({ limit: '5mb' }));

  app.get('/api/config', (_req, res) => {
    res.json({
      autoFetch: isAutoFetchEnabled(),
      manualPrice: MANUAL_PRICE,
      tiers: TIERS.map((t) => ({ price: t.price, maxComments: t.maxComments })),
      demoPayments: DEMO_PAYMENTS,
    });
  });

  // Precio según el nº de comentarios de la publicación (modo automático)
  app.post('/api/quote', async (req, res) => {
    const post = parsePostUrl(req.body?.postUrl);
    if (!post) return res.status(400).json({ error: 'Enlace no válido.' });
    if (!isAutoFetchEnabled()) return res.status(404).json({ error: 'Modo automático no disponible.' });
    const cached = quotes.get(post.shortcode);
    if (!(cached && Date.now() - cached.at < QUOTE_TTL) && rateLimited(req.ip)) {
      return res.status(429).json({ error: 'Demasiadas consultas. Espera un poco o pega los comentarios a mano.' });
    }
    try {
      const count = await getCount(post.shortcode, post.canonicalUrl);
      const tier = tierFor(count);
      res.json({ count, price: tier?.price ?? null, maxComments: tier?.maxComments ?? null, tooMany: !tier });
    } catch (err) {
      console.error('Quote:', err.message);
      res.status(502).json({ error: 'No hemos podido contar los comentarios.' });
    }
  });

  // Vista previa gratuita: cuántos comentarios válidos hay con esas condiciones
  app.post('/api/preview', (req, res) => {
    const comments = parseComments(req.body?.comments || '');
    const { stats } = applyConditions(comments, cleanConditions(req.body?.conditions));
    res.json({ parsed: comments.length, ...stats });
  });

  app.post('/api/giveaways', async (req, res) => {
    const body = req.body || {};
    const post = parsePostUrl(body.postUrl);
    if (!post) return res.status(400).json({ error: 'Pega un enlace válido de una publicación de Instagram.' });

    const conditions = cleanConditions(body.conditions);
    const source = body.source === 'auto' && isAutoFetchEnabled() ? 'auto' : 'manual';
    let comments = null;
    let tier = null;
    if (source === 'auto') {
      // El precio lo decide SIEMPRE el servidor según los comentarios reales.
      let count = null;
      try { count = await getCount(post.shortcode, post.canonicalUrl); } catch { /* sin recuento */ }
      if (count !== null) {
        tier = tierFor(count);
        if (!tier) return res.status(400).json({ error: `Tu publicación tiene ${count.toLocaleString('es-ES')} comentarios: demasiados para el modo automático. Usa «Pegar a mano» (1€).` });
        if (count === 0) return res.status(400).json({ error: 'Esta publicación aún no tiene comentarios.' });
      } else {
        // No se pudo contar: el usuario elige tramo y el sorteo cubre como máximo ese nº de comentarios.
        tier = tierByPrice(body.tierPrice);
        if (!tier) return res.status(400).json({ error: 'Elige cuántos comentarios tiene tu publicación.' });
      }
    }
    const priceCents = tier ? tier.priceCents : Math.round(MANUAL_PRICE * 100);
    if (source === 'manual') {
      comments = parseComments(body.comments || '');
      const { entries } = applyConditions(comments, conditions);
      if (!entries.length) {
        return res.status(400).json({ error: 'No hay ningún comentario válido. Revisa los comentarios pegados o las condiciones.' });
      }
    }

    const id = crypto.randomBytes(6).toString('base64url');
    db.create({
      id, title: String(body.title || '').slice(0, 80), postUrl: post.canonicalUrl, shortcode: post.shortcode,
      source, conditions, comments, priceCents, commentLimit: tier?.maxComments, apifyBudget: tier?.apifyBudgetUsd,
    });

    try {
      if (stripe) {
        const session = await stripe.checkout.sessions.create({
          mode: 'payment',
          line_items: [{
            quantity: 1,
            price_data: { currency: 'eur', unit_amount: priceCents, product_data: { name: 'Sorteo de Instagram — Sorteazo' } },
          }],
          metadata: { giveaway_id: id },
          success_url: `${BASE_URL}/sorteo/${id}?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${BASE_URL}/?cancelado=1`,
        });
        db.setSession(id, session.id);
        return res.json({ id, price: priceCents / 100, checkoutUrl: session.url });
      }
      if (DEMO_PAYMENTS) return res.json({ id, price: priceCents / 100, checkoutUrl: `/demo-pay/${id}` });
      return res.status(503).json({ error: 'Pagos no configurados.' });
    } catch (err) {
      console.error('Stripe:', err.message);
      return res.status(502).json({ error: 'No se pudo iniciar el pago. Inténtalo de nuevo.' });
    }
  });

  app.get('/demo-pay/:id', async (req, res) => {
    if (!DEMO_PAYMENTS) return res.sendStatus(404);
    db.markPaid(req.params.id);
    runDraw(req.params.id);
    res.redirect(`/sorteo/${req.params.id}`);
  });

  app.get('/api/giveaways/:id', async (req, res) => {
    try {
      const g = await confirmPayment(req.params.id, req.query.session_id);
      if (!g) return res.status(404).json({ error: 'Sorteo no encontrado.' });
      res.json({
        id: g.id,
        title: g.title,
        postUrl: g.post_url,
        status: g.status,
        error: g.error,
        createdAt: g.created_at,
        drawnAt: g.drawn_at,
        conditions: g.conditions,
        result: g.result && {
          winners: g.result.winners, alternates: g.result.alternates,
          stats: g.result.stats, seed: g.result.seed, hash: g.result.hash,
        },
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Error interno.' });
    }
  });

  // Lista de participaciones (para que cualquiera verifique el sorteo)
  app.get('/api/giveaways/:id/participantes', (req, res) => {
    const g = db.get(req.params.id);
    if (!g?.result) return res.sendStatus(404);
    res.json({ seed: g.result.seed, hash: g.result.hash, entries: g.result.entries });
  });

  const pub = path.join(__dirname, 'public');
  app.use(express.static(pub, { extensions: ['html'] }));
  app.get('/sorteo/:id', (_req, res) => res.sendFile(path.join(pub, 'sorteo.html')));

  app.locals.runDraw = runDraw;
  return app;
}

// El pago es válido solo si es de este sorteo y por el importe completo.
function isValidPayment(session, g) {
  return session.payment_status === 'paid'
    && session.metadata?.giveaway_id === g.id
    && session.currency === 'eur'
    && session.amount_total >= (g.price_cents ?? 100);
}

function cleanConditions(c = {}) {
  const int = (v, min, max, def) => Math.min(max, Math.max(min, Number.isFinite(+v) && v !== '' ? Math.floor(+v) : def));
  const excluded = String(c.excluded || '')
    .split(/[\s,]+/).map(normalizeUsername).filter(Boolean).slice(0, 50);
  return {
    winners: int(c.winners, 1, 20, 1),
    alternates: int(c.alternates, 0, 20, 0),
    minMentions: int(c.minMentions, 0, 10, 0),
    keyword: String(c.keyword || '').trim().slice(0, 50),
    uniqueUsers: c.uniqueUsers !== false,
    excluded,
  };
}

if (require.main === module) {
  createApp().listen(PORT, () => {
    console.log(`Sorteazo en ${BASE_URL}${DEMO_PAYMENTS ? ' (pagos de PRUEBA)' : ''}`);
  });
}

module.exports = { createApp, cleanConditions, isValidPayment };
