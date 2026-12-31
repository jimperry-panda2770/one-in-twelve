'use strict';
/* Opens the app without a signal, and holds an update back until the person says yes.
   The version comes from version.js. Raising it there is what tells phones there is an update. */
importScripts('version.js');

const PREFIX = APP.id + '-';
const CACHE = PREFIX + APP.version;

// Every file the app needs without a signal. The checks fail if one is missing or misspelled.
const FILES = [
  './', 'index.html', 'styles.css', 'kit.css', 'working.css', 'back.css', 'vote.css',
  'version.js', 'theme.js', 'data.js', 'known.js', 'words.js', 'engine.js', 'cascade.js', 'sounds.js', 'model.js', 'working.js', 'qrcode.js', 'kit.js', 'back.js', 'vote.js', 'snapshot.js', 'checks.js', 'beta.js', 'app.js',
  'font-lexend.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'
];

// All of the files are saved, or none are. If one fails, this version is dropped and the old one keeps working.
// "reload" skips the browser's own copies, so an old file can't slip into a new version.
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(file => new Request(file, { cache: 'reload' })))));
});

// Other apps share this web address. Only names that are exactly this app's id and an old version number are removed.
const isOldCopy = name => name !== CACHE && name.startsWith(PREFIX) && /^\d+\.\d+\.\d+$/.test(name.slice(PREFIX.length));

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (isOldCopy(name)) await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'about') event.ports[0]?.postMessage(APP); // the page asks what is in the update
  if (event.data === 'update') self.skipWaiting(); // only after the person taps Update now
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(request, { ignoreSearch: true });
    if (saved) return saved;
    try { return await fetch(request); } catch (error) {
      if (request.mode === 'navigate') { const home = await cache.match('index.html'); if (home) return home; }
      throw error;
    }
  })());
});
