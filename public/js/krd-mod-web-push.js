
(function() {
  // --- 1. CANLI WEB PUSH ABONELIGI ---
  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
    return outputArray;
  }

  const pushBtn = document.getElementById('krdPushBtn');
  function renderPushStatusBanner(state, label, subtext) {
    window.__krdPushStatus = state;
    if (typeof window.__krdRefreshStudioBell === 'function') {
      try { window.__krdRefreshStudioBell(); } catch {}
    }
    let bar = document.getElementById('krdPushStatusBar');
    if (!bar) {
      bar = document.createElement('button');
      bar.id = 'krdPushStatusBar';
      bar.type = 'button';
      bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;width:calc(100% - 20px);max-width:680px;margin:10px auto 8px;padding:11px 14px;border-radius:14px;border:1px solid rgba(148,163,184,0.28);background:rgba(15,23,42,0.88);color:#e2e8f0;font-size:13px;font-weight:700;cursor:pointer;text-align:left;backdrop-filter:blur(8px);box-shadow:0 4px 14px rgba(0,0,0,0.25);transition:all .2s ease;';
      bar.onclick = () => {
        if (state === 'denied') {
          alert('Bildirim izni kapalı. Chrome Ayarları → Site Ayarları → Bildirimler bölümünden krd-ligi.vercel.app iznini açabilirsin.');
          return;
        }
        subscribePush();
      };
      const anchor = document.querySelector('.ticker-wrap, .krd-ticker, #krdTicker, .wrap, main, header') || document.body.firstElementChild;
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(bar, anchor);
      else document.body.prepend(bar);
    }
    const themes = {
      active:  { bg: 'rgba(6,78,59,0.55)',   border: 'rgba(52,211,153,0.45)', dot: '#22c55e', badge: 'Açık' },
      expired: { bg: 'rgba(120,53,15,0.62)', border: 'rgba(251,191,36,0.55)', dot: '#f59e0b', badge: 'Yenile' },
      denied:  { bg: 'rgba(127,29,29,0.55)', border: 'rgba(248,113,113,0.45)', dot: '#ef4444', badge: 'Kapalı' },
      off:     { bg: 'rgba(12,74,110,0.55)', border: 'rgba(56,189,248,0.45)', dot: '#38bdf8', badge: 'Aç' }
    };
    const th = themes[state] || themes.off;
    bar.style.background = th.bg;
    bar.style.borderColor = th.border;
    bar.innerHTML =
      '<div style="display:flex;align-items:center;gap:9px;min-width:0;">' +
        '<span style="width:11px;height:11px;border-radius:50%;background:' + th.dot + ';box-shadow:0 0 8px ' + th.dot + ';flex-shrink:0;"></span>' +
        '<div style="min-width:0;">' +
          '<div style="line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + label + '</div>' +
          '<div style="font-size:11.5px;font-weight:500;color:rgba(226,232,240,0.86);margin-top:2px;">' + subtext + '</div>' +
        '</div>' +
      '</div>' +
      '<span style="flex-shrink:0;padding:5px 11px;border-radius:999px;font-size:11.5px;font-weight:800;background:rgba(255,255,255,0.14);border:1px solid rgba(255,255,255,0.22);">' + th.badge + '</span>';
    bar.onclick = () => {
      if (state === 'denied') {
        alert('Bildirim izni kapalı. Chrome Ayarları → Site Ayarları → Bildirimler bölümünden krd-ligi.vercel.app iznini açabilirsin.');
        return;
      }
      if (state === 'active') {
        if (confirm('Bildirim aboneliğin aktif ve devam ediyor. Yine de aboneliği yenileyip test bildirimi göndermek ister misin?')) {
          subscribePush();
        }
        return;
      }
      subscribePush();
    };
  }
  async function updatePushBtnState() {
    const isNativeApk = Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    if (isNativeApk) {
      const hasFcm = Boolean(localStorage.getItem('krd_fcm_token'));
      renderPushStatusBanner(
        'active',
        'APK Bildirimleri Aktif',
        hasFcm ? 'Firebase bağlı — uygulama kapalıyken bile düşer' : 'Firebase anlık bildirim sistemi hazırlanıyor'
      );
      const b = document.getElementById('krdPushStatusBar');
      if (b) {
        const badge = b.querySelector('span:last-child');
        if (badge) badge.textContent = 'FCM AKTİF';
        b.onclick = () => {
          alert('Android uygulamasında bildirimler doğrudan Firebase üzerinden gelir; tarayıcı aboneliği yenilemene gerek yok.');
        };
      }
      if (pushBtn) {
        pushBtn.innerHTML = '🔔<span style="position:absolute;top:2px;right:2px;width:9px;height:9px;background:#22c55e;border-radius:50%;border:1.5px solid #0f172a;"></span>';
        pushBtn.title = 'APK Bildirimleri Aktif (Firebase)';
        pushBtn.classList.add('subscribed');
      }
      return;
    }
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      if (pushBtn) pushBtn.style.display = 'none';
      return;
    }
    const perm = (typeof Notification !== 'undefined') ? Notification.permission : 'default';
    if (perm === 'denied') {
      renderPushStatusBanner('denied', 'Bildirim İzni Kapalı', 'Chrome site ayarlarından krd-ligi.vercel.app iznini aç');
      if (pushBtn) { pushBtn.innerHTML = '🔕'; pushBtn.title = 'Bildirim İzni Kapalı'; }
      return;
    }
    if (perm !== 'granted') {
      renderPushStatusBanner('off', 'Bildirimler Kapalı', 'Skor ve duyurular için dokunup abone ol');
      if (pushBtn) { pushBtn.innerHTML = '🔔'; pushBtn.title = 'Bildirimleri Aç'; }
      return;
    }
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      if (!sub) {
        localStorage.removeItem('krd_push_subscribed');
        renderPushStatusBanner('expired', 'Abonelik Süresi Doldu', 'Bildirimlerin gelmesi için dokunup yenile');
        if (pushBtn) { pushBtn.innerHTML = '🔔<span style="position:absolute;top:2px;right:2px;width:9px;height:9px;background:#f59e0b;border-radius:50%;border:1.5px solid #0f172a;"></span>'; pushBtn.title = 'Abonelik Süresi Doldu — Yenile'; }
        return;
      }
      let isActiveOnServer = true;
      try {
        const chk = await fetch('/api/push/check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: sub.endpoint })
        });
        if (chk.ok) {
          const jd = await chk.json();
          if (jd && jd.ok) isActiveOnServer = Boolean(jd.active);
        }
      } catch {}
      if (!isActiveOnServer) {
        localStorage.removeItem('krd_push_subscribed');
        renderPushStatusBanner('expired', 'Abonelik Süresi Doldu', 'Sunucuda kaydın silinmiş — dokunup yenile');
        if (pushBtn) { pushBtn.innerHTML = '🔔<span style="position:absolute;top:2px;right:2px;width:9px;height:9px;background:#f59e0b;border-radius:50%;border:1.5px solid #0f172a;"></span>'; pushBtn.title = 'Abonelik Süresi Doldu — Yenile'; }
        return;
      }
      localStorage.setItem('krd_push_subscribed', '1');
      renderPushStatusBanner('active', 'Bildirim Aboneliği Devam Ediyor', 'Aktif — tekrar basmana gerek yok');
      if (pushBtn) {
        pushBtn.innerHTML = '🔔<span style="position:absolute;top:2px;right:2px;width:9px;height:9px;background:#22c55e;border-radius:50%;border:1.5px solid #0f172a;"></span>';
        pushBtn.title = 'Bildirim Aboneliği Devam Ediyor';
        pushBtn.classList.add('subscribed');
      }
    } catch {}
  }

  async function subscribePush() {
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        alert('Bildirim izni verilmedi. Tarayıcı veya telefon ayarlarından KRD Ligi bildirimlerine izin verebilirsin.');
        return;
      }
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.register('/sw.js');
      }
      const reg = await navigator.serviceWorker.ready;
      const keyRes = await fetch('/api/push/key');
      const { publicKey } = await keyRes.json();
      if (!publicKey) return;
      let sub = await reg.pushManager.getSubscription();
      let oldEndpoint = '';
      let needFresh = !sub;
      let existingTest = null;
      if (sub) {
        try {
          const checkRes = await fetch('/api/push/test', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subscription: sub })
          });
          existingTest = await checkRes.json();
          if (existingTest && existingTest.ok) {
            needFresh = false;
          } else if (existingTest && existingTest.expired) {
            needFresh = true;
          }
        } catch {}
      }
      if (needFresh) {
        if (sub) {
          oldEndpoint = sub.endpoint || '';
          try { await sub.unsubscribe(); } catch {}
          sub = null;
          await new Promise(r => setTimeout(r, 900));
        }
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey)
        });
      }
      const saveRes = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-kl': '1' },
        body: JSON.stringify({ subscription: sub, oldEndpoint })
      });
      if (!saveRes.ok) throw new Error('Sunucu abonelik kaydı başarısız (' + saveRes.status + ')');
      localStorage.setItem('krd_push_subscribed', '1');
      updatePushBtnState();
      let tj = (!needFresh && existingTest) ? existingTest : null;
      if (!tj) {
        try {
          const tRes = await fetch('/api/push/test', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subscription: sub })
          });
          tj = await tRes.json();
        } catch {}
      }
      const serverTestNote = (tj && tj.ok)
        ? 'Sunucudan gerçek test bildirimi gönderildi (HTTP ' + (tj.status || 201) + ').'
        : 'Sunucu test sonucu: ' + ((tj && (tj.error || tj.status)) || 'bilinmiyor');
      alert((needFresh ? 'Aboneliğin yenilendi ve eski kayıt temizlendi. ' : 'Mevcut aboneliğin sağlam! ') + serverTestNote);
    } catch (err) {
      const msg = String(err && err.message ? err.message : err);
      if (/storage error|push service error|AbortError/i.test(msg)) {
        localStorage.setItem('krd_live_notify', '1');
        if (pushBtn) {
          updatePushBtnState();
          pushBtn.classList.add('subscribed');
        }
        try {
          const reg = await navigator.serviceWorker.ready;
          if (reg && reg.showNotification) {
            await reg.showNotification('⚽ KRD Ligi Bildirimleri Açıldı', {
              body: 'Maç skorları ve yönetici duyuruları bildirim olarak düşecek.',
              icon: '/icon-192.png',
              tag: 'krd-ligi-genel'
            });
          }
        } catch {}
        return;
      }
      console.error('Push abonelik hatasi:', err);
      alert('Bildirim hatası: ' + msg);
    }
  }

  
  if (pushBtn) {
    pushBtn.addEventListener('click', subscribePush);
  }
  updatePushBtnState();

  // --- 2. KISISEL ISTATISTIK KARTLARI ---
  const modal = document.getElementById('krdTeamStatsModal');
  const modalBody = document.getElementById('krdTeamStatsBody');
  if (modal) {
    modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  async function openTeamCard(teamName) { return;
    try {
      const res = await fetch('/api/league');
      const data = await res.json();
      const teams = data.teams || [];
      const matches = (data.matches || []).filter(m => m.played);
      const table = data.table || [];
      const row = table.find(t => t.name.toLowerCase() === teamName.toLowerCase());
      const team = teams.find(t => t.name.toLowerCase() === teamName.toLowerCase()) || row;
      if (!team || !row) return;

      const teamMap = Object.fromEntries(teams.map(t => [t.id, t.name]));
      const myMatches = matches
        .filter(m => m.home_id === team.id || m.away_id === team.id)
        .sort((a, b) => (a.week - b.week) || (a.id - b.id));

      let curWinStreak = 0, maxWinStreak = 0, unbeatenStreak = 0, maxUnbeaten = 0;
      let bestWin = null;
      const form = [];

      for (const m of myMatches) {
        const isHome = m.home_id === team.id;
        const gf = isHome ? m.hs : m.aws;
        const ga = isHome ? m.aws : m.hs;
        const opp = teamMap[isHome ? m.away_id : m.home_id] || 'Rakip';
        const diff = gf - ga;

        if (diff > 0) {
          form.push('G');
          curWinStreak++;
          unbeatenStreak++;
          if (curWinStreak > maxWinStreak) maxWinStreak = curWinStreak;
          if (unbeatenStreak > maxUnbeaten) maxUnbeaten = unbeatenStreak;
          if (!bestWin || diff > bestWin.diff || (diff === bestWin.diff && gf > bestWin.gf)) {
            bestWin = { diff, gf, ga, opp, score: `${gf}-${ga}` };
          }
        } else if (diff === 0) {
          form.push('B');
          curWinStreak = 0;
          unbeatenStreak++;
          if (unbeatenStreak > maxUnbeaten) maxUnbeaten = unbeatenStreak;
        } else {
          form.push('M');
          curWinStreak = 0;
          unbeatenStreak = 0;
        }
      }

      const avgGf = row.p ? (row.gf / row.p).toFixed(2) : '0.00';
      const avgGa = row.p ? (row.ga / row.p).toFixed(2) : '0.00';
      const winRate = row.p ? Math.round((row.w / row.p) * 100) : 0;
      const rank = table.findIndex(t => t.id === team.id) + 1;
      const last5 = form.slice(-5);

      modalBody.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="width:14px;height:36px;border-radius:6px;background:${esc(team.color || '#22c55e')};display:inline-block;"></span>
            <div>
              <div style="font-size:19px;font-weight:800;line-height:1.2;">${esc(team.name)}</div>
              <div style="font-size:12px;color:#94a3b8;">Lig Sırası: #${rank} • ${row.pts} Puan (${row.p} Maç)</div>
            </div>
          </div>
          <button type="button" id="krdCloseStatBtn" style="background:#1e293b;border:none;color:#cbd5e1;width:32px;height:32px;border-radius:10px;font-size:16px;cursor:pointer;">✕</button>
        </div>

        <div class="krd-stat-grid">
          <div class="krd-stat-box">
            <div class="krd-stat-lbl">Galibiyet Serisi</div>
            <div class="krd-stat-val">${curWinStreak} Maç</div>
            <div class="krd-stat-sub">Rekor Seri: ${maxWinStreak} Maç</div>
          </div>
          <div class="krd-stat-box">
            <div class="krd-stat-lbl">Maç Başı Gol Ort.</div>
            <div class="krd-stat-val">${avgGf}</div>
            <div class="krd-stat-sub">Yenen Ort: ${avgGa} / maç</div>
          </div>
          <div class="krd-stat-box">
            <div class="krd-stat-lbl">En Farklı Galibiyet</div>
            <div class="krd-stat-val">${bestWin ? bestWin.score : '—'}</div>
            <div class="krd-stat-sub">${bestWin ? esc(bestWin.opp) + ' karşısında' : 'Henüz galibiyet yok'}</div>
          </div>
          <div class="krd-stat-box">
            <div class="krd-stat-lbl">Kazanma & Yenilmezlik</div>
            <div class="krd-stat-val">%${winRate}</div>
            <div class="krd-stat-sub">En Uzun Yenilmezlik: ${maxUnbeaten}</div>
          </div>
        </div>

        <div style="margin-top:14px;background:rgba(30,41,59,0.55);border-radius:12px;padding:10px 12px;display:flex;align-items:center;justify-content:space-between;">
          <span style="font-size:12px;color:#94a3b8;font-weight:600;">Son 5 Maç Formu</span>
          <div>${last5.length ? last5.map(r => `<span class="krd-form-pill krd-form-${r}">${r}</span>`).join('') : '<span style="font-size:12px;color:#64748b;">Maç yok</span>'}</div>
        </div>
      `;
      document.getElementById('krdCloseStatBtn').onclick = () => modal.classList.remove('open');
      modal.classList.add('open');
    } catch (e) {
      console.error('Istatistik karti hatasi:', e);
    }
  }

  // Tablodaki takim isimlerine tiklaninca istatistik kartini ac
  document.addEventListener('click', e => {
    const cell = e.target.closest('td, .team-name, [data-team]');
    if (!cell) return;
    const tableEl = cell.closest('table');
    if (!tableEl) return;
    const row = cell.closest('tr');
    if (!row || row.parentElement.tagName === 'THEAD') return;
    // Takim adi sutunu genelde 2. sutundur (index 1)
    const cells = Array.from(row.children);
    const idx = cells.indexOf(cell);
    if (idx === 1 || cell.hasAttribute('data-team')) {
      const rawText = cell.getAttribute('data-team') || cell.textContent || '';
      const cleanName = rawText.replace(/^[0-9]+s*/, '').replace(/([^)]*)/g, '').trim();
      if (cleanName && cleanName.length >= 2) {
        openTeamCard(cleanName);
      }
    }
  });

  // Tablo satirlarina tiklanabilir imlec ekle
  window.krdOnAppMutation(() => {
    document.querySelectorAll('table tbody tr').forEach(tr => {
      if (tr.children[1] && !tr.children[1].dataset.krdBound) {
        tr.children[1].dataset.krdBound = '1';
        tr.children[1].style.cursor = 'pointer';
        tr.children[1].title = 'Kişisel istatistik kartını görmek için tıkla';
      }
    });
  });
})();
