
(function() {
  var TOKEN_KEY = 'krd_member_access_token_v1';
  var currentMode = 'team';
  var knownTeamsList = [];
  var activeAdminSubTab = 'teams';
  var inlineAccessOpen = false;
  var accessStatusInFlight = false;

  function isOnAdminRoute() {
    var slug = (window.S && window.S.settings && window.S.settings.admin_slug) ? window.S.settings.admin_slug : 'krd-kontrol';
    var h = (window.location.hash || '') + (window.location.pathname || '');
    return h.indexOf(slug) !== -1 || /yonetici|krd-kontrol/i.test(h) ||
           document.body.classList.contains('krd-admin-page') ||
           document.body.classList.contains('krd-admin-active');
  }

  function isAdminAuthenticated() {
    if (typeof window.isAdm === 'function' && window.isAdm()) return true;
    if (window.ME && window.ME.admin) return true;
    if (window.me && window.me.admin) return true;
    return false;
  }

  function unlockGateDom() {
    document.documentElement.classList.remove('krd-gate-locked');
    var ov = document.getElementById('krdAccessGateOverlay');
    if (ov) ov.classList.remove('open');
  }

  function lockGateDom() {
    var ov = document.getElementById('krdAccessGateOverlay');
    if (ov) ov.classList.add('open');
  }

  function extractLeagueTeams() {
    var set = new Set();
    try {
      if (window.S && Array.isArray(window.S.teams)) {
        window.S.teams.forEach(function(t) { if (t && t.name) set.add(String(t.name).trim()); });
      }
    } catch (_) {}
    knownTeamsList.forEach(function(t) { if (t) set.add(String(t).trim()); });
    return Array.from(set).filter(Boolean);
  }

  function cleanStrayNotFoundBottom() {
    // Sayfanın en altındaki başıboş "Bulunamadı" yazısını temizle
    document.querySelectorAll('body > div, #app > div, footer, p, span').forEach(function(el) {
      if (el.children.length === 0 && (el.textContent || '').trim() === 'Bulunamadı') {
        el.style.display = 'none';
      }
    });
  }

  function buildGateOverlay() {
    if (document.getElementById('krdAccessGateOverlay')) return;
    var wrap = document.createElement('div');
    wrap.id = 'krdAccessGateOverlay';
    wrap.innerHTML = [
      '<div class="krd-gate-card">',
      '  <div class="krd-gate-badge">🛡️ KRD LİGİ GÜVENLİ ERİŞİM KAPISI</div>',
      '  <h2 class="krd-gate-title">Kulüp & Misafir Girişi</h2>',
      '  <p class="krd-gate-sub">Lig verilerine, canlı fikstüre ve istatistiklere erişmek için takım şifrenizi veya tek kullanımlık ziyaretçi kodunuzu girin.</p>',
      '  <div class="krd-gate-tabs">',
      '    <button type="button" class="krd-gate-tab active" data-mode="team">🛡️ Takım Girişi</button>',
      '    <button type="button" class="krd-gate-tab" data-mode="guest">🎟️ Ziyaretçi Kodu</button>',
      '  </div>',
      '  <div id="krdGateTeamFields">',
      '    <div class="krd-gate-field">',
      '      <label>Takımınızı Seçin</label>',
      '      <select id="krdGateTeamSelect" class="krd-gate-select"><option value="">Takımlar yükleniyor...</option></select>',
      '    </div>',
      '    <div class="krd-gate-field">',
      '      <label>Takım Özel Şifreniz</label>',
      '      <input type="password" id="krdGateTeamPwd" class="krd-gate-input" placeholder="Yöneticinin verdiği şifre..." autocomplete="current-password">',
      '    </div>',
      '  </div>',
      '  <div id="krdGateGuestFields" style="display:none;">',
      '    <div class="krd-gate-field">',
      '      <label>Tek Girişlik Ziyaretçi Kodu</label>',
      '      <input type="text" id="krdGateGuestCode" class="krd-gate-input" placeholder="Örn: KRD-A1B2C3" style="text-transform:uppercase;letter-spacing:1.5px;font-weight:700;">',
      '    </div>',
      '  </div>',
      '  <button type="button" id="krdGateSubmitBtn" class="krd-gate-btn">Sisteme Giriş Yap →</button>',
      '  <div id="krdGateErrBox" class="krd-gate-err"></div>',
      '  <div class="krd-gate-footer" style="justify-content:center;">',
      '    <span>🔒 256-Bit Korumalı Oturum</span>',
      '  </div>',
      '</div>'
    ].join('');
    document.body.appendChild(wrap);

    if (!isOnAdminRoute() && !isAdminAuthenticated() && !localStorage.getItem(TOKEN_KEY)) {
      lockGateDom();
    } else {
      unlockGateDom();
    }

    var pill = document.createElement('div');
    pill.id = 'krdUserSessionPill';
    pill.innerHTML = '<span id="krdUserSessionLabel">🛡️ Takım</span><button type="button" id="krdUserLogoutBtn">Çıkış</button>';
    document.body.appendChild(pill);

    wrap.querySelectorAll('.krd-gate-tab').forEach(function(tab) {
      tab.addEventListener('click', function() {
        wrap.querySelectorAll('.krd-gate-tab').forEach(function(t) { t.classList.remove('active'); });
        tab.classList.add('active');
        currentMode = tab.getAttribute('data-mode');
        document.getElementById('krdGateTeamFields').style.display = currentMode === 'team' ? 'block' : 'none';
        document.getElementById('krdGateGuestFields').style.display = currentMode === 'guest' ? 'block' : 'none';
        document.getElementById('krdGateErrBox').style.display = 'none';
      });
    });

    document.getElementById('krdGateSubmitBtn').addEventListener('click', submitGateLogin);
    document.getElementById('krdGateTeamPwd').addEventListener('keydown', function(e) { if (e.key === 'Enter') submitGateLogin(); });
    document.getElementById('krdGateGuestCode').addEventListener('keydown', function(e) { if (e.key === 'Enter') submitGateLogin(); });

    var admJumpBtn = document.getElementById('krdGateAdmJump');
    if (admJumpBtn) admJumpBtn.addEventListener('click', function() {
      unlockGateDom();
      var slug = (window.S && window.S.settings && window.S.settings.admin_slug) ? window.S.settings.admin_slug : 'krd-kontrol';
      window.location.hash = '#/' + slug;
    });

    document.getElementById('krdUserLogoutBtn').addEventListener('click', function() {
      var tok = localStorage.getItem(TOKEN_KEY) || '';
      fetch('/api/access/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-access-token': tok },
        body: JSON.stringify({ token: tok })
      }).finally(function() {
        localStorage.removeItem(TOKEN_KEY);
        pill.style.display = 'none';
        checkAccessStatus();
      });
    });
  }

  function populateTeamDropdown() {
    var sel = document.getElementById('krdGateTeamSelect');
    if (!sel) return;
    var prev = sel.value;
    var teams = extractLeagueTeams();
    if (!teams.length) {
      sel.innerHTML = '<option value="">-- Takım listesi bekleniyor --</option>';
      return;
    }
    sel.innerHTML = '<option value="">-- Takımınızı Seçin (' + teams.length + ' Takım) --</option>' + teams.map(function(t) {
      return '<option value="' + t.replace(/"/g, '&quot;') + '">' + t + '</option>';
    }).join('');
    if (prev && teams.indexOf(prev) !== -1) sel.value = prev;
  }

  function submitGateLogin() {
    var errBox = document.getElementById('krdGateErrBox');
    var btn = document.getElementById('krdGateSubmitBtn');
    errBox.style.display = 'none';

    var payload = currentMode === 'team'
      ? { mode: 'team', team: document.getElementById('krdGateTeamSelect').value, password: document.getElementById('krdGateTeamPwd').value }
      : { mode: 'guest', code: document.getElementById('krdGateGuestCode').value };

    btn.disabled = true;
    btn.textContent = 'Doğrulanıyor...';

    fetch('/api/access/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    .then(function(r) { return r.json(); })
    .then(function(data) {
      btn.disabled = false;
      btn.textContent = 'Sisteme Giriş Yap →';
      if (!data.ok) {
        errBox.textContent = '⚠️ ' + (data.error || 'Giriş başarısız.');
        errBox.style.display = 'block';
        return;
      }
      localStorage.setItem(TOKEN_KEY, data.token);
      unlockGateDom();
      showSessionPill(data.session);
    })
    .catch(function() {
      btn.disabled = false;
      btn.textContent = 'Sisteme Giriş Yap →';
      errBox.textContent = '⚠️ Bağlantı hatası oluştu.';
      errBox.style.display = 'block';
    });
  }

  function showSessionPill(session) {
    var pill = document.getElementById('krdUserSessionPill');
    var lbl = document.getElementById('krdUserSessionLabel');
    if (!pill || !lbl || !session) return;
    lbl.textContent = (session.type === 'guest' ? '🎟️ ' : '🛡️ ') + session.label;
    pill.style.display = 'inline-flex';
    if (session.type !== 'guest' && session.label) {
      try { localStorage.setItem('krd_active_team_name', String(session.label).trim()); } catch (_) {}
      if (typeof window.krdSyncPushTeam === 'function') window.krdSyncPushTeam(String(session.label).trim());
    }
  }

  function checkAccessStatus() {
    if (document.hidden || accessStatusInFlight) return;
    buildGateOverlay();
    populateTeamDropdown();
    cleanStrayNotFoundBottom();

    if (isOnAdminRoute() || isAdminAuthenticated()) {
      unlockGateDom();
      return;
    }

    var tok = localStorage.getItem(TOKEN_KEY) || '';
    accessStatusInFlight = true;
    fetch('/api/access/status?token=' + encodeURIComponent(tok), {
      headers: { 'x-access-token': tok }
    })
    .then(function(r) { return r.json(); })
    .then(function(data) {
      if (!data || !data.ok) return;
      if (Array.isArray(data.configuredTeams)) {
        knownTeamsList = Array.from(new Set(knownTeamsList.concat(data.configuredTeams.map(function(x) { return x.name; }))));
      }
      populateTeamDropdown();

      if (!data.gateEnabled) {
        unlockGateDom();
        return;
      }
      if (data.authenticated && data.session) {
        unlockGateDom();
        showSessionPill(data.session);
      } else {
        localStorage.removeItem(TOKEN_KEY);
        document.getElementById('krdUserSessionPill').style.display = 'none';
        lockGateDom();
      }
    })
    .catch(function() {})
    .finally(function() { accessStatusInFlight = false; });
  }

  // Sitenin kendi window.api() fonksiyonunu ('X-KL': '1' ve credentials: 'same-origin') kullan!
  function callAdminApi(method, url, bodyObj) {
    if (typeof window.api === 'function') {
      return window.api(method, url, bodyObj);
    }
    return fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json', 'X-KL': '1' },
      credentials: 'same-origin',
      body: bodyObj ? JSON.stringify(bodyObj) : undefined
    }).then(function(r) { return r.json(); });
  }

  function injectTabIntoExistingAdminScreen() {
    if (!isAdminAuthenticated() || !isOnAdminRoute()) return;
    var tabsGrid = document.querySelector('#app .adm-tabs-grid, #app .tabs');
    if (!tabsGrid) return;
    tabsGrid.classList.add('adm-tabs-grid');

    if (!window.krdHasAdminPermission || !window.krdHasAdminPermission('maintenance')) {
      document.getElementById('krdExistingAdmMaintTabBtn')?.remove();
      document.getElementById('krdQuickMaintBox')?.remove();
    } else if (!document.getElementById('krdExistingAdmMaintTabBtn')) {
      var mBtn = document.createElement('button');
      mBtn.type = 'button';
      mBtn.id = 'krdExistingAdmMaintTabBtn';
      mBtn.textContent = '🛠️ Bakım Modu & Ayarlar';
      mBtn.onclick = function() {
        // Önce varsa "Eklemeler ve Görüntü" veya "Ayarlar" sekmesini aç
        var allTabs = Array.from(tabsGrid.querySelectorAll('button'));
        var extTab = allTabs.find(function(b) { return /Eklemeler|Bakım/i.test(b.textContent || ''); });
        if (extTab && extTab !== mBtn) extTab.click();
        setTimeout(function() {
          // Bakım modu kutusunu bul ve görünür yapıp kaydır
          var targetEl = Array.from(document.querySelectorAll('#app h3, #app h4, #app label, #app .card, #app div')).find(function(el) {
            var t = (el.textContent || '');
            return /Bakım Modu/i.test(t) && el.offsetHeight > 0 && el.offsetHeight < 500;
          });
          if (targetEl) {
            targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            targetEl.style.outline = '2px solid #38bdf8';
            targetEl.style.borderRadius = '12px';
            setTimeout(function() { targetEl.style.outline = ''; }, 2500);
          } else {
            // Eğer henüz render edilmediyse doğrudan hızlı Bakım Modu kontrol kutusu aç
            var quickBox = document.getElementById('krdQuickMaintBox');
            if (quickBox) { quickBox.remove(); return; }
            quickBox = document.createElement('div');
            quickBox.id = 'krdQuickMaintBox';
            quickBox.style.cssText = 'margin-top:12px;background:linear-gradient(165deg,#0f172a,#080d1a);border:1px solid rgba(251,191,36,0.45);border-radius:16px;padding:16px;color:#f8fafc;';
            quickBox.innerHTML = '<div style="font-weight:800;font-size:15px;color:#fbbf24;margin-bottom:8px;">🛠️ Bakım Modu & Hızlı Site Ayarları</div><div style="font-size:12px;color:#94a3b8;margin-bottom:10px;">Yükleniyor...</div>';
            (window.krdSafeInsertAfterTabs ? window.krdSafeInsertAfterTabs(quickBox, tabsGrid) : ((tabsGrid && tabsGrid.parentNode) ? tabsGrid.parentNode.insertBefore(quickBox, tabsGrid.nextSibling) : (document.querySelector('#app') || document.body).appendChild(quickBox)));
            fetch('/api/krd-extras').then(function(r){ return r.json(); }).then(function(d){
              var ex = (d && d.extras) || {};
              var mOn = ex.maintenance === true;
              quickBox.innerHTML =
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">' +
                  '<div><div style="font-weight:800;font-size:15px;color:#fbbf24;">🛠️ Bakım Modu & Duyuru Ayarları</div><div style="font-size:11.5px;color:#94a3b8;">Bakım modu açıldığında ziyaretçiler bakım ekranını görür, yöneticiler siteye erişmeye devam eder.</div></div>' +
                  '<button type="button" id="krdQuickMaintToggle" style="border:none;border-radius:10px;padding:9px 14px;font-weight:800;font-size:12.5px;cursor:pointer;color:#fff;background:' + (mOn ? '#dc2626' : '#059669') + ';">' + (mOn ? '🔴 Bakım Modu: AÇIK (Kapat)' : '🟢 Bakım Modu: KAPALI (Aç)') + '</button>' +
                '</div>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                  '<input id="krdQuickMaintMsg" value="' + String(ex.maintenanceMsg || 'Sistem bakımda, kısa süre içinde tekrar yayındayız!').replace(/"/g, '&quot;') + '" placeholder="Bakım ekranı mesajı..." style="flex:1;min-width:200px;background:#020617;border:1px solid rgba(148,163,184,0.3);border-radius:10px;padding:8px 12px;color:#fff;font-size:12.5px;">' +
                  '<button type="button" id="krdQuickMaintSaveMsg" style="border:none;border-radius:10px;padding:8px 14px;background:#0284c7;color:#fff;font-weight:700;font-size:12.5px;cursor:pointer;">Mesajı Kaydet</button>' +
                '</div>';
              document.getElementById('krdQuickMaintToggle').onclick = function() {
                ex.maintenance = !mOn;
                ex.maintenanceMsg = document.getElementById('krdQuickMaintMsg').value;
                callAdminApi('POST', '/api/krd-extras', ex).then(function(){ quickBox.remove(); mBtn.click(); });
              };
              document.getElementById('krdQuickMaintSaveMsg').onclick = function() {
                ex.maintenanceMsg = document.getElementById('krdQuickMaintMsg').value;
                callAdminApi('POST', '/api/krd-extras', ex).then(function(){ alert('✅ Bakım mesajı kaydedildi!'); });
              };
            });
          }
        }, 120);
      };
      tabsGrid.appendChild(mBtn);
    }
    if (!window.krdHasAdminPermission || !window.krdHasAdminPermission('access')) {
      document.getElementById('krdExistingAdmAccessTabBtn')?.remove();
      document.getElementById('krdInlineAdminAccessBox')?.remove();
      inlineAccessOpen = false;
    } else if (!document.getElementById('krdExistingAdmAccessTabBtn')) {
      var tabBtn = document.createElement('button');
      tabBtn.type = 'button';
      tabBtn.id = 'krdExistingAdmAccessTabBtn';
      tabBtn.textContent = '🔐 Şifreler & Girişler';
      tabBtn.onclick = function() {
        inlineAccessOpen = !inlineAccessOpen;
        tabBtn.classList.toggle('on', inlineAccessOpen);
        renderInlineAdminAccessBox(tabsGrid);
      };
      tabsGrid.appendChild(tabBtn);
    }
    var accessTab = document.getElementById('krdExistingAdmAccessTabBtn');
    if (accessTab) accessTab.classList.toggle('on', inlineAccessOpen);
    if (inlineAccessOpen && !document.getElementById('krdInlineAdminAccessBox')) {
      renderInlineAdminAccessBox(tabsGrid);
    }
  }

  var adminTabInjectionScheduled = false;
  function scheduleAdminTabInjection() {
    if (adminTabInjectionScheduled || document.hidden) return;
    adminTabInjectionScheduled = true;
    setTimeout(function() {
      adminTabInjectionScheduled = false;
      if (isOnAdminRoute()) injectTabIntoExistingAdminScreen();
    }, 80);
  }

  function observeAdminTabHost() {
    var appRoot = document.getElementById('app');
    if (!appRoot || appRoot.__krdAccessTabObserver) return;
    var observer = new MutationObserver(scheduleAdminTabInjection);
    observer.observe(appRoot, { childList: true, subtree: true });
    appRoot.__krdAccessTabObserver = observer;
    scheduleAdminTabInjection();
  }

  var adminAccessOverviewCache = null;
  var adminAccessOverviewRequest = null;
  var adminAccessOverviewFetchedAt = 0;
  var adminActionInFlight = false;
  function adminPost(payload, tabsGrid) {
    if (adminActionInFlight) return;
    adminActionInFlight = true;
    callAdminApi('POST', '/api/admin/access/action', payload)
      .then(function() {
        return renderInlineAdminAccessBox(tabsGrid, true);
      })
      .catch(function(e) { alert('Hata: ' + (e && e.message ? e.message : 'İşlem başarısız')); })
      .finally(function() { adminActionInFlight = false; });
  }

  function renderInlineAdminAccessBox(tabsGrid, refreshData) {
    var box = document.getElementById('krdInlineAdminAccessBox');
    if (!inlineAccessOpen) {
      if (box) box.remove();
      return;
    }
    tabsGrid = (tabsGrid && tabsGrid.isConnected) ? tabsGrid : document.querySelector('#app .adm-tabs-grid');
    if (!tabsGrid) return;
    if (!box) {
      box = document.createElement('div');
      box.id = 'krdInlineAdminAccessBox';
      if (window.krdSafeInsertAfterTabs) window.krdSafeInsertAfterTabs(box, tabsGrid);
      else tabsGrid.parentNode.insertBefore(box, tabsGrid.nextSibling);
    }
    if (adminAccessOverviewCache && !refreshData) {
      renderAdminAccessOverview(box, adminAccessOverviewCache, tabsGrid);
      if (Date.now() - adminAccessOverviewFetchedAt < 30000) return;
    }
    if (!adminAccessOverviewCache) box.innerHTML = '<div style="font-size:12px;color:#94a3b8;">⏳ Şifre ve giriş kayıtları yükleniyor...</div>';
    if (adminAccessOverviewRequest) return adminAccessOverviewRequest;

    adminAccessOverviewRequest = callAdminApi('GET', '/api/admin/access/overview')
      .then(function(data) {
        adminAccessOverviewCache = data;
        adminAccessOverviewFetchedAt = Date.now();
        var currentBox = document.getElementById('krdInlineAdminAccessBox');
        var currentGrid = document.querySelector('#app .adm-tabs-grid');
        if (inlineAccessOpen && currentBox && currentGrid) renderAdminAccessOverview(currentBox, data, currentGrid);
      })
      .catch(function(e) {
        var currentBox = document.getElementById('krdInlineAdminAccessBox');
        if (inlineAccessOpen && currentBox) {
          currentBox.innerHTML = '<div style="color:#fca5a5;font-size:12px;">⚠️ Veri yüklenemedi: ' + (e && e.message ? e.message : 'Hata') + '</div>';
        }
      })
      .finally(function() { adminAccessOverviewRequest = null; });
    return adminAccessOverviewRequest;
  }

  function renderAdminAccessOverview(box, data, tabsGrid) {
        if (!data || !data.ok) {
          box.innerHTML = '<div style="color:#fca5a5;font-size:12px;">⚠️ Veri yüklenemedi: ' + ((data && data.error) || 'Yetki gerekli') + '</div>';
          return;
        }
        var savedScrollY = window.scrollY;
        var activeElement = document.activeElement;
        var activeSelector = activeElement && (activeElement.classList.contains('krd-tm-pwd-inp') || activeElement.classList.contains('krd-tm-save'))
          ? { team: activeElement.getAttribute('data-team'), className: activeElement.classList.contains('krd-tm-save') ? 'krd-tm-save' : 'krd-tm-pwd-inp' }
          : null;
        var allTeams = Array.from(new Set((data.dbTeams || []).concat(extractLeagueTeams()).concat(Object.keys(data.teams || {}))));
        var gateOn = Boolean(data.gateEnabled);

        var html = [
          '<div class="krd-aam-head">',
          '  <div>',
          '    <div style="font-size:15px;font-weight:800;color:#38bdf8;">🔐 Takım Şifreleri, Tek Girişlik Kodlar & Giriş Logları</div>',
          '    <div style="font-size:11px;color:#94a3b8;">Takımlara özel şifre atayın, giriş/çıkışları izleyin ve tek kullanımlık ziyaretçi kodu oluşturun.</div>',
          '  </div>',
          '  <button type="button" id="krdAamGateToggle" class="krd-aam-btn" style="background:' + (gateOn ? '#059669' : '#dc2626') + ';padding:8px 12px;">',
          (gateOn ? '🔒 Giriş Kapısı: AKTİF' : '🔓 Giriş Kapısı: KAPALI'),
          '  </button>',
          '</div>',
          '<div class="krd-aam-tabs">',
          '  <button type="button" class="krd-aam-tab ' + (activeAdminSubTab === 'teams' ? 'active' : '') + '" data-sub="teams">🛡️ Takımlar (' + allTeams.length + ')</button>',
          '  <button type="button" class="krd-aam-tab ' + (activeAdminSubTab === 'guests' ? 'active' : '') + '" data-sub="guests">🎟️ Tek Girişlik Kodlar (' + (data.guestCodes || []).length + ')</button>',
          '  <button type="button" class="krd-aam-tab ' + (activeAdminSubTab === 'sessions' ? 'active' : '') + '" data-sub="sessions">🟢 Aktif Oturumlar (' + (data.activeSessions || []).length + ')</button>',
          '  <button type="button" class="krd-aam-tab ' + (activeAdminSubTab === 'logs' ? 'active' : '') + '" data-sub="logs">📜 Loglar (' + (data.logs || []).length + ')</button>',
          '</div>'
        ];

        if (activeAdminSubTab === 'teams') {
          html.push('<div style="display:flex;gap:6px;margin-bottom:10px;"><input id="krdNewCustomTeamInp" class="krd-aam-inp" placeholder="Yeni takım/üye adı..." style="flex:1;"><button type="button" id="krdAddCustomTeamBtn" class="krd-aam-btn" style="background:#0284c7;">+ Ekle</button></div>');
          allTeams.forEach(function(tm) {
            var info = (data.teams && data.teams[tm]) || {};
            var isBlocked = Boolean(info.blocked);
            var hasPwd = Boolean(info.hasPassword || info.passwordHash || info.passwordPlain);
            var curPwd = info.passwordPlain || '';
            html.push(
              '<div class="krd-aam-row">' +
                '<div style="min-width:130px;">' +
                  '<div style="font-weight:800;font-size:13px;">' + tm + (isBlocked ? ' <span style="color:#f87171;font-size:11px;">(ENGELLİ)</span>' : '') + '</div>' +
                  '<div style="font-size:11px;color:' + (hasPwd ? '#34d399' : '#fbbf24') + ';">' + (curPwd ? 'Şifre: <b>' + curPwd + '</b>' : (hasPwd ? '🔒 Şifre tanımlı (hash\'li)' : '⚠️ Şifre atanmamış')) + '</div>' +
                '</div>' +
                '<div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;">' +
                  '<input type="text" class="krd-aam-inp krd-tm-pwd-inp" data-team="' + tm + '" value="' + curPwd + '" placeholder="Yeni şifre..." style="width:110px;">' +
                  '<button type="button" class="krd-aam-btn krd-tm-rand" data-team="' + tm + '" style="background:#475569;">🎲</button>' +
                  '<button type="button" class="krd-aam-btn krd-tm-save" data-team="' + tm + '" style="background:#0284c7;">Kaydet</button>' +
                  '<button type="button" class="krd-aam-btn krd-tm-kick" data-team="' + tm + '" style="background:#d97706;">Çıkış Yaptır</button>' +
                  '<button type="button" class="krd-aam-btn krd-tm-block" data-team="' + tm + '" data-blk="' + (isBlocked ? '0' : '1') + '" style="background:' + (isBlocked ? '#10b981' : '#dc2626') + ';">' + (isBlocked ? 'Engeli Aç' : 'Engelle') + '</button>' +
                  '<button type="button" class="krd-aam-btn krd-tm-del" data-team="' + tm + '" style="background:#7f1d1d;">Sil</button>' +
                '</div>' +
              '</div>'
            );
          });
        }
        else if (activeAdminSubTab === 'guests') {
          html.push(
            '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">' +
              '<input id="krdGuestNoteInp" class="krd-aam-inp" placeholder="Kime verilecek? (Örn: Ahmet misafir)" style="flex:1;min-width:150px;">' +
              '<button type="button" id="krdCreate1CodeBtn" class="krd-aam-btn" style="background:#10b981;padding:8px 12px;">+ 1 Tek Girişlik Kod</button>' +
              '<button type="button" id="krdCreate5CodeBtn" class="krd-aam-btn" style="background:#0284c7;padding:8px 12px;">+ 5 Kod</button>' +
            '</div>'
          );
          (data.guestCodes || []).forEach(function(c) {
            html.push(
              '<div class="krd-aam-row">' +
                '<div>' +
                  '<span style="font-family:monospace;font-size:13.5px;font-weight:800;color:#7dd3fc;">' + c.code + '</span> ' +
                  (c.note ? '<span style="font-size:11.5px;color:#cbd5e1;">(' + c.note + ')</span> ' : '') +
                  '<span style="font-size:11px;padding:2px 7px;border-radius:99px;background:' + (c.used ? 'rgba(239,68,68,0.2)' : 'rgba(16,185,129,0.2)') + ';color:' + (c.used ? '#fca5a5' : '#6ee7b7') + ';">' + (c.used ? '🔴 Kullanıldı' : '🟢 Hazır') + '</span>' +
                '</div>' +
                '<div style="display:flex;gap:5px;">' +
                  '<button type="button" class="krd-aam-btn krd-copy-code" data-code="' + c.code + '" style="background:#334155;">📋 Kopyala</button>' +
                  '<button type="button" class="krd-aam-btn krd-del-code" data-code="' + c.code + '" style="background:#991b1b;">Sil</button>' +
                '</div>' +
              '</div>'
            );
          });
        }
        else if (activeAdminSubTab === 'sessions') {
          if (!(data.activeSessions || []).length) html.push('<div style="font-size:12px;color:#94a3b8;padding:10px;">Şu anda aktif üye/misafir oturumu yok.</div>');
          (data.activeSessions || []).forEach(function(s) {
            html.push(
              '<div class="krd-aam-row">' +
                '<div><div style="font-weight:800;font-size:12.5px;">' + (s.type === 'guest' ? '🎟️ ' : '🛡️ ') + s.label + '</div><div style="font-size:11px;color:#94a3b8;">IP: ' + s.ip + ' • ' + s.ua + '</div></div>' +
                '<button type="button" class="krd-aam-btn krd-kick-tok" data-tok="' + s.token + '" style="background:#dc2626;">Oturumu Kapat</button>' +
              '</div>'
            );
          });
        }
        else if (activeAdminSubTab === 'logs') {
          html.push('<div style="display:flex;justify-content:flex-end;margin-bottom:8px;"><button type="button" id="krdClearLogsBtn" class="krd-aam-btn" style="background:#475569;">🗑️ Logları Temizle</button></div>');
          (data.logs || []).slice(0, 50).forEach(function(lg) {
            var isBad = /HATALI|YANLIŞ|ENGELLİ|RED|ŞİFRE TANIMSIZ/i.test(lg.status || '');
            var dt = lg.time ? new Date(lg.time).toLocaleString('tr-TR') : '';
            html.push(
              '<div class="krd-aam-row">' +
                '<div><div style="font-size:12px;font-weight:800;color:' + (isBad ? '#fca5a5' : '#6ee7b7') + ';">[' + lg.status + '] ' + lg.label + '</div><div style="font-size:11px;color:#94a3b8;">' + lg.detail + ' • IP: <b>' + lg.ip + '</b> • ' + dt + '</div></div>' +
                (lg.ip ? '<button type="button" class="krd-aam-btn krd-blk-ip" data-ip="' + lg.ip + '" style="background:#7f1d1d;">🚫 IP Engelle</button>' : '') +
              '</div>'
            );
          });
        }

        box.innerHTML = html.join('');
        if (box.dataset.krdNoSubmit !== '1') {
          box.dataset.krdNoSubmit = '1';
          box.addEventListener('click', function(event) {
            if (event.target.closest && event.target.closest('button')) event.preventDefault();
          });
        }

        document.getElementById('krdAamGateToggle').onclick = function() { adminPost({ action: 'toggle_gate', enabled: !gateOn }, tabsGrid); };
        box.querySelectorAll('.krd-aam-tab').forEach(function(t) {
          t.onclick = function() { activeAdminSubTab = t.getAttribute('data-sub'); renderInlineAdminAccessBox(tabsGrid); };
        });
        var addCustomBtn = document.getElementById('krdAddCustomTeamBtn');
        if (addCustomBtn) addCustomBtn.onclick = function() {
          var v = (document.getElementById('krdNewCustomTeamInp').value || '').trim();
          if (v) adminPost({ action: 'set_team_password', team: v, password: 'KRD' + Math.floor(1000 + Math.random() * 9000) }, tabsGrid);
        };
        box.querySelectorAll('.krd-tm-rand').forEach(function(b) {
          b.onclick = function() {
            var tm = b.getAttribute('data-team');
            var inp = box.querySelector('.krd-tm-pwd-inp[data-team="' + tm + '"]');
            if (inp) inp.value = 'KRD' + Math.floor(1000 + Math.random() * 9000);
          };
        });
        box.querySelectorAll('.krd-tm-save').forEach(function(b) {
          b.onclick = function() {
            var tm = b.getAttribute('data-team');
            var inp = box.querySelector('.krd-tm-pwd-inp[data-team="' + tm + '"]');
            if (inp && inp.value.trim()) adminPost({ action: 'set_team_password', team: tm, password: inp.value.trim() }, tabsGrid);
          };
        });
        box.querySelectorAll('.krd-tm-kick').forEach(function(b) {
          b.onclick = function() { adminPost({ action: 'kick_team_sessions', team: b.getAttribute('data-team') }, tabsGrid); };
        });
        box.querySelectorAll('.krd-tm-block').forEach(function(b) {
          b.onclick = function() { adminPost({ action: 'toggle_team_block', team: b.getAttribute('data-team'), blocked: b.getAttribute('data-blk') === '1' }, tabsGrid); };
        });
        box.querySelectorAll('.krd-tm-del').forEach(function(b) {
          b.onclick = function() { if (confirm('Bu takımın şifresini silmek istiyor musunuz?')) adminPost({ action: 'delete_team_password', team: b.getAttribute('data-team') }, tabsGrid); };
        });
        var c1 = document.getElementById('krdCreate1CodeBtn');
        if (c1) c1.onclick = function() { adminPost({ action: 'create_guest_codes', count: 1, note: document.getElementById('krdGuestNoteInp').value }, tabsGrid); };
        var c5 = document.getElementById('krdCreate5CodeBtn');
        if (c5) c5.onclick = function() { adminPost({ action: 'create_guest_codes', count: 5, note: document.getElementById('krdGuestNoteInp').value }, tabsGrid); };
        box.querySelectorAll('.krd-copy-code').forEach(function(b) {
          b.onclick = function() {
            var code = b.getAttribute('data-code');
            if (navigator.clipboard) navigator.clipboard.writeText('🏆 KRD Ligi Tek Girişlik Ziyaretçi Kodun: ' + code + '\n🔗 Giriş: ' + window.location.origin);
            b.textContent = '✅ Kopyalandı';
          };
        });
        box.querySelectorAll('.krd-del-code').forEach(function(b) {
          b.onclick = function() { adminPost({ action: 'delete_guest_code', code: b.getAttribute('data-code') }, tabsGrid); };
        });
        box.querySelectorAll('.krd-kick-tok').forEach(function(b) {
          b.onclick = function() { adminPost({ action: 'kick_single_session', token: b.getAttribute('data-tok') }, tabsGrid); };
        });
        box.querySelectorAll('.krd-blk-ip').forEach(function(b) {
          b.onclick = function() { if (confirm('Bu IP engellensin mi?')) adminPost({ action: 'block_ip', targetIp: b.getAttribute('data-ip') }, tabsGrid); };
        });
        var clrBtn = document.getElementById('krdClearLogsBtn');
        if (clrBtn) clrBtn.onclick = function() { adminPost({ action: 'clear_logs' }, tabsGrid); };
        requestAnimationFrame(function() {
          window.scrollTo(0, savedScrollY);
          if (activeSelector) {
            var input = Array.from(box.querySelectorAll('.' + activeSelector.className)).find(function(el) {
              return el.getAttribute('data-team') === activeSelector.team;
            });
            if (input) input.focus({ preventScroll: true });
          }
        });
  }

  if (document.body) checkAccessStatus();
  document.addEventListener('DOMContentLoaded', function() {
    checkAccessStatus();
    observeAdminTabHost();
    scheduleAdminTabInjection();
  });
  window.addEventListener('hashchange', function() {
    checkAccessStatus();
    scheduleAdminTabInjection();
  });
  document.addEventListener('visibilitychange', scheduleAdminTabInjection);
  observeAdminTabHost();
  scheduleAdminTabInjection();
  // Yönetici ekranı kontrollerini arka planda ve makul aralıklarla eşitle.
  setInterval(function() {
    if (document.hidden) return;
    injectTabIntoExistingAdminScreen();
    cleanStrayNotFoundBottom();
    if (!isOnAdminRoute() && !isAdminAuthenticated()) {
      checkAccessStatus();
    }
  }, 30000);
})();
