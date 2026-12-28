
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let krdLeagueLoaded=false;try{const _c=JSON.parse(localStorage.getItem('krd_league_cache_v1')||'null');if(_c&&Array.isArray(_c.teams)&&Array.isArray(_c.matches)){window.S={settings:_c.settings||{},teams:_c.teams,matches:_c.matches,table:Array.isArray(_c.table)?_c.table:[],goals:Array.isArray(_c.goals)?_c.goals:[],archives:Array.isArray(_c.archives)?_c.archives:[]};krdLeagueLoaded=window.S.teams.length>0||window.S.table.length>0;}}catch(_){}
window.S=window.S||{settings:{},teams:[],matches:[],table:[],goals:[],archives:[]};let S=window.S,ME={},tab='m',wk=0,htab='ozet',selTeam=null,story=null,goalMatch=null,archView=null,bump=null,lastPublicRenderMarkup=null;
let sfxOn=localStorage.getItem('kl_sfx')!=='0';

function playSfx(type){
 if(!sfxOn)return;
 try{
  const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
  const ctx=new Ctx(),now=ctx.currentTime;
  if(type==='goal'){
   [523.25,659.25,783.99,1046.5].forEach((freq,i)=>{
    const o=ctx.createOscillator(),g=ctx.createGain();
    o.type='triangle';o.frequency.setValueAtTime(freq,now+i*.08);
    g.gain.setValueAtTime(.18,now+i*.08);g.gain.exponentialRampToValueAtTime(.001,now+i*.08+.35);
    o.connect(g);g.connect(ctx.destination);o.start(now+i*.08);o.stop(now+i*.08+.36);
   });
  }else if(type==='whistle'){
   [0,.22].forEach((d,i)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),len=i?.42:.14;
    o.type='sine';o.frequency.setValueAtTime(2850,now+d);o.frequency.linearRampToValueAtTime(2650,now+d+len);
    g.gain.setValueAtTime(.14,now+d);g.gain.exponentialRampToValueAtTime(.001,now+d+len);
    o.connect(g);g.connect(ctx.destination);o.start(now+d);o.stop(now+d+len+.02);
   });
  }
 }catch{}
}
function toggleSfx(){sfxOn=!sfxOn;localStorage.setItem('kl_sfx',sfxOn?'1':'0');toast(sfxOn?'Ses efektleri açıldı':'Ses efektleri kapatıldı');render()}

window.api = async function api(m,u,b,options){const init={method:m,headers:{'Content-Type':'application/json','X-KL':'1'},body:b?JSON.stringify(b):undefined,credentials:'same-origin',cache:String(m||'GET').toUpperCase()==='GET'?'no-store':'default'};if(options&&options.signal)init.signal=options.signal;const r=await fetch(u,init);const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Hata');return d}
function toast(t,err){const e=$('#toast');e.textContent=t;e.className='show'+(err?' err':'');clearTimeout(toast.t);toast.t=setTimeout(()=>e.className='',2600)}
async function act(f,ok){try{await f();if(ok)toast(ok);await load();render()}catch(e){toast(e.message,1)}}
function clearWakeBanner(){document.getElementById('krdWakeBanner')?.remove()}
let loadInFlight=null;
function load(options){
 if(loadInFlight)return loadInFlight;
 const request=(async()=>{
 const externalSignal=options&&options.signal;
 const maxAttempts=externalSignal?1:2;
 let lastErr=null;
 let wakeTimer=null;
 if(!krdLeagueLoaded){
  wakeTimer=setTimeout(()=>{
   if(!document.getElementById('krdWakeBanner')){
    const b=document.createElement('div');
    b.id='krdWakeBanner';
    b.style.cssText='position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:9999;background:rgba(15,23,42,.96);color:#fde047;border:1px solid rgba(250,204,21,.45);padding:9px 16px;border-radius:999px;font-size:12.5px;font-weight:700;box-shadow:0 8px 28px rgba(0,0,0,.45);white-space:nowrap;';
    b.textContent='⏳ Sunucu uyanıyor, veriler yükleniyor...';
    document.body.appendChild(b);
   }
  },3500);
 }
 try{
  for(let attempt=0;attempt<maxAttempts;attempt++){
   const controller=new AbortController();
   let timedOut=false;
   const timeout=setTimeout(()=>{timedOut=true;controller.abort();},30000);
   const abort=()=>controller.abort();
   if(externalSignal){if(externalSignal.aborted)abort();else externalSignal.addEventListener('abort',abort,{once:true})}
   try{
    const [league,me]=await Promise.all([api('GET','/api/league',undefined,{signal:controller.signal}),api('GET','/api/me',undefined,{signal:controller.signal})]);
    if(!league||typeof league!=='object'||!Array.isArray(league.teams)||!Array.isArray(league.matches)||!me||typeof me!=='object'||typeof me.admin!=='boolean')throw new Error('Sunucudan geçersiz lig veya oturum verisi alındı');
    S={...league,settings:league.settings&&typeof league.settings==='object'?league.settings:{},teams:league.teams||[],matches:league.matches||[],table:Array.isArray(league.table)?league.table:[],goals:Array.isArray(league.goals)?league.goals:[],archives:Array.isArray(league.archives)?league.archives:[]};
    ME=me;window.S=S;krdLeagueLoaded=true;try{localStorage.setItem('krd_league_cache_v1',JSON.stringify(S))}catch(_){}
    if(S.settings?.name)document.title=`${S.settings.name} — ${S.settings.season||''}`;
    return;
   }catch(error){
    const isAbort=timedOut||(error&&(error.name==='AbortError'||/abort/i.test(String(error.message||''))));
    lastErr=isAbort?new Error('Sunucu uyanırken zaman aşımına uğradı. Lütfen tekrar dene.'):error;
    if(externalSignal&&externalSignal.aborted)throw lastErr;
    if(attempt===maxAttempts-1)throw lastErr;
    await new Promise(r=>setTimeout(r,800));
   }finally{
    clearTimeout(timeout);
    if(externalSignal)externalSignal.removeEventListener('abort',abort);
   }
  }
  throw lastErr||new Error('Sunucuya ulaşılamadı');
 }finally{
  clearTimeout(wakeTimer);
  clearWakeBanner();
 }
 })();
 loadInFlight=request;
 return request.finally(()=>{if(loadInFlight===request)loadInFlight=null});
}
function liveRenderSignature(){return JSON.stringify([S,ME])}
const T=id=>S.teams.find(t=>t.id===id)||{name:'?',color:'#888'};
function krdTrophyIcon(){try{const c=getPlayoffCfg();return (c&&c.trophy_icon)?String(c.trophy_icon):'🏆';}catch{return '🏆';}}
function champStars(name){
  const n=String(name||'').trim().toLowerCase();
  if(!n)return '';
  const cnt=(S.archives||[]).filter(a=>String(a.champion||'').replace(/^🌟\s*/,'').trim().toLowerCase()===n).length;
  return cnt>0?'<span class="krd-champ-stars-top" title="'+cnt+' Kez Lig Şampiyonu" style="display:block;font-size:8.5px;line-height:1;letter-spacing:1px;color:#facc15;margin-bottom:1px;white-space:nowrap;">'+'★'.repeat(Math.min(cnt,5))+'</span>':'';
}
function krdBadgeInner(t,sz){const av=t&&window.KRD_TEAM_AVATARS&&window.KRD_TEAM_AVATARS[String(t.id)];if(av&&av.img){return `<img src="${esc(av.img)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block">`}if(av&&av.emoji){return `<span style="font-size:${sz?Math.max(13,Math.round(sz*.62)):'14'}px;line-height:1">${esc(av.emoji)}</span>`}return esc(t.short||t.name.slice(0,3).toUpperCase())}
const badge=(t,sz)=>`<span class="b" style="--c:${esc(t.color)};overflow:hidden;${sz?`min-width:${sz}px;width:${sz}px;height:${sz}px;font-size:${Math.max(9,Math.round(sz*.34))}px;margin-right:6px`:''}">${krdBadgeInner(t,sz)}</span>`;
const badgePure=(t,sz)=>`<span class="b" style="--c:${esc(t.color)};overflow:hidden;min-width:${sz}px;width:${sz}px;height:${sz}px;font-size:${Math.max(9,Math.round(sz*.34))}px;margin:0">${krdBadgeInner(t,sz)}</span>`;

function scorerBoard(){
 const playedIds=new Set(S.matches.filter(m=>m.played).map(m=>m.id));
 const map={};
 for(const g of (S.goals||[])){
  if(!playedIds.has(g.match_id))continue;
  const k=g.player.toLowerCase()+'|'+g.team_id;
  if(!map[k])map[k]={player:g.player,team_id:g.team_id,goals:0,assists:0};
  map[k].goals+=g.goals;map[k].assists+=g.assists;
 }
 return Object.values(map).sort((a,b)=>b.goals-a.goals||b.assists-a.assists||a.player.localeCompare(b.player,'tr'));
}

function liveStandings(){
 const liveMs=S.matches.filter(m=>!m.played&&(m.hs>0||m.aws>0));
 if(!liveMs.length)return {rows:S.table.map(t=>({...t,diff:0})),hasLive:false};
 const s=S.settings,W=+s.win,D=+s.draw,L=+s.loss,baseRank={};
 S.table.forEach((t,i)=>baseRank[t.id]=i);
 const M={};
 S.table.forEach(t=>M[t.id]={...t});
 for(const m of liveMs){
  const h=M[m.home_id],a=M[m.away_id];if(!h||!a)continue;
  h.p++;a.p++;h.gf+=m.hs;h.ga+=m.aws;a.gf+=m.aws;a.ga+=m.hs;
  if(m.hs>m.aws){h.w++;a.l++;h.pts+=W;a.pts+=L}else if(m.hs<m.aws){a.w++;h.l++;a.pts+=W;h.pts+=L}else{h.d++;a.d++;h.pts+=D;a.pts+=D}
 }
 const sorted=Object.values(M).map(t=>({...t,gd:t.gf-t.ga})).sort((a,b)=>b.pts-a.pts||b.gd-a.gd||b.gf-a.gf||a.name.localeCompare(b.name,'tr'));
 return {rows:sorted.map((t,i)=>({...t,diff:(baseRank[t.id]??i)-i})),hasLive:true};
}

function formOf(id){
 const isForfeitOrRemoved=m=>/h[üu]kmen|forfeit|walkover|ayr[ıi]l|diskalifiye|[çc]ekil|ihra[çc]/i.test(String((m&&m.note)||''));
 return S.matches.filter(m=>m.played&&!isForfeitOrRemoved(m)&&(m.home_id===id||m.away_id===id))
  .sort((a,b)=>(a.updated||'').localeCompare(b.updated||'')||a.week-b.week||a.id-b.id)
  .slice(-5).map(m=>{const h=m.home_id===id,g1=h?m.hs:m.aws,g2=h?m.aws:m.hs;return g1>g2?'G':g1<g2?'M':'B'});
}

function remainingData(){
 const unplayed=S.matches.filter(m=>!m.played);
 return S.teams.map(t=>{
  const rem=unplayed.filter(m=>m.home_id===t.id||m.away_id===t.id).sort((a,b)=>a.week-b.week||a.id-b.id);
  const items=rem.map(m=>{
   const isHome=m.home_id===t.id;
   const opp=T(isHome?m.away_id:m.home_id);
   return {week:m.week,opp,isHome};
  });
  return {team:t,rem,items};
 });
}

function remainingSection(){
 if(!S.teams.length||!S.matches.length)return '';
 const unplayed=S.matches.filter(m=>!m.played);
 if(!unplayed.length)return `<div class="sh"><h2>📅 Herkesin Kalan Maçı</h2></div><div class="card empty">Tüm maçlar tamamlandı!</div>`;
 const list=remainingData();
 const cards=list.map(x=>{
  const pills=x.items.map(it=>`<span class="rem-pill"><b>H${it.week}</b> ${esc(it.opp.name)} <span class="mut">(${it.isHome?'E':'D'})</span></span>`).join('');
  return `<div class="rem-card">
   <div class="rem-top">
    <span class="tlink" onclick="event.stopPropagation();if(window.openKrdTeamProfile){window.openKrdTeamProfile(${x.team.id});}else{selTeam=${x.team.id};render();}">${badgePure(x.team,30)}<span style="margin-left:7px">${esc(x.team.name)}</span></span>
    <span class="tag">${x.rem.length} maç kaldı</span>
   </div>
   <div class="rem-list">${pills||'<span class="mut">Kalan maçı yok</span>'}</div>
  </div>`;
 }).join('');
 return `<div class="sh"><h2>📅 Herkesin Kalan Maçı</h2><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="mut">E: Ev · D: Deplasman</span><button class="sm" onclick="story={type:'remaining'};render()">📱 Kalan Maç Kartı</button></div></div><div class="card"><div class="rem-grid">${cards}</div></div>`;
}
function getPenalties(){
 try{const a=JSON.parse(S.settings.penalties||'[]');return Array.isArray(a)?a:[]}catch{return []}
}

function krdFedCatMeta(x){
 const pts=Number(x.pts)||0;
 const c=(x.cat||'').toLowerCase();
 if(c==='hukmen')return {k:'hukmen',lbl:'Hükmen',ico:'🏳️',col:'#fb7185',cls:'neg'};
 if(c==='tekrar')return {k:'tekrar',lbl:'Tekrar',ico:'🔄',col:'#38bdf8',cls:'warn'};
 if(c==='uyari')return {k:'uyari',lbl:'Uyarı',ico:'🟨',col:'#fbbf24',cls:'warn'};
 if(c==='odul')return {k:'odul',lbl:'Ödül',ico:'🏅',col:'#4ade80',cls:'pos'};
 if(pts<0)return {k:'ceza',lbl:'Ceza',ico:'⚖️',col:'#f87171',cls:'neg'};
 if(pts>0)return {k:'odul',lbl:'Ödül',ico:'🏅',col:'#4ade80',cls:'pos'};
 return {k:'uyari',lbl:'Uyarı / Karar',ico:'🟨',col:'#fbbf24',cls:'warn'};
}

function disciplineSection(){
 const list=getPenalties();
 if(!list.length)return '';
 const negCnt=list.filter(x=>Number(x.pts)<0).length;
 const warnCnt=list.filter(x=>Number(x.pts)===0).length;
 const posCnt=list.filter(x=>Number(x.pts)>0).length;
 const cards=list.slice().reverse().map((x,idx)=>{
  const tm=T(x.team_id)||{id:x.team_id||0,name:x.team||('Takım #'+(x.team_id||'?')),short:'?',color:'#64748b'};
  const pts=Number(x.pts)||0;
  const meta=krdFedCatMeta(x);
  const badgeTxt=pts<0?`${pts} Puan`:pts>0?`+${pts} Puan`:meta.lbl;
  const decNo=x.decNo||(`KRD-${String(list.length-idx).padStart(2,'0')}`);
  return `<div class="disc-card ${meta.cls}">
   <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
    <span class="tlink" onclick="event.stopPropagation();if(window.openKrdTeamProfile){window.openKrdTeamProfile(${tm.id});}else{selTeam=${tm.id};render();}">${badgePure(tm,26)}<span style="margin-left:6px">${esc(tm.name)}</span></span>
    <span style="font-weight:900;font-size:12.5px;color:${meta.col};white-space:nowrap">${meta.ico} ${badgeTxt}</span>
   </div>
   <div style="font-size:13px;font-weight:700">${esc(x.reason)}</div>
   ${x.sanction?`<div style="font-size:11px;color:#ffd23f">⚠️ Ek Yaptırım: ${esc(x.sanction)}</div>`:''}
   <div style="display:flex;justify-content:space-between;gap:8px;font-size:10.5px" class="mut"><span>#${esc(decNo)} · ${meta.lbl}${x.week?` · H${esc(x.week)}`:''}</span><span>${esc(x.date||'')}</span></div>
  </div>`;
 }).join('');
 return `<div class="sh"><h2>🏛️ KRD Federasyonu • Disiplin Kurulu</h2><span class="mut">${list.length} karar (${negCnt} ceza · ${warnCnt} uyarı/tekrar · ${posCnt} ödül)</span></div><div class="card"><div class="disc-grid">${cards}</div></div>`;
}

async function addPenalty(e){
 e.preventDefault();
 const f=e.target;
 const team_id=+f.team_id.value;
 const pts=Number(f.pts.value)||0;
 const reason=f.reason.value.trim();
 const sanction=f.sanction.value.trim();
 const cat=(f.cat&&f.cat.value)||'';
 const week=(f.week&&f.week.value.trim())||'';
 if(!team_id||!reason)return false;
 const list=getPenalties();
 const now=new Date().toLocaleDateString('tr-TR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
 const decNo=`KRD-S4-${String(list.length+1).padStart(2,'0')}`;
 list.push({id:Date.now(),decNo,team_id,pts,cat,week,reason,sanction,date:now});
 await act(()=>api('PUT','/api/admin/settings',{penalties:JSON.stringify(list)}),pts<0?'Federasyon ceza kararı işlendi':pts>0?'Federasyon ödül kararı eklendi':'Federasyon kararı yayınlandı');
 return false;
}

async function delPenalty(id){
 if(!confirm('Bu federasyon kararını silip puan etkisini geri almak istiyor musun?'))return;
 const list=getPenalties().filter(x=>x.id!==id);
 await act(()=>api('PUT','/api/admin/settings',{penalties:JSON.stringify(list)}),'Karar silindi ve puan güncellendi');
}

const KRD_FED_PRESETS={
 hukmen3:[-3,'Hükmen 3-0 Mağlubiyet (Mazeretsiz Maça Çıkmama)','3-0 Hükmen Tescil','hukmen'],
 kacma:[-3,'Maçtan Kaçma / Sebepsiz Çıkış','3-0 Hükmen Tescil','hukmen'],
 gecgelme3:[-3,'İkinci Kez Maça Çıkmama / Tekrarlayan Gecikme','3-0 Hükmen + Son Uyarı','hukmen'],
 ss_yok:[-1,'Maç Sonu Skor / Ekran Görüntüsü Göndermeme','24 Saat İçinde İbraz Şartı','ceza'],
 hatali_skor:[-2,'Hatalı / Yanıltıcı Skor Bildirimi','Resmi Sicil Kaydı','ceza'],
 gecikme:[-1,'Maç Saatine Uymama (15+ Dk Gecikme)','Resmi Sicil Kaydı','ceza'],
 mactekrar:[0,'Maç Tekrarı Kararı (Bağlantı / Teknik Sorun)','Kalan Dakikadan Oynanır','tekrar'],
 kufur:[-5,'Küfür / Hakaret / Alay Etme','Son Uyarı - Tekrarında İhraç','ceza'],
 agir_hakaret:[-6,'Aileye / Kişiliğe Ağır Hakaret','1 Hafta Uzaklaştırma + Gözetim','ceza'],
 tiktok_kiskirtma:[-2,'TikTok / Sohbet Üzerinden Kışkırtma ve Polemik','Resmi Uyarı','ceza'],
 itiraz:[-1,'Federasyon / Yönetim Kararına Uygunsuz İtiraz','Sicil Notu İşlendi','ceza'],
 kirmizi:[-2,'Kırmızı Kart / Kasıtlı Ağır Faul','1 Hafta Gözetim','ceza'],
 cift_sari:[-1,'Çift Sarı Kart / Tekrarlanan Uyarı Birikimi','Son Uyarı','ceza'],
 sportmen:[-2,'Sportmenlik Dışı Davranış / Aşırı Vakit Geçirme','Resmi Uyarı','ceza'],
 uyari:[0,'Resmi Uyarı / Sarı Kart','Tekrarında -2 Puan','uyari'],
 hile3:[-3,'Hile / Kural İhlali','İnceleme Sonucu Karar','ceza'],
 hile6:[-6,'Ağır Hile / Şike / Danışıklı Maç Girişimi','1 Sezon Turnuva Gözetimi','ceza'],
 kol_ihlal:[-6,'Gamepad / Kol Kullanımı (Sadece Telefon Kuralı İhlali)','Maç 3-0 Hükmen + Son Uyarı','hukmen'],
 hesap_paylas:[-5,'Hesap Paylaşımı / Maça Başkasını Çıkarma','Maç Geçersiz Sayıldı','ceza'],
 lag_hile:[-4,'Kasıtlı Bağlantı Kesme / Lag Manipülasyonu','Tekrarında İhraç','ceza'],
 kadro_ihlal:[-2,'Kural Dışı Kadro / Yasaklı Oyuncu Kullanımı','Maç İncelemeye Alındı','ceza'],
 ihrac:[-6,'Ligden İhraç Kararı','Kalan Maçlar 3-0 Hükmen','hukmen'],
 gozetim:[0,'Denetimli Gözetim Kararı','Bir Sonraki İhlalde -3 Puan','uyari'],
 fairplay:[2,'Fair-Play & Örnek Davranış Ödülü','Federasyon Takdir Belgesi','odul'],
 centilmen:[1,'Haftanın Centilmen Takımı Ödülü','Pozitif Sicil Kaydı','odul'],
 bonus:[3,'Özel Turnuva / Üstün Performans Bonusu','Resmi Tebrik','odul']
};

function applyPreset(sel){
 const f=sel.form;
 const v=KRD_FED_PRESETS[sel.value];
 if(v){
  f.pts.value=v[0];
  f.reason.value=v[1];
  f.sanction.value=v[2];
  if(f.cat&&v[3])f.cat.value=v[3];
 }
}

window.krdFedFilter='all';
window.krdFedSearch='';
window.krdFedQuick=function(key){
 const f=document.getElementById('krdFedForm');
 if(!f)return;
 const v=KRD_FED_PRESETS[key];
 if(!v)return;
 f.pts.value=v[0];
 f.reason.value=v[1];
 f.sanction.value=v[2];
 if(f.cat&&v[3])f.cat.value=v[3];
 const sel=f.querySelector('select[onchange*="applyPreset"]');
 if(sel)sel.value=key;
 f.scrollIntoView({behavior:'smooth',block:'center'});
 if(window.toast)toast('Şablon forma dolduruldu, takım seçip yayınla.');
};
window.krdFedSaveAnnounce=async function(e){
 e.preventDefault();
 const inp=e.target.announce;
 const txt=(inp&&inp.value||'').trim();
 await act(()=>api('PUT','/api/admin/settings',{announce:txt}),txt?'Federasyon duyurusu yayınlandı':'Duyuru temizlendi');
 return false;
};

function copyTable(){
 const rows=liveStandings().rows;
 const lines=[`🏆 ${S.settings.name} — Puan Durumu (${S.matches.filter(m=>m.played).length} Maç Oynandı)`,''];
 rows.forEach((t,i)=>lines.push(`${i+1}. ${esc(t.name)} | O:${t.p} G:${t.w} B:${t.d} M:${t.l} Av:${t.gd>0?'+':''}${t.gd} P:${t.pts}`));
 navigator.clipboard?.writeText(lines.join('\n')).then(()=>toast('Puan durumu panoya kopyalandı!')).catch(()=>toast('Kopyalanamadı',1));
}

let deferredInstall=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;render()});
async function installApp(){if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;render()}

function launchConfetti(){
  if(getPlayoffCfg().no_confetti)return;
  const cols=['#22c55e','#facc15','#38bdf8','#f43f5e','#a855f7','#fb923c'];
  for(let i=0;i<42;i++){
    const el=document.createElement('div');
    el.className='confetti-p';
    el.style.left=(Math.random()*100)+'vw';
    el.style.background=cols[i%cols.length];
    el.style.animationDelay=(Math.random()*0.45)+'s';
    el.style.animationDuration=(2.1+Math.random()*1.1)+'s';
    document.body.appendChild(el);
    setTimeout(()=>el.remove(),3600);
  }
}

function allPredictions(){
  let srvPreds={};
  try{srvPreds=JSON.parse(S.settings.predictions||'{}')||{}}catch{srvPreds={}}
  return srvPreds;
}

function getPlayoffCfg(){
  let cfg={};
  try{cfg=JSON.parse(S.settings.playoff_cfg||'{}')||{}}catch{cfg={}}
  return Object.assign({
    hidden:false,
    hide_news:false,
    hide_pred_board:false,
    no_confetti:false,
    mode:'auto',
    sf1_h:'',sf1_a:'',sf1_hs:'',sf1_aws:'',
    sf2_h:'',sf2_a:'',sf2_hs:'',sf2_aws:'',
    fin_h:'',fin_a:'',fin_hs:'',fin_aws:''
  },cfg);
}

function getCustomNews(){
  let arr=[];
  try{arr=JSON.parse(S.settings.custom_news||'[]')||[]}catch{arr=[]}
  return Array.isArray(arr)?arr:[];
}

function headlinesSection(){
  if(getPlayoffCfg().hide_news)return '';
  const pl=S.matches.filter(m=>m.played).sort((a,b)=>(b.updated||'').localeCompare(a.updated||'')||b.id-a.id);
  const st=liveStandings();
  const items=[];
  for(const cn of getCustomNews()){
    if(cn&&cn.title)items.push({k:esc(cn.kicker||'ÖZEL MANŞET'),t:esc(cn.title)});
  }
  if(st.rows.length>=2){
    const l1=st.rows[0],l2=st.rows[1];
    const gap=(l1.pts||0)-(l2.pts||0);
    items.push({k:'ZİRVE RAPORU',t:gap===0?esc(l1.name)+' ve '+esc(l2.name)+' zirvede puan puana çarpışıyor!':esc(l1.name)+', en yakın rakibi '+esc(l2.name)+' önünde '+gap+' puan farkla lider!'});
  }
  const blowout=[...pl].sort((a,b)=>Math.abs(b.hs-b.aws)-Math.abs(a.hs-a.aws))[0];
  if(blowout && Math.abs(blowout.hs-blowout.aws)>=3){
    const w=blowout.hs>blowout.aws?T(blowout.home_id):T(blowout.away_id);
    const l=blowout.hs>blowout.aws?T(blowout.away_id):T(blowout.home_id);
    items.push({k:'HAFTANIN ŞOVU · H'+blowout.week,t:'TARİHİ TARİFE! '+esc(w.name)+', '+esc(l.name)+' karşısında sahayı dar etti ('+blowout.hs+'-'+blowout.aws+')!'});
  }
  const latest=pl[0];
  if(latest && latest!==blowout){
    const h=T(latest.home_id),a=T(latest.away_id);
    if(latest.hs===latest.aws){
      items.push({k:'SON DÜDÜK · H'+latest.week,t:'NEFES KESEN DÜELLO: '+esc(h.name)+' ile '+esc(a.name)+' yenişemedi ('+latest.hs+'-'+latest.aws+').'});
    }else{
      const w=latest.hs>latest.aws?h:a;
      items.push({k:'SON MAÇ MANŞETİ · H'+latest.week,t:esc(w.name)+' kritik virajı kayıpsız geçti ('+latest.hs+'-'+latest.aws+')!'});
    }
  }
  if(!items.length)return krdLeagueLoaded?'':'<div class="sh"><h2>📰 Spor Gazetesi Manşetleri</h2></div><div class="news-ticker" style="min-height:310px;contain:layout style;"></div>';
  return '<div class="sh"><h2>📰 Spor Gazetesi Manşetleri</h2></div><div class="news-ticker">'
    +items.slice(0,4).map(x=>'<div class="news-item"><div class="news-kicker">'+x.k+'</div><div class="news-title">'+x.t+'</div></div>').join('')
    +'</div>';
}

function playoffSection(){
  const cfg=getPlayoffCfg();
  if(cfg.hidden)return '';
  const st=liveStandings();
  if(cfg.mode==='manual'){
    const renderSlot=(idVal,label,scVal)=>{
      const tm=idVal?T(Number(idVal)):null;
      const sc=(scVal!==''&&scVal!==null&&scVal!==undefined)?esc(String(scVal)):'-';
      if(tm&&tm.id)return '<div class="po-team"><span>'+badgePure(tm,22)+' <b>'+esc(tm.name)+'</b></span><b>'+sc+'</b></div>';
      return '<div class="po-team"><span class="mut">'+esc(label)+'</span><b>'+sc+'</b></div>';
    };
    return '<div class="sh"><h2>🏆 Kupa / Play-Off Ağacı</h2><span class="tag">Yönetici Özel Eşleşmesi</span></div>'
      +'<div class="card"><div class="po-grid">'
      +'<div class="po-col">'
      +'<div class="po-match"><div class="mut" style="font-size:11px;font-weight:800">YARI FİNAL 1</div>'
      +renderSlot(cfg.sf1_h,'Belirlenmedi',cfg.sf1_hs)
      +renderSlot(cfg.sf1_a,'Belirlenmedi',cfg.sf1_aws)+'</div>'
      +'<div class="po-match"><div class="mut" style="font-size:11px;font-weight:800">YARI FİNAL 2</div>'
      +renderSlot(cfg.sf2_h,'Belirlenmedi',cfg.sf2_hs)
      +renderSlot(cfg.sf2_a,'Belirlenmedi',cfg.sf2_aws)+'</div>'
      +'</div>'
      +'<div class="po-col"><div class="po-match po-final"><div style="font-size:11px;font-weight:900;color:#facc15">🏆 BÜYÜK FİNAL</div>'
      +renderSlot(cfg.fin_h,'Yarı Final 1 Galibi',cfg.fin_hs)
      +renderSlot(cfg.fin_a,'Yarı Final 2 Galibi',cfg.fin_aws)
      +'</div></div>'
      +'</div></div>';
  }
  if(st.rows.length<4)return '';
  const top4=st.rows.slice(0,4);
  const t1=top4[0],t2=top4[1],t3=top4[2],t4=top4[3];
  const findLatest=(idA,idB)=>S.matches.filter(m=>m.played&&((m.home_id===idA&&m.away_id===idB)||(m.home_id===idB&&m.away_id===idA))).sort((a,b)=>b.id-a.id)[0];
  const sf1=findLatest(t1.id,t4.id);
  const sf2=findLatest(t2.id,t3.id);
  const scOf=(m,tid)=>!m?'-':(m.home_id===tid?m.hs:m.aws);
  return '<div class="sh"><h2>🏆 Kupa / Play-Off Ağacı (İlk 4)</h2><span class="mut">Canlı sıralamaya göre otomatik eşleşme</span></div>'
    +'<div class="card"><div class="po-grid">'
    +'<div class="po-col">'
    +'<div class="po-match"><div class="mut" style="font-size:11px;font-weight:800">YARI FİNAL 1 (1. vs 4.)</div>'
    +'<div class="po-team"><span>'+badgePure(t1,22)+' <b>1. '+esc(t1.name)+'</b></span><b>'+scOf(sf1,t1.id)+'</b></div>'
    +'<div class="po-team"><span>'+badgePure(t4,22)+' <b>4. '+esc(t4.name)+'</b></span><b>'+scOf(sf1,t4.id)+'</b></div></div>'
    +'<div class="po-match"><div class="mut" style="font-size:11px;font-weight:800">YARI FİNAL 2 (2. vs 3.)</div>'
    +'<div class="po-team"><span>'+badgePure(t2,22)+' <b>2. '+esc(t2.name)+'</b></span><b>'+scOf(sf2,t2.id)+'</b></div>'
    +'<div class="po-team"><span>'+badgePure(t3,22)+' <b>3. '+esc(t3.name)+'</b></span><b>'+scOf(sf2,t3.id)+'</b></div></div>'
    +'</div>'
    +'<div class="po-col"><div class="po-match po-final"><div style="font-size:11px;font-weight:900;color:#facc15">🏆 BÜYÜK FİNAL</div>'
    +'<div class="po-team"><span>Yarı Final 1 Galibi</span><span class="tag">Finalist</span></div>'
    +'<div class="po-team"><span>Yarı Final 2 Galibi</span><span class="tag">Finalist</span></div>'
    +'<div class="mut" style="font-size:11px;margin-top:8px">Lig sıralaması değiştikçe eşleşmeler otomatik güncellenir.</div></div></div>'
    +'</div></div>';
}

async function saveAdminExtra(key,obj){
  try{
    const val=JSON.stringify(obj);
    await api('POST','/api/admin/extras',{key,value:val});
    S.settings[key]=val;
    toast('Kaydedildi');
    render();
  }catch(e){toast(e.message||'Kaydedilemedi',1)}
}

function savePlayoffForm(){
  const g=id=>document.getElementById(id)?.value??'';
  const cfg={
    hidden:!document.getElementById('po_show_po')?.checked,
    hide_news:!document.getElementById('po_show_news')?.checked,
    hide_pred_board:!document.getElementById('po_show_pred')?.checked,
    no_confetti:!document.getElementById('po_show_conf')?.checked,
    trophy_icon:g('po_trophy_icon')||'🏆',
    mode:g('po_mode')||'auto',
    sf1_h:g('po_sf1_h'),sf1_a:g('po_sf1_a'),sf1_hs:g('po_sf1_hs'),sf1_aws:g('po_sf1_aws'),
    sf2_h:g('po_sf2_h'),sf2_a:g('po_sf2_a'),sf2_hs:g('po_sf2_hs'),sf2_aws:g('po_sf2_aws'),
    fin_h:g('po_fin_h'),fin_a:g('po_fin_a'),fin_hs:g('po_fin_hs'),fin_aws:g('po_fin_aws')
  };
  saveAdminExtra('playoff_cfg',cfg);
}

function addCustomHeadline(){
  const k=(document.getElementById('cn_kicker')?.value||'ÖZEL MANŞET').trim().slice(0,30);
  const t=(document.getElementById('cn_title')?.value||'').trim().slice(0,140);
  if(!t)return toast('Manşet metni yaz',1);
  const list=getCustomNews();
  list.unshift({id:Date.now(),kicker:k||'ÖZEL MANŞET',title:t});
  saveAdminExtra('custom_news',list);
}

function delCustomHeadline(idx){
  const list=getCustomNews();
  list.splice(idx,1);
  saveAdminExtra('custom_news',list);
}

function delPredictorUser(uname){
  if(!uname)return;
  if(!confirm(uname+' kullanıcısının tüm tahminleri silinsin mi?'))return;
  const preds=allPredictions();
  for(const mid of Object.keys(preds)){
    if(preds[mid]&&typeof preds[mid]==='object')delete preds[mid][uname];
  }
  saveAdminExtra('predictions',preds);
}

function resetAllPredictions(){
  if(!confirm('Tüm tahminler ve Tahmin Kralı puanları sıfırlansın mı?'))return;
  saveAdminExtra('predictions',{});
}

function adminExtrasTab(){
  const cfg=getPlayoffCfg();
  const news=getCustomNews();
  const preds=allPredictions();
  const users=[...new Set(Object.values(preds).flatMap(m=>Object.keys(m||{})))];
  const teamOpts=(sel,emptyLbl)=>'<option value="">'+emptyLbl+'</option>'+S.teams.map(t=>'<option value="'+t.id+'" '+(String(sel)===String(t.id)?'selected':'')+'>'+esc(t.name)+'</option>').join('');
  const curTrophy=cfg.trophy_icon||'🏆';
  return '<div class="card"><h3>🎨 Eklemeler ve Görüntü Ayarları</h3>'
    +'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin-bottom:12px">'
    +'<label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.04)"><input type="checkbox" id="po_show_news" '+(!cfg.hide_news?'checked':'')+'> 📰 Spor Gazetesi Manşetleri</label>'
    +'<label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.04)"><input type="checkbox" id="po_show_po" '+(!cfg.hidden?'checked':'')+'> '+curTrophy+' Kupa / Play-Off Ağacı</label>'
    +'<label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.04)"><input type="checkbox" id="po_show_conf" '+(!cfg.no_confetti?'checked':'')+'> 🎉 Gol / Maç Sonu Konfetisi</label>'
    +'</div>'
    +'<h4 style="margin:12px 0 8px">'+curTrophy+' Kupa Değiştirme (Aktif Lig Kupası)</h4>'
    +'<div style="margin-bottom:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">'
    +'<select aria-label="Kupa stili" id="po_trophy_icon" style="flex:1;min-width:210px;">'
    +'<option value="🏆" '+(curTrophy==='🏆'?'selected':'')+'>🏆 Altın Kupa (Klasik)</option>'
    +'<option value="🥇" '+(curTrophy==='🥇'?'selected':'')+'>🥇 Şampiyonluk Madalyası</option>'
    +'<option value="👑" '+(curTrophy==='👑'?'selected':'')+'>👑 İmparatorluk Tacı</option>'
    +'<option value="🏅" '+(curTrophy==='🏅'?'selected':'')+'>🏅 Devler Ligi Kupası</option>'
    +'<option value="💎" '+(curTrophy==='💎'?'selected':'')+'>💎 Elmas Kupa</option>'
    +'<option value="⭐" '+(curTrophy==='⭐'?'selected':'')+'>⭐ Yıldızlı Zafer Kupası</option>'
    +'</select>'
    +'</div>'
    +'<h4 style="margin:12px 0 8px">'+curTrophy+' Kupa / Play-Off Modu (Otomatik & Manuel)</h4>'
    +'<div style="margin-bottom:12px">'
    +'<select aria-label="Secim listesi" id="po_mode"><option value="auto" '+(cfg.mode==='auto'?'selected':'')+'>Otomatik (Puan Durumu İlk 4)</option><option value="manual" '+(cfg.mode==='manual'?'selected':'')+'>Manuel (Yönetici Seçimi)</option></select>'
    +'</div>'
    +'<div class="grid" style="margin-bottom:12px">'
    +'<div class="card" style="margin:0"><b>Yarı Final 1</b><div style="display:grid;gap:6px;margin-top:8px">'
    +'<div style="display:flex;gap:6px"><select aria-label="Secim listesi" id="po_sf1_h" style="flex:1">'+teamOpts(cfg.sf1_h,'Ev Sahibi Seç')+'</select><input id="po_sf1_hs" value="'+esc(cfg.sf1_hs)+'" placeholder="Skor" style="width:64px"></div>'
    +'<div style="display:flex;gap:6px"><select aria-label="Secim listesi" id="po_sf1_a" style="flex:1">'+teamOpts(cfg.sf1_a,'Deplasman Seç')+'</select><input id="po_sf1_aws" value="'+esc(cfg.sf1_aws)+'" placeholder="Skor" style="width:64px"></div>'
    +'</div></div>'
    +'<div class="card" style="margin:0"><b>Yarı Final 2</b><div style="display:grid;gap:6px;margin-top:8px">'
    +'<div style="display:flex;gap:6px"><select aria-label="Secim listesi" id="po_sf2_h" style="flex:1">'+teamOpts(cfg.sf2_h,'Ev Sahibi Seç')+'</select><input id="po_sf2_hs" value="'+esc(cfg.sf2_hs)+'" placeholder="Skor" style="width:64px"></div>'
    +'<div style="display:flex;gap:6px"><select aria-label="Secim listesi" id="po_sf2_a" style="flex:1">'+teamOpts(cfg.sf2_a,'Deplasman Seç')+'</select><input id="po_sf2_aws" value="'+esc(cfg.sf2_aws)+'" placeholder="Skor" style="width:64px"></div>'
    +'</div></div>'
    +'<div class="card" style="margin:0"><b>🏆 Büyük Final</b><div style="display:grid;gap:6px;margin-top:8px">'
    +'<div style="display:flex;gap:6px"><select aria-label="Secim listesi" id="po_fin_h" style="flex:1">'+teamOpts(cfg.fin_h,'Yarı Final 1 Galibi')+'</select><input id="po_fin_hs" value="'+esc(cfg.fin_hs)+'" placeholder="Skor" style="width:64px"></div>'
    +'<div style="display:flex;gap:6px"><select aria-label="Secim listesi" id="po_fin_a" style="flex:1">'+teamOpts(cfg.fin_a,'Yarı Final 2 Galibi')+'</select><input id="po_fin_aws" value="'+esc(cfg.fin_aws)+'" placeholder="Skor" style="width:64px"></div>'
    +'</div></div>'
    +'</div>'
    +'<button type="button" class="pri" onclick="savePlayoffForm()">💾 Görüntü ve Play-Off Ayarlarını Kaydet</button></div>'
    +'<div class="card"><h3>📰 Özel Spor Gazetesi Manşeti</h3>'
    +'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">'
    +'<input id="cn_kicker" placeholder="Etiket (örn: SON DAKİKA)" style="width:170px">'
    +'<input id="cn_title" placeholder="Manşet metni..." style="flex:1;min-width:200px">'
    +'<button type="button" class="pri" onclick="addCustomHeadline()">+ Manşet Ekle</button>'
    +'</div>'
    +(news.length?news.map((n,i)=>'<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-top:1px solid rgba(255,255,255,.08)"><span><b style="color:#fbbf24">['+esc(n.kicker)+']</b> '+esc(n.title)+'</span><button type="button" class="xs bad" onclick="delCustomHeadline('+i+')">Sil</button></div>').join(''):'<div class="mut" style="font-size:12px">Henüz özel manşet eklenmedi (otomatik manşetler aktif).</div>')
    +'</div>'
    +'';
}

if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))}

function mcard(m,adm){const h=T(m.home_id),a=T(m.away_id),live=!m.played&&(m.hs||m.aws),b=bump===m.id;
 const mg=(S.goals||[]).filter(x=>x.match_id===m.id);
 return `<div class="m" data-week="${m.week}">${!adm?`<button class="pbtn" title="Hikâye Kartı" onclick="story={type:'match',id:${m.id}};render()">📱</button>`:''}<div class="t">${badge(h)}${esc(h.name)}</div><div class="sc ${b?'pop':''}"><span>${m.played||live?(m.hs+' - '+m.aws):'VS'}</span><small>${m.played?'✅ Bitti · H'+m.week:live?'<span class="tag live">CANLI</span> · H'+m.week:'⏳ Kalan · H'+m.week}</small></div><div class="t">${badge(a)}${esc(a.name)}</div>
 ${m.note?`<div class="mnote">📝 ${esc(m.note)}</div>`:''}
 ${mg.length?`<div class="mglist">${mg.map(x=>`<span class="mgpill">⚽ ${esc(x.player)}${x.goals>1?' x'+x.goals:''}${x.assists?' ('+x.assists+'A)':''}</span>`).join('')}</div>`:''}
 ${adm?`<div class="mc"><div class="ctr"><button class="gb" onclick="g(${m.id},'hs',-1)">−</button><button class="gb plus" onclick="g(${m.id},'hs',1)">+</button></div><button class="sm" onclick="fin(${m.id},${m.played?0:1})">${m.played?'↩ Aç':'✔ Bitir'}</button><button class="sm" onclick="goalMatch=${m.id};render()">⚽ Gol (${mg.length})</button><button class="sm dng" onclick="delM(${m.id})">🗑</button><div class="ctr"><button class="gb" onclick="g(${m.id},'aws',-1)">−</button><button class="gb plus" onclick="g(${m.id},'aws',1)">+</button></div></div><div class="mc" style="background:rgba(15,23,42,0.75);padding:7px 9px;border-radius:10px;border:1px solid rgba(59,130,246,0.35);gap:6px;flex-wrap:wrap;justify-content:center;"><input id="krd_hs_${m.id}" type="number" min="0" max="99" inputmode="numeric" value="${m.hs}" title="Ev Sahibi Skor" onkeydown="if(event.key==='Enter'){event.preventDefault();setDirectScore(${m.id});}" style="width:52px;height:32px;text-align:center;font-weight:900;font-size:16px;padding:2px 4px;border-radius:8px;border:1px solid #3b82f6;background:#090d16;color:#fff;"><select aria-label="Ev Skor Seç" onchange="document.getElementById('krd_hs_${m.id}').value=this.value;setDirectScore(${m.id});" style="width:54px;height:32px;padding:2px 4px;font-size:12px;font-weight:700;border-radius:8px;">${krdScoreOpts(m.hs)}</select><span style="font-weight:900;color:#94a3b8;">-</span><input id="krd_aws_${m.id}" type="number" min="0" max="99" inputmode="numeric" value="${m.aws}" title="Deplasman Skor" onkeydown="if(event.key==='Enter'){event.preventDefault();setDirectScore(${m.id});}" style="width:52px;height:32px;text-align:center;font-weight:900;font-size:16px;padding:2px 4px;border-radius:8px;border:1px solid #10b981;background:#090d16;color:#fff;"><select aria-label="Deplasman Skor Seç" onchange="document.getElementById('krd_aws_${m.id}').value=this.value;setDirectScore(${m.id});" style="width:54px;height:32px;padding:2px 4px;font-size:12px;font-weight:700;border-radius:8px;">${krdScoreOpts(m.aws)}</select><button type="button" class="sm pri" onclick="setDirectScore(${m.id})" style="height:32px;padding:0 10px;font-weight:800;">⚡ Skoru Uygula</button></div>
 <form class="mc" onsubmit="return saveNote(event,${m.id})"><input name="note" value="${esc(m.note||'')}" placeholder="Maç notu (örn. Penaltılarla, Hükmen...)" maxlength="80" style="padding:6px 10px;font-size:13px"><button class="xs">Notu Kaydet</button></form>`:''}</div>`}

function goalModal(){
 if(!goalMatch)return '';
 const m=S.matches.find(x=>x.id===goalMatch);if(!m){goalMatch=null;return ''}
 const h=T(m.home_id),a=T(m.away_id);
 const mg=(S.goals||[]).filter(x=>x.match_id===m.id);
 const knownPlayers=[...new Set((S.goals||[]).map(x=>x.player))];
 return `<div class="modal" onclick="if(event.target===this){goalMatch=null;render()}"><div class="mbox">
  <div class="top"><b>⚽ Gol & Asist Ekle — ${esc(h.name)} ${m.hs}-${m.aws} ${esc(a.name)}</b><button class="sm" onclick="goalMatch=null;render()">✕</button></div>
  <form class="card row" onsubmit="return addGoal(event,${m.id})">
   <select aria-label="Secim listesi" name="tid"><option value="${h.id}">${esc(h.name)}</option><option value="${a.id}">${esc(a.name)}</option></select>
   <input name="player" list="plist" placeholder="Oyuncu adı" required maxlength="40">
   <datalist id="plist">${knownPlayers.map(p=>`<option value="${esc(p)}">`).join('')}</datalist>
   <input name="goals" type="number" min="0" max="50" value="1" title="Gol" style="max-width:75px">
   <input name="assists" type="number" min="0" max="50" value="0" title="Asist" style="max-width:75px">
   <button class="pri">Ekle</button>
  </form>
  <p class="mut" style="margin:6px 0 12px">Sol kutu: Gol sayısı · Sağ kutu: Asist sayısı</p>
  ${mg.length?`<div style="display:grid;gap:6px">${mg.map(x=>`<div class="story-row"><span>${badge(T(x.team_id),24)}<b>${esc(x.player)}</b> · ${x.goals} Gol, ${x.assists} Asist</span><button class="xs dng" onclick="delGoal(${x.id})">Sil</button></div>`).join('')}</div>`:'<div class="empty">Bu maç için henüz oyuncu kaydı girilmemiş.</div>'}
 </div></div>`;
}

function archiveModal(){
 if(!archView)return '';
 const ar=(S.archives||[]).find(x=>x.id===archView);if(!ar){archView=null;return ''}
 let rows=[];try{const archived=JSON.parse(ar.data)||[];rows=Array.isArray(archived)?archived:(Array.isArray(archived.standings)?archived.standings:[])}catch{}
 return `<div class="modal" onclick="if(event.target===this){if(typeof window.krdCloseModals==='function')window.krdCloseModals();else this.remove();}"><div class="mbox">
  
  <div class="top"><b>🏆 Sezon ${esc(ar.season)} — Final Puan Durumu</b><button type="button" class="sm" onclick="archView=null;story=null;goalMatch=null;if(window.krdCloseStoryCardModal){window.krdCloseStoryCardModal();}try{render();}catch(_){}">✕</button></div>
  <div class="tw"><table><thead><tr><th>#<th class="n">Takım<th>O<th>G<th>B<th>M<th>AG<th>YG<th>Av<th>P</tr></thead><tbody>
  ${rows.map((t,i)=>`<tr><td><span class="pos">${i+1}</span><td class="n">${badge(t)}${esc(t.name)}<td>${t.p}<td>${t.w}<td>${t.d}<td>${t.l}<td>${t.gf}<td>${t.ga}<td>${t.gd>0?'+':''}${t.gd}<td class="pts">${t.pts}</tr>`).join('')}
  </tbody></table></div>
 </div></div>`;
}

function archiveCardDetails(archive){
 let archived=archive&&archive.data;
 if(typeof archived==='string'){try{archived=JSON.parse(archived)}catch{archived=null}}
 if(Array.isArray(archived)){
  const entry=archived.find(item=>item&&typeof item==='object')||{};
  return [entry.badge,entry.runnerUp?'Finalist: '+entry.runnerUp:'',entry.note&&entry.note!==entry.badge?entry.note:''].filter(Boolean);
 }
 if(archived&&Array.isArray(archived.standings)){
  const winner=archived.standings.find(team=>team&&team.name===archive.champion);
  if(winner)return [(Number(winner.pts)||0)+' puan',Number(winner.gd)>0?'AV +'+winner.gd:'AV '+(Number(winner.gd)||0)];
 }
 return [];
}

function rrect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function fitText(ctx,t,m){let s=String(t??'');if(ctx.measureText(s).width<=m)return s;while(s.length>1&&ctx.measureText(s+'…').width>m)s=s.slice(0,-1);return s+'…'}
const krdAvatarImgCache=new Map();
function krdPreloadAvatarImages(cb){
 const avs=window.KRD_TEAM_AVATARS||{};
 const urls=[];
 Object.keys(avs).forEach(k=>{const u=avs[k]&&avs[k].img;if(u&&!krdAvatarImgCache.has(u))urls.push(u)});
 if(!urls.length){cb();return}
 let left=urls.length,done=false;
 const finish=()=>{if(!done){done=true;cb()}};
 const timer=setTimeout(finish,450);
 urls.forEach(url=>{
  const im=new Image();
  if(/^https?:\/\//i.test(url))im.crossOrigin='anonymous';
  im.onload=()=>{krdAvatarImgCache.set(url,im);if(--left<=0){clearTimeout(timer);finish()}};
  im.onerror=()=>{krdAvatarImgCache.set(url,null);if(--left<=0){clearTimeout(timer);finish()}};
  im.src=url;
 });
}
function drawBadge(ctx,tm,cx,cy,rad){const bg=tm.color||"#22c55e",h=bg.replace("#","");const r=parseInt(h.slice(0,2),16)||34,g=parseInt(h.slice(2,4),16)||197,b=parseInt(h.slice(4,6),16)||94;const fg=(r*299+g*587+b*114)/1000>150?"#08101f":"#ffffff";const av=tm&&window.KRD_TEAM_AVATARS&&window.KRD_TEAM_AVATARS[String(tm.id)];const img=av&&av.img?krdAvatarImgCache.get(av.img):null;ctx.save();ctx.beginPath();ctx.arc(cx,cy,rad,0,Math.PI*2);ctx.fillStyle=bg;ctx.fill();if(img&&img.complete&&img.naturalWidth>0){ctx.save();ctx.beginPath();ctx.arc(cx,cy,rad,0,Math.PI*2);ctx.clip();try{ctx.drawImage(img,cx-rad,cy-rad,rad*2,rad*2)}catch{}ctx.restore()}else if(av&&av.emoji){ctx.font=`${Math.round(rad*1.08)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui,sans-serif`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(String(av.emoji),cx,cy+Math.round(rad*.06))}else{ctx.fillStyle=fg;ctx.font=`800 ${Math.round(rad*.72)}px system-ui,Segoe UI,sans-serif`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(String(tm.short||tm.name.slice(0,3)).toUpperCase(),cx,cy+2)}ctx.beginPath();ctx.arc(cx,cy,rad,0,Math.PI*2);ctx.lineWidth=3;ctx.strokeStyle="rgba(255,255,255,.22)";ctx.stroke();ctx.restore()}

function downloadStoryPng(){
 if(!story)return;
 krdPreloadAvatarImages(()=>{
 const W=1080,H=1920,cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d');
 ctx.fillStyle='#070c1b';ctx.fillRect(0,0,W,H);
 const g1=ctx.createRadialGradient(220,200,20,220,200,820);g1.addColorStop(0,'rgba(25,156,99,.42)');g1.addColorStop(1,'rgba(25,156,99,0)');ctx.fillStyle=g1;ctx.fillRect(0,0,W,H);
 const g2=ctx.createRadialGradient(900,1720,20,900,1720,880);g2.addColorStop(0,'rgba(37,87,214,.48)');g2.addColorStop(1,'rgba(37,87,214,0)');ctx.fillStyle=g2;ctx.fillRect(0,0,W,H);
 rrect(ctx,38,38,W-76,H-76,56);ctx.strokeStyle='rgba(255,255,255,.16)';ctx.lineWidth=4;ctx.stroke();
 const playedAll=S.matches.filter(m=>m.played).sort((a,b)=>(b.updated||'').localeCompare(a.updated||'')||b.week-a.week||b.id-a.id);
 const leagueName=String(S.settings.name||'KRD LİGİ').toUpperCase(),seasonName=String(S.settings.season||'KRD 2026 • 2. SEZON').toUpperCase();
 let topSub=`${seasonName} · ${playedAll.length} MAÇ OYNANDI`,subTitle='',fname='kardesler-ligi.png';
 if(story.type==='table'){const st=liveStandings();subTitle=`${st.hasLive?'CANLI PUAN DURUMU':'PUAN DURUMU'} (${st.rows.length} TAKIM)`;fname='puan-durumu.png'}
 else if(story.type==='matches'){const sw=story.week||'recent';subTitle=sw==='recent'?'SON OYNANAN MAÇLAR':`HAFTA ${sw} SONUÇLARI`;fname=sw==='recent'?'son-maclar.png':`hafta-${sw}.png`}
 else if(story.type==='remaining'){subTitle='HERKESİN KALAN MAÇI';fname='kalan-maclar.png'}
 else if(story.type==='match'){const m=S.matches.find(x=>x.id===story.id);topSub=`${seasonName} · HAFTA ${m?m.week:1}`;subTitle=m&&m.played?'MAÇ SONUCU':'CANLI SKOR';fname=`mac-${story.id}.png`}
 ctx.textAlign='center';ctx.fillStyle='#8fa0c8';ctx.font='700 30px system-ui,Segoe UI,sans-serif';ctx.fillText(topSub,W/2,145);
 ctx.fillStyle='#ffffff';ctx.font='900 62px system-ui,Segoe UI,sans-serif';ctx.fillText('🏆 '+fitText(ctx,leagueName,880),W/2,225);
 ctx.fillStyle='#22e08a';ctx.font='800 32px system-ui,Segoe UI,sans-serif';ctx.fillText(subTitle,W/2,285);
 if(story.type==='table'){
  const rows=liveStandings().rows.slice(0),startY=350,gap=rows.length>10?115:132,rowH=rows.length>10?98:112;
  rows.forEach((t,i)=>{const y=startY+i*gap;rrect(ctx,74,y,W-148,rowH,28);ctx.fillStyle=i===0?'rgba(255,210,63,.14)':'rgba(255,255,255,.06)';ctx.fill();ctx.textAlign='left';ctx.fillStyle=i===0?'#ffd23f':'#eaf0ff';ctx.font='800 36px system-ui,Segoe UI,sans-serif';ctx.fillText(`${i+1}.`,106,y+rowH/2+12);drawBadge(ctx,t,205,y+rowH/2,34);ctx.fillStyle='#eaf0ff';ctx.font='700 36px system-ui,Segoe UI,sans-serif';ctx.fillText(fitText(ctx,t.name,410),262,y+rowH/2+12);ctx.textAlign='right';ctx.fillStyle='#8fa0c8';ctx.font='600 30px system-ui,Segoe UI,sans-serif';ctx.fillText(`O:${t.p}   Av:${(t.gd>0?'+':'')+t.gd}`,W-225,y+rowH/2+11);ctx.fillStyle='#22e08a';ctx.font='900 40px system-ui,Segoe UI,sans-serif';ctx.fillText(`${t.pts}P`,W-104,y+rowH/2+13)});
 }else if(story.type==='matches'){
  const sw=story.week||'recent',list=(sw==='recent'?playedAll.slice(0,9):S.matches.filter(m=>m.week===sw&&m.played).sort((a,b)=>a.id-b.id)).slice(0,9);
  list.forEach((m,i)=>{const y=360+i*148,h=T(m.home_id),a=T(m.away_id);rrect(ctx,74,y,W-148,124,28);ctx.fillStyle='rgba(255,255,255,.06)';ctx.fill();drawBadge(ctx,h,132,y+62,32);ctx.textAlign='left';ctx.fillStyle='#eaf0ff';ctx.font='700 32px system-ui,Segoe UI,sans-serif';ctx.fillText(fitText(ctx,h.name,265),182,y+73);rrect(ctx,W/2-82,y+24,164,76,20);ctx.fillStyle='rgba(255,255,255,.12)';ctx.fill();ctx.textAlign='center';ctx.fillStyle='#ffffff';ctx.font='900 40px system-ui,Segoe UI,sans-serif';ctx.fillText(`${m.hs} - ${m.aws}`,W/2,y+76);drawBadge(ctx,a,W-132,y+62,32);ctx.textAlign='right';ctx.fillStyle='#eaf0ff';ctx.font='700 32px system-ui,Segoe UI,sans-serif';ctx.fillText(fitText(ctx,a.name,265),W-182,y+73)});
 }else if(story.type==='remaining'){
  const list=remainingData().filter(x=>x.rem.length>0).slice(0,8),cols=2,padX=64,gapX=24,boxW=(W-padX*2-gapX)/cols,startY=335,gapY=358,boxH=336;
  list.forEach((x,i)=>{
   const col=i%cols,row=Math.floor(i/cols),bx=padX+col*(boxW+gapX),by=startY+row*gapY;
   rrect(ctx,bx,by,boxW,boxH,24);ctx.fillStyle='rgba(255,255,255,.06)';ctx.fill();ctx.strokeStyle='rgba(255,255,255,.14)';ctx.lineWidth=2;ctx.stroke();
   drawBadge(ctx,x.team,bx+42,by+44,23);
   ctx.textAlign='left';ctx.fillStyle='#ffffff';ctx.font='800 25px system-ui,Segoe UI,sans-serif';ctx.fillText(fitText(ctx,x.team.name,245),bx+78,by+52);
   ctx.textAlign='right';ctx.fillStyle='#22e08a';ctx.font='800 23px system-ui,Segoe UI,sans-serif';ctx.fillText(`${x.rem.length}M`,bx+boxW-20,by+52);
   ctx.strokeStyle='rgba(255,255,255,.1)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(bx+18,by+80);ctx.lineTo(bx+boxW-18,by+80);ctx.stroke();
   const oppList=x.items.map(it=>`H${it.week} ${it.opp.short||it.opp.name.slice(0,5)}(${it.isHome?'E':'D'})`);
   ctx.textAlign='left';ctx.font='600 19px system-ui,Segoe UI,sans-serif';
   oppList.slice(0,12).forEach((line,li)=>{
    const c2=li%2,r2=Math.floor(li/2);
    ctx.fillStyle='#d6e1ff';
    ctx.fillText(fitText(ctx,line,(boxW-44)/2),bx+20+c2*((boxW-32)/2),by+114+r2*35);
   });
   if(oppList.length>12){ctx.fillStyle='#ffd23f';ctx.fillText(`+${oppList.length-12} maç daha`,bx+20,by+324);}
  });
 }else if(story.type==='match'){
  const m=S.matches.find(x=>x.id===story.id);if(m){const h=T(m.home_id),a=T(m.away_id);rrect(ctx,84,520,W-168,720,44);ctx.fillStyle='rgba(255,255,255,.06)';ctx.fill();drawBadge(ctx,h,275,780,96);ctx.textAlign='center';ctx.fillStyle='#ffffff';ctx.font='800 40px system-ui,Segoe UI,sans-serif';ctx.fillText(fitText(ctx,h.name,330),275,935);ctx.font='900 104px system-ui,Segoe UI,sans-serif';ctx.fillText(`${m.hs} - ${m.aws}`,W/2,810);drawBadge(ctx,a,W-275,780,96);ctx.font='800 40px system-ui,Segoe UI,sans-serif';ctx.fillText(fitText(ctx,a.name,330),W-275,935);if(m.note){ctx.fillStyle='#ffd23f';ctx.font='700 32px system-ui,Segoe UI,sans-serif';ctx.fillText('📝 '+fitText(ctx,m.note,760),W/2,1070)}}
 }
 ctx.textAlign='center';ctx.fillStyle='#8fa0c8';ctx.font='700 28px system-ui,Segoe UI,sans-serif';ctx.fillText(`${leagueName} · CANLI SKOR & FİKSTÜR`,W/2,H-95);
 if(typeof window.krdSavePngSmart==='function'){window.krdSavePngSmart(cv,fname);return}
 const link=document.createElement('a');link.download=fname;link.href=cv.toDataURL('image/png');link.click();toast('PNG indirildi!');
 });
}
function storyModal(){
 if(!story)return '';
 const playedAll=S.matches.filter(m=>m.played).sort((a,b)=>(b.updated||'').localeCompare(a.updated||'')||b.week-a.week||b.id-a.id);
 const weeks=[...new Set(playedAll.map(m=>m.week))].sort((a,b)=>a-b);
 const maxPlayedW=weeks.length?weeks[weeks.length-1]:(+S.settings.week||1);
 const sb=scorerBoard();
 let inner='';

 if(story.type==='table'){
  const st=liveStandings();
  const rows=st.rows;
  const cmp=rows.length>8?' compact':'';
  inner=`<div class="story-head"><div class="story-sub">${esc(S.settings.season)} · ${playedAll.length} MAÇ OYNANDI</div><h3>🏆 ${esc(S.settings.name)}</h3><div class="story-sub">${st.hasLive?'CANLI PUAN DURUMU':'PUAN DURUMU'} (${rows.length} TAKIM)</div></div>
  <div class="story-list">${rows.map((t,i)=>`<div class="story-row${cmp}"><span class="story-tname"><b style="min-width:20px">${i+1}.</b>${badge(t,rows.length>8?20:24)}<span style="overflow:hidden;text-overflow:ellipsis">${esc(t.name)}</span></span><span style="white-space:nowrap;flex-shrink:0"><span class="mut" style="margin-right:6px">${t.p}O</span><span class="mut" style="margin-right:7px">${t.gd>0?'+':''}${t.gd}</span><b style="color:var(--g)">${t.pts}P</b></span></div>`).join('')}</div>`;
 }else if(story.type==='matches'){
  const sw=story.week||'recent';
  const list=sw==='recent'?playedAll.slice(0,8):S.matches.filter(m=>m.week===sw&&m.played).sort((a,b)=>a.id-b.id);
  const title=sw==='recent'?'SON OYNANAN MAÇLAR':`HAFTA ${sw} SONUÇLARI`;
  inner=`<div class="story-head"><div class="story-sub">${esc(S.settings.season)} · ${playedAll.length} MAÇ</div><h3>🏆 ${esc(S.settings.name)}</h3><div class="story-sub">${title}</div></div>
  <div class="story-list">${list.length?list.map(m=>{const h=T(m.home_id),a=T(m.away_id);return `<div class="story-mrow"><div class="st-side">${badgePure(h,22)}<span class="st-txt">${esc(h.name)}</span></div><div class="st-sc">${m.hs} - ${m.aws}</div><div class="st-side r"><span class="st-txt">${esc(a.name)}</span>${badgePure(a,22)}</div></div>`}).join(''):'<div class="empty">Bu haftada oynanmış maç yok.</div>'}</div>`;
 }else if(story.type==='scorers'){
  const top=sb.slice(0,8);
  inner=`<div class="story-head"><div class="story-sub">${esc(S.settings.season)} · HAFTA ${maxPlayedW}</div><h3>🏆 ${esc(S.settings.name)}</h3><div class="story-sub">GOL & ASİST KRALLIĞI</div></div>
  <div class="story-list">${top.length?top.map((x,i)=>{const tm=T(x.team_id);return `<div class="story-row"><span class="story-tname"><b style="min-width:20px">${i+1}.</b>${badge(tm,22)}<span>${esc(x.player)}</span></span><span style="white-space:nowrap"><b style="color:var(--g)">${x.goals}G</b> <span class="mut">${x.assists}A</span></span></div>`}).join(''):'<div class="empty">Henüz gol kaydı girilmemiş.</div>'}</div>`;
 }else if(story.type==='remaining'){
  const list=remainingData().filter(x=>x.rem.length>0);
  inner=`<div class="story-head"><div class="story-sub">${esc(S.settings.season)} · KALAN FİKSTÜR</div><h3>🏆 ${esc(S.settings.name)}</h3><div class="story-sub">HERKESİN KALAN MAÇI</div></div>
  <div class="story-rem-grid">${list.map(x=>{
   const pills=x.items.map(it=>`<span class="story-rem-pill"><b>H${it.week}</b> ${esc(it.opp.short||it.opp.name.slice(0,5))}(${it.isHome?'E':'D'})</span>`).join('');
   return `<div class="story-rem-box"><div class="story-rem-head"><div class="story-rem-left">${badgePure(x.team,18)}<span>${esc(x.team.name)}</span></div><span style="color:var(--g);white-space:nowrap">${x.rem.length}M</span></div><div class="story-rem-pills">${pills}</div></div>`;
  }).join('')}</div>`;
 }else if(story.type==='match'){
  const m=S.matches.find(x=>x.id===story.id);if(!m){story=null;return ''}
  const h=T(m.home_id),a=T(m.away_id);
  const mg=(S.goals||[]).filter(x=>x.match_id===m.id);
  inner=`<div class="story-head"><div class="story-sub">${esc(S.settings.season)} · HAFTA ${m.week}</div><h3>🏆 ${esc(S.settings.name)}</h3></div>
  <div class="story-match"><div class="tag">${m.played?'MAÇ SONUCU':'CANLI SKOR'}</div>
   <div class="story-teams">
    <div>${badgePure(h,54)}<div style="margin-top:8px;font-weight:700;font-size:14px">${esc(h.name)}</div></div>
    <div style="font-size:36px;font-weight:900;letter-spacing:2px">${m.hs} - ${m.aws}</div>
    <div>${badgePure(a,54)}<div style="margin-top:8px;font-weight:700;font-size:14px">${esc(a.name)}</div></div>
   </div>
   ${mg.length?`<div class="mglist" style="margin-top:8px">${mg.map(x=>`<span class="mgpill">⚽ ${esc(x.player)}${x.goals>1?' x'+x.goals:''}${x.assists?' ('+x.assists+'A)':''}</span>`).join('')}</div>`:''}
   ${m.note?`<div class="mut" style="margin-top:8px">📝 ${esc(m.note)}</div>`:''}
  </div>`;
 }

 return `<div class="modal" onclick="if(event.target===this){if(typeof window.krdCloseModals==='function')window.krdCloseModals();else this.remove();}">
  <div style="display:grid;gap:10px;justify-items:center">
   <div class="story-topbar">
    <button type="button" class="sm pri" onclick="downloadStoryPng()">📱 HD PNG İndir</button>
    <button type="button" class="sm dng" onclick="window.krdCloseStoryCardModal()">✕ Kapat</button>
   </div>
   <div class="story-tools">
    <button class="xs ${story.type==='table'?'pri':''}" onclick="story={type:'table'};render()">Puan Durumu</button>
    <button class="xs ${story.type==='matches'&&(!story.week||story.week==='recent')?'pri':''}" onclick="story={type:'matches',week:'recent'};render()">Son Maçlar</button>
    ${weeks.map(w=>`<button class="xs ${story.type==='matches'&&story.week===w?'pri':''}" onclick="story={type:'matches',week:${w}};render()">H${w}</button>`).join('')}
    ${sb.length?`<button class="xs ${story.type==='scorers'?'pri':''}" onclick="story={type:'scorers'};render()">Gol Krallığı</button>`:''}
    <button class="xs ${story.type==='remaining'?'pri':''}" onclick="story={type:'remaining'};render()">Kalan Maçlar</button>
   </div>
   <div class="story">${inner}<div class="story-foot">${esc(S.settings.name)} · EKRAN GÖRÜNTÜSÜ AL</div></div>
   
  </div>
 </div>`;
}

function teamModal(){
 if(!selTeam)return '';
 const t=S.table.find(x=>x.id===selTeam)||T(selTeam);
 const ms=S.matches.filter(m=>m.home_id===selTeam||m.away_id===selTeam).sort((a,b)=>a.week-b.week||a.id-b.id);
 return `<div class="modal" onclick="if(event.target===this){selTeam=null;render()}"><div class="mbox">
  <div class="top"><div style="display:flex;align-items:center">${badge(t)}<div><b style="font-size:18px">${esc(t.name)}</b><div class="mut">${t.p??0} Maç · ${t.w??0}G ${t.d??0}B ${t.l??0}M · Av ${t.gd>0?'+':''}${t.gd??0} · <b>${t.pts??0} Puan</b></div></div></div>
  <button class="sm" onclick="selTeam=null;render()">✕</button></div>
  ${ms.length?`<div class="grid">${ms.map(m=>mcard(m)).join('')}</div>`:'<div class="empty">Bu takımın henüz maçı yok.</div>'}
 </div></div>`;
}

function home(){
 const weeks=[...new Set(S.matches.map(m=>m.week))].sort((a,b)=>a-b);
 if(htab==='ozet'&&weeks.length)htab='all';
 const st=liveStandings(),sb=scorerBoard(),ars=S.archives||[];
 const trIcon=krdTrophyIcon();
 const playedMatches=S.matches.filter(m=>m.played).sort((a,b)=>a.week-b.week||a.id-b.id);
 const remMatches=S.matches.filter(m=>!m.played).sort((a,b)=>a.week-b.week||a.id-b.id);
 const allSorted=[...remMatches,...playedMatches];
 const rawFxQ=String(window.__krdFxQuery||'').trim().toLocaleLowerCase('tr-TR');
 const baseList=htab==='all'?allSorted:(htab==='remaining'?remMatches:(htab==='played'?playedMatches:S.matches.filter(m=>m.week===htab)));
 const fxWkMatch=rawFxQ.match(/^(?:h|hafta\s*)?(\d{1,3})$/);
 const list=rawFxQ?allSorted.filter(m=>{
   if(fxWkMatch) return Number(m.week)===Number(fxWkMatch[1]);
   const hn=String((T(m.home_id)||{}).name||'').toLocaleLowerCase('tr-TR');
   const an=String((T(m.away_id)||{}).name||'').toLocaleLowerCase('tr-TR');
   const nt=String(m.note||'').toLocaleLowerCase('tr-TR');
   return hn.includes(rawFxQ)||an.includes(rawFxQ)||nt.includes(rawFxQ)||('hafta '+m.week).includes(rawFxQ);
 }):baseList;
 const mSec=weeks.length?(list.length?`<div class="grid" id="krdFxGrid">${list.map(m=>mcard(m)).join('')}</div>`:`<div class="card empty">${rawFxQ?'🔎 "'+esc(window.__krdFxQuery)+'" ile eşleşen maç bulunamadı.':(htab==='remaining'?'🎉 Tüm maçlar oynandı, kalan maç yok.':(htab==='played'?'Henüz oynanmış maç yok.':'Bu seçimde maç yok.'))}</div>`):'';
 return `${window.krdRenderAdminMaintBanner?window.krdRenderAdminMaintBanner():''}${window.krdRenderAnnouncementBanner?window.krdRenderAnnouncementBanner():''}${window.krdRenderRulesCard?window.krdRenderRulesCard():''}${window.krdIsHiddenSection&&window.krdIsHiddenSection('headlines')?'':headlinesSection()}
 <div class="sh"><h2>Puan Durumu</h2>${S.table.length?'<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="sm" onclick="story={type:\'table\'};render()">📱 Hikâye Kartı</button><button class="sm" onclick="copyTable()">📋 Kopyala</button></div>':''}</div>
 ${st.hasLive?'<div class="live-banner"><span class="tag live">CANLI</span> Devam eden maçların anlık skoruna göre canlı puan durumu gösteriliyor.</div>':''}
 <div class="card tw" style="${st.rows.length?'':'min-height:420px;contain:layout style;'}">${st.rows.length?`<table><thead><tr><th>#<th class="n">Takım<th>O<th>G<th>B<th>M<th>AG<th>YG<th>Av<th>P<th>Son 5</tr></thead><tbody>${st.rows.map((t,i)=>{const fm=formOf(t.id),mv=t.diff>0?`<span class="mv up">▲${t.diff}</span>`:t.diff<0?`<span class="mv dn">▼${Math.abs(t.diff)}</span>`:'';return `<tr style="animation-delay:${i*60}ms"><td><span class="pos">${i+1}</span>${mv}<td class="n"><span class="tlink" style="display:inline-flex;align-items:center;" onclick="event.stopPropagation();if(window.openKrdTeamProfile){window.openKrdTeamProfile(${t.id});}else{selTeam=${t.id};render();}">${badge(t)}<span style="display:inline-flex;flex-direction:column;align-items:flex-start;line-height:1.15;min-width:0;">${champStars(t.name)}<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:170px;">${esc(t.name)}</span></span></span><td>${t.p}<td>${t.w}<td>${t.d}<td>${t.l}<td>${t.gf}<td>${t.ga}<td>${t.gd>0?'+':''}${t.gd}<td class="pts">${t.pts}<td><span class="form">${fm.length?fm.map(x=>`<span class="fb ${x}">${x}</span>`).join(''):'<span class="mut">—</span>'}</span></tr>`}).join('')}</tbody></table>`:`<div class="empty" style="min-height:380px;display:flex;align-items:center;justify-content:center;">${krdLeagueLoaded?'Henüz takım yok.':'⏳ Lig verileri yükleniyor...'}</div>`}</div>
 ${sb.length?`<div class="sh"><h2>Gol & Asist Krallığı</h2></div><div class="card tw"><table><thead><tr><th>#<th class="n">Oyuncu<th class="n">Takım<th>Gol<th>Asist<th>Katkı</tr></thead><tbody>${sb.map((x,i)=>{const tm=T(x.team_id);return `<tr><td><span class="pos">${i+1}</span><td class="n"><b>${esc(x.player)}</b><td class="n">${badge(tm,24)}${esc(tm.name)}<td class="pts">${x.goals}<td>${x.assists}<td><b>${x.goals+x.assists}</b></tr>`}).join('')}</tbody></table></div>`:''}
 ${playoffSection()}
 ${disciplineSection()}
 ${weeks.length?`<div class="sh"><h2>Maçlar & Fikstür</h2><span class="mut" style="font-size:11.5px;">Oynanan: ${playedMatches.length} • Kalan: ${remMatches.length}</span></div><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0 8px;"><div style="position:relative;flex:1;min-width:190px;"><input id="krdFxSearchInp" type="search" value="${esc(window.__krdFxQuery||'')}" placeholder="🔎 Takım veya hafta ara (örn: H3)..." oninput="window.__krdFxQuery=this.value;if(window.krdFilterFixtures)window.krdFilterFixtures(this.value);" style="width:100%;box-sizing:border-box;background:rgba(11,17,14,0.94);color:#f7f5ee;border:1px solid rgba(245,196,81,0.36);border-radius:10px;padding:8px 34px 8px 11px;font-size:12.5px;outline:none;" />${rawFxQ?`<button type="button" onclick="window.__krdFxQuery='';const el=document.getElementById('krdFxSearchInp');if(el){el.value='';el.focus();}if(window.krdFilterFixtures)window.krdFilterFixtures('');else render();" aria-label="Aramayı temizle" style="position:absolute;right:6px;top:50%;transform:translateY(-50%);background:transparent;border:none;color:#fde68a;font-size:15px;font-weight:900;cursor:pointer;padding:2px 6px;">×</button>`:''}</div><span class="tag" id="krdFxCount" style="font-size:11px;display:${rawFxQ?'inline-flex':'none'};">${list.length} maç bulundu</span></div><div class="krd-weeks-bar"><button type="button" data-week="all" class="krd-wk-btn ${htab==='all'&&!rawFxQ?'on':''}" onclick="event.stopPropagation();window.__krdFxQuery='';htab='all';window.__krdLastHtab='all';render()">📋 Tümü (${allSorted.length})</button><button type="button" data-week="remaining" class="krd-wk-btn ${htab==='remaining'&&!rawFxQ?'on':''}" onclick="event.stopPropagation();window.__krdFxQuery='';htab='remaining';window.__krdLastHtab='remaining';render()">⏳ Kalan (${remMatches.length})</button><button type="button" data-week="played" class="krd-wk-btn ${htab==='played'&&!rawFxQ?'on':''}" onclick="event.stopPropagation();window.__krdFxQuery='';htab='played';window.__krdLastHtab='played';render()">✅ Oynanan (${playedMatches.length})</button>${weeks.map(w=>`<button type="button" data-week="${w}" class="krd-wk-btn ${htab===w&&!rawFxQ?'on':''}" onclick="event.stopPropagation();window.__krdFxQuery='';htab=${w};window.__krdLastHtab=${w};render()">H${w}</button>`).join('')}</div>${mSec}`:''}
 <section id="krdChampionsMuseum" class="krd-champions-museum">
  <div id="krdChampionsMuseumSec" class="sh"><h2>${trIcon} Şampiyonlar Müzesi & Onur Geçmişi (${ars.length})</h2></div>
  ${ars.length?`<div class="krd-champions-museum-grid">${ars.map(a=>{const details=archiveCardDetails(a);return `<article class="champ krd-champion-card" onclick="archView=${a.id};render()">
   <div><div class="mut">${esc(a.season)} ŞAMPİYONU</div><b style="font-size:18px;color:var(--y)">${trIcon} ${esc(a.champion)}</b>${details.length?`<div class="krd-champion-details">${details.map(esc).join(' · ')}</div>`:''}</div>
   <span class="tag">Tabloyu Gör →</span>
  </article>`}).join('')}</div>`:`<div class="card mut krd-champion-empty" style="min-height:92px;display:flex;align-items:center;">${krdLeagueLoaded?'👑 Henüz tamamlanmış sezon şampiyonu kaydedilmedi. Sezon bittiğinde tüm şampiyonlar ve yıldızları burada sergilenecek!':'⏳ Şampiyonlar arşivi yükleniyor...'}</div>`}
 </section>
 <p class="mut" style="text-align:center;margin-top:30px"></p>${teamModal()}${storyModal()}${archiveModal()}`}

function login(){if(ME.needsSetup)return `<div class="login"><form class="card" onsubmit="return setup(event)"><h2 style="margin:0">🔐 İlk Kurulum</h2><p class="mut">Sunucu konsolunda yazan kurulum kodunu gir ve ana yönetici için şifre belirle.</p><label>Kurulum kodu<input name="c" required autocomplete="off"></label><label>Yönetici şifresi (en az 8)<input name="p" type="password" minlength="8" required autocomplete="new-password"></label><button class="pri">Yönetici hesabını oluştur</button><a class="mut" href="#/">← Lige dön</a></form></div>`;
 return `<div class="login"><form class="card" onsubmit="return doLogin(event)"><h2 style="margin:0">🔐 Yönetici Girişi</h2><label>Kullanıcı adı<input name="u" required autocomplete="username"></label><label>Şifre<input name="p" type="password" required autocomplete="current-password"></label><button class="pri">Giriş yap</button><a class="mut" href="#/">← Lige dön</a></form></div>`}
const setup=e=>{e.preventDefault();const f=e.target;act(()=>api('POST','/api/admin/setup',{code:f.c.value,password:f.p.value}),'Hesap oluşturuldu');return false};
const doLogin=e=>{
 e.preventDefault();const f=e.target;
 api('POST','/api/admin/login',{username:f.u.value,password:f.p.value}).then(result=>{
  ME={...(ME||{}),admin:true,username:result.username||f.u.value,isPrimary:!!result.isPrimary,perms:Array.isArray(ME&&ME.perms)?ME.perms:[]};
  render();toast('Hoş geldin '+(ME&&ME.username?ME.username:'Yönetici'));
  load().then(()=>render()).catch(error=>{clearWakeBanner();console.error('Giriş sonrası veriler yenilenemedi:',error);toast('Giriş başarılı; veriler güncellenemedi. Yenile ile tekrar deneyin.',1)});
 }).catch(error=>toast(error.message,1));
 return false;
};


let adminSubCount = null;
let adminSubCountFetchedAt = 0;
let adminSubCountRequest = null;
function loadAdminSubCount(){
  if(adminSubCountRequest) return adminSubCountRequest;
  if(adminSubCount !== null && Date.now() - adminSubCountFetchedAt < 30000) return Promise.resolve(adminSubCount);
  const request = fetch('/api/admin/stats')
    .then(r => r.ok ? r.json() : null)
    .then(d => {
      if(!d || !Number.isFinite(Number(d.subscribers))) return;
      adminSubCount = Number(d.subscribers);
      adminSubCountFetchedAt = Date.now();
      const el = document.getElementById('admSubVal');
      if(el) el.textContent = adminSubCount;
    })
    .catch(()=>{})
    .finally(()=>{ if(adminSubCountRequest === request) adminSubCountRequest = null; });
  adminSubCountRequest = request;
  return request;
}
let adminFcmCount = null, adminWebCount = null, adminPushHistory = null, adminPushTeamCounts = {}, adminPushMetaAt = 0, adminPushMetaReq = null;
function _krdFetchJsonTimeout(url, ms=6000){
  const ac = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  const t = ac ? setTimeout(()=>{ try{ ac.abort(); }catch{} }, ms) : null;
  return fetch(url, ac ? { signal: ac.signal, cache: 'no-store' } : { cache: 'no-store' })
    .then(r => r.ok ? r.json() : null)
    .catch(() => null)
    .finally(() => { if(t) clearTimeout(t); });
}
function _applyAdminPushCounters(){
  const fEl = document.getElementById('admFcmVal'), wEl = document.getElementById('admWebVal'), tEl = document.getElementById('admTotVal');
  if(fEl) fEl.textContent = adminFcmCount !== null ? adminFcmCount : '—';
  if(wEl) wEl.textContent = adminWebCount !== null ? adminWebCount : (adminSubCount !== null ? adminSubCount : '—');
  if(tEl) tEl.textContent = (Number(adminFcmCount||0) + Number(adminWebCount ?? adminSubCount ?? 0));
}
function loadAdminPushMeta(force=false){
  if(adminPushMetaReq) return adminPushMetaReq;
  if(!force && adminPushMetaAt && Date.now() - adminPushMetaAt < 20000){
    _applyAdminPushCounters();
    renderAdminPushHistory();
    return Promise.resolve();
  }
  adminPushMetaReq = Promise.all([
    _krdFetchJsonTimeout('/api/fcm/stats'),
    _krdFetchJsonTimeout('/api/admin/push-stats'),
    _krdFetchJsonTimeout('/api/push/history'),
    _krdFetchJsonTimeout('/api/admin/push-teams')
  ]).then(([fcm, web, hist, pTeams])=>{
    if(pTeams && pTeams.ok && pTeams.teams) adminPushTeamCounts = pTeams.teams;
    if(fcm && fcm.ok){ adminFcmCount = Number(fcm.total || 0); }
    if(web && (web.subscribers !== undefined || web.total !== undefined)){ adminWebCount = Number(web.subscribers ?? web.total ?? 0); adminSubCount = adminWebCount; adminSubCountFetchedAt = Date.now(); }
    if(hist && Array.isArray(hist.items)){ adminPushHistory = hist.items; }
    else if(adminPushHistory === null){ adminPushHistory = []; }
    adminPushMetaAt = Date.now();
    _applyAdminPushCounters();
    renderAdminPushHistory();
  }).catch(()=>{
    if(adminPushHistory === null) adminPushHistory = [];
    renderAdminPushHistory();
  }).finally(()=>{ adminPushMetaReq = null; });
  return adminPushMetaReq;
}
function renderAdminPushHistory(){
  const box = document.getElementById('admPushHistList');
  if(!box) return;
  if(!adminPushHistory || !adminPushHistory.length){
    box.innerHTML = '<div style="font-size:12px;color:#94a3b8;padding:8px 0;">Henüz kayıtlı bildirim geçmişi yok.</div>';
    return;
  }
  box.innerHTML = adminPushHistory.slice(0, 6).map(it=>{
    const dt = it.ts || it.time || it.date ? new Date(it.ts || it.time || it.date).toLocaleString('tr-TR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}) : '';
    const fcmN = it.fcmSent !== undefined ? it.fcmSent : (it.fcm ?? null);
    const webN = it.webSent !== undefined ? it.webSent : (it.web ?? null);
    const stats = (fcmN !== null || webN !== null)
      ? `<span style="color:#4ade80">APK ${fcmN??0}</span> • <span style="color:#38bdf8">Web ${webN??0}</span>`
      : `<span>${esc(it.sent ?? it.ok ?? it.count ?? 0)} cihaz</span>`;
    return `<div style="padding:8px 10px;border-radius:10px;background:rgba(15,23,42,0.58);border:1px solid rgba(148,163,184,0.16);display:grid;gap:2px;">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;font-size:12px;">
        <b style="color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(it.title||'Duyuru')}</b>
        <span style="color:#94a3b8;font-size:11px;flex-shrink:0;">${esc(dt)}</span>
      </div>
      <div style="font-size:11.5px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(it.body||'')}</div>
      <div style="font-size:10.5px;color:#94a3b8;">${stats}</div>
    </div>`;
  }).join('');
}
let adminReminderCfg = null;
function loadAdminReminderCfg(){
  fetch('/api/admin/reminders',{credentials:'same-origin',cache:'no-store'})
    .then(r=>r.ok?r.json():null)
    .then(d=>{
      if(!d||!d.ok) return;
      adminReminderCfg = { enabled: Boolean(d.enabled), hour: Number(d.hour??20) };
      const en=document.getElementById('admRemEnabled'), hr=document.getElementById('admRemHour');
      if(en) en.checked = adminReminderCfg.enabled;
      if(hr) hr.value = String(adminReminderCfg.hour);
    }).catch(()=>{});
}
function saveAdminReminderCfg(){
  const enabled = Boolean(document.getElementById('admRemEnabled')?.checked);
  const hour = Number(document.getElementById('admRemHour')?.value||20);
  api('POST','/api/admin/reminders',{enabled,hour}).then(d=>{
    adminReminderCfg = { enabled: Boolean(d.enabled), hour: Number(d.hour) };
    toast(d.enabled ? `⏰ Otomatik hatırlatma her gün ${String(d.hour).padStart(2,'0')}:00 için açıldı` : 'Otomatik hatırlatma kapatıldı');
  }).catch(e=>toast(e.message||'Kaydedilemedi',1));
}
function updatePushPreview(){
  const t = (document.getElementById('admPushTitle')?.value || '📢 KRD Ligi Duyuru').trim();
  const b = (document.getElementById('admPushBody')?.value || 'Mesajınız telefon ekranında bu şekilde görünecek.').trim();
  const img = (document.getElementById('admPushImage')?.value || '').trim();
  const pt = document.getElementById('admPrevTitle'), pb = document.getElementById('admPrevBody'), pi = document.getElementById('admPrevImg');
  if(pt) pt.textContent = t;
  if(pb) pb.textContent = b;
  if(pi){
    if(img.toLowerCase().startsWith('https://')){ pi.src = img; pi.style.display = 'block'; }
    else { pi.removeAttribute('src'); pi.style.display = 'none'; }
  }
  const tc = document.getElementById('admTitleCnt'), bc = document.getElementById('admBodyCnt');
  if(tc) tc.textContent = `${t.length}/60`;
  if(bc) bc.textContent = `${(document.getElementById('admPushBody')?.value||'').length}/200`;
}
function adminNotifyTab(){
  if(adminSubCount === null || Date.now() - adminSubCountFetchedAt >= 30000) loadAdminSubCount();
  setTimeout(()=>{ _applyAdminPushCounters(); renderAdminPushHistory(); loadAdminPushMeta(false); if(!adminReminderCfg) loadAdminReminderCfg(); }, 0);
  const teamOpts = (S.teams||[]).map(t=>{ const c = adminPushTeamCounts && adminPushTeamCounts[String(t.id)]; const lbl = c && c.total ? ` (${c.total} cihaz)` : ''; return `<option value="${t.id}">${esc(t.name)}${lbl}</option>`; }).join('');
  const hourOpts = Array.from({length:24},(_,h)=>`<option value="${h}" ${(adminReminderCfg?adminReminderCfg.hour:20)===h?'selected':''}>${String(h).padStart(2,'0')}:00</option>`).join('');
  const fcmV = adminFcmCount !== null ? adminFcmCount : '—';
  const webV = adminWebCount !== null ? adminWebCount : (adminSubCount !== null ? adminSubCount : '—');
  const totV = (adminFcmCount !== null || adminWebCount !== null || adminSubCount !== null) ? (Number(adminFcmCount||0) + Number(adminWebCount ?? adminSubCount ?? 0)) : '—';
  const tpls = [
    ['⚽ Maçlar Başlıyor','⚽ Maçlar Başlıyor!','Haftanın kritik karşılaşmaları birazdan başlıyor, yerini al!','/#fikstur'],
    ['📊 Puan Durumu','📊 Puan Durumu Güncellendi!','Son skorlar işlendi, güncel puan durumunu ve sıralamayı kontrol et!','/#puan'],
    ['🏆 Şampiyonluk','🏆 Şampiyonluk Haftası!','Zirve yarışı kızıştı! Son hafta maçları ve kupa heyecanı başlıyor.','/#puan'],
    ['🔥 Lider Değişti','🔥 Lider Değişti!','Zirvede yeni lider var! Güncel puan tablosuna hemen göz at.','/#puan'],
    ['⚖️ Hükmen Karar','⚖️ Hükmen 3-0 Kararı','Lig kuralları gereği hükmen 3-0 sonuçlar puan durumuna yansıtıldı.','/#puan'],
    ['⏰ Maç Çağrısı','⏰ Son Çağrı!','Haftanın kalan maçlarını tamamlamak için son saatler, skorları girelim!','/#fikstur'],
    ['🎯 Gol Şov','🎯 Gol Şov Başladı!','Haftanın en gollü maçları ve krallık yarışındaki son durum yayında.','/#puan'],
    ['📅 Yeni Fikstür','📅 Yeni Fikstür Yayınlandı!','Yeni haftanın eşleşmeleri eklendi. Rakibini kontrol et ve maç saatini ayarla.','/#fikstur'],
    ['⚔️ Derbi Günü','⚔️ Derbi Günü!','Bugün zirveyi sarsacak dev derbiler var. Canlı akışı takip etmeyi unutma!','/#fikstur'],
    ['🛠️ Bakım / Güncelleme','🛠️ Sistem Güncellemesi','KRD Ligi uygulamasına yeni özellikler eklendi, kısa bakım sonrası yeniden yayındayız.','/'],
    ['🚨 Disiplin Uyarısı','🚨 Disiplin & Kural Uyarısı','Maç saatine uymayan ve haber vermeyen takımlara Hükmen 3-0 uygulanacaktır.','/'],
    ['🤝 Hazırlık Kuralı','🤝 Hazırlık Maçı Hatırlatması','Hazırlık maçı davetlerini ve özel yazışmaları ana grup yerine DM üzerinden yapalım.','/']
  ];
  const tplBtns = tpls.map(([lbl,t,b,u])=>`<button type="button" onclick="fillPushTpl(${JSON.stringify(t).replace(/"/g,'&quot;')},${JSON.stringify(b).replace(/"/g,'&quot;')},${JSON.stringify(u).replace(/"/g,'&quot;')})">${lbl}</button>`).join('');
  return `<form class="card krd-notif-hub" onsubmit="return sendAdminPush(event)">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding-bottom:10px;border-bottom:1px solid rgba(245,196,81,0.18);">
      <div>
        <b style="font-size:16px;color:#f8fafc;">🔔 Bildirim Komuta Merkezi</b>
        <div style="font-size:11.5px;color:#94a3b8;margin-top:2px;">APK (Firebase) ve Web cihazlarına düzenli, tek tıkla anlık bildirim</div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" class="sm" onclick="window.krdFillWeeklySummaryPush&&window.krdFillWeeklySummaryPush()" style="padding:6px 10px;border-radius:999px;font-size:11px;font-weight:800;border-color:rgba(245,196,81,0.45);color:#fde68a;">📊 Haftanın Özeti</button>
        <button type="button" class="sm" onclick="window.krdCelebrateGoal&&window.krdCelebrateGoal('Ev Sahibi','Deplasman',3,1,'#f5c451','Test kutlaması!')" style="padding:6px 10px;border-radius:999px;font-size:11px;font-weight:800;">🎉 Kutlama Testi</button>
        <button type="button" class="sm" onclick="window.krdToggleGoalFx&&window.krdToggleGoalFx()" style="padding:6px 10px;border-radius:999px;font-size:11px;font-weight:800;">🔊 Ses / Titreşim</button>
        <button type="button" class="sm" onclick="loadAdminPushMeta(true)" style="padding:6px 10px;border-radius:999px;font-size:11px;font-weight:800;">↻ Yenile</button>
      </div>
    </div>
    <div class="krd-notif-kpi">
      <div class="krd-notif-kpi-box em">
        <div style="font-size:10.5px;color:#86efac;font-weight:800;letter-spacing:.3px;">📱 APK (FCM)</div>
        <div id="admFcmVal" style="font-size:20px;font-weight:900;color:#22e08a;margin-top:2px;">${fcmV}</div>
      </div>
      <div class="krd-notif-kpi-box">
        <div style="font-size:10.5px;color:#cbd5e1;font-weight:800;letter-spacing:.3px;">🌐 WEB PUSH</div>
        <div id="admWebVal" style="font-size:20px;font-weight:900;color:#f8fafc;margin-top:2px;">${webV}</div>
      </div>
      <div class="krd-notif-kpi-box gd">
        <div style="font-size:10.5px;color:#fde68a;font-weight:800;letter-spacing:.3px;">📊 TOPLAM</div>
        <div id="admTotVal" style="font-size:20px;font-weight:900;color:#f5c451;margin-top:2px;">${totV}</div>
      </div>
    </div>
    <div>
      <div style="font-size:10.5px;font-weight:800;color:#f5c451;text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px;">⚡ Hızlı Şablonlar</div>
      <div class="krd-notif-tpls">${tplBtns}</div>
    </div>
    <div class="krd-notif-grid">
      <div style="display:grid;gap:10px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;">
          <label style="font-size:11.5px;color:#cbd5e1;font-weight:700;">Hedef Kitle<select id="admPushTarget" style="width:100%;margin-top:4px;padding:8px;">
            <option value="all">Tümü (APK + Web)</option>
            <option value="fcm">Sadece APK (Firebase)</option>
            <option value="web">Sadece Web Tarayıcı</option>
          </select></label>
          <label style="font-size:11.5px;color:#cbd5e1;font-weight:700;">Takım Hedefi<select id="admPushTeam" style="width:100%;margin-top:4px;padding:8px;">
            <option value="">Tüm Lig</option>${teamOpts}
          </select></label>
          <label style="font-size:11.5px;color:#cbd5e1;font-weight:700;">Açılacak Ekran<select id="admPushUrl" style="width:100%;margin-top:4px;padding:8px;">
            <option value="/">Ana Sayfa</option>
            <option value="/#puan">Puan Durumu</option>
            <option value="/#fikstur">Fikstür &amp; Maçlar</option>
            <option value="/#takimlar">Takımlar</option>
            <option value="/#muze">Müze &amp; Şampiyonlar</option>
          </select></label>
        </div>
        <label style="font-size:11.5px;color:#cbd5e1;font-weight:700;">
          <span style="display:flex;justify-content:space-between;"><span>Bildirim Başlığı</span><span id="admTitleCnt" style="color:#94a3b8;font-size:10.5px;">17/60</span></span>
          <input id="admPushTitle" name="title" value="📢 KRD Ligi Duyuru" maxlength="60" oninput="updatePushPreview()" required style="width:100%;margin-top:4px;padding:9px 10px;">
        </label>
        <label style="font-size:11.5px;color:#cbd5e1;font-weight:700;">
          <span style="display:flex;justify-content:space-between;"><span>Duyuru Mesajı</span><span id="admBodyCnt" style="color:#94a3b8;font-size:10.5px;">0/200</span></span>
          <textarea id="admPushBody" name="body" rows="3" maxlength="200" oninput="updatePushPreview()" placeholder="Tüm abonelere gönderilecek mesajı yaz..." required style="width:100%;margin-top:4px;padding:9px 10px;resize:vertical;"></textarea>
        </label>
        <label style="font-size:11.5px;color:#cbd5e1;font-weight:700;">
          <span style="display:flex;justify-content:space-between;align-items:center;gap:6px;"><span>Görsel URL (opsiyonel)</span><span style="display:flex;gap:4px;"><button type="button" onclick="document.getElementById('admPushImage').value='';updatePushPreview()" style="font-size:10px;padding:2px 7px;border-radius:6px;">Yok</button><button type="button" onclick="document.getElementById('admPushImage').value=location.origin+'/icons/icon-512.png';updatePushPreview()" style="font-size:10px;padding:2px 7px;border-radius:6px;">Logo</button></span></span>
          <input id="admPushImage" name="image" placeholder="https://..." oninput="updatePushPreview()" style="width:100%;margin-top:4px;padding:8px 10px;">
        </label>
      </div>
      <div style="display:grid;gap:10px;">
        <div class="krd-notif-preview">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#f5c451;font-weight:800;letter-spacing:.4px;">
            <span>📱 CANLI TELEFON ÖNİZLEME</span><span style="color:#94a3b8;">şimdi</span>
          </div>
          <div id="admPrevTitle" style="font-size:13.5px;font-weight:900;color:#f8fafc;">📢 KRD Ligi Duyuru</div>
          <div id="admPrevBody" style="font-size:12px;color:#cbd5e1;line-height:1.45;">Mesajınız telefon ekranında bu şekilde görünecek.</div>
          <img id="admPrevImg" alt="" style="display:none;width:100%;max-height:140px;object-fit:cover;border-radius:10px;margin-top:4px;border:1px solid rgba(245,196,81,0.22);">
        </div>
        <button class="pri" style="width:100%;padding:12px 14px;border-radius:12px;font-size:13.5px;">🚀 Duyuruyu Yayınla &amp; Bildirim At</button>
        <div style="padding:10px 12px;border-radius:12px;background:rgba(11,17,14,0.82);border:1px solid rgba(245,196,81,0.22);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
          <label style="display:flex;align-items:center;gap:6px;font-size:11.5px;color:#e2e8f0;cursor:pointer;font-weight:700;"><input id="admRemEnabled" type="checkbox" ${adminReminderCfg&&adminReminderCfg.enabled?'checked':''}> ⏰ Günlük Hatırlatma</label>
          <div style="display:flex;align-items:center;gap:6px;"><select id="admRemHour" style="padding:5px 8px;font-size:11.5px;">${hourOpts}</select><button type="button" class="sm" onclick="saveAdminReminderCfg()" style="padding:5px 10px;border-radius:8px;font-size:11px;font-weight:800;">Kaydet</button></div>
        </div>
      </div>
    </div>
    <div style="padding-top:10px;border-top:1px solid rgba(245,196,81,0.16);display:grid;gap:6px;">
      <b style="font-size:12.5px;color:#f5c451;">🕒 Son Gönderilen Bildirimler</b>
      <div id="admPushHistList" style="display:grid;gap:6px;">${adminPushHistory===null?'<div style="font-size:12px;color:#94a3b8;">Yükleniyor...</div>':''}</div>
    </div>
  </form>`;
}
function fillPushTpl(t,b,u){
  const ti=document.getElementById('admPushTitle'), bo=document.getElementById('admPushBody'), ur=document.getElementById('admPushUrl');
  if(ti) ti.value=t; if(bo) bo.value=b; if(ur && u) ur.value=u;
  updatePushPreview();
}
async function sendAdminPush(e){
  e.preventDefault();
  const title=document.getElementById('admPushTitle').value.trim();
  const body=document.getElementById('admPushBody').value.trim();
  const target=document.getElementById('admPushTarget')?.value||'all';
  const teamId=document.getElementById('admPushTeam')?.value||null;
  const url=document.getElementById('admPushUrl')?.value||'/';
  const image=document.getElementById('admPushImage')?.value?.trim()||'';
  const pickedTeam=(teamId && window.S && Array.isArray(window.S.teams)) ? window.S.teams.find(t=>Number(t.id)===Number(teamId)) : null;
  const color=(pickedTeam && pickedTeam.color && /^#[0-9a-f]{6}$/i.test(pickedTeam.color)) ? pickedTeam.color : (window.__krdMyTeamColor || '#F5C451');
  if(!body) return false;
  await act(async()=>{
    const r=await api('POST','/api/admin/announce',{title,body,target,teamId:teamId?Number(teamId):null,url,image,color});
    document.getElementById('admPushBody').value='';
    adminSubCount=r.count;
    adminSubCountFetchedAt=Date.now();
    updatePushPreview();
    loadAdminPushMeta(true);
    const detail = (r.fcmSent!==undefined || r.webSent!==undefined) ? ` (APK: ${r.fcmSent??0}, Web: ${r.webSent??0})` : '';
    toast(`Bildirim: ${r.sent ?? r.count} cihaza ulaştı${detail}` + (r.expired ? `, ${r.expired} eski abonelik temizlendi` : '') + (r.failed ? `, ${r.failed} başarısız` : ''));
  });
  return false;
}
async function quickForfeit(id, hs, aws){
  if(!confirm(`Bu maça ${hs}-${aws} hükmen 3-0 skor işlensin mi?`)) return;
  await act(()=>api('PUT','/api/admin/matches/'+id,{hs,aws,played:1,note:'Hükmen 3-0'}),'Hükmen 3-0 skor işlendi');
}
async function advanceLeagueWeek(nextW){
  const s=S.settings;
  await act(()=>api('PUT','/api/admin/settings',{name:s.name,season:s.season,win:s.win,draw:s.draw,loss:s.loss,week:nextW}),`Aktif hafta H${nextW} olarak güncellendi`);
}


let adminUsersData = null;
let adminUsersDataFetchedAt = 0;
let adminUsersDataRequest = null;
function loadAdminUsersData(force=false){
  if(adminUsersDataRequest) return adminUsersDataRequest;
  if(!force && adminUsersData && Date.now() - adminUsersDataFetchedAt < 30000) return Promise.resolve(adminUsersData);
  const request = fetch('/api/admin/users')
    .then(r => r.ok ? r.json() : null)
    .then(data => {
      if(!data) return;
      adminUsersData = data;
      adminUsersDataFetchedAt = Date.now();
      if(tab === 'yetki' && document.getElementById('app')) render();
    })
    .catch(()=>{})
    .finally(()=>{ if(adminUsersDataRequest === request) adminUsersDataRequest = null; });
  adminUsersDataRequest = request;
  return request;
}
function genStrongPass(len=12){
  const chars='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
  let out='';
  for(let i=0;i<len;i++) out+=chars[Math.floor(Math.random()*chars.length)];
  const inp=document.getElementById('newAdmPass');
  if(inp){ inp.value=out; inp.type='text'; }
  if(navigator.clipboard) navigator.clipboard.writeText(out).catch(()=>{});
  toast('Güçlü şifre oluşturuldu ve kopyalandı!');
}
async function enableAdminDevicePush(enable){
  try {
    if(!enable){
      await act(async()=>{
        await api('POST','/api/admin/push-notify',{enabled:false});
        await loadAdminUsersData(true);
        alert('ℹ️ Yönetici cihaz bildirimi kapatıldı.');
      });
      return;
    }
    if(!('Notification' in window) || !('serviceWorker' in navigator)){
      alert('Bu tarayıcı anlık bildirimleri desteklemiyor. Ana ekrana ekleyip tekrar deneyin.');
      return;
    }
    const perm = await Notification.requestPermission();
    if(perm !== 'granted'){
      alert('Bildirim izni verilmedi. Tarayıcı ayarlarından bildirimlere izin verin.');
      return;
    }
    await navigator.serviceWorker.register('/sw.js');
    const reg = await navigator.serviceWorker.ready;
    const vk = await api('GET','/api/push/key');
    const pubKey = vk && (vk.publicKey || vk.key);
    if(!pubKey){ alert('Sunucu bildirim anahtarı bulunamadı.'); return; }
    const pad = '='.repeat((4 - pubKey.length % 4) % 4);
    const b64 = (pubKey + pad).replace(/-/g,'+').replace(/_/g,'/');
    const raw = atob(b64);
    const arr = new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++) arr[i]=raw.charCodeAt(i);
    let sub = await reg.pushManager.getSubscription();
    if(!sub) sub = await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:arr});
    await act(async()=>{
      await api('POST','/api/admin/push-notify',{enabled:true, sub:sub.toJSON()});
      await loadAdminUsersData(true);
      alert('✅ Harika! Artık başka bir yönetici giriş yaptığında veya değişiklik yaptığında doğrudan bu cihaza bildirim gelecek.');
    });
  } catch(err) {
    alert('Bildirim açılırken hata: ' + (err.message || err));
  }
}
async function saveAdminEmailNotify(e){
  e.preventDefault();
  const email=document.getElementById('admNotifyEmail').value.trim();
  const enabled=document.getElementById('admNotifyEnabled').checked;
  await act(async()=>{
    await api('POST','/api/admin/email-notify',{email,enabled});
    await loadAdminUsersData(true);
    alert(enabled ? '✅ E-posta bildirimi aktif edildi: ' + email : 'ℹ️ E-posta bildirimi kapatıldı.');
  });
  return false;
}
async function addNewAdminUser(e){
  e.preventDefault();
  const u=document.getElementById('newAdmUser').value.trim();
  const p=document.getElementById('newAdmPass').value;
  const perms=Array.from(e.currentTarget.querySelectorAll('.new-adm-perm:checked')).map(el=>el.value);
  await act(async()=>{
    await api('POST','/api/admin/users',{username:u,password:p,perms});
    document.getElementById('newAdmUser').value='';
    document.getElementById('newAdmPass').value='';
    adminUsersData=null; adminUsersDataFetchedAt=0;
  },'Yönetici hesabı kaydedildi');
  return false;
}
async function saveSubAdminPerms(username){
  const row=Array.from(document.querySelectorAll('[data-admin-permissions]')).find(el=>el.dataset.adminPermissions===username);
  if(!row) return;
  const perms=Array.from(row.querySelectorAll('.sub-perm-check:checked')).map(el=>el.value);
  await act(async()=>{
    await api('POST','/api/admin/users/perms',{username,perms});
    adminUsersData=null; adminUsersDataFetchedAt=0;
  },'Yönetici yetkileri güncellendi');
}
async function deleteAdminUser(uname){
  if(!confirm(uname + ' adlı yönetici kaldırılsın mı?')) return;
  await act(async()=>{
    await api('POST','/api/admin/users/delete',{username:uname});
    adminUsersData=null; adminUsersDataFetchedAt=0;
  },'Yönetici kaldırıldı');
}
async function updateAdminSlug(e){
  e.preventDefault();
  const s=document.getElementById('admSlugInput').value.trim();
  await act(async()=>{
    const res=await api('POST','/api/admin/slug',{slug:s});
    adminUsersData=null; adminUsersDataFetchedAt=0;
    location.hash='#/'+res.slug;
  },'Yeni gizli yönetici giriş adresi aktif edildi');
  return false;
}

const ADMIN_PERMISSION_OPTIONS = [
  ['m','⚽ Maçlar'],['cl','🌟 Şampiyonlar Ligi'],['t','👕 Takımlar'],
  ['c','⚖️ Ceza & Puan'],['f','📅 Fikstür'],['sampiyon','🏆 Ligi Bitir & Şampiyonlar'],
  ['s','⚙ Ayarlar'],['kupa','✨ Eklemeler ve Görüntü'],['canli','🔴 Canlı (1-4)'],
  ['bildirim','🔔 Bildirim'],['yetki','🛡️ Yetki & Log'],
  ['maintenance','🛠️ Bakım Modu & Ayarlar'],['access','🔐 Şifreler & Girişler'],['ai','🤖 KRD AI']
];
function renderAdminPermissionChecks(className, permissions, defaults){
  const selected = new Set(Array.isArray(permissions) ? permissions : defaults);
  return ADMIN_PERMISSION_OPTIONS.map(([key,label])=>`<label style="display:flex;align-items:center;gap:6px;min-height:34px;padding:4px 8px;border-radius:6px;background:rgba(30,41,59,0.7);cursor:pointer">
    <input type="checkbox" class="${className}" value="${key}" ${selected.has(key)?'checked':''}> <span>${label}</span>
  </label>`).join('');
}
window.krdHasAdminPermission = function(permission){
  if(typeof ME === 'undefined' || !ME || !ME.admin) return false;
  return ME.isPrimary !== false || (Array.isArray(ME.perms) && ME.perms.includes(permission));
};

window._krdLiveCache = null;
window.getLiveMatches = function(){
  try{
    const raw = (S && S.settings && S.settings.live_matches !== undefined) ? S.settings.live_matches : window._krdLiveCache;
    if(!raw) return Array.isArray(window._krdLiveCache) ? window._krdLiveCache : [];
    const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if(Array.isArray(arr)){ window._krdLiveCache = arr; return arr; }
    return [];
  }catch{ return Array.isArray(window._krdLiveCache) ? window._krdLiveCache : []; }
};
window.pushLiveList = async function(list, msg){
  try{
    window._krdLiveCache = list;
    if(S && S.settings) S.settings.live_matches = JSON.stringify(list);
    render();
    if(typeof renderPublicLiveBar === 'function') renderPublicLiveBar();
    const res = await api('POST', '/api/admin/live-matches', { live: list });
    const finalList = (res && Array.isArray(res.live)) ? res.live : list;
    window._krdLiveCache = finalList;
    if(S && S.settings) S.settings.live_matches = JSON.stringify(finalList);
    render();
    if(typeof renderPublicLiveBar === 'function') renderPublicLiveBar();
    if(msg && typeof toast === 'function') toast(msg);
  }catch(err){
    alert('Canlı Maç Hatası: ' + (err && err.message ? err.message : err));
  }
};
window.addMatchToLive = async function(mid){
  mid = Number(mid);
  if(!mid) return alert('Lütfen listeden bir maç seç.');
  const list = [...window.getLiveMatches()];
  if(list.some(x => Number(x.id) === mid)) return typeof toast === 'function' ? toast('Bu maç zaten canlıda') : null;
  if(list.length >= 4) return alert('Aynı anda en fazla 4 maç canlı olabilir!');
  list.push({ id: mid, hs: 0, aws: 0 });
  await window.pushLiveList(list, 'Maç canlı yayına alındı!');
};
window.updateLiveMatch = async function(mid, dHs, dAws){
  mid = Number(mid);
  const list = window.getLiveMatches().map(x => {
    if(Number(x.id) !== mid) return x;
    return {
      id: mid,
      hs: Math.max(0, (Number(x.hs) || 0) + Number(dHs || 0)),
      aws: Math.max(0, (Number(x.aws) || 0) + Number(dAws || 0))
    };
  });
  await window.pushLiveList(list, 'Canlı skor güncellendi');
};
window.removeLiveMatch = async function(mid, saveToTable){
  mid = Number(mid);
  const list = window.getLiveMatches();
  const item = list.find(x => Number(x.id) === mid);
  const rest = list.filter(x => Number(x.id) !== mid);
  try{
    if(saveToTable && item){
      await api('PUT', '/api/admin/matches/' + mid, { hs: Number(item.hs)||0, aws: Number(item.aws)||0, played: 1 });
      await load();
    }
    await window.pushLiveList(rest, saveToTable ? 'Maç bitirildi ve tabloya işlendi!' : 'Canlı listeden çıkarıldı');
  }catch(err){
    alert('İşlem Hatası: ' + (err && err.message ? err.message : err));
  }
};
function adminLiveTab(){
  const live = window.getLiveMatches();
  const tMap = Object.fromEntries((S.teams||[]).map(t => [t.id, t.name]));
  const unplayed = (S.matches||[]).filter(m => !m.played && !live.some(l => Number(l.id) === Number(m.id)));
  return `<div class="card" style="display:grid;gap:12px">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <b>🔴 Canlı Maç Kontrolü (1 - 4 Maç)</b>
      <span class="mut" style="font-size:12px">Aktif: <b>${live.length} / 4</b></span>
    </div>
    ${live.length ? live.map(l => {
      const m = (S.matches||[]).find(x => Number(x.id) === Number(l.id)) || {};
      return `<div style="padding:10px;border-radius:10px;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.35);display:grid;gap:8px">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:13.5px">
          <span><b>${esc(tMap[m.home_id]||'Ev')}</b> <b style="font-size:17px;color:#f87171;margin:0 8px">${Number(l.hs)||0} - ${Number(l.aws)||0}</b> <b>${esc(tMap[m.away_id]||'Dep')}</b></span>
          <span style="font-size:11px;font-weight:800;color:#fca5a5;">🔴 CANLI</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:space-between">
          <div style="display:flex;gap:4px">
            <button type="button" onclick="window.updateLiveMatch(${Number(l.id)},1,0)">+1 Ev</button>
            <button type="button" onclick="window.updateLiveMatch(${Number(l.id)},-1,0)">-1 Ev</button>
            <button type="button" onclick="window.updateLiveMatch(${Number(l.id)},0,1)">+1 Dep</button>
            <button type="button" onclick="window.updateLiveMatch(${Number(l.id)},0,-1)">-1 Dep</button>
          </div>
          <div style="display:flex;gap:4px">
            <button type="button" class="pri" onclick="window.removeLiveMatch(${Number(l.id)},true)">✅ Bitir & Tabloya İşle</button>
            <button type="button" class="dng" onclick="window.removeLiveMatch(${Number(l.id)},false)">✕ İptal</button>
          </div>
        </div>
      </div>`;
    }).join('') : '<div class="mut" style="font-size:13px">Şu an canlı maç yok. Aşağıdan oynanmamış maçlardan (en fazla 4 adet) canlıya alabilirsin.</div>'}
    <div style="border-top:1px solid rgba(148,163,184,0.2);padding-top:10px">
      <div style="font-size:12px;font-weight:700;margin-bottom:6px">Fikstürden Canlıya Al:</div>
      ${unplayed.length ? `<div class="row">
        <select aria-label="Secim listesi" id="pickLiveMatch">${unplayed.map(m => `<option value="${m.id}">H${m.week}: ${esc(tMap[m.home_id]||'Ev')} vs ${esc(tMap[m.away_id]||'Dep')}</option>`).join('')}</select>
        <button type="button" class="pri" onclick="window.addMatchToLive(document.getElementById('pickLiveMatch').value)">🔴 Canlıya Al</button>
      </div>` : '<div class="mut" style="font-size:12px">Canlıya alınabilecek oynanmamış maç kalmadı.</div>'}
    </div>
  </div>`;
}

function adminSecurityTab(){
  if(!adminUsersData) loadAdminUsersData();
  const d=adminUsersData||{primary:'Yönetici',admins:[],logs:[],adminSlug:(S.settings&&S.settings.admin_slug)||'krd-kontrol'};
  const fullUrl=location.origin + '/#/' + d.adminSlug;
  return `<div style="display:grid;gap:12px">
    <form class="card" style="display:grid;gap:8px" onsubmit="return updateAdminSlug(event)">
      <b>🔐 Gizli Yönetici Giriş Adresi</b>
      <div class="mut" style="font-size:12px">Ana sayfadaki link gizlendi. Sadece bu adresten veya sayfa başlığına 5 kez dokunarak giriş yapılabilir.</div>
      <div class="row">
        <input id="admSlugInput" value="${esc(d.adminSlug)}" placeholder="ornek-gizli-yol" required minlength="4" maxlength="30">
        <button class="pri">Yolu Güncelle</button>
      </div>
      <div style="font-size:11.5px;color:#38bdf8;word-break:break-all">Aktif Giriş Linki: <b>${esc(fullUrl)}</b></div>
    </form>

    <form class="card" style="display:grid;gap:8px" onsubmit="return addNewAdminUser(event)">
      <b>👤 Yeni Yönetici Ekle & Yetki Seç</b>
      <div class="row">
        <input id="newAdmUser" placeholder="Yönetici kullanıcı adı" required minlength="3" maxlength="24">
        <input id="newAdmPass" type="text" placeholder="Şifre" required minlength="4" maxlength="40">
        <button type="button" onclick="genStrongPass(12)">🎲 Şifre Oluştur</button>
        <button class="pri">➕ Ekle</button>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;padding:8px;border-radius:8px;background:rgba(15,23,42,0.55);border:1px solid rgba(56,189,248,0.22);font-size:11.5px">
        <span style="width:100%;color:#7dd3fc;font-weight:700">Verilecek Kontrol Yetkileri:</span>
        <div style="width:100%;display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));align-items:stretch;gap:6px">
          ${renderAdminPermissionChecks('new-adm-perm',null,['m','t','c','f','canli'])}
        </div>
      </div>
      <div style="margin-top:6px;display:grid;gap:8px">
        <div style="font-size:12px;padding:8px 10px;background:rgba(34,197,94,0.14);border:1px solid rgba(34,197,94,0.35);border-radius:8px;display:flex;justify-content:space-between">
          <span>👑 <b>${esc(d.primary)}</b> (Ana Kurucu Yönetici — Tam Yetki)</span>
          <span class="mut" style="font-size:11px">Korumalı</span>
        </div>
        ${(d.admins||[]).map(a=>{
          const uSafe=esc(a.username).replace(/'/g,'');
          const pArr=Array.isArray(a.perms)?a.perms:['m','t','c','f','canli'];
          return `<div style="font-size:12px;padding:8px 10px;background:rgba(15,23,42,0.6);border:1px solid rgba(148,163,184,0.2);border-radius:9px;display:grid;gap:6px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span>🛡️ <b>${esc(a.username)}</b></span>
              <div style="display:flex;gap:6px">
                <button type="button" class="pri" style="padding:3px 9px;font-size:11px" onclick="saveSubAdminPerms('${uSafe}')">💾 Yetkileri Kaydet</button>
                <button type="button" class="dng" style="padding:3px 8px;font-size:11px" onclick="deleteAdminUser('${uSafe}')">Kaldır</button>
              </div>
            </div>
            <div data-admin-permissions="${esc(a.username)}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));align-items:stretch;gap:6px;font-size:11px">
              ${renderAdminPermissionChecks('sub-perm-check',pArr,[])}
            </div>
          </div>`;
        }).join('')}
      </div>
    </form>

    <div class="card" style="display:grid;gap:10px;border-color:rgba(56,189,248,0.4)">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
        <b>🔔 Ana Yönetici Anlık Bildirim Merkezi (Telefon Push + E-Posta)</b>
        <button type="button" class="sm" onclick="testUnifiedAdminNotify()">🧪 Test Gönder</button>
      </div>
      <div class="mut" style="font-size:12px">Başka bir yönetici (<b>mirror</b> vb.) giriş yaptığında veya değişiklik yaptığında hem cihazına Push bildirimi hem de e-posta adresine anında rapor gönderilir.</div>

      <div style="padding:8px 10px;border-radius:8px;background:rgba(15,23,42,0.55);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
        <span style="font-size:12px">📲 <b>Telefon / Cihaz Push:</b> <span style="color:#6ee7b7">${d.pushNotify&&d.pushNotify.enabled ? '✅ Aktif ('+(d.pushNotify.deviceCount||1)+' cihaz)' : '⚪ Kapalı'}</span></span>
        <div style="display:flex;gap:6px">
          <button type="button" class="sm pri" onclick="enableAdminDevicePush(true)">📲 Cihazı Bağla</button>
          ${d.pushNotify&&d.pushNotify.enabled ? '<button type="button" class="sm dng" onclick="enableAdminDevicePush(false)">Kapat</button>' : ''}
        </div>
      </div>

      <form style="display:grid;gap:6px;padding:8px 10px;border-radius:8px;background:rgba(15,23,42,0.55)" onsubmit="return saveAdminEmailNotify(event)">
        <div class="row">
          <input id="admNotifyEmail" type="email" value="${esc((d.emailNotify&&d.emailNotify.email)||'')}" placeholder="Bildirim alacak e-posta (ornek@gmail.com)" style="flex:1;min-width:180px">
          <label style="display:flex;align-items:center;gap:5px;font-size:12px;cursor:pointer">
            <input id="admNotifyEnabled" type="checkbox" ${d.emailNotify&&d.emailNotify.enabled?'checked':''}> E-Posta Aktif
          </label>
          <button class="sm pri">💾 Kaydet</button>
        </div>
        <div class="mut" style="font-size:11px">Not: Render'da <code>SMTP_USER</code> + <code>SMTP_PASS</code> (Gmail Uygulama Şifresi) veya <code>RESEND_API_KEY</code> eklendiğinde e-posta da otomatik gider; ekli değilse Push bildirimi tek başına çalışmaya devam eder.</div>
      </form>
    </div>

    <div class="card" style="display:grid;gap:6px">
      <b>📋 Yönetici İşlem, Giriş & Çıkış Kayıtları</b>
      <div style="max-height:220px;overflow-y:auto;display:grid;gap:4px">
        ${(d.logs||[]).length ? d.logs.map(l=>`<div style="font-size:11.5px;padding:5px 8px;background:rgba(15,23,42,0.45);border-radius:6px;display:flex;justify-content:space-between;gap:8px">
          <span><b>${esc(l.user)}</b> — ${esc(l.action)}</span>
          <span class="mut">${new Date(l.time).toLocaleString('tr-TR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})} (${esc(l.ip)})</span>
        </div>`).join('') : '<div class="mut" style="font-size:12px">Henüz giriş-çıkış kaydı yok.</div>'}
      </div>
    </div>
  </div>`;
}

function panel(){const weeks=[...new Set(S.matches.map(m=>m.week))].sort((a,b)=>a-b);if(!wk||!weeks.includes(wk))wk=+S.settings.week&&weeks.includes(+S.settings.week)?+S.settings.week:weeks[0]||1;
const allTabs=[['m','⚽ Maçlar'],['cl','🌟 Şampiyonlar Ligi'],['t','👕 Takımlar'],['c','🏛️ KRD Federasyonu'],['f','📅 Fikstür'],['sampiyon','🏆 Ligi Bitir & Şampiyonlar'],['s','⚙ Ayarlar'],['kupa','✨ Kupa & Görüntü'],['canli','🔴 Canlı (1-4)'],['bildirim','🔔 Bildirim'],['yetki','🛡️ Yetki & Log']];
const allowedSet = (ME && ME.isPrimary === false && Array.isArray(ME.perms)) ? new Set(ME.perms) : null;
const tabs = (allowedSet ? allTabs.filter(([k]) => allowedSet.has(k)) : allTabs).filter(([k], idx, arr) => arr.findIndex(x => x[0] === k) === idx);
if (tabs.length && !tabs.some(([k]) => k === tab)) { tab = tabs[0][0]; }
let c='';
 if(tab==='cl')c=adminClTab();else if(tab==='canli')c=adminLiveTab();else if(tab==='yetki')c=adminSecurityTab();else if(tab==='bildirim')c=adminNotifyTab();else if(tab==='kupa')c=adminExtrasTab();else if(tab==='m')c=`<div class="tabs">${weeks.map(w=>`<button class="${w===wk?'on':''}" onclick="wk=${w};render()">H${w}</button>`).join('')}</div>${(()=>{const wm=S.matches.filter(m=>m.week===wk);const unp=wm.filter(m=>!m.played);const nextW=weeks.find(w=>w>wk);let bar='';if(wm.length&&!unp.length&&nextW&&+S.settings.week===wk){bar=`<div class="card row" style="justify-content:space-between;margin-bottom:10px;border-color:rgba(34,197,94,0.4)"><span>✅ H${wk} maçlarının tamamı oynandı!</span><button type="button" class="pri" onclick="advanceLeagueWeek(${nextW})">⏭ Haftayı H${nextW} Yap</button></div>`;}return bar;})()}${S.matches.some(m=>m.week===wk)?`<div class="grid">${S.matches.filter(m=>m.week===wk).map(m=>mcard(m,1)).join('')}</div>`:'<div class="card empty">Bu haftada maç yok. Aşağıdan ekle ya da fikstür oluştur.</div>'}
 <div class="sh"><h2>Maç Ekle</h2></div><form class="card row" onsubmit="return addM(event)"><input name="w" type="number" min="1" value="${wk}" title="Hafta"><select aria-label="Secim listesi" name="h">${S.teams.map(t=>`<option value="${t.id}">${esc(t.name)}`).join('')}</select><select aria-label="Secim listesi" name="a">${S.teams.map((t,i)=>`<option value="${t.id}" ${i==1?'selected':''}>${esc(t.name)}`).join('')}</select><button class="pri">Ekle</button></form>${goalModal()}`;
 if(tab==='t')c=`<div class="card row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;border-color:rgba(56,189,248,.4)"><span><b>🎨 Takım Emojileri & Logoları</b> — Renge ek olarak emoji veya logo resmi ekleyebilirsin.</span><button type="button" class="sm pri" onclick="window.krdOpenAdminProSuite&&window.krdOpenAdminProSuite('logos')">🎨 Logoları Düzenle</button></div><form class="card row" onsubmit="return addT(event)"><input name="n" placeholder="Takım adı" required maxlength="40"><input name="s" placeholder="Kısa ad" maxlength="4" style="max-width:100px"><input name="c" type="color" value="#22c55e"><button class="pri">Takım ekle</button></form><div class="grid" style="margin-top:12px">${S.teams.map(t=>`<form class="card row" onsubmit="return editT(event,${t.id})">${badge(t)}<input name="n" value="${esc(t.name)}" required maxlength="40"><input name="s" value="${esc(t.short||'')}" maxlength="4" style="max-width:80px"><input name="c" type="color" value="${esc(t.color)}"><button type="button" class="sm" title="Emoji / Logo" onclick="window.krdOpenTeamLogoQuick&&window.krdOpenTeamLogoQuick(${t.id})">🎨</button><button>💾</button><button type="button" class="dng" onclick="delT(${t.id},'${esc(t.name).replace(/'/g,'')}')">🗑</button></form>`).join('')||'<div class="card empty">Takım yok.</div>'}</div>`;
 if(tab==='c'){
  const list=getPenalties().slice().reverse();
  const _wOpts=(S.teams||[]).map(t=>{
    const rem=(S.matches||[]).filter(m=>!m.played&&(Number(m.home_id)===Number(t.id)||Number(m.away_id)===Number(t.id))).length;
    return `<option value="${t.id}">${esc(t.name)} (Kalan: ${rem} maç)</option>`;
  }).join('');
  const fedNeg=list.filter(x=>Number(x.pts)<0).reduce((a,b)=>a+Number(b.pts),0);
  const fedPos=list.filter(x=>Number(x.pts)>0).reduce((a,b)=>a+Number(b.pts),0);
  const fedWarn=list.filter(x=>Number(x.pts)===0).length;
  const teamStats=(S.teams||[]).map(t=>{
    const tRecs=list.filter(x=>Number(x.team_id)===Number(t.id));
    const net=tRecs.reduce((a,b)=>a+(Number(b.pts)||0),0);
    const negCnt=tRecs.filter(x=>Number(x.pts)<0).length;
    const status=tRecs.length===0?'Temiz':net<=-5||negCnt>=2?'Disiplinli':net<0?'Takipte':net>0?'Örnek':'Uyarılı';
    const stCol=status==='Temiz'?'#4ade80':status==='Örnek'?'#38bdf8':status==='Disiplinli'?'#f87171':'#fbbf24';
    return {t,cnt:tRecs.length,net,negCnt,status,stCol};
  }).sort((a,b)=>a.net-b.net||b.cnt-a.cnt);
  const cleanCnt=teamStats.filter(x=>x.negCnt===0).length;
  const curFilter=window.krdFedFilter||'all';
  const curSearch=(window.krdFedSearch||'').toLowerCase().trim();
  const filteredList=list.filter(x=>{
    const pts=Number(x.pts)||0;
    const meta=krdFedCatMeta(x);
    if(curFilter==='neg'&&pts>=0)return false;
    if(curFilter==='warn'&&pts!==0)return false;
    if(curFilter==='pos'&&pts<=0)return false;
    if(curFilter==='hukmen'&&meta.k!=='hukmen')return false;
    if(curSearch){
      const tm=T(x.team_id)||{name:x.team||''};
      const hay=`${tm.name} ${x.reason||''} ${x.sanction||''} ${x.decNo||''}`.toLowerCase();
      if(!hay.includes(curSearch))return false;
    }
    return true;
  });
  const _cezaExtras=`<div id="krdAdminMasterBox" class="card" style="border:1px solid rgba(244,63,94,0.45)!important;background:linear-gradient(135deg,rgba(136,19,55,0.22),rgba(15,23,42,0.96))!important;margin-top:12px;">
    <h3 style="margin:0 0 6px 0;color:#fda4af;">🚫 Tek Tuşla Ligden Çekme (Kalan Maçları 3-0 Hükmen Yap)</h3>
    <p class="mut" style="font-size:12.5px;margin:0 0 10px 0;">Takımı silmeden geçmiş maç ve gollerini korur; kalan tüm maçlarını rakiplerine otomatik <b>3-0 hükmen</b> yazar.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding-bottom:12px;margin-bottom:12px;border-bottom:1px solid rgba(148,163,184,0.18);">
      <select id="krdWithdrawTeamSel" style="flex:1;min-width:180px;">${_wOpts}</select>
      <button type="button" id="krdWithdrawBtn" onclick="window.krdWithdrawTeamForfeit()" style="background:linear-gradient(135deg,#e11d48,#be123c);color:#fff;border:none;padding:9px 14px;border-radius:10px;font-weight:700;cursor:pointer;">🚫 Kalan Maçları 3-0 Hükmen Yap</button>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
      <button type="button" onclick="window.krdDownloadBackupJson()" style="background:linear-gradient(135deg,#059669,#10b981);color:#fff;border:none;padding:9px 14px;border-radius:10px;font-weight:700;cursor:pointer;">💾 Tüm Lig Verisini Yedekle (.JSON)</button>
      <span class="mut" style="font-size:12px;">Takımlar, skorlar ve ayarlar tek dosyada iner.</span>
    </div>
  </div>`;
  c=`<div class="card" style="display:grid;gap:10px;margin-bottom:10px;border:1px solid rgba(250,204,21,.4);background:linear-gradient(135deg,rgba(15,23,42,.97),rgba(30,27,75,.72));">
   <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
    <div>
     <div style="font-size:16px;font-weight:900;color:#fde047;">🏛️ KRD FEDERASYONU GENEL MERKEZİ</div>
     <div class="mut" style="font-size:11.5px;">Disiplin Kurulu • Hükmen Karar Masası • Takım Sicil & Resmi Duyuru</div>
    </div>
    <span class="tag" style="background:rgba(250,204,21,.15);color:#fde047;border:1px solid rgba(250,204,21,.35);font-weight:800;">26 Hazır Şablon</span>
   </div>
   <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:8px;">
    <div style="padding:7px 8px;border-radius:8px;background:rgba(2,6,23,.58);text-align:center;"><div class="mut" style="font-size:10px;">TOPLAM KARAR</div><b style="font-size:17px;color:#fde047;">${list.length}</b></div>
    <div style="padding:7px 8px;border-radius:8px;background:rgba(2,6,23,.58);text-align:center;"><div class="mut" style="font-size:10px;">CEZA PUANI</div><b style="font-size:17px;color:#f87171;">${fedNeg}</b></div>
    <div style="padding:7px 8px;border-radius:8px;background:rgba(2,6,23,.58);text-align:center;"><div class="mut" style="font-size:10px;">UYARI / TEKRAR</div><b style="font-size:17px;color:#fbbf24;">${fedWarn}</b></div>
    <div style="padding:7px 8px;border-radius:8px;background:rgba(2,6,23,.58);text-align:center;"><div class="mut" style="font-size:10px;">ÖDÜL PUANI</div><b style="font-size:17px;color:#4ade80;">+${fedPos}</b></div>
    <div style="padding:7px 8px;border-radius:8px;background:rgba(2,6,23,.58);text-align:center;"><div class="mut" style="font-size:10px;">TEMİZ SİCİL</div><b style="font-size:17px;color:#38bdf8;">${cleanCnt}/${S.teams.length}</b></div>
   </div>
   <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
    <span class="mut" style="font-size:11px;font-weight:700;">Hızlı Şablon:</span>
    <button type="button" class="xs" onclick="window.krdFedQuick('hukmen3')">🏳️ Hükmen 3-0</button>
    <button type="button" class="xs" onclick="window.krdFedQuick('kufur')">🤬 Küfür -5</button>
    <button type="button" class="xs" onclick="window.krdFedQuick('kol_ihlal')">📵 Kol İhlali -6</button>
    <button type="button" class="xs" onclick="window.krdFedQuick('uyari')">🟨 Uyarı</button>
    <button type="button" class="xs" onclick="window.krdFedQuick('mactekrar')">🔄 Maç Tekrarı</button>
    <button type="button" class="xs" onclick="window.krdFedQuick('fairplay')">🤝 Fair-Play +2</button>
   </div>
  </div>
  <form id="krdFedForm" class="card" style="display:grid;gap:10px" onsubmit="return addPenalty(event)">
   <b>⚖️ Disiplin Kurulu — Yeni Karar / Ceza / Ödül Yayınla</b>
   <div class="row">
    <label>Takım<select aria-label="Secim listesi" name="team_id">${S.teams.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label>
    <label>Kategori<select aria-label="Secim listesi" name="cat">
     <option value="ceza">⚖️ Disiplin / Ceza</option>
     <option value="hukmen">🏳️ Hükmen Karar</option>
     <option value="uyari">🟨 Resmi Uyarı</option>
     <option value="tekrar">🔄 Maç Tekrarı</option>
     <option value="odul">🏅 Ödül / Fair-Play</option>
    </select></label>
    <label style="max-width:110px">Hafta<input name="week" type="number" min="1" placeholder="Ops."></label>
    <label style="max-width:120px">Puan (+/-)<input name="pts" type="number" value="-3" required></label>
   </div>
   <label>Federasyon Karar Şablonu (26 Hazır Karar)<select aria-label="Secim listesi" onchange="applyPreset(this)">
    <option value="">-- Özel Karar Yaz --</option>
    <optgroup label="🏳️ Maç & Hükmen Kararları">
     <option value="hukmen3">🏳️ Hükmen 3-0 Mağlubiyet (-3 Puan)</option>
     <option value="kacma">🏃 Maçtan Kaçma / Terk (-3 Puan)</option>
     <option value="gecgelme3">⛔ Tekrarlayan Maça Çıkmama (-3 Puan)</option>
     <option value="ss_yok">📸 Skor / Ekran Görüntüsü Göndermeme (-1 Puan)</option>
     <option value="hatali_skor">📝 Hatalı Skor Bildirimi (-2 Puan)</option>
     <option value="gecikme">⏰ Maç Saatine Uymama 15+ Dk (-1 Puan)</option>
     <option value="mactekrar">🔄 Maç Tekrarı Kararı (0 Puan)</option>
    </optgroup>
    <optgroup label="⚖️ Disiplin & Davranış İhlalleri">
     <option value="kufur">🤬 Küfür / Hakaret / Alay (-5 Puan)</option>
     <option value="agir_hakaret">🚫 Aileye / Kişiliğe Ağır Hakaret (-6 Puan)</option>
     <option value="tiktok_kiskirtma">💬 TikTok / Sohbet Kışkırtma (-2 Puan)</option>
     <option value="itiraz">🗣️ Federasyon Kararına Uygunsuz İtiraz (-1 Puan)</option>
     <option value="kirmizi">🟥 Kırmızı Kart / Kasıtlı Ağır Faul (-2 Puan)</option>
     <option value="cift_sari">🟨 Çift Sarı Kart Birikimi (-1 Puan)</option>
     <option value="sportmen">😤 Sportmenlik Dışı / Vakit Geçirme (-2 Puan)</option>
     <option value="uyari">🟨 Sarı Kart / Resmi Uyarı (0 Puan)</option>
     <option value="gozetim">👁️ Denetimli Gözetim Kararı (0 Puan)</option>
    </optgroup>
    <optgroup label="🛡️ Hile, Şike & Teknik Kurallar">
     <option value="kol_ihlal">📵 Gamepad / Kol Kullanımı — Telefon Kuralı (-6 Puan)</option>
     <option value="hile3">🚨 Hile / Kural İhlali (-3 Puan)</option>
     <option value="hile6">⛔ Ağır Hile / Şike / Danışıklı Maç (-6 Puan)</option>
     <option value="hesap_paylas">👥 Hesap Paylaşımı / Başkasını Oynatma (-5 Puan)</option>
     <option value="lag_hile">📶 Kasıtlı Bağlantı Kesme / Lag Hilesi (-4 Puan)</option>
     <option value="kadro_ihlal">📋 Kural Dışı Kadro / Yasaklı Oyuncu (-2 Puan)</option>
     <option value="ihrac">🚫 Ligden İhraç Kararı (-6 Puan)</option>
    </optgroup>
    <optgroup label="🏅 Ödül, Fair-Play & Teşvik">
     <option value="fairplay">🤝 Fair-Play Ödülü (+2 Puan)</option>
     <option value="centilmen">✨ Haftanın Centilmen Takımı (+1 Puan)</option>
     <option value="bonus">🌟 Özel Performans Bonusu (+3 Puan)</option>
    </optgroup>
   </select></label>
   <div class="row">
    <label>Gerekçe / Karar Metni<input name="reason" placeholder="Örn: Hükmen karar, küfür, kol ihlali, maç tekrarı, fair-play..." required maxlength="140"></label>
    <label>Ek Yaptırım / Not (İsteğe bağlı)<input name="sanction" placeholder="Örn: Son uyarı, 1 hafta gözetim..." maxlength="90"></label>
   </div>
   <button class="pri">🏛️ Kararı Yayınla ve Puan Durumuna Yansıt</button>
  </form>
  <form class="card" style="display:grid;gap:8px;margin-top:10px;border:1px solid rgba(56,189,248,.32);" onsubmit="return window.krdFedSaveAnnounce(event)">
   <b>📢 Federasyon Resmi Duyurusu (Ana Sayfa Bandı)</b>
   <div class="row">
    <input name="announce" value="${esc((S.settings&&S.settings.announce)||'')}" placeholder="Örn: 4. sezon maçları Pazar 22:00 son tarih. Sadece telefon ile oynanır." style="flex:1;min-width:200px" maxlength="200">
    <button class="sm pri">Yayınla</button>
   </div>
  </form>
  <div class="sh"><h2>📊 Takım Disiplin & Sicil Tablosu</h2><span class="mut">${teamStats.length} takım</span></div>
  <div class="card" style="overflow-x:auto;">
   <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
    <thead><tr style="border-bottom:1px solid rgba(148,163,184,.2);text-align:left;"><th style="padding:6px;">Takım</th><th style="padding:6px;text-align:center;">Karar</th><th style="padding:6px;text-align:center;">Net Puan</th><th style="padding:6px;text-align:right;">Sicil Durumu</th></tr></thead>
    <tbody>${teamStats.map(r=>`<tr style="border-bottom:1px solid rgba(148,163,184,.1);">
     <td style="padding:6px;"><span style="display:inline-flex;align-items:center;gap:6px;">${badgePure(r.t,20)}<b>${esc(r.t.name)}</b></span></td>
     <td style="padding:6px;text-align:center;">${r.cnt}</td>
     <td style="padding:6px;text-align:center;font-weight:900;color:${r.net<0?'#f87171':r.net>0?'#4ade80':'#cbd5e1'}">${r.net>0?'+'+r.net:r.net}P</td>
     <td style="padding:6px;text-align:right;"><span class="tag" style="color:${r.stCol};border-color:${r.stCol}55;font-weight:800;">${r.status}</span></td>
    </tr>`).join('')}</tbody>
   </table>
  </div>
  <div class="sh"><h2>📋 Uygulanan Karar Geçmişi (${filteredList.length}/${list.length})</h2></div>
  <div class="card" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
   <button type="button" class="xs ${curFilter==='all'?'pri':''}" onclick="window.krdFedFilter='all';render()">Tümü (${list.length})</button>
   <button type="button" class="xs ${curFilter==='neg'?'pri':''}" onclick="window.krdFedFilter='neg';render()">⚖️ Cezalar</button>
   <button type="button" class="xs ${curFilter==='hukmen'?'pri':''}" onclick="window.krdFedFilter='hukmen';render()">🏳️ Hükmen</button>
   <button type="button" class="xs ${curFilter==='warn'?'pri':''}" onclick="window.krdFedFilter='warn';render()">🟨 Uyarı / Tekrar</button>
   <button type="button" class="xs ${curFilter==='pos'?'pri':''}" onclick="window.krdFedFilter='pos';render()">🏅 Ödüller</button>
   <input value="${esc(window.krdFedSearch||'')}" oninput="window.krdFedSearch=this.value;render()" placeholder="Takım veya gerekçe ara..." style="flex:1;min-width:150px;padding:6px 10px;">
  </div>
  <div style="display:grid;gap:8px">${filteredList.length?filteredList.map(x=>{
   const tm=T(x.team_id)||{name:x.team||('Takım #'+(x.team_id||'?')),short:'?',color:'#64748b'},pts=Number(x.pts)||0;
   const meta=krdFedCatMeta(x);
   return `<div class="card row" style="justify-content:space-between;border-left:3px solid ${meta.col};">
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
     <span class="tag" style="color:${meta.col};border-color:${meta.col}55;font-size:10.5px;">${meta.ico} ${meta.lbl}</span>
     ${badgePure(tm,24)}<b>${esc(tm.name)}</b>
     <span style="font-weight:900;color:${meta.col}">${pts>0?'+'+pts:pts}P</span>
     <span>— ${esc(x.reason)}</span>
     ${x.sanction?`<span class="tag">${esc(x.sanction)}</span>`:''}
     ${x.week?`<span class="tag">H${esc(x.week)}</span>`:''}
     <span class="mut" style="font-size:11px">${x.decNo?`#${esc(x.decNo)} · `:''}(${esc(x.date||'')})</span>
    </div>
    <button type="button" class="xs dng" onclick="delPenalty(${x.id})">Geri Al / Sil</button>
   </div>`;
  }).join(''):'<div class="card empty">Bu filtreye uygun federasyon kararı bulunamadı.</div>'}${_cezaExtras}</div>`;
 }
 if(tab==='sampiyon'){
  const tbl = Array.isArray(S.table) && S.table.length ? S.table : [];
  const curS = (S.settings && S.settings.season) || '2026 Sezonu';
  const top1 = tbl[0] ? tbl[0].name : '';
  const top2 = tbl[1] ? tbl[1].name : '';
  const top3 = tbl[2] ? tbl[2].name : '';
  c = `<div class="card" style="display:grid;gap:12px;border:1px solid rgba(250,204,21,.45);background:linear-gradient(135deg,rgba(30,27,75,.75),rgba(15,23,42,.95));">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
      <div>
        <h3 style="margin:0;color:#fde047;">🏆 Ligi Bitir & Şampiyonu İlan Et</h3>
        <div class="mut" style="font-size:12px;">Mevcut Sezon: <b>${esc(curS)}</b> • Oynanan Maç: <b>${(S.matches||[]).filter(m=>m.played).length}/${(S.matches||[]).length}</b></div>
      </div>
      ${top1 ? `<span class="tag" style="background:rgba(250,204,21,.18);color:#fde047;border:1px solid rgba(250,204,21,.45);font-weight:900;">👑 Güncel Lider: ${esc(top1)} (${tbl[0].pts} P)</span>` : ''}
    </div>
    ${tbl.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;background:rgba(2,6,23,.65);padding:10px;border-radius:10px;border:1px solid rgba(148,163,184,.2);">
      <div><span style="color:#facc15;font-weight:900;">🥇 1. Sıra:</span> <b>${esc(top1||'-')}</b> <span class="mut">(${tbl[0].pts} P • AV ${tbl[0].gd>=0?'+':''}${tbl[0].gd})</span></div>
      <div><span style="color:#cbd5e1;font-weight:800;">🥈 2. Sıra:</span> <b>${esc(top2||'-')}</b> <span class="mut">(${tbl[1]?.pts??0} P • AV ${(tbl[1]?.gd??0)>=0?'+':''}${tbl[1]?.gd??0})</span></div>
      <div><span style="color:#d97706;font-weight:800;">🥉 3. Sıra:</span> <b>${esc(top3||'-')}</b> <span class="mut">(${tbl[2]?.pts??0} P • AV ${(tbl[2]?.gd??0)>=0?'+':''}${tbl[2]?.gd??0})</span></div>
    </div>` : ''}
    <form style="display:grid;gap:10px;" onsubmit="return window.krdFinishSeasonNow(event)">
      <div class="row">
        <label style="flex:1;min-width:190px;">Arşivlenecek Sezon Adı<input name="archiveSeason" value="${esc(curS)}" required></label>
        <label style="flex:1;min-width:190px;">Şampiyon Kulüp (Resmi Puan Sırası)<select name="champion">${tbl.map((r,idx)=>`<option value="${esc(r.name)}" ${idx===0?'selected':''}>${idx+1}. ${esc(r.name)} — ${r.pts} P (O:${r.p}, AV:${r.gd>=0?'+':''}${r.gd})</option>`).join('')}</select></label>
      </div>
      <div class="row">
        <label style="flex:1;min-width:220px;">Yeni Başlayacak Sezon Adı<input name="nextSeason" value="KRD 2026 • Yeni Sezon" placeholder="Örn: KRD 2026 • 2. Sezon" required></label>
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap;">
        <button type="submit" class="pri" style="background:linear-gradient(135deg,#b45309,#4338ca)!important;color:#fef08a!important;border:1px solid #facc15!important;font-weight:900;">🏆 Ligi Bitir, Şampiyonu Kaydet & Yeni Sezona Geç</button>
        <button type="button" class="sm" onclick="window.krdArchiveOnlyNow(this.form, this)">👑 Maçları Silmeden Sadece Şampiyonu Müzeye Ekle</button>
      </div>
    </form>
  </div>
  <div class="sh"><h2>📜 Şampiyonlar Müzesi Geçmişi (${(S.archives||[]).length} Sezon)</h2></div>
  ${(S.archives||[]).length ? `<div style="display:grid;gap:8px;">${S.archives.map(a=>`<div class="card row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
    <div><span class="tag" style="color:#fde047;">${esc(a.season)}</span> <b style="font-size:15px;color:#fff;margin-left:6px;">🥇 ${esc(a.champion)}</b> ${a.archived_at?`<span class="mut" style="font-size:11px;margin-left:6px;">(${new Date(a.archived_at).toLocaleDateString('tr-TR')})</span>`:''}</div>
    <div style="display:flex;gap:6px;"><button type="button" class="xs" onclick="archView=${a.id};render()">📊 Tabloyu Gör</button><button type="button" class="xs dng" onclick="delArch(${a.id})">Sil</button></div>
  </div>`).join('')}</div>` : '<div class="card mut">Henüz arşivlenmiş şampiyon bulunmuyor. Yukarıdan mevcut sezonu bitirip şampiyonu ekleyebilirsin.</div>'}`;
}
if(tab==='f')c=`<div class="card" style="display:grid;gap:10px"><b>Otomatik Fikstür</b><p class="mut" style="margin:0">Tüm takımlar birbiriyle oynar. Mevcut (oynanmamış) fikstürün yerine yenisi yazılır; oynanmış maç varsa engellenir.</p><div class="row"><button class="pri" onclick="fx(false)">Tek devre</button><button class="pri" onclick="fx(true)">Çift devre</button></div></div>
 <div class="sh"><h2>Yeni Sezon</h2></div><form class="card" style="display:grid;gap:8px" onsubmit="return ns(event)"><input name="n" value="KRD 2026 • 1. SEZON" placeholder="Yeni sezon adı (örn. KRD 2026 • 1. SEZON)" required><div class="row"><button type="submit" class="pri">🏆 Mevcut Sezonu Arşivle ve Yeni Sezona Geç</button><button type="button" class="dng" onclick="nsSkip(this.form)">🚫 Bu Sezonu Saymadan Sıfırla & Yeni Sezona Geç</button></div></form><p class="mut">Mevcut sezonun şampiyonu ve puan durumu Şampiyonlar Müzesi'ne kaydedilir, takımlar korunur ve yeni fikstür için maçlar temizlenir.</p>
 ${(S.archives||[]).length?`<div class="sh"><h2>Arşivlenen Sezonlar (${(S.archives||[]).length})</h2></div><div style="display:grid;gap:8px">${S.archives.map(a=>`<div class="card row"><span><b>${esc(a.season)}</b> — Şampiyon: <b>${esc(a.champion)}</b></span><button class="xs dng" onclick="delArch(${a.id})">Arşivden Sil</button></div>`).join('')}</div>`:`<div class="sh"><h2>Arşivlenen Sezonlar</h2></div><div class="card row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><span class="mut">Arşiv listesi yenileniyor veya henüz sezon arşivlenmedi.</span><button type="button" class="xs pri" onclick="window.load&&window.load().then(()=>render())">↻ Arşivi Yenile</button></div>`}`;
 if(tab==='s'){const s=S.settings;c=`<form class="card" style="display:grid;gap:10px" onsubmit="return sv(event)"><div class="row"><label>Lig adı<input name="name" value="${esc(s.name)}" required></label><label>Sezon<input name="season" value="${esc(s.season)}" required></label><label>Güncel hafta<input name="week" type="number" min="1" value="${esc(s.week)}"></label></div><div class="row"><label>Galibiyet puanı<input name="win" type="number" min="0" value="${esc(s.win)}"></label><label>Beraberlik puanı<input name="draw" type="number" min="0" value="${esc(s.draw)}"></label><label>Mağlubiyet puanı<input name="loss" type="number" min="0" value="${esc(s.loss)}"></label></div><button class="pri">Kaydet</button></form>
 <div class="sh"><h2>Şifre Değiştir</h2></div><form class="card row" onsubmit="return pw(event)"><input name="c" type="password" placeholder="Mevcut şifre" required autocomplete="current-password"><input name="n" type="password" placeholder="Yeni şifre (en az 8)" minlength="8" required autocomplete="new-password"><button class="pri">Değiştir</button></form>
 <div class="sh"><h2>Yedek & Geri Yükle</h2></div><div class="card row" style="flex-wrap:wrap;gap:8px"><a href="/api/admin/backup" style="flex:0 0 auto"><button type="button">⬇ JSON yedeği indir</button></a><button type="button" onclick="window.krdDownloadSeasonCsv&&window.krdDownloadSeasonCsv()">📊 Sezon özeti (CSV) indir</button><button type="button" onclick="$('#impFile').click()">⬆ JSON yedeği yükle</button><input id="impFile" type="file" accept=".json,application/json" style="display:none" onchange="restoreJson(this)"></div>`}
 return `<div class="top"><h2 style="margin:0">🛡 Yönetici Paneli — ${esc((ME && ME.username) || 'Yönetici')}</h2><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="sm pri" onclick="window.krdOpenAdminProSuite&&window.krdOpenAdminProSuite('quick')">🛠️ Yönetici Pro</button><button type="button" class="sm" onclick="window.krdOpenAdminProSuite&&window.krdOpenAdminProSuite('logos')">🎨 Logolar</button><button type="button" class="sm pri" id="pwaBtn" style="${deferredInstall?'':'display:none'}" onclick="installApp()">📲 Uygulamayı Yükle</button><button class="sm" onclick="toggleSfx()">${sfxOn?'🔊 Ses Açık':'🔇 Ses Kapalı'}</button><a href="#/"><button class="sm">Lig</button></a><button class="sm" onclick="out()">Çıkış</button></div></div><div id="krdAdmMainTabs" class="tabs krd-admin-12tabs" style="display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:7px!important;width:100%!important;">${tabs.map(([k,l])=>`<button type="button" class="${tab===k?'on':''}" onclick="tab='${k}';render()">${l}</button>`).join('')}</div>${c}`}

function restoreJson(inp){
 const file=inp.files?.[0];if(!file)return;
 const rd=new FileReader();
 rd.onload=()=>{
  try{
   const data=JSON.parse(rd.result);
   if(!confirm('Mevcut tüm lig verileri silinip yedek dosyasındaki veriler yüklenecek. Emin misin?')){inp.value='';return}
   act(()=>api('POST','/api/admin/restore',data),'Yedek başarıyla geri yüklendi');
  }catch{toast('Geçersiz JSON dosyası',1)}
  inp.value='';
 };
 rd.readAsText(file);
}
window.krdDownloadSeasonCsv=function(){
 try{
  const st=liveStandings(),rows=(st&&st.rows)||[],ms=(S&&S.matches)||[],sb=scorerBoard()||[];
  const escCsv=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const lines=['# KRD Ligi Sezon Ozeti - '+(S.settings&&S.settings.season||''),'',
   'Sira,Takim,O,G,B,M,AG,YG,Av,P'];
  rows.forEach((t,i)=>lines.push([i+1,t.name,t.p,t.w,t.d,t.l,t.gf,t.ga,t.gd,t.pts].map(escCsv).join(',')));
  lines.push('','Hafta,Ev Sahibi,Skor,Deplasman,Durum');
  ms.forEach(m=>{const h=T(m.home_id),a=T(m.away_id);lines.push([m.week,h.name,m.played?(m.hs+'-'+m.aws):'-',a.name,m.played?'Oynandi':'Bekliyor'].map(escCsv).join(','));});
  if(sb.length){lines.push('','Oyuncu,Takim,Gol,Asist,Katki');sb.forEach(x=>{const tm=T(x.team_id);lines.push([x.player,tm.name,x.goals,x.assists,x.goals+x.assists].map(escCsv).join(','));});}
  const blob=new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='krd-ligi-sezon-ozeti-'+new Date().toISOString().slice(0,10)+'.csv';
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  toast('Sezon özeti CSV indirildi');
 }catch(e){toast('CSV oluşturulamadı',1)}
};

let publicRenderVersion=0,publicScrollInputVersion=0,pendingPublicLiveRender=false;
['wheel','touchstart','touchmove','pointerdown','keydown'].forEach(type=>{
 window.addEventListener(type,()=>{publicScrollInputVersion++},{passive:true,capture:true});
});
window.addEventListener('scroll',()=>{
 if(pendingPublicLiveRender&&window.scrollY<=80){
  pendingPublicLiveRender=false;
  requestAnimationFrame(()=>render({liveUpdate:true}));
 }
},{passive:true});
function render(options){
  const _prevY = window.scrollY || document.documentElement.scrollTop || 0;
  const _scrollInputVersion = publicScrollInputVersion;
  const _ae = document.activeElement;
  const _aeId = (_ae && _ae.id) ? _ae.id : '';
  const _aeName = (_ae && _ae.name) ? _ae.name : '';
  const _aeVal = (_ae && typeof _ae.value === 'string') ? _ae.value : null;
  const _selStart = (_ae && typeof _ae.selectionStart === 'number') ? _ae.selectionStart : null;

  const _admSlug=(S&&S.settings&&S.settings.admin_slug)||'krd-kontrol';
  const r=location.hash.startsWith('#/'+_admSlug)||location.hash.startsWith('#/yonetici-gizli');
  // Canlı veri güncellemesi #app'i bütünüyle değiştireceğinden, kullanıcı aşağıdayken DOM'a dokunma.
  if(!r&&options&&options.liveUpdate&&_prevY>80){
    pendingPublicLiveRender=true;
    return false;
  }
  if(!(options&&options.liveUpdate))pendingPublicLiveRender=false;
  const app = $('#app');
  const nextMarkup=!r?home():!ME.admin?login():panel();
  if (!r && nextMarkup === lastPublicRenderMarkup) {
    bump=null;
    return false;
  }
  const _renderVersion = r ? 0 : ++publicRenderVersion;
  app.classList.toggle('krd-live-refresh', Boolean(options && options.liveUpdate));
  app.innerHTML=nextMarkup;
  lastPublicRenderMarkup=r?null:nextMarkup;
  bump=null;

  // Alt-yoneticilerde (Yusuf olmayan ve 'kupa' yetkisi bulunmayan) Duyuru/Bakim/Kurallar gecis barini gizle
  const _canExtras = !ME || ME.isPrimary !== false || (Array.isArray(ME.perms) && ME.perms.includes('kupa'));
  const _swBar = document.getElementById('krdAdmSwitchBar');
  if (_swBar) _swBar.style.display = _canExtras ? '' : 'none';

  const restoreScroll = () => {
    if (r || _prevY <= 80 || _renderVersion !== publicRenderVersion || _scrollInputVersion !== publicScrollInputVersion) return;
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const targetY = Math.min(_prevY, maxY);
    if (Math.abs((window.scrollY || 0) - targetY) > 2) window.scrollTo(0, targetY);
  };
  restoreScroll();

  // Aktif alan odağını koru; public scroll konumunu DOM güncellemeleri tamamlandıktan sonra sabitle.
  requestAnimationFrame(() => {
    restoreScroll();
    if (_aeId || _aeName) {
      const _nextEl = _aeId ? document.getElementById(_aeId) : document.querySelector('[name="' + _aeName + '"]');
      if (_nextEl && document.body.contains(_nextEl)) {
        try {
          _nextEl.focus({ preventScroll: true });
          if (_aeVal !== null && _nextEl.value !== _aeVal) _nextEl.value = _aeVal;
          if (_selStart !== null && typeof _nextEl.setSelectionRange === 'function') {
            _nextEl.setSelectionRange(_selStart, _selStart);
          }
        } catch {}
      }
    }
  });
  if (!r && _prevY > 80) {
    setTimeout(() => requestAnimationFrame(restoreScroll), 180);
  }
}
const out=()=>act(()=>api('POST','/api/admin/logout'),'Çıkış yapıldı');
const f=e=>(e.preventDefault(),e.target);
function krdScoreOpts(cur){let o='';for(let i=0;i<=20;i++)o+='<option value="'+i+'"'+(Number(cur)===i?' selected':'')+'>'+i+'</option>';return o;}
async function g(id,k,d){const m=S.matches.find(x=>x.id===id);if(!m)return;const prev=m[k],v=Math.max(0,prev+d);if(v===prev)return;const keepY=window.scrollY;m[k]=v;bump=id;render();requestAnimationFrame(()=>window.scrollTo(0,keepY));try{await api('PUT','/api/admin/matches/'+id,{[k]:v});}catch(e){m[k]=prev;render();requestAnimationFrame(()=>window.scrollTo(0,keepY));toast(e.message,1)}}
async function setDirectScore(id){const m=S.matches.find(x=>x.id===id);if(!m)return;const hEl=document.getElementById('krd_hs_'+id),aEl=document.getElementById('krd_aws_'+id);const hs=Math.max(0,Math.min(99,parseInt(hEl&&hEl.value,10)||0));const aws=Math.max(0,Math.min(99,parseInt(aEl&&aEl.value,10)||0));const prevHs=m.hs,prevAws=m.aws,prevPlayed=m.played;const keepY=window.scrollY;m.hs=hs;m.aws=aws;m.played=1;bump=id;render();requestAnimationFrame(()=>window.scrollTo(0,keepY));toast('✅ Skor anında işlendi ('+hs+'-'+aws+')');try{await api('PUT','/api/admin/matches/'+id,{hs,aws,played:1});}catch(e){m.hs=prevHs;m.aws=prevAws;m.played=prevPlayed;render();requestAnimationFrame(()=>window.scrollTo(0,keepY));toast(e.message,1)}}
const fin=(id,p)=>act(async()=>{if(p){playSfx('whistle');launchConfetti();}await api('PUT','/api/admin/matches/'+id,{played:p})},p?'Maç bitti, tablo güncellendi':'Maç yeniden açıldı');
const saveNote=(e,id)=>{const x=f(e);act(()=>api('PUT','/api/admin/matches/'+id,{note:x.note.value}),'Maç notu kaydedildi');return false};
const addGoal=(e,mid)=>{const x=f(e);act(()=>api('POST','/api/admin/goals',{match_id:mid,team_id:+x.tid.value,player:x.player.value,goals:+x.goals.value,assists:+x.assists.value}),'Oyuncu istatistiği eklendi');return false};
const delGoal=id=>act(()=>api('DELETE','/api/admin/goals/'+id),'Kayıt silindi');
const delArch=id=>confirm('Bu sezon arşivi silinsin mi?')&&act(()=>api('DELETE','/api/admin/archives/'+id),'Arşiv silindi');
const delM=id=>confirm('Maç silinsin mi?')&&act(()=>api('DELETE','/api/admin/matches/'+id),'Silindi');
const addM=e=>{const x=f(e);act(()=>api('POST','/api/admin/matches',{week:+x.w.value,home_id:+x.h.value,away_id:+x.a.value}),'Maç eklendi');return false};
const addT=e=>{const x=f(e);act(()=>api('POST','/api/admin/teams',{name:x.n.value,short:x.s.value,color:x.c.value}),'Takım eklendi');return false};
const editT=(e,id)=>{const x=f(e);act(()=>api('PUT','/api/admin/teams/'+id,{name:x.n.value,short:x.s.value,color:x.c.value}),'Kaydedildi');return false};
const delT=(id,n)=>confirm(n+' ve tüm maçları silinsin mi?')&&act(()=>api('DELETE','/api/admin/teams/'+id),'Takım silindi');
const fx=d=>act(async()=>{const r=await api('POST','/api/admin/fixture',{double:d});wk=1;tab='m';toast(r.weeks+' haftalık fikstür oluşturuldu')});
const ns=e=>{if(e)e.preventDefault();const x=e.target;const v=(x&&x.n&&x.n.value||'').trim();if(!v){toast('Yeni sezon adını yazın',1);return false;}toast('⏳ Sezon arşivleniyor ve sıfırlanıyor...');act(()=>api('POST','/api/admin/season',{name:v}),'🏆 Sezon arşivlendi ve yeni sezon başladı!');return false;};
const nsSkip=frm=>{const v=(frm&&frm.n&&frm.n.value||'').trim();if(!v){toast('Yeni sezon adını yazın',1);return;}toast('⏳ Eski sezon sayılmadan sıfırlanıyor...');act(()=>api('POST','/api/admin/season',{name:v,skipArchive:true}),'✅ Eski sezon sayılmadan sıfırlandı ve yeni sezon başladı!');};
let seasonActionBusy=false;
async function runSeasonAction(button,url,payload,confirmMessage,successMessage,errorPrefix){
 if(seasonActionBusy)return false;
 if(!confirm(confirmMessage))return false;
 seasonActionBusy=true;
 const oldText=button?button.textContent:'';
 const oldDisabled=button?button.disabled:false;
 const startedAt=Date.now();
 const existingArchiveIds=new Set((S.archives||[]).map(a=>String(a.id)));
 const previousSeason=String(S.settings&&S.settings.season||'');
 const previousMatchCount=(S.matches||[]).length;
 let timeoutId=null;
 let timedOut=false;
 const actionApplied=()=>{
  if(url==='/api/admin/archive-champion'){
   return (S.archives||[]).some(a=>
    !existingArchiveIds.has(String(a.id))&&
    String(a.season||'').trim()===String(payload.season||'').trim()&&
    String(a.champion||'').trim()===String(payload.champion||'').trim()&&
    (!a.archived_at||Date.parse(a.archived_at)>=startedAt-1000)
   );
  }
  return url==='/api/admin/season'&&
   String(S.settings&&S.settings.season||'')===String(payload.name||'')&&
   (S.matches||[]).length===0&&
   (previousSeason!==String(payload.name||'')||previousMatchCount>0);
 };
 const refreshState=async()=>{
  const controller=new AbortController();
  const refreshTimeout=setTimeout(()=>controller.abort(),10000);
  try{await load({signal:controller.signal});render()}
  finally{clearTimeout(refreshTimeout)}
 };
 try{
  const controller=new AbortController();
  timeoutId=setTimeout(()=>{timedOut=true;controller.abort()},30000);
  if(button){button.disabled=true;button.textContent='⏳ İşleniyor...';}
  const result=await window.api('POST',url,payload,{signal:controller.signal});
  if(!result||(result.ok!==1&&result.ok!==true))throw new Error(result&&result.error||'Sunucu geçerli bir başarı yanıtı vermedi.');
  clearTimeout(timeoutId);timeoutId=null;
  toast(successMessage);
  try{await refreshState()}
  catch(e){toast('İşlem kaydedildi ancak liste yenilenemedi: '+(e.message||'Bilinmeyen hata'),1)}
 }catch(e){
  clearTimeout(timeoutId);timeoutId=null;
  let refreshErrorMessage='';
  try{
   await refreshState();
   if(actionApplied()){toast(successMessage);return false}
  }catch(refreshError){refreshErrorMessage=refreshError.message||'Bilinmeyen hata'}
  toast(timedOut?'İstek 30 saniye içinde yanıt vermedi ve kayıt doğrulanamadı.'+(refreshErrorMessage?' Liste de yenilenemedi: '+refreshErrorMessage:' Listeyi yenileyip durumu kontrol edin.'):errorPrefix+': '+(e.message||'Bilinmeyen hata')+(refreshErrorMessage?' (Durum kontrolü başarısız: '+refreshErrorMessage+')':''),1);
 }finally{
  clearTimeout(timeoutId);
  seasonActionBusy=false;
  if(button){button.disabled=oldDisabled;button.textContent=oldText}
 }
 return false;
}
window.krdArchiveOnlyNow=async function(form,button){
 const season=String(form&&form.elements.namedItem('archiveSeason')&&form.elements.namedItem('archiveSeason').value||'').trim();
 const champion=String(form&&form.elements.namedItem('champion')&&form.elements.namedItem('champion').value||'').trim();
 if(!season||!champion){toast('Arşiv sezonunu ve şampiyon takımını seçin.',1);return false}
 return runSeasonAction(button,'/api/admin/archive-champion',{season,champion},
  season+' sezonunda '+champion+' şampiyon olarak müzeye eklensin mi? Maçlar silinmeyecek.',
  '🏆 Şampiyon müzeye kaydedildi; maçlar ve mevcut sezon korunuyor.',
  'Şampiyon arşivlenemedi');
};
window.krdFinishSeasonNow=async function(event){
 if(event)event.preventDefault();
 const form=event&&(event.currentTarget||event.target);
 const nextField=form&&form.elements.namedItem('nextSeason');
 const nextSeason=String(nextField&&nextField.value||'').trim();
 const button=(event&&event.submitter)||(form&&form.querySelector('button[type="submit"]'));
 if(!nextSeason){toast('Yeni sezon adını girin.',1);return false}
 return runSeasonAction(button,'/api/admin/season',{name:nextSeason},
  'Mevcut sezon arşivlenecek ve maçlar sıfırlanarak "'+nextSeason+'" başlatılacak. Devam edilsin mi?',
  '🏆 Mevcut sezon arşivlendi ve '+nextSeason+' başladı.',
  'Lig bitirilemedi');
};
const sv=e=>{const x=f(e),b={};new FormData(x).forEach((v,k)=>b[k]=v);act(()=>api('PUT','/api/admin/settings',b),'Ayarlar kaydedildi');return false};
const pw=e=>{const x=f(e);act(()=>api('POST','/api/admin/password',{current:x.c.value,next:x.n.value}),'Şifre değişti');x.reset();return false};
const boot = () => load().then(render).catch(e => {
  console.error(e);
  clearWakeBanner();
  try{
    const raw=localStorage.getItem('krd_league_cache_v1');
    const cached=raw?JSON.parse(raw):null;
    if(cached&&Array.isArray(cached.teams)&&Array.isArray(cached.matches)&&cached.teams.length){
      S={...cached,settings:cached.settings&&typeof cached.settings==='object'?cached.settings:{},table:Array.isArray(cached.table)?cached.table:[],goals:Array.isArray(cached.goals)?cached.goals:[],archives:Array.isArray(cached.archives)?cached.archives:[]};
      window.S=S;
      render();
      toast('Canlı bağlantı kurulamadı, son kayıtlı veriler gösteriliyor.',1);
      return;
    }
  }catch(_){}
  lastPublicRenderMarkup=null;
  const rawMsg=String(e&&e.message||'');
  const msg=(!rawMsg||/abort/i.test(rawMsg))?'Sunucu uyanırken zaman aşımına uğradı. Lütfen tekrar dene.':rawMsg;
  document.getElementById('app').innerHTML = '<div class="card" style="max-width:460px;margin:15vh auto;text-align:center"><h3>Bağlantı veya Yükleme Hatası</h3><p class="mut">' + esc(msg) + '</p><button class="pri" onclick="boot()">Tekrar Dene</button></div>';
});
addEventListener('hashchange', boot);
boot();
let events=null;
let polling=false,pollingTimer=null;
let pendingLiveRender=false;
let lastLiveRenderSignature=liveRenderSignature();
const isAdminRoute=()=>{
 const slug=(S&&S.settings&&S.settings.admin_slug)||'krd-kontrol';
 const hash=location.hash||'';
 return hash.startsWith('#/yonetici')||hash.startsWith('#/'+slug);
};
const hasActiveEditor=()=>{
 const active=document.activeElement;
 return !!((active&&(active.matches('input,textarea,select')||active.isContentEditable))||
  document.querySelector('.modal.open,.ov.open,[role="dialog"][aria-modal="true"]'));
};
const refreshLiveRender=(previousState)=>{
 if(isAdminRoute())return;
 const currentSignature=liveRenderSignature();
 if(previousState!==currentSignature&&currentSignature!==lastLiveRenderSignature)pendingLiveRender=true;
 if(pendingLiveRender&&!hasActiveEditor()){
  pendingLiveRender=false;
  lastLiveRenderSignature=currentSignature;
  render({liveUpdate:true});
 }
};
document.addEventListener('focusout',()=>{
 if(pendingLiveRender&&!isAdminRoute())setTimeout(()=>{
  if(pendingLiveRender&&!hasActiveEditor()){pendingLiveRender=false;lastLiveRenderSignature=liveRenderSignature();render({liveUpdate:true})}
 },0);
});
const startPolling=()=>{
 if(pollingTimer!==null)return;
 pollingTimer=setInterval(async()=>{
  if(document.hidden||polling)return;
  polling=true;
  const previousState=liveRenderSignature();
  try{await load();refreshLiveRender(previousState)}
  catch(e){clearWakeBanner();console.warn('Canlı veri yok; sonraki yoklamada tekrar denenecek:',e.message)}
  finally{polling=false}
 },15000);
};
if(typeof EventSource!=='undefined'){
 try{
  events=new EventSource('/api/events');
  events.onmessage=async()=>{
   if(document.hidden)return;
   const cb=document.getElementById('krdChatBox');
   const inp=document.getElementById('krdChatInput');
   const inChat=(inp&&document.activeElement===inp)||(cb&&cb.getBoundingClientRect().top<window.innerHeight+120);
   if(inChat)return;
   const previousState=liveRenderSignature();
   try{await load();refreshLiveRender(previousState)}
   catch(e){console.error('Canlı güncelleme hatası:',e)}
  };
  events.onerror=()=>{events.close();events=null;startPolling()};
 }catch{events=null}
}
if(!events)startPolling();


;(function(){
  if (window.__krdStadiumBound) return;
  window.__krdStadiumBound = true;

  let activeMatchId = null;
  let sfxEnabled = localStorage.getItem('krd_stadium_sfx') !== '0';
  let audioUnlocked = false;
  let sharedCtx = null;
  let syncTimer = null;
  let tickTimer = null;
  let liveStateMap = {};
  let lastKnownScore = {};
  let lastWhistlePlayed = {};

  function stEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function isAdminRouteOnly() {
    if (!(typeof ME !== 'undefined' && ME && ME.admin)) return false;
    const h = (location.hash || '').replace(/^#\/?/, '');
    if (h.length > 0 && h !== 'home' && h !== 'ana') return true;
    return !!document.querySelector('.panel, #adminPanel, [data-admin-view="1"], button[onclick*="setDirectScore"]');
  }

  function getAudioCtx() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedCtx) sharedCtx = new Ctx();
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => {});
    }
    if (sharedCtx.state === 'running') audioUnlocked = true;
    return sharedCtx;
  }

  // Tarayici ses kilidini ilk dokunusta ac
  ['pointerdown', 'touchstart', 'keydown'].forEach(ev => {
    window.addEventListener(ev, () => {
      const ctx = getAudioCtx();
      if (ctx && ctx.state === 'running' && !audioUnlocked) {
        audioUnlocked = true;
        if (activeMatchId) renderOverlay();
      }
    }, { passive: true });
  });

  // Yuksek sesli gercekci hakem dudugu (trill efekti) ve gol kornasi
  function playStadiumTone(type) {
    if (!sfxEnabled) return;
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().then(() => triggerToneNodes(ctx, type)).catch(() => {});
      } else {
        triggerToneNodes(ctx, type);
      }
    } catch (_) {}
  }

  function triggerToneNodes(ctx, type) {
    const now = ctx.currentTime;
    if (type === 'horn') {
      [146.83, 185.0, 220.0, 293.66].forEach(freq => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.linearRampToValueAtTime(freq * 1.025, now + 1.1);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.06);
        gain.gain.setValueAtTime(0.16, now + 0.95);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.4);
      });
    } else if (type === 'whistle') {
      // Cift frekansli hakem dudugu + bezelye titresimi (LFO)
      [2780, 2960].forEach(baseFreq => {
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.linearRampToValueAtTime(baseFreq + 140, now + 0.12);
        osc.frequency.setValueAtTime(baseFreq + 60, now + 0.55);

        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(34, now);
        lfoGain.gain.setValueAtTime(65, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.28, now + 0.03);
        gain.gain.setValueAtTime(0.26, now + 0.52);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.75);
        lfo.stop(now + 0.75);
      });
    }
  }

  function getClockState(mid) {
    return liveStateMap[String(mid)] || { running: false, baseSec: 0, startedAt: 0, halfLabel: '1. YARI', whistleAt: 0 };
  }

  function computeElapsedSec(mid) {
    const st = getClockState(mid);
    if (!st.running || !st.startedAt) return Math.max(0, Math.floor(Number(st.baseSec) || 0));
    const diff = Math.max(0, Math.floor((Date.now() - Number(st.startedAt)) / 1000));
    return Math.max(0, Math.floor(Number(st.baseSec) || 0) + diff);
  }

  function formatClock(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  async function pullLiveSync() {
    if (!activeMatchId) return;
    const key = String(activeMatchId);
    try {
      const [lg, stRes] = await Promise.all([
        fetch('/api/league?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null),
        fetch('/api/krd-stadium-state?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null)
      ]);
      let changed = false;

      if (lg && Array.isArray(lg.matches)) {
        if (typeof S !== 'undefined' && S) {
          S.matches = lg.matches;
          if (Array.isArray(lg.teams)) S.teams = lg.teams;
          if (Array.isArray(lg.table)) S.table = lg.table;
        }
        const curM = lg.matches.find(x => Number(x.id) === Number(activeMatchId));
        if (curM) {
          const prev = lastKnownScore[key];
          const sig = curM.hs + ':' + curM.aws + ':' + curM.played;
          if (prev && prev !== sig) {
            const [pH, pA] = prev.split(':').map(Number);
            if (curM.hs > pH || curM.aws > pA) playStadiumTone('horn');
            changed = true;
          }
          lastKnownScore[key] = sig;
        }
      }

      if (stRes && stRes.state && typeof stRes.state === 'object') {
        const remote = stRes.state[key] || { running: false, baseSec: 0, startedAt: 0, halfLabel: '1. YARI', whistleAt: 0 };
        const local = liveStateMap[key] || {};

        // Yonetici uzaktan duduge bastiysa izleyicide aninda duduk cal
        const wAt = Number(remote.whistleAt || 0);
        if (wAt > 0) {
          if (!lastWhistlePlayed[key]) {
            lastWhistlePlayed[key] = wAt;
          } else if (wAt > lastWhistlePlayed[key]) {
            lastWhistlePlayed[key] = wAt;
            playStadiumTone('whistle');
          }
        }

        if (
          Boolean(remote.running) !== Boolean(local.running) ||
          Number(remote.baseSec || 0) !== Number(local.baseSec || 0) ||
          Number(remote.startedAt || 0) !== Number(local.startedAt || 0) ||
          String(remote.halfLabel || '') !== String(local.halfLabel || '')
        ) {
          liveStateMap[key] = remote;
          changed = true;
        }
      }

      if (changed) renderOverlay();
    } catch (_) {}
  }

  async function pushStadiumState(mid, patch) {
    if (!isAdminRouteOnly()) return;
    const key = String(mid);
    const next = Object.assign({}, getClockState(mid), patch);
    liveStateMap[key] = next;
    if (patch.whistleAt) lastWhistlePlayed[key] = Number(patch.whistleAt);
    renderOverlay();
    try {
      await api('POST', '/api/admin/krd-stadium-state', { mid: Number(mid), data: next });
    } catch (e) {
      toast(e.message || 'Canlı süre kaydedilemedi', 1);
    }
  }

  function ensureLoops() {
    if (!tickTimer) {
      tickTimer = setInterval(() => {
        if (document.hidden || !activeMatchId) return;
        const el = document.getElementById('krdStadiumClockText');
        if (el) el.textContent = formatClock(computeElapsedSec(activeMatchId));
      }, 1000);
    }
    if (!syncTimer) {
      syncTimer = setInterval(() => {
        if (!document.hidden && activeMatchId) pullLiveSync();
      }, 15000);
    }
  }

  function ensureStyles() {
    if (document.getElementById('krdStadiumStyles')) return;
    const st = document.createElement('style');
    st.id = 'krdStadiumStyles';
    st.textContent = `
      #krdStadiumOverlay {
        position: fixed !important; inset: 0 !important; z-index: 999999 !important;
        background: radial-gradient(circle at 50% 15%, #0f2942 0%, #050811 75%) !important;
        color: #f8fafc !important; display: none; flex-direction: column;
        justify-content: space-between; padding: 16px;
        font-family: system-ui, -apple-system, sans-serif;
        overflow-y: auto;
      }
      #krdStadiumOverlay.open { display: flex !important; }
      .krd-st-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
      .krd-st-badge { background: rgba(16,185,129,0.16); border: 1px solid rgba(16,185,129,0.45); color: #34d399; padding: 5px 12px; border-radius: 999px; font-weight: 800; font-size: 12px; }
      .krd-st-board { max-width: 920px; width: 100%; margin: auto; background: rgba(10,15,28,0.92); border: 1px solid rgba(56,189,248,0.35); border-radius: 24px; padding: 24px 18px; box-shadow: 0 25px 60px rgba(0,0,0,0.75); text-align: center; }
      .krd-st-clock { display: inline-flex; align-items: center; gap: 10px; background: #020617; border: 1px solid #1e293b; padding: 8px 18px; border-radius: 14px; margin-bottom: 18px; }
      .krd-st-time { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: clamp(26px, 5vw, 40px); font-weight: 900; color: #38bdf8; letter-spacing: 2px; }
      .krd-st-grid { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 14px; }
      .krd-st-team { display: flex; flex-direction: column; align-items: center; gap: 10px; }
      .krd-st-crest { width: 68px; height: 68px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 24px; font-weight: 900; color: #fff; box-shadow: 0 10px 25px rgba(0,0,0,0.45); }
      .krd-st-tname { font-size: clamp(18px, 3.6vw, 30px); font-weight: 900; line-height: 1.15; word-break: break-word; }
      .krd-st-scorebox { display: flex; align-items: center; gap: 12px; background: #030712; border: 2px solid rgba(59,130,246,0.45); padding: 14px 22px; border-radius: 20px; }
      .krd-st-num { font-size: clamp(48px, 11vw, 96px); font-weight: 950; line-height: 1; color: #ffffff; text-shadow: 0 0 24px rgba(56,189,248,0.4); }
      .krd-st-sep { font-size: clamp(34px, 8vw, 68px); font-weight: 900; color: #64748b; }
      .krd-st-controls { margin-top: 22px; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
      .krd-st-btn { background: #1e293b; color: #f8fafc; border: 1px solid #334155; padding: 9px 14px; border-radius: 10px; font-weight: 800; font-size: 13px; cursor: pointer; }
      .krd-st-btn:hover { background: #334155; }
      .krd-st-btn.goal-h { background: linear-gradient(135deg, #2563eb, #1d4ed8); border-color: #60a5fa; }
      .krd-st-btn.goal-a { background: linear-gradient(135deg, #059669, #047857); border-color: #34d399; }
      .krd-st-btn.finish { background: linear-gradient(135deg, #d97706, #b45309); border-color: #fbbf24; }
      @media (max-width: 600px) { .krd-st-grid { grid-template-columns: 1fr; gap: 12px; } .krd-st-scorebox { justify-content: center; } }
    `;
    document.head.appendChild(st);
  }

  function getMatchAndTeams(mid) {
    const list = (typeof S !== 'undefined' && S && Array.isArray(S.matches)) ? S.matches : ((window.S && window.S.matches) || []);
    const m = list.find(x => Number(x.id) === Number(mid));
    if (!m) return null;
    const teams = (typeof S !== 'undefined' && S && Array.isArray(S.teams)) ? S.teams : ((window.S && window.S.teams) || []);
    const h = teams.find(t => Number(t.id) === Number(m.home_id)) || { name: 'Ev Sahibi', short: 'EV', color: '#2563eb' };
    const a = teams.find(t => Number(t.id) === Number(m.away_id)) || { name: 'Deplasman', short: 'DEP', color: '#10b981' };
    return { m, h, a };
  }

  async function updateStadiumScore(side, delta) {
    if (!isAdminRouteOnly()) return;
    const info = getMatchAndTeams(activeMatchId);
    if (!info) return;
    const nextVal = Math.max(0, Number(info.m[side] || 0) + delta);
    if (nextVal === Number(info.m[side] || 0)) return;
    try {
      await api('PUT', '/api/admin/matches/' + info.m.id, { [side]: nextVal });
      if (delta > 0) playStadiumTone('horn');
      await load();
      lastKnownScore[String(info.m.id)] = (side === 'hs' ? nextVal : info.m.hs) + ':' + (side === 'aws' ? nextVal : info.m.aws) + ':' + info.m.played;
      render();
      renderOverlay();
    } catch (e) {
      toast(e.message || 'Skor güncellenemedi', 1);
    }
  }

  async function finishStadiumMatch() {
    if (!isAdminRouteOnly()) return;
    const info = getMatchAndTeams(activeMatchId);
    if (!info) return;
    try {
      await api('PUT', '/api/admin/matches/' + info.m.id, { played: 1 });
      const now = Date.now();
      playStadiumTone('whistle');
      await pushStadiumState(info.m.id, {
        running: false,
        baseSec: computeElapsedSec(info.m.id),
        startedAt: 0,
        halfLabel: 'MS',
        whistleAt: now
      });
      await load();
      render();
      renderOverlay();
      toast('🏁 Maç bitirildi ve tabloya işlendi!');
    } catch (e) {
      toast(e.message || 'Hata oluştu', 1);
    }
  }

  async function toggleTimer() {
    if (!isAdminRouteOnly() || !activeMatchId) return;
    const cur = getClockState(activeMatchId);
    if (cur.running) {
      await pushStadiumState(activeMatchId, {
        running: false,
        baseSec: computeElapsedSec(activeMatchId),
        startedAt: 0,
        halfLabel: cur.halfLabel || '1. YARI'
      });
    } else {
      const now = Date.now();
      playStadiumTone('whistle');
      await pushStadiumState(activeMatchId, {
        running: true,
        baseSec: Number(cur.baseSec) || 0,
        startedAt: now,
        halfLabel: cur.halfLabel === 'MS' ? '1. YARI' : (cur.halfLabel || '1. YARI'),
        whistleAt: now
      });
    }
  }

  function renderOverlay() {
    ensureStyles();
    let ov = document.getElementById('krdStadiumOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'krdStadiumOverlay';
      document.body.appendChild(ov);
    }
    if (!activeMatchId) {
      ov.classList.remove('open');
      return;
    }
    const info = getMatchAndTeams(activeMatchId);
    if (!info) {
      activeMatchId = null;
      ov.classList.remove('open');
      return;
    }
    const { m, h, a } = info;
    const adm = isAdminRouteOnly();
    const clk = getClockState(m.id);
    const elapsed = computeElapsedSec(m.id);
    const hShort = stEsc(h.short || h.name.slice(0, 3).toUpperCase());
    const aShort = stEsc(a.short || a.name.slice(0, 3).toUpperCase());

    ov.innerHTML = `
      <div class="krd-st-top">
        <span class="krd-st-badge">🏟️ STADYUM SKORBORDU · HAFTA ${m.week} ${adm ? '· YÖNETİM MODU' : '· CANLI YAYIN'}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="krd-st-btn" id="krdStSfxBtn" style="${!audioUnlocked && sfxEnabled ? 'border-color:#fbbf24;color:#fbbf24;' : ''}">${sfxEnabled ? (audioUnlocked ? '🔊 Ses: Açık' : '🔔 Sesi Etkinleştir') : '🔇 Ses: Kapalı'}</button>
          <button type="button" class="krd-st-btn" id="krdStFullBtn">⛶ Tam Ekran</button>
          <button type="button" class="krd-st-btn" id="krdStCloseBtn">✕ Kapat</button>
        </div>
      </div>

      <div class="krd-st-board">
        <div class="krd-st-clock">
          ${adm
            ? `<button type="button" class="krd-st-btn" id="krdStHalfBtn" style="padding:4px 9px;font-size:11px;">${stEsc(clk.halfLabel || '1. YARI')}</button>`
            : `<span style="padding:4px 9px;font-size:11px;font-weight:800;color:#94a3b8;background:#0f172a;border-radius:8px;">${stEsc(clk.halfLabel || '1. YARI')}</span>`
          }
          <span class="krd-st-time" id="krdStadiumClockText">${formatClock(elapsed)}</span>
          <span style="font-size:12px;font-weight:800;color:${m.played ? '#fbbf24' : (clk.running ? '#34d399' : '#38bdf8')};">
            ${m.played ? 'MAÇ SONUCU' : (clk.running ? '● CANLI AKIYOR' : 'BEKLEMEDE')}
          </span>
        </div>

        <div class="krd-st-grid">
          <div class="krd-st-team">
            <div class="krd-st-crest" style="background:${stEsc(h.color || '#2563eb')};">${hShort}</div>
            <div class="krd-st-tname">${stEsc(h.name)}</div>
          </div>

          <div class="krd-st-scorebox">
            <span class="krd-st-num">${m.hs}</span>
            <span class="krd-st-sep">:</span>
            <span class="krd-st-num">${m.aws}</span>
          </div>

          <div class="krd-st-team">
            <div class="krd-st-crest" style="background:${stEsc(a.color || '#10b981')};">${aShort}</div>
            <div class="krd-st-tname">${stEsc(a.name)}</div>
          </div>
        </div>

        ${adm ? `
        <div class="krd-st-controls">
          <button type="button" class="krd-st-btn" id="krdStTimerToggle">${clk.running ? '⏸ Süreyi Durdur' : '▶ Süreyi Başlat'}</button>
          <button type="button" class="krd-st-btn" id="krdStTimerReset">↺ 00:00</button>
          <button type="button" class="krd-st-btn" id="krdStWhistle">📣 Düdük Çal (Herkese)</button>
        </div>

        <div class="krd-st-controls" style="margin-top:14px;padding-top:14px;border-top:1px solid rgba(148,163,184,0.2);">
          <button type="button" class="krd-st-btn goal-h" id="krdStGoalH">⚽ +1 ${stEsc(h.name)}</button>
          <button type="button" class="krd-st-btn" id="krdStMinusH">−1 Ev</button>
          <button type="button" class="krd-st-btn finish" id="krdStFinish">🏁 Maçı Bitir & İşle</button>
          <button type="button" class="krd-st-btn" id="krdStMinusA">−1 Dep</button>
          <button type="button" class="krd-st-btn goal-a" id="krdStGoalA">⚽ +1 ${stEsc(a.name)}</button>
        </div>` : `
        <div style="margin-top:18px;font-size:12.5px;color:#94a3b8;font-weight:700;">
          📡 Süre, skor ve hakem düdüğü yönetici ekranından canlı yayınlanmaktadır.
        </div>`}
      </div>

      <div style="text-align:center;font-size:12px;color:#64748b;">
        Telefonu yatay çevirerek tam ekran skor tabelası olarak kullanabilirsiniz.
      </div>
    `;

    ov.classList.add('open');

    ov.querySelector('#krdStCloseBtn').onclick = () => {
      activeMatchId = null;
      ov.classList.remove('open');
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
    ov.querySelector('#krdStSfxBtn').onclick = () => {
      getAudioCtx();
      if (!audioUnlocked) {
        audioUnlocked = true;
        sfxEnabled = true;
        localStorage.setItem('krd_stadium_sfx', '1');
        playStadiumTone('whistle');
        renderOverlay();
        return;
      }
      sfxEnabled = !sfxEnabled;
      localStorage.setItem('krd_stadium_sfx', sfxEnabled ? '1' : '0');
      if (sfxEnabled) playStadiumTone('whistle');
      renderOverlay();
    };
    ov.querySelector('#krdStFullBtn').onclick = () => {
      if (!document.fullscreenElement) ov.requestFullscreen().catch(() => {});
      else document.exitFullscreen().catch(() => {});
    };

    if (adm) {
      ov.querySelector('#krdStHalfBtn').onclick = () => {
        const nextH = clk.halfLabel === '1. YARI' ? '2. YARI' : clk.halfLabel === '2. YARI' ? 'UZATMA' : '1. YARI';
        pushStadiumState(m.id, { halfLabel: nextH });
      };
      ov.querySelector('#krdStTimerToggle').onclick = toggleTimer;
      ov.querySelector('#krdStTimerReset').onclick = () => {
        pushStadiumState(m.id, { running: false, baseSec: 0, startedAt: 0, halfLabel: '1. YARI' });
      };
      ov.querySelector('#krdStWhistle').onclick = () => {
        const now = Date.now();
        playStadiumTone('whistle');
        pushStadiumState(m.id, { whistleAt: now });
      };
      ov.querySelector('#krdStGoalH').onclick = () => updateStadiumScore('hs', 1);
      ov.querySelector('#krdStMinusH').onclick = () => updateStadiumScore('hs', -1);
      ov.querySelector('#krdStGoalA').onclick = () => updateStadiumScore('aws', 1);
      ov.querySelector('#krdStMinusA').onclick = () => updateStadiumScore('aws', -1);
      ov.querySelector('#krdStFinish').onclick = finishStadiumMatch;
    }
  }

  window.openStadiumScoreboard = function (mid) {
    getAudioCtx();
    activeMatchId = Number(mid);
    const info = getMatchAndTeams(activeMatchId);
    if (info) {
      lastKnownScore[String(info.m.id)] = info.m.hs + ':' + info.m.aws + ':' + info.m.played;
    }
    ensureLoops();
    renderOverlay();
    pullLiveSync();
  };
})();



;(function () {
  if (window.__krdDiagLoaded) return;
  window.__krdDiagLoaded = true;

  const MAX_LOGS = 40;
  window.__krdErrorLogs = window.__krdErrorLogs || [];
  let lastToastAt = 0;
  let lastToastMsg = '';

  function isIgnoredNoise(msg) {
    const s = String(msg || '');
    return (
      s.includes('Failed to update a ServiceWorker') ||
      s.includes('ServiceWorker') ||
      s.includes('ResizeObserver') ||
      s.includes('AbortError') ||
      s.includes('The user aborted a request')
    );
  }

  function translateHttpErr(status, rawMsg) {
    const clean = String(rawMsg || '').trim();
    if (status === 401) return 'Oturum yetkisi reddedildi (401) — Yönetici girişi gerekli veya süre dolmuş.';
    if (status === 403) return 'Güvenlik/Yetki engeli (403) — Bu işlem için izniniz yok.';
    if (status === 429) return 'Güvenlik hız sınırı (429) — Çok sık istek atıldı, birkaç saniye bekleyin.';
    if (status === 404) return 'Sunucu ucu bulunamadı (404)' + (clean ? ': ' + clean : '');
    if (status >= 500) return 'Sunucu/Veritabanı iç hatası (' + status + ')' + (clean ? ': ' + clean : '');
    return clean || ('İstek hatası (' + status + ')');
  }

  function recordDiagError(kind, detail, extra) {
    if (isIgnoredNoise(detail)) return;
    const entry = {
      time: new Date().toLocaleTimeString('tr-TR'),
      kind,
      detail: String(detail || 'Bilinmeyen hata').slice(0, 260),
      extra: String(extra || '').slice(0, 140)
    };
    window.__krdErrorLogs.unshift(entry);
    if (window.__krdErrorLogs.length > MAX_LOGS) window.__krdErrorLogs.length = MAX_LOGS;

    const now = Date.now();
    if (entry.detail !== lastToastMsg || now - lastToastAt > 3500) {
      lastToastMsg = entry.detail;
      lastToastAt = now;
      if (typeof toast === 'function') toast('⚠️ ' + entry.detail, 1);
    }

    try {
      const exStr = String(extra || '');
      const detStr = String(entry.detail || '');
      const isExpectedAccessAuthErr = exStr.includes('/api/access/login') && /\[Sunucu 40[01]\]|Takım seçin|Oturum yetkisi reddedildi/i.test(detStr);
      const isTransientOffline = (navigator.onLine === false) || /Bağlantı Hatası|Sunucuya ulaşılamıyor/i.test(detStr);
      const prevNetErrAt = window.__krdLastNetErrPostAt || 0;
      const shouldSkipBurst = isTransientOffline && (now - prevNetErrAt < 20000);
      if (!exStr.includes('/api/krd-client-error') && !isExpectedAccessAuthErr && !shouldSkipBurst) {
        if (isTransientOffline) window.__krdLastNetErrPostAt = now;
        origFetch('/api/krd-client-error', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: '[' + kind + '] ' + entry.detail, source: entry.extra })
        }).catch(() => {});
      }
    } catch (_) {}
  }

  window.addEventListener('error', function (ev) {
    if (!ev || !ev.message || isIgnoredNoise(ev.message)) return;
    const loc = ev.filename ? (ev.filename.split('/').pop() + ':' + (ev.lineno || 0)) : '';
    recordDiagError('Arayüz/Buton', ev.message, loc);
  });

  window.addEventListener('unhandledrejection', function (ev) {
    const r = ev && ev.reason;
    const msg = (r && (r.message || r.error)) ? (r.message || r.error) : String(r || '');
    if (!msg || isIgnoredNoise(msg)) return;
    recordDiagError('İşlem Hatası', msg, 'Promise');
  });

  const origFetch = window.fetch.bind(window);
  window.fetch = async function (...args) {
    const reqUrl = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url) || '';
    try {
      const res = await origFetch(...args);
      if (!res.ok && reqUrl.includes('/api/') && !reqUrl.includes('/api/me')) {
        let srvText = '';
        try {
          const clone = res.clone();
          const data = await clone.json();
          srvText = data.error || data.message || '';
        } catch (_) {}
        recordDiagError('Sunucu ' + res.status, translateHttpErr(res.status, srvText), reqUrl.split('?')[0]);
      }
      return res;
    } catch (netErr) {
      if (reqUrl.includes('/api/')) {
        recordDiagError('Bağlantı Hatası', 'Sunucuya ulaşılamıyor (İnternet bağlantısı veya sunucu uyanıyor)', reqUrl.split('?')[0]);
      }
      throw netErr;
    }
  };

  
  function isFounderOnly() {
    if (!(typeof ME !== 'undefined' && ME && ME.admin)) return false;
    if (ME.role === 'founder' || ME.founder === true) return true;
    // Eger role alani acikca 'mod' veya 'editor' degilse ve kurucu oturumuysa izin ver
    return ME.role !== 'mod' && ME.role !== 'editor' && ME.role !== 'helper';
  }

  function mountFounderInfraCard() {
    if (window.__krdIsTyping) return;
    if (!window.me || !window.me.admin || !window.me.isPrimary) { const oldC = document.getElementById('krdInfraMonitorCard'); if (oldC) oldC.remove(); return; }
      const existing = document.getElementById('krdInfraMonitorCard');
    if (!isFounderOnly()) {
      if (existing) existing.remove();
      return;
    }

    // 🛡️ Yetki & Log sekmesini veya basligini bul
    const allEls = Array.from(document.querySelectorAll('button, [role="tab"], h2, h3, h4, .card, div'));
    const yetkiTabBtn = allEls.find(el =>
      (el.tagName === 'BUTTON' || el.getAttribute('role') === 'tab') &&
      /Yetkis*&s*Log/i.test(el.textContent || '')
    );

    // Eger Yetki & Log sekmesi varsa ve baska sekme aciksa karti gizle, o sekme seciliyken goster
    if (yetkiTabBtn) {
      const isSelected =
        yetkiTabBtn.classList.contains('active') ||
        yetkiTabBtn.classList.contains('on') ||
        yetkiTabBtn.getAttribute('aria-selected') === 'true' ||
        /primary|blue|active|selected/i.test(yetkiTabBtn.className || '');
      if (!isSelected) {
        if (existing) existing.style.display = 'none';
        return;
      }
    }

    // Hedef kapsayici: 🛡️ Yetki & Log basliginin bulundugu kart veya aktif icerik alani
    let targetContainer = null;
    const yetkiHeader = allEls.find(el =>
      el.id !== 'krdInfraMonitorCard' &&
      !el.closest('#krdInfraMonitorCard') &&
      /🛡️s*Yetkis*&s*Log/i.test(el.textContent || '') &&
      (el.classList.contains('card') || el.tagName === 'SECTION' || el.tagName === 'DIV')
    );

    if (yetkiHeader) {
      targetContainer = yetkiHeader.closest('.card') || yetkiHeader.parentElement;
    } else {
      targetContainer = document.querySelector('.panel') || document.getElementById('app');
    }
    if (!targetContainer) return;

    if (existing) {
      existing.style.display = 'block';
      if (existing.parentElement !== targetContainer) {
        targetContainer.appendChild(existing);
      }
      return;
    }

    const card = document.createElement('div');
    card.id = 'krdInfraMonitorCard';
    card.className = 'card';
    card.style.cssText = 'margin-top:14px;border:1px solid rgba(56,189,248,0.45);background:rgba(15,23,42,0.94);padding:14px;border-radius:14px;';
    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <div style="font-weight:900;font-size:14.5px;color:#38bdf8;">🖥️ Altyapı, Sunucu Sağlık & Hata Monitörü <span style="font-size:11px;background:rgba(251,191,36,0.16);color:#fbbf24;border:1px solid rgba(251,191,36,0.4);padding:2px 7px;border-radius:999px;margin-left:4px;">👑 Kurucu Özel</span></div>
        <div style="display:flex;gap:6px;">
          <button type="button" class="xs" onclick="window.krdRefreshInfraCard&&window.krdRefreshInfraCard()">🔄 Durumu Ölç</button>
          <button type="button" class="xs" onclick="window.__krdErrorLogs&&(window.__krdErrorLogs.length=0);window.krdRefreshInfraCard&&window.krdRefreshInfraCard()">🧹 Hataları Temizle</button>
        </div>
      </div>
      <div id="krdInfraMonitorBody"><div style="font-size:12.5px;color:#94a3b8;">Canlı veritabanı gecikmesini ve hataları görmek için <b>🔄 Durumu Ölç</b> butonuna basın.</div></div>
    `;
    targetContainer.appendChild(card);
    if (typeof window.krdRefreshInfraCard === 'function') window.krdRefreshInfraCard();
  }

  window.krdOnAppMutation(mountFounderInfraCard);

  window.krdRefreshInfraCard = async function () {
    const box = document.getElementById('krdInfraMonitorBody');
    if (!box) return;
    box.innerHTML = '<div style="color:#94a3b8;font-size:12.5px;">Sunucu ve veritabanı durumu ölçülüyor...</div>';
    try {
      const r = await origFetch('/api/admin/krd-infra-health?t=' + Date.now(), { cache: 'no-store' });
      const d = await r.json();
      if (!r.ok || !d.ok) {
        box.innerHTML = '<div style="color:#f87171;font-weight:800;">❌ Sunucu yanıt vermedi (' + r.status + ')</div>';
        return;
      }
      const upMin = Math.floor((d.uptimeSec || 0) / 60);
      const upHrs = Math.floor(upMin / 60);
      const upStr = upHrs > 0 ? (upHrs + ' sa ' + (upMin % 60) + ' dk') : (upMin + ' dk');
      const dbBadge = d.db && d.db.ok
        ? '<span style="color:#34d399;font-weight:800;">🟢 Bağlı (' + d.db.latencyMs + ' ms)</span>'
        : '<span style="color:#f87171;font-weight:800;">🔴 Hata: ' + (d.db.error || 'Yok') + '</span>';

      const clientErrHtml = window.__krdErrorLogs.length
        ? window.__krdErrorLogs.slice(0, 12).map(x =>
            '<div style="padding:6px 8px;border-bottom:1px solid rgba(148,163,184,0.12);font-size:12px;">' +
            '<span style="color:#fbbf24;font-weight:800;">[' + x.time + ' · ' + x.kind + ']</span> ' +
            '<span style="color:#f8fafc;">' + x.detail.replace(/</g, '&lt;') + '</span>' +
            (x.extra ? ' <span style="color:#64748b;">(' + x.extra.replace(/</g, '&lt;') + ')</span>' : '') +
            '</div>'
          ).join('')
        : '<div style="color:#34d399;font-size:12px;padding:6px;">✅ Bu oturumda yakalanan arayüz/sunucu hatası yok.</div>';

      const serverLogHtml = (d.recentLogs || []).slice(0, 10).map(l =>
        '<div style="padding:5px 8px;border-bottom:1px solid rgba(148,163,184,0.1);font-size:11.5px;color:#cbd5e1;">' +
        '<span style="color:#38bdf8;">' + String(l.t || '').slice(11, 19) + '</span> · ' +
        String(l.desc || '').replace(/</g, '&lt;') +
        '</div>'
      ).join('');

      box.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;margin-bottom:12px;">
          <div style="background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:10px;">
            <div style="font-size:11px;color:#94a3b8;">PostgreSQL (Neon)</div>
            <div style="margin-top:4px;font-size:13px;">${dbBadge}</div>
          </div>
          <div style="background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:10px;">
            <div style="font-size:11px;color:#94a3b8;">Sunucu Çalışma Süresi</div>
            <div style="margin-top:4px;font-size:13px;font-weight:800;color:#38bdf8;">⏱️ ${upStr} (${d.nodeVersion})</div>
          </div>
          <div style="background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:10px;">
            <div style="font-size:11px;color:#94a3b8;">RAM / Heap Kullanımı</div>
            <div style="margin-top:4px;font-size:13px;font-weight:800;color:#e2e8f0;">💾 ${d.rssMb} MB / ${d.heapMb} MB</div>
          </div>
          <div style="background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:10px;">
            <div style="font-size:11px;color:#94a3b8;">Veritabanı Kayıtları</div>
            <div style="margin-top:4px;font-size:12px;font-weight:700;color:#cbd5e1;">${d.db.counts.teams || 0} Takım · ${d.db.counts.matches || 0} Maç · ${d.db.counts.goals || 0} Gol</div>
          </div>
        </div>
        <div style="font-weight:800;font-size:12.5px;color:#fbbf24;margin:8px 0 4px;">🚨 Yakalanan Buton / Güvenlik / Sunucu Hataları</div>
        <div style="background:#020617;border:1px solid #1e293b;border-radius:10px;max-height:170px;overflow-y:auto;margin-bottom:10px;">${clientErrHtml}</div>
        <div style="font-weight:800;font-size:12.5px;color:#38bdf8;margin:8px 0 4px;">📜 Sunucu Denetim & Olay Kaydı</div>
        <div style="background:#020617;border:1px solid #1e293b;border-radius:10px;max-height:150px;overflow-y:auto;">${serverLogHtml || '<div style="padding:6px;font-size:12px;color:#64748b;">Kayıt yok</div>'}</div>
      `;
    } catch (err) {
      console.error('Altyapi hatasi:', err); box.innerHTML = '<div style="color:#f87171;font-size:12.5px;">Altyapı verisi şu an alınamadı.</div>';
    }
  };
})();



;(function () {
  
  ;(function () {
    if (window.__krdHideInlineTeamForm) return;
    window.__krdHideInlineTeamForm = true;

    function removeDuplicateInlineFormBadges() {
      // Puan durumu satirlarindaki takim hucresini (ilk 2-3 td) tara, en sagdaki SON 5 sutununa dokunma
      document.querySelectorAll('table tr').forEach(tr => {
        const tds = tr.querySelectorAll('td');
        if (tds.length < 6) return;
        const teamCell = tds[1] || tds[0];
        if (!teamCell) return;

        // Sadece 1 harfli G / B / M form rozeti olan kucuk kutucuklari bul
        const miniBadges = Array.from(teamCell.querySelectorAll('span, div, b, i')).filter(el => {
          if (el.children.length > 0) return false;
          const txt = (el.textContent || '').trim();
          return /^[GBM]$/.test(txt);
        });

        miniBadges.forEach(b => {
          const parentGroup = b.parentElement;
          b.style.setProperty('display', 'none', 'important');
          // Eger ebeveyn kapsayici sadece bu G/B/M kutucuklarini tutuyorsa kapsayici boslugunu da gizle
          if (parentGroup && parentGroup !== teamCell) {
            const groupText = (parentGroup.textContent || '').replace(/\s+/g, '');
            if (/^[GBM]{1,10}$/.test(groupText)) {
              parentGroup.style.setProperty('display', 'none', 'important');
            }
          }
        });
      });
    }

    window.krdOnAppMutation(removeDuplicateInlineFormBadges);
  })();
  
  
  
  
  
  

  
  ;(function () {
    if (window.__krdCleanMenuAndCl) return;
    window.__krdCleanMenuAndCl = true;

    function escSafe(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]);
      });
    }

    function applyMenuCleanup() {
      if (location.hash.startsWith('#/yonetici')) return;

      // A. Üst menüden 'Tahmin & Kupa' ve 'Skorbord' ile sağ üstteki 'Stadyum' butonunu kaldır
      document.querySelectorAll('button, a, [role="tab"]').forEach(btn => {
        if (btn.closest('#admPanel') || btn.closest('#adminPanel')) return;
        if (btn.classList.contains('krd-stadium-trigger') || (btn.getAttribute('onclick') || '').includes('openStadiumScoreboard(')) return;

        const txt = (btn.textContent || '').replace(/\s+/g, ' ').trim();
        if (/Tahmin\s*&\s*Kupa/i.test(txt) || /^🏟️?\s*Skorbord$/i.test(txt) || btn.id === 'krdNavSkorbordTab' || btn.id === 'krdTopStadiumBtn' || /^🏟️?\s*Stadyum$/i.test(txt)) {
          btn.style.setProperty('display', 'none', 'important');
        }
      });

      // B. Sayfa içindeki Tahmin Kralı, Şampiyonluk Simülatörü ve eski sıkışık Devler Ligi kutusunu gizle
      document.querySelectorAll('.card, section, div').forEach(el => {
        if (el.id === 'krdClCleanBox' || el.closest('#krdClCleanBox') || el.closest('#admPanel') || el.closest('#adminPanel')) return;
        const txt = (el.textContent || '').trim();
        if (txt.length > 30 && txt.length < 3500) {
          if (/Tahmin\s*Kralı\s*Sıralaması|1v1\s*Tahmin\s*Oyunu/i.test(txt) && !txt.includes('Puan Durumu')) {
            el.style.setProperty('display', 'none', 'important');
          }
          if (/Canlı\s*Şampiyonluk\s*&\s*Averaj\s*Simülatörü/i.test(txt) && !txt.includes('Puan Durumu')) {
            el.style.setProperty('display', 'none', 'important');
          }
          if (/1\.\s*Devler\s*Ligi/i.test(txt) && /Şampiyonlar\s*Ligi\s*maçı|Kapat/i.test(txt) && txt.length < 250) {
            el.style.setProperty('display', 'none', 'important');
          }
        }
      });
    }

    async function renderCleanChampionsLeague() {
      let box = document.getElementById('krdClCleanBox');
      if (!box) {
        box = document.createElement('div');
        box.id = 'krdClCleanBox';
        box.style.cssText = 'max-width:1100px;margin:14px auto;padding:16px;background:linear-gradient(145deg,#0b132b,#111c3d);border:1px solid rgba(250,204,21,0.45);border-radius:16px;color:#f8fafc;box-shadow:0 12px 32px rgba(0,0,0,0.45);';

        const navBtn = Array.from(document.querySelectorAll('button, [role="tab"]')).find(b => /Şampiyonlar\s*Ligi|Puan\s*&\s*İstatistik/i.test(b.textContent || ''));
        let bar = navBtn ? navBtn.parentElement : null;
        while (bar && bar.parentElement && bar.parentElement !== document.body && bar.clientHeight < 95) {
          bar = bar.parentElement;
        }
        if (bar && bar.parentElement) {
          bar.insertAdjacentElement('afterend', box);
        } else {
          const root = document.getElementById('app') || document.body;
          root.prepend(box);
        }
      }

      box.style.display = 'block';
      box.innerHTML = '<div style="color:#facc15;font-weight:800;">🌟 KRD Şampiyonlar Ligi yükleniyor...</div>';

      try {
        const [clRes, lgRes] = await Promise.all([
          fetch('/api/krd-cl?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json()),
          fetch('/api/league?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json())
        ]);
        const cl = clRes.cl || {};
        const teams = Object.fromEntries((lgRes.teams || []).map(t => [String(t.id), t]));
        const tName = id => (teams[String(id)] && teams[String(id)].name) || ('Takım #' + id);

        const teamIds = Array.isArray(cl.teamIds) ? cl.teamIds.map(String) : [];
        const matches = Array.isArray(cl.matches) ? cl.matches : [];
        const koMatches = Array.isArray(cl.koMatches) ? cl.koMatches : [];
        const ko = cl.ko || {};

        let tableHtml = '';
        if (teamIds.length && cl.mode !== 'knockout') {
          const tbl = {};
          teamIds.forEach(tid => {
            tbl[tid] = { id: tid, name: tName(tid), o: 0, g: 0, b: 0, m: 0, ag: 0, yg: 0, p: 0 };
          });
          matches.forEach(m => {
            if (!m.played) return;
            const hid = String(m.home_id ?? m.h), aid = String(m.away_id ?? m.a);
            if (!tbl[hid]) tbl[hid] = { id: hid, name: tName(hid), o: 0, g: 0, b: 0, m: 0, ag: 0, yg: 0, p: 0 };
            if (!tbl[aid]) tbl[aid] = { id: aid, name: tName(aid), o: 0, g: 0, b: 0, m: 0, ag: 0, yg: 0, p: 0 };
            const hs = Number(m.hs ?? 0), aws = Number(m.aws ?? 0);
            tbl[hid].o++; tbl[aid].o++;
            tbl[hid].ag += hs; tbl[hid].yg += aws;
            tbl[aid].ag += aws; tbl[aid].yg += hs;
            if (hs > aws) { tbl[hid].g++; tbl[hid].p += 3; tbl[aid].m++; }
            else if (aws > hs) { tbl[aid].g++; tbl[aid].p += 3; tbl[hid].m++; }
            else { tbl[hid].b++; tbl[aid].b++; tbl[hid].p += 1; tbl[aid].p += 1; }
          });
          const sorted = Object.values(tbl).sort((a, b) => (b.p - a.p) || ((b.ag - b.yg) - (a.ag - a.yg)) || (b.ag - a.ag));
          tableHtml =
            '<div style="background:#020617;border:1px solid rgba(250,204,21,0.28);border-radius:12px;padding:12px;margin-bottom:14px;overflow-x:auto;">' +
            '<div style="font-size:13px;font-weight:900;color:#fde047;margin-bottom:8px;">🏆 Şampiyonlar Ligi Puan Durumu</div>' +
            '<table style="width:100%;border-collapse:collapse;font-size:12.5px;text-align:center;">' +
            '<thead><tr style="color:#94a3b8;border-bottom:1px solid rgba(148,163,184,0.2);">' +
            '<th style="padding:6px;text-align:left;">#</th><th style="padding:6px;text-align:left;">Kulüp</th>' +
            '<th>O</th><th>G</th><th>B</th><th>M</th><th>AV</th><th style="color:#facc15;">P</th>' +
            '</tr></thead><tbody>' +
            sorted.map((r, i) => {
              const av = r.ag - r.yg;
              return '<tr style="border-bottom:1px solid rgba(148,163,184,0.08);">' +
                '<td style="padding:7px 6px;text-align:left;font-weight:900;color:' + (i < 4 ? '#facc15' : '#94a3b8') + ';">' + (i + 1) + '</td>' +
                '<td style="padding:7px 6px;text-align:left;font-weight:800;color:#f8fafc;">' + escSafe(r.name) + '</td>' +
                '<td>' + r.o + '</td><td>' + r.g + '</td><td>' + r.b + '</td><td>' + r.m + '</td>' +
                '<td>' + (av > 0 ? '+' + av : av) + '</td>' +
                '<td style="font-weight:900;color:#facc15;">' + r.p + '</td></tr>';
            }).join('') +
            '</tbody></table></div>';
        }

        const renderMatch = (m, badge) => {
          const hid = m.home_id ?? m.h;
          const aid = m.away_id ?? m.a;
          const sc = m.played ? ((m.hs ?? 0) + ' - ' + (m.aws ?? 0)) : 'VS';
          const scCss = m.played ? 'background:#d97706;color:#fff;' : 'background:#0f172a;color:#93c5fd;border:1px solid rgba(96,165,250,0.35);';
          return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:#020617;border:1px solid rgba(148,163,184,0.18);border-radius:10px;padding:9px 11px;">' +
            '<div style="flex:1;text-align:right;font-weight:800;font-size:12.5px;color:#f8fafc;">' + escSafe(tName(hid)) + '</div>' +
            '<div style="min-width:68px;text-align:center;padding:4px 8px;border-radius:7px;font-weight:900;font-size:13px;' + scCss + '">' + escSafe(sc) + '</div>' +
            '<div style="flex:1;text-align:left;font-weight:800;font-size:12.5px;color:#f8fafc;">' + escSafe(tName(aid)) + '</div>' +
            '<span style="font-size:10px;font-weight:800;color:#fde047;background:rgba(250,204,21,0.12);padding:2px 6px;border-radius:5px;">' + escSafe(badge) + '</span>' +
            '</div>';
        };

        let matchesHtml = '';
        if (matches.length) {
          const byW = {};
          matches.forEach(m => {
            const w = m.week || m.w || 1;
            if (!byW[w]) byW[w] = [];
            byW[w].push(m);
          });
          matchesHtml = Object.keys(byW).sort((a, b) => Number(a) - Number(b)).map(w =>
            '<div style="margin-bottom:12px;">' +
            '<div style="font-size:11.5px;font-weight:900;color:#93c5fd;margin-bottom:6px;">⚽ ' + w + '. HAFTA KARŞILAŞMALARI</div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:7px;">' +
            byW[w].map(m => renderMatch(m, m.played ? 'Bitti' : ('H' + w))).join('') +
            '</div></div>'
          ).join('');
        } else {
          matchesHtml = '<div style="color:#94a3b8;font-size:13px;padding:10px;background:#020617;border-radius:10px;">Henüz Şampiyonlar Ligi maçı girilmemiş.</div>';
        }

        let koHtml = '';
        if (koMatches.length) {
          koHtml = '<div style="margin-top:12px;"><div style="font-size:12.5px;font-weight:900;color:#38bdf8;margin-bottom:6px;">🔥 Eleme Turları & Final</div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:7px;">' +
            koMatches.map(m => renderMatch(m, m.round || 'Eleme')).join('') +
            '</div></div>';
        } else if (ko.sf1_h || ko.f_h) {
          koHtml = '<div style="margin-top:12px;padding:10px 12px;background:#020617;border-radius:10px;border:1px solid rgba(56,189,248,0.28);font-size:12.5px;">' +
            '<div style="color:#38bdf8;font-weight:900;margin-bottom:5px;">🏆 Eleme & Final Tablosu</div>' +
            (ko.sf1_h ? '<div>Yarı Final 1: <b>' + escSafe(ko.sf1_h) + '</b> vs <b>' + escSafe(ko.sf1_a || '?') + '</b></div>' : '') +
            (ko.sf2_h ? '<div>Yarı Final 2: <b>' + escSafe(ko.sf2_h) + '</b> vs <b>' + escSafe(ko.sf2_a || '?') + '</b></div>' : '') +
            (ko.f_h ? '<div style="color:#fde047;font-weight:900;margin-top:4px;">👑 FİNAL: <b>' + escSafe(ko.f_h) + '</b> vs <b>' + escSafe(ko.f_a || '?') + '</b></div>' : '') +
            '</div>';
        }

        box.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid rgba(250,204,21,0.22);">' +
          '<div><div style="font-size:16px;font-weight:900;color:#facc15;">🌟 ' + escSafe(cl.season || 'KRD Şampiyonlar Ligi') + '</div>' +
          (cl.note ? '<div style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">' + escSafe(cl.note) + '</div>' : '') +
          '</div>' +
          '<button type="button" onclick="document.getElementById(\'krdClCleanBox\').style.display=\'none\'" style="background:rgba(239,68,68,0.2);color:#fca5a5;border:1px solid rgba(239,68,68,0.4);border-radius:8px;padding:4px 10px;font-weight:800;cursor:pointer;">✕ Kapat</button>' +
          '</div>' +
          tableHtml + matchesHtml + koHtml;
      } catch (e) {
        box.innerHTML = '<div style="color:#f87171;">Şampiyonlar Ligi verisi yüklenemedi.</div>';
      }
    }

    document.addEventListener('click', function (ev) {
      const btn = ev.target && ev.target.closest('button, a, [role="tab"]');
      if (!btn || btn.closest('#admPanel') || btn.closest('#adminPanel')) return;
      const txt = (btn.textContent || '').replace(/\s+/g, ' ').trim();
      if (/Şampiyonlar\s*Ligi$/i.test(txt) && txt.length <= 28 && !btn.getAttribute('onclick')) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        renderCleanChampionsLeague();
        const box = document.getElementById('krdClCleanBox');
        if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, true);

    document.addEventListener("hashchange", applyMenuCleanup);
    document.addEventListener('DOMContentLoaded', function () {
      applyMenuCleanup();
    });
  })();

  
  ;(function () {
    window.krdAskAdminAdvisor = async function (presetQ) {
      const inp = document.getElementById('krdAdminAdvisorInp');
      const out = document.getElementById('krdAdminAdvisorOut');
      const btn = document.getElementById('krdAdminAdvisorBtn');
      if (!inp || !out) return;

      const q = (typeof presetQ === 'string' && presetQ.trim()) ? presetQ.trim() : inp.value.trim();
      if (!q) { inp.focus(); return; }
      if (typeof presetQ === 'string' && presetQ.trim()) inp.value = presetQ.trim();

      if (btn) btn.disabled = true;
      out.style.display = 'block';
      out.innerHTML = '<div style="color:#38bdf8;font-weight:800;">🧠 Gerçek oynanan maçlar, hükmen skorlar ve site veritabanı analiz ediliyor...</div>';

      const escLocal = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

      try {
        let d = null;
        if (typeof apiReq === 'function') {
          d = await apiReq('POST', '/api/admin/krd-ai-advisor', { question: q });
        } else {
          const r = await fetch('/api/admin/krd-ai-advisor', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question: q })
          });
          const rawTxt = await r.text();
          try { d = JSON.parse(rawTxt); } catch (_) { d = { ok: 0, err: 'HTTP ' + r.status + ': ' + rawTxt.slice(0, 140) }; }
        }

        if (d && d.reply) {
          out.innerHTML =
            '<div style="font-size:11.5px;font-weight:900;color:#38bdf8;margin-bottom:6px;">🧠 KRD Yönetici AI Danışmanı Analizi:</div>' +
            '<div style="white-space:pre-wrap;word-break:break-word;line-height:1.58;color:#f1f5f9;font-size:13px;">' + escLocal(d.reply) + '</div>';
        } else {
          const errDetail = (d && (d.err || d.error || d.message)) || ('Beklenmeyen yanıt: ' + JSON.stringify(d || {}));
          out.innerHTML = '<div style="color:#f87171;">⚠️ Hata: ' + escLocal(errDetail) + '</div>';
        }
      } catch (e) {
        console.error('Analiz hatasi:', e); out.innerHTML = '<div style="color:#f87171;">⚠️ Bağlantı veya yetki sorunu oluştu.</div>';
      } finally {
        if (btn) btn.disabled = false;
      }
    };
  })();
  
  

  /* KRD_AI_LOCKED_START: Bu bloga dokunma */
  if (window.__krdAiUiLoaded) return;
  window.__krdAiUiLoaded = true;

  let chatOpen = false;
  let busy = false;
  let myTeam = localStorage.getItem('krd_ai_my_team') || '';
  const messages = [
    { role: 'ai', text: '✦ Selam! Ben KRD AI — KRD PES Ligi canlı analiz asistanın. Yukarıdan takımını seçip fikstürünü, gol & averaj durumunu, rakip analizini veya şampiyonluk yarışını sorabilirsin.' }
  ];

  function escAi(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function ensureAiStyles() {
    if (document.getElementById('krdAiStyles')) return;
    const st = document.createElement('style');
    st.id = 'krdAiStyles';
    st.textContent = `
      #krdAiFab {
        position: fixed !important; right: 16px !important; bottom: 18px !important; z-index: 99980 !important;
        background: linear-gradient(135deg, #2563eb, #7c3aed) !important;
        color: #fff !important; border: 1px solid rgba(147,197,253,0.55) !important;
        border-radius: 999px !important; padding: 11px 16px !important;
        font-weight: 900 !important; font-size: 13.5px !important;
        box-shadow: 0 12px 30px rgba(37,99,235,0.45) !important;
        cursor: pointer !important; display: flex !important; align-items: center !important; gap: 7px !important;
      }
      #krdAiDrawer {
        position: fixed !important; right: 16px !important; bottom: 72px !important; z-index: 99985 !important;
        width: min(390px, calc(100vw - 28px)) !important; max-height: 76vh !important;
        background: #0b1120 !important; border: 1px solid rgba(96,165,250,0.45) !important;
        border-radius: 18px !important; box-shadow: 0 24px 60px rgba(0,0,0,0.8) !important;
        display: none; flex-direction: column; overflow: hidden; color: #f8fafc;
        font-family: system-ui, -apple-system, sans-serif;
      }
      #krdAiDrawer.open { display: flex !important; }
      .krd-ai-head {
        background: linear-gradient(135deg, #1e293b, #0f172a); padding: 11px 13px;
        border-bottom: 1px solid #1e293b; display: flex; align-items: center; justify-content: space-between; gap: 8px;
      }
      .krd-ai-teamrow {
        padding: 7px 12px; background: #0f172a; border-bottom: 1px solid #1e293b;
        display: flex; align-items: center; gap: 6px; font-size: 12px;
      }
      .krd-ai-teamrow select {
        flex: 1; background: #020617; color: #f8fafc; border: 1px solid #334155;
        border-radius: 8px; padding: 4px 8px; font-size: 12px; font-weight: 700;
      }
      .krd-ai-msgs {
        padding: 12px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 8px;
        max-height: 320px;
      }
      .krd-ai-msg {
        padding: 9px 12px; border-radius: 13px; font-size: 13px; line-height: 1.45;
        white-space: pre-wrap; word-break: break-word; max-width: 90%;
      }
      .krd-ai-msg.ai { background: #1e293b; color: #f1f5f9; align-self: flex-start; border-bottom-left-radius: 4px; }
      .krd-ai-msg.user { background: #2563eb; color: #fff; align-self: flex-end; border-bottom-right-radius: 4px; }
      .krd-ai-chips {
        padding: 6px 10px; display: flex; gap: 6px; overflow-x: auto; border-top: 1px solid #1e293b; background: #080d1a;
      }
      .krd-ai-chip {
        background: #1e293b; color: #93c5fd; border: 1px solid #334155; border-radius: 999px;
        padding: 4px 10px; font-size: 11.5px; font-weight: 700; white-space: nowrap; cursor: pointer;
      }
      .krd-ai-form {
        display: flex; gap: 6px; padding: 9px 10px; background: #0f172a; border-top: 1px solid #1e293b;
      }
      .krd-ai-form input {
        flex: 1; background: #020617; color: #fff; border: 1px solid #334155;
        border-radius: 10px; padding: 8px 10px; font-size: 13px;
      }
      .krd-ai-form button {
        background: #2563eb; color: #fff; border: none; border-radius: 10px;
        padding: 0 14px; font-weight: 800; font-size: 13px; cursor: pointer;
      }
    `;
    document.head.appendChild(st);
  }

  
  window.__krdAiPublicCfg = window.__krdAiPublicCfg || {
    enabled: true,
    hideChatFab: false,
    allowMatchAnalysis: true,
    adminOnly: false,
    publicRules: ''
  };

  window.krdApplyAiVisibilityRules = function () {
    const d = window.__krdAiPublicCfg || { enabled: true, hideChatFab: false, allowMatchAnalysis: true, adminOnly: false };
    const isAdmin = typeof ME !== 'undefined' && ME && ME.admin;

    // 1. Sag alt sohbet balonu: AI kapaliysa VEYA Balon gizliyse herkes icin gizle; Sadece Yonetici modunda ise sadece ziyaretciye gizle
    const fab = document.getElementById('krdAiFab');
    const drawer = document.getElementById('krdAiDrawer');
    const hideFab = (!d.enabled) || (!!d.hideChatFab) || (!!d.adminOnly && !isAdmin);
    if (fab) {
      fab.style.setProperty('display', hideFab ? 'none' : 'flex', 'important');
    }
    if (hideFab && drawer) {
      drawer.classList.remove('open');
    }

    // 2. Mac onu AI Analiz butonlari: AI kapaliysa VEYA Mac Analizi kapaliysa herkes icin gizle; Sadece Yonetici modunda ziyaretciye gizle
    const hideMatchBtns = (!d.enabled) || (d.allowMatchAnalysis === false) || (!!d.adminOnly && !isAdmin);
    document.querySelectorAll('.krd-ai-match-btn').forEach(btn => {
      btn.style.setProperty('display', hideMatchBtns ? 'none' : 'inline-flex', 'important');
    });

    // 3. Sohbet icindeki Kurallar panelini guncelle
    const rulesBox = document.getElementById('krdAiPublicRulesPanel');
    if (rulesBox) {
      rulesBox.textContent = d.publicRules || 'Henüz özel kural girilmedi.';
    }
  };

  let aiConfigInFlight = false;
  window.krdSyncPublicAiConfig = async function () {
    if (document.hidden || aiConfigInFlight) return;
    aiConfigInFlight = true;
    try {
      const r = await fetch('/api/krd-ai-public?t=' + Date.now(), { cache: 'no-store' });
      const d = await r.json();
      if (r.ok && d.ok) {
        window.__krdAiPublicCfg = d;
        window.krdApplyAiVisibilityRules();
      }
    } catch (_) {} finally { aiConfigInFlight = false; }
  };
  setTimeout(() => { window.krdSyncPublicAiConfig(); }, 700);
  setInterval(() => { if (!document.hidden) window.krdSyncPublicAiConfig(); }, 30000);

  function renderChatBody() {
    const box = document.getElementById('krdAiMsgs');
    if (!box) return;
    box.innerHTML = messages.map(m =>
      `<div class="krd-ai-msg ${m.role}">${escAi(m.text)}</div>`
    ).join('') + (busy ? '<div class="krd-ai-msg ai" style="color:#93c5fd;">⏳ Lig verileri analiz ediliyor...</div>' : '');
    box.scrollTop = box.scrollHeight;
  }

  async function askAi(text) {
    const q = String(text || '').trim();
    if (!q || busy) return;
    messages.push({ role: 'user', text: q });
    busy = true;
    renderChatBody();
    try {
      const ctrl = new AbortController();
      const tmr = setTimeout(() => ctrl.abort(), 14000);
      const r = await fetch('/api/krd-ai', {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'chat', question: q, myTeam })
      });
      clearTimeout(tmr);
      const d = await r.json();
      if (!r.ok || !d.ok) {
        messages.push({ role: 'ai', text: '⚠️ ' + (d.error || 'Yanıt alınamadı.') });
      } else {
        messages.push({ role: 'ai', text: d.reply });
      }
    } catch (_) {
      messages.push({ role: 'ai', text: '⚠️ Sunucuya bağlanılamadı.' });
    } finally {
      busy = false;
      renderChatBody();
    }
  }

  window.openMatchAiAnalysis = async function (mid) {
    chatOpen = true;
    mountAiWidgets();
    const drawer = document.getElementById('krdAiDrawer');
    if (drawer) drawer.classList.add('open');
    messages.push({ role: 'user', text: '🔮 Maç #' + mid + ' için maç önü AI analizi yap' });
    busy = true;
    renderChatBody();
    try {
      const ctrl = new AbortController();
      const tmr = setTimeout(() => ctrl.abort(), 14000);
      const r = await fetch('/api/krd-ai', {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'match', matchId: Number(mid) })
      });
      clearTimeout(tmr);
      const d = await r.json();
      messages.push({ role: 'ai', text: (r.ok && d.ok) ? d.reply : ('⚠️ ' + (d.error || 'Analiz alınamadı.')) });
    } catch (_) {
      messages.push({ role: 'ai', text: '⚠️ Bağlantı hatası.' });
    } finally {
      busy = false;
      renderChatBody();
    }
  };

  
  
  
  
  
  let krdAiTabActive = false;
  let krdAiTabObserver = null;
  let krdAiTabScheduled = false;

  function ensureSeparateAiAdminTab() {
    if (!(typeof ME !== 'undefined' && ME && ME.admin) ||
        !window.krdHasAdminPermission || !window.krdHasAdminPermission('ai')) {
      document.getElementById('krdAiSeparateTabBtn')?.remove();
      document.getElementById('krdAdminAiSeparateView')?.remove();
      document.querySelectorAll('[data-krd-hidden-by-ai="1"]').forEach(el => {
        el.style.display = '';
        el.removeAttribute('data-krd-hidden-by-ai');
      });
      krdAiTabActive = false;
      return;
    }
    if (window.__krdIsTyping) return;
    if (document.getElementById('krdAiSeparateTabBtn')) return;

    const tabBar = document.getElementById('krdAdmMainTabs') ||
      document.querySelector('#app .adm-tabs-grid, #app .tabs');
    if (!tabBar) return;

    const aiTabBtn = document.createElement('button');
    aiTabBtn.id = 'krdAiSeparateTabBtn';
    aiTabBtn.type = 'button';
    aiTabBtn.className = 'sm';
    aiTabBtn.innerHTML = '🤖 KRD AI';
    aiTabBtn.onclick = function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      krdAiTabActive = true;
      renderSeparateAiTab();
    };
    tabBar.appendChild(aiTabBtn);

    tabBar.addEventListener('click', function (ev) {
      const clicked = ev.target && ev.target.closest('button, [role="tab"]');
      if (clicked && clicked.id !== 'krdAiSeparateTabBtn' && krdAiTabActive) {
        krdAiTabActive = false;
        renderSeparateAiTab();
      }
    }, true);
  }

  window.krdCloseSeparateAiTab = function () {
    krdAiTabActive = false;
    const aiTabBtn = document.getElementById('krdAiSeparateTabBtn');
    if (aiTabBtn) {
      aiTabBtn.classList.remove('active', 'on');
      aiTabBtn.style.outline = '';
    }
    const aiView = document.getElementById('krdAdminAiSeparateView');
    if (aiView) aiView.style.display = 'none';
    document.querySelectorAll('[data-krd-hidden-by-ai="1"]').forEach(el => {
      el.style.display = '';
      el.removeAttribute('data-krd-hidden-by-ai');
    });
  };

  function renderSeparateAiTab() {
    if (!window.krdHasAdminPermission || !window.krdHasAdminPermission('ai')) {
      ensureSeparateAiAdminTab();
      return;
    }
    const aiTabBtn = document.getElementById('krdAiSeparateTabBtn');
    if (!aiTabBtn) return;

    const tabBar = aiTabBtn.parentElement;
    // Sekme cubugundan yukari tirmanarak asil panel/icerik kapsayicisini bul
    let container = tabBar;
    while (container && container.parentElement && !container.classList.contains('panel') && container.id !== 'app') {
      container = container.parentElement;
    }
    if (!container) container = tabBar.parentElement || document.body;

    const siblingTabs = Array.from(tabBar.querySelectorAll('button, [role="tab"]')).filter(b => b.id !== 'krdAiSeparateTabBtn');
    let aiView = document.getElementById('krdAdminAiSeparateView');

    if (!krdAiTabActive) {
      window.krdCloseSeparateAiTab();
      return;
    }

    // Açık olan Bakım Modu / Site Yönetim Merkezi kutusunu kapat (iki menü üst üste açılmasın)
    const openMaintBox = document.getElementById('krdQuickMaintBox');
    if (openMaintBox) openMaintBox.remove();

    // KRD AI sekmesi secili: diger sekmelerin aktiflik sinifini kaldir
    siblingTabs.forEach(b => b.classList.remove('active', 'on'));
    aiTabBtn.classList.add('active', 'on');
    aiTabBtn.style.outline = '1px solid rgba(167,139,250,0.8)';

    // Hem tabBar seviyesindeki hem de container seviyesindeki sekme sonrasi icerik bloklarini gizle
    const hideSiblingsAfter = (parentEl, refNode) => {
      if (!parentEl || !refNode) return;
      let passed = false;
      Array.from(parentEl.children).forEach(ch => {
        if (ch === refNode || ch.contains(refNode)) {
          passed = true;
          return;
        }
        if (!passed) return;
        if (ch.id === 'krdAdminAiSeparateView') return;
        if (ch.style.display !== 'none') {
          ch.setAttribute('data-krd-hidden-by-ai', '1');
          ch.style.display = 'none';
        }
      });
    };

    let curNode = tabBar;
    while (curNode && curNode !== document.body) {
      if (curNode.parentElement) {
        hideSiblingsAfter(curNode.parentElement, curNode);
      }
      if (curNode.classList && curNode.classList.contains('panel')) break;
      curNode = curNode.parentElement;
    }

    if (!aiView) {
      aiView = document.createElement('div');
      aiView.id = 'krdAdminAiSeparateView';
      aiView.style.marginTop = '12px';
      aiView.innerHTML = "<div id=\"krdAdminAiBulletinCard\" class=\"card\" style=\"border:1px solid rgba(167,139,250,0.45);background:rgba(15,23,42,0.97);padding:16px;border-radius:14px;width:100%;box-sizing:border-box;\">\n  <div style=\"display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px;\">\n    <div style=\"font-weight:900;font-size:16px;color:#c4b5fd;\">🤖 KRD AI Kontrol Merkezi, Takım Test Logları & Bülten</div>\n    <div style=\"display:flex;gap:8px;flex-wrap:wrap;\">\n      <button type=\"button\" class=\"xs\" onclick=\"window.krdLoadAdminAiControl&&window.krdLoadAdminAiControl();window.krdLoadAdminAiLogs&&window.krdLoadAdminAiLogs()\">🔄 Tümünü Yenile</button>\n      <button type=\"button\" class=\"xs\" onclick=\"window.krdSaveAdminAiControl&&window.krdSaveAdminAiControl(true)\">🧹 Önbelleği Sıfırla</button>\n    </div>\n  </div>\n\n  <div style=\"background:linear-gradient(135deg,#07152b,#11183c);border:1px solid rgba(56,189,248,0.5);border-radius:12px;padding:14px;margin-bottom:14px;\">\n    <div style=\"font-weight:900;font-size:15px;color:#38bdf8;margin-bottom:4px;\">🧠 KRD Yönetici AI Danışmanı (Teknik & Lig Karar Merkezi)</div>\n    <div style=\"font-size:12px;color:#cbd5e1;margin-bottom:10px;\">Ana menüdeki bottan farklı olarak tüm veritabanı, pasif/hükmen kayıtları, Şampiyonlar Ligi ve site mimarisine tam erişir.</div>\n    <div style=\"display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;\">\n      <button type=\"button\" class=\"xs\" style=\"background:#1e293b;color:#fca5a5;border:1px solid rgba(248,113,113,0.4);\" onclick=\"window.krdAskAdminAdvisor('Ligdeki tüm takımların oynadığı maç sayılarını ve hükmen mağlubiyetlerini incele. Ligden kimi atmalıyım, kimlere uyarı vermeliyim?')\">🚨 Ligden kimi atayım?</button>\n      <button type=\"button\" class=\"xs\" style=\"background:#1e293b;color:#fde047;border:1px solid rgba(250,204,21,0.4);\" onclick=\"window.krdAskAdminAdvisor('Maç eksiği en fazla olan ve fikstürü aksatan pasif takımları sırala.')\">⏳ Pasif takımlar kimler?</button>\n      <button type=\"button\" class=\"xs\" style=\"background:#1e293b;color:#93c5fd;border:1px solid rgba(96,165,250,0.4);\" onclick=\"window.krdAskAdminAdvisor('Sitenin mevcut teknik mimarisini, PostgreSQL tablolarını, Şampiyonlar Ligi modülünü ve iyileştirme önerilerini özetle.')\">🛠️ Site teknik durumu & öneriler</button>\n      <button type=\"button\" class=\"xs\" style=\"background:#1e293b;color:#6ee7b7;border:1px solid rgba(52,211,153,0.4);\" onclick=\"window.krdAskAdminAdvisor('KRD Şampiyonlar Ligi mevcut durumunu ve katılımcı dağılımını analiz et.')\">🌟 Şampiyonlar Ligi analizi</button>\n    </div>\n    <div style=\"display:flex;gap:8px;flex-wrap:wrap;\">\n      <input type=\"text\" id=\"krdAdminAdvisorInp\" onkeydown=\"if(event.key==='Enter'){event.preventDefault();window.krdAskAdminAdvisor();}\" placeholder=\"Yönetici sorusu sor (Örn: Ligden kimi atayım? veya Veritabanı nasıl çalışıyor?)...\" style=\"flex:1;min-width:220px;background:#020617;color:#fff;border:1px solid #334155;border-radius:9px;padding:9px 12px;font-size:13px;\" />\n      <button type=\"button\" id=\"krdAdminAdvisorBtn\" class=\"xs\" style=\"background:#0284c7;color:#fff;font-weight:900;padding:9px 16px;font-size:13px;\" onclick=\"window.krdAskAdminAdvisor()\">🚀 Analiz Et</button>\n    </div>\n    <div id=\"krdAdminAdvisorOut\" style=\"display:none;margin-top:10px;background:#020617;border:1px solid #1e293b;border-radius:10px;padding:12px;\"></div>\n  </div>\n  <div id=\"krdAiCtrlStatus\" style=\"font-size:13px;background:#020617;border:1px solid #1e293b;border-radius:10px;padding:10px 12px;margin-bottom:14px;color:#cbd5e1;line-height:1.5;\">Durum yükleniyor...</div>\n\n  <div style=\"display:flex;flex-direction:column;gap:10px;margin-bottom:14px;\">\n    <label style=\"display:flex;align-items:center;gap:10px;background:#020617;border:1px solid #1e293b;border-radius:10px;padding:11px 14px;font-size:13.5px;font-weight:800;color:#f8fafc;cursor:pointer;\">\n      <input type=\"checkbox\" id=\"krdAiEnabledChk\" checked onchange=\"window.krdSaveAdminAiControl&&window.krdSaveAdminAiControl(false)\" style=\"width:17px;height:17px;\" />\n      <span>🟢 AI Sistemini Aç / Kapat (Kapatılırsa tüm AI özellikleri durur)</span>\n    </label>\n    <label style=\"display:flex;align-items:center;gap:10px;background:#020617;border:1px solid #1e293b;border-radius:10px;padding:11px 14px;font-size:13.5px;font-weight:800;color:#f8fafc;cursor:pointer;\">\n      <input type=\"checkbox\" id=\"krdAiHideFabChk\" onchange=\"window.krdSaveAdminAiControl&&window.krdSaveAdminAiControl(false)\" style=\"width:17px;height:17px;\" />\n      <span>🙈 Sağ Alt Sohbet Balonunu Gizle</span>\n    </label>\n    <label style=\"display:flex;align-items:center;gap:10px;background:#020617;border:1px solid #1e293b;border-radius:10px;padding:11px 14px;font-size:13.5px;font-weight:800;color:#f8fafc;cursor:pointer;\">\n      <input type=\"checkbox\" id=\"krdAiMatchBtnChk\" checked onchange=\"window.krdSaveAdminAiControl&&window.krdSaveAdminAiControl(false)\" style=\"width:17px;height:17px;\" />\n      <span>🔮 Maç Önü AI Analiz Butonlarını Göster</span>\n    </label>\n    <label style=\"display:flex;align-items:center;gap:10px;background:#020617;border:1px solid #1e293b;border-radius:10px;padding:11px 14px;font-size:13.5px;font-weight:800;color:#fbbf24;cursor:pointer;\">\n      <input type=\"checkbox\" id=\"krdAiAdminOnlyChk\" onchange=\"window.krdSaveAdminAiControl&&window.krdSaveAdminAiControl(false)\" style=\"width:17px;height:17px;\" />\n      <span>🔐 Sadece Yöneticilere Açık (Ziyaretçilere Kısıtla)</span>\n    </label>\n  </div>\n\n  <div style=\"display:flex;flex-direction:column;gap:10px;margin-bottom:14px;\">\n    <div style=\"display:flex;align-items:center;justify-content:space-between;gap:10px;background:#020617;border:1px solid #1e293b;border-radius:10px;padding:10px 14px;font-size:13px;color:#cbd5e1;\">\n      <span>⏱️ Kullanıcı Başına Dakikalık Soru Limiti:</span>\n      <input type=\"number\" id=\"krdAiRateInp\" min=\"1\" max=\"60\" value=\"6\" style=\"width:74px;background:#0f172a;color:#fff;border:1px solid #334155;border-radius:8px;padding:6px 8px;font-weight:800;font-size:13px;\" />\n    </div>\n    <div style=\"display:flex;align-items:center;justify-content:space-between;gap:10px;background:#020617;border:1px solid #1e293b;border-radius:10px;padding:10px 14px;font-size:13px;color:#cbd5e1;\">\n      <span>🎙️ AI Yorumcu Üslubu:</span>\n      <select id=\"krdAiStyleSel\" style=\"background:#0f172a;color:#fff;border:1px solid #334155;border-radius:8px;padding:6px 10px;font-size:13px;font-weight:700;\">\n        <option value=\"analist\">📊 Resmi Spor Analisti</option>\n        <option value=\"spiker\">🔥 Esprili Spor Spikeri</option>\n        <option value=\"kisa\">⚡ Kısa & İstatistik Odaklı</option>\n      </select>\n    </div>\n  </div>\n\n  <div style=\"margin-bottom:12px;\">\n    <div style=\"font-size:13px;font-weight:800;color:#93c5fd;margin-bottom:6px;\">📋 Herkese Görünür KRD AI Kullanım Kuralları (Sohbetteki \"Kurallar\" butonunda görünür):</div>\n    <textarea id=\"krdAiPublicRulesInp\" rows=\"4\" maxlength=\"1200\" placeholder=\"Oyuncuların göreceği AI kurallarını buraya yazın...\" style=\"width:100%;box-sizing:border-box;background:#020617;color:#fff;border:1px solid #334155;border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.5;\"></textarea>\n  </div>\n\n  <div style=\"margin-bottom:12px;\">\n    <div style=\"font-size:13px;font-weight:800;color:#c4b5fd;margin-bottom:6px;\">🧠 AI Arka Plan Özel Talimatı (Sadece yapay zekaya gizli kural):</div>\n    <input type=\"text\" id=\"krdAiNoteInp\" maxlength=\"500\" placeholder=\"Örn: Şampiyonluk yarışında averaj farkını mutlaka vurgula...\" style=\"width:100%;box-sizing:border-box;background:#020617;color:#fff;border:1px solid #334155;border-radius:10px;padding:10px 12px;font-size:13px;\" />\n  </div>\n\n  <div style=\"display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:18px;\">\n    <button type=\"button\" class=\"xs\" style=\"background:#2563eb;color:#fff;font-weight:900;padding:9px 16px;font-size:13px;\" onclick=\"window.krdSaveAdminAiControl&&window.krdSaveAdminAiControl(false)\">💾 Tüm AI Ayarlarını & Kuralları Kaydet</button>\n    <span id=\"krdAiSaveFeedback\" style=\"font-size:12.5px;\"></span>\n  </div>\n\n  <div style=\"border-top:1px solid #1e293b;padding-top:14px;margin-bottom:18px;\">\n    <div style=\"display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;\">\n      <div style=\"font-weight:900;font-size:14.5px;color:#93c5fd;\">📰 Haftalık Spor Bülteni Üretici</div>\n      <button type=\"button\" class=\"xs\" onclick=\"window.generateAdminAiBulletin&&window.generateAdminAiBulletin()\">✨ Haftalık Bülten Üret</button>\n    </div>\n    <div id=\"krdAdminBulletinOut\"><div style=\"font-size:12.5px;color:#94a3b8;\">Son oynanan haftanın skorlarını ve liderlik yarışını tek tıkla haber bültenine dönüştürün.</div></div>\n  </div>\n\n  <div style=\"border-top:1px solid #1e293b;padding-top:14px;\">\n    <div style=\"display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;\">\n      <div style=\"font-weight:900;font-size:14.5px;color:#38bdf8;\">📜 Hangi Takım Ne Sordu & Ne Yazdı? (Canlı Test & Sohbet Kayıtları)</div>\n      <div style=\"display:flex;gap:6px;\">\n        <button type=\"button\" class=\"xs\" onclick=\"window.krdLoadAdminAiLogs&&window.krdLoadAdminAiLogs()\">🔄 Kayıtları Yenile</button>\n        <button type=\"button\" class=\"xs\" style=\"color:#fca5a5;\" onclick=\"window.krdClearAdminAiLogs&&window.krdClearAdminAiLogs()\">🗑 Kayıtları Temizle</button>\n      </div>\n    </div>\n    <div id=\"krdAiLogsListBox\" style=\"max-height:520px;overflow-y:auto;\">Kayıtlar yükleniyor...</div>\n  </div>\n</div>";
      const innerCard = aiView.firstElementChild;
      if (innerCard) innerCard.style.display = 'block';
      tabBar.insertAdjacentElement('afterend', aiView);
    } else {
      aiView.style.display = 'block';
      if (!aiView.parentNode || !aiView.parentNode.isConnected) {
        tabBar.insertAdjacentElement('afterend', aiView);
      }
    }
    if (typeof window.krdLoadAdminAiControl === 'function') window.krdLoadAdminAiControl();
    if (typeof window.krdLoadAdminAiLogs === 'function') window.krdLoadAdminAiLogs();
  }

  function scheduleSeparateAiTabSync() {
    if (krdAiTabScheduled || document.hidden) return;
    krdAiTabScheduled = true;
    requestAnimationFrame(() => {
      krdAiTabScheduled = false;
      ensureSeparateAiAdminTab();
      if (krdAiTabActive) {
        const aiView = document.getElementById('krdAdminAiSeparateView');
        if (!aiView || aiView.style.display === 'none') renderSeparateAiTab();
      }
    });
  }
  function observeSeparateAiTabHost() {
    const app = document.getElementById('app');
    if (!app || krdAiTabObserver) return;
    krdAiTabObserver = new MutationObserver(scheduleSeparateAiTabSync);
    krdAiTabObserver.observe(app, { childList: true, subtree: true });
    scheduleSeparateAiTabSync();
  }
  observeSeparateAiTabHost();
  document.addEventListener('DOMContentLoaded', observeSeparateAiTabHost);
  document.addEventListener('visibilitychange', scheduleSeparateAiTabSync);
  window.addEventListener('hashchange', scheduleSeparateAiTabSync);
  /* KRD_AI_LOCKED_END */




  window.krdLoadAdminAiControl = async function () {
    const statusEl = document.getElementById('krdAiCtrlStatus');
    if (!statusEl) return;
    try {
      const r = await fetch('/api/admin/krd-ai-control?t=' + Date.now(), { cache: 'no-store' });
      const d = await r.json();
      if (!r.ok || !d.ok) {
        statusEl.innerHTML = '<span style="color:#f87171;">Durum okunamadı (' + r.status + ')</span>';
        return;
      }
      const keyBadge = d.hasKey
        ? '<span style="color:#34d399;font-weight:800;">🔑 API Bağlı</span>'
        : '<span style="color:#f87171;font-weight:800;">⚠️ API Key Eksik</span>';
      const stateBadge = d.enabled
        ? '<span style="color:#34d399;font-weight:800;">🟢 AI Açık</span>'
        : '<span style="color:#fbbf24;font-weight:800;">⛔ AI Kapalı</span>';
      statusEl.innerHTML = `${stateBadge} · ${keyBadge} · <span style="color:#93c5fd;">API: <b>${d.stats.apiCalls}</b> | Önbellek: <b>${d.stats.cacheHits}</b> | Engel: <b>${d.stats.blocked}</b></span>`;

      const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = !!val; };
      setChk('krdAiEnabledChk', d.enabled);
      setChk('krdAiHideFabChk', d.hideChatFab);
      setChk('krdAiMatchBtnChk', d.allowMatchAnalysis !== false);
      setChk('krdAiAdminOnlyChk', d.adminOnly);

      const rateInp = document.getElementById('krdAiRateInp');
      const styleSel = document.getElementById('krdAiStyleSel');
      const pubRulesInp = document.getElementById('krdAiPublicRulesInp');
      const noteInp = document.getElementById('krdAiNoteInp');
      if (rateInp && document.activeElement !== rateInp) rateInp.value = d.rateLimitPerMin;
      if (styleSel && document.activeElement !== styleSel) styleSel.value = d.personaStyle || 'analist';
      if (pubRulesInp && document.activeElement !== pubRulesInp) pubRulesInp.value = d.publicRules || '';
      if (noteInp && document.activeElement !== noteInp) noteInp.value = d.customNote || '';
    } catch (_) {}
  };

  window.krdSaveAdminAiControl = async function (clearCacheOnly) {
    const saveFeedback = document.getElementById('krdAiSaveFeedback');
    if (saveFeedback) saveFeedback.textContent = '⏳ Kaydediliyor...';
    try {
      const payload = clearCacheOnly
        ? { clearCache: true }
        : {
            enabled: !!document.getElementById('krdAiEnabledChk')?.checked,
            hideChatFab: !!document.getElementById('krdAiHideFabChk')?.checked,
            allowMatchAnalysis: !!document.getElementById('krdAiMatchBtnChk')?.checked,
            adminOnly: !!document.getElementById('krdAiAdminOnlyChk')?.checked,
            rateLimitPerMin: Number(document.getElementById('krdAiRateInp')?.value || 6),
            personaStyle: String(document.getElementById('krdAiStyleSel')?.value || 'analist'),
            publicRules: String(document.getElementById('krdAiPublicRulesInp')?.value || ''),
            customNote: String(document.getElementById('krdAiNoteInp')?.value || '')
          };
      const r = await fetch('/api/admin/krd-ai-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const d = await r.json();
      if (r.ok && d.ok) {
        const msg = clearCacheOnly ? '🧹 Önbellek temizlendi!' : (d.savedToDb ? '✅ Veritabanına kalıcı kaydedildi ve uygulandı!' : ('⚠️ Ayar uygulandı ama DB uyarısı: ' + (d.dbErr || 'bağlantı')));
        if (saveFeedback) saveFeedback.innerHTML = '<span style="color:#34d399;font-weight:800;">' + msg + '</span>';
        if (typeof toast === 'function') toast(msg);
        await window.krdLoadAdminAiControl();
        if (typeof window.krdSyncPublicAiConfig === 'function') await window.krdSyncPublicAiConfig();
      } else {
        if (saveFeedback) saveFeedback.innerHTML = '<span style="color:#f87171;">⚠️ Kayıt hatası</span>';
      }
    } catch (e) {
      if (saveFeedback) saveFeedback.innerHTML = '<span style="color:#f87171;">⚠️ Bağlantı hatası: ' + e.message + '</span>';
      if (typeof toast === 'function') toast('⚠️ Ayar kaydedilemedi: ' + e.message, 1);
    }
  };

  
  
  

  window.krdLoadAdminAiLogs = async function () {
    const box = document.getElementById('krdAiLogsListBox');
    if (!box) return;
    box.innerHTML = '<div style="color:#93c5fd;font-size:12.5px;">⏳ Soru ve yanıt kayıtları yükleniyor...</div>';
    try {
      const r = await fetch('/api/admin/krd-ai-logs?t=' + Date.now(), { cache: 'no-store' });
      const d = await r.json();
      if (!r.ok || !d.ok) {
        box.innerHTML = '<div style="color:#f87171;font-size:12.5px;">Kayıtlar okunamadı.</div>';
        return;
      }
      const logs = Array.isArray(d.logs) ? d.logs : [];
      if (!logs.length) {
        box.innerHTML = '<div style="color:#94a3b8;font-size:12.5px;padding:8px;">Henüz kaydedilmiş AI sorusu yok.</div>';
        return;
      }
      box.innerHTML = logs.map(item => {
        const dt = item.created_at ? new Date(item.created_at).toLocaleString('tr-TR') : '';
        const badge = item.mode === 'match'
          ? '<span style="background:rgba(124,58,237,0.25);color:#ddd6fe;border:1px solid rgba(167,139,250,0.4);padding:2px 7px;border-radius:6px;font-size:11px;font-weight:800;">🔮 Maç Analizi</span>'
          : '<span style="background:rgba(37,99,235,0.25);color:#93c5fd;border:1px solid rgba(96,165,250,0.4);padding:2px 7px;border-radius:6px;font-size:11px;font-weight:800;">💬 Sohbet</span>';
        const cacheTag = item.cached ? ' <span style="color:#34d399;font-size:11px;">(Önbellek)</span>' : '';
        return `
          <div style="background:#020617;border:1px solid #1e293b;border-radius:11px;padding:11px 12px;margin-bottom:9px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
              <div style="font-weight:900;font-size:13px;color:#f8fafc;">👕 Takım: <span style="color:#38bdf8;">${escAi(item.team || 'Belirtilmedi')}</span> ${badge}${cacheTag}</div>
              <div style="font-size:11px;color:#64748b;">${escAi(dt)}</div>
            </div>
            <div style="font-size:12.5px;color:#e2e8f0;background:#0f172a;padding:7px 9px;border-radius:8px;margin-bottom:6px;white-space:pre-wrap;word-break:break-word;"><b>❓ Soru:</b> ${escAi(item.question)}</div>
            <div style="font-size:12.5px;color:#cbd5e1;background:#091122;padding:7px 9px;border-radius:8px;white-space:pre-wrap;word-break:break-word;line-height:1.45;"><b>🤖 AI Yanıtı:</b> ${escAi(item.reply)}</div>
          </div>
        `;
      }).join('');
    } catch (e) {
      box.innerHTML = '<div style="color:#f87171;font-size:12.5px;">Hata: ' + escAi(e.message) + '</div>';
    }
  };

  window.krdClearAdminAiLogs = async function () {
    try {
      await fetch('/api/admin/krd-ai-logs-clear', { method: 'POST' });
      if (typeof toast === 'function') toast('🧹 AI soru kayıtları temizlendi.');
      window.krdLoadAdminAiLogs();
    } catch (_) {}
  };

  window.generateAdminAiBulletin = async function () {
    const out = document.getElementById('krdAdminBulletinOut');
    if (out) out.innerHTML = '<div style="color:#93c5fd;font-size:12.5px;">⏳ AI haftanın maçlarını ve tabloyu okuyup bülten hazırlıyor...</div>';
    try {
      const r = await fetch('/api/admin/krd-ai-bulletin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      const d = await r.json();
      if (!r.ok || !d.ok) {
        if (out) out.innerHTML = '<div style="color:#f87171;font-size:12.5px;">⚠️ ' + escAi(d.error || 'Bülten üretilemedi') + '</div>';
        return;
      }
      if (out) {
        out.innerHTML = `
          <div style="background:#020617;border:1px solid #334155;border-radius:10px;padding:10px;margin-top:8px;white-space:pre-wrap;font-size:12.5px;line-height:1.5;color:#f1f5f9;">${escAi(d.bulletin)}</div>
          <button type="button" class="xs" style="margin-top:6px;" onclick="navigator.clipboard&&navigator.clipboard.writeText(this.previousElementSibling.textContent);typeof toast==='function'&&toast('📋 Bülten panoya kopyalandı!')">📋 Bülteni Kopyala</button>
        `;
      }
    } catch (e) {
      if (out) out.innerHTML = '<div style="color:#f87171;font-size:12.5px;">Hata: ' + escAi(e.message) + '</div>';
    }
  };

  function mountAiWidgets() {
    ensureAiStyles();
    if (!document.getElementById('krdAiFab')) {
      const fab = document.createElement('button');
      fab.id = 'krdAiFab';
      fab.type = 'button';
      fab.innerHTML = '🤖 KRD AI';
      fab.onclick = () => {
        chatOpen = !chatOpen;
        const dr = document.getElementById('krdAiDrawer');
        if (dr) dr.classList.toggle('open', chatOpen);
        if (chatOpen) renderChatBody();
      };
      document.body.appendChild(fab);
    }

    if (!document.getElementById('krdAiDrawer')) {
      const dr = document.createElement('div');
      dr.id = 'krdAiDrawer';
      dr.innerHTML = `
        <div class="krd-ai-head" style="flex:0 0 auto;min-height:46px;box-sizing:border-box;">
          <div style="font-weight:900;font-size:13.5px;display:flex;align-items:center;gap:8px;min-width:0;">
            <span style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap;color:#fde68a;">✦ KRD AI</span>
            <button type="button" id="krdAiRulesToggleBtn" style="background:rgba(245,196,81,0.16);border:1px solid rgba(245,196,81,0.45);color:#fde68a;border-radius:999px;padding:3px 9px;font-size:11px;font-weight:800;cursor:pointer;white-space:nowrap;">📋 Kurallar</button>
          </div>
          <button type="button" id="krdAiClose" aria-label="Kapat" style="flex:0 0 auto;width:36px;height:36px;display:inline-flex;align-items:center;justify-content:center;background:rgba(244,63,94,0.18);border:1px solid rgba(251,113,133,0.45);border-radius:10px;color:#ffe4e6;font-size:16px;font-weight:800;cursor:pointer;pointer-events:auto;position:relative;z-index:20;">×</button>
        </div>
        <div class="krd-ai-teamrow">
          <span style="color:#a7b3ab;font-weight:700;">Takımım:</span>
          <select id="krdAiTeamSelect"><option value="">Seçilmedi (Genel)</option></select>
        </div>
        <div id="krdAiPublicRulesPanel" style="display:none;background:#0d1512;border-bottom:1px solid rgba(245,196,81,0.22);padding:9px 12px;font-size:11.5px;line-height:1.45;color:#e7e5dd;white-space:pre-wrap;max-height:140px;overflow-y:auto;">Kurallar yükleniyor...</div>
        <div class="krd-ai-msgs" id="krdAiMsgs"></div>
        <div class="krd-ai-chips">
          <button type="button" class="krd-ai-chip" data-q="Benim maçım var mı?">📅 Maçım var mı?</button>
          <button type="button" class="krd-ai-chip" data-q="Kaç gol yedim, averajım kaç?">⚽ Gol & Averajım</button>
          <button type="button" class="krd-ai-chip" data-q="Şampiyonluk şansı en yüksek kim?">🏆 Şampiyonluk</button>
          <button type="button" class="krd-ai-chip" data-q="Bu hafta en kritik maç hangisi?">🔥 Haftanın Maçı</button>
        </div>
        <form class="krd-ai-form" id="krdAiForm">
          <input type="text" id="krdAiInput" maxlength="280" placeholder="Sorunu yaz (örn: Rakibim kim?)..." autocomplete="off" />
          <button type="submit">Sor</button>
        </form>
      `;
      document.body.appendChild(dr);

      const rToggle = dr.querySelector('#krdAiRulesToggleBtn');
      if (rToggle) {
        rToggle.onclick = () => {
          const rp = dr.querySelector('#krdAiPublicRulesPanel');
          if (rp) {
            rp.style.display = rp.style.display === 'none' ? 'block' : 'none';
            if (typeof window.krdSyncPublicAiConfig === 'function') window.krdSyncPublicAiConfig();
          }
        };
      }
      const closeDrawerNow = (ev) => {
        if (ev && ev.preventDefault) ev.preventDefault();
        if (ev && ev.stopPropagation) ev.stopPropagation();
        chatOpen = false;
        dr.classList.remove('open');
      };
      const closeBtn = dr.querySelector('#krdAiClose');
      if (closeBtn) closeBtn.onclick = closeDrawerNow;
      if (!window.__krdAiCloseDelegateBound) {
        window.__krdAiCloseDelegateBound = true;
        document.addEventListener('click', (ev) => {
          const hit = ev.target && ev.target.closest ? ev.target.closest('#krdAiClose') : null;
          if (!hit) return;
          closeDrawerNow(ev);
        }, true);
      }
      dr.querySelector('#krdAiTeamSelect').onchange = e => {
        myTeam = e.target.value;
        localStorage.setItem('krd_ai_my_team', myTeam);
      };
      dr.querySelectorAll('.krd-ai-chip').forEach(btn => {
        btn.onclick = () => askAi(btn.getAttribute('data-q'));
      });
      dr.querySelector('#krdAiForm').onsubmit = e => {
        e.preventDefault();
        const inp = dr.querySelector('#krdAiInput');
        const val = inp.value;
        inp.value = '';
        askAi(val);
      };
      renderChatBody();
    }

    // Takim listesini seciciye doldur
    const sel = document.getElementById('krdAiTeamSelect');
    const teams = (typeof S !== 'undefined' && S && Array.isArray(S.teams)) ? S.teams : [];
    if (sel && teams.length && sel.options.length <= 1) {
      teams.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t.name;
        opt.textContent = t.name;
        if (t.name === myTeam) opt.selected = true;
        sel.appendChild(opt);
      });
    }

    // Fikstur kartlarina 🔮 AI Analiz butonu enjekte et (Stadyum butonunun yanina)
    document.querySelectorAll('button[onclick*="openStadiumScoreboard("]').forEach(stBtn => {
      if (stBtn.parentElement && !stBtn.parentElement.querySelector('.krd-ai-match-btn')) {
        const oc = stBtn.getAttribute('onclick') || '';
        const m = oc.match(/openStadiumScoreboard((d+))/);
        if (m) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'xs krd-ai-match-btn';
          b.style.cssText = 'margin-left:4px;background:rgba(124,58,237,0.18);border:1px solid rgba(167,139,250,0.45);color:#ddd6fe;';
          b.textContent = '🔮 AI Analiz';
          b.onclick = () => window.openMatchAiAnalysis(Number(m[1]));
          stBtn.insertAdjacentElement('afterend', b);
        }
      }
    });

    // AI Kontrol Merkezi dogrudan panel() sablonuna gomulu
  }

  mountAiWidgets();
  window.krdApplyAiVisibilityRules();
  const aiVisibilityRoot = document.getElementById('app');
  if (aiVisibilityRoot) {
    let aiVisibilityScheduled = false;
    const aiVisibilityObserver = new MutationObserver(() => {
      if (aiVisibilityScheduled || document.hidden) return;
      aiVisibilityScheduled = true;
      requestAnimationFrame(() => {
        aiVisibilityScheduled = false;
        window.krdApplyAiVisibilityRules();
      });
    });
    aiVisibilityObserver.observe(aiVisibilityRoot, { childList: true, subtree: true });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) window.krdApplyAiVisibilityRules();
    });
  }
})();

