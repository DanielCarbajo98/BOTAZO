'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const form = $('form');
  const msg = $('msg');
  const URL_RE = /^(?:https?:\/\/)?(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([\w-]{5,})/i;
  const SAMPLE = [
    '@laura_88 ¡Me encanta! Participo con @ana_g y @pedro.lr',
    '@carlos.m Ojalá toque 🙏 @lucia @marcos_99',
    '@sofia.rd Participo! @javi.r @nerea',
    '@marta_bcn Qué pasada 😍',
    '@laura_88 Otra vez yo @tomas',
    '@diego.fit @alba.s @raul_m vamos!',
  ].join('\n');
  let source = 'manual';
  let valid = 0;
  let previewTimer;
  let cfg = { autoFetch: false, manualPrice: 1, tiers: [] };
  // Presupuesto del modo automático: { state: idle|loading|ok|error|tooMany, url, count, price }
  let quote = { state: 'idle' };
  let chosenTier = null;
  let quoteTimer;
  const eur = (n) => (Number.isInteger(n) ? n : n.toFixed(2).replace('.', ',')) + '€';
  const num = (n) => Number(n).toLocaleString('es-ES', { useGrouping: 'always' });

  const conditions = () => ({
    winners: $('winners').value,
    alternates: $('alternates').value,
    minMentions: $('minMentions').value,
    keyword: $('keyword').value,
    excluded: $('excluded').value,
    uniqueUsers: $('uniqueUsers').checked,
  });
  const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;

  // ---------- Paso 1: enlace ----------
  function checkUrl() {
    const v = $('postUrl').value.trim();
    const st = $('urlStatus');
    const m = v.match(URL_RE);
    if (!v) { st.hidden = true; } else if (m) {
      const kind = /reel/i.test(m[1]) ? 'Reel detectado' : m[1].toLowerCase() === 'tv' ? 'Vídeo detectado' : 'Publicación detectada';
      st.className = 'status ok';
      st.innerHTML = `✓ ${kind} <a href="https://www.instagram.com/${m[1].toLowerCase().replace('reels', 'reel')}/${m[2]}/" target="_blank" rel="noopener">Abrir ↗</a>`;
      st.hidden = false;
    } else {
      st.className = 'status bad';
      st.textContent = 'Ese enlace no parece de una publicación de Instagram.';
      st.hidden = false;
    }
    $('card1').classList.toggle('done', Boolean(m));
    if (source === 'auto') { clearTimeout(quoteTimer); quoteTimer = setTimeout(getQuote, 400); }
    refresh();
    return Boolean(m);
  }
  $('postUrl').addEventListener('input', checkUrl);
  $('pasteUrl').addEventListener('click', async () => {
    try {
      $('postUrl').value = (await navigator.clipboard.readText()).trim();
      checkUrl();
    } catch { $('postUrl').focus(); }
  });
  if (!navigator.clipboard?.readText) $('pasteUrl').hidden = true;

  // ---------- Paso 2: contadores ----------
  function clamp(input) {
    const min = +input.min, max = +input.max;
    let v = parseInt(input.value, 10);
    if (!Number.isFinite(v)) v = min;
    input.value = Math.min(max, Math.max(min, v));
    const box = input.parentElement;
    box.querySelector('[data-d="-1"]').disabled = +input.value <= min;
    box.querySelector('[data-d="1"]').disabled = +input.value >= max;
  }
  document.querySelectorAll('.stepper button').forEach((b) => b.addEventListener('click', () => {
    const input = $(b.dataset.for);
    input.value = (parseInt(input.value, 10) || 0) + Number(b.dataset.d);
    clamp(input);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }));
  document.querySelectorAll('.stepper input').forEach((i) => { clamp(i); i.addEventListener('blur', () => clamp(i)); });

  // ---------- Paso 3: comentarios ----------
  function setSource(src) {
    source = src;
    document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.src === src));
    $('autoBox').hidden = src !== 'auto';
    $('manualBox').hidden = src !== 'manual';
    if (src === 'auto') getQuote();
    refresh();
  }

  // ---------- Precio del modo automático ----------
  async function getQuote() {
    const url = $('postUrl').value.trim();
    if (!URL_RE.test(url)) { quote = { state: 'idle' }; renderAuto(); return; }
    if (quote.url === url && quote.state !== 'error') { renderAuto(); return; }
    quote = { state: 'loading', url };
    renderAuto();
    try {
      const r = await fetch('/api/quote', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ postUrl: url }),
      });
      const q = await r.json();
      if ($('postUrl').value.trim() !== url) return; // el enlace cambió mientras tanto
      if (!r.ok) quote = { state: 'error', url, error: q.error };
      else quote = { state: q.tooMany ? 'tooMany' : 'ok', url, count: q.count, price: q.price };
    } catch {
      quote = { state: 'error', url };
    }
    renderAuto();
  }

  function renderAuto() {
    const box = $('autoInfo');
    const q = quote;
    if (q.state === 'idle') {
      box.className = 'auto-box';
      box.innerHTML = '<span>⚡</span>Pega el enlace en el paso 1 y te decimos el precio al momento.';
    } else if (q.state === 'loading') {
      box.className = 'auto-box';
      box.innerHTML = '<div class="spinner" style="width:30px;height:30px;border-width:4px;margin:4px auto 10px"></div>Contando comentarios…';
    } else if (q.state === 'ok') {
      box.className = 'auto-box';
      box.innerHTML = `<span>💬</span><b>${num(q.count)} comentarios</b> · lo leemos todo por ti<div class="quote-price">${eur(q.price)}</div><small class="hint">Precio según el tamaño de la publicación</small>`;
    } else if (q.state === 'tooMany') {
      box.className = 'auto-box warn';
      box.innerHTML = `<span>😮</span>Tiene <b>${num(q.count)} comentarios</b>: demasiados para el modo automático.<br><button type="button" class="btn light" data-go-manual style="margin-top:10px">✍️ Pegar a mano por ${eur(cfg.manualPrice)}</button>`;
    } else {
      box.className = 'auto-box warn';
      const chips = cfg.tiers.map((t) => `<button type="button" class="chip${chosenTier === t.price ? ' on' : ''}" data-tier="${t.price}">hasta ${num(t.maxComments)}<b>${eur(t.price)}</b></button>`).join('');
      box.innerHTML = `${q.error ? esc(q.error) : 'No hemos podido contar los comentarios.'}<br><small>¿Cuántos tiene tu publicación, más o menos?</small><div class="chips">${chips}</div>`;
    }
    refresh();
  }
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  $('autoBox').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-tier]');
    if (chip) { chosenTier = Number(chip.dataset.tier); renderAuto(); }
    if (e.target.closest('[data-go-manual]')) setSource('manual');
  });

  function currentPrice() {
    if (source === 'manual') return cfg.manualPrice;
    if (quote.state === 'ok') return quote.price;
    if (quote.state === 'error' && chosenTier) return chosenTier;
    return null;
  }
  $('tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setSource(b.dataset.src); });
  $('sample').addEventListener('click', () => {
    $('comments').value = SAMPLE;
    preview();
  });

  async function preview() {
    const text = $('comments').value;
    const box = $('counter');
    if (!text.trim()) { box.hidden = true; valid = 0; refresh(); return; }
    try {
      const r = await fetch('/api/preview', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ comments: text, conditions: conditions() }),
      });
      const s = await r.json();
      valid = s.valid;
      const out = s.total - s.valid;
      box.hidden = false;
      box.className = 'status ' + (s.valid ? 'ok' : 'bad');
      box.textContent = s.valid
        ? `✓ ${plural(s.valid, 'participación válida', 'participaciones válidas')}` + (out ? ` · ${out} descartad${out === 1 ? 'o' : 'os'}` : '')
        : `Ningún comentario válido de ${s.total}. Revisa el formato o las condiciones.`;
    } catch { /* sin conexión */ }
    refresh();
  }

  // ---------- Resumen y barra de pago ----------
  function refresh() {
    const c = conditions();
    const urlOk = URL_RE.test($('postUrl').value.trim());
    const autoOk = quote.state === 'ok' || (quote.state === 'error' && Boolean(chosenTier));
    const commentsOk = source === 'auto' ? autoOk : valid > 0;
    const price = currentPrice();
    $('payPrice').textContent = price ? eur(price) : (source === 'auto' ? 'desde ' + eur(cfg.manualPrice) : eur(cfg.manualPrice));
    $('card2').classList.add('done');
    $('card3').classList.toggle('done', commentsOk);

    const bits = [plural(+c.winners, 'ganador', 'ganadores')];
    if (+c.alternates) bits.push(plural(+c.alternates, 'suplente', 'suplentes'));
    if (+c.minMentions) bits.push(plural(+c.minMentions, 'mención', 'menciones'));
    if (!urlOk) { $('sumTitle').textContent = '① Pega el enlace'; }
    else if (!commentsOk) {
      $('sumTitle').textContent = source === 'manual' ? '③ Añade comentarios'
        : quote.state === 'loading' ? 'Calculando precio…'
        : quote.state === 'tooMany' ? 'Usa «Pegar a mano»' : '③ Elige un tramo';
    }
    else { $('sumTitle').textContent = source === 'auto' ? `✓ ${num(quote.count ?? 0) === '0' && chosenTier ? 'Listo' : num(quote.count) + ' comentarios'}` : `✓ ${plural(valid, 'participante', 'participantes')}`; }
    $('sumSub').textContent = bits.join(' · ');
  }

  form.addEventListener('input', (e) => {
    if (['postUrl', 'title'].includes(e.target.id)) return;
    refresh();
    if (source !== 'manual') return;
    clearTimeout(previewTimer);
    previewTimer = setTimeout(preview, 300);
  });

  fetch('/api/config').then((r) => r.json()).then((c) => {
    cfg = c;
    $('fromPrice').textContent = 'Desde ' + eur(cfg.manualPrice);
    renderPricing();
    if (cfg.autoFetch) {
      $('tabs').hidden = false;
      $('tabManual').innerHTML = `✍️ A mano · ${eur(cfg.manualPrice)}`;
      setSource('auto');
    }
    if (cfg.demoPayments) console.info('Sorteazo: pagos en modo PRUEBA (sin Stripe).');
    refresh();
  }).catch(() => {});

  // Tabla de precios
  function renderPricing() {
    const rows = [`<tr><td>✍️ Pegando los comentarios</td><td>Sin límite</td><td><b>${eur(cfg.manualPrice)}</b></td></tr>`];
    if (cfg.autoFetch) {
      let prev = 0;
      for (const t of cfg.tiers) {
        rows.push(`<tr><td>⚡ Automático</td><td>${prev ? `${num(prev + 1)} – ` : 'hasta '}${num(t.maxComments)}</td><td><b>${eur(t.price)}</b></td></tr>`);
        prev = t.maxComments;
      }
    }
    $('priceRows').innerHTML = rows.join('');
  }

  if (new URLSearchParams(location.search).has('cancelado')) msg.textContent = 'Pago cancelado. Puedes intentarlo otra vez.';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = '';
    if (!checkUrl()) {
      msg.textContent = 'Primero pega el enlace de tu publicación.';
      $('card1').scrollIntoView({ behavior: 'smooth', block: 'center' });
      $('postUrl').focus({ preventScroll: true });
      return;
    }
    if (source === 'auto' && !currentPrice()) {
      msg.textContent = quote.state === 'loading' ? 'Estamos calculando el precio, un segundo…'
        : quote.state === 'tooMany' ? 'Demasiados comentarios para el modo automático: usa «Pegar a mano».'
        : 'Elige cuántos comentarios tiene tu publicación.';
      $('card3').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (source === 'manual' && !valid) {
      msg.textContent = $('comments').value.trim() ? 'Ningún comentario cumple las condiciones.' : 'Pega los comentarios de la publicación.';
      $('card3').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const btn = $('pay');
    const old = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spin-sm"></span> Un momento…';
    try {
      const r = await fetch('/api/giveaways', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          postUrl: $('postUrl').value.trim(), source, title: $('title').value,
          comments: source === 'manual' ? $('comments').value : '',
          tierPrice: source === 'auto' ? chosenTier : undefined,
          conditions: conditions(),
        }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Algo ha fallado. Inténtalo de nuevo.');
      location.href = data.checkoutUrl;
    } catch (err) {
      msg.textContent = err.message;
      btn.disabled = false;
      btn.innerHTML = old;
    }
  });

  window.addEventListener('pageshow', () => { $('pay').disabled = false; }); // al volver atrás desde el pago
  checkUrl();
})();
