'use strict';
const $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const rm = n => 'RM' + n.toFixed(2), r2 = n => Math.round(n * 100) / 100;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} };
let C, BY, TAB = 'semua', SHOW = 40, cart = load('pwa_cart', {}), KOD = '', ISSUED = load('pwa_issued', '');
const PAGE = location.origin + location.pathname;

/* ---------- harga ---------- */
function promo(p) { const x = p.pm, n = Date.now(); return x && !(x.s && n < x.s) && !(x.e && n >= x.e) ? x : null }
function price(p) { const x = promo(p); return x && x.p ? x.p : p.p }
function off(p) { const a = price(p); return !p.sold && a < p.p ? Math.max(1, Math.round((p.p - a) / p.p * 100)) : 0 }
const bulkIds = new Set();
const label = k => { const [id, c] = k.split('|'), p = BY[id]; return p.n + (p.c ? ' [' + p.c + ']' : '') + (c ? ' - ' + c : '') };

/* ---------- kod diskaun (format sama dengan laman asal) ---------- */
const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', D0 = Date.UTC(2026, 0, 1);
const day = () => Math.floor((Date.now() + 288e5 - D0) / 864e5);
const chk = b => AB[[...b].reduce((t, c, i) => t + (AB.indexOf(c) + 1) * (i + 3), 0) % 32];
function newCode() { const d = day(); let b = AB[d >> 5 & 31] + AB[d & 31]; for (let i = 0; i < 3; i++) b += AB[Math.floor(Math.random() * 32)]; return 'CH3-' + b + chk(b) }
function info(c) { const m = /^CH3-([A-Z2-9]{5})([A-Z2-9])$/.exec(c); if (!m || chk(m[1]) !== m[2]) return null; const d = AB.indexOf(m[1][0]) * 32 + AB.indexOf(m[1][1]); return { day: d, exp: d + 30 } }
const endOf = c => new Date(D0 + info(c).exp * 864e5).toLocaleDateString('en-GB', { timeZone: 'UTC' });
async function points(c) {
  const m = /^PT([A-Z2-9]{8})$/.exec(c.replace(/-/g, '')); if (!m || !crypto.subtle) return null;
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('chct-2026|PT' + m[1]));
  const q = C.ptc[[...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16)];
  return q >= 1 && q <= 4 ? { code: 'PT-' + m[1].slice(0, 4) + '-' + m[1].slice(4), amt: 5 * q } : null;
}
let PT = null, sent = 0;
async function useCode() {
  const c = $('#kod').value.toUpperCase().replace(/\s/g, ''); KOD = ''; PT = null; let e = '';
  if (/^PT/.test(c)) {
    const p = await points(c);
    if (!p) e = 'Kod tebus mata tidak sah.';
    else if (Date.now() >= Date.UTC(2027, 5, 30, 16)) e = 'Kod tebus mata ini sudah tamat tempoh.';
    else if (load('pwa_used', []).includes(p.code)) e = 'Kod ini sudah digunakan.'; else PT = p;
  } else if (c) {
    const f = info(c);
    if (!f || f.day > day() + 1) e = 'Kod tidak sah.';
    else if (day() > f.exp) e = 'Kod ini sudah tamat tempoh (sah 30 hari).';
    else if (load('pwa_used', []).includes(c)) e = 'Kod ini sudah digunakan.';
    else if (c === ISSUED) e = 'Kod ini untuk pembelian seterusnya, bukan tempahan ini.'; else KOD = c;
  }
  draw(e);
}
function totals() {
  let sub = 0, ok = 0, n = 0;
  for (const k in cart) { const p = BY[k.split('|')[0]], a = price(p) * cart[k]; sub += a; n += cart[k]; if (!bulkIds.has(p.id) && !p.cb && !p.ll && !p.tr && !promo(p)) ok += a }
  sub = r2(sub); let disc = 0;
  for (const [min, d] of C.tiers) if (sub >= min) { disc = d; break }
  const v = KOD ? Math.round(ok * 3) / 100 : 0, pt = PT ? Math.min(PT.amt, Math.max(0, r2(sub - disc))) : 0;
  disc = r2(disc + v + pt); return { sub, disc, v, pt, n, total: r2(sub - disc) };
}

/* ---------- senarai ---------- */
const TABS = [['semua', 'Semua', () => 1], ['promo', 'Promosi', p => promo(p)], ['turun', 'Harga Turun', p => p.tr], ['borong', 'Borong', p => p.br]];
function list() {
  const f = TABS.find(t => t[0] === TAB)[2], c = $('#cat').value, q = $('#cari').value.toLowerCase().split(/\s+/).filter(Boolean);
  return C.products.filter(p => !p.hid && f(p) && (!c || p.cat === c) && q.every(w => p.s.includes(w)));
}
const pic = (p, big) => `<img ${big ? '' : 'loading="lazy"'} decoding="async" src="${esc(big ? p.img : p.th)}" alt="${esc(p.n)}">` +
  (p.sold ? '<span class="so"><i>SOLD OUT</i></span>' : off(p) ? `<span class="tag">Promo -${off(p)}%</span>` : '');
const cost = p => `<span class="pr">${rm(price(p))}${off(p) ? ` <s>${rm(p.p)}</s>` : ''}</span>`;
function grid() {
  const L = list();
  $('#grid').innerHTML = L.slice(0, SHOW).map(p => `<button class="p" data-p="${p.id}"><span class="pic${p.sold ? ' sold' : ''}">${pic(p)}</span><span class="tx"><b>${esc(p.n)}</b>${p.c ? `<small>${esc(p.c)}</small>` : ''}${p.bulk ? '<small>Ada harga borong</small>' : ''}${cost(p)}</span></button>`).join('');
  $('#nada').hidden = !!L.length; $('#more').hidden = L.length <= SHOW; $('#more').textContent = `Papar lagi (${L.length - SHOW} produk)`;
  $('#tabs').innerHTML = TABS.map(t => `<button data-t="${t[0]}" aria-pressed="${t[0] === TAB}">${t[1]}</button>`).join('');
}

/* ---------- butiran produk ---------- */
function open(id) {
  const p = BY[id]; if (!p) return;
  const b = p.bulk && BY[p.bulk], g = Object.entries(p.ci || {}), x = promo(p), d = $('#prod');
  d.innerHTML = `<div class="head"><h2>${esc(p.n)}</h2><button class="ghost" data-close>Tutup</button></div>
  <div class="pic${p.sold ? ' sold' : ''}">${pic(p, 1)}</div>
  ${g.length ? `<div class="gal"><button data-g="${esc(p.img)}" aria-label="Gambar utama"><img src="${esc(p.th)}" alt=""></button>${g.map(([c, u]) => `<button data-g="${esc(u)}" data-c="${esc(c)}" aria-label="${esc(c)}"><img loading="lazy" src="${esc(u)}" alt=""></button>`).join('')}</div>` : ''}
  ${p.c ? `<div class="kd">Kod: ${esc(p.c)}</div>` : ''}${cost(p)}${x && x.g ? `<p><b>Percuma ${esc(x.g)}</b></p>` : ''}<p>${esc(p.d)}</p>
  <div class="opt">${b && !p.sold ? `<select id="qty" aria-label="Unit atau borong"><option value="${p.id}">1 unit – ${rm(price(p))}</option><option value="${b.id}">Borong: ${esc(b.n)} – ${rm(price(b))}</option></select>` : ''}
  ${p.col || p.so ? `<select id="col" aria-label="Pilih warna">${(p.col || []).map(c => `<option>${esc(c)}</option>`).join('')}${(p.so || []).map(c => `<option disabled>${esc(c)} (Sold Out)</option>`).join('')}</select>` : ''}</div>
  <div class="acts"><button class="ghost" id="kongsi">Kongsi</button><button id="add"${p.sold || (p.so && !p.col) ? ' disabled' : ''}>${p.sold || (p.so && !p.col) ? 'Habis dijual' : 'Tambah'}</button></div>`;
  if (!d.open) d.showModal(); d.scrollTop = 0;
  d.querySelectorAll('[data-g]').forEach(e => e.onclick = () => { d.querySelector('.pic img').src = e.dataset.g; const s = $('#col'); if (s && e.dataset.c && (p.col || []).includes(e.dataset.c)) s.value = e.dataset.c });
  const s = $('#col'); if (s) s.onchange = () => { d.querySelector('.pic img').src = (p.ci || {})[s.value] || p.img };
  $('#add').onclick = () => { const k = ($('#qty') ? $('#qty').value : p.id) + '|' + (s ? s.value : ''); cart[k] = (cart[k] || 0) + 1; draw(); d.close(); toast('Ditambah ke troli') };
  $('#kongsi').onclick = async () => {
    const text = `${p.n} - ${rm(price(p))}${p.c ? '\nKod: ' + p.c : ''}\nCH CANOPY TRADING`, url = PAGE + '#p' + p.id;
    try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(text + '\n' + url); toast('Pautan disalin') } } catch (e) { if (e.name !== 'AbortError') toast('Tidak dapat kongsi') }
  };
}

/* ---------- troli ---------- */
function draw(err) {
  for (const k in cart) if (!BY[k.split('|')[0]] || !(cart[k] > 0)) delete cart[k];
  save('pwa_cart', cart); const t = totals();
  $('#count').textContent = t.n;
  $('#lines').innerHTML = Object.keys(cart).map(k => `<div class="ln"><span>${esc(label(k))}<small>${rm(price(BY[k.split('|')[0]]))}</small></span><span class="q"><button class="ghost" data-k="${esc(k)}" data-d="-1" aria-label="Kurang">−</button>${cart[k]}<button class="ghost" data-k="${esc(k)}" data-d="1" aria-label="Tambah">+</button></span></div>`).join('') || '<p>Troli anda masih kosong.</p>';
  $('#sum').innerHTML = (t.disc ? `<div class="t"><span>Jumlah barang</span><span>${rm(t.sub)}</span></div><div class="t"><span>Diskaun</span><span>- ${rm(t.disc)}</span></div>` : '') + `<div class="t big"><span>Jumlah</span><span>${rm(t.total)}</span></div>`;
  $('#kodmsg').textContent = err || (KOD ? (t.v ? `Kod ${KOD} digunakan: diskaun 3% (${rm(t.v)}).` : 'Kod sah, tetapi tiada barang layak dalam troli.') : PT ? `Kod tebus mata digunakan: ${rm(t.pt)}.` : '');
  const q = t.n && t.total >= 150;
  if (q && (!ISSUED || !info(ISSUED) || info(ISSUED).day !== day())) save('pwa_issued', ISSUED = newCode());
  $('#baru').hidden = !q; if (q) $('#baru').textContent = `Tempahan ini layak! Simpan kod ini untuk diskaun 3% pada tempahan seterusnya melalui laman web (sah hingga ${endOf(ISSUED)}): ${ISSUED}`;
}
function ready() {
  const e = !Object.keys(cart).length ? 'Troli anda masih kosong. Sila tambah produk terlebih dahulu.' : !$('#butiran').value.trim() ? 'Sila isi nama penerima, nombor telefon dan alamat penuh terlebih dahulu.' : '';
  $('#err').textContent = e; return !e;
}
$('#butiran').addEventListener('input', () => { $('#err').textContent = '' });
function message() {
  const t = totals(), L = Object.keys(cart).map(k => { const p = BY[k.split('|')[0]], x = promo(p); return `- ${label(k)} x${cart[k]} (${rm(price(p) * cart[k])})` + (x && x.g ? `\n  Percuma: ${x.g} x${cart[k]}` : '') });
  return 'Hai, saya ingin membuat tempahan seperti berikut:\n' + L.join('\n') + '\n' +
    (t.disc ? `Jumlah barang: ${rm(t.sub)}\nDiskaun pembelian: - ${rm(t.disc)}\n` : '') + (t.v ? `Kod diskaun 3% digunakan: ${KOD}\n` : '') + (t.pt ? `Kod tebus mata digunakan: ${PT.code} (- ${rm(t.pt)})\n` : '') +
    `Jumlah: ${rm(t.total)}\n` + (t.total >= 150 ? `Kod diskaun 3% untuk pembelian seterusnya (sah hingga ${endOf(ISSUED)}): ${ISSUED}\n` : '') +
    `\nButiran penerima:\n${$('#butiran').value.trim()}\n\nSaya akan menunggu pengesahan daripada pihak tuan/puan sebelum membuat pembayaran.`;
}
function sendWA() {
  draw(); if (!ready()) return;
  if (!navigator.onLine) { $('#err').textContent = 'Tiada internet. Troli anda disimpan, sila hantar semula apabila ada talian.'; return }
  const t = totals(), url = `https://wa.me/${C.wa}?text=${encodeURIComponent(message())}`, used = load('pwa_used', []);
  if (t.v) used.push(KOD); if (t.pt) used.push(PT.code); save('pwa_used', used); sent = 1;
  const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.click();
}
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s) });
async function pdf() {
  draw(); if (!ready()) return;
  try {
    if (!window.jspdf) await script('vendor/jspdf.umd.min.js');
    const doc = new jspdf.jsPDF({ unit: 'mm', format: 'a4' }), d = new Date(), p2 = n => String(n).padStart(2, '0'), t = totals();
    const no = `CH-${String(d.getFullYear()).slice(2)}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${Math.floor(1000 + Math.random() * 9000)}`;
    let y = 20; const bold = b => doc.setFont('helvetica', b ? 'bold' : 'normal'), page = h => { if (y + h > 280) { doc.addPage(); y = 20 } };
    bold(1); doc.setFontSize(18); doc.text('CH CANOPY TRADING', 20, y); doc.setFontSize(10); bold(0);
    doc.text('No. tempahan: ' + no, 190, y, { align: 'right' }); y += 7; doc.text('Tarikh: ' + d.toLocaleDateString('en-GB'), 190, y, { align: 'right' }); bold(1); doc.text('TEMPAHAN', 20, y); y += 9;
    const row = (a, b, c, e) => { const l = doc.splitTextToSize(a, 92), h = l.length * 4.6 + 3.5; page(h); doc.text(l, 20, y); doc.text(b, 128, y, { align: 'right' }); doc.text(c, 158, y, { align: 'right' }); doc.text(e, 190, y, { align: 'right' }); y += h; doc.setDrawColor(200); doc.line(20, y - 4.5, 190, y - 4.5) };
    row('Produk', 'Bil.', 'Harga', 'Jumlah'); bold(0);
    for (const k in cart) { const a = price(BY[k.split('|')[0]]); row(label(k), String(cart[k]), rm(a), rm(a * cart[k])) }
    if (t.disc) { row('', '', 'Jumlah barang', rm(t.sub)); row('', '', 'Diskaun', '- ' + rm(t.disc)) } bold(1); row('', '', 'Jumlah', rm(t.total));
    const para = (h, x) => { y += 5; page(14); bold(1); doc.text(h, 20, y); y += 6; bold(0); for (const l of doc.splitTextToSize(x, 170)) { page(5); doc.text(l, 20, y); y += 5 } };
    para('Butiran penerima', $('#butiran').value.trim());
    para('Nota', 'Sebelum membuat pembayaran, sila hubungi kami melalui WhatsApp untuk pengesahan tempahan terlebih dahulu.');
    const f = new File([doc.output('blob')], no + '.pdf', { type: 'application/pdf' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f] }); else doc.save(f.name);
  } catch (e) { if (!e || e.name !== 'AbortError') $('#err').textContent = 'PDF tidak dapat disediakan. Sila gunakan butang WhatsApp.' }
}
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.style.opacity = 1; clearTimeout(tt); tt = setTimeout(() => t.style.opacity = 0, 2200) }

/* ---------- pemasangan ---------- */
let ask = null; const inApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e });
addEventListener('appinstalled', () => { $('#install').hidden = true; toast('Aplikasi dipasang') });
$('#install').hidden = inApp;
$('#install').onclick = async () => {
  if (ask) { const e = ask; ask = null; e.prompt(); return }
  $('#howtx').innerHTML = ios ? '<ol><li>Buka laman ini dalam <b>Safari</b>.</li><li>Tekan butang <b>Kongsi</b>.</li><li>Pilih <b>Tambah ke Skrin Utama</b>, kemudian <b>Tambah</b>.</li></ol>' : '<ol><li>Buka laman ini dalam <b>Chrome</b>.</li><li>Tekan menu <b>⋮</b> di penjuru atas.</li><li>Pilih <b>Pasang aplikasi</b> atau <b>Tambah ke skrin utama</b>.</li></ol>';
  $('#how').showModal();
};
const net = () => { $('#offline').hidden = navigator.onLine }; addEventListener('online', net); addEventListener('offline', net); net();

/* ---------- mula ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (e.target.tagName === 'DIALOG') return e.target.close(); if (!b) return;
  if ('close' in b.dataset) b.closest('dialog').close(); else if (b.dataset.p) open(b.dataset.p);
  else if (b.dataset.t) { TAB = b.dataset.t; SHOW = 40; grid() } else if (b.dataset.d) { cart[b.dataset.k] += +b.dataset.d; draw() }
});
$('#openCart').onclick = () => { draw(); $('#cart').showModal() };
$('#more').onclick = () => { SHOW += 40; grid() };
$('#cari').oninput = $('#cat').onchange = () => { SHOW = 40; grid() };
$('#guna').onclick = useCode; $('#wa').onclick = sendWA; $('#pdf').onclick = pdf;
let sure = 0; $('#kosong').onclick = e => { if (Date.now() - sure > 3000) { sure = Date.now(); e.target.textContent = 'Tekan lagi untuk sahkan'; setTimeout(() => e.target.textContent = 'Kosongkan troli', 3000) } else { cart = {}; KOD = ''; PT = null; if (sent) { sent = 0; ISSUED = '' } draw() } };
$('#butiran').value = load('pwa_butiran', ''); $('#butiran').oninput = e => save('pwa_butiran', e.target.value);
$('#cuti').hidden = Date.now() >= Date.parse('2026-12-28T00:00:00+08:00');
const hash = () => { const m = /^#p(\d+)$/.exec(location.hash); if (m) open(m[1]) }; addEventListener('hashchange', hash);
fetch('catalog.json').then(r => { if (!r.ok) throw 0; return r.json() }).then(c => {
  C = c; BY = Object.fromEntries(c.products.map(p => [p.id, p]));
  for (const p of c.products) if (p.bulk) bulkIds.add(p.bulk);
  for (const p of c.products) { const b = BY[p.bulk]; p.s = [p.n, p.c, p.d, ...(p.col || []), b ? b.c + ' borong' : ''].join(' ').toLowerCase() }
  $('#ship').textContent = c.ship || ''; $('#upd').textContent = c.updated.split('-').reverse().join('/');
  $('#cat').innerHTML = '<option value="">Semua kategori</option>' + c.cats.filter(x => c.products.some(p => p.cat === x && !p.hid)).map(x => `<option>${esc(x)}</option>`).join('');
  grid(); draw(); hash(); setInterval(() => { if (!document.querySelector('dialog[open]')) { draw() } }, 60000);
  // Simpan gambar kecil untuk kegunaan luar talian hanya selepas dipasang dan jika tidak jimat data.
  if (inApp && navigator.serviceWorker && !(navigator.connection && navigator.connection.saveData)) navigator.serviceWorker.ready.then(r => r.active.postMessage({ warm: [...new Set(c.products.filter(p => !p.hid).map(p => p.th))] }));
}).catch(() => { $('#nada').hidden = false; $('#nada').textContent = 'Produk tidak dapat dimuatkan. Sila semak internet dan buka semula.' });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
