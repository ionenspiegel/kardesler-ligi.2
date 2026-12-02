'use strict';
(function () {
  let activeMode = 'upcoming'; // 'upcoming' | 'played'
  let activeWeek = 'ALL';      // 'ALL' | '1'..'26'
  let filterTimer = null;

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

  function extractWeekNum(text) {
    const m1 = text.match(/Bittis*•s*H(d+)/i);
    if (m1) return m1[1];
    const m2 = text.match(/Haftas*(d+)/i);
    if (m2) return m2[1];
    const m3 = text.match(/H(d+)/i);
    if (m3) return m3[1];
    return '';
  }

  function findIndividualMatchCards(root) {
    const candidates = Array.from(root.querySelectorAll('div, article, li')).filter(el => {
      if (el.closest('.krd-fixture-toolbar') || el.closest('select')) return false;
      const t = (el.textContent || '').trim();
      if (t.length < 15 || t.length > 550) return false;
      const wk = extractWeekNum(t);
      if (!wk) return false;
      const hasScoreOrVs = /(?:d+s*-s*d+|VS|Haftas*d+|Bitti)/i.test(t);
      if (!hasScoreOrVs) return false;
      // Sadece en icteki tekil mac kartini al (icinde baska bir mac karti barindiran dis listeyi alma)
      const hasChildMatch = Array.from(el.querySelectorAll('div, article, li')).some(ch => {
        const ct = (ch.textContent || '').trim();
        return ct.length >= 15 && extractWeekNum(ct) !== '' && /(?:d+s*-s*d+|VS|Haftas*d+|Bitti)/i.test(ct);
      });
      return !hasChildMatch;
    });
    return candidates;
  }

  function applyMatchFilters() {
    const weekSelect = Array.from(document.querySelectorAll('select')).find(s =>
      Array.from(s.options).some(o => (o.textContent || '').includes('Tüm Haftalar'))
    );
    const scope = weekSelect ? (weekSelect.closest('.card, section') || document.body) : document.body;
    const cards = findIndividualMatchCards(scope);
    if (!cards.length) return;

    // Mac kartlarinin ust kapsayicilarinin gizli olmadigindan emin ol
    const listParent = cards[0].parentElement;
    if (listParent) {
      listParent.style.removeProperty('display');
    }

    let visibleCount = 0;
    cards.forEach(card => {
      const txt = (card.textContent || '');
      const isPlayed = /Bittis*•s*Hd+|Hükmen|Maç Sonucu Afişi/i.test(txt);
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

  function setupFixtureControls() {
    const weekSelect = Array.from(document.querySelectorAll('select')).find(s =>
      Array.from(s.options).some(o => (o.textContent || '').includes('Tüm Haftalar'))
    );
    if (!weekSelect) return;

    if (weekSelect.selectedIndex !== 0) {
      weekSelect.selectedIndex = 0;
      weekSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }

    const searchInput = Array.from(document.querySelectorAll('input')).find(inp =>
      (inp.placeholder || '').includes('Takım veya skor ara')
    );
    const selectRow = weekSelect.parentElement;

    let toolbar = document.querySelector('.krd-fixture-toolbar');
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

      const opts = Array.from(weekSelect.options);
      opts.forEach((opt, idx) => {
        const raw = (opt.textContent || '').trim();
        const digits = raw.replace(/[^0-9]/g, '');
        const wkVal = (idx === 0 || raw.toLowerCase().includes('tüm')) ? 'ALL' : (digits || String(idx));

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'krd-week-pill' + (wkVal === 'ALL' ? ' active' : '');
        btn.textContent = (wkVal === 'ALL') ? 'Tümü' : ('H' + wkVal);

        btn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          activeWeek = wkVal;
          if (weekSelect.selectedIndex !== 0) {
            weekSelect.selectedIndex = 0;
            weekSelect.dispatchEvent(new Event('change', { bubbles: true }));
          }
          pillsWrap.querySelectorAll('.krd-week-pill').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          applyMatchFilters();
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

    applyMatchFilters();
  }

  function runAll() {
    cleanEmptyHeadingsAndRadar();
    updateTabLabels();
    setupFixtureControls();
    scheduleFilter();
  }

  function init() {
    runAll();
    setTimeout(runAll, 300);
    setTimeout(runAll, 900);
    setTimeout(runAll, 1800);
    if (document.body) {
      const obs = new MutationObserver(() => {
        cleanEmptyHeadingsAndRadar();
        updateTabLabels();
        scheduleFilter();
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
