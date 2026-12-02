'use strict';
(function () {
  function findLoginCard() {
    const inputs = Array.from(document.querySelectorAll('input[data-krd-login-pass="1"], input[type="password"]'));
    for (const inp of inputs) {
      const box = inp.closest('form') || inp.parentElement?.parentElement || inp.parentElement;
      if (!box) continue;
      const txt = (box.textContent || '');
      if (txt.includes('Mevcut şifre') || txt.includes('Yeni şifre') || txt.includes('Şifre Değiştir')) continue;
      if (txt.includes('Kullanıcı adı') || txt.includes('Yönetici Girişi') || inp.dataset.krdLoginPass === '1') {
        return { box, passInput: inp };
      }
    }
    return null;
  }

  function enhanceAdmin() {
    const found = findLoginCard();
    const isAdminRoute = window.location.pathname !== '/' && window.location.pathname !== '/index.html';
    const hasAdminText = document.body && (
      document.body.textContent.includes('KRD LİGİ KONTROL MERKEZİ') ||
      document.body.textContent.includes('Yönetici Girişi')
    );

    if (!isAdminRoute && !found && !hasAdminText) return;

    document.body.classList.add('krd-admin-page');

    // Eski yesil terminal / bos kutulari gizle
    document.querySelectorAll('div, section, header').forEach(el => {
      if (el.closest('.krd-pro-login-card') || el.querySelector('input, button, table')) return;
      const txt = (el.textContent || '').trim();
      if (
        txt.includes('AUTH://GATEWAY-LOCKED') ||
        txt.includes('root@yusuf') ||
        txt.includes('ACCESS: GRANTED') ||
        txt.includes('NODE: TR-IST') ||
        (txt.length <= 5 && el.offsetHeight >= 35 && el.offsetHeight <= 150 && el.getBoundingClientRect().top < 250)
      ) {
        el.classList.add('krd-legacy-matrix-bar');
        el.style.setProperty('display', 'none', 'important');
      }
    });

    if (!found) {
      document.body.classList.remove('krd-admin-locked');
      document.querySelectorAll('.krd-admin-only-hidden').forEach(el => el.classList.remove('krd-admin-only-hidden'));
      return;
    }

    const cs = window.getComputedStyle(found.passInput);
    const visible = cs.display !== 'none' && cs.visibility !== 'hidden' && found.passInput.offsetParent !== null;
    if (!visible) {
      document.body.classList.remove('krd-admin-locked');
      return;
    }

    document.body.classList.add('krd-admin-locked');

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

    const { box: container, passInput } = found;
    passInput.setAttribute('data-krd-login-pass', '1');

    if (container.dataset.krdProLogin === '1') return;
    container.dataset.krdProLogin = '1';
    container.classList.add('krd-pro-login-card');

    container.querySelectorAll('h1, h2, h3, div').forEach(h => {
      const t = (h.textContent || '').trim();
      if (t === 'Yönetici Girişi' || t === '🔐 Yönetici Girişi') h.style.display = 'none';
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
      if (submitBtn.textContent.trim() === 'Giriş yap') submitBtn.textContent = 'Kontrol Merkezine Giriş Yap';
    }

    const footer = document.createElement('div');
    footer.className = 'krd-pro-login-footer';
    footer.innerHTML = '<span>🔒 256-Bit Şifreli Oturum</span><a href="/">← Siteye Dön</a>';
    container.appendChild(footer);
  }

  function start() {
    enhanceAdmin();
    if (document.body) {
      const obs = new MutationObserver(() => enhanceAdmin());
      obs.observe(document.body, { childList: true, subtree: true });
    }
    setInterval(enhanceAdmin, 400);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
