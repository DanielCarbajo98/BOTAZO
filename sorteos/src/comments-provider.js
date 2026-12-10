'use strict';

// Descarga automática de comentarios de una publicación pública de Instagram.
// Usa el actor "instagram-comment-scraper" de Apify (servicio de terceros, de pago
// por uso). Si no hay APIFY_TOKEN configurado, la web solo ofrece el modo manual.

const { parseComments } = require('./parser');

const ACTOR = process.env.APIFY_ACTOR || 'apify~instagram-comment-scraper';

function isAutoFetchEnabled() {
  return Boolean(process.env.APIFY_TOKEN);
}

async function fetchComments(postUrl, { limit = Number(process.env.MAX_COMMENTS) || 5000 } = {}) {
  if (!isAutoFetchEnabled()) throw new Error('La descarga automática no está configurada.');
  const url = `https://api.apify.com/v2/acts/${ACTOR}/run-sync-get-dataset-items`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${process.env.APIFY_TOKEN}`,
    },
    body: JSON.stringify({ directUrls: [postUrl], resultsLimit: limit }),
    signal: AbortSignal.timeout(280_000),
  });
  if (!res.ok) {
    throw new Error(`No se pudieron descargar los comentarios (HTTP ${res.status}).`);
  }
  const items = await res.json();
  return parseComments(JSON.stringify(Array.isArray(items) ? items : []));
}

module.exports = { fetchComments, isAutoFetchEnabled };
