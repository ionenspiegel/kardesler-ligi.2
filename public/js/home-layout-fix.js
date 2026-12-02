'use strict';
(function () {
  let activeMode = 'upcoming';
  let activeWeek = 'ALL';

  function cleanEmptyHeadingsAndRadar() {
    document.querySelectorAll('div, section, article, h2, h3').forEach(el => {
      const txt = (el.textContent || '').trim();
      const up = txt.toUpperCase();

      if ((up.includes('KOMUTA RADARI') || up.includes('LİG KOMUTA')) && txt.length < 900) {
        el.style.setProperty('display', 'none', 'important');
        try { el.remove(); } catch (e) {}
        return;
      }

      if (txt === 'Maçlar & Fikstür' || txt === 'Son Maçlar' || txt === 'Sıradaki Maçlar') {
        el.classList.add('krd-broken-home-block');
        let sib = el.nextElementSibling;
        let guard = 0;
        while (sib && guard < 8) {
          const st = (sib.textContent || '').trim();
          if ((st.includes('Özet') && st.includes('H1')) || st === 'Son Maçlar' || st === 'Sıradaki Maçlar' || st === '') {
            sib.classList.add('krd-broken-home-block');
            sib = sib.nextElementSibling;
            guard++;
          } else break;
        }
      }

      // Bos kalan "Spor Gazetesi Mansetleri" basligini gizle
      if (txt === 'Spor Gazetesi Manşetleri') {
        const next = el.nextElementSibling;
        if (!next || (next.textContent || '').trim() === '' || next.textContent.includes('Puan Durumu')) {
          el.classList.add('krd-broken-home-block');
        }
      }
    });
  }

  function updateTabLabels() {
    document.querySelectorAll('button, a, [role="tab"]').forEach(el => {
      if (el.dataset.krdTabFixed === '1') return;
      const t = (el.textContent || '').trim();
      if (t === 'Fikstür & H2H' || t === '📊 H2H & İstatistik') {
        el.textContent = '📅 Fikstür & Sonuçlar';
        el.dataset.krdTabFixed = '1';
      } else if (t === '🏆 Puan & Fikstür') {
        el.textContent = '📊 Puan & İstatistik';
        el.dataset.krdTabFixed = '1';
      }
    });
  }

  function getMatchCards(container) {
    if (!container) return [];
    const all = Array.from(container.querySelectorAll('div'));
    return all.filter(card => {
      if (card.closest('.krd-fixture-toolbar')) return false;
      const t = (card.textContent || '');
      if (t.length > 420 || t.length < 15) return false;
      const hasScore = /\d+\s*-\s*\d+/.test(t);
      const hasWeekLabel = /Bitti\s*•\s*H\d+|Hafta\s*\d+/i.test(t);
      if (!hasScore || !hasWeekLabel) return false;
      const childMatch = Array.from(card.children).some(ch => /Bitti\s*•\s*H\d+|Hafta\s*\d+/i.test(ch.textContent || '') && /\d+\s*-\s*\d+/.test(ch.textContent || ''));
      return !childMatch;
    });
  }

  function applyMatchFilters(fixtureRoot) {
    if (!fixtureRoot) return;
    const cards = getMatchCards(fixtureRoot);
    if (!cards.length) return;

    let visibleCount = 0;
    cards.forEach(card => {
      const txt = (card.textContent || '');
      const isPlayed = /Bitti\s*•\s*H\d+|Hükmen|Maç Sonucu Afişi/i.test(txt);
      const wkMatch = txt.match(/(?:Bitti\s*•\s*H|Hafta\s*)(\d+)/i);
      const cardWeek = wkMatch ? wkMatch[1] : '';

      const modeOk = (activeMode === 'played') ? isPlayed : !isPlayed;
      const weekOk = (activeWeek === 'ALL') ? true : (cardWeek === activeWeek);

      if (modeOk && weekOk) {
        card.style.removeProperty('display');
        visibleCount++;
      } else {
        card.style.setProperty('display', 'none', 'important');
      }
    });

    let emptyMsg = fixtureRoot.querySelector('.krd-empty-filter-msg');
    if (visibleCount === 0) {
      if (!emptyMsg) {
        emptyMsg = document.createElement('div');
        emptyMsg.className = 'krd-empty-filter-msg';
        cards[0].parentElement.insertBefore(emptyMsg, cards[0]);
      }
      emptyMsg.style.display = 'block';
      emptyMsg.textContent = (activeMode === 'played')
        ? (activeWeek === 'ALL' ? 'Henüz oynanmış maç bulunmuyor.' : ('H' + activeWeek + ' haftasında oynanmış maç bulunmuyor.'))
        : (activeWeek === 'ALL' ? 'Sırada bekleyen maç bulunmuyor.' : ('H' + activeWeek + ' haftasında oynanacak maç bulunmuyor.'));
    } else if (emptyMsg) {
      emptyMsg.style.display = 'none';
    }
  }

  function setupFixtureControls() {
    const weekSelect = Array.from(document.querySelectorAll('select')).find(s =>
      Array.from(s.options).some(o => (o.textContent || '').includes('Tüm Haftalar'))
    );
    if (!weekSelect) return;

    // Eski yanlis yere eklenmis butonlari temizle
    document.querySelectorAll('.krd-match-mode-tabs, .krd-week-pills-wrap').forEach(el => {
      if (!el.closest('.krd-fixture-toolbar')) el.remove();
    });

    let fixtureRoot = weekSelect.parentElement;
    while (fixtureRoot && fixtureRoot.parentElement && fixtureRoot.parentElement !== document.body) {
      if (getMatchCards(fixtureRoot).length > 0) break;
      fixtureRoot = fixtureRoot.parentElement;
    }

    // Toolbar'i grid kutusunun DISINA, arama inputunun hemen altina tam genislikte yerlestir
    const searchInput = Array.from(document.querySelectorAll('input')).find(inp =>
      (inp.placeholder || '').includes('Takım veya skor ara')
    );
    const selectRow = weekSelect.parentElement;

    if (!document.querySelector('.krd-fixture-toolbar')) {
      const toolbar = document.createElement('div');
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
        applyMatchFilters(fixtureRoot);
      });

      btnPlayed.addEventListener('click', function (e) {
        e.preventDefault();
        activeMode = 'played';
        btnPlayed.className = 'krd-mode-btn active-played';
        btnUpcoming.className = 'krd-mode-btn';
        applyMatchFilters(fixtureRoot);
      });

      modeTabs.appendChild(btnUpcoming);
      modeTabs.appendChild(btnPlayed);

      const pillsWrap = document.createElement('div');
      pillsWrap.className = 'krd-week-pills-wrap';

      const opts = Array.from(weekSelect.options);
      opts.forEach((opt, idx) => {
        const raw = (opt.textContent || '').trim();
        const numMatch = raw.match(/(\d+)/);
        const wkVal = (idx === 0 || raw.toLowerCase().includes('tüm')) ? 'ALL' : (numMatch ? numMatch[1] : 'ALL');

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'krd-week-pill' + (wkVal === 'ALL' ? ' active' : '');
        btn.textContent = (wkVal === 'ALL') ? 'Tümü' : ('H' + wkVal);

        btn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          activeWeek = wkVal;
          weekSelect.selectedIndex = 0;
          pillsWrap.querySelectorAll('.krd-week-pill').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          applyMatchFilters(fixtureRoot);
        });

        pillsWrap.appendChild(btn);
      });

      toolbar.appendChild(modeTabs);
      toolbar.appendChild(pillsWrap);

      if (searchInput && searchInput.parentElement) {
        searchInput.parentElement.insertAdjacentElement('afterend', toolbar);
      } else if (selectRow && selectRow.parentElement) {
        selectRow.parentElement.insertBefore(toolbar, selectRow);
      }
    }

    applyMatchFilters(fixtureRoot);
  }

  function runAll() {
    cleanEmptyHeadingsAndRadar();
    updateTabLabels();
    setupFixtureControls();
  }

  function init() {
    runAll();
    setTimeout(runAll, 350);
    setTimeout(runAll, 1100);
    if (document.body) {
      const obs = new MutationObserver(() => {
        cleanEmptyHeadingsAndRadar();
        updateTabLabels();
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
