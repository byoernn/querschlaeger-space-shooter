// Kopie von createDiag(), saveFile() und openFile() aus byoernn/truegames-core 0.14.0 (Commit ec355a1), Dateien
// src/shared/diag.js, src/client/files.js und src/client/diag.js, ohne Build-Schritt zu einem Skript zusammengefügt.
// Nicht hier ändern: Änderungen im Kern machen und die Kopie neu erzeugen (docs/architektur.md, Kapitel 8).
// Stellt window.TGDiag = { createDiag, redact, saveFile, openFile, CORE_VERSION } bereit.
(function () {
'use strict';
const CORE_VERSION = '0.14.0';
// Diagnose (docs/diagnose.md): Datenmodell, Schwärzung und Prüfung als reine Funktionen.
// Client (createDiag) und Collector (truegames-diag) nutzen dieselben Regeln.

const DIAG_SCOPE = { name: 'truegames.diag', version: '1' };
const DIAG_LIMITS = { bytes: 64 * 1024, records: 200, body: 2048, stack: 4096, attr: 256 };
const RUN_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const SEVERITY = { DEBUG: 5, INFO: 9, WARN: 13, ERROR: 17, FATAL: 21 };

/** Erlaubte Attribute der LogRecords (3.4). Alle anderen fallen weg. */
const RECORD_KEYS = new Set([
  'event.name', 'code.filepath', 'code.lineno', 'code.column', 'exception.type', 'exception.stacktrace',
  'url.path', 'http.request.method', 'http.response.status_code',
  'truegames.metric.name', 'truegames.metric.value', 'truegames.metric.unit',
  'truegames.tag', 'truegames.entry_id', 'truegames.room.mode', 'user_agent.original',
]);
/** Erlaubte Attribute der Resource (3.2). */
const RESOURCE_KEYS = new Set([
  'service.name', 'service.version', 'truegames.run', 'truegames.core.version',
  'os.version', 'device.model.name', 'webview.version', 'browser.language', 'session.id',
]);

function isRun(v) { return typeof v === 'string' && /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{10}$/.test(v); }

function newRun(rand = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  const b = rand(10);
  let s = '';
  for (let i = 0; i < 10; i++) s += RUN_ALPHABET[b[i] % RUN_ALPHABET.length];
  return s;
}

/** Schwärzung eines Strings (Kapitel 4). max: höchste Länge danach. */
function redact(text, max = DIAG_LIMITS.attr) {
  let s = String(text ?? '');
  // 6. Textprobe der App: text=N "…" → text=N
  s = s.replace(/(text=\d+)\s*"[^"]*"?/g, '$1');
  // 3. Partie-Codes
  s = s.replace(/(#\/spiel\/)[A-Za-z0-9]{6}\b/g, '$1[code]');
  s = s.replace(/([?&]code=)[^&#\s"']*/gi, '$1[code]');
  // 1. URLs: Query und Fragment weg; Hash-Route nur bis zum ersten ?
  s = s.replace(/\b((?:https?|wss?):\/\/[^\s"'<>?#]*)(#[^\s"'<>?]*)?[?#][^\s"'<>]*/gi, (_, base, hash) => base + (hash || ''));
  s = s.replace(/(#\/[^\s"'<>?]*)\?[^\s"'<>]*/g, '$1');
  // 2. Tokens
  s = s.replace(/\bBearer\s+[^\s"',;]+/gi, 'Bearer [redacted]');
  s = s.replace(/\b[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]{8,})?\b/g, '[redacted]');
  s = s.replace(/[A-Za-z0-9_-]{33,}/g, '[redacted]');
  // 4. Länge
  if (s.length > max) s = s.slice(0, max - 1) + '…';
  return s;
}

function attrValue(v) {
  if (!v || typeof v !== 'object') return undefined;
  if (typeof v.stringValue === 'string') return v.stringValue;
  if (v.intValue !== undefined && /^-?\d{1,15}$/.test(String(v.intValue))) return Number(v.intValue);
  if (typeof v.doubleValue === 'number' && Number.isFinite(v.doubleValue)) return v.doubleValue;
  if (typeof v.boolValue === 'boolean') return v.boolValue;
  return undefined;
}

function cleanAttrs(list, allowed) {
  const out = {};
  if (!Array.isArray(list)) return out;
  for (const a of list.slice(0, 40)) {
    if (!a || typeof a.key !== 'string' || !allowed.has(a.key)) continue;
    const v = attrValue(a.value);
    if (v === undefined) continue;
    out[a.key] = typeof v === 'string' ? redact(v, a.key === 'exception.stacktrace' ? DIAG_LIMITS.stack : DIAG_LIMITS.attr) : v;
  }
  return out;
}

function severityOf(r) {
  const t = String(r.severityText || '').toUpperCase();
  if (SEVERITY[t]) return t;
  const n = Number(r.severityNumber) || 9;
  return n >= 21 ? 'FATAL' : n >= 17 ? 'ERROR' : n >= 13 ? 'WARN' : n >= 9 ? 'INFO' : 'DEBUG';
}

/**
 * Prüft eine OTLP-Sendung und liefert flache, geschwärzte Einträge.
 * @param {object} payload  ExportLogsServiceRequest (JSON)
 * @param {object} opts
 * @param {Set<string>} opts.services  erlaubte service.name
 * @param {string} [opts.service]      erzwingt service.name (Spiel-Worker)
 * @param {number} [opts.now]
 * @returns {{ ok: true, run, service, version, resource, records: object[], rejected: number } | { ok: false, error }}
 */
function normalize(payload, { services, service: forced, now = Date.now() } = {}) {
  const rl = payload?.resourceLogs;
  if (!Array.isArray(rl) || rl.length === 0 || rl.length > 10) return { ok: false, error: 'invalid' };
  let run = null; let service = null; let version = null; let resource = null;
  const records = [];
  let rejected = 0; let total = 0;
  for (const block of rl) {
    const res = cleanAttrs(block?.resource?.attributes, RESOURCE_KEYS);
    if (forced) res['service.name'] = forced;
    if (!isRun(res['truegames.run'])) return { ok: false, error: 'bad_run' };
    if (typeof res['service.name'] !== 'string' || !(services?.has(res['service.name']))) return { ok: false, error: 'bad_service' };
    if (typeof res['service.version'] !== 'string' || !res['service.version']) return { ok: false, error: 'bad_version' };
    if (run && (run !== res['truegames.run'] || service !== res['service.name'])) return { ok: false, error: 'mixed' };
    run = res['truegames.run']; service = res['service.name']; version = res['service.version']; resource = res;
    for (const sl of Array.isArray(block.scopeLogs) ? block.scopeLogs : []) {
      for (const r of Array.isArray(sl?.logRecords) ? sl.logRecords : []) {
        if (++total > DIAG_LIMITS.records) return { ok: false, error: 'too_many' };
        if (!r || typeof r !== 'object') { rejected++; continue; }
        const ns = String(r.timeUnixNano ?? '');
        const t = /^\d{1,20}$/.test(ns) ? Math.floor(Number(ns) / 1e6) : now;
        const attrs = cleanAttrs(r.attributes, RECORD_KEYS);
        const body = typeof r.body?.stringValue === 'string' ? redact(r.body.stringValue, DIAG_LIMITS.body) : '';
        records.push({ t, severity: severityOf(r), event: attrs['event.name'] || null, body, attrs });
      }
    }
  }
  return { ok: true, run, service, version, resource, records, rejected };
}

// ---- Bausteine für Clients ----

const av = (v) => (typeof v === 'number' ? (Number.isInteger(v) ? { intValue: String(v) } : { doubleValue: v })
  : typeof v === 'boolean' ? { boolValue: v } : { stringValue: String(v) });
const toAttrs = (obj) => Object.entries(obj).filter(([, v]) => v !== undefined && v !== null).map(([key, v]) => ({ key, value: av(v) }));

/** Ein LogRecord (OTLP) aus einfachen Angaben, schon geschwärzt. */
function makeRecord(level, event, body, attrs = {}, now = Date.now()) {
  const sev = SEVERITY[level] ? level : 'INFO';
  const clean = {};
  for (const [k, v] of Object.entries({ ...attrs, 'event.name': event })) {
    if (!RECORD_KEYS.has(k) || v === undefined || v === null) continue;
    clean[k] = typeof v === 'string' ? redact(v, k === 'exception.stacktrace' ? DIAG_LIMITS.stack : DIAG_LIMITS.attr) : v;
  }
  return {
    timeUnixNano: `${now}000000`, severityNumber: SEVERITY[sev], severityText: sev,
    body: { stringValue: redact(body ?? '', DIAG_LIMITS.body) }, attributes: toAttrs(clean),
  };
}

/** Sendung (ExportLogsServiceRequest) aus Resource-Angaben und LogRecords. */
function makeRequest(resource, records) {
  return { resourceLogs: [{ resource: { attributes: toAttrs(resource) }, scopeLogs: [{ scope: DIAG_SCOPE, logRecords: records }] }] };
}

// Dateien speichern und öffnen, im Browser und in der TrueGames-App (Android-WebView).
// Die WebView lädt Blob-Links nicht herunter. Darum übergibt saveFile die Datei an die App,
// wenn window.TrueGames die Version 2 meldet (docs/architektur.md, E23).

/** Größte Datei, die saveFile an die App übergibt (Bytes nach Dekodierung, Grenze der App). */
const FILE_LIMIT = 5 * 1000 * 1000;
/** MIME-Typen, die die App annimmt. Andere Typen gehen als application/octet-stream. */
const APP_MIMES = ['application/json', 'text/plain', 'application/octet-stream'];
/** So lange wartet saveFile auf die Antwort der App, danach gilt 'sent'. */
const FILE_REPLY_MS = 10 * 60 * 1000;

/** Objekt der App, wenn es saveFile kann (apiVersion >= 2), sonst null. */
function appBridge(win = globalThis) {
  const tg = win?.TrueGames;
  return tg && tg.apiVersion >= 2 && typeof tg.postMessage === 'function' ? tg : null;
}

/** Dateiname nur aus A-Z, a-z, 0-9, Punkt, Unterstrich, Leerzeichen und Bindestrich, höchstens 100 Zeichen, ohne führenden Punkt. */
function safeName(name) {
  const s = String(name || 'datei').replace(/[^A-Za-z0-9._ -]+/g, '-').replace(/^[.\s]+/, '').trim();
  return (s || 'datei').slice(0, 100);
}

function toBase64(bytes, win) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return (win.btoa || globalThis.btoa)(bin);
}

let seq = 0;
const pending = new Map();
let listening = null;

function listen(tg) {
  if (listening === tg) return;
  listening = tg;
  const handle = (event) => {
    let msg;
    try { msg = typeof event?.data === 'string' ? JSON.parse(event.data) : event?.data; } catch { return; }
    if (!msg || msg.type !== 'saveFileResult' || !pending.has(msg.id)) return;
    const p = pending.get(msg.id); pending.delete(msg.id);
    // Vertrag: { ok, error }. Zusätzlich angenommen: { result: 'saved' | 'shared' | 'cancelled' | 'error' }
    const r = typeof msg.result === 'string' ? msg.result : msg.ok === true ? 'saved' : msg.error;
    p.done(['saved', 'shared', 'cancelled', 'busy'].includes(r) ? r : 'error');
  };
  if (typeof tg.addEventListener === 'function') tg.addEventListener('message', handle);
  else { const prev = tg.onmessage; tg.onmessage = (e) => { handle(e); if (typeof prev === 'function') prev(e); }; }
}

/**
 * Speichert eine Datei.
 * data: String (Text) oder Uint8Array/ArrayBuffer (binär).
 * Ergebnis: 'saved' | 'cancelled' | 'busy' | 'error' (App), 'sent' (App ohne Antwort nach 10 Minuten),
 * 'download' (Browser), 'too_large' (über 5 MB in der App).
 */
function saveFile({ name, mime = 'application/octet-stream', data }, { win = globalThis, timers = globalThis } = {}) {
  const file = safeName(name);
  const tg = appBridge(win);
  if (tg) {
    const binary = typeof data !== 'string';
    const bytes = binary ? (data instanceof Uint8Array ? data : new Uint8Array(data)) : null;
    const size = binary ? bytes.length : new TextEncoder().encode(data).length;
    if (size > FILE_LIMIT) return Promise.resolve('too_large');
    const payload = binary ? toBase64(bytes, win) : data;
    const type = APP_MIMES.includes(mime) ? mime : 'application/octet-stream';
    const id = `f${Date.now().toString(36)}${(++seq).toString(36)}`;
    listen(tg);
    return new Promise((resolve) => {
      const timer = timers.setTimeout?.(() => { if (pending.delete(id)) resolve('sent'); }, FILE_REPLY_MS);
      pending.set(id, { done: (r) => { timers.clearTimeout?.(timer); resolve(r); } });
      try {
        tg.postMessage(JSON.stringify({ type: 'saveFile', id, name: file, mime: type, encoding: binary ? 'base64' : 'utf8', data: payload }));
      } catch {
        pending.delete(id); timers.clearTimeout?.(timer); resolve('error');
      }
    });
  }
  // Browser: Blob-Download
  const doc = win.document;
  if (!doc || typeof win.Blob === 'undefined') return Promise.resolve('error');
  const blob = new win.Blob([data], { type: mime });
  const a = doc.createElement('a');
  a.href = win.URL.createObjectURL(blob);
  a.download = file;
  doc.body.appendChild(a); a.click(); a.remove();
  timers.setTimeout?.(() => win.URL.revokeObjectURL(a.href), 5000);
  return Promise.resolve('download');
}

/**
 * Öffnet eine Datei über die Dateiauswahl (input type=file).
 * In der App braucht das onShowFileChooser im WebChromeClient.
 * Ergebnis: { name, type, size, data } mit data als String (as='text') oder Uint8Array (as='bytes'); null bei Abbruch.
 */
function openFile({ accept = '', as = 'text' } = {}, { win = globalThis } = {}) {
  const doc = win.document;
  if (!doc) return Promise.resolve(null);
  return new Promise((resolve) => {
    const input = doc.createElement('input');
    input.type = 'file';
    if (accept) input.accept = accept;
    input.style.display = 'none';
    let settled = false;
    const finish = (v) => { if (settled) return; settled = true; input.remove(); resolve(v); };
    input.addEventListener('change', async () => {
      const f = input.files && input.files[0];
      if (!f) return finish(null);
      try {
        const data = as === 'bytes' ? new Uint8Array(await f.arrayBuffer()) : await f.text();
        finish({ name: f.name, type: f.type, size: f.size, data });
      } catch { finish(null); }
    });
    // Abbruch: neuere Browser melden 'cancel'
    input.addEventListener('cancel', () => finish(null));
    doc.body.appendChild(input);
    input.click();
  });
}

// Diagnose im Browser (docs/diagnose.md, Kapitel 5 und 7). Standardmäßig aus.
// Bei ausgeschalteter Diagnose tun log() und metric() nichts, und es gibt keine globalen Handler.

const KEY = 'truegames.diag.v1';
const MAX_STORE = 400 * 1024;
const MAX_AGE = 24 * 3600 * 1000;
const FLUSH_MS = 10_000;

/**
 * @param {object} cfg
 * @param {string} cfg.service   Spiel-ID
 * @param {string} cfg.version   Version des Spiels
 * @param {string} [cfg.endpoint] Standard: /api/v1/diag (eigene Origin); null = kein Versand
 * @param {string} [cfg.lang]
 */
function createDiag({ service, version, endpoint = '/api/v1/diag', lang, storage = globalThis.localStorage, fetchImpl, win = globalThis, now = () => Date.now(), timers = globalThis } = {}) {
  const doFetch = (...a) => (fetchImpl || win.__tgOrigFetch || win.fetch).apply(win, a);
  const listeners = new Set();
  let st = load();
  let remote = endpoint ? 'on' : 'off'; // off nach 404 diag_disabled
  let undo = [];
  let timer = null;
  let sending = false;

  function load() {
    try {
      const v = JSON.parse(storage?.getItem(KEY) || 'null');
      if (v && isRun(v.run) && Array.isArray(v.records)) return { sent: 0, app: 0, ...v };
    } catch { /* kaputt: neu */ }
    return null;
  }
  function save() {
    if (!st) { try { storage?.removeItem(KEY); } catch { /* egal */ } return; }
    let text = JSON.stringify(st);
    // Ringpuffer: älteste Einträge zuerst weg
    while (text.length > MAX_STORE && st.records.length > 1) {
      const drop = Math.max(1, Math.floor(st.records.length / 10));
      st.records.splice(0, drop);
      st.sent = Math.max(0, st.sent - drop); st.app = Math.max(0, st.app - drop);
      text = JSON.stringify(st);
    }
    try { storage?.setItem(KEY, text); } catch { /* voll: Puffer bleibt im Speicher */ }
  }
  const emit = () => { for (const fn of listeners) { try { fn(api.active); } catch { /* egal */ } } };

  function resource() {
    const r = { 'service.name': service, 'service.version': version, 'truegames.run': st.run, 'truegames.core.version': CORE_VERSION };
    const l = lang || win.document?.documentElement?.lang;
    if (l) r['browser.language'] = String(l).slice(0, 8);
    return r;
  }

  function push(level, event, body, attrs) {
    if (!st) return;
    if (now() - st.since > MAX_AGE) { stop(); return; }
    st.records.push(makeRecord(level, event, body, attrs, now()));
    save();
  }

  function install() {
    if (undo.length || !win.addEventListener) return;
    const on = (target, ev, fn, opt) => { target.addEventListener(ev, fn, opt); undo.push(() => target.removeEventListener(ev, fn, opt)); };
    on(win, 'error', (e) => {
      const err = e.error;
      push('ERROR', 'js.error', e.message || String(err || 'error'), {
        'code.filepath': pathOf(e.filename), 'code.lineno': e.lineno || undefined, 'code.column': e.colno || undefined,
        'exception.type': err?.name, 'exception.stacktrace': err?.stack,
      });
    });
    on(win, 'unhandledrejection', (e) => {
      const r = e.reason;
      push('ERROR', 'js.rejection', r?.message || String(r), { 'exception.type': r?.name, 'exception.stacktrace': r?.stack });
    });
    on(win, 'pagehide', () => flush({ keepalive: true }));
    on(win, 'online', () => flush());
    const con = win.console;
    if (con) {
      for (const [m, level] of [['error', 'ERROR'], ['warn', 'WARN']]) {
        const orig = con[m];
        con[m] = function (...args) {
          try { push(level, `console.${m}`, args.map((a) => (a instanceof Error ? `${a.name}: ${a.message}` : typeof a === 'string' ? a : safeJson(a))).join(' ')); } catch { /* egal */ }
          return orig.apply(this, args);
        };
        undo.push(() => { con[m] = orig; });
      }
    }
    // Netzfehler der eigenen API-Aufrufe
    if (typeof win.fetch === 'function' && !win.__tgOrigFetch) {
      const orig = win.fetch;
      win.__tgOrigFetch = orig;
      win.fetch = async function (input, init) {
        const u = String(input?.url ?? input);
        const own = /^\/api\//.test(u) || (win.location && u.startsWith(`${win.location.origin}/api/`));
        const mine = own && !u.includes('/api/v1/diag');
        try {
          const res = await orig.call(this, input, init);
          if (mine && res.status >= 500) push('WARN', 'net.error', `HTTP ${res.status}`, { 'url.path': pathOf(u), 'http.request.method': init?.method || 'GET', 'http.response.status_code': res.status });
          return res;
        } catch (e) {
          if (mine) push('WARN', 'net.error', e?.message || 'fetch failed', { 'url.path': pathOf(u), 'http.request.method': init?.method || 'GET' });
          throw e;
        }
      };
      undo.push(() => { win.fetch = orig; delete win.__tgOrigFetch; });
    }
    timer = timers.setInterval?.(() => { if (st && now() - st.since > MAX_AGE) stop(); else flush(); }, FLUSH_MS);
    undo.push(() => { timers.clearInterval?.(timer); timer = null; });
  }
  function uninstall() { for (const u of undo.splice(0).reverse()) { try { u(); } catch { /* egal */ } } }

  function pageMetrics() {
    const nav = win.performance?.getEntriesByType?.('navigation')?.[0];
    if (nav) {
      if (nav.loadEventEnd > 0) push('INFO', 'metric', '', { 'truegames.metric.name': 'page.load', 'truegames.metric.value': Math.round(nav.loadEventEnd), 'truegames.metric.unit': 'ms' });
      if (nav.responseStart > 0) push('INFO', 'metric', '', { 'truegames.metric.name': 'page.ttfb', 'truegames.metric.value': Math.round(nav.responseStart), 'truegames.metric.unit': 'ms' });
    }
  }

  /** Teilt Einträge in Sendungen (höchstens 200 Einträge und 64 KB). */
  function chunks(records) {
    const out = []; let cur = []; let size = 600;
    for (const r of records) {
      const len = JSON.stringify(r).length + 1;
      if (cur.length && (cur.length >= DIAG_LIMITS.records || size + len > DIAG_LIMITS.bytes - 1024)) { out.push(cur); cur = []; size = 600; }
      cur.push(r); size += len;
    }
    if (cur.length) out.push(cur);
    return out;
  }

  const app = () => (win.TrueGames && win.TrueGames.apiVersion >= 1 && typeof win.TrueGames.postMessage === 'function' ? win.TrueGames : null);
  function toApp(records) {
    const tg = app();
    if (!tg || !records.length) return false;
    for (const c of chunks(records)) { try { tg.postMessage(JSON.stringify({ type: 'diag', records: c })); } catch { return false; } }
    return true;
  }

  /** Sendet neue Einträge. Gibt { sent } zurück. */
  async function flush({ keepalive = false } = {}) {
    if (!st || sending) return { sent: 0 };
    // An die App (WebMessageListener), wenn vorhanden
    if (st.app < st.records.length && toApp(st.records.slice(st.app))) { st.app = st.records.length; save(); }
    if (remote !== 'on' || (win.navigator && win.navigator.onLine === false)) return { sent: 0 };
    sending = true;
    let sent = 0;
    try {
      while (st && st.sent < st.records.length) {
        const [batch] = chunks(st.records.slice(st.sent));
        const res = await doFetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(makeRequest(resource(), batch)), keepalive });
        if (res.status === 404) { remote = 'off'; break; }
        if (!res.ok) break;
        st.sent += batch.length; sent += batch.length;
        save();
      }
    } catch { /* offline: später */ }
    sending = false;
    return { sent };
  }

  function start() {
    if (st) return st.run;
    st = { run: newRun(), since: now(), records: [], sent: 0, app: 0 };
    remote = endpoint ? 'on' : 'off';
    install();
    push('INFO', 'diag.start', `${service} ${version}`, { 'user_agent.original': win.navigator?.userAgent?.slice(0, 256) });
    pageMetrics();
    emit();
    flush();
    return st.run;
  }
  function stop() {
    uninstall();
    st = null; save();
    emit();
  }

  function exportRequest() { return st ? makeRequest(resource(), st.records.slice()) : null; }

  const api = {
    get active() { return !!st; },
    get run() { return st?.run ?? null; },
    get count() { return st?.records.length ?? 0; },
    get remote() { return remote; },
    start, stop, flush,
    log(level, event, body, attrs) { push(level, event, body, attrs); },
    metric(name, value, unit) { push('INFO', 'metric', '', { 'truegames.metric.name': name, 'truegames.metric.value': value, 'truegames.metric.unit': unit }); },
    exportRequest,
    /**
     * Datei speichern. Ab App-Version 2 (window.TrueGames.apiVersion >= 2) über saveFile an die App,
     * in App-Version 1 gehen die Einträge als 'diag' an die App. Liefert 'app', 'file' oder null.
     */
    exportFile() {
      const req = exportRequest();
      if (!req) return null;
      const file = { name: `truegames-diag-${service}-${st.run}.json`, mime: 'application/json', data: JSON.stringify(req, null, 1) };
      if (appBridge(win)) { saveFile(file, { win, timers }); return 'file'; }
      if (app()) { toApp(st.records); st.app = st.records.length; save(); return 'app'; }
      if (!win.document || typeof win.Blob === 'undefined') return null;
      saveFile(file, { win, timers });
      return 'file';
    },
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };

  // Laufende Diagnose nach Neuladen fortsetzen, abgelaufene beenden
  if (st) {
    if (now() - st.since > MAX_AGE) { st = null; save(); } else { install(); pageMetrics(); }
  }
  return api;
}

function pathOf(u) {
  if (!u) return undefined;
  try { return new URL(u, 'http://x').pathname; } catch { return String(u).split(/[?#]/)[0]; }
}
function safeJson(v) { try { return JSON.stringify(v); } catch { return String(v); } }

window.TGDiag = { createDiag, redact, saveFile, openFile, CORE_VERSION };
})();
