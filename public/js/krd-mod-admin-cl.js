
window._krdClState = null;
window._krdClLoading = false;
window._krdClUndoStack = [];

function krdCloneCl(obj) {
  return JSON.parse(JSON.stringify(obj || {}));
}

function krdPushClUndo() {
  if (!window._krdClState) return;
  window._krdClUndoStack.push(krdCloneCl(window._krdClState));
  if (window._krdClUndoStack.length > 15) window._krdClUndoStack.shift();
}

window.krdLoadClAdmin = async function(force) {
  if (window._krdClLoading) return;
  if (window._krdClState && !force) return;
  window._krdClLoading = true;
  try {
    const r = await fetch('/api/krd-cl?_=' + Date.now());
    const d = await r.json();
    window._krdClState = Object.assign(
      { active: false, hidden: false, mode: 'hybrid', season: '1. Devler Ligi', note: '', teamIds: [], matches: [], koMatches: [], penalties: {}, ko: {} },
      d.cl || {}
    );
    if (!window._krdClState.penalties) window._krdClState.penalties = {};
    if (!window._krdClState.ko) window._krdClState.ko = {};
    if (!Array.isArray(window._krdClState.koMatches)) window._krdClState.koMatches = [];
  } catch (e) {
    window._krdClState = { active: false, hidden: false, mode: 'hybrid', season: '1. Devler Ligi', note: '', teamIds: [], matches: [], koMatches: [], penalties: {}, ko: {} };
  }
  window._krdClLoading = false;
  if (typeof render === 'function') render();
};

window.krdSaveClAdmin = async function(msg) {
  try {
    const res = await api('POST', '/api/admin/krd-cl', { cl: window._krdClState });
    if (res && res.ok) {
      if (typeof toast === 'function' && msg) toast(msg);
      if (typeof render === 'function') render();
    }
  } catch (e) {
    alert('Kaydetme hatası: ' + (e.message || e));
  }
};

window.krdUndoCl = async function() {
  if (!window._krdClUndoStack.length) {
    alert('Geri alınacak bir işlem bulunamadı.');
    return;
  }
  window._krdClState = window._krdClUndoStack.pop();
  await window.krdSaveClAdmin('↩️ Son Şampiyonlar Ligi işlemi geri alındı!');
};

window.krdToggleHideCl = async function() {
  if (!window._krdClState) return;
  krdPushClUndo();
  window._krdClState.hidden = !window._krdClState.hidden;
  await window.krdSaveClAdmin(window._krdClState.hidden ? '🙈 KRD Şampiyonlar Ligi ziyaretçilerden gizlendi.' : '👁️ KRD Şampiyonlar Ligi tekrar yayına açıldı!');
};

window.krdStartClDraw = async function() {
  const checks = Array.from(document.querySelectorAll('.krd-cl-tm-chk:checked')).map(el => Number(el.value));
  if (checks.length < 2) { alert('KRD Şampiyonlar Ligi için en az 2 kulüp seçmelisiniz!'); return; }
  const mode = document.getElementById('krdClModeSel')?.value || 'hybrid';
  if (mode === 'hybrid' && checks.length < 4) { alert('Puanlı + Eleme formatı için en az 4 kulüp seçmelisiniz!'); return; }

  const seasonName = (document.getElementById('krdClSeasonInp')?.value || '1. Devler Ligi').trim();
  const doubleLeg = !!document.getElementById('krdClDoubleChk')?.checked;

  krdPushClUndo();

  if (mode === 'knockout') {
    // Dogrudan Eleme Kurasi: Takimlari karistir ve eslestir
    const shuffled = checks.slice().sort(() => Math.random() - 0.5);
    const stageName = shuffled.length > 4 ? 'Çeyrek Final' : (shuffled.length > 2 ? 'Yarı Final' : 'Büyük Final');
    const koMatches = [];
    let kid = 1;
    for (let i = 0; i < shuffled.length; i += 2) {
      const h = shuffled[i];
      const a = shuffled[i + 1] || null; // Tek sayiysa BAY gecer
      koMatches.push({
        id: kid++,
        stage: stageName,
        home_id: h,
        away_id: a,
        hs: a ? '' : '3',
        aws: a ? '' : '0',
        played: !a,
        bye: !a
      });
    }
    window._krdClState = {
      active: true,
      hidden: false,
      mode: 'knockout',
      season: seasonName,
      note: '',
      teamIds: checks,
      matches: [],
      koMatches,
      penalties: {},
      ko: { sf1_h: '', sf1_a: '', sf2_h: '', sf2_a: '', f_h: '', f_a: '', manualChamp: '' }
    };
    await window.krdSaveClAdmin('⚔️ Doğrudan Eleme kurası çekildi ve eşleşmeler oluşturuldu!');
    return;
  }

  // Hibrit (Puanli + Eleme) Kurasi
  const matches = [];
  let mid = 1;
  for (let i = 0; i < checks.length; i++) {
    for (let j = i + 1; j < checks.length; j++) {
      matches.push({ id: mid++, round: 1, home_id: checks[i], away_id: checks[j], hs: '', aws: '', played: false });
      if (doubleLeg) {
        matches.push({ id: mid++, round: 2, home_id: checks[j], away_id: checks[i], hs: '', aws: '', played: false });
      }
    }
  }
  window._krdClState = {
    active: true,
    hidden: false,
    mode: 'hybrid',
    season: seasonName,
    note: '',
    teamIds: checks,
    matches,
    koMatches: [],
    penalties: {},
    ko: { sf1_h: '', sf1_a: '', sf2_h: '', sf2_a: '', f_h: '', f_a: '', manualChamp: '' }
  };
  await window.krdSaveClAdmin('🌟 Puanlı + Eleme Devler Ligi kurası çekildi (0 Puan)!');
};

window.krdAddClKoMatch = async function() {
  const cl = window._krdClState;
  const stage = (document.getElementById('krdClKoStageInp')?.value || 'Yarı Final').trim();
  const h = Number(document.getElementById('krdClKoAddH')?.value);
  const a = Number(document.getElementById('krdClKoAddA')?.value);
  if (!h || !a || h === a) { alert('Farklı iki kulüp seçin!'); return; }
  krdPushClUndo();
  if (!Array.isArray(cl.koMatches)) cl.koMatches = [];
  const maxId = cl.koMatches.reduce((mx, m) => Math.max(mx, Number(m.id) || 0), 0);
  cl.koMatches.push({ id: maxId + 1, stage, home_id: h, away_id: a, hs: '', aws: '', played: false });
  await window.krdSaveClAdmin('⚔️ Eleme turu eşleşmesi eklendi!');
};

window.krdSaveClKoMatch = async function(kid) {
  const cl = window._krdClState;
  const m = (cl.koMatches || []).find(x => Number(x.id) === Number(kid));
  if (!m) return;
  krdPushClUndo();
  const hv = document.getElementById('cl_koh_' + kid)?.value;
  const av = document.getElementById('cl_koa_' + kid)?.value;
  if (hv === '' || av === '' || hv === undefined || av === undefined) {
    m.hs = ''; m.aws = ''; m.played = false;
  } else {
    m.hs = Number(hv); m.aws = Number(av); m.played = true;
  }
  await window.krdSaveClAdmin('⚔️ Eleme maçı skoru kaydedildi!');
};

window.krdDelClKoMatch = async function(kid) {
  if (!confirm('Bu eleme maçı silinsin mi?')) return;
  krdPushClUndo();
  window._krdClState.koMatches = (window._krdClState.koMatches || []).filter(m => Number(m.id) !== Number(kid));
  await window.krdSaveClAdmin('🗑 Eleme maçı silindi.');
};

window.krdAddClManualMatch = async function() {
  const cl = window._krdClState;
  const h = Number(document.getElementById('krdClAddH')?.value);
  const a = Number(document.getElementById('krdClAddA')?.value);
  const rnd = Number(document.getElementById('krdClAddRnd')?.value || 1);
  if (!h || !a || h === a) { alert('Farklı iki kulüp seçin!'); return; }
  krdPushClUndo();
  const maxId = (cl.matches || []).reduce((mx, m) => Math.max(mx, Number(m.id) || 0), 0);
  cl.matches.push({ id: maxId + 1, round: rnd, home_id: h, away_id: a, hs: '', aws: '', played: false });
  await window.krdSaveClAdmin('➕ Şampiyonlar Ligi maçı eklendi!');
};

window.krdDelClMatch = async function(mid) {
  if (!confirm('Bu Şampiyonlar Ligi maçı silinsin mi?')) return;
  krdPushClUndo();
  window._krdClState.matches = (window._krdClState.matches || []).filter(m => Number(m.id) !== Number(mid));
  await window.krdSaveClAdmin('🗑 Maç silindi.');
};

window.krdSaveClMatch = async function(mid) {
  const cl = window._krdClState;
  const m = (cl.matches || []).find(x => Number(x.id) === Number(mid));
  if (!m) return;
  krdPushClUndo();
  const hv = document.getElementById('cl_h_' + mid)?.value;
  const av = document.getElementById('cl_a_' + mid)?.value;
  if (hv === '' || av === '' || hv === undefined || av === undefined) {
    m.hs = ''; m.aws = ''; m.played = false;
  } else {
    m.hs = Number(hv); m.aws = Number(av); m.played = true;
  }
  await window.krdSaveClAdmin('⚽ Şampiyonlar Ligi maç skoru kaydedildi!');
};

window.krdSaveClPenalty = async function() {
  const cl = window._krdClState;
  const tid = String(document.getElementById('krdClPenTeam')?.value || '');
  const delta = Number(document.getElementById('krdClPenVal')?.value || 0);
  if (!tid) return;
  krdPushClUndo();
  if (!cl.penalties) cl.penalties = {};
  cl.penalties[tid] = (Number(cl.penalties[tid]) || 0) + delta;
  if (cl.penalties[tid] === 0) delete cl.penalties[tid];
  await window.krdSaveClAdmin('⚖️ Şampiyonlar Ligi puan düzeltmesi uygulandı!');
};

window.krdSaveClKo = async function() {
  const cl = window._krdClState;
  krdPushClUndo();
  cl.season = (document.getElementById('krdClEditSeason')?.value || cl.season || '1. Devler Ligi').trim();
  cl.note = (document.getElementById('krdClEditNote')?.value || '').trim();
  cl.ko = {
    sf1_h: document.getElementById('cl_sf1_h')?.value ?? '',
    sf1_a: document.getElementById('cl_sf1_a')?.value ?? '',
    sf2_h: document.getElementById('cl_sf2_h')?.value ?? '',
    sf2_a: document.getElementById('cl_sf2_a')?.value ?? '',
    f_h: document.getElementById('cl_f_h')?.value ?? '',
    f_a: document.getElementById('cl_f_a')?.value ?? '',
    manualChamp: document.getElementById('cl_manual_champ')?.value ?? ''
  };
  await window.krdSaveClAdmin('🏆 Şampiyonlar Ligi ayarları & final bilgileri kaydedildi!');
};

window.krdResetCl = async function() {
  if (!confirm('KRD Şampiyonlar Ligi tamamen iptal edilip sıfırlansın mı? (İstersen Geri Al ile kurtarabilirsin)')) return;
  krdPushClUndo();
  window._krdClState = { active: false, hidden: false, mode: 'hybrid', season: '1. Devler Ligi', note: '', teamIds: [], matches: [], koMatches: [], penalties: {}, ko: {} };
  await window.krdSaveClAdmin('🚫 KRD Şampiyonlar Ligi iptal edildi ve sıfırlandı.');
};

window.krdCalcClStandings = function(cl, teams) {
  const tMap = Object.fromEntries((teams || []).map(t => [Number(t.id), t]));
  const pens = cl.penalties || {};
  const rows = (cl.teamIds || []).map(id => {
    const t = tMap[Number(id)] || { id, name: 'Kulüp #' + id };
    const pen = Number(pens[String(id)]) || 0;
    return { id: Number(id), name: t.name, o: 0, g: 0, b: 0, m: 0, ag: 0, yg: 0, av: 0, pen, p: pen };
  });
  const rMap = Object.fromEntries(rows.map(r => [r.id, r]));
  (cl.matches || []).filter(m => m.played).forEach(m => {
    const h = rMap[Number(m.home_id)], a = rMap[Number(m.away_id)];
    if (!h || !a) return;
    const hs = Number(m.hs), aws = Number(m.aws);
    h.o++; a.o++; h.ag += hs; h.yg += aws; a.ag += aws; a.yg += hs;
    if (hs > aws) { h.g++; h.p += 3; a.m++; }
    else if (hs < aws) { a.g++; a.p += 3; h.m++; }
    else { h.b++; a.b++; h.p += 1; a.p += 1; }
  });
  rows.forEach(r => { r.av = r.ag - r.yg; });
  return rows.sort((a, b) => (b.p - a.p) || (b.av - a.av) || (b.ag - a.ag));
};

window.adminClTab = function() {
  if (!window._krdClState) {
    setTimeout(() => window.krdLoadClAdmin(true), 10);
    return '<div class="card">⏳ KRD Şampiyonlar Ligi yönetim merkezi yükleniyor...</div>';
  }
  const cl = window._krdClState;
  const teams = S.teams || [];
  const tMap = Object.fromEntries(teams.map(t => [Number(t.id), t.name]));
  const hasUndo = window._krdClUndoStack.length > 0;

  if (!cl.active) {
    return `<div class="card" style="border:1.5px solid rgba(250,204,21,.55);background:linear-gradient(135deg,rgba(30,27,75,.72),rgba(15,23,42,.96));display:grid;gap:12px;">
      <div class="row" style="justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="font-size:32px;">🏆</span>
          <div>
            <h3 style="margin:0;color:#fde047;">🌟 KRD Şampiyonlar Ligi — Kurulum & Format Seçimi</h3>
            <div class="mut" style="font-size:12px;">İster <b>Puanlı + Eleme</b>, ister <b>Doğrudan Eleme</b> formatında başlatabilirsin.</div>
          </div>
        </div>
        ${hasUndo ? '<button type="button" onclick="window.krdUndoCl()">↩️ Son İşlemi Geri Al</button>' : ''}
      </div>
      <div class="row">
        <input id="krdClSeasonInp" value="${esc(cl.season || '1. Devler Ligi')}" placeholder="Turnuva Adı (örn. 1. Devler Ligi)">
        <select id="krdClModeSel">
          <option value="hybrid">🏆 Puanlı Lig + Eleme (İlk 4 Yarı Finale)</option>
          <option value="knockout">⚔️ Doğrudan Eleme (Kura ile Direkt Tur)</option>
        </select>
        <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;">
          <input type="checkbox" id="krdClDoubleChk"> Çift Devreli (Puanlıda)
        </label>
      </div>
      <div>
        <div style="font-size:12.5px;font-weight:800;color:#93c5fd;margin-bottom:6px;">Devler Ligi'ne Katılacak Kulüpleri Seçin:</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:6px;">
          ${teams.map(t => `<label style="display:flex;align-items:center;gap:6px;padding:7px 9px;border-radius:9px;background:rgba(2,6,23,.65);border:1px solid rgba(129,140,248,.35);cursor:pointer;font-size:12.5px;">
            <input type="checkbox" class="krd-cl-tm-chk" value="${t.id}" checked> <span>${esc(t.name)}</span>
          </label>`).join('')}
        </div>
      </div>
      <button type="button" class="pri" onclick="window.krdStartClDraw()" style="background:linear-gradient(135deg,#4338ca,#b45309)!important;border:1px solid #facc15!important;color:#fef08a!important;font-weight:900;">🌟 Kura Çek ve KRD Şampiyonlar Ligi'ni Başlat</button>
    </div>`;
  }

  const isKnockoutOnly = cl.mode === 'knockout';
  const stRows = isKnockoutOnly ? [] : window.krdCalcClStandings(cl, teams);
  const c1 = stRows[0] || { name: '1. Sıra' };
  const c2 = stRows[1] || { name: '2. Sıra' };
  const c3 = stRows[2] || { name: '3. Sıra' };
  const c4 = stRows[3] || { name: '4. Sıra' };
  const ko = cl.ko || {};
  const clTeamsOpts = (cl.teamIds || []).map(id => `<option value="${id}">${esc(tMap[id] || ('Kulüp #' + id))}</option>`).join('');

  return `<div style="display:grid;gap:12px;">
    <div class="card" style="border:1.5px solid rgba(250,204,21,.55);background:linear-gradient(135deg,rgba(30,27,75,.68),rgba(15,23,42,.96));display:grid;gap:10px;">
      <div class="row" style="justify-content:space-between;">
        <div>
          <h3 style="margin:0;color:#fde047;">🌟 ${esc(cl.season || 'KRD Şampiyonlar Ligi')} ${cl.hidden ? '<span class="tag" style="background:#7f1d1d;color:#fecaca;">🙈 GİZLİ</span>' : '<span class="tag" style="background:#14532d;color:#bbf7d0;">👁️ YAYINDA</span>'}</h3>
          <div class="mut" style="font-size:12px;">Format: <b>${isKnockoutOnly ? '⚔️ Doğrudan Eleme' : '🏆 Puanlı Lig + Eleme'}</b> • Katılımcı: ${(cl.teamIds||[]).length} Kulüp</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" onclick="window.krdToggleHideCl()">${cl.hidden ? '👁️ Yayına Aç (Göster)' : '🙈 Ziyaretçilerden Gizle'}</button>
          <button type="button" onclick="window.krdUndoCl()" ${hasUndo ? '' : 'disabled style="opacity:.45"'}>↩️ Geri Al (${window._krdClUndoStack.length})</button>
          <button type="button" class="dng" onclick="window.krdResetCl()">🚫 İptal Et / Sıfırla</button>
        </div>
      </div>
      <div class="row">
        <input id="krdClEditSeason" value="${esc(cl.season || '')}" placeholder="Turnuva Başlığı">
        <input id="krdClEditNote" value="${esc(cl.note || '')}" placeholder="Devler Ligi Özel Duyuru / Not (Ana ekranda görünür)">
      </div>
    </div>

    ${!isKnockoutOnly ? `
    <div class="card">
      <h4 style="margin:0 0 8px;color:#38bdf8;">📊 Devler Ligi Puan Durumu (İlk 4 Yarı Finale Yükselir)</h4>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>#</th><th>Kulüp</th><th>O</th><th>G</th><th>B</th><th>M</th><th>AG</th><th>YG</th><th>Av</th><th>Ceza/Ek</th><th>P</th></tr></thead>
          <tbody>
            ${stRows.map((r, i) => `<tr style="${i<4?'background:rgba(67,56,202,.25);':''}">
              <td><b>${i+1}</b></td><td><b>${esc(r.name)}</b> ${i<4?'🌟':''}</td><td>${r.o}</td><td>${r.g}</td><td>${r.b}</td><td>${r.m}</td><td>${r.ag}</td><td>${r.yg}</td><td>${r.av}</td><td>${r.pen || 0}</td><td><b style="color:#facc15;">${r.p}</b></td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="row" style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(148,163,184,.2);">
        <select id="krdClPenTeam">${clTeamsOpts}</select>
        <input type="number" id="krdClPenVal" placeholder="Puan (+/- örn: -3 veya +2)" style="max-width:170px;">
        <button type="button" onclick="window.krdSaveClPenalty()">⚖️ Puan Uygula</button>
      </div>
    </div>

    <div class="card" style="display:grid;gap:8px;">
      <h4 style="margin:0;color:#a5b4fc;">⚽ Devler Ligi Grup/Lig Maçları & Skor Girişi</h4>
      ${(cl.matches || []).map(m => `<div class="row" style="justify-content:space-between;padding:7px 10px;border-radius:10px;background:rgba(2,6,23,.65);border:1px solid rgba(129,140,248,.25);">
        <span style="font-size:11px;color:#94a3b8;">T${m.round||1}</span>
        <span style="flex:1;text-align:right;font-weight:700;">${esc(tMap[m.home_id] || 'Ev')}</span>
        <input type="number" id="cl_h_${m.id}" value="${m.played ? m.hs : ''}" placeholder="-" style="width:52px;text-align:center;">
        <b>:</b>
        <input type="number" id="cl_a_${m.id}" value="${m.played ? m.aws : ''}" placeholder="-" style="width:52px;text-align:center;">
        <span style="flex:1;font-weight:700;">${esc(tMap[m.away_id] || 'Dep')}</span>
        <button type="button" class="pri" onclick="window.krdSaveClMatch(${m.id})" style="padding:5px 9px;font-size:11.5px;">${m.played ? '✅ Güncelle' : '💾 Kaydet'}</button>
        <button type="button" class="dng" onclick="window.krdDelClMatch(${m.id})" style="padding:5px 8px;font-size:11px;">🗑</button>
      </div>`).join('')}

      <div class="row" style="margin-top:8px;padding-top:10px;border-top:1px solid rgba(148,163,184,.2);">
        <input type="number" id="krdClAddRnd" value="1" min="1" style="width:62px;" title="Tur">
        <select id="krdClAddH">${clTeamsOpts}</select>
        <select id="krdClAddA">${clTeamsOpts}</select>
        <button type="button" class="pri" onclick="window.krdAddClManualMatch()">➕ Manuel Maç Ekle</button>
      </div>
    </div>` : ''}

    ${isKnockoutOnly ? `
    <div class="card" style="display:grid;gap:8px;border-color:rgba(56,189,248,.45);">
      <h4 style="margin:0;color:#38bdf8;">⚔️ Doğrudan Eleme Turu Eşleşmeleri (Çeyrek / Yarı Final / Final)</h4>
      ${(cl.koMatches || []).map(m => `<div class="row" style="justify-content:space-between;padding:8px 10px;border-radius:10px;background:rgba(2,6,23,.7);border:1px solid rgba(250,204,21,.3);">
        <span class="tag" style="font-size:10.5px;">${esc(m.stage || 'Eleme')}</span>
        <span style="flex:1;text-align:right;font-weight:800;">${esc(tMap[m.home_id] || 'Kulüp 1')}</span>
        ${m.bye ? '<span style="color:#4ade80;font-weight:900;padding:0 10px;">BAY GEÇTİ</span>' : `
          <input type="number" id="cl_koh_${m.id}" value="${m.played ? m.hs : ''}" placeholder="-" style="width:52px;text-align:center;">
          <b>:</b>
          <input type="number" id="cl_koa_${m.id}" value="${m.played ? m.aws : ''}" placeholder="-" style="width:52px;text-align:center;">
          <span style="flex:1;font-weight:800;">${esc(tMap[m.away_id] || 'Kulüp 2')}</span>
          <button type="button" class="pri" onclick="window.krdSaveClKoMatch(${m.id})" style="padding:5px 9px;font-size:11.5px;">${m.played ? '✅ Güncelle' : '💾 Kaydet'}</button>
        `}
        <button type="button" class="dng" onclick="window.krdDelClKoMatch(${m.id})" style="padding:5px 8px;font-size:11px;">🗑</button>
      </div>`).join('')}

      <div class="row" style="margin-top:8px;padding-top:10px;border-top:1px solid rgba(148,163,184,.2);">
        <select id="krdClKoStageInp">
          <option value="Son 16">Son 16</option>
          <option value="Çeyrek Final">Çeyrek Final</option>
          <option value="Yarı Final" selected>Yarı Final</option>
          <option value="Büyük Final">Büyük Final</option>
        </select>
        <select id="krdClKoAddH">${clTeamsOpts}</select>
        <select id="krdClKoAddA">${clTeamsOpts}</select>
        <button type="button" class="pri" onclick="window.krdAddClKoMatch()">➕ Yeni Tur Maçı Ekle</button>
      </div>
    </div>` : ''}

    <div class="card" style="display:grid;gap:10px;border-color:rgba(250,204,21,.45);">
      <h4 style="margin:0;color:#fde047;">🏆 ${isKnockoutOnly ? 'Büyük Final & Şampiyon İlanı' : 'Devler Ligi Yarı Final, Büyük Final & Şampiyon İlanı'}</h4>
      ${!isKnockoutOnly ? `
      <div class="row">
        <span style="flex:1;"><b>YF 1:</b> ${esc(c1.name)} vs ${esc(c4.name)}</span>
        <input type="number" id="cl_sf1_h" value="${ko.sf1_h ?? ''}" placeholder="1." style="width:54px;text-align:center;">
        <b>-</b>
        <input type="number" id="cl_sf1_a" value="${ko.sf1_a ?? ''}" placeholder="4." style="width:54px;text-align:center;">
      </div>
      <div class="row">
        <span style="flex:1;"><b>YF 2:</b> ${esc(c2.name)} vs ${esc(c3.name)}</span>
        <input type="number" id="cl_sf2_h" value="${ko.sf2_h ?? ''}" placeholder="2." style="width:54px;text-align:center;">
        <b>-</b>
        <input type="number" id="cl_sf2_a" value="${ko.sf2_a ?? ''}" placeholder="3." style="width:54px;text-align:center;">
      </div>
      <div class="row" style="padding-top:6px;border-top:1px solid rgba(250,204,21,.3);">
        <span style="flex:1;color:#fde047;"><b>👑 BÜYÜK FİNAL:</b> YF1 Galibi vs YF2 Galibi</span>
        <input type="number" id="cl_f_h" value="${ko.f_h ?? ''}" placeholder="YF1" style="width:54px;text-align:center;">
        <b>-</b>
        <input type="number" id="cl_f_a" value="${ko.f_a ?? ''}" placeholder="YF2" style="width:54px;text-align:center;">
      </div>` : ''}
      <div class="row">
        <span style="font-size:12px;color:#fde047;"><b>👑 KRD Şampiyonlar Ligi Şampiyonu:</b></span>
        <select id="cl_manual_champ">
          <option value="">Otomatik / Henüz Belirlenmedi</option>
          ${(cl.teamIds || []).map(id => `<option value="${esc(tMap[id]||'')}" ${ko.manualChamp === (tMap[id]||'') ? 'selected' : ''}>${esc(tMap[id]||'')}</option>`).join('')}
        </select>
      </div>
      <button type="button" class="pri" onclick="window.krdSaveClKo()" style="background:linear-gradient(135deg,#b45309,#4338ca)!important;color:#fef08a!important;font-weight:900;">🏆 Tüm Devler Ligi Ayar & Şampiyon Bilgilerini Kaydet</button>
    </div>
  </div>`;
};
