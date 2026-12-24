const P = 'osaka-';   // each address keeps its saved copy under its own name
const V = P + '202612241738';
const HOME = new URL('./', location).pathname;
const FONTS = 'trip-fonts';
const CORE = ['./', './manifest.webmanifest', './icon-180.png', './icon-512.png'];
self.addEventListener('install', e => {
  // 'reload': a new version must come from the site, never from the browser's own cache
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(P) && k !== V && k !== FONTS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    if (r.mode === 'navigate' && u.pathname !== HOME && u.pathname !== HOME + 'index.html') {
      // an address below this folder (a trip with its own folder): the site answers; with no network, show the saved copy
      e.respondWith(fetch(r).catch(() => caches.open(V).then(c => c.match('./')).then(hit => hit || Response.error())));
      return;
    }
    if (r.mode === 'navigate') {
      // show the saved copy at once (works offline); fetch a newer one for next time
      e.respondWith(caches.open(V).then(async c => {
        const hit = await c.match('./');
        const net = fetch('./', {cache: 'no-cache'}).then(res => { if (res.ok) c.put('./', res.clone()); return res; });
        if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
        return net;
      }));
      return;
    }
    e.respondWith(caches.match(r).then(hit => hit || fetch(r)));
    return;
  }
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(async c => {
      const hit = await c.match(r);
      if (hit) return hit;
      const res = await fetch(r);
      c.put(r, res.clone());
      return res;
    }));
  }
});
