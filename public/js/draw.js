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

        // 2. "Bildirim Acik / Kapali" butonunu sol alttan alip Sohbetin sagina yerlestir
    const chatBtn = Array.from(document.querySelectorAll('button')).find(b =>
      (b.textContent || '').trim().includes('Sohbet') && b.offsetParent !== null
    );
    const bellBtn = document.getElementById('krdPushBtn') || Array.from(document.querySelectorAll('button')).find(b => {
      if (b === chatBtn || b.id === 'krdOpenKuralarBtn') return false;
      const t = (b.textContent || '').trim();
      return (t.includes('Bildirim Açık') || t.includes('Bildirim Kapalı') || t === 'Bildirim') && b.offsetParent !== null;
    });

    if (bellBtn && chatBtn && chatBtn.parentElement) {
      bellBtn.setAttribute('data-krd-top-bell', '1');
      if (bellBtn.previousElementSibling !== chatBtn) {
        chatBtn.insertAdjacentElement('afterend', bellBtn);
      }
      bellBtn.style.setProperty('position', 'static', 'important');
      bellBtn.style.setProperty('inset', 'auto', 'important');
      bellBtn.style.setProperty('top', 'auto', 'important');
      bellBtn.style.setProperty('right', 'auto', 'important');
      bellBtn.style.setProperty('bottom', 'auto', 'important');
      bellBtn.style.setProperty('left', 'auto', 'important');
      bellBtn.style.setProperty('transform', 'none', 'important');
      bellBtn.style.setProperty('display', 'inline-flex', 'important');
      bellBtn.style.setProperty('align-items', 'center', 'important');
      bellBtn.style.setProperty('justify-content', 'center', 'important');
      bellBtn.style.setProperty('gap', '5px', 'important');
      bellBtn.style.setProperty('margin', '0 0 0 6px', 'important');
      bellBtn.style.setProperty('height', '36px', 'important');
      bellBtn.style.setProperty('padding', '0 11px', 'important');
      bellBtn.style.setProperty('border-radius', '999px', 'important');
      bellBtn.style.setProperty('font-size', '12.5px', 'important');
      bellBtn.style.setProperty('font-weight', '800', 'important');
      bellBtn.style.setProperty('z-index', '10', 'important');
    }

    // 2b. "Bildirimler aktif!" onay kutusunu en uste al ve kucult
    document.querySelectorAll('div').forEach(el => {
      if (el.id === 'krdStaticKuralarWrapper' || el.closest('#krdStaticKuralarWrapper')) return;
      const txt = (el.textContent || '').trim();
      if (
        (txt.includes('Bildirimler aktif!') || txt.includes('Bildirimler kapatıldı')) &&
        txt.length < 180 &&
        el.children.length <= 2
      ) {
        el.setAttribute('data-krd-top-toast', '1');
        if (txt.includes('Bildirimler aktif!') && !el.dataset.krdShortened) {
          el.dataset.krdShortened = '1';
          el.innerHTML = '🔔 <b>Bildirimler aktif!</b> Skor ve duyurular anında gelecek.';
        }
      }
    });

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
