# TanyaDulu 🛑 — Cek Token Solana Sebelum Beli

**Data by CoinGecko API** · Superteam × CoinGecko "Long Tail" Hackathon · **Consumer Apps track** · Built 12 Dec 2026 (during the 1–15 Dec build window)

> Got a Solana token link in a WhatsApp/Telegram group? Paste it here first.
> Indonesian retail users get token links forwarded in chat groups every day, priced in dollars, explained in English jargon. TanyaDulu answers the only question they actually ask — *"token ini aman gak?"* (is this token safe?) — in plain Bahasa Indonesia (EN toggle included), in Rupiah, with a traffic light, and a one-tap WhatsApp warning they can forward back to the group.

## What it does
1. **Paste anything**: a mint address, a ticker/name (`gimana $BONK dong?`), an explorer/DEX link, or the whole forwarded message (`bang token ini aman gak? EPjF… buruan`) — the agent extracts the mint. Tx signatures and truncated pastes are rejected with a plain-language explanation, never cut into a fake mint; multiple addresses / clone-token ambiguity surface as `warnings[]`.
2. **Grounded check** (every figure cites its endpoint; missing data is labeled, never invented):
   - CoinGecko: identity/categories by mint, price in **USD + IDR**, market cap, 24h volume & change; onchain reserve/pool when an API key is configured.
   - Solana public RPC (read-only, no wallet, no funds): mint & freeze authority, supply, largest-holder concentration.
3. **Transparent risk score 0–100** — published rules in `src/risk.js`, every point explained in ID/EN. Stablecoin issuer authority is scored as issuer-trust, not as a rug flag, and a stablecoin trading far from $1 is flagged as depeg risk. Thin evidence can never show green (confidence <40% forces yellow: unknown ≠ safe), and NaN/out-of-range figures count as missing, never as reassurance.
4. **Rupiah exit simulator**: "your Rp100.000 is X% of 24h volume → exiting is easy/medium/HARD" (labeled heuristic).
5. **Share back**: one-tap WhatsApp / copy / native-share warning with top reasons, exact mint (clone check), check-back link and WIB timestamp; **watchlist** on-device with re-check, score-change delta, and delete. Mobile-first UI: paste-from-clipboard, quick IDR amounts, loading skeleton with elapsed timer, retryable error cards (offline / rate-limit / not-found / timeout), risk meter, accessible touch targets.
6. **Agent surface**: `POST /api/agent` + `/openapi.json` expose the same grounded pipeline as a tool.

## Run it (judges: 30 seconds, zero dependencies, no key needed)
```bash
node server.js          # http://localhost:4173
npm test                # 9 unit tests
npm run smoke           # UI + health + labeled fixture + LIVE USDC via CoinGecko & Solana
```
Node ≥18 only. Without a key it uses CoinGecko **public** endpoints + Solana public RPC.
Optional: copy `.env.example` → `.env` values into your environment; a free CoinGecko **demo/Analyst** key (`COINGECKO_API_KEY`, `COINGECKO_PLAN=demo|pro`) unlocks onchain reserve/pool data. **Never commit a real key** (`.env` is gitignored).

Try: `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` (USDC, calm), `bonk aman gak?` (ticker + Indonesian question), `demo-risky` (⚠️ clearly-labeled synthetic fixture showing the red path — not a real token, never presented as live).

## API
- `GET /api/analyze?input=<mint|ticker|question>&amountIdr=100000`
- `POST /api/agent {"question":"…","amountIdr":100000}` · `GET /openapi.json` · `GET /api/health`
Response: `token`, `risk{score,band,confidence,reasons[]}`, `simulator`, `log[]` (agent decision log), `citations[]`, `missing[]`, `warnings[]`, `attribution`.

## Demo & screenshots
- **Live demo:** https://blend-plume-oxmw0.ship.place/ (static build of the same `src/` pipeline; browser calls CoinGecko public API + Solana RPC directly — `/api/*` agent endpoints exist in the Node version)
- **Demo video:** `tanyadulu-demo.mp4` (1:37, EN voiceover + subtitles; live USDC/BONK checks + clearly-labeled synthetic red fixture)
- **Screenshots:** `screenshots/` (USDC green, BONK agent log, red fixture, WhatsApp share)

## Honest limits
- Public Solana RPC rate-limits `getTokenLargestAccounts` (HTTP 429 observed 12 Dec 2026) → holder concentration is then reported **missing** and confidence drops; it is never estimated. A dedicated RPC (`SOLANA_RPC_URL`) or CoinGecko Analyst onchain endpoints fix this.
- Largest accounts include liquidity pools, so concentration is an upper bound — the UI says so.
- Heuristic risk check, **not financial advice**. No wallet connection, no transactions, no funds — read-only by design (safe for first-time users).

## Structure
`server.js` (zero-dep HTTP) · `src/parse.js` (Indonesian message parsing) · `src/clients.js` (CoinGecko/Solana, cache+timeout) · `src/analyze.js` (agent pipeline) · `src/risk.js` (published scoring rules) · `public/` (mobile-first ID/EN UI) · `test/`, `scripts/smoke.js`, `fixtures/` (labeled synthetic demo).

MIT licensed. Attribution "Data by CoinGecko API" is shown in the UI footer, API responses, and share text.
