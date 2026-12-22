/* KRD Ligi — Kış & Yeni Yıl 2027 Teması (Varsayılan / Tek Dosya)
 * Modern koyu buzlu cam estetiği: buz mavisi, gümüş beyazı, kuzey ışığı parıltısı ve hafif sıcak altın/kehribar vurgular.
 * Dini/Noel sembolü içermez. Tema seçici yoktur; tüm ziyaretçilerde doğrudan aktiftir.
 * Kar yağışı tek canvas katmanında, pointer-events: none ve düşük CPU/GPU tüketimiyle çalışır.
 * Ayrıca mobil çakışma düzeltmelerini (kullanıcı rozeti, canlı akış noktası, puan durumu tablosu, yüzen butonlar) içerir.
 */
(function () {
  'use strict';

  if (window.__krdWinter2027Loaded) return;
  window.__krdWinter2027Loaded = true;

  var STYLE_ID = 'krdWinter2027Style';
  var CANVAS_ID = 'krdWinterSnowCanvas';
  var LIGHTS_ID = 'krdWinterLightsBar';

  var CSS = [
    ':root {',
    '  --krd-w-bg: #040A16;',
    '  --krd-w-ice: #8CE2FF;',
    '  --krd-w-ice-soft: #C9F0FF;',
    '  --krd-w-silver: #EAF3FC;',
    '  --krd-w-frost-bg: rgba(11, 21, 39, 0.80);',
    '  --krd-w-frost-border: rgba(186, 224, 255, 0.26);',
    '  --krd-w-frost-inner: rgba(235, 246, 255, 0.14);',
    '  --krd-w-gold: #F4CB6A;',
    '  --krd-w-gold-soft: #FFE4A3;',
    '  --krd-w-tx: #F5FAFF;',
    '  --krd-w-mut: #C6D8EC;',
    '  --bg: #040A16 !important;',
    '  --card: #0B1527 !important;',
    '  --card2: #102038 !important;',
    '  --line: rgba(186, 224, 255, 0.26) !important;',
    '  --tx: #F5FAFF !important;',
    '  --mut: #C6D8EC !important;',
    '  --b: #8CE2FF !important;',
    '  --y: #F4CB6A !important;',
    '  --krd-bg-deep: #040A16;',
    '  --krd-cyan: #7FD8FF;',
    '  --krd-cyan-soft: #C8F0FF;',
    '  --krd-gold: #F4CB6A;',
    '}',

    /* Koyu gece mavisi + yumuşak kuzey ışığı (aurora) kış arka planı */
    'html, body {',
    '  color: var(--krd-w-tx) !important;',
    '  background-color: var(--krd-w-bg) !important;',
    '  background-image:',
    '    radial-gradient(ellipse 80% 38% at 18% -4%, rgba(92, 216, 255, 0.22), transparent 62%),',
    '    radial-gradient(ellipse 68% 34% at 84% 4%, rgba(164, 214, 255, 0.16), transparent 60%),',
    '    radial-gradient(ellipse 52% 28% at 54% 12%, rgba(96, 232, 206, 0.085), transparent 64%),',
    '    radial-gradient(ellipse 46% 32% at 78% 44%, rgba(244, 203, 106, 0.065), transparent 66%),',
    '    radial-gradient(ellipse 70% 48% at 38% 92%, rgba(62, 118, 196, 0.14), transparent 70%),',
    '    linear-gradient(180deg, #071124 0%, #050B18 52%, #061020 100%) !important;',
    '  background-attachment: fixed !important;',
    '}',

    /* A1. Sağ üstteki kullanıcı/çıkış rozetini normal akışa al: başlıkların üstüne binmesin */
    '#krdUserSessionPill {',
    '  position: relative !important;',
    '  top: auto !important;',
    '  right: auto !important;',
    '  left: auto !important;',
    '  bottom: auto !important;',
    '  z-index: 5 !important;',
    '  width: fit-content !important;',
    '  max-width: calc(100% - 24px) !important;',
    '  margin: 8px auto 6px !important;',
    '  margin-right: max(12px, calc((100% - 1000px) / 2)) !important;',
    '  padding: 4px 10px 4px 12px !important;',
    '  background: rgba(11, 22, 42, 0.86) !important;',
    '  border: 1px solid rgba(186, 224, 255, 0.34) !important;',
    '  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(235, 246, 255, 0.14) !important;',
    '  color: #EDF6FF !important;',
    '  font-size: 11px !important;',
    '  white-space: nowrap !important;',
    '  flex-wrap: nowrap !important;',
    '}',
    '#krdUserSessionPill #krdUserSessionLabel {',
    '  overflow: hidden;',
    '  text-overflow: ellipsis;',
    '  max-width: 190px;',
    '}',
    '#krdUserSessionPill button {',
    '  flex: 0 0 auto !important;',
    '  min-height: 22px !important;',
    '  padding: 2px 9px !important;',
    '  font-size: 10.5px !important;',
    '  white-space: nowrap !important;',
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
    '  opacity: 0.82;',
    '}',
    'body.krd-admin-page #' + CANVAS_ID + ',',
    'body.krd-is-admin #' + CANVAS_ID + ',',
    'body.krd-admin-active #' + CANVAS_ID + ' {',
    '  opacity: 0.28;',
    '}',

    /* B2. Üst menü altı ince, yavaşça parıldayan sıcak altın & buz mavisi mini peri ışıkları */
    '@keyframes krdWinterTwinkle {',
    '  0%, 100% { opacity: 0.42; transform: scale(0.92); }',
    '  50% { opacity: 1; transform: scale(1.12); }',
    '}',
    '#' + LIGHTS_ID + ' {',
    '  position: relative;',
    '  display: flex;',
    '  align-items: flex-start;',
    '  justify-content: space-between;',
    '  width: calc(100% - 28px);',
    '  max-width: 988px;',
    '  height: 14px;',
    '  margin: -2px auto 8px;',
    '  padding: 0 10px;',
    '  box-sizing: border-box;',
    '  pointer-events: none !important;',
    '  user-select: none;',
    '  overflow: hidden;',
    '  z-index: 2;',
    '}',
    '#' + LIGHTS_ID + '::before {',
    '  content: "";',
    '  position: absolute;',
    '  left: 0;',
    '  right: 0;',
    '  top: 2px;',
    '  height: 1px;',
    '  background: linear-gradient(90deg, transparent, rgba(186, 224, 255, 0.36) 10%, rgba(186, 224, 255, 0.36) 90%, transparent);',
    '}',
    '#' + LIGHTS_ID + ' i {',
    '  position: relative;',
    '  display: block;',
    '  width: 5px;',
    '  height: 5px;',
    '  margin-top: 3px;',
    '  border-radius: 50%;',
    '  animation: krdWinterTwinkle var(--d, 3.6s) ease-in-out var(--delay, 0s) infinite;',
    '}',
    '#' + LIGHTS_ID + ' i::before {',
    '  content: "";',
    '  position: absolute;',
    '  left: 50%;',
    '  top: -3px;',
    '  width: 1px;',
    '  height: 3px;',
    '  background: rgba(190, 224, 255, 0.35);',
    '  transform: translateX(-50%);',
    '}',
    '#' + LIGHTS_ID + ' i.w-gold {',
    '  background: #FFE099;',
    '  box-shadow: 0 0 6px 1px rgba(244, 203, 106, 0.72), 0 0 12px rgba(244, 203, 106, 0.35);',
    '}',
    '#' + LIGHTS_ID + ' i.w-ice {',
    '  background: #AEEAFF;',
    '  box-shadow: 0 0 6px 1px rgba(140, 226, 255, 0.72), 0 0 12px rgba(140, 226, 255, 0.35);',
    '}',
    '#' + LIGHTS_ID + ' i.w-silver {',
    '  background: #F4FAFF;',
    '  box-shadow: 0 0 6px 1px rgba(235, 246, 255, 0.68);',
    '}',
    'body.krd-admin-page #' + LIGHTS_ID + ',',
    'body.krd-is-admin #' + LIGHTS_ID + ',',
    'body.krd-admin-active #' + LIGHTS_ID + ' {',
    '  display: none !important;',
    '}',

    /* B1. Üst başlık: MagicOS 11 Sıvı Cam (Liquid Glass) + kar birikintisi üst kenar */
    '#krdStudioHeader {',
    '  position: relative !important;',
    '  overflow: hidden !important;',
    '  background:',
    '    radial-gradient(ellipse at 86% 10%, rgba(244, 203, 106, 0.14), transparent 38%),',
    '    radial-gradient(ellipse at 16% 0%, rgba(140, 226, 255, 0.22), transparent 48%),',
    '    rgba(10, 20, 38, 0.62) !important;',
    '  border: 1px solid rgba(255, 255, 255, 0.16) !important;',
    '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 8px 32px rgba(0, 0, 0, 0.35) !important;',
    '  backdrop-filter: blur(20px) saturate(160%) !important;',
    '  -webkit-backdrop-filter: blur(20px) saturate(160%) !important;',
    '}',
    '#krdStudioHeader::before {',
    '  content: "" !important;',
    '  position: absolute !important;',
    '  top: 0 !important;',
    '  left: 0 !important;',
    '  right: 0 !important;',
    '  height: 11px !important;',
    '  z-index: 2 !important;',
    '  pointer-events: none !important;',
    '  opacity: 0.92 !important;',
    '  mask-image: none !important;',
    '  -webkit-mask-image: none !important;',
    '  background:',
    '    radial-gradient(110px 11px at 8% 0%, rgba(246, 251, 255, 0.92) 0%, rgba(188, 232, 255, 0.56) 56%, transparent 100%),',
    '    radial-gradient(145px 10px at 31% 0%, rgba(240, 249, 255, 0.85) 0%, rgba(176, 226, 255, 0.48) 58%, transparent 100%),',
    '    radial-gradient(125px 11px at 59% 0%, rgba(246, 251, 255, 0.90) 0%, rgba(186, 232, 255, 0.52) 55%, transparent 100%),',
    '    radial-gradient(135px 10px at 86% 0%, rgba(244, 250, 255, 0.88) 0%, rgba(244, 203, 106, 0.24) 60%, transparent 100%),',
    '    linear-gradient(180deg, rgba(242, 249, 255, 0.55) 0%, rgba(168, 224, 255, 0.18) 52%, transparent 100%) !important;',
    '}',
    '#krdStudioHeader::after {',
    '  top: 0 !important;',
    '  left: 0 !important;',
    '  right: 0 !important;',
    '  height: 2px !important;',
    '  z-index: 3 !important;',
    '  background: linear-gradient(90deg, rgba(180, 230, 255, 0.55), #F4FAFF 28%, rgba(140, 226, 255, 0.95) 52%, rgba(244, 203, 106, 0.86) 76%, rgba(180, 230, 255, 0.55)) !important;',
    '  box-shadow: 0 0 14px rgba(186, 232, 255, 0.55) !important;',
    '}',
    '#krdStudioHeader .krd-studio-emblem {',
    '  background: linear-gradient(145deg, rgba(244, 203, 106, 0.22), rgba(140, 226, 255, 0.18)) !important;',
    '  border: 1px solid rgba(244, 203, 106, 0.56) !important;',
    '  color: var(--krd-w-gold-soft) !important;',
    '  box-shadow: 0 0 24px rgba(244, 203, 106, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.26) !important;',
    '}',
    '#krdStudioHeader .krd-studio-title {',
    '  display: inline-flex !important;',
    '  align-items: center !important;',
    '  flex-wrap: nowrap !important;',
    '  gap: 6px !important;',
    '  max-width: 100% !important;',
    '  color: #F8FCFF !important;',
    '  text-shadow: 0 0 22px rgba(140, 226, 255, 0.30), 0 1px 0 rgba(255, 255, 255, 0.18) !important;',
    '}',
    /* B4. Mobilde de taşmayan 2027/kar rozeti */
    '#krdStudioHeader .krd-studio-title::after {',
    '  content: "\\2744\\FE0E  2027";',
    '  display: inline-flex;',
    '  align-items: center;',
    '  flex: 0 0 auto;',
    '  padding: 2px 7px;',
    '  font-family: "Inter", system-ui, sans-serif;',
    '  font-size: 0.60rem;',
    '  font-weight: 800;',
    '  letter-spacing: 0.08em;',
    '  line-height: 1.3;',
    '  white-space: nowrap;',
    '  color: var(--krd-w-gold-soft);',
    '  background: linear-gradient(135deg, rgba(244, 203, 106, 0.22), rgba(140, 226, 255, 0.18));',
    '  border: 1px solid rgba(244, 203, 106, 0.48);',
    '  border-radius: 999px;',
    '  text-shadow: none;',
    '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.20), 0 0 10px rgba(244, 203, 106, 0.12);',
    '}',
    '#krdStudioHeader .krd-studio-sub { color: var(--krd-w-ice-soft) !important; }',
    '#krdStudioHeader .krd-studio-pill {',
    '  color: #F4F9FF !important;',
    '  background: rgba(10, 22, 42, 0.74) !important;',
    '  border: 1px solid rgba(186, 224, 255, 0.36) !important;',
    '  box-shadow: inset 0 1px 0 rgba(235, 246, 255, 0.14) !important;',
    '  backdrop-filter: blur(10px) !important;',
    '  -webkit-backdrop-filter: blur(10px) !important;',
    '}',
    '#krdStudioHeader #krdStudioChatBtn { border-color: rgba(140, 226, 255, 0.56) !important; }',
    '#krdStudioHeader #krdStudioBellBtn.is-on {',
    '  color: #D2FFE9 !important;',
    '  background: rgba(16, 98, 86, 0.74) !important;',
    '  border-color: rgba(106, 232, 188, 0.56) !important;',
    '}',

    /* Üst hızlı geçiş menüsü (Quick Jump Bar), Müzik Çalar ve Alt Navigasyon Barı: Sıvı Cam */
    '#krdQuickJumpBar, #krdMusicDock, #krdBottomNavBar {',
    '  background: rgba(10, 20, 38, 0.60) !important;',
    '  border: 1px solid rgba(255, 255, 255, 0.16) !important;',
    '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 8px 32px rgba(0, 0, 0, 0.35) !important;',
    '  backdrop-filter: blur(20px) saturate(160%) !important;',
    '  -webkit-backdrop-filter: blur(20px) saturate(160%) !important;',
    '}',
    '#krdQuickJumpBar button, #krdMusicDock button, #krdBottomNavBar button, #krdBottomNavBar a {',
    '  color: #F4F9FF !important;',
    '  background: rgba(18, 34, 58, 0.56) !important;',
    '  border: 1px solid rgba(255, 255, 255, 0.16) !important;',
    '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18) !important;',
    '  backdrop-filter: blur(14px) saturate(140%) !important;',
    '  -webkit-backdrop-filter: blur(14px) saturate(140%) !important;',
    '}',

    /* 1. #krdLiveTickerBar (CANLI AKIŞ) çakışması kesin çözüm: 2 tamamen ayrı flex kutusu */
    '#krdLiveTickerBar {',
    '  position: relative !important;',
    '  display: flex !important;',
    '  flex-wrap: nowrap !important;',
    '  align-items: center !important;',
    '  gap: 0 !important;',
    '  overflow: hidden !important;',
    '  contain: layout style !important;',
    '  animation: none !important;',
    '  background: rgba(9, 18, 34, 0.68) !important;',
    '  border: 1px solid rgba(255, 255, 255, 0.16) !important;',
    '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 8px 32px rgba(0, 0, 0, 0.35) !important;',
    '  backdrop-filter: blur(20px) saturate(160%) !important;',
    '  -webkit-backdrop-filter: blur(20px) saturate(160%) !important;',
    '}',
    '#krdLiveTickerBar .krd-ticker-label {',
    '  position: relative !important;',
    '  z-index: 10 !important;',
    '  display: inline-flex !important;',
    '  align-items: center !important;',
    '  justify-content: center !important;',
    '  flex: 0 0 auto !important;',
    '  flex-shrink: 0 !important;',
    '  align-self: stretch !important;',
    '  gap: 8px !important;',
    '  padding: 0 14px !important;',
    '  margin: 0 !important;',
    '  white-space: nowrap !important;',
    '  line-height: 1 !important;',
    '  opacity: 1 !important;',
    '  color: #061423 !important;',
    '  background: linear-gradient(105deg, #EDF7FF 0%, #8CE2FF 62%, #F6DE9B 100%) !important;',
    '  box-shadow: 4px 0 12px rgba(5, 11, 24, 0.85) !important;',
    '  transform: none !important;',
    '}',
    '#krdLiveTickerBar .krd-ticker-viewport {',
    '  position: relative !important;',
    '  z-index: 1 !important;',
    '  flex: 1 1 0% !important;',
    '  min-width: 0 !important;',
    '  width: 0 !important;',
    '  height: 100% !important;',
    '  overflow: hidden !important;',
    '  contain: paint layout style !important;',
    '  clip-path: inset(0) !important;',
    '  -webkit-clip-path: inset(0) !important;',
    '  display: flex !important;',
    '  align-items: center !important;',
    '  margin: 0 !important;',
    '  padding: 0 12px 0 10px !important;',
    '  background: rgba(6, 13, 27, 0.82) !important;',
    '  -webkit-mask-image: none !important;',
    '  mask-image: none !important;',
    '}',
    '#krdLiveTickerBar .krd-ticker-track {',
    '  position: relative !important;',
    '  z-index: 1 !important;',
    '  display: inline-flex !important;',
    '  align-items: center !important;',
    '  white-space: nowrap !important;',
    '  gap: 24px !important;',
    '  padding-left: 8px !important;',
    '  margin-left: 0 !important;',
    '}',
    '#krdLiveTickerBar .krd-tick-item, #krdLiveTickerBar .krd-tick-sep {',
    '  position: static !important;',
    '  flex-shrink: 0 !important;',
    '}',
    '#krdLiveTickerBar:hover .krd-ticker-track, #krdLiveTickerBar:active .krd-ticker-track {',
    '  animation-play-state: paused !important;',
    '  padding-left: 8px !important;',
    '}',
    '#krdLiveTickerBar .krd-pulse-dot {',
    '  position: static !important;',
    '  flex: 0 0 8px !important;',
    '  width: 8px !important;',
    '  height: 8px !important;',
    '  margin: 0 !important;',
    '  transform: none !important;',
    '  display: inline-block !important;',
    '}',
    '#krdLiveTickerBar .krd-dot-live {',
    '  position: static !important;',
    '  flex: 0 0 7px !important;',
    '  width: 7px !important;',
    '  height: 7px !important;',
    '  margin: 0 7px 0 0 !important;',
    '  vertical-align: middle !important;',
    '  display: inline-block !important;',
    '}',
    '#krdLiveTickerBar .krd-tick-item { color: #EDF6FF !important; }',
    '#krdLiveTickerBar .krd-tick-item b { color: var(--krd-w-ice-soft) !important; background: rgba(140, 226, 255, 0.14) !important; }',
    '#krdLiveTickerBar .krd-tick-sep { color: var(--krd-w-gold) !important; }',

    /* Buzlu / Sıvı Cam kartlar (MagicOS 11) ve üst kenarda zarif kar birikintisi şeridi */
    '#app .card, #app .st, #app .rem-card, #app .disc-card, #app .champ,',
    '#krdStaticKuralarWrapper, #krdChatBox, #krdOfficialRulesCard, #krdOddsPanel, #krdPodium, #krdChampionsMuseum {',
    '  color: var(--krd-w-tx) !important;',
    '  border-color: rgba(255, 255, 255, 0.16) !important;',
    '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 8px 32px rgba(0, 0, 0, 0.35) !important;',
    '}',
    '#app .card, #app .rem-card, #app .disc-card, #app .champ {',
    '  position: relative;',
    '  background-color: rgba(10, 20, 38, 0.62) !important;',
    '  background-image: linear-gradient(155deg, rgba(255, 255, 255, 0.085), rgba(140, 226, 255, 0.03) 38%, rgba(255, 255, 255, 0.01) 74%) !important;',
    '  border: 1px solid rgba(255, 255, 255, 0.16) !important;',
    '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 8px 32px rgba(0, 0, 0, 0.35) !important;',
    '  backdrop-filter: blur(20px) saturate(160%) !important;',
    '  -webkit-backdrop-filter: blur(20px) saturate(160%) !important;',
    '}',
    '#app .card:not(.tw)::before, #app .champ::before, #krdOfficialRulesCard::before, #krdPodium::before {',
    '  content: "";',
    '  position: absolute;',
    '  top: 0;',
    '  left: 0;',
    '  right: 0;',
    '  height: 6px;',
    '  pointer-events: none;',
    '  z-index: 2;',
    '  background:',
    '    radial-gradient(85px 6px at 14% 0%, rgba(244, 250, 255, 0.68), rgba(174, 224, 255, 0.30) 58%, transparent 100%),',
    '    radial-gradient(120px 5px at 52% 0%, rgba(238, 248, 255, 0.56), rgba(164, 220, 255, 0.24) 60%, transparent 100%),',
    '    radial-gradient(95px 6px at 88% 0%, rgba(244, 250, 255, 0.62), rgba(244, 203, 106, 0.16) 62%, transparent 100%),',
    '    linear-gradient(180deg, rgba(236, 247, 255, 0.28), transparent);',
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
    '  background: linear-gradient(180deg, #EBF7FF, #7FD8FF 62%, #F4CB6A) !important;',
    '  box-shadow: 0 0 12px rgba(140, 226, 255, 0.45) !important;',
    '}',
    '#app .sh::after {',
    '  background: linear-gradient(90deg, rgba(140, 226, 255, 0.72), rgba(244, 203, 106, 0.36), transparent) !important;',
    '}',

    /* Maç kartları: buzlu cam + ince kar üst kenarı + sıcak altın skor kutusu */
    '#app .m {',
    '  background:',
    '    radial-gradient(ellipse at 50% 0%, rgba(168, 228, 255, 0.16), transparent 56%),',
    '    linear-gradient(150deg, rgba(15, 29, 52, 0.84), rgba(9, 17, 32, 0.88) 80%) !important;',
    '  border: 1px solid rgba(186, 224, 255, 0.30) !important;',
    '  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(238, 248, 255, 0.18) !important;',
    '  backdrop-filter: blur(10px) !important;',
    '  -webkit-backdrop-filter: blur(10px) !important;',
    '}',
    '#app .m::before {',
    '  top: 0 !important;',
    '  left: 0 !important;',
    '  right: 0 !important;',
    '  height: 4px !important;',
    '  background:',
    '    radial-gradient(90px 4px at 22% 0%, rgba(244, 250, 255, 0.78), transparent 100%),',
    '    radial-gradient(110px 4px at 78% 0%, rgba(244, 250, 255, 0.70), transparent 100%),',
    '    linear-gradient(90deg, transparent, rgba(226, 244, 255, 0.70), rgba(244, 203, 106, 0.42), transparent) !important;',
    '}',
    '#app .m .sc {',
    '  color: var(--krd-w-gold-soft) !important;',
    '  background: linear-gradient(180deg, rgba(6, 12, 24, 0.94), rgba(14, 27, 46, 0.94)) !important;',
    '  border: 1px solid rgba(244, 203, 106, 0.50) !important;',
    '  box-shadow: inset 0 0 18px rgba(140, 226, 255, 0.10), 0 0 18px rgba(244, 203, 106, 0.12) !important;',
    '}',
    '#app .m .sc span { color: var(--krd-w-gold-soft) !important; }',
    '#app .m .sc small { color: #C9DAEC !important; }',

    /* A3. Puan durumu tablosu: yüksek kontrast + mobilde takım isimleri ve SON 5 kesilmesin */
    '#app .card.tw {',
    '  background: linear-gradient(155deg, rgba(12, 22, 42, 0.88), rgba(8, 15, 29, 0.92)) !important;',
    '  border: 1px solid rgba(186, 224, 255, 0.30) !important;',
    '  overflow-x: auto !important;',
    '  -webkit-overflow-scrolling: touch !important;',
    '}',
    '#app .card.tw thead th {',
    '  color: #D2E3F5 !important;',
    '  background: rgba(9, 18, 34, 0.96) !important;',
    '  border-bottom: 1px solid rgba(140, 226, 255, 0.32) !important;',
    '}',
    '#app .card.tw tbody td {',
    '  color: #F2F7FE !important;',
    '  border-bottom-color: rgba(154, 194, 232, 0.16) !important;',
    '}',
    '#app .card.tw tbody tr:nth-child(1) {',
    '  background: linear-gradient(90deg, rgba(244, 203, 106, 0.18), rgba(244, 203, 106, 0.04) 50%, transparent) !important;',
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

    /* Butonlar ve sekmeler: Sıvı Cam görünümü */
    '#app button, #krdStudioHeader button, #krdStaticKuralarWrapper button {',
    '  color: #F4F9FF !important;',
    '  background: rgba(18, 34, 58, 0.58) !important;',
    '  border: 1px solid rgba(255, 255, 255, 0.16) !important;',
    '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 8px 24px rgba(0, 0, 0, 0.28) !important;',
    '  backdrop-filter: blur(16px) saturate(150%) !important;',
    '  -webkit-backdrop-filter: blur(16px) saturate(150%) !important;',
    '}',
    '#app button.pri, #app .tabs .on, #app button.on {',
    '  color: #051320 !important;',
    '  background: linear-gradient(110deg, #EDF7FF 0%, #8CE2FF 72%, #CBEFFF 100%) !important;',
    '  border-color: #C8F0FF !important;',
    '  box-shadow: 0 0 18px rgba(140, 226, 255, 0.26) !important;',
    '}',
    '#app button.dng {',
    '  color: #FFE0E5 !important;',
    '  background: rgba(255, 86, 118, 0.18) !important;',
    '  border-color: rgba(255, 112, 136, 0.42) !important;',
    '}',

    /* Sohbet, kurallar ve modallar */
    '#krdChatBox {',
    '  background: linear-gradient(150deg, rgba(11, 22, 42, 0.86), rgba(8, 16, 31, 0.90)) !important;',
    '  border-color: rgba(186, 224, 255, 0.30) !important;',
    '  backdrop-filter: blur(12px) !important;',
    '  -webkit-backdrop-filter: blur(12px) !important;',
    '}',
    '#krdChatBox .krd-chat-head {',
    '  background: linear-gradient(100deg, rgba(19, 36, 64, 0.92), rgba(14, 26, 46, 0.92)) !important;',
    '  border-bottom: 1px solid rgba(186, 224, 255, 0.18);',
    '}',
    '#krdOfficialRulesCard {',
    '  position: relative;',
    '  overflow: hidden;',
    '  background:',
    '    radial-gradient(ellipse at 100% 0%, rgba(244, 203, 106, 0.08), transparent 44%),',
    '    linear-gradient(150deg, rgba(13, 24, 44, 0.84), rgba(9, 17, 32, 0.88)) !important;',
    '  border-color: rgba(186, 224, 255, 0.28) !important;',
    '  backdrop-filter: blur(12px) !important;',
    '  -webkit-backdrop-filter: blur(12px) !important;',
    '}',
    '#krdOfficialRulesCard > div:first-child > div:first-child { color: var(--krd-w-gold-soft) !important; }',
    '.krd-notif-dialog, #krdTeamModal .krd-tm-card {',
    '  border-color: rgba(186, 224, 255, 0.36) !important;',
    '  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(235, 246, 255, 0.16) !important;',
    '}',

    /* A4. Sağ alttaki yukarı çık (↑) ve yıldız/AI yuvarlak butonları: net dikey boşluk */
    '#krdAiFab {',
    '  right: 14px !important;',
    '  bottom: calc(16px + env(safe-area-inset-bottom, 0px)) !important;',
    '  z-index: 99930 !important;',
    '}',
    '#krdAiDrawer {',
    '  bottom: calc(74px + env(safe-area-inset-bottom, 0px)) !important;',
    '  z-index: 99998 !important;',
    '}',
    '#krdScrollTop, #scrollTopBtn {',
    '  right: 18px !important;',
    '  bottom: calc(80px + env(safe-area-inset-bottom, 0px)) !important;',
    '  width: 40px !important;',
    '  height: 40px !important;',
    '  z-index: 99925 !important;',
    '}',

    /* Müzik çalar / playlist güvenli gizleme */
    '#krdMusicDock, #krdPlaylistDrawer { display: none !important; visibility: hidden !important; pointer-events: none !important; }',

    /* 3. Sohbet (Chat) özelliğini temiz şekilde devre dışı bırak / gizle (ileride kolayca geri açılabilir) */
    '#krdStudioChatBtn, #krdChatBox, #krdChatPanel, #krdChatWidget, #krdChatFab, #krdTopQuickBar,',
    '.krd-chat-panel, .krd-chat-box, [id*="chatBox" i], [id*="chatPanel" i], [data-krd-chat-hidden="1"] {',
    '  display: none !important;',
    '  visibility: hidden !important;',
    '  pointer-events: none !important;',
    '  height: 0 !important;',
    '  min-height: 0 !important;',
    '  margin: 0 !important;',
    '  padding: 0 !important;',
    '  overflow: hidden !important;',
    '}',

    /* Hover etkileşimleri */
    '@media (hover: hover) and (pointer: fine) {',
    '  #app .card:not(.tw):hover, #app .st:hover, #app .m:hover, #app .rem-card:hover, #app .disc-card:hover {',
    '    border-color: rgba(186, 232, 255, 0.56) !important;',
    '    box-shadow: 0 18px 44px rgba(0, 0, 0, 0.42), 0 0 22px rgba(140, 226, 255, 0.14), inset 0 1px 0 rgba(244, 250, 255, 0.20) !important;',
    '  }',
    '  #app button:hover, #krdStudioHeader button:hover, #krdQuickJumpBar button:hover {',
    '    border-color: rgba(200, 238, 255, 0.68) !important;',
    '  }',
    '}',

    /* Mobil düzeltmeler */
    '@media (max-width: 720px) {',
    '  html, body { background-attachment: scroll !important; }',
    '  #app .card, #app .st, #app .m, #app .rem-card, #app .disc-card, #app .news-item, #krdStudioHeader, #krdQuickJumpBar {',
    '    backdrop-filter: none !important;',
    '    -webkit-backdrop-filter: none !important;',
    '  }',
    '  #' + CANVAS_ID + ' { opacity: 0.72; }',
    '  #' + LIGHTS_ID + ' { width: calc(100% - 20px); margin-bottom: 6px; padding: 0 6px; }',
    '  #krdUserSessionPill {',
    '    margin: 8px 12px 6px auto !important;',
    '    padding: 4px 9px 4px 10px !important;',
    '    font-size: 10.5px !important;',
    '  }',
    '  #krdStudioHeader .krd-studio-title::after {',
    '    padding: 1px 6px;',
    '    font-size: 0.56rem;',
    '    letter-spacing: 0.06em;',
    '  }',
    '  #app .card.tw {',
    '    overflow-x: auto !important;',
    '    -webkit-overflow-scrolling: touch !important;',
    '    max-width: 100% !important;',
    '  }',
    '  #app .card.tw table {',
    '    min-width: 500px !important;',
    '    width: 100% !important;',
    '    font-size: 11.5px !important;',
    '  }',
    '  #app .card.tw thead th {',
    '    padding: 9px 5px !important;',
    '    font-size: 9.8px !important;',
    '    letter-spacing: 0.04em !important;',
    '    white-space: nowrap !important;',
    '  }',
    '  #app .card.tw tbody td {',
    '    padding: 8px 5px !important;',
    '    font-size: 11.5px !important;',
    '    white-space: nowrap !important;',
    '  }',
    '  #app .card.tw th.n, #app .card.tw td.n {',
    '    min-width: 116px !important;',
    '    max-width: none !important;',
    '    width: auto !important;',
    '    padding-left: 6px !important;',
    '    padding-right: 8px !important;',
    '    white-space: nowrap !important;',
    '    overflow: visible !important;',
    '  }',
    '  #app .card.tw .tlink {',
    '    font-size: 11.5px !important;',
    '    gap: 4px !important;',
    '    white-space: nowrap !important;',
    '  }',
    '  #app .card.tw th:last-child, #app .card.tw td:last-child {',
    '    padding-right: 12px !important;',
    '    min-width: 82px !important;',
    '    white-space: nowrap !important;',
    '  }',
    '  #krdAiFab {',
    '    width: 48px !important;',
    '    height: 48px !important;',
    '    min-width: 48px !important;',
    '    right: 14px !important;',
    '    bottom: calc(16px + env(safe-area-inset-bottom, 0px)) !important;',
    '  }',
    '  #krdScrollTop, #scrollTopBtn {',
    '    right: 18px !important;',
    '    bottom: calc(78px + env(safe-area-inset-bottom, 0px)) !important;',
    '    width: 40px !important;',
    '    height: 40px !important;',
    '  }',
    '}',

    /* Hareket azaltma tercihi */
    '@media (prefers-reduced-motion: reduce) {',
    '  #' + CANVAS_ID + ' { display: none !important; }',
    '  #' + LIGHTS_ID + ' i { animation: none !important; opacity: 0.75 !important; }',
    '}'
  ].join('\n');

  function injectStyle() {
    var existing = document.getElementById(STYLE_ID);
    if (existing) {
      existing.textContent = CSS;
      return;
    }
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  /* Kullanıcı oturum rozetini fixed olmaktan çıkarıp header üstüne akış içine taşır */
  function placeSessionPillInFlow() {
    var pill = document.getElementById('krdUserSessionPill');
    var header = document.getElementById('krdStudioHeader');
    if (!pill || !header || !header.parentNode) return;
    if (pill.nextElementSibling === header) return;
    header.parentNode.insertBefore(pill, header);
  }

  /* Üst menü altına zarif mini peri ışıkları şeridi ekler */
  function ensureLightsBar() {
    if (document.getElementById(LIGHTS_ID)) return;
    var anchor = document.getElementById('krdQuickJumpBar') || document.getElementById('krdStudioHeader');
    if (!anchor || !anchor.parentNode) return;

    var bar = document.createElement('div');
    bar.id = LIGHTS_ID;
    bar.setAttribute('aria-hidden', 'true');

    var count = (window.innerWidth || 1024) <= 600 ? 12 : 18;
    var palette = ['w-gold', 'w-ice', 'w-silver'];
    for (var i = 0; i < count; i++) {
      var bulb = document.createElement('i');
      bulb.className = palette[i % palette.length];
      bulb.style.setProperty('--d', (3.1 + (i % 5) * 0.42).toFixed(2) + 's');
      bulb.style.setProperty('--delay', ((i % 7) * 0.38).toFixed(2) + 's');
      bar.appendChild(bulb);
    }
    anchor.parentNode.insertBefore(bar, anchor.nextSibling);
  }

  /* Sohbet buton/sekmelerini (header, alt bar, hızlı geçiş) güvenli şekilde gizler */
  function hideChatControls() {
    var ids = ['krdStudioChatBtn', 'krdChatBox', 'krdChatPanel', 'krdChatWidget', 'krdChatFab', 'krdTopQuickBar'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) el.setAttribute('data-krd-chat-hidden', '1');
    }
    var navBtns = document.querySelectorAll('#krdBottomNavBar button, #krdBottomNavBar a, #krdQuickJumpBar button, #krdStudioHeader button');
    for (var j = 0; j < navBtns.length; j++) {
      var btn = navBtns[j];
      var txt = (btn.textContent || '').trim().toLowerCase();
      var aria = (btn.getAttribute('aria-label') || btn.getAttribute('title') || '').toLowerCase();
      if (txt === 'sohbet' || txt.indexOf('sohbet') !== -1 || aria.indexOf('sohbet') !== -1 || btn.id === 'krdStudioChatBtn') {
        btn.setAttribute('data-krd-chat-hidden', '1');
      }
    }
  }

  function syncLayoutEnhancements() {
    placeSessionPillInFlow();
    ensureLightsBar();
    hideChatControls();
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
      var isWarm = Math.random() < 0.12;
      var isIce = !isWarm && Math.random() < 0.44;
      var r = Math.random() < 0.18 ? (2.2 + Math.random() * 1.5) : (0.9 + Math.random() * 1.6);
      return {
        x: Math.random() * width,
        y: initial ? Math.random() * height : (-10 - Math.random() * 30),
        r: r,
        vy: 15 + r * 11 + Math.random() * 12,
        vx: (Math.random() - 0.5) * 10,
        swayAmp: 9 + Math.random() * 16,
        swaySpeed: 0.45 + Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2,
        alpha: isWarm ? (0.30 + Math.random() * 0.34) : (0.28 + Math.random() * 0.50),
        color: isWarm ? '255, 224, 156' : (isIce ? '184, 232, 255' : '244, 250, 255')
      };
    }

    function resize() {
      width = window.innerWidth || document.documentElement.clientWidth || 1024;
      height = window.innerHeight || document.documentElement.clientHeight || 768;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var targetCount = width <= 720 ? 8 : (width <= 1280 ? 20 : 28);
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
      if (lastTime && now - lastTime < 1000 / 30) {
        rafId = window.requestAnimationFrame(tick);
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

  function init() {
    injectStyle();
    syncLayoutEnhancements();
    startSnow();

    /* Sonradan DOM'a eklenen rozet veya header için kısa süreli hafif gözlemci */
    if (window.MutationObserver && document.body) {
      var timer = null;
      var obs = new MutationObserver(function () {
        if (timer) return;
        timer = window.setTimeout(function () {
          timer = null;
          syncLayoutEnhancements();
          if (document.getElementById('krdUserSessionPill') && document.getElementById(LIGHTS_ID)) {
            obs.disconnect();
          }
        }, 120);
      });
      obs.observe(document.body, { childList: true, subtree: true });
      window.setTimeout(function () { obs.disconnect(); }, 12000);
    }
  }

  injectStyle();
  if (document.body) {
    init();
  } else {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  }
})();
