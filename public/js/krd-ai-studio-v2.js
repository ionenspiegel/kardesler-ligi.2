/* KRD AI 2.0 — Akıl, Hafıza, Senaryolar, Canlı Mini Kartlar & Mobil Bottom-Sheet */
(function () {
  'use strict';
  if (window.__krdAiStudioV2Loaded) return;
  window.__krdAiStudioV2Loaded = true;

  var MEM_KEY = 'krd_ai_memory_v2';
  var CFG_KEY = 'krd_ai_cfg_v2';
  var FAV_KEY = 'krd_ai_favs_v2';

  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  };
  var norm = function (s) { return String(s || '').trim().toLocaleLowerCase('tr-TR'); };
  var isForfeit = function (m) {
    return /hükmen|hukmen|forfeit|walkover|ayrıl|ayril|diskalifiye|çekil|cekil|ihraç|ihrac/.test(norm(m && m.note));
  };
  var haptic = function (ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 10); } catch (_) {} };

  function loadCfg() {
    try {
      var d = JSON.parse(localStorage.getItem(CFG_KEY) || '{}');
      return {
        tone: d.tone === 'spiker' || d.tone === 'kisa' ? d.tone : 'analitik',
        memOn: d.memOn !== false,
        autoTier: d.autoTier !== false
      };
    } catch (_) {
      return { tone: 'analitik', memOn: true, autoTier: true };
    }
  }
  function saveCfg(cfg) { try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (_) {} }

  function loadMem() {
    try { var a = JSON.parse(localStorage.getItem(MEM_KEY) || '[]'); return Array.isArray(a) ? a : []; }
    catch (_) { return []; }
  }
  function pushMem(role, text) {
    var cfg = loadCfg();
    if (!cfg.memOn) return;
    var arr = loadMem();
    arr.push({ role: role, text: String(text || '').slice(0, 260), ts: Date.now() });
    if (arr.length > 10) arr = arr.slice(-10);
    try { localStorage.setItem(MEM_KEY, JSON.stringify(arr)); } catch (_) {}
  }

  function loadFavs() {
    try { var a = JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); return Array.isArray(a) ? a : []; }
    catch (_) { return []; }
  }
  function saveFavs(a) { try { localStorage.setItem(FAV_KEY, JSON.stringify(a.slice(0, 6))); } catch (_) {} }

  /* Canli lig verisini hesapla (hukmen ayrimli) */
  function getLeagueSnap() {
    var S = window.S || {};
    var teams = Array.isArray(S.teams) ? S.teams : [];
    var matches = Array.isArray(S.matches) ? S.matches : [];
    var week = (S.settings && Number(S.settings.week)) || 1;
    var tMap = {};
    var stats = {};
    teams.forEach(function (t) {
      var id = Number(t.id);
      tMap[id] = t;
      stats[id] = {
        id: id, name: t.name, color: t.color || '#f5c451',
        p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0,
        realP: 0, realW: 0, realD: 0, realL: 0, realGf: 0, realGa: 0,
        form: [], rem: []
      };
    });
    matches.forEach(function (m) {
      var hid = Number(m.home_id), aid = Number(m.away_id);
      var h = stats[hid], a = stats[aid];
      if (!h || !a) return;
      if (!m.played) {
        h.rem.push({ week: Number(m.week) || 1, oppId: aid, side: 'Ev', m: m });
        a.rem.push({ week: Number(m.week) || 1, oppId: hid, side: 'Dep', m: m });
        return;
      }
      var hs = Number(m.hs != null ? m.hs : m.home_score) || 0;
      var as = Number(m.aws != null ? m.aws : m.away_score) || 0;
      h.p++; a.p++; h.gf += hs; h.ga += as; a.gf += as; a.ga += hs;
      if (hs > as) { h.w++; a.l++; h.pts += 3; }
      else if (as > hs) { a.w++; h.l++; a.pts += 3; }
      else { h.d++; a.d++; h.pts += 1; a.pts += 1; }
      if (!isForfeit(m)) {
        h.realP++; a.realP++; h.realGf += hs; h.realGa += as; a.realGf += as; a.realGa += hs;
        if (hs > as) { h.realW++; a.realL++; h.form.push('G'); a.form.push('M'); }
        else if (as > hs) { a.realW++; h.realL++; a.form.push('G'); h.form.push('M'); }
        else { h.realD++; a.realD++; h.form.push('B'); a.form.push('B'); }
      }
    });
    var ranked = Object.keys(stats).map(function (k) {
      var s = stats[k];
      s.gd = s.gf - s.ga;
      s.maxPts = s.pts + s.rem.length * 3;
      s.rem.sort(function (x, y) { return x.week - y.week; });
      return s;
    }).sort(function (x, y) { return (y.pts - x.pts) || (y.gd - x.gd) || (y.gf - x.gf); });
    ranked.forEach(function (s, i) { s.rank = i + 1; });
    return { teams: teams, matches: matches, week: week, tMap: tMap, stats: stats, ranked: ranked };
  }

  function getActiveTeam(snap) {
    var sel = document.getElementById('krdAiTeamSelect');
    var name = sel && sel.value ? sel.value : '';
    if (!name) {
      var lbl = document.getElementById('krdUserSessionLabel');
      if (lbl) name = String(lbl.textContent || '').replace(/^[^\wÇĞİÖŞÜçğıöşü]+/, '').trim();
    }
    var n = norm(name);
    var found = snap.ranked.find(function (t) { return norm(t.name) === n || (n.length >= 3 && norm(t.name).indexOf(n) === 0); });
    return found || snap.ranked[0] || null;
  }

  function tonePrefix(cfg) {
    if (cfg.tone === 'spiker') return '🎙️ ';
    if (cfg.tone === 'kisa') return '⚡ ';
    return '📊 ';
  }

  function appendCard(html, plainSummary) {
    var msgs = document.getElementById('krdAiMsgs');
    if (!msgs) return;
    var wrap = document.createElement('div');
    wrap.className = 'krd-ai-msg ai krd-v2-card-msg';
    wrap.dataset.krdCleanDone = '1';
    wrap.setAttribute('data-krd-msg-text', plainSummary || 'KRD AI Analiz Kartı');
    wrap.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
        '<span style="font-size:10.5px;font-weight:900;color:#f5c451;letter-spacing:.05em;">✦ KRD AI 2.0 • CANLI KART</span>' +
        '<span style="font-size:9.5px;color:#86efac;font-weight:800;">0 TOKEN</span>' +
      '</div>' +
      html +
      '<div class="krd-msg-actions">' +
        '<button type="button" class="krd-act-btn gold" onclick="window.krdDownloadAiPostImage&&window.krdDownloadAiPostImage(this.closest(\'.krd-v2-card-msg\').dataset.krdMsgText,\'KRD AI 2.0\',this)">🖼️ Gönderi Resmi</button>' +
        '<button type="button" class="krd-act-btn" onclick="window.krdCopyTextSafe&&window.krdCopyTextSafe(this.closest(\'.krd-v2-card-msg\').dataset.krdMsgText,this)">📋 Kopyala</button>' +
      '</div>';
    msgs.appendChild(wrap);
    msgs.scrollTop = msgs.scrollHeight;
    pushMem('ai', plainSummary);
    haptic(12);
  }

  /* ── Senaryo 1: Maç Önü Taktik Brifingi ── */
  function runBriefing() {
    var snap = getLeagueSnap();
    var me = getActiveTeam(snap);
    var cfg = loadCfg();
    if (!me) return;
    var next = me.rem[0];
    if (!next) {
      appendCard('<div class="krd-v2-empty">🏁 ' + esc(me.name) + ' için kalan maç yok! Sezon tamamlandı (' + me.pts + 'P, #' + me.rank + ').</div>', me.name + ' sezonu tamamladı: ' + me.pts + 'P.');
      return;
    }
    var opp = snap.stats[next.oppId];
    var myPower = (me.realP ? (me.realW * 3 + me.realD) / me.realP : 1.5) + (next.side === 'Ev' ? 0.25 : 0);
    var opPower = (opp.realP ? (opp.realW * 3 + opp.realD) / opp.realP : 1.5) + (next.side === 'Dep' ? 0.25 : 0);
    var diff = myPower - opPower;
    var winP = Math.max(18, Math.min(76, Math.round(40 + diff * 18)));
    var drawP = Math.max(12, Math.min(32, 26 - Math.abs(Math.round(diff * 4))));
    var loseP = Math.max(10, 100 - winP - drawP);
    var myAvg = me.realP ? (me.realGf / me.realP).toFixed(1) : '0.0';
    var opAvg = opp.realP ? (opp.realGf / opp.realP).toFixed(1) : '0.0';
    var formBadges = function (arr) {
      return arr.slice(-5).map(function (c) {
        var bg = c === 'G' ? 'rgba(34,224,138,.22);color:#6ee7b7' : (c === 'M' ? 'rgba(244,63,94,.22);color:#fda4af' : 'rgba(245,196,81,.22);color:#fde68a');
        return '<span style="display:inline-flex;width:18px;height:18px;align-items:center;justify-content:center;border-radius:5px;font-size:10px;font-weight:900;background:' + bg + ';">' + c + '</span>';
      }).join(' ');
    };
    var tip = cfg.tone === 'spiker'
      ? ('Heyecan dorukta! H' + next.week + '’te ' + me.name + ' sahaya ' + (diff >= 0 ? 'favori olarak' : 'büyük sürpriz peşinde') + ' çıkıyor!')
      : (cfg.tone === 'kisa'
        ? (winP >= 50 ? 'Hücumda erken baskı kur, avantaj sende.' : 'Orta sahayı tut, kontra fırsatlarını kovala.')
        : (me.name + ' maç başına ' + myAvg + ' gol, ' + opp.name + ' ' + opAvg + ' gol üretiyor. ' + (next.side === 'Ev' ? 'İç saha temposu kritik.' : 'Deplasmanda savunma disiplini belirleyici.')));
    var html =
      '<div class="krd-v2-matchhead"><span>H' + next.week + ' • ' + next.side.toUpperCase() + '</span><b>' + esc(me.name) + ' vs ' + esc(opp.name) + '</b></div>' +
      '<div class="krd-v2-prob-labels"><span>' + esc(me.name) + ' %' + winP + '</span><span>Ber %' + drawP + '</span><span>%' + loseP + ' ' + esc(opp.name) + '</span></div>' +
      '<div class="krd-v2-prob-bar"><i style="width:' + winP + '%;background:linear-gradient(90deg,#10b981,#22e08a)"></i><i style="width:' + drawP + '%;background:#f5c451"></i><i style="width:' + loseP + '%;background:#f43f5e"></i></div>' +
      '<div class="krd-v2-grid2">' +
        '<div class="krd-v2-mini"><small>#' + me.rank + ' • ' + me.pts + 'P</small><div>' + (formBadges(me.form) || '-') + '</div></div>' +
        '<div class="krd-v2-mini"><small>#' + opp.rank + ' • ' + opp.pts + 'P</small><div>' + (formBadges(opp.form) || '-') + '</div></div>' +
      '</div>' +
      '<div class="krd-v2-note">' + tonePrefix(cfg) + esc(tip) + '</div>';
    appendCard(html, 'MAÇ ÖNÜ BRİFİNG (H' + next.week + '): ' + me.name + ' vs ' + opp.name + ' | Olasılık: %' + winP + ' / %' + drawP + ' / %' + loseP + '. ' + tip);
  }

  /* ── Senaryo 2: Puan & Şampiyonluk Simülatörü ── */
  function runSimulator() {
    var snap = getLeagueSnap();
    var me = getActiveTeam(snap);
    if (!me) return;
    var leader = snap.ranked[0];
    var top4 = snap.ranked[Math.min(3, snap.ranked.length - 1)];
    var simId = 'krdSim_' + Date.now();
    var gapLead = leader ? (leader.pts - me.pts) : 0;
    var gapTop4 = top4 ? (top4.pts - me.pts) : 0;
    var html =
      '<div class="krd-v2-matchhead"><span>🧮 CANLI PUAN SİMÜLATÖRÜ</span><b>' + esc(me.name) + ' (#' + me.rank + ' • ' + me.pts + 'P)</b></div>' +
      '<div class="krd-v2-grid2">' +
        '<div class="krd-v2-mini"><small>KALAN MAÇ</small><b style="color:#fde68a;font-size:16px">' + me.rem.length + '</b></div>' +
        '<div class="krd-v2-mini"><small>MAKS PUAN</small><b style="color:#22e08a;font-size:16px">' + me.maxPts + ' P</b></div>' +
      '</div>' +
      '<div class="krd-v2-note" style="margin:6px 0;">Liderle fark: <b>' + gapLead + 'P</b> • İlk 4 farkı: <b>' + (gapTop4 > 0 ? gapTop4 + 'P' : 'İçeridesin') + '</b></div>' +
      '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">' +
        '<button type="button" class="krd-v2-simbtn" onclick="window.krdSimCalc(\'' + simId + '\',' + me.pts + ',' + me.rem.length + ',3)">+1G (+3P)</button>' +
        '<button type="button" class="krd-v2-simbtn" onclick="window.krdSimCalc(\'' + simId + '\',' + me.pts + ',' + me.rem.length + ',6)">+2G (+6P)</button>' +
        '<button type="button" class="krd-v2-simbtn" onclick="window.krdSimCalc(\'' + simId + '\',' + me.pts + ',' + me.rem.length + ',9)">+3G (+9P)</button>' +
        '<button type="button" class="krd-v2-simbtn" onclick="window.krdSimCalc(\'' + simId + '\',' + me.pts + ',' + me.rem.length + ',1)">+1B (+1P)</button>' +
      '</div>' +
      '<div id="' + simId + '" class="krd-v2-simout">Tahmini puan senaryosu seç…</div>';
    appendCard(html, 'PUAN SİMÜLATÖRÜ: ' + me.name + ' (' + me.pts + 'P, kalan ' + me.rem.length + ' maç, maks ' + me.maxPts + 'P). Lider farkı: ' + gapLead + 'P.');
  }
  window.krdSimCalc = function (id, basePts, rem, addPts) {
    var el = document.getElementById(id);
    if (!el) return;
    var needed = Math.ceil(addPts / 3);
    if (needed > rem) { el.innerHTML = '⚠️ Kalan maç sayısı (' + rem + ') bunun için yetersiz.'; return; }
    var snap = getLeagueSnap();
    var target = basePts + addPts;
    var estRank = 1 + snap.ranked.filter(function (t) { return t.pts > target; }).length;
    el.innerHTML = '✨ Yeni puan: <b style="color:#fde68a">' + target + 'P</b> → Tahmini sıra: <b style="color:#22e08a">#' + estRank + '</b>';
    haptic(10);
  };

  /* ── Senaryo 3: İkili Rekabet (H2H) ── */
  function runH2H() {
    var snap = getLeagueSnap();
    if (snap.ranked.length < 2) return;
    var me = getActiveTeam(snap) || snap.ranked[0];
    var opp = (me.rem[0] && snap.stats[me.rem[0].oppId]) || snap.ranked.find(function (t) { return t.id !== me.id; });
    var h2hId = 'krdH2h_' + Date.now();
    var opts = function (selId) {
      return snap.ranked.map(function (t) {
        return '<option value="' + t.id + '"' + (t.id === selId ? ' selected' : '') + '>' + esc(t.name) + '</option>';
      }).join('');
    };
    var html =
      '<div class="krd-v2-matchhead"><span>🤝 İKİLİ REKABET (H2H)</span></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:7px;">' +
        '<select class="krd-v2-sel" id="' + h2hId + '_a" onchange="window.krdRenderH2h(\'' + h2hId + '\')">' + opts(me.id) + '</select>' +
        '<select class="krd-v2-sel" id="' + h2hId + '_b" onchange="window.krdRenderH2h(\'' + h2hId + '\')">' + opts(opp.id) + '</select>' +
      '</div>' +
      '<div id="' + h2hId + '_out"></div>';
    appendCard(html, 'İKİLİ REKABET: ' + me.name + ' vs ' + opp.name);
    window.krdRenderH2h(h2hId);
  }
  window.krdRenderH2h = function (h2hId) {
    var aEl = document.getElementById(h2hId + '_a');
    var bEl = document.getElementById(h2hId + '_b');
    var out = document.getElementById(h2hId + '_out');
    if (!aEl || !bEl || !out) return;
    var snap = getLeagueSnap();
    var idA = Number(aEl.value), idB = Number(bEl.value);
    var tA = snap.stats[idA], tB = snap.stats[idB];
    if (!tA || !tB || idA === idB) { out.innerHTML = '<div class="krd-v2-empty">Farklı iki takım seç.</div>'; return; }
    var past = snap.matches.filter(function (m) {
      return m.played && !isForfeit(m) && ((Number(m.home_id) === idA && Number(m.away_id) === idB) || (Number(m.home_id) === idB && Number(m.away_id) === idA));
    });
    var gA = 0, gB = 0, wA = 0, wB = 0, dr = 0;
    var listHtml = past.map(function (m) {
      var hs = Number(m.hs != null ? m.hs : m.home_score) || 0;
      var as = Number(m.aws != null ? m.aws : m.away_score) || 0;
      var aHome = Number(m.home_id) === idA;
      var sA = aHome ? hs : as, sB = aHome ? as : hs;
      gA += sA; gB += sB;
      if (sA > sB) wA++; else if (sB > sA) wB++; else dr++;
      return '<div style="display:flex;justify-content:space-between;font-size:11px;padding:4px 7px;border-radius:8px;background:rgba(11,17,14,.7);margin-top:4px;"><span>H' + (m.week || 1) + ' • ' + esc(tA.name) + '</span><b style="color:#fde68a">' + sA + ' - ' + sB + '</b><span>' + esc(tB.name) + '</span></div>';
    }).join('');
    var totalG = Math.max(1, gA + gB);
    out.innerHTML =
      '<div class="krd-v2-prob-labels"><span>' + esc(tA.name) + ': ' + wA + 'G (' + gA + ' gol)</span><span>' + dr + 'B</span><span>' + wB + 'G (' + gB + ' gol)</span></div>' +
      '<div class="krd-v2-prob-bar"><i style="width:' + Math.round((gA / totalG) * 100) + '%;background:#22e08a"></i><i style="width:' + Math.round((gB / totalG) * 100) + '%;background:#f5c451"></i></div>' +
      (listHtml || '<div class="krd-v2-note">Bu sezon henüz gerçek saha maçı oynanmamış.</div>');
  };

  /* ── Senaryo 4: Haftalık Bülten & Şampiyonluk Yarışı ── */
  function runBulletin() {
    var snap = getLeagueSnap();
    var realPlayed = snap.matches.filter(function (m) { return m.played && !isForfeit(m); });
    var leader = snap.ranked[0] || { name: '-', pts: 0 };
    var topMatch = realPlayed.slice().sort(function (a, b) {
      var ga = (Number(a.hs != null ? a.hs : a.home_score) || 0) + (Number(a.aws != null ? a.aws : a.away_score) || 0);
      var gb = (Number(b.hs != null ? b.hs : b.home_score) || 0) + (Number(b.aws != null ? b.aws : b.away_score) || 0);
      return gb - ga || (Number(b.week) || 0) - (Number(a.week) || 0);
    })[0];
    var totalGoals = realPlayed.reduce(function (acc, m) {
      return acc + (Number(m.hs != null ? m.hs : m.home_score) || 0) + (Number(m.aws != null ? m.aws : m.away_score) || 0);
    }, 0);
    var mTxt = topMatch
      ? (esc((snap.tMap[Number(topMatch.home_id)] || {}).name || 'Ev') + ' ' + (Number(topMatch.hs != null ? topMatch.hs : topMatch.home_score) || 0) + '-' + (Number(topMatch.aws != null ? topMatch.aws : topMatch.away_score) || 0) + ' ' + esc((snap.tMap[Number(topMatch.away_id)] || {}).name || 'Dep'))
      : 'Henüz maç yok';
    var top4Html = snap.ranked.slice(0, 4).map(function (t) {
      return '<div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;padding:4px 7px;border-radius:8px;background:rgba(11,17,14,.72);margin-top:4px;">' +
        '<span><b style="color:#f5c451">#' + t.rank + '</b> ' + esc(t.name) + '</span>' +
        '<span><b style="color:#fde68a">' + t.pts + 'P</b> <small style="color:#86efac">(Maks ' + t.maxPts + ')</small></span></div>';
    }).join('');
    var html =
      '<div class="krd-v2-matchhead"><span>📰 H' + snap.week + ' HAFTALIK BÜLTEN</span><b>' + realPlayed.length + ' Gerçek Maç</b></div>' +
      '<div class="krd-v2-grid2">' +
        '<div class="krd-v2-mini"><small>👑 LİDER</small><b style="color:#fde68a">' + esc(leader.name) + ' (' + leader.pts + 'P)</b></div>' +
        '<div class="krd-v2-mini"><small>⚽ TOPLAM GOL</small><b style="color:#22e08a">' + totalGoals + '</b></div>' +
      '</div>' +
      '<div class="krd-v2-note" style="margin:6px 0;">🔥 Haftanın Maçı: <b>' + mTxt + '</b></div>' +
      top4Html;
    appendCard(html, 'KRD LİGİ H' + snap.week + ' BÜLTENİ\n👑 Lider: ' + leader.name + ' (' + leader.pts + 'P)\n🔥 Maç: ' + mTxt.replace(/<[^>]+>/g, '') + '\n⚽ Toplam Gerçek Gol: ' + totalGoals);
  }

  /* ── Ayarlar Paneli Toggle ── */
  window.krdToggleAiSettings = function () {
    var p = document.getElementById('krdAiSettingsPanel');
    if (!p) return;
    p.style.display = p.style.display === 'none' ? 'grid' : 'none';
    haptic(8);
  };
  window.krdSetAiTone = function (tone) {
    var cfg = loadCfg(); cfg.tone = tone; saveCfg(cfg);
    document.querySelectorAll('.krd-v2-tone').forEach(function (b) {
      b.classList.toggle('on', b.dataset.tone === tone);
    });
    haptic(8);
  };
  window.krdToggleAiMem = function (checked) {
    var cfg = loadCfg(); cfg.memOn = !!checked; saveCfg(cfg);
  };
  window.krdToggleAiAuto = function (checked) {
    var cfg = loadCfg(); cfg.autoTier = !!checked; saveCfg(cfg);
  };
  window.krdClearAiMem = function () {
    try { localStorage.removeItem(MEM_KEY); } catch (_) {}
    var c = document.getElementById('krdAiMemCnt');
    if (c) c.textContent = '0 kayıt';
    if (typeof window.toast === 'function') window.toast('🧹 KRD AI hafızası temizlendi');
  };
  window.krdAddFavPrompt = function () {
    var inp = document.getElementById('krdFavInp');
    if (!inp) return;
    var v = inp.value.trim();
    if (!v) return;
    var favs = loadFavs();
    if (favs.indexOf(v) === -1) favs.push(v);
    saveFavs(favs);
    inp.value = '';
    renderFavChips();
  };
  function renderFavChips() {
    var box = document.getElementById('krdFavChipRow');
    if (!box) return;
    var favs = loadFavs();
    box.innerHTML = favs.map(function (f) {
      return '<button type="button" class="krd-v2-scen fav" onclick="var i=document.getElementById(\'krdAiInput\');if(i){i.value=' + JSON.stringify(f).replace(/"/g, '&quot;') + ';i.form&&i.form.requestSubmit();}">⭐ ' + esc(f) + '</button>';
    }).join('');
  }

  /* ── CSS Enjeksiyonu: Mobil Bottom-Sheet, Mini Kartlar, Animasyonlar ── */
  function injectV2Styles() {
    if (document.getElementById('krdAiStudioV2Css')) return;
    var st = document.createElement('style');
    st.id = 'krdAiStudioV2Css';
    st.textContent = [
      '@keyframes krdV2Wave { 0%, 80%, 100% { transform: scale(.6); opacity: .45; } 40% { transform: scale(1.1); opacity: 1; } }',
      /* Mobil + Masaustu AYNI KRD AI kapsulu */
      '@media (max-width: 899px) {',
      '  html body button#krdAiFab { width: auto !important; height: auto !important; min-width: 0 !important; padding: 0 !important; border-radius: 999px !important; right: 12px !important; bottom: 82px !important; }',
      '  html body button#krdAiFab .krd-fab-shell { padding: 4px 11px 4px 4px !important; gap: 7px !important; }',
      '  html body button#krdAiFab .krd-fab-orb { width: 28px !important; height: 28px !important; flex: 0 0 28px !important; }',
      '  html body button#krdAiFab span, html body button#krdAiFab .krd-fab-title, html body button#krdAiFab .krd-fab-sub { display: flex !important; }',
      '  html body button#krdAiFab .krd-fab-title { font-size: 12px !important; }',
      '  html body button#krdAiFab .krd-fab-sub { font-size: 8.5px !important; }',
      '  html body div#krdAiDrawer {',
      '    left: 0 !important; right: 0 !important; bottom: 0 !important; transform: none !important;',
      '    width: 100vw !important; max-width: 100vw !important;',
      '    height: min(84dvh, 720px) !important; max-height: 86dvh !important;',
      '    border-radius: 24px 24px 0 0 !important;',
      '    border-bottom: none !important;',
      '    padding-bottom: env(safe-area-inset-bottom, 0px) !important;',
      '  }',
      '}',
      '.krd-v2-handle { width: 42px; height: 4px; border-radius: 999px; background: rgba(245,196,81,0.48); margin: 7px auto 2px; flex: 0 0 auto; cursor: grab; }',
      '.krd-v2-scen-row { display: flex; gap: 6px; overflow-x: auto; padding: 7px 10px; background: rgba(11,17,14,0.96); border-bottom: 1px solid rgba(245,196,81,0.16); scrollbar-width: none; }',
      '.krd-v2-scen-row::-webkit-scrollbar { display: none; }',
      '.krd-v2-scen { flex-shrink: 0; white-space: nowrap; padding: 5px 10px; border-radius: 999px; font-size: 11px; font-weight: 800; color: #fde68a; background: linear-gradient(140deg,#182620,#0f1814); border: 1px solid rgba(245,196,81,0.34); cursor: pointer; }',
      '.krd-v2-scen:active { transform: scale(0.95); }',
      '.krd-v2-scen.fav { color: #6ee7b7; border-color: rgba(34,224,138,0.4); }',
      '#krdAiSettingsPanel { display: none; gap: 8px; padding: 10px 12px; background: linear-gradient(160deg,#121d18,#0a100d); border-bottom: 1px solid rgba(245,196,81,0.24); font-size: 11.5px; color: #f7f5ee; }',
      '.krd-v2-tone { flex: 1; padding: 5px 8px; border-radius: 999px; font-size: 11px; font-weight: 800; background: #0d1512; color: #a7b3ab; border: 1px solid rgba(245,196,81,0.24); cursor: pointer; }',
      '.krd-v2-tone.on { background: linear-gradient(135deg,#f5c451,#d99b18); color: #161103; border-color: #fef08a; }',
      '.krd-v2-matchhead { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 4px; font-size: 12px; color: #fffdf7; margin-bottom: 6px; }',
      '.krd-v2-matchhead span { font-size: 10px; font-weight: 900; color: #22e08a; letter-spacing: .04em; }',
      '.krd-v2-prob-labels { display: flex; justify-content: space-between; font-size: 10px; font-weight: 800; color: #d6d3c8; margin-bottom: 3px; }',
      '.krd-v2-prob-bar { display: flex; height: 8px; border-radius: 999px; overflow: hidden; gap: 1px; margin-bottom: 8px; background: #0a100d; }',
      '.krd-v2-prob-bar i { display: block; height: 100%; }',
      '.krd-v2-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 6px; }',
      '.krd-v2-mini { padding: 7px 8px; border-radius: 10px; background: rgba(11,17,14,0.85); border: 1px solid rgba(245,196,81,0.18); text-align: center; }',
      '.krd-v2-mini small { display: block; font-size: 9.5px; color: #a7b3ab; font-weight: 800; margin-bottom: 3px; }',
      '.krd-v2-note { font-size: 11.5px; color: #e7e5dd; line-height: 1.42; background: rgba(245,196,81,0.08); border-left: 2px solid #f5c451; padding: 6px 8px; border-radius: 0 8px 8px 0; }',
      '.krd-v2-empty { font-size: 11.5px; color: #a7b3ab; }',
      '.krd-v2-simbtn { padding: 4px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 800; background: #16241d; color: #fde68a; border: 1px solid rgba(245,196,81,0.36); cursor: pointer; }',
      '.krd-v2-simout { margin-top: 6px; font-size: 11.5px; color: #a7b3ab; padding: 6px 8px; background: rgba(11,17,14,0.75); border-radius: 8px; }',
      '.krd-v2-sel { width: 100%; padding: 6px 8px; border-radius: 10px; background: #0d1512; border: 1px solid rgba(245,196,81,0.36); color: #fef3c7; font-size: 11.5px; font-weight: 700; }'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ── Drawer Icine V2 Bilesenlerini Yerlestir ── */
  function mountV2() {
    injectV2Styles();
    var dr = document.getElementById('krdAiDrawer');
    if (!dr) return;

    /* 1. Mobil swipe-down tutamaci */
    if (!dr.querySelector('.krd-v2-handle')) {
      var h = document.createElement('div');
      h.className = 'krd-v2-handle';
      var startY = 0;
      h.addEventListener('touchstart', function (e) { startY = (e.touches && e.touches[0]) ? e.touches[0].clientY : 0; }, { passive: true });
      h.addEventListener('touchend', function (e) {
        var endY = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0].clientY : 0;
        if (endY - startY > 55) {
          var cb = document.getElementById('krdAiClose');
          if (cb) cb.click();
        }
      }, { passive: true });
      dr.insertBefore(h, dr.firstChild);
    }

    /* 2. Ayarlar butonu (ust studio bara) */
    var topbar = document.getElementById('krdPubStudioBar');
    if (topbar && !document.getElementById('krdAiSettingsBtn')) {
      var sb = document.createElement('button');
      sb.id = 'krdAiSettingsBtn';
      sb.type = 'button';
      sb.className = 'krd-chart-trigger-btn';
      sb.textContent = '⚙️ Ayarlar';
      sb.onclick = window.krdToggleAiSettings;
      topbar.appendChild(sb);
    }

    /* 3. Ayarlar & Hafiza Paneli */
    var msgs = document.getElementById('krdAiMsgs');
    if (msgs && !document.getElementById('krdAiSettingsPanel')) {
      var cfg = loadCfg();
      var memCnt = loadMem().length;
      var p = document.createElement('div');
      p.id = 'krdAiSettingsPanel';
      p.innerHTML =
        '<div><div style="font-size:10px;color:#f5c451;font-weight:900;margin-bottom:4px;">ÜSLUP MODU</div>' +
        '<div style="display:flex;gap:5px;">' +
          '<button type="button" class="krd-v2-tone' + (cfg.tone === 'analitik' ? ' on' : '') + '" data-tone="analitik" onclick="window.krdSetAiTone(\'analitik\')">📊 Analitik</button>' +
          '<button type="button" class="krd-v2-tone' + (cfg.tone === 'spiker' ? ' on' : '') + '" data-tone="spiker" onclick="window.krdSetAiTone(\'spiker\')">🎙️ Spiker</button>' +
          '<button type="button" class="krd-v2-tone' + (cfg.tone === 'kisa' ? ' on' : '') + '" data-tone="kisa" onclick="window.krdSetAiTone(\'kisa\')">⚡ Kısa</button>' +
        '</div></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" ' + (cfg.memOn ? 'checked' : '') + ' onchange="window.krdToggleAiMem(this.checked)"> Hafıza (<span id="krdAiMemCnt">' + memCnt + ' kayıt</span>)</label>' +
          '<label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" ' + (cfg.autoTier ? 'checked' : '') + ' onchange="window.krdToggleAiAuto(this.checked)"> Oto Lite/Pro</label>' +
          '<button type="button" class="krd-v2-simbtn" onclick="window.krdClearAiMem()">🧹 Temizle</button>' +
        '</div>' +
        '<div style="display:flex;gap:6px;"><input id="krdFavInp" type="text" maxlength="60" placeholder="Favori soru ekle..." style="flex:1;padding:6px 9px;border-radius:999px;background:#090e0c;border:1px solid rgba(245,196,81,0.3);color:#fff;font-size:11px;" /><button type="button" class="krd-v2-simbtn" onclick="window.krdAddFavPrompt()">+ Ekle</button></div>';
      msgs.parentElement.insertBefore(p, msgs);
    }

    /* 4. Hizli Senaryo Bari (0 Token Canli Kartlar) */
    if (msgs && !document.getElementById('krdAiScenStrip')) {
      var sr = document.createElement('div');
      sr.id = 'krdAiScenStrip';
      sr.className = 'krd-v2-scen-row';
      sr.innerHTML =
        '<button type="button" class="krd-v2-scen" id="krdScenBrief">⚔️ Maç Brifingi</button>' +
        '<button type="button" class="krd-v2-scen" id="krdScenSim">🧮 Puan Simülatörü</button>' +
        '<button type="button" class="krd-v2-scen" id="krdScenH2h">🤝 İkili Rekabet</button>' +
        '<button type="button" class="krd-v2-scen" id="krdScenBull">📰 Haftalık Bülten</button>' +
        '<span id="krdFavChipRow" style="display:inline-flex;gap:6px;"></span>';
      msgs.parentElement.insertBefore(sr, msgs);
      sr.querySelector('#krdScenBrief').onclick = runBriefing;
      sr.querySelector('#krdScenSim').onclick = runSimulator;
      sr.querySelector('#krdScenH2h').onclick = runH2H;
      sr.querySelector('#krdScenBull').onclick = runBulletin;
      renderFavChips();
    }

    /* 5. Hafiza aciksa giris yapilan takimi otomatik sec */
    var sel = document.getElementById('krdAiTeamSelect');
    if (sel && !sel.value && loadCfg().memOn) {
      var lbl = document.getElementById('krdUserSessionLabel');
      var myName = lbl ? String(lbl.textContent || '').replace(/^[^\wÇĞİÖŞÜçğıöşü]+/, '').trim() : '';
      if (myName) {
        var opt = Array.from(sel.options).find(function (o) { return norm(o.value) === norm(myName) || norm(o.text) === norm(myName); });
        if (opt) sel.value = opt.value;
      }
    }

    /* 6. Kullanici gonderimlerini hafizaya kaydet */
    var form = document.getElementById('krdAiForm');
    if (form && form.dataset.v2Hooked !== '1') {
      form.dataset.v2Hooked = '1';
      form.addEventListener('submit', function () {
        var inp = document.getElementById('krdAiInput');
        if (inp && inp.value.trim()) {
          pushMem('user', inp.value.trim());
          var c = document.getElementById('krdAiMemCnt');
          if (c) c.textContent = loadMem().length + ' kayıt';
          haptic(8);
        }
      }, true);
    }
  }

  injectV2Styles();
  setInterval(mountV2, 1200);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountV2, { once: true });
  } else {
    mountV2();
  }
})();
