
  window.krdCopyTextSafe = function (txt, btnEl) {
    const cleaned = cleanBrand(txt).trim();
    const done = () => {
      if (btnEl) {
        const old = btnEl.textContent;
        btnEl.textContent = '✅ Kopyalandı!';
        setTimeout(() => { btnEl.textContent = old; }, 1500);
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(cleaned).then(done).catch(() => {
        const ta = document.createElement('textarea');
        ta.value = cleaned; ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (_) {}
        document.body.removeChild(ta); done();
      });
    } else {
      const ta = document.createElement('textarea');
      ta.value = cleaned; ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (_) {}
      document.body.removeChild(ta); done();
    }
  };

  window.krdDownloadAiPostImage = function (rawText, badgeTitle, btnEl) {
    const cleanTxt = cleanBrand(rawText).replace(/[*#_`]/g, '').trim();
    if (!cleanTxt) return;
    const canvas = document.createElement('canvas');
    const W = 1080;
    const ctx = canvas.getContext('2d');
    ctx.font = '500 28px system-ui, -apple-system, Segoe UI, sans-serif';
    const maxTextW = W - 150;
    const lines = [];
    cleanTxt.split(/\r?\n/).forEach(p => {
      const t = p.trim();
      if (!t) { lines.push(''); return; }
      let cur = '';
      t.split(/\s+/).forEach(w => {
        const test = cur ? (cur + ' ' + w) : w;
        if (ctx.measureText(test).width > maxTextW) { if (cur) lines.push(cur); cur = w; }
        else cur = test;
      });
      if (cur) lines.push(cur);
    });
    const vis = lines.slice(0, 28);
    if (lines.length > 28) vis.push('...');
    const H = Math.max(780, 320 + vis.length * 42 + 135);
    canvas.width = W; canvas.height = H;

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#030712'); bg.addColorStop(0.5, '#0a1636'); bg.addColorStop(1, '#04091c');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    const bar = ctx.createLinearGradient(0, 0, W, 0);
    bar.addColorStop(0, '#38bdf8'); bar.addColorStop(0.5, '#facc15'); bar.addColorStop(1, '#38bdf8');
    ctx.fillStyle = bar; ctx.fillRect(0, 0, W, 12);

    ctx.strokeStyle = 'rgba(56,189,248,0.38)'; ctx.lineWidth = 3;
    ctx.strokeRect(42, 42, W - 84, H - 84);

    ctx.fillStyle = '#facc15'; ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText('⚽ KRD PES LİGİ • RESMİ RAPOR', 75, 114);
    ctx.fillStyle = '#38bdf8'; ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText(badgeTitle || 'KRD AI DOĞRULANMIŞ ANALİZ', 75, 154);

    const dateStr = new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' });
    ctx.fillStyle = '#94a3b8'; ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(dateStr, W - 75 - ctx.measureText(dateStr).width, 114);

    ctx.strokeStyle = 'rgba(250,204,21,0.32)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(75, 180); ctx.lineTo(W - 75, 180); ctx.stroke();

    let y = 238;
    vis.forEach(ln => {
      if (!ln) { y += 18; return; }
      const isH = /^(1\.|2\.|3\.|📊|🚨|⏳|🏳️|🏆|•)/.test(ln);
      ctx.fillStyle = isH ? '#fde047' : '#f1f5f9';
      ctx.font = isH ? '800 28px system-ui, sans-serif' : '500 26px system-ui, sans-serif';
      ctx.fillText(ln, 75, y);
      y += 42;
    });

    ctx.fillStyle = '#94a3b8'; ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillText('kardesler-ligi-2.onrender.com  •  KRD AI Studio', 75, H - 64);

    const link = document.createElement('a');
    link.download = 'KRD-PES-Ligi-Analiz-' + Date.now() + '.png';
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
    if (btnEl) {
      const old = btnEl.textContent;
      btnEl.textContent = '✅ PNG İndirildi!';
      setTimeout(() => { btnEl.textContent = old; }, 1500);
    }
  };

  window.krdRenderStandingsChart = async function (targetId) {
    const box = document.getElementById(targetId);
    if (!box) return;
    if (box.style.display === 'block' && box.dataset.loaded === '1') {
      box.style.display = 'none';
      return;
    }
    box.style.display = 'block';
    box.innerHTML = '<div style="color:#38bdf8;font-size:12px;font-weight:800;padding:6px;">📊 Canlı puan & averaj grafiği çiziliyor...</div>';
    try {
      const res = await fetch('/api/league?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json());
      const table = Array.isArray(res.table) ? res.table.slice(0, 10) : [];
      if (!table.length) { box.innerHTML = '<div style="color:#f87171;font-size:12px;">Henüz puan verisi yok.</div>'; return; }
      const maxPts = Math.max(1, ...table.map(r => Number(r.pts || 0)));
      const rows = table.map((r, i) => {
        const pts = Number(r.pts || 0), gd = Number(r.gd || 0);
        const pct = Math.max(10, Math.round((pts / maxPts) * 100));
        const bg = i === 0 ? 'linear-gradient(90deg,#f59e0b,#fde047)' : (i < 4 ? 'linear-gradient(90deg,#0284c7,#38bdf8)' : 'linear-gradient(90deg,#334155,#64748b)');
        return '<div style="margin-bottom:7px;padding:6px 8px;background:rgba(15,23,42,0.85);border:1px solid rgba(51,65,85,0.65);border-radius:9px;">' +
          '<div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:4px;">' +
            '<span style="font-weight:800;color:#f8fafc;">' + (i === 0 ? '👑 ' : '#' + (i + 1) + ' ') + escH(r.name) + '</span>' +
            '<span style="font-weight:900;color:#fde047;">' + pts + ' P <span style="color:#94a3b8;font-weight:600;">(AV ' + (gd > 0 ? '+' + gd : gd) + ')</span></span>' +
          '</div>' +
          '<div style="width:100%;height:8px;background:#020617;border-radius:999px;overflow:hidden;">' +
            '<div style="width:' + pct + '%;height:100%;background:' + bg + ';border-radius:999px;"></div>' +
          '</div></div>';
      }).join('');
      const sumTxt = 'KRD PES LİGİ PUAN TABLOSU GRAFİĞİ\n\n' + table.map((r, i) => (i + 1) + '. ' + r.name + ' — ' + r.pts + ' Puan (AV: ' + (r.gd > 0 ? '+' + r.gd : r.gd) + ')').join('\n');
      box.dataset.loaded = '1';
      box.dataset.chartText = sumTxt;
      box.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:6px;flex-wrap:wrap;">' +
          '<span style="font-size:12px;font-weight:900;color:#38bdf8;">📊 KRD PES Ligi Güncel Puan Grafiği</span>' +
          '<div style="display:flex;gap:5px;">' +
            '<button type="button" class="krd-act-btn gold" data-krd-act="dl-chart" data-target="' + targetId + '">🖼️ Grafiği İndir</button>' +
            '<button type="button" class="krd-act-btn" data-krd-act="close-chart" data-target="' + targetId + '">✕ Kapat</button>' +
          '</div>' +
        '</div>' + rows;
    } catch (_) {
      box.innerHTML = '<div style="color:#f87171;font-size:12px;">Grafik yüklenemedi.</div>';
    }
  };

  function syncTierButtons() {
    const pubPro = (window.__krdAiTier || 'lite') === 'pro';
    const pL = document.getElementById('krdPubBtnLite');
    const pP = document.getElementById('krdPubBtnPro');
    if (pL) pL.className = 'krd-tier-btn' + (!pubPro ? ' active-lite' : '');
    if (pP) pP.className = 'krd-tier-btn' + (pubPro ? ' active-pro' : '');

    const admPro = (window.__krdAdminTier || 'pro') === 'pro';
    const aL = document.getElementById('krdAdmBtnLite');
    const aP = document.getElementById('krdAdmBtnPro');
    if (aL) aL.className = 'krd-tier-btn' + (!admPro ? ' active-lite' : '');
    if (aP) aP.className = 'krd-tier-btn' + (admPro ? ' active-pro' : '');
  }

  document.addEventListener('click', function (e) {
    const btn = e.target && e.target.closest ? e.target.closest('[data-krd-act]') : null;
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const act = btn.getAttribute('data-krd-act');
    if (act === 'pub-lite') { window.__krdAiTier = 'lite'; localStorage.setItem('krd_ai_tier', 'lite'); syncTierButtons(); }
    else if (act === 'pub-pro') { window.__krdAiTier = 'pro'; localStorage.setItem('krd_ai_tier', 'pro'); syncTierButtons(); }
    else if (act === 'adm-lite') { window.__krdAdminTier = 'lite'; localStorage.setItem('krd_admin_tier', 'lite'); syncTierButtons(); }
    else if (act === 'adm-pro') { window.__krdAdminTier = 'pro'; localStorage.setItem('krd_admin_tier', 'pro'); syncTierButtons(); }
    else if (act === 'pub-chart') { window.krdRenderStandingsChart('krdPubChartSlot'); }
    else if (act === 'adm-chart') { window.krdRenderStandingsChart('krdAdminChartSlot'); }
    else if (act === 'dl-chart') {
      const box = document.getElementById(btn.getAttribute('data-target'));
      if (box && box.dataset.chartText) window.krdDownloadAiPostImage(box.dataset.chartText, 'CANLI PUAN & AVERAJ GRAFİĞİ', btn);
    } else if (act === 'close-chart') {
      const box = document.getElementById(btn.getAttribute('data-target'));
      if (box) box.style.display = 'none';
    } else if (act === 'dl-msg') {
      const msgEl = btn.closest('.krd-ai-msg, [data-krd-msg-text]');
      const raw = msgEl ? (msgEl.getAttribute('data-krd-msg-text') || msgEl.innerText) : '';
      window.krdDownloadAiPostImage(raw, 'KRD PES LİGİ AI ANALİZİ', btn);
    } else if (act === 'copy-msg') {
      const msgEl = btn.closest('.krd-ai-msg, [data-krd-msg-text]');
      const raw = msgEl ? (msgEl.getAttribute('data-krd-msg-text') || msgEl.innerText) : '';
      window.krdCopyTextSafe(raw, btn);
    }
  }, true);

  function syncAllUi() {
    injectMasterStyles();

    const fab = document.getElementById('krdAiFab');
    if (fab && !fab.querySelector('.krd-fab-shell')) {
      fab.innerHTML =
        '<div class="krd-fab-shell">' +
          '<div class="krd-fab-inner">' +
            '<div class="krd-fab-orb">' +
              '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><path d="M12 2L14.8 8.8L22 12L14.8 15.2L12 22L9.2 15.2L2 12L9.2 8.8L12 2Z"/></svg>' +
            '</div>' +
            '<div style="display:flex;flex-direction:column;align-items:flex-start;line-height:1.15;">' +
              '<span class="krd-fab-title">KRD AI</span>' +
              '<span class="krd-fab-sub"><span class="krd-live-dot"></span> Canlı Lig Zekâsı</span>' +
            '</div>' +
          '</div>' +
        '</div>';
    }

    const msgsBox = document.getElementById('krdAiMsgs');
    if (msgsBox) {
      if (!document.getElementById('krdPubStudioBar')) {
        const bar = document.createElement('div');
        bar.id = 'krdPubStudioBar';
        bar.className = 'krd-studio-topbar';
        bar.innerHTML =
          '<div class="krd-tier-pill-group">' +
            '<button type="button" id="krdPubBtnLite" class="krd-tier-btn" data-krd-act="pub-lite">⚡ KRD AI Lite</button>' +
            '<button type="button" id="krdPubBtnPro" class="krd-tier-btn" data-krd-act="pub-pro">💎 KRD AI Pro</button>' +
          '</div>' +
          '<button type="button" class="krd-chart-trigger-btn" data-krd-act="pub-chart">📊 Puan Grafiği</button>';
        msgsBox.parentElement.insertBefore(bar, msgsBox);

        const chartSlot = document.createElement('div');
        chartSlot.id = 'krdPubChartSlot';
        chartSlot.style.cssText = 'display:none;padding:9px 11px;background:#030712;border-bottom:1px solid #1e293b;max-height:240px;overflow-y:auto;';
        msgsBox.parentElement.insertBefore(chartSlot, msgsBox);
        syncTierButtons();
      }

      if (msgsBox.children.length === 0) {
        const welcome = document.createElement('div');
        welcome.style.cssText = 'background:linear-gradient(135deg,rgba(14,165,233,0.16),rgba(245,158,11,0.09));border:1px solid rgba(56,189,248,0.36);border-radius:14px;padding:11px 13px;margin-bottom:8px;animation:krdMsgAppear 0.35s ease forwards;';
        welcome.innerHTML = '<div style="font-weight:900;font-size:13px;color:#38bdf8;margin-bottom:3px;">✨ KRD AI Aktif • KRD PES Ligi</div><div style="font-size:12px;color:#cbd5e1;">Puan durumu, maç önü analizleri veya fikstür sorabilir; üstten <b>Lite</b> veya <b>Pro</b> seçebilirsin.</div>';
        msgsBox.appendChild(welcome);
      }

      msgsBox.querySelectorAll('.krd-ai-msg.ai').forEach(el => {
        if (el.querySelector('.krd-msg-actions')) return;
        const raw = (el.textContent || '').trim();
        if (!raw || /analiz ediliyor|yükleniyor/i.test(raw)) return;
        const cleaned = cleanBrand(raw);
        el.setAttribute('data-krd-msg-text', cleaned);
        el.innerHTML =
          '<div style="font-size:11px;font-weight:900;color:#38bdf8;margin-bottom:5px;">✦ KRD AI • ' + ((window.__krdAiTier || 'lite') === 'pro' ? '💎 Pro' : '⚡ Lite') + '</div>' +
          '<div>' + formatAiRichHtml(cleaned) + '</div>' +
          '<div class="krd-msg-actions">' +
            '<button type="button" class="krd-act-btn gold" data-krd-act="dl-msg">🖼️ Gönderi Resmi İndir</button>' +
            '<button type="button" class="krd-act-btn" data-krd-act="copy-msg">📋 Kopyala</button>' +
          '</div>';
      });
    }

    const admPanel = document.getElementById('krdAdminAdvisorPanel');
    if (admPanel && !admPanel.querySelector('[data-krd-act="adm-lite"]')) {
      const firstDiv = admPanel.querySelector('div');
      if (firstDiv) {
        const bar = document.createElement('div');
        bar.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin:8px 0;';
        bar.innerHTML =
          '<div class="krd-tier-pill-group">' +
            '<button type="button" id="krdAdmBtnLite" class="krd-tier-btn" data-krd-act="adm-lite">⚡ KRD AI Lite</button>' +
            '<button type="button" id="krdAdmBtnPro" class="krd-tier-btn" data-krd-act="adm-pro">💎 KRD AI Pro</button>' +
          '</div>' +
          '<button type="button" class="krd-chart-trigger-btn" data-krd-act="adm-chart">📊 Puan Grafiği</button>';
        firstDiv.insertAdjacentElement('afterend', bar);

        const cSlot = document.createElement('div');
        cSlot.id = 'krdAdminChartSlot';
        cSlot.style.cssText = 'display:none;margin-bottom:10px;background:#030712;border:1px solid #1e293b;border-radius:12px;padding:10px;';
        bar.insertAdjacentElement('afterend', cSlot);
        syncTierButtons();
      }
    }

    const admOut = document.getElementById('krdAdminAdvisorOut');
    if (admOut && admOut.style.display !== 'none') {
      const txt = (admOut.innerText || '').trim();
      if (txt && !/analiz ediliyor/i.test(txt) && !admOut.querySelector('[data-krd-act="dl-msg"]')) {
        const cleaned = cleanBrand(txt);
        admOut.setAttribute('data-krd-msg-text', cleaned);
        const act = document.createElement('div');
        act.className = 'krd-msg-actions';
        act.innerHTML =
          '<button type="button" class="krd-act-btn gold" data-krd-act="dl-msg">🖼️ Gönderi Resmi İndir</button>' +
          '<button type="button" class="krd-act-btn" data-krd-act="copy-msg">📋 Kopyala</button>';
        admOut.appendChild(act);
      }
    }
  }

  const origFetch = window.fetch;
  window.fetch = function (input, init) {
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      if (url.includes('/api/krd-ai') && !url.includes('admin') && init && init.body && typeof init.body === 'string') {
        const parsed = JSON.parse(init.body);
        parsed.tier = window.__krdAiTier || 'lite';
        init = Object.assign({}, init, { body: JSON.stringify(parsed) });
      } else if (url.includes('/api/admin/krd-ai-advisor') && init && init.body && typeof init.body === 'string') {
        const parsed = JSON.parse(init.body);
        parsed.tier = window.__krdAdminTier || 'pro';
        init = Object.assign({}, init, { body: JSON.stringify(parsed) });
      }
    } catch (_) {}
    return origFetch.apply(this, [input, init]);
  };

  setInterval(syncAllUi, 350);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncAllUi);
  else syncAllUi();
})();