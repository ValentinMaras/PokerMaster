// Service Worker: macht die App offline nutzbar.
// Seite, Logik und Kurs: zuerst aus dem Netz (immer aktuell), offline aus dem Speicher.
// Schriften und Symbole: zuerst aus dem Speicher.
// Bei jeder neuen Version VERSION hochzählen, dann werden alte Speicher gelöscht.
const VERSION = 'poker-2026-12-30-2';
const FILES = ["./", "index.html", "engine.js", "kurs.js", "szenen.js", "manifest.json", "fonts/barlow-400.woff2", "fonts/barlow-500.woff2", "fonts/barlow-600.woff2", "fonts/barlow-700.woff2", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png", "icons/favicon-32.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('poker-') && x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url); if (req.method !== 'GET' || url.origin !== location.origin) return;
  const net = () => fetch(req).then(res => { if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(VERSION).then(c => c.put(req, copy))); } return res; });
  const mem = () => caches.open(VERSION).then(c => c.match(req, { ignoreSearch: true }));
  if (/\/(fonts|icons)\//.test(url.pathname)) e.respondWith(mem().then(r => r || net()));
  else e.respondWith(net().catch(() => mem().then(r => r || (req.mode === 'navigate' ? caches.open(VERSION).then(c => c.match('index.html')) : Response.error()))));
});
