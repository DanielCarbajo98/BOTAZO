'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const id = location.pathname.split('/').filter(Boolean).pop();
  const sessionId = new URLSearchParams(location.search).get('session_id');
  const seenKey = 'sorteazo-visto-' + id;
  const started = Date.now();
  let tries = 0;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;

  function show(which) {
    ['loading', 'error', 'rolling', 'result'].forEach((k) => { $(k).hidden = k !== which; });
  }

  async function load() {
    try {
      const qs = sessionId ? '?session_id=' + encodeURIComponent(sessionId) : '';
      const r = await fetch('/api/giveaways/' + encodeURIComponent(id) + qs);
      const g = await r.json();
      if (!r.ok) return fail(g.error || 'Sorteo no encontrado.');
      if (g.status === 'drawn') return reveal(g);
      if (g.status === 'failed') return fail(g.error);
      if (g.status === 'pending_payment') {
        $('loadingTitle').textContent = 'Esperando el pago…';
        $('loadingText').textContent = 'En cuanto se confirme, hacemos el sorteo.';
      } else {
        const secs = Math.round((Date.now() - started) / 1000);
        $('loadingTitle').textContent = '¡Pago recibido! Leyendo comentarios…';
        $('loadingText').textContent = secs > 15
          ? 'Hay muchos comentarios, puede tardar hasta un par de minutos. No cierres esta página.'
          : 'Esto tarda unos segundos.';
      }
    } catch { /* reintentar */ }
    if (++tries > 150) return fail('Está tardando demasiado. Recarga la página en un momento.');
    setTimeout(load, 2000);
  }

  function fail(text) {
    $('errorText').textContent = text;
    $('errId').textContent = id;
    show('error');
  }

  function row(entry, pos, alt) {
    const medal = alt ? '' : ['🥇', '🥈', '🥉'][pos - 1] || '🏅';
    const u = esc(entry.username);
    return `<div class="winner pop${alt ? ' alt' : ''}" style="animation-delay:${pos * 0.12}s">
      <div class="avatar"><span>${u.replace(/[^a-z0-9]/gi, '').charAt(0) || '@'}</span>${medal ? `<em>${medal}</em>` : ''}</div>
      <div class="who"><a href="https://www.instagram.com/${encodeURIComponent(entry.username)}/" target="_blank" rel="noopener">@${u}</a>
      ${entry.text ? `<small>“${esc(entry.text.slice(0, 140))}”</small>` : ''}</div>
      <button class="copy" type="button" data-copy="@${u}">Copiar</button></div>`;
  }

  async function roll(names) {
    show('rolling');
    $('rollCount').textContent = `Entre ${plural(names.length, 'participación', 'participaciones')}`;
    const end = Date.now() + 3000;
    await new Promise((done) => {
      (function tick() {
        const left = end - Date.now();
        $('roll').textContent = '@' + names[Math.floor(Math.random() * names.length)];
        if (left <= 0) return done();
        setTimeout(tick, left < 600 ? 240 : left < 1400 ? 130 : 55);
      })();
    });
  }

  async function reveal(g) {
    const res = g.result;
    const first = !localStorage.getItem(seenKey);
    if (first) {
      localStorage.setItem(seenKey, '1');
      const r = await fetch(`/api/giveaways/${encodeURIComponent(id)}/participantes`).then((x) => x.json()).catch(() => null);
      const names = (r?.entries || []).map((e) => e[0]);
      if (names.length > 1) await roll(names);
    }

    $('headline').textContent = res.winners.length > 1 ? '¡Tenemos ganadores!' : '¡Tenemos ganador!';
    $('title').textContent = g.title || '';
    $('title').hidden = !g.title;
    $('winners').innerHTML = res.winners.map((w, i) => row(w, i + 1, false)).join('');
    $('altBox').hidden = !res.alternates.length;
    $('alternates').innerHTML = res.alternates.map((w, i) => row(w, i + 1, true)).join('');
    $('sTotal').textContent = res.stats.total;
    $('sValid').textContent = res.stats.valid;
    $('sUsers').textContent = res.stats.uniqueUsers;

    const c = g.conditions;
    const conds = [plural(c.winners, 'ganador', 'ganadores')];
    if (c.alternates) conds.push(plural(c.alternates, 'suplente', 'suplentes'));
    if (c.minMentions) conds.push(`mínimo ${plural(c.minMentions, 'mención', 'menciones')}`);
    if (c.keyword) conds.push(`incluir "${c.keyword}"`);
    conds.push(c.uniqueUsers ? 'una participación por persona' : 'cada comentario cuenta');
    if (c.excluded.length) conds.push('excluidos: @' + c.excluded.join(', @'));
    if (res.stats.truncated) conds.push(`sobre los primeros ${res.stats.total} comentarios`);
    $('conds').textContent = conds.join(' · ');

    $('cDate').textContent = new Date(g.drawnAt).toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' });
    $('cPost').href = g.postUrl;
    $('cPost').textContent = g.postUrl.replace('https://www.', '');
    $('cId').textContent = g.id;
    $('cSeed').textContent = res.seed;
    $('cHash').textContent = res.hash;
    $('listLink').href = `/api/giveaways/${encodeURIComponent(id)}/participantes`;
    $('listLink').download = `participantes-${id}.json`;

    if (sessionId) history.replaceState(null, '', location.pathname); // URL limpia para compartir
    show('result');
    if (first) confetti();
  }

  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = '¡Copiado!'; } catch {}
    setTimeout(() => { b.textContent = 'Copiar'; }, 1500);
  });

  $('share').addEventListener('click', async () => {
    const url = location.origin + location.pathname;
    const names = [...document.querySelectorAll('#winners .who a')].map((a) => a.textContent).join(', ');
    const text = `🎉 Ganador${names.includes(',') ? 'es' : ''} del sorteo: ${names}`;
    if (navigator.share) { try { await navigator.share({ title: 'Resultado del sorteo', text, url }); } catch {} return; }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); $('share').textContent = '✓ Enlace copiado'; } catch {}
  });
  $('again').addEventListener('click', confetti);

  // Confeti ligero, sin librerías
  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = $('confetti');
    const ctx = cv.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    ctx.scale(dpr, dpr);
    const colors = ['#833ab4', '#e1306c', '#f77737', '#fcaf45', '#12925a', '#4f7cff'];
    const parts = Array.from({ length: 160 }, () => ({
      x: innerWidth / 2 + (Math.random() - .5) * 80, y: innerHeight * .35,
      vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4,
      s: Math.random() * 6 + 5, r: Math.random() * 6, vr: (Math.random() - .5) * .3,
      c: colors[(Math.random() * colors.length) | 0],
    }));
    const t0 = performance.now();
    (function frame(t) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of parts) {
        p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
      }
      if (t - t0 < 3500) requestAnimationFrame(frame); else ctx.clearRect(0, 0, innerWidth, innerHeight);
    })(t0);
  }

  load();
})();
