(function() {
  function getSt() {
    try { return (typeof S !== 'undefined' && S) ? S : (window.S || null); } catch { return window.S || null; }
  }
  function getDraw() {
    const st = getSt();
    try {
      if (st && st.settings && st.settings.live_draw_state) {
        return JSON.parse(st.settings.live_draw_state);
      }
    } catch {}
    return null;
  }

  document.addEventListener('click', function(e) {
    if (e.target && e.target.closest('#krdOpenKuralarBtn')) {
      const box = document.getElementById('krdKuralarSalonBox');
      if (box) {
        const show = box.style.display !== 'block';
        box.style.display = show ? 'block' : 'none';
        window.__krdSalonClosed = !show;
      }
    }
    if (e.target && e.target.closest('#krdHideKuralarSalonBtn')) {
      const box = document.getElementById('krdKuralarSalonBox');
      if (box) box.style.display = 'none';
      window.__krdSalonClosed = true;
    }
  });

  setInterval(function() {
    // 1. Kuralar kutusu silinirse diye garantile (main-content icinde en ustte tut)
    const mainEl = document.getElementById('main-content');
    const wrap = document.getElementById('krdStaticKuralarWrapper');
    if (mainEl && wrap && mainEl.firstElementChild !== wrap) {
      mainEl.insertBefore(wrap, mainEl.firstChild);
    }

    // 2. Bildirim butonunu sag ustte tut
    const pushBtn = document.getElementById('krdPushBtn');
    if (pushBtn) {
      pushBtn.style.setProperty('position', 'fixed', 'important');
      pushBtn.style.setProperty('top', '12px', 'important');
      pushBtn.style.setProperty('right', '14px', 'important');
      pushBtn.style.setProperty('bottom', 'auto', 'important');
      pushBtn.style.setProperty('left', 'auto', 'important');
    }

    // 3. Canli kura verisini yansit
    const d = getDraw();
    const btn = document.getElementById('krdOpenKuralarBtn');
    const badge = document.getElementById('krdKuralarLiveBadge');
    const title = document.getElementById('krdKuralarSalonTitle');
    const drum = document.getElementById('krdKuralarDrumDisplay');
    const list = document.getElementById('krdKuralarPairsList');
    const box = document.getElementById('krdKuralarSalonBox');
    if (!btn || !badge || !drum || !list || !box) return;

    if (!d || !d.active) {
      btn.classList.remove('is-live');
      badge.textContent = 'Hazır';
      badge.style.background = 'rgba(148,163,184,0.2)';
      badge.style.color = '#e2e8f0';
      if (title) title.textContent = '🎰 KRD LİGİ — CANLI KURA SALONU';
      drum.textContent = '🏆 Kura torbası hazır. Yönetici canlı kura başlattığında çekiliş burada canlı yayınlanır.';
      list.innerHTML = '';
      return;
    }

    if (d.spinning) {
      btn.classList.add('is-live');
      badge.textContent = '🔴 CANLI YAYIN';
      badge.style.background = '#ef4444';
      badge.style.color = '#ffffff';
      if (!window.__krdSalonClosed) box.style.display = 'block';
    } else {
      btn.classList.remove('is-live');
      badge.textContent = '✅ Sonuçlar';
      badge.style.background = '#059669';
      badge.style.color = '#ffffff';
    }

    if (title) title.textContent = '🎰 ' + (d.title || 'KRD LİGİ KURA ÇEKİMİ');
    drum.textContent = d.currentDrum || '🏆 KURA TORBASI';

    const pairs = Array.isArray(d.pairs) ? d.pairs : [];
    list.innerHTML = pairs.map((p, i) =>
      '<div class="krd-kura-pair-row"><span>🏆 ' + (i + 1) + '. Eşleşme</span><span>' + p + '</span></div>'
    ).join('');
  }, 400);
})();
