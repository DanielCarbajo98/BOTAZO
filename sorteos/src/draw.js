'use strict';

const crypto = require('node:crypto');
const { normalizeUsername } = require('./parser');

const MENTION_RE = /@([A-Za-z0-9._]{1,30})/g;

function mentionsIn(text, self) {
  const set = new Set();
  for (const m of String(text).matchAll(MENTION_RE)) {
    const u = m[1].toLowerCase().replace(/\.+$/, '');
    if (u && u !== self) set.add(u);
  }
  return set;
}

/**
 * Aplica las condiciones del sorteo y devuelve la lista de participaciones.
 * conditions = {
 *   minMentions: número de @ distintos requeridos por comentario,
 *   keyword:     palabra o #hashtag obligatorio (opcional),
 *   uniqueUsers: true = 1 participación por usuario; false = cada comentario válido cuenta,
 *   excluded:    usuarios que no pueden ganar (p.ej. la cuenta organizadora)
 * }
 */
function applyConditions(comments, conditions = {}) {
  const minMentions = Math.max(0, Number(conditions.minMentions) || 0);
  const keyword = String(conditions.keyword || '').trim().toLowerCase();
  const excluded = new Set(
    (conditions.excluded || []).map(normalizeUsername).filter(Boolean)
  );
  const uniqueUsers = conditions.uniqueUsers !== false;

  const stats = { total: comments.length, excluded: 0, mentions: 0, keyword: 0 };
  const entries = [];
  const seen = new Set();

  for (const c of comments) {
    const username = normalizeUsername(c.username);
    if (!username) continue;
    if (excluded.has(username)) { stats.excluded++; continue; }
    if (minMentions > 0 && mentionsIn(c.text, username).size < minMentions) { stats.mentions++; continue; }
    if (keyword && !String(c.text).toLowerCase().includes(keyword)) { stats.keyword++; continue; }
    if (uniqueUsers) {
      if (seen.has(username)) continue;
      seen.add(username);
    }
    entries.push({ username, text: String(c.text || '').slice(0, 500) });
  }

  stats.valid = entries.length;
  stats.uniqueUsers = new Set(entries.map((e) => e.username)).size;
  return { entries, stats };
}

function participantsHash(entries) {
  const canonical = JSON.stringify(entries.map((e) => [e.username, e.text]));
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

// Entero uniforme en [0, max) derivado de HMAC(seed, contador), sin sesgo de módulo.
function deterministicInt(seed, counter, max) {
  const limit = 2 ** 48 - (2 ** 48 % max);
  for (let attempt = 0; ; attempt++) {
    const h = crypto.createHmac('sha256', Buffer.from(seed, 'hex'))
      .update(`${counter}:${attempt}`).digest();
    const n = h.readUIntBE(0, 6);
    if (n < limit) return n % max;
  }
}

/**
 * Elige ganadores y suplentes de forma verificable: con la semilla y la lista
 * de participaciones (cuyo hash se publica) cualquiera puede reproducir el resultado.
 * Un mismo usuario nunca gana dos veces aunque tenga varias participaciones.
 */
function drawWinners(entries, { winners = 1, alternates = 0, seed } = {}) {
  seed = seed || crypto.randomBytes(32).toString('hex');
  const wanted = Math.max(1, Number(winners) || 1) + Math.max(0, Number(alternates) || 0);
  const pool = entries.map((e, i) => ({ ...e, index: i }));
  const picked = [];
  const used = new Set();
  let counter = 0;

  while (picked.length < wanted && pool.length) {
    const i = deterministicInt(seed, counter++, pool.length);
    const [entry] = pool.splice(i, 1);
    if (used.has(entry.username)) continue;
    used.add(entry.username);
    picked.push(entry);
  }

  const nWinners = Math.max(1, Number(winners) || 1);
  return {
    seed,
    hash: participantsHash(entries),
    winners: picked.slice(0, nWinners),
    alternates: picked.slice(nWinners),
  };
}

module.exports = { applyConditions, drawWinners, participantsHash, mentionsIn };
