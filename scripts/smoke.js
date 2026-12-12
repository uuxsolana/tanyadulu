'use strict';
// Smoke: boots server on a test port, checks UI, health, fixture path (offline-safe),
// and live USDC path when network allows (reported, not faked).
const server = require('../server');
(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = async p => { const r = await fetch(base + p); return { status: r.status, text: await r.text() }; };
  let fail = 0; const ok = (name, cond, extra='') => { console.log(`${cond ? 'PASS' : 'FAIL'} ${name} ${extra}`); if (!cond) fail++; };
  const home = await get('/'); ok('UI loads with attribution', home.status === 200 && home.text.includes('Data by CoinGecko API'));
  const health = JSON.parse((await get('/api/health')).text); ok('health', health.ok === true, JSON.stringify(health));
  const fx = JSON.parse((await get('/api/analyze?input=demo-risky&amountIdr=100000')).text);
  ok('fixture red + labeled', fx.source === 'fixture-demo' && fx.risk.band === 'red', `score=${fx.risk.score}`);
  const agent = await fetch(base + '/api/agent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: 'demo-risky' }) });
  ok('agent endpoint', agent.status === 200);
  try {
    const live = JSON.parse((await get('/api/analyze?input=' + encodeURIComponent('token ini aman gak? EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'))).text);
    ok('LIVE USDC via CoinGecko+Solana', live.source === 'live' && live.token.priceUsd > 0.9 && live.token.priceIdr > 1000, `price=$${live.token.priceUsd} Rp${live.token.priceIdr} score=${live.risk.score} band=${live.risk.band} missing=${live.missing.length}`);
  } catch (e) { console.log('SKIP live (network):', e.message); }
  server.close(); process.exit(fail ? 1 : 0);
})();
