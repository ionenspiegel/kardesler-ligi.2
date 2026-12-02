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

  function isSingleMatchCard(el) {
    if (!el || el.closest('.krd-fixture-toolbar') || el.tagName === 'SELECT' || el.tagName === 'OPTION') return false;
    const t = (el.textContent || '').trim();
    if (t.length < 15 || t.length > 480) return false;

    const weekMatches = t.match(/(?:Bittis*•s*H|Haftas*)d+/gi) || [];
    if (weekMatches.length !== 1) return false;

    const hasScoreOrVs = /(?:d+s*-s*d+|VS)/i.test(t);
    if (!hasScoreOrVs) return false;

    // Icinde ayni kosulu saglayan daha icte bir alt kart varsa dis kapsayiciyi secme
    const hasInnerCard = Array.from(el.querySelectorAll('div')).some(ch => {
      const ct = (ch.textContent || '').trim();
      const cWeeks = ct.match(/(?:Bittis*•s*H|Haftas*)d+/gi) || [];
      return cWeeks.length === 1 && /(?:d+s*-s*d+|VS)/i.test(ct);
    });
    return !hasInnerCard;
  }

  function getMatchCards() {
    const weekSelect = Array.from(document.querySelectorAll('select')).find(s =>
      Array.from(s.options).some(o => (o.textContent || '').includes('Tüm Haftalar'))
    );
    const scope = weekSelect ? (weekSelect.closest('.card, section') || document.body) : document.body;
    return Array.from(scope.querySelectorAll('div')).filter(isSingleMatchCard);
  }

  function applyMatchFilters() {
    const cards = getMatchCards();
    if (!cards.length) return;

    // Maclarin ust kapsayicisinin yanlislikla gizli kalmadigindan emin ol
    const listParent = cards[0].parentElement;
    if (listParent && window.getComputedStyle(listParent).display === 'none') {
      listParent.style.removeProperty('display');
    }

    let visibleCount = 0;
    cards.forEach(card => {
      const txt = (card.textContent || '');
      const isPlayed = /Bittis*•s*Hd+|Hükmen|Maç Sonucu Afişi/i.test(txt);
      const wkMatch = txt.match(/(?:Bittis*•s*H|Haftas*)(d+)/i);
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
    filterTimer = setTimeout(applyMatchFilters, 80);
  }

  function setupFixtureControls() {
    const weekSelect = Array.from(document.querySelectorAll('select')).find(s =>
      Array.from(s.options).some(o => (o.textContent || '').includes('Tüm Haftalar'))
    );
    if (!weekSelect) return;

    // Dropdown her zaman Tum Haftalar'da kalsin ki sunucudan/JS'ten gelen tum maclar DOM'da hazir dursun
    if (weekSelect.selectedIndex !== 0) {
      weekSelect.selectedIndex = 0;
      weekSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }

    document.querySelectorAll('.krd-match-mode-tabs, .krd-week-pills-wrap').forEach(el => {
      if (!el.closest('.krd-fixture-toolbar')) el.remove();
    });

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
        const numMatch = raw.match(/(d+)/);
        const wkVal = (idx === 0 || raw.toLowerCase().includes('tüm')) ? 'ALL' : (numMatch ? numMatch[1] : 'ALL');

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
