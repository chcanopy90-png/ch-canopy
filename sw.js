// VERSI ditukar oleh tools/build.js setiap kali laman dibina.
const V = '6dc9a8f07f', SHELL = 'shell-' + V, IMG = 'img-5a47d1f3';
const FILES = ['./', 'app.css', 'app.js', 'catalog.json', 'manifest.webmanifest', 'fonts/figtree.woff2', 'fonts/bricolage.woff2', 'vendor/jspdf.umd.min.js', 'icons/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => (n.startsWith('shell-') || n.startsWith('img-')) && n !== SHELL && n !== IMG).map(n => caches.delete(n)))).then(() => self.clients.claim())));
const image = async r => { const c = await caches.open(IMG), h = await c.match(r); if (h) return h; const n = await fetch(r); if (n.ok) c.put(r, n.clone()); return n };
// Rangkaian dahulu supaya harga sentiasa terkini; simpanan digunakan jika tiada talian atau lambat.
const fresh = async r => {
  const c = await caches.open(SHELL), key = r.mode === 'navigate' ? './' : r;
  const net = fetch(r).then(n => { if (n.ok) c.put(key, n.clone()); return n });
  const old = await c.match(key); if (!old) return net;
  return Promise.race([net.catch(() => old), new Promise(o => setTimeout(() => o(old), 4000))]);
};
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(u.pathname.includes('/img/') ? image(e.request) : fresh(e.request));
});
self.addEventListener('message', e => { if (e.data && e.data.warm) e.waitUntil((async () => { for (const u of e.data.warm) try { await image(new Request(new URL(u, self.registration.scope))) } catch {} })()) });
