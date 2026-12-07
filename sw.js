const root = self.registration.scope;
const prefix = 'iron-diary:' + root + ':';
const cacheName = prefix + '1';
const files = [
  'index.html', 'app.css', 'app.js', 'training.js', 'training.css', 'body.js', 'hero.svg',
  'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'
];
const urls = new Set(files.map(path => new URL(path, root).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...urls].map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (!url.href.startsWith(root)) return;
  url.search = '';
  url.hash = '';
  const isHome = event.request.mode === 'navigate' && [root, root + 'index.html'].includes(url.href);
  const key = isHome ? root + 'index.html' : url.href;
  if (!urls.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(key)) || fetch(event.request);
  })());
});

