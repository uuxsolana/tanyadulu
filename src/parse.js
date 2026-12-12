'use strict';
// Extract a Solana mint (base58, 32-44 chars) from free text in Indonesian/English,
// e.g. "bang token ini aman gak? DezXAZ8... tolong cek" — the way links arrive in WA groups.
// Explorer/DEX URLs work too (solscan.io/token/<mint>, pump.fun/coin/<mint>): the mint
// inside is a standalone base58 token. A candidate must NOT be part of a longer base58
// run, so a tx signature (87-88 chars) is never silently cut into a fake mint.
const MINT_RE = /(?<![1-9A-HJ-NP-Za-km-z])[1-9A-HJ-NP-Za-km-z]{32,44}(?![1-9A-HJ-NP-Za-km-z])/g;
const BASE58_RUN = /[1-9A-HJ-NP-Za-km-z]+/g;

function mintCandidates(text) {
  if (!text) return [];
  return [...new Set(String(text).match(MINT_RE) || [])]; // de-dupe, keep order
}
function extractMint(text) {
  const c = mintCandidates(text);
  if (!c.length) return null;
  // Prefer a candidate right after a label people paste ("CA:", "mint:", "contract"),
  // otherwise the first — in a forwarded message the token usually precedes any wallet.
  const s = String(text);
  for (const mint of c) {
    const i = s.indexOf(mint);
    const before = s.slice(Math.max(0, i - 24), i).toLowerCase();
    if (/(ca|mint|contract|kontrak|token|alamat|address)\s*[:=]?\s*$/.test(before)) return mint;
  }
  return c[0];
}

// Words that belong to the question, not the token name (ID + EN chat slang).
// Careful: never add a word that is itself a plausible ticker/name.
const STOP = /\b(aman|gak|nggak|ngga|tidak|enggak|cek|tolong|token|tokennya|koin|coin|crypto|kripto|ini|itu|bang|kak|bro|sis|min|gan|apakah|apa|gimana|bagaimana|bagus|jelek|beli|jual|masuk|harga|berapa|risiko|resiko|risk|scam|rug|rugpull|check|is|safe|should|i|buy|sell|the|what|about|dong|ya|sih|nih|tuh|buat|untuk|dari|yang|solana|pump|moon|allin|fomo|gas|hold|worth|layak|masih|udah|sudah|belum|bisa|akan|bakal|naik|turun|prospek|potensi|analisa|analisis|review|info)\b/g;

function parseInput(raw) {
  // Strip zero-width chars that WA copy-paste drags along.
  const text = String(raw || '').replace(/[\u200b-\u200d\ufeff]/g, '').trim();
  if (!text) return { kind: 'empty' };
  const candidates = mintCandidates(text);
  if (candidates.length) {
    return { kind: 'mint', mint: extractMint(text), candidates, ambiguous: candidates.length > 1, question: text };
  }
  // A long base58 run that is not a valid mint length = truncated mint or tx
  // signature. Say so plainly instead of searching CoinGecko for gibberish.
  const runs = text.match(BASE58_RUN) || [];
  const lone = runs.find(r => r.length >= 20 && (r.length < 32 || r.length > 44));
  if (lone && runs.length <= 3) return { kind: 'invalid-mint', length: lone.length, question: text };
  const cleaned = text.toLowerCase()
    .replace(/[$#]/g, ' ') // $BONK / #BONK -> bonk
    .replace(STOP, ' ')
    .replace(/[^a-z0-9 .\-]/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^[.\-]+|[.\-]+$/g, '').trim();
  if (!cleaned) return { kind: 'empty', question: text }; // e.g. just "aman gak?"
  return { kind: 'query', query: cleaned, question: text };
}
module.exports = { extractMint, mintCandidates, parseInput };
