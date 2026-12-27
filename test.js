'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const krdSecurity = require('./lib/security');
const krdDrawStore = require('./lib/draw-store');

console.log('1/4 [Backend Modulleri] lib/security.js ve lib/draw-store.js test ediliyor...');
const ip = krdSecurity.getClientIp({ headers: { 'x-forwarded-for': '1.1.1.1, 88.230.12.45' } });
assert.strictEqual(ip, '88.230.12.45', 'Son guvenilir proxy IP dogru okunmali');

const r1 = krdSecurity.checkRateLimit('test-ip', 2, 10000);
const r2 = krdSecurity.checkRateLimit('test-ip', 2, 10000);
const r3 = krdSecurity.checkRateLimit('test-ip', 2, 10000);
assert.strictEqual(r1.allowed, true);
assert.strictEqual(r2.allowed, true);
assert.strictEqual(r3.allowed, false, 'Hiz sinirlayici 3. istekte engelleme yapmali');

const cleanDraw = JSON.parse(krdDrawStore.sanitizeLiveDrawState({
  active: true,
  title: 'Hafta 1 Kura',
  spinning: true,
  pairs: ['Takim A vs Takim B']
}));
assert.strictEqual(cleanDraw.active, true);
assert.strictEqual(cleanDraw.pairs.length, 1);

console.log('2/4 [Frontend Dosyalari] public/index.html, css ve js modulleri kontrol ediliyor...');
const html = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
assert.ok(html.includes('id="krdStaticKuralarWrapper"'), 'Kuralar & Canli Cekilis kutusu index.html icinde olmali');
assert.ok(html.includes('/css/draw.css'), 'draw.css baglantisi olmali');
assert.ok(html.includes('/css/layout-fix.css'), 'layout-fix.css baglantisi olmali');
assert.ok(html.includes('/js/draw.js'), 'draw.js modulu olmali');
assert.ok(/window\.krdArchiveOnlyNow\s*=\s*async function/.test(html), 'Şampiyonu arşivleme handlerı window üzerinde tanımlı olmalı');
assert.ok(/window\.krdFinishSeasonNow\s*=\s*async function/.test(html), 'Sezon bitirme handlerı window üzerinde tanımlı olmalı');
assert.ok(html.includes('new AbortController()') && html.includes('},30000)'), 'Şampiyon işlemleri 30 saniye zaman aşımına sahip olmalı');
assert.ok(html.includes('button.disabled=oldDisabled;button.textContent=oldText'), 'Şampiyon işlemi finally içinde buton durumunu geri yüklemeli');
assert.ok(html.includes("credentials:'same-origin'"), 'Yönetici POST istekleri oturum çerezlerini göndermeli');
assert.ok(html.includes('const actionApplied=()=>') && html.includes('await refreshState();') && html.includes('if(actionApplied())'), 'İstek hatasında arşiv/sezon durumu sunucudan yeniden doğrulanmalı');
assert.ok(html.includes('const refreshState=async()=>') && html.includes('await load({signal:controller.signal});render()'), 'Başarılı işlemde admin ve public state anında tazelenmeli');
assert.ok(html.includes("'/api/admin/archive-champion'"), 'Şampiyon arşivleme mevcut API uç noktasını kullanmalı');
assert.ok(html.includes("'/api/admin/season'"), 'Sezon bitirme mevcut API uç noktasını kullanmalı');
assert.ok(html.includes('window.S=S'), 'Yeni yüklenen lig state verisi window kapsamına aktarılmalı');
assert.ok(html.includes('id="krdChampionsMuseum"') && html.includes('krd-champions-museum-grid'), 'Şampiyonlar Müzesi görünür bir vitrin kapsayıcısına sahip olmalı');
assert.ok(html.includes('#app #krdChampionsMuseum {'), 'Şampiyonlar Müzesi görünürlüğü CSS tarafından zorlanmalı');
assert.ok(html.includes('body:has(#krdChampionsMuseum) #app'), 'Ana sayfada kaydırma sabitlemesi doğal anchoring kullanmalı');
assert.ok(html.includes("'krdChampionsMuseum'"), 'Hızlı menü Şampiyonlar Müzesi kapsayıcısına kaydırmalı');
assert.ok(!html.includes('function statsBar()'), 'Ana sayfa özet istatistik şablonu kaldırılmış olmalı');
assert.ok(!html.includes('function seasonAwardsSection()'), 'Ana sayfa sezon ödülleri şablonu kaldırılmış olmalı');
assert.ok(!html.includes('<h2>Son Maçlar</h2>'), 'Ana sayfa oynanan maç özeti kaldırılmış olmalı');
assert.ok(!html.includes('<h2>Sıradaki Maçlar</h2>'), 'Ana sayfa sıradaki maç özeti kaldırılmış olmalı');
assert.ok(html.includes('#app:not(:has(#admPanel, #adminPanel)) :is('), 'Gizleme CSS kuralı yönetici panelini kapsam dışında bırakmalı');
assert.ok(html.includes('#krdHomeRadarWrap') && html.includes('#krdLeagueHubDrawer'), 'Eski dinamik istatistik ve Lig Merkezi blokları CSS ile de gizlenmeli');
assert.ok(html.includes('overflow-anchor: auto !important'), 'Public sayfada dinamik güncellemeler sırasında scroll anchoring açık olmalı');
assert.ok(html.includes('setTimeout(() => requestAnimationFrame(restoreScroll), 180)'), 'Public render sonrası scroll sabitlenmesi gecikmeli uygulanmalı');
assert.ok(html.includes('restoreScroll();') && !html.includes('var pinActive = false;'), 'Scroll anında korunmalı; sohbet odağı kullanıcı kaydırmasını kilitlememeli');
assert.ok(html.includes('pendingPublicLiveRender=true') && html.includes('_prevY>80'), 'Kullanıcı sayfayı aşağı kaydırmışken canlı güncelleme DOMu değiştirmemeli');
assert.ok(html.includes('bar.dataset.krdStableMarkup !== nextMarkup'), 'Canlı skor kartı aynı içerikte DOM yenilememeli');

console.log('3/4 [Inline Script Dogrulama] Tum HTML ici JS bloklari derleniyor...');
const scriptRegex = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
let m, count = 0;
while ((m = scriptRegex.exec(html)) !== null) {
  count++;
  new Function(m[1]);
}
assert.ok(count > 0, 'En az bir inline script dogrulanmali');

console.log('4/4 [Harici JS Modulu] public/js/draw.js sozdizimi kontrol ediliyor...');
const drawJs = fs.readFileSync(path.join(__dirname, 'public', 'js', 'draw.js'), 'utf8');
new Function(drawJs);
const masterJs = fs.readFileSync(path.join(__dirname, 'public', 'krd-master.js'), 'utf8');
new Function(masterJs);
assert.ok(masterJs.includes('bar.dataset.krdStableMarkup !== nextMarkup'), 'Canlı akış şeridi aynı içerikte yeniden çizilmemeli');
assert.ok(masterJs.includes("if (el.id === 'krdChampionsMuseum')"), 'Şampiyonlar Müzesi sekme filtrelerinde gizlenmemeli');
assert.ok(!masterJs.includes('⚔️ Kafa Kafaya (H2H) Rekabet Analizi'), 'H2H rekabet kartı public dedicated panel içinde üretilmemeli');
assert.ok(masterJs.includes("tab === 'all' || tab === 'table' || tab === 'fixtures'"), 'H2H içeren public fikstür paneli oluşturulmamalı');
assert.ok(masterJs.includes(':has(.krd-h2h-grid) { display: none !important; }') && masterJs.includes('function hidePublicH2HCard()'), 'Public H2H kartı CSS ve render sonrası temizliğiyle gizlenmeli');
assert.ok(masterJs.includes("if (isAdm() || document.body.classList.contains('krd-admin-page')) return;"), 'H2H temizliği yönetici sayfasını kapsamamalı');
const layoutFixJs = fs.readFileSync(path.join(__dirname, 'public', 'js', 'home-layout-fix.js'), 'utf8');
new Function(layoutFixJs);

console.log('5/5 [Guvenlik & Sema Kontrolleri] server.js kurallari denetleniyor...');
const srvCode = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8');
const swCode = fs.readFileSync(path.join(__dirname, 'public', 'sw.js'), 'utf8');
assert.ok(swCode.includes('krd-cache-20261212-stable-v1'), 'Service worker cache sürümü güncellenmeli');
assert.ok(srvCode.includes("P === '/api/admin/archive-champion'") && srvCode.includes('INSERT INTO ${ARCHIVES}(season,champion,data,archived_at)'), 'Şampiyon arşivleme APIsi PostgreSQL arşiv tablosuna yazmalı');
assert.ok(srvCode.includes("Content-Type': 'application/json; charset=utf-8'") && srvCode.includes('res.end(JSON.stringify(obj))'), 'API yanıtları geçerli JSON olarak dönmeli');
const archiveRouteStart = srvCode.indexOf("if (M === 'POST' && P === '/api/admin/archive-champion')");
const seasonRouteStart = srvCode.indexOf("if (kind === 'season' && M === 'POST')", archiveRouteStart);
const archiveRouteCode = srvCode.slice(archiveRouteStart, seasonRouteStart);
assert.ok(archiveRouteStart >= 0 && seasonRouteStart > archiveRouteStart && !archiveRouteCode.includes('body(req)'), 'Şampiyon arşivleme route’u istek gövdesini ikinci kez okumamalı');
assert.ok(archiveRouteCode.includes('RETURNING id,season,champion,archived_at') && archiveRouteCode.includes('ok: true, archived:'), 'Şampiyon arşivleme hafif JSON onayı dönmeli');
assert.ok(srvCode.includes('ok: true, archived });'), 'Sezon bitirme arşiv kaydının hafif özetini dönmeli');
assert.ok(!/\bt\.get\s*\(/.test(srvCode), 'server.js icinde hatali t.get(...) kalmamali');
assert.ok(!/(?<![\w.])all\s*\(/.test(srvCode), 'server.js icinde tanimsiz all(...) veritabani yardimcisi cagrilmamali');
assert.ok(srvCode.includes('CREATE INDEX IF NOT EXISTS ${MATCHES}_week_id_idx ON ${MATCHES}(week,id)'), 'Lig maçları sıralama sorgusu için mevcut veritabanına hafta/id indeksi uygulanmalı');
assert.ok(srvCode.includes('SELECT id,name,short,color FROM ${TEAMS} ORDER BY name') && srvCode.includes('SELECT id,week,home_id,away_id,hs,aws,played,updated,note FROM ${MATCHES} ORDER BY week,id') && srvCode.includes('SELECT id,match_id,team_id,player,goals,assists FROM ${GOALS} ORDER BY id') && srvCode.includes('SELECT id,season,champion,data,archived_at FROM ${ARCHIVES} ORDER BY id DESC'), 'Lig endpointi tabloların yalnızca kullanılan kolonlarını seçmeli');
assert.ok(srvCode.includes('global.__pgPool') && srvCode.includes('max: 1') && srvCode.includes('idleTimeoutMillis: 10000') && srvCode.includes('connectionTimeoutMillis: 10000') && srvCode.includes('ssl: { rejectUnauthorized: false }'), 'PostgreSQL havuzu Vercel/Neon icin global onbellek ve sinirlarla kurulmalı');
assert.ok(srvCode.includes('let dbInitialized = false;') && srvCode.includes("console.error('Veritabanı başlatılamadı:', e.message); }"), 'Veritabani baslatma ayni instance icinde korunmali ve hata uygulamayi sonlandirmamali');
assert.ok(swCode.includes("url.pathname === '/admin-manifest.json'") && swCode.includes("req.headers.get('accept')") && swCode.includes("url.pathname.startsWith('/api/')"), 'Service worker manifest, API ve EventSource isteklerini onbellege almamali');
assert.ok(swCode.includes("return new Response('Offline'") && swCode.includes("status: 503"), 'Service worker ag ve onbellek hatasinda gecerli Response donmeli');
assert.ok(html.includes('setTimeout(()=>controller.abort(),10000)') && html.includes('Array.isArray(league.teams)') && html.includes('Array.isArray(league.matches)'), 'Ana veri yukleme zaman asimina ve gecersiz API verisine karsi korunmali');
assert.ok(html.includes('ME={...(ME||{}),admin:true') && html.includes('events.onerror=()=>{events.close();events=null;startPolling()}'), 'Giris sonrasi panel acilmali ve SSE hatasinda polling baslamali');
const vercelConfig = JSON.parse(fs.readFileSync(path.join(__dirname, 'vercel.json'), 'utf8'));
assert.ok(vercelConfig.rewrites[0].source === '/api/:path*' && vercelConfig.rewrites[0].destination.includes('__vercelOriginalPath=/api/:path*'), 'Vercel API istekleri ozgun yollarini server.js handlerina tasimali');
assert.ok(srvCode.includes("incomingUrl.searchParams.get('__vercelOriginalPath')") && srvCode.includes('vercelOriginalPath.startsWith(\'/api/\')'), 'Server Vercel rewrite sonrasi API yolunu geri yuklemeli');
assert.ok(srvCode.includes("if (u.pathname.startsWith('/api/'))") && srvCode.includes('send(res, status, { error:'), 'Eslesen API rotalari JSON donmeli; API hatalari JSON olarak yanitlanmali');
assert.ok(srvCode.includes('json_agg(name ORDER BY id ASC)') && srvCode.includes('access_store'), 'Sifre/giris paneli overview verisini tek SQL sorgusuyla almali');
const weeksCssStart = html.indexOf('<style id=\"krdWeeksFixFinalCss\">');
const weeksCssEnd = html.indexOf('</style>', weeksCssStart);
const weeksCss = html.slice(weeksCssStart, weeksCssEnd);
assert.ok(weeksCss.includes('display: grid !important') && weeksCss.includes('grid-template-columns: repeat(auto-fill, minmax(44px, 1fr))'), 'Hafta dugmeleri tum ekran genisliklerinde grid ile gorunur olmali');
assert.ok(weeksCss.includes('transform: none !important') && weeksCss.includes('margin: 0 !important') && weeksCss.includes('animation: none !important'), 'Hafta dugmelerinin secim durumlari konum kaydirmamali');
assert.ok(html.includes('let loadInFlight=null;') && html.includes('if(loadInFlight)return loadInFlight;') && html.includes('document.hidden||polling'), 'Ana veri yenilemesi ust uste binmemeli ve arka planda durmali');
assert.ok(html.includes('var adminAccessOverviewCache = null;') && html.includes('if (adminAccessOverviewCache && !refreshData)'), 'Sifre/giris alt sekmeleri ayni overview istegini tekrar kullanmali');
assert.ok(html.includes('accessStatusInFlight = false') && html.includes('}, 30000);'), 'Yavas panel polling donguleri seyreltilmeli ve cakismalar engellenmeli');
assert.ok(html.includes('e.stopImmediatePropagation();') && html.includes('box.dataset.krdNoSubmit'), 'Hafta tiklamasi tek render yapmali ve yonetici islemleri form submit etmemeli');
assert.ok(html.includes('var runAllTimer = null;') && html.includes('new MutationObserver(scheduleRunAll)'), 'DOM yeniden cizimleri debounce edilmeli');
assert.ok(html.includes("document.querySelector('#app .adm-tabs-grid, #app .tabs')") && html.includes('appRoot.__krdAccessTabObserver') && html.includes('scheduleAdminTabInjection'), 'Sifreler ve Girisler sekmesi admin DOM yeniden cizildiginde tekrar eklenmeli');
const adminPerms = ['cl','maintenance','access','ai','sampiyon'];
for (const perm of adminPerms) assert.ok(srvCode.includes("'" + perm + "'") && html.includes("['" + perm + "'"), 'Yetki katalugu frontend/backend icinde ' + perm + ' icermeli');
assert.ok(html.includes('ADMIN_PERMISSION_OPTIONS') && html.includes("renderAdminPermissionChecks('new-adm-perm'") && html.includes("renderAdminPermissionChecks('sub-perm-check'"), 'Yeni ve mevcut yoneticiler ayni hizali yetki katalogunu kullanmali');
assert.ok(html.includes('password:p,perms') && html.includes('async function saveSubAdminPerms') && html.includes("'/api/admin/users/perms'"), 'Yonetici ekleme ve yetki duzenleme secimleri backend kaydina iletilmeli');
assert.ok(html.includes("allowedSet.has(k)") && !html.includes("k === 'cl' || allowedSet.has(k)"), 'Alt yonetici CL menusunu yalnizca cl yetkisi varsa gormeli');
assert.ok(srvCode.includes("P.startsWith('/api/admin/access/')) await requireAdminPermission(req, 'access')") && srvCode.includes("P.startsWith('/api/admin/krd-ai-')) await requireAdminPermission(req, 'ai')"), 'Access ve KRD AI API rotalari backend izinleriyle korunmali');
assert.ok(srvCode.includes("P.startsWith('/api/admin/krd-cl') ? 'cl'") && srvCode.includes("? 'maintenance' :") && srvCode.includes("? 'sampiyon' :"), 'Champions League, bakim ve sezon API islemleri izin denetimine bagli olmali');
assert.ok(srvCode.includes('json_object_agg(k,v)') && html.includes('adminUsersDataRequest') && html.includes('adminSubCountRequest'), 'Admin verileri az sorgu ve paylasilan in-flight isteklerle yuklenmeli');
assert.ok(html.includes('observeAppMutations') && html.includes('appObserver.observe(appRoot') && !html.includes('setInterval(runAll, 600)'), 'Admin DOM taramalari tum belgeyi periyodik taramamali');
const aiTabStart = html.indexOf('let krdAiTabActive');
const aiTabEnd = html.indexOf('/* KRD_AI_LOCKED_END */', aiTabStart);
const aiTabCode = html.slice(aiTabStart, aiTabEnd);
assert.ok(aiTabCode.includes('new MutationObserver(scheduleSeparateAiTabSync)') && !aiTabCode.includes('setInterval'), 'KRD AI admin sekmesi periyodik tam menu taramasi yerine degisiklik gozlemeli');
assert.ok(!/INSERT INTO archives[^;]*runner_up/i.test(srvCode), 'ARCHIVES INSERT sorgusunda var olmayan runner_up sutunu olmamali');
assert.ok(srvCode.includes('ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v'), 'Ticker guncellemesi mevcut metni atomik olarak degistirmeli');
const masterCode = fs.readFileSync(path.join(__dirname, 'public', 'krd-master.js'), 'utf8');
assert.ok(masterCode.includes('var recentMarker = /') && masterCode.includes('recentMatchesText = played.map'), 'Son maclar bolumu her guncellemede ayiklanip yeniden uretilmeli');
assert.ok(masterCode.includes('let maintenancePollInFlight = false;') && masterCode.includes('let pollInFlight = false;') && masterCode.includes('setInterval(pollOnce, 20000)'), 'Canli veri polling donguleri cakismamali ve gizli sekmede durmali');

console.log('\n✅ TUM TESTLER BASARIYLA GECTI (' + count + ' inline script + backend/frontend modulleri saglam)!');


// /* KRD_AI_PROTECTION_LOCK */
(function verifyKrdAiProtection() {
  const fsCheck = require('fs');
  const sCode = fsCheck.readFileSync('server.js', 'utf8');
  const hCode = fsCheck.readFileSync('public/index.html', 'utf8');

  const requiredServerTokens = [
    '/api/krd-ai',
    '/api/admin/krd-ai-control',
    '/api/admin/krd-ai-bulletin',
    'gemini-3.5-flash-lite',
    'global.__krdAiConfig'
  ];
  for (const tok of requiredServerTokens) {
    if (!sCode.includes(tok)) {
      throw new Error('KRD AI KORUMA KILIDI: server.js icinde "' + tok + '" eksik! Degisiklik durduruldu.');
    }
  }
  if (sCode.includes('gemini-2.0-flash') || sCode.includes('gemini-2.5-flash-lite')) {
    throw new Error('KRD AI KORUMA KILIDI: server.js icinde kapatilmis eski Gemini modeli tespit edildi!');
  }

  const requiredHtmlTokens = [
    'krdAiFab',
    'krdAiDrawer',
    'krdAiSeparateTabBtn',
    'krdLoadAdminAiControl',
    'generateAdminAiBulletin'
  ];
  for (const tok of requiredHtmlTokens) {
    if (!hCode.includes(tok)) {
      throw new Error('KRD AI KORUMA KILIDI: public/index.html icinde "' + tok + '" eksik! Degisiklik durduruldu.');
    }
  }
  console.log('OK: KRD AI Koruma Kilidi dogrulandi (server.js + public/index.html).');
})();
