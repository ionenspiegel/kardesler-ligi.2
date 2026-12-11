const CACHE = 'krd-cache-20261212-mobile-polish-1797027800';
const ASSETS = ['/', '/manifest.json', '/icons/icon-192.png'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.all(ASSETS.map(a =>
        fetch(a, { cache: 'no-store' })
          .then(res => (res && res.ok ? cache.put(a, res) : null))
          .catch(() => null)
      )))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.startsWith('/api/')) return;
  // krd-skip-media: Range/206 ve medya dosyalari onbellege alinmaz
  if (req.headers.has('range') || /\.(mp3|ogg|wav|m4a|mp4|webm)$/i.test(url.pathname)) return;

  event.respondWith(
    fetch((req.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html') ? new Request(req, { cache: 'no-store' }) : req)
      .then(res => {
        if (res.ok && res.status === 200 && url.origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then(cached => cached || caches.match('/')))
  );
});

self.addEventListener('push', event => {
  let data = { title: 'KRD Ligi', body: 'Ligde yeni bir gelişme var!', url: '/' };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch (e) {
    if (event.data) data.body = event.data.text();
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'KRD Ligi', {
      body: data.body || '',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: 'krd-cache-20261212-mobile-polish-1797027800' + Date.now(),
      renotify: true,
      requireInteraction: false,
      vibrate: [180, 90, 180],
      data: { url: data.url || '/' }
    })
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if ('focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(targetUrl);
    })
  );
});




