'use strict';
(function () {
  function cleanHomeLayout() {
    const p = window.location.pathname;
    if (p !== '/' && p !== '/index.html') return;

    // A) Bos kalan "Maclar & Fikstur -> Ozet / H1..H26 -> Son Maclar / Siradaki Maclar" alanini gizle
    document.querySelectorAll('h2, h3, .section-title, div').forEach(el => {
      const txt = (el.textContent || '').trim();
      if (txt === 'Maçlar & Fikstür') {
        const card = el.closest('.card, section, div');
        if (card && card.textContent.includes('H26') && (card.textContent.includes('Son Maçlar') || card.textContent.includes('Özet'))) {
          card.classList.add('krd-hide-broken-summary');
        } else {
          el.classList.add('krd-hide-broken-summary');
          let sib = el.nextElementSibling;
          let guard = 0;
          while (sib && guard < 6) {
            const st = (sib.textContent || '').trim();
            if ((st.includes('H1') && st.includes('H26')) || st === 'Son Maçlar' || st === 'Sıradaki Maçlar' || st === '') {
              sib.classList.add('krd-hide-broken-summary');
              sib = sib.nextElementSibling;
              guard++;
            } else {
              break;
            }
          }
        }
      }
      if (txt === 'Son Maçlar' || txt === 'Sıradaki Maçlar') {
        el.classList.add('krd-hide-broken-summary');
        if (el.nextElementSibling && el.nextElementSibling.children.length === 0) {
          el.nextElementSibling.classList.add('krd-hide-broken-summary');
        }
      }
    });

    // B) "HAFTANIN DEV MACI (DERBI VITRINI)" kutusunu fikstur icinden alip Puan Tablosu ustune tasi
    const allEls = Array.from(document.querySelectorAll('div, section, article'));
    const derbyHeading = allEls.find(el => {
      const t = (el.textContent || '').toUpperCase();
      return (t.includes('HAFTANIN DEV MAÇI') || t.includes('DERBİ VİTRİNİ')) && t.length < 120;
    });

    if (derbyHeading) {
      // Basligin icinde bulundugu en dis kart kutusunu bul (ama tum fiksturu alma!)
      let derbyCard = derbyHeading;
      while (
        derbyCard.parentElement &&
        derbyCard.parentElement !== document.body &&
        (derbyCard.parentElement.textContent || '').length < 900 &&
        !derbyCard.parentElement.textContent.includes('Tüm Haftalar') &&
        !derbyCard.parentElement.textContent.includes('Puan Tablosu')
      ) {
        derbyCard = derbyCard.parentElement;
      }

      if (derbyCard && !derbyCard.dataset.krdMoved) {
        const standingsHeader = Array.from(document.querySelectorAll('h2, h3, div')).find(el => {
          const t = (el.textContent || '').trim();
          return t === 'Puan Tablosu' || t === 'Puan Durumu';
        });
        const targetAnchor = standingsHeader ? (standingsHeader.closest('.card, section') || standingsHeader) : null;
        if (targetAnchor && targetAnchor.parentElement && targetAnchor !== derbyCard) {
          derbyCard.dataset.krdMoved = '1';
          derbyCard.classList.add('krd-derby-showcase');
          targetAnchor.parentElement.insertBefore(derbyCard, targetAnchor);
        }
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(cleanHomeLayout, 100);
      setTimeout(cleanHomeLayout, 700);
    });
  } else {
    setTimeout(cleanHomeLayout, 100);
    setTimeout(cleanHomeLayout, 700);
  }
})();
