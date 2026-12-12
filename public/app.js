'use strict';
// Safe storage: some in-app browsers (WA/IG webview) throw on localStorage.
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};
let lang = store.get('td-lang') === 'en' ? 'en' : 'id', last = null, busy = false;
const $ = s => document.querySelector(s);
const t = (id, en) => lang === 'id' ? id : en;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fin = n => typeof n === 'number' && Number.isFinite(n);

// Prices of meme tokens live far below Rp1 / $0.000001 — keep significant digits
// instead of rounding them to a misleading "Rp0".
function fmtSmall(n, prefix, locale) {
  if (!fin(n)) return '—';
  const a = Math.abs(n);
  const digits = a === 0 ? 0 : a >= 100 ? 0 : a >= 1 ? 2 : Math.min(10, Math.max(4, 2 - Math.floor(Math.log10(a))));
  return prefix + n.toLocaleString(locale, { minimumFractionDigits: 0, maximumFractionDigits: digits });
}
const fmtRp = n => fmtSmall(n, 'Rp', 'id-ID');
const fmtUsd = n => fmtSmall(n, '$', 'en-US');
const fmtCompactUsd = n => fin(n) ? '$' + n.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 2 }) : '—';
const fmtPct = n => !fin(n) ? '—' : (n > 0 && n < 0.01 ? '<0,01%' : n.toFixed(2).replace('.', lang === 'id' ? ',' : '.') + '%');
const fmtChange = n => fin(n) ? `${n > 0 ? '▲ +' : n < 0 ? '▼ ' : ''}${n.toFixed(2)}%` : '—';

function toast(msg) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
  document.body.appendChild(el); setTimeout(() => el.remove(), 2600);
}
function applyLang() {
  document.querySelectorAll('[data-id]').forEach(el => el.textContent = el.dataset[lang]);
  $('#lang').textContent = lang === 'id' ? 'EN' : 'ID';
  document.documentElement.lang = lang;
}
$('#lang').onclick = () => { lang = lang === 'id' ? 'en' : 'id'; store.set('td-lang', lang); applyLang(); if (last) render(last); renderWatch(); };
document.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { $('#input').value = b.dataset.ex; check(); });
document.querySelectorAll('[data-amt]').forEach(b => b.onclick = () => { $('#amount').value = b.dataset.amt; toast(t('Rencana beli: ', 'Planned buy: ') + fmtRp(+b.dataset.amt)); });
$('#clear').onclick = () => { $('#input').value = ''; $('#input').classList.remove('invalid'); $('#status').innerHTML = ''; $('#input').focus(); };
$('#paste').onclick = async () => {
  try {
    const text = await navigator.clipboard.readText();
    if (!text.trim()) return toast(t('Clipboard kosong.', 'Clipboard is empty.'));
    $('#input').value = text.trim(); check();
  } catch { toast(t('Browser tidak izinkan baca clipboard — tekan lama kolomnya lalu Tempel.', 'Clipboard read blocked — long-press the box and tap Paste.')); $('#input').focus(); }
};
$('#input').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) check(); });
$('#input').addEventListener('input', () => $('#input').classList.remove('invalid'));

function setBusy(on) {
  busy = on;
  document.querySelectorAll('#go,[data-ex],[data-amt],#paste').forEach(b => b.disabled = on);
  $('#result').setAttribute('aria-busy', on ? 'true' : 'false');
}
async function check() {
  if (busy) return;
  const input = $('#input').value.trim();
  if (!input) {
    $('#input').classList.add('invalid'); $('#input').focus();
    $('#status').innerHTML = `<div class="errorbox">⚠️ ${t('Kolomnya masih kosong. Tempel alamat token, ticker (mis. bonk), atau pesan WA yang memuatnya — atau tap contoh di atas.', 'Nothing to check yet. Paste a token address, a ticker (e.g. bonk), or the chat message — or tap an example above.')}</div>`;
    return;
  }
  if (!navigator.onLine) {
    $('#status').innerHTML = `<div class="errorbox">📴 ${t('Kamu lagi offline. Sambungkan internet lalu coba lagi.', 'You are offline. Reconnect and try again.')}</div>`;
    return;
  }
  const amount = Math.min(Math.max(Number($('#amount').value) || 100000, 0), 1e12) || 100000;
  setBusy(true);
  const started = Date.now();
  const tick = () => {
    const s = Math.floor((Date.now() - started) / 1000);
    $('#status').innerHTML = `<div class="loading"><div class="spinner"></div><div>${t('Lagi cek CoinGecko + Solana…', 'Checking CoinGecko + Solana…')} ${s}s<br><span class="muted">${t('Biasanya 3–15 detik. Jangan tutup halaman ini.', 'Usually 3–15 seconds. Keep this page open.')}</span></div></div><div class="skeleton" aria-hidden="true"><div></div><div></div><div></div></div>`;
  };
  tick(); const timer = setInterval(tick, 1000);
  const ctrl = new AbortController(); const abortTimer = setTimeout(() => ctrl.abort(), 35000);
  try {
    const r = await fetch(`/api/analyze?input=${encodeURIComponent(input)}&amountIdr=${encodeURIComponent(amount)}`, { signal: ctrl.signal });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(data.error || ('HTTP ' + r.status)); e.status = r.status; throw e; }
    last = data; $('#status').innerHTML = ''; render(data, true);
    history.replaceState(null, '', '?token=' + encodeURIComponent(data.source === 'fixture-demo' ? 'demo-risky' : data.token.mint));
  } catch (e) {
    const enMsg = { 400: 'That input could not be read as a token. Paste the full mint address (32–44 characters) or a ticker.', 404: 'Not found on CoinGecko. Try pasting the Solana mint address instead.', 422: 'Found on CoinGecko, but it has no Solana address — probably not a Solana token.', 429: 'CoinGecko rate limit. Wait about a minute and retry, or paste the mint directly.', 502: 'Could not reach CoinGecko. Check your connection and retry.' }[e.status];
    const msg = e.name === 'AbortError'
      ? t('Kelamaan (>35 detik) — jaringan/data lagi lambat. Coba lagi.', 'Timed out (>35s) — network or data source is slow. Try again.')
      : lang === 'en' && enMsg ? enMsg
      : e instanceof TypeError ? t('Gagal terhubung ke server. Cek koneksi internetmu lalu coba lagi.', 'Could not reach the server. Check your connection and retry.')
      : e.message;
    $('#status').innerHTML = `<div class="errorbox">⚠️ ${esc(msg)}<div class="chips"><button id="retry" type="button">🔁 ${t('Coba lagi', 'Retry')}</button></div></div>`;
    $('#retry').onclick = check;
  } finally { clearInterval(timer); clearTimeout(abortTimer); setBusy(false); }
}
$('#go').onclick = check;

function verdictText(d) {
  if (d.risk.band === 'red') return t('🔴 JANGAN BELI DULU — risiko tinggi', "🔴 DON'T BUY YET — high risk");
  if (d.risk.band === 'yellow') return t('🟡 HATI-HATI — ada tanda bahaya / data kurang', '🟡 CAREFUL — warning signs / thin data');
  return t('🟢 Relatif tenang — tetap cek sendiri', '🟢 Relatively calm — still verify yourself');
}
function shareText(d) {
  const k = d.token;
  const top = d.risk.reasons.filter(r => r.points > 0).slice(0, 3);
  const when = new Date(d.generatedAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' WIB';
  const link = location.origin + '/?token=' + encodeURIComponent(d.source === 'fixture-demo' ? 'demo-risky' : k.mint);
  const lines = lang === 'id' ? [
    `🛑 TanyaDulu — ${k.name || k.symbol || 'Token Solana'}${k.symbol ? ' (' + k.symbol + ')' : ''}`,
    verdictText(d),
    `Skor risiko ${d.risk.score}/100 (makin tinggi makin bahaya) · keyakinan data ${d.risk.confidence}%`,
    `Harga ${fmtRp(k.priceIdr)} · Market cap ${fmtCompactUsd(k.marketCapUsd)} · 24 jam ${fin(k.change24hPct) ? k.change24hPct.toFixed(1) + '%' : '—'}`,
    ...(top.length ? top.map(r => '• ' + r.id) : ['• Tidak ada tanda bahaya besar dari data yang tersedia — bukan jaminan aman.']),
    ...(d.simulator && d.simulator.level === 'hard' ? [`• Uang ${fmtRp(d.simulator.amountIdr)} = ${fmtPct(d.simulator.pctOfVolume)} volume 24 jam — keluar posisi bakal SUSAH.`] : []),
    ...(d.source === 'fixture-demo' ? ['⚠️ Ini contoh fixture sintetis, bukan token asli.'] : []),
    `Mint (cek sama persis, token kloningan banyak): ${k.mint}`,
    `Cek sendiri: ${link}`,
    `Dicek ${when} · Data by CoinGecko API + Solana RPC · Bukan saran keuangan.`,
  ] : [
    `🛑 TanyaDulu — ${k.name || k.symbol || 'Solana token'}${k.symbol ? ' (' + k.symbol + ')' : ''}`,
    verdictText(d),
    `Risk score ${d.risk.score}/100 (higher = more danger) · data confidence ${d.risk.confidence}%`,
    `Price ${fmtUsd(k.priceUsd)} (${fmtRp(k.priceIdr)}) · Market cap ${fmtCompactUsd(k.marketCapUsd)} · 24h ${fin(k.change24hPct) ? k.change24hPct.toFixed(1) + '%' : '—'}`,
    ...(top.length ? top.map(r => '• ' + r.en) : ['• No major red flags in the available data — not a safety guarantee.']),
    ...(d.source === 'fixture-demo' ? ['⚠️ Synthetic demo fixture, not a real token.'] : []),
    `Mint (verify it matches exactly — clones are common): ${k.mint}`,
    `Check it yourself: ${link}`,
    `Checked ${when} · Data by CoinGecko API + Solana RPC · Not financial advice.`,
  ];
  return lines.join('\n');
}
async function copyShare(d) {
  const text = shareText(d);
  try { await navigator.clipboard.writeText(text); toast('✅ ' + t('Peringatan tersalin — tinggal tempel di grup.', 'Warning copied — paste it into the group.')); return; }
  catch { /* WA/IG webviews often block clipboard API: fall back to execCommand */ }
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  let okCopy = false; try { okCopy = document.execCommand('copy'); } catch { /* ignore */ }
  ta.remove();
  toast(okCopy ? '✅ ' + t('Peringatan tersalin — tinggal tempel di grup.', 'Warning copied — paste it into the group.')
               : t('Gagal menyalin otomatis — pakai tombol WhatsApp / Bagikan.', 'Auto-copy failed — use the WhatsApp / Share button.'));
}

function watchList() {
  try { const w = JSON.parse(store.get('td-watch') || '[]'); return Array.isArray(w) ? w.filter(x => x && x.mint) : []; }
  catch { return []; }
}
function saveWatch(d) {
  const k = d.token, w = watchList(), old = w.find(x => x.mint === k.mint);
  const rest = w.filter(x => x.mint !== k.mint);
  rest.unshift({ mint: k.mint, name: k.name || k.symbol || k.mint.slice(0, 8), score: d.risk.score, band: d.risk.band, prevScore: old && old.score !== d.risk.score ? old.score : (old?.prevScore ?? null), at: d.generatedAt });
  store.set('td-watch', JSON.stringify(rest.slice(0, 20)));
  renderWatch();
  return old ? d.risk.score - old.score : null;
}

function render(d, fresh) {
  const k = d.token, el = $('#result'); el.hidden = false;
  let deltaNote = '';
  if (fresh && watchList().some(x => x.mint === k.mint)) {
    const delta = saveWatch(d);
    if (delta) deltaNote = `<p class="warnbox">${delta > 0 ? '📈' : '📉'} ${t(`Skor berubah ${delta > 0 ? 'naik' : 'turun'} ${Math.abs(delta)} poin sejak cek terakhirmu (${d.risk.score - delta} → ${d.risk.score}).`, `Score moved ${delta > 0 ? 'up' : 'down'} ${Math.abs(delta)} points since your last check (${d.risk.score - delta} → ${d.risk.score}).`)}</p>`;
  }
  const simLevel = { easy: t('relatif gampang', 'relatively easy'), medium: t('sedang — jual bertahap', 'medium — sell in parts'), hard: t('SUSAH ⚠️', 'HARD ⚠️') };
  const sim = d.simulator
    ? `<div class="simbox">💸 <b>${t('Simulator keluar Rupiah', 'Rupiah exit simulator')}</b><br>${t(`Uangmu ${fmtRp(d.simulator.amountIdr)} = ${fmtPct(d.simulator.pctOfVolume)} dari volume 24 jam → keluar posisi: <b>${simLevel[d.simulator.level]}</b>.`, `Your ${fmtRp(d.simulator.amountIdr)} = ${fmtPct(d.simulator.pctOfVolume)} of 24h volume → exit: <b>${simLevel[d.simulator.level]}</b>.`)} <span class="muted">${t('(heuristik kasar, bukan janji likuiditas)', '(rough heuristic, not a liquidity promise)')}</span></div>`
    : `<div class="simbox">💸 ${t('Simulator Rupiah tidak bisa dihitung — data volume 24 jam tidak tersedia (tidak dikarang).', 'Rupiah simulator unavailable — no 24h volume data (never invented).')}</div>`;
  const authority = (v) => v ? '⚠️ ' + t('AKTIF', 'ACTIVE') : v === null ? '✅ ' + t('mati', 'disabled') : '❔ ' + t('tidak terbaca', 'unknown');
  el.innerHTML = `<div class="verdict ${d.risk.band}">
  ${d.source === 'fixture-demo' ? `<p class="warnbox"><b>⚠️ ${t('DEMO FIXTURE — data sintetis untuk contoh jalur merah, bukan token asli.', 'DEMO FIXTURE — synthetic data showing the red path, not a real token.')}</b></p>` : ''}
  ${(d.warnings || []).filter(w => d.source !== 'fixture-demo').map(w => `<p class="warnbox">⚠️ ${esc(w)}</p>`).join('')}
  ${deltaNote}
  <div class="score">${d.risk.score}<small>/100</small></div>
  <div class="meter" role="img" aria-label="${t('Skor risiko', 'Risk score')} ${d.risk.score}/100"><i style="left:${Math.max(1, Math.min(99, d.risk.score))}%"></i></div>
  <div class="meterlabels"><span>0 ${t('tenang', 'calm')}</span><span>25 ${t('hati-hati', 'careful')}</span><span>50+ ${t('bahaya', 'danger')}</span></div>
  <h2 tabindex="-1" id="verdict-h">${esc(verdictText(d))}</h2>
  <p><b>${esc(k.name || t('Token tanpa nama terdaftar', 'Unlisted token'))}</b> ${k.symbol ? '(' + esc(k.symbol) + ')' : ''}<br>
  <span class="muted">${t('Keyakinan data', 'Data confidence')} ${d.risk.confidence}% — ${d.risk.confidence >= 75 ? t('sebagian besar cek berhasil', 'most checks succeeded') : d.risk.confidence >= 40 ? t('sebagian data kosong, baca bagian data tidak tersedia', 'some data is missing, read the missing-data box') : t('data sangat sedikit, jangan jadikan satu-satunya pegangan', 'very little data, do not rely on this alone')}.</span></p>
  <div class="grid">
   <div class="stat">${t('Harga', 'Price')}<b>${fmtRp(k.priceIdr)}</b><span class="hint">${fmtUsd(k.priceUsd)}</span></div>
   <div class="stat">Market cap<b>${fmtCompactUsd(k.marketCapUsd)}</b><span class="hint">${t('total nilai token beredar', 'total value in circulation')}</span></div>
   <div class="stat">${t('Volume 24 jam', '24h volume')}<b>${fmtCompactUsd(k.volume24hUsd)}</b><span class="hint">${t('ramai/sepi perdagangan', 'how active trading is')}</span></div>
   <div class="stat">${t('Perubahan 24 jam', '24h change')}<b class="${fin(k.change24hPct) ? (k.change24hPct >= 0 ? 'up' : 'down') : ''}">${fmtChange(k.change24hPct)}</b></div>
   <div class="stat">Mint authority<b>${authority(k.mintAuthority)}</b><span class="hint">${t('aktif = supply bisa ditambah sepihak', 'active = supply can grow unilaterally')}</span></div>
   <div class="stat">Freeze authority<b>${authority(k.freezeAuthority)}</b><span class="hint">${t('aktif = wallet bisa dibekukan', 'active = wallets can be frozen')}</span></div>
   <div class="stat">${t('Holder terbesar', 'Top holder')}<b>${fin(k.top1Pct) ? k.top1Pct.toFixed(2) + '%' : '—'}</b><span class="hint">${t('bisa termasuk pool likuiditas', 'may include a liquidity pool')}</span></div>
   <div class="stat">Top 10 holder<b>${fin(k.top10Pct) ? k.top10Pct.toFixed(2) + '%' : '—'}</b><span class="hint">${t('makin besar makin terkonsentrasi', 'higher = more concentrated')}</span></div>
   ${fin(k.reserveUsd) ? `<div class="stat">${t('Likuiditas pool', 'Pool liquidity')}<b>${fmtCompactUsd(k.reserveUsd)}</b><span class="hint">${t('cadangan di pool DEX', 'reserve in DEX pools')}</span></div>` : ''}
   ${k.topPool ? `<div class="stat">${t('Pool terbesar', 'Top pool')}<b>${esc(k.topPool.name || '—')}</b><span class="hint">${esc(k.topPool.dex || '')} · ${fmtCompactUsd(k.topPool.reserveUsd)} · ${t('beli/jual 24j', 'buys/sells 24h')} ${k.topPool.buys24h ?? '—'}/${k.topPool.sells24h ?? '—'}</span></div>` : ''}
  </div>
  ${sim}
  <h3>${t('Kenapa skornya segini? (bahaya terbesar di atas)', 'Why this score? (biggest dangers first)')}</h3>
  <ul>${d.risk.reasons.map(r => `<li><span class="pts">${r.points ? '+' + r.points : '✓'}</span>${esc(lang === 'id' ? r.id : r.en)}</li>`).join('') || '<li>—</li>'}</ul>
  ${d.missing.length ? `<div class="missbox">⚠️ <b>${t('Data tidak tersedia (dilabeli, tidak dikarang)', 'Missing data (labeled, never invented)')}:</b><ul>${d.missing.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>` : ''}
  <div class="chips">
   <a href="https://wa.me/?text=${encodeURIComponent(shareText(d))}" target="_blank" rel="noopener"><button type="button">💬 ${t('Kirim peringatan ke WhatsApp', 'Send warning to WhatsApp')}</button></a>
   <button id="copy" type="button">📋 ${t('Salin peringatan', 'Copy warning')}</button>
   ${navigator.share ? `<button id="share" type="button">↗️ ${t('Bagikan', 'Share')}</button>` : ''}
   <button id="save" type="button">⭐ ${t('Pantau token ini', 'Watch this token')}</button>
  </div>
  <details><summary>${t('Jejak agent & sumber tiap angka', 'Agent log & source of every figure')}</summary>
  <ul>${d.log.map(l => `<li><b>${esc(l.step)}</b> — ${esc(l.detail)}</li>`).join('')}</ul>
  <ul>${d.citations.map(c => `<li>${esc(c.label)} · <code>${esc(c.endpoint)}</code> · ${esc(c.at)}</li>`).join('')}</ul>
  <p class="muted">Mint: <code>${esc(k.mint)}</code><br>${esc(d.attribution)} · ${esc(d.generatedAt)}<br>${esc(d.disclaimer || '')}</p></details></div>`;
  $('#copy').onclick = () => copyShare(d);
  const shareBtn = $('#share');
  if (shareBtn) shareBtn.onclick = async () => { try { await navigator.share({ title: 'TanyaDulu', text: shareText(d) }); } catch { /* user cancelled */ } };
  $('#save').onclick = () => { saveWatch(d); toast('⭐ ' + t('Masuk Pantauanku di bawah.', 'Added to your watchlist below.')); };
  if (fresh) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
}
function renderWatch() {
  const w = watchList();
  $('#watch').innerHTML = w.length ? w.map(x => {
    const delta = fin(x.prevScore) && x.prevScore !== x.score ? ` <span class="delta ${x.score > x.prevScore ? 'down' : 'up'}">(${x.prevScore} → ${x.score})</span>` : '';
    return `<div class="watchitem"><span>${x.band === 'red' ? '🔴' : x.band === 'yellow' ? '🟡' : '🟢'} <b>${esc(x.name)}</b> ${x.score}/100${delta} <span class="muted">${esc(String(x.at || '').slice(0, 16).replace('T', ' '))} UTC</span></span><span class="acts"><button type="button" data-recheck="${esc(x.mint)}">${t('Cek ulang', 'Re-check')}</button><button type="button" data-del="${esc(x.mint)}" aria-label="${t('Hapus dari pantauan', 'Remove from watchlist')}">🗑</button></span></div>`;
  }).join('') : `<p class="muted">${t('Belum ada. Cek token lalu tap ⭐ Pantau token ini.', 'None yet. Check a token, then tap ⭐ Watch this token.')}</p>`;
  document.querySelectorAll('[data-recheck]').forEach(b => b.onclick = () => { $('#input').value = b.dataset.recheck; check(); });
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    store.set('td-watch', JSON.stringify(watchList().filter(x => x.mint !== b.dataset.del)));
    renderWatch(); toast(t('Dihapus dari pantauan.', 'Removed from watchlist.'));
  });
}
applyLang(); renderWatch();
const q = new URLSearchParams(location.search).get('token');
if (q) { $('#input').value = q; check(); }
