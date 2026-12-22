/* Service worker de la Sala de juegos.
   Primero la red, para que cada index.html nuevo se vea al momento;
   si no hay conexión, se usa la copia guardada. No hay que tocarlo al añadir juegos. */
const CACHE = 'sala-v1';
const BASE = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const FUENTES = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('sala-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const origen = new URL(req.url).origin;
  if (origen === location.origin) e.respondWith(redPrimero(req));
  else if (FUENTES.includes(origen)) e.respondWith(copiaPrimero(req));
});

async function redPrimero(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req.url, { cache: 'no-cache' });
    if (res.status === 200) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const copia = await cache.match(req, { ignoreSearch: true })
      || (req.mode === 'navigate' && await cache.match('./'));
    if (copia) return copia;
    throw err;
  }
}

/* Las tipografías no cambian: basta con descargarlas una vez */
async function copiaPrimero(req) {
  const cache = await caches.open(CACHE);
  const copia = await cache.match(req);
  if (copia) return copia;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
  return res;
}
