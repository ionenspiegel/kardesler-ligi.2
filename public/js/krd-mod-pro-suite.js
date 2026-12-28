/* KRD Ligi Pro Suite — Non-invasive modular upgrade (11 player & admin features) */
(function () {
  'use strict';
  if (window.__krdProSuiteLoaded) return;
  window.__krdProSuiteLoaded = true;

  var EMOJIS = ['🔥', '😱', '🏆', '😂'];
  var REACTIONS = {};
  var REACTIONS_LOADED = false;
  var ADMIN_OPEN = false;
  var PUSH_TEAMS = {};
  var SNAPSHOTS = [];
  var REPORT = null;
  var LAST_PENALTY_BACKUP = null;
  var H2H_OPEN = false;
  var AVATARS_LOADED = false;
  window.KRD_TEAM_AVATARS = window.KRD_TEAM_AVATARS || {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function hasS() {
    return window.S && Array.isArray(window.S.teams) && Array.isArray(window.S.matches);
  }

  function getTeam(id) {
    if (!hasS()) return { id: id, name: 'Takım', short: 'TKM', color: '#38bdf8' };
    return window.S.teams.find(function (t) { return Number(t.id) === Number(id); }) || { id: id, name: 'Takım', short: 'TKM', color: '#38bdf8' };
  }

  function getStandings() {
    try {
      if (typeof window.liveStandings === 'function') {
        var ls = window.liveStandings();
        if (ls && Array.isArray(ls.rows)) return ls.rows;
      }
    } catch (e) {}
    return (hasS() && Array.isArray(window.S.table)) ? window.S.table : [];
  }

  function isAdminMode() {
    try {
      if (typeof window.admin !== 'undefined' && window.admin) return true;
      if (window.S && window.S.admin) return true;
      if (document.querySelector('[onclick*="quickForfeit"], [onclick*="delPenalty"], .adm-bar')) return true;
      var bodyTxt = (document.body && document.body.innerText) || '';
      if (/Yönetici Çıkış|Bildirim Komuta Merkezi|Hızlı Skor/i.test(bodyTxt)) return true;
    } catch (e) {}
    return false;
  }

  function getActiveTeam() {
    if (!hasS()) return null;
    try {
      var name = String(localStorage.getItem('krd_active_team_name') || '').trim();
      if (!name) return null;
      var low = name.toLocaleLowerCase('tr-TR');
      return window.S.teams.find(function (t) {
        return String(t.name || '').trim().toLocaleLowerCase('tr-TR') === low;
      }) || null;
    } catch (e) {
      return null;
    }
  }

  function apiCall(method, url, body) {
    if (typeof window.api === 'function') return window.api(method, url, body);
    return fetch(url, {
      method: method,
      headers: Object.assign({ 'x-kl': '1' }, body ? { 'Content-Type': 'application/json' } : {}),
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store'
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw new Error(d.error || ('HTTP ' + r.status));
        return d;
      });
    });
  }

  function toast(msg, isErr) {
    try {
      if (typeof window.toast === 'function') { window.toast(msg, isErr ? 1 : 0); return; }
    } catch (e) {}
  }

  function refreshApp() {
    try {
      if (typeof window.load === 'function') {
        window.load().then(function () {
          if (typeof window.render === 'function') window.render();
          setTimeout(scheduleMount, 80);
        }).catch(function () {});
        return;
      }
      if (typeof window.render === 'function') window.render();
    } catch (e) {}
  }

  function injectCss() {
    if (document.getElementById('krdProSuiteCss')) return;
    var st = document.createElement('style');
    st.id = 'krdProSuiteCss';
    st.textContent = [
      '.krdp-wrap{margin:10px 0 12px;display:grid;gap:10px;font-family:system-ui,-apple-system,Segoe UI,sans-serif}',
      '.krdp-card{background:linear-gradient(160deg,rgba(16,26,44,.95),rgba(10,16,28,.98));border:1px solid rgba(245,196,81,.26);border-radius:16px;padding:12px 14px;box-shadow:0 12px 30px rgba(0,0,0,.38);color:#f8fafc}',
      '.krdp-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px}',
      '.krdp-title{font-size:13.5px;font-weight:900;letter-spacing:.15px;color:#f8fafc;display:flex;align-items:center;gap:6px}',
      '.krdp-sub{font-size:11px;color:#94a3b8;font-weight:600}',
      '.krdp-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;font-size:10.5px;font-weight:800;background:rgba(245,196,81,.12);color:#fde68a;border:1px solid rgba(245,196,81,.32)}',
      '.krdp-pill.gold{background:rgba(245,196,81,.18);color:#fef08a;border-color:rgba(245,196,81,.48)}',
      '.krdp-pill.red{background:rgba(244,63,94,.16);color:#fecdd3;border-color:rgba(244,63,94,.38)}',
      '.krdp-pill.grn{background:rgba(34,224,138,.14);color:#86efac;border-color:rgba(34,224,138,.36)}',
      '.krdp-btn{border:1px solid rgba(245,196,81,.3);background:rgba(22,35,56,.88);color:#f8fafc;border-radius:10px;padding:7px 12px;font-size:11.5px;font-weight:800;cursor:pointer;line-height:1.2;min-height:32px;display:inline-flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap;flex-shrink:0}',
      '.krdp-btn.pri{background:linear-gradient(135deg,#f5c451,#d99b18);color:#0b1220;border:none;font-weight:900}',
      '.krdp-btn.ok{background:linear-gradient(135deg,#22e08a,#10b981);color:#052216;border:none;font-weight:900}',
      '.krdp-btn.dng{background:rgba(159,18,57,.42);border-color:rgba(251,113,133,.5);color:#ffe4e6}',
      '.krdp-btn.sm{padding:6px 10px;font-size:11px;border-radius:8px;min-height:30px}',
      '.krdp-actions{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
      '.krdp-grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
      '.krdp-grid4{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}',
      '@media(min-width:640px){.krdp-grid4{grid-template-columns:repeat(4,minmax(0,1fr))}}',
      '.krdp-stat{background:rgba(8,15,29,.72);border:1px solid rgba(148,163,184,.18);border-radius:11px;padding:8px 10px;min-width:0}',
      '.krdp-stat .k{font-size:10px;color:#94a3b8;font-weight:700;text-transform:uppercase;letter-spacing:.4px}',
      '.krdp-stat .v{font-size:12.5px;color:#f8fafc;font-weight:900;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.krdp-form-dots{display:inline-flex;gap:3px;align-items:center;vertical-align:middle}',
      '.krdp-dot{width:16px;height:16px;border-radius:5px;display:inline-flex;align-items:center;justify-content:center;font-size:9px;font-weight:900;color:#fff}',
      '.krdp-dot.G{background:#10b981}.krdp-dot.B{background:#f5c451;color:#0b1220}.krdp-dot.M{background:#f43f5e}',
      '.krdp-myteam-hero{background:linear-gradient(135deg,rgba(245,196,81,.16),rgba(34,224,138,.1) 55%,rgba(10,16,28,.96));border-color:rgba(245,196,81,.44)}',
      '.krdp-react-bar{display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;align-items:center}',
      '.krdp-react-btn,.krdp-logo-pick{border:1px solid rgba(245,196,81,.24);background:rgba(10,16,28,.75);color:#f1f5f9;border-radius:999px;padding:3px 9px;font-size:11px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:3px}',
      '.krdp-react-btn:active,.krdp-logo-pick:active{transform:scale(.94)}',
      '.krdp-scen-box{background:linear-gradient(135deg,rgba(245,196,81,.16),rgba(10,16,28,.95) 62%,rgba(34,224,138,.1));border:1px solid rgba(245,196,81,.42)}',
      '.krdp-rematch{margin-top:5px;font-size:10.5px;font-weight:800;color:#fef08a;background:rgba(245,196,81,.12);border:1px solid rgba(245,196,81,.3);border-radius:8px;padding:3px 7px;display:inline-flex;align-items:center;gap:4px}',
      '.krdp-qrow{display:grid;grid-template-columns:1fr auto 1fr;gap:6px;align-items:center;background:rgba(16,26,44,.72);border:1px solid rgba(245,196,81,.18);border-radius:11px;padding:8px;margin-bottom:6px}',
      '.krdp-qteam{font-size:11.5px;font-weight:800;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.krdp-qteam.r{text-align:right}',
      '.krdp-qscore{display:inline-flex;align-items:center;gap:4px}',
      '.krdp-qnum{min-width:22px;text-align:center;font-size:15px;font-weight:900;color:#f5c451}',
      '.krdp-qpm{width:26px;height:26px;border-radius:7px;border:1px solid rgba(245,196,81,.32);background:#080f1d;color:#fff;font-weight:900;cursor:pointer;padding:0;line-height:1}',
      '.krdp-sel,.krdp-inp{background:#080f1d;color:#f8fafc;border:1px solid rgba(148,163,184,.3);border-radius:9px;padding:7px 9px;font-size:12px;width:100%;box-sizing:border-box}',
      '.krdp-modal{position:fixed;inset:0;z-index:2147483000;background:rgba(4,8,16,.88);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box}',
      '.krdp-mbox{width:100%;max-width:640px;max-height:88vh;overflow:auto;background:linear-gradient(170deg,#0f192b,#080f1d);border:1px solid rgba(245,196,81,.38);border-radius:18px;padding:15px;color:#f8fafc;box-shadow:0 24px 64px rgba(0,0,0,.72)}',
      '.krdp-tbl{width:100%;border-collapse:collapse;font-size:11.5px}',
      '.krdp-tbl th,.krdp-tbl td{padding:7px 6px;border-bottom:1px solid rgba(148,163,184,.14);text-align:left}',
      '.krdp-tbl th{color:#f5c451;font-weight:800;font-size:10px;text-transform:uppercase}',
      '.krdp-admin-fab{display:inline-flex;align-items:center;gap:5px}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ── Compute Form & Streak Badges ───────────────────────── */
  function computeTeamForm(teamId) {
    if (!hasS()) return { form: [], badges: [], unbeaten: 0, gf3: 0, awayWins: 0, winStreak: 0 };
    var isForfeitOrRemoved = function (m) {
      return /h[üu]kmen|forfeit|walkover|ayr[ıi]l|diskalifiye|[çc]ekil|ihra[çc]/i.test(String((m && m.note) || ''));
    };
    var played = window.S.matches
      .filter(function (m) {
        return m.played && !isForfeitOrRemoved(m) && (Number(m.home_id) === Number(teamId) || Number(m.away_id) === Number(teamId));
      })
      .sort(function (a, b) { return (Number(a.week) - Number(b.week)) || (Number(a.id) - Number(b.id)); });
    var form = [];
    var gf = 0, awayWins = 0, awayPlayed = 0, gf3 = 0;
    played.forEach(function (m) {
      var isHome = Number(m.home_id) === Number(teamId);
      var myG = Number(isHome ? m.hs : m.aws) || 0;
      var opG = Number(isHome ? m.aws : m.hs) || 0;
      gf += myG;
      if (!isHome) awayPlayed++;
      if (myG > opG) { form.push('G'); if (!isHome) awayWins++; }
      else if (myG === opG) form.push('B');
      else form.push('M');
    });
    var last3 = played.slice(-3);
    last3.forEach(function (m) {
      var isHome = Number(m.home_id) === Number(teamId);
      gf3 += Number(isHome ? m.hs : m.aws) || 0;
    });
    var unbeaten = 0, winStreak = 0;
    for (var i = form.length - 1; i >= 0; i--) {
      if (form[i] === 'M') break;
      unbeaten++;
    }
    for (var j = form.length - 1; j >= 0; j--) {
      if (form[j] !== 'G') break;
      winStreak++;
    }
    var badges = [];
    if (winStreak >= 3) badges.push({ label: '🔥 ' + winStreak + 'G Seri', cls: 'grn' });
    else if (unbeaten >= 3) badges.push({ label: '🛡️ ' + unbeaten + ' maçtır yenilmiyor', cls: 'grn' });
    if (last3.length >= 3 && gf3 >= 10) badges.push({ label: '⚡ Son 3 maçta ' + gf3 + ' gol', cls: 'gold' });
    if (awayPlayed >= 3 && awayWins >= 2 && (awayWins / awayPlayed) >= 0.5) badges.push({ label: '✈️ Deplasman canavarı', cls: '' });
    if (form.length >= 3 && form.slice(-3).every(function (x) { return x === 'M'; })) badges.push({ label: '❄️ Zor dönem', cls: 'red' });
    return { form: form.slice(-5), badges: badges, unbeaten: unbeaten, winStreak: winStreak, gf3: gf3, awayWins: awayWins };
  }

  /* ── Compute Weekly Highlights (Haftanın En'leri) ───────── */
  function computeWeeklyHighlights() {
    if (!hasS()) return null;
    var isForfeit = function (m) { return /h[üu]kmen|forfeit|walkover/i.test(String((m && m.note) || '')); };
    var played = window.S.matches.filter(function (m) { return m.played; });
    if (!played.length) return null;
    var realPlayed = played.filter(function (m) { return !isForfeit(m); });
    var pool = realPlayed.length ? realPlayed : played;
    var weeks = pool.map(function (m) { return Number(m.week) || 1; });
    var maxW = Math.max.apply(null, weeks);
    var wm = pool.filter(function (m) { return (Number(m.week) || 1) === maxW; });
    var rows = getStandings();
    var leader = rows[0] ? (rows[0].name + ' (' + rows[0].pts + 'P)') : '-';

    var topMatch = wm.slice().sort(function (a, b) {
      return ((Number(b.hs) + Number(b.aws)) - (Number(a.hs) + Number(a.aws)));
    })[0];
    var topMatchTxt = topMatch
      ? (getTeam(topMatch.home_id).name + ' ' + topMatch.hs + '-' + topMatch.aws + ' ' + getTeam(topMatch.away_id).name)
      : '-';

    var teamGoals = {};
    wm.forEach(function (m) {
      teamGoals[m.home_id] = (teamGoals[m.home_id] || 0) + (Number(m.hs) || 0);
      teamGoals[m.away_id] = (teamGoals[m.away_id] || 0) + (Number(m.aws) || 0);
    });
    var topTeamId = Object.keys(teamGoals).sort(function (a, b) { return teamGoals[b] - teamGoals[a]; })[0];
    var topTeamTxt = topTeamId ? (getTeam(topTeamId).name + ' (' + teamGoals[topTeamId] + ' Gol)') : '-';

    var rankMap = {};
    rows.forEach(function (r, idx) { rankMap[Number(r.id)] = idx + 1; });
    var upset = null;
    var bestGap = 0;
    wm.forEach(function (m) {
      var hr = rankMap[Number(m.home_id)] || 99;
      var ar = rankMap[Number(m.away_id)] || 99;
      if (Number(m.hs) > Number(m.aws) && hr - ar >= 2 && (hr - ar) > bestGap) {
        bestGap = hr - ar;
        upset = getTeam(m.home_id).name + ' ' + m.hs + '-' + m.aws + ' ' + getTeam(m.away_id).name;
      } else if (Number(m.aws) > Number(m.hs) && ar - hr >= 2 && (ar - hr) > bestGap) {
        bestGap = ar - hr;
        upset = getTeam(m.away_id).name + ' ' + m.aws + '-' + m.hs + ' ' + getTeam(m.home_id).name;
      }
    });
    var totalGoals = wm.reduce(function (s, m) { return s + (Number(m.hs) || 0) + (Number(m.aws) || 0); }, 0);
    return {
      week: maxW,
      leader: leader,
      leaderTeam: rows[0] ? getTeam(rows[0].id) : null,
      topMatch: topMatchTxt,
      topMatchHome: topMatch ? getTeam(topMatch.home_id) : null,
      topMatchAway: topMatch ? getTeam(topMatch.away_id) : null,
      topTeam: topTeamTxt,
      topTeamObj: topTeamId ? getTeam(topTeamId) : null,
      upset: upset || 'Bu hafta favoriler kazandı',
      totalGoals: totalGoals,
      matchCount: wm.length
    };
  }

  /* ── Generate 1080×1920 Weekly Highlights TikTok PNG ────── */
  function downloadWeeklyHighlightsPng() {
    var h = computeWeeklyHighlights();
    if (!h) { toast('Özet için oynanmış maç gerekli.', 1); return; }
    var runDraw = function () {
      var W = 1080, H = 1920;
      var cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d');

      ctx.fillStyle = '#060c1b';
      ctx.fillRect(0, 0, W, H);
      var g1 = ctx.createRadialGradient(220, 260, 40, 220, 260, 820);
      g1.addColorStop(0, 'rgba(14,165,233,0.42)'); g1.addColorStop(1, 'rgba(14,165,233,0)');
      ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
      var g2 = ctx.createRadialGradient(860, 1620, 40, 860, 1620, 820);
      g2.addColorStop(0, 'rgba(251,191,36,0.28)'); g2.addColorStop(1, 'rgba(251,191,36,0)');
      ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);

      function rr(x, y, w, hh, r) {
        ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r);
        ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r);
        ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
      }
      function drawCardTeam(tm, cx, cy, rad) {
        if (!tm) return;
        if (typeof window.drawBadge === 'function') { window.drawBadge(ctx, tm, cx, cy, rad); return; }
        var av = window.KRD_TEAM_AVATARS && window.KRD_TEAM_AVATARS[String(tm.id)];
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fillStyle = tm.color || '#38bdf8'; ctx.fill();
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = av && av.emoji ? (Math.round(rad * 1.08) + 'px system-ui,sans-serif') : ('800 ' + Math.round(rad * 0.7) + 'px system-ui,sans-serif');
        ctx.fillText(av && av.emoji ? av.emoji : String(tm.short || tm.name.slice(0, 3)).toUpperCase(), cx, cy + 2);
        ctx.restore();
      }
      rr(42, 42, W - 84, H - 84, 52);
      ctx.strokeStyle = 'rgba(56,189,248,0.35)'; ctx.lineWidth = 4; ctx.stroke();

      var lName = String((window.S && window.S.settings && window.S.settings.name) || 'KRD PES LİGİ').toUpperCase();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38bdf8'; ctx.font = '800 32px system-ui,sans-serif';
      ctx.fillText('🎵 TİKTOK HAFTALIK ÖZET • HAFTA ' + h.week, W / 2, 160);
      ctx.fillStyle = '#ffffff'; ctx.font = '900 66px system-ui,sans-serif';
      ctx.fillText('🏆 ' + lName.slice(0, 20), W / 2, 250);
      ctx.fillStyle = '#fde68a'; ctx.font = '800 36px system-ui,sans-serif';
      ctx.fillText('HAFTANIN EN\'LERİ', W / 2, 320);

      var cards = [
        ['👑 HAFTANIN LİDERİ', h.leader, '#fbbf24', h.leaderTeam ? [h.leaderTeam] : []],
        ['🔥 HAFTANIN MAÇI', h.topMatch, '#38bdf8', [h.topMatchHome, h.topMatchAway].filter(Boolean)],
        ['⚽ EN ÇOK GOL ATAN', h.topTeam, '#34d399', h.topTeamObj ? [h.topTeamObj] : []],
        ['😱 SÜRPRİZ SONUÇ', h.upset, '#fb7185', []]
      ];
      cards.forEach(function (c, i) {
        var y = 410 + i * 260;
        rr(86, y, W - 172, 220, 32);
        ctx.fillStyle = 'rgba(15,23,42,0.88)'; ctx.fill();
        ctx.strokeStyle = c[2]; ctx.lineWidth = 3; ctx.stroke();
        ctx.textAlign = 'left';
        ctx.fillStyle = c[2]; ctx.font = '800 30px system-ui,sans-serif';
        ctx.fillText(c[0], 130, y + 72);
        var txtX = 130;
        if (c[3].length === 1) {
          drawCardTeam(c[3][0], 162, y + 144, 34);
          txtX = 216;
        } else if (c[3].length === 2) {
          drawCardTeam(c[3][0], 158, y + 144, 30);
          drawCardTeam(c[3][1], 210, y + 144, 30);
          txtX = 260;
        }
        ctx.fillStyle = '#f8fafc'; ctx.font = '900 42px system-ui,sans-serif';
        ctx.fillText(String(c[1]).slice(0, txtX > 130 ? 25 : 30), txtX, y + 156);
      });

      rr(86, 1480, W - 172, 180, 28);
      ctx.fillStyle = 'rgba(56,189,248,0.12)'; ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e0f2fe'; ctx.font = '900 42px system-ui,sans-serif';
      ctx.fillText('H' + h.week + ': ' + h.matchCount + ' MAÇ  •  ' + h.totalGoals + ' GOL', W / 2, 1585);
      ctx.fillStyle = '#94a3b8'; ctx.font = '700 28px system-ui,sans-serif';
      ctx.fillText(lName + ' • RESMİ HAFTALIK KART', W / 2, H - 100);

      var fname = 'krd-hafta-' + h.week + '-enleri.png';
      if (typeof window.krdSavePngSmart === 'function') window.krdSavePngSmart(cv, fname);
      else {
        var a = document.createElement('a'); a.download = fname; a.href = cv.toDataURL('image/png', 1.0); a.click();
      }
    };
    if (typeof window.krdPreloadAvatarImages === 'function') window.krdPreloadAvatarImages(runDraw);
    else runDraw();
  }

  /* ── Head-to-Head Modal ─────────────────────────────────── */
  function computeH2H(idA, idB) {
    if (!hasS() || !idA || !idB || Number(idA) === Number(idB)) return null;
    var ms = window.S.matches.filter(function (m) {
      if (!m.played) return false;
      var h = Number(m.home_id), a = Number(m.away_id);
      return (h === Number(idA) && a === Number(idB)) || (h === Number(idB) && a === Number(idA));
    }).sort(function (a, b) { return (Number(b.week) - Number(a.week)) || (Number(b.id) - Number(a.id)); });
    var wA = 0, wB = 0, dr = 0, gA = 0, gB = 0, bestDiff = -1, bestTxt = '-';
    ms.forEach(function (m) {
      var aHome = Number(m.home_id) === Number(idA);
      var sA = Number(aHome ? m.hs : m.aws) || 0;
      var sB = Number(aHome ? m.aws : m.hs) || 0;
      gA += sA; gB += sB;
      if (sA > sB) wA++; else if (sB > sA) wB++; else dr++;
      var diff = Math.abs(sA - sB);
      if (diff > bestDiff) {
        bestDiff = diff;
        bestTxt = getTeam(m.home_id).name + ' ' + m.hs + '-' + m.aws + ' ' + getTeam(m.away_id).name;
      }
    });
    return { total: ms.length, wA: wA, wB: wB, dr: dr, gA: gA, gB: gB, bestTxt: bestTxt, last3: ms.slice(0, 3) };
  }

  window.krdOpenH2H = function (preA, preB) {
    if (!hasS() || window.S.teams.length < 2) { toast('En az 2 takım gerekli.', 1); return; }
    var old = document.getElementById('krdH2HModal');
    if (old) old.remove();
    var tA = preA || window.S.teams[0].id;
    var tB = preB || window.S.teams[1].id;
    var opts = function (sel) {
      return window.S.teams.map(function (t) {
        return '<option value="' + t.id + '"' + (Number(t.id) === Number(sel) ? ' selected' : '') + '>' + esc(t.name) + '</option>';
      }).join('');
    };
    var modal = document.createElement('div');
    modal.id = 'krdH2HModal';
    modal.className = 'krdp-modal';
    modal.innerHTML =
      '<div class="krdp-mbox">' +
      '<div class="krdp-head"><div class="krdp-title">⚔️ İkili Rekabet (Head-to-Head)</div><button type="button" class="krdp-btn dng sm" id="krdH2HClose">✕ Kapat</button></div>' +
      '<div class="krdp-grid2" style="margin-bottom:10px">' +
      '<select class="krdp-sel" id="krdH2HA">' + opts(tA) + '</select>' +
      '<select class="krdp-sel" id="krdH2HB">' + opts(tB) + '</select>' +
      '</div><div id="krdH2HBody"></div></div>';
    document.body.appendChild(modal);

    function draw() {
      var a = modal.querySelector('#krdH2HA').value;
      var b = modal.querySelector('#krdH2HB').value;
      var res = computeH2H(a, b);
      var box = modal.querySelector('#krdH2HBody');
      if (!res) { box.innerHTML = '<div class="krdp-sub">İki farklı takım seç.</div>'; return; }
      if (!res.total) { box.innerHTML = '<div class="krdp-sub">Bu iki takım henüz resmi maç oynamadı.</div>'; return; }
      box.innerHTML =
        '<div class="krdp-grid4" style="margin-bottom:10px">' +
        '<div class="krdp-stat"><div class="k">' + esc(getTeam(a).name) + '</div><div class="v">' + res.wA + ' Galibiyet</div></div>' +
        '<div class="krdp-stat"><div class="k">Berabere</div><div class="v">' + res.dr + ' Maç</div></div>' +
        '<div class="krdp-stat"><div class="k">' + esc(getTeam(b).name) + '</div><div class="v">' + res.wB + ' Galibiyet</div></div>' +
        '<div class="krdp-stat"><div class="k">Toplam Gol</div><div class="v">' + res.gA + ' - ' + res.gB + '</div></div>' +
        '</div>' +
        '<div class="krdp-stat" style="margin-bottom:8px"><div class="k">En Farklı Skor</div><div class="v">' + esc(res.bestTxt) + '</div></div>' +
        '<div class="krdp-sub" style="margin-bottom:4px">Son 3 Karşılaşma</div>' +
        res.last3.map(function (m) {
          return '<div class="krdp-stat" style="margin-bottom:5px;display:flex;justify-content:space-between;align-items:center">' +
            '<span class="krdp-sub">H' + m.week + '</span>' +
            '<b style="font-size:12px">' + esc(getTeam(m.home_id).name) + ' ' + m.hs + ' - ' + m.aws + ' ' + esc(getTeam(m.away_id).name) + '</b></div>';
        }).join('');
    }
    modal.querySelector('#krdH2HA').addEventListener('change', draw);
    modal.querySelector('#krdH2HB').addEventListener('change', draw);
    modal.querySelector('#krdH2HClose').addEventListener('click', function () { modal.remove(); });
    modal.addEventListener('click', function (e) { if (e.target === modal) modal.remove(); });
    draw();
  };

  /* ── Admin Command Suite Modal (Features 6-11) ──────────── */
  function loadAdminExtras(cb) {
    Promise.all([
      apiCall('GET', '/api/admin/push-teams').catch(function () { return { teams: {} }; }),
      apiCall('GET', '/api/admin/snapshots').catch(function () { return { snapshots: [] }; }),
      apiCall('GET', '/api/admin/report').catch(function () { return null; })
    ]).then(function (arr) {
      PUSH_TEAMS = (arr[0] && arr[0].teams) || {};
      SNAPSHOTS = (arr[1] && arr[1].snapshots) || [];
      REPORT = arr[2] || null;
      if (cb) cb();
    });
  }

  function simulateStandingsWithPenalty(teamId, deltaPts) {
    var before = getStandings().map(function (r, idx) {
      return { id: Number(r.id), name: r.name, pts: Number(r.pts) || 0, gd: Number(r.gd) || 0, rank: idx + 1 };
    });
    var after = before.map(function (r) {
      return Object.assign({}, r, { pts: r.pts + (Number(r.id) === Number(teamId) ? Number(deltaPts) : 0) });
    }).sort(function (a, b) {
      return (b.pts - a.pts) || (b.gd - a.gd);
    });
    var changes = [];
    after.forEach(function (r, i) {
      var prev = before.find(function (x) { return x.id === r.id; });
      if (prev && prev.rank !== (i + 1)) {
        changes.push({ name: r.name, from: prev.rank, to: i + 1, pts: r.pts });
      }
    });
    return changes;
  }

  function getCurrentWeek() {
    var w = Number((window.S && window.S.settings && window.S.settings.week) || 1);
    if (hasS()) {
      var unplayed = window.S.matches.filter(function (m) { return !m.played; });
      if (unplayed.length) {
        var hasUnplayedInW = unplayed.some(function (m) { return (Number(m.week) || 1) === w; });
        if (!hasUnplayedInW) {
          var minW = Math.min.apply(null, unplayed.map(function (m) { return Number(m.week) || 1; }));
          if (minW > 0) return minW;
        }
      }
    }
    return w > 0 ? w : 1;
  }

  window.krdOpenTeamLogoQuick = function (teamId) {
    window.krdOpenAdminProSuite('logos', teamId);
  };

  window.krdOpenAdminProSuite = function (startTab, focusTeamId) {
    var old = document.getElementById('krdAdminProModal');
    if (old) old.remove();
    ADMIN_OPEN = true;

    var modal = document.createElement('div');
    modal.id = 'krdAdminProModal';
    modal.className = 'krdp-modal';
    var box = document.createElement('div');
    box.className = 'krdp-mbox';
    box.style.maxWidth = '640px';
    modal.appendChild(box);
    document.body.appendChild(modal);

    var curTab = startTab || 'quick';
    var qScores = {};

    function renderBox() {
      var curW = getCurrentWeek();
      var unplayed = (hasS() ? window.S.matches : []).filter(function (m) { return !m.played; });
      var overdue = unplayed.filter(function (m) { return (Number(m.week) || 1) <= curW; });
      var weekMatches = unplayed.filter(function (m) { return (Number(m.week) || 1) === curW; });
      if (!weekMatches.length) weekMatches = unplayed.slice(0, 6);

      var html =
        '<div class="krdp-head">' +
        '<div class="krdp-title">🛠️ Yönetici Pro Merkezi</div>' +
        '<button type="button" class="krdp-btn dng sm" id="krdAdmClose">✕ Kapat</button></div>' +
        '<div class="krdp-actions" style="margin-bottom:10px">' +
        '<button type="button" class="krdp-btn sm ' + (curTab === 'quick' ? 'pri' : '') + '" data-tab="quick">⚡ Hızlı Skor</button>' +
        '<button type="button" class="krdp-btn sm ' + (curTab === 'overdue' ? 'pri' : '') + '" data-tab="overdue">⏰ Geciken (' + overdue.length + ')</button>' +
        '<button type="button" class="krdp-btn sm ' + (curTab === 'penalty' ? 'pri' : '') + '" data-tab="penalty">⚖️ Ceza Ön İzleme</button>' +
        '<button type="button" class="krdp-btn sm ' + (curTab === 'backup' ? 'pri' : '') + '" data-tab="backup">💾 Yedek / Geri Al</button>' +
        '<button type="button" class="krdp-btn sm ' + (curTab === 'devices' ? 'pri' : '') + '" data-tab="devices">📱 Cihaz Özeti</button>' +
        '<button type="button" class="krdp-btn sm ' + (curTab === 'report' ? 'pri' : '') + '" data-tab="report">📊 Özet & Karne</button>' +
        '<button type="button" class="krdp-btn sm ' + (curTab === 'logos' ? 'pri' : '') + '" data-tab="logos">🎨 Logolar</button>' +
        '<button type="button" class="krdp-btn sm ' + (curTab === 'group' ? 'pri' : '') + '" data-tab="group">📢 Hızlı Grup</button>' +
        '</div>';

      if (curTab === 'quick') {
        html += '<div class="krdp-sub" style="margin-bottom:6px">Hafta ' + curW + ' oynanmamış maçları — tek ekrandan gir & bildir:</div>' +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:8px">' +
          '<label style="font-size:11.5px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;flex-shrink:0;color:#e2e8f0;font-weight:700"><input type="checkbox" id="krdQNotify" checked style="width:auto;margin:0"> Lider bilgisiyle push gönder</label>' +
          '<input class="krdp-inp" id="krdQImg" placeholder="Opsiyonel görsel URL (https://...)" style="flex:1;min-width:190px">' +
          '</div>';
        if (!weekMatches.length) {
          html += '<div class="krdp-stat">🎉 Oynanmamış maç kalmadı!</div>';
        } else {
          weekMatches.forEach(function (m) {
            if (!qScores[m.id]) qScores[m.id] = { hs: Number(m.hs) || 0, aws: Number(m.aws) || 0 };
            var sc = qScores[m.id];
            html +=
              '<div class="krdp-qrow" data-mid="' + m.id + '">' +
              '<div class="krdp-qteam r">' + esc(getTeam(m.home_id).name) + '</div>' +
              '<div class="krdp-qscore">' +
              '<button type="button" class="krdp-qpm" data-d="-1" data-k="hs">-</button>' +
              '<span class="krdp-qnum" id="kq_h_' + m.id + '">' + sc.hs + '</span>' +
              '<button type="button" class="krdp-qpm" data-d="1" data-k="hs">+</button>' +
              '<span style="color:#64748b;font-weight:900">-</span>' +
              '<button type="button" class="krdp-qpm" data-d="-1" data-k="aws">-</button>' +
              '<span class="krdp-qnum" id="kq_a_' + m.id + '">' + sc.aws + '</span>' +
              '<button type="button" class="krdp-qpm" data-d="1" data-k="aws">+</button>' +
              '</div>' +
              '<div class="krdp-qteam">' + esc(getTeam(m.away_id).name) + '</div>' +
              '<div style="grid-column:1 / -1;display:flex;justify-content:space-between;align-items:center;margin-top:4px">' +
              '<span class="krdp-pill">H' + m.week + '</span>' +
              '<button type="button" class="krdp-btn ok sm krdp-qsave" data-mid="' + m.id + '">✅ Kaydet & Bildir</button>' +
              '</div></div>';
          });
        }
      } else if (curTab === 'overdue') {
        html += '<div class="krdp-sub" style="margin-bottom:8px">Hafta ' + curW + ' ve öncesinde oynanmamış maçlar:</div>';
        if (!overdue.length) {
          html += '<div class="krdp-stat">✅ Geciken maç yok.</div>';
        } else {
          overdue.forEach(function (m) {
            var hName = getTeam(m.home_id).name;
            var aName = getTeam(m.away_id).name;
            html += '<div class="krdp-stat" style="margin-bottom:7px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
              '<div><span class="krdp-pill red" style="margin-right:5px">H' + m.week + ' Gecikti</span> <b>' + esc(hName) + ' vs ' + esc(aName) + '</b></div>' +
              '<button type="button" class="krdp-btn pri sm krdp-remind" data-h="' + m.home_id + '" data-a="' + m.away_id + '" data-w="' + m.week + '">🔔 Hatırlatma Gönder</button>' +
              '</div>';
          });
        }
      } else if (curTab === 'penalty') {
        var teamOpts = (hasS() ? window.S.teams : []).map(function (t) {
          return '<option value="' + t.id + '">' + esc(t.name) + '</option>';
        }).join('');
        html += '<div class="krdp-sub" style="margin-bottom:8px">Puan silme/ekleme kararından önce tablodaki sıra değişimini ön izle:</div>' +
          '<div class="krdp-grid2" style="margin-bottom:8px">' +
          '<select class="krdp-sel" id="krdPenTeam">' + teamOpts + '</select>' +
          '<input class="krdp-inp" id="krdPenPts" type="number" value="-3" min="-20" max="20"></div>' +
          '<input class="krdp-inp" id="krdPenReason" placeholder="Sebep (ör: Hükmen 3-0)" style="margin-bottom:8px">' +
          '<div id="krdPenPreview" class="krdp-stat" style="margin-bottom:8px"></div>' +
          '<div class="krdp-actions">' +
          '<button type="button" class="krdp-btn dng sm" id="krdPenApply">⚖️ Kararı Uygula</button>' +
          (LAST_PENALTY_BACKUP ? '<button type="button" class="krdp-btn sm" id="krdPenUndo">↩️ Son Kararı Geri Al</button>' : '') +
          '</div>';
      } else if (curTab === 'backup') {
        html += '<div class="krdp-actions" style="margin-bottom:10px">' +
          '<input class="krdp-inp" id="krdSnapLabel" placeholder="Yedek notu (ör: H4 skorlar öncesi)" style="flex:1;min-width:170px">' +
          '<button type="button" class="krdp-btn ok sm" id="krdSnapSave">💾 Şimdi Yedekle</button></div>';
        if (!SNAPSHOTS.length) {
          html += '<div class="krdp-stat">Henüz kayıtlı yedek yok. Skor girmeden önce tek tıkla yedek alabilirsin.</div>';
        } else {
          SNAPSHOTS.forEach(function (s) {
            var dt = '';
            try { dt = new Date(s.ts).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) {}
            html += '<div class="krdp-stat" style="margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
              '<div><b>' + esc(s.label) + '</b><div class="krdp-sub">' + esc(dt) + ' • ' + s.matchCount + ' maç • ' + s.penaltyCount + ' ceza</div></div>' +
              '<button type="button" class="krdp-btn sm krdp-snap-restore" data-sid="' + esc(s.id) + '">↩️ Geri Yükle</button></div>';
          });
        }
      } else if (curTab === 'devices') {
        var totalFcm = 0, totalWeb = 0, zeroCount = 0;
        var rowsHtml = (hasS() ? window.S.teams : []).map(function (t) {
          var d = PUSH_TEAMS[String(t.id)] || { fcm: 0, web: 0, total: 0 };
          totalFcm += Number(d.fcm) || 0; totalWeb += Number(d.web) || 0;
          if (!d.total) zeroCount++;
          return '<tr><td><b>' + esc(t.name) + '</b></td><td>' + (d.fcm || 0) + '</td><td>' + (d.web || 0) + '</td><td>' +
            (d.total ? '<span class="krdp-pill grn">' + d.total + ' Aktif</span>' : '<span class="krdp-pill red">Yok</span>') + '</td></tr>';
        }).join('');
        html += '<div class="krdp-grid4" style="margin-bottom:10px">' +
          '<div class="krdp-stat"><div class="k">APK (FCM)</div><div class="v">' + totalFcm + ' Cihaz</div></div>' +
          '<div class="krdp-stat"><div class="k">Web Push</div><div class="v">' + totalWeb + ' Cihaz</div></div>' +
          '<div class="krdp-stat"><div class="k">Toplam</div><div class="v">' + (totalFcm + totalWeb) + ' Cihaz</div></div>' +
          '<div class="krdp-stat"><div class="k">Bildirimsiz</div><div class="v">' + zeroCount + ' Takım</div></div></div>' +
          '<table class="krdp-tbl"><thead><tr><th>Takım</th><th>APK</th><th>Web</th><th>Durum</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>';
      } else if (curTab === 'logos') {
        var presets = ['🦅', '🦁', '🐺', '👑', '🔥', '⚡', '🛡️', '⚽', '🌟', '🎯', '💀', '🐉'];
        html += '<div class="krdp-sub" style="margin-bottom:8px">Her takım için renge ek olarak <b>emoji</b> veya <b>logo/resim</b> ekle. Resimler otomatik 128×128 optimize edilir.</div>';
        (hasS() ? window.S.teams : []).forEach(function (t) {
          var av = (window.KRD_TEAM_AVATARS && window.KRD_TEAM_AVATARS[String(t.id)]) || { emoji: '', img: '' };
          var prevHtml = av.img
            ? '<img src="' + esc(av.img) + '" style="width:100%;height:100%;object-fit:cover;border-radius:50%">'
            : (av.emoji ? '<span style="font-size:20px;line-height:1">' + esc(av.emoji) + '</span>' : '<span style="font-size:11px;font-weight:900;color:#fff">' + esc((t.short || t.name.slice(0, 3)).toUpperCase()) + '</span>');
          html +=
            '<div class="krdp-stat krdp-logo-row" data-tid="' + t.id + '" style="margin-bottom:8px;display:grid;gap:6px">' +
            '<div style="display:flex;align-items:center;gap:8px">' +
            '<div class="krdp-logo-prev" style="width:36px;height:36px;border-radius:50%;background:' + esc(t.color || '#38bdf8') + ';display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0;border:2px solid rgba(255,255,255,.22)">' + prevHtml + '</div>' +
            '<b style="font-size:12.5px;flex:1">' + esc(t.name) + '</b>' +
            '<button type="button" class="krdp-btn ok sm krdp-logo-save">💾 Kaydet</button>' +
            '<button type="button" class="krdp-btn dng sm krdp-logo-clr">🗑️</button>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:84px 1fr;gap:6px">' +
            '<input class="krdp-inp krdp-logo-emoji" placeholder="Emoji" value="' + esc(av.emoji || '') + '">' +
            '<input class="krdp-inp krdp-logo-url" placeholder="Resim URL (https://...) veya aşağıdan seç" value="' + esc(av.img && av.img.indexOf('data:') !== 0 ? av.img : '') + '">' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap">' +
            presets.map(function (em) { return '<button type="button" class="krdp-logo-pick" data-em="' + em + '">' + em + '</button>'; }).join('') +
            '<label class="krdp-btn sm" style="margin-left:auto;cursor:pointer">📁 Resim Seç<input type="file" accept="image/*" class="krdp-logo-file" style="display:none"></label>' +
            '</div></div>';
        });
      } else if (curTab === 'group') {
        var rowsG = getStandings();
        var topMsg = '⚽ *KRD E Football Ligi — Güncel Puan Durumu*\n\n' +
          rowsG.map(function (r, idx) {
            return (idx + 1) + '. *' + r.name + '* — ' + r.pts + 'P (O:' + r.p + ' Av:' + (r.gd > 0 ? '+' : '') + r.gd + ')';
          }).join('\n') +
          '\n\n🌐 Canlı takip: https://krd-ligi.vercel.app';
        var quickMsgs = [
          ['⚽ Maçlar Başlıyor', 'H' + curW + ' maçları başlıyor! Rakiplerinizle anlaşıp sahaya çıkın.'],
          ['⏰ Skorları Gönderin', 'Oynanan maçların skorlarını ve ekran görüntülerini gruba iletin.'],
          ['📊 Puan Durumu Güncellendi', 'Canlı puan durumu ve istatistikler güncellendi. Sıranı kontrol et!'],
          ['🏁 Hafta Kapandı', 'H' + curW + ' tamamlandı! Haftanın En\'leri ve TikTok kartı yayında.']
        ];
        html += '<div class="krdp-sub" style="margin-bottom:8px">Tek tıkla WhatsApp grubu için hazır metin kopyala veya tüm cihazlara hızlı duyuru at:</div>' +
          '<div class="krdp-stat" style="margin-bottom:10px">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px"><b>📋 WhatsApp Puan Tablosu</b><button type="button" class="krdp-btn ok sm" id="krdpCopyWa">Kopyala</button></div>' +
          '<pre id="krdpWaText" style="margin:0;white-space:pre-wrap;font-size:11px;color:#cbd5e1;font-family:inherit;max-height:150px;overflow:auto">' + esc(topMsg) + '</pre></div>' +
          '<div class="krdp-grid2">' +
          quickMsgs.map(function (qm, idx) {
            return '<button type="button" class="krdp-btn pri sm krdp-qpush" data-qi="' + idx + '" data-qt="' + esc(qm[0]) + '" data-qb="' + esc(qm[1]) + '">' + esc(qm[0]) + '</button>';
          }).join('') + '</div>';
      } else if (curTab === 'report') {
        if (!REPORT) {
          html += '<div class="krdp-stat">Rapor yükleniyor...</div>';
        } else {
          var ps = REPORT.pushStats || { totalPushes: 0, totalSent: 0, totalTargets: 0, totalExpired: 0, successRate: 100, recentPushes: [] };
          var rateCls = ps.successRate >= 80 ? 'grn' : (ps.successRate >= 50 ? 'gold' : 'red');
          html += '<div class="krdp-grid4" style="margin-bottom:10px">' +
            '<div class="krdp-stat"><div class="k">Bildirim Başarı</div><div class="v"><span class="krdp-pill ' + rateCls + '">%' + ps.successRate + '</span></div></div>' +
            '<div class="krdp-stat"><div class="k">İletilen / Hedef</div><div class="v">' + ps.totalSent + ' / ' + ps.totalTargets + '</div></div>' +
            '<div class="krdp-stat"><div class="k">Toplam Gönderim</div><div class="v">' + ps.totalPushes + ' Push</div></div>' +
            '<div class="krdp-stat"><div class="k">Kayıtlı Yedek</div><div class="v">' + (REPORT.snapshotCount || 0) + ' Yedek</div></div></div>';

          html += '<div class="krdp-sub" style="margin:6px 0 4px"><b>🏆 En Aktif Takımlar</b> (Oynanan maç, gol & taraftar tepkisine göre)</div>';
          var actRows = (REPORT.teamActivity || []).slice(0, 8).map(function (t, i) {
            return '<tr><td>' + (i + 1) + '. <b>' + esc(t.name) + '</b></td><td>' + t.played + '</td><td>' + t.goalsFor + '</td><td>' + t.reactions + '</td><td><span class="krdp-pill">' + t.score + '</span></td></tr>';
          }).join('');
          html += '<table class="krdp-tbl" style="margin-bottom:10px"><thead><tr><th>Takım</th><th>Maç</th><th>Gol</th><th>Tepki</th><th>Skor</th></tr></thead><tbody>' + (actRows || '<tr><td colspan="5">Veri yok</td></tr>') + '</tbody></table>';

          html += '<div class="krdp-sub" style="margin:6px 0 4px"><b>🧾 Son 10 Yönetici Hareketi</b></div>';
          var logItems = REPORT.recentLogs || [];
          if (!logItems.length) {
            html += '<div class="krdp-stat">Henüz kayıtlı yönetici hareketi yok.</div>';
          } else {
            html += logItems.map(function (l) {
              var dt = '';
              try { dt = new Date(l.time).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) {}
              return '<div class="krdp-stat" style="margin-bottom:5px;padding:6px 8px">' +
                '<div style="display:flex;justify-content:space-between;gap:6px;font-size:11px"><b style="color:#38bdf8">' + esc(l.user || 'Yönetici') + '</b><span class="krdp-sub">' + esc(dt) + '</span></div>' +
                '<div style="font-size:11.5px;color:#e2e8f0;margin-top:2px">' + esc(l.action || '-') + '</div></div>';
            }).join('');
          }
        }
      }

      box.innerHTML = html;

      box.querySelector('#krdAdmClose').addEventListener('click', function () { modal.remove(); ADMIN_OPEN = false; });
      box.querySelectorAll('[data-tab]').forEach(function (b) {
        b.addEventListener('click', function () {
          curTab = b.getAttribute('data-tab');
          if (curTab === 'devices' || curTab === 'backup' || curTab === 'report') loadAdminExtras(renderBox);
          else renderBox();
        });
      });

      if (curTab === 'quick') {
        box.querySelectorAll('.krdp-qpm').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var row = btn.closest('.krdp-qrow');
            var mid = row.getAttribute('data-mid');
            var k = btn.getAttribute('data-k');
            var d = Number(btn.getAttribute('data-d'));
            qScores[mid][k] = Math.max(0, (Number(qScores[mid][k]) || 0) + d);
            var el = box.querySelector('#kq_' + (k === 'hs' ? 'h' : 'a') + '_' + mid);
            if (el) el.textContent = qScores[mid][k];
          });
        });
        box.querySelectorAll('.krdp-qsave').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var mid = btn.getAttribute('data-mid');
            var sc = qScores[mid] || { hs: 0, aws: 0 };
            var includeLeader = !!(box.querySelector('#krdQNotify') && box.querySelector('#krdQNotify').checked);
            var pushImage = (box.querySelector('#krdQImg') && box.querySelector('#krdQImg').value.trim()) || '';
            btn.disabled = true; btn.textContent = 'Kaydediliyor...';
            apiCall('POST', '/api/admin/snapshots', { label: 'Hızlı skor öncesi (Maç #' + mid + ')' }).catch(function () {}).then(function () {
              return apiCall('PUT', '/api/admin/matches/' + mid, {
                hs: sc.hs, aws: sc.aws, played: 1,
                includeLeader: includeLeader,
                silent: !includeLeader,
                pushImage: pushImage || undefined
              });
            }).then(function () {
              toast('Skor kaydedildi!');
              refreshApp();
              setTimeout(renderBox, 350);
            }).catch(function (e) {
              btn.disabled = false; btn.textContent = '✅ Kaydet & Bildir';
              toast('Hata: ' + e.message, 1);
            });
          });
        });
      } else if (curTab === 'overdue') {
        box.querySelectorAll('.krdp-remind').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var hid = Number(btn.getAttribute('data-h'));
            var aid = Number(btn.getAttribute('data-a'));
            var w = btn.getAttribute('data-w');
            var hName = getTeam(hid).name, aName = getTeam(aid).name;
            btn.disabled = true; btn.textContent = 'Gönderiliyor...';
            var body = 'H' + w + ' maçınız (' + hName + ' vs ' + aName + ') henüz girilmedi. Lütfen en kısa sürede oynayın!';
            Promise.all([
              apiCall('POST', '/api/admin/announce', { title: '⏰ Maç Hatırlatma — KRD Ligi', body: body, teamId: hid }).catch(function () {}),
              apiCall('POST', '/api/admin/announce', { title: '⏰ Maç Hatırlatma — KRD Ligi', body: body, teamId: aid }).catch(function () {})
            ]).then(function () {
              btn.textContent = '✅ Gönderildi';
              toast('İki takıma hatırlatma bildirimi gönderildi.');
            }).catch(function () {
              btn.disabled = false; btn.textContent = '🔔 Hatırlatma Gönder';
            });
          });
        });
      } else if (curTab === 'penalty') {
        function updatePenPreview() {
          var tid = box.querySelector('#krdPenTeam').value;
          var pts = Number(box.querySelector('#krdPenPts').value) || 0;
          var changes = simulateStandingsWithPenalty(tid, pts);
          var prevEl = box.querySelector('#krdPenPreview');
          if (!changes.length) {
            prevEl.innerHTML = 'Sıralamada yer değişikliği yok (puan güncellenecek).';
          } else {
            prevEl.innerHTML = '<b>Tabloda değişecek sıralar:</b><br>' + changes.map(function (c) {
              return esc(c.name) + ': ' + c.from + '. → <b>' + c.to + '.</b> (' + c.pts + 'P)';
            }).join('<br>');
          }
        }
        box.querySelector('#krdPenTeam').addEventListener('change', updatePenPreview);
        box.querySelector('#krdPenPts').addEventListener('input', updatePenPreview);
        updatePenPreview();

        box.querySelector('#krdPenApply').addEventListener('click', function () {
          var tid = Number(box.querySelector('#krdPenTeam').value);
          var pts = Number(box.querySelector('#krdPenPts').value) || 0;
          var reason = box.querySelector('#krdPenReason').value.trim() || 'Disiplin Kurulu Kararı';
          if (!confirm(getTeam(tid).name + ' için ' + (pts > 0 ? '+' : '') + pts + ' puan uygulansın mı?')) return;
          var rawPen = (window.S && window.S.settings && window.S.settings.penalties) || '[]';
          var list = [];
          try { list = typeof rawPen === 'string' ? JSON.parse(rawPen) : rawPen; } catch (e) {}
          if (!Array.isArray(list)) list = [];
          LAST_PENALTY_BACKUP = JSON.stringify(list);
          list.push({
            id: Date.now(),
            decNo: 'KRD-P-' + String(list.length + 1).padStart(2, '0'),
            team_id: tid, pts: pts, reason: reason, sanction: pts < 0 ? 'Puan Silme' : 'Ödül Puanı',
            date: new Date().toLocaleDateString('tr-TR')
          });
          apiCall('PUT', '/api/admin/settings', { penalties: JSON.stringify(list) }).then(function () {
            toast('Karar uygulandı (Geri Al aktif).');
            refreshApp();
            setTimeout(renderBox, 350);
          }).catch(function (e) { toast('Hata: ' + e.message, 1); });
        });
        var undoBtn = box.querySelector('#krdPenUndo');
        if (undoBtn) {
          undoBtn.addEventListener('click', function () {
            if (!LAST_PENALTY_BACKUP) return;
            var backup = LAST_PENALTY_BACKUP;
            apiCall('PUT', '/api/admin/settings', { penalties: backup }).then(function () {
              LAST_PENALTY_BACKUP = null;
              toast('Son ceza kararı geri alındı!');
              refreshApp();
              setTimeout(renderBox, 350);
            }).catch(function (e) { toast('Hata: ' + e.message, 1); });
          });
        }
      } else if (curTab === 'backup') {
        box.querySelector('#krdSnapSave').addEventListener('click', function () {
          var lbl = (box.querySelector('#krdSnapLabel').value || '').trim() || ('Manuel Yedek ' + new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
          apiCall('POST', '/api/admin/snapshots', { label: lbl }).then(function () {
            toast('Yedek kaydedildi!');
            loadAdminExtras(renderBox);
          }).catch(function (e) { toast('Hata: ' + e.message, 1); });
        });
        box.querySelectorAll('.krdp-snap-restore').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var sid = btn.getAttribute('data-sid');
            if (!confirm('Tüm maç skorları ve cezalar bu yedeğe geri döndürülsün mü?')) return;
            apiCall('POST', '/api/admin/snapshots/restore', { id: sid }).then(function () {
              toast('Yedek başarıyla geri yüklendi!');
              refreshApp();
              loadAdminExtras(renderBox);
            }).catch(function (e) { toast('Hata: ' + e.message, 1); });
          });
        });
      } else if (curTab === 'logos') {
        var pendingImgs = {};
        box.querySelectorAll('.krdp-logo-row').forEach(function (row) {
          var tid = row.getAttribute('data-tid');
          var curAv = (window.KRD_TEAM_AVATARS && window.KRD_TEAM_AVATARS[String(tid)]) || {};
          if (curAv.img) pendingImgs[tid] = curAv.img;
          var prev = row.querySelector('.krdp-logo-prev');
          var emInp = row.querySelector('.krdp-logo-emoji');
          var urlInp = row.querySelector('.krdp-logo-url');
          var fileInp = row.querySelector('.krdp-logo-file');
          var tObj = getTeam(tid);

          function drawPrev() {
            var imgVal = pendingImgs[tid] || urlInp.value.trim();
            var emVal = emInp.value.trim();
            if (imgVal) prev.innerHTML = '<img src="' + esc(imgVal) + '" style="width:100%;height:100%;object-fit:cover;border-radius:50%">';
            else if (emVal) prev.innerHTML = '<span style="font-size:20px;line-height:1">' + esc(emVal) + '</span>';
            else prev.innerHTML = '<span style="font-size:11px;font-weight:900;color:#fff">' + esc((tObj.short || tObj.name.slice(0, 3)).toUpperCase()) + '</span>';
          }

          row.querySelectorAll('.krdp-logo-pick').forEach(function (pb) {
            pb.addEventListener('click', function () {
              emInp.value = pb.getAttribute('data-em');
              pendingImgs[tid] = '';
              urlInp.value = '';
              drawPrev();
            });
          });
          emInp.addEventListener('input', drawPrev);
          urlInp.addEventListener('input', function () { pendingImgs[tid] = urlInp.value.trim(); drawPrev(); });

          fileInp.addEventListener('change', function () {
            var file = fileInp.files && fileInp.files[0];
            if (!file) return;
            var reader = new FileReader();
            reader.onload = function () {
              var im = new Image();
              im.onload = function () {
                var cv = document.createElement('canvas');
                cv.width = 128; cv.height = 128;
                var ctx = cv.getContext('2d');
                var side = Math.min(im.width, im.height);
                ctx.drawImage(im, (im.width - side) / 2, (im.height - side) / 2, side, side, 0, 0, 128, 128);
                var dataUrl = '';
                try { dataUrl = cv.toDataURL('image/webp', 0.86); } catch (e) {}
                if (!dataUrl || dataUrl.indexOf('image/webp') === -1) dataUrl = cv.toDataURL('image/png', 0.9);
                pendingImgs[tid] = dataUrl;
                urlInp.value = '';
                drawPrev();
                toast('Resim hazır — Kaydet\'e bas.');
              };
              im.src = reader.result;
            };
            reader.readAsDataURL(file);
          });

          row.querySelector('.krdp-logo-save').addEventListener('click', function () {
            var emVal = emInp.value.trim();
            var imgVal = pendingImgs[tid] || urlInp.value.trim();
            apiCall('POST', '/api/admin/team-avatar', { teamId: Number(tid), emoji: emVal, img: imgVal }).then(function (r) {
              if (r && r.avatars) window.KRD_TEAM_AVATARS = r.avatars;
              toast(tObj.name + ' logosu kaydedildi!');
              refreshApp();
            }).catch(function (e) { toast('Hata: ' + e.message, 1); });
          });

          row.querySelector('.krdp-logo-clr').addEventListener('click', function () {
            emInp.value = ''; urlInp.value = ''; pendingImgs[tid] = '';
            apiCall('POST', '/api/admin/team-avatar', { teamId: Number(tid), emoji: '', img: '' }).then(function (r) {
              if (r && r.avatars) window.KRD_TEAM_AVATARS = r.avatars;
              drawPrev();
              toast(tObj.name + ' logosu temizlendi.');
              refreshApp();
            }).catch(function (e) { toast('Hata: ' + e.message, 1); });
          });
        });
        if (focusTeamId) {
          var targetRow = box.querySelector('.krdp-logo-row[data-tid="' + focusTeamId + '"]');
          if (targetRow) {
            targetRow.style.borderColor = '#38bdf8';
            targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      } else if (curTab === 'group') {
        var copyBtn = box.querySelector('#krdpCopyWa');
        if (copyBtn) {
          copyBtn.addEventListener('click', function () {
            var txt = (box.querySelector('#krdpWaText') && box.querySelector('#krdpWaText').textContent) || '';
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(txt).then(function () { toast('WhatsApp puan tablosu kopyalandı!'); }).catch(function () {});
            } else {
              var ta = document.createElement('textarea');
              ta.value = txt; document.body.appendChild(ta); ta.select();
              try { document.execCommand('copy'); toast('WhatsApp puan tablosu kopyalandı!'); } catch (e) {}
              ta.remove();
            }
          });
        }
        box.querySelectorAll('.krdp-qpush').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var t = btn.getAttribute('data-qt');
            var b = btn.getAttribute('data-qb');
            if (!confirm('"' + t + '" bildirimi tüm cihazlara gönderilsin mi?')) return;
            btn.disabled = true;
            apiCall('POST', '/api/admin/announce', { title: t + ' — KRD Ligi', body: b }).then(function () {
              toast('Hızlı duyuru gönderildi!');
              btn.disabled = false;
            }).catch(function (e) {
              btn.disabled = false;
              toast('Hata: ' + e.message, 1);
            });
          });
        });
      }
    }

    modal.addEventListener('click', function (e) { if (e.target === modal) { modal.remove(); ADMIN_OPEN = false; } });
    renderBox();
    loadAdminExtras(renderBox);
  };

  /* ── Championship & Top-4 Scenarios ─────────────────────── */
  function computeChampionshipScenarios() {
    if (!hasS()) return null;
    var rows = getStandings();
    if (rows.length < 2) return null;
    var winPts = Number((window.S.settings && window.S.settings.win) || 3) || 3;
    var unplayed = window.S.matches.filter(function (m) { return !m.played; });
    if (!unplayed.length) {
      return { title: '🏁 Sezon Tamamlandı', headline: rows[0].name + ' ' + (rows[0].pts || 0) + ' puanla sezonu zirvede bitirdi!', critical: [] };
    }
    var remByTeam = {};
    unplayed.forEach(function (m) {
      remByTeam[m.home_id] = (remByTeam[m.home_id] || 0) + 1;
      remByTeam[m.away_id] = (remByTeam[m.away_id] || 0) + 1;
    });
    var enriched = rows.map(function (r, idx) {
      var rem = remByTeam[r.id] || 0;
      var pts = Number(r.pts) || 0;
      return { id: Number(r.id), name: r.name, rank: idx + 1, pts: pts, rem: rem, maxPts: pts + rem * winPts };
    });
    var leader = enriched[0];
    var rivals = enriched.slice(1);
    var canCatch = rivals.filter(function (t) { return t.maxPts >= leader.pts; });
    var curW = getCurrentWeek();
    var weekMatches = unplayed.filter(function (m) { return (Number(m.week) || 1) === curW; });
    var headline = '';
    if (!canCatch.length) {
      headline = '🏆 ' + leader.name + ' matematiksel olarak şampiyon!';
    } else {
      var leaderPlays = weekMatches.some(function (m) { return Number(m.home_id) === leader.id || Number(m.away_id) === leader.id; });
      var threatsAfterWin = rivals.filter(function (t) { return t.maxPts >= leader.pts + winPts; });
      if (leaderPlays && threatsAfterWin.length === 0) {
        headline = '🔥 Bu hafta ' + leader.name + ' kazanırsa matematiksel olarak şampiyon!';
      } else if (leaderPlays && threatsAfterWin.length === 1) {
        var r1 = threatsAfterWin[0];
        var r1Plays = weekMatches.some(function (m) { return Number(m.home_id) === r1.id || Number(m.away_id) === r1.id; });
        if (r1Plays && (r1.maxPts - winPts) < (leader.pts + winPts)) {
          headline = '🔥 Bu hafta ' + leader.name + ' kazanır ve ' + r1.name + ' kaybederse matematiksel olarak şampiyon!';
        }
      }
      if (!headline) {
        var bestRival = rivals[0];
        var gap = leader.pts - bestRival.pts;
        headline = leader.name + ' zirvede (' + leader.pts + 'P, maks ' + leader.maxPts + 'P). En yakın takipçi ' + bestRival.name + ' (' + gap + 'P fark, maks ' + bestRival.maxPts + 'P).';
      }
    }
    var fourthPts = enriched[3] ? enriched[3].pts : enriched[enriched.length - 1].pts;
    var rankById = {};
    enriched.forEach(function (t) { rankById[t.id] = t; });
    var critical = unplayed.filter(function (m) {
      var h = rankById[Number(m.home_id)], a = rankById[Number(m.away_id)];
      if (!h || !a) return false;
      return h.maxPts >= fourthPts && a.maxPts >= fourthPts && (h.rank <= 6 && a.rank <= 6);
    }).sort(function (a, b) {
      var sa = (rankById[Number(a.home_id)].rank + rankById[Number(a.away_id)].rank);
      var sb = (rankById[Number(b.home_id)].rank + rankById[Number(b.away_id)].rank);
      return sa - sb || (Number(a.week) - Number(b.week));
    }).slice(0, 3).map(function (m) {
      return 'H' + m.week + ' · ' + getTeam(m.home_id).name + ' vs ' + getTeam(m.away_id).name;
    });
    return { title: '🧮 Sezon Sonu Şampiyonluk Senaryoları', headline: headline, critical: critical };
  }

  /* ── Inject Top Player Hub (My Team + Weekly Highlights + H2H + Admin Button) ── */
  function buildHubHtml() {
    var rows = getStandings();
    var myTeam = getActiveTeam();
    var hl = computeWeeklyHighlights();
    var scen = computeChampionshipScenarios();
    var adminOn = isAdminMode();
    var html = '';

    if (myTeam) {
      var myRowIdx = rows.findIndex(function (r) { return Number(r.id) === Number(myTeam.id); });
      var myRow = myRowIdx >= 0 ? rows[myRowIdx] : { pts: 0, p: 0, gd: 0 };
      var myForm = computeTeamForm(myTeam.id);
      var leaderPts = rows[0] ? (Number(rows[0].pts) || 0) : 0;
      var gap = myRowIdx === 0 ? 'Lidersin 👑' : ((leaderPts - (Number(myRow.pts) || 0)) + 'P fark');
      var nextM = window.S.matches
        .filter(function (m) { return !m.played && (Number(m.home_id) === Number(myTeam.id) || Number(m.away_id) === Number(myTeam.id)); })
        .sort(function (a, b) { return (Number(a.week) - Number(b.week)) || (Number(a.id) - Number(b.id)); })[0];
      var nextTxt = nextM
        ? ('H' + nextM.week + ' vs ' + getTeam(Number(nextM.home_id) === Number(myTeam.id) ? nextM.away_id : nextM.home_id).name)
        : 'Kalan maç yok';
      var dots = myForm.form.map(function (c) { return '<span class="krdp-dot ' + c + '">' + c + '</span>'; }).join('');
      var bdg = myForm.badges.map(function (b) { return '<span class="krdp-pill ' + b.cls + '">' + esc(b.label) + '</span>'; }).join(' ');

      html +=
        '<div class="krdp-card krdp-myteam-hero">' +
        '<div class="krdp-head">' +
        '<div class="krdp-title">👕 Takımım: ' + esc(myTeam.name) + '</div>' +
        '<div class="krdp-actions">' +
        '<span class="krdp-pill gold">' + (myRowIdx >= 0 ? (myRowIdx + 1) + '. Sıra' : '-') + ' • ' + (myRow.pts || 0) + 'P</span>' +
        '<span class="krdp-pill">' + esc(gap) + '</span>' +
        '</div></div>' +
        '<div class="krdp-grid2">' +
        '<div class="krdp-stat"><div class="k">Sıradaki Maçın</div><div class="v">' + esc(nextTxt) + '</div></div>' +
        '<div class="krdp-stat"><div class="k">Son Form</div><div class="v"><span class="krdp-form-dots">' + (dots || '-') + '</span></div></div>' +
        '</div>' +
        (bdg ? '<div class="krdp-actions" style="margin-top:7px">' + bdg + '</div>' : '') +
        '</div>';
    }

    if (hl) {
      html +=
        '<div class="krdp-card">' +
        '<div class="krdp-head">' +
        '<div class="krdp-title">✨ Haftanın En\'leri <span class="krdp-pill">H' + hl.week + '</span></div>' +
        '<div class="krdp-actions">' +
        '<button type="button" class="krdp-btn pri sm" id="krdpWkPngBtn">📱 TikTok Haftalık Kart</button>' +
        '<button type="button" class="krdp-btn sm" id="krdpH2HBtn">⚔️ İkili Rekabet</button>' +
        (adminOn ? '<button type="button" class="krdp-btn ok sm" id="krdpAdmBtn">🛠️ Yönetici Pro</button>' : '') +
        '</div></div>' +
        '<div class="krdp-grid4">' +
        '<div class="krdp-stat"><div class="k">👑 Lider</div><div class="v">' + esc(hl.leader) + '</div></div>' +
        '<div class="krdp-stat"><div class="k">🔥 Haftanın Maçı</div><div class="v">' + esc(hl.topMatch) + '</div></div>' +
        '<div class="krdp-stat"><div class="k">⚽ Gol Makinesi</div><div class="v">' + esc(hl.topTeam) + '</div></div>' +
        '<div class="krdp-stat"><div class="k">😱 Sürpriz</div><div class="v">' + esc(hl.upset) + '</div></div>' +
        '</div></div>';
    } else if (hasS()) {
      html +=
        '<div class="krdp-card"><div class="krdp-head">' +
        '<div class="krdp-title">⚡ KRD Pro Araçlar</div>' +
        '<div class="krdp-actions">' +
        '<button type="button" class="krdp-btn sm" id="krdpH2HBtn">⚔️ İkili Rekabet</button>' +
        (adminOn ? '<button type="button" class="krdp-btn ok sm" id="krdpAdmBtn">🛠️ Yönetici Pro</button>' : '') +
        '</div></div></div>';
    }
    if (scen) {
      html += '<div class="krdp-card krdp-scen-box">' +
        '<div class="krdp-head"><div class="krdp-title">' + esc(scen.title) + '</div></div>' +
        '<div style="font-size:12px;font-weight:800;color:#fef3c7;line-height:1.45">' + esc(scen.headline) + '</div>' +
        (scen.critical.length
          ? '<div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap;align-items:center"><span class="krdp-sub">İlk 4 yarışı kritik maçlar:</span>' +
            scen.critical.map(function (c) { return '<span class="krdp-pill">' + esc(c) + '</span>'; }).join('') + '</div>'
          : '') +
        '</div>';
    }
    return html;
  }

  /* ── Decorate Standings Rows with Form Dots & Badges ────── */
  function decorateStandings() {
    if (!hasS()) return;
    var rows = getStandings();
    if (!rows.length) return;
    var trs = document.querySelectorAll('#app table tbody tr');
    trs.forEach(function (tr) {
      if (tr.getAttribute('data-krd-form') === '1') return;
      var txt = (tr.innerText || '');
      var matchTeam = rows.find(function (r) { return r.name && txt.indexOf(r.name) >= 0; });
      if (!matchTeam) return;
      var f = computeTeamForm(matchTeam.id);
      if (!f.form.length) return;
      var nameTd = tr.querySelector('td:nth-child(2)') || tr.querySelector('td');
      if (!nameTd) return;
      tr.setAttribute('data-krd-form', '1');
      var tbl = tr.closest('table');
      var hdrTxt = tbl && tbl.querySelector('thead') ? (tbl.querySelector('thead').innerText || '') : '';
      var hasSon5Col = /SON\s*5|FORM/i.test(hdrTxt);
      var compact = hasSon5Col || (window.innerWidth && window.innerWidth <= 520);
      var badgeHtml = f.badges.slice(0, 1).map(function (b) { return '<span class="krdp-pill ' + b.cls + '" style="padding:1px 5px;font-size:8.5px;line-height:1.15">' + esc(b.label) + '</span>'; }).join('');
      if (compact && !badgeHtml) return;
      var holder = document.createElement('div');
      holder.className = 'krdp-form-line';
      holder.style.cssText = 'margin-top:3px;display:flex;align-items:center;gap:3px;flex-wrap:wrap;';
      holder.innerHTML = (compact ? '' : '<span class="krdp-form-dots">' +
        f.form.map(function (c) { return '<span class="krdp-dot ' + c + '">' + c + '</span>'; }).join('') +
        '</span>') + badgeHtml;
      nameTd.appendChild(holder);
    });
  }

  /* ── Decorate Match Cards with Rematch Note + Emoji Reactions ── */
  function decorateMatchCards() {
    if (!hasS()) return;
    var cards = document.querySelectorAll('#app .m[data-week], #app .mcard');
    cards.forEach(function (card) {
      if (card.getAttribute('data-krd-pro') === '1') return;
      var mid = null;
      var html = card.innerHTML || '';
      var mm = html.match(/id\s*:\s*(\d+)/) || html.match(/matches\/(\d+)/) || html.match(/krd_hs_(\d+)/);
      if (mm) mid = Number(mm[1]);
      var mObj = mid ? window.S.matches.find(function (x) { return Number(x.id) === mid; }) : null;
      if (!mObj) return;
      card.setAttribute('data-krd-pro', '1');

      if (!mObj.played) {
        // Rövanş / ilk maç notu
        var prev = window.S.matches.find(function (x) {
          return x.played && Number(x.id) !== Number(mObj.id) &&
            ((Number(x.home_id) === Number(mObj.home_id) && Number(x.away_id) === Number(mObj.away_id)) ||
             (Number(x.home_id) === Number(mObj.away_id) && Number(x.away_id) === Number(mObj.home_id)));
        });
        if (prev) {
          var note = document.createElement('div');
          note.className = 'krdp-rematch';
          note.textContent = '🔁 Rövanş: İlk maç ' + getTeam(prev.home_id).name + ' ' + prev.hs + '-' + prev.aws + ' ' + getTeam(prev.away_id).name + ' bitmişti';
          card.appendChild(note);
        }
      } else {
        // Tek dokunuş emoji tepki barı
        var bar = document.createElement('div');
        bar.className = 'krdp-react-bar';
        bar.setAttribute('data-rmid', String(mObj.id));
        var counts = REACTIONS[String(mObj.id)] || {};
        bar.innerHTML = EMOJIS.map(function (em) {
          var cnt = Number(counts[em]) || 0;
          return '<button type="button" class="krdp-react-btn" data-em="' + em + '" data-mid="' + mObj.id + '">' + em + (cnt ? ' <span>' + cnt + '</span>' : '') + '</button>';
        }).join('');
        card.appendChild(bar);
      }
    });
  }

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('.krdp-react-btn') : null;
    if (!btn || btn.classList.contains('krdp-logo-pick')) return;
    var mid = btn.getAttribute('data-mid');
    var em = btn.getAttribute('data-em');
    if (!mid || !Number(mid) || !em) return;
    e.stopPropagation();
    btn.disabled = true;
    apiCall('POST', '/api/reactions', { matchId: Number(mid), emoji: em }).then(function (r) {
      if (r && r.counts) {
        REACTIONS[String(mid)] = r.counts;
        var bar = btn.closest('.krdp-react-bar');
        if (bar) {
          bar.innerHTML = EMOJIS.map(function (x) {
            var cnt = Number(r.counts[x]) || 0;
            return '<button type="button" class="krdp-react-btn" data-em="' + x + '" data-mid="' + mid + '">' + x + (cnt ? ' <span>' + cnt + '</span>' : '') + '</button>';
          }).join('');
        }
      }
    }).catch(function () {
      btn.disabled = false;
    });
  });

  function loadReactionsOnce() {
    if (REACTIONS_LOADED) return;
    REACTIONS_LOADED = true;
    fetch('/api/reactions', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.reactions && typeof d.reactions === 'object') {
          REACTIONS = d.reactions;
          document.querySelectorAll('.krdp-react-bar').forEach(function (bar) {
            var mid = bar.getAttribute('data-rmid');
            var c = REACTIONS[String(mid)] || {};
            bar.innerHTML = EMOJIS.map(function (em) {
              var cnt = Number(c[em]) || 0;
              return '<button type="button" class="krdp-react-btn" data-em="' + em + '" data-mid="' + mid + '">' + em + (cnt ? ' <span>' + cnt + '</span>' : '') + '</button>';
            }).join('');
          });
        }
      }).catch(function () {});
  }

  function loadAvatarsOnce() {
    if (AVATARS_LOADED) return;
    AVATARS_LOADED = true;
    fetch('/api/team-avatars', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.avatars && typeof d.avatars === 'object') {
          window.KRD_TEAM_AVATARS = d.avatars;
          if (Object.keys(d.avatars).length && typeof window.render === 'function') {
            try { window.render(); } catch (e) {}
          }
        }
      }).catch(function () {});
  }

  function shouldShowProHub() {
    var h = String(location.hash || '').toLowerCase();
    var p = String(location.pathname || '').toLowerCase();
    if (h.indexOf('krd-kontrol') !== -1 || h.indexOf('yonetici') !== -1 || p.indexOf('krd-kontrol') !== -1 || p.indexOf('yonetici') !== -1) return false;
    if (document.body && (document.body.classList.contains('krd-admin-page') || document.body.classList.contains('adm'))) return false;
    if (isAdminMode()) return false;
    if (h && h !== '#' && h !== '#anasayfa' && h !== '#ana-sayfa' && h !== '#home') return false;
    return true;
  }

  function mountAll() {
    if (!hasS()) return;
    injectCss();
    loadReactionsOnce();
    loadAvatarsOnce();

    var app = document.getElementById('app');
    if (app) {
      var hub = document.getElementById('krdProHub');
      if (!shouldShowProHub()) {
        if (hub) hub.remove();
      } else {
        if (!hub) {
          hub = document.createElement('div');
          hub.id = 'krdProHub';
          hub.className = 'krdp-wrap';
          app.insertBefore(hub, app.firstChild);
        }
        var newHtml = buildHubHtml();
        var nextHash = String(newHtml.length) + ':' + (isAdminMode() ? '1' : '0') + ':' + (getActiveTeam() ? getActiveTeam().id : '0');
        if (hub.getAttribute('data-hash') !== nextHash) {
          hub.innerHTML = newHtml;
          hub.setAttribute('data-hash', nextHash);
          var pngBtn = hub.querySelector('#krdpWkPngBtn');
          if (pngBtn) pngBtn.addEventListener('click', downloadWeeklyHighlightsPng);
          var h2hBtn = hub.querySelector('#krdpH2HBtn');
          if (h2hBtn) h2hBtn.addEventListener('click', function () { window.krdOpenH2H(); });
          var admBtn = hub.querySelector('#krdpAdmBtn');
          if (admBtn) admBtn.addEventListener('click', function () { window.krdOpenAdminProSuite(); });
        }
      }
    }
    decorateStandings();
    decorateMatchCards();
  }

  var mountTimer = null;
  function scheduleMount() {
    clearTimeout(mountTimer);
    mountTimer = setTimeout(mountAll, 140);
  }

  if (typeof window.krdOnAppMutation === 'function') {
    window.krdOnAppMutation(scheduleMount, 450);
  } else {
    document.addEventListener('DOMContentLoaded', scheduleMount);
    setInterval(scheduleMount, 2200);
  }
  setTimeout(scheduleMount, 500);
  setTimeout(scheduleMount, 1500);
})();
