'use strict';
(function () {
  let derbyPlaced = false;

  function stabilizeDerbyAndHome() {
    const p = window.location.pathname;
    if (p !== '/' && p !== '/index.html') return;

    // A) Bos kalan Ozet / H1..H26 + Son Maclar / Siradaki Maclar alanini gizle
    document.querySelectorAll('h2, h3, .section-title, div').forEach(el => {
      const txt = (el.textContent || '').trim();
      if (txt === 'Maçlar & Fikstür') {
        const card = el.closest('.card, section, div');
        if (card && card.textContent.includes('H26') && (card.textContent.includes('Son Maçlar') || card.textContent.includes('Özet'))) {
          card.style.display = 'none';
        }
      }
      if (txt === 'Son Maçlar' || txt === 'Sıradaki Maçlar') {
        el.style.display = 'none';
        if (el.nextElementSibling && el.nextElementSibling.children.length === 0) {
          el.nextElementSibling.style.display = 'none';
        }
      }
    });

    // B) Fikstur icinde olusan "HAFTANIN DEV MACI (DERBI VITRINI)" kopyalarini yakala
    const candidates = Array.from(document.querySelectorAll('div, section, article')).filter(el => {
      if (el.dataset.krdDerbyDone === '1') return false;
      const t = (el.textContent || '').toUpperCase();
      return (t.includes('HAFTANIN DEV MAÇI') || t.includes('DERBİ VİTRİNİ')) && t.length < 160;
    });

    for (const heading of candidates) {
      let card = heading;
      while (
        card.parentElement &&
        card.parentElement !== document.body &&
        (card.parentElement.textContent || '').length < 900 &&
        !card.parentElement.textContent.includes('Tüm Haftalar') &&
        !card.parentElement.textContent.includes('Puan Tablosu')
      ) {
        card = card.parentElement;
      }

      if (!card || card.dataset.krdDerbyDone === '1') continue;
      card.dataset.krdDerbyDone = '1';

      // Eger zaten yukari yerlestirildiyse, fikstur icinde yeniden cizilen kopyayi aninda sil (yanip sonme biter)
      if (derbyPlaced) {
        card.style.display = 'none';
        try { card.remove(); } catch (e) {}
        continue;
      }

      const standingsHeader = Array.from(document.querySelectorAll('h2, h3, div')).find(el => {
        const t = (el.textContent || '').trim();
        return t === 'Puan Tablosu' || t === 'Puan Durumu';
      });
      const anchor = standingsHeader ? (standingsHeader.closest('.card, section') || standingsHeader) : null;
      if (anchor && anchor.parentElement && anchor !== card) {
        derbyPlaced = true;
        card.classList.add('krd-derby-showcase');
        anchor.parentElement.insertBefore(card, anchor);
      }
    }
  }

  function stopKomutaBlink() {
    document.querySelectorAll('div, section, span, p').forEach(el => {
      const txt = (el.textContent || '');
      const up = txt.toUpperCase(); if (up.includes('KOMUTA RADARI') || up.includes('LİG KOMUTA') || up.includes('LIG KOMUTA')) {
        let box = el;
        while (box.parentElement && box.parentElement !== document.body && (box.parentElement.textContent || '').length < 600) {
          box = box.parentElement;
        }
        box.classList.add('krd-radar-static'); box.style.setProperty('animation', 'none', 'important'); box.style.setProperty('opacity', '1', 'important');
        box.style.setProperty('transition', 'none', 'important');
        box.querySelectorAll('*').forEach(child => {
          child.style.setProperty('animation', 'none', 'important'); child.style.setProperty('opacity', '1', 'important');
          child.style.setProperty('transition', 'none', 'important');
        });
      }
    });
  }

  function init() {
    stopKomutaBlink();
    stabilizeDerbyAndHome();
    if (document.body) {
      const obs = new MutationObserver(() => { stabilizeDerbyAndHome(); stopKomutaBlink(); });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
