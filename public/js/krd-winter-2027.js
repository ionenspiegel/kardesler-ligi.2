/* KRD Ligi — Kış & Yeni Yıl 2027 Teması (Varsayılan / Tek Dosya)
 * Modern koyu buzlu cam estetiği: buz mavisi, gümüş beyazı ve hafif sıcak altın/kehribar vurgular.
 * Dini/Noel sembolü içermez. Tema seçici yoktur; tüm ziyaretçilerde doğrudan aktiftir.
 * Kar yağışı efekti tek canvas katmanında, pointer-events: none ve düşük CPU/GPU tüketimiyle çalışır.
 */
(function () {
  'use strict';

  if (window.__krdWinter2027Loaded) return;
  window.__krdWinter2027Loaded = true;

  var STYLE_ID = 'krdWinter2027Style';
  var CANVAS_ID = 'krdWinterSnowCanvas';

  var CSS = [
    ':root {',
    '  --krd-w-bg: #050B16;',
    '  --krd-w-ice: #8CE2FF;',
    '  --krd-w-ice-soft: #C9F0FF;',
    '  --krd-w-silver: #E6F0FA;',
    '  --krd-w-frost-bg: rgba(11, 21, 39, 0.78);',
    '  --krd-w-frost-bg-strong: rgba(9, 18, 34, 0.88);',
    '  --krd-w-frost-border: rgba(186, 224, 255, 0.24);',
    '  --krd-w-frost-border-strong: rgba(140, 226, 255, 0.44);',
    '  --krd-w-frost-inner: rgba(232, 245, 255, 0.12);',
    '  --krd-w-gold: #F4CB6A;',
    '  --krd-w-gold-soft: #FFE4A3;',
    '  --krd-w-gold-border: rgba(244, 203, 106, 0.36);',
    '  --krd-w-tx: #F4F9FF;',
    '  --krd-w-mut: #C4D6EA;',
    '  --bg: #050B16 !important;',
    '  --card: #0B1527 !important;',
    '  --card2: #102038 !important;',
    '  --line: rgba(186, 224, 255, 0.24) !important;',
    '  --tx: #F4F9FF !important;',
    '  --mut: #C4D6EA !important;',
    '  --b: #8CE2FF !important;',
    '  --y: #F4CB6A !important;',
    '  --krd-bg-deep: #050B16;',
    '  --krd-cyan: #7FD8FF;',
    '  --krd-cyan-soft: #C8F0FF;',
    '  --krd-gold: #F4CB6A;',
    '}',

    /* Koyu kış gecesi arka planı: buz mavisi aurora + çok hafif sıcak kehribar parıltı */
    'html, body {',
    '  color: var(--krd-w-tx) !important;',
    '  background-color: var(--krd-w-bg) !important;',
    '  background-image:',
    '    radial-gradient(ellipse 72% 42% at 14% 0%, rgba(127, 216, 255, 0.16), transparent 62%),',
    '    radial-gradient(ellipse 58% 36% at 88% 8%, rgba(226, 240, 255, 0.10), transparent 60%),',
    '    radial-gradient(ellipse 46% 32% at 76% 42%, rgba(244, 203, 106, 0.055), transparent 65%),',
    '    radial-gradient(ellipse 65% 48% at 45% 88%, rgba(62, 118, 196, 0.11), transparent 68%),',
    '    linear-gradient(180deg, #060D1B 0%, #050A14 55%, #07101F 100%) !important;',
    '  background-attachment: fixed !important;',
    '}',

    /* Kar yağışı katmanı: kesinlikle tıklama engellemez, modalların altında kalır */
    '#' + CANVAS_ID + ' {',
    '  position: fixed !important;',
    '  inset: 0 !important;',
    '  width: 100% !important;',
    '  height: 100% !important;',
    '  pointer-events: none !important;',
    '  user-select: none !important;',
    '  -webkit-user-select: none !important;',
    '  z-index: 9990 !important;',
    '  opacity: 0.78;',
    '}',
    'body.krd-admin-page #' + CANVAS_ID + ',',
    'body.krd-is-admin #' + CANVAS_ID + ',',
    'body.krd-admin-active #' + CANVAS_ID + ' {',
    '  opacity: 0.32;',
    '}',

    /* Üst başlık: buzlu cam + ince gümüş/altın üst ışık çizgisi */
    '#krdStudioHeader {',
    '  background:',
    '    radial-gradient(ellipse at 84% 12%, rgba(244, 203, 106, 0.13), transparent 36%),',
    '    radial-gradient(ellipse at 18% 0%, rgba(140, 226, 255, 0.22), transparent 44%),',
    '    linear-gradient(120deg, rgba(13, 25, 46, 0.84) 0%, rgba(10, 21, 40, 0.80) 52%, rgba(13, 30, 50, 0.84) 100%) !important;',
    '  border: 1px solid rgba(196, 232, 255, 0.32) !important;',
    '  box-shadow:',
    '    0 16px 46px rgba(0, 0, 0, 0.44),',
    '    0 0 28px rgba(140, 226, 255, 0.08),',
    '    inset 0 1px 0 rgba(240, 249, 255, 0.20),',
    '    inset 0 -1px 0 rgba(244, 203, 106, 0.12) !important;',
    '  backdrop-filter: blur(16px) saturate(126%) !important;',
    '  -webkit-backdrop-filter: blur(16px) saturate(126%) !important;',
    '}',
    '#krdStudioHeader::after {',
    '  background: linear-gradient(90deg, transparent, rgba(140, 226, 255, 0.85), rgba(242, 248, 255, 0.95), rgba(244, 203, 106, 0.80), rgba(140, 226, 255, 0.72), transparent) !important;',
    '  box-shadow: 0 0 18px rgba(140, 226, 255, 0.55) !important;',
    '}',
    '#krdStudioHeader .krd-studio-emblem {',
    '  background: linear-gradient(145deg, rgba(244, 203, 106, 0.20), rgba(140, 226, 255, 0.16)) !important;',
    '  border: 1px solid rgba(244, 203, 106, 0.52) !important;',
    '  color: var(--krd-w-gold-soft) !important;',
    '  box-shadow: 0 0 24px rgba(244, 203, 106, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.22) !important;',
    '}',
    '#krdStudioHeader .krd-studio-title {',
    '  color: #F7FBFF !important;',
    '  text-shadow: 0 0 22px rgba(140, 226, 255, 0.28), 0 1px 0 rgba(255, 255, 255, 0.18) !important;',
    '}',
    '#krdStudioHeader .krd-studio-title::after {',
    '  content: "2027";',
    '  display: inline-block;',
    '  margin-left: 8px;',
    '  padding: 2px 7px;',
    '  vertical-align: middle;',
    '  font-family: "Inter", system-ui, sans-serif;',
    '  font-size: 0.62rem;',
    '  font-weight: 800;',
    '  letter-spacing: 0.14em;',
    '  line-height: 1.35;',
    '  color: var(--krd-w-gold-soft);',
    '  background: linear-gradient(135deg, rgba(244, 203, 106, 0.20), rgba(140, 226, 255, 0.14));',
    '  border: 1px solid rgba(244, 203, 106, 0.44);',
    '  border-radius: 999px;',
    '  text-shadow: none;',
    '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16);',
    '}',
    '#krdStudioHeader .krd-studio-sub {',
    '  color: var(--krd-w-ice-soft) !important;',
    '}',
    '#krdStudioHeader .krd-studio-pill {',
    '  color: #F4F9FF !important;',
    '  background: rgba(10, 22, 42, 0.72) !important;',
    '  border: 1px solid rgba(186, 224, 255, 0.34) !important;',
    '  box-shadow: inset 0 1px 0 rgba(235, 246, 255, 0.14) !important;',
    '  backdrop-filter: blur(10px) !important;',
    '  -webkit-backdrop-filter: blur(10px) !important;',
    '}',
    '#krdStudioHeader #krdStudioChatBtn {',
    '  border-color: rgba(140, 226, 255, 0.54) !important;',
    '}',
    '#krdStudioHeader #krdStudioBellBtn.is-on {',
    '  color: #D2FFE9 !important;',
    '  background: rgba(16, 98, 86, 0.74) !important;',
    '  border-color: rgba(106, 232, 188, 0.56) !important;',
    '}',

    /* Üst hızlı geçiş menüsü (Quick Jump Bar) */
    '#krdQuickJumpBar {',
    '  background: linear-gradient(90deg, rgba(11, 22, 42, 0.76), rgba(14, 28, 50, 0.72), rgba(11, 22, 42, 0.76)) !important;',
    '  border: 1px solid var(--krd-w-frost-border) !important;',
    '  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.28), inset 0 1px 0 var(--krd-w-frost-inner) !important;',
    '  backdrop-filter: blur(12px) saturate(120%) !important;',
    '  -webkit-backdrop-filter: blur(12px) saturate(120%) !important;',
    '}',
    '#krdQuickJumpBar button {',
    '  color: #EFF7FF !important;',
    '  background: rgba(16, 32, 56, 0.68) !important;',
    '  border: 1px solid rgba(186, 224, 255, 0.26) !important;',
    '}',

    /* Canlı akış şeridi */
    '#krdLiveTickerBar {',
    '  background: linear-gradient(90deg, rgba(12, 24, 46, 0.86), rgba(10, 29, 52, 0.82) 55%, rgba(15, 25, 46, 0.86)) !important;',
    '  border: 1px solid rgba(186, 224, 255, 0.28) !important;',
    '  box-shadow: inset 3px 0 var(--krd-w-ice), 0 10px 26px rgba(0, 0, 0, 0.26), inset 0 1px 0 var(--krd-w-frost-inner) !important;',
    '  backdrop-filter: blur(10px) !important;',
    '  -webkit-backdrop-filter: blur(10px) !important;',
    '}',
    '#krdLiveTickerBar .krd-ticker-label {',
    '  color: #061423 !important;',
    '  background: linear-gradient(105deg, #E8F6FF, #8CE2FF 62%, #F6DE9B) !important;',
    '}',
    '#krdLiveTickerBar .krd-tick-item { color: #EDF6FF !important; }',
    '#krdLiveTickerBar .krd-tick-item b { color: var(--krd-w-ice-soft) !important; background: rgba(140, 226, 255, 0.14) !important; }',
    '#krdLiveTickerBar .krd-tick-sep { color: var(--krd-w-gold) !important; }',

    /* Buzlu cam kartlar ve paneller */
    '#app .card, #app .st, #app .rem-card, #app .disc-card, #app .champ,',
    '#krdStaticKuralarWrapper, #krdChatBox, #krdOfficialRulesCard, #krdOddsPanel, #krdPodium, #krdChampionsMuseum {',
    '  color: var(--krd-w-tx) !important;',
    '  border-color: var(--krd-w-frost-border) !important;',
    '  box-shadow: 0 14px 38px rgba(0, 0, 0, 0.34), inset 0 1px 0 var(--krd-w-frost-inner) !important;',
    '}',
    '#app .card, #app .rem-card, #app .disc-card, #app .champ {',
    '  background-color: var(--krd-w-frost-bg) !important;',
    '  background-image: linear-gradient(155deg, rgba(220, 240, 255, 0.065), rgba(140, 226, 255, 0.02) 40%, transparent 72%) !important;',
    '  backdrop-filter: blur(12px) saturate(118%) !important;',
    '  -webkit-backdrop-filter: blur(12px) saturate(118%) !important;',
    '}',
    '#app .st {',
    '  background: linear-gradient(145deg, rgba(16, 30, 54, 0.84), rgba(9, 18, 34, 0.82)) !important;',
    '  border-color: var(--krd-w-frost-border) !important;',
    '  backdrop-filter: blur(10px) !important;',
    '  -webkit-backdrop-filter: blur(10px) !important;',
    '}',
    '#app .mut, #app small, #app .story-sub { color: var(--krd-w-mut) !important; }',

    /* Bölüm başlıkları */
    '#app .sh h2 { color: #F5FAFF !important; }',
    '#app .sh h2::before {',
    '  background: linear-gradient(180deg, #E8F6FF, #7FD8FF 62%, #F4CB6A) !important;',
    '  box-shadow: 0 0 12px rgba(140, 226, 255, 0.45) !important;',
    '}',
    '#app .sh::after {',
    '  background: linear-gradient(90deg, rgba(140, 226, 255, 0.72), rgba(244, 203, 106, 0.34), transparent) !important;',
    '}',

    /* Maç kartları: buzlu cam + ince gümüş üst parıltı + sıcak altın skor kutusu */
    '#app .m {',
    '  background:',
    '    radial-gradient(ellipse at 50% 0%, rgba(168, 228, 255, 0.14), transparent 56%),',
    '    linear-gradient(150deg, rgba(15, 29, 52, 0.84), rgba(9, 17, 32, 0.86) 80%) !important;',
    '  border: 1px solid rgba(186, 224, 255, 0.28) !important;',
    '  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(238, 248, 255, 0.15) !important;',
    '  backdrop-filter: blur(10px) !important;',
    '  -webkit-backdrop-filter: blur(10px) !important;',
    '}',
    '#app .m::before {',
    '  background: linear-gradient(90deg, transparent, rgba(220, 242, 255, 0.78), rgba(244, 203, 106, 0.45), transparent) !important;',
    '}',
    '#app .m .sc {',
    '  color: var(--krd-w-gold-soft) !important;',
    '  background: linear-gradient(180deg, rgba(6, 12, 24, 0.94), rgba(14, 27, 46, 0.94)) !important;',
    '  border: 1px solid rgba(244, 203, 106, 0.48) !important;',
    '  box-shadow: inset 0 0 18px rgba(140, 226, 255, 0.10), 0 0 18px rgba(244, 203, 106, 0.10) !important;',
    '}',
    '#app .m .sc span { color: var(--krd-w-gold-soft) !important; }',
    '#app .m .sc small { color: #C9DAEC !important; }',

    /* Puan durumu tablosu: yüksek kontrast ve şık ilk 4 vurgusu */
    '#app .card.tw {',
    '  background: linear-gradient(155deg, rgba(12, 22, 42, 0.88), rgba(8, 15, 29, 0.90)) !important;',
    '  border: 1px solid rgba(186, 224, 255, 0.28) !important;',
    '}',
    '#app .card.tw thead th {',
    '  color: #D2E3F5 !important;',
    '  background: rgba(9, 18, 34, 0.96) !important;',
    '  border-bottom: 1px solid rgba(140, 226, 255, 0.30) !important;',
    '}',
    '#app .card.tw tbody td {',
    '  color: #F2F7FE !important;',
    '  border-bottom-color: rgba(154, 194, 232, 0.16) !important;',
    '}',
    '#app .card.tw tbody tr:nth-child(1) {',
    '  background: linear-gradient(90deg, rgba(244, 203, 106, 0.17), rgba(244, 203, 106, 0.04) 50%, transparent) !important;',
    '}',
    '#app .card.tw tbody tr:nth-child(2) {',
    '  background: linear-gradient(90deg, rgba(140, 226, 255, 0.15), rgba(140, 226, 255, 0.035) 50%, transparent) !important;',
    '}',
    '#app .card.tw tbody tr:nth-child(1) td:first-child { box-shadow: inset 4px 0 #F4CB6A !important; }',
    '#app .card.tw tbody tr:nth-child(2) td:first-child { box-shadow: inset 4px 0 #8CE2FF !important; }',
    '#app .card.tw .pts { color: var(--krd-w-gold-soft) !important; }',
    '#app .card.tw tbody tr:nth-child(1) .pos {',
    '  color: #1F1502 !important;',
    '  background: linear-gradient(135deg, #FFE6A8, #F4CB6A) !important;',
    '  border-color: #FFF0C4 !important;',
    '}',

    /* Butonlar ve sekmeler */
    '#app button, #krdStudioHeader button, #krdStaticKuralarWrapper button {',
    '  color: #F4F9FF !important;',
    '  background: linear-gradient(180deg, rgba(21, 39, 66, 0.86), rgba(12, 23, 42, 0.90)) !important;',
    '  border-color: rgba(186, 224, 255, 0.30) !important;',
    '  box-shadow: inset 0 1px 0 rgba(235, 246, 255, 0.10);',
    '}',
    '#app button.pri, #app .tabs .on, #app button.on {',
    '  color: #051320 !important;',
    '  background: linear-gradient(110deg, #E8F6FF 0%, #8CE2FF 72%, #CBEFFF 100%) !important;',
    '  border-color: #C8F0FF !important;',
    '  box-shadow: 0 0 18px rgba(140, 226, 255, 0.24) !important;',
    '}',
    '#app button.dng {',
    '  color: #FFE0E5 !important;',
    '  background: rgba(255, 86, 118, 0.18) !important;',
    '  border-color: rgba(255, 112, 136, 0.42) !important;',
    '}',

    /* Sohbet, kurallar ve ödül kutuları */
    '#krdChatBox {',
    '  background: linear-gradient(150deg, rgba(11, 22, 42, 0.86), rgba(8, 16, 31, 0.90)) !important;',
    '  border-color: rgba(186, 224, 255, 0.28) !important;',
    '  backdrop-filter: blur(12px) !important;',
    '  -webkit-backdrop-filter: blur(12px) !important;',
    '}',
    '#krdChatBox .krd-chat-head {',
    '  background: linear-gradient(100deg, rgba(19, 36, 64, 0.92), rgba(14, 26, 46, 0.92)) !important;',
    '  border-bottom: 1px solid rgba(186, 224, 255, 0.18);',
    '}',
    '#krdOfficialRulesCard {',
    '  background:',
    '    radial-gradient(ellipse at 100% 0%, rgba(244, 203, 106, 0.08), transparent 44%),',
    '    linear-gradient(150deg, rgba(13, 24, 44, 0.84), rgba(9, 17, 32, 0.88)) !important;',
    '  border-color: rgba(186, 224, 255, 0.26) !important;',
    '  backdrop-filter: blur(12px) !important;',
    '  -webkit-backdrop-filter: blur(12px) !important;',
    '}',
    '#krdOfficialRulesCard > div:first-child > div:first-child { color: var(--krd-w-gold-soft) !important; }',

    /* Modallar: dokunmadan sadece buzlu çerçeve uyumu */
    '.krd-notif-dialog, #krdTeamModal .krd-tm-card {',
    '  border-color: rgba(186, 224, 255, 0.34) !important;',
    '  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(235, 246, 255, 0.16) !important;',
    '}',

    /* Hover etkileşimleri */
    '@media (hover: hover) and (pointer: fine) {',
    '  #app .card:not(.tw):hover, #app .st:hover, #app .m:hover, #app .rem-card:hover, #app .disc-card:hover {',
    '    border-color: rgba(186, 232, 255, 0.56) !important;',
    '    box-shadow: 0 18px 44px rgba(0, 0, 0, 0.42), 0 0 22px rgba(140, 226, 255, 0.12), inset 0 1px 0 rgba(244, 250, 255, 0.18) !important;',
    '  }',
    '  #app button:hover, #krdStudioHeader button:hover, #krdQuickJumpBar button:hover {',
    '    border-color: rgba(200, 238, 255, 0.68) !important;',
    '  }',
    '}',

    /* Mobil ince ayarlar */
    '@media (max-width: 720px) {',
    '  html, body { background-attachment: scroll !important; }',
    '  #' + CANVAS_ID + ' { opacity: 0.68; }',
    '}',
    '@media (max-width: 390px) {',
    '  #krdStudioHeader .krd-studio-title::after { display: none; }',
    '}',

    /* Hareket azaltma tercihi */
    '@media (prefers-reduced-motion: reduce) {',
    '  #' + CANVAS_ID + ' { display: none !important; }',
    '}'
  ].join('\n');

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  function startSnow() {
    if (document.getElementById(CANVAS_ID)) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var canvas = document.createElement('canvas');
    canvas.id = CANVAS_ID;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.tabIndex = -1;
    (document.body || document.documentElement).appendChild(canvas);

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var width = 0;
    var height = 0;
    var dpr = 1;
    var flakes = [];
    var rafId = null;
    var lastTime = 0;
    var running = !document.hidden;
    var resizeTimer = null;

    function createFlake(initial) {
      var isWarm = Math.random() < 0.08;
      var isIce = !isWarm && Math.random() < 0.42;
      var r = Math.random() < 0.16 ? (2.1 + Math.random() * 1.4) : (0.9 + Math.random() * 1.5);
      return {
        x: Math.random() * width,
        y: initial ? Math.random() * height : (-10 - Math.random() * 30),
        r: r,
        vy: 16 + r * 11 + Math.random() * 12,
        vx: (Math.random() - 0.5) * 10,
        swayAmp: 8 + Math.random() * 16,
        swaySpeed: 0.45 + Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2,
        alpha: isWarm ? (0.28 + Math.random() * 0.30) : (0.26 + Math.random() * 0.48),
        color: isWarm ? '255, 224, 156' : (isIce ? '184, 232, 255' : '240, 248, 255')
      };
    }

    function resize() {
      width = window.innerWidth || document.documentElement.clientWidth || 1024;
      height = window.innerHeight || document.documentElement.clientHeight || 768;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var targetCount = width <= 720 ? 22 : (width <= 1280 ? 36 : 46);
      if (flakes.length === 0) {
        for (var i = 0; i < targetCount; i++) flakes.push(createFlake(true));
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount;
      } else {
        while (flakes.length < targetCount) flakes.push(createFlake(true));
      }
    }

    function tick(now) {
      if (!running) {
        rafId = null;
        return;
      }
      if (!lastTime) lastTime = now;
      var dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.phase += f.swaySpeed * dt;
        f.y += f.vy * dt;
        f.x += (f.vx + Math.sin(f.phase) * f.swayAmp * 0.35) * dt;

        if (f.y > height + 12) {
          flakes[i] = createFlake(false);
          continue;
        }
        if (f.x < -16) f.x = width + 12;
        else if (f.x > width + 16) f.x = -12;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + f.color + ', ' + f.alpha.toFixed(3) + ')';
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    }

    function onVisibilityChange() {
      running = !document.hidden;
      if (running && !rafId) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      } else if (!running && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function onResize() {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 180);
    }

    resize();
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('resize', onResize, { passive: true });
    if (running) rafId = window.requestAnimationFrame(tick);
  }

  injectStyle();
  if (document.body) {
    startSnow();
  } else {
    document.addEventListener('DOMContentLoaded', startSnow, { once: true });
  }
})();
