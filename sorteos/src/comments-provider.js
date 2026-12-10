'use strict';

// Descarga automática de comentarios de publicaciones públicas con Apify.
// Cada llamada lleva un tope de gasto (maxItems + maxTotalChargeUsd): Apify
// nunca puede cobrar más de lo presupuestado en el tramo pagado.

const { parseComments } = require('./parser');

const COMMENTS_ACTOR = process.env.APIFY_ACTOR || 'apify~instagram-comment-scraper';
const DETAILS_ACTOR = process.env.APIFY_DETAILS_ACTOR || 'apify~instagram-scraper';
const QUOTE_BUDGET_USD = Number(process.env.APIFY_QUOTE_COST) || 0.005;

function isAutoFetchEnabled() {
  return Boolean(process.env.APIFY_TOKEN);
}

async function runActor(actor, input, { maxItems, maxUsd, timeoutMs }) {
  if (!isAutoFetchEnabled()) throw new Error('La descarga automática no está configurada.');
  const qs = new URLSearchParams({ maxItems: String(maxItems), maxTotalChargeUsd: String(maxUsd) });
  const res = await fetch(`https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items?${qs}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.APIFY_TOKEN}` },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`Apify respondió HTTP ${res.status}`);
  const items = await res.json();
  return Array.isArray(items) ? items : [];
}

/** Nº de comentarios de la publicación (para calcular el precio antes de pagar). */
async function countComments(postUrl) {
  const items = await runActor(DETAILS_ACTOR,
    { directUrls: [postUrl], resultsType: 'details', resultsLimit: 1 },
    { maxItems: 1, maxUsd: QUOTE_BUDGET_USD, timeoutMs: 60_000 });
  const post = items.find((i) => i && typeof i.commentsCount === 'number');
  if (!post) throw new Error('No se pudo leer la publicación. ¿Es pública?');
  return post.commentsCount;
}

/** Descarga hasta `limit` comentarios gastando como máximo `budgetUsd`. */
async function fetchComments(postUrl, { limit, budgetUsd }) {
  const items = await runActor(COMMENTS_ACTOR,
    { directUrls: [postUrl], resultsLimit: limit },
    { maxItems: limit, maxUsd: budgetUsd, timeoutMs: 280_000 });
  const comments = parseComments(JSON.stringify(items));
  if (!comments.length) {
    throw new Error('No hemos encontrado comentarios. Comprueba que la publicación es pública y tiene comentarios.');
  }
  comments.truncated = items.length >= limit;
  return comments;
}

module.exports = { fetchComments, countComments, isAutoFetchEnabled };
