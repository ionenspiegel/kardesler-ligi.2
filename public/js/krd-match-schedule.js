/* KRD Ligi — Ayarlanabilir Günlük Maç Takvimi & Kurallar */
(function () {
  'use strict';

  const DAY_LABELS = [
    { d: 1, s: 'Pzt' },
    { d: 2, s: 'Sal' },
    { d: 3, s: 'Çar' },
    { d: 4, s: 'Per' },
    { d: 5, s: 'Cum' },
    { d: 6, s: 'Cmt' },
    { d: 0, s: 'Paz' }
  ];

  const DEFAULT_CFG = {
    enabled: true,
    days: [0, 1, 2, 3, 4, 5, 6],
    matchesPerDay: 2,
    slot1Start: '21:00',
    slot1End: '21:45',
    slot2Start: '21:45',
    slot2End: '22:30',
    scoreDeadline: '22:45',
    waitMinutes: 15,
    postponeLimit: 1,
    forfeitScore: '3-0',
    disconnectRule: 'İlk yarıda koparsa kalan süre aynı skorla devam eder; ikinci yarıda koparsa skor korunarak kalan dakika tamamlanır.',
    note: ''
  };

  let cfg = Object.assign({}, DEFAULT_CFG);
  let rulesOpen = false;
  let tickTimer = null;

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function isAdminUser() {
    try {
      if (window.isAdm === true) return true;
      if (window.ME && (window.ME.isAdmin || window.ME.role === 'admin' || window.ME.isPrimary !== undefined)) return true;
      if (document.body.classList.contains('krd-admin-mode')) return true;
      if (/yonetici|krd-kontrol|admin/i.test(String(location.hash || ''))) return true;
    } catch {}
    return false;
  }

  function toMinutes(hhmm) {
    const p = String(hhmm || '00:00').split(':');
    return (Number(p[0]) || 0) * 60 + (Number(p[1]) || 0);
  }

  function formatDiff(mins) {
    const m = Math.max(0, Math.round(mins));
    if (m < 60) return `${m} dk`;
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r ? `${h} sa ${r} dk` : `${h} sa`;
  }

  function getStatusInfo() {
    const now = new Date();
    const dow = now.getDay();
    const days = Array.isArray(cfg.days) ? cfg.days : DEFAULT_CFG.days;
    const isTodayMatch = days.includes(dow);
    if (!isTodayMatch) {
      return { badge: '⏸️ Dinlenme Günü', badgeColor: '#9eb5a8', liveText: 'Bugün maç yok — yarınki programa hazırlan.' };
    }
    const curMin = now.getHours() * 60 + now.getMinutes();
    const s1a = toMinutes(cfg.slot1Start);
    const s1b = toMinutes(cfg.slot1End);
    const s2a = toMinutes(cfg.slot2Start);
    const s2b = toMinutes(cfg.slot2End);
    const dl = toMinutes(cfg.scoreDeadline);

    if (curMin < s1a) {
      return { badge: '🟢 Bugün Maç Günü', badgeColor: '#86efac', liveText: `1. Maça ${formatDiff(s1a - curMin)} kaldı` };
    }
    if (curMin >= s1a && curMin < s1b) {
      return { badge: '🔴 1. Maç Saati', badgeColor: '#f5c451', liveText: `1. maç penceresi açık (${cfg.slot1Start}–${cfg.slot1End})` };
    }
    if (Number(cfg.matchesPerDay) >= 2 && curMin >= s2a && curMin < s2b) {
      return { badge: '🔴 2. Maç Saati', badgeColor: '#f5c451', liveText: `2. maç penceresi açık (${cfg.slot2Start}–${cfg.slot2End})` };
    }
    if (curMin < dl) {
      return { badge: '📝 Skor Girişi', badgeColor: '#fde68a', liveText: `Son skor girişine ${formatDiff(dl - curMin)} kaldı` };
    }
    return { badge: '✅ Gün Tamamlandı', badgeColor: '#86efac', liveText: `Skor girişi ${cfg.scoreDeadline}'de kapandı` };
  }

  function daysSummary() {
    const days = Array.isArray(cfg.days) ? cfg.days : [];
    if (days.length === 7) return 'Her gün';
    return DAY_LABELS.filter(x => days.includes(x.d)).map(x => x.s).join(', ') || 'Seçili gün yok';
  }

  function injectCss() {
    if (document.getElementById('krdMatchSchedCss')) return;
    const st = document.createElement('style');
    st.id = 'krdMatchSchedCss';
    st.textContent = `
      html body #krdMatchSchedCard {
        margin: 10px auto 12px !important;
        max-width: 1120px !important;
        width: calc(100% - 20px) !important;
        box-sizing: border-box !important;
        padding: 12px 14px !important;
        border-radius: 16px !important;
        background: linear-gradient(145deg, rgba(11,17,14,0.96), rgba(18,28,23,0.94)) !important;
        border: 1px solid rgba(245,196,81,0.34) !important;
        box-shadow: 0 10px 26px rgba(0,0,0,0.42) !important;
        color: #f3f7f4 !important;
      }
      .krd-ms-top {
        display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      }
      .krd-ms-title {
        display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap;
        font-size: 13.5px; font-weight: 900; color: #fde68a;
      }
      .krd-ms-badge {
        display: inline-flex; align-items: center; gap: 4px;
        padding: 3px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 800;
        background: rgba(34,224,138,0.12); border: 1px solid rgba(34,224,138,0.35);
      }
      .krd-ms-actions {
        display: inline-flex; align-items: center; gap: 6px;
      }
      html body button.krd-ms-btn {
        padding: 5px 10px !important; min-height: 28px !important; height: auto !important;
        border-radius: 999px !important; font-size: 11px !important; font-weight: 800 !important;
        background: rgba(245,196,81,0.12) !important; border: 1px solid rgba(245,196,81,0.38) !important;
        color: #fde68a !important; cursor: pointer !important; width: auto !important;
      }
      html body button.krd-ms-btn:hover {
        background: rgba(245,196,81,0.22) !important; border-color: #f5c451 !important;
      }
      .krd-ms-slots {
        display: flex; flex-wrap: wrap; gap: 7px; margin-top: 9px; align-items: center;
      }
      .krd-ms-chip {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 5px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 800;
        background: rgba(9,15,12,0.86); border: 1px solid rgba(245,196,81,0.22); color: #d8e6dd;
      }
      .krd-ms-chip b { color: #22e08a; }
      .krd-ms-rules {
        margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(245,196,81,0.16);
        display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 7px;
        font-size: 11.5px; color: #c7d9ce; line-height: 1.4;
      }
      .krd-ms-rule-item {
        padding: 7px 10px; border-radius: 10px;
        background: rgba(9,15,12,0.72); border: 1px solid rgba(245,196,81,0.14);
      }
      html body #krdSchedBackdrop {
        position: fixed !important; inset: 0 !important; z-index: 2147483646 !important;
        background: rgba(3,7,5,0.76) !important; backdrop-filter: blur(6px);
        display: none; align-items: center; justify-content: center; padding: 14px;
      }
      html body #krdSchedModal {
        width: min(96vw, 520px); max-height: 88vh; overflow-y: auto;
        border-radius: 18px; padding: 16px;
        background: linear-gradient(160deg, #0b110e 0%, #121c17 65%, #0a100d 100%) !important;
        border: 1px solid rgba(245,196,81,0.42) !important;
        box-shadow: 0 24px 60px rgba(0,0,0,0.78); color: #f3f7f4;
      }
      .krd-ms-grid {
        display: grid; grid-template-columns: 1fr 1fr; gap: 9px; margin-top: 10px;
      }
      @media (max-width: 520px) { .krd-ms-grid { grid-template-columns: 1fr; } }
      .krd-ms-field label {
        display: block; font-size: 11px; font-weight: 800; color: #fde68a; margin-bottom: 4px;
      }
      html body #krdSchedModal input,
      html body #krdSchedModal textarea,
      html body #krdSchedModal select {
        width: 100% !important; box-sizing: border-box !important;
        padding: 8px 10px !important; border-radius: 10px !important;
        background: #090f0c !important; color: #f3f7f4 !important;
        border: 1px solid rgba(245,196,81,0.28) !important; font-size: 12.5px !important;
      }
      html body button.krd-ms-day {
        padding: 5px 10px !important; min-height: 30px !important; border-radius: 999px !important;
        font-size: 11.5px !important; font-weight: 800 !important; cursor: pointer !important;
        background: rgba(16,26,21,0.9) !important; border: 1px solid rgba(245,196,81,0.24) !important;
        color: #c2d4c9 !important; width: auto !important;
      }
      html body button.krd-ms-day.active {
        background: linear-gradient(135deg, #f5c451, #d49c24) !important;
        color: #0b110e !important; border-color: #f5c451 !important;
      }
    `;
    document.head.appendChild(st);
  }

  function findMountTarget() {
    const app = document.getElementById('app');
    if (app && app.parentNode) return { parent: app.parentNode, before: app };
    const main = document.getElementById('main-content');
    if (main) return { parent: main, before: main.firstChild };
    return { parent: document.body, before: document.body.firstChild };
  }

  function renderCard() {
    injectCss();
    const adm = isAdminUser();
    let card = document.getElementById('krdMatchSchedCard');

    if (!cfg.enabled && !adm) {
      if (card) card.style.display = 'none';
      return;
    }

    if (!card) {
      card = document.createElement('section');
      card.id = 'krdMatchSchedCard';
      const target = findMountTarget();
      target.parent.insertBefore(card, target.before);
    }
    card.style.display = 'block';

    const st = getStatusInfo();
    const rulesHtml = rulesOpen ? `
      <div class="krd-ms-rules">
        <div class="krd-ms-rule-item">📅 <b>Oyun Günleri:</b> ${esc(daysSummary())} (günde ${Number(cfg.matchesPerDay)} maç)</div>
        <div class="krd-ms-rule-item">⏳ <b>Bekleme Süresi:</b> ${Number(cfg.waitMinutes)} dk gelmeyen mazeretsiz sayılır</div>
        <div class="krd-ms-rule-item">⚠️ <b>Hükmen Skor:</b> ${esc(cfg.forfeitScore)}</div>
        <div class="krd-ms-rule-item">🔁 <b>Erteleme Hakkı:</b> Sezonluk ${Number(cfg.postponeLimit)} hak (maçtan en az 1 sa önce bildir)</div>
        <div class="krd-ms-rule-item" style="grid-column: 1 / -1;">📶 <b>Bağlantı Kopması:</b> ${esc(cfg.disconnectRule)}</div>
        ${cfg.note ? `<div class="krd-ms-rule-item" style="grid-column: 1 / -1; border-color: rgba(34,224,138,0.35);">📌 <b>Yönetici Notu:</b> ${esc(cfg.note)}</div>` : ''}
      </div>
    ` : '';

    card.innerHTML = `
      <div class="krd-ms-top">
        <div class="krd-ms-title">
          <span>⏰ Günlük Maç Takvimi</span>
          <span class="krd-ms-badge" style="color:${st.badgeColor};">${esc(st.badge)}</span>
          ${!cfg.enabled && adm ? `<span class="krd-ms-badge" style="color:#fda4af;border-color:rgba(244,63,94,0.4);background:rgba(244,63,94,0.12);">Gizli (sadece yönetici görür)</span>` : ''}
        </div>
        <div class="krd-ms-actions">
          <button type="button" class="krd-ms-btn" id="krdMsToggleRules">${rulesOpen ? 'Kuralları Gizle' : 'Kurallar'}</button>
          ${adm ? `<button type="button" class="krd-ms-btn" id="krdMsOpenEdit" style="border-color:rgba(34,224,138,0.48)!important;color:#86efac!important;">⚙️ Ayarla</button>` : ''}
        </div>
      </div>
      <div class="krd-ms-slots">
        <span class="krd-ms-chip">1. Maç: <b>${esc(cfg.slot1Start)}–${esc(cfg.slot1End)}</b></span>
        ${Number(cfg.matchesPerDay) >= 2 ? `<span class="krd-ms-chip">2. Maç: <b>${esc(cfg.slot2Start)}–${esc(cfg.slot2End)}</b></span>` : ''}
        <span class="krd-ms-chip">Son Skor: <b>${esc(cfg.scoreDeadline)}</b></span>
        <span class="krd-ms-chip" style="color:#fde68a;">${esc(st.liveText)}</span>
      </div>
      ${rulesHtml}
    `;

    const rb = document.getElementById('krdMsToggleRules');
    if (rb) rb.onclick = () => { rulesOpen = !rulesOpen; renderCard(); };
    const eb = document.getElementById('krdMsOpenEdit');
    if (eb) eb.onclick = openModal;
  }

  function openModal() {
    injectCss();
    let bg = document.getElementById('krdSchedBackdrop');
    if (!bg) {
      bg = document.createElement('div');
      bg.id = 'krdSchedBackdrop';
      document.body.appendChild(bg);
      bg.addEventListener('click', e => { if (e.target === bg) bg.style.display = 'none'; });
    }
    const selDays = new Set(Array.isArray(cfg.days) ? cfg.days : DEFAULT_CFG.days);
    bg.innerHTML = `
      <div id="krdSchedModal" role="dialog" aria-label="Maç Saatleri Ayarları">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
          <div style="font-size:15.5px;font-weight:900;color:#fde68a;">⚙️ Günlük Maç Takvimi & Kurallar</div>
          <button type="button" class="krd-ms-btn" id="krdMsCloseModal">✕</button>
        </div>

        <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:800;color:#86efac;cursor:pointer;margin-bottom:10px;">
          <input type="checkbox" id="krdMsEnabled" ${cfg.enabled ? 'checked' : ''} style="width:16px!important;height:16px!important;accent-color:#22e08a;" />
          Takvim ve kurallar oyunculara görünsün
        </label>

        <div class="krd-ms-field">
          <label>Oyun Günleri <button type="button" class="krd-ms-btn" id="krdMsAllDays" style="margin-left:6px;">Her Gün</button></label>
          <div style="display:flex;flex-wrap:wrap;gap:6px;" id="krdMsDaysRow">
            ${DAY_LABELS.map(x => `<button type="button" class="krd-ms-day ${selDays.has(x.d) ? 'active' : ''}" data-day="${x.d}">${x.s}</button>`).join('')}
          </div>
        </div>

        <div class="krd-ms-grid">
          <div class="krd-ms-field"><label>Günde Kaç Maç</label><input type="number" id="krdMsPerDay" min="1" max="6" value="${Number(cfg.matchesPerDay) || 2}" /></div>
          <div class="krd-ms-field"><label>Son Skor Girişi</label><input type="time" id="krdMsDeadline" value="${esc(cfg.scoreDeadline)}" /></div>
          <div class="krd-ms-field"><label>1. Maç Başlangıç</label><input type="time" id="krdMsS1A" value="${esc(cfg.slot1Start)}" /></div>
          <div class="krd-ms-field"><label>1. Maç Bitiş</label><input type="time" id="krdMsS1B" value="${esc(cfg.slot1End)}" /></div>
          <div class="krd-ms-field"><label>2. Maç Başlangıç</label><input type="time" id="krdMsS2A" value="${esc(cfg.slot2Start)}" /></div>
          <div class="krd-ms-field"><label>2. Maç Bitiş</label><input type="time" id="krdMsS2B" value="${esc(cfg.slot2End)}" /></div>
          <div class="krd-ms-field"><label>Bekleme Süresi (dk)</label><input type="number" id="krdMsWait" min="5" max="60" value="${Number(cfg.waitMinutes) || 15}" /></div>
          <div class="krd-ms-field"><label>Erteleme Hakkı (Sezonluk)</label><input type="number" id="krdMsPostpone" min="0" max="10" value="${Number(cfg.postponeLimit) >= 0 ? Number(cfg.postponeLimit) : 1}" /></div>
          <div class="krd-ms-field"><label>Hükmen Skor</label><input type="text" id="krdMsForfeit" value="${esc(cfg.forfeitScore)}" maxlength="10" /></div>
        </div>

        <div class="krd-ms-field" style="margin-top:9px;">
          <label>Bağlantı Kopma Kuralı</label>
          <textarea id="krdMsDisc" rows="2">${esc(cfg.disconnectRule)}</textarea>
        </div>
        <div class="krd-ms-field" style="margin-top:9px;">
          <label>Ek Yönetici Notu (isteğe bağlı)</label>
          <input type="text" id="krdMsNote" value="${esc(cfg.note)}" placeholder="Örn: Bu hafta sonu kupa arası var" maxlength="260" />
        </div>

        <div id="krdMsStatus" style="margin-top:8px;font-size:12px;color:#86efac;min-height:16px;"></div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px;">
          <button type="button" class="krd-ms-btn" id="krdMsCancel">İptal</button>
          <button type="button" class="krd-ms-btn" id="krdMsSave" style="background:linear-gradient(135deg,#f5c451,#d49c24)!important;color:#0b110e!important;border-color:#f5c451!important;padding:7px 16px!important;">Kaydet</button>
        </div>
      </div>
    `;
    bg.style.display = 'flex';

    document.getElementById('krdMsCloseModal').onclick = () => { bg.style.display = 'none'; };
    document.getElementById('krdMsCancel').onclick = () => { bg.style.display = 'none'; };
    bg.querySelectorAll('.krd-ms-day').forEach(btn => {
      btn.onclick = () => btn.classList.toggle('active');
    });
    document.getElementById('krdMsAllDays').onclick = () => {
      bg.querySelectorAll('.krd-ms-day').forEach(btn => btn.classList.add('active'));
    };

    document.getElementById('krdMsSave').onclick = async () => {
      const statusEl = document.getElementById('krdMsStatus');
      const days = Array.from(bg.querySelectorAll('.krd-ms-day.active')).map(b => Number(b.getAttribute('data-day')));
      const payload = {
        enabled: document.getElementById('krdMsEnabled').checked,
        days: days.length ? days : [0, 1, 2, 3, 4, 5, 6],
        matchesPerDay: Number(document.getElementById('krdMsPerDay').value) || 2,
        slot1Start: document.getElementById('krdMsS1A').value || '21:00',
        slot1End: document.getElementById('krdMsS1B').value || '21:45',
        slot2Start: document.getElementById('krdMsS2A').value || '21:45',
        slot2End: document.getElementById('krdMsS2B').value || '22:30',
        scoreDeadline: document.getElementById('krdMsDeadline').value || '22:45',
        waitMinutes: Number(document.getElementById('krdMsWait').value) || 15,
        postponeLimit: Number(document.getElementById('krdMsPostpone').value),
        forfeitScore: document.getElementById('krdMsForfeit').value || '3-0',
        disconnectRule: document.getElementById('krdMsDisc').value || '',
        note: document.getElementById('krdMsNote').value || ''
      };
      statusEl.style.color = '#fde68a';
      statusEl.textContent = 'Kaydediliyor...';
      try {
        const r = await fetch('/api/admin/schedule-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload)
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.ok) {
          statusEl.style.color = '#fda4af';
          statusEl.textContent = d.error || 'Kaydedilemedi (yönetici oturumunu kontrol et).';
          return;
        }
        cfg = Object.assign({}, DEFAULT_CFG, d.cfg || payload);
        renderCard();
        statusEl.style.color = '#86efac';
        statusEl.textContent = '✅ Kaydedildi ve tüm oyunculara yansıdı!';
        setTimeout(() => { bg.style.display = 'none'; }, 700);
      } catch {
        statusEl.style.color = '#fda4af';
        statusEl.textContent = 'Bağlantı hatası, tekrar dene.';
      }
    };
  }

  async function loadConfig() {
    try {
      const r = await fetch('/api/schedule-config?t=' + Date.now(), { cache: 'no-store' });
      if (r.ok) {
        const d = await r.json();
        if (d && d.cfg) cfg = Object.assign({}, DEFAULT_CFG, d.cfg);
      }
    } catch {}
    renderCard();
  }

  window.krdOpenScheduleModal = openModal;

  function boot() {
    loadConfig();
    if (!tickTimer) {
      tickTimer = setInterval(() => { if (!document.hidden) renderCard(); }, 60000);
    }
    setTimeout(renderCard, 1200);
    setTimeout(renderCard, 3000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
