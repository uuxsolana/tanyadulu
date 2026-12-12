'use strict';
// Transparent, auditable risk rules. Every point is explained; missing data
// lowers confidence instead of being invented. Score 0 (calmer) .. 100 (danger).
// Non-finite / out-of-range figures count as MISSING, never as reassuring data.
const fin = v => typeof v === 'number' && Number.isFinite(v);
const pct = v => fin(v) && v >= 0 && v <= 100;
const pos = v => fin(v) && v > 0;

function scoreRisk(d) {
  d = d || {};
  const reasons = []; let score = 0; let known = 0; let possible = 0;
  const add = (points, id, en) => { score += points; reasons.push({ points, id, en }); };
  const ok = (id, en) => reasons.push({ points: 0, id, en });
  const check = (present) => { possible++; if (present) known++; return present; };

  if (check(d.mintAuthority !== undefined)) { // null = disabled (known), undefined = unknown
    if (d.mintAuthority && d.isStablecoin) add(5, 'Mint authority aktif — untuk stablecoin ini desain issuer, risikonya kepercayaan ke issuer (supply bisa ditambah issuer).', 'Mint authority active — by design for a stablecoin; the risk is issuer trust (issuer can mint more).');
    else if (d.mintAuthority) add(25, 'Mint authority masih aktif — pemilik bisa mencetak token baru sepihak, porsi kamu bisa terdilusi / harga ditekan.', 'Mint authority still active — the owner can mint new tokens unilaterally, diluting holders.');
    else ok('Mint authority sudah dimatikan — supply tidak bisa ditambah lagi.', 'Mint authority is disabled — supply cannot grow.');
  }
  if (check(d.freezeAuthority !== undefined)) {
    if (d.freezeAuthority && d.isStablecoin) add(5, 'Freeze authority aktif — issuer stablecoin bisa membekukan wallet (biasanya untuk kepatuhan hukum).', 'Freeze authority active — the stablecoin issuer can freeze wallets (usually for legal compliance).');
    else if (d.freezeAuthority) add(20, 'Freeze authority masih aktif — wallet pemegang bisa dibekukan, tokenmu bisa tidak bisa dijual.', 'Freeze authority still active — holder wallets can be frozen; you might be unable to sell.');
    else ok('Freeze authority sudah dimatikan — wallet tidak bisa dibekukan sepihak.', 'Freeze authority is disabled — wallets cannot be frozen unilaterally.');
  }
  // Stablecoin peg: a "stable" coin far from $1 is itself the emergency.
  if (d.isStablecoin && check(pos(d.priceUsd))) {
    const dev = Math.abs(d.priceUsd - 1) * 100;
    if (dev > 10) add(30, `Stablecoin ini harganya $${d.priceUsd.toFixed(3)}, jauh dari $1 (selisih ${dev.toFixed(1)}%) — tanda depeg/krisis issuer.`, `This stablecoin trades at $${d.priceUsd.toFixed(3)}, far from $1 (${dev.toFixed(1)}% off) — depeg/issuer-crisis sign.`);
    else if (dev > 2) add(12, `Harga stablecoin $${d.priceUsd.toFixed(3)} meleset ${dev.toFixed(1)}% dari $1 — pantau, bisa awal depeg.`, `Stablecoin price $${d.priceUsd.toFixed(3)} is ${dev.toFixed(1)}% off the $1 peg — watch for depeg.`);
    else ok(`Harga stablecoin $${d.priceUsd.toFixed(3)} — peg $1 masih terjaga.`, `Stablecoin at $${d.priceUsd.toFixed(3)} — the $1 peg is holding.`);
  }
  if (check(pct(d.top1Pct))) {
    if (d.top1Pct > 30) add(20, `Holder terbesar pegang ${d.top1Pct.toFixed(1)}% supply — kalau dia jual, harga bisa runtuh (angka ini bisa termasuk pool likuiditas).`, `Largest holder controls ${d.top1Pct.toFixed(1)}% of supply — one sell can crash the price (may include a liquidity pool).`);
    else if (d.top1Pct > 15) add(10, `Holder terbesar pegang ${d.top1Pct.toFixed(1)}% supply — cukup besar untuk menggoyang harga (bisa termasuk pool).`, `Largest holder controls ${d.top1Pct.toFixed(1)}% of supply — enough to move the price (may include a pool).`);
    else ok(`Holder terbesar hanya ${d.top1Pct.toFixed(1)}% supply — tidak ada satu dompet dominan.`, `Largest holder is only ${d.top1Pct.toFixed(1)}% of supply — no single dominant wallet.`);
  }
  if (check(pct(d.top10Pct))) {
    if (d.top10Pct > 60) add(15, `10 holder terbesar pegang ${d.top10Pct.toFixed(1)}% supply — kepemilikan sangat terkonsentrasi.`, `Top 10 holders control ${d.top10Pct.toFixed(1)}% of supply — highly concentrated.`);
    else if (d.top10Pct > 40) add(7, `10 holder terbesar pegang ${d.top10Pct.toFixed(1)}% supply — cukup terkonsentrasi.`, `Top 10 holders control ${d.top10Pct.toFixed(1)}% of supply — fairly concentrated.`);
    else ok(`10 holder terbesar pegang ${d.top10Pct.toFixed(1)}% supply — penyebaran relatif sehat.`, `Top 10 holders control ${d.top10Pct.toFixed(1)}% of supply — reasonably spread.`);
  }
  if (check(pos(d.marketCapUsd))) {
    if (d.marketCapUsd < 100000) add(15, 'Market cap di bawah $100rb — sangat tipis, harga gampang digerakkan satu orang.', 'Market cap under $100k — very thin, one person can move the price.');
    else if (d.marketCapUsd < 1000000) add(8, 'Market cap di bawah $1jt — masih long-tail berisiko, likuiditas tipis.', 'Market cap under $1M — still risky long-tail, thin liquidity.');
    else ok('Market cap di atas $1jt — bukan token mikro.', 'Market cap above $1M — not a micro token.');
  } else if (d.listedOnCoinGecko === false) {
    add(15, 'Tidak ditemukan data pasar CoinGecko untuk mint ini — anggap belum terverifikasi, rawan token kloningan/palsu.', 'No CoinGecko market data found for this mint — treat as unverified; clone/fake-token risk.');
  }
  if (check(fin(d.volume24hUsd) && d.volume24hUsd >= 0 && pos(d.marketCapUsd))) {
    const ratio = d.volume24hUsd / d.marketCapUsd;
    if (ratio < 0.005) add(10, 'Volume 24 jam <0,5% market cap — sepi, keluar posisi bisa susah / kena slippage besar.', '24h volume <0.5% of market cap — quiet market; exiting may be hard or slip badly.');
    else if (ratio > 2) add(8, 'Volume 24 jam >2× market cap — pola churn/pump perlu dicurigai (bisa wash trading).', '24h volume >2x market cap — possible churn/pump or wash-trading pattern.');
    else ok('Volume 24 jam sebanding market cap — aktivitas pasar terlihat wajar.', '24h volume is in line with market cap — activity looks normal.');
  }
  if (check(fin(d.change24hPct))) {
    const c = d.change24hPct, a = Math.abs(c);
    const arah = c >= 0 ? 'naik' : 'turun', dir = c >= 0 ? 'up' : 'down';
    if (a > 50) add(10, `Harga ${arah} ${a.toFixed(1)}% dalam 24 jam — volatilitas ekstrem, ${c >= 0 ? 'rawan beli di puncak lalu dibanting' : 'bisa tanda dump/rug sedang berjalan'}.`, `Price ${dir} ${a.toFixed(1)}% in 24h — extreme volatility${c >= 0 ? '; buying the top is a real risk' : '; possible dump/rug in progress'}.`);
    else if (a > 25) add(5, `Harga ${arah} ${a.toFixed(1)}% dalam 24 jam — gerakan besar, hati-hati FOMO.`, `Price ${dir} ${a.toFixed(1)}% in 24h — a big move; beware FOMO.`);
    else ok(`Perubahan 24 jam ${c >= 0 ? '+' : ''}${c.toFixed(1)}% — relatif tenang.`, `24h change ${c >= 0 ? '+' : ''}${c.toFixed(1)}% — relatively calm.`);
  }
  if (check(pos(d.reserveUsd))) {
    if (d.reserveUsd < 10000) add(15, 'Likuiditas pool di bawah $10rb — jual sedikit saja bisa membuat harga anjlok.', 'Pool liquidity under $10k — even a small sell can crash the price.');
    else if (d.reserveUsd < 50000) add(8, 'Likuiditas pool di bawah $50rb — keluar posisi besar akan menekan harga.', 'Pool liquidity under $50k — a larger exit will push the price down.');
    else ok('Likuiditas pool di atas $50rb.', 'Pool liquidity above $50k.');
  }
  score = Math.min(100, score);
  const confidence = possible ? Math.round((known / possible) * 100) : 0;
  let band = score >= 50 ? 'red' : score >= 25 ? 'yellow' : 'green';
  // Never show green on thin evidence: few data points + low score means
  // "unknown", not "safe". Band drops to yellow; score itself is not inflated.
  if (band === 'green' && confidence < 40) {
    band = 'yellow';
    reasons.push({ points: 0, id: `Data yang berhasil dicek terlalu sedikit (keyakinan ${confidence}%) — skor rendah di sini artinya BELUM TAHU, bukan aman.`, en: `Too little data could be checked (confidence ${confidence}%) — a low score here means UNKNOWN, not safe.` });
  }
  // Biggest dangers first so the top of the list is what matters.
  reasons.sort((a, b) => b.points - a.points);
  return { score, band, confidence, reasons };
}
// Rupiah exit simulator: how big is your money vs 24h volume (heuristic, labeled).
function rupiahSimulator(amountIdr, volume24hIdr) {
  if (!pos(amountIdr) || !pos(volume24hIdr)) return null;
  const pctOfVolume = (amountIdr / volume24hIdr) * 100;
  if (!Number.isFinite(pctOfVolume)) return null;
  const level = pctOfVolume >= 5 ? 'hard' : pctOfVolume >= 1 ? 'medium' : 'easy';
  return { amountIdr, pctOfVolume, level };
}
module.exports = { scoreRisk, rupiahSimulator };
