// El navegador guarda los archivos unos minutos. Al abrir la app (o volver a ella) se mira
// version.txt; si ha cambiado, se vuelven a descargar los archivos y se recarga.
const FILES = ['./', 'index.html', 'app.html', 'style.css', 'app.js', 'landing.js', 'allergens.js', 'store.js',
  'verdict.js', 'card.js', 'card-view.js', 'transfer.js', 'update.js'];
const KEY = 'version-app';
const show = (v) => { document.getElementById('version').textContent = v ? `Versión ${v}.` : ''; };
// No interrumpir un escaneo, un resultado o la edición de las alergias.
const visible = (id) => { const n = document.getElementById(id); return !!n && !n.hidden; };
const busy = () => visible('result') || visible('editor')
  || !!document.getElementById('reader')?.childElementCount || !!document.getElementById('label-text')?.value;

async function check(force) {
  try {
    const current = localStorage.getItem(KEY);
    show(current);
    const res = await fetch(`version.txt?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const latest = (await res.text()).trim();
    if (!/^\d+$/.test(latest) || latest === current || (!force && busy())) return;
    const files = await Promise.all(FILES.map((f) => fetch(f, { cache: 'reload' })));
    if (files.some((f) => !f.ok)) return;
    localStorage.setItem(KEY, latest); // antes de recargar, para no entrar en bucle
    location.reload();
  } catch { /* sin conexión o sin almacenamiento: se sigue con lo que hay */ }
}

check(true);
document.addEventListener('visibilitychange', () => { if (!document.hidden) check(false); });
