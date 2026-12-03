'use strict';
(function () {
  function syncScoreToExistingControls(panel, homeTarget, awayTarget) {
    // Mevcut + / - butonlarini ve mevcut skor gostergelerini bul
    const btns = Array.from(panel.querySelectorAll('button'));
    const plusBtns = btns.filter(b => /^(+|\+1|Gols*+)$/i.test((b.textContent || '').trim()));
    const minusBtns = btns.filter(b => /^(-|-1|−|−1)$/i.test((b.textContent || '').trim()));

    // Eger panelde dogrudan ev/deplasman inputlari varsa onlarin degerini guncelle
    const numInputs = Array.from(panel.querySelectorAll('input[type="number"]')).filter(i => !i.classList.contains('krd-quick-num'));
    if (numInputs.length >= 2) {
      numInputs[0].value = homeTarget;
      numInputs[0].dispatchEvent(new Event('input', { bubbles: true }));
      numInputs[0].dispatchEvent(new Event('change', { bubbles: true }));
      numInputs[1].value = awayTarget;
      numInputs[1].dispatchEvent(new Event('input', { bubbles: true }));
      numInputs[1].dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }

    // Eger + / - butonlariyla calisan sayac varsa mevcut degeri okuyup hedef sayiya otomatik tamamla
    if (plusBtns.length >= 2 && minusBtns.length >= 2) {
      const readCurrent = (plusBtn) => {
        const box = plusBtn.parentElement;
        if (!box) return 0;
        const m = (box.textContent || '').match(/(d{1,2})/);
        return m ? parseInt(m[1], 10) : 0;
      };

      const curH = readCurrent(plusBtns[0]);
      const curA = readCurrent(plusBtns[1]);

      const diffH = homeTarget - curH;
      const diffA = awayTarget - curA;

      for (let i = 0; i < Math.abs(diffH) && i < 99; i++) {
        (diffH > 0 ? plusBtns[0] : minusBtns[0]).click();
      }
      for (let i = 0; i < Math.abs(diffA) && i < 99; i++) {
        (diffA > 0 ? plusBtns[1] : minusBtns[1]).click();
      }
    }
  }

  function enhanceAdminMatchEditor() {
    // Yonetici panelindeki mac sonucu giris kartini bul
    const saveBtn = Array.from(document.querySelectorAll('button')).find(b => {
      const t = (b.textContent || '').trim();
      return /Skoru Kaydet|Maçı Kaydet|Sonucu Kaydet|Canlıya Al/i.test(t) && b.offsetParent !== null;
    });
    if (!saveBtn) return;

    const panel = saveBtn.closest('.card, section, form, div[class*="modal"], div[class*="panel"]') || saveBtn.parentElement;
    if (!panel || panel.querySelector('#krd-quick-score-bar')) return;

    const bar = document.createElement('div');
    bar.id = 'krd-quick-score-bar';
    bar.style.cssText = 'margin:10px 0 12px 0;padding:12px;border-radius:14px;background:rgba(15,23,42,0.92);border:1px solid rgba(59,130,246,0.4);';

    const quickPills = [0, 1, 2, 3, 4, 5, 6, 7]
      .map(n => `<button type="button" data-val="${n}" style="min-width:30px;height:28px;border-radius:7px;border:1px solid rgba(148,163,184,0.28);background:#1e293b;color:#e2e8f0;font-weight:800;font-size:12px;cursor:pointer;">${n}</button>`)
      .join('');

    bar.innerHTML = `
      <div style="font-size:12px;font-weight:800;color:#60a5fa;margin-bottom:8px;text-align:center;">
        ⚡ Hızlı Skor Yaz veya Seç (Tek Seferde)
      </div>
      <div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;margin-bottom:8px;">
        <div style="text-align:center;">
          <div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">Ev Sahibi</div>
          <input type="number" id="krd-qs-home" class="krd-quick-num" min="0" max="99" inputmode="numeric" value="0"
                 style="width:74px;height:42px;text-align:center;font-size:20px;font-weight:900;border-radius:10px;border:2px solid #3b82f6;background:#090d16;color:#fff;" />
        </div>
        <div style="font-size:20px;font-weight:900;color:#64748b;padding-top:16px;">-</div>
        <div style="text-align:center;">
          <div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">Deplasman</div>
          <input type="number" id="krd-qs-away" class="krd-quick-num" min="0" max="99" inputmode="numeric" value="0"
                 style="width:74px;height:42px;text-align:center;font-size:20px;font-weight:900;border-radius:10px;border:2px solid #10b981;background:#090d16;color:#fff;" />
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <div class="krd-qs-pills-home" style="display:flex;flex-wrap:wrap;justify-content:center;gap:4px;">${quickPills}</div>
        <div class="krd-qs-pills-away" style="display:flex;flex-wrap:wrap;justify-content:center;gap:4px;">${quickPills}</div>
      </div>
    `;

    saveBtn.parentElement.insertBefore(bar, saveBtn);

    const homeInp = bar.querySelector('#krd-qs-home');
    const awayInp = bar.querySelector('#krd-qs-away');

    const applyValues = () => {
      const h = Math.max(0, Math.min(99, parseInt(homeInp.value || '0', 10) || 0));
      const a = Math.max(0, Math.min(99, parseInt(awayInp.value || '0', 10) || 0));
      syncScoreToExistingControls(panel, h, a);
    };

    homeInp.addEventListener('input', applyValues);
    awayInp.addEventListener('input', applyValues);

    bar.querySelectorAll('.krd-qs-pills-home button').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        homeInp.value = btn.dataset.val;
        applyValues();
      });
    });

    bar.querySelectorAll('.krd-qs-pills-away button').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        awayInp.value = btn.dataset.val;
        applyValues();
      });
    });
  }

  function init() {
    enhanceAdminMatchEditor();
    const obs = new MutationObserver(() => enhanceAdminMatchEditor());
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
