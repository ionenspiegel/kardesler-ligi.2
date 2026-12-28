/* KRD Ligi — Yönetici Stüdyosu (Sıfır Mavi Tema, SVG Grafikler, Otomatik Bildirim Motoru & AI Analitik) */
(function () {
  'use strict';

  function injectAdminStudioCss() {
    if (document.getElementById('krdAdminStudioCss')) return;
    const st = document.createElement('style');
    st.id = 'krdAdminStudioCss';
    st.textContent = `
      @keyframes krdAdmFadeUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes krdAdmPulse { 0%,100% { opacity: 1; } 50% { opacity: .55; } }
      .krd-live-dot-badge {
        display: inline-flex; align-items: center; gap: 4px;
        padding: 3px 9px; border-radius: 999px; font-size: 10px; font-weight: 900;
        background: rgba(34,224,138,0.14); border: 1px solid rgba(34,224,138,0.42); color: #86efac;
        animation: krdAdmPulse 2.4s infinite;
      }
      .krd-adm-btn-gold {
        background: rgba(245,196,81,0.14) !important; border: 1px solid rgba(245,196,81,0.42) !important;
        color: #fde68a !important; border-radius: 999px !important; font-weight: 800 !important;
      }
      .krd-adm-btn-em {
        background: rgba(34,224,138,0.12) !important; border: 1px solid rgba(34,224,138,0.38) !important;
        color: #86efac !important; border-radius: 999px !important; font-weight: 800 !important;
      }
      .krd-adm-toggle-card {
        display: flex; align-items: center; gap: 10px; cursor: pointer;
        background: #090f0c; border: 1px solid rgba(245,196,81,0.2); border-radius: 12px;
        padding: 12px 14px; font-size: 13px; font-weight: 800; color: #edf4ef;
        transition: border-color .18s ease, transform .18s ease, background .18s ease;
      }
      .krd-adm-toggle-card:hover { border-color: rgba(245,196,81,0.48); background: #0f1813; transform: translateY(-1px); }
      .krd-adm-toggle-card input[type="checkbox"] { width: 17px; height: 17px; accent-color: #22e08a; }
      .krd-adm-chart-panel {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px;
        padding: 14px; border-radius: 14px;
        background: linear-gradient(145deg, rgba(9,15,12,0.94), rgba(15,24,19,0.94));
        border: 1px solid rgba(245,196,81,0.22);
        animation: krdAdmFadeUp .3s ease;
      }
      .krd-adm-auto-box {
        margin-top: 12px; padding: 14px; border-radius: 14px;
        background: linear-gradient(145deg, rgba(11,18,14,0.96), rgba(17,27,21,0.96));
        border: 1px solid rgba(34,224,138,0.28);
        animation: krdAdmFadeUp .3s ease;
      }
      .krd-adm-auto-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(205px, 1fr)); gap: 8px; margin-top: 10px;
      }
      /* Global Admin Zero-Blue Override */
      #adminPanel .card, .krd-notif-hub, #krdAdminAiSeparateView .card, .adm-panel, .adm-card {
        background: linear-gradient(155deg, rgba(12,19,15,0.96), rgba(17,27,21,0.94)) !important;
        border-color: rgba(245,196,81,0.24) !important;
        border-radius: 16px !important;
      }
      .krd-notif-hub { display: grid; gap: 14px; padding: 18px !important; }
      .krd-notif-kpi-box {
        background: linear-gradient(145deg, #0d1611, #14201a) !important;
        border-color: rgba(245,196,81,0.22) !important;
        border-radius: 13px !important;
        transition: transform .18s ease, border-color .18s ease;
      }
      .krd-notif-kpi-box:hover { transform: translateY(-2px); border-color: rgba(245,196,81,0.5) !important; }
      .krd-notif-tpls button {
        background: rgba(16,26,21,0.9) !important; border: 1px solid rgba(245,196,81,0.24) !important;
        color: #e6efe9 !important; border-radius: 999px !important; transition: all .16s ease;
      }
      .krd-notif-tpls button:hover {
        background: rgba(245,196,81,0.16) !important; border-color: #f5c451 !important; color: #fde68a !important;
        transform: translateY(-1px);
      }
      .krd-notif-preview {
        background: linear-gradient(145deg, #0b130f, #131f19) !important;
        border: 1px solid rgba(34,224,138,0.34) !important;
        border-radius: 14px !important; padding: 13px !important;
      }
      .adm-tab.active, .admin-tabs button.active, .tabs button.active {
        background: linear-gradient(135deg, rgba(245,196,81,0.24), rgba(34,224,138,0.16)) !important;
        border-color: rgba(245,196,81,0.55) !important; color: #fde68a !important;
      }
      #adminPanel input, #adminPanel select, #adminPanel textarea,
      .krd-notif-hub input, .krd-notif-hub select, .krd-notif-hub textarea,
      #krdAdminAiSeparateView input, #krdAdminAiSeparateView select, #krdAdminAiSeparateView textarea {
        background: #090f0c !important; color: #f1f6f3 !important;
        border-color: rgba(245,196,81,0.26) !important;
      }
      #adminPanel button.pri, .krd-notif-hub button.pri {
        background: linear-gradient(135deg, #f5c451, #d49c24) !important;
        color: #0b110e !important; border: none !important; font-weight: 900 !important;
      }
    `;
    document.head.appendChild(st);
  }

  function svgDonut(pct, color, label, sub) {
    const r = 34, c = 2 * Math.PI * r;
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    const dash = (clamped / 100) * c;
    return `
      <div style="display:flex;align-items:center;gap:14px;">
        <svg width="84" height="84" viewBox="0 0 84 84" style="flex-shrink:0;">
          <circle cx="42" cy="42" r="${r}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="8"></circle>
          <circle cx="42" cy="42" r="${r}" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round"
            stroke-dasharray="${dash.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 42 42)"
            style="transition:stroke-dasharray .6s cubic-bezier(.22,1,.36,1);"></circle>
          <text x="42" y="46" text-anchor="middle" fill="#f3f7f4" font-size="14" font-weight="900">${clamped}%</text>
        </svg>
        <div>
          <div style="font-size:12.5px;font-weight:900;color:#fde68a;">${label}</div>
          <div style="font-size:11.5px;color:#9eb5a8;margin-top:2px;line-height:1.35;">${sub}</div>
        </div>
      </div>
    `;
  }

  function svgBars(values, color) {
    if (!values.length) return `<div style="font-size:11.5px;color:#8fa598;">Henüz veri yok</div>`;
    const max = Math.max(1, ...values.map(v => v.v));
    const w = 24, gap = 6, h = 62;
    const totalW = values.length * (w + gap);
    const bars = values.map((it, i) => {
      const bh = Math.max(5, Math.round((it.v / max) * (h - 14)));
      const x = i * (w + gap);
      const y = h - bh - 12;
      return `<g>
        <rect x="${x}" y="${y}" width="${w}" height="${bh}" rx="5" fill="${color}" opacity="0.88"></rect>
        <text x="${x + w / 2}" y="${h - 1}" text-anchor="middle" fill="#9eb5a8" font-size="8.5" font-weight="700">${it.l}</text>
      </g>`;
    }).join('');
    return `<svg viewBox="0 0 ${totalW} ${h}" style="width:100%;max-height:74px;overflow:visible;">${bars}</svg>`;
  }

  async function hydrateNotifHub() {
    const hub = document.querySelector('.krd-notif-hub');
    if (!hub || hub.dataset.krdStudioBound === '1') return;
    hub.dataset.krdStudioBound = '1';

    const autoBox = document.createElement('div');
    autoBox.className = 'krd-adm-auto-box';
    autoBox.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <div>
          <b style="font-size:13.5px;color:#22e08a;">⚡ Otomatik Bildirim Motoru</b>
          <div style="font-size:11px;color:#9eb5a8;">Skor girildiğinde ve sıralama değiştiğinde anında bildirim gönder</div>
        </div>
        <div style="display:flex;gap:6px;">
          <button type="button" class="xs krd-adm-btn-gold" id="krdAdmOpenInboxBtn">🔔 Canlı Kutuyu Aç</button>
          <button type="button" class="xs krd-adm-btn-em" id="krdAdmSaveAutoBtn">💾 Kaydet</button>
        </div>
      </div>
      <div class="krd-adm-auto-grid">
        <label class="krd-adm-toggle-card"><input type="checkbox" id="krdAutoMatch" checked> <span>⚽ Maç Sonucu Push'ı</span></label>
        <label class="krd-adm-toggle-card"><input type="checkbox" id="krdAutoLeader" checked> <span>👑 Lider Değişimi</span></label>
        <label class="krd-adm-toggle-card"><input type="checkbox" id="krdAutoTop3" checked> <span>🥉 İlk 3 (Podyum) Girişi</span></label>
        <label class="krd-adm-toggle-card"><input type="checkbox" id="krdAutoDiff" checked> <span>💥 Tarihi Fark (+5 Gol)</span></label>
        <label class="krd-adm-toggle-card"><input type="checkbox" id="krdAutoQuiet"> <span>🌙 Sessiz Saatler (23:30-08:30)</span></label>
      </div>
      <div id="krdAdmAutoMsg" style="font-size:11.5px;color:#86efac;margin-top:8px;"></div>
      <div id="krdAdmPushChartSlot" class="krd-adm-chart-panel" style="margin-top:12px;"></div>
    `;
    const histBlock = hub.querySelector('#admPushHistList')?.parentElement;
    if (histBlock) hub.insertBefore(autoBox, histBlock);
    else hub.appendChild(autoBox);

    autoBox.querySelector('#krdAdmOpenInboxBtn').onclick = () => window.krdOpenNotifCenter && window.krdOpenNotifCenter();

    try {
      const [cfgRes, histRes] = await Promise.all([
        fetch('/api/admin/auto-push-settings?t=' + Date.now(), { cache: 'no-store' }),
        fetch('/api/push/history?t=' + Date.now(), { cache: 'no-store' })
      ]);
      if (cfgRes.ok) {
        const cd = await cfgRes.json();
        const c = cd.cfg || {};
        const set = (id, v) => { const el = document.getElementById(id); if (el) el.checked = !!v; };
        set('krdAutoMatch', c.matchResult !== false);
        set('krdAutoLeader', c.rankChange !== false);
        set('krdAutoTop3', c.top3Change !== false);
        set('krdAutoDiff', c.historicDiff !== false);
        set('krdAutoQuiet', !!c.quietHours);
      }
      if (histRes.ok) {
        const hd = await histRes.json();
        const list = Array.isArray(hd.items) ? hd.items : [];
        let sentSum = 0, totSum = 0;
        list.forEach(x => { sentSum += Number(x.sent || 0); totSum += Number(x.total || 0); });
        const rate = totSum > 0 ? Math.round((sentSum / totSum) * 100) : 100;
        const barData = list.slice(0, 8).reverse().map((x, idx) => ({ v: Number(x.sent || 0), l: '#' + (idx + 1) }));
        const slot = autoBox.querySelector('#krdAdmPushChartSlot');
        if (slot) {
          slot.innerHTML = `
            ${svgDonut(rate, '#22e08a', 'Teslim Başarı Oranı', `${sentSum} / ${totSum || sentSum} başarılı ulaşım`)}
            <div>
              <div style="font-size:12px;font-weight:900;color:#fde68a;margin-bottom:6px;">📈 Son ${barData.length || 0} Bildirim Erişimi</div>
              ${svgBars(barData, '#f5c451')}
            </div>
          `;
        }
      }
    } catch {}

    autoBox.querySelector('#krdAdmSaveAutoBtn').onclick = async () => {
      const msgEl = document.getElementById('krdAdmAutoMsg');
      if (msgEl) msgEl.textContent = '⏳ Kaydediliyor...';
      try {
        const payload = {
          matchResult: !!document.getElementById('krdAutoMatch')?.checked,
          rankChange: !!document.getElementById('krdAutoLeader')?.checked,
          top3Change: !!document.getElementById('krdAutoTop3')?.checked,
          historicDiff: !!document.getElementById('krdAutoDiff')?.checked,
          quietHours: !!document.getElementById('krdAutoQuiet')?.checked
        };
        const r = await fetch('/api/admin/auto-push-settings', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
        });
        if (r.ok && msgEl) msgEl.textContent = '✅ Otomatik bildirim ayarları kaydedildi!';
        else if (msgEl) msgEl.textContent = '⚠️ Kaydedilemedi.';
      } catch (e) {
        if (msgEl) msgEl.textContent = '⚠️ Hata: ' + e.message;
      }
    };
  }

  async function hydrateAiAnalytics() {
    const slot = document.getElementById('krdAdminAiAnalyticsSlot');
    if (!slot || slot.dataset.krdLoaded === '1') return;
    slot.dataset.krdLoaded = '1';
    try {
      const r = await fetch('/api/admin/krd-ai-control?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) { slot.dataset.krdLoaded = ''; return; }
      const d = await r.json();
      const s = d.stats || {};
      const apiCalls = Number(s.apiCalls || 0);
      const cacheHits = Number(s.cacheHits || 0);
      const blocked = Number(s.blocked || 0);
      const total = Math.max(1, apiCalls + cacheHits + blocked);
      const cachePct = Math.round((cacheHits / total) * 100);
      slot.innerHTML = `
        <div class="krd-adm-chart-panel">
          ${svgDonut(cachePct, '#22e08a', 'Önbellek Tasarruf Oranı', `${cacheHits} önbellek / ${apiCalls} canlı API / ${blocked} engel`)}
          <div>
            <div style="font-size:12px;font-weight:900;color:#fde68a;margin-bottom:6px;">📊 KRD AI Trafik Dağılımı</div>
            ${svgBars([{ l: 'API', v: apiCalls }, { l: 'CACHE', v: cacheHits }, { l: 'ENGEL', v: blocked }], '#22e08a')}
          </div>
        </div>
      `;
    } catch {
      slot.dataset.krdLoaded = '';
    }
  }

  function scan() {
    injectAdminStudioCss();
    hydrateNotifHub();
    hydrateAiAnalytics();
  }

  function boot() {
    injectAdminStudioCss();
    scan();
    const mo = new MutationObserver(() => {
      if (document.querySelector('.krd-notif-hub:not([data-krd-studio-bound])') ||
          document.querySelector('#krdAdminAiAnalyticsSlot:not([data-krd-loaded])')) {
        scan();
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
