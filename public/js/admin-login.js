'use strict';
(function () {
  function isLoginVisible() {
    const passInput = document.querySelector('input[type="password"]');
    if (!passInput) return false;
    const style = window.getComputedStyle(passInput);
    return style.display !== 'none' && style.visibility !== 'hidden' && passInput.offsetParent !== null;
  }

  function enhanceAdminLogin() {
    const loginOpen = isLoginVisible();

    if (!loginOpen) {
      document.body.classList.remove('krd-admin-locked');
      document.querySelectorAll('.krd-admin-only-hidden').forEach(el => {
        el.classList.remove('krd-admin-only-hidden');
      });
      return;
    }

    document.body.classList.add('krd-admin-locked');

    // Giris yapilmadan once gorunen "KRD LIGI KONTROL MERKEZI" ve "AUTH://GATEWAY-LOCKED" kutularini gizle
    document.querySelectorAll('div, section, header').forEach(el => {
      const txt = (el.textContent || '').trim();
      if (
        (txt.includes('KRD LİGİ KONTROL MERKEZİ') || txt.includes('Aktif Oturum: Yönetici')) &&
        txt.length < 450 &&
        !el.querySelector('input[type="password"]')
      ) {
        el.classList.add('krd-admin-only-hidden');
      }
      if (
        (txt.includes('AUTH://GATEWAY-LOCKED') || txt.includes('NODE: TR-IST')) &&
        txt.length < 250 &&
        !el.querySelector('input[type="password"]')
      ) {
        el.classList.add('krd-legacy-matrix-bar');
      }
    });

    // Giris kartini bul ve kurumsal gorunume kavustur
    const passInput = document.querySelector('input[type="password"]');
    if (!passInput) return;
    const card = passInput.closest('form') || passInput.parentElement;
    const container = (card && card.parentElement && card.parentElement.querySelector('input[type="text"]'))
      ? card.parentElement
      : card;

    if (!container || container.dataset.krdProLogin === '1') return;
    container.dataset.krdProLogin = '1';
    container.classList.add('krd-pro-login-card');

    // Eski basit basligi gizle, yerine kurumsal KRD Ligi baslik blogu ekle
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

    // Sifre alanina goster/gizle goz butonu ekle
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
      toggleBtn.addEventListener('click', function () {
        const isPwd = passInput.type === 'password';
        passInput.type = isPwd ? 'text' : 'password';
        toggleBtn.textContent = isPwd ? '🙈' : '👁️';
      });
      wrap.appendChild(toggleBtn);
    }

    // Giris butonunu guclendir
    const submitBtn = container.querySelector('button[type="submit"], button:not(.krd-pass-toggle)');
    if (submitBtn) {
      submitBtn.classList.add('krd-pro-login-btn');
      if (submitBtn.textContent.trim() === 'Giriş yap') {
        submitBtn.textContent = 'Kontrol Merkezine Giriş Yap';
      }
    }

    // Alt bilgi ve Ana Sayfaya Don baglantisi ekle
    const footer = document.createElement('div');
    footer.className = 'krd-pro-login-footer';
    footer.innerHTML =
      '<span>🔒 256-Bit Şifreli Oturum</span>' +
      '<a href="/">← Siteye Dön</a>';
    container.appendChild(footer);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhanceAdminLogin);
  } else {
    enhanceAdminLogin();
  }
  setInterval(enhanceAdminLogin, 400);
})();
