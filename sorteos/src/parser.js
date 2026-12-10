'use strict';

// Convierte texto pegado (lista de comentarios, CSV o JSON) en
// [{ username, text }]. Los usuarios se normalizan en minúsculas y sin "@".

const USERNAME_RE = /^[a-z0-9._]{1,30}$/;

function normalizeUsername(raw) {
  if (typeof raw !== 'string') return null;
  const u = raw.trim().replace(/^@/, '').toLowerCase();
  return USERNAME_RE.test(u) ? u : null;
}

function fromObjects(items) {
  const out = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const username = normalizeUsername(
      item.ownerUsername ?? item.owner?.username ?? item.user?.username ?? item.author?.username ??
        item.from?.username ?? item.username ?? item.user ?? item.usuario
    );
    const text = String(item.text ?? item.comment ?? item.comentario ?? item.message ?? '');
    if (username) out.push({ username, text });
  }
  return out;
}

function splitCsvLine(line, sep) {
  const cells = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) { cells.push(cur); cur = ''; }
    else cur += ch;
  }
  cells.push(cur);
  return cells.map((c) => c.trim());
}

function tryCsv(lines) {
  const first = lines[0].toLowerCase();
  const sep = first.includes(';') && !first.includes(',') ? ';' : first.includes('\t') ? '\t' : ',';
  const header = splitCsvLine(first, sep);
  const uIdx = header.findIndex((h) => ['username', 'user', 'usuario', 'ownerusername'].includes(h));
  const tIdx = header.findIndex((h) => ['text', 'comment', 'comentario', 'message'].includes(h));
  if (uIdx === -1) return null;
  const rows = lines.slice(1).map((l) => splitCsvLine(l, sep));
  return fromObjects(rows.map((r) => ({ username: r[uIdx], text: tIdx === -1 ? '' : r[tIdx] ?? '' })));
}

// Formato libre: una línea por comentario
//   "@usuario: texto"  |  "usuario - texto"  |  "usuario texto"
const LINE_RE = /^@?([A-Za-z0-9._]{1,30})\s*[:\-–—]?\s+(.*)$/;
const ONLY_USER_RE = /^@?([A-Za-z0-9._]{1,30}):?$/;

function parseLines(lines) {
  const out = [];
  for (const line of lines) {
    let m = line.match(LINE_RE);
    if (m) { out.push({ username: m[1].toLowerCase(), text: m[2].trim() }); continue; }
    m = line.match(ONLY_USER_RE);
    if (m) out.push({ username: m[1].toLowerCase(), text: '' });
  }
  return out;
}

function parseComments(input) {
  if (typeof input !== 'string') return [];
  const trimmed = input.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const data = JSON.parse(trimmed);
      const arr = Array.isArray(data) ? data : data.comments ?? data.data ?? [];
      return fromObjects(Array.isArray(arr) ? arr : []);
    } catch { /* no es JSON: seguir con texto */ }
  }

  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length > 1) {
    const csv = tryCsv(lines);
    if (csv) return csv;
  }
  return parseLines(lines);
}

module.exports = { parseComments, normalizeUsername };
