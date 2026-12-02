'use strict';
(function () {
  function cleanHomeLayout() {
    const p = window.location.pathname;
    if (p !== '/' && p !== '/index.html') return;

    // A) "Maclar & Fikstur" altindaki Ozet / H1..H26 buton blogunu ve bos Son/Siradaki Maclar alanini temizle
    document.querySelectorAll('h2, h3, .section-title, div').forEach(el => {
      const txt = (el.textContent || '').trim();

      if (txt === 'Maçlar & Fikstür') {
        const card = el.closest('.card, section, div');
        if (card && card.textContent.includes('H26') && card.textContent.includes('Son Maçlar')) {
          card.classList.add('krd-hide-broken-summary');
        } else {
          el.classList.add('krd-hide-broken-summary');
          let sib = el.nextElementSibling;
          let guard = 0;
          while (sib && guard < 6) {
            const st = (sib.textContent || '').trim();
            if (st.includes('H1') && st.includes('H26') || st === 'Son Maçlar' || st === 'Sıradaki Maçlar' || st === '') {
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

    // B) "Haftanın Derbisi" kutusunu fikstur icinden alip Puan Tablosu / Ana Vitrin ustune tasi
    const allEls = Array.from(document.querySelectorAll('div, section'));
    const derbyBox = allEls.find(el => {
      const t = (el.textContent || '');
      return (t.includes('Haftanın Derbisi') || t.includes('HAFTANIN DERBİSİ')) && t.length < 600 && !el.dataset.krdMoved;
    });

    if (derbyBox) {
      // Puan tablosu basligini veya ana konteyneri bul
      const standingsHeader = Array.from(document.querySelectorAll('h2, h3, div')).find(el => {
        const t = (el.textContent || '').trim();
        return t === 'Puan Tablosu' || t === 'Puan Durumu';
      });
      const targetAnchor = standingsHeader ? (standingsHeader.closest('.card, section') || standingsHeader) : null;
      if (targetAnchor && targetAnchor.parentElement && targetAnchor !== derbyBox) {
        derbyBox.dataset.krdMoved = '1';
        derbyBox.classList.add('krd-derby-showcase');
        targetAnchor.parentElement.insertBefore(derbyBox, targetAnchor);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(cleanHomeLayout, 150));
  } else {
    setTimeout(cleanHomeLayout, 150);
  }
})();
