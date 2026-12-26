
(function() {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let tableMode = 'all';
  let lastTableSig = '';
  let fQuery = '', fWeek = '', fTeam = '';

  function isAdminView() {
    if (typeof S === 'undefined') return true;
    const slug = (S.settings && S.settings.admin_slug) ? S.settings.admin_slug : 'krd-kontrol';
    return location.hash.startsWith('#/yonetici') || location.hash.startsWith('#/' + slug);
  }

  function getLiveMap() {
    const list = typeof window.getLiveMatches === 'function' ? window.getLiveMatches() : [];
    const map = {};
    list.forEach(x => { if (x && x.id) map[Number(x.id)] = { hs: Number(x.hs) || 0, aws: Number(x.aws) || 0 }; });
    return map;
  }

  function computeStats() {
    const teams = (S && Array.isArray(S.teams)) ? S.teams : [];
    const matches = (S && Array.isArray(S.matches)) ? S.matches : [];
    const liveMap = getLiveMap();
    const winPts = Number((S && S.settings && S.settings.win) ?? 3);
    const drawPts = Number((S && S.settings && S.settings.draw) ?? 1);
    const lossPts = Number((S && S.settings && S.settings.loss) ?? 0);

    const stats = {};
    teams.forEach(t => {
      stats[t.id] = {
        id: t.id, name: t.name, isLive: false,
        all:  { o: 0, g: 0, b: 0, m: 0, ag: 0, yg: 0, p: 0 },
        home: { o: 0, g: 0, b: 0, m: 0, ag: 0, yg: 0, p: 0 },
        away: { o: 0, g: 0, b: 0, m: 0, ag: 0, yg: 0, p: 0 },
        upcoming: []
      };
    });

    matches.forEach(m => {
      if (!stats[m.home_id] || !stats[m.away_id]) return;
      const live = !m.played ? liveMap[Number(m.id)] : null;
      if (!m.played && !live) {
        stats[m.home_id].upcoming.push({ week: m.week, oppId: m.away_id, side: 'Ev' });
        stats[m.away_id].upcoming.push({ week: m.week, oppId: m.home_id, side: 'Dep' });
        return;
      }
      const hs = live ? live.hs : Number(m.hs || 0);
      const aws = live ? live.aws : Number(m.aws || 0);
      const h = stats[m.home_id], a = stats[m.away_id];
      if (live) { h.isLive = true; a.isLive = true; }

      h.all.o++; h.home.o++; a.all.o++; a.away.o++;
      h.all.ag += hs; h.all.yg += aws; h.home.ag += hs; h.home.yg += aws;
      a.all.ag += aws; a.all.yg += hs; a.away.ag += aws; a.away.yg += hs;

      if (hs > aws) {
        h.all.g++; h.home.g++; h.all.p += winPts; h.home.p += winPts;
        a.all.m++; a.away.m++; a.all.p += lossPts; a.away.p += lossPts;
      } else if (aws > hs) {
        a.all.g++; a.away.g++; a.all.p += winPts; a.away.p += winPts;
        h.all.m++; h.home.m++; h.all.p += lossPts; h.home.p += lossPts;
      } else {
        h.all.b++; h.home.b++; h.all.p += drawPts; h.home.p += drawPts;
        a.all.b++; a.away.b++; a.all.p += drawPts; a.away.p += drawPts;
      }
    });
    return stats;
  }

  window.openKrdTeamProfile = function(teamId) {
    let modal = document.getElementById('krdTeamModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'krdTeamModal';
      modal.className = 'modal';
      modal.innerHTML = '<section class="krd-tm-card" id="krdTeamModalBody" role="dialog" aria-modal="true" aria-labelledby="krdTeamProfileTitle"></section>';
      modal.addEventListener('click', e => {
        if (e.target === modal) window.closeKrdTeamProfile();
      });
      document.body.appendChild(modal);
    }
    const stats = computeStats();
    const st = stats[teamId];
    if (!st) return;
    const team = (S.teams || []).find(t => Number(t.id) === Number(teamId)) || { id: teamId, name: st.name };
    const tMap = Object.fromEntries((S.teams || []).map(t => [t.id, t.name]));
    const ranked = Object.values(stats).sort((a, b) => (b.all.p - a.all.p) || ((b.all.ag - b.all.yg) - (a.all.ag - a.all.yg)));
    const rankMap = Object.fromEntries(ranked.map((x, i) => [x.id, i + 1]));

    const tot = Math.max(1, st.all.o);
    const wPct = Math.round((st.all.g / tot) * 100);
    const dPct = Math.round((st.all.b / tot) * 100);
    const lPct = Math.max(0, 100 - wPct - dPct);
    const currentPlayed = (S.matches || []).filter(m => m.played && (Number(m.home_id) === Number(teamId) || Number(m.away_id) === Number(teamId)))
      .sort((a, b) => Number(b.week || 0) - Number(a.week || 0) || Number(b.id) - Number(a.id));
    const playedIds = new Set((S.matches || []).filter(m => m.played).map(m => String(m.id)));
    const playerMap = new Map();
    (S.goals || []).forEach(g => {
      if (Number(g.team_id) !== Number(teamId) || !playedIds.has(String(g.match_id))) return;
      const key = String(g.player || '').trim().toLocaleLowerCase('tr-TR');
      if (!key) return;
      const row = playerMap.get(key) || { name: String(g.player || '').trim(), goals: 0, assists: 0 };
      row.goals += Number(g.goals || 0);
      row.assists += Number(g.assists || 0);
      playerMap.set(key, row);
    });
    const playerRows = Array.from(playerMap.values()).sort((a, b) => b.goals - a.goals || b.assists - a.assists || a.name.localeCompare(b.name, 'tr'));
    const recentHtml = currentPlayed.slice(0, 6).map(m => {
      const isHome = Number(m.home_id) === Number(teamId);
      const opponentId = isHome ? m.away_id : m.home_id;
      const opponent = tMap[opponentId] || 'Rakip';
      const forGoals = Number(isHome ? m.hs : m.aws) || 0;
      const againstGoals = Number(isHome ? m.aws : m.hs) || 0;
      const result = forGoals > againstGoals ? 'G' : forGoals < againstGoals ? 'M' : 'B';
      return `<div class="krd-team-result ${result === 'G' ? 'win' : result === 'M' ? 'loss' : 'draw'}"><span>H${Number(m.week) || 1} · ${isHome ? 'EV' : 'DEP'}</span><b>${forGoals}–${againstGoals}</b><span>${esc(opponent)}</span><i>${result}</i></div>`;
    }).join('');
    const archiveRows = (S.archives || []).map(ar => {
      let snap;
      try { snap = JSON.parse(ar.data || '[]'); } catch { snap = []; }
      const archivedStandings = Array.isArray(snap) ? snap : (Array.isArray(snap.standings) ? snap.standings : []);
      const archivedTeams = !Array.isArray(snap) && Array.isArray(snap.teams) ? snap.teams : [];
      const archivedTeam = archivedTeams.find(t => Number(t.id) === Number(teamId)) || archivedTeams.find(t => String(t.name || '').trim().toLocaleLowerCase('tr-TR') === String(team.name || '').trim().toLocaleLowerCase('tr-TR'));
      const archivedRow = archivedStandings.find(r => Number(r.id) === Number(teamId)) || archivedStandings.find(r => String(r.name || '').trim().toLocaleLowerCase('tr-TR') === String((archivedTeam && archivedTeam.name) || team.name).trim().toLocaleLowerCase('tr-TR'));
      if (!archivedRow) return '';
      const historicalTeams = Object.fromEntries(archivedTeams.map(t => [Number(t.id), t.name]));
      const historicalMatches = !Array.isArray(snap) && Array.isArray(snap.matches) ? snap.matches : [];
      const matchesForTeam = historicalMatches.filter(m => m.played && (Number(m.home_id) === Number((archivedTeam || team).id) || Number(m.away_id) === Number((archivedTeam || team).id)))
        .sort((a, b) => Number(b.week || 0) - Number(a.week || 0) || Number(b.id) - Number(a.id)).slice(0, 3);
      const archivedResults = matchesForTeam.map(m => {
        const isHome = Number(m.home_id) === Number((archivedTeam || team).id);
        const gf = Number(isHome ? m.hs : m.aws) || 0;
        const ga = Number(isHome ? m.aws : m.hs) || 0;
        const mark = gf > ga ? 'G' : gf < ga ? 'M' : 'B';
        return `<span class="krd-team-history-result ${mark === 'G' ? 'win' : mark === 'M' ? 'loss' : 'draw'}">H${Number(m.week) || 1} ${gf}–${ga} ${esc(historicalTeams[Number(isHome ? m.away_id : m.home_id)] || 'Rakip')}</span>`;
      }).join('');
      return `<article class="krd-team-history-card"><div class="krd-team-history-head"><b>${esc(ar.season || 'Önceki sezon')}</b><span>${esc(ar.champion || '')} şampiyon</span></div><div class="krd-team-history-stats"><b>${Number(archivedRow.pts) || 0} P</b><span>${Number(archivedRow.p) || 0} maç</span><span>${Number(archivedRow.w) || 0}G · ${Number(archivedRow.d) || 0}B · ${Number(archivedRow.l) || 0}M</span><span>Av ${Number(archivedRow.gd) > 0 ? '+' : ''}${Number(archivedRow.gd) || 0}</span></div>${archivedResults ? `<div class="krd-team-history-results">${archivedResults}</div>` : '<small class="krd-team-history-legacy">Bu sezon için eski maç sonuçları arşivlenmemiş.</small>'}</article>`;
    }).filter(Boolean).slice(0, 4).join('');
    const rank = Number(rankMap[teamId]) || '-';
    const currentSeason = String((S.settings && S.settings.season) || 'Güncel Sezon');

    document.getElementById('krdTeamModalBody').innerHTML = `
      <div class="krd-team-profile-head">
        <div>
          <div class="krd-team-season-label">${esc(currentSeason)} · SIRA #${rank} ${st.isLive ? '· 🔴 CANLI MAÇTA' : ''}</div>
          <div class="krd-team-profile-name" id="krdTeamProfileTitle">${esc(st.name)}</div>
        </div>
        <button class="krd-team-profile-close" type="button" aria-label="Takım detayını kapat" title="Kapat (Esc)" onclick="window.closeKrdTeamProfile()"><span aria-hidden="true">×</span><small>KAPAT</small></button>
      </div>
      <div class="krd-team-summary">
        <div><small>Puan</small><b>${st.all.p}</b></div><div><small>Sıra</small><b>#${rank}</b></div><div><small>Oynanan</small><b>${st.all.o}</b></div><div><small>AV</small><b>${st.all.ag - st.all.yg > 0 ? '+' : ''}${st.all.ag - st.all.yg}</b></div>
      </div>
      <div class="krd-team-form-block"><div class="krd-team-section-title">Sezon formu <span>${st.all.g}G · ${st.all.b}B · ${st.all.m}M</span></div><div class="krd-wdl-bar"><div style="width:${wPct}%;background:#53E2B1;"></div><div style="width:${dPct}%;background:#FFD166;"></div><div style="width:${lPct}%;background:#FF667A;"></div></div><div class="krd-team-rate-grid"><span>Atılan <b>${st.all.ag}</b></span><span>Yenilen <b>${st.all.yg}</b></span><span>Ev / Dep puanı <b>${st.home.p} / ${st.away.p}</b></span></div></div>
      <section class="krd-team-profile-section"><div class="krd-team-section-title">Oyuncu katkısı <small>gol / asist kaydı</small></div>
        ${playerRows.length ? `<div class="krd-team-player-list">${playerRows.slice(0, 6).map((p, i) => `<div class="krd-team-player-row"><span class="krd-team-player-rank">${i + 1}</span><b>${esc(p.name)}</b><span>${p.goals} gol</span><span>${p.assists} asist</span></div>`).join('')}</div>` : '<div class="krd-team-empty">Bu sezonda takım için gol/asist oyuncu kaydı henüz girilmemiş.</div>'}
      </section>
      <section class="krd-team-profile-section"><div class="krd-team-section-title">Sıradaki maçlar <small>${st.upcoming.length}</small></div>
        ${st.upcoming.length ? `<div class="krd-team-upcoming">${st.upcoming.slice(0, 8).map(u => { const r = rankMap[u.oppId] || 4; const cls = r <= 2 ? 'krd-fdr-hard' : r <= Math.ceil(ranked.length * 0.65) ? 'krd-fdr-mid' : 'krd-fdr-easy'; return `<span class="krd-fdr-dot ${cls}">H${u.week} · ${esc(tMap[u.oppId] || '')} · ${u.side}</span>`; }).join('')}</div>` : '<div class="krd-team-empty">Kalan maç yok.</div>'}
      </section>
      <section class="krd-team-profile-section"><div class="krd-team-section-title">Son sonuçlar <small>${currentPlayed.length} maç</small></div>
        ${recentHtml ? `<div class="krd-team-results">${recentHtml}</div>` : '<div class="krd-team-empty">Bu sezon henüz oynanmış maç yok.</div>'}
      </section>
      ${archiveRows ? `<section class="krd-team-profile-section"><div class="krd-team-section-title">Sezon geçmişi <small>${(S.archives || []).length} arşiv</small></div><div class="krd-team-history-list">${archiveRows}</div></section>` : ''}
    `;
    modal.classList.add('open');
    document.body.classList.add('krd-modal-open');
    modal.querySelector('.krd-team-profile-close')?.focus({ preventScroll: true });
  };

  window.closeKrdTeamProfile = function() {
    const modal = document.getElementById('krdTeamModal');
    if (modal) modal.classList.remove('open');
    if (!document.querySelector('.modal.open, .mbox.open, .krd-notif-overlay.open')) {
      document.body.classList.remove('krd-modal-open');
    }
  };

  function applyFixtureFilters() {
    const grid = document.querySelector('#app .grid');
    if (!grid) return;
    Array.from(grid.children).forEach(card => {
      const txt = (card.textContent || '').toLowerCase();
      const okQ = !fQuery || txt.includes(fQuery);
      const okT = !fTeam || txt.includes(fTeam);
      const okW = !fWeek || String(((txt.match(/hafta\s+(\d+)/) || txt.match(/(\d+)\.\s*hafta/) || txt.match(/\bh(\d{1,3})\b/) || [])[1]) || '') === String(fWeek);
      card.style.display = (okQ && okT && okW) ? '' : 'none';
    });
  }

  function syncCleanUI() {
    if (typeof S === 'undefined' || !Array.isArray(S.teams) || !S.teams.length || isAdminView()) return;
    const app = document.getElementById('app');
    if (!app) return;

    const stats = computeStats();
    const liveMap = getLiveMap();
    const hasLive = Object.keys(liveMap).length > 0;
    const tMap = Object.fromEntries(S.teams.map(t => [t.id, t.name]));

    // 1. Puan Tablosu (Genel / Ic Saha / Deplasman + Canli Skor)
    const origTbl = app.querySelector('table:not(#krdSplitTableWrap table)');
    if (origTbl) {
      if (!document.getElementById('krdSplitTabs')) {
        const tabs = document.createElement('div');
        tabs.id = 'krdSplitTabs';
        tabs.innerHTML = `
          <button type="button" class="krd-split-btn active" data-mode="all">Genel</button>
          <button type="button" class="krd-split-btn" data-mode="home">İç Saha</button>
          <button type="button" class="krd-split-btn" data-mode="away">Deplasman</button>
        `;
        origTbl.parentNode.insertBefore(tabs, origTbl);
        tabs.querySelectorAll('.krd-split-btn').forEach(b => {
          b.addEventListener('click', () => {
            tableMode = b.dataset.mode || 'all';
            lastTableSig = '';
            tabs.querySelectorAll('.krd-split-btn').forEach(x => x.classList.remove('active'));
            b.classList.add('active');
            syncCleanUI();
          });
        });
      }

      let wrap = document.getElementById('krdSplitTableWrap');
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'krdSplitTableWrap';
        origTbl.parentNode.insertBefore(wrap, origTbl.nextSibling);
      }

      const useCustom = tableMode !== 'all' || hasLive;
      if (!useCustom) {
        origTbl.style.display = '';
        wrap.classList.remove('active');
        lastTableSig = '';
        origTbl.querySelectorAll('tbody tr').forEach((tr, idx) => {
          tr.classList.remove('krd-rank-1', 'krd-rank-top', 'krd-rank-last');
          if (idx === 0) tr.classList.add('krd-rank-1');
          else if (idx <= 2) tr.classList.add('krd-rank-top');
          const cell = tr.children[1] || tr.children[0];
          if (cell && !cell.dataset.krdLinked) {
            const tm = S.teams.find(t => (tr.textContent || '').toLowerCase().includes((t.name || '').toLowerCase()));
            if (tm) {
              cell.dataset.krdLinked = '1';
              cell.classList.add('krd-team-link');
              cell.addEventListener('click', () => window.openKrdTeamProfile(tm.id));
            }
          }
        });
      } else {
        origTbl.style.display = 'none';
        wrap.classList.add('active');
        const mode = tableMode;
        const rows = Object.values(stats)
          .map(s => ({ id: s.id, name: s.name, isLive: s.isLive, ...s[mode], av: s[mode].ag - s[mode].yg }))
          .sort((a, b) => (b.p - a.p) || (b.av - a.av) || (b.ag - a.ag));
        const sig = mode + '|' + JSON.stringify(rows);
        if (sig !== lastTableSig) {
          lastTableSig = sig;
          wrap.innerHTML = `
            <table style="width:100%;">
              <thead><tr><th>#</th><th style="text-align:left;">Oyuncu</th><th>O</th><th>G</th><th>B</th><th>M</th><th>AG</th><th>YG</th><th>AV</th><th>P</th></tr></thead>
              <tbody>
                ${rows.map((r, i) => `
                  <tr class="${i === 0 ? 'krd-rank-1' : i <= 2 ? 'krd-rank-top' : ''}">
                    <td><b>${i + 1}</b></td>
                    <td style="text-align:left;" class="krd-team-link" onclick="window.openKrdTeamProfile(${r.id})">
                      <b>${esc(r.name)}</b>${r.isLive ? '<span class="krd-live-pill">🔴 CANLI</span>' : ''}
                    </td>
                    <td>${r.o}</td><td>${r.g}</td><td>${r.b}</td><td>${r.m}</td>
                    <td>${r.ag}</td><td>${r.yg}</td>
                    <td>${r.av > 0 ? '+' + r.av : r.av}</td>
                    <td><b>${r.p}</b></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `;
        }
      }

    }

    // 3. Tek Satir Kompakt Fikstur Filtresi
    const matchGrid = app.querySelector('.grid');
    ;

    // 4. Fikstur Kartlarinda Canli Mac Vurgusu
    if (matchGrid) {
      const liveIds = Object.keys(liveMap).map(Number);
      Array.from(matchGrid.children).forEach(card => {
        const txt = card.textContent || '';
        let hit = null;
        for (const mid of liveIds) {
          const m = (S.matches || []).find(x => Number(x.id) === mid);
          if (m && !m.played && txt.includes(tMap[m.home_id] || '') && txt.includes(tMap[m.away_id] || '')) {
            hit = liveMap[mid];
            break;
          }
        }
        if (hit) {
          card.classList.add('krd-live-fixture-card');
          let b = card.querySelector('.krd-card-live-banner');
          if (!b) {
            b = document.createElement('div');
            b.className = 'krd-card-live-banner';
            b.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;padding-bottom:4px;border-bottom:1px solid rgba(239,68,68,0.28);';
            card.insertBefore(b, card.firstChild);
          }
          const nextH = `<span class="krd-live-pill" style="margin-left:0;">🔴 CANLI</span><span class="krd-live-score-box">${hit.hs} - ${hit.aws}</span>`;
          if (b.innerHTML !== nextH) b.innerHTML = nextH;
        } else {
          card.classList.remove('krd-live-fixture-card');
          card.querySelector('.krd-card-live-banner')?.remove();
        }
      });
    }
  }

  // Tek hafif motor (1.1 sn)
  /* syncCleanUI flicker disabled */
})();
