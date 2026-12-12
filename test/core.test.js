'use strict';
const test = require('node:test'); const assert = require('node:assert');
const { parseInput, extractMint } = require('../src/parse');
const { scoreRisk, rupiahSimulator } = require('../src/risk');
const fixture = require('../fixtures/demo-risky.json');
test('extracts mint from Indonesian WA-style message', () => {
  assert.equal(extractMint('bang token ini aman gak? EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v buruan'), 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
  assert.equal(parseInput('bonk aman gak?').query, 'bonk');
  assert.equal(parseInput('   ').kind, 'empty');
});
test('fixture risky token scores red with explained points', () => {
  const r = scoreRisk(fixture); assert.equal(r.band, 'red'); assert.ok(r.score >= 50);
  assert.ok(r.reasons.every(x => x.id && x.en)); assert.equal(r.confidence, 100);
});
test('calm token scores green; missing data lowers confidence, never invents', () => {
  const calm = scoreRisk({ mintAuthority: null, freezeAuthority: null, top1Pct: 5, top10Pct: 20, marketCapUsd: 5e9, volume24hUsd: 1e8, change24hPct: 1, listedOnCoinGecko: true });
  assert.equal(calm.band, 'green'); assert.equal(calm.score, 0);
  const unknown = scoreRisk({ listedOnCoinGecko: false });
  assert.ok(unknown.confidence < 50); assert.ok(unknown.score >= 15);
});
test('rupiah simulator levels', () => {
  assert.equal(rupiahSimulator(100000, 100000000).level, 'easy');
  assert.equal(rupiahSimulator(100000, 1000000).level, 'hard');
  assert.equal(rupiahSimulator(100000, 0), null);
});

test('parse: URLs, $ticker, slang; signature/truncated mint rejected, not cut into fake mint', () => {
  const usdc = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
  assert.equal(extractMint(`cek https://solscan.io/token/${usdc} dong`), usdc);
  assert.equal(extractMint(`https://pump.fun/coin/${usdc}`), usdc);
  assert.equal(parseInput('gimana $BONK dong, aman gak buat masuk?').query, 'bonk');
  assert.equal(parseInput('aman gak?').kind, 'empty');
  assert.equal(parseInput('5'.repeat(88)).kind, 'invalid-mint'); // tx signature length
  assert.equal(parseInput(usdc.slice(0, 30)).kind, 'invalid-mint'); // truncated paste
  assert.equal(extractMint('5'.repeat(88)), null);
  const two = parseInput(`wallet ${usdc} CA: DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`);
  assert.equal(two.ambiguous, true);
  assert.equal(two.mint, 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'); // CA: label wins
});
test('risk: NaN/garbage counts as missing, never as safe; thin data is never green', () => {
  const nan = scoreRisk({ mintAuthority: null, freezeAuthority: null, top1Pct: NaN, top10Pct: Infinity, marketCapUsd: NaN, volume24hUsd: NaN, change24hPct: NaN, listedOnCoinGecko: true });
  assert.ok(nan.confidence < 40, `confidence ${nan.confidence}`);
  assert.notEqual(nan.band, 'green');
  assert.ok(nan.reasons.every(r => !/NaN|Infinity/.test(r.id + r.en)));
  const unknown = scoreRisk({ listedOnCoinGecko: false });
  assert.equal(unknown.band, 'yellow'); // was green-by-default before: unknown != safe
  const over = scoreRisk({ top1Pct: 150, top10Pct: -5, listedOnCoinGecko: true });
  assert.equal(over.confidence, 0); // out-of-range percentages are missing data
});
test('risk: stablecoin depeg flagged; peg holding explained; reasons sorted by danger', () => {
  const base = { isStablecoin: true, mintAuthority: 'Issuer', freezeAuthority: 'Issuer', top1Pct: 5, top10Pct: 20, marketCapUsd: 5e10, volume24hUsd: 1e10, change24hPct: 0.1, listedOnCoinGecko: true };
  const calm = scoreRisk({ ...base, priceUsd: 0.999 });
  assert.equal(calm.band, 'green');
  const depeg = scoreRisk({ ...base, priceUsd: 0.82, change24hPct: -18 });
  assert.ok(depeg.score >= 40 && depeg.band !== 'green');
  assert.ok(depeg.reasons[0].points >= depeg.reasons[depeg.reasons.length - 1].points);
  assert.ok(depeg.reasons.some(r => /depeg/i.test(r.id)));
});
test('simulator: garbage amounts return null', () => {
  assert.equal(rupiahSimulator(NaN, 1000000), null);
  assert.equal(rupiahSimulator(-100000, 1000000), null);
  assert.equal(rupiahSimulator(100000, Infinity), null);
  assert.equal(rupiahSimulator(100000, 10000000).level, 'medium'); // exactly 1%
});
test('risk: disabled authority (null) is KNOWN data, not missing', () => {
  const bonkLike = scoreRisk({ mintAuthority: null, freezeAuthority: null, marketCapUsd: 1.6e8, volume24hUsd: 1.2e7, change24hPct: 2.4, listedOnCoinGecko: true });
  assert.equal(bonkLike.confidence, 63); // 5/8: only holders + reserve missing
  assert.equal(bonkLike.band, 'green');
  assert.ok(bonkLike.reasons.some(r => /Mint authority sudah dimatikan/.test(r.id)));
});
