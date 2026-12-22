// Läuft nur, wenn keine Datei passt.
// - Pfade auf "/" liefern index.html aus dem Ordner.
// - POST /api/v1/diag leitet Diagnose-Einträge per Service Binding DIAG an truegames-diag weiter
//   (truegames-core, docs/diagnose.md, Kapitel 6.1). service.name ist immer "querschlaeger".
const GAME_ID = 'querschlaeger';
const DIAG_LIMIT = 64 * 1024;

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

// Hash der IP-Adresse nur für die Ratenbegrenzung im Collector; die IP wird nirgends gespeichert.
async function ipKey(request, salt) {
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const day = new Date().toISOString().slice(0, 10);
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${day}:${ip}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

async function diagRoute(request, env) {
  if (!env.DIAG) return json({ error: 'diag_disabled' }, 404);
  if (request.method !== 'POST') return json({ error: 'method' }, 405);
  const type = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') return json({ error: 'unsupported' }, 415);
  if (Number(request.headers.get('content-length') || 0) > DIAG_LIMIT) return json({ error: 'too_large' }, 413);
  const text = await request.text();
  if (text.length > DIAG_LIMIT) return json({ error: 'too_large' }, 413);
  let payload;
  try { payload = JSON.parse(text); } catch { return json({ error: 'invalid' }, 400); }
  try {
    const r = await env.DIAG.ingest(payload, { service: GAME_ID, ipKey: await ipKey(request, env.DIAG_SALT || GAME_ID) });
    return json(r.body, r.status);
  } catch {
    return json({ error: 'server_error' }, 502);
  }
}

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/v1/diag') return diagRoute(request, env);
    if (url.pathname.endsWith('/')) {
      url.pathname += 'index.html';
      return env.ASSETS.fetch(new Request(url, request));
    }
    return new Response('Nicht gefunden', { status: 404 });
  },
};
