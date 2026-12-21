const CACHE = 'krd-cache-20261221-winter-2027-v7';
const ASSETS = ['/', '/manifest.json', '/icons/icon-192.png'];
const STATIC_EXT = /\.(css|js|png|jpg|jpeg|webp|svg|ico|woff|woff2)$/i;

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
  if (url.origin !== self.location.origin) return;
  const acceptsEventStream = (req.headers.get('accept') || '').includes('text/event-stream');
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname === '/admin-manifest.json' ||
    acceptsEventStream ||
    url.pathname.startsWith('/music/') ||
    url.pathname.startsWith('/ost/')
  ) return;

  const isHtml = req.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html';
  const isStaticAsset = !isHtml && url.pathname !== '/sw.js' && STATIC_EXT.test(url.pathname);

  if (isStaticAsset) {
    event.respondWith(
      caches.match(req).then(cached => {
        if (cached) return cached;
        return fetch(req).then(res => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
          }
          return res;
        }).catch(async () => (await caches.match(req)) || new Response('Offline', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        }));
      })
    );
    return;
  }

  event.respondWith(
    fetch(isHtml ? new Request(req, { cache: 'no-store' }) : req)
      .then(res => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req) || await caches.match('/');
        return cached || new Response('Offline', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      })
  );
});

self.addEventListener('push', event => {
  let data = { title: 'KRD Ligi', body: 'Ligde yeni bir gelişme var!', url: '/' };
  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === 'object') data = Object.assign(data, parsed);
    } catch (_) {
      const txt = event.data.text();
      if (txt) data.body = txt;
    }
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'KRD Ligi', {
      body: data.body || '',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: CACHE + '-' + Date.now(),
      renotify: true,
      data: { url: data.url || '/' }
    })
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          if ('navigate' in client && client.url !== targetUrl) {
            return client.navigate(targetUrl).catch(() => null);
          }
          return Promise.resolve();
        }
      }
      if (clients.openWindow) return clients.openWindow(targetUrl);
      return Promise.resolve();
    })
  );
});