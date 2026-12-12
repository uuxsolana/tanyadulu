# SUBMISSION — Long Tail (Superteam Earn) — copy-paste ready, Budi approved "gas gas" 12 Dec 21:37 WIB
Deadline: **16 Dec 2026 06:59 WIB** · Hasil 22 Dec 2026 · Audit gate WR95–100 TIDAK lolos (lihat AUDIT.md) — entri oportunistik, keputusan final Budi.

## Field-by-field (isi persis begini di form Superteam Earn)

**Track:**
```
Consumer Apps
```

**Project name / Title:**
```
TanyaDulu — Cek Token Solana Sebelum Beli (Ask First: Solana Token Safety Check in Bahasa Indonesia)
```

**One-liner / Tagline:**
```
Paste a forwarded WhatsApp token message, get a plain-Bahasa traffic-light risk check in Rupiah — powered by CoinGecko API + Solana RPC, read-only, no wallet.
```

**Team X handle:**
```
@acengtg
```
(confirm before submit)

**Live demo URL:**
```
https://blend-plume-oxmw0.ship.place/
```
⚠️ ship.page anonymous deploy, expire **19 Dec 2026 21:24 WIB** — Budi WAJIB claim (gratis +30 hari, URL tetap) sebelum submit/judging, lihat HOSTING.md opsi A. Jangan taruh claim URL di submission/repo.

**GitHub repo URL:**
```
<TODO — public GitHub URL, push repo ini; cek tidak ada .env/API key ter-commit>
```

**Demo video URL (≤3 min):**
```
<TODO — upload tanyadulu-demo.mp4 (1:37, 1280×720, EN voiceover + burned EN subtitles) ke YouTube/Loom/X, tempel URL di sini>
```

**Superteam Earn profile:**
```
https://superteam.fun/earn/t/acengtg
```

**Screenshots (upload 4 file di folder screenshots/):**
```
screenshots/1-usdc-green.png · 2-bonk-agent-log.png · 3-red-fixture.png · 4-whatsapp-share.png
```

## Description (paste-ready, EN)
```
TanyaDulu answers the question Indonesian retail users actually ask when a Solana token link lands in their WhatsApp group: "is this safe?" Paste the whole forwarded message, a mint, or a ticker (try: "bonk aman gak?") — the agent extracts the mint, checks CoinGecko market data (price in Rupiah + USD, market cap, 24h volume/change) and Solana onchain facts (mint/freeze authority, holder concentration), and returns a plain-Bahasa traffic light with a transparent 0–100 risk score where every point is explained and every figure cites its endpoint. Missing data is labeled, never invented — when public RPC rate-limits holder data, confidence drops instead of guessing. A Rupiah exit simulator shows whether your Rp100.000 could actually get out, and one tap forwards a plain-language warning back to the group via WhatsApp. Watchlist with re-check is stored on-device. Read-only by design: no wallet, no funds, safe for first-time users. EN toggle included for judges; the same grounded pipeline is exposed as an agent tool (POST /api/agent + OpenAPI) in the Node version. Built during the hackathon window (12 Dec 2026), zero dependencies, runs keyless on CoinGecko public endpoints.
```

## Role of the CoinGecko API (paste-ready)
```
Core data engine: /search (ticker/name resolution, e.g. "bonk" → mint), /coins/{id} (Solana platform address), /coins/solana/contract/{mint} (identity/categories incl. stablecoin context, so USDC issuer authority is scored as issuer-trust, not a rug flag), /simple/token_price/solana (USD+IDR price, market cap, 24h volume/change). With a demo/Analyst key it also calls /onchain/networks/solana/tokens/{mint} for pool reserve. Works keyless on public endpoints; attribution "Data by CoinGecko API" is shown in the UI footer, API responses, and WhatsApp share text.
```

## How it uses Solana (paste-ready)
```
Solana token data end-to-end: mint extraction from Indonesian chat messages, read-only Solana JSON-RPC (getAccountInfo jsonParsed for mint/freeze authority + supply, getTokenLargestAccounts for holder concentration with publicnode fallback), and Solana-specific CoinGecko contract/onchain endpoints. No transactions, no wallet connection by design — consumer safety for first-time users who receive token links in chat groups.
```

## Checklist sebelum submit
- [ ] Budi: profil Superteam Earn + claim free Analyst API (form tutup **13 Dec 06:59 WIB** — malam ini); key via email, simpan mode 600, jangan commit
- [ ] Budi: claim ship.page (HOSTING.md opsi A, ±2 mnt dari HP) supaya live URL tidak expire 19 Dec saat judging
- [ ] Repo GitHub publik ter-push (cek `.env`/key tidak ikut; `.gitignore` sudah ada)
- [ ] Upload `tanyadulu-demo.mp4` ke YouTube/Loom/X → tempel URL di atas (Budi yang upload)
- [ ] Upload 4 screenshot dari `screenshots/`
- [ ] Re-run `npm test && npm run smoke`; verifikasi atribusi "Data by CoinGecko API" terlihat di live URL
- [ ] Budi final approval submit (gate WR di AUDIT.md tidak lolos — submit hanya sebagai entri oportunistik sadar risiko)
