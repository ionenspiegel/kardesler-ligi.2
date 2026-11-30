'use strict';

const rateBuckets = new Map();

// Bellek sismesine karsi her 5 dakikada bir suresi dolmus kayitlari temizle
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rateBuckets.entries()) {
    if (now - v.ts > 600000) rateBuckets.delete(k);
  }
}, 300000).unref();

function getClientIp(req) {
  const xff = String((req && req.headers && req.headers['x-forwarded-for']) || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  if (xff.length) return xff[xff.length - 1];
  return (req && req.socket && req.socket.remoteAddress) || '0.0.0.0';
}

function checkRateLimit(key, maxHits, windowMs) {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now - entry.ts > windowMs) {
    rateBuckets.set(key, { count: 1, ts: now });
    return { allowed: true, remaining: maxHits - 1 };
  }
  if (entry.count >= maxHits) {
    return { allowed: false, remaining: 0, retryAfterMs: windowMs - (now - entry.ts) };
  }
  entry.count += 1;
  return { allowed: true, remaining: maxHits - entry.count };
}

function applySecurityHeaders(res) {
  if (!res || res.headersSent) return;
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

module.exports = {
  getClientIp,
  checkRateLimit,
  applySecurityHeaders
};
