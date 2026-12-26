
(function(){
  try {
    function openCleanMaintPanel() {
      // KRD AI sekmesi açıksa kapat (iki menü asla üst üste açılmasın)
      if (typeof window.krdCloseSeparateAiTab === 'function') window.krdCloseSeparateAiTab();
      var tabsGrid = document.querySelector('#app .adm-tabs-grid');
      var host = (tabsGrid && tabsGrid.parentNode && tabsGrid.parentNode.isConnected)
        ? tabsGrid.parentNode
        : (document.querySelector('#app') || document.body);
      var box = document.getElementById('krdQuickMaintBox');
      if (box) {
        box.remove();
        return;
      }
      box = document.createElement('div');
      box.id = 'krdQuickMaintBox';
      box.style.cssText = 'margin:12px 0;background:linear-gradient(165deg,#0f172a,#080d1a);border:1px solid rgba(251,191,36,0.45);border-radius:16px;padding:16px;color:#f8fafc;position:relative;z-index:20;';
      box.innerHTML = '<div style="font-weight:800;font-size:15px;color:#fbbf24;margin-bottom:8px;">🛠️ Bakım Modu & Hızlı Site Ayarları</div><div style="font-size:12px;color:#94a3b8;">Yükleniyor...</div>';
      if (tabsGrid && tabsGrid.parentNode === host && tabsGrid.nextSibling && tabsGrid.nextSibling.parentNode === host) {
        host.insertBefore(box, tabsGrid.nextSibling);
      } else {
        host.appendChild(box);
      }

      fetch('/api/krd-extras', { credentials: 'same-origin' })
        .then(function(r){ return r.json(); })
        .then(function(d){
          var ex = (d && d.extras) ? Object.assign({}, d.extras) : {};
          var mOn = Boolean(ex.maintenance);
          var curMsg = String(ex.maintenanceMsg || ex.maintNote || 'Sistem bakımda, kısa süre içinde tekrar yayındayız!');
          var annOn = Boolean(ex.announcementOn);
          var annText = String(ex.announcementText || '');
          var showRules = ex.showRules !== false;
          var defRules = String(window.KRD_DEFAULT_RULES || '');
          var rulesText = (typeof ex.rulesText === 'string' && ex.rulesText.trim()) ? ex.rulesText : defRules;
          var hideHeadlines = Boolean(ex.hideHeadlines);
          var hideMuseum = Boolean(ex.hideMuseum);
          var escAttr = function(s){ return String(s || '').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };

          box.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">' +
              '<div><div style="font-weight:800;font-size:15.5px;color:#fbbf24;">🛠️ Site Yönetim Merkezi (Bakım • Duyuru • Kurallar • Görünüm)</div><div style="font-size:11.5px;color:#94a3b8;">Değişiklikler tüm ziyaretçilere ve ana menüye anında yansır.</div></div>' +
              '<button type="button" id="krdCleanMaintToggleBtn" style="border:none;border-radius:10px;padding:9px 14px;font-weight:800;font-size:12.5px;cursor:pointer;color:#fff;background:' + (mOn ? '#dc2626' : '#059669') + ';">' + (mOn ? '🔴 Bakım Modu: AÇIK (Kapat)' : '🟢 Bakım Modu: KAPALI (Aç)') + '</button>' +
            '</div>' +
            '<div style="display:grid;gap:10px;">' +
              '<label style="display:block;font-size:12px;color:#cbd5e1;">Bakım Ekranı Mesajı' +
                '<input id="krdCleanMaintMsgInp" value="' + escAttr(curMsg) + '" placeholder="Bakım ekranı mesajı..." style="margin-top:4px;width:100%;box-sizing:border-box;background:#020617;border:1px solid rgba(148,163,184,0.3);border-radius:10px;padding:8px 12px;color:#fff;font-size:12.5px;">' +
              '</label>' +
              '<div style="padding:10px 12px;border-radius:12px;background:rgba(2,6,23,0.55);border:1px solid rgba(56,189,248,0.28);">' +
                '<label class="krd-chk-row" style="font-size:12.5px;font-weight:700;color:#7dd3fc;">' +
                  '<input type="checkbox" id="krdAdmAnnOnChk"' + (annOn ? ' checked' : '') + '> 📢 Ana Menü Üst Duyuru Bandını Göster' +
                '</label>' +
                '<input id="krdAdmAnnTextInp" value="' + escAttr(annText) + '" placeholder="Örn: Bu akşam 21:00 maçları canlı yayında!" style="margin-top:6px;width:100%;box-sizing:border-box;background:#020617;border:1px solid rgba(148,163,184,0.3);border-radius:10px;padding:8px 12px;color:#fff;font-size:12.5px;">' +
              '</div>' +
              '<div style="padding:10px 12px;border-radius:12px;background:rgba(2,6,23,0.55);border:1px solid rgba(250,204,21,0.3);">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
                  '<label class="krd-chk-row" style="font-size:12.5px;font-weight:700;color:#fde047;">' +
                    '<input type="checkbox" id="krdAdmRulesShowChk"' + (showRules ? ' checked' : '') + '> 📜 Kurallar Bölümünü En Üstte Göster' +
                  '</label>' +
                  '<button type="button" id="krdAdmLoadDefRulesBtn" style="border:1px solid rgba(250,204,21,0.45);border-radius:8px;padding:5px 10px;background:#1e293b;color:#fde047;font-size:11.5px;font-weight:700;cursor:pointer;">↺ Varsayılan Kuralları Yükle</button>' +
                '</div>' +
                '<textarea id="krdAdmRulesTxt" rows="7" placeholder="Her satıra bir kural yazın..." style="width:100%;box-sizing:border-box;background:#020617;border:1px solid rgba(148,163,184,0.3);border-radius:10px;padding:9px 11px;color:#f8fafc;font-size:12.5px;line-height:1.45;resize:vertical;">' + escAttr(rulesText) + '</textarea>' +
              '</div>' +
              '<div style="display:flex;gap:16px;flex-wrap:wrap;font-size:12.5px;color:#e2e8f0;padding:6px 2px;align-items:center;">' +
                '<label class="krd-chk-row"><input type="checkbox" id="krdAdmHideHeadlinesChk"' + (hideHeadlines ? ' checked' : '') + '> Manşet/Canlı Akışı Gizle</label>' +
                '<label class="krd-chk-row"><input type="checkbox" id="krdAdmHideMuseumChk"' + (hideMuseum ? ' checked' : '') + '> Şampiyonlar Müzesini Gizle</label>' +
              '</div>' +
              '<div style="padding:11px 12px;border-radius:12px;background:rgba(127,29,29,0.22);border:1px solid rgba(248,113,113,0.4);">' +
                '<div style="font-weight:800;font-size:13px;color:#fca5a5;margin-bottom:8px;">⛔ Kullanıcı / Takım Kısıtlama & Geçici Kapatma</div>' +
                '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:8px;">' +
                  '<select id="krdResTeamSel" style="background:#020617;border:1px solid rgba(148,163,184,0.35);border-radius:9px;padding:7px 9px;color:#fff;font-size:12px;"></select>' +
                  '<select id="krdResModeSel" style="background:#020617;border:1px solid rgba(148,163,184,0.35);border-radius:9px;padding:7px 9px;color:#fff;font-size:12px;">' +
                    '<option value="suspend">⛔ Geçici Kapat (Askıya Al)</option>' +
                    '<option value="restrict">⚠️ Kısıtla (Uyarı/İzleme)</option>' +
                  '</select>' +
                  '<input id="krdResUntilInp" type="date" style="background:#020617;border:1px solid rgba(148,163,184,0.35);border-radius:9px;padding:7px 9px;color:#fff;font-size:12px;" title="Bitiş tarihi (boş bırakılırsa süresiz)">' +
                '</div>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
                  '<input id="krdResReasonInp" placeholder="Sebep (örn: Maça çıkmama, disiplin cezası...)" style="flex:1;min-width:190px;background:#020617;border:1px solid rgba(148,163,184,0.35);border-radius:9px;padding:7px 10px;color:#fff;font-size:12px;">' +
                  '<button type="button" id="krdResAddBtn" style="border:none;border-radius:9px;padding:7px 13px;background:#dc2626;color:#fff;font-weight:800;font-size:12px;cursor:pointer;">+ Kısıtlama Ekle</button>' +
                '</div>' +
                '<div id="krdResList" style="display:grid;gap:6px;font-size:12px;"></div>' +
              '</div>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
                '<button type="button" id="krdCleanMaintSaveBtn" style="border:none;border-radius:10px;padding:9px 16px;background:#0284c7;color:#fff;font-weight:800;font-size:13px;cursor:pointer;">💾 Tüm Ayarları Kaydet</button>' +
                '<span id="krdCleanMaintStatus" style="font-size:12px;color:' + (mOn ? '#fca5a5' : '#86efac') + ';">Durum: ' + (mOn ? 'Bakım Modu AKTİF' : 'Site Yayında (Kapalı)') + '</span>' +
              '</div>' +
            '</div>';

          function saveExtras(nextMaint) {
            ex.maintenance = nextMaint;
            ex.maintenanceMsg = (document.getElementById('krdCleanMaintMsgInp') || {}).value || curMsg;
            ex.maintNote = ex.maintenanceMsg;
            ex.announcementOn = Boolean((document.getElementById('krdAdmAnnOnChk') || {}).checked);
            ex.announcementText = String((document.getElementById('krdAdmAnnTextInp') || {}).value || '').trim();
            ex.showRules = Boolean((document.getElementById('krdAdmRulesShowChk') || {}).checked);
            ex.rulesText = String((document.getElementById('krdAdmRulesTxt') || {}).value || '');
            ex.hideHeadlines = Boolean((document.getElementById('krdAdmHideHeadlinesChk') || {}).checked);
            ex.hideMuseum = Boolean((document.getElementById('krdAdmHideMuseumChk') || {}).checked);
            var postFn = (typeof window.api === 'function')
              ? window.api('POST', '/api/krd-extras', ex)
              : fetch('/api/krd-extras', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', 'X-KL': '1' },
                  credentials: 'same-origin',
                  body: JSON.stringify(ex)
                }).then(function(r){ return r.json(); });
            postFn.then(function(){
              mOn = Boolean(ex.maintenance);
              if (typeof window.krdApplySiteExtras === 'function') window.krdApplySiteExtras(ex);
              var tBtn = document.getElementById('krdCleanMaintToggleBtn');
              var stEl = document.getElementById('krdCleanMaintStatus');
              if (tBtn) {
                tBtn.style.background = mOn ? '#dc2626' : '#059669';
                tBtn.textContent = mOn ? '🔴 Bakım Modu: AÇIK (Kapat)' : '🟢 Bakım Modu: KAPALI (Aç)';
              }
              if (stEl) {
                stEl.style.color = mOn ? '#fca5a5' : '#86efac';
                stEl.textContent = 'Durum: ' + (mOn ? 'Bakım Modu AKTİF — Kaydedildi!' : 'Site Yayında (Kapalı) — Kaydedildi!');
              }
              if (typeof window.toast === 'function') window.toast('Site ayarları kaydedildi');
            }).catch(function(err){
              var stEl = document.getElementById('krdCleanMaintStatus');
              if (stEl) {
                stEl.style.color = '#fca5a5';
                stEl.textContent = 'Hata: ' + ((err && err.message) || 'Kaydedilemedi');
              }
            });
          }

          var tBtn = document.getElementById('krdCleanMaintToggleBtn');
          var sBtn = document.getElementById('krdCleanMaintSaveBtn');
          var defBtn = document.getElementById('krdAdmLoadDefRulesBtn');
          if (tBtn) tBtn.onclick = function(){ saveExtras(!mOn); };
          if (sBtn) sBtn.onclick = function(){ saveExtras(mOn); };
          if (defBtn) defBtn.onclick = function(){
            var ta = document.getElementById('krdAdmRulesTxt');
            if (ta) ta.value = defRules;
          };

          // Kullanici / Takim kisitlama yonetimi
          if (!Array.isArray(ex.restrictions)) ex.restrictions = [];
          var resSel = document.getElementById('krdResTeamSel');
          var teamsList = (window.S && Array.isArray(window.S.teams)) ? window.S.teams : [];
          if (resSel) {
            resSel.innerHTML = '<option value="">Takım / Kullanıcı seç...</option>' +
              teamsList.map(function(t){ return '<option value="' + escAttr(String(t.id)) + '">' + escAttr(String(t.name)) + '</option>'; }).join('');
          }
          function renderResList(){
            var listEl = document.getElementById('krdResList');
            if (!listEl) return;
            var arr = Array.isArray(ex.restrictions) ? ex.restrictions : [];
            if (!arr.length) {
              listEl.innerHTML = '<div style="color:#94a3b8;font-size:11.5px;">Şu an kısıtlı veya geçici kapatılmış takım/kullanıcı yok.</div>';
              return;
            }
            listEl.innerHTML = arr.map(function(r, idx){
              var badge = r.mode === 'suspend' ? '⛔ Geçici Kapatıldı' : '⚠️ Kısıtlı';
              var untilTxt = r.until ? (' · Bitiş: ' + escAttr(r.until)) : ' · Süresiz';
              var rsnTxt = r.reason ? (' — ' + escAttr(r.reason)) : '';
              return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:7px 10px;border-radius:9px;background:rgba(2,6,23,0.72);border:1px solid rgba(248,113,113,0.35);">' +
                '<span style="color:#f8fafc;"><b>' + escAttr(r.teamName || ('ID ' + r.teamId)) + '</b> · <span style="color:' + (r.mode === 'suspend' ? '#fca5a5' : '#fde047') + ';">' + badge + '</span>' + untilTxt + rsnTxt + '</span>' +
                '<button type="button" class="krd-res-rm" data-idx="' + idx + '" style="border:1px solid rgba(148,163,184,0.35);border-radius:7px;padding:4px 9px;background:#1e293b;color:#e2e8f0;font-size:11px;font-weight:700;cursor:pointer;">Kaldır</button>' +
              '</div>';
            }).join('');
            listEl.querySelectorAll('.krd-res-rm').forEach(function(rmBtn){
              rmBtn.onclick = function(){
                var i = Number(rmBtn.getAttribute('data-idx'));
                if (!isNaN(i)) {
                  ex.restrictions.splice(i, 1);
                  renderResList();
                  saveExtras(mOn);
                }
              };
            });
          }
          renderResList();
          var resAddBtn = document.getElementById('krdResAddBtn');
          if (resAddBtn) resAddBtn.onclick = function(){
            var tid = (document.getElementById('krdResTeamSel') || {}).value || '';
            if (!tid) { if (typeof window.toast === 'function') window.toast('Önce takım/kullanıcı seçin', 1); return; }
            var tmObj = teamsList.find(function(t){ return String(t.id) === String(tid); });
            var mode = (document.getElementById('krdResModeSel') || {}).value || 'suspend';
            var until = (document.getElementById('krdResUntilInp') || {}).value || '';
            var reason = String((document.getElementById('krdResReasonInp') || {}).value || '').trim();
            ex.restrictions = ex.restrictions.filter(function(r){ return String(r.teamId) !== String(tid); });
            ex.restrictions.push({
              teamId: String(tid),
              teamName: tmObj ? String(tmObj.name) : ('ID ' + tid),
              mode: mode,
              until: until,
              reason: reason,
              at: new Date().toISOString()
            });
            var rInp = document.getElementById('krdResReasonInp'); if (rInp) rInp.value = '';
            renderResList();
            saveExtras(mOn);
          };
          // Veritabanı Sağlık, Son Yedek Uyarısı & Sezon Sonu Özet Kartı
          var healthCard = document.createElement('div');
          healthCard.id = 'krdHealthCard';
          healthCard.style.cssText = 'margin-top:14px;padding:12px;border-radius:12px;background:rgba(15,23,42,0.85);border:1px solid rgba(56,189,248,0.35);';
          healthCard.innerHTML = '<div style="font-weight:800;font-size:13px;color:#38bdf8;margin-bottom:6px;">🗄️ Veritabanı Sağlık & Yedek Durumu</div>'
            + '<div id="krdHealthStats" style="font-size:12px;color:#cbd5e1;line-height:1.6;">Kontrol ediliyor...</div>'
            + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">'
            + '<a href="/api/admin/backup" style="text-decoration:none;background:#0284c7;color:#fff;font-weight:800;font-size:12px;padding:8px 12px;border-radius:8px;display:inline-flex;align-items:center;gap:5px;">💾 Tam Yedek İndir (.json)</a>'
            + '<a href="/api/admin/season-summary?format=csv" style="text-decoration:none;background:#059669;color:#fff;font-weight:800;font-size:12px;padding:8px 12px;border-radius:8px;display:inline-flex;align-items:center;gap:5px;">📊 Sezon Sonu Özet (.csv)</a>'
            + '</div>';
          box.appendChild(healthCard);
          fetch('/api/admin/health-summary', { credentials: 'same-origin' })
            .then(function(r){ return r.json(); })
            .then(function(h){
              var hs = document.getElementById('krdHealthStats');
              if (!hs || !h || !h.ok) return;
              var c = h.counts || {};
              var bHtml = '<span style="color:#fde047;font-weight:700;">⚠️ Henüz tam yedek alınmadı! Şimdi almanız önerilir.</span>';
              if (h.lastBackupAt) {
                var diffDays = Math.floor((Date.now() - new Date(h.lastBackupAt).getTime()) / 86400000);
                var dtTxt = new Date(h.lastBackupAt).toLocaleString('tr-TR');
                bHtml = (diffDays >= 7)
                  ? '<span style="color:#fde047;font-weight:700;">⚠️ Son yedek ' + diffDays + ' gün önce (' + dtTxt + ') — yenilemeniz önerilir.</span>'
                  : '<span style="color:#86efac;font-weight:700;">✅ Son yedek: ' + dtTxt + ' (' + diffDays + ' gün önce)</span>';
              }
              hs.innerHTML = '<div>🟢 Bağlantı: <strong>Aktif</strong> • Yanıt: <strong>' + Number(h.dbLatencyMs || 0) + ' ms</strong></div>'
                + '<div>📦 ' + Number(c.teams || 0) + ' Takım • ' + Number(c.playedMatches || 0) + '/' + Number(c.matches || 0) + ' Maç • ' + Number(c.goals || 0) + ' Gol • ' + Number(c.settingsKeys || 0) + ' Ayar • ' + Number(c.pushSubs || 0) + ' Abone</div>'
                + '<div>' + bHtml + '</div>';
            })
            .catch(function(){
              var hs = document.getElementById('krdHealthStats');
              if (hs) hs.innerHTML = '<span style="color:#fca5a5;">⚠️ Sağlık özeti alınamadı.</span>';
            });
        })
        .catch(function(err){
          box.innerHTML = '<div style="color:#fca5a5;font-size:12px;">⚠️ Site ayarları yüklenemedi: ' + ((err && err.message) || 'Bağlantı hatası') + '</div>';
        });
    }

    document.addEventListener('click', function(ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('button, [role="button"]') : null;
      if (!btn) return;
      var txt = (btn.textContent || '').replace(/\s+/g, ' ').trim();
      if (btn.id === 'krdExistingAdmMaintTabBtn' || (btn.id !== 'krdCleanMaintToggleBtn' && btn.id !== 'krdCleanMaintSaveBtn' && btn.id !== 'krdQuickMaintToggle' && btn.id !== 'krdQuickMaintSaveMsg' && !btn.closest('#krdQuickMaintBox') && /Bakım Modu/i.test(txt))) {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof window.krdCloseSeparateAiTab === 'function') window.krdCloseSeparateAiTab();
        openCleanMaintPanel();
        return;
      }
      if (btn.closest('.adm-tabs-grid') && !btn.closest('#krdQuickMaintBox')) {
        var openBox = document.getElementById('krdQuickMaintBox');
        if (openBox) openBox.remove();
        if (btn.id !== 'krdAiSeparateTabBtn' && typeof window.krdCloseSeparateAiTab === 'function') {
          window.krdCloseSeparateAiTab();
        }
      }
    }, true);
  } catch (e) {}
})();
