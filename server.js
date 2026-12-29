'use strict';
const krdCrypto = require('crypto');
const __krdZlib = require('zlib');
const __krdHttp = require('http');
if (!__krdHttp.ServerResponse.prototype.__krdGzipPatch) {
  __krdHttp.ServerResponse.prototype.__krdGzipPatch = true;
  const _origEnd = __krdHttp.ServerResponse.prototype.end;
  __krdHttp.ServerResponse.prototype.end = function(chunk, encoding, cb) {
    try {
      const req = this.req;
      const ae = String((req && req.headers && req.headers['accept-encoding']) || '');
      const ct = String(this.getHeader('Content-Type') || '');
      const alreadyEnc = this.getHeader('Content-Encoding');
      const compressible = /json|html|javascript|css|text|svg/i.test(ct);
      if (!alreadyEnc && compressible && /\bgzip\b/i.test(ae) && chunk) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), typeof encoding === 'string' ? encoding : 'utf8');
        if (buf.length > 1024) {
          const gz = __krdZlib.gzipSync(buf, { level: 6 });
          this.setHeader('Content-Encoding', 'gzip');
          this.setHeader('Vary', 'Accept-Encoding');
          this.removeHeader('Content-Length');
          return _origEnd.call(this, gz, cb);
        }
      }
    } catch (_) {}
    return _origEnd.call(this, chunk, encoding, cb);
  };
}
const krdSecurity = require('./lib/security');
const krdDrawStore = require('./lib/draw-store');
// === KRD_MEGA_PACK_START ===
const krdLoginGuard = new Map();
const krdAuditTrail = [];
function pushAudit(action, detail) {
  krdAuditTrail.unshift({ ts: new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' }), action, detail });
  if (krdAuditTrail.length > 40) krdAuditTrail.length = 40;
}
// === KRD_MEGA_PACK_END ===
// KRD Ligi — takım tabanlı lig. Veritabanı: PostgreSQL (Neon), bağlantı: DATABASE_URL.

// === KRD_SEC_GUARD ===
const _krdRateMap = new Map();
const _krdRateCleanup = setInterval(() => {
  const now = Date.now();
  for (const [k, arr] of _krdRateMap.entries()) {
    const valid = arr.filter(t => now - t < 60000);
    if (!valid.length) _krdRateMap.delete(k); else _krdRateMap.set(k, valid);
  }
}, 60000);
_krdRateCleanup.unref?.();
const _krdLoginFail = new Map();
function krdCheckRate(ip, key, maxPerMin) {
  const now = Date.now();
  const k = ip + ':' + key;
  const arr = (_krdRateMap.get(k) || []).filter(t => now - t < 60000);
  if (arr.length >= maxPerMin) return false;
  arr.push(now);
  _krdRateMap.set(k, arr);
  return true;
}
function krdGetIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '');
  if (fwd) {
    const parts = fwd.split(',').map(s => s.trim()).filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }
  return String(req.socket?.remoteAddress || '0.0.0.0');
}

const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { Pool } = require('pg');
let webpush = null; try { webpush = require('web-push'); } catch (e) { console.warn('web-push yuklenemedi:', e.message); }
const { ADMIN, TEAMS, MATCHES, SETTINGS, SECRETS, GOALS, ARCHIVES, DDL } = require('./schema')(process.env.KL_PREFIX || 'kl_');
const PORT = +process.env.PORT || 3000;
// === krdServerAutoPushHook ===
function krdFormatMatchPushPayload(m, teams) {
  const tMap = {};
  (Array.isArray(teams) ? teams : []).forEach(t => { if (t && t.id != null) tMap[String(t.id)] = t.name || ('Takım #' + t.id); });
  const hn = tMap[String(m.home_id)] || ('Takım #' + m.home_id);
  const an = tMap[String(m.away_id)] || ('Takım #' + m.away_id);
  const wk = m.week ? `Hafta ${m.week} • ` : '';
  return {
    title: `⚽ ${wk}Maç Sonucu Açıklandı!`,
    body: `${hn} ${Number(m.hs || 0)} - ${Number(m.aws || 0)} ${an}`,
    url: './'
  };
}
// === /krdServerAutoPushHook ===
const DB_URL = process.env.DATABASE_URL;
if (!DB_URL) { console.error('HATA: DATABASE_URL tanımlı değil. Yerelde: node --env-file=.env.local server.js — Render\'da: Environment bölümüne ekleyin.'); process.exit(1); }
const pool = global.__pgPool || (global.__pgPool = new Pool({
  connectionString: DB_URL,
  max: Number(process.env.PG_MAX_POOL || 6),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 20000,
  keepAlive: true,
  allowExitOnIdle: true,
  ssl: { rejectUnauthorized: false }
}));
pool.on('error', e => console.error('PG havuz hatası:', e.message));

const bind = ex => ({ q: async (s, ...p) => (await ex(s, p)).rows, one: async (s, ...p) => (await ex(s, p)).rows[0], run: (s, ...p) => ex(s, p) });
const { q, one, run } = bind((s, p) => pool.query(s, p));
async function tx(f) {
  const c = await pool.connect(); let broken = false;
  try { await c.query('BEGIN'); const r = await f(bind((s, p) => c.query(s, p))); await c.query('COMMIT'); return r; }
  catch (e) { try { await c.query('ROLLBACK'); } catch { broken = true; } throw e; }
  finally { c.release(broken); }
}

const DEF = { name: 'KRD Ligi', season: '2026', win: '3', draw: '1', loss: '0', week: '1' };
let dbInitialized = false;
async function init() {
  if (dbInitialized) return;
  let schemaExists = true;
  try {
    await q(`SELECT 1 FROM ${SETTINGS} LIMIT 1`);
  } catch (e) {
    if (e && e.code === '42P01') {
      schemaExists = false;
    } else {
      throw e;
    }
  }
  if (!schemaExists) {
    await tx(async t => {
      await t.run('SELECT pg_advisory_xact_lock(724119)');
      for (const s of DDL) await t.run(s);
      for (const [k, v] of Object.entries(DEF)) await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2) ON CONFLICT DO NOTHING`, k, v);
      await t.run(`CREATE INDEX IF NOT EXISTS ${MATCHES}_week_id_idx ON ${MATCHES}(week,id)`);
    });
  }
  dbInitialized = true;
}

let SECRET = '';
async function loadSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  let r = await one(`SELECT v FROM ${SECRETS} WHERE k='session'`); if (r) return r.v;
  await run(`INSERT INTO ${SECRETS}(k,v) VALUES('session',$1) ON CONFLICT DO NOTHING`, krdCrypto.randomBytes(48).toString('hex'));
  return (await one(`SELECT v FROM ${SECRETS} WHERE k='session'`)).v;
}
let __readyPromise = null;
function ensureReady() {
  if (SECRET && dbInitialized) return Promise.resolve();
  if (__readyPromise) return __readyPromise;
  __readyPromise = (async () => {
    await init();
    if (!SECRET) SECRET = await loadSecret();
    if (typeof initPush === 'function') await initPush().catch(() => {});
  })().catch(e => {
    __readyPromise = null;
    throw e;
  });
  return __readyPromise;
}
const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 64).toString('hex');
const sign = v => crypto.createHmac('sha256', SECRET).update(v).digest('hex');
const eq = (a, b) => { a = Buffer.from(String(a)); b = Buffer.from(String(b)); return a.length === b.length && crypto.timingSafeEqual(a, b); };
const mkToken = (uname = 'Yusuf') => {
  const e = Date.now() + 12 * 36e5;
  const u = Buffer.from(String(uname || 'Yusuf'), 'utf8').toString('base64url');
  return `${e}.${u}.${sign('s' + e + '.' + u)}`;
};
const getAdminUser = req => {
  const m = /(?:^|; )kl_s=([^;]+)/.exec(req.headers.cookie || '');
  if (!m) return null;
  const parts = m[1].split('.');
  if (parts.length === 3) {
    const [e, u, s] = parts;
    if (+e > Date.now() && s && eq(s, sign('s' + e + '.' + u))) {
      try { return Buffer.from(u, 'base64url').toString('utf8') || 'Yusuf'; } catch { return 'Yusuf'; }
    }
    return null;
  }
  if (parts.length === 2) {
    const [e, s] = parts;
    if (+e > Date.now() && s && eq(s, sign('s' + e))) return 'Yusuf';
  }
  return null;
};
const isAdmin = req => !!getAdminUser(req);
const DEFAULT_SUB_PERMS = ['m', 't', 'c', 'f', 'canli'];
const ALL_ADMIN_PERMS = ['m', 'cl', 't', 'c', 'f', 'sampiyon', 's', 'kupa', 'canli', 'bildirim', 'yetki', 'maintenance', 'access', 'ai'];

async function getAdminSessionInfo(req) {
  const uname = getAdminUser(req);
  if (!uname) return null;
  const aRow = await one(`SELECT username FROM ${ADMIN} WHERE id=1`);
  const primaryName = (aRow && aRow.username) ? String(aRow.username) : 'yusuf';
  const isPrimary = uname.toLowerCase() === primaryName.toLowerCase() || uname.toLowerCase() === 'yusuf';
  if (isPrimary) {
    return { admin: true, username: uname, isPrimary: true, perms: ALL_ADMIN_PERMS.slice() };
  }
  const extra = await getSettingJson('extra_admins', []);
  const found = (Array.isArray(extra) ? extra : []).find(x => String(x.username || '').toLowerCase() === uname.toLowerCase());
  if (!found) return null;
  const perms = Array.isArray(found.perms) ? found.perms : DEFAULT_SUB_PERMS.slice();
  return { admin: true, username: found.username, isPrimary: false, perms };
}

async function requireAdminPermission(req, permission) {
  const session = await getAdminSessionInfo(req);
  if (!session) throw E(401, 'Yönetici girişi gerekli');
  if (!session.isPrimary && !session.perms.includes(permission)) {
    throw E(403, 'Bu işlem için ana yönetici tarafından verilmiş yetkiniz yok.');
  }
  return session;
}

const needsSetup = async () => !(await one(`SELECT 1 x FROM ${ADMIN}`));
let setupCode = null;
async function getOrCreateSetupCode() {
  const envCode = String(process.env.ADMIN_SETUP_CODE || '').trim();
  if (envCode) { setupCode = envCode; return envCode; }
  try {
    const row = await one(`SELECT v FROM ${SETTINGS} WHERE k=$1`, '__setup_code');
    if (row && row.v) { setupCode = String(row.v).trim(); return setupCode; }
    const fresh = krdCrypto.randomBytes(5).toString('hex');
    await run(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2) ON CONFLICT (k) DO NOTHING`, '__setup_code', fresh);
    const saved = await one(`SELECT v FROM ${SETTINGS} WHERE k=$1`, '__setup_code');
    setupCode = saved && saved.v ? String(saved.v).trim() : fresh;
    return setupCode;
  } catch (_) {
    if (!setupCode) setupCode = krdCrypto.randomBytes(5).toString('hex');
    return setupCode;
  }
}
const fails = new Map();
const limited = ip => { const f = fails.get(ip); return f && f.n >= 8 && Date.now() - f.t < 15 * 6e4; };
const fail = ip => { const f = fails.get(ip) || { n: 0 }; fails.set(ip, { n: f.n + 1, t: Date.now() }); };
const pwOk = p => typeof p === 'string' && p.length >= 8 && p.length <= 100;

const MAXID = 2147483647;
const E = (code, msg) => Object.assign(new Error(msg), { code });
const int = (v, lo, hi, name) => { v = Number(v); if (!Number.isInteger(v) || v < lo || v > hi) throw E(400, `${name} geçersiz`); return v; };
const okId = id => Number.isInteger(id) && id > 0 && id <= MAXID;
const clean = s => String(s ?? '').replace(/\u0000/g, '').trim();
const escHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const settings = async () => Object.fromEntries((await q(`SELECT k,v FROM ${SETTINGS}`)).map(r => [r.k, r.v]));

function computeStandings(s, teams, playedMatches) {
  const W = +s.win, D = +s.draw, L = +s.loss, T = {};
  for (const t of teams) T[t.id] = { id: t.id, name: t.name, short: t.short, color: t.color, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 };
  for (const m of playedMatches) {
    const h = T[m.home_id], a = T[m.away_id]; if (!h || !a) continue;
    h.p++; a.p++; h.gf += m.hs; h.ga += m.aws; a.gf += m.aws; a.ga += m.hs;
    if (m.hs > m.aws) { h.w++; a.l++; h.pts += W; a.pts += L; } else if (m.hs < m.aws) { a.w++; h.l++; a.pts += W; h.pts += L; } else { h.d++; a.d++; h.pts += D; a.pts += D; }
  }
  let penList = [];
  try { penList = JSON.parse(s.penalties || '[]'); } catch {}
  for (const x of penList) {
    const tm = T[x.team_id];
    if (tm) { const d = Number(x.pts) || 0; tm.pts += d; tm.adj = (tm.adj || 0) + d; }
  }
  return Object.values(T).map(t => ({ ...t, gd: t.gf - t.ga })).sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || a.name.localeCompare(b.name, 'tr'));
}

async function standings() {
  const [s, teams, playedMatches] = await Promise.all([
    settings(),
    q(`SELECT * FROM ${TEAMS}`),
    q(`SELECT * FROM ${MATCHES} WHERE played=1`)
  ]);
  return computeStandings(s, teams, playedMatches);
}

let __leagueCache = null, __leagueCacheAt = 0, __leagueInFlight = null;
async function league() {
  const now = Date.now();
  if (__leagueCache && now - __leagueCacheAt < 3000) return __leagueCache;
  if (__leagueInFlight) return __leagueInFlight;
  __leagueInFlight = (async () => {
    const [s, teams, matches, goals, archives] = await Promise.all([
      settings(),
      q(`SELECT id,name,short,color FROM ${TEAMS} ORDER BY name`),
      q(`SELECT id,week,home_id,away_id,hs,aws,played,updated,note FROM ${MATCHES} ORDER BY week,id`),
      q(`SELECT id,match_id,team_id,player,goals,assists FROM ${GOALS} ORDER BY id`),
      q(`SELECT id,season,champion,data,archived_at FROM ${ARCHIVES} ORDER BY id DESC`)
    ]);
    const data = {
      settings: s,
      teams,
      matches,
      table: computeStandings(s, teams, matches.filter(m => m.played)),
      goals,
      archives
    };
    __leagueCache = data;
    __leagueCacheAt = Date.now();
    return data;
  })().finally(() => { __leagueInFlight = null; });
  return __leagueInFlight;
}

async function insertMatches(t, rows) {
  for (let i = 0; i < rows.length; i += 500) {
    const ch = rows.slice(i, i + 500);
    await t.run(`INSERT INTO ${MATCHES}(week,home_id,away_id) VALUES ${ch.map((_, j) => `($${j * 3 + 1},$${j * 3 + 2},$${j * 3 + 3})`).join(',')}`, ...ch.flat());
  }
}

async function fixture(double) {
  const ids = (await q(`SELECT id FROM ${TEAMS} ORDER BY id`)).map(t => t.id); if (ids.length < 2) throw E(400, 'En az 2 takım gerekli');
  if (await one(`SELECT 1 x FROM ${MATCHES} WHERE played=1`)) throw E(409, 'Oynanmış maç var; önce yeni sezon başlat veya maçları sil');
  const a = [...ids]; if (a.length % 2) a.push(null); const n = a.length, rounds = [];
  for (let r = 0; r < n - 1; r++) { const R = []; for (let i = 0; i < n / 2; i++) { const x = a[i], y = a[n - 1 - i]; if (x && y) R.push(r % 2 ? [y, x] : [x, y]); } rounds.push(R); a.splice(1, 0, a.pop()); }
  const rows = []; let w = 1;
  for (const R of rounds) { for (const [h, g] of R) rows.push([w, h, g]); w++; }
  if (double) for (const R of rounds) { for (const [h, g] of R) rows.push([w, g, h]); w++; }
  await tx(async t => { await t.run(`DELETE FROM ${MATCHES}`); await insertMatches(t, rows); });
  return rounds.length * (double ? 2 : 1);
}

const teamData = b => {
  const name = clean(b.name); if (!name || name.length > 40) throw E(400, 'Takım adı 1-40 karakter olmalı');
  const color = /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#22c55e', short = clean(b.short).slice(0, 4).toUpperCase() || null;
  return [name, short, color];
};

async function matchData(b, old = {}) {
  const m = { week: old.week ?? 1, home_id: old.home_id, away_id: old.away_id, hs: old.hs ?? 0, aws: old.aws ?? 0, played: old.played ?? 0, note: old.note ?? '', ...b };
  m.week = int(m.week, 1, 200, 'Hafta'); m.hs = int(m.hs, 0, 99, 'Skor'); m.aws = int(m.aws, 0, 99, 'Skor'); m.played = m.played ? 1 : 0;
  m.note = clean(m.note).slice(0, 80);
  m.home_id = int(m.home_id, 1, MAXID, 'Takım'); m.away_id = int(m.away_id, 1, MAXID, 'Takım');
  if (!(await one(`SELECT 1 x FROM ${TEAMS} WHERE id=$1`, m.home_id)) || !(await one(`SELECT 1 x FROM ${TEAMS} WHERE id=$1`, m.away_id))) throw E(400, 'Takım bulunamadı');
  if (m.home_id === m.away_id) throw E(400, 'Bir takım kendisiyle oynayamaz'); return m;
}

async function getActiveTeamRestriction(teamName) {
  try {
    const r = await one(`SELECT v FROM ${SETTINGS} WHERE k=$1`, 'krd_extras_v2');
    if (!r || !r.v) return null;
    const ex = typeof r.v === 'string' ? JSON.parse(r.v) : r.v;
    const list = Array.isArray(ex && ex.restrictions) ? ex.restrictions : [];
    const target = String(teamName || '').trim().toLocaleLowerCase('tr-TR');
    const now = Date.now();
    for (const item of list) {
      if (!item || String(item.teamName || '').trim().toLocaleLowerCase('tr-TR') !== target) continue;
      if (item.until) {
        const exp = new Date(item.until + 'T23:59:59').getTime();
        if (Number.isFinite(exp) && exp < now) continue;
      }
      return item;
    }
    return null;
  } catch { return null; }
}

async function buildFullBackup() {
  const base = await league();
  const rows = await q(`SELECT k, v FROM ${SETTINGS}`);
  const allSettings = {};
  for (const row of rows) {
    if (row && row.k) allSettings[String(row.k)] = row.v;
  }
  let aiSettings = null;
  try {
    await ensureKrdAiDbTable();
    const ar = await one('SELECT cfg FROM krd_ai_settings WHERE id = 1');
    if (ar && ar.cfg) {
      aiSettings = typeof ar.cfg === 'string' ? JSON.parse(ar.cfg) : ar.cfg;
    }
  } catch {}
  const nowIso = new Date().toISOString();
  try {
    await run(`INSERT INTO ${SETTINGS}(k,v) VALUES('krd_last_backup',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, nowIso);
    allSettings.krd_last_backup = nowIso;
  } catch {}
  return {
    ...base,
    allSettings,
    aiSettings,
    backupMeta: {
      version: 2,
      app: 'KRD Ligi',
      createdAt: nowIso,
      counts: {
        teams: Array.isArray(base.teams) ? base.teams.length : 0,
        matches: Array.isArray(base.matches) ? base.matches.length : 0,
        goals: Array.isArray(base.goals) ? base.goals.length : 0,
        archives: Array.isArray(base.archives) ? base.archives.length : 0,
        settingsKeys: Object.keys(allSettings).length,
        hasAiSettings: Boolean(aiSettings)
      }
    }
  };
}

async function restoreBackup(b) {
  if (!b || typeof b !== 'object' || !Array.isArray(b.teams) || !Array.isArray(b.matches) || !b.settings || typeof b.settings !== 'object') {
    throw E(400, 'Geçersiz yedek dosyası biçimi');
  }
  const s = b.settings;
  const newSet = {
    name: clean(s.name || DEF.name).slice(0, 40) || DEF.name,
    season: clean(s.season || DEF.season).slice(0, 20) || DEF.season,
    win: String(int(s.win ?? DEF.win, 0, 10, 'Puan')),
    draw: String(int(s.draw ?? DEF.draw, 0, 10, 'Puan')),
    loss: String(int(s.loss ?? DEF.loss, 0, 10, 'Puan')),
    week: String(int(s.week ?? DEF.week, 1, 200, 'Hafta'))
  };

  const teamIds = new Set();
  const cleanTeams = b.teams.map(tm => {
    const id = int(tm.id, 1, MAXID, 'Takım ID');
    if (teamIds.has(id)) throw E(400, 'Yedekte tekrarlayan takım ID var');
    teamIds.add(id);
    const [name, short, color] = teamData(tm);
    return { id, name, short, color };
  });

  const matchIds = new Set();
  const cleanMatches = b.matches.map(m => {
    const id = int(m.id, 1, MAXID, 'Maç ID');
    if (matchIds.has(id)) throw E(400, 'Yedekte tekrarlayan maç ID var');
    matchIds.add(id);
    const week = int(m.week, 1, 200, 'Hafta');
    const home_id = int(m.home_id, 1, MAXID, 'Ev sahibi');
    const away_id = int(m.away_id, 1, MAXID, 'Deplasman');
    if (!teamIds.has(home_id) || !teamIds.has(away_id) || home_id === away_id) throw E(400, 'Yedekte geçersiz maç takımı var');
    const hs = int(m.hs ?? 0, 0, 99, 'Skor');
    const aws = int(m.aws ?? 0, 0, 99, 'Skor');
    const played = m.played ? 1 : 0;
    const updated = m.updated ? clean(m.updated).slice(0, 40) : null;
    const note = clean(m.note).slice(0, 80);
    return { id, week, home_id, away_id, hs, aws, played, updated, note };
  });

  const cleanGoals = (Array.isArray(b.goals) ? b.goals : []).map(g => {
    const id = int(g.id, 1, MAXID, 'Gol ID');
    const match_id = int(g.match_id, 1, MAXID, 'Maç ID');
    const team_id = int(g.team_id, 1, MAXID, 'Takım ID');
    if (!matchIds.has(match_id) || !teamIds.has(team_id)) throw E(400, 'Yedekte geçersiz gol kaydı var');
    const player = clean(g.player).slice(0, 40);
    if (!player) throw E(400, 'Yedekte boş oyuncu adı var');
    const goals = int(g.goals ?? 1, 0, 50, 'Gol');
    const assists = int(g.assists ?? 0, 0, 50, 'Asist');
    return { id, match_id, team_id, player, goals, assists };
  });

  const cleanArchives = (Array.isArray(b.archives) ? b.archives : []).map(a => {
    const id = int(a.id, 1, MAXID, 'Arşiv ID');
    const season = clean(a.season).slice(0, 20) || 'Sezon';
    const champion = clean(a.champion).slice(0, 40) || 'Şampiyon';
    const data = typeof a.data === 'string' ? a.data : JSON.stringify(a.data || []);
    const archived_at = a.archived_at ? clean(a.archived_at).slice(0, 40) : null;
    return { id, season, champion, data, archived_at };
  });

  const hasAllSettings = b.allSettings && typeof b.allSettings === 'object' && !Array.isArray(b.allSettings);

  await tx(async t => {
    await t.run(`DELETE FROM ${GOALS}`);
    await t.run(`DELETE FROM ${MATCHES}`);
    await t.run(`DELETE FROM ${TEAMS}`);
    await t.run(`DELETE FROM ${ARCHIVES}`);
    if (hasAllSettings) {
      for (const [k, v] of Object.entries(b.allSettings)) {
        const key = String(k || '').trim();
        if (!key || key.length > 120) continue;
        const val = typeof v === 'string' ? v : JSON.stringify(v);
        await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, key, val);
      }
    }
    for (const [k, v] of Object.entries(newSet)) {
      await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, k, v);
    }
    for (const tm of cleanTeams) {
      await t.run(`INSERT INTO ${TEAMS}(id,name,short,color) VALUES($1,$2,$3,$4)`, tm.id, tm.name, tm.short, tm.color);
    }
    for (const m of cleanMatches) {
      await t.run(`INSERT INTO ${MATCHES}(id,week,home_id,away_id,hs,aws,played,updated,note) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        m.id, m.week, m.home_id, m.away_id, m.hs, m.aws, m.played, m.updated, m.note);
    }
    for (const g of cleanGoals) {
      await t.run(`INSERT INTO ${GOALS}(id,match_id,team_id,player,goals,assists) VALUES($1,$2,$3,$4,$5,$6)`,
        g.id, g.match_id, g.team_id, g.player, g.goals, g.assists);
    }
    for (const a of cleanArchives) {
      await t.run(`INSERT INTO ${ARCHIVES}(id,season,champion,data,archived_at) VALUES($1,$2,$3,$4,$5)`,
        a.id, a.season, a.champion, a.data, a.archived_at);
    }
    for (const tbl of [TEAMS, MATCHES, GOALS, ARCHIVES]) {
      await t.run(`SELECT setval(pg_get_serial_sequence('${tbl}', 'id'), COALESCE((SELECT MAX(id) FROM ${tbl}), 1), (SELECT MAX(id) IS NOT NULL FROM ${tbl}))`);
    }
  });

  if (b.aiSettings && typeof b.aiSettings === 'object' && !Array.isArray(b.aiSettings)) {
    try {
      await ensureKrdAiDbTable();
      const { stats, ...persistable } = b.aiSettings;
      Object.assign(global.__krdAiConfig, persistable, { stats: global.__krdAiConfig.stats });
      await run(`
        INSERT INTO krd_ai_settings (id, cfg, updated_at)
        VALUES (1, $1::jsonb, NOW())
        ON CONFLICT (id) DO UPDATE SET cfg = EXCLUDED.cfg, updated_at = NOW()
      `, JSON.stringify(persistable));
    } catch {}
  }
}

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4' };
const send = (res, code, obj, h = {}) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache', ...h }); res.end(JSON.stringify(obj)); };
const body = req => new Promise((ok, no) => { let d = ''; req.on('data', c => { d += c; if (d.length > 2e6) { no(E(413, 'Çok büyük')); req.destroy(); } }); req.on('end', () => { try { ok(d ? JSON.parse(d) : {}); } catch { no(E(400, 'Geçersiz JSON')); } }); });
const cookie = (v, age) => `kl_s=${v}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;

async function api(req, res, u) {
  const M = req.method, P = u.pathname, ip = (typeof krdGetIp === 'function' ? krdGetIp(req) : req.socket.remoteAddress);
  if (P.startsWith('/api/admin/access/')) await requireAdminPermission(req, 'access');
  if (P.startsWith('/api/admin/krd-ai-')) await requireAdminPermission(req, 'ai');
  // [KRD_ACCESS_GATE_START]
  if (P === '/api/access/status' || P === '/api/access/login' || P === '/api/access/logout' || P.startsWith('/api/admin/access/')) {
    const KRD_ACCESS_KEY = 'krd_access_gate_v1';
    if (!global.__krdLoginFailMap) global.__krdLoginFailMap = new Map();

    const hashAccessPwd = (pwd) => crypto.createHash('sha256').update('KRD_SALT_2026_' + String(pwd || '')).digest('hex');
    const parseUaShort = (ua) => {
      const s = String(ua || '');
      if (/iPhone/i.test(s)) return 'iPhone';
      if (/iPad/i.test(s)) return 'iPad';
      if (/Android/i.test(s)) return 'Android';
      if (/Windows/i.test(s)) return 'Windows PC';
      if (/Macintosh/i.test(s)) return 'Mac';
      return 'Tarayıcı';
    };
    const loadAccessStore = async () => {
      const def = { gateEnabled: true, teams: {}, guestCodes: [], sessions: {}, logs: [] };
      try {
        const r = await one(`SELECT v FROM ${SETTINGS} WHERE k=$1`, KRD_ACCESS_KEY);
        if (r && r.v) return Object.assign(def, JSON.parse(r.v));
      } catch (_) {}
      return def;
    };
    const saveAccessStore = async (st) => {
      if (Array.isArray(st.logs) && st.logs.length > 250) st.logs = st.logs.slice(0, 250);
      await run(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, KRD_ACCESS_KEY, JSON.stringify(st));
    };
    const appendAccessLog = (st, entry) => {
      st.logs.unshift({
        id: crypto.randomBytes(6).toString('hex'),
        type: entry.type || 'Bilgi',
        label: entry.label || '-',
        status: entry.status || 'OK',
        detail: entry.detail || '',
        ip: entry.ip || ip || '',
        ua: entry.ua || parseUaShort(req.headers['user-agent']),
        time: new Date().toISOString()
      });
    };

    if (M === 'GET' && P === '/api/access/status') {
      const store = await loadAccessStore();
      const token = String(req.headers['x-access-token'] || u.searchParams.get('token') || '').trim();
      let session = null;
      if (token && store.sessions[token]) {
        const s = store.sessions[token];
        if (s.type === 'team' && store.teams[s.label] && store.teams[s.label].blocked) {
          delete store.sessions[token];
          await saveAccessStore(store);
        } else {
          s.lastSeen = new Date().toISOString();
          session = { type: s.type, label: s.label, createdAt: s.createdAt };
        }
      }

      const teamSet = new Set(Object.keys(store.teams || {}));
      try {
        const tRows = await q(`SELECT name FROM ${TEAMS} ORDER BY id ASC`);
        (tRows || []).forEach(r => { if (r.name) teamSet.add(String(r.name).trim()); });
      } catch (_) {}

      const configuredTeams = Array.from(teamSet).filter(Boolean).map(name => ({
        name,
        hasPassword: Boolean(store.teams[name]?.passwordHash),
        blocked: Boolean(store.teams[name]?.blocked)
      }));

      return send(res, 200, {
        ok: 1,
        gateEnabled: Boolean(store.gateEnabled),
        authenticated: Boolean(session),
        session,
        configuredTeams
      });
    }

    if (M === 'POST' && P === '/api/access/login') {
      const now = Date.now();
      const failRec = global.__krdLoginFailMap.get(ip);
      if (failRec && failRec.lockedUntil && now < failRec.lockedUntil) {
        const mins = Math.ceil((failRec.lockedUntil - now) / 60000);
        return send(res, 429, { ok: 0, error: `Çok fazla hatalı deneme. ${mins} dakika sonra tekrar deneyin.` });
      }

      const b = await body(req);
      const mode = String(b.mode || 'team');
      const store = await loadAccessStore();

      if (mode === 'guest') {
        const rawCode = String(b.code || '').trim().toUpperCase();
        if (!rawCode) return send(res, 400, { ok: 0, error: 'Lütfen ziyaretçi kodunu girin.' });
        const codeObj = store.guestCodes.find(c => c.code === rawCode);
        if (!codeObj) {
          appendAccessLog(store, { type: 'Ziyaretçi', label: rawCode, status: 'HATALI KOD', detail: 'Geçersiz ziyaretçi kodu denemesi' });
          await saveAccessStore(store);
          return send(res, 401, { ok: 0, error: 'Geçersiz ziyaretçi kodu!' });
        }
        if (codeObj.used) {
          appendAccessLog(store, { type: 'Ziyaretçi', label: rawCode, status: 'RED (KULLANILMIŞ)', detail: `Daha önce ${codeObj.usedIp || ''} tarafından kullanılmış` });
          await saveAccessStore(store);
          return send(res, 403, { ok: 0, error: 'Bu tek girişlik kod daha önce kullanılmış!' });
        }

        codeObj.used = true;
        codeObj.usedAt = new Date().toISOString();
        codeObj.usedIp = ip;
        codeObj.usedUa = parseUaShort(req.headers['user-agent']);

        const token = 'gst_' + crypto.randomBytes(24).toString('hex');
        const guestLabel = codeObj.note ? `Misafir (${codeObj.note})` : `Misafir [${rawCode}]`;
        store.sessions[token] = {
          type: 'guest',
          label: guestLabel,
          code: rawCode,
          ip,
          ua: parseUaShort(req.headers['user-agent']),
          createdAt: new Date().toISOString(),
          lastSeen: new Date().toISOString()
        };

        appendAccessLog(store, { type: 'Ziyaretçi', label: guestLabel, status: 'GİRİŞ YAPTI', detail: `Tek girişlik kod (${rawCode}) kullanıldı` });
        await saveAccessStore(store);
        global.__krdLoginFailMap.delete(ip);
        return send(res, 200, { ok: 1, token, session: { type: 'guest', label: guestLabel } });
      }

      const teamName = String(b.team || '').trim();
      const password = String(b.password || '').trim();
      if (!teamName || !password) return send(res, 400, { ok: 0, error: 'Takım seçin ve şifrenizi girin.' });

      const teamRec = store.teams[teamName];
      if (!teamRec || !teamRec.passwordHash) {
        appendAccessLog(store, { type: 'Takım', label: teamName, status: 'ŞİFRE TANIMSIZ', detail: 'Henüz şifre atanmamış takıma giriş denemesi' });
        await saveAccessStore(store);
        return send(res, 401, { ok: 0, error: 'Bu takım için henüz giriş şifresi tanımlanmamış.' });
      }
      if (teamRec.blocked) {
        appendAccessLog(store, { type: 'Takım', label: teamName, status: 'ENGELLİ GİRİŞ', detail: 'Engellenmiş takım giriş denemesi' });
        await saveAccessStore(store);
        return send(res, 403, { ok: 0, error: 'Bu takımın siteye girişi yönetici tarafından engellenmiştir!' });
      }
      const activeRes = await getActiveTeamRestriction(teamName);
      if (activeRes && activeRes.mode === 'suspend') {
        const untilTxt = activeRes.until ? ` (${activeRes.until} tarihine kadar)` : '';
        const reasonTxt = activeRes.reason ? ` Sebep: ${activeRes.reason}` : '';
        appendAccessLog(store, { type: 'Takım', label: teamName, status: 'ASKIDA GİRİŞ', detail: `Askıya alınmış takım giriş denemesi${untilTxt}` });
        await saveAccessStore(store);
        return send(res, 403, { ok: 0, error: `Bu takım geçici olarak askıya alınmıştır${untilTxt}.${reasonTxt}` });
      }
      if (hashAccessPwd(password) !== teamRec.passwordHash) {
        const f = global.__krdLoginFailMap.get(ip) || { count: 0, lockedUntil: 0 };
        f.count++;
        if (f.count >= 5) { f.lockedUntil = now + 15 * 60 * 1000; f.count = 0; }
        global.__krdLoginFailMap.set(ip, f);
        appendAccessLog(store, { type: 'Takım', label: teamName, status: 'YANLIŞ ŞİFRE', detail: 'Hatalı şifre denemesi' });
        await saveAccessStore(store);
        return send(res, 401, { ok: 0, error: 'Hatalı şifre! Lütfen tekrar deneyin.' });
      }

      const token = 'tm_' + crypto.randomBytes(24).toString('hex');
      store.sessions[token] = {
        type: 'team',
        label: teamName,
        ip,
        ua: parseUaShort(req.headers['user-agent']),
        createdAt: new Date().toISOString(),
        lastSeen: new Date().toISOString()
      };
      appendAccessLog(store, { type: 'Takım', label: teamName, status: 'GİRİŞ YAPTI', detail: 'Başarılı takım girişi' });
      await saveAccessStore(store);
      global.__krdLoginFailMap.delete(ip);
      return send(res, 200, { ok: 1, token, session: { type: 'team', label: teamName } });
    }

    if (M === 'POST' && P === '/api/access/logout') {
      const b = await body(req).catch(() => ({}));
      const token = String(req.headers['x-access-token'] || b.token || '').trim();
      const store = await loadAccessStore();
      if (token && store.sessions[token]) {
        const s = store.sessions[token];
        appendAccessLog(store, { type: s.type === 'guest' ? 'Ziyaretçi' : 'Takım', label: s.label, status: 'ÇIKIŞ YAPTI', detail: 'Kullanıcı çıkış yaptı' });
        delete store.sessions[token];
        await saveAccessStore(store);
      }
      return send(res, 200, { ok: 1 });
    }

    if (M === 'GET' && P === '/api/admin/access/overview') {
      const { rows } = await pool.query(
        `SELECT (SELECT v FROM ${SETTINGS} WHERE k=$1) AS access_store,
                COALESCE((SELECT json_agg(name ORDER BY id ASC) FROM ${TEAMS}), '[]'::json) AS db_teams`,
        [KRD_ACCESS_KEY]
      );
      const defaults = { gateEnabled: true, teams: {}, guestCodes: [], sessions: {}, logs: [] };
      let store = defaults;
      try {
        const stored = rows[0] && rows[0].access_store;
        if (stored) store = Object.assign(defaults, JSON.parse(stored));
      } catch (_) {}
      const dbTeams = Array.isArray(rows[0] && rows[0].db_teams)
        ? rows[0].db_teams.map(name => String(name || '').trim()).filter(Boolean)
        : [];

      const activeSessions = Object.entries(store.sessions || {}).map(([token, s]) => ({
        token,
        type: s.type,
        label: s.label,
        ip: s.ip,
        ua: s.ua,
        createdAt: s.createdAt,
        lastSeen: s.lastSeen
      }));
      return send(res, 200, {
        ok: 1,
        gateEnabled: Boolean(store.gateEnabled),
        dbTeams,
        teams: store.teams || {},
        guestCodes: store.guestCodes || [],
        activeSessions,
        logs: store.logs || []
      });
    }

    if (M === 'POST' && P === '/api/admin/access/action') {
      const b = await body(req);
      const action = String(b.action || '');
      const store = await loadAccessStore();

      if (action === 'toggle_gate') {
        store.gateEnabled = Boolean(b.enabled);
        appendAccessLog(store, { type: 'Yönetici', label: 'Sistem Kapısı', status: store.gateEnabled ? 'KİLİTLENDİ' : 'AÇILDI', detail: store.gateEnabled ? 'Şifreli takım girişi aktif edildi' : 'Site herkese açık moda alındı' });
      }
      else if (action === 'set_team_password') {
        const team = String(b.team || '').trim();
        const pwd = String(b.password || '').trim();
        if (!team || !pwd) return send(res, 400, { ok: 0, error: 'Takım ve şifre gerekli.' });
        store.teams[team] = { passwordHash: hashAccessPwd(pwd), hasPassword: true, blocked: Boolean(store.teams[team]?.blocked), updatedAt: new Date().toISOString() };
        appendAccessLog(store, { type: 'Yönetici', label: team, status: 'ŞİFRE ATANDI', detail: 'Takım giriş şifresi güncellendi' });
      }
      else if (action === 'delete_team_password') {
        const team = String(b.team || '').trim();
        delete store.teams[team];
        for (const [tok, s] of Object.entries(store.sessions)) {
          if (s.type === 'team' && s.label === team) delete store.sessions[tok];
        }
        appendAccessLog(store, { type: 'Yönetici', label: team, status: 'ŞİFRE SİLİNDİ', detail: 'Takım şifresi ve oturumları silindi' });
      }
      else if (action === 'toggle_team_block') {
        const team = String(b.team || '').trim();
        if (!store.teams[team]) store.teams[team] = { passwordHash: '', hasPassword: false, blocked: false, updatedAt: new Date().toISOString() };
        store.teams[team].blocked = Boolean(b.blocked);
        if (store.teams[team].blocked) {
          for (const [tok, s] of Object.entries(store.sessions)) {
            if (s.type === 'team' && s.label === team) delete store.sessions[tok];
          }
        }
        appendAccessLog(store, { type: 'Yönetici', label: team, status: store.teams[team].blocked ? 'ENGELLENDİ' : 'ENGEL KALDIRILDI', detail: store.teams[team].blocked ? 'Takım engellendi ve oturumu kapatıldı' : 'Takım engeli kaldırıldı' });
      }
      else if (action === 'kick_team_sessions') {
        const team = String(b.team || '').trim();
        let kicked = 0;
        for (const [tok, s] of Object.entries(store.sessions)) {
          if (s.type === 'team' && s.label === team) { delete store.sessions[tok]; kicked++; }
        }
        appendAccessLog(store, { type: 'Yönetici', label: team, status: 'OTURUM KAPATILDI', detail: `${kicked} aktif cihaz oturumu sonlandırıldı` });
      }
      else if (action === 'kick_single_session') {
        const tok = String(b.token || '');
        if (store.sessions[tok]) {
          const lbl = store.sessions[tok].label;
          delete store.sessions[tok];
          appendAccessLog(store, { type: 'Yönetici', label: lbl, status: 'OTURUM ATILDI', detail: 'Tekil cihaz oturumu kapatıldı' });
        }
      }
      else if (action === 'create_guest_codes') {
        const count = Math.min(20, Math.max(1, Number(b.count) || 1));
        const note = String(b.note || '').trim();
        const created = [];
        for (let i = 0; i < count; i++) {
          const code = 'KRD-' + crypto.randomBytes(3).toString('hex').toUpperCase();
          store.guestCodes.unshift({ code, note, used: false, usedAt: null, usedIp: null, usedUa: null, createdAt: new Date().toISOString() });
          created.push(code);
        }
        appendAccessLog(store, { type: 'Yönetici', label: `${count} Adet Kod`, status: 'KOD ÜRETİLDİ', detail: created.join(', ') });
      }
      else if (action === 'delete_guest_code') {
        const code = String(b.code || '').trim();
        store.guestCodes = store.guestCodes.filter(c => c.code !== code);
        for (const [tok, s] of Object.entries(store.sessions)) {
          if (s.type === 'guest' && s.code === code) delete store.sessions[tok];
        }
        appendAccessLog(store, { type: 'Yönetici', label: code, status: 'KOD SİLİNDİ', detail: 'Ziyaretçi kodu iptal edildi' });
      }
      else if (action === 'block_ip' && typeof krdBlockedIps !== 'undefined') {
        const targetIp = String(b.targetIp || '').trim();
        if (targetIp) {
          krdBlockedIps.add(targetIp);
          appendAccessLog(store, { type: 'Yönetici', label: targetIp, status: 'IP ENGELLENDİ', detail: 'IP kara listeye alındı' });
        }
      }
      else if (action === 'clear_logs') {
        store.logs = [];
      }

      await saveAccessStore(store);
      return send(res, 200, { ok: 1 });
    }
  }
  // [KRD_ACCESS_GATE_END]
  

global.__krdAiConfig = Object.assign({
  enabled: true,
  hideChatFab: false,
  allowMatchAnalysis: true,
  adminOnly: false,
  rateLimitPerMin: 6,
  personaStyle: 'analist',
  publicRules: '1. KRD AI yalnızca Kardeşler Ligi fikstürü, puan durumu ve maç istatistikleri hakkında yanıt verir.\n2. Tüm veriler canlı lig tablosundan okunur.\n3. Kişisel istatistikler için üstten Takımım seçilmelidir.\n4. Dakikada en fazla 6 soru sorulabilir.',
  customNote: '',
  stats: { apiCalls: 0, cacheHits: 0, blocked: 0 }
}, global.__krdAiConfig || {});

function getKrdAiSqlRunner() {
  if (typeof pool !== 'undefined' && pool && typeof pool.query === 'function') return (q, p) => pool.query(q, p);
  if (typeof db !== 'undefined' && db && typeof db.query === 'function') return (q, p) => db.query(q, p);
  if (typeof pgPool !== 'undefined' && pgPool && typeof pgPool.query === 'function') return (q, p) => pgPool.query(q, p);
  if (typeof client !== 'undefined' && client && typeof client.query === 'function') return (q, p) => client.query(q, p);
  return null;
}

async function ensureKrdAiDbTable() {
  const runSql = getKrdAiSqlRunner();
  if (!runSql) throw new Error('PostgreSQL baglanti nesnesi bulunamadi');
  await runSql(`
    CREATE TABLE IF NOT EXISTS krd_ai_settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      cfg JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
}

async function loadKrdAiSettingsFromDb() {
  try {
    const runSql = getKrdAiSqlRunner();
    if (!runSql) return false;
    await ensureKrdAiDbTable();
    const r = await runSql('SELECT cfg FROM krd_ai_settings WHERE id = 1');
    if (r.rows && r.rows[0] && r.rows[0].cfg) {
      const saved = typeof r.rows[0].cfg === 'string' ? JSON.parse(r.rows[0].cfg) : r.rows[0].cfg;
      Object.assign(global.__krdAiConfig, saved, {
        stats: global.__krdAiConfig.stats
      });
    }
    return true;
  } catch (e) {
    console.error('KRD AI DB yukleme hatasi:', e.message);
    return false;
  }
}

async function saveKrdAiSettingsToDb() {
  const runSql = getKrdAiSqlRunner();
  if (!runSql) throw new Error('DB baglantisi yok');
  await ensureKrdAiDbTable();
  const { stats, ...persistable } = global.__krdAiConfig;
  await runSql(`
    INSERT INTO krd_ai_settings (id, cfg, updated_at)
    VALUES (1, $1::jsonb, NOW())
    ON CONFLICT (id) DO UPDATE SET cfg = EXCLUDED.cfg, updated_at = NOW()
  `, [JSON.stringify(persistable)]);
  return true;
}
setTimeout(() => { loadKrdAiSettingsFromDb(); }, 1200);

global.__krdAiRecentLogs = global.__krdAiRecentLogs || [];

async function logKrdAiInteraction(entry) {
  try {
    const rec = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      created_at: new Date().toISOString(),
      team: String(entry.team || 'Belirtilmedi').slice(0, 80),
      mode: String(entry.mode || 'chat').slice(0, 20),
      question: String(entry.question || '').slice(0, 400),
      reply: String(entry.reply || '').slice(0, 1200),
      cached: !!entry.cached,
      ip: String(entry.ip || '').slice(0, 45)
    };
    global.__krdAiRecentLogs.unshift(rec);
    if (global.__krdAiRecentLogs.length > 80) global.__krdAiRecentLogs.length = 80;

    const runSql = typeof getKrdAiSqlRunner === 'function' ? getKrdAiSqlRunner() : null;
    if (runSql) {
      await runSql(`
        CREATE TABLE IF NOT EXISTS krd_ai_logs (
          id SERIAL PRIMARY KEY,
          team TEXT,
          mode TEXT,
          question TEXT,
          reply TEXT,
          cached BOOLEAN DEFAULT FALSE,
          ip TEXT,
          created_at TIMESTAMPTZ DEFAULT NOW()
        )
      `);
      await runSql(
        'INSERT INTO krd_ai_logs (team, mode, question, reply, cached, ip) VALUES ($1, $2, $3, $4, $5, $6)',
        [rec.team, rec.mode, rec.question, rec.reply, rec.cached, rec.ip]
      );
    }
  } catch (_) {}
}



    if (M === 'GET' && P === '/api/teams') return send(res, 200, { ok: 1, teams: await q(`SELECT * FROM ${TEAMS} ORDER BY name`) });
    if (M === 'GET' && P === '/api/league') return send(res, 200, await league());
    
    if (M === 'GET' && P === '/api/krd-ai-public') {
      if (!global.__krdAiDbLoadedOnce) {
        global.__krdAiDbLoadedOnce = true;
        await loadKrdAiSettingsFromDb();
      }
      const c = global.__krdAiConfig;
      return send(res, 200, {
        ok: 1,
        enabled: !!c.enabled,
        hideChatFab: !!c.hideChatFab,
        allowMatchAnalysis: c.allowMatchAnalysis !== false,
        adminOnly: !!c.adminOnly,
        rateLimitPerMin: Number(c.rateLimitPerMin) || 6,
        publicRules: String(c.publicRules || '')
      });
    }

    if (M === 'POST' && P === '/api/krd-ai') {
      // KRD_AI_SAFE_WRAPPER
      try {
      const aiCfg = global.__krdAiConfig;
      if (!global.__krdAiDbLoadedOnce) {
        global.__krdAiDbLoadedOnce = true;
        await loadKrdAiSettingsFromDb();
      }
      if (!aiCfg.enabled) {
        return send(res, 503, { error: '🤖 KRD AI şu anda yönetici tarafından geçici olarak kapatıldı.' });
      }
      const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
      if (!apiKey) {
        return send(res, 503, { error: 'AI servisi henüz yapılandırılmadı (Render Environment içinde GEMINI_API_KEY eksik).' });
      }
      const ip = String((req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'anon')).split(',')[0].trim();
      global.__krdAiRate = global.__krdAiRate || new Map();
      global.__krdAiCache = global.__krdAiCache || new Map();
      const now = Date.now();
      const hits = (global.__krdAiRate.get(ip) || []).filter(t => now - t < 60000);
      const maxPerMin = Math.max(1, Math.min(60, Number(aiCfg.rateLimitPerMin) || 6));
      if (hits.length >= maxPerMin) {
        aiCfg.stats.blocked++;
        return send(res, 429, { error: 'Çok hızlı soru sordunuz (dakikada en fazla ' + maxPerMin + ' istek). Lütfen biraz bekleyin.' });
      }
      hits.push(now);
      global.__krdAiRate.set(ip, hits);

      const b = await body(req);
      const mode = String((b && b.mode) || 'chat');
      const question = String((b && b.question) || '').trim().slice(0, 320);
      const myTeam = String((b && b.myTeam) || '').trim().slice(0, 60);
      const matchId = Number((b && b.matchId) || 0);
      if (aiCfg.adminOnly) {
        const uMe = typeof me === 'function' ? await me(req) : null;
        if (!uMe || !uMe.admin) {
          return send(res, 403, { error: '🔒 KRD AI şu anda yalnızca yöneticilere açık bakım/test modundadır.' });
        }
      }
      if (mode === 'match' && aiCfg.allowMatchAnalysis === false) {
        return send(res, 403, { error: '🔮 Maç önü AI analizi yönetici tarafından geçici olarak kapatıldı.' });
      }

      const lg = await league();
      const teams = Array.isArray(lg.teams) ? lg.teams : [];
      const matches = Array.isArray(lg.matches) ? lg.matches : [];
      const table = Array.isArray(lg.table) ? lg.table : [];
      const goals = Array.isArray(lg.goals) ? lg.goals : [];

      const teamMap = new Map(teams.map(t => [Number(t.id), t.name + (t.short ? ' (' + t.short + ')' : '')]));
      const playedMatches = matches.filter(m => m.played);
      const upcomingMatches = matches.filter(m => !m.played);

      // Veri imzasi (skor girilince onbellek otomatik yenilensin)
      const dataSig = playedMatches.length + ':' + playedMatches.reduce((a, m) => a + Number(m.hs || 0) + Number(m.aws || 0), 0);
      const cacheKey = mode === 'match' ? ('match:' + matchId + ':' + dataSig) : (mode === 'chat' && !myTeam ? ('chat:' + question.toLowerCase() + ':' + dataSig) : '');
      if (cacheKey && global.__krdAiCache.has(cacheKey)) {
        const cached = global.__krdAiCache.get(cacheKey);
        if (now - cached.t < 600000) {
          aiCfg.stats.cacheHits++;
          await logKrdAiInteraction({
            team: myTeam || 'Genel',
            mode,
            question: mode === 'match' ? ('Maç #' + matchId + ' Önü AI Analiz') : question,
            reply: cached.reply,
            cached: true,
            ip
          });
          return send(res, 200, { ok: 1, reply: cached.reply, cached: true });
        }
      }

      const tableLines = table.map((r, i) =>
        `${i + 1}. ${r.name} | O:${r.p} G:${r.w} B:${r.d} M:${r.l} AG:${r.gf} YG:${r.ga} AV:${r.gd} P:${r.pts}`
      ).join('\n');

      const recentLines = playedMatches.slice(-16).map(m =>
        `Hafta ${m.week}: ${teamMap.get(Number(m.home_id)) || m.home_id} ${m.hs}-${m.aws} ${teamMap.get(Number(m.away_id)) || m.away_id}`
      ).join('\n');

      const nextWeeks = [...new Set(upcomingMatches.map(m => Number(m.week)))].sort((a, b) => a - b).slice(0, 3);
      const upcomingLines = upcomingMatches.filter(m => nextWeeks.includes(Number(m.week))).map(m =>
        `Hafta ${m.week}: ${teamMap.get(Number(m.home_id)) || m.home_id} vs ${teamMap.get(Number(m.away_id)) || m.away_id}`
      ).join('\n');

      const allUpcomingByTeam = teams.map(t => {
        const rem = upcomingMatches.filter(m => Number(m.home_id) === Number(t.id) || Number(m.away_id) === Number(t.id));
        const nextM = rem[0];
        const nextStr = nextM
          ? `Hafta ${nextM.week} (${Number(nextM.home_id) === Number(t.id) ? 'Ev vs ' + (teamMap.get(Number(nextM.away_id)) || '') : 'Dep vs ' + (teamMap.get(Number(nextM.home_id)) || '')})`
          : 'Kalan maç yok';
        return `- ${t.name}: Kalan ${rem.length} maç | Sıradaki: ${nextStr}`;
      }).join('\n');

      let userTask = '';
      if (mode === 'match' && matchId) {
        const targetM = matches.find(m => Number(m.id) === matchId);
        if (!targetM) return send(res, 404, { error: 'Analiz edilecek maç bulunamadı.' });
        const hName = teamMap.get(Number(targetM.home_id)) || 'Ev Sahibi';
        const aName = teamMap.get(Number(targetM.away_id)) || 'Deplasman';
        userTask = `Hafta ${targetM.week} kapsamındaki "${hName} vs ${aName}" maçı için maç önü analizi yap. Format:
1) Kazanma İhtimalleri: Ev %XX - Beraberlik %XX - Deplasman %XX
2) Form & Gol Analizi (2-3 kısa cümle, gerçek AG/YG ve son maçlara dayalı)
3) Skor Tahmini: X-X`;
      } else {
        if (!question) return send(res, 400, { error: 'Lütfen bir soru yazın.' });
        userTask = `Kullanıcının Seçili Takımı: ${myTeam || 'Belirtilmedi'}
Kullanıcı Sorusu: "${question}"
Not: Kullanıcı "benim maçım", "kaç gol yedim", "averajım", "rakibim kim" gibi birinci tekil şahıs sorusu soruyorsa ve Seçili Takımı belirtilmişse doğrudan o takımın verilerini söyle; seçili takımı yoksa ve sorudan da anlaşılmıyorsa kısaca hangi takımı yönettiğini sor.`;
      }

      const topScorerMap = new Map();
      goals.forEach(g => {
        const key = `${String(g.player || '').trim()}|${teamMap.get(Number(g.team_id)) || ''}`;
        if (!key || key.startsWith('|')) return;
        const cur = topScorerMap.get(key) || { p: String(g.player || '').trim(), t: teamMap.get(Number(g.team_id)) || '', g: 0, a: 0 };
        cur.g += Number(g.goals || 0);
        cur.a += Number(g.assists || 0);
        topScorerMap.set(key, cur);
      });
      const scorerLines = [...topScorerMap.values()].filter(x => x.g > 0).sort((a, b) => b.g - a.g || b.a - a.a).slice(0, 10)
        .map((x, i) => `${i + 1}. ${x.p} (${x.t}): ${x.g} Gol, ${x.a} Asist`).join('\n');

      const systemPrompt = `Sen "KRD PES Ligi" (Kardeşler Ligi) resmi yapay zeka spor analisti ve yorumcususun.
Konuşma tarzın ve kurallar:
- Robotik veya kalıp cümleler kurma; doğal, akıcı, zeki ve sıcak bir Türkçe spor yorumcusu gibi konuş.
- Sadece aşağıdaki gerçek lig verilerine dayan; ASLA skor, maç, oyuncu veya istatistik uydurma.
- Kısa, net ve okunaklı yanıtlar ver (soru detay istiyorsa düzenli maddeler kullan, sohbet sorusuysa akıcı 3-5 cümle yaz).
- Ligin temel kuralı: maç süresi 12-13 dakikadır ve sadece eksi (-) ceza puanı uygulanır (artı bonus puan yoktur).
- Sadece KRD Ligi, takımlar, fikstür, puan durumu, gol/asist krallığı ve futbol istatistikleri hakkında konuş; konu dışı soruları nazikçe ve doğal bir dille lige yönlendir.

${aiCfg.personaStyle === 'spiker' ? '[ÜSLUP: Enerjik, samimi, hafif esprili ve akıcı futbol spikeri diliyle konuş]\n' : (aiCfg.personaStyle === 'kisa' ? '[ÜSLUP: Çok net, madde işaretli ve istatistik odaklı kısa yanıt ver]\n' : '[ÜSLUP: Profesyonel, güven veren, akıcı spor analisti diliyle konuş]\n')}${aiCfg.publicRules ? '[LİG AI KURALLARI]\n' + aiCfg.publicRules + '\n\n' : ''}${aiCfg.customNote ? '[YÖNETİCİ ÖZEL TALİMATI]\n' + aiCfg.customNote + '\n\n' : ''}[CANLI PUAN DURUMU]
${tableLines || 'Henüz puan tablosu yok'}

[GOL & ASİST KRALLIĞI]
${scorerLines || 'Henüz gol kaydı yok'}

[SON OYNANAN MAÇLAR]
${recentLines || 'Henüz oynanan maç yok'}

[SIRADAKİ FİKSTÜR]
${upcomingLines || 'Oynanmamış maç yok'}

[TAKIM BAZLI KALAN MAÇ ÖZETİ]
${allUpcomingByTeam}`;

      const rawHist = Array.isArray(b && b.history) ? b.history.slice(-6) : [];
      const convContents = [];
      for (const h of rawHist) {
        const txt = String((h && (h.text || h.content)) || '').trim().slice(0, 450);
        if (!txt) continue;
        convContents.push({ role: h.role === 'ai' || h.role === 'model' ? 'model' : 'user', parts: [{ text: txt }] });
      }
      convContents.push({ role: 'user', parts: [{ text: userTask }] });

      const models = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-2.5-flash'];
      let finalReply = '';
      let highDemand = false;
      for (const mdl of models) {
        try {
          const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${mdl}:generateContent?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(12000),
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: convContents,
              generationConfig: { temperature: 0.55, maxOutputTokens: 600 }
            })
          });
          const data = await resp.json();
          if (resp.ok && data && data.candidates && data.candidates[0] && data.candidates[0].content) {
            finalReply = (data.candidates[0].content.parts || []).map(p => p.text || '').join('').trim();
            if (finalReply) break;
          } else {
            if (resp.status === 429 || resp.status === 503) highDemand = true;
            console.warn(`KRD AI model ${mdl} yanıt vermedi (HTTP ${resp.status}).`);
          }
        } catch (e) {
          console.warn(`KRD AI model ${mdl} isteği başarısız:`, e.message);
        }
      }

      if (!finalReply) {
        const reportLines = [
          highDemand
            ? 'ℹ️ Yapay zeka servisi şu an yoğun olduğu için anlık veritabanı raporu sunuldu.'
            : 'ℹ️ Yapay zeka yanıtı alınamadığı için anlık veritabanı raporu sunuldu.',
          '📊 Güncel puan durumu:',
          ...(table.length
            ? table.slice(0, 5).map((row, i) => `${i + 1}. ${row.name} — ${row.pts} puan, averaj ${row.gd}`)
            : ['Henüz puan tablosu oluşturulmadı.']),
          '',
          '⚽ Son oynanan maçlar:',
          ...(playedMatches.length
            ? playedMatches.slice(-3).reverse().map(m =>
                `${teamMap.get(Number(m.home_id)) || m.home_id} ${m.hs}-${m.aws} ${teamMap.get(Number(m.away_id)) || m.away_id}`)
            : ['Henüz oynanmış maç yok.'])
        ];
        finalReply = reportLines.join('\n');
        await logKrdAiInteraction({
          team: myTeam || 'Genel',
          mode,
          question: mode === 'match' ? ('Maç #' + matchId + ' Önü AI Analiz') : question,
          reply: finalReply,
          cached: false,
          ip
        });
        return send(res, 200, { ok: 1, reply: finalReply, fallback: true });
      }
      aiCfg.stats.apiCalls++;
      if (cacheKey) {
        global.__krdAiCache.set(cacheKey, { t: now, reply: finalReply });
      }
      await logKrdAiInteraction({
        team: myTeam || 'Genel',
        mode,
        question: mode === 'match' ? ('Maç #' + matchId + ' Önü AI Analiz') : question,
        reply: finalReply,
        cached: false,
        ip
      });
      return send(res, 200, { ok: 1, reply: finalReply });
      } catch (aiFatalErr) {
        return send(res, 200, { ok: 0, error: 'AI geçici olarak yoğun (' + (aiFatalErr && aiFatalErr.message ? aiFatalErr.message : 'Hata') + '). Lütfen tekrar deneyin.' });
      }
    }

    
    
    
    // === KRD AI FULL AUTHORITY START ===
    if (M === 'POST' && P === '/api/admin/krd-ai-execute') {
      if (!isAdmin(req)) throw E(401, 'Yönetici yetkisi gerekli');
      const reqBody = await body(req).catch(() => ({}));
      const cmdRaw = String((reqBody && (reqBody.command || reqBody.question || reqBody.prompt)) || '').trim();
      if (!cmdRaw) return send(res, 400, { ok: 0, reply: 'Lütfen bir komut yazın.' });

      const lg = await league();
      const teams = Array.isArray(lg.teams) ? lg.teams : [];
      const matches = Array.isArray(lg.matches) ? lg.matches : [];
      const logs = [];

      const findTeam = (txt) => {
        const low = txt.toLowerCase();
        return teams.find(t => low.includes(String(t.name).toLowerCase())) ||
               teams.find(t => t.short && new RegExp('\\b' + String(t.short).toLowerCase() + '\\b', 'i').test(low));
      };

      // A) SKOR GİRME / GÜNCELLEME: "TakımA 3 - 1 TakımB" veya "TakımA 3-1 TakımB"
      const scoreMatch = cmdRaw.match(/(.+?)\s+(\d{1,2})\s*[-:]\s*(\d{1,2})\s+(.+)/i);
      if (scoreMatch && !/h[üu]kmen/i.test(cmdRaw)) {
        const t1 = findTeam(scoreMatch[1]);
        const t2 = findTeam(scoreMatch[4]);
        const hs = Number(scoreMatch[2]);
        const aws = Number(scoreMatch[3]);
        if (t1 && t2 && t1.id !== t2.id) {
          let mRow = matches.find(m => !m.played && Number(m.home_id) === Number(t1.id) && Number(m.away_id) === Number(t2.id));
          let finalHs = hs, finalAws = aws;
          if (!mRow) {
            mRow = matches.find(m => !m.played && Number(m.home_id) === Number(t2.id) && Number(m.away_id) === Number(t1.id));
            if (mRow) { finalHs = aws; finalAws = hs; }
          }
          if (!mRow) {
            mRow = matches.find(m => Number(m.home_id) === Number(t1.id) && Number(m.away_id) === Number(t2.id));
          }
          if (mRow) {
            await run(`UPDATE ${MATCHES} SET hs=$1, aws=$2, played=1 WHERE id=$3`, finalHs, finalAws, mRow.id);
            logs.push(`⚽ Maç skoru güncellendi: ${t1.name} ${hs} - ${aws} ${t2.name}`);
          } else {
            const maxW = matches.reduce((mx, m) => Math.max(mx, Number(m.week) || 1), 1);
            await run(`INSERT INTO ${MATCHES}(week,home_id,away_id,hs,aws,played) VALUES($1,$2,$3,$4,$5,1)`, maxW, t1.id, t2.id, hs, aws);
            logs.push(`⚽ Yeni maç oluşturuldu ve skor girildi: ${t1.name} ${hs} - ${aws} ${t2.name}`);
          }
          sendPushAll({ title: '⚽ Maç Sonucu — KRD Ligi', body: `${t1.name} ${hs} - ${aws} ${t2.name}` });
        }
      }

      // B) LİGDEN ÇEKİLME & 3-0 HÜKMEN
      if (/h[üu]kmen|[çc]ekildi|diskalifiye/i.test(cmdRaw)) {
        const target = findTeam(cmdRaw);
        if (target) {
          const unplayed = matches.filter(m => !m.played && (Number(m.home_id) === Number(target.id) || Number(m.away_id) === Number(target.id)));
          for (const m of unplayed) {
            const hs = Number(m.home_id) === Number(target.id) ? 0 : 3;
            const aws = Number(m.away_id) === Number(target.id) ? 0 : 3;
            await run(`UPDATE ${MATCHES} SET hs=$1, aws=$2, played=1, note='Hükmen 3-0' WHERE id=$3`, hs, aws, m.id);
          }
          const sRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='krd_discipline'`);
          let disc = {};
          try { disc = JSON.parse((sRow && sRow.v) || '{}'); } catch {}
          disc[String(target.id)] = { yellow: 2, dq: true };
          await run(`INSERT INTO ${SETTINGS}(k,v) VALUES('krd_discipline',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify(disc));
          logs.push(`⛔ ${target.name} diskalifiye edildi ve kalan ${unplayed.length} maçı rakiplerine 3-0 hükmen yazıldı.`);
          sendPushAll({ title: '⛔ Disiplin & Hükmen Kararı', body: `${target.name} ligden çekildi; kalan maçları 3-0 hükmen tescil edildi.` });
        }
      }

      // C) PUAN CEZASI / ÖDÜLÜ: "Takım -3 puan" veya "Takım +2 puan"
      const penMatch = cmdRaw.match(/([+-]\d+)\s*puan/i);
      if (penMatch) {
        const target = findTeam(cmdRaw);
        const ptsVal = Number(penMatch[1]);
        if (target && !Number.isNaN(ptsVal)) {
          const pRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='penalties'`);
          let arr = [];
          try { arr = JSON.parse((pRow && pRow.v) || '[]'); } catch {}
          arr.push({ id: Date.now(), team_id: Number(target.id), team: target.name, pts: ptsVal, reason: 'KRD AI Komiser Kararı' });
          await run(`INSERT INTO ${SETTINGS}(k,v) VALUES('penalties',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify(arr));
          logs.push(`⚖️ ${target.name} takımına ${ptsVal > 0 ? '+' : ''}${ptsVal} puan işlendi.`);
          sendPushAll({ title: '⚖️ Disiplin Kurulu Kararı', body: `${target.name}: ${ptsVal > 0 ? '+' : ''}${ptsVal} Puan` });
        }
      }

      // D) YENİ TAKIM EKLEME: "Takım ekle: YeniTakım"
      const addTeamMatch = cmdRaw.match(/tak[ıi]m\s*ekle\s*[:\-]?\s*(.+)/i);
      if (addTeamMatch) {
        const newName = addTeamMatch[1].trim().slice(0, 32);
        if (newName) {
          const sh = newName.replace(/[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ]/g, '').slice(0, 3).toUpperCase() || 'KRD';
          await run(`INSERT INTO ${TEAMS}(name,short,color) VALUES($1,$2,$3)`, newName, sh, '#38bdf8');
          logs.push(`👕 Yeni takım lige eklendi: ${newName}`);
        }
      }

      // E) DUYURU & BİLDİRİM GÖNDERME: "Duyuru: ..." veya "Bildirim gönder: ..."
      const annMatch = cmdRaw.match(/(?:duyuru|bildirim(?:\s*g[öo]nder)?)\s*[:\-]\s*(.+)/i);
      if (annMatch) {
        const msgTxt = annMatch[1].trim();
        if (msgTxt) {
          await run(`INSERT INTO ${SETTINGS}(k,v) VALUES('krd_last_broadcast',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify({ id: Date.now(), title: '📢 KRD Ligi Duyuru', body: msgTxt }));
          await sendPushAll({ title: '📢 KRD Ligi Duyuru', body: msgTxt });
          logs.push(`📲 Tüm kayıtlı telefonlara bildirim ve duyuru gönderildi: "${msgTxt}"`);
        }
      }

      if (logs.length > 0) {
        if (typeof notifyClients === 'function') notifyClients();
        return send(res, 200, { ok: 1, executed: true, reply: '✅ İŞLEM TAMAMLANDI:\n• ' + logs.join('\n• ') });
      }

      // Doğrudan komut eşleşmediyse mevcut advisor analizine devret veya rehber ver
      return send(res, 200, {
        ok: 1,
        executed: false,
        reply: '🤖 KRD AI Tam Yetkili Komuta Merkezi Hazır!\nDoğrudan uygulayabileceğim komut örnekleri:\n• "Galatasaray 3 - 1 Stuttgart"\n• "Dexter -3 puan ceza"\n• "Stuttgart ligden çekildi 3-0 hükmen"\n• "Takım ekle: Real Madrid"\n• "Bildirim gönder: Akşam 22:00 maçlar başlıyor!"'
      });
    }
// === KRD AI FULL AUTHORITY END ===
    if (M === 'POST' && P === '/api/admin/krd-ai-advisor') {
      try {
        const reqBody = typeof body === 'function' ? await body(req).catch(() => ({})) : {};
        const adminQ = String((reqBody && (reqBody.question || reqBody.q || reqBody.prompt)) || 'Ligdeki pasif takımları, gerçek oynanan maç sayılarını ve site teknik durumunu analiz et.').trim().slice(0, 800);

        const lg = typeof league === 'function' ? await league() : {};
        const teams = Array.isArray(lg.teams) ? lg.teams : [];
        const matches = Array.isArray(lg.matches) ? lg.matches : [];
        const clState = (lg.settings && lg.settings.krd_cl_state)
          ? (typeof lg.settings.krd_cl_state === 'string' ? JSON.parse(lg.settings.krd_cl_state) : lg.settings.krd_cl_state)
          : (lg.cl || {});

        const tMap = {};
        teams.forEach(t => {
          tMap[String(t.id)] = {
            id: t.id,
            name: t.name,
            code: t.short || t.code || '',
            realPlayed: 0,
            unplayed: 0,
            realWins: 0,
            realDraws: 0,
            realLosses: 0,
            forfeitWins: 0,
            forfeitLosses: 0,
            gf: 0,
            ga: 0,
            pts: 0,
            withdrawn: false,
            notes: []
          };
        });

        matches.forEach(m => {
          const hid = m.home_id ?? m.h;
          const aid = m.away_id ?? m.a;
          const h = tMap[String(hid)];
          const a = tMap[String(aid)];
          const noteStr = String(m.note || '');
          const isForfeit = /hükmen|çekildi/i.test(noteStr);

          if (m.played) {
            const hs = Number(m.hs ?? 0), aws = Number(m.aws ?? 0);
            if (isForfeit) {
              if (h) {
                h.gf += hs; h.ga += aws;
                if (hs > aws) { h.forfeitWins++; h.pts += 3; }
                else if (hs < aws) {
                  h.forfeitLosses++;
                  if (noteStr) h.notes.push(noteStr);
                  if (noteStr.toLowerCase().includes((h.name || '').toLowerCase()) && /çekildi/i.test(noteStr)) h.withdrawn = true;
                }
              }
              if (a) {
                a.gf += aws; a.ga += hs;
                if (aws > hs) { a.forfeitWins++; a.pts += 3; }
                else if (aws < hs) {
                  a.forfeitLosses++;
                  if (noteStr) a.notes.push(noteStr);
                  if (noteStr.toLowerCase().includes((a.name || '').toLowerCase()) && /çekildi/i.test(noteStr)) a.withdrawn = true;
                }
              }
            } else {
              if (h) {
                h.realPlayed++; h.gf += hs; h.ga += aws;
                if (hs > aws) { h.realWins++; h.pts += 3; }
                else if (hs < aws) { h.realLosses++; }
                else { h.realDraws++; h.pts += 1; }
              }
              if (a) {
                a.realPlayed++; a.gf += aws; a.ga += hs;
                if (aws > hs) { a.realWins++; a.pts += 3; }
                else if (aws < hs) { a.realLosses++; }
                else { a.realDraws++; a.pts += 1; }
              }
            }
          } else {
            if (h) h.unplayed++;
            if (a) a.unplayed++;
          }
        });

        Object.values(tMap).forEach(t => {
          if (t.realPlayed === 0 && t.forfeitLosses >= 4) t.withdrawn = true;
        });

        const teamList = Object.values(tMap).sort((x, y) => (y.pts - x.pts) || ((y.gf - y.ga) - (x.gf - x.ga)));
        const maxPlayed = teamList.reduce((mx, t) => Math.max(mx, t.realPlayed), 0);

        const teamSummaryLines = teamList.map((t, idx) => {
          const uniqueNotes = [...new Set(t.notes)].slice(0, 2).join('; ');
          const statusTag = t.withdrawn
            ? '[ZATEN LİGDEN ÇIKMIŞ/PASİF]'
            : (t.realPlayed === 0 ? '[⚠️ HİÇ GERÇEK MAÇ OYNAMADI - SADECE HÜKMEN]' : '[AKTİF]');
          return '#' + (idx + 1) + ' ' + t.name + ' (' + t.code + ') ' + statusTag +
            ' | GerçekOynanan:' + t.realPlayed + ' (G:' + t.realWins + ' B:' + t.realDraws + ' M:' + t.realLosses + ')' +
            ' | HükmenG:' + t.forfeitWins + ' HükmenM:' + t.forfeitLosses +
            ' | KalanMaç:' + t.unplayed + ' | AV:' + (t.gf - t.ga) + ' | P:' + t.pts +
            (uniqueNotes ? ' | Not:' + uniqueNotes : '');
        }).join('\n');

        const buildLocalReport = (reasonNote) => {
          const activeZeroReal = teamList.filter(t => !t.withdrawn && t.realPlayed === 0);
          const lowReal = teamList.filter(t => !t.withdrawn && t.realPlayed > 0 && t.realPlayed < Math.max(3, Math.floor(maxPlayed * 0.5)));
          const withdrawnTeams = teamList.filter(t => t.withdrawn);
          const lines = [];
          if (reasonNote) lines.push('ℹ️ Not: ' + reasonNote + '\n');
          lines.push('📊 GERÇEK SAHADA OYNANAN MAÇ ANALİZİ (Hükmen Skorlar Hariç):');
          lines.push('• Sahada en çok gerçek maç oynayan takım: ' + maxPlayed + ' maç | Toplam takım: ' + teams.length + ' | Toplam maç kaydı: ' + matches.length);
          lines.push('');
          lines.push('🚨 Sahada 0 Gerçek Maç Oynayıp Ligde Görünenler (Hükmen Skorlarla Puan Alanlar Dahil):');
          if (activeZeroReal.length) {
            activeZeroReal.forEach(t => lines.push('  - ' + t.name + ': Gerçek maç = 0, HükmenG = ' + t.forfeitWins + ', Kalan = ' + t.unplayed + ', Puan = ' + t.pts));
          } else {
            lines.push('  - Sahada 0 gerçek maç oynayan aktif takım bulunmuyor.');
          }
          lines.push('');
          lines.push('⏳ Gerçek Maç Sayısı Düşük / Fikstür Gerisinde Kalanlar:');
          if (lowReal.length) {
            lowReal.forEach(t => lines.push('  - ' + t.name + ': Gerçek maç = ' + t.realPlayed + ', Kalan = ' + t.unplayed + ', Puan = ' + t.pts));
          } else {
            lines.push('  - Kritik seviyede geride kalan aktif takım yok.');
          }
          lines.push('');
          lines.push('🏳️ Zaten Ligden Çıkmış / Pasif Sayılan Takımlar:');
          if (withdrawnTeams.length) {
            withdrawnTeams.forEach(t => lines.push('  - ' + t.name + ' (HükmenM: ' + t.forfeitLosses + ')'));
          } else {
            lines.push('  - Kayıtlı çekilme yok.');
          }
          return lines.join('\n');
        };

        const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
        if (!apiKey) {
          return send(res, 200, { ok: 1, reply: buildLocalReport('Yapay zeka servisi yapılandırılamadığı için anlık veritabanı raporu sunuldu.') });
        }

        const techContext = [
          'Mimari: Node.js HTTP Sunucusu + PostgreSQL + Vanilla JS SPA (public/index.html) + Service Worker (public/sw.js).',
          'Veritabanı Tabloları: teams, matches, settings, chat_messages, predictions, krd_ai_settings, krd_ai_logs.',
          'Aktif Modüller: Puan Durumu, Fikstür & H2H, Maç Kartı Stadyum Skorbordu, KRD Şampiyonlar Ligi (/api/krd-cl), Canlı Kura Çekilişi (draw.js), Ziyaretçi KRD AI (/api/krd-ai) ve Yönetici KRD AI (/api/admin/krd-ai-advisor).',
          'Genel İstatistik: Toplam ' + teams.length + ' takım, toplam ' + matches.length + ' fikstür maçı (sahada en çok gerçek maç oynayan takım ' + maxPlayed + ' maçta).',
          'Şampiyonlar Ligi Durumu: Aktif=' + !!clState.active + ', Sezon="' + (clState.season || '1. Devler Ligi') + '", Mod="' + (clState.mode || 'hybrid') + '", Katılımcı=' + (Array.isArray(clState.teamIds) ? clState.teamIds.length : 0) + ', CL Maç=' + (Array.isArray(clState.matches) ? clState.matches.length : 0) + '.'
        ].join('\n');

        const sysPrompt = 'Sen KRD PES Ligi platformunun Baş Teknik Mimarı ve Lig Komiseri Yapay Zekâ Danışmanısın.\n' +
          'Şu an yalnızca site yöneticisi (Admin) ile konuşuyorsun. Doğal, akıcı, zeki, net Türkçe kullan; robotik kalıp cümleler yerine somut rakamlar, takım isimleri ve uygulanabilir karar önerileri ver.\n' +
          'KRİTİK KURALLAR:\n' +
          '1) "GerçekOynanan" takımın sahada gerçekten oynadığı maçtır. "HükmenG" ligden çıkan rakiplerden otomatik gelen 3-0 hükmen galibiyetlerdir.\n' +
          '2) Eğer lig genelinde maxPlayed === 0 ise (sezon henüz yeni başlamış ve hiç maç oynanmamışsa), takımları ASLA "ihraç riski" veya "pasif" diye suçlama; açıkça "Sezon henüz başlamadı, disiplin veya ihraç riski yok" de.\n' +
          '3) maxPlayed > 0 iken GerçekOynanan sayısı 0 ise takım sahada hiç maç oynamamıştır; asla "zaten oynadı" deme.\n' +
          '4) Resmi lig kuralı: Maç süresi 12-13 dakikadır ve sadece eksi (-) ceza puanı uygulanır (artı bonus puan yoktur).\n' +
          '5) [ZATEN LİGDEN ÇIKMIŞ/PASİF] takımlar zaten çekilmiştir; yönetici "ligden kimi atayım?" dediğinde hâlâ aktif görünüp GerçekOynanan: 0 veya çok düşük olanları öner.\n' +
          'SİTE TEKNİK DURUMU:\n' + techContext + '\n' +
          'GÜNCEL TAKIM & GERÇEK AKTİVİTE TABLOSU:\n' + (teamSummaryLines || 'Takım verisi bulunamadı.');

        const models = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-2.5-flash'];
        let finalReply = '';
        let highDemand = false;
        for (const mdl of models) {
          try {
            const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${mdl}:generateContent?key=${encodeURIComponent(apiKey)}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: AbortSignal.timeout(15000),
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: sysPrompt }] },
                contents: [{ role: 'user', parts: [{ text: adminQ }] }],
                generationConfig: { temperature: 0.45, maxOutputTokens: 1400 }
              })
            });
            const data = await resp.json();
            if (resp.ok && data && data.candidates && data.candidates[0] && data.candidates[0].content) {
              finalReply = (data.candidates[0].content.parts || []).map(p => p.text || '').join('').trim();
              if (finalReply) break;
            } else {
              if (resp.status === 429 || resp.status === 503) highDemand = true;
              console.warn(`KRD AI danışman modeli ${mdl} yanıt vermedi (HTTP ${resp.status}).`);
            }
          } catch (e) {
            console.warn(`KRD AI danışman modeli ${mdl} isteği başarısız:`, e.message);
          }
        }

        if (!finalReply) {
          return send(res, 200, {
            ok: 1,
            reply: buildLocalReport(highDemand
              ? 'Yapay zeka servisi şu an yoğun olduğu için anlık veritabanı raporu sunuldu.'
              : 'Yapay zeka yanıtı alınamadığı için anlık veritabanı raporu sunuldu.')
          });
        }

        return send(res, 200, { ok: 1, reply: finalReply });
      } catch (e) {
        return send(res, 200, { ok: 1, reply: '⚠️ Analiz şu an tamamlanamadı. Lütfen daha sonra tekrar deneyin.' });
      }
    }

    if (M === 'GET' && P === '/api/admin/krd-ai-logs') {
      let rows = [];
      try {
        const runSql = typeof getKrdAiSqlRunner === 'function' ? getKrdAiSqlRunner() : null;
        if (runSql) {
          await runSql(`
            CREATE TABLE IF NOT EXISTS krd_ai_logs (
              id SERIAL PRIMARY KEY,
              team TEXT,
              mode TEXT,
              question TEXT,
              reply TEXT,
              cached BOOLEAN DEFAULT FALSE,
              ip TEXT,
              created_at TIMESTAMPTZ DEFAULT NOW()
            )
          `);
          const r = await runSql('SELECT id, team, mode, question, reply, cached, ip, created_at FROM krd_ai_logs ORDER BY id DESC LIMIT 60');
          rows = r.rows || [];
        }
      } catch (_) {}
      if (!rows.length && Array.isArray(global.__krdAiRecentLogs)) {
        rows = global.__krdAiRecentLogs;
      }
      return send(res, 200, { ok: 1, logs: rows });
    }
    if (M === 'POST' && P === '/api/admin/krd-ai-logs-clear') {
      global.__krdAiRecentLogs = [];
      try {
        const runSql = typeof getKrdAiSqlRunner === 'function' ? getKrdAiSqlRunner() : null;
        if (runSql) await runSql('DELETE FROM krd_ai_logs');
      } catch (_) {}
      return send(res, 200, { ok: 1 });
    }

    if (M === 'GET' && P === '/api/admin/krd-ai-control') {
      await loadKrdAiSettingsFromDb();
      const cfg = global.__krdAiConfig;
      return send(res, 200, {
        ok: 1,
        hasKey: !!String(process.env.GEMINI_API_KEY || '').trim(),
        enabled: !!cfg.enabled,
        hideChatFab: !!cfg.hideChatFab,
        allowMatchAnalysis: cfg.allowMatchAnalysis !== false,
        adminOnly: !!cfg.adminOnly,
        rateLimitPerMin: cfg.rateLimitPerMin,
        personaStyle: cfg.personaStyle || 'analist',
        publicRules: cfg.publicRules || '',
        customNote: cfg.customNote || '',
        cacheSize: global.__krdAiCache ? global.__krdAiCache.size : 0,
        stats: cfg.stats
      });
    }
    if (M === 'POST' && P === '/api/admin/krd-ai-control') {
      const b = await body(req);
      const cfg = global.__krdAiConfig;
      if (b && b.clearCache) {
        if (global.__krdAiCache) global.__krdAiCache.clear();
        return send(res, 200, { ok: 1, cleared: true });
      }
      if (b && typeof b.enabled === 'boolean') cfg.enabled = b.enabled;
      if (b && typeof b.hideChatFab === 'boolean') cfg.hideChatFab = b.hideChatFab;
      if (b && typeof b.allowMatchAnalysis === 'boolean') cfg.allowMatchAnalysis = b.allowMatchAnalysis;
      if (b && typeof b.adminOnly === 'boolean') cfg.adminOnly = b.adminOnly;
      if (b && b.rateLimitPerMin !== undefined) {
        cfg.rateLimitPerMin = Math.max(1, Math.min(60, Number(b.rateLimitPerMin) || 6));
      }
      if (b && typeof b.personaStyle === 'string') {
        cfg.personaStyle = b.personaStyle.trim().slice(0, 30);
      }
      if (b && typeof b.publicRules === 'string') {
        cfg.publicRules = b.publicRules.trim().slice(0, 1200);
      }
      if (b && typeof b.customNote === 'string') {
        cfg.customNote = b.customNote.trim().slice(0, 500);
      }
      if (global.__krdAiCache) global.__krdAiCache.clear();
      let dbSaved = false, dbErr = '';
      try {
        dbSaved = await saveKrdAiSettingsToDb();
      } catch (e) {
        dbErr = e.message || 'DB hatası';
      }
      return send(res, 200, { ok: 1, savedToDb: dbSaved, dbErr, cfg: global.__krdAiConfig });
    }
    if (M === 'POST' && P === '/api/admin/krd-ai-bulletin') {
      const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
      if (!apiKey) {
        return send(res, 503, { error: 'GEMINI_API_KEY tanımlı değil.' });
      }
      const b = await body(req);
      const lg = await league();
      const teams = Array.isArray(lg.teams) ? lg.teams : [];
      const matches = Array.isArray(lg.matches) ? lg.matches : [];
      const table = Array.isArray(lg.table) ? lg.table : [];
      const teamMap = new Map(teams.map(t => [Number(t.id), t.name]));

      const playedWeeks = [...new Set(matches.filter(m => m.played).map(m => Number(m.week)))].sort((a, b) => a - b);
      const targetWeek = Number((b && b.week) || (playedWeeks.length ? playedWeeks[playedWeeks.length - 1] : 1));
      const weekMatches = matches.filter(m => Number(m.week) === targetWeek);

      const wLines = weekMatches.map(m =>
        `${teamMap.get(Number(m.home_id)) || m.home_id} ${m.played ? (m.hs + '-' + m.aws) : 'vs'} ${teamMap.get(Number(m.away_id)) || m.away_id}`
      ).join('\n');
      const top5 = table.slice(0, 6).map((r, i) => `${i + 1}. ${r.name} (${r.pts}P, AV:${r.gd})`).join(' | ');

      const prompt = `Kardeşler Ligi ${targetWeek}. Hafta resmi spor gazetesi bültenini yaz.
Haftanın Maçları:
${wLines || 'Bu hafta maç kaydı yok'}
Zirve Durumu: ${top5}
Kurallar:
- Çarpıcı bir gazete manşetiyle başla.
- Haftanın öne çıkan galibiyetini, gol düellosunu ve liderlik yarışını 3 kısa paragrafta özetle.
- Sadece verilen gerçek skorları kullan, asla skor uydurma.`;

      const models = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-2.5-flash'];
      let bulletin = '';
      for (const mdl of models) {
        try {
          const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${mdl}:generateContent?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(9000),
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.55, maxOutputTokens: 650 }
            })
          });
          const data = await resp.json();
          if (resp.ok && data && data.candidates && data.candidates[0] && data.candidates[0].content) {
            bulletin = (data.candidates[0].content.parts || []).map(p => p.text || '').join('').trim();
            if (bulletin) break;
          } else {
            console.warn(`KRD AI bülten modeli ${mdl} yanıt vermedi (HTTP ${resp.status}).`);
          }
        } catch (e) {
          console.warn(`KRD AI bülten modeli ${mdl} isteği başarısız:`, e.message);
        }
      }
      if (!bulletin) {
        bulletin = [
          'ℹ️ Yapay zeka servisi şu an yoğun olduğu için anlık veritabanı raporu sunuldu.',
          `📅 ${targetWeek}. Hafta Maçları`,
          wLines || 'Bu hafta maç kaydı yok.',
          '',
          '🏆 Güncel Puan Durumu',
          top5 || 'Puan tablosu henüz oluşturulmadı.'
        ].join('\n');
      }
      return send(res, 200, { ok: 1, week: targetWeek, bulletin });
    }

  
  
  if (M === 'GET' && P === '/api/krd-stadium-state') {
    const r = await pool.query(`SELECT v FROM ${SETTINGS} WHERE k=$1`, ['krd_stadium_state']);
    let st = {};
    try { st = r.rows[0] ? JSON.parse(r.rows[0].v || '{}') : {}; } catch (_) {}
    return send(res, 200, { ok: 1, state: st });
  }

  if (M === 'POST' && P === '/api/admin/krd-stadium-state') {
    const b = await body(req);
    const r = await pool.query(`SELECT v FROM ${SETTINGS} WHERE k=$1`, ['krd_stadium_state']);
    let st = {};
    try { st = r.rows[0] ? JSON.parse(r.rows[0].v || '{}') : {}; } catch (_) {}
    if (b && b.mid != null && b.data && typeof b.data === 'object') {
      st[String(b.mid)] = Object.assign({}, st[String(b.mid)] || {}, b.data);
      const raw = JSON.stringify(st);
      await pool.query(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, ['krd_stadium_state', raw]);
      if (typeof notifyClients === 'function') notifyClients();
    }
    return send(res, 200, { ok: 1, state: st });
  }

  if (M === 'GET' && P === '/api/music-list') {
    return send(res, 200, { tracks: [] }, { 'Cache-Control': 'public, max-age=86400' });
  }

  if (M === 'GET' && P === '/api/me') {
    const info = await getAdminSessionInfo(req);
    return send(res, 200, {
      admin: !!info,
      username: info ? info.username : '',
      isPrimary: info ? info.isPrimary : false,
      perms: info ? info.perms : [],
      needsSetup: await needsSetup()
    });
  }

  if (M !== 'GET' && req.headers['x-kl'] !== '1') throw E(403, 'Geçersiz istek');

  if (M === 'POST' && P === '/api/admin/setup') {
    const b = await body(req);
    if (!(await needsSetup())) throw E(409, 'Yönetici zaten oluşturulmuş');
    const expectedCode = await getOrCreateSetupCode();
    if (!expectedCode) throw E(500, 'Kurulum kodu üretilemedi');
    if (limited(ip)) throw E(429, 'Çok fazla deneme');
    if (!eq(String(b.code || '').trim(), expectedCode)) { fail(ip); throw E(403, 'Kurulum kodu yanlış'); }
    if (!pwOk(b.password)) throw E(400, 'Şifre en az 8 karakter olmalı');
    const salt = krdCrypto.randomBytes(16).toString('hex');
    await run(`INSERT INTO ${ADMIN}(id,username,salt,hash) VALUES(1,$1,$2,$3)`, 'yusuf', salt, hashPw(b.password, salt));
    await run(`DELETE FROM ${SETTINGS} WHERE k=$1`, '__setup_code').catch(() => {});
    setupCode = null;
    return send(res, 200, { ok: 1 }, { 'Set-Cookie': cookie(mkToken('yusuf'), 43200) });
  }

      if (req.method === 'POST' && u.pathname === '/api/admin/login') {
    const b = await body(req); if (limited(ip)) throw E(429, 'Çok fazla deneme; 15 dk sonra tekrar dene');
    const inUser = String(b.username || '').trim().toLowerCase();
    const inPass = String(b.password || '');
    const a = await one(`SELECT * FROM ${ADMIN} WHERE id=1`);
    let matchedUser = null;
    if (a && inUser === String(a.username || '').toLowerCase() && eq(hashPw(inPass, a.salt), a.hash)) {
      matchedUser = a.username;
    } else if (typeof getSettingJson === 'function') {
      const extra = await getSettingJson('extra_admins', []);
      const found = (Array.isArray(extra) ? extra : []).find(x => String(x.username || '').toLowerCase() === inUser);
      if (found && found.salt && found.hash && eq(hashPw(inPass, found.salt), found.hash)) {
        matchedUser = found.username;
      }
    }
    if (!matchedUser) {
      fail(ip);
      if (typeof recordAuditLog === 'function') await recordAuditLog(inUser || 'Bilinmiyor', '❌ Hatalı Giriş Denemesi', req);
      throw E(401, 'Kullanıcı adı veya şifre hatalı');
    }
    fails.delete(ip);
    if (typeof recordAuditLog === 'function') await recordAuditLog(matchedUser, '🟢 Yönetici Girişi Yaptı', req);
    const isPrimLogin = a && String(matchedUser).toLowerCase() === String(a.username || '').toLowerCase();
    return send(res, 200, { ok: 1, username: matchedUser, isPrimary: !!isPrimLogin }, { 'Set-Cookie': cookie(mkToken(matchedUser), 43200) });
  }

  if (M === 'POST' && P === '/api/admin/logout') {
    const outUser = getAdminUser(req) || 'Yönetici';
    if (typeof recordAuditLog === 'function') await recordAuditLog(outUser, '🔴 Oturumu Kapattı (Çıkış)', req);
    return send(res, 200, { ok: 1 }, { 'Set-Cookie': cookie('', 0) });
  }


  if (P === '/api/ai-logs') {
    const _m = String(M || req.method || 'GET').toUpperCase();
    const ensureLogsTbl = () => pool.query(`CREATE TABLE IF NOT EXISTS krd_ai_logs (id SERIAL PRIMARY KEY, team TEXT, mode TEXT, question TEXT, reply TEXT, cached BOOLEAN DEFAULT FALSE, ip TEXT, created_at TIMESTAMPTZ DEFAULT NOW())`).catch(() => {});
    if (_m === 'GET') {
      if (!(await getAdminSessionInfo(req))) return send(res, 401, { ok: false, error: 'Yetkisiz — Yönetici girişi yapın' });
      let merged = [];
      let dbErr = '';
      try {
        await ensureLogsTbl();
        const r1 = await pool.query('SELECT id, team, mode, question, reply, ip, created_at FROM krd_ai_logs ORDER BY id DESC LIMIT 120');
        (r1.rows || []).forEach(row => {
          merged.push({
            id: 'db_' + row.id,
            source: 'db',
            dbId: row.id,
            ts: row.created_at || new Date().toISOString(),
            ip: (row.team ? ('[' + row.team + '] ') : '') + (row.ip || 'Misafir'),
            tier: row.mode || 'lite',
            question: row.question || '',
            answer: row.reply || ''
          });
        });
      } catch (e) { dbErr = String((e && e.message) || e); }
      try {
        const r2 = await pool.query(`SELECT v FROM ${SETTINGS} WHERE k=$1`, ['krd_public_ai_logs']);
        if (r2.rows && r2.rows[0] && r2.rows[0].v) {
          const extra = JSON.parse(r2.rows[0].v);
          if (Array.isArray(extra)) extra.forEach(x => merged.push(Object.assign({ source: 'manual' }, x)));
        }
      } catch (_) {}
      if (!merged.length && dbErr) return send(res, 500, { ok: false, error: 'Veritabanı hatası: ' + dbErr });
      return send(res, 200, { ok: true, logs: merged }, { 'Cache-Control': 'no-store' });
    }
    try {
      const b = await body(req) || {};
      if (!(await getAdminSessionInfo(req))) return send(res, 401, { ok: false, error: 'Yönetici girişi gerekli' });
      await ensureLogsTbl();
      if (_m === 'POST' && !b.action) {
        const q = String(b.question || '').trim().slice(0, 800), a = String(b.answer || '').trim().slice(0, 2500);
        if (!q) return send(res, 400, { ok: false, error: 'Soru metni boş olamaz' });
        const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim().replace(/(\.\d+)$/, '.***') || 'Yönetici';
        const ins = await pool.query('INSERT INTO krd_ai_logs (team, mode, question, reply, cached, ip) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id', ['Manuel Kayıt', String(b.tier || 'admin'), q, a, false, ip]);
        const newId = ins.rows && ins.rows[0] ? ('db_' + ins.rows[0].id) : '';
        return send(res, 200, { ok: true, id: newId });
      }
      const id = String(b.id || '');
      if (_m === 'PUT' || (_m === 'POST' && b.action === 'edit')) {
        if (!id) return send(res, 400, { ok: false, error: 'Kayıt ID eksik' });
        if (id.startsWith('db_')) {
          const numId = parseInt(id.slice(3), 10);
          if (!numId) return send(res, 400, { ok: false, error: 'Geçersiz kayıt ID' });
          const upd = await pool.query('UPDATE krd_ai_logs SET question=$1, reply=$2 WHERE id=$3', [String(b.question || '').trim().slice(0, 800), String(b.answer || '').trim().slice(0, 2500), numId]);
          if (!upd.rowCount) return send(res, 404, { ok: false, error: 'Kayıt bulunamadı' });
        } else {
          let logs = [];
          try { const r = await pool.query(`SELECT v FROM ${SETTINGS} WHERE k=$1`, ['krd_public_ai_logs']); if (r.rows[0]) logs = JSON.parse(r.rows[0].v); } catch (_) {}
          const idx = logs.findIndex(x => String(x.id) === id);
          if (idx === -1) return send(res, 404, { ok: false, error: 'Kayıt bulunamadı' });
          logs[idx].question = String(b.question || '').trim().slice(0, 800);
          logs[idx].answer = String(b.answer || '').trim().slice(0, 2500);
          logs[idx].edited = true;
          await pool.query(`DELETE FROM ${SETTINGS} WHERE k=$1`, ['krd_public_ai_logs']);
          await pool.query(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2)`, ['krd_public_ai_logs', JSON.stringify(logs)]);
        }
        return send(res, 200, { ok: true });
      }
      if (_m === 'DELETE' || (_m === 'POST' && b.action === 'delete')) {
        if (id === 'ALL') {
          await pool.query('DELETE FROM krd_ai_logs').catch(() => {});
          await pool.query(`DELETE FROM ${SETTINGS} WHERE k=$1`, ['krd_public_ai_logs']).catch(() => {});
        } else if (id.startsWith('db_')) {
          const numId = parseInt(id.slice(3), 10);
          if (!numId) return send(res, 400, { ok: false, error: 'Geçersiz kayıt ID' });
          await pool.query('DELETE FROM krd_ai_logs WHERE id=$1', [numId]);
        } else {
          let logs = [];
          try { const r = await pool.query(`SELECT v FROM ${SETTINGS} WHERE k=$1`, ['krd_public_ai_logs']); if (r.rows[0]) logs = JSON.parse(r.rows[0].v); } catch (_) {}
          logs = logs.filter(x => String(x.id) !== id);
          await pool.query(`DELETE FROM ${SETTINGS} WHERE k=$1`, ['krd_public_ai_logs']);
          await pool.query(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2)`, ['krd_public_ai_logs', JSON.stringify(logs)]);
        }
        return send(res, 200, { ok: true });
      }
      return send(res, 400, { ok: false, error: 'Geçersiz işlem' });
    } catch (e) {
      return send(res, 500, { ok: false, error: String((e && e.message) || e) });
    }
  }
  // === KRD_HARD_AUTH_GUARD ===
  if ((M !== 'GET' && P === '/api/krd-extras') || P.startsWith('/api/admin/')) {
    const sess = await getAdminSessionInfo(req);
    if (!sess) throw E(401, 'Yönetici girişi gerekli');
    if (!sess.isPrimary) {
      const pSet = new Set(sess.perms || []);
      const needPerm = (
        P.startsWith('/api/admin/krd-ai-') ? 'ai' :
        P.startsWith('/api/admin/krd-cl') ? 'cl' :
        P === '/api/admin/krd-archive-season' || P === '/api/admin/archive-champion' || P === '/api/admin/krd-clear-predictions' || P === '/api/admin/season' ? 'sampiyon' :
        P.startsWith('/api/admin/users') || P === '/api/admin/slug' || P === '/api/admin/email-notify' || P === '/api/admin/push-notify' || P === '/api/admin/test-notify' || P === '/api/admin/krd-infra-health' || P === '/api/admin/krd-audit' ? 'yetki' :
        P === '/api/admin/announce' ? 'bildirim' :
        P === '/api/admin/settings' ? 's' :
        P === '/api/krd-extras' ? 'maintenance' :
        P === '/api/admin/krd-pro5-save' || P === '/api/admin/extras' ? 'kupa' :
        P.startsWith('/api/admin/penalties') ? 'c' :
        P.startsWith('/api/admin/teams') ? 't' :
        P.startsWith('/api/admin/matches') ? 'm' : null
      );
      if (needPerm && !pSet.has(needPerm)) {
        throw E(403, 'Bu işlem için ana yönetici (Yusuf) tarafından verilmiş yetkiniz yok.');
      }
    }
    if (M !== 'GET' && P !== '/api/admin/login' && P !== '/api/admin/logout' && P !== '/api/admin/users' && P !== '/api/admin/users/delete' && typeof recordAuditLog === 'function') {
      const actor = getAdminUser(req) || 'Yönetici';
      const actionMap = {
        '/api/krd-extras': '⚙️ Duyuru / Bakım / Kurallar Güncellendi',
        '/api/admin/krd-pro5-save': '✨ Kulüp Armaları / Play-Off Kaydedildi',
        '/api/admin/matches': '⚽ Maç Eklendi / Güncellendi',
        '/api/admin/teams': '👕 Takım Eklendi / Güncellendi',
        '/api/admin/penalties': '⚖️ Ceza / Puan İşlemi Yapıldı',
        '/api/admin/settings': '🔧 Lig Ayarları Güncellendi',
        '/api/admin/slug': '🔐 Gizli Giriş Yolu Değiştirildi',
        '/api/admin/announce': '🔔 Bildirim / Duyuru Gönderildi',
        '/api/admin/extras': '🎨 Görüntü & Vitrin Ayarları Güncellendi'
      };
      let desc = actionMap[P];
      if (!desc) {
        if (P.startsWith('/api/admin/matches')) desc = M === 'DELETE' ? '🗑️ Maç Silindi' : '⚽ Maç Skoru / Detayı Güncellendi';
        else if (P.startsWith('/api/admin/teams')) desc = M === 'DELETE' ? '🗑️ Takım Silindi' : '👕 Takım Düzenlendi';
        else if (P.startsWith('/api/admin/penalties')) desc = M === 'DELETE' ? '🗑️ Ceza Kaydı Silindi' : '⚖️ Disiplin / Hükmen İşlemi';
        else desc = '🛠️ Panel Değişikliği (' + P.replace('/api/admin/', '') + ')';
      }
      recordAuditLog(actor, desc, req).catch(() => {});
    }
  }

  if (M === 'POST' && P === '/api/krd-extras') {
    const b = (await body(req)) || {};
    let prev = {};
    try {
      const pr = await pool.query(`SELECT v FROM ${SETTINGS} WHERE k=$1`, ['krd_extras_v2']);
      if (pr.rows && pr.rows[0] && pr.rows[0].v) prev = JSON.parse(pr.rows[0].v) || {};
    } catch {}
    await pool.query(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, ['krd_extras_v2', JSON.stringify(b)]);
    if (typeof pushAudit === 'function') pushAudit('Ayarlar Güncellendi', 'Duyuru/Bakım/Kurallar kaydedildi.');
    if (typeof notifyClients === 'function') notifyClients();

    // Değişen site ayarları için tüm abonelere arka plan (push) bildirimi gönder
    try {
      if (Boolean(b.maintenance) !== Boolean(prev.maintenance)) {
        const msg = b.maintenance
          ? (String(b.maintenanceMsg || b.maintNote || 'Site kısa süreli bakıma alındı.').slice(0, 180))
          : 'Bakım tamamlandı, KRD Ligi tekrar yayında!';
        await sendPushAll({ title: b.maintenance ? '🛠️ Bakım Modu Açıldı — KRD Ligi' : '✅ Site Tekrar Yayında — KRD Ligi', body: msg, url: '/', category: 'announcements' });
      }
      if (Boolean(b.announcementOn) && String(b.announcementText || '').trim() && (!prev.announcementOn || String(b.announcementText || '').trim() !== String(prev.announcementText || '').trim())) {
        await sendPushAll({ title: '📢 Yeni Duyuru — KRD Ligi', body: String(b.announcementText).trim().slice(0, 180), url: '/', category: 'announcements' });
      }
      if (String(b.rulesText || '').trim() && String(b.rulesText || '').trim() !== String(prev.rulesText || '').trim()) {
        await sendPushAll({ title: '📜 Lig Kuralları Güncellendi — KRD Ligi', body: 'Kurallar bölümü yönetici tarafından güncellendi. Ana menüden kontrol edebilirsin.', url: '/', category: 'announcements' });
      }
      const prevRes = Array.isArray(prev.restrictions) ? prev.restrictions : [];
      const nextRes = Array.isArray(b.restrictions) ? b.restrictions : [];
      const prevMap = new Map(prevRes.map(r => [String(r.teamId), r]));
      const nextMap = new Map(nextRes.map(r => [String(r.teamId), r]));
      for (const [tid, r] of nextMap.entries()) {
        const oldR = prevMap.get(tid);
        if (!oldR || oldR.mode !== r.mode || oldR.reason !== r.reason || oldR.until !== r.until) {
          const isSusp = r.mode === 'suspend';
          const reasonPart = r.reason ? ` • ${String(r.reason).slice(0, 90)}` : '';
          await sendPushAll({
            title: isSusp ? '⛔ Takım Geçici Kapatıldı — KRD Ligi' : '⚠️ Disiplin Kısıtlaması — KRD Ligi',
            body: `${r.teamName || ('Takım #' + tid)}${reasonPart}${r.until ? ` (Bitiş: ${r.until})` : ''}`,
            url: '/',
            category: 'announcements'
          });
        }
      }
      for (const [tid, oldR] of prevMap.entries()) {
        if (!nextMap.has(tid)) {
          await sendPushAll({
            title: '✅ Kısıtlama Kaldırıldı — KRD Ligi',
            body: `${oldR.teamName || ('Takım #' + tid)} üzerindeki kısıtlama kaldırıldı.`,
            url: '/',
            category: 'announcements'
          });
        }
      }
    } catch (pushErr) {
      console.error('Extras push hatasi:', pushErr && pushErr.message);
    }

    return send(res, 200, { ok: 1 });
  }

  if (M === 'GET' && P === '/api/admin/krd-reports') {
    const r = await pool.query(`SELECT v FROM ${SETTINGS} WHERE k=$1`, ['krd_reports_v1']);
    let reports = [];
    try { if (r.rows && r.rows[0] && r.rows[0].v) reports = JSON.parse(r.rows[0].v); } catch {}
    return send(res, 200, { ok: 1, reports });
  }

  if (M === 'POST' && P === '/api/admin/krd-reports-clear') {
    await pool.query(`DELETE FROM ${SETTINGS} WHERE k=$1`, ['krd_reports_v1']);
    return send(res, 200, { ok: 1 });
  }

  if (M === 'POST' && P === '/api/admin/krd-pro5-save') {
    const b = await body(req);
    await tx(async t => {
      if (b.badges !== undefined) {
        await t.run(`DELETE FROM ${SETTINGS} WHERE k=$1`, 'krd_club_badges');
        await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2)`, 'krd_club_badges', JSON.stringify(b.badges));
      }
      if (b.cup !== undefined) {
        await t.run(`DELETE FROM ${SETTINGS} WHERE k=$1`, 'krd_super_cup');
        await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2)`, 'krd_super_cup', JSON.stringify(b.cup));
      }
    });
    if (typeof pushAudit === 'function') pushAudit('Kulüp/Kupa Güncellendi', 'Arma veya Süper Kupa ayarları kaydedildi.');
    if (typeof notifyClients === 'function') notifyClients();
    return send(res, 200, { ok: 1 });
  }

  if (M === 'GET' && P === '/api/admin/krd-audit') {
    const sess = await getAdminSessionInfo(req);
    if (!sess || !sess.isPrimary) throw E(403, 'Sadece ana kurucu logları görebilir');
    return send(res, 200, { ok: 1, logs: krdAuditTrail });
  }

  if (M === 'POST' && P === '/api/admin/krd-archive-season') {
    const b = await body(req);
    const seasonTitle = String(b.seasonTitle || 'Sezon 2027').trim(), championName = String(b.championName || '').trim(), summaryNote = String(b.summaryNote || '').trim();
    if (!championName) return send(res, 400, { error: 'Şampiyon adı gerekli.' });
    let archive = [];
    await tx(async t => {
      const hRow = await t.one(`SELECT v FROM ${SETTINGS} WHERE k=$1`, 'krd_hof_archive');
      try { if (hRow && hRow.v) archive = JSON.parse(hRow.v); } catch {}
      archive.unshift({ id: Date.now(), season: seasonTitle, champion: championName, note: summaryNote });
      await t.run(`DELETE FROM ${SETTINGS} WHERE k=$1`, 'krd_hof_archive');
      await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2)`, 'krd_hof_archive', JSON.stringify(archive));
      if (b.resetMatches) {
        await t.run(`UPDATE ${MATCHES} SET hs=0, aws=0, played=0`);
        await t.run(`DELETE FROM ${SETTINGS} WHERE k=$1`, 'krd_predictions');
      }
    });
    pushAudit('Sezon Arşivlendi', seasonTitle + ' • ' + championName);
    if (typeof notifyClients === 'function') notifyClients();
    return send(res, 200, { ok: 1, archive });
  }

  if (M === 'POST' && P === '/api/admin/krd-clear-predictions') {
    await tx(async t => { await t.run(`DELETE FROM ${SETTINGS} WHERE k=$1`, 'krd_predictions'); });
    pushAudit('Tahminler Sıfırlandı', 'Tüm skor tahminleri silindi.');
    if (typeof notifyClients === 'function') notifyClients();
    return send(res, 200, { ok: 1 });
  }

  if (M === 'POST' && P === '/api/admin/krd-cl-archive') {
    const b = await body(req);
    const seasonTitle = String(b.seasonTitle || 'KRD Şampiyonlar Ligi').trim();
    const championName = String(b.championName || '').trim();
    const runnerUpName = String(b.runnerUpName || '').trim();
    if (!championName) return send(res, 400, { error: 'Şampiyon kulüp adı gerekli.' });
    const label = '🌟 ' + seasonTitle + ' (KRD Şampiyonlar Ligi Şampiyonu)';
    const note = runnerUpName ? ('Finalist: ' + runnerUpName + ' • UEFA Devler Ligi Formatı') : 'KRD Şampiyonlar Ligi Şampiyonu';
    await tx(async t => {
      await t.run(
        `INSERT INTO ${ARCHIVES}(season, champion, data, archived_at) VALUES($1,$2,$3,$4)`,
        label,
        '🌟 ' + championName,
        JSON.stringify([{ name: championName, badge: 'KRD Şampiyonlar Ligi Şampiyonu', runnerUp: runnerUpName, note }]),
        new Date().toISOString()
      );
    });
    if (typeof pushAudit === 'function') pushAudit('ŞL Şampiyonu Arşivlendi', championName + ' (' + seasonTitle + ') müzeye eklendi.');
    if (typeof notifyClients === 'function') notifyClients();
    return send(res, 200, { ok: 1 });
  }

  if (M === 'POST' && P === '/api/admin/krd-cl') {
    const b = await body(req);
    const cl = b.cl || {};
    await tx(async t => {
      await t.run(`DELETE FROM ${SETTINGS} WHERE k=$1`, 'krd_champions_league');
      await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2)`, 'krd_champions_league', JSON.stringify(cl));
    });
    if (typeof pushAudit === 'function') pushAudit('KRD Şampiyonlar Ligi Güncellendi', (cl.season || 'Devler Ligi') + ' kaydedildi.');
    if (typeof notifyClients === 'function') notifyClients();
    return send(res, 200, { ok: 1, cl });
  }

  if (M === 'POST' && P === '/api/admin/live-matches') {
    const b = await body(req);
    const previousLive = await getSettingJson('live_matches', []);
    const previousById = new Map((Array.isArray(previousLive) ? previousLive : []).map(x => [Number(x.id), x]));
    const list = Array.isArray(b.live) ? b.live.slice(0, 4).map(x => ({
      id: Number(x.id),
      hs: Math.max(0, Number(x.hs) || 0),
      aws: Math.max(0, Number(x.aws) || 0)
    })).filter(x => x.id) : [];
    await tx(async t => {
      await t.run(`DELETE FROM ${SETTINGS} WHERE k='live_matches'`);
      await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('live_matches',$1)`, JSON.stringify(list));
    });
    const changed = list.filter(x => {
      const old = previousById.get(Number(x.id));
      return !old || Number(old.hs) !== Number(x.hs) || Number(old.aws) !== Number(x.aws);
    });
    if (changed.length) {
      const teams = await q(`SELECT id,name FROM ${TEAMS}`);
      const teamNames = Object.fromEntries(teams.map(t => [Number(t.id), t.name]));
      const matchNames = await Promise.all(changed.map(async x => {
        const match = await one(`SELECT home_id,away_id,week FROM ${MATCHES} WHERE id=$1`, x.id);
        if (!match) return `Maç #${x.id}: ${x.hs}-${x.aws}`;
        return `H${match.week} ${teamNames[Number(match.home_id)] || 'Ev'} ${x.hs}-${x.aws} ${teamNames[Number(match.away_id)] || 'Dep'}`;
      }));
      sendPushAll({ title: '🔴 Canlı Maç Güncellemesi — KRD Ligi', body: matchNames.join(' • ').slice(0, 180), category: 'live' });
    }
    if (typeof notifyClients === 'function') notifyClients();
    return send(res, 200, { ok: 1, live: list });
  }

  if (!P.startsWith('/api/admin/'))   throw E(404, 'Bulunamadı');
  if (!isAdmin(req)) throw E(401, 'Yönetici girişi gerekli');
  const seg = P.split('/'), id = +seg[4], kind = seg[3];
  if (M === 'GET' && kind === 'backup') {
    const full = await buildFullBackup();
    const dStr = new Date().toISOString().slice(0, 10);
    return send(res, 200, full, { 'Content-Disposition': `attachment; filename="kardesler-ligi-tam-yedek-${dStr}.json"` });
  }
  if (M === 'GET' && kind === 'health-summary') {
    const t0 = Date.now();
    await one('SELECT 1 AS ok');
    const dbLatencyMs = Date.now() - t0;
    const [tmR, mR, mpR, gR, aR, sR, lbR, psR, exR] = await Promise.all([
      one(`SELECT COUNT(*)::int AS c FROM ${TEAMS}`),
      one(`SELECT COUNT(*)::int AS c FROM ${MATCHES}`),
      one(`SELECT COUNT(*)::int AS c FROM ${MATCHES} WHERE played=1`),
      one(`SELECT COUNT(*)::int AS c FROM ${GOALS}`),
      one(`SELECT COUNT(*)::int AS c FROM ${ARCHIVES}`),
      one(`SELECT COUNT(*)::int AS c FROM ${SETTINGS}`),
      one(`SELECT v FROM ${SETTINGS} WHERE k='krd_last_backup'`),
      one(`SELECT v FROM ${SETTINGS} WHERE k='push_subs'`),
      one(`SELECT v FROM ${SETTINGS} WHERE k='krd_extras_v2'`)
    ]);
    let pushSubs = 0;
    try { const arr = psR && psR.v ? JSON.parse(psR.v) : []; if (Array.isArray(arr)) pushSubs = arr.length; } catch {}
    let restrictionsActive = 0;
    try {
      const ex = exR && exR.v ? JSON.parse(exR.v) : {};
      const now = Date.now();
      restrictionsActive = (Array.isArray(ex.restrictions) ? ex.restrictions : []).filter(item => {
        if (!item) return false;
        if (item.until) { const exp = new Date(item.until + 'T23:59:59').getTime(); if (Number.isFinite(exp) && exp < now) return false; }
        return true;
      }).length;
    } catch {}
    return send(res, 200, {
      ok: 1,
      dbLatencyMs,
      lastBackupAt: (lbR && lbR.v) ? String(lbR.v) : null,
      counts: {
        teams: Number((tmR && tmR.c) || 0),
        matches: Number((mR && mR.c) || 0),
        playedMatches: Number((mpR && mpR.c) || 0),
        goals: Number((gR && gR.c) || 0),
        archives: Number((aR && aR.c) || 0),
        settingsKeys: Number((sR && sR.c) || 0),
        pushSubs,
        restrictionsActive
      }
    });
  }
  if (M === 'GET' && kind === 'season-summary') {
    const data = await league();
    const st = data.settings || {};
    const wp = Number(st.win ?? 3), dp = Number(st.draw ?? 1), lp = Number(st.loss ?? 0);
    const teams = Array.isArray(data.teams) ? data.teams : [];
    const matches = Array.isArray(data.matches) ? data.matches : [];
    const goals = Array.isArray(data.goals) ? data.goals : [];
    const byId = {};
    for (const tm of teams) byId[String(tm.id)] = { id: tm.id, name: tm.name, o: 0, g: 0, b: 0, m: 0, ag: 0, yg: 0, pen: 0, pts: 0 };
    for (const m of matches) {
      if (!m.played) continue;
      const h = byId[String(m.home_id)], a = byId[String(m.away_id)];
      if (!h || !a) continue;
      const hs = Number(m.hs || 0), aws = Number(m.aws || 0);
      h.o++; a.o++; h.ag += hs; h.yg += aws; a.ag += aws; a.yg += hs;
      if (hs > aws) { h.g++; a.m++; h.pts += wp; a.pts += lp; }
      else if (hs < aws) { a.g++; h.m++; a.pts += wp; h.pts += lp; }
      else { h.b++; a.b++; h.pts += dp; a.pts += dp; }
    }
    const penR = await one(`SELECT v FROM ${SETTINGS} WHERE k='penalties'`);
    try {
      const pens = penR && penR.v ? JSON.parse(penR.v) : [];
      if (Array.isArray(pens)) for (const p of pens) { const row = byId[String(p.team_id)]; if (row) { const pv = Number(p.points || 0); row.pen += pv; row.pts += pv; } }
    } catch {}
    const table = Object.values(byId).sort((x, y) => (y.pts - x.pts) || ((y.ag - y.yg) - (x.ag - x.yg)) || (y.ag - x.ag));
    const pMap = {};
    for (const g of goals) {
      const pk = `${String(g.player || '').trim()}|${String(g.team_id)}`;
      if (!pMap[pk]) pMap[pk] = { player: String(g.player || '').trim(), team: (byId[String(g.team_id)] || {}).name || '', goals: 0, assists: 0 };
      pMap[pk].goals += Number(g.goals || 0);
      pMap[pk].assists += Number(g.assists || 0);
    }
    const topScorers = Object.values(pMap).filter(x => x.goals > 0).sort((a, b) => b.goals - a.goals || b.assists - a.assists).slice(0, 15);
    const topAssists = Object.values(pMap).filter(x => x.assists > 0).sort((a, b) => b.assists - a.assists || b.goals - a.goals).slice(0, 15);
    if (u.searchParams.get('format') === 'csv') {
      const esc = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
      const lines = ['\uFEFFSıra,Takım,O,G,B,M,AG,YG,AV,Ceza,Puan'];
      table.forEach((r, i) => lines.push([i + 1, esc(r.name), r.o, r.g, r.b, r.m, r.ag, r.yg, r.ag - r.yg, r.pen, r.pts].join(',')));
      lines.push('', 'Gol Krallığı', 'Oyuncu,Takım,Gol,Asist');
      topScorers.forEach(p => lines.push([esc(p.player), esc(p.team), p.goals, p.assists].join(',')));
      lines.push('', 'Asist Krallığı', 'Oyuncu,Takım,Asist,Gol');
      topAssists.forEach(p => lines.push([esc(p.player), esc(p.team), p.assists, p.goals].join(',')));
      const dStr = new Date().toISOString().slice(0, 10);
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="krd-ligi-sezon-ozet-${dStr}.csv"`, 'Cache-Control': 'no-cache' });
      return res.end(lines.join('\r\n'));
    }
    return send(res, 200, { ok: 1, season: st.season || '', champion: table[0] ? table[0].name : null, table, topScorers, topAssists });
  }
  const b = M === 'DELETE' ? {} : await body(req);
  if (M === 'POST' && kind === 'restore') { await restoreBackup(b); return send(res, 200, { ok: 1 }); }
  if (kind === 'password') {
    const sess = await getAdminSessionInfo(req);
    if (!sess || !sess.isPrimary) throw E(403, 'Sadece ana kurucu şifresini buradan değiştirebilir');
    const a = await one(`SELECT * FROM ${ADMIN} WHERE id=1`); if (!eq(hashPw(String(b.current || ''), a.salt), a.hash)) throw E(403, 'Mevcut şifre yanlış'); if (!pwOk(b.next)) throw E(400, 'Yeni şifre en az 8 karakter olmalı');
    const salt = krdCrypto.randomBytes(16).toString('hex'); await run(`UPDATE ${ADMIN} SET salt=$1,hash=$2 WHERE id=1`, salt, hashPw(b.next, salt)); return send(res, 200, { ok: 1 });
  }
  if (kind === 'teams') {
    try {
      if (M === 'POST') {
        const td = teamData(b);
        const r = await run(`INSERT INTO ${TEAMS}(name,short,color) VALUES($1,$2,$3) RETURNING id`, ...td);
        sendPushAll({ title: '🛡️ Yeni Takım Katıldı — KRD Ligi', body: `${td[0]} lige eklendi!`, url: '/' });
        return send(res, 200, { id: Number(r.rows[0].id) });
      }
      if (M === 'PUT' || M === 'DELETE') if (!okId(id)) throw E(404, 'Takım yok');
      if (M === 'PUT') {
        if (!(await one(`SELECT 1 x FROM ${TEAMS} WHERE id=$1`, id))) throw E(404, 'Takım yok');
        const td = teamData(b);
        await run(`UPDATE ${TEAMS} SET name=$1,short=$2,color=$3 WHERE id=$4`, ...td, id);
        sendPushAll({ title: '✏️ Takım Güncellendi — KRD Ligi', body: `${td[0]} takım bilgileri güncellendi.`, url: '/' });
        return send(res, 200, { ok: 1 });
      }
      if (M === 'DELETE') {
        const oldT = await one(`SELECT name FROM ${TEAMS} WHERE id=$1`, id);
        await run(`DELETE FROM ${TEAMS} WHERE id=$1`, id);
        sendPushAll({ title: '🗑️ Takım Çıkarıldı — KRD Ligi', body: `${oldT ? oldT.name : 'Bir takım'} ligden çıkarıldı.`, url: '/' });
        return send(res, 200, { ok: 1 });
      }
    } catch (e) { if (e.code === '23505') throw E(409, 'Bu isimde takım var'); throw e; }
  }
  if (kind === 'matches') {
    if (M === 'POST') {
      const prevTbl = await standings();
      const prevLeaderId = prevTbl.length ? prevTbl[0].id : null;
      const m = await matchData(b);
      const r = await run(`INSERT INTO ${MATCHES}(week,home_id,away_id,hs,aws,played,updated,note) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`, m.week, m.home_id, m.away_id, m.hs, m.aws, m.played, new Date().toISOString(), m.note);
      if (m.played) {
        const autoCfg = await getAutoPushCfg();
        const ht = await one(`SELECT name, color FROM ${TEAMS} WHERE id=$1`, m.home_id);
        const at = await one(`SELECT name, color FROM ${TEAMS} WHERE id=$1`, m.away_id);
        const winColor = m.hs > m.aws ? (ht && ht.color) : (m.aws > m.hs ? (at && at.color) : '#f5c451');
        if (autoCfg.matchResult && !(autoCfg.quietHours && isIstanbulQuietHour())) {
          await sendPushAll({ title: '⚽ Maç Sonucu — KRD Ligi', body: `${ht ? ht.name : 'Ev'} ${m.hs} - ${m.aws} ${at ? at.name : 'Dep'}`, url: '/#fikstur', category: 'live', color: winColor || '#f5c451' });
        }
        if (typeof sendAdminAuditEmail === 'function') sendAdminAuditEmail('Yönetici', `⚽ Maç Sonucu: ${ht ? ht.name : 'Ev'} ${m.hs} - ${m.aws} ${at ? at.name : 'Dep'}`, '').catch(() => {});
        await checkMatchDrama(prevLeaderId, m, prevTbl);
      } else {
        const ht = await one(`SELECT name FROM ${TEAMS} WHERE id=$1`, m.home_id);
        const at = await one(`SELECT name FROM ${TEAMS} WHERE id=$1`, m.away_id);
        await sendPushAll({ title: '📅 Yeni Maç Eklendi — KRD Ligi', body: `H${m.week}: ${ht ? ht.name : 'Ev'} vs ${at ? at.name : 'Dep'}`, category: 'fixtures' });
      }
      return send(res, 200, { id: Number(r.rows[0].id) });
    }
    if (!okId(id)) throw E(404, 'Maç yok');
    const old = await one(`SELECT * FROM ${MATCHES} WHERE id=$1`, id); if (!old) throw E(404, 'Maç yok');
    if (M === 'PUT') {
      const prevTbl = await standings();
      const prevLeaderId = prevTbl.length ? prevTbl[0].id : null;
      const m = await matchData(b, old);
      await run(`UPDATE ${MATCHES} SET week=$1,home_id=$2,away_id=$3,hs=$4,aws=$5,played=$6,updated=$7,note=$8 WHERE id=$9`, m.week, m.home_id, m.away_id, m.hs, m.aws, m.played, new Date().toISOString(), m.note, id);
      const ht = await one(`SELECT name, color FROM ${TEAMS} WHERE id=$1`, m.home_id);
      const at = await one(`SELECT name, color FROM ${TEAMS} WHERE id=$1`, m.away_id);
      const mLabel = `${ht ? ht.name : 'Ev'} ${m.hs} - ${m.aws} ${at ? at.name : 'Dep'}`;
      const skipPush = Boolean(b.silent || b.noPush);
      if (!skipPush && m.played && (!old.played || old.hs !== m.hs || old.aws !== m.aws || String(old.note || '') !== String(m.note || ''))) {
        const autoCfg = await getAutoPushCfg();
        if (autoCfg.matchResult && !(autoCfg.quietHours && isIstanbulQuietHour())) {
          let extra = m.note ? ` • ${String(m.note).slice(0, 80)}` : '';
          if (b.includeLeader) {
            const newTbl = await standings().catch(() => []);
            if (newTbl && newTbl.length) extra += ` • Lider: ${newTbl[0].name} (${newTbl[0].pts}P)`;
          }
          const winColor = m.hs > m.aws ? (ht && ht.color) : (m.aws > m.hs ? (at && at.color) : '#f5c451');
          const pushPayload = { title: '⚽ Maç Sonucu — KRD Ligi', body: `${mLabel}${extra}`, url: '/#fikstur', category: 'live', color: winColor || '#f5c451' };
          const pushImg = b.pushImage && /^https?:\/\//i.test(String(b.pushImage).trim()) ? String(b.pushImage).trim() : '';
          if (pushImg) pushPayload.image = pushImg;
          await sendPushAll(pushPayload);
        }
        await checkMatchDrama(prevLeaderId, m, prevTbl);
      } else if (!skipPush && !m.played && old.played) {
        await sendPushAll({ title: '↩️ Maç Durumu Güncellendi — KRD Ligi', body: `H${m.week}: ${ht ? ht.name : 'Ev'} vs ${at ? at.name : 'Dep'} tekrar oynanacak olarak işaretlendi.`, category: 'fixtures' });
      } else if (!skipPush && !m.played && (Number(old.week) !== Number(m.week) || Number(old.home_id) !== Number(m.home_id) || Number(old.away_id) !== Number(m.away_id))) {
        await sendPushAll({ title: '📅 Fikstür Güncellendi — KRD Ligi', body: `H${m.week}: ${ht ? ht.name : 'Ev'} vs ${at ? at.name : 'Dep'}`, category: 'fixtures' });
      }
      return send(res, 200, { ok: 1 });
    }
    if (M === 'DELETE') {
      const ht = await one(`SELECT name FROM ${TEAMS} WHERE id=$1`, old.home_id);
      const at = await one(`SELECT name FROM ${TEAMS} WHERE id=$1`, old.away_id);
      await run(`DELETE FROM ${MATCHES} WHERE id=$1`, id);
      await sendPushAll({ title: '🗑️ Maç Kaldırıldı — KRD Ligi', body: `H${old.week}: ${ht ? ht.name : 'Ev'} vs ${at ? at.name : 'Dep'}`, category: 'fixtures' });
      return send(res, 200, { ok: 1 });
    }
  }
  if (kind === 'goals') {
    if (M === 'POST') {
      const mid = int(b.match_id, 1, MAXID, 'Maç'), tid = int(b.team_id, 1, MAXID, 'Takım');
      const player = clean(b.player).slice(0, 40); if (!player) throw E(400, 'Oyuncu adı gerekli');
      const goals = int(b.goals ?? 1, 0, 50, 'Gol'), assists = int(b.assists ?? 0, 0, 50, 'Asist');
      if (goals + assists < 1) throw E(400, 'En az 1 gol veya asist girilmeli');
      const m = await one(`SELECT * FROM ${MATCHES} WHERE id=$1`, mid); if (!m) throw E(404, 'Maç bulunamadı');
      if (tid !== m.home_id && tid !== m.away_id) throw E(400, 'Takım bu maçta oynamıyor');
      const r = await run(`INSERT INTO ${GOALS}(match_id,team_id,player,goals,assists) VALUES($1,$2,$3,$4,$5) RETURNING id`, mid, tid, player, goals, assists);
      const team = await one(`SELECT name FROM ${TEAMS} WHERE id=$1`, tid);
      const goalNote = [goals ? `${goals} gol` : '', assists ? `${assists} asist` : ''].filter(Boolean).join(' • ');
      await sendPushAll({ title: '⚽ Gol / Asist — KRD Ligi', body: `${player} (${team ? team.name : 'Takım'}) • ${goalNote}`, category: 'goals' });
      return send(res, 200, { id: Number(r.rows[0].id) });
    }
    if (M === 'DELETE') { if (!okId(id)) throw E(404, 'Kayıt yok'); await run(`DELETE FROM ${GOALS} WHERE id=$1`, id); return send(res, 200, { ok: 1 }); }
  }
  if (kind === 'archives' && M === 'DELETE') {
    if (!okId(id)) throw E(404, 'Arşiv yok');
    await run(`DELETE FROM ${ARCHIVES} WHERE id=$1`, id);
    return send(res, 200, { ok: 1 });
  }
  if (kind === 'fixture' && M === 'POST') {
    const wCnt = await fixture(!!b.double);
    if (typeof notifyClients === 'function') notifyClients();
    await sendPushAll({ title: '📅 Yeni Fikstür Yayında! — KRD Ligi', body: wCnt + ' haftalık yeni fikstür oluşturuldu. Maçlarını kontrol et!', category: 'fixtures' });
    return send(res, 200, { weeks: wCnt });
  }
  if (M === 'POST' && P === '/api/admin/archive-champion') {
    const curS = clean(b.season || (await settings()).season || '2026');
    const tbl = await standings();
    const champName = clean(b.champion || (tbl[0] && tbl[0].name) || '');
    if (!champName) throw E(400, 'Şampiyon adı gerekli');
    const archiveData = await buildSeasonArchiveData(tbl);
    const inserted = await run(`INSERT INTO ${ARCHIVES}(season,champion,data,archived_at) VALUES($1,$2,$3,$4) RETURNING id,season,champion,archived_at`, curS, champName, archiveData, new Date().toISOString());
    const row = inserted.rows[0];
    if (typeof pushAudit === 'function') pushAudit('Şampiyon Müzeye Kaydedildi', curS + ' • ' + champName);
    if (typeof notifyClients === 'function') notifyClients();
    return send(res, 200, { ok: true, archived: { id: Number(row.id), season: row.season, champion: row.champion, archived_at: row.archived_at } });
  }
  if (kind === 'season' && M === 'POST') {
    const n = clean(b.name); if (!n) throw E(400, 'Sezon adı gerekli');
    const curS = (await settings()).season || '2026';
    const tbl = await standings();
    const hasPlayed = await one(`SELECT 1 x FROM ${MATCHES} WHERE played=1`);
    const archiveData = !b.skipArchive && hasPlayed && tbl.length ? await buildSeasonArchiveData(tbl) : null;
    let archived = null;
    await tx(async t => {
      if (!b.skipArchive && hasPlayed && tbl.length) {
        const inserted = await t.run(`INSERT INTO ${ARCHIVES}(season,champion,data,archived_at) VALUES($1,$2,$3,$4) RETURNING id,season,champion,archived_at`, curS, tbl[0].name, archiveData, new Date().toISOString());
        const row = inserted.rows[0];
        archived = { id: Number(row.id), season: row.season, champion: row.champion, archived_at: row.archived_at };
      }
      await t.run(`DELETE FROM ${GOALS}`);
      await t.run(`DELETE FROM ${MATCHES}`);
      await t.run(`DELETE FROM ${SETTINGS} WHERE k='penalties'`);
      await t.run(`SAVEPOINT sp_pen`);
      try { await t.run(`UPDATE ${TEAMS} SET penalty=0`); } catch { await t.run(`ROLLBACK TO SAVEPOINT sp_pen`); }
      await t.run(`DELETE FROM ${SETTINGS} WHERE k='krd_predictions'`);
      await t.run(`UPDATE ${SETTINGS} SET v=$1 WHERE k='season'`, n);
      await t.run(`UPDATE ${SETTINGS} SET v='1' WHERE k='week'`);
    });
    if (typeof notifyClients === 'function') notifyClients();
    sendPushAll({ title: '🏆 Yeni Sezon Başladı! — KRD Ligi', body: n + ' heyecanı resmen başladı! Tüm takımlara başarılar.', category: 'fixtures' });
    return send(res, 200, { ok: true, archived });
  }
  if (kind === 'settings' && M === 'PUT') {
    if (b.live_draw_state !== undefined) {
      const val = typeof b.live_draw_state === 'string' ? b.live_draw_state : JSON.stringify(b.live_draw_state);
      await tx(async t => {
        await t.run(`DELETE FROM ${SETTINGS} WHERE k='live_draw_state'`);
        await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('live_draw_state',$1)`, val);
      });
      if (typeof notifyClients === 'function') notifyClients();
      return send(res, 200, { ok: 1 });
    }
    if (b.postponed !== undefined) {
      let arr = [];
      try { arr = JSON.parse(String(b.postponed)); } catch { throw E(400, 'Erteleme verisi geçersiz'); }
      if (!Array.isArray(arr)) throw E(400, 'Erteleme verisi geçersiz');
      await tx(async t => {
        await t.run(`DELETE FROM ${SETTINGS} WHERE k='postponed'`);
        await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('postponed',$1)`, JSON.stringify(arr));
      });
      if (typeof notifyClients === 'function') notifyClients();
      return send(res, 200, { ok: 1 });
    }
    if (b.penalties !== undefined) {
      let arr = [];
      try { arr = JSON.parse(String(b.penalties)); } catch { throw E(400, 'Ceza verisi geçersiz'); }
      if (!Array.isArray(arr)) throw E(400, 'Ceza verisi geçersiz');
      await tx(async t => {
        await t.run(`DELETE FROM ${SETTINGS} WHERE k='penalties'`);
        await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('penalties',$1)`, JSON.stringify(arr));
      });
      if (typeof notifyClients === 'function') notifyClients();
      if (arr.length) {
        const lastP = arr[arr.length - 1];
        let pTeamName = lastP && lastP.team ? String(lastP.team) : ''; if (!pTeamName && lastP && lastP.team_id != null) { const tmRow = await one(`SELECT name FROM ${TEAMS} WHERE id=$1`, Number(lastP.team_id)); if (tmRow && tmRow.name) pTeamName = String(tmRow.name); } if (lastP) sendPushAll({ title: '⚖️ Disiplin Kurulu Kararı — KRD Ligi', body: (pTeamName || 'Takım') + ': ' + (Number(lastP.pts) > 0 ? '+' : '') + (lastP.pts || 0) + ' Puan (' + (lastP.reason || 'Kural İhlali') + ')' });
      }
      return send(res, 200, { ok: 1 });
    }
    if (b.announce !== undefined) {
      const txt = clean(String(b.announce || '')).slice(0, 500);
      await tx(async t => {
        await t.run(`DELETE FROM ${SETTINGS} WHERE k='announce'`);
        await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('announce',$1)`, txt);
      });
      if (typeof notifyClients === 'function') notifyClients();
      return send(res, 200, { ok: 1 });
    }
    const cur = await settings();
    const v = {
      name: clean(b.name !== undefined ? b.name : cur.name).slice(0, 40),
      season: clean(b.season !== undefined ? b.season : cur.season).slice(0, 20),
      win: int(b.win !== undefined && b.win !== '' ? b.win : cur.win, 0, 10, 'Puan'),
      draw: int(b.draw !== undefined && b.draw !== '' ? b.draw : cur.draw, 0, 10, 'Puan'),
      loss: int(b.loss !== undefined && b.loss !== '' ? b.loss : cur.loss, 0, 10, 'Puan'),
      week: int(b.week !== undefined && b.week !== '' ? b.week : cur.week, 1, 200, 'Hafta')
    };
    if (!v.name || !v.season) throw E(400, 'Lig ve sezon adı gerekli');
    await tx(async t => { for (const [k, x] of Object.entries(v)) await t.run(`UPDATE ${SETTINGS} SET v=$1 WHERE k=$2`, String(x), k); });
    if (typeof notifyClients === 'function') notifyClients();
    return send(res, 200, { ok: 1 });
  }
    throw E(404, 'Bulunamadı');
}

const PUB = path.join(__dirname, 'public');

let VAPID_PUBLIC = '';
async function initPush() { if (!webpush) return;
  let pub = await one(`SELECT v FROM ${SECRETS} WHERE k='vapid_pub'`);
  let priv = await one(`SELECT v FROM ${SECRETS} WHERE k='vapid_priv'`);
  if (!pub || !priv) {
    const keys = webpush.generateVAPIDKeys();
    await run(`INSERT INTO ${SECRETS}(k,v) VALUES('vapid_pub',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, keys.publicKey);
    await run(`INSERT INTO ${SECRETS}(k,v) VALUES('vapid_priv',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, keys.privateKey);
    pub = { v: keys.publicKey };
    priv = { v: keys.privateKey };
  }
  VAPID_PUBLIC = pub.v;
  webpush.setVapidDetails('mailto:admin@kardeslerligi.com', pub.v, priv.v);
}

let _fcmTokenCache = { token: '', exp: 0 };
function getFcmServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT || '';
  if (!raw) return null;
  try {
    const txt = raw.trim().startsWith('{') ? raw.trim() : Buffer.from(raw.trim(), 'base64').toString('utf8');
    const sa = JSON.parse(txt);
    if (sa && sa.project_id && sa.client_email && sa.private_key) return sa;
  } catch (e) {
    console.error('FIREBASE_SERVICE_ACCOUNT okunamadi:', e && e.message);
  }
  return null;
}

async function getFcmAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  if (_fcmTokenCache.token && _fcmTokenCache.exp > now + 60) return _fcmTokenCache.token;
  const b64u = obj => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const header = b64u({ alg: 'RS256', typ: 'JWT' });
  const claim = b64u({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600
  });
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${claim}`);
  const sig = signer.sign(String(sa.private_key).replace(/\\n/g, '\n'), 'base64url');
  const jwt = `${header}.${claim}.${sig}`;
  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${encodeURIComponent(jwt)}`
  });
  const data = await resp.json();
  if (!resp.ok || !data.access_token) throw new Error('FCM OAuth token hatasi: ' + (data.error_description || data.error || resp.status));
  _fcmTokenCache = { token: data.access_token, exp: now + Number(data.expires_in || 3600) };
  return data.access_token;
}

async function sendFcmAll(payload) {
  const sa = getFcmServiceAccount();
  if (!sa) return { ok: 0, expired: 0, failed: 0, total: 0, skipped: 'not_configured' };
  const row = await one(`SELECT v FROM ${SETTINGS} WHERE k='fcm_tokens'`);
  let list = [];
  try { list = JSON.parse((row && row.v) || '[]'); } catch { list = []; }
  const filterTeamId = (payload && Number(payload.teamId) > 0) ? Number(payload.teamId) : null;
  if (Array.isArray(list) && filterTeamId) list = list.filter(x => x && Number(x.teamId) === filterTeamId);
  if (!Array.isArray(list) || !list.length) return { ok: 0, expired: 0, failed: 0, total: 0 };
  const accessToken = await getFcmAccessToken(sa);
  const url = `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`;
  const title = String((payload && payload.title) || 'KRD Ligi').slice(0, 100);
  const body = String((payload && payload.body) || 'Ligde yeni bir gelişme var!').slice(0, 240);
  const targetUrl = String((payload && payload.url) || '/').slice(0, 180);
  const imageUrl = (payload && payload.image && /^https:\/\//i.test(String(payload.image).trim())) ? String(payload.image).trim().slice(0, 300) : '';
  const notifColor = (payload && payload.color && /^#[0-9a-f]{6}$/i.test(String(payload.color).trim()))
    ? String(payload.color).trim().toUpperCase()
    : '#F5C451';
  let ok = 0, expired = 0, failed = 0;
  const dead = new Set();
  await Promise.all(list.map(async entry => {
    const tk = entry && entry.token;
    if (!tk) return;
    try {
      const notifObj = imageUrl ? { title, body, image: imageUrl } : { title, body };
      const androidNotif = imageUrl
        ? { channel_id: 'krd_ligi_alerts', sound: 'default', color: notifColor, image: imageUrl }
        : { channel_id: 'krd_ligi_alerts', sound: 'default', color: notifColor };
      const r = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: {
            token: tk,
            notification: notifObj,
            data: { url: targetUrl },
            android: {
              priority: 'HIGH',
              notification: androidNotif
            }
          }
        })
      });
      if (r.ok) { ok++; return; }
      const errTxt = await r.text().catch(() => '');
      if (r.status === 404 || /UNREGISTERED|NOT_FOUND/i.test(errTxt)) {
        expired++;
        dead.add(tk);
        return;
      }
      failed++;
      console.error('FCM gonderilemedi:', r.status, errTxt.slice(0, 160));
    } catch (e) {
      failed++;
      console.error('FCM istek hatasi:', e && e.message);
    }
  }));
  console.log('FCM sonuc:', { total: list.length, ok, expired, failed });
  if (dead.size > 0) {
    await tx(async t => {
      await t.run('SELECT pg_advisory_xact_lock(724121)');
      const freshRow = await t.one(`SELECT v FROM ${SETTINGS} WHERE k='fcm_tokens'`);
      let fresh = [];
      try { fresh = JSON.parse((freshRow && freshRow.v) || '[]'); } catch { fresh = []; }
      if (!Array.isArray(fresh)) fresh = [];
      const pruned = fresh.filter(x => x && x.token && !dead.has(x.token));
      if (pruned.length !== fresh.length) {
        await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('fcm_tokens',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify(pruned));
      }
    });
  }
  return { ok, expired, failed, total: list.length };
}

async function sendPushAll(payload) {
  const target = String((payload && payload.target) || 'all');
  const sendFcm = target === 'all' || target === 'fcm';
  const sendWeb = target === 'all' || target === 'web';
  const category = String((payload && payload.category) || '');
  let fcmRes = { ok: 0, expired: 0, failed: 0, total: 0 };
  if (sendFcm) {
    try { fcmRes = await sendFcmAll(payload); } catch (fe) { console.error('FCM toplu gonderim hatasi:', fe && fe.message); }
  }
  let webRes = { ok: 0, failed: 0, expired: 0, total: 0 };
  if (sendWeb) {
    try {
      if (!webpush) {
        console.error('Push atlandi: web-push paketi yuklenmedi');
      } else {
        if (!VAPID_PUBLIC) { await initPush().catch(e => console.error('initPush hatasi:', e && e.message)); }
        if (VAPID_PUBLIC) {
          const row = await one(`SELECT v FROM ${SETTINGS} WHERE k='push_subs'`);
          let subs = [];
          try { subs = JSON.parse((row && row.v) || '[]'); } catch { subs = []; }
          const filterTeamId = (payload && Number(payload.teamId) > 0) ? Number(payload.teamId) : null;
          if (Array.isArray(subs) && filterTeamId) subs = subs.filter(x => x && Number(x.teamId) === filterTeamId);
          if (Array.isArray(subs) && subs.length) {
            const msg = JSON.stringify({ title: 'KRD Ligi', url: '/', ...payload });
            const expiredEndpoints = new Set();
            let okCount = 0, expiredCount = 0, realFailCount = 0;
            await Promise.all(subs.map(async entry => {
              const sub = pushSubscriptionOf(entry);
              if (!sub || !sub.endpoint) return;
              const prefs = normalizePushPreferences(entry && entry.subscription ? entry.preferences : null);
              if (category && Object.prototype.hasOwnProperty.call(PUSH_PREF_DEFAULTS, category) && prefs[category] === false) {
                return;
              }
              try {
                await webpush.sendNotification(sub, msg, { TTL: 86400, headers: { Urgency: 'high' } });
                okCount++;
              } catch (err) {
                console.error('Push gonderilemedi:', err && err.statusCode, err && err.body ? String(err.body).slice(0, 120) : (err && err.message));
                if (err && (err.statusCode === 404 || err.statusCode === 410)) {
                  expiredCount++;
                  expiredEndpoints.add(sub.endpoint);
                  return;
                }
                realFailCount++;
              }
            }));
            webRes = { ok: okCount, failed: realFailCount, expired: expiredCount, total: subs.length };
            console.log('Push sonuc:', webRes);
            if (realFailCount > 0) sendSiteErrorEmail('Bildirim (Push)', `${realFailCount}/${subs.length} cihazda beklenmeyen bildirim hatası (${expiredCount} eski abonelik temizlendi)`, 'sendPushAll').catch(() => {});
            if (expiredEndpoints.size > 0) {
              await tx(async t => {
                await t.run('SELECT pg_advisory_xact_lock(724120)');
                const freshRow = await t.one(`SELECT v FROM ${SETTINGS} WHERE k='push_subs'`);
                let freshSubs = [];
                try { freshSubs = JSON.parse((freshRow && freshRow.v) || '[]'); } catch { freshSubs = []; }
                if (!Array.isArray(freshSubs)) freshSubs = [];
                const pruned = freshSubs.filter(entry => {
                  const s = pushSubscriptionOf(entry);
                  return s && s.endpoint && !expiredEndpoints.has(s.endpoint);
                });
                if (pruned.length !== freshSubs.length) {
                  await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('push_subs',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify(pruned));
                }
              });
            }
          }
        }
      }
    } catch (e) {
      console.error('Push gonderim hatasi:', e.message);
      sendSiteErrorEmail('Bildirim (Push)', e.message, 'sendPushAll').catch(() => {});
    }
  }
  const combinedOk = Number(fcmRes.ok || 0) + Number(webRes.ok || 0);
  const combinedTotal = Number(fcmRes.total || 0) + Number(webRes.total || 0);
  const combinedExpired = Number(fcmRes.expired || 0) + Number(webRes.expired || 0);
  const combinedFailed = Number(fcmRes.failed || 0) + Number(webRes.failed || 0);
  try {
    const hRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='krd_push_history'`);
    let hist = [];
    try { hist = JSON.parse((hRow && hRow.v) || '[]'); } catch { hist = []; }
    if (!Array.isArray(hist)) hist = [];
    hist.unshift({
      id: Date.now(),
      title: String((payload && payload.title) || 'KRD Ligi').slice(0, 80),
      body: String((payload && payload.body) || '').slice(0, 220),
      url: String((payload && payload.url) || '/').slice(0, 120),
      category: category || 'general',
      color: (payload && /^#[0-9a-f]{6}$/i.test(String(payload.color || ''))) ? String(payload.color) : '#f5c451',
      target,
      ts: new Date().toISOString(),
      sent: combinedOk,
      fcmSent: Number(fcmRes.ok || 0),
      webSent: Number(webRes.ok || 0),
      total: combinedTotal,
      expired: combinedExpired
    });
    if (hist.length > 40) hist.length = 40;
    await run(`INSERT INTO ${SETTINGS}(k,v) VALUES('krd_push_history',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify(hist));
  } catch (hErr) {
    console.error('Push gecmis kayit hatasi:', hErr && hErr.message);
  }
  return { ok: combinedOk, failed: combinedFailed, expired: combinedExpired, total: combinedTotal, fcm: fcmRes, web: webRes };
}

const DEFAULT_AUTO_PUSH_CFG = {
  matchResult: true,
  rankChange: true,
  top3Change: true,
  historicDiff: true,
  quietHours: false,
  soundDefault: true
};

async function getAutoPushCfg() {
  try {
    const row = await one(`SELECT v FROM ${SETTINGS} WHERE k='krd_auto_push_cfg'`);
    const raw = row && row.v ? JSON.parse(row.v) : {};
    return {
      matchResult: raw.matchResult !== false,
      rankChange: raw.rankChange !== false,
      top3Change: raw.top3Change !== false,
      historicDiff: raw.historicDiff !== false,
      quietHours: Boolean(raw.quietHours),
      soundDefault: raw.soundDefault !== false
    };
  } catch {
    return { ...DEFAULT_AUTO_PUSH_CFG };
  }
}

function isIstanbulQuietHour() {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    const h = Number((parts.find(p => p.type === 'hour') || {}).value || 0);
    const m = Number((parts.find(p => p.type === 'minute') || {}).value || 0);
    const mins = h * 60 + m;
    return mins >= (23 * 60 + 30) || mins < (8 * 60 + 30);
  } catch {
    return false;
  }
}

async function checkMatchDrama(prevLeaderId, m, prevTblOpt) {
  try {
    if (!m || !m.played) return;
    const cfg = await getAutoPushCfg();
    if (cfg.quietHours && isIstanbulQuietHour()) return;
    const tbl = await standings();
    const teams = await q(`SELECT id, name, color FROM ${TEAMS}`);
    const tMap = Object.fromEntries(teams.map(t => [t.id, t.name]));
    const tColor = Object.fromEntries(teams.map(t => [t.id, t.color || '#f5c451']));
    const ht = tMap[m.home_id] || 'Ev Sahibi';
    const at = tMap[m.away_id] || 'Deplasman';
    const diff = Math.abs(m.hs - m.aws);

    let alertText = '';
    let alertTag = 'SON DAKİKA';

    if (cfg.rankChange && tbl.length && prevLeaderId && tbl[0].id !== prevLeaderId) {
      alertTag = 'LİDER DEĞİŞTİ';
      alertText = `👑 LİDER DEĞİŞTİ! ${tbl[0].name} (${tbl[0].pts} P) zirveyi ele geçirdi!`;
      await sendPushAll({
        title: '👑 LİDER DEĞİŞTİ! — KRD Ligi',
        body: alertText,
        url: '/#puan',
        category: 'standings',
        color: tColor[tbl[0].id] || '#f5c451'
      });
    } else if (cfg.top3Change && Array.isArray(prevTblOpt) && prevTblOpt.length >= 3 && tbl.length >= 3) {
      const prevTop3 = new Set(prevTblOpt.slice(0, 3).map(x => Number(x.id)));
      const newcomer = tbl.slice(0, 3).find(x => !prevTop3.has(Number(x.id)));
      if (newcomer) {
        const newRank = tbl.findIndex(x => Number(x.id) === Number(newcomer.id)) + 1;
        await sendPushAll({
          title: '🥉 PODYUM DEĞİŞTİ! — KRD Ligi',
          body: `${newcomer.name} ilk 3'e yükseldi! (#${newRank} • ${newcomer.pts} P)`,
          url: '/#puan',
          category: 'standings',
          color: tColor[newcomer.id] || '#22e08a'
        });
      }
    }

    if (!alertText && cfg.historicDiff && diff >= 5) {
      const winner = m.hs > m.aws ? ht : at;
      const winId = m.hs > m.aws ? m.home_id : m.away_id;
      alertTag = 'TARİHİ FARK';
      alertText = `💥 TARİHİ FARK! ${winner}, rakibini ${m.hs}-${m.aws} mağlup etti!`;
      await sendPushAll({
        title: '💥 TARİHİ FARK! — KRD Ligi',
        body: alertText,
        url: '/#fikstur',
        category: 'live',
        color: tColor[winId] || '#f5c451'
      });
    }

    if (alertText) {
      await tx(async t => {
        await t.run(`DELETE FROM ${SETTINGS} WHERE k='custom_news'`);
        await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('custom_news',$1)`, JSON.stringify({ tag: alertTag, text: alertText, updated: new Date().toISOString() }));
      });
    }
  } catch (e) {
    console.error('Drama kontrol hatasi:', e.message);
  }
}

const chatOnline = new Map();
function getActiveChatUsers() {
  const now = Date.now();
  const names = [];
  for (const [cid, info] of chatOnline.entries()) {
    if (now - info.lastSeen > 35000) {
      chatOnline.delete(cid);
    } else if (info.name) {
      names.push(info.name);
    }
  }
  return [...new Set(names)];
}

async function getSettingJson(key, fallback) {
  const row = await one(`SELECT v FROM ${SETTINGS} WHERE k=$1`, key);
  if (!row || !row.v) return fallback;
  try { return JSON.parse(row.v); } catch { return fallback; }
}
const PUSH_PREF_DEFAULTS = Object.freeze({ live: true, goals: true, fixtures: true });
function normalizePushPreferences(value) {
  const source = value && typeof value === 'object' ? value : {};
  return Object.fromEntries(Object.keys(PUSH_PREF_DEFAULTS).map(key => [key,
    source[key] === undefined ? PUSH_PREF_DEFAULTS[key] : !!source[key]
  ]));
}
function pushSubscriptionOf(entry) {
  return entry && entry.subscription && entry.subscription.endpoint ? entry.subscription : entry;
}
async function buildSeasonArchiveData(standingsRows) {
  const [teams, matches, goals] = await Promise.all([
    q(`SELECT * FROM ${TEAMS} ORDER BY id`),
    q(`SELECT * FROM ${MATCHES} ORDER BY week,id`),
    q(`SELECT * FROM ${GOALS} ORDER BY id`)
  ]);
  return JSON.stringify({ version: 2, standings: standingsRows, teams, matches, goals });
}
async function setSettingJson(key, val) {
  await tx(async t => {
    await t.run(`DELETE FROM ${SETTINGS} WHERE k=$1`, key);
    await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2)`, key, JSON.stringify(val));
  });
}

const __krdErrMailMap = new Map();
let __krdErrMailHour = [];
async function sendSiteErrorEmail(source, message, context = '') {
  try {
    const key = `${source}:${String(message || '').slice(0, 80)}`;
    const now = Date.now();
    const last = __krdErrMailMap.get(key) || 0;
    if (now - last < 10 * 60 * 1000) return { ok: false, reason: 'cooldown' };
    __krdErrMailHour = __krdErrMailHour.filter(t => now - t < 60 * 60 * 1000);
    if (__krdErrMailHour.length >= 6) return { ok: false, reason: 'hourly_limit' };
    __krdErrMailMap.set(key, now);
    __krdErrMailHour.push(now);
    const detail = [
      String(message || 'Bilinmeyen hata').slice(0, 400),
      context ? `Kaynak: ${String(context).slice(0, 160)}` : ''
    ].filter(Boolean).join(' | ');
    return await sendAdminAuditEmail('Hata İzleyici', `⚠️ Hatalı Durum [${source}]: ${detail}`, context || 'server');
  } catch (e) {
    console.error('Hata e-postasi gonderilemedi:', e && e.message);
    return { ok: false, reason: 'send_failed' };
  }
}

async function sendAdminAuditEmail(user, action, ip, forceTest = false) {
  try {
    const cfg = await getSettingJson('admin_email_notify', null);
    if (!forceTest && (!cfg || !cfg.enabled || !cfg.email)) return { ok: false, reason: 'disabled' };
    const to = String((cfg && cfg.email) || '').trim();
    if (!to.includes('@')) return { ok: false, reason: 'invalid_email' };
    const actor = String(user || '').trim();
    if (!forceTest && actor.toLowerCase() === 'yusuf' && !String(action).includes('Hatalı')) {
      return { ok: false, reason: 'self_skip' };
    }
    const subject = `[KRD Ligi Yönetici Bildirimi] ${actor} — ${action}`;
    const timeStr = new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });
    const htmlBody = `<div style="font-family:sans-serif;background:#0f172a;color:#e2e8f0;padding:18px;border-radius:12px;border:1px solid #1e293b;">
      <h3 style="color:#38bdf8;margin-top:0;">🛡️ KRD Ligi Yönetici Hareket Bildirimi</h3>
      <p><b>Yönetici:</b> ${actor}</p>
      <p><b>İşlem:</b> ${action}</p>
      <p><b>IP Adresi:</b> ${ip || '-'}</p>
      <p><b>Zaman:</b> ${timeStr}</p>
    </div>`;

    if (process.env.RESEND_API_KEY) {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || 'KRD Ligi <onboarding@resend.dev>',
          to: [to],
          subject,
          html: htmlBody
        })
      });
      return { ok: r.ok, provider: 'resend' };
    }

    const smtpUser = String(process.env.SMTP_USER || '').trim();
    const smtpPass = String(process.env.SMTP_PASS || '').replace(/\s+/g, '');
    if (smtpUser && smtpPass) {
      const tls = require('tls');
      const host = process.env.SMTP_HOST || 'smtp.gmail.com';
      const port = Number(process.env.SMTP_PORT || 465);
      await new Promise((resolve, reject) => {
        const sock = tls.connect(port, host, {}, () => {});
        let step = 0;
        const b64 = s => Buffer.from(s, 'utf8').toString('base64');
        const rawMsg = [
          `From: "KRD Ligi" <${smtpUser}>`,
          `To: <${to}>`,
          `Subject: =?UTF-8?B?${b64(subject)}?=`,
          'MIME-Version: 1.0',
          'Content-Type: text/html; charset=UTF-8',
          '',
          htmlBody,
          '.'
        ].join('\r\n');

        sock.on('data', chunk => {
          const line = chunk.toString('utf8');
          if (line.startsWith('4') || line.startsWith('5')) { sock.destroy(); return reject(new Error(line)); }
          if (step === 0 && line.includes('220')) { step = 1; sock.write('EHLO krd-ligi\r\n'); }
          else if (step === 1 && line.includes('250')) { step = 2; sock.write('AUTH LOGIN\r\n'); }
          else if (step === 2 && line.includes('334')) { step = 3; sock.write(b64(smtpUser) + '\r\n'); }
          else if (step === 3 && line.includes('334')) { step = 4; sock.write(b64(smtpPass) + '\r\n'); }
          else if (step === 4 && line.includes('235')) { step = 5; sock.write(`MAIL FROM:<${smtpUser}>\r\n`); }
          else if (step === 5 && line.includes('250')) { step = 6; sock.write(`RCPT TO:<${to}>\r\n`); }
          else if (step === 6 && line.includes('250')) { step = 7; sock.write('DATA\r\n'); }
          else if (step === 7 && line.includes('354')) { step = 8; sock.write(rawMsg + '\r\n'); }
          else if (step === 8 && line.includes('250')) { step = 9; sock.write('QUIT\r\n'); sock.end(); resolve(); }
        });
        sock.on('error', reject);
        setTimeout(() => { sock.destroy(); reject(new Error('SMTP timeout')); }, 10000);
      });
      return { ok: true, provider: 'smtp' };
    }
    return { ok: false, reason: 'no_mail_env' };
  } catch (err) {
    return { ok: false, reason: err.message || 'mail_err' };
  }
}

async function sendAdminAuditPush(user, action) {
  try {
    if (!webpush) return;
    const cfg = await getSettingJson('admin_push_notify', null);
    if (!cfg || !cfg.enabled || !Array.isArray(cfg.subs) || !cfg.subs.length) return;
    const actor = String(user || '').trim();
    if (actor.toLowerCase() === 'yusuf' && !action.includes('Hatalı')) return;
    const payload = JSON.stringify({
      title: '🛡️ KRD Yönetici Hareketi',
      body: actor + ' — ' + action,
      url: '/#/krd-kontrol'
    });
    const alive = [];
    for (const sub of cfg.subs) {
      try {
        await webpush.sendNotification(sub, payload);
        alive.push(sub);
      } catch (err) {
        if (!err || (err.statusCode !== 404 && err.statusCode !== 410)) alive.push(sub);
      }
    }
    if (alive.length !== cfg.subs.length) {
      await setSettingJson('admin_push_notify', { enabled: cfg.enabled, subs: alive });
    }
  } catch {}
}

async function recordAuditLog(user, action, req) {
  try {
    const ip = String((req && req.headers && req.headers['x-forwarded-for']) || (req && req.socket && req.socket.remoteAddress) || '-').split(',')[0].trim();
    const list = await getSettingJson('admin_logs', []);
    const arr = Array.isArray(list) ? list : [];
    arr.unshift({ id: Date.now() + '_' + Math.random().toString(36).slice(2, 5), user: String(user || 'Bilinmiyor'), action, ip, time: new Date().toISOString() });
    if (arr.length > 80) arr.length = 80;
    await setSettingJson('admin_logs', arr);
    sendAdminAuditEmail(user, action, ip).catch(() => {});
    sendAdminAuditPush(user, action).catch(() => {});
  } catch {}
}

const sseClients = new Set();
function notifyClients() {
  for (const client of sseClients) {
    try { client.write('data: update\n\n'); }
    catch { sseClients.delete(client); }
  }
}

function normNickTr(s) {
  return String(s || '').trim().replace(/İ/g, 'i').replace(/I/g, 'ı').toLocaleLowerCase('tr-TR');
}

const server = http.createServer(async (req, res) => {
  const incomingUrl = new URL(req.url || '/', 'http://localhost');
  const vercelOriginalPath = incomingUrl.searchParams.get('__vercelOriginalPath');
  if (vercelOriginalPath && (vercelOriginalPath === '/api' || vercelOriginalPath.startsWith('/api/'))) {
    incomingUrl.searchParams.delete('__vercelOriginalPath');
    req.url = vercelOriginalPath + (incomingUrl.search ? incomingUrl.search : '');
  }

  try {
  if (req.url && req.url.startsWith('/api/')) { await ensureReady(); }
  // DÜZELTİLEN /api/settings BLOKU (SQL Syntax Hatası Temizlendi)
  if (req.url && req.url.split('?')[0] === '/api/settings') {
    if (req.method === 'GET') {
      let deadline = null;
      try {
        const r = await pool.query(`SELECT v FROM ${SETTINGS} WHERE k=$1`, ['krd_deadline_cfg']);
        if (r.rows && r.rows[0] && r.rows[0].v) deadline = JSON.parse(r.rows[0].v);
      } catch {}
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ ok: true, deadline }));
    }
    if (req.method === 'POST') {
      if (!isAdmin(req)) {
        res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(JSON.stringify({ ok: false, error: 'Yönetici girişi gerekli' }));
      }
      let raw = '';
      req.on('data', ch => { raw += ch; });
      req.on('end', async () => {
        try {
          const b = JSON.parse(raw || '{}');
          const val = JSON.stringify({
            deadlineIso: String(b.deadlineIso || '').slice(0, 40),
            deadlineLabel: String(b.deadlineLabel || '').slice(0, 80)
          });
          await pool.query(`DELETE FROM ${SETTINGS} WHERE k=$1`, ['krd_deadline_cfg']);
          await pool.query(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2)`, ['krd_deadline_cfg', val]);
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: true }));
        } catch (e) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: false, error: 'Geçersiz veri' }));
        }
      });
      return;
    }
  }

  if (req.url && req.url.split('?')[0] === '/api/admin/push-stats') {
    const row = await one(`SELECT v FROM ${SETTINGS} WHERE k='push_subs'`);
    let subs = [];
    try { subs = JSON.parse((row && row.v) || '[]'); } catch {}
    const uniqueMap = new Map();
    for (const s of subs) {
      const sub = pushSubscriptionOf(s);
      if (sub && sub.endpoint && sub.keys && sub.keys.p256dh && sub.keys.auth) {
        uniqueMap.set(sub.endpoint, s);
      }
    }
    const cleanSubs = Array.from(uniqueMap.values());
    if (cleanSubs.length !== subs.length) {
      await run(`INSERT INTO ${SETTINGS}(k,v) VALUES('push_subs',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify(cleanSubs));
    }
    const androidCount = cleanSubs.filter(s => { const sub = pushSubscriptionOf(s); return sub && /fcm\.googleapis\.com/i.test(sub.endpoint); }).length;
    const appleCount = cleanSubs.filter(s => { const sub = pushSubscriptionOf(s); return sub && /push\.apple\.com/i.test(sub.endpoint); }).length;
    const otherCount = cleanSubs.length - androidCount - appleCount;
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ ok: true, total: cleanSubs.length, android: androidCount, apple: appleCount, other: otherCount }));
  }
  if (req.url && req.url.split('?')[0] === '/api/push/check' && req.method === 'POST') {
    let raw = '';
    req.on('data', ch => { if (raw.length < 8192) raw += ch; });
    req.on('end', async () => {
      try {
        let b = {};
        try { b = JSON.parse(raw || '{}'); } catch {}
        const ep = String((b && b.endpoint) || '').trim();
        const row = await one(`SELECT v FROM ${SETTINGS} WHERE k='push_subs'`);
        let subs = [];
        try { subs = JSON.parse((row && row.v) || '[]'); } catch {}
        const active = Boolean(ep && Array.isArray(subs) && subs.some(x => {
          const sub = pushSubscriptionOf(x);
          return sub && sub.endpoint === ep;
        }));
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: true, active, total: Array.isArray(subs) ? subs.length : 0 }));
      } catch (e) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: false, active: false }));
      }
    });
    return;
  }
  if (req.url && req.url.split('?')[0] === '/api/fcm/register' && req.method === 'POST') {
    let raw = '';
    req.on('data', ch => { if (raw.length < 8192) raw += ch; });
    req.on('end', async () => {
      try {
        let b = {};
        try { b = JSON.parse(raw || '{}'); } catch {}
        const token = String((b && b.token) || '').trim();
        const platform = String((b && b.platform) || 'android').slice(0, 24);
        let teamId = (b && Number(b.teamId) > 0) ? Number(b.teamId) : null;
        if (!teamId && b && b.teamName) {
          const tRow = await one(`SELECT id FROM ${TEAMS} WHERE LOWER(name)=LOWER($1) LIMIT 1`, String(b.teamName).trim()).catch(() => null);
          if (tRow && Number(tRow.id) > 0) teamId = Number(tRow.id);
        }
        if (!token || token.length < 20 || token.length > 4096) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          return res.end(JSON.stringify({ ok: false, error: 'Geçersiz FCM token' }));
        }
        const total = await tx(async t => {
          await t.run('SELECT pg_advisory_xact_lock(724121)');
          const row = await t.one(`SELECT v FROM ${SETTINGS} WHERE k='fcm_tokens'`);
          let tokens = [];
          try { tokens = JSON.parse((row && row.v) || '[]'); } catch { tokens = []; }
          if (!Array.isArray(tokens)) tokens = [];
          const prev = tokens.find(x => x && x.token === token);
          const finalTeamId = teamId !== null ? teamId : (prev && Number(prev.teamId) > 0 ? Number(prev.teamId) : null);
          tokens = tokens.filter(x => x && x.token && x.token !== token);
          tokens.push({ token, platform, teamId: finalTeamId, ts: Date.now() });
          if (tokens.length > 300) tokens = tokens.slice(-300);
          await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('fcm_tokens',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify(tokens));
          return tokens.length;
        });
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: true, total }));
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: String((e && e.message) || 'Kayıt hatası') }));
      }
    });
    return;
  }
  if (req.url && req.url.split('?')[0] === '/api/fcm/stats' && req.method === 'GET') {
    const sa = getFcmServiceAccount();
    const row = await one(`SELECT v FROM ${SETTINGS} WHERE k='fcm_tokens'`).catch(() => null);
    let tokens = [];
    try { tokens = JSON.parse((row && row.v) || '[]'); } catch {}
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({
      ok: true,
      configured: Boolean(sa && sa.project_id && sa.client_email && sa.private_key),
      projectId: sa && sa.project_id ? String(sa.project_id) : null,
      total: Array.isArray(tokens) ? tokens.length : 0
    }));
  }
  if (req.url && req.url.split('?')[0] === '/api/push/test' && req.method === 'POST') {
    let raw = '';
    req.on('data', ch => { if (raw.length < 16384) raw += ch; });
    req.on('end', async () => {
      let ep = '';
      try {
        if (!webpush) { res.writeHead(500, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: false, error: 'web-push yüklü değil' })); }
        if (!VAPID_PUBLIC) await initPush().catch(() => {});
        if (!VAPID_PUBLIC) { res.writeHead(500, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: false, error: 'VAPID anahtarı boş' })); }
        let b = {};
        try { b = JSON.parse(raw || '{}'); } catch {}
        let targetSub = (b && b.subscription && b.subscription.endpoint && b.subscription.keys) ? b.subscription : null;
        ep = String((b && b.endpoint) || (targetSub && targetSub.endpoint) || '').trim();
        if (!targetSub && ep) {
          const row = await one(`SELECT v FROM ${SETTINGS} WHERE k='push_subs'`);
          let subs = [];
          try { subs = JSON.parse((row && row.v) || '[]'); } catch {}
          const found = Array.isArray(subs) ? subs.find(x => { const s = pushSubscriptionOf(x); return s && s.endpoint === ep; }) : null;
          targetSub = found ? pushSubscriptionOf(found) : null;
        }
        if (!targetSub || !targetSub.endpoint) {
          res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
          return res.end(JSON.stringify({ ok: false, expired: true, error: 'Sunucuda abonelik kaydı bulunamadı' }));
        }
        const payload = JSON.stringify({
          title: '🧪 KRD Ligi Test Bildirimi',
          body: 'Sunucudan bu telefona gerçek push testi başarılı!',
          url: '/',
          ts: Date.now()
        });
        const pushRes = await webpush.sendNotification(targetSub, payload, { TTL: 300, headers: { Urgency: 'high' } });
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: true, status: (pushRes && pushRes.statusCode) || 201 }));
      } catch (err) {
        const sc = (err && err.statusCode) || 0;
        const expired = sc === 404 || sc === 410;
        console.error('Push test hatasi:', sc, err && err.body ? String(err.body).slice(0, 120) : (err && err.message));
        if (expired && ep) {
          try {
            await tx(async t => {
              await t.run('SELECT pg_advisory_xact_lock(724120)');
              const freshRow = await t.one(`SELECT v FROM ${SETTINGS} WHERE k='push_subs'`);
              let freshSubs = [];
              try { freshSubs = JSON.parse((freshRow && freshRow.v) || '[]'); } catch { freshSubs = []; }
              if (Array.isArray(freshSubs)) {
                const pruned = freshSubs.filter(x => { const s = pushSubscriptionOf(x); return s && s.endpoint && s.endpoint !== ep; });
                if (pruned.length !== freshSubs.length) {
                  await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('push_subs',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify(pruned));
                }
              }
            });
          } catch {}
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: false, expired, status: sc, error: String((err && err.message) || 'Gönderilemedi').slice(0, 120) }));
      }
    });
    return;
  }
  if (req.url && req.url.split('?')[0] === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ ok: true, status: 'awake', ts: Date.now() }));
  }
  if (req.url && req.url.split('?')[0] === '/api/push/history' && req.method === 'GET') {
    let items = [];
    try {
      const hRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='krd_push_history'`);
      if (hRow && hRow.v) {
        const parsed = JSON.parse(hRow.v);
        if (Array.isArray(parsed)) items = parsed;
      }
    } catch {}
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ ok: true, items }));
  }
  {
    const __p = String(req.url || '').split('?')[0];
    if (
      __p === '/api/chat' || __p.startsWith('/api/chat/') ||
      __p === '/api/predictions' || __p.startsWith('/api/predictions/') ||
      __p === '/api/krd-predict' || __p === '/api/admin/krd-clear-predictions'
    ) {
      res.writeHead(410, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify({ ok: false, error: 'Sohbet ve tahmin özellikleri kaldırıldı.' }));
    }
  }
  if (req.url && req.url.split('?')[0] === '/api/krd-client-error' && req.method === 'POST') {
    let raw = '';
    req.on('data', ch => { if (raw.length < 8192) raw += ch; });
    req.on('end', async () => {
      try {
        let b = {};
        try { b = JSON.parse(raw || '{}'); } catch {}
        const msg = String((b && (b.message || b.error || b.reason)) || raw || 'İstemci hatası').slice(0, 300);
        const src = String((b && (b.url || b.source || b.page)) || 'browser').slice(0, 120);
        console.warn('KRD client error:', src, msg);
        const isNoise =
          /\/api\/(chat|predictions|krd-predict)\b/i.test(src) ||
          /\[Sunucu 410\]|kaldırıldı|Bağlantı Hatası|Sunucuya ulaşılamıyor|Failed to fetch|AbortError|NetworkError|Load failed/i.test(msg);
        if (!isNoise) {
          await sendSiteErrorEmail('Tarayıcı/Ön Yüz', msg, src);
        }
      } catch {}
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ ok: true }));
    });
    return;
  }
  if (req.url && req.url.split('?')[0] === '/api/ticker') {
    if (req.method !== 'GET' && !(await getAdminSessionInfo(req))) {
      res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ ok: false, error: 'Yönetici girişi gerekli' }));
    }
    if (req.method === 'GET') {
      let text = '';
      try {
        const r = await pool.query(`SELECT v FROM ${SETTINGS} WHERE k=$1`, ['live_ticker']);
        if (r.rows && r.rows[0] && typeof r.rows[0].v === 'string') text = r.rows[0].v;
      } catch (e) { console.error('Ticker GET hata:', e.message); }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify({ ok: true, text }));
    }
    if (req.method === 'POST') {
      let raw = '';
      req.on('data', c => { raw += c; });
      req.on('end', async () => {
        let text = '';
        try {
          const parsed = JSON.parse(raw || '{}');
          text = String(parsed.text || '').trim().slice(0, 240);
          await pool.query(
            `INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`,
            ['live_ticker', text]
          );
        } catch (e) { console.error('Ticker POST hata:', e.message); }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: true, text }));
      });
      return;
    }
  }

  // === KRD_HARD_AUTH_GUARD ===
  try {
    const _rawPath = String(req.url || '').split('?')[0].replace(/\/+$/, '') || '/';
    const _rawMethod = String(req.method || 'GET').toUpperCase();
    const _openLoginPaths = ['/api/login', '/api/admin/login', '/api/admin/setup', '/api/auth', '/api/admin/auth'];
    if (!_openLoginPaths.includes(_rawPath)) {
      if ((_rawPath === '/api/krd-extras' && _rawMethod !== 'GET') || _rawPath.startsWith('/api/admin/')) {
        if (!isAdmin(req)) {
          res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
          return res.end(JSON.stringify({ error: 'Yönetici girişi gerekli' }));
        }
      }
    }
  } catch (_e) {
    res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({ error: 'Yetkisiz erişim' }));
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy-Report-Only', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data: https:; img-src 'self' data: https:; connect-src 'self' https:; frame-ancestors 'none';");
  if (req.url.startsWith('/sw.js')) res.setHeader('Service-Worker-Allowed', '/');

  try {
    async function krdDbGet(sql, ...params) {
      if (typeof get === 'function') return await get(sql, ...params);
      if (typeof pool !== 'undefined' && typeof pool.query === 'function') {
        const r = await pool.query(sql, params);
        return r && r.rows ? r.rows[0] : null;
      }
      if (typeof db !== 'undefined' && typeof db.get === 'function') {
        return await db.get(sql, ...params);
      }
      return null;
    }

    const u = new URL(req.url, 'http://x');

    // === KRD_EXTRAS_START ===
    if (req.method === 'GET' && u.pathname === '/api/krd-extras') {
      try {
        const r = await pool.query(`SELECT v FROM ${SETTINGS} WHERE k=$1`, ['krd_extras_v2']);
        const extras = (r.rows && r.rows[0] && r.rows[0].v) ? JSON.parse(r.rows[0].v) : {};
        let lastBroadcast = null;
        try {
          const bRow = await pool.query(`SELECT v FROM ${SETTINGS} WHERE k=$1`, ['krd_last_broadcast']);
          if (bRow.rows && bRow.rows[0] && bRow.rows[0].v) lastBroadcast = JSON.parse(bRow.rows[0].v);
        } catch {}
        return send(res, 200, { ok: 1, extras, lastBroadcast });
      } catch (e) {
        return send(res, 200, { ok: 1, extras: {} });
      }
    }
    if (req.method === 'POST' && u.pathname === '/api/krd-report') {
      try {
        const b = await body(req);
        const sender = String(b.sender || 'Ziyaretçi').trim().slice(0, 30);
        const msg = String(b.msg || '').trim().slice(0, 400);
        if (!msg) return send(res, 400, { error: 'Lütfen sorununuzu yazın.' });
        const r = await pool.query(`SELECT v FROM ${SETTINGS} WHERE k=$1`, ['krd_reports_v1']);
        let list = [];
        try { if (r.rows && r.rows[0] && r.rows[0].v) list = JSON.parse(r.rows[0].v); } catch {}
        list.unshift({
          id: Date.now(),
          ts: new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' }),
          sender,
          msg
        });
        if (list.length > 50) list.length = 50;
        await pool.query(`DELETE FROM ${SETTINGS} WHERE k=$1`, ['krd_reports_v1']);
        await pool.query(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2)`, ['krd_reports_v1', JSON.stringify(list)]);
        if (typeof pushAudit === 'function') pushAudit('Sorun Bildirildi', sender + ': ' + msg.slice(0, 60));
        return send(res, 200, { ok: 1 });
      } catch (err) {
        console.error('Kayit hatasi:', err && err.message ? err.message : err); return send(res, 500, { error: 'Kayıt sırasında bir hata oluştu.' });
      }
    }
    // === KRD_EXTRAS_END ===

    // === KRD_CHAMPIONS_LEAGUE_START ===
    if (req.method === 'GET' && u.pathname === '/api/krd-cl') {
      const row = await krdDbGet(`SELECT v FROM ${SETTINGS} WHERE k=$1`, 'krd_champions_league');
      let cl = { active: false, season: '1. Devler Ligi', teamIds: [], matches: [], ko: { sf1_h: '', sf1_a: '', sf2_h: '', sf2_a: '', f_h: '', f_a: '' } };
      try { if (row && row.v) cl = Object.assign(cl, JSON.parse(row.v)); } catch {}
      return send(res, 200, { ok: 1, cl });
    }
    // === KRD_CHAMPIONS_LEAGUE_END ===

    // === KRD_PRO5_START ===
    if (req.method === 'GET' && u.pathname === '/api/krd-pro5-data') {
      const bRow = await krdDbGet(`SELECT v FROM ${SETTINGS} WHERE k=$1`, 'krd_club_badges');
      const cRow = await krdDbGet(`SELECT v FROM ${SETTINGS} WHERE k=$1`, 'krd_super_cup');
      let badges = {}, cup = {};
      try { if (bRow && bRow.v) badges = JSON.parse(bRow.v); } catch {}
      try { if (cRow && cRow.v) cup = JSON.parse(cRow.v); } catch {}
      return send(res, 200, { ok: 1, badges, cup });
    }
    // === KRD_PRO5_END ===

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Content-Security-Policy-Report-Only', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data: https:; img-src 'self' data: https:; connect-src 'self' https:; frame-ancestors 'none';");

        if (req.method === 'POST' && u.pathname === '/api/admin/login') {
      const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'x').split(',')[0].trim();
      const rec = krdLoginGuard.get(ip);
      if (rec && rec.lockUntil && Date.now() < rec.lockUntil) {
        return send(res, 429, { error: 'Çok fazla hatalı deneme. ' + Math.ceil((rec.lockUntil - Date.now()) / 60000) + ' dk bekleyin.' });
      }
    }

    if (req.method === 'GET' && u.pathname === '/api/krd-mega-data') {
      try {
        const pRes = await pool.query(`SELECT v FROM ${SETTINGS} WHERE k=$1`, ['krd_predictions']);
        const hRes = await pool.query(`SELECT v FROM ${SETTINGS} WHERE k=$1`, ['krd_hof_archive']);
        let predictions = {}, archive = [];
        try { if (pRes.rows && pRes.rows[0] && pRes.rows[0].v) predictions = JSON.parse(pRes.rows[0].v); } catch {}
        try { if (hRes.rows && hRes.rows[0] && hRes.rows[0].v) archive = JSON.parse(hRes.rows[0].v); } catch {}
        const mergedPreds = {};
        for (const [rawNick, userMap] of Object.entries(predictions || {})) {
          const key = normNickTr(rawNick);
          if (!key) continue;
          if (!mergedPreds[key]) mergedPreds[key] = { _display: rawNick.trim(), items: {} };
          if (/[İÇŞĞÜÖ]/.test(rawNick)) mergedPreds[key]._display = rawNick.trim();
          Object.assign(mergedPreds[key].items, userMap || {});
        }
        const cleanPredictions = {};
        for (const obj of Object.values(mergedPreds)) {
          cleanPredictions[obj._display] = obj.items;
        }
        return send(res, 200, { ok: 1, predictions: cleanPredictions, archive });
      } catch {
        return send(res, 200, { ok: 1, predictions: {}, archive: [] });
      }
    }

    if (req.method === 'POST' && ['/api/chat', '/api/krd-predict', '/api/krd-report'].includes(u.pathname)) {
      if (!krdCheckRate(krdGetIp(req), u.pathname, 12)) {
        return send(res, 429, { error: 'Çok hızlı işlem yapıyorsunuz, lütfen biraz bekleyin.' });
      }
    }

    if (req.method === 'POST' && u.pathname === '/api/krd-predict') {
      try {
        const b = await body(req);
        const nick = String(b.nick || '').trim().slice(0, 24);
        if (!nick || ['__proto__', 'constructor', 'prototype', 'toString', 'valueOf'].includes(nick)) return send(res, 400, { error: 'Geçersiz kullanıcı adı' });
        const matchId = Number(b.matchId);
        const hs = Math.max(0, Math.min(99, Number(b.hs)));
        const aws = Math.max(0, Math.min(99, Number(b.aws)));
        if (!nick || !matchId || Number.isNaN(hs) || Number.isNaN(aws)) {
          return send(res, 400, { error: 'Geçersiz tahmin.' });
        }
        const mRes = await pool.query(`SELECT played FROM ${MATCHES} WHERE id=$1`, [matchId]);
        const mRow = mRes.rows && mRes.rows[0];
        if (!mRow || mRow.played) {
          return send(res, 400, { error: 'Bu maça tahmin yapılamaz.' });
        }
        const pRes = await pool.query(`SELECT v FROM ${SETTINGS} WHERE k=$1`, ['krd_predictions']);
        let predictions = {};
        try {
          if (pRes.rows && pRes.rows[0] && pRes.rows[0].v) predictions = JSON.parse(pRes.rows[0].v);
        } catch {}
        if (!predictions[nick]) predictions[nick] = {};
        predictions[nick][String(matchId)] = { hs, aws, at: Date.now() };
        await pool.query(`DELETE FROM ${SETTINGS} WHERE k=$1`, ['krd_predictions']);
        await pool.query(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2)`, ['krd_predictions', JSON.stringify(predictions)]);
        if (typeof notifyClients === 'function') notifyClients();
        return send(res, 200, { ok: 1, predictions });
      } catch (err) {
        console.error('Tahmin kayit hatasi:', err && err.message ? err.message : err); return send(res, 500, { error: 'Tahmin kaydedilirken bir hata oluştu.' });
      }
    }

    if (req.method === 'GET' && u.pathname === '/.well-known/assetlinks.json') {
      const raw = process.env.ASSETLINKS_JSON || (fs.existsSync(path.join(__dirname, 'public/.well-known/assetlinks.json')) ? fs.readFileSync(path.join(__dirname, 'public/.well-known/assetlinks.json'), 'utf8') : '[]');
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
      return res.end(raw);
    }

    if (u.pathname === '/api/admin/stats' && req.method === 'GET') {
      if (!isAdmin(req)) throw E(401, 'Yönetici girişi gerekli');
      const row = await one(`SELECT v FROM ${SETTINGS} WHERE k='push_subs'`);
      let subs = [];
      try { subs = JSON.parse((row && row.v) || '[]'); } catch { subs = []; }
      const uniq = []; const seenEp = new Set(); if (Array.isArray(subs)) { for (const x of subs) { const sub = pushSubscriptionOf(x); if (sub && sub.endpoint && !seenEp.has(sub.endpoint)) { seenEp.add(sub.endpoint); uniq.push(x); } } } if (Array.isArray(subs) && uniq.length !== subs.length) { await tx(async t => { await t.run(`DELETE FROM ${SETTINGS} WHERE k='push_subs'`); await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('push_subs',$1)`, JSON.stringify(uniq)); }); } return send(res, 200, { subscribers: uniq.length, pushReady: !!webpush && !!VAPID_PUBLIC });
    }

    // SADECE ANA KURUCUYA OZEL YETKI & LOG ROTALARI
    if (u.pathname === '/api/admin/users' && req.method === 'GET') {
      const sess = await getAdminSessionInfo(req);
      if (!sess || !sess.isPrimary) throw E(403, 'Bu alan yalnızca ana kurucu yöneticiye özeldir');
      const { rows } = await pool.query(
        `SELECT (SELECT username FROM ${ADMIN} WHERE id=1) AS primary_username,
                (SELECT v FROM ${SETTINGS} WHERE k='admin_slug') AS admin_slug,
                COALESCE((SELECT json_object_agg(k,v) FROM ${SETTINGS}
                          WHERE k=ANY($1::text[])), '{}'::json) AS settings`,
        [['extra_admins', 'admin_logs', 'admin_email_notify', 'admin_push_notify']]
      );
      const row = rows[0] || {};
      const settings = row.settings || {};
      const parseSetting = (key, fallback) => {
        try { return settings[key] ? JSON.parse(settings[key]) : fallback; } catch { return fallback; }
      };
      const primary = row.primary_username || 'Yusuf';
      const extra = parseSetting('extra_admins', []);
      const logs = parseSetting('admin_logs', []);
      const emailNotify = parseSetting('admin_email_notify', { enabled: false, email: '' });
      const pushNotify = parseSetting('admin_push_notify', { enabled: false, subs: [] });
      return send(res, 200, {
        primary,
        admins: (Array.isArray(extra) ? extra : []).map(x => ({ username: x.username, created: x.created || '', perms: Array.isArray(x.perms) ? x.perms : DEFAULT_SUB_PERMS.slice() })),
        logs: Array.isArray(logs) ? logs : [],
        adminSlug: row.admin_slug || 'krd-kontrol',
        emailNotify,
        pushNotify: { enabled: !!(pushNotify && pushNotify.enabled), deviceCount: Array.isArray(pushNotify && pushNotify.subs) ? pushNotify.subs.length : 0 }
      });
    }

    if (u.pathname === '/api/admin/users' && req.method === 'POST') {
      const sess = await getAdminSessionInfo(req);
      if (!sess || !sess.isPrimary) throw E(403, 'Sadece ana kurucu yönetici ekleyebilir');
      const raw = await new Promise((resolve, reject) => {
        let d = '';
        req.on('data', ch => { d += ch; if (d.length > 8192) reject(E(413, 'Veri çok büyük')); });
        req.on('end', () => resolve(d));
        req.on('error', reject);
      });
      let b = {};
      try { b = JSON.parse(raw || '{}'); } catch { throw E(400, 'Geçersiz JSON'); }
      const uname = clean(String(b.username || '')).trim().slice(0, 24);
      const pass = String(b.password || '');
      if (uname.length < 3 || pass.length < 4) throw E(400, 'Kullanıcı adı en az 3, şifre en az 4 karakter olmalı');

      const aRow = await one(`SELECT username FROM ${ADMIN} WHERE id=1`);
      if (aRow && aRow.username && aRow.username.toLowerCase() === uname.toLowerCase()) {
        throw E(400, 'Bu kullanıcı adı ana kurucu yöneticiye ait');
      }

      const extra = await getSettingJson('extra_admins', []);
      const filtered = (Array.isArray(extra) ? extra : []).filter(x => x.username.toLowerCase() !== uname.toLowerCase());
      const rawPerms = Array.isArray(b.perms) ? b.perms.filter(k => ALL_ADMIN_PERMS.includes(k)) : DEFAULT_SUB_PERMS.slice();
      const salt = krdCrypto.randomBytes(16).toString('hex');
      const hash = hashPw(pass, salt);
      filtered.push({ username: uname, salt, hash, perms: rawPerms, created: new Date().toISOString() });
      await setSettingJson('extra_admins', filtered);
      await recordAuditLog(sess.username + ' → ' + uname, '➕ Yeni Yönetici Ekledi', req);
      return send(res, 200, { ok: 1 });
    }

    if (u.pathname === '/api/admin/users/perms' && req.method === 'POST') {
      const sess = await getAdminSessionInfo(req);
      if (!sess || !sess.isPrimary) throw E(403, 'Sadece ana kurucu yönetici yetkileri değiştirebilir');
      const raw = await new Promise((resolve, reject) => {
        let d = '';
        req.on('data', ch => { d += ch; if (d.length > 4096) reject(E(413, 'Veri çok büyük')); });
        req.on('end', () => resolve(d));
        req.on('error', reject);
      });
      let b = {};
      try { b = JSON.parse(raw || '{}'); } catch { throw E(400, 'Geçersiz JSON'); }
      const uname = clean(String(b.username || '')).trim();
      const perms = Array.isArray(b.perms) ? b.perms.filter(k => ALL_ADMIN_PERMS.includes(k)) : DEFAULT_SUB_PERMS.slice();
      const extra = await getSettingJson('extra_admins', []);
      const updated = (Array.isArray(extra) ? extra : []).map(x =>
        String(x.username || '').toLowerCase() === uname.toLowerCase() ? { ...x, perms } : x
      );
      await setSettingJson('extra_admins', updated);
      await recordAuditLog(sess.username + ' → ' + uname, '🛡️ Yönetici Yetkileri Güncellendi', req);
      return send(res, 200, { ok: 1 });
    }

    if (u.pathname === '/api/admin/users/delete' && req.method === 'POST') {
      const sess = await getAdminSessionInfo(req);
      if (!sess || !sess.isPrimary) throw E(403, 'Sadece ana kurucu yönetici kaldırabilir');
      const raw = await new Promise((resolve, reject) => {
        let d = '';
        req.on('data', ch => { d += ch; if (d.length > 4096) reject(E(413, 'Veri çok büyük')); });
        req.on('end', () => resolve(d));
        req.on('error', reject);
      });
      let b = {};
      try { b = JSON.parse(raw || '{}'); } catch { throw E(400, 'Geçersiz JSON'); }
      const uname = clean(String(b.username || '')).trim();
      const extra = await getSettingJson('extra_admins', []);
      const filtered = (Array.isArray(extra) ? extra : []).filter(x => x.username.toLowerCase() !== uname.toLowerCase());
      await setSettingJson('extra_admins', filtered);
      await recordAuditLog(sess.username + ' → ' + uname, '🗑️ Yöneticiyi Kaldırdı', req);
      return send(res, 200, { ok: 1 });
    }

    if (u.pathname === '/api/admin/test-notify' && req.method === 'POST') {
      const sess = await getAdminSessionInfo(req);
      if (!sess || !sess.isPrimary) throw E(403, 'Sadece ana kurucu yönetici test gönderebilir');
      const ip = krdGetIp(req);
      let pushSent = 0;
      const pCfg = await getSettingJson('admin_push_notify', null);
      if (webpush && pCfg && pCfg.enabled && Array.isArray(pCfg.subs) && pCfg.subs.length) {
        const payload = JSON.stringify({
          title: '🧪 KRD Ligi Test Bildirimi',
          body: 'Telefon Push + E-Posta bildirim merkezi sorunsuz çalışıyor!',
          url: '/#/krd-kontrol'
        });
        for (const sub of pCfg.subs) {
          try { await webpush.sendNotification(sub, payload); pushSent++; } catch {}
        }
      }
      const mailRes = await sendAdminAuditEmail('Test Sistemi', '🧪 Yönetici Bildirim Testi', ip, true);
      return send(res, 200, { ok: 1, pushSent, mail: mailRes });
    }

    if (u.pathname === '/api/admin/push-notify' && req.method === 'POST') {
      const sess = await getAdminSessionInfo(req);
      if (!sess || !sess.isPrimary) throw E(403, 'Sadece ana kurucu yönetici bu ayarı değiştirebilir');
      const raw = await new Promise((resolve, reject) => {
        let d = '';
        req.on('data', ch => { d += ch; if (d.length > 8192) reject(E(413, 'Veri çok büyük')); });
        req.on('end', () => resolve(d));
        req.on('error', reject);
      });
      let b = {};
      try { b = JSON.parse(raw || '{}'); } catch { throw E(400, 'Geçersiz JSON'); }
      const cur = await getSettingJson('admin_push_notify', { enabled: false, subs: [] });
      let subs = Array.isArray(cur && cur.subs) ? cur.subs : [];
      if (b.sub && b.sub.endpoint) {
        subs = subs.filter(s => s && s.endpoint !== b.sub.endpoint);
        subs.push(b.sub);
      }
      const enabled = !!b.enabled;
      if (!enabled) subs = [];
      await setSettingJson('admin_push_notify', { enabled, subs });
      if (enabled && b.sub && b.sub.endpoint && b.sub.keys) {
        await tx(async t => {
          await t.run('SELECT pg_advisory_xact_lock(724120)');
          const row = await t.one(`SELECT v FROM ${SETTINGS} WHERE k='push_subs'`);
          let allSubs = [];
          try { allSubs = JSON.parse((row && row.v) || '[]'); } catch { allSubs = []; }
          if (!Array.isArray(allSubs)) allSubs = [];
          const prev = allSubs.find(x => pushSubscriptionOf(x) && pushSubscriptionOf(x).endpoint === b.sub.endpoint);
          const preferences = normalizePushPreferences(prev && prev.preferences);
          allSubs = allSubs.filter(x => !pushSubscriptionOf(x) || pushSubscriptionOf(x).endpoint !== b.sub.endpoint);
          allSubs.push({ subscription: b.sub, preferences });
          if (allSubs.length > 200) allSubs = allSubs.slice(-200);
          await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('push_subs',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify(allSubs));
        });
      }
      return send(res, 200, { ok: 1, enabled, deviceCount: subs.length });
    }

    if (u.pathname === '/api/admin/email-notify' && req.method === 'POST') {
      const sess = await getAdminSessionInfo(req);
      if (!sess || !sess.isPrimary) throw E(403, 'Sadece ana kurucu yönetici e-posta bildirimini değiştirebilir');
      const raw = await new Promise((resolve, reject) => {
        let d = '';
        req.on('data', ch => { d += ch; if (d.length > 4096) reject(E(413, 'Veri çok büyük')); });
        req.on('end', () => resolve(d));
        req.on('error', reject);
      });
      let b = {};
      try { b = JSON.parse(raw || '{}'); } catch { throw E(400, 'Geçersiz JSON'); }
      const email = clean(String(b.email || '')).trim().slice(0, 120);
      const enabled = !!b.enabled && email.includes('@');
      await setSettingJson('admin_email_notify', { enabled, email });
      return send(res, 200, { ok: 1, enabled, email });
    }

    if (u.pathname === '/api/admin/slug' && req.method === 'POST') {
      const sess = await getAdminSessionInfo(req);
      if (!sess || !sess.isPrimary) throw E(403, 'Sadece ana kurucu yönetici giriş yolunu değiştirebilir');
      const raw = await new Promise((resolve, reject) => {
        let d = '';
        req.on('data', ch => { d += ch; if (d.length > 4096) reject(E(413, 'Veri çok büyük')); });
        req.on('end', () => resolve(d));
        req.on('error', reject);
      });
      let b = {};
      try { b = JSON.parse(raw || '{}'); } catch { throw E(400, 'Geçersiz JSON'); }
      const slug = String(b.slug || '').toLowerCase().replace(/[^a-z0-9-_]/g, '').slice(0, 30);
      if (slug.length < 4) throw E(400, 'Giriş yolu en az 4 karakter (harf/rakam) olmalı');
      await tx(async t => {
        await t.run(`DELETE FROM ${SETTINGS} WHERE k='admin_slug'`);
        await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('admin_slug',$1)`, slug);
      });
      send(res, 200, { ok: 1, slug });
      notifyClients();
      return;
    }

    if (u.pathname === '/api/admin/announce' && req.method === 'POST') {
      if (!isAdmin(req)) throw E(401, 'Yönetici girişi gerekli');
      const raw = await new Promise((resolve, reject) => {
        let d = '';
        req.on('data', ch => { d += ch; if (d.length > 16384) reject(E(413, 'Veri çok büyük')); });
        req.on('end', () => resolve(d));
        req.on('error', reject);
      });
      let b = {};
      try { b = JSON.parse(raw || '{}'); } catch { throw E(400, 'Geçersiz JSON'); }
      const title = clean(String(b.title || '📢 KRD Ligi Duyuru')).slice(0, 60);
      const bodyTxt = clean(String(b.body || '')).slice(0, 220);
      const target = ['all', 'fcm', 'web'].includes(String(b.target || 'all')) ? String(b.target || 'all') : 'all';
      const rawUrl = String(b.url || '/').trim();
      const urlPath = rawUrl.startsWith('/') ? rawUrl.slice(0, 120) : '/';
      const teamId = (b && Number(b.teamId) > 0) ? Number(b.teamId) : null;
      const rawImg = String(b.image || '').trim();
      const image = rawImg.toLowerCase().startsWith('https://') ? rawImg.slice(0, 300) : '';
      if (!bodyTxt) throw E(400, 'Duyuru metni boş olamaz');
      const color = (b && /^#[0-9a-f]{6}$/i.test(String(b.color || ''))) ? String(b.color) : '#f5c451';
      await run(`INSERT INTO ${SETTINGS}(k,v) VALUES('krd_last_broadcast',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify({ id: Date.now(), title, body: bodyTxt, url: urlPath, image, teamId, color }));
      const pushRes = await sendPushAll({ title, body: bodyTxt, url: urlPath, target, teamId, image, color, category: 'announcements' });
      if (typeof notifyClients === 'function') notifyClients();
      const fcm = pushRes.fcm || { ok: 0, total: 0, expired: 0, failed: 0 };
      const web = pushRes.web || { ok: pushRes.ok || 0, total: pushRes.total || 0, expired: pushRes.expired || 0, failed: pushRes.failed || 0 };
      const totalSent = Number(fcm.ok || 0) + Number(web.ok || 0);
      const totalActive = Math.max(0, (Number(fcm.total || 0) - Number(fcm.expired || 0)) + (Number(web.total || 0) - Number(web.expired || 0)));
      return send(res, 200, {
        ok: 1,
        count: totalActive,
        sent: totalSent,
        fcmSent: Number(fcm.ok || 0),
        fcmTotal: Number(fcm.total || 0),
        webSent: Number(web.ok || 0),
        webTotal: Number(web.total || 0),
        failed: Number(fcm.failed || 0) + Number(web.failed || 0),
        expired: Number(fcm.expired || 0) + Number(web.expired || 0)
      });
    }

    if (u.pathname === '/api/admin/auto-push-settings' && req.method === 'GET') {
      if (!isAdmin(req)) throw E(401, 'Yönetici girişi gerekli');
      const cfg = await getAutoPushCfg();
      return send(res, 200, { ok: 1, cfg });
    }

    if (u.pathname === '/api/admin/auto-push-settings' && req.method === 'POST') {
      if (!isAdmin(req)) throw E(401, 'Yönetici girişi gerekli');
      const raw = await new Promise((resolve, reject) => {
        let d = '';
        req.on('data', ch => { d += ch; if (d.length > 4096) reject(E(413, 'Veri çok büyük')); });
        req.on('end', () => resolve(d));
        req.on('error', reject);
      });
      let b = {};
      try { b = JSON.parse(raw || '{}'); } catch { throw E(400, 'Geçersiz JSON'); }
      const next = {
        matchResult: b.matchResult !== false,
        rankChange: b.rankChange !== false,
        top3Change: b.top3Change !== false,
        historicDiff: b.historicDiff !== false,
        quietHours: Boolean(b.quietHours),
        soundDefault: b.soundDefault !== false
      };
      await run(`INSERT INTO ${SETTINGS}(k,v) VALUES('krd_auto_push_cfg',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify(next));
      return send(res, 200, { ok: 1, cfg: next });
    }

    if (u.pathname === '/api/schedule-config' && req.method === 'GET') {
      const defaults = {
        enabled: true,
        days: [0, 1, 2, 3, 4, 5, 6],
        matchesPerDay: 2,
        slot1Start: '21:00',
        slot1End: '21:45',
        slot2Start: '21:45',
        slot2End: '22:30',
        scoreDeadline: '22:45',
        waitMinutes: 15,
        postponeLimit: 1,
        forfeitScore: '3-0',
        disconnectRule: 'İlk yarıda koparsa kalan süre aynı skorla devam eder; ikinci yarıda koparsa skor korunarak kalan dakika tamamlanır.',
        note: ''
      };
      let saved = {};
      try {
        const row = await one(`SELECT v FROM ${SETTINGS} WHERE k='krd_match_schedule_cfg'`);
        if (row && row.v) saved = JSON.parse(row.v) || {};
      } catch {}
      const cfg = Object.assign({}, defaults, saved);
      if (!Array.isArray(cfg.days)) cfg.days = defaults.days;
      return send(res, 200, { ok: 1, cfg });
    }

    if (u.pathname === '/api/admin/schedule-config' && req.method === 'POST') {
      if (!isAdmin(req)) throw E(401, 'Yönetici girişi gerekli');
      const raw = await new Promise((resolve, reject) => {
        let d = '';
        req.on('data', ch => { d += ch; if (d.length > 8192) reject(E(413, 'Veri çok büyük')); });
        req.on('end', () => resolve(d));
        req.on('error', reject);
      });
      let b = {};
      try { b = JSON.parse(raw || '{}'); } catch { throw E(400, 'Geçersiz JSON'); }
      const hhmm = (v, fb) => (/^\d{2}:\d{2}$/.test(String(v || '').trim()) ? String(v).trim() : fb);
      const days = Array.isArray(b.days)
        ? Array.from(new Set(b.days.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6))).sort()
        : [0, 1, 2, 3, 4, 5, 6];
      const next = {
        enabled: b.enabled !== false,
        days: days.length ? days : [0, 1, 2, 3, 4, 5, 6],
        matchesPerDay: Math.max(1, Math.min(6, Number(b.matchesPerDay) || 2)),
        slot1Start: hhmm(b.slot1Start, '21:00'),
        slot1End: hhmm(b.slot1End, '21:45'),
        slot2Start: hhmm(b.slot2Start, '21:45'),
        slot2End: hhmm(b.slot2End, '22:30'),
        scoreDeadline: hhmm(b.scoreDeadline, '22:45'),
        waitMinutes: Math.max(5, Math.min(60, Number(b.waitMinutes) || 15)),
        postponeLimit: Math.max(0, Math.min(10, Number(b.postponeLimit) >= 0 ? Number(b.postponeLimit) : 1)),
        forfeitScore: String(b.forfeitScore || '3-0').trim().slice(0, 10) || '3-0',
        disconnectRule: String(b.disconnectRule || '').trim().slice(0, 260) || 'İlk yarıda koparsa kalan süre aynı skorla devam eder; ikinci yarıda koparsa skor korunarak kalan dakika tamamlanır.',
        note: String(b.note || '').trim().slice(0, 260)
      };
      await run(`INSERT INTO ${SETTINGS}(k,v) VALUES('krd_match_schedule_cfg',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify(next));
      return send(res, 200, { ok: 1, cfg: next });
    }

    if (u.pathname === '/api/admin/push-teams' && req.method === 'GET') {
      if (!isAdmin(req)) throw E(401, 'Yönetici girişi gerekli');
      const map = {};
      const bump = (tid, kind) => {
        if (!tid || Number(tid) <= 0) return;
        const k = String(Number(tid));
        if (!map[k]) map[k] = { fcm: 0, web: 0, total: 0 };
        map[k][kind]++;
        map[k].total++;
      };
      const fRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='fcm_tokens'`).catch(() => null);
      try {
        const arr = JSON.parse((fRow && fRow.v) || '[]');
        if (Array.isArray(arr)) arr.forEach(x => bump(x && x.teamId, 'fcm'));
      } catch {}
      const wRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='push_subs'`).catch(() => null);
      try {
        const arr = JSON.parse((wRow && wRow.v) || '[]');
        if (Array.isArray(arr)) arr.forEach(x => bump(x && x.teamId, 'web'));
      } catch {}
      return send(res, 200, { ok: 1, teams: map });
    }
    if (u.pathname === '/api/story-png' && req.method === 'POST') {
      const b = await body(req);
      const dataUrl = String((b && b.dataUrl) || '');
      const filename = String((b && b.filename) || 'krd-pes-ligi.png').replace(/[^a-zA-Z0-9._-]/g, '_');
      if (!/^data:image\/png;base64,/i.test(dataUrl)) throw E(400, 'Geçersiz PNG verisi');
      const b64 = dataUrl.split(',')[1] || '';
      if (!b64 || b64.length > 6e6) throw E(413, 'Görsel çok büyük');
      const buf = Buffer.from(b64, 'base64');
      if (!globalThis.__krdStoryPngCache) globalThis.__krdStoryPngCache = new Map();
      const cache = globalThis.__krdStoryPngCache;
      const now = Date.now();
      for (const [k, v] of cache.entries()) { if (now - v.ts > 300000) cache.delete(k); }
      while (cache.size >= 10) { cache.delete(cache.keys().next().value); }
      const tok = crypto.randomBytes(8).toString('hex');
      const safeName = filename.toLowerCase().endsWith('.png') ? filename : (filename + '.png');
      cache.set(tok, { buf, name: safeName, ts: now });
      return send(res, 200, { ok: 1, url: `/api/story-png/${tok}/${encodeURIComponent(safeName)}` });
    }
    if (u.pathname.startsWith('/api/story-png/') && req.method === 'GET') {
      const parts = u.pathname.split('/');
      const tok = parts[3] || '';
      const cache = globalThis.__krdStoryPngCache;
      const item = cache && cache.get(tok);
      if (!item || (Date.now() - item.ts > 300000)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Süresi doldu veya bulunamadı');
      }
      res.writeHead(200, {
        'Content-Type': 'image/png',
        'Content-Disposition': `attachment; filename="${item.name}"`,
        'Content-Length': item.buf.length,
        'Cache-Control': 'no-store'
      });
      return res.end(item.buf);
    }
    if (u.pathname === '/api/team-avatars' && req.method === 'GET') {
      const aRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='krd_team_avatars'`).catch(() => null);
      let avatars = {};
      try { if (aRow && aRow.v) avatars = JSON.parse(aRow.v) || {}; } catch {}
      return send(res, 200, { ok: 1, avatars });
    }
    if (u.pathname === '/api/admin/team-avatar' && req.method === 'POST') {
      if (!isAdmin(req)) throw E(401, 'Yönetici girişi gerekli');
      const b = await body(req);
      const tid = String(Number(b && b.teamId) || '');
      if (!tid || tid === '0') throw E(400, 'Takım seçilmedi');
      const emoji = String((b && b.emoji) || '').trim().slice(0, 8);
      const rawImg = String((b && b.img) || '').trim();
      let img = '';
      if (rawImg) {
        if (/^https?:\/\//i.test(rawImg)) {
          img = rawImg.slice(0, 500);
        } else if (/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(rawImg) && rawImg.length <= 350000) {
          img = rawImg;
        } else {
          throw E(400, 'Geçersiz veya çok büyük resim');
        }
      }
      const aRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='krd_team_avatars'`).catch(() => null);
      let avatars = {};
      try { if (aRow && aRow.v) avatars = JSON.parse(aRow.v) || {}; } catch {}
      if (!emoji && !img) delete avatars[tid];
      else avatars[tid] = { emoji, img };
      await run(`INSERT INTO ${SETTINGS}(k,v) VALUES('krd_team_avatars',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify(avatars));
      if (typeof notifyClients === 'function') notifyClients();
      return send(res, 200, { ok: 1, avatars });
    }
    if (u.pathname === '/api/reactions' && req.method === 'GET') {
      const rRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='krd_match_reactions'`).catch(() => null);
      let data = {};
      try { if (rRow && rRow.v) data = JSON.parse(rRow.v) || {}; } catch {}
      return send(res, 200, { ok: 1, reactions: data });
    }
    if (u.pathname === '/api/reactions' && req.method === 'POST') {
      const b = await body(req);
      const rawMid = b && (b.matchId ?? b.match_id ?? b.id);
      const midNum = Number(rawMid);
      const mid = (Number.isInteger(midNum) && midNum > 0) ? String(midNum) : '';
      const allowedEmojis = ['🔥', '😱', '🏆', '😂'];
      const emoji = String((b && b.emoji) || '').replace(/\uFE0F/g, '').trim();
      if (!mid || !allowedEmojis.includes(emoji)) throw E(400, 'Geçersiz tepki');
      const rRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='krd_match_reactions'`).catch(() => null);
      let data = {};
      try { if (rRow && rRow.v) data = JSON.parse(rRow.v) || {}; } catch {}
      if (!data[mid] || typeof data[mid] !== 'object') data[mid] = {};
      data[mid][emoji] = Math.min(99999, (Number(data[mid][emoji]) || 0) + 1);
      await run(`INSERT INTO ${SETTINGS}(k,v) VALUES('krd_match_reactions',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify(data));
      return send(res, 200, { ok: 1, matchId: Number(mid), counts: data[mid] });
    }
    if (u.pathname === '/api/admin/report' && req.method === 'GET') {
      if (!isAdmin(req)) throw E(401, 'Yönetici girişi gerekli');
      const [logsRow, pushRow, reactRow, snapRow, teamsRows, matchesRows] = await Promise.all([
        one(`SELECT v FROM ${SETTINGS} WHERE k='admin_logs'`).catch(() => null),
        one(`SELECT v FROM ${SETTINGS} WHERE k='krd_push_history'`).catch(() => null),
        one(`SELECT v FROM ${SETTINGS} WHERE k='krd_match_reactions'`).catch(() => null),
        one(`SELECT v FROM ${SETTINGS} WHERE k='krd_admin_snapshots'`).catch(() => null),
        q(`SELECT id, name, short, color FROM ${TEAMS} ORDER BY id ASC`).catch(() => []),
        q(`SELECT id, home_id, away_id, hs, aws, played FROM ${MATCHES}`).catch(() => [])
      ]);
      let logs = [], pushHist = [], reactions = {}, snaps = [];
      try { if (logsRow && logsRow.v) logs = JSON.parse(logsRow.v) || []; } catch {}
      try { if (pushRow && pushRow.v) pushHist = JSON.parse(pushRow.v) || []; } catch {}
      try { if (reactRow && reactRow.v) reactions = JSON.parse(reactRow.v) || {}; } catch {}
      try { if (snapRow && snapRow.v) snaps = JSON.parse(snapRow.v) || []; } catch {}
      if (!Array.isArray(logs)) logs = [];
      if (!Array.isArray(pushHist)) pushHist = [];
      if (!Array.isArray(snaps)) snaps = [];
      if (!reactions || typeof reactions !== 'object') reactions = {};

      let totalSent = 0, totalTargets = 0, totalExpired = 0;
      for (const p of pushHist) {
        totalSent += Number(p.sent || 0);
        totalTargets += Number(p.total || 0);
        totalExpired += Number(p.expired || 0);
      }
      const successRate = totalTargets > 0 ? Math.round((totalSent / totalTargets) * 100) : (pushHist.length ? 0 : 100);

      const mById = new Map();
      const statsMap = new Map();
      for (const t of teamsRows) {
        statsMap.set(Number(t.id), {
          id: Number(t.id),
          name: t.name,
          short: t.short || '',
          color: t.color || '#38bdf8',
          played: 0,
          remaining: 0,
          goalsFor: 0,
          goalsAgainst: 0,
          reactions: 0
        });
      }
      for (const m of matchesRows) {
        mById.set(Number(m.id), m);
        const h = statsMap.get(Number(m.home_id));
        const a = statsMap.get(Number(m.away_id));
        if (m.played) {
          if (h) { h.played++; h.goalsFor += Number(m.hs) || 0; h.goalsAgainst += Number(m.aws) || 0; }
          if (a) { a.played++; a.goalsFor += Number(m.aws) || 0; a.goalsAgainst += Number(m.hs) || 0; }
        } else {
          if (h) h.remaining++;
          if (a) a.remaining++;
        }
      }
      for (const [midKey, emObj] of Object.entries(reactions)) {
        const m = mById.get(Number(midKey));
        if (!m || !emObj || typeof emObj !== 'object') continue;
        const cnt = Object.values(emObj).reduce((s, v) => s + (Number(v) || 0), 0);
        const h = statsMap.get(Number(m.home_id));
        const a = statsMap.get(Number(m.away_id));
        if (h) h.reactions += cnt;
        if (a) a.reactions += cnt;
      }
      const teamActivity = Array.from(statsMap.values())
        .map(t => ({ ...t, score: t.played * 3 + t.goalsFor + t.reactions * 2 }))
        .sort((a, b) => b.score - a.score || b.played - a.played || b.goalsFor - a.goalsFor);

      return send(res, 200, {
        ok: 1,
        recentLogs: logs.slice(0, 10),
        pushStats: {
          totalPushes: pushHist.length,
          totalSent,
          totalTargets,
          totalExpired,
          successRate,
          recentPushes: pushHist.slice(0, 5)
        },
        teamActivity,
        snapshotCount: snaps.length
      });
    }
    if (u.pathname === '/api/admin/snapshots' && req.method === 'GET') {
      if (!isAdmin(req)) throw E(401, 'Yönetici girişi gerekli');
      const sRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='krd_admin_snapshots'`).catch(() => null);
      let list = [];
      try { if (sRow && sRow.v) list = JSON.parse(sRow.v) || []; } catch {}
      const meta = Array.isArray(list) ? list.map(x => ({
        id: x.id,
        label: x.label,
        ts: x.ts,
        matchCount: Array.isArray(x.matches) ? x.matches.length : 0,
        penaltyCount: Array.isArray(x.penalties) ? x.penalties.length : 0
      })) : [];
      return send(res, 200, { ok: 1, snapshots: meta });
    }
    if (u.pathname === '/api/admin/snapshots' && req.method === 'POST') {
      if (!isAdmin(req)) throw E(401, 'Yönetici girişi gerekli');
      const b = await body(req);
      const label = clean(String((b && b.label) || 'Otomatik Yedek')).slice(0, 80);
      const mRows = await q(`SELECT id, hs, aws, played, note FROM ${MATCHES} ORDER BY id ASC`);
      const pRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='penalties'`).catch(() => null);
      let penalties = [];
      try { if (pRow && pRow.v) penalties = JSON.parse(pRow.v) || []; } catch {}
      const sRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='krd_admin_snapshots'`).catch(() => null);
      let list = [];
      try { if (sRow && sRow.v) list = JSON.parse(sRow.v) || []; } catch {}
      if (!Array.isArray(list)) list = [];
      const snap = {
        id: String(Date.now()),
        label,
        ts: new Date().toISOString(),
        matches: (mRows || []).map(m => ({ id: Number(m.id), hs: Number(m.hs) || 0, aws: Number(m.aws) || 0, played: Number(m.played) ? 1 : 0, note: String(m.note || '') })),
        penalties: Array.isArray(penalties) ? penalties : []
      };
      list.unshift(snap);
      list = list.slice(0, 8);
      await run(`INSERT INTO ${SETTINGS}(k,v) VALUES('krd_admin_snapshots',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify(list));
      return send(res, 200, { ok: 1, snapshot: { id: snap.id, label: snap.label, ts: snap.ts, matchCount: snap.matches.length, penaltyCount: snap.penalties.length } });
    }
    if (u.pathname === '/api/admin/snapshots/restore' && req.method === 'POST') {
      if (!isAdmin(req)) throw E(401, 'Yönetici girişi gerekli');
      const b = await body(req);
      const sid = String((b && b.id) || '');
      const sRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='krd_admin_snapshots'`).catch(() => null);
      let list = [];
      try { if (sRow && sRow.v) list = JSON.parse(sRow.v) || []; } catch {}
      const snap = Array.isArray(list) ? list.find(x => String(x.id) === sid) : null;
      if (!snap) throw E(404, 'Yedek bulunamadı');
      await tx(async t => {
        for (const m of (snap.matches || [])) {
          await t.run(`UPDATE ${MATCHES} SET hs=$1, aws=$2, played=$3, note=$4 WHERE id=$5`, Number(m.hs) || 0, Number(m.aws) || 0, Number(m.played) ? 1 : 0, String(m.note || ''), Number(m.id));
        }
        await t.run(`DELETE FROM ${SETTINGS} WHERE k='penalties'`);
        await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('penalties',$1)`, JSON.stringify(Array.isArray(snap.penalties) ? snap.penalties : []));
      });
      if (typeof notifyClients === 'function') notifyClients();
      return send(res, 200, { ok: 1, restored: snap.label });
    }
    if (u.pathname === '/api/admin/reminders' && req.method === 'GET') {
      if (!isAdmin(req)) throw E(401, 'Yönetici girişi gerekli');
      const rRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='krd_reminder_cfg'`).catch(() => null);
      let cfg = { enabled: false, hour: 20, lastSentDate: '' };
      try { if (rRow && rRow.v) cfg = Object.assign(cfg, JSON.parse(rRow.v)); } catch {}
      return send(res, 200, { ok: 1, ...cfg });
    }
    if (u.pathname === '/api/admin/reminders' && req.method === 'POST') {
      if (!isAdmin(req)) throw E(401, 'Yönetici girişi gerekli');
      const b = await body(req);
      const rRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='krd_reminder_cfg'`).catch(() => null);
      let prev = { enabled: false, hour: 20, lastSentDate: '' };
      try { if (rRow && rRow.v) prev = Object.assign(prev, JSON.parse(rRow.v)); } catch {}
      const cfg = {
        enabled: Boolean(b && b.enabled),
        hour: Math.max(0, Math.min(23, Number(b && b.hour !== undefined ? b.hour : prev.hour) || 20)),
        lastSentDate: String(prev.lastSentDate || '')
      };
      await run(`INSERT INTO ${SETTINGS}(k,v) VALUES('krd_reminder_cfg',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify(cfg));
      return send(res, 200, { ok: 1, ...cfg });
    }
    if (u.pathname === '/api/cron/reminders' && req.method === 'GET') {
      const rRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='krd_reminder_cfg'`).catch(() => null);
      let cfg = { enabled: false, hour: 20, lastSentDate: '' };
      try { if (rRow && rRow.v) cfg = Object.assign(cfg, JSON.parse(rRow.v)); } catch {}
      if (!cfg.enabled) return send(res, 200, { ok: 1, skipped: 'disabled' });
      const nowParts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hour12: false }).formatToParts(new Date());
      const part = k => (nowParts.find(p => p.type === k) || {}).value || '';
      const todayTR = `${part('year')}-${part('month')}-${part('day')}`;
      const hourTR = Number(part('hour')) % 24;
      if (hourTR !== Number(cfg.hour)) return send(res, 200, { ok: 1, skipped: 'hour_mismatch', hourTR, targetHour: cfg.hour });
      if (cfg.lastSentDate === todayTR) return send(res, 200, { ok: 1, skipped: 'already_sent', todayTR });
      const unplayed = await q(`SELECT id, week FROM ${MATCHES} WHERE played=0`);
      if (!unplayed || !unplayed.length) return send(res, 200, { ok: 1, skipped: 'no_unplayed_matches' });
      cfg.lastSentDate = todayTR;
      await run(`INSERT INTO ${SETTINGS}(k,v) VALUES('krd_reminder_cfg',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify(cfg));
      const pushRes = await sendPushAll({
        title: '⏰ Maç Hatırlatması — KRD Ligi',
        body: `Oynanmayı bekleyen ${unplayed.length} maç var! Fikstürü kontrol edip skorları tamamlayalım.`,
        url: '/#fikstur',
        target: 'all'
      });
      return send(res, 200, { ok: 1, sent: true, unplayed: unplayed.length, pushRes });
    }
    if ((u.pathname === '/api/push/key' || u.pathname === '/api/push/vapid') && req.method === 'GET') {
      if (!VAPID_PUBLIC) await initPush().catch(() => {});
      return send(res, 200, { publicKey: VAPID_PUBLIC });
    }

    if (u.pathname === '/api/push/subscribe' && req.method === 'POST') {
      const raw = await new Promise((resolve, reject) => {
        let d = '';
        req.on('data', ch => { d += ch; if (d.length > 32768) reject(E(413, 'Veri çok büyük')); });
        req.on('end', () => resolve(d));
        req.on('error', reject);
      });
      let b = {};
      try { b = JSON.parse(raw || '{}'); } catch { throw E(400, 'Geçersiz JSON'); }
      const sub = (b && b.subscription) ? b.subscription : b;
      const oldEndpoint = String((b && b.oldEndpoint) || '').trim();
      let reqTeamId = (b && Number(b.teamId) > 0) ? Number(b.teamId) : null;
      if (!reqTeamId && b && b.teamName) {
        const tRow = await one(`SELECT id FROM ${TEAMS} WHERE LOWER(name)=LOWER($1) LIMIT 1`, String(b.teamName).trim()).catch(() => null);
        if (tRow && Number(tRow.id) > 0) reqTeamId = Number(tRow.id);
      }
      if (!sub || !sub.endpoint || !sub.keys) throw E(400, 'Geçersiz abonelik');
      const subCount = await tx(async t => {
        await t.run('SELECT pg_advisory_xact_lock(724120)');
        const row = await t.one(`SELECT v FROM ${SETTINGS} WHERE k='push_subs'`);
        let subs = [];
        try { subs = JSON.parse((row && row.v) || '[]'); } catch { subs = []; }
        if (!Array.isArray(subs)) subs = [];
        const previous = subs.find(x => pushSubscriptionOf(x) && pushSubscriptionOf(x).endpoint === sub.endpoint);
        const hasPreferences = b && b.preferences && typeof b.preferences === 'object';
        const preferences = normalizePushPreferences(hasPreferences ? b.preferences : (previous && previous.preferences));
        subs = subs.filter(x => {
          const s = pushSubscriptionOf(x);
          if (!s || !s.endpoint) return false;
          if (s.endpoint === sub.endpoint) return false;
          if (oldEndpoint && s.endpoint === oldEndpoint) return false;
          return true;
        });
        const finalTeamId = reqTeamId !== null ? reqTeamId : (previous && Number(previous.teamId) > 0 ? Number(previous.teamId) : null);
        subs.push({ subscription: sub, preferences, teamId: finalTeamId });
        if (subs.length > 200) subs = subs.slice(-200);
        await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('push_subs',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, JSON.stringify(subs));
        return subs.length;
      });
      return send(res, 200, { ok: 1, count: subCount });
    }

    if (u.pathname === '/api/chat' && req.method === 'GET') {
      const cid = clean(u.searchParams.get('cid') || '').slice(0, 40);
      const cname = clean(u.searchParams.get('name') || '').slice(0, 24);
      if (cid) chatOnline.set(cid, { name: cname || 'Misafir', lastSeen: Date.now() });
      const row = await one(`SELECT v FROM ${SETTINGS} WHERE k='chat_msgs'`);
      let msgs = [];
      try { msgs = JSON.parse((row && row.v) || '[]'); } catch { msgs = []; }
      const safeMsgs = (Array.isArray(msgs) ? msgs : []).map(({ ip, ...rest }) => rest);
      const pinRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='chat_pinned'`);
      const pinned = pinRow ? (pinRow.v || '') : '';
      let bans = [], mutes = [];
      if (isAdmin(req)) {
        const banRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='chat_bans'`);
        try { bans = JSON.parse((banRow && banRow.v) || '[]'); } catch { bans = []; }
        const muteRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='chat_mutes'`);
        try { mutes = JSON.parse((muteRow && muteRow.v) || '[]'); } catch { mutes = []; }
      }
      return send(res, 200, { messages: safeMsgs, online: getActiveChatUsers(), pinned, bans: Array.isArray(bans) ? bans : [], mutes: Array.isArray(mutes) ? mutes : [] });
    }

    if (u.pathname === '/api/chat' && req.method === 'POST') {
      const raw = await new Promise((resolve, reject) => {
        let d = '';
        req.on('data', ch => { d += ch; if (d.length > 16384) reject(E(413, 'Veri çok büyük')); });
        req.on('end', () => resolve(d));
        req.on('error', reject);
      });
      let b = {};
      try { b = JSON.parse(raw || '{}'); } catch { throw E(400, 'Geçersiz JSON'); }
      const user = clean(String(b.user || '')).slice(0, 24);
      const text = clean(String(b.text || '')).slice(0, 240);
      const cid = clean(String(b.cid || '')).slice(0, 40);
      const clientIp = (typeof krdGetIp === 'function' ? krdGetIp(req) : req.socket.remoteAddress) || '';
      if (!user || !text) throw E(400, 'İsim ve mesaj gerekli');
      if (text.length > 220) throw E(400, 'Mesaj en fazla 220 karakter olabilir');
      if (/(.)\1{9,}/.test(text)) throw E(400, 'Spam karakter tekrarı engellendi');

      const adm = isAdmin(req);
      if (!adm) {
        const muteRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='chat_mutes'`);
        let mutes = [];
        try { mutes = JSON.parse((muteRow && muteRow.v) || '[]'); } catch { mutes = []; }
        if (Array.isArray(mutes) && mutes.some(x => (cid && x.cid === cid) || (clientIp && x.ip === clientIp))) {
          throw E(403, 'Sohbette sessize alındınız. Mesaj gönderemezsiniz.');
        }
        const banRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='chat_bans'`);
        let bans = [];
        try { bans = JSON.parse((banRow && banRow.v) || '[]'); } catch { bans = []; }
        if (Array.isArray(bans) && bans.some(x => (cid && x.cid === cid) || (clientIp && x.ip === clientIp))) {
          throw E(403, 'Sohbetten engellendiniz.');
        }
      }

      if (cid) chatOnline.set(cid, { name: user, lastSeen: Date.now() });

      const row = await one(`SELECT v FROM ${SETTINGS} WHERE k='chat_msgs'`);
      let msgs = [];
      try { msgs = JSON.parse((row && row.v) || '[]'); } catch { msgs = []; }
      if (!Array.isArray(msgs)) msgs = [];

      if (!adm && msgs.length) {
        const myRec = msgs.filter(m => (cid && m.cid === cid) || (!m.cid && m.user.toLowerCase() === user.toLowerCase()));
        const lastM = myRec[myRec.length - 1];
        if (lastM) {
          const diff = Date.now() - new Date(lastM.time || 0).getTime();
          if (diff < 3000) throw E(429, 'Çok hızlı mesaj gönderiyorsunuz (3 sn bekleyin).');
          if (lastM.text.trim().toLowerCase() === text.trim().toLowerCase() && diff < 60000) {
            throw E(429, 'Aynı mesajı art arda gönderemezsiniz.');
          }
        }
      }

      msgs.push({ id: Date.now() + '_' + Math.random().toString(36).slice(2, 6), cid, ip: clientIp, user, text, time: new Date().toISOString(), admin: adm });
      if (msgs.length > 60) msgs = msgs.slice(-60);

      await tx(async t => {
        await t.run(`DELETE FROM ${SETTINGS} WHERE k='chat_msgs'`);
        await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('chat_msgs',$1)`, JSON.stringify(msgs));
      });
      send(res, 200, { ok: 1, messages: msgs, online: getActiveChatUsers() });
      notifyClients();
      return;
    }

    if (u.pathname === '/api/chat/admin-manage' && req.method === 'POST') {
      if (!isAdmin(req)) throw E(401, 'Yönetici yetkisi gerekli');
      const raw = await new Promise((resolve, reject) => {
        let d = '';
        req.on('data', ch => { d += ch; if (d.length > 16384) reject(E(413, 'Veri çok büyük')); });
        req.on('end', () => resolve(d));
        req.on('error', reject);
      });
      const b = JSON.parse(raw || '{}');

      if (b.action === 'pin') {
        const pinText = clean(String(b.text || '')).slice(0, 220);
        await tx(async t => {
          await t.run(`DELETE FROM ${SETTINGS} WHERE k='chat_pinned'`);
          if (pinText) await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('chat_pinned',$1)`, pinText);
        });
        send(res, 200, { ok: 1, pinned: pinText });
        notifyClients();
        return;
      }

      if (b.action === 'edit') {
        const newText = clean(String(b.text || '')).slice(0, 220);
        if (!b.id || !newText) throw E(400, 'Mesaj ID ve yeni metin gerekli');
        const row = await one(`SELECT v FROM ${SETTINGS} WHERE k='chat_msgs'`);
        let msgs = [];
        try { msgs = JSON.parse((row && row.v) || '[]'); } catch { msgs = []; }
        msgs = (Array.isArray(msgs) ? msgs : []).map(m => m.id === b.id ? { ...m, text: newText, edited: true } : m);
        await tx(async t => {
          await t.run(`DELETE FROM ${SETTINGS} WHERE k='chat_msgs'`);
          await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('chat_msgs',$1)`, JSON.stringify(msgs));
        });
        send(res, 200, { ok: 1, messages: msgs });
        notifyClients();
        return;
      }

      if (b.action === 'mute') {
        const msgRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='chat_msgs'`);
        let msgs = [];
        try { msgs = JSON.parse((msgRow && msgRow.v) || '[]'); } catch { msgs = []; }
        const tm = msgs.find(m => m.id === b.msgId);
        if (tm && !tm.admin) {
          const muteRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='chat_mutes'`);
          let mutes = [];
          try { mutes = JSON.parse((muteRow && muteRow.v) || '[]'); } catch { mutes = []; }
          if (!Array.isArray(mutes)) mutes = [];
          if (!mutes.some(x => (tm.cid && x.cid === tm.cid) || (tm.ip && x.ip === tm.ip))) {
            mutes.push({ cid: tm.cid || '', ip: tm.ip || '', user: tm.user || 'Kullanıcı', at: new Date().toISOString() });
          }
          await tx(async t => {
            await t.run(`DELETE FROM ${SETTINGS} WHERE k='chat_mutes'`);
            await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('chat_mutes',$1)`, JSON.stringify(mutes));
          });
        }
        send(res, 200, { ok: 1 });
        notifyClients();
        return;
      }

      if (b.action === 'unmute') {
        const muteRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='chat_mutes'`);
        let mutes = [];
        try { mutes = JSON.parse((muteRow && muteRow.v) || '[]'); } catch { mutes = []; }
        mutes = (Array.isArray(mutes) ? mutes : []).filter((_, idx) => idx !== Number(b.index));
        await tx(async t => {
          await t.run(`DELETE FROM ${SETTINGS} WHERE k='chat_mutes'`);
          await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('chat_mutes',$1)`, JSON.stringify(mutes));
        });
        send(res, 200, { ok: 1, mutes });
        notifyClients();
        return;
      }

      if (b.action === 'unban') {
        const banRow = await one(`SELECT v FROM ${SETTINGS} WHERE k='chat_bans'`);
        let bans = [];
        try { bans = JSON.parse((banRow && banRow.v) || '[]'); } catch { bans = []; }
        bans = (Array.isArray(bans) ? bans : []).filter((_, idx) => idx !== Number(b.index));
        await tx(async t => {
          await t.run(`DELETE FROM ${SETTINGS} WHERE k='chat_bans'`);
          await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('chat_bans',$1)`, JSON.stringify(bans));
        });
        send(res, 200, { ok: 1, bans });
        notifyClients();
        return;
      }
    }

    if (u.pathname === '/api/chat/delete' && req.method === 'POST') {
      if (!isAdmin(req)) throw E(401, 'Yönetici yetkisi gerekli');
      const raw = await new Promise((resolve, reject) => {
        let d = '';
        req.on('data', ch => { d += ch; if (d.length > 8192) reject(E(413, 'Veri çok büyük')); });
        req.on('end', () => resolve(d));
        req.on('error', reject);
      });
      let b = {};
      try { b = JSON.parse(raw || '{}'); } catch { throw E(400, 'Geçersiz JSON'); }
      let msgs = [];
      if (!b.clearAll) {
        const row = await one(`SELECT v FROM ${SETTINGS} WHERE k='chat_msgs'`);
        try { msgs = JSON.parse((row && row.v) || '[]'); } catch { msgs = []; }
        msgs = Array.isArray(msgs) ? msgs.filter(m => m.id !== b.id) : [];
      }
      await tx(async t => {
        await t.run(`DELETE FROM ${SETTINGS} WHERE k='chat_msgs'`);
        await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('chat_msgs',$1)`, JSON.stringify(msgs));
      });
      send(res, 200, { ok: 1, messages: msgs });
      notifyClients();
      return;
    }

    if (u.pathname === '/api/events' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no'
      });
      res.write('retry: 4000\n: connected\n\n');
      sseClients.add(res);
      const hb = setInterval(() => {
        try { res.write(': ping\n\n'); } catch { clearInterval(hb); }
      }, 20000);
      const maxLife = setTimeout(() => {
        clearInterval(hb);
        sseClients.delete(res);
        try { res.end(); } catch {}
      }, 55000);
      res.on('close', () => {
        clearInterval(hb);
        clearTimeout(maxLife);
        sseClients.delete(res);
      });
      return;
    }

    if (u.pathname === '/api/admin/extras' && req.method === 'POST') {
      if (!isAdmin(req)) throw E(401, 'Yetkisiz');
      const raw = await new Promise((resolve, reject) => {
        let d = '';
        req.on('data', ch => { d += ch; if (d.length > 65536) reject(E(413, 'Veri çok büyük')); });
        req.on('end', () => resolve(d));
        req.on('error', reject);
      });
      let b = {};
      try { b = JSON.parse(raw || '{}'); } catch { throw E(400, 'Geçersiz JSON'); }
      const allowed = ['playoff_cfg', 'custom_news'];
      const key = String(b.key || '');
      if (!allowed.includes(key)) throw E(400, 'Geçersiz ayar anahtarı');
      const val = typeof b.value === 'string' ? b.value : JSON.stringify(b.value ?? {});
      await tx(async t => {
        await t.run(`DELETE FROM ${SETTINGS} WHERE k=$1`, key);
        await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES($1,$2)`, key, val);
      });
      send(res, 200, { ok: 1 });
      notifyClients();
      if (key === 'custom_news') {
        try {
          const nw = typeof b.value === 'string' ? JSON.parse(b.value) : b.value;
          if (nw && nw.text) sendPushAll({ title: `📰 ${nw.tag || 'SON DAKİKA'} — KRD Ligi`, body: String(nw.text).slice(0, 140) });
        } catch {}
      }
      return;
    }

    if (u.pathname === '/api/predictions' && req.method === 'POST') {
      global.__predRate = global.__predRate || new Map();
      const _pIp = (typeof krdGetIp === 'function' ? krdGetIp(req) : req.socket.remoteAddress) || 'unknown';
      const _pNow = Date.now();
      const _pRec = global.__predRate.get(_pIp) || { n: 0, t: _pNow };
      if (_pNow - _pRec.t > 60000) { _pRec.n = 0; _pRec.t = _pNow; }
      _pRec.n++;
      global.__predRate.set(_pIp, _pRec);
      if (_pRec.n > 15) throw E(429, 'Çok fazla tahmin gönderildi, 1 dakika bekleyin');

      const raw = await new Promise((resolve, reject) => {
        let d = '';
        req.on('data', ch => { d += ch; if (d.length > 32768) reject(E(413, 'Veri çok büyük')); });
        req.on('end', () => resolve(d));
        req.on('error', reject);
      });
      let b = {};
      try { b = JSON.parse(raw || '{}'); } catch { throw E(400, 'Geçersiz JSON'); }
      const mid = String(parseInt(b.match_id, 10) || '');
      const user = clean(String(b.user || '')).slice(0, 24);
      const pick = String(b.pick || '');
      if (!mid || !user) throw E(400, 'İsim ve maç bilgisi gerekli');
      if (!['H', 'D', 'A', ''].includes(pick)) throw E(400, 'Geçersiz tahmin');
      const s = await settings();
      let preds = {};
      try { preds = JSON.parse(s.predictions || '{}') || {}; } catch { preds = {}; }
      if (!preds[mid] || typeof preds[mid] !== 'object') preds[mid] = {};
      if (pick === '') delete preds[mid][user];
      else preds[mid][user] = pick;
      await tx(async t => {
        await t.run(`DELETE FROM ${SETTINGS} WHERE k='predictions'`);
        await t.run(`INSERT INTO ${SETTINGS}(k,v) VALUES('predictions',$1)`, JSON.stringify(preds));
      });
      send(res, 200, { ok: 1, predictions: preds });
      notifyClients();
      return;
    }

    if (u.pathname.startsWith('/api/')) {
      await api(req, res, u);
      if (req.method !== 'GET') notifyClients();
      return;
    }

    let reqPath = '/';
    try { reqPath = decodeURIComponent(u.pathname); } catch { reqPath = u.pathname; }
    let f = path.normalize(path.join(PUB, reqPath === '/' ? 'index.html' : reqPath));
    if (!f.startsWith(PUB) || !fs.existsSync(f) || !fs.statSync(f).isFile()) {
      if (reqPath.startsWith('/music/') || reqPath.startsWith('/ost/')) { res.writeHead(404, { 'Cache-Control': 'public, max-age=86400' }); return res.end('Muzik kaldirildi'); }
      f = path.join(PUB, 'index.html');
    }
    if (path.basename(f) === 'index.html') {
      const html = fs.readFileSync(f, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(html);
      return;
    }
    const ext = path.extname(f).toLowerCase();
    const mimeType = MIME[ext] || 'application/octet-stream';
    if (ext === '.mp3' || ext === '.ogg' || ext === '.wav' || ext === '.m4a') {
      const stat = fs.statSync(f);
      const total = stat.size;
      const range = req.headers.range;
      if (range) {
        const parts = range.replace(/bytes=/, '').split('-');
        const start = parseInt(parts[0], 10) || 0;
        const end = parts[1] ? Math.min(parseInt(parts[1], 10), total - 1) : total - 1;
        res.writeHead(206, {
          'Content-Range': 'bytes ' + start + '-' + end + '/' + total,
          'Accept-Ranges': 'bytes',
          'Content-Length': (end - start) + 1,
          'Content-Type': mimeType,
          'Cache-Control': 'public, max-age=3600'
        });
        fs.createReadStream(f, { start, end }).on('error', () => res.destroy()).pipe(res);
      } else {
        res.writeHead(200, {
          'Content-Length': total,
          'Accept-Ranges': 'bytes',
          'Content-Type': mimeType,
          'Cache-Control': 'public, max-age=3600'
        });
        fs.createReadStream(f).on('error', () => res.destroy()).pipe(res);
      }
      return;
    }
    const base = path.basename(f);
    let cacheControl = 'public, max-age=86400';
    if (base === 'sw.js') {
      cacheControl = 'no-cache, must-revalidate';
    } else if (['.css', '.js', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.ico', '.woff', '.woff2'].includes(ext)) {
      cacheControl = 'public, max-age=604800, immutable';
    }
    res.writeHead(200, { 'Content-Type': mimeType, 'Cache-Control': cacheControl });
    fs.createReadStream(f).on('error', () => res.destroy()).pipe(res);
  } catch (e) {
    const mine = Number.isInteger(e.code);
    if (!mine) {
      console.error(e);
      sendSiteErrorEmail('Sunucu Hatası', e && e.message ? e.message : String(e), String(req.url || '').split('?')[0]).catch(() => {});
    }
    if (!res.headersSent) send(res, mine ? e.code : 500, { error: mine ? e.message : 'Sunucu hatası' });
  }
  } catch (e) {
    console.error('İstek işleme hatası:', e);
    const requestPath = String(req.url || '').split('?')[0];
    const status = Number.isInteger(e.statusCode) ? e.statusCode : Number.isInteger(e.code) ? e.code : 500;
    if (status >= 500) sendSiteErrorEmail('İstek Hatası', e && e.message ? e.message : String(e), requestPath).catch(() => {});
    if (!res.headersSent && !res.writableEnded) {
      send(res, status, { error: e.message || (requestPath.startsWith('/api/') ? 'API isteği başarısız' : 'Sunucu hatası') });
    }
  }
});

(async () => {
  try {
    await init(); SECRET = await loadSecret(); await initPush();
    if (await needsSetup()) {
      const code = await getOrCreateSetupCode();
      console.log(`\n>>> YÖNETİCİ KURULUM KODU (sabit): ${code}\n>>> Gizli yönetici adresinde bu kodla ana yönetici şifresini belirle.\n`);
    }
  } catch (e) { console.error('Veritabanı başlatılamadı:', e.message); }
  
// krdMapGc2026: Bellek Map temizligi (10 dakikada bir)
setInterval(() => {
  try {
    const now = Date.now();
    for (const m of [global.__krdAiCache, global.__krdAiRate, global.__predRate]) {
      if (m && typeof m.entries === 'function') {
        if (m.size > 1000) m.clear();
        else {
          for (const [k, v] of m.entries()) {
            const exp = v && (v.exp || v.expiresAt || v.resetAt || (v.ts && v.ts + 600000));
            if (exp && exp < now) m.delete(k);
          }
        }
      }
    }
  } catch (_) {}
}, 600000).unref();

if (!process.env.VERCEL) {
  server.listen(PORT, () => console.log(`KRD Ligi: http://localhost:${PORT}`));
}
})();
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { server.close(); pool.end().finally(() => process.exit(0)); });
module.exports = server;

