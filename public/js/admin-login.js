'use strict';
(function () {
  function getPassInput() {
    return document.querySelector('input[data-krd-pass="1"], input[type="password"]');
  }

  function isLoginVisible() {
    const passInput = getPassInput();
    if (!passInput) return false;
    const style = window.getComputedStyle(passInput);
    return style.display !== 'none' && style.visibility !== 'hidden' && passInput.offsetParent !== null;
  }

  function enhanceAdminPanel() {
    const loginOpen = isLoginVisible();
    const isAdminRoute = window.location.pathname !== '/' && window.location.pathname !== '/index.html';

    if (isAdminRoute || loginOpen || document.body.textContent.includes('KRD LİGİ KONTROL MERKEZİ')) {
      document.body.classList.add('krd-admin-page');
    }

    // Eski terminal / matrix ust kutularini her durumda gizle ve yerine kurumsal durum seridi koy
    document.querySelectorAll('div, section, header').forEach(el => {
      const txt = (el.textContent || '').trim();
      if (
        (
          txt.includes('AUTH://GATEWAY-LOCKED') ||
          txt.includes('root@yusuf') ||
          txt.includes('command-center#') ||
          txt.includes('ACCESS: GRANTED') ||
          txt.includes('NODE: TR-IST')
        ) &&
        txt.length < 280 &&
        !el.querySelector('input')
      ) {
        el.classList.add('krd-legacy-matrix-bar');

        if (!loginOpen && el.parentElement && !el.parentElement.querySelector('.krd-corp-status-bar')) {
          const bar = document.createElement('div');
          bar.className = 'krd-corp-status-bar';
          bar.innerHTML =
            '<div class="krd-corp-status-left"><span class="krd-corp-dot"></span><span>KRD LİGİ • YÖNETİM MERKEZİ</span></div>' +
            '<div class="krd-corp-status-right">' +
              '<span class="krd-corp-pill krd-corp-pill-ok">● Oturum Aktif</span>' +
              '<span class="krd-corp-pill">TLS Güvenli Bağlantı</span>' +
            '</div>';
          el.parentElement.insertBefore(bar, el);
        }
      }
    });

    if (!loginOpen) {
      document.body.classList.remove('krd-admin-locked');
      document.querySelectorAll('.krd-admin-only-hidden').forEach(el => {
        el.classList.remove('krd-admin-only-hidden');
      });
      return;
    }

    document.body.classList.add('krd-admin-locked');

    // Giris yapilmadan once gorunen "KRD LIGI KONTROL MERKEZI" kutusunu gizle
    document.querySelectorAll('div, section, header').forEach(el => {
      const txt = (el.textContent || '').trim();
      if (
        (txt.includes('KRD LİGİ KONTROL MERKEZİ') || txt.includes('Aktif Oturum: Yönetici')) &&
        txt.length < 450 &&
        !el.querySelector('input')
      ) {
        el.classList.add('krd-admin-only-hidden');
      }
    });

    const passInput = getPassInput();
    if (!passInput) return;
    passInput.setAttribute('data-krd-pass', '1');

    const card = passInput.closest('form') || passInput.parentElement;
    const container = (card && card.parentElement && card.parentElement.querySelector('input[type="text"]:not([data-krd-pass="1"])'))
      ? card.parentElement
      : card;

    if (!container || container.dataset.krdProLogin === '1') return;
    container.dataset.krdProLogin = '1';
    container.classList.add('krd-pro-login-card');

    container.querySelectorAll('h1, h2, h3, div').forEach(h => {
      const t = (h.textContent || '').trim();
      if (t === 'Yönetici Girişi' || t === '🔐 Yönetici Girişi') {
        h.style.display = 'none';
      }
    });

    const header = document.createElement('div');
    header.className = 'krd-pro-login-header';
    header.innerHTML =
      '<div class="krd-pro-login-badge">🛡️ KRD LİGİ • YÖNETİM PORTALI</div>' +
      '<h2 class="krd-pro-login-title">Yönetici Girişi</h2>' +
      '<p class="krd-pro-login-sub">Lig fikstürü, canlı kura ve duyuru kontrol merkezine erişmek için kimliğinizi doğrulayın.</p>';
    container.insertBefore(header, container.firstChild);

    if (!passInput.parentElement.classList.contains('krd-pass-wrap')) {
      const wrap = document.createElement('div');
      wrap.className = 'krd-pass-wrap';
      passInput.parentNode.insertBefore(wrap, passInput);
      wrap.appendChild(passInput);

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'krd-pass-toggle';
      toggleBtn.title = 'Şifreyi göster / gizle';
      toggleBtn.textContent = '👁️';
      toggleBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        const isPwd = passInput.type === 'password';
        passInput.type = isPwd ? 'text' : 'password';
        toggleBtn.textContent = isPwd ? '🙈' : '👁️';
      });
      wrap.appendChild(toggleBtn);
    }

    const submitBtn = container.querySelector('button[type="submit"], button:not(.krd-pass-toggle)');
    if (submitBtn) {
      submitBtn.classList.add('krd-pro-login-btn');
      if (submitBtn.textContent.trim() === 'Giriş yap') {
        submitBtn.textContent = 'Kontrol Merkezine Giriş Yap';
      }
    }

    const footer = document.createElement('div');
    footer.className = 'krd-pro-login-footer';
    footer.innerHTML =
      '<span>🔒 256-Bit Şifreli Oturum</span>' +
      '<a href="/">← Siteye Dön</a>';
    container.appendChild(footer);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhanceAdminPanel);
  } else {
    enhanceAdminPanel();
  }
  const obs = new MutationObserver(() => enhanceAdminPanel());
  if (document.body) obs.observe(document.body, { childList: true, subtree: true });
  setInterval(enhanceAdminPanel, 300);
})();
