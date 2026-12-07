'use strict';
(function () {
  let activeMode = 'upcoming'; // 'upcoming' | 'played'
  let activeWeek = 'ALL';      // 'ALL' | '1'..'26'
  let filterTimer = null;

  function cleanPuanTabAndRadar() {
    document.querySelectorAll('div, section, article, h2, h3').forEach(el => {
      const txt = (el.textContent || '').trim();
      const up = txt.toUpperCase();

      // 1) Komuta radari kaldir
      if ((up.includes('KOMUTA RADARI') || up.includes('LİG KOMUTA')) && txt.length < 900) {
        el.style.setProperty('display', 'none', 'important');
        try { el.remove(); } catch (e) {}
        return;
      }

      // 2) Puan Tablosu sekmesindeki bos Maclar & Fikstur / Son Maclar / Siradaki Maclar blogunu kaldir
      if (txt === 'Maçlar & Fikstür' || txt === 'Son Maçlar' || txt === 'Sıradaki Maçlar') {
        el.style.setProperty('display', 'none', 'important');
        let sib = el.nextElementSibling;
        let guard = 0;
        while (sib && guard < 8) {
          const st = (sib.textContent || '').trim();
          if ((st.includes('Özet') && st.includes('H1')) || st === 'Son Maçlar' || st === 'Sıradaki Maçlar' || st === '') {
            sib.style.setProperty('display', 'none', 'important');
            sib = sib.nextElementSibling;
            guard++;
          } else break;
        }
      }

      // 3) Bos kalan Spor Gazetesi Mansetleri basligini gizle
      if (txt === 'Spor Gazetesi Manşetleri') {
        const next = el.nextElementSibling;
        if (!next || (next.textContent || '').trim() === '' || next.textContent.includes('Puan Durumu')) {
          el.style.setProperty('display', 'none', 'important');
        }
      }
    });

    // Puan Tablosu / Tahmin siralamasi icinde yanlislikla olusan filtre cubugu varsa kesin sil
    document.querySelectorAll('.krd-fixture-toolbar').forEach(tb => {
      const parentText = (tb.parentElement ? tb.parentElement.textContent : '');
      if (parentText.includes('Tahmin Kralı') || parentText.includes('1v1 Tahmin Oyunu') || parentText.includes('Puan Durumu')) {
        tb.remove();
      }
    });
  }

  function extractWeekNum(text) {
    const m1 = text.match(/Bittis*•s*H(d+)/i);
    if (m1) return m1[1];
    const m2 = text.match(/Haftas*(d+)/i);
    if (m2) return m2[1];
    const m3 = text.match(/H(d+)/i);
    if (m3) return m3[1];
    return '';
  }

  function isMatchCard(el) {
    if (!el || el.closest('.krd-fixture-toolbar') || el.closest('select')) return false;
    const t = (el.textContent || '').trim();
    if (t.length < 20 || t.length > 600) return false;
    // Puan tablosu satirlarini veya tahmin siralamasini asla mac karti sanma
    if (t.includes('Tahmin Kralı') || t.includes('1v1 Tahmin') || t.includes('Puan Durumu')) return false;

    const hasCardMarker = /Bitti\s*•\s*H\d+|Maç Sonucu Afişi/i.test(t);
    if (!hasCardMarker) return false;

    const hasScore = /\d+\s*-\s*\d+/.test(t);
    if (!hasScore) return false;

    // En icteki tekil karti sec (birden fazla karti saran dis kapsayiciyi alma)
    const childHasCard = Array.from(el.querySelectorAll('div, article, li')).some(ch => {
      const ct = (ch.textContent || '').trim();
      return ct.length >= 20 && /\d+\s*-\s*\d+/.test(ct) && /Bitti\s*•\s*H\d+|Maç Sonucu Afişi/i.test(ct);
    });
    return !childHasCard;
  }

  function getFixtureCards() {
    return Array.from(document.querySelectorAll('div, article, li')).filter(isMatchCard);
  }

  function applyMatchFilters() {
    const cards = getFixtureCards();
    if (!cards.length) return;

    const listParent = cards[0].parentElement;
    if (listParent) {
      listParent.style.removeProperty('display');
    }

    let visibleCount = 0;
    cards.forEach(card => {
      const txt = (card.textContent || '');
      const isPlayed = /Bitti\s*•\s*H\d+|Hükmen|Maç Sonucu Afişi/i.test(txt);
      const cardWeek = extractWeekNum(txt);

      const modeOk = (activeMode === 'played') ? isPlayed : !isPlayed;
      const weekOk = (activeWeek === 'ALL') ? true : (cardWeek === activeWeek);

      if (modeOk && weekOk) {
        card.style.removeProperty('display');
        visibleCount++;
      } else {
        card.style.setProperty('display', 'none', 'important');
      }
    });

    let emptyMsg = document.querySelector('.krd-empty-filter-msg');
    if (visibleCount === 0) {
      if (!emptyMsg && listParent) {
        emptyMsg = document.createElement('div');
        emptyMsg.className = 'krd-empty-filter-msg';
        listParent.insertBefore(emptyMsg, cards[0]);
      }
      if (emptyMsg) {
        emptyMsg.style.display = 'block';
        emptyMsg.textContent = (activeMode === 'played')
          ? (activeWeek === 'ALL' ? 'Henüz oynanmış maç bulunmuyor.' : ('H' + activeWeek + ' haftasında oynanmış maç bulunmuyor.'))
          : (activeWeek === 'ALL' ? 'Sırada bekleyen maç bulunmuyor.' : ('H' + activeWeek + ' haftasında oynanacak maç bulunmuyor.'));
      }
    } else if (emptyMsg) {
      emptyMsg.style.display = 'none';
    }
  }

  function scheduleFilter() {
    clearTimeout(filterTimer);
    filterTimer = setTimeout(applyMatchFilters, 60);
  }

  function setupFixtureToolbar() {
    const cards = getFixtureCards();
    if (!cards.length) return;

    const firstCard = cards[0];
    const listContainer = firstCard.parentElement;
    if (!listContainer) return;

    // Fikstur sekmesindeki "Tum Haftalar" dropdown'ini bul (varsa) ve sifirla
    const weekSelect = Array.from(document.querySelectorAll('select')).find(s =>
      Array.from(s.options).some(o => (o.textContent || '').includes('Tüm Haftalar'))
    );
    if (weekSelect && weekSelect.selectedIndex !== 0) {
      weekSelect.selectedIndex = 0;
      weekSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }

    // Eger toolbar baska yerdeyse kaldir, dogrudan mac listesinin hemen ustune koy
    let toolbar = document.querySelector('.krd-fixture-toolbar');
    if (toolbar && toolbar.nextElementSibling !== listContainer && toolbar.parentElement !== listContainer) {
      toolbar.remove();
      toolbar = null;
    }

    if (!toolbar) {
      toolbar = document.createElement('div');
      toolbar.className = 'krd-fixture-toolbar';

      const modeTabs = document.createElement('div');
      modeTabs.className = 'krd-match-mode-tabs';

      const btnUpcoming = document.createElement('button');
      btnUpcoming.type = 'button';
      btnUpcoming.className = 'krd-mode-btn active-upcoming';
      btnUpcoming.textContent = '📅 Oynanacak Fikstür';

      const btnPlayed = document.createElement('button');
      btnPlayed.type = 'button';
      btnPlayed.className = 'krd-mode-btn';
      btnPlayed.textContent = '✅ Oynanan Maçlar';

      btnUpcoming.addEventListener('click', function (e) {
        e.preventDefault();
        activeMode = 'upcoming';
        btnUpcoming.className = 'krd-mode-btn active-upcoming';
        btnPlayed.className = 'krd-mode-btn';
        applyMatchFilters();
      });

      btnPlayed.addEventListener('click', function (e) {
        e.preventDefault();
        activeMode = 'played';
        btnPlayed.className = 'krd-mode-btn active-played';
        btnUpcoming.className = 'krd-mode-btn';
        applyMatchFilters();
      });

      modeTabs.appendChild(btnUpcoming);
      modeTabs.appendChild(btnPlayed);

      const pillsWrap = document.createElement('div');
      pillsWrap.className = 'krd-week-pills-wrap';

      const weeks = ['ALL'];
      for (let i = 1; i <= 26; i++) weeks.push(String(i));

      weeks.forEach(wkVal => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'krd-week-pill' + (wkVal === 'ALL' ? ' active' : '');
        btn.textContent = (wkVal === 'ALL') ? 'Tümü' : ('H' + wkVal);

        btn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          activeWeek = wkVal;
          pillsWrap.querySelectorAll('.krd-week-pill').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          applyMatchFilters();
        });

        pillsWrap.appendChild(btn);
      });

      toolbar.appendChild(modeTabs);
      toolbar.appendChild(pillsWrap);

      // Mac listesinin hemen ustune yerlestir
      listContainer.parentElement.insertBefore(toolbar, listContainer);
    }

    applyMatchFilters();
  }

  function runAll() {
    if (location.hash.startsWith('#/yonetici')) return;
    const ae = document.activeElement;
    if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'SELECT' || ae.tagName === 'TEXTAREA')) return;
    cleanPuanTabAndRadar();
    setupFixtureToolbar();
    scheduleFilter();
  }

  function init() {
    runAll();
    setTimeout(runAll, 300);
    setTimeout(runAll, 900);
    setTimeout(runAll, 1800);
    if (document.body) {
      let observerTimer = null;
      let observerLocked = false;
      const obs = new MutationObserver(() => {
        if (observerLocked || observerTimer) return;
        observerTimer = setTimeout(() => {
          observerTimer = null;
          if (observerLocked || location.hash.startsWith('#/yonetici')) return;
          observerLocked = true;
          try { cleanPuanTabAndRadar(); setupFixtureToolbar(); scheduleFilter(); }
          finally { setTimeout(() => { observerLocked = false; }, 500); }
        }, 350);
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
