// オフライン用：アプリの画面一式を端末に保存し、通信がなくても開けるようにする。
// 教材はアプリ側で端末内（localStorage）に保存するので、ここでは扱わない。
const VERSION = '42c9235958';
const CACHE = 'duo-study-' + VERSION;
const SHELL = ['./', './index.html', './study.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('duo-study-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// 保存済みの画面をすぐ返し（屋外で通信が不安定でも待たない）、通信できるときは裏で最新版に更新する。
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const key = request.mode === 'navigate' ? './index.html' : request;
    const cached = await cache.match(key, { ignoreSearch: true });
    const update = fetch(request).then(response => {
      if (response.ok) cache.put(key, response.clone());
      return response;
    }).catch(() => null);
    if (cached) { event.waitUntil(update); return cached; }
    return (await update) || new Response('オフラインです。一度オンラインで開いてください。', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }));
});
