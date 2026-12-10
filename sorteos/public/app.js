'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const form = $('form');
  const msg = $('msg');
  let source = 'manual';
  let previewTimer;

  const conditions = () => ({
    winners: $('winners').value,
    alternates: $('alternates').value,
    minMentions: $('minMentions').value,
    keyword: $('keyword').value,
    excluded: $('excluded').value,
    uniqueUsers: $('uniqueUsers').checked,
  });

  function setSource(src) {
    source = src;
    document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.src === src));
    $('autoBox').hidden = src !== 'auto';
    $('manualBox').hidden = src !== 'manual';
  }

  fetch('/api/config').then((r) => r.json()).then((cfg) => {
    if (cfg.autoFetch) { $('tabs').hidden = false; setSource('auto'); }
    if (cfg.demoPayments) $('pay').textContent = 'Hacer el sorteo · 1€ (modo prueba)';
  }).catch(() => {});

  $('tabs').addEventListener('click', (e) => { if (e.target.dataset.src) setSource(e.target.dataset.src); });

  if (new URLSearchParams(location.search).has('cancelado')) msg.textContent = 'Pago cancelado. Puedes intentarlo otra vez.';

  // Contador en vivo de participantes válidos
  async function preview() {
    const text = $('comments').value;
    const box = $('counter');
    if (!text.trim()) { box.hidden = true; return; }
    try {
      const r = await fetch('/api/preview', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ comments: text, conditions: conditions() }),
      });
      const s = await r.json();
      box.hidden = false;
      box.className = 'counter ' + (s.valid ? 'ok' : 'bad');
      const descartes = s.total - s.valid;
      box.textContent = s.valid
        ? `✅ ${s.valid} participaciones válidas de ${s.total} comentarios` + (descartes ? ` (${descartes} descartados)` : '')
        : `⚠️ Ningún comentario válido (${s.total} leídos). Revisa el formato o las condiciones.`;
    } catch { /* sin conexión: ignorar */ }
  }
  form.addEventListener('input', (e) => {
    if (e.target.id === 'postUrl' || e.target.id === 'title') return;
    clearTimeout(previewTimer);
    previewTimer = setTimeout(preview, 350);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = '';
    const postUrl = $('postUrl').value.trim();
    if (!/instagram\.com\/(?:[\w.]+\/)?(p|reel|reels|tv)\//i.test(postUrl)) {
      msg.textContent = 'Pega el enlace de una publicación de Instagram.';
      $('postUrl').focus();
      return;
    }
    if (source === 'manual' && !$('comments').value.trim()) {
      msg.textContent = 'Pega los comentarios de la publicación.';
      $('comments').focus();
      return;
    }
    const btn = $('pay');
    btn.disabled = true;
    try {
      const r = await fetch('/api/giveaways', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          postUrl, source, title: $('title').value,
          comments: source === 'manual' ? $('comments').value : '',
          conditions: conditions(),
        }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Error');
      location.href = data.checkoutUrl;
    } catch (err) {
      msg.textContent = err.message;
      btn.disabled = false;
    }
  });
})();
