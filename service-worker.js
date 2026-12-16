/* =========================================================================
   Service worker for "My Space"

   It keeps a copy of the app files on the device, so the app opens fast and
   keeps working with no internet.

   Nothing leaves the device. No user data is cached here — tasks, schedule
   events and notes stay in localStorage where the app already keeps them.
   ========================================================================= */

const CACHE_NAME = 'my-space-v1';

/* Every file the app needs in order to start. */
const APP_FILES = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './manifest.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

/* -------------------------- install: save the files --------------------- */

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.all(
        // One missing file must not stop the whole app from installing.
        APP_FILES.map(file => cache.add(file).catch(() => null))
      ))
      .then(() => self.skipWaiting())
  );
});

/* ------------------- activate: throw away older versions ---------------- */

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(names => Promise.all(
        names
          .filter(name => name !== CACHE_NAME)
          .map(name => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

/* --------------------------------- fetch -------------------------------- */

self.addEventListener('fetch', event => {
  const request = event.request;

  // Only simple GET requests for our own files are handled.
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Pages: try the network first, then fall back to the saved copy.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE_NAME)
            .then(cache => cache.put('./index.html', copy))
            .catch(() => {});
          return response;
        })
        .catch(() => caches.match('./index.html').then(hit => hit || caches.match('./')))
    );
    return;
  }

  // Everything else: answer from the cache at once, then refresh it quietly.
  event.respondWith(
    caches.match(request).then(hit => {
      const fromNetwork = fetch(request)
        .then(response => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME)
              .then(cache => cache.put(request, copy))
              .catch(() => {});
          }
          return response;
        })
        .catch(() => hit || Response.error());   // offline, and nothing saved

      return hit || fromNetwork;
    })
  );
});
