/* KRD Ligi — Sesli & Titreşimli Canlı Skor / Bildirim Merkezi */
(function () {
  'use strict';

  const STORE_SOUND = 'krd_live_sound_v1';
  const STORE_VIB = 'krd_live_vib_v1';
  const STORE_SEEN = 'krd_live_seen_id_v1';

  let audioCtx = null;
  let items = [];
  let activeFilter = 'all';
  let pollTimer = null;
  let unreadCount = 0;
  let lastBannerId = 0;

  function isSoundOn() { return localStorage.getItem(STORE_SOUND) !== '0'; }
  function isVibOn() { return localStorage.getItem(STORE_VIB) !== '0'; }
  function getSeenId() { return Number(localStorage.getItem(STORE_SEEN) || 0) || 0; }
  function setSeenId(id) { try { localStorage.setItem(STORE_SEEN, String(id || 0)); } catch {} }

  function ensureAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch { return null; }
  }

  function playTone(kind) {
    if (!isSoundOn()) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const seq = kind === 'leader'
      ? [[523.25, 0, 0.14], [659.25, 0.13, 0.14], [783.99, 0.26, 0.24], [1046.5, 0.42, 0.34]]
      : kind === 'goal'
        ? [[587.33, 0, 0.11], [880, 0.10, 0.22], [1174.66, 0.24, 0.28]]
        : [[660, 0, 0.09], [880, 0.08, 0.18]];
    seq.forEach(([freq, offset, dur]) => {
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = kind === 'leader' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.11, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.02);
      } catch {}
    });
  }

  function vibratePattern(kind) {
    if (!isVibOn() || !navigator.vibrate) return;
    try {
      if (kind === 'leader') navigator.vibrate([90, 40, 90, 40, 180]);
      else if (kind === 'goal') navigator.vibrate([70, 35, 130]);
      else navigator.vibrate([45]);
    } catch {}
  }

  function relTime(iso) {
    if (!iso) return '';
    const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diff < 60) return 'az önce';
    if (diff < 3600) return Math.floor(diff / 60) + ' dk önce';
    if (diff < 86400) return Math.floor(diff / 3600) + ' sa önce';
    return Math.floor(diff / 86400) + ' gün önce';
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function catMeta(item) {
    const c = String(item.category || '').toLowerCase();
    const t = String(item.title || '').toLowerCase();
    if (c === 'standings' || t.includes('lider') || t.includes('podyum')) return { key: 'standings', label: 'Sıralama', icon: '👑', col: '#f5c451' };
    if (c === 'live' || c === 'goals' || t.includes('maç sonucu') || t.includes('gol') || t.includes('tarihi fark')) return { key: 'live', label: 'Maç', icon: '⚽', col: '#22e08a' };
    return { key: 'announcements', label: 'Duyuru', icon: '📢', col: '#fde68a' };
  }

  function injectStyles() {
    if (document.getElementById('krdLiveCenterCss')) return;
    const st = document.createElement('style');
    st.id = 'krdLiveCenterCss';
    st.textContent = `
      @keyframes krdBannerIn { from { transform: translate(-50%, -28px) scale(.94); opacity: 0; } to { transform: translate(-50%, 0) scale(1); opacity: 1; } }
      @keyframes krdBannerOut { from { transform: translate(-50%, 0) scale(1); opacity: 1; } to { transform: translate(-50%, -24px) scale(.95); opacity: 0; } }
      @keyframes krdNotifSlide { from { transform: translateY(20px) scale(.98); opacity: 0; } to { transform: translateY(0) scale(1); opacity: 1; } }
      @keyframes krdLivePulseDot { 0%,100% { box-shadow: 0 0 0 0 rgba(34,224,138,.65); } 50% { box-shadow: 0 0 0 7px rgba(34,224,138,0); } }
      html body button#krdLiveBellPill {
        position: fixed !important; right: 12px !important; left: auto !important; top: auto !important;
        bottom: calc(182px + env(safe-area-inset-bottom, 0px)) !important;
        z-index: 2147483639 !important; pointer-events: auto !important;
        display: inline-flex !important; align-items: center !important; justify-content: center !important; gap: 6px !important;
        width: auto !important; min-width: 44px !important; max-width: 140px !important;
        height: 42px !important; min-height: 42px !important; max-height: 42px !important;
        padding: 0 13px !important; margin: 0 !important; flex: 0 0 auto !important;
        border-radius: 999px !important; box-sizing: border-box !important;
        background: linear-gradient(135deg, #101b15 0%, #192920 100%) !important;
        border: 1px solid rgba(245,196,81,0.52) !important;
        color: #fde68a !important; font-weight: 900 !important; font-size: 13px !important; cursor: pointer !important;
        box-shadow: 0 10px 26px rgba(0,0,0,0.52), 0 0 18px rgba(245,196,81,0.16) !important;
        transition: transform .18s ease, box-shadow .18s ease !important;
      }
      html body button#krdLiveBellPill:hover {
        transform: translateY(-2px) scale(1.04) !important;
        background: linear-gradient(135deg, #16261e 0%, #213429 100%) !important;
        border-color: #f5c451 !important;
        box-shadow: 0 14px 30px rgba(0,0,0,0.6), 0 0 22px rgba(245,196,81,0.28) !important;
      }
      @media (max-width: 899px) {
        html body button#krdLiveBellPill {
          bottom: calc(178px + env(safe-area-inset-bottom, 0px)) !important;
          right: 10px !important; height: 38px !important; min-height: 38px !important; max-height: 38px !important;
          min-width: 40px !important; padding: 0 11px !important;
        }
      }
      #krdLiveBadge {
        display: none; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px;
        background: linear-gradient(135deg,#ef4444,#b91c1c); color: #fff;
        font-size: 10px; font-weight: 900; align-items: center; justify-content: center;
        box-shadow: 0 2px 8px rgba(239,68,68,0.45);
      }
      html body #krdLiveBanner {
        position: fixed !important; top: 18px !important; left: 50% !important; transform: translateX(-50%) !important; z-index: 2147483647 !important;
        width: min(92vw, 430px) !important; padding: 12px 14px !important; border-radius: 16px !important;
        background: linear-gradient(145deg, rgba(11,17,14,0.98), rgba(18,29,23,0.98)) !important;
        border: 1px solid rgba(245,196,81,0.55) !important;
        box-shadow: 0 18px 46px rgba(0,0,0,0.68), 0 0 24px rgba(34,224,138,0.18) !important;
        display: none; cursor: pointer; animation: krdBannerIn .3s cubic-bezier(.22,1,.36,1);
        backdrop-filter: blur(12px);
      }
      html body #krdLiveBanner.krd-banner-leaving {
        animation: krdBannerOut .26s ease forwards !important;
        pointer-events: none !important;
      }
      html body button#krdLiveBannerClose {
        width: 22px !important; height: 22px !important; min-width: 22px !important; min-height: 22px !important;
        padding: 0 !important; margin: 0 !important; border-radius: 999px !important;
        background: rgba(245,196,81,0.14) !important; border: 1px solid rgba(245,196,81,0.34) !important;
        color: #fde68a !important; font-size: 11px !important; font-weight: 900 !important; line-height: 1 !important;
        display: inline-flex !important; align-items: center !important; justify-content: center !important; cursor: pointer !important;
      }
      html body #krdNotifBackdrop {
        position: fixed !important; inset: 0 !important; z-index: 2147483645 !important;
        background: rgba(3,7,5,0.72) !important; backdrop-filter: blur(6px);
        display: none; align-items: center; justify-content: center; padding: 14px;
      }
      html body #krdNotifCenter {
        width: min(96vw, 520px); max-height: 86vh; display: flex; flex-direction: column;
        border-radius: 20px; overflow: hidden;
        background: linear-gradient(160deg, #0b110e 0%, #121c17 60%, #0a100d 100%) !important;
        border: 1px solid rgba(245,196,81,0.38) !important;
        box-shadow: 0 24px 64px rgba(0,0,0,0.75);
        animation: krdNotifSlide .24s cubic-bezier(.22,1,.36,1);
      }
      .krd-nc-head {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        padding: 15px 17px; border-bottom: 1px solid rgba(245,196,81,0.16);
        background: rgba(16,26,21,0.78);
      }
      .krd-nc-controls {
        display: flex; flex-wrap: wrap; gap: 7px; padding: 10px 16px;
        border-bottom: 1px solid rgba(245,196,81,0.12); background: rgba(9,15,12,0.7);
      }
      html body button#krdNcClose {
        width: 34px !important; height: 34px !important; padding: 0 !important; border-radius: 10px !important;
        background: rgba(245,196,81,0.14) !important; border: 1px solid rgba(245,196,81,0.38) !important;
        color: #fde68a !important; font-size: 16px !important; font-weight: 900 !important; cursor: pointer !important;
      }
      html body button.krd-nc-chip {
        padding: 6px 11px !important; border-radius: 999px !important; font-size: 11.5px !important; font-weight: 800 !important; cursor: pointer !important;
        border: 1px solid rgba(245,196,81,0.24) !important; background: rgba(18,28,23,0.9) !important; color: #c2d4c9 !important;
        transition: all .16s ease !important;
      }
      html body button.krd-nc-chip.active { background: linear-gradient(135deg,#f5c451,#d49c24) !important; color: #0b110e !important; border-color: #f5c451 !important; }
      .krd-nc-list { padding: 12px 15px; overflow-y: auto; display: grid; gap: 9px; flex: 1; }
      .krd-nc-item {
        padding: 12px 13px; border-radius: 14px; background: rgba(15,24,19,0.92);
        border: 1px solid rgba(245,196,81,0.16); cursor: pointer;
        transition: transform .16s ease, border-color .16s ease, background .16s ease;
      }
      .krd-nc-item:hover { transform: translateX(3px); border-color: rgba(245,196,81,0.45); background: rgba(22,34,27,0.96); }
      .krd-live-dot { width: 8px; height: 8px; border-radius: 50%; background: #22e08a; display: inline-block; animation: krdLivePulseDot 2s infinite; }
    `;
    document.head.appendChild(st);
  }

  function hideLiveBanner(el) {
    if (!el || el.style.display === 'none') return;
    clearTimeout(el._t);
    clearTimeout(el._h);
    el.classList.add('krd-banner-leaving');
    el._h = setTimeout(() => {
      el.style.display = 'none';
      el.classList.remove('krd-banner-leaving');
    }, 260);
  }

  function showLiveBanner(title, body, kind, url) {
    injectStyles();
    let el = document.getElementById('krdLiveBanner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'krdLiveBanner';
      document.body.appendChild(el);
    }
    clearTimeout(el._t);
    clearTimeout(el._h);
    el.classList.remove('krd-banner-leaving');
    const accent = kind === 'leader' ? '#f5c451' : kind === 'goal' ? '#22e08a' : '#fde68a';
    el.style.borderColor = accent;
    el.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:3px;">
        <span style="display:inline-flex;align-items:center;gap:6px;font-size:10.5px;font-weight:900;color:${accent};letter-spacing:.5px;"><span class="krd-live-dot"></span> CANLI BİLDİRİM</span>
        <span style="display:inline-flex;align-items:center;gap:6px;">
          <span style="font-size:10px;color:#9eb5a8;">şimdi</span>
          <button type="button" id="krdLiveBannerClose" aria-label="Kapat">✕</button>
        </span>
      </div>
      <div style="font-size:13.5px;font-weight:900;color:#f3f7f4;line-height:1.25;">${esc(title)}</div>
      <div style="font-size:12px;color:#c2d4c9;margin-top:2px;line-height:1.35;">${esc(body)}</div>
    `;
    el.style.display = 'block';
    const closeBtn = el.querySelector('#krdLiveBannerClose');
    if (closeBtn) {
      closeBtn.onclick = ev => {
        ev.stopPropagation();
        hideLiveBanner(el);
      };
    }
    el.onclick = () => {
      hideLiveBanner(el);
      if (url && url.startsWith('/#')) location.hash = url.slice(1);
      else openNotifCenter();
    };
    el._t = setTimeout(() => hideLiveBanner(el), 3800);
  }

  function triggerAlert(title, body, kind, url) {
    playTone(kind);
    vibratePattern(kind);
    showLiveBanner(title, body, kind, url);
  }

  function updateBadge() {
    const b = document.getElementById('krdLiveBadge');
    if (!b) return;
    if (unreadCount > 0) {
      b.textContent = unreadCount > 9 ? '9+' : String(unreadCount);
      b.style.display = 'inline-flex';
    } else {
      b.style.display = 'none';
    }
  }

  function renderList() {
    const listEl = document.getElementById('krdNotifCenterList');
    if (!listEl) return;
    const filtered = activeFilter === 'all' ? items : items.filter(it => catMeta(it).key === activeFilter);
    if (!filtered.length) {
      listEl.innerHTML = `<div style="text-align:center;padding:30px 14px;color:#9eb5a8;font-size:13px;">Bu kategoride henüz bildirim yok.</div>`;
      return;
    }
    listEl.innerHTML = filtered.map(it => {
      const m = catMeta(it);
      const borderCol = (it.color && /^#[0-9a-f]{6}$/i.test(it.color)) ? it.color : m.col;
      return `
        <div class="krd-nc-item" style="border-left:3px solid ${borderCol};" data-url="${esc(it.url || '/')}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
            <span style="display:inline-flex;align-items:center;gap:5px;font-size:10.5px;font-weight:900;color:${m.col};">${m.icon} ${m.label}</span>
            <span style="font-size:10.5px;color:#8fa598;">${relTime(it.ts)}</span>
          </div>
          <div style="font-size:13px;font-weight:900;color:#f3f7f4;line-height:1.3;">${esc(it.title)}</div>
          <div style="font-size:12px;color:#bfd1c6;margin-top:3px;line-height:1.4;">${esc(it.body)}</div>
          ${it.sent > 0 ? `<div style="margin-top:6px;font-size:10px;color:#86efac;font-weight:700;">📡 ${Number(it.sent)} cihaza ulaştı</div>` : ''}
        </div>
      `;
    }).join('');
    listEl.querySelectorAll('.krd-nc-item').forEach(card => {
      card.onclick = () => {
        const u = card.getAttribute('data-url') || '/';
        closeNotifCenter();
        if (u.startsWith('/#')) location.hash = u.slice(1);
      };
    });
  }

  function buildDrawer() {
    injectStyles();
    if (document.getElementById('krdNotifBackdrop')) return;
    const bg = document.createElement('div');
    bg.id = 'krdNotifBackdrop';
    bg.innerHTML = `
      <div id="krdNotifCenter" role="dialog" aria-label="Bildirim Merkezi">
        <div class="krd-nc-head">
          <div>
            <div style="font-size:15.5px;font-weight:900;color:#fde68a;display:flex;align-items:center;gap:8px;"><span class="krd-live-dot"></span> Canlı Bildirim Merkezi</div>
            <div style="font-size:11px;color:#9eb5a8;margin-top:2px;">Maç sonuçları, liderlik değişimleri ve duyuru arşivi</div>
          </div>
          <button type="button" id="krdNcClose" style="width:34px;height:34px;border-radius:10px;background:rgba(245,196,81,0.12);border:1px solid rgba(245,196,81,0.3);color:#fde68a;font-size:16px;font-weight:900;cursor:pointer;">✕</button>
        </div>
        <div class="krd-nc-controls">
          <button type="button" class="krd-nc-chip" id="krdNcSoundBtn">🔊 Ses</button>
          <button type="button" class="krd-nc-chip" id="krdNcVibBtn">📳 Titreşim</button>
          <button type="button" class="krd-nc-chip" id="krdNcTestBtn" style="border-color:rgba(34,224,138,0.45);color:#86efac;">▶ Test</button>
          <button type="button" class="krd-nc-chip" id="krdNcRefreshBtn">↻ Yenile</button>
        </div>
        <div class="krd-nc-controls" style="gap:6px;">
          <button type="button" class="krd-nc-chip active" data-filter="all">Tümü</button>
          <button type="button" class="krd-nc-chip" data-filter="live">⚽ Maçlar</button>
          <button type="button" class="krd-nc-chip" data-filter="standings">👑 Sıralama</button>
          <button type="button" class="krd-nc-chip" data-filter="announcements">📢 Duyuru</button>
        </div>
        <div id="krdNotifCenterList" class="krd-nc-list"><div style="text-align:center;padding:24px;color:#9eb5a8;">Yükleniyor...</div></div>
      </div>
    `;
    document.body.appendChild(bg);
    bg.addEventListener('click', e => { if (e.target === bg) closeNotifCenter(); });
    document.getElementById('krdNcClose').onclick = closeNotifCenter;

    const syncBtns = () => {
      const sb = document.getElementById('krdNcSoundBtn');
      const vb = document.getElementById('krdNcVibBtn');
      if (sb) { sb.textContent = isSoundOn() ? '🔊 Ses: Açık' : '🔇 Ses: Kapalı'; sb.classList.toggle('active', isSoundOn()); }
      if (vb) { vb.textContent = isVibOn() ? '📳 Titreşim: Açık' : '📴 Titreşim: Kapalı'; vb.classList.toggle('active', isVibOn()); }
    };
    syncBtns();
    document.getElementById('krdNcSoundBtn').onclick = () => { localStorage.setItem(STORE_SOUND, isSoundOn() ? '0' : '1'); syncBtns(); if (isSoundOn()) playTone('notify'); };
    document.getElementById('krdNcVibBtn').onclick = () => { localStorage.setItem(STORE_VIB, isVibOn() ? '0' : '1'); syncBtns(); if (isVibOn()) vibratePattern('notify'); };
    document.getElementById('krdNcTestBtn').onclick = () => { triggerAlert('👑 KRD Ligi Canlı Test', 'Ses ve titreşim başarıyla çalışıyor! Gol ve liderlik alarmları aktif.', 'leader', '/#puan'); };
    document.getElementById('krdNcRefreshBtn').onclick = () => fetchHistory(true);

    bg.querySelectorAll('[data-filter]').forEach(btn => {
      btn.onclick = () => {
        activeFilter = btn.getAttribute('data-filter');
        bg.querySelectorAll('[data-filter]').forEach(b => b.classList.toggle('active', b === btn));
        renderList();
      };
    });
  }

  async function fetchHistory(forceRender) {
    try {
      const r = await fetch('/api/push/history?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const d = await r.json();
      const arr = Array.isArray(d.items) ? d.items : (Array.isArray(d) ? d : []);
      if (!arr.length) return;
      const seen = getSeenId();
      const newestId = Number(arr[0].id || 0);
      if (seen > 0 && newestId > seen) {
        // Aynı bildirimin her 45sn'de bir tekrar fırlamasını engellemek için ID'yi hemen kaydet
        setSeenId(newestId);
        const fresh = arr.filter(x => Number(x.id || 0) > seen);
        const top = arr[0];
        const tsMs = top && top.ts ? Date.parse(top.ts) : 0;
        const isRecent = !tsMs || (Date.now() - tsMs) <= 10 * 60 * 1000;
        if (isRecent && newestId !== lastBannerId) {
          lastBannerId = newestId;
          unreadCount += fresh.length;
          const m = catMeta(top);
          const kind = m.key === 'standings' ? 'leader' : m.key === 'live' ? 'goal' : 'notify';
          triggerAlert(top.title || 'KRD Ligi', top.body || '', kind, top.url || '/');
          updateBadge();
        }
      } else if (seen === 0 && newestId > 0) {
        setSeenId(newestId);
      }
      items = arr;
      if (forceRender || (document.getElementById('krdNotifBackdrop')?.style.display === 'flex')) renderList();
    } catch {}
  }

  function openNotifCenter() {
    buildDrawer();
    const bg = document.getElementById('krdNotifBackdrop');
    if (bg) bg.style.display = 'flex';
    unreadCount = 0;
    if (items.length && items[0].id) setSeenId(Number(items[0].id));
    updateBadge();
    fetchHistory(true);
    renderList();
  }

  function closeNotifCenter() {
    const bg = document.getElementById('krdNotifBackdrop');
    if (bg) bg.style.display = 'none';
  }

  function toggleNotifCenter() {
    const bg = document.getElementById('krdNotifBackdrop');
    if (bg && bg.style.display === 'flex') closeNotifCenter();
    else openNotifCenter();
  }

  function mountBellPill() {
    injectStyles();
    let pill = document.getElementById('krdLiveBellPill');
    if (pill) {
      pill.classList.remove('krd-real-ai-pill');
      return;
    }
    pill = document.createElement('button');
    pill.id = 'krdLiveBellPill';
    pill.type = 'button';
    pill.title = 'Canlı Bildirim Merkezi';
    pill.setAttribute('aria-label', 'Canlı Bildirim Merkezi');
    pill.innerHTML = '<span>🔔</span><span id="krdLiveBadge"></span>';
    pill.addEventListener('click', ev => {
      ev.preventDefault();
      ev.stopPropagation();
      toggleNotifCenter();
    });
    document.body.appendChild(pill);
    updateBadge();
    if (!window.__krdLiveEscBound) {
      window.__krdLiveEscBound = true;
      document.addEventListener('keydown', e => { if (e.key === 'Escape') closeNotifCenter(); });
    }
  }

  window.krdOpenNotifCenter = openNotifCenter;
  window.krdTriggerLiveAlert = triggerAlert;

  function boot() {
    mountBellPill();
    fetchHistory(false);
    if (!pollTimer) {
      pollTimer = setInterval(() => { if (!document.hidden) fetchHistory(false); }, 45000);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
