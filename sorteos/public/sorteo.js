'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const id = location.pathname.split('/').filter(Boolean).pop();
  const sessionId = new URLSearchParams(location.search).get('session_id');
  const seenKey = 'sorteazo-visto-' + id;
  let tries = 0;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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
      if (g.status === 'pending_payment') $('loadingText').textContent = 'Esperando la confirmación del pago…';
      else $('loadingText').textContent = 'Leyendo los comentarios… puede tardar un poco si hay muchos.';
    } catch { /* reintentar */ }
    if (++tries > 120) return fail('Está tardando demasiado. Recarga la página en un momento.');
    setTimeout(load, 2500);
  }

  function fail(text) {
    $('errorText').textContent = text;
    $('errId').textContent = id;
    show('error');
  }

  function row(entry, pos, alt) {
    const medal = alt ? `${pos}.` : ['🥇', '🥈', '🥉'][pos - 1] || `${pos}.`;
    return `<div class="winner pop${alt ? ' alt' : ''}"><span class="pos">${medal}</span><div>
      <b><a href="https://www.instagram.com/${encodeURIComponent(entry.username)}/" target="_blank" rel="noopener">@${esc(entry.username)}</a></b>
      ${entry.text ? `<small>“${esc(entry.text.slice(0, 140))}”</small>` : ''}</div></div>`;
  }

  async function reveal(g) {
    const res = g.result;
    // Animación de ruleta solo la primera vez que se ve
    if (!localStorage.getItem(seenKey)) {
      localStorage.setItem(seenKey, '1');
      show('rolling');
      const r = await fetch(`/api/giveaways/${encodeURIComponent(id)}/participantes`).then((x) => x.json()).catch(() => null);
      const names = (r?.entries || []).map((e) => e[0]);
      if (names.length > 1) {
        const end = Date.now() + 2800;
        await new Promise((done) => {
          (function tick() {
            const left = end - Date.now();
            $('roll').textContent = '@' + names[Math.floor(Math.random() * names.length)];
            if (left <= 0) return done();
            setTimeout(tick, left < 900 ? 180 : 60);
          })();
        });
      }
    }

    $('title').textContent = g.title || '';
    $('winners').innerHTML = res.winners.map((w, i) => row(w, i + 1, false)).join('');
    if (res.alternates.length) {
      $('altBox').hidden = false;
      $('alternates').innerHTML = res.alternates.map((w, i) => row(w, i + 1, true)).join('');
    }
    $('sTotal').textContent = res.stats.total;
    $('sValid').textContent = res.stats.valid;
    $('sUsers').textContent = res.stats.uniqueUsers;

    const c = g.conditions;
    const conds = [`${c.winners} ganador${c.winners > 1 ? 'es' : ''}`];
    if (c.alternates) conds.push(`${c.alternates} suplente${c.alternates > 1 ? 's' : ''}`);
    if (c.minMentions) conds.push(`mínimo ${c.minMentions} mención${c.minMentions > 1 ? 'es' : ''}`);
    if (c.keyword) conds.push(`debe incluir "${c.keyword}"`);
    conds.push(c.uniqueUsers ? 'una participación por persona' : 'cada comentario cuenta');
    if (c.excluded.length) conds.push('excluidos: @' + c.excluded.join(', @'));
    $('conds').textContent = conds.join(' · ');

    const date = new Date(g.drawnAt).toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' });
    $('certText').innerHTML = `Sorteo realizado el ${esc(date)} sobre <a href="${esc(g.postUrl)}" target="_blank" rel="noopener">esta publicación</a>.`;
    $('cId').textContent = g.id;
    $('cSeed').textContent = res.seed;
    $('cHash').textContent = res.hash;
    $('listLink').href = `/api/giveaways/${encodeURIComponent(id)}/participantes`;
    $('listLink').download = `participantes-${id}.json`;

    if (sessionId) history.replaceState(null, '', location.pathname); // URL limpia para compartir
    show('result');
  }

  $('share').addEventListener('click', async () => {
    const url = location.origin + location.pathname;
    const text = 'Resultado del sorteo 🎁';
    if (navigator.share) { try { await navigator.share({ title: text, url }); } catch {} return; }
    await navigator.clipboard.writeText(url);
    $('share').textContent = '¡Enlace copiado!';
  });

  load();
})();
