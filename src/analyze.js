'use strict';
const { parseInput } = require('./parse');
const { scoreRisk, rupiahSimulator } = require('./risk');
const { cg, rpc, hasKey } = require('./clients');
const fixture = require('../fixtures/demo-risky.json');

const now = () => new Date().toISOString();
const err = (msg, code) => { const e = new Error(msg); e.code = code; return e; };
// Planned-buy amount: garbage/negative/huge values fall back or clamp, never NaN downstream.
function saneAmount(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return 100000;
  return Math.min(Math.round(n), 1e12);
}

async function resolveQuery(query, log, citations) {
  let data;
  try { data = await cg(`/search?query=${encodeURIComponent(query)}`); }
  catch (e) {
    if (e.status === 429) throw err('CoinGecko lagi membatasi permintaan (rate limit). Tunggu ±1 menit lalu coba lagi, atau tempel alamat mint-nya langsung.', 429);
    throw err(`Gagal menghubungi CoinGecko (${e.message}). Cek koneksi lalu coba lagi, atau tempel alamat mint-nya langsung.`, 502);
  }
  citations.push({ label: 'CoinGecko search', endpoint: 'GET /search', at: now() });
  const coins = (data.coins || []).slice(0, 5);
  if (!coins.length) return null;
  // Prefer an exact symbol match, else the top-ranked result; ambiguity is surfaced.
  const exact = coins.find(c => (c.symbol || '').toLowerCase() === query.toLowerCase());
  const pick = exact || coins[0];
  log.push({ step: 'resolve', detail: `query "${query}" -> ${pick.name} (${pick.symbol})${coins.length > 1 ? `, ${coins.length} candidates` : ''}` });
  let detail;
  try {
    detail = await cg(`/coins/${encodeURIComponent(pick.id)}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false&sparkline=false`);
  } catch (e) {
    if (e.status === 429) throw err('CoinGecko lagi membatasi permintaan (rate limit). Tunggu ±1 menit lalu coba lagi.', 429);
    throw err(`Gagal mengambil detail token dari CoinGecko (${e.message}). Coba lagi sebentar.`, 502);
  }
  citations.push({ label: 'CoinGecko coin detail / Solana platform address', endpoint: `GET /coins/${pick.id}`, at: now() });
  const mint = detail.platforms && detail.platforms.solana;
  return { id: pick.id, name: pick.name, symbol: pick.symbol, mint: mint || null, exactMatch: !!exact, candidates: coins.map(c => ({ id: c.id, name: c.name, symbol: c.symbol, rank: c.market_cap_rank })) };
}

async function analyze(rawInput, amountIdr) {
  const log = [], citations = [], missing = [], warnings = [];
  const amount = saneAmount(amountIdr);
  if (String(rawInput || '').length > 2000) throw err('Pesan terlalu panjang. Tempel bagian yang ada alamat token / ticker-nya saja.', 400);
  const parsed = parseInput(rawInput);
  if (parsed.kind === 'empty') throw err('Belum ada token yang dicek. Tempel alamat token Solana, ticker (mis. bonk), atau pesan WA yang memuatnya.', 400);
  if (parsed.kind === 'invalid-mint') {
    throw err(parsed.length > 44
      ? 'Itu kelihatannya signature transaksi / alamat kepanjangan, bukan alamat token. Tempel alamat mint tokennya (32–44 karakter).'
      : 'Alamat tokennya kependekan — mungkin kepotong saat copy. Salin ulang alamat mint lengkapnya (32–44 karakter).', 400);
  }
  if (String(rawInput).trim().toLowerCase() === 'demo-risky' || parsed.mint === fixture.mint) {
    const risk = scoreRisk(fixture);
    return { source: 'fixture-demo', attribution: 'Data by CoinGecko API (live mode) — this result is a labeled synthetic fixture', token: fixture, risk, simulator: rupiahSimulator(amount, fixture.volume24hIdr), log: [{ step: 'fixture', detail: 'Synthetic demo token for judging the red path without a real scam token.' }], citations: [{ label: 'Synthetic fixture (not live data)', endpoint: 'fixtures/demo-risky.json', at: now() }], missing: [], warnings: ['DEMO FIXTURE — data sintetis untuk contoh, bukan token asli.'], generatedAt: now(), disclaimer: 'Heuristic risk check, not financial advice. / Cek risiko heuristik, bukan saran keuangan.' };
  }
  let mint = parsed.mint, identity = null;
  if (parsed.kind === 'query') {
    identity = await resolveQuery(parsed.query, log, citations);
    if (!identity) throw err(`"${parsed.query}" tidak ditemukan di CoinGecko. Mungkin ticker-nya beda atau tokennya belum terdaftar — coba tempel alamat mint Solana-nya.`, 404);
    mint = identity.mint;
    if (!mint) { const e = err(`${identity.name} (${identity.symbol}) ditemukan di CoinGecko, tapi tidak ada alamat Solana-nya — kemungkinan bukan token Solana. Tempel alamat mint kalau kamu punya.`, 422); e.identity = identity; throw e; }
    if (identity.candidates.length > 1) {
      warnings.push(`Pencarian "${parsed.query}" menemukan ${identity.candidates.length} token mirip; yang dicek adalah hasil teratas (${identity.name}). Token kloningan sering pakai nama sama — pastikan alamat mint di bawah sama persis dengan yang mau kamu beli.`);
    }
  } else {
    log.push({ step: 'resolve', detail: `mint extracted from message: ${mint}` });
    if (parsed.ambiguous) warnings.push(`Pesanmu memuat ${parsed.candidates.length} alamat. Yang dicek: ${mint.slice(0, 8)}…${mint.slice(-4)} — pastikan itu alamat tokennya, bukan alamat wallet.`);
  }

  const token = { mint, name: identity?.name || null, symbol: identity?.symbol || null, listedOnCoinGecko: false };
  // 0) CoinGecko identity by mint (name/symbol/categories) — public endpoint
  try {
    const c = await cg(`/coins/solana/contract/${mint}`);
    token.name = token.name || c.name; token.symbol = token.symbol || c.symbol;
    token.categories = c.categories || []; token.isStablecoin = token.categories.some(x => /stablecoin/i.test(x));
    token.listedOnCoinGecko = true;
    citations.push({ label: 'CoinGecko identitas token & kategori', endpoint: 'GET /coins/solana/contract/{mint}', at: now() });
    log.push({ step: 'coingecko-identity', detail: `${c.name} (${c.symbol}) categories=${token.categories.slice(0, 3).join(',')}` });
  } catch (e) { if (e.status !== 404) missing.push(`CoinGecko identity (${e.message})`); }
  // 1) CoinGecko market data by mint (public endpoint, no key needed)
  try {
    const p = await cg(`/simple/token_price/solana?contract_addresses=${mint}&vs_currencies=usd,idr&include_market_cap=true&include_24hr_vol=true&include_24hr_change=true`);
    // Exact mint key only — never borrow another token's price row.
    const row = p[mint] || p[Object.keys(p).find(k => k.toLowerCase() === mint.toLowerCase())];
    if (row) {
      token.listedOnCoinGecko = true;
      token.priceUsd = row.usd; token.priceIdr = row.idr; token.marketCapUsd = row.usd_market_cap;
      token.volume24hUsd = row.usd_24h_vol; token.volume24hIdr = row.idr_24h_vol; token.change24hPct = row.usd_24h_change;
      citations.push({ label: 'Harga USD/IDR, market cap, volume & perubahan 24 jam', endpoint: 'GET /simple/token_price/solana', at: now() });
      log.push({ step: 'coingecko-price', detail: `price $${row.usd} / Rp${row.idr}, mcap $${Math.round(row.usd_market_cap || 0)}` });
    } else missing.push('CoinGecko market data (mint tidak terdaftar / belum terindeks)');
  } catch (e) { missing.push(`CoinGecko price (${e.message})`); }
  // 2) CoinGecko onchain (needs demo/Analyst key; degrades honestly without one)
  if (hasKey()) {
    try {
      const oc = await cg(`/onchain/networks/solana/tokens/${mint}`);
      const a = oc?.data?.attributes || {};
      token.name = token.name || a.name; token.symbol = token.symbol || a.symbol;
      token.reserveUsd = a.total_reserve_in_usd ? Number(a.total_reserve_in_usd) : undefined;
      token.volume24hUsd = token.volume24hUsd ?? (a.volume_usd?.h24 ? Number(a.volume_usd.h24) : undefined);
      citations.push({ label: 'CoinGecko onchain token (reserve/pool)', endpoint: 'GET /onchain/networks/solana/tokens/{mint}', at: now() });
      log.push({ step: 'coingecko-onchain', detail: `reserve $${token.reserveUsd ?? 'n/a'}` });
      // Top pool: where the liquidity actually sits (dex, reserve, 24h flow).
      try {
        const pools = await cg(`/onchain/networks/solana/tokens/${mint}/pools?page=1`);
        const top = (pools?.data || []).slice().sort((x, y) =>
          Number(y.attributes?.reserve_in_usd || 0) - Number(x.attributes?.reserve_in_usd || 0))[0];
        if (top) {
          const pa = top.attributes || {};
          token.topPool = {
            name: pa.name || null,
            dex: top.relationships?.dex?.data?.id || null,
            reserveUsd: pa.reserve_in_usd ? Number(pa.reserve_in_usd) : undefined,
            volume24hUsd: pa.volume_usd?.h24 ? Number(pa.volume_usd.h24) : undefined,
            buys24h: pa.transactions?.h24?.buys, sells24h: pa.transactions?.h24?.sells,
            poolCount: pools.data.length,
          };
          citations.push({ label: 'CoinGecko onchain top pool (dex, reserve, arus 24 jam)', endpoint: 'GET /onchain/networks/solana/tokens/{mint}/pools', at: now() });
          log.push({ step: 'coingecko-top-pool', detail: `${token.topPool.name} @ ${token.topPool.dex} reserve $${Math.round(token.topPool.reserveUsd || 0)} buys/sells 24h ${token.topPool.buys24h}/${token.topPool.sells24h}` });
        } else missing.push('CoinGecko onchain pools (tidak ada pool terindeks)');
      } catch (e) { missing.push(`CoinGecko onchain pools (${e.message})`); }
    } catch (e) { missing.push(`CoinGecko onchain (${e.message}; butuh key demo/Analyst)`); }
  } else missing.push('CoinGecko onchain reserve/pool (butuh API key demo/Analyst — mode publik)');
  // 3) Solana RPC: mint/freeze authority + supply (read-only, no wallet, no funds)
  try {
    const info = await rpc('getAccountInfo', [mint, { encoding: 'jsonParsed' }]);
    const parsedInfo = info?.value?.data?.parsed?.info;
    if (parsedInfo && (parsedInfo.decimals !== undefined || parsedInfo.supply !== undefined)) {
      // Field absent = unknown (undefined); field null = authority disabled. Never conflate.
      token.mintAuthority = 'mintAuthority' in parsedInfo ? (parsedInfo.mintAuthority || null) : undefined;
      token.freezeAuthority = 'freezeAuthority' in parsedInfo ? (parsedInfo.freezeAuthority || null) : undefined;
      token.decimals = parsedInfo.decimals; token.supply = parsedInfo.supply;
      citations.push({ label: 'Solana RPC mint/freeze authority, supply', endpoint: 'getAccountInfo (jsonParsed)', at: now() });
      log.push({ step: 'solana-mint', detail: `mintAuthority=${token.mintAuthority === undefined ? 'unknown' : token.mintAuthority || 'disabled'}, freezeAuthority=${token.freezeAuthority === undefined ? 'unknown' : token.freezeAuthority || 'disabled'}` });
    } else missing.push('Solana mint account (bukan mint SPL / tidak ditemukan)');
  } catch (e) { missing.push(`Solana RPC getAccountInfo (${e.message})`); }
  // 4) Solana RPC: holder concentration
  try {
    let largest; try { largest = await rpc('getTokenLargestAccounts', [mint]); } catch { await new Promise(r => setTimeout(r, 2000)); largest = await rpc('getTokenLargestAccounts', [mint]); }
    const accounts = (largest?.value || []).filter(a => Number.isFinite(a.uiAmount) && a.uiAmount >= 0).sort((a, b) => b.uiAmount - a.uiAmount);
    const supplyUi = token.supply && token.decimals !== undefined ? Number(token.supply) / 10 ** token.decimals : null;
    if (accounts.length && supplyUi > 0 && Number.isFinite(supplyUi)) {
      const pcts = accounts.map(a => Math.min(100, (a.uiAmount / supplyUi) * 100));
      token.top1Pct = pcts[0];
      token.top10Pct = Math.min(100, Math.max(pcts[0], pcts.slice(0, 10).reduce((s, x) => s + x, 0)));
      token.largestAccounts = accounts.slice(0, 10).map((a, i) => ({ address: a.address, pct: pcts[i] }));
      citations.push({ label: 'Solana RPC largest token accounts (termasuk pool)', endpoint: 'getTokenLargestAccounts', at: now() });
      log.push({ step: 'solana-holders', detail: `top1 ${token.top1Pct.toFixed(2)}%, top10 ${token.top10Pct.toFixed(2)}%` });
    } else missing.push('Konsentrasi holder (supply/akun terbesar tidak tersedia)');
  } catch (e) { missing.push(`Solana RPC getTokenLargestAccounts (${e.message})`); }

  if (!token.listedOnCoinGecko && token.mintAuthority === undefined) {
    warnings.push('Token ini tidak terdaftar di CoinGecko dan akun mint-nya tidak terbaca di Solana — bisa jadi alamat salah / token palsu. Jangan beli sebelum yakin.');
  }
  const risk = scoreRisk(token);
  log.push({ step: 'score', detail: `risk ${risk.score}/100 (${risk.band}), confidence ${risk.confidence}%` });
  return { source: 'live', attribution: 'Data by CoinGecko API + Solana public RPC (read-only)', identity, token, risk, simulator: rupiahSimulator(amount, token.volume24hIdr), log, citations, missing, warnings, generatedAt: now(), disclaimer: 'Heuristic risk check, not financial advice. / Cek risiko heuristik, bukan saran keuangan.' };
}
module.exports = { analyze, saneAmount };
