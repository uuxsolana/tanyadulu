# Long Tail (CoinGecko API × Superteam) — Profil & Claim Analyst

Riset publik 12 Des 2026 ~21:19 WIB. Tanpa login, tanpa buat akun, tanpa submit form.

## Deadline kritis
- **Claim Analyst API (form Tally): 12 Des 23:59 UTC = 13 Des 06:59 WIB.** Lewat itu tidak dapat key gratis.
- Submit proyek: 15 Des 23:59 UTC = 16 Des 06:59 WIB, lewat Superteam Earn.
- Hasil: 22 Des. Build window 1–15 Des.
- Pool: $125.000+ total nilai = $31.250 USDC + plan CoinGecko API senilai $90.432 + 8 HP Seeker, 5 track, 25 pemenang (5/track).

## 1. Profil Superteam Earn `acengtg` — TIDAK DITEMUKAN publik
- Search `site:superteam.fun/earn/t/ acengtg` → **no results**.
- Search `"acengtg" superteam.fun` → tidak ada halaman talent acengtg (hasil lain: battle.training dll).
- Fetch langsung pola URL talent `https://superteam.fun/earn/t/acengtg/` → error 500 / page not found.
- Kesimpulan: **belum ada profil publik acengtg yang terindeks** (atau username-nya beda / belum publik). Anggap harus buat baru. Kalau saat signup email lassho3@gmail.com ternyata sudah terdaftar, pakai jalur login/verifikasi, jangan buat akun kedua.

## 2. Track (5) — https://superteam.fun/earn/hackathon/long-tail

| Track | Listing | Lens juri |
|---|---|---|
| AI Agents with CoinGecko Data | https://superteam.fun/earn/listing/long-tail-ai-agents-with-coingecko-data/ | Bertindak andal sendiri? Jawaban grounded di data? |
| Trading & Financial Markets | https://superteam.fun/earn/listing/long-tail-trading-and-financial-markets-with-coingecko-data/ | Angka benar? Risiko ditangani/terlihat? |
| Consumer Apps | https://superteam.fun/earn/listing/long-tail-consumer-apps-with-coingecko-data/ | Orang awam kripto bisa pakai tanpa bantuan? |
| Analytics, Data & Media | https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/ | Insight orisinal + akurat, layak dibagikan? |
| Seeker Mobile Apps (ditambah 4 Des) | dari halaman hackathon di atas | Native Android untuk Solana dApp Store/Seeker; wrapped web app TIDAK diterima |

- **Jumlah submission per track: tidak terlihat** di teks publik yang ter-fetch (counter-nya JS/login-side). Cek langsung di HP saat buka tiap listing — biasanya tampil di header listing.
- Hadiah 4 track utama sama: 1st $3.000 USDC + Lite 1 thn ($5.988), 2nd $2.000 + Lite, 3rd $1.250 + Lite, 4th–5th Analyst 1 thn ($1.548, bukan cash). USDC hanya juara 1–3.
- Seeker: 1st $3.000 + 3 HP + plan 1 thn, 2nd $2.000 + 2 HP + 1 thn, 3rd $1.250 + 1 HP + 1 thn, 4th–5th 1 HP + plan 6 bln. USDC+HP dari Solana Mobile, ada cek identitas sebelum payout, kirim HP tergantung negara.

### Kriteria juri (semua track sama)
1. Usefulness — masalah nyata untuk user spesifik; dipakai lagi minggu depan?
2. CoinGecko data at work — data menggerakkan produk, dipakai dengan benar.
3. Execution — jalan end-to-end, juri bisa run dari README.
4. Solana integration — onchain data / wallet / payment / program / Actions / Blinks yang bermakna.
5. Design & demo — UX jelas, cerita 3 menit jelas.

### Syarat submit proyek (per listing)
- Link live app/demo (kalau agent/bot tanpa UI: link repo).
- Repo GitHub publik.
- Video demo maks 3 menit (YouTube/Loom/X), bisa dibuka siapa pun dengan link.
- README: langkah setup + `.env.example` (tanpa key asli), bagian "How CoinGecko API is used", bagian "How Solana is used", 2–4 screenshot/GIF, dan untuk proyek lama: apa yang dibangun sejak 1 Des.
- Atribusi data CoinGecko di mana pun ditampilkan.
- Eligibility: individu/tim worldwide (tunduk terms Superteam + regional CoinGecko); dibangun selama hackathon (proyek lama hanya fitur baru terpisah sejak 1 Des); 1 proyek 1 track (boleh beda proyek di track lain, menang maks 1x/track); CoinGecko API inti produk; wajib pakai Solana; jangan commit API key (leaked key / hasil fabrikasi = gugur).
- Tidak dinilai: slide/mockup/concept video tanpa build jalan; sebut CoinGecko tapi tak pakai API bermakna; template/Builder Kit recipe ganti kulit.
- Build in public di X tag @coingecko_api + @superteam (dianjurkan).

## 3. Form claim Analyst — https://tally.so/r/4arjxO
Judul: "Coingecko API × Superteam Solana Hackathon | Claim your Analyst access".
Isi: key Analyst gratis s.d. 31 Des 2026 (REST + WebSocket, tanpa webhook; 500k calls, 500 RPM), dikirim via email. Ini registrasi akses API, BUKAN submit proyek final.

Field yang terlihat di fetch publik, urut:
1. **Email address** — "We'll send your hackathon API access here." → `lassho3@gmail.com`
2. **Name** → nama Budi (pakai nama asli agar cocok profil/payout)
3. **X (Twitter) handle/profile link (optional)** → `@acengtg`
4. **Link to your Superteam Earn profile** — dipakai mencocokkan registrasi API dengan partisipasi hackathon → URL profil setelah dibuat, pola `https://superteam.fun/earn/t/<username>/`
5. **GitHub profile URL (optional)** → isi kalau punya, kosongkan kalau tidak
6. **Country you currently reside in (required, eligibility)** → `Indonesia`

Catatan jujur: fetch teks berhenti di field negara; kalau di HP masih ada field/checkbox di bawahnya (mis. persetujuan terms), isi/centang seperlunya sebelum submit. Tidak ada field bayar/KYC di bagian yang terlihat.

## 4. Langkah Budi di HP (urut, estimasi total 10–15 menit)

### A. Buat profil Superteam Earn (±5–8 menit)
1. Buka https://superteam.fun/earn/hackathon/long-tail → tap Sign up / Get started (atau buka https://superteam.fun/earn lalu Sign up).
2. Daftar pakai email `lassho3@gmail.com`. Buka email, tap link verifikasi / masukkan kode.
   - Kalau muncul "email already registered": login saja, lanjut lengkapi profil.
3. Isi talent profile: username `acengtg` (kalau diambil orang, coba `acengtg-id` / `acengtg_sol` lalu kabari Ryu username finalnya), nama asli, negara **Indonesia**, skill: Development / AI, link X `@acengtg`, bio singkat 1–2 kalimat.
4. Kalau diminta wallet Solana untuk payout: isi alamat Solana milik sendiri saja (alamat publik). **Jangan pernah masukkan seed phrase/private key.** Kalau bisa di-skip, skip dulu — KYC/identitas umumnya baru saat payout kalau menang, bukan saat daftar.
5. Simpan profil, buka halaman profilmu, **copy URL-nya** (pola `superteam.fun/earn/t/acengtg/`). Kirim URL itu ke Ryu.

### B. Claim Analyst API (±2–3 menit, SEBELUM 13 Des 06:59 WIB)
6. Buka https://tally.so/r/4arjxO
7. Isi persis: Email `lassho3@gmail.com` · Name: nama asli · X: `@acengtg` · Superteam profile: paste URL dari langkah 5 · GitHub: isi/kosongkan · Country: `Indonesia`. Scroll sampai bawah, centang persetujuan kalau ada.
8. Submit. Screenshot halaman konfirmasi, kirim ke Ryu.
9. Cek inbox lassho3@gmail.com (termasuk Spam/Promotions) untuk email key Analyst dari CoinGecko. **Jangan posting key di mana pun**; teruskan ke Ryu saja biar langsung dipakai build. Key berlaku s.d. 31 Des, jangan dishare/dijual (bisa di-revoke).

### C. Setelah itu
10. Ryu build + siapkan repo publik, demo ≤3 menit, README sesuai syarat di atas; submit proyek lewat listing track terpilih sebelum 16 Des 06:59 WIB. Budi mungkin perlu tap submit/konfirmasi akhir di akunnya.

## Sumber
- https://superteam.fun/earn/hackathon/long-tail (fetch 12 Des 2026)
- 4 listing track di tabel (fetch 12 Des 2026); track Seeker dari halaman hackathon + pengumuman Solana Mobile 4 Des
- https://tally.so/r/4arjxO (fetch 12 Des 2026)
- Builder Kit: https://faint-thicket-5vqq.here.now/start/index.html
