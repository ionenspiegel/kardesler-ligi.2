'use strict';
(function () {
  function removeKomutaRadar() {
    document.querySelectorAll('div, section, article').forEach(el => {
      const t = (el.textContent || '').toUpperCase();
      if ((t.includes('KOMUTA RADARI') || t.includes('LİG KOMUTA')) && t.length < 900) {
        el.classList.add('krd-removed-radar');
        el.style.setProperty('display', 'none', 'important');
        try { el.remove(); } catch (e) {}
      }
    });
  }

  function updateMenuLabels() {
    document.querySelectorAll('button, a, [role="tab"]').forEach(el => {
      if (el.dataset.krdMenuRenamed === '1') return;
      const t = (el.textContent || '').trim();
      if (t === 'Puan & İstatistik' || t === 'Puan Durumu') {
        el.textContent = '🏆 Puan & Fikstür';
        el.dataset.krdMenuRenamed = '1';
      } else if (t === 'Fikstür & H2H' || t === 'Fikstür') {
        el.textContent = '📊 H2H & İstatistik';
        el.dataset.krdMenuRenamed = '1';
      }
    });
  }

  function buildWeekButtons(weekSelect) {
    if (!weekSelect || weekSelect.dataset.krdPillsBuilt === '1') return;
    weekSelect.dataset.krdPillsBuilt = '1';

    const wrap = document.createElement('div');
    wrap.className = 'krd-week-pills-wrap';

    const opts = Array.from(weekSelect.options);
    opts.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'krd-week-pill' + (opt.selected ? ' active' : '');
      // "1. Hafta" veya "H1" seceneklerini temiz H1, H2, H3... etiketine cevir
      const raw = (opt.textContent || '').trim();
      const numMatch = raw.match(/(\d+)/);
      if (idx === 0 || raw.toLowerCase().includes('tüm')) {
        btn.textContent = 'Tümü';
      } else if (numMatch) {
        btn.textContent = 'H' + numMatch[1];
      } else {
        btn.textContent = raw;
      }

      btn.addEventListener('click', function () {
        weekSelect.value = opt.value;
        weekSelect.dispatchEvent(new Event('change', { bubbles: true }));
        wrap.querySelectorAll('.krd-week-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });

      wrap.appendChild(btn);
    });

    // Dropdown ile senkronize kal
    weekSelect.addEventListener('change', function () {
      const selIdx = weekSelect.selectedIndex;
      wrap.querySelectorAll('.krd-week-pill').forEach((b, i) => {
        b.classList.toggle('active', i === selIdx);
      });
    });

    weekSelect.parentElement.insertBefore(wrap, weekSelect);
  }

  function moveFixturesIntoMainView() {
    const p = window.location.pathname;
    if (p !== '/' && p !== '/index.html') return;

    removeKomutaRadar();
    updateMenuLabels();

    // "Tum Haftalar" secici kutusunu ve fikstur mac listesini bul
    const weekSelect = Array.from(document.querySelectorAll('select')).find(s =>
      Array.from(s.options).some(o => (o.textContent || '').includes('Tüm Haftalar'))
    );
    if (!weekSelect) return;

    buildWeekButtons(weekSelect);

    // Fikstur kapsayicisini bul (arama kutusu + hafta secici + mac kartlarini iceren blok)
    let fixtureBlock = weekSelect.parentElement;
    while (
      fixtureBlock &&
      fixtureBlock.parentElement &&
      fixtureBlock.parentElement !== document.body &&
      !fixtureBlock.parentElement.textContent.includes('Puan Tablosu') &&
      (fixtureBlock.textContent || '').includes('Tüm Takımlar')
    ) {
      if (fixtureBlock.parentElement.querySelector('table')) break;
      fixtureBlock = fixtureBlock.parentElement;
    }

    // Puan Tablosu kartini bul ve fikstur blogunu hemen onun altina (Puan & Istatistik ana alanina) yerlestir
    const standingsTable = document.querySelector('table');
    const standingsCard = standingsTable ? (standingsTable.closest('.card, section') || standingsTable.parentElement) : null;

    if (fixtureBlock && standingsCard && standingsCard.parentElement && fixtureBlock.dataset.krdMovedToMain !== '1') {
      // Eger fikstur gizli bir sekme icindeyse gorunur yap
      let parentCheck = fixtureBlock.parentElement;
      while (parentCheck && parentCheck !== document.body) {
        if (window.getComputedStyle(parentCheck).display === 'none') {
          parentCheck.style.display = 'block';
        }
        parentCheck = parentCheck.parentElement;
      }

      fixtureBlock.dataset.krdMovedToMain = '1';
      fixtureBlock.style.display = 'block';
      standingsCard.parentElement.insertBefore(fixtureBlock, standingsCard.nextSibling);
    }
  }

  function init() {
    moveFixturesIntoMainView();
    setTimeout(moveFixturesIntoMainView, 400);
    setTimeout(moveFixturesIntoMainView, 1200);
    if (document.body) {
      const obs = new MutationObserver(() => {
        removeKomutaRadar();
        updateMenuLabels();
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
