
(function(){
  try {
    var DISC_KEY = 'krd_league_discipline_v1';
    function loadDisc() {
      try {
        var raw = localStorage.getItem(DISC_KEY);
        return raw ? JSON.parse(raw) : { yellowCards: {}, withdrawn: {}, managers: {} };
      } catch (e) {
        return { yellowCards: {}, withdrawn: {}, managers: {} };
      }
    }
    function saveDisc(d) {
      try { localStorage.setItem(DISC_KEY, JSON.stringify(d)); } catch (e) {}
    }

    function isAdminActive() {
      try {
        if (window.isAdm === true) return true;
        if (window.ME && (window.ME.isAdmin || window.ME.role === 'admin' || window.ME.isPrimary !== undefined)) return true;
        var h = String(location.hash || '');
        if (/yonetici|krd-kontrol|admin/i.test(h)) return true;
        if (document.querySelector('#krdAdmMainTabs, .krd-admin-12tabs')) return true;
      } catch (e) {}
      return false;
    }

    function syncAdminModeClass() {
      try {
        var adm = isAdminActive();
        document.body.classList.toggle('krd-admin-mode', adm);
        var fab = document.getElementById('krdMobileAdminAiBar');
        if (!fab) {
          fab = document.createElement('div');
          fab.id = 'krdMobileAdminAiBar';
          fab.innerHTML = '<button type="button" id="krdMobileAiOpenBtn" style="border:1px solid rgba(250,204,21,0.65);background:linear-gradient(135deg,#4f46e5,#0284c7);color:#fff;font-weight:900;font-size:12px;padding:10px 14px;border-radius:999px;box-shadow:0 10px 26px rgba(2,6,23,0.75);cursor:pointer;">🤖 Yönetici KRD AI</button>';
          document.body.appendChild(fab);
          var b = fab.querySelector('#krdMobileAiOpenBtn');
          if (b) {
            b.addEventListener('click', function(ev) {
              ev.preventDefault();
              ev.stopPropagation();
              if (typeof window.krdOpenAdminAiModal === 'function') {
                window.krdOpenAdminAiModal();
              } else if (typeof window.openAiChat === 'function') {
                window.openAiChat();
              } else {
                var aiTrigger = document.querySelector('[onclick*="krdLoadAdminAiControl"], [onclick*="openAi"], [id*="aiFab" i], [class*="ai-fab" i]');
                if (aiTrigger) aiTrigger.click();
              }
            });
          }
        }
      } catch (e) {}
    }

    // "Hikâye Kartı" metinlerinde "Instagram" yerine "TikTok" yazsın
    function normalizeStoryLabels() {
      try {
        document.querySelectorAll('button, [role="button"], span, div').forEach(function(el) {
          if (el.children && el.children.length > 0) return;
          var t = (el.textContent || '');
          if (/Hik[âa]ye Kart[ıi]/i.test(t) && /Instagram/i.test(t)) {
            el.textContent = t.replace(/Instagram/gi, 'TikTok');
          }
        });
      } catch (e) {}
    }

    // Puan tablosuna rozetler (⚽ Gol Makinesi, 🛡️ Duvar, 🤝 Sadık) ve kupa/düşme hattı bilgisi ekle
    function enhanceStandingsBadgesAndLegend() {
      try {
        var Sdata = window.S || {};
        var teams = Array.isArray(Sdata.teams) ? Sdata.teams : [];
        var matches = Array.isArray(Sdata.matches) ? Sdata.matches : [];
        if (!teams.length) return;

        var disc = loadDisc();
        var stats = {};
        teams.forEach(function(t) {
          stats[t.id] = { id: t.id, name: t.name, gf: 0, ga: 0, played: 0, wins: 0, draws: 0, pts: 0 };
        });
        matches.forEach(function(m) {
          if (!m || !m.played) return;
          var h = stats[m.home_id], a = stats[m.away_id];
          if (!h || !a) return;
          var hs = Number(m.hs || 0), aws = Number(m.aws || 0);
          h.played++; a.played++;
          h.gf += hs; h.ga += aws;
          a.gf += aws; a.ga += hs;
          if (hs > aws) { h.wins++; h.pts += 3; }
          else if (aws > hs) { a.wins++; a.pts += 3; }
          else { h.draws++; a.draws++; h.pts += 1; a.pts += 1; }
        });

        var list = Object.values(stats);
        var topScorer = list.slice().sort(function(x, y){ return y.gf - x.gf; })[0];
        var bestDef = list.filter(function(x){ return x.played > 0; }).sort(function(x, y){ return (x.ga / x.played) - (y.ga / y.played); })[0];
        var loyalTeam = list.slice().sort(function(x, y){ return (y.played + y.draws * 0.5) - (x.played + x.draws * 0.5); })[0];

        document.querySelectorAll('table tr').forEach(function(tr) {
          if (tr.querySelector('th')) return;
          if (tr.getAttribute('data-krd-badges-done') === '1') return;
          var txt = (tr.textContent || '');
          var matched = teams.find(function(t){ return t.name && txt.indexOf(t.name) !== -1; });
          if (!matched) return;

          var nameCell = tr.querySelectorAll('td')[1] || tr.querySelector('td');
          if (!nameCell) return;

          var badgesHtml = '';
          if (topScorer && Number(topScorer.id) === Number(matched.id) && topScorer.gf > 0) {
            badgesHtml += '<span class="krd-team-badge-pill">⚽ Gol Makinesi</span>';
          }
          if (bestDef && Number(bestDef.id) === Number(matched.id)) {
            badgesHtml += '<span class="krd-team-badge-pill">🛡️ Duvar</span>';
          }
          if (loyalTeam && Number(loyalTeam.id) === Number(matched.id) && loyalTeam.played > 0) {
            badgesHtml += '<span class="krd-team-badge-pill">🤝 Sadık</span>';
          }
          var yc = Number((disc.yellowCards && disc.yellowCards[matched.id]) || 0);
          if (yc > 0) {
            badgesHtml += '<span class="krd-team-badge-pill" style="border-color:rgba(250,204,21,0.55);color:#fde047;">🟨 ' + yc + '</span>';
          }
          if (disc.withdrawn && disc.withdrawn[matched.id]) {
            badgesHtml += '<span class="krd-withdrawn-pill">⛔ ÇEKİLDİ</span>';
          }
          if (badgesHtml) {
            var wrap = document.createElement('span');
            wrap.innerHTML = badgesHtml;
            nameCell.appendChild(wrap);
          }
          tr.setAttribute('data-krd-badges-done', '1');
        });

        // Alt kısımda kupa / düşme hattı bilgisi
        var tbl = document.querySelector('#app table, table.standings-table, table');
        if (tbl && tbl.parentNode && !document.getElementById('krdCupRelegationLegend')) {
          var leg = document.createElement('div');
          leg.id = 'krdCupRelegationLegend';
          leg.className = 'krd-zone-legend';
          leg.innerHTML =
            '<span>🏆 <b>1. Sıra:</b> Lig Şampiyonluğu & Kupa Hattı</span>' +
            '<span>🌟 <b>İlk 3-4:</b> Şampiyonlar / Kupa Potası</span>' +
            '<span>🔻 <b>Alt Sıralar:</b> Küme Düşme / Tehlike Hattı</span>';
          tbl.insertAdjacentElement('afterend', leg);
        }
      } catch (e) {}
    }

    // Yönetici panelinde Disiplin (Sarı Kart, ⛔ ÇEKİLDİ & 3-0 Hükmen, Menajer Devretme) ve Şampiyonluk Seremonisi kartı
    function injectAdminDisciplineAndCeremonyControls() { return;
      try {
        if (!isAdminActive()) return;
        var host = document.querySelector('#app');
        if (!host || document.getElementById('krdLeagueDisciplineCeremonyCard')) return;

        var Sdata = window.S || {};
        var teams = Array.isArray(Sdata.teams) ? Sdata.teams : [];
        if (!teams.length) return;

        var opts = teams.map(function(t){ return '<option value="' + t.id + '">' + String(t.name || '').replace(/</g, '&lt;') + '</option>'; }).join('');
        var card = document.createElement('div');
        card.id = 'krdLeagueDisciplineCeremonyCard';
        card.className = 'card';
        card.style.cssText = 'margin-top:18px;display:grid;gap:10px;border:1px solid rgba(250,204,21,0.35);background:rgba(15,23,42,0.95);padding:14px;border-radius:14px;position:relative;z-index:2;clear:both;';
        card.innerHTML =
          '<div style="font-weight:900;font-size:14.5px;color:#fde047;">⚖️ Lig Disiplin, 3-0 Hükmen, Menajer Devri & Şampiyonluk Töreni</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
            '<select id="krdDiscTeamSel" style="background:#020617;color:#fff;border:1px solid #334155;border-radius:8px;padding:7px 10px;">' + opts + '</select>' +
            '<button type="button" id="krdGiveYellowBtn" class="xs" style="background:#ca8a04;color:#fff;font-weight:800;">🟨 Sarı Kart Ver</button>' +
            '<button type="button" id="krdWithdraw30Btn" class="xs" style="background:#dc2626;color:#fff;font-weight:800;">⛔ Çekildi İşaretle & Kalan Maçları 3-0 Hükmen Yaz</button>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
            '<input id="krdNewManagerInp" placeholder="Yeni menajer adı..." style="flex:1;min-width:170px;background:#020617;color:#fff;border:1px solid #334155;border-radius:8px;padding:7px 10px;">' +
            '<button type="button" id="krdTransferMgrBtn" class="xs" style="background:#0284c7;color:#fff;font-weight:800;">🔄 Puanı Koruyarak Menajer Devret</button>' +
            '<button type="button" id="krdStartCeremonyBtn" class="xs" style="background:linear-gradient(135deg,#d97706,#facc15);color:#0f172a;font-weight:900;">🏆 Töreni Başlat</button>' +
          '</div>' +
          '<div id="krdDiscFeedback" style="font-size:12px;color:#94a3b8;">Hazır.</div>';

        host.appendChild(card);

        var fb = document.getElementById('krdDiscFeedback');
        function setFb(msg, ok) {
          if (fb) { fb.textContent = msg; fb.style.color = ok ? '#86efac' : '#fca5a5'; }
          if (typeof window.toast === 'function') window.toast(msg);
        }

        document.getElementById('krdGiveYellowBtn').onclick = function() {
          var tid = document.getElementById('krdDiscTeamSel').value;
          var d = loadDisc();
          d.yellowCards[tid] = Number(d.yellowCards[tid] || 0) + 1;
          saveDisc(d);
          setFb('🟨 Sarı kart kaydedildi (Toplam: ' + d.yellowCards[tid] + '). Bildirim için KRD AI veya Duyuru kullanabilirsin.', true);
          if (typeof window.render === 'function') window.render();
        };

        document.getElementById('krdWithdraw30Btn').onclick = function() {
          var tid = Number(document.getElementById('krdDiscTeamSel').value);
          var d = loadDisc();
          d.withdrawn[tid] = true;
          saveDisc(d);
          var st = window.S || {};
          var ms = Array.isArray(st.matches) ? st.matches : [];
          var updated = 0;
          ms.forEach(function(m) {
            if (!m || m.played) return;
            if (Number(m.home_id) === tid) {
              m.hs = 0; m.aws = 3; m.played = true; m.note = 'Hükmen 3-0'; updated++;
            } else if (Number(m.away_id) === tid) {
              m.hs = 3; m.aws = 0; m.played = true; m.note = 'Hükmen 3-0'; updated++;
            }
          });
          setFb('⛔ Takım ÇEKİLDİ olarak işaretlendi ve ' + updated + ' maç 3-0 hükmen işlendi.', true);
          if (typeof window.render === 'function') window.render();
        };

        document.getElementById('krdTransferMgrBtn').onclick = function() {
          var tid = document.getElementById('krdDiscTeamSel').value;
          var mgr = String((document.getElementById('krdNewManagerInp') || {}).value || '').trim();
          if (!mgr) { setFb('Lütfen yeni menajer adını yazın.', false); return; }
          var d = loadDisc();
          d.managers[tid] = mgr;
          saveDisc(d);
          setFb('🔄 Menajer devredildi: ' + mgr + ' (takım puanı korundu).', true);
        };

        document.getElementById('krdStartCeremonyBtn').onclick = function() {
          openChampCeremonyModal();
        };
      } catch (e) {}
    }

    function openChampCeremonyModal() {
      try {
        var modal = document.getElementById('krdChampCeremonyModal');
        if (!modal) {
          modal = document.createElement('div');
          modal.id = 'krdChampCeremonyModal';
          document.body.appendChild(modal);
        }
        var st = window.S || {};
        var teams = Array.isArray(st.teams) ? st.teams : [];
        var matches = Array.isArray(st.matches) ? st.matches : [];
        var map = {};
        teams.forEach(function(t){ map[t.id] = { name: t.name, pts: 0, gf: 0, ga: 0 }; });
        matches.forEach(function(m){
          if (!m || !m.played) return;
          var h = map[m.home_id], a = map[m.away_id];
          if (!h || !a) return;
          var hs = Number(m.hs || 0), aws = Number(m.aws || 0);
          h.gf += hs; h.ga += aws; a.gf += aws; a.ga += hs;
          if (hs > aws) h.pts += 3; else if (aws > hs) a.pts += 3; else { h.pts += 1; a.pts += 1; }
        });
        var top3 = Object.values(map).sort(function(x, y){
          if (y.pts !== x.pts) return y.pts - x.pts;
          return (y.gf - y.ga) - (x.gf - x.ga);
        }).slice(0, 3);

        var podiumHtml = top3.map(function(item, idx){
          var medal = idx === 0 ? '🥇 ŞAMPİYON' : (idx === 1 ? '🥈 2. SIRA' : '🥉 3. SIRA');
          return '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-radius:12px;background:rgba(255,255,255,0.06);border:1px solid rgba(250,204,21,0.25);">' +
            '<b>' + medal + ' — ' + String(item.name || '').replace(/</g, '&lt;') + '</b>' +
            '<span style="color:#facc15;font-weight:900;">' + item.pts + ' P</span>' +
          '</div>';
        }).join('');

        modal.innerHTML =
          '<div class="krd-champ-box">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
              '<div style="font-size:18px;font-weight:900;color:#facc15;">🎉 SEZON SONU ŞAMPİYONLUK SEREMONİSİ</div>' +
              '<button type="button" id="krdCloseCeremonyBtn" style="border:none;border-radius:8px;padding:6px 10px;background:#334155;color:#fff;font-weight:800;cursor:pointer;">✕</button>' +
            '</div>' +
            '<div style="font-size:13px;color:#cbd5e1;margin-bottom:14px;">Konfeti yağmuru ve sezonun ilk 3 podyumu hazır!</div>' +
            '<div style="display:grid;gap:8px;margin-bottom:16px;">' + (podiumHtml || '<div>Takım verisi bulunamadı.</div>') + '</div>' +
            '<button type="button" id="krdFireConfettiBtn" style="width:100%;border:none;border-radius:12px;padding:11px;background:linear-gradient(135deg,#eab308,#f97316);color:#0f172a;font-weight:900;font-size:14px;cursor:pointer;">🎊 Konfeti Patlat</button>' +
          '</div>';

        modal.classList.add('open');
        document.getElementById('krdCloseCeremonyBtn').onclick = function(){ modal.classList.remove('open'); };
        document.getElementById('krdFireConfettiBtn').onclick = function(){
          for (var i = 0; i < 36; i++) {
            var dot = document.createElement('div');
            dot.style.cssText = 'position:fixed;top:-12px;left:' + (Math.random() * 100) + 'vw;width:10px;height:10px;border-radius:2px;z-index:100020;pointer-events:none;background:' + ['#facc15','#38bdf8','#34d399','#f43f5e','#c084fc'][i % 5] + ';transition:transform 1.4s ease-out,opacity 1.4s ease-out;';
            document.body.appendChild(dot);
            (function(el){
              setTimeout(function(){
                el.style.transform = 'translateY(' + (window.innerHeight + 60) + 'px) rotate(' + (360 + Math.random()*360) + 'deg)';
                el.style.opacity = '0';
              }, 20);
              setTimeout(function(){ if (el.parentNode) el.parentNode.removeChild(el); }, 1500);
            })(dot);
          }
        };
      } catch (e) {}
    }

    // "Töreni Başlat" butonuna tıklandığında seremoni modalını aç
    document.addEventListener('click', function(ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('button, [role="button"]') : null;
      if (!btn) return;
      var txt = (btn.textContent || '').replace(/\s+/g, ' ').trim();
      if (/T[öo]reni Ba[şs]lat/i.test(txt)) {
        setTimeout(openChampCeremonyModal, 40);
      }
    }, true);

    window.krdOnAppMutation(function(){
      syncAdminModeClass();
      normalizeStoryLabels();
      enhanceStandingsBadgesAndLegend();
      injectAdminDisciplineAndCeremonyControls();
    });
  } catch (e) {}
})();
