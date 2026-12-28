/* KRD Ligi — Premium Koyu + Altın/Zümrüt Tema & Gol Kutlama Motoru (Kış teması kaldırıldı) */
(function () {
  'use strict';
  if (window.__krdPremiumThemeLoaded) return;
  window.__krdPremiumThemeLoaded = true;

  var STYLE_ID = 'krdPremiumThemeStyle';
  var BANNER_ID = 'krdGoalBanner';
  var CONFETTI_ID = 'krdGoalConfettiCanvas';

  /* Eski kış teması kalıntıları varsa temizle */
  ['krdWinter2027Style', 'krdWinterSnowCanvas', 'krdWinterLightsBar'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.remove();
  });

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      ':root {',
      '  --krd-bg: #0b110e;',
      '  --krd-bg-2: #101814;',
      '  --krd-surface: #121b17;',
      '  --krd-surface-2: #18241e;',
      '  --krd-gold: #f5c451;',
      '  --krd-gold-2: #fde68a;',
      '  --krd-gold-deep: #d99b18;',
      '  --krd-gold-soft: rgba(245, 196, 81, 0.16);',
      '  --krd-gold-line: rgba(245, 196, 81, 0.24);',
      '  --krd-emerald: #22e08a;',
      '  --krd-emerald-2: #34d399;',
      '  --krd-emerald-soft: rgba(34, 224, 138, 0.15);',
      '  --krd-teal: #2dd4bf;',
      '  --krd-sapphire: #38bdf8;',
      '  --krd-bronze: #fb923c;',
      '  --krd-ruby: #f43f5e;',
      '  --krd-text: #f8fafc;',
      '  --krd-muted: #94a3b8;',
      '  --krd-line: rgba(148, 163, 184, 0.16);',
      '  --g: #22e08a;',
      '  --p: #f5c451;',
      '  --ease-lux: cubic-bezier(0.22, 1, 0.36, 1);',
      '}',

      /* Zengin katmanlı obsidian + gece safiri + altın/zümrüt/turkuaz ambiyans geçişi */
      'html, body {',
      '  background-color: var(--krd-bg) !important;',
      '  background-image:',
      '    radial-gradient(960px 520px at 10% -6%, rgba(245, 196, 81, 0.12), transparent 58%),',
      '    radial-gradient(880px 540px at 90% 2%, rgba(34, 224, 138, 0.11), transparent 56%),',
      '    radial-gradient(760px 520px at 52% 48%, rgba(34, 224, 138, 0.055), transparent 62%),',
      '    radial-gradient(840px 460px at 18% 96%, rgba(45, 212, 191, 0.075), transparent 58%),',
      '    linear-gradient(168deg, #101814 0%, #0b110e 48%, #080c0a 100%) !important;',
      '  background-attachment: fixed !important;',
      '  color: var(--krd-text) !important;',
      '  font-feature-settings: "cv02", "cv03", "cv04", "cv11";',
      '}',

      /* Yumuşak lüks giriş & parlama animasyonları */
      '@keyframes krdPremiumFadeUp {',
      '  from { opacity: 0; transform: translateY(8px); }',
      '  to { opacity: 1; transform: translateY(0); }',
      '}',
      '@keyframes krdGoldShimmer {',
      '  0% { background-position: 0% 50%; }',
      '  50% { background-position: 100% 50%; }',
      '  100% { background-position: 0% 50%; }',
      '}',
      '@keyframes krdGoalSlide {',
      '  0% { opacity: 0; transform: translate(-50%, -28px) scale(0.94); }',
      '  12% { opacity: 1; transform: translate(-50%, 0) scale(1); }',
      '  86% { opacity: 1; transform: translate(-50%, 0) scale(1); }',
      '  100% { opacity: 0; transform: translate(-50%, -18px) scale(0.96); }',
      '}',

      /* Ana başlık & üst bar uyumu */
      '#app header, #app .top {',
      '  border-color: var(--krd-gold-line) !important;',
      '}',
      '#app h1, #app h2, #app h3 {',
      '  letter-spacing: -0.015em;',
      '}',
      '#app .sh h2 {',
      '  background: linear-gradient(95deg, #ffffff 0%, #fef3c7 52%, #6ee7b7 100%);',
      '  -webkit-background-clip: text;',
      '  background-clip: text;',
      '  color: transparent !important;',
      '}',

      /* Kartlar — ana sayfa & yönetici paneli tek lüks geçiş dili */
      '#app .card, .card {',
      '  background:',
      '    radial-gradient(120% 90% at 0% 0%, rgba(245, 196, 81, 0.055), transparent 45%),',
      '    radial-gradient(110% 85% at 100% 0%, rgba(34, 224, 138, 0.05), transparent 48%),',
      '    linear-gradient(162deg, rgba(18, 28, 23, 0.94) 0%, rgba(12, 19, 16, 0.96) 58%, rgba(9, 14, 12, 0.98) 100%) !important;',
      '  border: 1px solid var(--krd-gold-line) !important;',
      '  border-radius: 16px !important;',
      '  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.075), inset 0 -1px 0 rgba(34, 224, 138, 0.05) !important;',
      '  transition: border-color 0.24s var(--ease-lux), transform 0.24s var(--ease-lux), box-shadow 0.24s var(--ease-lux);',
      '  animation: krdPremiumFadeUp 0.28s var(--ease-lux) both;',
      '}',
      '#app .card:hover {',
      '  border-color: rgba(245, 196, 81, 0.38) !important;',
      '  box-shadow: 0 14px 38px rgba(0, 0, 0, 0.42), 0 0 0 1px rgba(34, 224, 138, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.1) !important;',
      '}',

      /* Maç kartları */
      '#app .m, #app .mcard {',
      '  background:',
      '    linear-gradient(148deg, rgba(21, 33, 27, 0.92) 0%, rgba(13, 21, 18, 0.96) 62%, rgba(10, 16, 13, 0.98) 100%) !important;',
      '  border: 1px solid rgba(148, 163, 184, 0.18) !important;',
      '  border-radius: 14px !important;',
      '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);',
      '  transition: transform 0.22s var(--ease-lux), border-color 0.22s var(--ease-lux), box-shadow 0.22s var(--ease-lux);',
      '}',
      '#app .m:hover, #app .mcard:hover {',
      '  border-color: rgba(245, 196, 81, 0.38) !important;',
      '  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.32), 0 0 18px rgba(34, 224, 138, 0.08);',
      '  transform: translateY(-2px);',
      '}',

      /* Butonlar — Altın birincil, Zümrüt onay, Yakut tehlike */
      'button.pri, #app button.pri {',
      '  background: linear-gradient(128deg, #fde68a 0%, #f5c451 36%, #eab308 72%, #d99b18 100%) !important;',
      '  background-size: 160% 160% !important;',
      '  color: #0b1220 !important;',
      '  border: 1px solid rgba(254, 249, 195, 0.65) !important;',
      '  font-weight: 900 !important;',
      '  box-shadow: 0 6px 20px rgba(245, 196, 81, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.45) !important;',
      '  transition: transform 0.18s var(--ease-lux), filter 0.18s ease, background-position 0.35s ease, box-shadow 0.2s ease;',
      '}',
      'button.pri:hover, #app button.pri:hover { filter: brightness(1.06); background-position: 100% 50%; box-shadow: 0 8px 24px rgba(245, 196, 81, 0.34); }',
      'button.pri:active, #app button.pri:active { transform: scale(0.97); }',
      'button.ok, #app button.ok {',
      '  background: linear-gradient(128deg, #6ee7b7 0%, #22e08a 42%, #10b981 100%) !important;',
      '  color: #042116 !important;',
      '  border: 1px solid rgba(167, 243, 208, 0.55) !important;',
      '  font-weight: 900 !important;',
      '  box-shadow: 0 6px 18px rgba(34, 224, 138, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.35) !important;',
      '}',
      'button.dng, #app button.dng {',
      '  background: linear-gradient(130deg, #fb7185 0%, #f43f5e 48%, #dc2626 100%) !important;',
      '  color: #fff !important;',
      '  border: 1px solid rgba(253, 164, 175, 0.48) !important;',
      '  font-weight: 800 !important;',
      '  box-shadow: 0 6px 18px rgba(244, 63, 94, 0.22) !important;',
      '}',

      /* Input / Select / Textarea — okunaklı ve düzenli */
      '#app input:not([type="checkbox"]):not([type="radio"]):not([type="color"]), #app select, #app textarea {',
      '  background: linear-gradient(180deg, rgba(10, 16, 13, 0.94), rgba(13, 21, 18, 0.92)) !important;',
      '  border: 1px solid rgba(148, 163, 184, 0.26) !important;',
      '  color: #f8fafc !important;',
      '  border-radius: 10px !important;',
      '  transition: border-color 0.2s var(--ease-lux), box-shadow 0.2s var(--ease-lux);',
      '}',
      '#app input:focus, #app select:focus, #app textarea:focus {',
      '  outline: none !important;',
      '  border-color: var(--krd-gold) !important;',
      '  box-shadow: 0 0 0 2px rgba(245, 196, 81, 0.2), 0 0 14px rgba(34, 224, 138, 0.1) !important;',
      '}',

      /* Sekmeler — yumuşak altın → zümrüt geçiş */
      '#app .tabs, #app nav.tabs { gap: 6px; flex-wrap: wrap; }',
      '#app .tabs button, #app .tab {',
      '  transition: background 0.22s var(--ease-lux), border-color 0.22s var(--ease-lux), color 0.22s ease, transform 0.18s var(--ease-lux);',
      '}',
      '#app .tabs button.on, #app .tab.on, #app button.tab.active {',
      '  background: linear-gradient(132deg, rgba(245, 196, 81, 0.24) 0%, rgba(45, 212, 191, 0.16) 60%, rgba(34, 224, 138, 0.16) 100%) !important;',
      '  border-color: var(--krd-gold) !important;',
      '  color: #fef3c7 !important;',
      '  font-weight: 900 !important;',
      '  box-shadow: 0 4px 16px rgba(245, 196, 81, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.12) !important;',
      '}',

      /* Puan Tablosu okunaklılığı & podyum geçişleri */
      '#app table th {',
      '  color: #fde68a !important;',
      '  font-weight: 800 !important;',
      '  letter-spacing: 0.04em;',
      '  background: linear-gradient(180deg, rgba(245, 196, 81, 0.08), rgba(18, 29, 24, 0.4)) !important;',
      '  border-bottom: 1px solid rgba(245, 196, 81, 0.3) !important;',
      '}',
      '#app .card.tw tbody tr {',
      '  transition: background 0.2s var(--ease-lux);',
      '}',
      '#app .card.tw tbody tr:nth-child(1) {',
      '  background: linear-gradient(90deg, rgba(245, 196, 81, 0.2) 0%, rgba(245, 196, 81, 0.07) 42%, rgba(34, 224, 138, 0.03) 100%) !important;',
      '  box-shadow: inset 3px 0 0 #f5c451 !important;',
      '}',
      '#app .card.tw tbody tr:nth-child(2) {',
      '  background: linear-gradient(90deg, rgba(34, 224, 138, 0.13) 0%, rgba(45, 212, 191, 0.04) 48%, transparent 100%) !important;',
      '  box-shadow: inset 3px 0 0 #22e08a !important;',
      '}',
      '#app .card.tw tbody tr:nth-child(3) {',
      '  background: linear-gradient(90deg, rgba(251, 146, 60, 0.13) 0%, rgba(245, 196, 81, 0.04) 48%, transparent 100%) !important;',
      '  box-shadow: inset 3px 0 0 #fb923c !important;',
      '}',
      '#app .card.tw tbody tr:nth-child(4) {',
      '  box-shadow: inset 3px 0 0 #38bdf8 !important;',
      '}',
      '#app .card.tw tbody tr:hover {',
      '  background: linear-gradient(90deg, rgba(245, 196, 81, 0.12), rgba(34, 224, 138, 0.06)) !important;',
      '}',
      '#app .card.tw td.pts {',
      '  color: #fde68a !important;',
      '  font-weight: 900 !important;',
      '}',

      /* Canlı Akış barı — 2 ayrı flex kutusu (çakışma sıfır) */
      '#krdLiveTickerBar {',
      '  position: relative !important;',
      '  display: flex !important;',
      '  flex-wrap: nowrap !important;',
      '  align-items: center !important;',
      '  gap: 0 !important;',
      '  overflow: hidden !important;',
      '  contain: layout style !important;',
      '  min-height: 40px !important;',
      '  max-height: 44px !important;',
      '  background: linear-gradient(90deg, rgba(10, 16, 13, 0.98), rgba(15, 27, 22, 0.96)) !important;',
      '  border: 1px solid rgba(245, 196, 81, 0.3) !important;',
      '  border-radius: 12px !important;',
      '  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.05) !important;',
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
      '  gap: 7px !important;',
      '  padding: 0 12px !important;',
      '  margin: 0 !important;',
      '  white-space: nowrap !important;',
      '  line-height: 1 !important;',
      '  font-weight: 900 !important;',
      '  color: #0b1220 !important;',
      '  background: linear-gradient(115deg, #fde68a 0%, #f5c451 55%, #eab308 100%) !important;',
      '  box-shadow: 4px 0 14px rgba(5, 11, 24, 0.9) !important;',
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
      '  padding: 0 10px !important;',
      '  background: rgba(10, 16, 13, 0.95) !important;',
      '}',
      '#krdLiveTickerBar .krd-ticker-track {',
      '  position: relative !important;',
      '  z-index: 1 !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  white-space: nowrap !important;',
      '  gap: 20px !important;',
      '  padding-left: 8px !important;',
      '  margin-left: 0 !important;',
      '}',
      '#krdLiveTickerBar .krd-tick-item, #krdLiveTickerBar .krd-tick-sep {',
      '  position: static !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '#krdLiveTickerBar .krd-pulse-dot, #krdLiveTickerBar .krd-dot-live {',
      '  position: static !important;',
      '  flex: 0 0 8px !important;',
      '  width: 8px !important;',
      '  height: 8px !important;',
      '  margin: 0 !important;',
      '  display: inline-block !important;',
      '}',

      /* Mobil & masaüstü puan tablosu: tam takım adı, kesilmeyen SON 5 */
      '#app .card.tw, #app .tbl-wrap, #app .table-wrap, #app .card:has(> table) {',
      '  overflow-x: auto !important;',
      '  -webkit-overflow-scrolling: touch !important;',
      '  scrollbar-width: thin;',
      '}',
      '#app .card.tw table {',
      '  width: 100% !important;',
      '  border-collapse: separate !important;',
      '  border-spacing: 0 !important;',
      '  table-layout: auto !important;',
      '}',
      '#app .card.tw th.n, #app .card.tw td.n {',
      '  min-width: 148px !important;',
      '  white-space: nowrap !important;',
      '}',
      '#app .card.tw td.n .tlink {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  gap: 7px !important;',
      '  max-width: 100% !important;',
      '}',
      '#app .card.tw .form {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  flex-wrap: nowrap !important;',
      '  gap: 3px !important;',
      '  justify-content: flex-end !important;',
      '}',
      '@media (max-width: 899px) {',
      '  #app .card.tw table { min-width: 404px !important; font-size: 11px !important; }',
      '  #app .card.tw th:nth-child(7), #app .card.tw td:nth-child(7),',
      '  #app .card.tw th:nth-child(8), #app .card.tw td:nth-child(8) { display: none !important; }',
      '  #app .card.tw th:nth-child(1), #app .card.tw td:nth-child(1) { width: 24px !important; min-width: 24px !important; padding: 6px 2px !important; text-align: center !important; }',
      '  #app .card.tw th:nth-child(2), #app .card.tw td:nth-child(2) { min-width: 118px !important; max-width: 155px !important; }',
      '  #app .card.tw th:nth-child(3), #app .card.tw td:nth-child(3),',
      '  #app .card.tw th:nth-child(4), #app .card.tw td:nth-child(4),',
      '  #app .card.tw th:nth-child(5), #app .card.tw td:nth-child(5),',
      '  #app .card.tw th:nth-child(6), #app .card.tw td:nth-child(6),',
      '  #app .card.tw th:nth-child(9), #app .card.tw td:nth-child(9),',
      '  #app .card.tw th:nth-child(10), #app .card.tw td:nth-child(10) { display: table-cell !important; width: 24px !important; min-width: 24px !important; padding: 6px 1px !important; text-align: center !important; }',
      '  #app .card.tw th:last-child, #app .card.tw td:last-child { min-width: 96px !important; padding: 6px 5px 6px 2px !important; text-align: right !important; }',
      '  #app .card.tw .fb { width: 17px !important; height: 17px !important; font-size: 9.5px !important; line-height: 17px !important; border-radius: 5px !important; }',
      '  #app .card.tw td, #app .card.tw th { padding: 7px 3px !important; }',
      '}',

      /* AI FAB & Alt Menü — mavi/mor yerine Altın/Zümrüt/Antrasit */
      '#krdAiFab {',
      '  background: linear-gradient(135deg, #16261f 0%, #0e1814 60%, #1c1709 100%) !important;',
      '  border: 1.5px solid rgba(245, 196, 81, 0.7) !important;',
      '  color: #fde68a !important;',
      '  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.48), 0 0 18px rgba(34, 224, 138, 0.22) !important;',
      '}',
      '#krdMobileBottomNav, #krdBottomNav, .krd-bottom-nav, nav.bnav {',
      '  background: linear-gradient(180deg, rgba(16, 25, 21, 0.97), rgba(9, 14, 12, 0.99)) !important;',
      '  border-top: 1px solid rgba(245, 196, 81, 0.28) !important;',
      '  box-shadow: 0 -8px 28px rgba(0, 0, 0, 0.42) !important;',
      '}',

      /* Pro Hub buton & kart uyumu */
      '#krdProHub .krdp-btn.pri {',
      '  background: linear-gradient(135deg, #fde68a 0%, #f5c451 55%, #d99b18 100%) !important;',
      '  color: #161103 !important;',
      '  border: 1px solid rgba(254, 240, 138, 0.6) !important;',
      '  box-shadow: 0 4px 14px rgba(245, 196, 81, 0.26) !important;',
      '}',
      '#krdProHub .krdp-stat .v {',
      '  white-space: normal !important;',
      '  overflow: visible !important;',
      '  text-overflow: clip !important;',
      '  line-height: 1.28 !important;',
      '  word-break: break-word !important;',
      '}',

      /* En üstteki şık Takım Oturum Çubuğu (Çıkış Yap butonu) */
      '#krdUserSessionPill {',
      '  position: static !important;',
      '  inset: auto !important;',
      '  transform: none !important;',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  gap: 10px !important;',
      '  width: calc(100% - 20px) !important;',
      '  max-width: 1036px !important;',
      '  margin: 8px auto 6px !important;',
      '  padding: 7px 9px 7px 14px !important;',
      '  background: linear-gradient(105deg, rgba(19, 31, 26, 0.96) 0%, rgba(13, 21, 18, 0.97) 60%, rgba(28, 22, 9, 0.92) 100%) !important;',
      '  border: 1px solid rgba(245, 196, 81, 0.34) !important;',
      '  border-radius: 14px !important;',
      '  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 248, 220, 0.08) !important;',
      '  box-sizing: border-box !important;',
      '}',
      '#krdUserSessionPill[style*="display: none"], #krdUserSessionPill[style*="display:none"] {',
      '  display: none !important;',
      '}',
      '#krdUserSessionPill #krdUserSessionLabel {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  gap: 7px !important;',
      '  min-width: 0 !important;',
      '  font-size: 13px !important;',
      '  font-weight: 800 !important;',
      '  color: #f7f5ee !important;',
      '  white-space: nowrap !important;',
      '  overflow: hidden !important;',
      '  text-overflow: ellipsis !important;',
      '}',
      '#krdUserSessionPill #krdUserLogoutBtn {',
      '  flex-shrink: 0 !important;',
      '  min-height: 32px !important;',
      '  padding: 5px 13px !important;',
      '  border-radius: 10px !important;',
      '  background: linear-gradient(135deg, rgba(244, 63, 94, 0.22), rgba(220, 38, 38, 0.16)) !important;',
      '  border: 1px solid rgba(251, 113, 133, 0.48) !important;',
      '  color: #ffe4e6 !important;',
      '  font-size: 12px !important;',
      '  font-weight: 800 !important;',
      '  letter-spacing: 0.02em;',
      '  cursor: pointer !important;',
      '  transition: transform 0.16s ease, background 0.18s ease, border-color 0.18s ease !important;',
      '}',
      '#krdUserSessionPill #krdUserLogoutBtn:hover {',
      '  background: linear-gradient(135deg, rgba(244, 63, 94, 0.36), rgba(220, 38, 38, 0.28)) !important;',
      '  border-color: rgba(253, 164, 175, 0.72) !important;',
      '}',
      '#krdUserSessionPill #krdUserLogoutBtn:active { transform: scale(0.96); }',

      /* Bildirim Komuta Merkezi (Üst Düzey Düzenli Tasarım) */
      '.krd-notif-hub {',
      '  display: grid; gap: 14px; padding: 16px !important; margin-bottom: 20px !important;',
      '  border: 1px solid rgba(245, 196, 81, 0.34) !important;',
      '  background: linear-gradient(165deg, rgba(19, 31, 26, 0.96), rgba(11, 17, 14, 0.98)) !important;',
      '  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.42) !important;',
      '}',
      '.krd-notif-grid {',
      '  display: grid; gap: 12px; grid-template-columns: 1fr;',
      '}',
      '@media (min-width: 720px) {',
      '  .krd-notif-grid { grid-template-columns: 1.25fr 0.95fr; align-items: start; }',
      '}',
      '.krd-notif-kpi {',
      '  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px;',
      '}',
      '.krd-notif-kpi-box {',
      '  padding: 10px 8px; border-radius: 12px; text-align: center;',
      '  background: rgba(11, 17, 14, 0.8); border: 1px solid rgba(245, 196, 81, 0.2);',
      '}',
      '.krd-notif-kpi-box.em { border-color: rgba(34, 224, 138, 0.35); background: rgba(6, 78, 59, 0.22); }',
      '.krd-notif-kpi-box.gd { border-color: rgba(245, 196, 81, 0.38); background: rgba(120, 53, 15, 0.2); }',
      '.krd-notif-tpls {',
      '  display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px;',
      '  scrollbar-width: thin;',
      '}',
      '.krd-notif-tpls button {',
      '  flex-shrink: 0; white-space: nowrap; padding: 6px 11px !important;',
      '  border-radius: 999px !important; font-size: 11.5px !important; font-weight: 700 !important;',
      '  background: rgba(23, 35, 29, 0.94) !important;',
      '  border: 1px solid rgba(245, 196, 81, 0.26) !important;',
      '  color: #f7f5ee !important;',
      '}',
      '.krd-notif-tpls button:hover {',
      '  border-color: var(--krd-gold) !important; color: #fef08a !important;',
      '}',
      '.krd-notif-preview {',
      '  padding: 12px; border-radius: 14px;',
      '  background: linear-gradient(145deg, rgba(23, 35, 29, 0.95), rgba(11, 17, 14, 0.98));',
      '  border: 1px solid rgba(245, 196, 81, 0.3);',
      '  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35);',
      '  display: grid; gap: 5px;',
      '}',

      /* Gol Kutlama Banner */
      '#' + BANNER_ID + ' {',
      '  position: fixed; top: 18px; left: 50%; transform: translateX(-50%);',
      '  z-index: 2147483600; min-width: min(340px, 92vw); max-width: 94vw;',
      '  padding: 13px 18px; border-radius: 16px;',
      '  background: linear-gradient(135deg, rgba(19, 31, 26, 0.98), rgba(11, 17, 14, 0.98));',
      '  border: 2px solid var(--krd-gold);',
      '  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.58), 0 0 28px rgba(245, 196, 81, 0.28);',
      '  color: #f7f5ee; text-align: center; pointer-events: none;',
      '  animation: krdGoalSlide 2.6s cubic-bezier(0.22, 1, 0.36, 1) forwards;',
      '}',
      '#' + BANNER_ID + ' .krd-gb-tag { font-size: 11px; font-weight: 900; letter-spacing: 0.14em; color: #f5c451; text-transform: uppercase; }',
      '#' + BANNER_ID + ' .krd-gb-score { font-size: 18px; font-weight: 900; margin-top: 2px; color: #ffffff; }',
      '#' + BANNER_ID + ' .krd-gb-sub { font-size: 12px; font-weight: 700; color: #22e08a; margin-top: 1px; }',
      '#' + CONFETTI_ID + ' { position: fixed; inset: 0; width: 100vw; height: 100vh; pointer-events: none; z-index: 2147483590; }',

      '@media (prefers-reduced-motion: reduce) {',
      '  #app .card, .card, #app .m, #app .mcard { animation: none !important; transition: none !important; }',
      '}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* Kullanıcı oturum çubuğunu sayfanın en üstüne al ve Çıkış Yap butonunu şıklaştır */
  function moveSessionPill() {
    var pill = document.getElementById('krdUserSessionPill');
    if (!pill) return;
    var btn = document.getElementById('krdUserLogoutBtn');
    if (btn && btn.textContent.trim() === 'Çıkış') {
      btn.textContent = '🚪 Çıkış Yap';
    }
    var anchor = document.getElementById('krdStudioHeader') || document.getElementById('krdLiveTickerBar') || document.getElementById('app');
    if (anchor && anchor.parentNode && pill.nextElementSibling !== anchor) {
      anchor.parentNode.insertBefore(pill, anchor);
    } else if (!anchor && pill.parentNode !== document.body) {
      document.body.insertBefore(pill, document.body.firstChild);
    }
  }

  /* ── Gol Kutlaması: Web Audio + Titreşim + Konfeti + Banner ── */
  function isFxEnabled() {
    try { return localStorage.getItem('krd_goal_fx') !== '0'; } catch (e) { return true; }
  }

  window.krdToggleGoalFx = function () {
    var next = !isFxEnabled();
    try { localStorage.setItem('krd_goal_fx', next ? '1' : '0'); } catch (e) {}
    if (typeof window.toast === 'function') {
      window.toast(next ? '🎉 Gol kutlaması (ses + titreşim) açıldı' : '🔇 Gol kutlaması kapatıldı');
    }
    return next;
  };

  function playGoalChime() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume().catch(function () {});
      var now = ctx.currentTime;
      var notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach(function (freq, i) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = i === 3 ? 'triangle' : 'sine';
        o.frequency.setValueAtTime(freq, now + i * 0.085);
        g.gain.setValueAtTime(0.001, now + i * 0.085);
        g.gain.exponentialRampToValueAtTime(0.14, now + i * 0.085 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.085 + 0.36);
        o.connect(g); g.connect(ctx.destination);
        o.start(now + i * 0.085);
        o.stop(now + i * 0.085 + 0.4);
      });
      setTimeout(function () { try { ctx.close(); } catch (e) {} }, 1200);
    } catch (e) {}
  }

  function launchConfetti(teamColor) {
    var old = document.getElementById(CONFETTI_ID);
    if (old) old.remove();
    var cv = document.createElement('canvas');
    cv.id = CONFETTI_ID;
    var W = window.innerWidth || 390;
    var H = window.innerHeight || 844;
    cv.width = W; cv.height = H;
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d');
    var palette = ['#f5c451', '#fde68a', '#22e08a', '#ffffff', teamColor || '#38bdf8'];
    var parts = [];
    for (var i = 0; i < 72; i++) {
      parts.push({
        x: W / 2 + (Math.random() - 0.5) * 140,
        y: H * 0.16,
        vx: (Math.random() - 0.5) * 11,
        vy: -Math.random() * 8 - 3,
        size: 5 + Math.random() * 6,
        color: palette[i % palette.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        life: 1
      });
    }
    var start = performance.now();
    function tick(now) {
      var elapsed = now - start;
      ctx.clearRect(0, 0, W, H);
      parts.forEach(function (p) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28;
        p.vx *= 0.99;
        p.rot += p.vrot;
        p.life = Math.max(0, 1 - elapsed / 2200);
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      });
      if (elapsed < 2250) requestAnimationFrame(tick);
      else cv.remove();
    }
    requestAnimationFrame(tick);
  }

  window.krdCelebrateGoal = function (homeName, awayName, hs, aws, teamColor, scorerLabel) {
    if (!isFxEnabled()) return;
    var oldB = document.getElementById(BANNER_ID);
    if (oldB) oldB.remove();
    var el = document.createElement('div');
    el.id = BANNER_ID;
    if (teamColor) el.style.borderColor = teamColor;
    el.innerHTML =
      '<div class="krd-gb-tag">⚽ GOL • KRD LİGİ</div>' +
      '<div class="krd-gb-score">' + String(homeName || 'Ev').replace(/[<>&]/g, '') + ' ' + hs + ' - ' + aws + ' ' + String(awayName || 'Dep').replace(/[<>&]/g, '') + '</div>' +
      '<div class="krd-gb-sub">' + String(scorerLabel || 'Canlı skor güncellendi!').replace(/[<>&]/g, '') + '</div>';
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.remove(); }, 2700);
    launchConfetti(teamColor);
    playGoalChime();
    try { if (navigator.vibrate) navigator.vibrate([80, 45, 130]); } catch (e) {}
  };

  /* Canlı skor değişimi izleyici (ilk yüklemede çalmaz, sonraki gollerde çalar) */
  var lastScores = null;
  function watchGoals() {
    if (!window.S || !Array.isArray(window.S.matches) || !Array.isArray(window.S.teams)) return;
    var next = {};
    var triggered = null;
    window.S.matches.forEach(function (m) {
      var k = String(m.id);
      var hs = Number(m.hs) || 0;
      var aws = Number(m.aws) || 0;
      next[k] = { hs: hs, aws: aws };
      if (lastScores && lastScores[k]) {
        var prev = lastScores[k];
        if (hs > prev.hs || aws > prev.aws) {
          var tmId = hs > prev.hs ? m.home_id : m.away_id;
          var h = window.S.teams.find(function (t) { return Number(t.id) === Number(m.home_id); });
          var a = window.S.teams.find(function (t) { return Number(t.id) === Number(m.away_id); });
          var sc = window.S.teams.find(function (t) { return Number(t.id) === Number(tmId); });
          triggered = {
            h: h ? h.name : 'Ev Sahibi',
            a: a ? a.name : 'Deplasman',
            hs: hs, aws: aws,
            color: sc && sc.color ? sc.color : '#f5c451',
            sub: (sc ? sc.name : 'Takım') + ' ağları havalandırdı!'
          };
        }
      }
    });
    lastScores = next;
    if (triggered) {
      window.krdCelebrateGoal(triggered.h, triggered.a, triggered.hs, triggered.aws, triggered.color, triggered.sub);
    }
  }

  injectStyles();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { injectStyles(); moveSessionPill(); }, { once: true });
  } else {
    moveSessionPill();
  }
  setInterval(watchGoals, 1500);
})();

/* __KRD_AUDIT_POLISH_V28__ */
(function () {
  if (document.getElementById('krdAuditPolishV28')) return;
  var s = document.createElement('style');
  s.id = 'krdAuditPolishV28';
  s.textContent = [
    /* CANLI AKIS: disari tasmasin, yazi cakismasin, skorlar parlak okunsun */
    '#krdLiveTickerBar {',
    '  width: calc(100% - 20px) !important;',
    '  max-width: 1036px !important;',
    '  height: 42px !important;',
    '  min-height: 42px !important;',
    '  max-height: 42px !important;',
    '  margin: 10px auto !important;',
    '  box-sizing: border-box !important;',
    '  display: flex !important;',
    '  flex-wrap: nowrap !important;',
    '  align-items: stretch !important;',
    '  overflow: hidden !important;',
    '  background: linear-gradient(90deg, #101814, #12211b 55%, #111815) !important;',
    '  border: 1px solid rgba(245, 196, 81, 0.36) !important;',
    '  border-radius: 13px !important;',
    '}',
    '#krdLiveTickerBar .krd-ticker-label {',
    '  position: relative !important;',
    '  z-index: 40 !important;',
    '  flex: 0 0 auto !important;',
    '  display: inline-flex !important;',
    '  align-items: center !important;',
    '  gap: 7px !important;',
    '  padding: 0 12px !important;',
    '  background: linear-gradient(112deg, #fde68a 0%, #f5c451 58%, #d99b18 100%) !important;',
    '  color: #161103 !important;',
    '  font-weight: 900 !important;',
    '  box-shadow: 6px 0 16px rgba(8, 12, 10, 0.92) !important;',
    '}',
    '#krdLiveTickerBar .krd-ticker-viewport {',
    '  position: relative !important;',
    '  z-index: 1 !important;',
    '  flex: 1 1 0% !important;',
    '  min-width: 0 !important;',
    '  width: 0 !important;',
    '  overflow: hidden !important;',
    '  contain: strict !important;',
    '  clip-path: inset(0) !important;',
    '  -webkit-clip-path: inset(0) !important;',
    '  display: flex !important;',
    '  align-items: center !important;',
    '  background: rgba(11, 17, 14, 0.96) !important;',
    '}',
    '#krdLiveTickerBar .krd-ticker-track, #krdLiveTickerBar .krd-tick-item {',
    '  color: #f7f5ee !important;',
    '  font-weight: 700 !important;',
    '  opacity: 1 !important;',
    '}',
    '#krdLiveTickerBar .krd-tick-item b { color: #fde68a !important; }',

    /* Kalan tum lacivert/mavi/cyan bilesenler -> Sicak Antrasit / Altin / Zumrut */
    '#krdProducerBar, .krd-producer-bar, #krdTopCreatorBar,',
    '#krdFcmBanner, .krd-fcm-bar, #krdPushStatusCard, .krd-push-card,',
    '#krdOfficialRulesCard, #krdStaticKuralarWrapper, #krdOddsPanel, #krdPodium,',
    '#krdProHub, #krdProHub .krdp-card, #krdProHub .krdp-stat, #krdProHub .krdp-mini,',
    '.krdp-modal, .krdp-modal-box, .krdp-dialog, .ov .modal, #krdArchiveModal .modal {',
    '  background: linear-gradient(158deg, #16231d 0%, #0e1612 72%) !important;',
    '  border-color: rgba(245, 196, 81, 0.3) !important;',
    '  color: #f7f5ee !important;',
    '}',
    '#krdProHub select, .krdp-modal select, .ov select {',
    '  background: #0d1411 !important;',
    '  border: 1px solid rgba(245, 196, 81, 0.34) !important;',
    '  color: #f7f5ee !important;',
    '}',
    '#krdScrollTopBtn, #krdBackToTop, #krdQuickRefreshBtn, .krd-yt-pill {',
    '  background: linear-gradient(145deg, #182620, #0f1814) !important;',
    '  border: 1px solid rgba(245, 196, 81, 0.42) !important;',
    '  color: #fde68a !important;',
    '}',

    /* Disiplin Kurulu: tek kart olunca sola sikismasin */
    '.disc-grid, #app .disc-grid {',
    '  display: grid !important;',
    '  grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)) !important;',
    '  gap: 12px !important;',
    '}',

    /* Mac tepki emojileri: tek yatay sira */
    '.krdp-react-row, .krd-react-bar {',
    '  display: flex !important;',
    '  flex-wrap: nowrap !important;',
    '  align-items: center !important;',
    '  gap: 5px !important;',
    '  overflow-x: auto !important;',
    '  justify-content: flex-start !important;',
    '}',

    /* Arsiv modali masaustunde genis acilsin, M/AG/YG/AV/P kesilmesin */
    '@media (min-width: 760px) {',
    '  .ov .modal, .ov > div { max-width: 820px !important; width: min(820px, 94vw) !important; }',
    '}',

    /* Kapatma ikonlari bozuk kutucuk (▯) olarak cikmasin */
    '.ov button, #krdClosePlayerModal, .krdp-close, [aria-label="Kapat"] {',
    '  font-family: system-ui, -apple-system, "Segoe UI", sans-serif !important;',
    '}'
  ].join('\n');
  document.head.appendChild(s);

  /* Escape tusuyla acik modallari kapat */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var pm = document.getElementById('krdPlayerModal');
    if (pm) { pm.remove(); return; }
    var closeBtn = document.querySelector('.ov .modal button[aria-label="Kapat"], .ov button.krdp-close, #krdProModal .krdp-close');
    if (closeBtn) { closeBtn.click(); return; }
    if (typeof window.archView !== 'undefined' && window.archView) {
      window.archView = null;
      if (typeof window.render === 'function') window.render();
    }
  });
})();

/* __KRD_FX_SEARCH_FIX__ */
(function () {
  var st = document.createElement('style');
  st.id = 'krdFxSearchFixV29';
  st.textContent = [
    'div:has(> #krdFxSearchInp), div:has(> div > #krdFxSearchInp) {',
    '  display: flex !important;',
    '  visibility: visible !important;',
    '  opacity: 1 !important;',
    '  height: auto !important;',
    '}',
    '#krdFxSearchInp {',
    '  display: block !important;',
    '  visibility: visible !important;',
    '  opacity: 1 !important;',
    '  background: rgba(11, 17, 14, 0.94) !important;',
    '  border: 1px solid rgba(245, 196, 81, 0.36) !important;',
    '  color: #f7f5ee !important;',
    '}'
  ].join('\n');
  document.head.appendChild(st);
})();
/* __KRD_FAST_FX_FILTER__ */
window.krdFilterFixtures = function (raw) {
  var q = String(raw || '').trim().toLocaleLowerCase('tr-TR');
  window.__krdFxQuery = String(raw || '');
  var grid = document.getElementById('krdFxGrid');
  var countEl = document.getElementById('krdFxCount');
  if (!grid || !window.S || !Array.isArray(window.S.matches)) return;
  var teams = Array.isArray(window.S.teams) ? window.S.teams : [];
  var tMap = {};
  teams.forEach(function (t) { tMap[Number(t.id)] = t; });
  var wkMatch = q.match(/^(?:h|hafta\s*)?(\d{1,3})$/);
  var played = window.S.matches.filter(function (m) { return m.played; }).sort(function (a, b) { return b.week - a.week || b.id - a.id; });
  var rem = window.S.matches.filter(function (m) { return !m.played; }).sort(function (a, b) { return a.week - b.week || a.id - b.id; });
  var all = rem.concat(played);
  var list = q ? all.filter(function (m) {
    if (wkMatch) return Number(m.week) === Number(wkMatch[1]);
    var hn = String((tMap[Number(m.home_id)] || {}).name || '').toLocaleLowerCase('tr-TR');
    var an = String((tMap[Number(m.away_id)] || {}).name || '').toLocaleLowerCase('tr-TR');
    var nt = String(m.note || '').toLocaleLowerCase('tr-TR');
    return hn.indexOf(q) !== -1 || an.indexOf(q) !== -1 || nt.indexOf(q) !== -1 || ('hafta ' + m.week).indexOf(q) !== -1;
  }) : all;
  if (typeof window.mcard === 'function') {
    grid.innerHTML = list.length
      ? list.map(function (m) { return window.mcard(m); }).join('')
      : '<div class="card empty">🔎 "' + String(raw || '').replace(/[<>&"]/g, '') + '" ile eşleşen maç bulunamadı.</div>';
  }
  if (countEl) {
    countEl.textContent = list.length + ' maç bulundu';
    countEl.style.display = q ? 'inline-flex' : 'none';
  }
};
