'use strict';
// Zero-dependency clients. CoinGecko public endpoints work with NO key;
// an Analyst/Pro key (env or local key file, never committed) unlocks
// onchain endpoints via pro-api.coingecko.com + x-cg-pro-api-key.
const fs = require('fs'); const path = require('path');
function loadKey() {
  if (process.env.COINGECKO_API_KEY) return process.env.COINGECKO_API_KEY.trim();
  const file = process.env.COINGECKO_KEY_FILE || path.join(__dirname, '..', 'coingecko-api.key');
  try { return fs.readFileSync(file, 'utf8').trim() || null; } catch { return null; }
}
const API_KEY = loadKey();
// Analyst keys are Pro-plan keys. COINGECKO_PLAN=demo switches to demo header/host.
const PLAN = process.env.COINGECKO_PLAN || (API_KEY ? 'pro' : 'public');
const CG_BASE = process.env.COINGECKO_BASE ||
  (PLAN === 'pro' ? 'https://pro-api.coingecko.com/api/v3' : 'https://api.coingecko.com/api/v3');
const RPC = process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
const cache = new Map();
async function fetchJson(url, opts = {}, ttlMs = 60000) {
  const key = url + (opts.method || 'GET') + (opts.body || '');
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.data;
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 9000);
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal, headers: { accept: 'application/json', ...(opts.headers || {}) } });
    const text = await res.text();
    let data; try { data = JSON.parse(text); } catch { data = { raw: text.slice(0, 200) }; }
    if (!res.ok) { const e = new Error(`HTTP ${res.status}`); e.status = res.status; e.data = data; throw e; }
    cache.set(key, { at: Date.now(), data }); return data;
  } finally { clearTimeout(t); }
}
function cgHeaders() {
  if (!API_KEY) return {};
  return PLAN === 'pro' ? { 'x-cg-pro-api-key': API_KEY } : { 'x-cg-demo-api-key': API_KEY };
}
const cg = (path) => fetchJson(CG_BASE + path, { headers: cgHeaders() });
async function rpc(method, params) {
  const data = await fetchJson(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  if (data.error) throw new Error('RPC ' + JSON.stringify(data.error).slice(0, 160));
  return data.result;
}
module.exports = { cg, rpc, CG_BASE, RPC, PLAN, hasKey: () => !!API_KEY };
