'use strict';

const prefix = 'educamus:' + self.registration.scope + ':';
const cacheName = prefix + 'v0.1-r12';
const files = [
  './index.html', './assets/styles.css', './assets/search.js', './assets/app.js',
  './assets/library.js', './assets/vendor/xlsx.full.min.js',
  './assets/icon.svg', './assets/gep-musique.svg', './assets/icon-192.png', './assets/icon-512.png',
  './manifest.webmanifest'
];
const assetURLs = new Set([...files, './data/oeuvres.json'].map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(async cache => {
    await cache.addAll(files);
    await cache.add('./data/oeuvres.json').catch(() => { /* Le dépôt public peut omettre la base. */ });
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(prefix) && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const scope = new URL(self.registration.scope);
  const isHome = event.request.mode === 'navigate' && url.origin === scope.origin &&
    [scope.pathname, scope.pathname + 'index.html'].includes(url.pathname);
  if (!isHome && !assetURLs.has(url.href)) return;
  event.respondWith(caches.open(cacheName).then(async cache => {
    const key = isHome ? './index.html' : event.request;
    return await cache.match(key) || fetch(event.request);
  }));
});
