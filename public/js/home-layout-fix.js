'use strict';
(function () {
  var mode = 'upcoming', week = 'ALL', timer = null, obs = null;
  var ADMIN = /^#\/(yonetici|krd-kontrol)/i;
  function isMatchCard(el) {
    if (!el || el.classList.contains('champ')) return false;
    var t = el.textContent || '';
    if (t.length < 15 || t.length > 900) return false;
    return /(^|[^A-Za-z0-9])H\d+([^0-9]|$)|Hafta\s*\d+/.test(t);
  }
  function getCards(app) {
    var out = [];
    app.querySelectorAll('.grid').forEach(function (g) {
      Array.prototype.forEach.call(g.children, function (c) { if (isMatchCard(c)) out.push(c); });
    });
    return out;
  }
  function weekOf(t) {
    var m = t.match(/(?:^|[^A-Za-z0-9])H(\d+)(?!\d)/) || t.match(/Hafta\s*(\d+)/);
    return m ? m[1] : '';
  }
  function removeRadar(app) {
    Array.prototype.slice.call(app.children).forEach(function (el) {
      var t = el.textContent || '';
      if (t.length < 900 && /KOMUTA RADARI/i.test(t)) el.remove();
    });
  }
  function applyFilters(cards) {
    var shown = 0;
    cards.forEach(function (c) {
      var t = c.textContent || '';
      var played = /Bitti|H\u00fckmen/.test(t);
      var ok = (mode === 'played' ? played : !played) && (week === 'ALL' || weekOf(t) === week);
      c.style.display = ok ? '' : 'none';
      if (ok) shown++;
    });
    return shown;
  }
  function buildToolbar() {
    var tb = document.createElement('div');
    tb.className = 'krd-fixture-toolbar';
    tb.style.cssText = 'display:grid;gap:8px;margin:10px 0';
    var modes = document.createElement('div');
    modes.style.cssText = 'display:flex;gap:6px';
    var bu = document.createElement('button'); bu.type = 'button'; bu.textContent = '\uD83D\uDCC5 Oynanacak Fikst\u00fcr';
    var bp = document.createElement('button'); bp.type = 'button'; bp.textContent = '\u2705 Oynanan Ma\u00e7lar';
    function paint() { bu.className = mode === 'upcoming' ? 'on' : ''; bp.className = mode === 'played' ? 'on' : ''; }
    bu.onclick = function () { mode = 'upcoming'; paint(); run(); };
    bp.onclick = function () { mode = 'played'; paint(); run(); };
    paint();
    modes.appendChild(bu); modes.appendChild(bp);
    var pills = document.createElement('div');
    pills.style.cssText = 'display:flex;gap:6px;overflow-x:auto';
    ['ALL'].concat(Array.from({ length: 26 }, function (_, i) { return String(i + 1); })).forEach(function (w) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'krd-week-pill' + (w === week ? ' active' : '');
      b.style.flex = '0 0 auto';
      b.textContent = w === 'ALL' ? 'T\u00fcm\u00fc' : 'H' + w;
      b.onclick = function () {
        week = w;
        pills.querySelectorAll('.krd-week-pill').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        run();
      };
      pills.appendChild(b);
    });
    tb.appendChild(modes); tb.appendChild(pills);
    return tb;
  }
  function work() {
    if (ADMIN.test(location.hash || '')) return;
    var app = document.getElementById('app');
    if (!app) return;
    var ae = document.activeElement;
    if (ae && /INPUT|SELECT|TEXTAREA/.test(ae.tagName)) return;
    removeRadar(app);
    var cards = getCards(app);
    if (!cards.length) return;
    var grid = cards[0].parentElement;
    var tb = app.querySelector('.krd-fixture-toolbar');
    if (!tb) { tb = buildToolbar(); grid.parentElement.insertBefore(tb, grid); }
    var shown = applyFilters(cards);
    var msg = app.querySelector('.krd-empty-filter-msg');
    if (!shown) {
      if (!msg) { msg = document.createElement('div'); msg.className = 'krd-empty-filter-msg mut'; msg.style.cssText = 'text-align:center;padding:16px'; grid.parentElement.insertBefore(msg, grid); }
      msg.textContent = mode === 'played' ? 'Bu filtrede oynanm\u0131\u015f ma\u00e7 yok.' : 'Bu filtrede oynanacak ma\u00e7 yok.';
    } else if (msg) { msg.remove(); }
  }
  function run() {
    var app = document.getElementById('app');
    if (obs) obs.disconnect();
    try { work(); } catch (e) {}
    if (obs && app) obs.observe(app, { childList: true });
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(run, 150); }
  function init() {
    var app = document.getElementById('app');
    if (!app) return;
    obs = new MutationObserver(schedule);
    run();
    window.addEventListener('hashchange', schedule);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();