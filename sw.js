// Service worker de «Cuerdas en el aire» (PWA instalable).
//
// Estrategia:
// - HTML (navegaciones): network-first, con la copia en caché como
//   respaldo sin red. Así las actualizaciones llegan siempre que hay red.
// - Shell propio (manifest e iconos): stale-while-revalidate.
// - CDN de MediaPipe (jsdelivr, versión fijada en la URL) y modelo de
//   Google: cache-first en tiempo de ejecución. Las URL llevan la
//   versión, así que no se sirve código viejo tras una actualización:
//   al cambiar la versión en index.html, las URL nuevas se descargan.
//   Gracias a esto, tras el primer uso con red la app puede arrancar
//   y tocar sin conexión.
//
// Al cambiar archivos del shell, sube el número de versión de las
// cachés para limpiar las antiguas en la activación.

const VERSION = 'v26';
const CACHE_SHELL = `cuerdas-shell-${VERSION}`;
const CACHE_CDN = `cuerdas-cdn-${VERSION}`;

const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './lame.min.js',
  // Modo estudio (v25): solo el módulo que lo orquesta. El zip de
  // la voz y los modelos DiffSinger (~450 MB) NO van en Cache
  // Storage: viven en OPFS, gestionados por estudio-diffsinger.js.
  './estudio-diffsinger.js'
];

const ORIGENES_CDN = [
  'https://cdn.jsdelivr.net',
  'https://storage.googleapis.com'
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(CACHE_SHELL)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(
        claves
          .filter((clave) => clave !== CACHE_SHELL && clave !== CACHE_CDN)
          .map((clave) => caches.delete(clave))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (evento) => {
  const peticion = evento.request;
  if (peticion.method !== 'GET') return;
  const url = new URL(peticion.url);

  // Modo estudio: el zip de la voz y los modelos nunca se guardan
  // en Cache Storage (viven en OPFS vía estudio-diffsinger.js).
  if (url.pathname.endsWith('.zip') || url.pathname.endsWith('.onnx'))
    return;

  // Navegaciones: red primero, caché como respaldo sin conexión.
  if (peticion.mode === 'navigate') {
    evento.respondWith(
      fetch(peticion)
        .then((respuesta) => {
          const copia = respuesta.clone();
          caches.open(CACHE_SHELL).then((cache) => cache.put('./index.html', copia));
          return respuesta;
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true }))
    );
    return;
  }

  // MediaPipe y modelo desde CDN: caché primero, red si falta.
  if (ORIGENES_CDN.includes(url.origin)) {
    evento.respondWith(
      caches.open(CACHE_CDN).then(async (cache) => {
        const enCache = await cache.match(peticion);
        if (enCache) return enCache;
        const respuesta = await fetch(peticion);
        if (respuesta.ok || respuesta.type === 'opaque') {
          cache.put(peticion, respuesta.clone());
        }
        return respuesta;
      })
    );
    return;
  }

  // Resto del mismo origen (manifest, iconos): sirve caché y actualiza
  // en segundo plano.
  if (url.origin === self.location.origin) {
    evento.respondWith(
      caches.open(CACHE_SHELL).then(async (cache) => {
        const enCache = await cache.match(peticion, { ignoreSearch: true });
        const red = fetch(peticion)
          .then((respuesta) => {
            if (respuesta.ok) cache.put(peticion, respuesta.clone());
            return respuesta;
          })
          .catch(() => enCache);
        return enCache || red;
      })
    );
  }
});
