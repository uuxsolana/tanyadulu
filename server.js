'use strict';
const http = require('http'); const fs = require('fs'); const path = require('path');
const { analyze } = require('./src/analyze');
const { hasKey, PLAN } = require('./src/clients');
const PORT = process.env.PORT || 4173;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml' };
function send(res, code, body, type = 'application/json') {
  res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' });
  res.end(body);
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/favicon.ico') { res.writeHead(204); return res.end(); }
    if (url.pathname === '/api/health') return send(res, 200, JSON.stringify({ ok: true, app: 'TanyaDulu', attribution: 'Data by CoinGecko API', coingeckoKeyConfigured: hasKey(), plan: PLAN, mode: hasKey() ? 'analyst-key' : 'public-endpoints' }));
    if (url.pathname === '/api/analyze') {
      if (req.method !== 'GET') return send(res, 405, JSON.stringify({ error: 'Gunakan GET untuk /api/analyze.' }));
      const input = url.searchParams.get('input') || url.searchParams.get('token') || '';
      return send(res, 200, JSON.stringify(await analyze(input, url.searchParams.get('amountIdr'))));
    }
    if (url.pathname === '/api/agent') { // agent-tool surface: same grounded pipeline
      if (req.method !== 'POST') return send(res, 405, JSON.stringify({ error: 'Gunakan POST untuk /api/agent.' }));
      let body = '', tooBig = false;
      req.on('data', c => { body += c; if (body.length > 16384) { tooBig = true; req.destroy(); } });
      req.on('end', async () => {
        if (tooBig) return;
        let parsed;
        try { parsed = JSON.parse(body || '{}'); }
        catch { return send(res, 400, JSON.stringify({ error: 'Body harus JSON valid, contoh: {"question":"bonk aman gak?","amountIdr":100000}' })); }
        try { send(res, 200, JSON.stringify(await analyze(parsed.question, parsed.amountIdr))); }
        catch (e) { send(res, e.code || 500, JSON.stringify({ error: e.message })); }
      });
      return;
    }
    if (url.pathname === '/openapi.json') return send(res, 200, fs.readFileSync(path.join(__dirname, 'openapi.json')));
    const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const full = path.join(__dirname, 'public', path.normalize(file));
    if (!full.startsWith(path.join(__dirname, 'public') + path.sep) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) return send(res, 404, JSON.stringify({ error: 'not found' }));
    return send(res, 200, fs.readFileSync(full), MIME[path.extname(full)] || 'text/plain');
  } catch (e) { return send(res, e.code || 500, JSON.stringify({ error: e.message, identity: e.identity || undefined })); }
});
if (require.main === module) server.listen(PORT, () => console.log(`TanyaDulu http://localhost:${PORT} — Data by CoinGecko API`));
module.exports = server;
