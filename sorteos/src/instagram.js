'use strict';

// Valida enlaces de publicaciones de Instagram y extrae el shortcode.
const POST_RE = /^(?:https?:\/\/)?(?:www\.)?instagram\.com\/(?:[A-Za-z0-9._]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]{5,})\/?(?:[?#].*)?$/i;

function parsePostUrl(url) {
  const m = String(url || '').trim().match(POST_RE);
  if (!m) return null;
  const kind = m[1].toLowerCase() === 'reels' ? 'reel' : m[1].toLowerCase();
  return {
    shortcode: m[2],
    canonicalUrl: `https://www.instagram.com/${kind}/${m[2]}/`,
  };
}

module.exports = { parsePostUrl };
