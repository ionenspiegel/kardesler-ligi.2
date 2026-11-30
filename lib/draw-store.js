'use strict';

function sanitizeLiveDrawState(raw) {
  try {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!obj || typeof obj !== 'object') return JSON.stringify({ active: false });
    if (!obj.active) return JSON.stringify({ active: false });
    return JSON.stringify({
      active: true,
      startedAt: String(obj.startedAt || Date.now()).slice(0, 32),
      title: String(obj.title || 'KRD Ligi Canlı Kura Çekimi').slice(0, 100),
      spinning: Boolean(obj.spinning),
      currentDrum: String(obj.currentDrum || '').slice(0, 140),
      pairs: Array.isArray(obj.pairs) ? obj.pairs.slice(0, 32).map(p => String(p).slice(0, 120)) : []
    });
  } catch {
    return JSON.stringify({ active: false });
  }
}

module.exports = {
  sanitizeLiveDrawState
};
