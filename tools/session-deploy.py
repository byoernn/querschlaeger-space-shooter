#!/usr/bin/env python3
"""Deploy des Workers "querschlaeger" aus einer Cloud-Session.

Warum: Der Proxy der Cloud-Sessions ersetzt bei api.cloudflare.com den Authorization-Header
durch den API-Token. Der Upload von Static Assets braucht dort aber ein eigenes JWT und
scheitert mit 401. Dieses Skript bettet deshalb die Spieldateien (FILES aus sw.js und die
Schriftlizenz) in das Worker-Skript ein. Wege wie im Repo: cloudflare/index-route.js.

Aufruf (aus dem Repo-Wurzelverzeichnis):
  python3 tools/session-deploy.py /tmp/qs-deploy
  cd /tmp/qs-deploy && CLOUDFLARE_API_TOKEN=x CLOUDFLARE_ACCOUNT_ID=<id> npx wrangler deploy

Sobald der Worker über Workers Builds mit dem Repo verbunden ist, deployt jeder Push
auf main mit wrangler.toml und Static Assets. Dann wird dieses Skript nicht mehr gebraucht.
"""
import base64, json, os, re, shutil, sys

out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/qs-deploy'
sw = open('sw.js', encoding='utf-8').read()
files = [f for f in re.findall(r"'([^']+)'", re.search(r'FILES = \[(.*?)\]', sw).group(1)) if f != './'] + ['fonts/OFL.txt']
CT = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/manifest+json',
      '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8'}
os.makedirs(out, exist_ok=True)
shutil.copy('cloudflare/index-route.js', os.path.join(out, 'route.js'))
rows = []
for f in files:
    b = base64.b64encode(open(f, 'rb').read()).decode()
    rows.append(f"  {json.dumps('/' + f)}: [{json.dumps(b)}, {json.dumps(CT[os.path.splitext(f)[1]])}],")
worker = """// Erzeugt von tools/session-deploy.py: Spieldateien eingebettet, kein Static-Assets-Upload.
import route from './route.js';
const B64 = {
""" + "\n".join(rows) + """
};
const FILES = {};
for (const [p, [b, t]] of Object.entries(B64)) FILES[p] = [Uint8Array.from(atob(b), (c) => c.charCodeAt(0)), t];
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const hit = FILES[url.pathname];
    if (hit && (request.method === 'GET' || request.method === 'HEAD')) {
      return new Response(request.method === 'HEAD' ? null : hit[0], { headers: { 'content-type': hit[1], 'cache-control': 'public, max-age=0, must-revalidate', 'x-content-type-options': 'nosniff' } });
    }
    const self = this;
    return route.fetch(request, { ...env, ASSETS: { fetch: (r) => self.fetch(r, env, ctx) } }, ctx);
  },
};
"""
open(os.path.join(out, 'worker.js'), 'w', encoding='utf-8').write(worker)
# Konfiguration wie wrangler.toml, ohne [assets]
toml = open('wrangler.toml', encoding='utf-8').read()
toml = re.sub(r'\[assets\].*?html_handling = "none"\n', '', toml, flags=re.S)
toml = toml.replace('main = "cloudflare/index-route.js"', 'main = "worker.js"')
open(os.path.join(out, 'wrangler.toml'), 'w', encoding='utf-8').write(toml)
print(f'{len(files)} Dateien nach {out}')
