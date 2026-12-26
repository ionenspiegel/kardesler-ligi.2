const CACHE = 'krd-cache-20261226-v17';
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
  const isVersionedCode = !isHtml && /\.(js|css)$/i.test(url.pathname) && url.searchParams.has('v');
  const isCodeAsset = !isHtml && !isVersionedCode && /\.(js|css)$/i.test(url.pathname);
  const isStaticAsset = isVersionedCode || (!isHtml && !isCodeAsset && url.pathname !== '/sw.js' && STATIC_EXT.test(url.pathname));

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
        if (cached) return cached;
        if (isHtml) {
          return new Response(
            '<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KRD Ligi</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0f172a;color:#e2e8f0;font-family:system-ui,-apple-system,sans-serif;text-align:center;padding:24px}.card{max-width:340px;background:#1e293b;border:1px solid rgba(148,163,184,.25);border-radius:16px;padding:24px}h2{margin:0 0 8px;font-size:18px}p{margin:0 0 18px;font-size:13.5px;color:#94a3b8;line-height:1.5}button{border:none;border-radius:10px;background:#0284c7;color:#fff;font-weight:700;padding:10px 18px;font-size:14px;cursor:pointer}</style></head><body><div class="card"><h2>Bağlantı Kurulamadı</h2><p>İnternet bağlantısı geçici olarak kesildi. Bağlantını kontrol edip tekrar deneyebilirsin.</p><button onclick="location.reload()">Tekrar Dene</button></div></body></html>',
            { status: 503, statusText: 'Service Unavailable', headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          );
        }
        return new Response('Offline', {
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
  const title = data.title || 'KRD Ligi';
  const options = {
    body: data.body || '',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    vibrate: [180, 70, 180, 70, 260],
    silent: false,
    timestamp: data.ts || Date.now(),
    tag: (data.tag || 'krd-push') + '-' + Date.now(),
    renotify: true,
    actions: [
      { action: 'open', title: '⚡ Ligi Aç' },
      { action: 'close', title: 'Kapat' }
    ],
    data: { url: data.url || '/' }
  };
  if (data.image && typeof data.image === 'string' && data.image.startsWith('https://')) options.image = data.image;
  event.waitUntil(
    self.registration.showNotification(title, options).catch(() =>
      self.registration.showNotification(title, {
        body: options.body,
        icon: '/icons/icon-192.png',
        data: options.data
      })
    )
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  if (event.action === 'close') return;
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