'use strict';

const path = require('node:path');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');

function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS giveaways (
      id               TEXT PRIMARY KEY,
      created_at       TEXT NOT NULL,
      title            TEXT,
      post_url         TEXT NOT NULL,
      shortcode        TEXT NOT NULL,
      source           TEXT NOT NULL,          -- 'manual' | 'auto'
      conditions       TEXT NOT NULL,          -- JSON
      comments         TEXT,                   -- JSON (solo modo manual)
      status           TEXT NOT NULL,          -- pending_payment | paid | drawn | failed
      stripe_session   TEXT,
      result           TEXT,                   -- JSON
      error            TEXT,
      drawn_at         TEXT
    );
  `);
  // Migraciones: columnas añadidas con los precios por tramos
  const cols = db.prepare('PRAGMA table_info(giveaways)').all().map((c) => c.name);
  for (const [name, type] of [['price_cents', 'INTEGER'], ['comment_limit', 'INTEGER'], ['apify_budget', 'REAL']]) {
    if (!cols.includes(name)) db.exec(`ALTER TABLE giveaways ADD COLUMN ${name} ${type}`);
  }

  const row = (r) => r && {
    ...r,
    conditions: JSON.parse(r.conditions),
    comments: r.comments ? JSON.parse(r.comments) : null,
    result: r.result ? JSON.parse(r.result) : null,
  };

  return {
    create(g) {
      db.prepare(`INSERT INTO giveaways
        (id, created_at, title, post_url, shortcode, source, conditions, comments, status,
         price_cents, comment_limit, apify_budget)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending_payment', ?, ?, ?)`).run(
        g.id, new Date().toISOString(), g.title || null, g.postUrl, g.shortcode, g.source,
        JSON.stringify(g.conditions), g.comments ? JSON.stringify(g.comments) : null,
        g.priceCents, g.commentLimit ?? null, g.apifyBudget ?? null
      );
    },
    get(id) {
      return row(db.prepare('SELECT * FROM giveaways WHERE id = ?').get(id));
    },
    setSession(id, sessionId) {
      db.prepare('UPDATE giveaways SET stripe_session = ? WHERE id = ?').run(sessionId, id);
    },
    markPaid(id) {
      db.prepare(`UPDATE giveaways SET status = 'paid' WHERE id = ? AND status = 'pending_payment'`).run(id);
    },
    saveResult(id, result) {
      db.prepare(`UPDATE giveaways SET status = 'drawn', result = ?, error = NULL, drawn_at = ?, comments = NULL
        WHERE id = ?`).run(JSON.stringify(result), new Date().toISOString(), id);
    },
    fail(id, error) {
      db.prepare(`UPDATE giveaways SET status = 'failed', error = ? WHERE id = ?`).run(String(error), id);
    },
  };
}

module.exports = { openDb };
