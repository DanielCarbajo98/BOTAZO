'use strict';

// Descarga automática de comentarios de una publicación pública de Instagram.
// Usa el actor "instagram-comment-scraper" de Apify (servicio de terceros, de pago
// por uso). Si no hay APIFY_TOKEN configurado, la web solo ofrece el modo manual.

const { parseComments } = require('./parser');

const ACTOR = process.env.APIFY_ACTOR || 'apify~instagram-comment-scraper';

function isAutoFetchEnabled() {
  return Boolean(process.env.APIFY_TOKEN);
}

// El actor cobra por comentario (~1,90 $ / 1.000): el límite protege el margen de 1€.
const MAX_COMMENTS = Number(process.env.MAX_COMMENTS) || 500;

async function fetchComments(postUrl, { limit = MAX_COMMENTS } = {}) {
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
  const comments = parseComments(JSON.stringify(Array.isArray(items) ? items : []));
  if (!comments.length) {
    throw new Error('No hemos encontrado comentarios. Comprueba que la publicación es pública y tiene comentarios.');
  }
  comments.truncated = items.length >= limit; // la publicación tiene más comentarios que el límite
  return comments;
}

module.exports = { fetchComments, isAutoFetchEnabled, MAX_COMMENTS };
