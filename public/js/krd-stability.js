(function () {
  'use strict';
  if (window.__krdStability) return;
  window.__krdStability = true;
  var ADMIN = /^#\/(yonetici|krd-kontrol)/i;
  var MIN_MS = 4000;
  var BLOCK = { mountTitleOddsPanel:1, injectNavButtons:1, polishLayout:1, applyVisitorOnlyPolish:1 };
  var _si = window.setInterval.bind(window);

  window.setInterval = function (fn, ms) {
    if (typeof fn !== 'function') return _si.apply(window, arguments);
    var args = Array.prototype.slice.call(arguments, 2);
    if (fn.name && BLOCK[fn.name]) return _si(function () {}, 60000);
    var d = Number(ms) || 0;
    if (!ADMIN.test(location.hash || '') && d >= 200 && d < MIN_MS) d = MIN_MS;
    return _si(function () {
      if (document.hidden) return;
      try { fn.apply(null, args); } catch (e) {}
    }, d);
  };

  var css = [
    'html{overflow-anchor:none}',
    '.krd-stadium-trigger,#krdTopStudioDock,.krd-top-studio-dock,#krdNavSkorbordTab,#krdNavClTab,.pred-box,.pred-row,.pred-btn,.nick-bar{display:none!important}',
    'body:not(.krd-admin-page) #app>.tabs,body:not(.krd-admin-page) #app>.hero{display:none!important}',
    'body:not(.krd-admin-page) #app .grid{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:12px!important;align-items:stretch!important}',
    'body:not(.krd-admin-page) #app .grid>*{min-height:168px;min-width:0;box-sizing:border-box}',
    '@media(max-width:640px){body:not(.krd-admin-page) #app .grid{grid-template-columns:1fr!important}}',
    '#krdQuickJumpBar{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto!important;gap:8px!important;scrollbar-width:none}',
    '#krdQuickJumpBar>*{flex:0 0 auto!important;white-space:nowrap!important}',
    '#krdTopQuickBar,.krd-top-actions{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:8px!important}',
    '#krdStudioChatBtn,#krdPushBtn{position:static!important;transform:none!important;margin:0!important;flex:0 0 auto!important}',
    '#app .sh+.grid,#app [class*="award"],#app [class*="Award"]{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(160px,1fr))!important;gap:10px!important;align-items:stretch!important}',
    '#app [class*="award"]>*,#app [class*="Award"]>*{min-height:96px;box-sizing:border-box}'
  ].join('\n');
  function addCss() {
    if (document.getElementById('krdStabilityCss')) return;
    var s = document.createElement('style');
    s.id = 'krdStabilityCss'; s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }
  addCss();

  var lastInput = 0, lastY = window.scrollY || 0, mutatedAt = 0;
  ['wheel','touchstart','touchmove','keydown','mousedown'].forEach(function (ev) {
    window.addEventListener(ev, function () { lastInput = Date.now(); }, { passive: true, capture: true });
  });
  window.addEventListener('scroll', function () {
    if (Date.now() - mutatedAt > 150) lastY = window.scrollY || 0;
  }, { passive: true });
  window.addEventListener('hashchange', function () { lastY = 0; });
  function restore() {
    if (Date.now() - lastInput < 150) return;
    if (Math.abs((window.scrollY || 0) - lastY) > 2) window.scrollTo(0, lastY);
  }

  function cleanQuick() {
    var q = document.getElementById('krdQuickJumpBar');
    if (!q) return;
    Array.prototype.slice.call(q.children).forEach(function (b) {
      var t = b.textContent || '';
      if (/Skorbord|mpiyonlar Ligi/.test(t)) b.remove();
    });
  }
  function cleanup(app) {
    if (ADMIN.test(location.hash || '')) return;
    app.querySelectorAll('.krd-stadium-trigger').forEach(function (b) { b.remove(); });
    app.querySelectorAll('.grid button').forEach(function (b) {
      if ((b.textContent || '').indexOf('\uD83D\uDCF1') === 0) b.remove();
    });
    Array.prototype.slice.call(app.querySelectorAll('details,.card,section')).forEach(function (el) {
      var t = el.textContent || '';
      if (t.length < 4000 && t.indexOf('Puan Tavan') !== -1 && t.indexOf('Analiz') !== -1 && !el.querySelector('table')) el.remove();
    });
    cleanQuick();
  }
  function attach() {
    var app = document.getElementById('app');
    if (!app || app.__krdStab) return;
    app.__krdStab = true;
    var timer = null;
    var obs = new MutationObserver(function () {
      mutatedAt = Date.now();
      clearTimeout(timer);
      timer = setTimeout(function () {
        obs.disconnect();
        try { cleanup(app); } catch (e) {}
        obs.observe(app, { childList: true });
        requestAnimationFrame(restore);
        setTimeout(restore, 120);
      }, 100);
    });
    obs.observe(app, { childList: true });
    cleanup(app);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { addCss(); attach(); });
  else attach();
  window.addEventListener('load', attach);
  _si(function () { if (!document.hidden && !ADMIN.test(location.hash || '')) cleanQuick(); }, 4000);
})();