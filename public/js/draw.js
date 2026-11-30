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

    // 2. Bildirim butonunu Sohbetin sagina yerlestir
    const pushBtn = document.getElementById('krdPushBtn');
    const chatBtn = Array.from(document.querySelectorAll('button')).find(b =>
      b.id !== 'krdPushBtn' && (b.textContent || '').includes('Sohbet') && b.offsetParent !== null
    );
    if (pushBtn && chatBtn && chatBtn.parentElement) {
      if (pushBtn.previousElementSibling !== chatBtn) {
        chatBtn.insertAdjacentElement('afterend', pushBtn);
      }
      pushBtn.style.setProperty('position', 'static', 'important');
      pushBtn.style.setProperty('display', 'inline-flex', 'important');
      pushBtn.style.setProperty('align-items', 'center', 'important');
      pushBtn.style.setProperty('justify-content', 'center', 'important');
      pushBtn.style.setProperty('margin-left', '6px', 'important');
      pushBtn.style.setProperty('width', 'auto', 'important');
      pushBtn.style.setProperty('min-width', '40px', 'important');
      pushBtn.style.setProperty('height', '38px', 'important');
      pushBtn.style.setProperty('padding', '0 12px', 'important');
      pushBtn.style.setProperty('border-radius', '999px', 'important');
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
