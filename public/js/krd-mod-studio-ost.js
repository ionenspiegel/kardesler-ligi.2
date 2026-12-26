
(function() {
  var OST_TRACKS = [];
  var MEMORY_KEY = 'krd_admin_ai_memory_v3';
  var LAST_KOMISER_KEY = 'krd_last_komiser_text';
  var LAST_TICKER_KEY = 'krd_last_ticker_text';
  var ostAudio = new Audio();
  ostAudio.preload = 'metadata';
  var currentIndex = -1;

  function escHtml(s) {
    return String(s || '').replace(/[&<>"']/g, function(m) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]; });
  }
  function loadMemory() {
    try { var arr = JSON.parse(localStorage.getItem(MEMORY_KEY) || '[]'); return Array.isArray(arr) ? arr.slice(-40) : []; } catch (e) { return []; }
  }
  function saveMemory(list) {
    try { localStorage.setItem(MEMORY_KEY, JSON.stringify((list || []).slice(-40))); } catch (e) {}
  }

  // 1. SADECE GERÇEK SAĞ ALT AI BUTONUNU GÜZELLEŞTİR (Göz/şifre butonuna asla dokunma!)
  function upgradeRealAiFab() {
    var vw = window.innerWidth || document.documentElement.clientWidth;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    document.querySelectorAll('button, div[role="button"]').forEach(function(el) {
      if (el.dataset.krdRealAiDone === '1') return;
      if (el.closest('form') || el.closest('input') || /göster|gizle|eye|password/i.test((el.title || '') + (el.getAttribute('aria-label') || '') + el.className)) return;
      var style = window.getComputedStyle(el);
      if (style.position !== 'fixed') return;
      var rect = el.getBoundingClientRect();
      // Sağ alt köşedeki gerçek AI yuvarlağını hedefle (bottom 10..135px, right 5..35px, kare 40..68px)
      if (rect.width >= 40 && rect.width <= 68 && rect.height >= 40 && rect.height <= 68 &&
          (vw - rect.right) >= 4 && (vw - rect.right) <= 35 &&
          (vh - rect.bottom) >= 10 && (vh - rect.bottom) <= 135) {
        el.dataset.krdRealAiDone = '1';
        el.classList.add('krd-real-ai-pill');
        el.innerHTML =
          '<span class="krd-ai-orb"><span class="krd-ai-orb-inner">✦</span></span>' +
          '<span class="krd-ai-label">KRD AI</span>' +
          '<span class="krd-ai-dot"></span>';
      }
    });
  }

  // 2. KRD OST PANELİNİ YERLEŞTİR
  function updateOstUI() {
    document.querySelectorAll('#krdStudioOstPanel .krd-ost-item').forEach(function(row, idx) {
      var playing = (idx === currentIndex && !ostAudio.paused);
      row.classList.toggle('is-playing', playing);
      var btn = row.querySelector('.krd-ost-play-btn');
      if (btn) btn.textContent = playing ? '⏸' : '▶';
    });
  }
  function toggleTrack(idx) {
    if (!OST_TRACKS || !OST_TRACKS[idx]) return;
    if (currentIndex === idx) {
      if (ostAudio.paused) {
        document.querySelectorAll('audio, video').forEach(function(a) { if (a !== ostAudio && !a.paused) try { a.pause(); } catch (e) {} });
        ostAudio.play();
      } else { ostAudio.pause(); }
      updateOstUI();
      return;
    }
    currentIndex = idx;
    document.querySelectorAll('audio, video').forEach(function(a) { if (a !== ostAudio && !a.paused) try { a.pause(); } catch (e) {} });
    ostAudio.src = OST_TRACKS[idx].file;
    ostAudio.play();
    updateOstUI();
  }
  ostAudio.addEventListener('timeupdate', function() {
    if (currentIndex < 0 || !ostAudio.duration) return;
    var pct = Math.min(100, (ostAudio.currentTime / ostAudio.duration) * 100);
    var rows = document.querySelectorAll('#krdStudioOstPanel .krd-ost-item');
    if (rows[currentIndex]) { var f = rows[currentIndex].querySelector('.krd-ost-progress-fill'); if (f) f.style.width = pct + '%'; }
  });
  ostAudio.addEventListener('ended', function() { if (OST_TRACKS.length) toggleTrack((currentIndex + 1) % OST_TRACKS.length); });

  function syncOstPanel() {
    if (!OST_TRACKS || !OST_TRACKS.length) return;
    var mp3Btn = Array.from(document.querySelectorAll('button, label, span, div')).find(function(el) {
      return !el.closest('#krdStudioOstPanel') && el.children.length === 0 && /\+\s*MP3/i.test((el.textContent || '').trim());
    });
    var targetAfter = null;
    if (mp3Btn) {
      var cur = mp3Btn.parentElement;
      while (cur && cur !== document.body) {
        if (cur.offsetHeight >= 40 && cur.offsetHeight <= 150 && cur.offsetWidth > 220) { targetAfter = cur; break; }
        cur = cur.parentElement;
      }
    }
    var targetBefore = !targetAfter ? Array.from(document.querySelectorAll('h1, h2, h3, div, span')).find(function(el) {
      return !el.closest('#krdStudioOstPanel') && el.children.length === 0 && /^Puan Durumu$/i.test((el.textContent || '').trim());
    }) : null;

    if (!targetAfter && !targetBefore) return;
    var panel = document.getElementById('krdStudioOstPanel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'krdStudioOstPanel';
      var listHtml = OST_TRACKS.map(function(t, i) {
        return '<div class="krd-ost-item" data-ost-idx="' + i + '">' +
          '<div class="krd-ost-row-top">' +
            '<div style="display:flex;align-items:center;gap:11px;min-width:0;">' +
              '<button type="button" class="krd-ost-play-btn">▶</button>' +
              '<div style="min-width:0;"><div class="krd-ost-name">' + escHtml(t.title) + '</div><div class="krd-ost-sub">KRD Özel Yapım • OST #' + (i + 1) + '</div></div>' +
            '</div>' +
            '<div class="krd-ost-eq"><span></span><span></span><span></span><span></span></div>' +
          '</div>' +
          '<div class="krd-ost-progress-bg"><div class="krd-ost-progress-fill"></div></div>' +
        '</div>';
      }).join('');
      panel.innerHTML = '<div class="krd-ost-header"><div class="krd-ost-title">🎧 KRD Orijinal Soundtrack (OST)</div><span class="krd-ost-badge">🏟️ KRD Stüdyo (Özel)</span></div><div class="krd-ost-list">' + listHtml + '</div>';
      panel.querySelectorAll('.krd-ost-item').forEach(function(row) {
        row.addEventListener('click', function() { toggleTrack(parseInt(row.getAttribute('data-ost-idx'), 10)); });
      });
    }
    if (targetAfter && targetAfter.parentNode && targetAfter.nextElementSibling !== panel) {
      targetAfter.parentNode.insertBefore(panel, targetAfter.nextSibling);
    } else if (targetBefore && targetBefore.parentNode && targetBefore.previousElementSibling !== panel) {
      targetBefore.parentNode.insertBefore(panel, targetBefore);
    }
  }

  // 3. YÖNETİCİ KRD AI — SADECE GİRİŞ YAPILDIKTAN SONRA AÇILSIN (Login ekranında asla çıkmasın!)
  var origFetch = window.fetch;
  function detectAdminAction(userText) {
    var kMatch = userText.match(/(?:komiser(?:\s+duyurusu(?:na)?)?|duyuru(?:ya)?)\s*(?:yaz|ekle|güncelle|yap|değiştir)?\s*[:\-]?\s*["“]?([^"”\n]{3,})["”]?/i);
    if (kMatch && /komiser/i.test(userText)) {
      var kTxt = kMatch[1].replace(/^(?:olarak|şunu|bunu|yaz|ekle|güncelle)\s+/i, '').trim();
      if (kTxt.length >= 3) return { type: 'set_komiser', text: kTxt, label: '🚨 Komiser Duyurusuna Yaz: "' + kTxt.slice(0, 42) + '"' };
    }
    var tMatch = userText.match(/(?:canlı\s*akış(?:a)?|ticker(?:a)?)\s*(?:yaz|ekle|güncelle|yap|değiştir)?\s*[:\-]?\s*["“]?([^"”\n]{3,})["”]?/i);
    if (tMatch && /canlı\s*akış|ticker/i.test(userText)) {
      var tTxt = tMatch[1].replace(/^(?:olarak|şunu|bunu|yaz|ekle|güncelle)\s+/i, '').trim();
      if (tTxt.length >= 3) return { type: 'set_ticker', text: tTxt, label: '📡 Canlı Akışa Yaz: "' + tTxt.slice(0, 42) + '"' };
    }
    var pMatch = userText.match(/([a-zA-Z0-9çğıöşüÇĞİÖŞÜ_.\- ]{2,24})\s*(?:takımına|oyuncusuna|adlı\s+oyuncuya|kısaltmalı)?\s*([+-]\d+)\s*(?:puan|ceza)/i);
    if (pMatch) return { type: 'apply_penalty', team: pMatch[1].trim(), points: parseInt(pMatch[2], 10), label: '⚖️ Uygula: ' + pMatch[1].trim() + ' (' + pMatch[2] + ' Puan)' };
    var aMatch = userText.match(/(?:takım\s+ekle|yeni\s+takım)\s*[:\-]?\s*([a-zA-Z0-9çğıöşüÇĞİÖŞÜ_.\- ]{2,25})/i);
    if (aMatch) return { type: 'add_team', name: aMatch[1].trim(), label: '➕ Takım Ekle: ' + aMatch[1].trim() };
    var dMatch = userText.match(/([a-zA-Z0-9çğıöşüÇĞİÖŞÜ_.\- ]{2,24})\s*(?:takımını\s+sil|ligden\s+sil|ihraç\s+et)/i);
    if (dMatch) return { type: 'delete_team', name: dMatch[1].trim(), label: '🗑️ Takımı Ligden Sil: ' + dMatch[1].trim() };
    return null;
  }

  async function executeAdminAction(act, btnEl) {
    if (!act) return;
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = '⏳ Uygulanıyor...'; }
    try {
      var st = await (await origFetch('/api/state')).json();
      if (act.type === 'set_komiser') {
        await origFetch('/api/admin/news', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tag: 'KRD FEDERASYONU', text: act.text }) });
        localStorage.setItem(LAST_KOMISER_KEY, act.text);
      } else if (act.type === 'set_ticker') {
        await origFetch('/api/admin/ticker', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: act.text }) });
        localStorage.setItem(LAST_TICKER_KEY, act.text);
      } else if (act.type === 'apply_penalty') {
        var found = (st.teams || []).find(function(t) { return (t.name || '').toLowerCase().indexOf(act.team.toLowerCase()) !== -1 || (t.short || '').toLowerCase() === act.team.toLowerCase(); });
        if (!found) throw new Error('Takım bulunamadı: ' + act.team);
        var curPens = [];
        try { curPens = JSON.parse((st.settings && st.settings.penalties) || '[]'); } catch (e) {}
        curPens = curPens.filter(function(p) { return Number(p.team_id) !== Number(found.id); });
        if (act.points !== 0) curPens.push({ team_id: found.id, points: act.points, reason: 'KRD AI Yönetici Kararı' });
        await origFetch('/api/admin/penalties', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(curPens) });
      } else if (act.type === 'add_team') {
        var shortCode = act.name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 3) || 'KRD';
        await origFetch('/api/admin/teams', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: act.name, short: shortCode, color: '#38bdf8' }) });
      } else if (act.type === 'delete_team') {
        var found2 = (st.teams || []).find(function(t) { return (t.name || '').toLowerCase().indexOf(act.name.toLowerCase()) !== -1 || (t.short || '').toLowerCase() === act.name.toLowerCase(); });
        if (!found2) throw new Error('Takım bulunamadı: ' + act.name);
        await origFetch('/api/admin/teams/' + found2.id, { method: 'DELETE' });
      }
      if (btnEl) { btnEl.textContent = '✅ Uygulandı!'; btnEl.style.background = '#0284c7'; }
      if (typeof window.load === 'function') window.load();
    } catch (err) {
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = '❌ Hata: ' + (err.message || 'Başarısız'); }
    }
  }

  function renderProAdminAiOnlyWhenLoggedIn() {
    // Giriş formu (password input) ekrandaysa KESİNLİKLE gösterme!
    var hasLoginInput = document.querySelector('input[type="password"]');
    var existingCard = document.getElementById('krdProAdminAiCard');
    if (hasLoginInput) {
      if (existingCard) existingCard.remove();
      return;
    }

    // Sadece gerçekten giriş yapılmış yönetici paneli öğeleri (Çıkış Yap / Maç Ekle / Puan Cezası) varsa aç
    var loggedInMarker = Array.from(document.querySelectorAll('h2, h3, button')).find(function(el) {
      return /^(Maç Ekle|Takım Ekle|Yeni Sezon|Çıkış Yap|Puan Cezası)$/i.test((el.textContent || '').trim());
    });
    if (!loggedInMarker || existingCard) return;

    var container = document.createElement('div');
    container.id = 'krdProAdminAiCard';
    container.innerHTML =
      '<div class="krd-pro-ai-top">' +
        '<div><div class="krd-pro-ai-title">🧠 KRD AI • Komiser & Lig Komuta Merkezi</div><div class="krd-pro-ai-sub">Kalıcı Hafıza Aktif • Komiser Duyurusu & Tablo Yetkili</div></div>' +
      '</div>' +
      '<div class="krd-pro-ai-toolbar">' +
        '<button type="button" class="krd-pro-ai-pill" data-quick="Komiser duyurusuna yaz: ">🚨 Komiser Duyurusu</button>' +
        '<button type="button" class="krd-pro-ai-pill" data-quick="Canlı akışa yaz: ">📡 Canlı Akış</button>' +
        '<button type="button" class="krd-pro-ai-pill danger" id="krdProAiClearMem">🧹 Hafızayı Sıfırla</button>' +
      '</div>' +
      '<div class="krd-pro-ai-messages" id="krdProAiMsgs"></div>' +
      '<form class="krd-pro-ai-input-row" id="krdProAiForm">' +
        '<input type="text" class="krd-pro-ai-input" id="krdProAiInput" placeholder="Komut verin: Komiser duyurusuna yaz: ..." autocomplete="off" />' +
        '<button type="submit" class="krd-pro-ai-send">Gönder ⚡</button>' +
      '</form>';

    var targetBox = loggedInMarker.closest('.card') || loggedInMarker.parentElement;
    if (targetBox && targetBox.parentNode) targetBox.parentNode.insertBefore(container, targetBox);

    container.querySelectorAll('[data-quick]').forEach(function(p) {
      p.addEventListener('click', function() { var i = document.getElementById('krdProAiInput'); if (i) { i.value = p.getAttribute('data-quick'); i.focus(); } });
    });
    document.getElementById('krdProAiClearMem').addEventListener('click', function() { localStorage.removeItem(MEMORY_KEY); renderMessages(); });
    document.getElementById('krdProAiForm').addEventListener('submit', async function(e) {
      e.preventDefault();
      var inp = document.getElementById('krdProAiInput');
      var text = (inp && inp.value || '').trim();
      if (!text) return;
      inp.value = '';
      var mem = loadMemory();
      mem.push({ role: 'user', text: text });
      saveMemory(mem);
      renderMessages();

      var action = detectAdminAction(text);
      var replyText = '';
      try {
        var res = await origFetch('/api/admin/ai-chat', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, prompt: text, history: mem.slice(-12) })
        });
        if (res.ok) { var d = await res.json(); replyText = d.reply || d.answer || d.text || ''; }
      } catch (err) {}
      if (!replyText) replyText = action ? 'Emriniz hafızaya işlendi. Onayla butonuna basarak uygulayabilirsiniz.' : 'Mesajınız hafızaya kaydedildi.';
      mem.push({ role: 'ai', text: replyText, action: action });
      saveMemory(mem);
      renderMessages();
    });
    renderMessages();
  }

  function renderMessages() {
    var box = document.getElementById('krdProAiMsgs');
    if (!box) return;
    var mem = loadMemory();
    if (!mem.length) {
      box.innerHTML = '<div class="krd-pro-msg ai">Merhaba Komiser! Önceki konuşmalarınızı hatırlıyorum. Doğrudan <b>Komiser Duyurusu</b> yazabilir, <b>Canlı Akışı</b> ayrı güncelleyebilir, <b>puan cezası</b> verebilir veya <b>takım ekleyip silebilirsiniz</b>.</div>';
      return;
    }
    box.innerHTML = mem.map(function(m, idx) {
      var actHtml = (m.role === 'ai' && m.action) ? '<div class="krd-pro-action-box"><span style="font-size:11.5px;font-weight:700;color:#67e8f9;">' + escHtml(m.action.label) + '</span><button type="button" class="krd-pro-exec-btn" data-act-idx="' + idx + '">⚡ Onayla ve Uygula</button></div>' : '';
      return '<div class="krd-pro-msg ' + (m.role === 'user' ? 'user' : 'ai') + '"><div>' + escHtml(m.text).replace(/\n/g, '<br>') + '</div>' + actHtml + '</div>';
    }).join('');
    box.querySelectorAll('[data-act-idx]').forEach(function(btn) {
      btn.addEventListener('click', function() { var item = mem[parseInt(btn.getAttribute('data-act-idx'), 10)]; if (item && item.action) executeAdminAction(item.action, btn); });
    });
    box.scrollTop = box.scrollHeight;
  }

  function runAll() {
    syncOstPanel();
    upgradeRealAiFab();
    renderProAdminAiOnlyWhenLoggedIn();
  }

  var runAllTimer = null;
  function scheduleRunAll() {
    if (document.hidden || runAllTimer) return;
    runAllTimer = setTimeout(function() {
      runAllTimer = null;
      if (!document.hidden) runAll();
    }, 120);
  }
  var appObserver = null;
  var bodyObserver = null;
  function observeAppMutations() {
    var appRoot = document.getElementById('app');
    if (!bodyObserver && document.body) {
      bodyObserver = new MutationObserver(scheduleRunAll);
      bodyObserver.observe(document.body, { childList: true });
    }
    if (!appRoot || appObserver) return;
    appObserver = new MutationObserver(scheduleRunAll);
    appObserver.observe(appRoot, { childList: true, subtree: true });
    scheduleRunAll();
  }
  document.addEventListener('DOMContentLoaded', observeAppMutations, { once: true });
  document.addEventListener('visibilitychange', scheduleRunAll);
  observeAppMutations();
})();
