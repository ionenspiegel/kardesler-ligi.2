(function () {
  if (window.__krdUltraAiCleanV3) return;
  window.__krdUltraAiCleanV3 = true;

  window.__krdAiTier = localStorage.getItem('krd_ai_tier') || 'lite';
  window.__krdAdminTier = localStorage.getItem('krd_admin_tier') || 'pro';

  function escH(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cleanBrand(s) {
    return String(s || '')
      .replace(/🖼️\s*Gönderi Resmi İndir/g, '')
      .replace(/📋\s*Kopyala/g, '')
      .replace(/✅\s*Kopyalandı!?/g, '')
      .replace(/✅\s*PNG İndirildi!?/g, '')
      .replace(/\b(Gemini|Google AI|ChatGPT|OpenAI|Claude|Anthropic)\b/gi, 'KRD AI')
      .replace(/Kardeşler Ligi/gi, 'KRD PES Ligi')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function formatAiRichHtml(raw) {
    let safe = escH(cleanBrand(raw));
    safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong style="color:#fde047;font-weight:800;">$1</strong>');
    safe = safe.replace(/^###\s*(.+)$/gm, '<div style="font-size:13.5px;font-weight:900;color:#38bdf8;margin:8px 0 4px 0;">$1</div>');
    safe = safe.replace(/^[-•]\s+(.+)$/gm, '<div style="padding-left:12px;position:relative;margin:3px 0;"><span style="position:absolute;left:0;color:#38bdf8;">•</span>$1</div>');
    return safe;
  }

  function injectMasterStyles() {
    let st = document.getElementById('krdUltraMasterCss');
    if (!st) {
      st = document.createElement('style');
      st.id = 'krdUltraMasterCss';
      st.textContent = [
        '@keyframes krdAuroraSpin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }',
        '@keyframes krdDrawerTopFlow { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }',
        '@keyframes krdFabGlow { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.03); } }',
        '@keyframes krdDrawerOpenSpring { 0% { opacity: 0; transform: translateX(-50%) translateY(26px) scale(0.96); } 100% { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); } }',
        '@keyframes krdMsgAppear { 0% { opacity: 0; transform: translateY(10px) scale(0.98); } 100% { opacity: 1; transform: translateY(0) scale(1); } }',
        '@keyframes krdOrbPulse { 0%, 100% { box-shadow: 0 0 12px rgba(245,196,81,0.55), 0 0 22px rgba(34,224,138,0.28); } 50% { box-shadow: 0 0 20px rgba(245,196,81,0.85), 0 0 32px rgba(34,224,138,0.42); } }',
        '@keyframes krdLiveBlink { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.45; transform: scale(0.8); } }',
        '@keyframes krdModalIn { 0% { opacity: 0; transform: scale(0.94) translateY(14px); } 100% { opacity: 1; transform: scale(1) translateY(0); } }',
        'html body button#krdAiFab { position: fixed !important; right: 14px !important; bottom: 82px !important; z-index: 2147483640 !important; width: auto !important; height: auto !important; min-width: 0 !important; background: transparent !important; border: none !important; border-radius: 999px !important; padding: 0 !important; cursor: pointer !important; box-shadow: 0 10px 28px rgba(0,0,0,0.55), 0 0 18px rgba(245,196,81,0.28) !important; transition: transform 0.22s cubic-bezier(0.16,1,0.3,1) !important; }',
        'html body button#krdAiFab:hover { transform: translateY(-2px) scale(1.04) !important; }',
        'html body button#krdAiFab:active { transform: scale(0.95) !important; }',
        '.krd-fab-shell { position: relative; display: flex; align-items: center; gap: 9px; padding: 6px 14px 6px 6px; border-radius: 999px; background: #0a100d; overflow: hidden; }',
        '.krd-fab-shell::before { content: ""; position: absolute; inset: -75%; background: conic-gradient(from 0deg, transparent 0deg, #f5c451 85deg, #22e08a 180deg, #fde68a 265deg, transparent 360deg); animation: krdAuroraSpin 5s linear infinite; z-index: 0; }',
        '.krd-fab-shell::after { content: ""; position: absolute; inset: 1.5px; border-radius: 999px; background: linear-gradient(135deg, #0d1612 0%, #15241d 60%, #1f1909 100%); z-index: 1; }',
        '.krd-fab-inner { position: relative; z-index: 2; display: flex; align-items: center; gap: 8px; }',
        '.krd-fab-orb { width: 32px; height: 32px; flex: 0 0 32px; border-radius: 50%; background: radial-gradient(circle at 30% 25%, #fef08a 0%, #f5c451 48%, #0f5132 100%); animation: krdOrbPulse 3s ease-in-out infinite; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(254,240,138,0.65); }',
        '.krd-fab-title { font-size: 13px; font-weight: 900; letter-spacing: 0.7px; background: linear-gradient(90deg, #fffbeb 0%, #fde68a 52%, #6ee7b7 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; white-space: nowrap; }',
        '.krd-fab-sub { font-size: 9.5px; font-weight: 800; letter-spacing: 0.4px; color: #86efac; display: flex; align-items: center; gap: 4px; white-space: nowrap; }',
        '.krd-live-dot { width: 6px; height: 6px; border-radius: 50%; background: #22e08a; box-shadow: 0 0 8px #22e08a; display: inline-block; animation: krdLiveBlink 1.8s ease-in-out infinite; }',
        'html body div#krdAiDrawer { background: linear-gradient(165deg, rgba(14, 22, 18, 0.99) 0%, rgba(18, 28, 23, 0.99) 52%, rgba(9, 14, 12, 0.99) 100%) !important; backdrop-filter: blur(14px) !important; -webkit-backdrop-filter: blur(14px) !important; border: 1.5px solid rgba(245, 196, 81, 0.44) !important; box-shadow: 0 26px 68px rgba(0, 0, 0, 0.88), 0 0 36px rgba(245, 196, 81, 0.14), inset 0 1px 0 rgba(255,255,255,0.08) !important; border-radius: 22px !important; z-index: 2147483645 !important; }',
        'html body div#krdAiDrawer::before { content: "" !important; position: absolute !important; top: 0 !important; left: 0 !important; right: 0 !important; height: 3px !important; background: linear-gradient(90deg, #f5c451, #22e08a, #fde68a, #10b981, #f5c451) !important; background-size: 300% 100% !important; animation: krdDrawerTopFlow 5s linear infinite !important; z-index: 30 !important; pointer-events: none !important; }',
        'html body div#krdAiDrawer.open { animation: krdDrawerOpenSpring 0.36s cubic-bezier(0.16, 1, 0.3, 1) forwards !important; }',
        'html body div#krdAiDrawer .krd-ai-head { background: linear-gradient(95deg, rgba(16, 26, 21, 0.98), rgba(24, 34, 27, 0.96), rgba(30, 24, 10, 0.96)) !important; border-bottom: 1px solid rgba(245, 196, 81, 0.3) !important; padding: 12px 14px !important; }',
        'html body div#krdAiDrawer .krd-ai-teamrow { background: rgba(11, 17, 14, 0.96) !important; border-bottom: 1px solid rgba(245, 196, 81, 0.18) !important; padding: 8px 12px !important; }',
        'html body div#krdAiDrawer .krd-ai-teamrow select { background: linear-gradient(135deg, #0d1512, #17241e) !important; border: 1px solid rgba(245, 196, 81, 0.42) !important; border-radius: 10px !important; padding: 6px 10px !important; color: #fef3c7 !important; }',
        '.krd-studio-topbar { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; padding: 9px 12px; background: linear-gradient(90deg, rgba(11, 17, 14, 0.98), rgba(18, 28, 23, 0.98)); border-bottom: 1px solid rgba(245, 196, 81, 0.2); position: relative; z-index: 100; }',
        '.krd-tier-pill-group { display: inline-flex; background: rgba(8, 13, 11, 0.95); border: 1px solid rgba(245, 196, 81, 0.3); border-radius: 999px; padding: 3px; gap: 3px; }',
        '.krd-tier-btn { border: none; border-radius: 999px; padding: 6px 12px; font-size: 11.5px; font-weight: 800; cursor: pointer; background: transparent; color: #a7b3ab; transition: all 0.22s ease; pointer-events: auto !important; touch-action: manipulation !important; }',
        '.krd-tier-btn.active-lite { background: linear-gradient(135deg, #10b981, #22e08a); color: #042116; box-shadow: 0 3px 14px rgba(34,224,138,0.42); }',
        '.krd-tier-btn.active-pro { background: linear-gradient(135deg, #f5c451, #d99b18); color: #161103; box-shadow: 0 3px 14px rgba(245,196,81,0.42); }',
        '.krd-chart-trigger-btn { background: linear-gradient(135deg, rgba(245,196,81,0.16), rgba(34,224,138,0.14)); color: #fde68a; border: 1px solid rgba(245,196,81,0.46); border-radius: 999px; padding: 6px 12px; font-size: 11.5px; font-weight: 800; cursor: pointer; pointer-events: auto !important; transition: all 0.2s ease; }',
        '.krd-chart-trigger-btn:hover { background: linear-gradient(135deg, rgba(245,196,81,0.28), rgba(34,224,138,0.24)); color: #fff; transform: translateY(-1px); }',
        'html body #krdAiMsgs { background: radial-gradient(circle at 82% 8%, rgba(245,196,81,0.08), transparent 46%), radial-gradient(circle at 14% 86%, rgba(34,224,138,0.08), transparent 48%), #0b110e !important; }',
        'html body #krdAiMsgs .krd-ai-msg { animation: krdMsgAppear 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards !important; border-radius: 16px !important; line-height: 1.56 !important; font-size: 13px !important; box-shadow: 0 8px 22px rgba(0,0,0,0.44) !important; }',
        'html body #krdAiMsgs .krd-ai-msg.user { background: linear-gradient(135deg, #f5c451, #d99b18) !important; color: #161103 !important; font-weight: 700 !important; border: 1px solid rgba(254,240,138,0.58) !important; border-bottom-right-radius: 5px !important; }',
        'html body #krdAiMsgs .krd-ai-msg.ai { background: linear-gradient(145deg, rgba(20, 31, 26, 0.96), rgba(12, 19, 16, 0.96)) !important; border: 1px solid rgba(245,196,81,0.28) !important; color: #f7f5ee !important; border-bottom-left-radius: 5px !important; }',
        'html body #krdAiDrawer .krd-ai-chips { background: rgba(11, 17, 14, 0.98) !important; border-top: 1px solid rgba(245,196,81,0.2) !important; padding: 9px 10px !important; gap: 7px !important; scrollbar-width: none !important; -ms-overflow-style: none !important; }',
        'html body #krdAiDrawer .krd-ai-chips::-webkit-scrollbar { display: none !important; height: 0 !important; }',
        'html body #krdAiDrawer .krd-ai-chip { background: linear-gradient(135deg, #16241d, #101915) !important; color: #fde68a !important; border: 1px solid rgba(245,196,81,0.36) !important; border-radius: 999px !important; padding: 6px 12px !important; font-size: 11.5px !important; font-weight: 800 !important; transition: all 0.18s ease !important; }',
        'html body #krdAiDrawer .krd-ai-chip:hover, html body #krdAiDrawer .krd-ai-chip:active { background: linear-gradient(135deg, #f5c451, #d99b18) !important; color: #161103 !important; border-color: #fef08a !important; transform: translateY(-1px) !important; }',
        'html body #krdAiDrawer .krd-ai-form { background: linear-gradient(180deg, rgba(14,22,18,0.98), rgba(9,14,12,0.99)) !important; border-top: 1px solid rgba(245,196,81,0.22) !important; padding: 10px 11px !important; gap: 8px !important; }',
        'html body #krdAiDrawer .krd-ai-form input { background: rgba(9,14,12,0.96) !important; border: 1px solid rgba(245,196,81,0.36) !important; border-radius: 999px !important; padding: 10px 15px !important; color: #fffdf7 !important; outline: none !important; transition: border-color 0.2s, box-shadow 0.2s !important; }',
        'html body #krdAiDrawer .krd-ai-form input:focus { border-color: #f5c451 !important; box-shadow: 0 0 0 3px rgba(245,196,81,0.2) !important; }',
        'html body #krdAiDrawer .krd-ai-form button { background: linear-gradient(135deg, #fde68a, #f5c451, #d99b18) !important; color: #161103 !important; border: 1px solid rgba(254,240,138,0.6) !important; border-radius: 999px !important; padding: 0 20px !important; font-weight: 900 !important; box-shadow: 0 4px 16px rgba(245,196,81,0.35) !important; transition: transform 0.18s ease !important; }',
        'html body #krdAiDrawer .krd-ai-form button:hover { transform: scale(1.04) !important; }',
        '.krd-msg-actions { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 9px; padding-top: 7px; border-top: 1px solid rgba(245,196,81,0.18); position: relative; z-index: 100; }',
        '.krd-act-btn { background: linear-gradient(145deg,#182620,#0f1814); color: #f7f5ee; border: 1px solid rgba(245,196,81,0.32); border-radius: 999px; padding: 5px 10px; font-size: 11px; font-weight: 800; cursor: pointer; pointer-events: auto !important; touch-action: manipulation !important; transition: all 0.18s ease; }',
        '.krd-act-btn:hover { background: linear-gradient(145deg,#f5c451,#d99b18); border-color: #fef08a; color: #161103; transform: translateY(-1px); }',
        '.krd-act-btn.gold { color: #fde68a; border-color: rgba(245,196,81,0.55); }',
        '#krdAdminGlassControlBox { background: linear-gradient(145deg,rgba(17,28,23,.97),rgba(10,16,13,.98)) !important; border: 1px solid rgba(245,196,81,.36) !important; box-shadow: 0 12px 32px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.06) !important; }',
        '.krd-cmd-kpi { transition: transform 0.18s ease, border-color 0.18s ease !important; }',
        '.krd-cmd-kpi:hover { transform: translateY(-2px) !important; border-color: rgba(245,196,81,.55) !important; }',
        '#krdAiDrawer .krd-ai-msgs, #krdAdminChatStream { scrollbar-width: thin; scrollbar-color: rgba(245,196,81,.42) transparent; }',
        '#krdCmdModalBackdrop { position: fixed !important; inset: 0 !important; z-index: 2147483647 !important; background: rgba(6,10,8,0.82) !important; backdrop-filter: blur(8px) !important; -webkit-backdrop-filter: blur(8px) !important; display: none; align-items: center; justify-content: center; padding: 14px !important; box-sizing: border-box !important; }',
        '#krdCmdModalBackdrop.open { display: flex !important; }',
        '#krdCmdModalBox { width: min(680px, 100%) !important; max-height: calc(100dvh - 36px) !important; overflow-y: auto !important; background: linear-gradient(160deg, #131f1a 0%, #0b110e 100%) !important; border: 1.5px solid rgba(245,196,81,0.48) !important; border-radius: 18px !important; padding: 14px !important; box-shadow: 0 28px 80px rgba(0,0,0,0.88), 0 0 32px rgba(245,196,81,0.16) !important; color: #f7f5ee !important; animation: krdModalIn 0.25s cubic-bezier(0.16,1,0.3,1) forwards !important; box-sizing: border-box !important; }'
      ].join('\n');
      document.head.appendChild(st);
    } else if (document.head.lastElementChild !== st) {
      document.head.appendChild(st);
    }
  }

  window.krdCopyTextSafe = function (txt, btnEl) {
    const cleaned = cleanBrand(txt);
    const done = function () {
      if (btnEl) {
        const old = btnEl.textContent;
        btnEl.textContent = '✅ Kopyalandı!';
        setTimeout(function () { btnEl.textContent = old; }, 1500);
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(cleaned).then(done).catch(function () {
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
    cleanTxt.split(/\r?\n/).forEach(function (p) {
      const t = p.trim();
      if (!t) { lines.push(''); return; }
      let cur = '';
      t.split(/\s+/).forEach(function (w) {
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
    vis.forEach(function (ln) {
      if (!ln) { y += 18; return; }
      const isH = /^(1\.|2\.|3\.|📊|🚨|⏳|🏳️|🏆|•)/.test(ln);
      ctx.fillStyle = isH ? '#fde047' : '#f1f5f9';
      ctx.font = isH ? '800 28px system-ui, sans-serif' : '500 26px system-ui, sans-serif';
      ctx.fillText(ln, 75, y);
      y += 42;
    });

    ctx.fillStyle = '#94a3b8'; ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillText('krd-ligi.vercel.app  •  KRD AI Studio', 75, H - 64);

    const link = document.createElement('a');
    link.download = 'KRD-PES-Ligi-Analiz-' + Date.now() + '.png';
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
    if (btnEl) {
      const old = btnEl.textContent;
      btnEl.textContent = '✅ PNG İndirildi!';
      setTimeout(function () { btnEl.textContent = old; }, 1500);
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
      const res = await fetch('/api/league?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); });
      const table = Array.isArray(res.table) ? res.table.slice(0, 10) : [];
      if (!table.length) { box.innerHTML = '<div style="color:#f87171;font-size:12px;">Henüz puan verisi yok.</div>'; return; }
      const maxPts = Math.max(1, ...table.map(function (r) { return Number(r.pts || 0); }));
      const rows = table.map(function (r, i) {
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
      const sumTxt = 'KRD PES LİGİ PUAN TABLOSU GRAFİĞİ\n\n' + table.map(function (r, i) { return (i + 1) + '. ' + r.name + ' — ' + r.pts + ' Puan (AV: ' + (r.gd > 0 ? '+' + r.gd : r.gd) + ')'; }).join('\n');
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

  function showCmdNotice(msg) {
    let el = document.getElementById('krdCmdNoticeBar');
    const host = document.getElementById('krdAdminGlassControlBox') || document.getElementById('krdCmdKpiGrid');
    if (!el && host && host.parentNode) {
      el = document.createElement('div');
      el.id = 'krdCmdNoticeBar';
      el.style.cssText = 'font-size:11.5px;font-weight:800;color:#bae6fd;background:rgba(14,165,233,0.18);border:1px solid rgba(56,189,248,0.45);border-radius:10px;padding:6px 10px;margin:0 0 8px 0;display:none;transition:opacity .2s;';
      host.parentNode.insertBefore(el, host);
    }
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(el._krdTimer);
    el._krdTimer = setTimeout(function () { el.style.display = 'none'; }, 2400);
  }
  window.krdShowCmdNotice = showCmdNotice;

  function syncTierButtons() {
    const pubPro = (window.__krdAiTier || 'lite') === 'pro';
    document.querySelectorAll('[data-krd-act="pub-lite"], #krdPubBtnLite').forEach(function (el) {
      el.className = 'krd-tier-btn' + (!pubPro ? ' active-lite' : '');
    });
    document.querySelectorAll('[data-krd-act="pub-pro"], #krdPubBtnPro').forEach(function (el) {
      el.className = 'krd-tier-btn' + (pubPro ? ' active-pro' : '');
    });

    const admPro = (window.__krdAdminTier || 'pro') === 'pro';
    document.querySelectorAll('[data-krd-act="adm-lite"], #krdAdmBtnLite').forEach(function (el) {
      el.className = 'krd-tier-btn' + (!admPro ? ' active-lite' : '');
    });
    document.querySelectorAll('[data-krd-act="adm-pro"], #krdAdmBtnPro').forEach(function (el) {
      el.className = 'krd-tier-btn' + (admPro ? ' active-pro' : '');
    });
  }

  document.addEventListener('click', function (e) {
    const cmdBtn = e.target && e.target.closest ? e.target.closest('#krdAdmClearBtn, #krdAdminOpenSettingsBtn, #krdAdminOpenLogsBtn, #krdAdminTickerPubBtn, #krdAdminTickerClrBtn, #krdCmdBtnKick, #krdCmdBtnBulletin, #krdCmdBtnActChart, #krdCmdBtnTech, #krdAdminAdvisorBtn') : null;
    if (cmdBtn) {
      e.preventDefault();
      e.stopPropagation();
      const id = cmdBtn.id;
      if (id === 'krdAdmClearBtn') {
        window.__krdAdminChatHistory = [];
        saveAdminChat();
        renderAdminCommandChat();
        showCmdNotice('🧹 Sohbet geçmişi temizlendi.');
      } else if (id === 'krdAdminOpenSettingsBtn') {
        if (typeof window.krdLoadCmdAiSettingsDrawer === 'function') window.krdLoadCmdAiSettingsDrawer();
      } else if (id === 'krdAdminOpenLogsBtn') {
        if (typeof window.krdLoadPublicAiLogsPanel === 'function') window.krdLoadPublicAiLogsPanel(true);
      } else if (id === 'krdAdminTickerPubBtn') {
        const ti = document.getElementById('krdAdminTickerInp');
        if (typeof window.krdPublishLiveTicker === 'function') window.krdPublishLiveTicker(ti ? ti.value : '', cmdBtn);
      } else if (id === 'krdAdminTickerClrBtn') {
        if (typeof window.krdClearLiveTicker === 'function') window.krdClearLiveTicker(cmdBtn);
      } else if (id === 'krdCmdBtnKick') {
        window.krdAskAdminAdvisor('Ligdeki tüm takımların gerçek oynadığı maç sayılarını ve hükmen mağlubiyetlerini incele. Ligden kimi atmalıyım, kimlere uyarı vermeliyim?');
      } else if (id === 'krdCmdBtnBulletin') {
        window.krdRefreshAdminTelemetry('discipline');
      } else if (id === 'krdCmdBtnActChart') {
        window.krdRefreshAdminTelemetry('activity-chart');
      } else if (id === 'krdCmdBtnTech') {
        window.krdAskAdminAdvisor('Sitenin teknik mimarisini, PostgreSQL tablolarını, Şampiyonlar Ligi modülünü ve iyileştirme önerilerini özetle.');
      } else if (id === 'krdAdminAdvisorBtn') {
        window.krdAskAdminAdvisor();
      }
      return;
    }
    const btn = e.target && e.target.closest ? e.target.closest('[data-krd-act]') : null;
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const act = btn.getAttribute('data-krd-act');
    if (act === 'pub-lite') { window.__krdAiTier = 'lite'; localStorage.setItem('krd_ai_tier', 'lite'); syncTierButtons(); }
    else if (act === 'pub-pro') { window.__krdAiTier = 'pro'; localStorage.setItem('krd_ai_tier', 'pro'); syncTierButtons(); }
    else if (act === 'adm-lite') { window.__krdAdminTier = 'lite'; localStorage.setItem('krd_admin_tier', 'lite'); syncTierButtons(); showCmdNotice('⚡ KRD AI Lite modu aktif (hızlı yanıt).'); }
    else if (act === 'adm-pro') { window.__krdAdminTier = 'pro'; localStorage.setItem('krd_admin_tier', 'pro'); syncTierButtons(); showCmdNotice('💎 KRD AI Pro modu aktif (derin analiz).'); }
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

    // 1. Aurora Acilis Butonu
    const fab = document.getElementById('krdAiFab');
    if (fab && !fab.querySelector('.krd-fab-text')) {
      fab.innerHTML =
        '<div class="krd-fab-shell">' +
          '<div class="krd-fab-inner">' +
            '<div class="krd-fab-orb">' +
              '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><path d="M12 2L14.8 8.8L22 12L14.8 15.2L12 22L9.2 15.2L2 12L9.2 8.8L12 2Z"/></svg>' +
            '</div>' +
            '<div class="krd-fab-text" style="display:flex;flex-direction:column;align-items:flex-start;line-height:1.15;flex:0 0 auto;">' +
              '<span class="krd-fab-title">KRD AI</span>' +
              '<span class="krd-fab-sub"><span class="krd-live-dot"></span> Canlı Lig Zekâsı</span>' +
            '</div>' +
          '</div>' +
        '</div>';
    }

    // 2. Cekmece ust basligini "Kardeşler Ligi AI" yerine "KRD AI" yap
    const drawer = document.getElementById('krdAiDrawer');
    if (drawer) {
      const headTitle = drawer.querySelector('.krd-ai-head > div');
      if (headTitle && headTitle.textContent.includes('Kardeşler Ligi')) {
        const titleSpan = headTitle.querySelector('span');
        if (titleSpan) {
          titleSpan.style.cssText = 'display:inline-flex;align-items:center;gap:6px;white-space:nowrap;color:#7dd3fc;font-weight:900;';
          titleSpan.textContent = '✦ KRD AI';
        }
      }
      // Eski kopya bari varsa temizle (sadece tek ust bar kalsin)
      const dupBar = document.getElementById('krdPubTierBar');
      if (dupBar) dupBar.remove();
    }

    // 3. Ana Menu Tek ve Duzenli Ust Kontrol Bari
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
        chartSlot.style.cssText = 'display:none;padding:9px 11px;background:#0b110e;border-bottom:1px solid rgba(245,196,81,0.22);max-height:240px;overflow-y:auto;';
        msgsBox.parentElement.insertBefore(chartSlot, msgsBox);
        syncTierButtons();
      }

      // Mesaj balonlarini duzenle (karsilama mesajina buton koyma, gercek AI yanitlarina temiz buton koy)
      msgsBox.querySelectorAll('.krd-ai-msg.ai').forEach(function (el) {
        if (el.dataset.krdCleanDone === '1') return;
        const raw = (el.textContent || '').trim();
        if (!raw || /analiz ediliyor|yükleniyor/i.test(raw)) return;
        el.dataset.krdCleanDone = '1';

        const cleaned = cleanBrand(raw).replace(/^✦\s*KRD AI\s*•\s*(⚡\s*Lite|💎\s*Pro)\s*/i, '').trim();
        const isWelcome = /Merhaba!\s*Ben KRD PES Ligi AI Asistanı/i.test(cleaned);
        el.setAttribute('data-krd-msg-text', cleaned);

        let htmlOut =
          '<div style="font-size:11px;font-weight:900;color:#f5c451;margin-bottom:5px;letter-spacing:.03em;">✦ KRD AI • ' + ((window.__krdAiTier || 'lite') === 'pro' ? '💎 Pro' : '⚡ Lite') + '</div>' +
          '<div>' + formatAiRichHtml(cleaned) + '</div>';

        if (!isWelcome) {
          htmlOut +=
            '<div class="krd-msg-actions">' +
              '<button type="button" class="krd-act-btn gold" data-krd-act="dl-msg">🖼️ Gönderi Resmi İndir</button>' +
              '<button type="button" class="krd-act-btn" data-krd-act="copy-msg">📋 Kopyala</button>' +
            '</div>';
        }
        el.innerHTML = htmlOut;
      });
    }

    // 4. Yonetici Paneli Tek Ust Bar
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

  window.krdOnAppMutation(syncAllUi);

  
  
  // =========================================================
  // YONETICI EKRANI UST DUZEY KOMUTA MERKEZI (KRD AI COMMAND)
  // =========================================================
  window.__krdAdminChatHistory = JSON.parse(localStorage.getItem('krd_adm_chat_v6') || '[]');

  function saveAdminChat() {
    try { localStorage.setItem('krd_adm_chat_v6', JSON.stringify(window.__krdAdminChatHistory.slice(-20))); } catch (_) {}
  }

  function injectAdminCommandCss() {
    let st = document.getElementById('krdAdminCommandCss');
    if (!st) {
      st = document.createElement('style');
      st.id = 'krdAdminCommandCss';
      st.textContent = [
        '@keyframes krdCmdBorderFlow { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }',
        'html body .krd-cmd-card-shell { position: relative !important; display: block !important; background: linear-gradient(145deg, #040818 0%, #0b1638 55%, #050a1e 100%) !important; border: 1px solid rgba(56, 189, 248, 0.55) !important; border-radius: 20px !important; padding: 16px !important; margin: 14px 0 18px 0 !important; box-shadow: 0 22px 60px rgba(0, 0, 0, 0.75), inset 0 1px 0 rgba(255,255,255,0.08) !important; overflow: hidden !important; }',
        'html body .krd-cmd-card-shell::before { content: "" !important; position: absolute !important; top: 0 !important; left: 0 !important; right: 0 !important; height: 3px !important; background: linear-gradient(90deg, #38bdf8, #facc15, #a855f7, #38bdf8) !important; background-size: 300% 100% !important; animation: krdCmdBorderFlow 6s ease infinite !important; }',
        'html body .krd-cmd-head { display: flex !important; align-items: center !important; justify-content: space-between !important; gap: 10px !important; flex-wrap: wrap !important; padding-bottom: 10px !important; border-bottom: 1px solid rgba(56, 189, 248, 0.2) !important; }',
        'html body .krd-cmd-kpi-grid { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 9px !important; margin: 12px 0 !important; }',
        '@media (min-width: 720px) { html body .krd-cmd-kpi-grid { grid-template-columns: repeat(4, minmax(0, 1fr)) !important; } }',
        'html body .krd-cmd-kpi { display: flex !important; flex-direction: column !important; justify-content: space-between !important; background: linear-gradient(160deg, rgba(15, 23, 42, 0.95), rgba(8, 15, 34, 0.95)) !important; border: 1px solid rgba(56, 189, 248, 0.3) !important; border-radius: 14px !important; padding: 10px 12px !important; box-shadow: 0 6px 18px rgba(0,0,0,0.35) !important; }',
        'html body .krd-cmd-kpi-lbl { font-size: 10px !important; font-weight: 800 !important; color: #94a3b8 !important; text-transform: uppercase !important; letter-spacing: 0.4px !important; }',
        'html body .krd-cmd-kpi-val { font-size: 16px !important; font-weight: 900 !important; color: #f8fafc !important; margin: 3px 0 2px 0 !important; line-height: 1.2 !important; }',
        'html body .krd-cmd-kpi-sub { font-size: 10.5px !important; color: #38bdf8 !important; font-weight: 700 !important; white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; }',
        'html body .krd-cmd-chips { display: flex !important; gap: 6px !important; flex-wrap: wrap !important; margin: 10px 0 !important; }',
        'html body .krd-cmd-chip { display: inline-flex !important; align-items: center !important; gap: 4px !important; width: auto !important; background: #0f1c3f !important; color: #e2e8f0 !important; border: 1px solid rgba(56, 189, 248, 0.36) !important; border-radius: 10px !important; padding: 6px 10px !important; font-size: 11.5px !important; font-weight: 800 !important; cursor: pointer !important; transition: all 0.18s ease !important; pointer-events: auto !important; }',
        'html body .krd-cmd-chip:hover { background: #1a2f66 !important; border-color: #38bdf8 !important; color: #fff !important; }',
        'html body .krd-cmd-chip.danger { border-color: rgba(248, 113, 113, 0.55) !important; color: #fca5a5 !important; background: rgba(127, 29, 29, 0.28) !important; }',
        'html body .krd-cmd-chip.gold { border-color: rgba(250, 204, 21, 0.55) !important; color: #fde047 !important; background: rgba(113, 63, 18, 0.28) !important; }',
        'html body #krdAdminChatStream { max-height: 440px !important; overflow-y: auto !important; background: #020617 !important; border: 1px solid rgba(56, 189, 248, 0.25) !important; border-radius: 14px !important; padding: 12px !important; margin-bottom: 10px !important; display: flex !important; flex-direction: column !important; gap: 10px !important; }',
        'html body .krd-adm-msg-user { align-self: flex-end !important; max-width: 85% !important; background: linear-gradient(135deg, #1d4ed8, #2563eb) !important; color: #fff !important; padding: 9px 13px !important; border-radius: 15px 15px 4px 15px !important; font-size: 13px !important; line-height: 1.45 !important; }',
        'html body .krd-adm-msg-ai { align-self: flex-start !important; width: 100% !important; box-sizing: border-box !important; background: linear-gradient(145deg, #0b132b, #0f1b3d) !important; border: 1px solid rgba(56, 189, 248, 0.35) !important; color: #f1f5f9 !important; padding: 12px 14px !important; border-radius: 15px 15px 15px 4px !important; font-size: 13px !important; line-height: 1.58 !important; }',
        'html body .krd-cmd-input-row { display: flex !important; gap: 8px !important; align-items: center !important; }',
        'html body #krdAdminAdvisorInp { flex: 1 !important; min-width: 0 !important; background: #020617 !important; color: #fff !important; border: 1px solid rgba(56, 189, 248, 0.45) !important; border-radius: 12px !important; padding: 11px 13px !important; font-size: 13px !important; }',
        'html body #krdAdminAdvisorBtn { width: auto !important; flex-shrink: 0 !important; background: linear-gradient(135deg, #0284c7, #2563eb) !important; color: #fff !important; border: none !important; font-weight: 900 !important; padding: 11px 18px !important; font-size: 13px !important; border-radius: 12px !important; cursor: pointer !important; box-shadow: 0 6px 20px rgba(37, 99, 235, 0.45) !important; }'
      ].join('\n');
      document.head.appendChild(st);
    } else if (document.head.lastElementChild !== st) {
      document.head.appendChild(st);
    }
  }

  window.krdRefreshAdminTelemetry = async function (autoBulletinType) {
    const kpiBox = document.getElementById('krdCmdKpiGrid');
    try {
      const res = await fetch('/api/league?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); });
      const table = Array.isArray(res.table) ? res.table : (Array.isArray(res.standings) ? res.standings : []);
      const fixtures = Array.isArray(res.matches) ? res.matches : (Array.isArray(res.fixtures) ? res.fixtures : []);
      const activeTeams = table.filter(function (t) { return !t.inactive && !t.withdrawn; });

      let realPlayedMatches = 0;
      let forfeitMatches = 0;
      let pendingMatches = 0;
      const realCountByTeam = {};
      activeTeams.forEach(function (t) { realCountByTeam[t.name] = 0; });

      fixtures.forEach(function (m) {
        const isPlayed = !!(m.done || m.played || (m.hg !== null && m.hg !== undefined && m.ag !== null && m.ag !== undefined));
        if (isPlayed) {
          const isForfeit = !!(m.forfeit || m.hukmen || m.wo || /hükmen|hukmen|w.o/i.test(String(m.note || m.status || '')));
          if (isForfeit) {
            forfeitMatches++;
          } else {
            realPlayedMatches++;
            if (realCountByTeam[m.home] != null) realCountByTeam[m.home]++;
            if (realCountByTeam[m.away] != null) realCountByTeam[m.away]++;
          }
        } else {
          pendingMatches++;
        }
      });

      const seasonNotStarted = (realPlayedMatches === 0 && forfeitMatches === 0);
      const zeroMatchTeams = seasonNotStarted ? [] : activeTeams.filter(function (t) { return (realCountByTeam[t.name] || 0) === 0; });
      const leader = activeTeams[0];

      if (kpiBox) {
        kpiBox.innerHTML =
          '<div class="krd-cmd-kpi">' +
            '<div class="krd-cmd-kpi-lbl">⚽ Gerçek / Hükmen</div>' +
            '<div class="krd-cmd-kpi-val">' + realPlayedMatches + ' <span style="color:#94a3b8;font-size:12px;">/ ' + forfeitMatches + ' Hükmen</span></div>' +
            '<div class="krd-cmd-kpi-sub">Sahada oynanan net maç</div>' +
          '</div>' +
          '<div class="krd-cmd-kpi">' +
            '<div class="krd-cmd-kpi-lbl">🚨 İhraç / Uyarı Riski</div>' +
            '<div class="krd-cmd-kpi-val" style="color:' + (zeroMatchTeams.length ? '#f87171' : '#4ade80') + ';">' + zeroMatchTeams.length + ' Takım</div>' +
            '<div class="krd-cmd-kpi-sub">' + (seasonNotStarted ? 'Sezon henüz başlamadı' : (zeroMatchTeams.length ? zeroMatchTeams.map(function (x) { return x.name; }).slice(0, 2).join(', ') : 'Tüm aktifler sahada')) + '</div>' +
          '</div>' +
          '<div class="krd-cmd-kpi">' +
            '<div class="krd-cmd-kpi-lbl">⏳ Kalan Fikstür</div>' +
            '<div class="krd-cmd-kpi-val">' + pendingMatches + ' Maç</div>' +
            '<div class="krd-cmd-kpi-sub">' + activeTeams.length + ' aktif kulüp</div>' +
          '</div>' +
          '<div class="krd-cmd-kpi">' +
            '<div class="krd-cmd-kpi-lbl">👑 Lider Koltuğu</div>' +
            '<div class="krd-cmd-kpi-val" style="color:#fde047;">' + (leader ? escH(leader.name) : '-') + '</div>' +
            '<div class="krd-cmd-kpi-sub">' + (leader ? (leader.pts + ' Puan • AV ' + (leader.gd > 0 ? '+' + leader.gd : leader.gd)) : 'Veri bekleniyor') + '</div>' +
          '</div>';
      }

      if (autoBulletinType === 'discipline') {
        const msg = seasonNotStarted
          ? 'ℹ️ KRD PES LİGİ DİSİPLİN & AKTİVİTE DURUMU\n\nHenüz ligde oynanmış maç bulunmuyor (0 Gerçek / 0 Hükmen). Bu nedenle herhangi bir takımda pasiflik veya ihraç riski tespit edilmedi.\n\n📌 Maçlar başladıkça gerçek/hükmen ayrımı ve aktivite takibi otomatik güncellenecektir.'
          : ('🚨 KRD PES LİGİ DİSİPLİN & AKTİVİTE DUYURUSU\n\n' +
            'Lig yönetimi tarafından yapılan canlı veritabanı denetiminde sahada hiç gerçek maç oynamayan takımlar:\n\n' +
            (zeroMatchTeams.length
              ? zeroMatchTeams.map(function (t) { return '• ' + t.name + ' (Sahada 0 gerçek maç, ' + t.pts + ' puan)'; }).join('\n')
              : '• Tüm aktif takımlar sahaya çıkmıştır.') +
            '\n\n📌 Komiser Kararı: İlgili takımlara 48 saat ek süre tanınmıştır. Süre sonunda maça çıkmayan kulüpler pasif statüye alınacaktır.');
        window.__krdAdminChatHistory.push({ role: 'ai', text: msg, tier: 'zero-token' });
        saveAdminChat();
        renderAdminCommandChat();
      } else if (autoBulletinType === 'activity-chart') {
        const slot = document.getElementById('krdAdminChartSlot');
        if (slot) {
          slot.style.display = 'block';
          const sorted = activeTeams.slice().sort(function (a, b) { return (realCountByTeam[b.name] || 0) - (realCountByTeam[a.name] || 0); });
          const maxReal = Math.max(1, ...sorted.map(function (t) { return realCountByTeam[t.name] || 0; }));
          const rows = sorted.map(function (t) {
            const rc = realCountByTeam[t.name] || 0;
            const pct = rc === 0 ? 6 : Math.max(12, Math.round((rc / maxReal) * 100));
            const col = rc === 0 ? 'linear-gradient(90deg,#dc2626,#f87171)' : 'linear-gradient(90deg,#059669,#34d399)';
            return '<div style="margin-bottom:7px;padding:6px 8px;background:rgba(15,23,42,0.85);border:1px solid rgba(51,65,85,0.65);border-radius:9px;">' +
              '<div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:4px;">' +
                '<span style="font-weight:800;color:#f8fafc;">' + escH(t.name) + '</span>' +
                '<span style="font-weight:900;color:' + (rc === 0 ? '#f87171' : '#34d399') + ';">' + rc + ' Gerçek Maç <span style="color:#94a3b8;font-weight:600;">(' + t.pts + ' P)</span></span>' +
              '</div>' +
              '<div style="width:100%;height:8px;background:#020617;border-radius:999px;overflow:hidden;">' +
                '<div style="width:' + pct + '%;height:100%;background:' + col + ';border-radius:999px;"></div>' +
              '</div></div>';
          }).join('');
          const sumTxt = 'KRD PES LİGİ GERÇEK MAÇ AKTİVİTE RAPORU\n\n' + sorted.map(function (t) { return '• ' + t.name + ': ' + (realCountByTeam[t.name] || 0) + ' Gerçek Maç (' + t.pts + ' Puan)'; }).join('\n');
          slot.dataset.loaded = '1';
          slot.dataset.chartText = sumTxt;
          slot.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:6px;flex-wrap:wrap;">' +
              '<span style="font-size:12px;font-weight:900;color:#34d399;">📈 Gerçek Sahada Oynanan Maç Aktivite Grafiği</span>' +
              '<div style="display:flex;gap:5px;">' +
                '<button type="button" class="krd-act-btn gold" data-krd-act="dl-chart" data-target="krdAdminChartSlot">🖼️ Grafiği İndir</button>' +
                '<button type="button" class="krd-act-btn" data-krd-act="close-chart" data-target="krdAdminChartSlot">✕ Kapat</button>' +
              '</div>' +
            '</div>' + rows;
        }
      }
    } catch (_) {}
  };

  function renderAdminCommandChat() {
    const stream = document.getElementById('krdAdminChatStream');
    if (!stream) return;
    stream.innerHTML = '';

    if (!window.__krdAdminChatHistory.length) {
      const welcome = document.createElement('div');
      welcome.className = 'krd-adm-msg-ai';
      welcome.innerHTML =
        '<div style="font-size:11px;font-weight:900;color:#38bdf8;margin-bottom:4px;">✦ KRD AI KOMUTA MERKEZİ • HAZIR</div>' +
        '<div style="color:#cbd5e1;">Tüm aktif/pasif takımlar, gerçek maç vs. hükmen kayıtları, Şampiyonlar Ligi ve site teknik mimarisi bağlı. Yukarıdaki hazır komutları kullanabilir veya doğrudan soru sorabilirsin.</div>';
      stream.appendChild(welcome);
      return;
    }

    window.__krdAdminChatHistory.forEach(function (msg) {
      if (msg.role === 'user') {
        const u = document.createElement('div');
        u.className = 'krd-adm-msg-user';
        u.textContent = msg.text;
        stream.appendChild(u);
        return;
      }
      const cleaned = cleanBrand(msg.text);
      const a = document.createElement('div');
      a.className = 'krd-adm-msg-ai';
      a.setAttribute('data-krd-msg-text', cleaned);
      const badge = msg.tier === 'zero-token' ? '⚡ Anlık Veri Motoru (0 Token)' : (msg.tier === 'lite' ? '⚡ KRD AI Lite' : '💎 KRD AI Pro');
      a.innerHTML =
        '<div style="font-size:11px;font-weight:900;color:#38bdf8;margin-bottom:5px;">✦ ' + badge + ' • Yönetici Raporu</div>' +
        '<div>' + formatAiRichHtml(cleaned) + '</div>' +
        '<div class="krd-msg-actions">' +
          '<button type="button" class="krd-act-btn gold" data-krd-act="dl-msg">🖼️ Gönderi Resmi İndir (PNG)</button>' +
          '<button type="button" class="krd-act-btn" data-krd-act="copy-msg">📋 Metni Kopyala</button>' +
        '</div>';
      stream.appendChild(a);
    });
    stream.scrollTop = stream.scrollHeight;
  }

  window.krdAskAdminAdvisor = async function (presetQ) {
    const inp = document.getElementById('krdAdminAdvisorInp');
    const stream = document.getElementById('krdAdminChatStream');
    const btn = document.getElementById('krdAdminAdvisorBtn');
    if (!inp) return;

    const q = (typeof presetQ === 'string' && presetQ.trim()) ? presetQ.trim() : inp.value.trim();
    if (!q) { inp.focus(); return; }
    inp.value = '';

    const activeTier = window.__krdAdminTier || 'pro';
    window.__krdAdminChatHistory.push({ role: 'user', text: q });
    saveAdminChat();
    if (stream) renderAdminCommandChat();

    if (btn) btn.disabled = true;
    const typing = document.createElement('div');
    typing.style.cssText = 'color:#38bdf8;font-size:12.5px;font-weight:800;padding:6px 10px;';
    typing.textContent = '✦ ' + (activeTier === 'pro' ? 'KRD AI Pro tüm veritabanını ve gerçek maç kayıtlarını analiz ediyor...' : 'KRD AI Lite hızlı rapor hazırlıyor...');
    if (stream) { stream.appendChild(typing); stream.scrollTop = stream.scrollHeight; }

    try {
      let d = null;
      if (typeof apiReq === 'function') {
        d = await apiReq('POST', '/api/admin/krd-ai-advisor', { question: q, tier: activeTier });
      } else {
        const r = await fetch('/api/admin/krd-ai-advisor', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json', 'x-kl': '1' },
          body: JSON.stringify({ question: q, tier: activeTier })
        });
        d = await r.json();
      }
      if (typing.parentNode) typing.remove();
      const reply = (d && d.reply) ? cleanBrand(d.reply) : ('⚠️ Hata: ' + ((d && (d.err || d.error)) || 'Yanıt alınamadı'));
      window.__krdAdminChatHistory.push({ role: 'ai', text: reply, tier: activeTier });
      saveAdminChat();
      if (typeof window.krdAddTokUsage === 'function' && d && d.reply) window.krdAddTokUsage(q, reply);
      if (stream) renderAdminCommandChat();
    } catch (e) {
      if (typing.parentNode) typing.remove();
      window.__krdAdminChatHistory.push({ role: 'ai', text: '⚠️ Bağlantı hatası: ' + (e.message || e), tier: activeTier });
      saveAdminChat();
      if (stream) renderAdminCommandChat();
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  function mountAdminCommandCenter() {
    injectAdminCommandCss();
    const inp = document.getElementById('krdAdminAdvisorInp');
    if (!inp) return;
    const card = inp.closest('.card') || inp.parentElement.parentElement;
    if (!card || card.dataset.cmdCenterV6 === '1') return;
    card.dataset.cmdCenterV6 = '1';
    card.classList.add('krd-cmd-card-shell');

    const isPro = (window.__krdAdminTier || 'pro') === 'pro';
    card.innerHTML =
      '<div class="krd-cmd-head">' +
        '<div>' +
          '<div style="font-weight:900;font-size:16px;background:linear-gradient(90deg,#fff,#7dd3fc,#fde047);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">✦ KRD AI Yönetici Komuta Merkezi</div>' +
          '<div style="font-size:11.5px;color:#94a3b8;margin-top:2px;">Canlı Lig Telemetrisi • Komiser Karar Motoru • Tek Tıkla Gönderi Stüdyosu</div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
          '<div class="krd-tier-pill-group">' +
            '<button type="button" id="krdAdmBtnLite" class="krd-tier-btn' + (!isPro ? ' active-lite' : '') + '" data-krd-act="adm-lite">⚡ KRD AI Lite</button>' +
            '<button type="button" id="krdAdmBtnPro" class="krd-tier-btn' + (isPro ? ' active-pro' : '') + '" data-krd-act="adm-pro">💎 KRD AI Pro</button>' +
          '</div>' +
          '<button type="button" class="krd-act-btn" id="krdAdmClearBtn">🧹 Geçmişi Temizle</button>' +
        '</div>' +
      '</div>' +
      '<div id="krdCmdKpiGrid" class="krd-cmd-kpi-grid">' +
        '<div class="krd-cmd-kpi"><div class="krd-cmd-kpi-lbl">Telemetri</div><div class="krd-cmd-kpi-val">Yükleniyor...</div></div>' +
      '</div>' +
      '<div class="krd-cmd-chips">' +
        '<button type="button" class="krd-cmd-chip danger" id="krdCmdBtnKick">🚨 Ligden kimi atayım?</button>' +
        '<button type="button" class="krd-cmd-chip gold" id="krdCmdBtnBulletin">📢 Disiplin Bülteni (0 Token)</button>' +
        '<button type="button" class="krd-cmd-chip" data-krd-act="adm-chart">📊 Puan Grafiği (0 Token)</button>' +
        '<button type="button" class="krd-cmd-chip" id="krdCmdBtnActChart">📈 Gerçek Maç Grafiği (0 Token)</button>' +
        '<button type="button" class="krd-cmd-chip" id="krdCmdBtnTech">🛠️ Teknik Mimari & ŞL</button>' +
      '</div>' +
      '<div id="krdAdminChartSlot" style="display:none;margin-bottom:10px;background:#030712;border:1px solid #1e293b;border-radius:12px;padding:10px;"></div>' +
      '<div id="krdAdminChatStream"></div>' +
      '<div class="krd-cmd-input-row">' +
        '<input type="text" id="krdAdminAdvisorInp" placeholder="Komiser AI ile sohbet et (Örn: Ligden kimi atayım? veya Haftalık özet yaz)..." />' +
        '<button type="button" id="krdAdminAdvisorBtn">Gönder ➤</button>' +
      '</div>';

    document.getElementById('krdAdminAdvisorInp').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); window.krdAskAdminAdvisor(); }
    });

    renderAdminCommandChat();
    window.krdRefreshAdminTelemetry();
  }

  window.krdOnAppMutation(mountAdminCommandCenter);
})();



;(function () {
  if (window.__krdAdminOnlySuiteV6) return;
  window.__krdAdminOnlySuiteV6 = true;

  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const estTok = txt => Math.max(1, Math.ceil(String(txt || '').trim().length / 3.6));

  function getTokStats() {
    try { return JSON.parse(localStorage.getItem('krd_tok_stats_v1') || '{"session":0,"total":0,"reqs":0}'); }
    catch (_) { return { session: 0, total: 0, reqs: 0 }; }
  }
  function addTokUsage(qTxt, aTxt) {
    const u = estTok(qTxt) + estTok(aTxt);
    const st = getTokStats();
    st.session = (Number(st.session) || 0) + u;
    st.total = (Number(st.total) || 0) + u;
    st.reqs = (Number(st.reqs) || 0) + 1;
    try { localStorage.setItem('krd_tok_stats_v1', JSON.stringify(st)); } catch (_) {}
    updateAdminTokenBadge();
  }
  window.krdAddTokUsage = addTokUsage;
  function updateAdminTokenBadge() {
    const st = getTokStats();
    const b = document.getElementById('krdAdmTokBadge');
    if (b) b.textContent = '📊 Token: ' + st.session.toLocaleString('tr-TR') + ' oturum / ' + st.total.toLocaleString('tr-TR') + ' toplam (' + st.reqs + ' istek)';
  }

  // --- A. CANLI KOMISER DUYURU BANDI ---
  const cleanAnn = raw => {
    let s = String(raw || '')
      .replace(/✦\s*(💎\s*KRD AI Pro|⚡\s*KRD AI Lite)\s*•\s*Yönetici Raporu/gi, '')
      .replace(/Gemini|Google/gi, 'KRD AI')
      .replace(/🖼️ Gönderi Resmi İndir \(PNG\)|🖼️ Gönderi Resmi İndir|📋 Metni Kopyala|📋 Kopyala|📢 Duyuru Bandına As/g, '')
      .replace(/[*#_`]/g, '')
      .trim();

    // Eger rapor icinde "Karar Önerim:" satirlari varsa dogrudan onlari derle
    const kararlar = [];
    const rx = /Karar Önerim:\s*([^\n]+)/gi;
    let m;
    while ((m = rx.exec(s)) !== null) {
      if (m[1]) kararlar.push(m[1].trim());
    }
    let t = kararlar.length ? ('KOMİSER KARARI: ' + kararlar.join(' | ')) : s;
    t = t
      .replace(/^(Emredersiniz[^.!?\n]*[.!?]\s*|Sayın\s+(Admin|Komiser|Yönetici)[^.!?\n]*[,.:!?]\s*)/i, '')
      .replace(/\s*(Buyurun,\s*hangi\s+takım[^?]*\?|Yönetici\s+olarak\s+başka[^?]*\?|Başka\s+yardımcı[^?]*\?)\s*$/i, '')
      .replace(/\s+/g, ' ')
      .trim();
    return t.length > 260 ? t.slice(0, 257).replace(/\s+\S*$/, '') + '...' : t;
  };

  window.krdPublishLiveTicker = async function (rawText, btn) {
    const pure = cleanAnn(rawText);
    if (!pure) return;
    const orig = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '⏳...'; }
    try {
      const r = await fetch('/api/ticker', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'x-kl': '1' }, body: JSON.stringify({ text: pure }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.ok !== false) {
        const inp = document.getElementById('krdAdminTickerInp');
        if (inp) inp.value = pure;
        window.krdLoadPublicLiveTicker(true);
        if (btn) { btn.textContent = '✅ Yayında'; setTimeout(() => { btn.disabled = false; btn.textContent = orig || '🚀 Yayınla'; }, 1400); }
      } else { alert('Yayınlanamadı: ' + (d.error || r.status)); if (btn) { btn.disabled = false; btn.textContent = orig || '🚀 Yayınla'; } }
    } catch (_) { if (btn) { btn.disabled = false; btn.textContent = orig || '🚀 Yayınla'; } }
  };

  window.krdClearLiveTicker = async function (btn) {
    if (btn) { btn.disabled = true; btn.textContent = '⏳...'; }
    try {
      await fetch('/api/ticker', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'x-kl': '1' }, body: JSON.stringify({ text: '' }) });
      const inp = document.getElementById('krdAdminTickerInp');
      if (inp) inp.value = '';
      window.krdLoadPublicLiveTicker(true);
    } catch (_) {}
    if (btn) { btn.disabled = false; btn.textContent = '🗑️ Kaldır'; }
  };

  window.krdLoadPublicLiveTicker = async function (force) {
    try {
      const res = await fetch('/api/ticker?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json());
      const text = (res && typeof res.text === 'string') ? res.text.trim() : '';
      const admInp = document.getElementById('krdAdminTickerInp');
      if (admInp && force) admInp.value = text;
      let bar = document.getElementById('krdGlobalCommissionerTicker');
      if (bar) { bar.style.display = 'none'; bar.innerHTML = ''; }
      return;
    } catch (_) {}
  };

  // --- B. YONETICI EKRANI: ANA MENU AI KAYITLARI & AI AYARLARI (ORTALI MODAL PENCERE) ---
  function getCmdModalSlot() {
    let bd = document.getElementById('krdCmdModalBackdrop');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'krdCmdModalBackdrop';
      bd.innerHTML = '<div id="krdCmdModalBox" role="dialog" aria-modal="true"><div id="krdCmdModalBody"></div></div>';
      bd.addEventListener('click', function (ev) {
        if (ev.target === bd) bd.classList.remove('open');
      });
      document.body.appendChild(bd);
    }
    return { backdrop: bd, body: document.getElementById('krdCmdModalBody') };
  }
  window.krdCloseCmdModal = function () {
    const bd = document.getElementById('krdCmdModalBackdrop');
    if (bd) bd.classList.remove('open');
    const s = document.getElementById('krdAdminAiSettingsDrawer'); if (s) s.style.display = 'none';
    const l = document.getElementById('krdAdminAiLogsDrawer'); if (l) l.style.display = 'none';
  };

  window.__krdCachedAiLogs = [];
  window.krdLoadPublicAiLogsPanel = async function () {
    const m = getCmdModalSlot();
    if (!m.body) return;
    m.backdrop.classList.add('open');
    m.body.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
        '<span style="font-weight:900;color:#6ee7b7;font-size:13.5px;">📜 Ana Menü AI Kayıtları</span>' +
        '<button type="button" class="krd-act-btn" onclick="window.krdCloseCmdModal()">✕ Kapat</button>' +
      '</div>' +
      '<div style="color:#93c5fd;font-size:12.5px;padding:14px 6px;text-align:center;">⏳ Ana menü KRD AI yazışma kayıtları yükleniyor...</div>';
    try {
      const r = await fetch('/api/ai-logs?t=' + Date.now(), { credentials: 'include', cache: 'no-store' });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) {
        m.body.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
            '<span style="font-weight:900;color:#fca5a5;font-size:13.5px;">⚠️ Kayıtlar Alınamadı</span>' +
            '<button type="button" class="krd-act-btn" onclick="window.krdCloseCmdModal()">✕ Kapat</button>' +
          '</div>' +
          '<div style="color:#fca5a5;font-size:12.5px;padding:10px;background:rgba(127,29,29,.28);border:1px solid rgba(248,113,113,.4);border-radius:10px;">' + esc((d && d.error) || ('HTTP ' + r.status + ' — Yönetici girişi yapın')) + '</div>';
        return;
      }
      window.__krdCachedAiLogs = Array.isArray(d.logs) ? d.logs : [];
      renderAdminLogsDrawer();
    } catch (e) {
      m.body.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
          '<span style="font-weight:900;color:#fca5a5;font-size:13.5px;">⚠️ Bağlantı Hatası</span>' +
          '<button type="button" class="krd-act-btn" onclick="window.krdCloseCmdModal()">✕ Kapat</button>' +
        '</div>' +
        '<div style="color:#fca5a5;font-size:12.5px;padding:10px;">' + esc(e.message) + '</div>';
    }
  };

  function renderAdminLogsDrawer() {
    const m = getCmdModalSlot();
    const slot = m.body;
    if (!slot) return;
    const allLogs = window.__krdCachedAiLogs || [];
    const qFilter = String(window.__krdAiLogsFilter || '').trim().toLocaleLowerCase('tr-TR');
    const logs = qFilter
      ? allLogs.filter(x => (String(x.question || '') + ' ' + String(x.answer || '') + ' ' + String(x.ip || '')).toLocaleLowerCase('tr-TR').includes(qFilter))
      : allLogs;
    const totalLogTokens = allLogs.reduce((acc, x) => acc + estTok(x.question) + estTok(x.answer), 0);
    let html = '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid rgba(52,211,153,.3);">' +
      '<div><span style="font-weight:900;color:#6ee7b7;font-size:13.5px;">📜 Ana Menü AI Kayıtları (' + logs.length + '/' + allLogs.length + ')</span> <span style="font-size:10.5px;color:#fde047;background:rgba(250,204,21,.12);padding:2px 7px;border-radius:999px;margin-left:4px;">⚡ ~' + totalLogTokens.toLocaleString('tr-TR') + ' Token</span></div>' +
      '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
        '<button type="button" class="krd-act-btn gold" onclick="window.krdToggleAdminNewLogForm()">➕ Ekle</button>' +
        '<button type="button" class="krd-act-btn" onclick="window.krdLoadPublicAiLogsPanel()">🔄 Yenile</button>' +
        (allLogs.length ? '<button type="button" class="krd-act-btn" style="color:#fca5a5;border-color:rgba(248,113,113,.45);" onclick="window.krdDeletePublicAiLog(\'ALL\')">🗑️ Tümünü Sil</button>' : '') +
        '<button type="button" class="krd-act-btn" onclick="window.krdCloseCmdModal()">✕ Kapat</button>' +
      '</div></div>' +
      '<input type="text" id="krdAdmLogSearchInp" value="' + esc(window.__krdAiLogsFilter || '') + '" placeholder="🔎 Kayıtlarda ara (soru, yanıt, takım)..." style="width:100%;box-sizing:border-box;background:#020617;color:#fff;border:1px solid rgba(52,211,153,.36);border-radius:9px;padding:8px 11px;font-size:12.5px;margin-bottom:8px;" />' +
      '<div id="krdAdmLogMsg" style="display:none;font-size:11.5px;margin-bottom:6px;padding:6px 9px;border-radius:8px;"></div>' +
      '<div id="krdAdmNewLogBox" style="display:none;background:#04091a;border:1px solid rgba(250,204,21,.4);border-radius:10px;padding:9px;margin-bottom:8px;">' +
        '<div style="display:flex;flex-direction:column;gap:6px;">' +
          '<input type="text" id="krdAdmNewLogQ" placeholder="Soru metni..." style="background:#020617;color:#fff;border:1px solid #334155;border-radius:8px;padding:7px 9px;font-size:12px;" />' +
          '<textarea id="krdAdmNewLogA" rows="2" placeholder="AI yanıt metni..." style="background:#020617;color:#fff;border:1px solid #334155;border-radius:8px;padding:7px 9px;font-size:12px;"></textarea>' +
          '<div style="display:flex;gap:6px;"><button type="button" class="krd-act-btn gold" onclick="window.krdCreateAdminAiLog()">💾 Kaydet</button><button type="button" class="krd-act-btn" onclick="document.getElementById(\'krdAdmNewLogBox\').style.display=\'none\'">İptal</button></div>' +
        '</div>' +
      '</div>';

    if (!logs.length) {
      slot.innerHTML = html + '<div style="color:#94a3b8;font-size:12.5px;padding:14px;text-align:center;">' + (qFilter ? 'Aramayla eşleşen kayıt yok.' : 'Henüz ana menüdeki KRD AI sohbetine yazılmış kayıt yok.') + '</div>';
    } else {
      html += '<div style="display:flex;flex-direction:column;gap:8px;max-height:55vh;overflow-y:auto;">';
      logs.forEach(item => {
        const dt = item.ts ? new Date(item.ts).toLocaleString('tr-TR') : '';
        const rowTok = estTok(item.question) + estTok(item.answer);
        const srcTag = item.source === 'db' ? 'DB' : 'MANUEL';
        html += '<div style="background:#060c1f;border:1px solid rgba(52,211,153,.28);border-radius:10px;padding:9px 11px;font-size:12px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;color:#94a3b8;font-size:10.5px;flex-wrap:wrap;"><span>👤 <b>' + esc(item.ip || 'Misafir') + '</b> • ' + esc(dt) + (item.edited ? ' • <em style="color:#fde047;">(Düzenlendi)</em>' : '') + '</span><span style="background:#0f172a;padding:2px 7px;border-radius:6px;color:#6ee7b7;font-weight:800;">' + srcTag + ' • ' + esc((item.tier || 'lite').toUpperCase()) + ' • ' + rowTok + ' tok</span></div>' +
          '<div style="color:#fde047;font-weight:800;margin-bottom:4px;">❓ Soru: <span style="color:#fff;font-weight:600;">' + esc(item.question) + '</span></div>' +
          '<div style="color:#cbd5e1;white-space:pre-wrap;line-height:1.45;background:rgba(15,23,42,.75);padding:7px 9px;border-radius:8px;">🤖 ' + esc(item.answer || '') + '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px;"><button type="button" class="krd-act-btn gold" onclick="window.krdOpenEditPublicAiLog(\'' + esc(item.id) + '\')">✏️ Düzenle</button><button type="button" class="krd-act-btn" style="color:#fca5a5;border-color:rgba(248,113,113,.45);" onclick="window.krdDeletePublicAiLog(\'' + esc(item.id) + '\')">🗑️ Sil</button></div>' +
          '<div id="krdLogEditBox_' + esc(item.id) + '" style="display:none;margin-top:8px;padding-top:8px;border-top:1px dashed rgba(148,163,184,.3);"></div></div>';
      });
      slot.innerHTML = html + '</div>';
    }
    const sInp = document.getElementById('krdAdmLogSearchInp');
    if (sInp) {
      sInp.oninput = function () {
        window.__krdAiLogsFilter = sInp.value || '';
        renderAdminLogsDrawer();
        const nf = document.getElementById('krdAdmLogSearchInp');
        if (nf) { nf.focus(); try { nf.setSelectionRange(nf.value.length, nf.value.length); } catch (_) {} }
      };
    }
  }

  function showLogStatus(msg, isOk) {
    const el = document.getElementById('krdAdmLogMsg');
    if (!el) return;
    el.style.display = 'block';
    el.style.background = isOk ? 'rgba(20,83,45,.45)' : 'rgba(127,29,29,.45)';
    el.style.color = isOk ? '#86efac' : '#fca5a5';
    el.textContent = msg;
  }

  window.krdToggleAdminNewLogForm = () => { const b = document.getElementById('krdAdmNewLogBox'); if (b) b.style.display = b.style.display === 'none' ? 'block' : 'none'; };
  window.krdCreateAdminAiLog = async () => {
    const qEl = document.getElementById('krdAdmNewLogQ');
    const aEl = document.getElementById('krdAdmNewLogA');
    const q = (qEl && qEl.value) ? qEl.value.trim() : '';
    const a = (aEl && aEl.value) ? aEl.value.trim() : '';
    if (!q) { showLogStatus('⚠️ Lütfen soru veya başlık metni yazın.', false); return; }
    try {
      const r = await fetch('/api/ai-logs', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'x-kl': '1' }, body: JSON.stringify({ question: q, answer: a, tier: 'admin' }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || d.ok === false) { showLogStatus('⚠️ Eklenemedi: ' + (d.error || r.status), false); return; }
      if (qEl) qEl.value = '';
      if (aEl) aEl.value = '';
      await window.krdLoadPublicAiLogsPanel();
      showLogStatus('✅ Yeni kayıt eklendi.', true);
    } catch (e) { showLogStatus('⚠️ Hata: ' + e.message, false); }
  };
  window.krdOpenEditPublicAiLog = function (id) {
    const item = (window.__krdCachedAiLogs || []).find(x => String(x.id) === String(id));
    const box = document.getElementById('krdLogEditBox_' + id);
    if (!item || !box) return;
    if (box.style.display === 'block') { box.style.display = 'none'; return; }
    box.style.display = 'block';
    box.innerHTML = '<div style="display:flex;flex-direction:column;gap:6px;"><textarea id="krdEditQInp_' + esc(id) + '" rows="2" style="width:100%;box-sizing:border-box;background:#020617;color:#fff;border:1px solid #38bdf8;border-radius:8px;padding:6px 8px;font-size:12px;">' + esc(item.question) + '</textarea><textarea id="krdEditAInp_' + esc(id) + '" rows="3" style="width:100%;box-sizing:border-box;background:#020617;color:#fff;border:1px solid #38bdf8;border-radius:8px;padding:6px 8px;font-size:12px;">' + esc(item.answer || '') + '</textarea><div style="display:flex;gap:6px;"><button type="button" class="krd-act-btn gold" onclick="window.krdSaveEditPublicAiLog(\'' + esc(id) + '\')">💾 Kaydet</button><button type="button" class="krd-act-btn" onclick="document.getElementById(\'krdLogEditBox_' + esc(id) + '\').style.display=\'none\'">İptal</button></div></div>';
  };
  window.krdSaveEditPublicAiLog = async function (id) {
    const qEl = document.getElementById('krdEditQInp_' + id), aEl = document.getElementById('krdEditAInp_' + id);
    if (!qEl || !aEl) return;
    try {
      const r = await fetch('/api/ai-logs', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'x-kl': '1' }, body: JSON.stringify({ action: 'edit', id, question: qEl.value, answer: aEl.value }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) { showLogStatus('⚠️ Güncellenemedi: ' + (d.error || r.status), false); return; }
      await window.krdLoadPublicAiLogsPanel();
      showLogStatus('✅ Kayıt güncellendi.', true);
    } catch (e) { showLogStatus('⚠️ Hata: ' + e.message, false); }
  };
  window.krdDeletePublicAiLog = async function (id) {
    if (id === 'ALL' && !confirm('Tüm AI kayıtları silinsin mi?')) return;
    try {
      const r = await fetch('/api/ai-logs', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'x-kl': '1' }, body: JSON.stringify({ action: 'delete', id }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) { showLogStatus('⚠️ Silinemedi: ' + (d.error || r.status), false); return; }
      await window.krdLoadPublicAiLogsPanel();
      showLogStatus('✅ Kayıt silindi.', true);
    } catch (e) { showLogStatus('⚠️ Hata: ' + e.message, false); }
  };

  // --- B2. YONETICI EKRANI: KRD AI AYARLARI (ORTALI MODAL PENCERE) ---
  window.krdLoadCmdAiSettingsDrawer = async function () {
    const m = getCmdModalSlot();
    const slot = m.body;
    if (!slot) return;
    m.backdrop.classList.add('open');
    slot.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
        '<span style="font-weight:900;color:#6ee7b7;font-size:13.5px;">⚙️ KRD AI Ayarları & Üslup Kontrolü</span>' +
        '<button type="button" class="krd-act-btn" onclick="window.krdCloseCmdModal()">✕ Kapat</button>' +
      '</div>' +
      '<div style="color:#93c5fd;font-size:12.5px;padding:14px 6px;text-align:center;">⏳ AI ayarları yükleniyor...</div>';
    try {
      const r = await fetch('/api/admin/krd-ai-control?t=' + Date.now(), { credentials: 'include', cache: 'no-store' });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) {
        slot.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
            '<span style="font-weight:900;color:#fca5a5;font-size:13.5px;">⚠️ AI Ayarları Alınamadı</span>' +
            '<button type="button" class="krd-act-btn" onclick="window.krdCloseCmdModal()">✕ Kapat</button>' +
          '</div>' +
          '<div style="color:#fca5a5;font-size:12.5px;padding:10px;background:rgba(127,29,29,.28);border:1px solid rgba(248,113,113,.4);border-radius:10px;">' + esc((d && d.error) || ('HTTP ' + r.status + ' — Yönetici girişi yapın')) + '</div>';
        return;
      }
      slot.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid rgba(52,211,153,.3);">' +
          '<span style="font-weight:900;color:#6ee7b7;font-size:13.5px;">⚙️ KRD AI Ayarları & Üslup Kontrolü</span>' +
          '<div style="display:flex;gap:5px;align-items:center;">' +
            '<span style="font-size:10.5px;padding:2px 8px;border-radius:999px;background:' + (d.hasKey ? 'rgba(20,83,45,.5)' : 'rgba(127,29,29,.5)') + ';color:' + (d.hasKey ? '#86efac' : '#fca5a5') + ';">' + (d.hasKey ? '🔑 Anahtar Aktif' : '🔑 Anahtar Eksik') + '</span>' +
            '<button type="button" class="krd-act-btn" onclick="window.krdCloseCmdModal()">✕ Kapat</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:7px;margin-bottom:10px;font-size:12.5px;">' +
          '<label style="display:flex;align-items:center;gap:7px;background:#04091a;border:1px solid #1e293b;border-radius:9px;padding:8px 10px;cursor:pointer;"><input type="checkbox" id="krdCmdSetEnabled" ' + (d.enabled ? 'checked' : '') + ' /><span>🟢 AI Sistemi Açık</span></label>' +
          '<label style="display:flex;align-items:center;gap:7px;background:#04091a;border:1px solid #1e293b;border-radius:9px;padding:8px 10px;cursor:pointer;"><input type="checkbox" id="krdCmdSetHideFab" ' + (d.hideChatFab ? 'checked' : '') + ' /><span>🙈 Sohbet Balonunu Gizle</span></label>' +
          '<label style="display:flex;align-items:center;gap:7px;background:#04091a;border:1px solid #1e293b;border-radius:9px;padding:8px 10px;cursor:pointer;"><input type="checkbox" id="krdCmdSetMatchBtn" ' + (d.allowMatchAnalysis !== false ? 'checked' : '') + ' /><span>🔮 Maç Önü AI Analiz</span></label>' +
          '<label style="display:flex;align-items:center;gap:7px;background:#04091a;border:1px solid #1e293b;border-radius:9px;padding:8px 10px;cursor:pointer;"><input type="checkbox" id="krdCmdSetAdmOnly" ' + (d.adminOnly ? 'checked' : '') + ' /><span>🔐 Sadece Yönetici Modu</span></label>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;margin-bottom:10px;font-size:12.5px;">' +
          '<label style="display:flex;flex-direction:column;gap:4px;color:#cbd5e1;"><span>⏱️ Dakikalık Soru Limiti</span><input type="number" id="krdCmdSetRate" min="1" max="60" value="' + Number(d.rateLimitPerMin || 6) + '" style="background:#020617;color:#fff;border:1px solid #334155;border-radius:8px;padding:7px 9px;font-weight:800;" /></label>' +
          '<label style="display:flex;flex-direction:column;gap:4px;color:#cbd5e1;"><span>🎙️ Yorumcu Üslubu</span><select id="krdCmdSetStyle" style="background:#020617;color:#fff;border:1px solid #334155;border-radius:8px;padding:7px 9px;font-weight:700;">' +
            '<option value="analist" ' + ((d.personaStyle || 'analist') === 'analist' ? 'selected' : '') + '>📊 Resmi Spor Analisti</option>' +
            '<option value="spiker" ' + (d.personaStyle === 'spiker' ? 'selected' : '') + '>🔥 Esprili Spor Spikeri</option>' +
            '<option value="kisa" ' + (d.personaStyle === 'kisa' ? 'selected' : '') + '>⚡ Kısa & İstatistik Odaklı</option>' +
          '</select></label>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:7px;margin-bottom:10px;font-size:12.5px;">' +
          '<label style="color:#93c5fd;font-weight:700;">📋 Herkese Görünür AI Kuralları</label>' +
          '<textarea id="krdCmdSetRules" rows="2" maxlength="1200" style="width:100%;box-sizing:border-box;background:#020617;color:#fff;border:1px solid #334155;border-radius:8px;padding:7px 9px;">' + esc(d.publicRules || '') + '</textarea>' +
          '<label style="color:#c4b5fd;font-weight:700;">🧠 Arka Plan Özel Talimatı (Gizli)</label>' +
          '<input type="text" id="krdCmdSetNote" maxlength="500" value="' + esc(d.customNote || '') + '" placeholder="Örn: Averaj farkını ve disiplin kurallarını vurgula..." style="width:100%;box-sizing:border-box;background:#020617;color:#fff;border:1px solid #334155;border-radius:8px;padding:7px 9px;" />' +
        '</div>' +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
          '<button type="button" class="krd-act-btn gold" onclick="window.krdSaveCmdAiSettingsDrawer(false)">💾 Ayarları Kaydet</button>' +
          '<button type="button" class="krd-act-btn" onclick="window.krdSaveCmdAiSettingsDrawer(true)">🧹 Önbelleği Sıfırla</button>' +
          '<span id="krdCmdSetFeedback" style="font-size:12px;color:#cbd5e1;"></span>' +
        '</div>';
    } catch (e) {
      slot.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
          '<span style="font-weight:900;color:#fca5a5;font-size:13.5px;">⚠️ Bağlantı Hatası</span>' +
          '<button type="button" class="krd-act-btn" onclick="window.krdCloseCmdModal()">✕ Kapat</button>' +
        '</div>' +
        '<div style="color:#fca5a5;font-size:12.5px;padding:10px;">' + esc(e.message) + '</div>';
    }
  };
  window.krdSaveCmdAiSettingsDrawer = async function (clearOnly) {
    const fb = document.getElementById('krdCmdSetFeedback');
    if (fb) { fb.style.color = '#93c5fd'; fb.textContent = '⏳ Kaydediliyor...'; }
    const payload = clearOnly ? { clearCache: true } : {
      enabled: Boolean((document.getElementById('krdCmdSetEnabled') || {}).checked),
      hideChatFab: Boolean((document.getElementById('krdCmdSetHideFab') || {}).checked),
      allowMatchAnalysis: Boolean((document.getElementById('krdCmdSetMatchBtn') || {}).checked),
      adminOnly: Boolean((document.getElementById('krdCmdSetAdmOnly') || {}).checked),
      rateLimitPerMin: Number((document.getElementById('krdCmdSetRate') || {}).value || 6),
      personaStyle: String((document.getElementById('krdCmdSetStyle') || {}).value || 'analist'),
      publicRules: String((document.getElementById('krdCmdSetRules') || {}).value || ''),
      customNote: String((document.getElementById('krdCmdSetNote') || {}).value || '')
    };
    try {
      const r = await fetch('/api/admin/krd-ai-control', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'x-kl': '1' }, body: JSON.stringify(payload) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) { if (fb) { fb.style.color = '#fca5a5'; fb.textContent = '⚠️ ' + (d.error || r.status); } return; }
      if (fb) { fb.style.color = '#86efac'; fb.textContent = clearOnly ? '✅ Önbellek sıfırlandı!' : '✅ Ayarlar kaydedildi!'; }
    } catch (e) {
      if (fb) { fb.style.color = '#fca5a5'; fb.textContent = '⚠️ ' + e.message; }
    }
  };

  // --- C. YONETICI ONAYLI ISLEM YETKISI ---
  window.krdExecuteApprovedAction = async function (payloadJson, btnEl) {
    let act; try { act = JSON.parse(decodeURIComponent(payloadJson)); } catch (_) { return; }
    if (!act) return;
    btnEl.disabled = true; btnEl.textContent = '⏳ Uygulanıyor...';
    try {
      const leagueData = await fetch('/api/league?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json());
      const teams = (leagueData && leagueData.teams) || [], matches = (leagueData && leagueData.matches) || [];
      if (act.type === 'score') {
        const hTeam = teams.find(t => t.name.toLowerCase().includes(act.home.toLowerCase()));
        const aTeam = teams.find(t => t.name.toLowerCase().includes(act.away.toLowerCase()));
        if (!hTeam || !aTeam) throw new Error('Takımlar bulunamadı');
        const m = matches.find(x => (x.home_id === hTeam.id && x.away_id === aTeam.id) || (x.home_id === aTeam.id && x.away_id === hTeam.id));
        if (!m) throw new Error('Fikstürde maç bulunamadı');
        const sw = m.home_id === aTeam.id;
        const res = await fetch('/api/admin/matches/' + m.id, { method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json', 'x-kl': '1' }, body: JSON.stringify({ week: m.week, home_id: m.home_id, away_id: m.away_id, hs: sw ? act.aws : act.hs, aws: sw ? act.hs : act.aws, played: true, note: 'KRD AI Komiser Onaylı' }) });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        btnEl.textContent = '✅ Skor İşlendi (' + act.hs + '-' + act.aws + ')'; btnEl.style.background = '#15803d';
      } else if (act.type === 'delete_team') {
        const target = teams.find(t => t.name.toLowerCase().includes(act.team.toLowerCase()));
        if (!target) throw new Error('Takım bulunamadı');
        const res = await fetch('/api/admin/teams/' + target.id, { method: 'DELETE', credentials: 'include' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        btnEl.textContent = '✅ Takım Silindi (' + target.name + ')'; btnEl.style.background = '#15803d';
      }
    } catch (e) { alert('İşlem başarısız: ' + e.message); btnEl.disabled = false; btnEl.textContent = '✅ Tekrar Dene'; }
  };

  function checkActionCard(promptText) {
    const p = String(promptText || '').trim();
    let act = null;
    const scoreM = p.match(/([a-zA-ZçğıöşüÇĞİÖŞÜ0-9_.\s]{2,25})\s*[-–vs]+\s*([a-zA-ZçğıöşüÇĞİÖŞÜ0-9_.\s]{2,25})\s+(?:maçını\s+)?(\d{1,2})\s*[-:]\s*(\d{1,2})\s*(?:gir|yaz|kaydet|işle|yap)/i);
    if (scoreM) act = { type: 'score', home: scoreM[1].trim(), away: scoreM[2].trim(), hs: parseInt(scoreM[3], 10), aws: parseInt(scoreM[4], 10), label: '⚽ Onayla ve Skoru İşle: ' + scoreM[1].trim() + ' ' + scoreM[3] + ' - ' + scoreM[4] + ' ' + scoreM[2].trim() };
    const delM = p.match(/([a-zA-ZçğıöşüÇĞİÖŞÜ0-9_.\s]{2,25})\s+(?:takımını\s+|kulübünü\s+)?(?:ligden\s+)?(?:sil|çıkar|ihraç et)/i);
    if (!act && delM) act = { type: 'delete_team', team: delM[1].trim(), label: '🗑️ Onayla ve Takımı Ligden Sil: ' + delM[1].trim() };
    if (!act) return;
    const strm = document.getElementById('krdAdminChatStream');
    if (!strm) return;
    const card = document.createElement('div');
    card.style.cssText = 'background:rgba(20,83,45,.38);border:1px solid #22c55e;border-radius:12px;padding:10px 12px;margin:6px 0;color:#dcfce7;font-size:12.5px;';
    card.innerHTML = '<div>⚡ <b>Komiser Onaylı İşlem Hazır:</b> Veritabanı güvenliği için onayınız bekleniyor.</div><div class="krd-msg-actions"><button type="button" class="krd-act-btn" style="background:#16a34a;color:#fff;border-color:#4ade80;" onclick="window.krdExecuteApprovedAction(\'' + encodeURIComponent(JSON.stringify(act)) + '\', this)">' + esc(act.label) + '</button></div>';
    strm.appendChild(card); strm.scrollTop = strm.scrollHeight;
  }

  // --- D. SADECE YONETICI EKRANI KONTROL KARTI & ARKA PLAN TOKEN SAYACI ---
  let lastLoggedSig = '';
  function tickSuite() {
    // Ana menudeki eski serit varsa temizle
    const oldStrip = document.getElementById('krdPubCompactControlStrip');
    if (oldStrip) oldStrip.remove();

    if (document.body && document.body.innerText.includes('Aktif Oturum: Yönetici')) {
      document.querySelectorAll('form, .card, .panel, div').forEach(el => {
        if (el.children && el.children.length <= 12 && el.innerText && el.innerText.includes('Yönetici Girişi') && el.innerText.includes('Kontrol Merkezine Giriş Yap') && !el.innerText.includes('Aktif Oturum: Yönetici')) el.style.display = 'none';
      });
    }

    // Yonetici Komuta Merkezi - Sik Glassmorphism Kontrol Karti
    const kpiGrid = document.getElementById('krdCmdKpiGrid');
    if (kpiGrid && !document.getElementById('krdAdminGlassControlBox')) {
      const box = document.createElement('div');
      box.id = 'krdAdminGlassControlBox';
      box.style.cssText = 'position:relative;z-index:20;pointer-events:auto;background:linear-gradient(145deg,rgba(11,19,43,.94),rgba(15,23,42,.97));border:1px solid rgba(56,189,248,.35);border-radius:14px;padding:10px 12px;margin-bottom:12px;box-shadow:0 8px 24px rgba(2,6,23,.45);display:flex;flex-direction:column;gap:8px;';
      box.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
          '<span id="krdAdmTokBadge" style="font-size:11px;font-weight:800;color:#7dd3fc;background:rgba(14,165,233,.14);border:1px solid rgba(56,189,248,.3);padding:3px 9px;border-radius:999px;">📊 Token: 0 oturum / 0 toplam</span>' +
          '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
            '<button type="button" id="krdAdminOpenSettingsBtn" class="krd-act-btn gold" style="pointer-events:auto;touch-action:manipulation;background:linear-gradient(135deg,#4c1d95,#6d28d9);border-color:rgba(196,181,253,.55);color:#fff;">⚙️ AI Ayarları</button>' +
            '<button type="button" id="krdAdminOpenLogsBtn" class="krd-act-btn" style="pointer-events:auto;touch-action:manipulation;background:linear-gradient(135deg,#0f172a,#1e293b);border-color:rgba(56,189,248,.5);color:#7dd3fc;">📜 Ana Menü AI Kayıtları (Ekle / Düzenle / Sil)</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;background:rgba(2,6,23,.65);border:1px solid rgba(250,204,21,.28);border-radius:10px;padding:6px 8px;">' +
          '<span style="font-size:11px;font-weight:900;color:#fde047;white-space:nowrap;">🚨 Duyuru Bandı:</span>' +
          '<input type="text" id="krdAdminTickerInp" placeholder="Ana sayfa üstünde kayacak duyuruyu yaz..." style="flex:1;min-width:160px;background:transparent;color:#fff;border:none;outline:none;font-size:12px;padding:4px 6px;" />' +
          '<button type="button" id="krdAdminTickerPubBtn" class="krd-act-btn gold" style="padding:4px 10px;pointer-events:auto;touch-action:manipulation;">🚀 Yayınla</button>' +
          '<button type="button" id="krdAdminTickerClrBtn" class="krd-act-btn" style="padding:4px 9px;pointer-events:auto;touch-action:manipulation;">🗑️ Kaldır</button>' +
        '</div>' +
        '<div id="krdAdminAiSettingsDrawer" style="display:none;background:rgba(10,12,32,.97);border:1px solid rgba(167,139,250,.45);border-radius:11px;padding:10px;"></div>' +
        '<div id="krdAdminAiLogsDrawer" style="display:none;background:rgba(5,10,26,.96);border:1px solid rgba(56,189,248,.38);border-radius:11px;padding:10px;"></div>';
      kpiGrid.parentNode.insertBefore(box, kpiGrid);
      fetch('/api/ticker?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json()).then(d => { const el = document.getElementById('krdAdminTickerInp'); if (el && d && d.text) el.value = d.text; }).catch(() => {});
      updateAdminTokenBadge();
    }

    const admStream = document.getElementById('krdAdminChatStream');
    if (admStream) {
      admStream.querySelectorAll('.krd-msg-actions').forEach(actRow => {
        if (actRow.querySelector('[data-krd-act="publish-msg"]')) return;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'krd-act-btn'; b.style.cssText = 'border-color:rgba(248,113,113,.5);color:#fca5a5;'; b.setAttribute('data-krd-act', 'publish-msg'); b.textContent = '📢 Duyuru Bandına As';
        b.onclick = function (ev) { if (ev) { ev.preventDefault(); ev.stopPropagation(); } const msgBox = actRow.closest('.krd-ai-msg') || actRow.parentElement; window.krdPublishLiveTicker(msgBox ? msgBox.innerText : '', b); };
        actRow.appendChild(b);
      });
    }

    const admInp = document.getElementById('krdAdminAdvisorInp');
    if (admInp && !admInp.dataset.actHooked) {
      admInp.dataset.actHooked = '1';
      admInp.addEventListener('keydown', e => { if (e.key === 'Enter') checkActionCard(admInp.value); });
      const sendBtn = admInp.parentElement && admInp.parentElement.querySelector('button');
      if (sendBtn) sendBtn.addEventListener('click', () => checkActionCard(admInp.value));
    }

    // Ana menude gorunur buton eklemeden sadece arka planda token sayacini guncelle
    const msgsBox = document.getElementById('krdAiMsgs');
    if (msgsBox && !msgsBox.dataset.tokObserved) {
      msgsBox.dataset.tokObserved = '1';
      new MutationObserver(() => {
        const nodes = Array.from(msgsBox.querySelectorAll('.krd-ai-msg, div')).filter(el => el.parentElement === msgsBox && (el.innerText || '').trim());
        if (nodes.length < 2) return;
        const lastEl = nodes[nodes.length - 1], prevEl = nodes[nodes.length - 2];
        const qTxt = (prevEl.innerText || '').trim();
        const aTxt = (lastEl.innerText || '').replace(/🖼️ Gönderi Resmi İndir|📋 Kopyala|✦ KRD AI • (⚡ Lite|💎 Pro)/g, '').trim();
        if (prevEl.classList.contains('user') && !lastEl.classList.contains('user') && qTxt && aTxt && !aTxt.includes('analiz ediliyor')) {
          const sig = qTxt + '||' + aTxt.slice(0, 60);
          if (sig !== lastLoggedSig) { lastLoggedSig = sig; addTokUsage(qTxt, aTxt); }
        }
      }).observe(msgsBox, { childList: true, subtree: true });
    }
  }

  window.krdOnAppMutation(tickSuite);
  window.krdLoadPublicLiveTicker(false);
  setInterval(() => window.krdLoadPublicLiveTicker(false), 25000);
})();