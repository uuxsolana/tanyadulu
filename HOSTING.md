# HOSTING — TanyaDulu hosted UI (gratis, tanpa akun Budi)

## Live sekarang ✅
- **URL: https://blend-plume-oxmw0.ship.place/**
- Deploy: 12 Des 2026 ~21:24 WIB, ship.page anonymous zip deploy (tanpa akun/kartu).
- **Expire: Sabtu 19 Des 2026 21:24 WIB** (7 hari). Deadline submit Rabu
  16 Des 2026 06:59 WIB — URL aman untuk submit, tapi judging sesudahnya
  bisa lewat 19 Des, jadi WAJIB salah satu pengaman di bawah.
- Terverifikasi 12 Des: `/`, `/core.js`, `/app.js`, `/style.css`,
  `/openapi.json` semua HTTP 200 dari URL live; pipeline live diuji
  (USDC → skor 10 hijau, harga Rp, mint authority terbaca; fixture
  `demo-risky` → 100 merah).

## Cara kerja versi hosted (penting, jujur ke juri)
ship.page/Netlify Drop = hosting **statis**, server Node tidak jalan di sana.
`scripts/build-static.js` membundel pipeline `src/` yang sama persis ke
`dist-static/core.js`; browser juri memanggil langsung:
CoinGecko public API (CORS `*`, tanpa key) + Solana public RPC read-only
(CORS `*`; fallback `solana-rpc.publicnode.com` bila
`api.mainnet-beta.solana.com` menolak/rate-limit — teramati HTTP 403 dari
jaringan VM 12 Des). Hasil, skor, sitasi, label data-hilang: identik dengan
versi Node. Bedanya: endpoint `/api/analyze` & `/api/agent` hanya ada di
versi Node (`node server.js`); versi hosted tidak punya API server.
Tidak ada key/secret di bundle (mode publik memang tanpa key).

## Pengaman expiry — pilih satu (rekomendasi: A, 2 menit dari HP)
### A. Claim ship.page (gratis, +30 hari, URL tidak berubah)
1. Minta **claim URL privat** ke agent (tersimpan di
   `dist/ship-deploy.json`, mode 600 — JANGAN taruh di submission/repo;
   siapa pun yang pegang link itu bisa claim halamannya).
2. Buka claim URL di HP sebelum 19 Des 21:24 WIB → buat/login akun
   ship.page gratis (email Budi sendiri) → halaman tersimpan 30 hari.
### B. Redeploy segar 15 Des (tanpa akun, URL BARU)
Agent jalankan ulang build + deploy 15 Des → expire geser ke ~22 Des,
tapi URL berubah, jadi URL di submission harus yang baru. Hanya aman
kalau dilakukan SEBELUM submit final.
### C. Netlify permanen (gratis, akun Budi, URL stabil selamanya)
Zip siap: `dist/tanyadulu-static.zip` (11,6 KB).
1. Di HP buka https://app.netlify.com/drop — **login/daftar dulu**
   (email/GitHub Budi). Tanpa login, deploy anonim Netlify dihapus
   dalam 1 jam kalau tidak di-claim.
2. Upload `tanyadulu-static.zip` (agent kirim filenya ke Budi).
3. Netlify kasih URL `*.netlify.app` → kirim ke agent untuk verifikasi +
   update submission. Opsional: Site settings → Change site name jadi
   `tanyadulu` bila tersedia.

## Rebuild / redeploy (agent)
```bash
node scripts/build-static.js   # -> dist-static/ + dist/tanyadulu-static.zip
curl -X POST "https://ship.page/deploy?agent=muse" \
  -H "Content-Type: application/zip" \
  --data-binary @dist/tanyadulu-static.zip   # simpan respons mode 600
```
Catatan: deploy anonim baru = URL baru + claim token baru; yang lama tetap
hidup sampai expire-nya. Jangan commit `dist/ship-deploy.json`.
