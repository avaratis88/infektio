// Speichert nur das Gerüst, nie die eingespielten Inhalte (die liegen in IndexedDB).
// Online: immer die neueste Version. Offline oder langsames Netz (> 4 s): Kopie vom Gerät.
const CACHE = 'infektio';
const DATEIEN = ['./', 'index.html', 'style.css', 'app.js', 'manifest.json', 'icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(DATEIEN.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (url.origin === location.origin) {
    const netz = fetch(r.url, { cache: 'no-cache' }).then(async x => {
      if (x.ok) await (await caches.open(CACHE)).put(r.url, x.clone());
      return x;
    });
    e.waitUntil(netz.catch(() => {}));
    e.respondWith((async () => {
      const kopie = await caches.match(r.url);
      if (!kopie) return netz;
      const warten = new Promise(ok => setTimeout(() => ok(kopie), 4000));
      return Promise.race([netz.then(x => x.ok ? x : kopie, () => kopie), warten]);
    })());
  } else if (url.hostname === 'infektiopedia.de' && r.destination === 'image') {
    // Kapitelbilder: nach dem ersten Ansehen offline verfügbar
    e.respondWith(caches.match(r.url).then(k => k || fetch(r).then(async x => {
      await (await caches.open(CACHE)).put(r.url, x.clone());
      return x;
    })));
  }
});
