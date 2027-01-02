/* PinaGym service worker: network-first (terbaru saat online) dengan cadangan cache agar bisa dibuka tanpa internet.
   Naikkan VERSION setiap kali berkas aplikasi berubah agar pengguna mendapat versi baru. */
const VERSION = 'pinagym-v64';
const SHELL = ['./', 'index.html', 'app.css', 'boot.js', 'sambung.js', 'tampil.js', 'tampil.css', 'tur.js', 'nilai.js', 'tur.css', 'storeui.js', 'search.js', 'ikon.js', 'gambar.js', 'suara.js', 'suara-1.mp3', 'suara-2.mp3', 'qr.js', 'card.js', 'sync.js', 'app.js', 'ui.js', 'ext.js', 'scan.js', 'print.js', 'pay.js', 'xlsx.js', 'extra.js', 'pt.js', 'pos.js', 'logo.js', 'cards.js', 'daily.js', 'barcode.js', 'totals.js', 'remind.js', 'shift.js', 'transaksi.js', 'tanggal.js', 'impor.js', 'syncdb.js', 'nativ.js', 'jsqr.js', 'fonts/geist.woff2', 'fonts/geist-ext.woff2', 'fonts/geist-mono.woff2', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !isFont) return; // wa.me dan lainnya tidak disentuh

  if (req.mode === 'navigate') {
    // halaman lain (mis. unduh/) bukan aplikasi: jangan disimpan sebagai index.html
    const akar = new URL('./', self.registration.scope).pathname;
    if (url.pathname !== akar && url.pathname !== akar + 'index.html') return;
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put('index.html', copy)); return r; })
      .catch(() => caches.match('index.html')));
    return;
  }
  if (isFont) { // font: stale-while-revalidate
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  // berkas aplikasi: selalu ambil yang terbaru saat online (hindari campuran versi lama/baru), cache hanya cadangan offline
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    try {
      const r = await Promise.race([fetch(req, { cache: 'no-cache' }), new Promise((_, j) => setTimeout(() => j(new Error('timeout')), 6000))]);
      if (r && r.ok) c.put(req, r.clone());
      return r;
    } catch (err) {
      const hit = await c.match(req);
      return hit || fetch(req);
    }
  })());
});
