/* ==========================================================================
   MRK ACADEMIC STUDIO: ANTARMUKA (inti, beranda, bank, SCRIBO, cadangan, panduan)
   Prinsip: dashboard TIDAK pernah memblokir. Semua temuan hanya peringatan.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const U = MAS.U; const D = root.MAS_DATA; const St = root.MASStore;
  const S = root.MAS_UI = { bank: null, proyek: [], rute: [], ui: {} };
  const A = S.aksi = {}; // aksi klik: data-a="nama"
  const $ = (q, el) => (el || document).querySelector(q);
  const esc = U.esc;
  S.esc = esc;

  // ------------------------------------------------------------------
  // Utilitas UI
  // ------------------------------------------------------------------
  S.toast = (pesan, galat) => { const t = document.createElement('div'); t.className = 'toast' + (galat ? ' galat' : ''); t.textContent = pesan; $('#toasts').appendChild(t); setTimeout(() => t.remove(), galat ? 6000 : 3200); };
  S.salin = async (teks, pesan) => { try { await navigator.clipboard.writeText(teks); S.toast(pesan || 'Disalin ke papan klip.'); } catch (e) { const ta = document.createElement('textarea'); ta.value = teks; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); S.toast(pesan || 'Disalin.'); } };
  S.bacaBerkas = (file, sebagai) => new Promise((ok, gagal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = gagal; if (sebagai === 'teks') r.readAsText(file); else if (sebagai === 'url') r.readAsDataURL(file); else r.readAsArrayBuffer(file); });
  S.pilihBerkas = (accept, banyak) => new Promise((ok) => {
    // selesai juga saat dialog dibatalkan, agar tombol pemanggil tidak terkunci
    let beres = false; const selesai = (v) => { if (beres) return; beres = true; window.removeEventListener('focus', fokus); ok(v); };
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept || ''; i.multiple = !!banyak;
    i.onchange = () => selesai([...i.files]); i.addEventListener('cancel', () => selesai([]));
    const fokus = () => setTimeout(() => { if (!i.files || !i.files.length) selesai([]); }, 800);
    setTimeout(() => window.addEventListener('focus', fokus), 300); i.click();
  });
  S.ukuranGambar = (url) => new Promise((ok) => { const im = new Image(); im.onload = () => ok({ w: im.naturalWidth, h: im.naturalHeight }); im.onerror = () => ok({ w: 0, h: 0 }); im.src = url; });
  S.kecilkanGambar = async (url, maks) => { const uk = await S.ukuranGambar(url); const m = maks || 2400; if (Math.max(uk.w, uk.h) <= m) return { data: url, w: uk.w, h: uk.h }; const s = m / Math.max(uk.w, uk.h); const c = document.createElement('canvas'); c.width = Math.round(uk.w * s); c.height = Math.round(uk.h * s); const im = await MAS.ekspor.muatGambar(url); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return { data: c.toDataURL(/png/.test(url.slice(0, 30)) ? 'image/png' : 'image/jpeg', 0.9), w: c.width, h: c.height }; };
  S.ambilJalur = (o, jalur) => jalur.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  S.aturJalur = (o, jalur, v) => { const k = jalur.split('.'); let x = o; k.slice(0, -1).forEach((z) => { if (x[z] == null) x[z] = {}; x = x[z]; }); x[k[k.length - 1]] = v; };
  S.unduhTeks = (teks, nama, tipe) => MAS.ekspor.unduh(new Blob([teks], { type: tipe || 'text/plain;charset=utf-8' }), nama);
  S.lencanaTemuan = (arr) => { const h = U.hitungTemuan(arr); return (h.merah ? `<span class="lencana merah">${h.merah} merah</span>` : '') + (h.kuning ? `<span class="lencana kuning">${h.kuning} kuning</span>` : '') + (h.abu ? `<span class="lencana abu">${h.abu} catatan</span>` : '') + (!h.merah && !h.kuning && !h.abu ? '<span class="lencana hijau">bersih</span>' : ''); };
  S.htmlTemuan = (arr, opsi) => {
    const o = opsi || {}; if (!arr || !arr.length) return '<p class="kecil">Tidak ada temuan.</p>';
    const urut = { merah: 0, kuning: 1, abu: 2 };
    return arr.slice().sort((a, b) => urut[a.tingkat] - urut[b.tingkat]).map((t) => `<div class="temuan ${t.tingkat} ${t.dilewati ? 'dilewati' : ''}"><div class="baris" style="justify-content:space-between"><div><span class="lencana ${t.tingkat}">${t.tingkat}</span>${t.unit ? '<b>' + esc(t.unit) + '</b>: ' : ''}${esc(t.pesan)}</div>${o.lewati && t.id ? `<button class="kecil" data-a="lewati" data-x="${esc(t.id)}">${t.dilewati ? 'Batalkan' : 'Catat dan lanjut'}</button>` : ''}</div>${t.cuplikan ? `<div class="cup">${esc(t.cuplikan)}</div>` : ''}${t.saran ? `<div class="kecil">Saran: ${esc(t.saran)}</div>` : ''}</div>`).join('');
  };
  // Rujukan [[T1]] / [[GBR-1]] di kalimat tampil sebagai lencana kecil; nomor resminya diisi saat ekspor Word
  S.htmlRujukan = (html, p) => String(html).replace(/\[\[\s*([^\[\]\n<]+?)\s*\]\]/g, (m, isi) => {
    const id = isi.replace(/^(?:tabel|table|gambar|figure)\s+/i, '').trim(); const reg = (p && p.registri) || {};
    const tb = (reg.tabel || []).some((z) => z.id === id); const gb = (reg.gambar || []).some((z) => z.id === id);
    return `<span class="rujukan${tb || gb ? '' : ' asing'}" title="${tb || gb ? 'Nomor resmi diisi saat ekspor Word' : 'Tidak ada di registri'}">${tb ? 'Tabel ' : gb ? 'Gambar ' : ''}${id}</span>`;
  });
  S.mdHtml = (teks, p0) => { const p = p0 && MAS.tulis ? MAS.tulis.terjemah(p0) : p0; return U.mdKeBlok(teks).map((b) => {
    const inl = (t) => S.htmlRujukan(U.inline(t).map((s) => s.b ? `<b>${esc(s.teks)}</b>` : s.i ? `<i>${esc(s.teks)}</i>` : esc(s.teks)).join(''), p);
    if (/^h\d/.test(b.t)) return `<h3>${inl(b.teks)}</h3>`;
    if (b.t === 'butir') return `<div style="padding-left:16px">• ${inl(b.teks)}</div>`;
    if (b.t === 'nomor') return `<div style="padding-left:16px">${b.n}. ${inl(b.teks)}</div>`;
    if (b.t === 'tabelref') { const t = p && (p.registri.tabel || []).find((z) => z.id === b.id); return t ? `<div class="kecil"><b>[${esc(b.id)}] ${esc(t.judul)}</b></div><table class="data">${t.baris.slice(0, 12).map((r, i) => '<tr>' + r.map((c) => (i < t.kepala ? '<th>' : '<td>') + esc(c)).join('') + '</tr>').join('')}</table>` : `<div class="spanduk peringatan">[TABEL ${esc(b.id)}] tidak ada di registri</div>`; }
    if (b.t === 'gambarref') { const g = p && (p.registri.gambar || []).find((z) => z.id === b.id); return g && g.data ? `<div style="text-align:center"><img class="prev" style="max-height:240px" src="${g.data}"><div class="kecil">${esc(g.id)} ${esc(g.judul)}</div></div>` : `<div class="spanduk info">[GAMBAR ${esc(b.id)}] ${g ? esc(g.judul) + ' (placeholder)' : 'tidak ada di registri'}</div>`; }
    return `<p>${inl(b.teks)}</p>`;
  }).join(''); };

  // Dialog di dalam halaman (pengganti confirm/prompt/alert yang diblokir di versi Claude)
  const dialog = (pesan, o) => new Promise((ok) => {
    const d = document.createElement('dialog'); d.className = 'dialog'; const f = document.createElement('form'); f.method = 'dialog'; const p = document.createElement('p'); p.textContent = pesan; f.append(p);
    let i = null; if (o.isian) { i = document.createElement('textarea'); i.id = 'dialog-isi'; i.value = o.awal || ''; if (o.awal && o.awal.length < 80) i.style.minHeight = '38px'; f.append(i); }
    const b = document.createElement('div'); b.className = 'baris'; b.style.justifyContent = 'flex-end'; let hasil = o.isian ? null : false;
    if (!o.info) { const t = document.createElement('button'); t.type = 'button'; t.textContent = 'Batal'; t.onclick = () => d.close(); b.append(t); }
    const y = document.createElement('button'); y.id = 'dialog-ya'; y.className = 'utama'; y.textContent = o.info ? 'Tutup' : o.isian ? 'Simpan' : 'Lanjutkan'; b.append(y); f.append(b); f.onsubmit = () => { hasil = i ? i.value : true; };
    d.append(f); d.addEventListener('close', () => { d.remove(); ok(hasil); }); document.body.append(d); d.showModal(); if (i) i.select(); else y.focus();
  });
  S.yakin = (pesan) => dialog(pesan, {}); S.isian = (pesan, awal) => dialog(pesan, { isian: true, awal }); S.info = (pesan) => dialog(pesan, { info: true });

  // Simpan tertunda
  let tundaP = null, tundaB = {};
  S.simpanP = (p, segera) => { p = p || S.p(); if (!p) return; try { MAS.kontrak.hubungkan(p); } catch (e) { console.error(e); } clearTimeout(tundaP); const f = () => St.simpanProyek(p).catch((e) => S.toast('Gagal menyimpan: ' + e.message, true)); if (segera) return f(); tundaP = setTimeout(f, 400); };
  S.simpanB = (kunci) => { clearTimeout(tundaB[kunci]); tundaB[kunci] = setTimeout(() => St.simpanBank(S.bank, kunci).catch((e) => S.toast('Gagal menyimpan bank: ' + e.message, true)), 400); };
  S.pRute = () => S.proyek.find((x) => x.id === S.rute[1]);
  S.p = () => (S._pPaksa ? S.proyek.find((x) => x.id === S._pPaksa) : S.pRute());

  // ------------------------------------------------------------------
  // Rute
  // ------------------------------------------------------------------
  // Versi Claude tidak memakai alamat #/..., jadi rutenya disimpan di dalam halaman
  let ruteDalam = '#/beranda'; if (root.MAS_ARTEFAK) { try { ruteDalam = sessionStorage.getItem('mas_rute') || ruteDalam; } catch (e) { /* abaikan */ } }
  S.hash = () => (root.MAS_ARTEFAK ? ruteDalam : location.hash);
  S.ke = (h) => { if (root.MAS_ARTEFAK) { ruteDalam = h; try { sessionStorage.setItem('mas_rute', h); } catch (e) { /* abaikan */ } S.render(); } else if (location.hash === h) S.render(); else location.hash = h; };
  if (root.MAS_ARTEFAK) document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#/"]'); if (a) { e.preventDefault(); S.ke(a.getAttribute('href')); } }); else root.addEventListener('hashchange', () => S.render());
  const NAV = [
    ['grup', 'Kerja'], ['#/beranda', 'Beranda'], ['#/baru', 'Proyek baru'], ['#/scribo', 'SCRIBO'],
    ['grup', 'Bank'], ['#/bank/dokumen', 'Dokumen Panduan'], ['#/bank/pustaka', 'Pustaka Referensi'], ['#/bank/templat', 'Templat'], ['#/bank/artikel', 'Artikel Saya'], ['#/bank/skala', 'Bank Skala'], ['#/bank/jurnal', 'Bank Jurnal'], ['#/bank/pelajaran', 'Pelajaran Review'], ['#/bank/tim', 'Profil Tim'], ['#/bank/logo', 'Logo'], ['#/bank/aturan', 'Aturan'], ['#/bank/biaya', 'Harga, Biaya & Pajak'],
    ['grup', 'Lainnya'], ['#/cadangan', 'Cadangan'], ['#/panduan', 'Panduan']
  ];
  S.render = async () => {
    S.rute = (S.hash().replace(/^#\/?/, '') || 'beranda').split('/').map(decodeURIComponent);
    const r = S.rute[0];
    $('#nav').innerHTML = NAV.map(([h, n]) => h === 'grup' ? `<div class="grup">${n}</div>` : `<a href="${h}" class="${S.hash().startsWith(h) || (h === '#/beranda' && (r === 'beranda' || r === 'proyek')) ? 'aktif' : ''}">${n}</a>`).join('');
    const v = S.view[r] || S.view.beranda; const m = $('#main');
    // pertahankan fokus & posisi kursor agar penyuntingan tidak terputus saat halaman dirender ulang
    const ae = document.activeElement; let fokus = null;
    if (ae && ae !== document.body) { const k = ['p', 'ui', 'bk'].find((x) => ae.dataset && ae.dataset[x]); if (k) fokus = { sel: `[data-${k}="${ae.dataset[k]}"]`, a: ae.selectionStart, b: ae.selectionEnd }; }
    const gulir = root.scrollY;
    // bagian yang dibuka atau ditutup, dan posisi gulir tabel, tetap seperti sebelum render ulang
    const kunciD = (el) => { const hit = {}; return [...el.querySelectorAll('details')].map((d) => { const x = ((d.querySelector('summary') || {}).textContent || '').replace(/[\d.,✓]+/g, '').trim().slice(0, 80); hit[x] = (hit[x] || 0) + 1; return [d, x + '#' + hit[x]]; }); };
    const sama = S.rute.join('/') === (S._ruteLalu || ''); const buka = sama ? new Map(kunciD(m).map(([d, k]) => [k, d.open])) : null; const dalam = sama ? [...m.querySelectorAll('[style*="overflow:auto"]')].map((x) => [x.scrollTop, x.scrollLeft]) : null;
    try { const html = await v(); m.innerHTML = html; if (S.setelahHtml) S.setelahHtml(m); if (buka) kunciD(m).forEach(([d, k]) => { if (buka.has(k)) d.open = buka.get(k); }); if (dalam) [...m.querySelectorAll('[style*="overflow:auto"]')].forEach((x, i) => { if (dalam[i]) { x.scrollTop = dalam[i][0]; x.scrollLeft = dalam[i][1]; } }); if (fokus) { const el = m.querySelector(fokus.sel); if (el) { el.focus({ preventScroll: true }); try { if (fokus.a != null) el.setSelectionRange(fokus.a, fokus.b); } catch (x) { /* abaikan */ } } } if (S.rute.join('/') === (S._ruteLalu || '')) root.scrollTo(0, gulir); S._ruteLalu = S.rute.join('/'); if (S.setelahRender) { const f = S.setelahRender; S.setelahRender = null; f(); } } catch (e) { console.error(e); m.innerHTML = `<div class="spanduk galat">Terjadi galat saat menampilkan halaman: ${esc(e.message)}</div>`; }
  };
  S.view = {};

  // ------------------------------------------------------------------
  // Pengikat input: data-p (jalur di proyek) / data-bk (jalur di bank)
  // ------------------------------------------------------------------
  const nilaiInput = (el) => el.type === 'checkbox' ? el.checked : (el.type === 'number' ? (el.value === '' ? '' : Number(el.value)) : el.value);
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.p) { const p = S.p(); if (!p) return; S.aturJalur(p, el.dataset.p, nilaiInput(el)); S.simpanP(p); if (el.dataset.ulang) S.render(); }
    if (el.dataset.bk) { S.aturJalur(S.bank, el.dataset.bk, nilaiInput(el)); S.simpanB(el.dataset.bk.split('.')[0]); }
    if (el.dataset.ui) { S.aturJalur(S.ui, el.dataset.ui, nilaiInput(el)); }
  });
  document.addEventListener('change', (e) => { const el = e.target; if ((el.dataset.p || el.dataset.bk || el.dataset.ui) && el.dataset.render) S.render(); if (el.dataset.ganti && A[el.dataset.ganti]) A[el.dataset.ganti](el, e); });
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-a]'); if (!el) return; const f = A[el.dataset.a]; if (!f) return;
    e.preventDefault();
    try { el.disabled = true; await f(el, e); } catch (x) { console.error(x); S.toast(x.message || String(x), true); } finally { el.disabled = false; }
  });

  // ------------------------------------------------------------------
  // BERANDA
  // ------------------------------------------------------------------
  S.view.beranda = async () => {
    const cad = await St.perluCadangan();
    const grup = {}; S.proyek.slice().sort((a, b) => b.diubah.localeCompare(a.diubah)).forEach((p) => { const j = (p.kartu || {}).forum === 'konferensi' ? 'konferensi' : p.jenis; (grup[j] = grup[j] || []).push(p); });
    Object.keys(grup).forEach((j) => { const sisa = []; grup[j].forEach((p) => { const l = (S.bank.panduan || []).find((x) => x.setuju && x.tujuan === 'baru' && x.templat === p.kartu.target); if (l) (grup['lini:' + l.nama] = grup['lini:' + l.nama] || []).push(p); else sisa.push(p); }); if (sisa.length) grup[j] = sisa; else delete grup[j]; });
    const ubin = (p) => { const n = p.unit.filter((u) => !u.tanpaDraf).length, isi = p.unit.filter((u) => u.draf).length; return `<a class="ubin" href="#/proyek/${p.id}/naskah"><div class="kartu"><div class="baris"><div class="ikon">${(D.JENIS_PROYEK[p.jenis] || {}).ikon || '?'}</div><div style="flex:1"><b>${esc(p.judul || '(tanpa judul)')}</b><div class="kecil">${esc((D.JENIS_PROYEK[p.jenis] || {}).nama || p.jenis)}${p.tahap ? ' • ' + esc((D.TAHAP_RISET.find((t) => t.id === p.tahap) || {}).nama || '') : ''} • ${isi}/${n} bagian terisi • diubah ${new Date(p.diubah).toLocaleDateString('id-ID')}</div></div></div></div></a>`; };
    return `<h1>Beranda</h1>
      ${cad.perlu ? `<div class="spanduk peringatan">Ada ${cad.perubahan} perubahan sejak cadangan terakhir${cad.terakhir ? ' (' + cad.hari + ' hari lalu)' : ''}. <a href="#/cadangan">Cadangkan sekarang</a> agar aman bila data browser terhapus.</div>` : ''}
      <div class="baris" style="margin-bottom:14px">${Object.entries(D.JENIS_PROYEK).map(([k, v]) => `<a class="tombol ${k === 'artikel' ? 'utama' : ''}" href="#/baru/${k}">+ ${v.nama}</a>`).join('')}${S.tombolLini()}</div>
      ${S.proyek.length ? Object.entries(grup).map(([j, arr]) => `<h2>${esc((D.JENIS_PROYEK[j] || {}).nama || j.replace(/^lini:/, ''))}</h2><div class="kisi k2">${arr.map(ubin).join('')}</div>`).join('') : '<div class="kartu"><p>Belum ada proyek. Mulai dengan memilih jenis proyek di atas.</p><p class="kecil">Alur umum: Kartu Proyek → Ide → Kontrak Naskah → Referensi → Olah data → Naskah per bagian → Penilaian → Ekspor. Semua pemeriksaan hanya peringatan; tidak ada tahap yang dikunci.</p></div>'}
      <div class="kartu kecil">Pustaka Global: <b>${S.bank.pustaka.length}</b> referensi • Templat: <b>${S.bank.templat.length}</b> • Tim: <b>${S.bank.tim.length}</b> orang</div>`;
  };

  // ------------------------------------------------------------------
  // PROYEK BARU
  // ------------------------------------------------------------------
  S.view.baru = async () => {
    const jenis = S.rute[1] || 'artikel'; const u = S.ui.baru = S.ui.baru && S.ui.baru.jenis === jenis ? S.ui.baru : { jenis, bidang: [], tim: [], metode: jenis === 'pkm' || jenis === 'artikel-pkm' ? 'pkm' : 'umum', titikAwal: 'tema', bahasa: /^(artikel|artikel-pkm|konferensi)$/.test(jenis) ? 'en' : 'id', jumlahBab: 9, kataPerBab: 2800, subbabPerBab: 3 };
    const jTpl = { artikel: 'jurnal', konferensi: 'konferensi', 'artikel-pkm': 'jurnal-pkm', buku: 'buku', riset: 'laporan', pkm: 'pkm', review: 'review' }[jenis];
    const tpls = S.bank.templat.filter((t) => t.jenis === jTpl || (jenis === 'artikel-pkm' && t.jenis === 'jurnal'));
    if (!u.target && tpls[0]) u.target = tpls[0].id;
    if (jenis === 'review') return S.view.reviewBaru();
    return `<h1>Proyek baru: ${esc(D.JENIS_PROYEK[jenis].nama)}</h1>
    <div class="tab">${Object.entries(D.JENIS_PROYEK).map(([k, v]) => `<a href="#/baru/${k}" class="${k === jenis && !S.liniDari(u.target) ? 'aktif' : ''}">${v.nama}</a>`).join('')}${S.tombolLini(u.target)}</div>
    ${S.ringkasLini(u.target)}<div class="kartu"><h3>Kartu Proyek</h3>
      <div class="kisi k2">
        <div><label>Judul kerja</label><input type="text" data-ui="baru.judul" value="${esc(u.judul || '')}" placeholder="Boleh sementara; bisa diganti setelah ideasi"></div>
        <div><label>${jenis === 'buku' ? 'Templat penerbit' : jenis === 'riset' || jenis === 'pkm' ? 'Templat laporan' : 'Jurnal / penerbit tujuan'}</label><select data-ui="baru.target" data-render="1">${tpls.map((t) => `<option value="${t.id}" ${u.target === t.id ? 'selected' : ''}>${esc(t.nama)}${t.penerbit ? ' (' + esc(t.penerbit) + ')' : ''}</option>`).join('')}</select><div class="kecil">Templat Bapak tidak muncul? Buka <a href="#/bank/templat">Bank Templat</a>, pilih templatnya, lalu atur <b>Jenis</b> menjadi "${esc(JENIS_TPL[jTpl] || jTpl)}".</div></div>
      </div>
      <label style="margin-top:10px">Bidang (boleh lebih dari satu)</label><div>${S.bank.bidang.map((b) => `<span class="chip ${u.bidang.includes(b) ? 'pilih' : ''}" data-a="chipBaru" data-x="${esc(b)}">${esc(b)}</span>`).join('')}</div>
      <div class="kisi k2" style="margin-top:10px">
        <div><label>${jenis === 'buku' ? 'Topik / konteks' : 'Tema (boleh dikosongkan)'}</label><textarea data-ui="baru.topik" style="min-height:70px" placeholder="${jenis === 'buku' ? '' : 'Misalnya: keuangan syariah, ESG. Pertanyaan riset disusun Claude.'}">${esc(u.topik || '')}</textarea>${jenis === 'buku' ? '<div class="kecil">Cukup beberapa kalimat; kolom ini ikut di setiap prompt. RPS ditempel di kolom RPS di bawah.</div>' : ''}</div>
        ${jenis === 'buku' ? `<div><label>Data yang tersedia</label><textarea data-ui="baru.data" style="min-height:70px">${esc(u.data || '')}</textarea></div>` : `<div><label>Batasan dan data yang bisa diperoleh</label><textarea data-ui="baru.batasan" style="min-height:70px" placeholder="${esc(MAS.konsep.BATASAN)}">${esc(u.batasan || '')}</textarea><div class="kecil">Bila kosong, dipakai: ${esc(MAS.konsep.BATASAN)}</div></div>`}
      </div>
      <div class="kisi k4" style="margin-top:10px">
        <div><label>Pendekatan & metode</label>${jenis === 'buku' ? '' : '<div class="kecil">Biarkan "Lainnya / bebas"; Claude memilihkan metode sesuai pertanyaannya.</div>'}<select data-ui="baru.metode">${Object.entries(D.METODE).map(([k, v]) => `<option value="${k}" ${u.metode === k ? 'selected' : ''}>${esc(v.nama)}</option>`).join('')}</select></div>
        <div><label>Lokus</label><input type="text" data-ui="baru.lokus" value="${esc(u.lokus || '')}"></div>
        <div><label>Bahasa naskah</label><select data-ui="baru.bahasa"><option value="en" ${u.bahasa === 'en' ? 'selected' : ''}>English</option><option value="id" ${u.bahasa === 'id' ? 'selected' : ''}>Indonesia</option></select></div>
        <div><label>Titik awal</label><select data-ui="baru.titikAwal"><option value="tema">Mulai dari tema</option><option value="data" ${u.titikAwal === 'data' ? 'selected' : ''}>Mulai dari data</option></select><div class="kecil">Dari laporan: pakai menu Turunan di proyek laporan.</div></div>
      </div>
      ${jenis === 'buku' ? `<div style="margin-top:10px;max-width:320px"><label>Jenis buku</label><select data-ui="baru.jenisBuku"><option value="referensi">Buku referensi</option><option value="ajar" ${u.jenisBuku === 'ajar' ? 'selected' : ''}>Buku ajar / modul praktikum (statistik, dll.)</option></select></div><div class="kisi k4" style="margin-top:10px"><div><label>Jumlah bab</label><input type="number" data-ui="baru.jumlahBab" value="${u.jumlahBab}"></div><div><label>Kata per bab</label><input type="number" data-ui="baru.kataPerBab" value="${u.kataPerBab}"></div><div><label>Subbab per bab</label><input type="number" data-ui="baru.subbabPerBab" value="${u.subbabPerBab}"></div><div><label>Referensi per bab</label><input type="number" data-ui="baru.refPerBab" value="${u.refPerBab || 12}"></div></div><div class="kecil">Bawaan diambil dari buku StarDigital (9 bab, ~26.000 kata). Rencana Teori Pengambilan Keputusan: 14 bab × 7.500 kata.</div>` : ''}
      ${jenis === 'buku' ? `<div style="margin-top:10px"><label>RPS mata kuliah (opsional)</label><textarea data-ui="baru.rps" style="min-height:90px" placeholder="Tempel seluruh RPS di sini, bukan di Topik.">${esc(u.rps || '')}</textarea><div class="kecil">RPS disimpan terpisah dan dipecah per minggu. Setiap prompt subbab hanya membawa minggu yang dicentang untuk subbab itu.</div></div>` : ''}
      <label style="margin-top:10px">Tim (urutan klik = urutan penulis)</label><div>${S.bank.tim.length ? S.bank.tim.map((t) => `<span class="chip ${u.tim.includes(t.id) ? 'pilih' : ''}" data-a="chipTim" data-x="${t.id}">${u.tim.includes(t.id) ? (u.tim.indexOf(t.id) + 1) + '. ' : ''}${esc(t.nama)}</span>`).join('') : '<span class="kecil">Belum ada profil tim. Tambahkan di <a href="#/bank/tim">Profil Tim</a>.</span>'}</div>
      <div style="margin-top:10px"><label>Catatan</label><input type="text" data-ui="baru.catatan" value="${esc(u.catatan || '')}"></div>
      <div class="baris" style="margin-top:14px"><button class="utama" data-a="buatProyek">Buat proyek</button></div>
    </div>`;
  };
  A.chipBaru = async (el) => { const u = S.ui.baru; const b = el.dataset.x; u.bidang = u.bidang.includes(b) ? u.bidang.filter((x) => x !== b) : u.bidang.concat(b); el.classList.toggle('pilih'); };
  A.chipTim = async (el) => { const u = S.ui.baru; const b = el.dataset.x; u.tim = u.tim.includes(b) ? u.tim.filter((x) => x !== b) : u.tim.concat(b); S.render(); };
  A.buatProyek = async () => {
    const u = S.ui.baru; const t = MAS.proyek.templat(S.bank.templat, u.target);
    const kartu = { bidang: u.bidang, topik: u.topik || '', data: u.data || '', metode: u.metode, lokus: u.lokus || '', bahasa: u.bahasa, titikAwal: u.titikAwal, tim: u.tim, catatan: u.catatan || '', target: u.target, targetNama: t ? t.nama : '', jumlahBab: u.jumlahBab, kataPerBab: u.kataPerBab, subbabPerBab: u.subbabPerBab, refPerBab: u.refPerBab || 12, jenisBuku: u.jenisBuku || 'referensi', refPerSub: 4, tahun: new Date().getFullYear() };
    if (t && t.cover) Object.assign(kartu, { pemberiDana: t.cover.pemberi || '', pelaksana: t.cover.pelaksana || '' });
    if (u.jenis === 'konferensi') { kartu.forum = 'konferensi'; kartu.bahasa = u.target === 'konf-nasional' ? 'id' : u.bahasa; } kartu.batasan = (u.batasan || '').trim(); kartu.gagasan = (u.gagasan || '').trim(); if (u.metode === 'kualitatif') kartu.jenisKual = u.jenisKual || '';
    const p = MAS.proyek.baru(u.jenis === 'konferensi' ? 'artikel' : u.jenis, kartu, u.judul || '');
    if (u.jenis === 'buku' && (u.rps || '').trim()) { MAS.rps.siapkan(p).teks = u.rps.trim(); MAS.rps.pecahUlang(p); }
    p.unit = MAS.proyek.bentukUnit(p, S.bank.templat); S.pasangSkema(p);
    S.proyek.push(p); await St.simpanProyek(p); S.ui.baru = null;
    S.ke(`#/proyek/${p.id}/ideasi`);
  };

  // ------------------------------------------------------------------
  // BANK: Pustaka
  // ------------------------------------------------------------------
  S.view.bank = async () => {
    const b = S.rute[1] || 'pustaka'; const f = S.bankView[b]; return f ? f() : '';
  };
  S.bankView = {};
  S.labeli = async (hanyaBaru) => { const n = MAS.indeks.labeli(S.bank.pustaka, S.bank.sjr, hanyaBaru); if (n) await St.simpanBank(S.bank, 'pustaka'); return n; };
  S.hitungIndeks = (a) => { const h = { scopus: 0, bukan: 0, buku: 0, belum: 0, '': 0 }; a.forEach((r) => { h[MAS.indeks.status(r)]++; }); return h; };
  // label + tombol putuskan, dipakai di Pustaka dan di tab Referensi
  S.selIndeks = (r) => { const s = (r.indeks || {}).saran; const st = MAS.indeks.status(r); return `${MAS.indeks.lencana(r)}${st === 'belum' && s ? `<div class="kecil">Mungkin: ${esc(s.j)}${s.q ? ' (' + s.q + ')' : ''} <button class="kecil" data-a="terimaIndeks" data-x="${esc(r.id)}">Benar</button></div>` : ''}<select data-ganti="gantiIndeks" data-x="${esc(r.id)}" class="kecil" aria-label="Ubah status" style="width:auto;margin-top:3px"><option value="">${r.indeksManual ? 'kembali otomatis' : 'ubah…'}</option>${['scopus', 'bukan', 'buku'].map((k) => `<option value="${k}" ${r.indeksManual === k ? 'selected' : ''}>${MAS.indeks.LABEL[k]}</option>`).join('')}</select>`; };
  const periksaUlangSitasi = () => { S.proyek.forEach((p) => { if (p.jenis !== 'artikel' || !(p.unit || []).some((u) => u.draf)) return; p.unit.forEach((u) => { if (u.draf) MAS.proyek.periksaUnit(p, u, S.bank); }); S.simpanP(p, true); }); };
  A.gantiIndeks = async (el) => { const r = S.bank.pustaka.find((x) => x.id === el.dataset.x); if (!r) return; r.indeksManual = el.value || undefined; await St.simpanBank(S.bank, 'pustaka'); periksaUlangSitasi(); S.render(); };
  A.terimaIndeks = async (el) => { const r = S.bank.pustaka.find((x) => x.id === el.dataset.x); const s = r && (r.indeks || {}).saran; if (!s) return; r.indeksManual = 'scopus'; r.indeks = { s: 'scopus', q: s.q, negara: s.n, jenis: s.y, judul: s.j }; await St.simpanBank(S.bank, 'pustaka'); periksaUlangSitasi(); S.render(); };
  A.unggahSjr = async () => {
    const [f] = await S.pilihBerkas('.csv,.xlsx,.xls,.txt'); if (!f) return; S.toast('Membaca daftar jurnal…'); const buf = await S.bacaBerkas(f); const b = new Uint8Array(buf);
    const biner = (b[0] === 0x50 && b[1] === 0x4b) || (b[0] === 0xd0 && b[1] === 0xcf); let teks = ''; if (!biner) { teks = new TextDecoder('utf-8').decode(b); if (teks.includes('\uFFFD')) teks = new TextDecoder('windows-1252').decode(b); }
    const d = MAS.indeks.uraiDaftar(biner ? MAS.registri.dariLembar(b).baris : teks, f.name); if (!d) { S.toast('Ini bukan daftar jurnal SCImago. Berkasnya harus memuat kolom Title, SJR, dan SJR Best Quartile.', true); return; }
    S.bank.sjr = d; await St.simpanBank(S.bank, 'sjr'); await S.labeli(false); periksaUlangSitasi(); const h = S.hitungIndeks(S.bank.pustaka); S.toast(`${d.n.toLocaleString('id-ID')} jurnal terbaca. Referensi: ${h.scopus} Scopus, ${h.bukan} bukan, ${h.belum} belum pasti.`); S.render();
  };
  S.kartuSjr = () => { const d = S.bank.sjr; return `<div class="kartu"><h3>Daftar jurnal Scopus ${d ? `<span class="lencana hijau">SCImago ${esc(d.tahun)}, ${d.n.toLocaleString('id-ID')} jurnal</span>` : '<span class="lencana kuning">belum diunggah</span>'}</h3><p class="kecil">${d ? 'Perbarui setahun sekali, saat SCImago menerbitkan data baru.' : 'Dibutuhkan agar dashboard bisa membedakan referensi Scopus dan bukan. Sebelum diunggah, saringan artikel Scopus belum bekerja.'} Buka <a href="https://www.scimagojr.com/journalrank.php" target="_blank" rel="noopener">scimagojr.com</a>, klik <b>Download data</b>, lalu unggah berkasnya di sini.</p><button class="${d ? '' : 'utama'}" data-a="unggahSjr">${d ? 'Ganti daftar' : 'Unggah daftar SCImago (.csv)'}</button><p class="kecil" style="margin-bottom:0">Label menunjukkan status jurnal menurut daftar tahun itu. Untuk referensi kunci, cek lagi di Scopus.</p></div>`; };
  S.bankView.pustaka = () => {
    const q = (S.ui.cariPustaka || '').trim(); let daftar = S.bank.pustaka; const hi = S.hitungIndeks(daftar); const sr = S.ui.saringPustaka || '';
    if (q) daftar = MAS.pustaka.saran(daftar, q, [], 200).map((x) => x.r).concat(daftar.filter((r) => U.normal(r.kunci).includes(U.normal(q)))).filter((r, i, a) => a.indexOf(r) === i);
    if (sr) daftar = daftar.filter((r) => MAS.indeks.status(r) === sr);
    return `<h1>Pustaka Referensi</h1><p class="kecil">Pustaka Global terisi dari setiap impor Scite. Entri disatukan per DOI; akhiran tahun a/b palsu diperbaiki otomatis. Referensi masuk ke proyek hanya bila Bapak menyetujuinya.</p>
      ${S.kartuSjr()}
      <div class="kartu baris"><button class="utama" data-a="imporScite" data-x="">Impor output Scite (.docx/.txt)</button><button data-a="tambahAPA">Tempel daftar APA manual</button><input type="text" style="max-width:340px" placeholder="Cari judul, penulis, kata kunci…" data-ui="cariPustaka" value="${esc(S.ui.cariPustaka || '')}" data-render="1"><select data-ui="saringPustaka" data-render="1" style="width:auto" aria-label="Saring status"><option value="">Semua status</option>${['scopus', 'bukan', 'buku', 'belum'].map((k) => `<option value="${k}" ${sr === k ? 'selected' : ''}>${MAS.indeks.LABEL[k]} (${hi[k]})</option>`).join('')}</select><span class="kecil">${S.bank.pustaka.length} entri</span></div>
      ${S.ui.hasilImpor ? `<div class="kartu"><h3>Hasil impor terakhir</h3><p>${S.ui.hasilImpor.statistik.entri} entri dibaca → <b>${S.ui.hasilImpor.statistik.unik}</b> karya unik (${S.ui.hasilImpor.statistik.ganda} entri ganda disatukan), ${S.ui.hasilImpor.statistik.pernyataan} pernyataan Scite tersimpan, ${S.ui.hasilImpor.baru} baru di Pustaka Global.</p>${S.ui.hasilImpor.perbaikan.length ? `<details><summary>${S.ui.hasilImpor.perbaikan.length} perbaikan akhiran tahun</summary><table class="data"><tr><th>Tertulis</th><th>Menjadi</th><th>Alasan</th></tr>${S.ui.hasilImpor.perbaikan.slice(0, 200).map((x) => `<tr><td>${esc(x.dari)}</td><td>${esc(x.ke)}</td><td>${esc(x.alasan)}</td></tr>`).join('')}</table></details>` : ''}</div>` : ''}
      <div class="kartu"><table class="data"><tr><th>Sitasi</th><th>Judul & jurnal</th><th>Indeks</th><th>Kode Scite</th><th>Teori besar</th><th></th></tr>
      ${daftar.slice(0, 300).map((r) => `<tr><td style="white-space:nowrap">${esc(r.kunci)}</td><td>${esc(r.judul)}<div class="kecil">${esc(r.jurnal)}${r.doi ? ' • ' + esc(r.doi) : ''} • ${(r.pernyataan || []).length} pernyataan</div></td><td>${S.selIndeks(r)}</td><td>${(r.kode || []).map((k) => `<span class="lencana">${esc(k)}</span>`).join('')}</td><td><input type="checkbox" ${r.teoriBesar ? "checked" : ""} data-ganti="teoriBesar" data-x="${esc(r.id)}"></td><td><button class="kecil bahaya" data-a="hapusRef" data-x="${esc(r.id)}">Hapus</button></td></tr>`).join('')}</table>${daftar.length > 300 ? '<p class="kecil">Menampilkan 300 pertama; gunakan pencarian.</p>' : ''}</div>`;
  };
  A.imporScite = async (el) => {
    const [f] = await S.pilihBerkas('.docx,.txt,.md'); if (!f) return;
    let teks; if (/\.docx$/i.test(f.name)) { const d = await U.bacaDocx(await S.bacaBerkas(f)); teks = U.blokKeTeks(d.blok); } else teks = await S.bacaBerkas(f, 'teks');
    return S.prosesScite(teks, f.name.replace(/\.[^.]+$/, ''), el.dataset.kode || '', el.dataset.x);
  };
  // tempel teks hasil Scite langsung (per kode rencana)
  A.tempelScite = async (el) => {
    const kunci = String(el.dataset.kode || '').replace(/\./g, '_'); const teks = ((S.ui.tempelScite || {})[kunci] || '').trim();
    if (!teks) { S.toast('Tempel dulu hasil pencarian Scite di kotak ini.', true); return; }
    const ok = await S.prosesScite(teks, 'Scite ' + (el.dataset.kode || 'tempel'), el.dataset.kode || '', el.dataset.x);
    if (ok) { S.ui.tempelScite[kunci] = ''; (S.ui.bukaTempel || {})[kunci] = false; S.render(); }
  };
  A.bukaTempelScite = async (el) => { const k = String(el.dataset.kode || '').replace(/\./g, '_'); S.ui.bukaTempel = S.ui.bukaTempel || {}; S.ui.bukaTempel[k] = !S.ui.bukaTempel[k]; S.render(); };
  S.prosesScite = async (teks, label, kodeDefault, pid) => {
    const el = { dataset: { kode: kodeDefault, x: pid } };
    const p0 = el.dataset.x ? S.proyek.find((x) => x.id === el.dataset.x) : null; const opsi = p0 ? { sah: MAS.rujukan.kodeSah(p0), tanya: Object.fromEntries((p0.rencanaRef || []).map((x) => [x.kode, x.pertanyaan])) } : {};
    const h = MAS.pustaka.imporScite(teks, label, el.dataset.kode || '', opsi);
    if (!h.rekaman.length) { S.toast('Tidak menemukan daftar referensi (judul "References:") di teks ini.', true); return false; }
    return S.masukkanRekaman(h, kodeDefault, pid);
  };
  S.masukkanRekaman = async (h, kodeDefault, pid) => {
    h.perbaikan = h.perbaikan || []; h.statistik = Object.assign({ entri: h.rekaman.length, unik: h.rekaman.length, ganda: 0, pernyataan: h.rekaman.reduce((s, r) => s + (r.pernyataan || []).length, 0) }, h.statistik);
    const el = { dataset: { kode: kodeDefault, x: pid } };
    h.baru = MAS.pustaka.gabung(S.bank.pustaka, h.rekaman); await S.labeli(true); await St.simpanBank(S.bank, 'pustaka');
    const p = el.dataset.x ? S.proyek.find((x) => x.id === el.dataset.x) : null;
    if (p) {
      const ids = new Set(p.pustaka); const kodeDiimpor = new Set();
      h.rekaman.forEach((r) => { ids.add(r.id); (r.kode || []).forEach((k) => { MAS.rujukan.petakan(p, r.id, k); kodeDiimpor.add(k); }); if (el.dataset.kode && !(r.kode || []).length) { MAS.rujukan.petakan(p, r.id, el.dataset.kode); kodeDiimpor.add(el.dataset.kode); } });
      p.pustaka = [...ids]; p.sciteJudul = Object.assign(p.sciteJudul || {}, h.judulKode);
      (p.rencanaRef || []).forEach((x) => { if (kodeDiimpor.has(x.kode)) x.status = 'diimpor'; });
      MAS.rujukan.pilihkan(p, S.bank); const id = new Set(h.rekaman.map((r) => r.id)); const pl = MAS.rujukan.pool(p, S.bank); const un = MAS.rujukan.unitButuh(p);
      S.ui.laporImpor = { pid: p.id, total: h.rekaman.length, lolos: pl.filter((r) => id.has(r.id)).length, bagian: un.map((u) => { const k = MAS.rujukan.kodeUnit(p, u); return { judul: u.judul, kode: k, n: pl.filter((r) => id.has(r.id) && MAS.rujukan.kodeRef(p, r).some((z) => MAS.rujukan.cocokKode(z, k))).length }; }).filter((x) => x.n) };
      await St.simpanProyek(p);
    }
    S.ui.hasilImpor = h; const br = S.bank.pustaka.filter((r) => h.rekaman.some((x) => x.id === r.id)); const lolos = p && MAS.indeks.menyaring(p, S.bank) ? br.filter((r) => MAS.indeks.boleh(p, r, S.bank)).length : null; S.toast(`${h.statistik.unik} karya unik diimpor${p ? ' dan dimasukkan ke proyek' : ''}.${lolos === null ? '' : ` ${lolos} lolos saringan Scopus, ${br.length - lolos} tersaring.`}`); S.render(); return true;
  };
  A.tambahAPA = async () => {
    const t = await S.isian('Tempel satu atau beberapa entri APA (satu per baris):'); if (!t) return;
    const h = MAS.pustaka.imporScite('References:\n' + t, 'manual'); const n = MAS.pustaka.gabung(S.bank.pustaka, h.rekaman); await S.labeli(true); await St.simpanBank(S.bank, 'pustaka'); S.toast(`${n} entri baru.`); S.render();
  };
  A.teoriBesar = async (el) => { const r = S.bank.pustaka.find((x) => x.id === el.dataset.x); if (r) { r.teoriBesar = !r.teoriBesar; S.simpanB('pustaka'); } };
  A.hapusRef = async (el) => { if (!await S.yakin('Hapus referensi ini dari Pustaka Global?')) return; S.bank.pustaka = S.bank.pustaka.filter((r) => r.id !== el.dataset.x); await St.simpanBank(S.bank, 'pustaka'); S.render(); };

  // ------------------------------------------------------------------
  // BANK: Templat
  // ------------------------------------------------------------------
  const JENIS_TPL = { jurnal: 'Artikel Scopus (jurnal)', konferensi: 'Artikel konferensi (prosiding)', 'jurnal-pkm': 'Artikel PKM (jurnal)', buku: 'Buku akademik (penerbit)', laporan: 'Laporan riset', pkm: 'Laporan PKM', review: 'Review artikel', policybrief: 'Policy brief', ringkasan: 'Ringkasan eksekutif' };
  S.JENIS_TPL = JENIS_TPL;
  A.jenisTemplat = async (el) => { const t = S.bank.templat.find((x) => x.id === el.dataset.x); if (!t) return; t.jenis = el.value; if (t.induk && !S.bank.templat.some((x) => x.id === t.induk && x.jenis === t.jenis)) t.induk = null; await St.simpanBank(S.bank, 'templat'); S.toast(`Jenis diubah: ${JENIS_TPL[t.jenis] || t.jenis}.`); S.render(); };
  const NAMA_SUMBER = { guideline: 'author guideline (tertinggi)', templat: 'templat resmi (tinggi)', contoh: 'contoh terbit (struktur saja)' };
  S.bankView.templat = () => {
    const sel = S.ui.templatPilih && S.bank.templat.find((t) => t.id === S.ui.templatPilih);
    const grup = {}; S.bank.templat.forEach((t) => (grup[t.jenis] = grup[t.jenis] || []).push(t));
    return `<h1>Bank Templat</h1><p class="kecil">Tingkat kepercayaan sumber: author guideline &gt; templat resmi &gt; contoh terbit. Profil jurnal mewarisi profil penerbitnya.</p>
      <div class="kartu baris"><button class="utama" data-a="templatDocx">Unggah templat .docx</button>${S.tersambung ? '<button class="utama" data-a="templatClaude">Buat profil dari guideline (.pdf/.docx)</button>' : ''}<button class="manual" data-a="templatPrompt">Salin prompt "Ekstrak Profil" (guideline PDF/web)</button><button class="manual" data-a="templatJSON">Tempel JSON profil dari Claude</button>${S.bank.templatDihapus.length ? `<button data-a="pulihkanBawaan">Pulihkan templat bawaan (${S.bank.templatDihapus.length})</button>` : ''}</div>
      <div class="dua"><div class="kartu daftar-unit">${Object.entries(grup).map(([j, arr]) => `<div class="kecil" style="margin-top:6px;font-weight:600">${esc(j)}</div>` + arr.map((t) => `<a href="#" data-a="pilihTemplat" data-x="${t.id}" class="${sel && sel.id === t.id ? 'aktif' : ''} ${t.induk ? 'l2' : ''}"><span>${esc(t.nama)}</span><span class="lencana">${t.sumber === 'guideline' ? 'G' : t.sumber === 'templat' ? 'T' : 'C'}</span></a>`).join('')).join('')}</div>
      <div>${sel ? `<div class="kartu"><h2>${esc(sel.nama)}</h2><div class="kecil">${esc(sel.penerbit || '')} • sumber: ${esc(NAMA_SUMBER[sel.sumber] || sel.sumber)}${sel.induk ? ' • mewarisi ' + esc((S.bank.templat.find((x) => x.id === sel.induk) || {}).nama || sel.induk) : ''}</div>${sel.catatan ? `<p>${esc(sel.catatan)}</p>` : ''}
        <div class="kisi k3"><div><label>Nama</label><input type="text" data-bk="templat.${S.bank.templat.indexOf(sel)}.nama" value="${esc(sel.nama)}"></div><div><label>Jenis (menentukan menu yang memakainya)</label><select data-ganti="jenisTemplat" data-x="${sel.id}">${Object.entries(JENIS_TPL).map(([k, v]) => `<option value="${k}" ${sel.jenis === k ? 'selected' : ''}>${v}</option>`).join('')}${JENIS_TPL[sel.jenis] ? '' : `<option selected>${esc(sel.jenis)}</option>`}</select></div><div><label>Sumber</label><select data-bk="templat.${S.bank.templat.indexOf(sel)}.sumber">${Object.keys(NAMA_SUMBER).map((k) => `<option value="${k}" ${sel.sumber === k ? 'selected' : ''}>${NAMA_SUMBER[k]}</option>`).join('')}</select></div><div><label>Induk (penerbit)</label><select data-bk="templat.${S.bank.templat.indexOf(sel)}.induk"><option value="">(tidak ada)</option>${S.bank.templat.filter((x) => x.jenis === sel.jenis && x.id !== sel.id && !x.induk).map((x) => `<option value="${x.id}" ${sel.induk === x.id ? 'selected' : ''}>${esc(x.nama)}</option>`).join('')}</select></div></div>
        ${sel.jenis === 'review' ? S.editorHalaman(sel) : ''}
        <label style="margin-top:10px">Profil (JSON: aturan, format, cover)</label><textarea id="jsonTemplat" style="min-height:340px">${esc(JSON.stringify({ aturan: sel.aturan, format: sel.format, cover: sel.cover }, null, 2))}</textarea>
        <div class="baris" style="margin-top:8px"><button class="utama" data-a="simpanJSONTemplat" data-x="${sel.id}">Simpan profil</button><button data-a="duplikatTemplat" data-x="${sel.id}">Duplikat</button>${sel.jenis === 'review' && ((sel.aturan || {}).kriteria || []).length ? `<button data-a="kriteriaKePedoman" data-x="${sel.id}">Jadikan kriteria pedoman internal</button>` : ''}<button class="bahaya" data-a="hapusTemplat" data-x="${sel.id}">Hapus</button></div>
        <details style="margin-top:10px"><summary>Profil efektif (setelah pewarisan)</summary><pre class="prompt">${esc(JSON.stringify(MAS.proyek.templat(S.bank.templat, sel.id), null, 2))}</pre></details></div>` : '<div class="kartu kosong">Pilih templat di kiri.</div>'}</div></div>`;
  };

  // Editor halaman formulir (profil reviewer)
  const SUMBER_KOLOM = [['claude', 'diisi Claude'], ['saran', 'saran Claude, diputuskan Bapak'], ['bapak', 'diisi Bapak (pernyataan pribadi)'], ['otomatis:laporan', 'otomatis: laporan lengkap'], ['otomatis:penulis', 'otomatis: komentar untuk penulis'], ['otomatis:editor', 'otomatis: komentar untuk editor'], ['otomatis:rekomendasi', 'otomatis: rekomendasi'], ['otomatis:kuesioner', 'otomatis: kuesioner'], ['otomatis:sitasi', 'otomatis: sitasi']];
  S.editorHalaman = (sel) => {
    const i = S.bank.templat.indexOf(sel); const hal = (sel.aturan && sel.aturan.halaman) || [];
    return `<div class="kartu" style="background:#faf8f3;margin-top:10px"><h3>Halaman formulir situs</h3><p class="kecil">Susun kolom sesuai urutan formulir di situs jurnal. Pilihan jawaban dipisah tanda |. "Ingat" = nilai terakhir dipakai lagi di review berikutnya (cocok untuk bidang keahlian).</p>
      ${hal.map((h, hi) => `<div style="margin-top:8px"><div class="baris"><b>Halaman ${hi + 1}</b><input type="text" data-bk="templat.${i}.aturan.halaman.${hi}.judul" data-render="1" value="${esc(h.judul || '')}" style="max-width:320px"><button class="kecil bahaya" data-a="hapusHalaman" data-t="${i}" data-h="${hi}">Hapus halaman</button></div>
        <table class="data" style="margin-top:4px"><tr><th>Label (persis seperti situs)</th><th>Jenis</th><th>Sumber</th><th>Pilihan (a | b | c)</th><th>Tampil jika</th><th>Wajib</th><th>Ingat</th><th></th></tr>
        ${(h.kolom || []).map((k, ki) => `<tr><td><input type="text" data-bk="templat.${i}.aturan.halaman.${hi}.kolom.${ki}.label" data-render="1" value="${esc(k.label || '')}"><input type="text" data-bk="templat.${i}.aturan.halaman.${hi}.kolom.${ki}.petunjuk" data-render="1" value="${esc(k.petunjuk || '')}" placeholder="petunjuk (opsional)" style="margin-top:3px"></td>
          <td><select data-bk="templat.${i}.aturan.halaman.${hi}.kolom.${ki}.jenis" data-render="1">${['teks', 'pilihan', 'centang', 'centang-ganda', 'kuesioner'].map((j) => `<option ${k.jenis === j ? 'selected' : ''}>${j}</option>`).join('')}</select></td>
          <td><select data-bk="templat.${i}.aturan.halaman.${hi}.kolom.${ki}.sumber" data-render="1">${SUMBER_KOLOM.map(([v, n]) => `<option value="${v}" ${k.sumber === v ? 'selected' : ''}>${n}</option>`).join('')}</select></td>
          <td><input type="text" data-ganti="opsiKolom" data-t="${i}" data-h="${hi}" data-k="${ki}" value="${esc((k.opsi || []).map((o) => o.nilai || o).join(' | '))}"></td>
          <td><input type="text" data-ganti="syaratKolom" data-t="${i}" data-h="${hi}" data-k="${ki}" value="${esc(k.syarat ? k.syarat.kolom + '=' + k.syarat.nilai : '')}" placeholder="idkolom=Yes" style="width:110px"><div class="kecil">id: ${esc(k.id || '')}</div></td>
          <td><input type="checkbox" data-bk="templat.${i}.aturan.halaman.${hi}.kolom.${ki}.wajib" ${k.wajib ? 'checked' : ''}></td><td><input type="checkbox" data-bk="templat.${i}.aturan.halaman.${hi}.kolom.${ki}.ingat" ${k.ingat ? 'checked' : ''}></td>
          <td><button class="kecil bahaya" data-a="hapusKolom" data-t="${i}" data-h="${hi}" data-k="${ki}">×</button></td></tr>`).join('')}</table>
        <button class="kecil" data-a="tambahKolom" data-t="${i}" data-h="${hi}" style="margin-top:4px">+ Kolom</button></div>`).join('')}
      <button style="margin-top:10px" data-a="tambahHalaman" data-t="${i}">+ Halaman</button></div>`;
  };
  const aturanT = (el) => { const t = S.bank.templat[Number(el.dataset.t)]; t.aturan = t.aturan || {}; t.aturan.halaman = t.aturan.halaman || []; return t.aturan.halaman; };
  A.tambahHalaman = async (el) => { aturanT(el).push({ judul: 'Halaman baru', kolom: [] }); await St.simpanBank(S.bank, 'templat'); S.render(); };
  A.hapusHalaman = async (el) => { if (!await S.yakin('Hapus halaman ini beserta kolomnya?')) return; aturanT(el).splice(Number(el.dataset.h), 1); await St.simpanBank(S.bank, 'templat'); S.render(); };
  A.tambahKolom = async (el) => { const h = aturanT(el)[Number(el.dataset.h)]; h.kolom = h.kolom || []; h.kolom.push({ id: U.id('kol'), label: '', jenis: 'teks', sumber: 'bapak' }); await St.simpanBank(S.bank, 'templat'); S.render(); };
  A.hapusKolom = async (el) => { aturanT(el)[Number(el.dataset.h)].kolom.splice(Number(el.dataset.k), 1); await St.simpanBank(S.bank, 'templat'); S.render(); };
  A.syaratKolom = async (el) => { const k = aturanT(el)[Number(el.dataset.h)].kolom[Number(el.dataset.k)]; const m = el.value.split('='); k.syarat = m.length === 2 && m[0].trim() ? { kolom: m[0].trim(), nilai: m[1].trim() } : null; await St.simpanBank(S.bank, 'templat'); S.render(); };
  A.opsiKolom = async (el) => { const k = aturanT(el)[Number(el.dataset.h)].kolom[Number(el.dataset.k)]; const lama = k.opsi || []; k.opsi = el.value.split('|').map((x) => x.trim()).filter(Boolean).map((v) => { const o = lama.find((z) => (z.nilai || z) === v); return o && o.ket ? o : { nilai: v }; }); await St.simpanBank(S.bank, 'templat'); S.render(); };
  A.pilihTemplat = async (el) => { S.ui.templatPilih = el.dataset.x; S.render(); };
  A.simpanJSONTemplat = async (el) => { const t = S.bank.templat.find((x) => x.id === el.dataset.x); let j; try { j = JSON.parse($('#jsonTemplat').value); } catch (e) { S.toast('JSON tidak valid: ' + e.message, true); return; } Object.assign(t, j); await St.simpanBank(S.bank, 'templat'); S.toast('Profil disimpan.'); };
  A.duplikatTemplat = async (el) => { const t = U.salin(S.bank.templat.find((x) => x.id === el.dataset.x)); t.id = U.id('tpl'); t.nama += ' (salinan)'; t.bawaan = false; S.bank.templat.push(t); await St.simpanBank(S.bank, 'templat'); S.ui.templatPilih = t.id; S.render(); };
  A.hapusTemplat = async (el) => {
    const id = el.dataset.x; const t = S.bank.templat.find((x) => x.id === id); if (!t) return;
    const anak = S.bank.templat.filter((x) => x.induk === id); const dipakai = S.proyek.filter((p) => p.kartu.target === id || (p.review && p.review.profil === id));
    let pesan = `Hapus templat "${t.nama}"?`;
    if (anak.length) pesan += `\n\n${anak.length} templat jurnal mewarisi templat ini dan akan kehilangan aturan induknya.`;
    if (dipakai.length) pesan += `\n\nDipakai oleh ${dipakai.length} proyek: ${dipakai.map((p) => p.judul || '(tanpa judul)').join(', ')}. Ganti templatnya di Kartu proyek setelah ini.`;
    if (t.bawaan) pesan += '\n\nIni templat bawaan. Bisa dipulihkan dari menu Templat > "Pulihkan templat bawaan".';
    if (!await S.yakin(pesan)) return;
    S.bank.templat = S.bank.templat.filter((x) => x.id !== id);
    if (t.bawaan && !S.bank.templatDihapus.includes(id)) S.bank.templatDihapus.push(id);
    anak.forEach((x) => { x.induk = null; });
    await St.simpanBank(S.bank, ['templat', 'templatDihapus']); S.ui.templatPilih = null; S.toast('Templat dihapus.'); S.render();
  };
  A.pulihkanBawaan = async () => { const n = S.bank.templatDihapus.length; if (!n) { S.toast('Tidak ada templat bawaan yang dihapus.'); return; } S.bank.templatDihapus = []; await St.simpanBank(S.bank, 'templatDihapus'); S.bank = await St.muatBank(); S.toast(`${n} templat bawaan dipulihkan.`); S.render(); };
  A.templatPrompt = async () => { const j = await S.isian('Jenis profil: jurnal / jurnal-pkm / laporan / pkm / buku / review', 'jurnal'); if (!j) return; S.salin(MAS.prompt.ekstrakProfil(j), 'Prompt disalin. Tempel ke Claude bersama berkas guideline.'); };
  A.templatJSON = async () => {
    const t = await S.isian('Tempel jawaban JSON dari Claude:'); if (!t) return; return S.simpanProfilJSON(t);
  };
  S.simpanProfilJSON = async (t) => {
    let j; try { const isi = U.bacaJawaban(t).teks; j = JSON.parse(isi.slice(isi.indexOf('{'), isi.lastIndexOf('}') + 1)); } catch (e) { S.toast('JSON tidak terbaca: ' + e.message, true); return; }
    const baru = { id: U.id('tpl'), jenis: j.jenis || 'jurnal', nama: j.nama || 'Templat baru', penerbit: j.penerbit || '', induk: null, sumber: 'guideline', bawaan: false, catatan: j.catatan || 'Diekstrak dari guideline.', aturan: j.aturan || {}, format: j.format || {} };
    const ind = S.bank.templat.find((x) => !x.induk && x.jenis === baru.jenis && x.penerbit && U.normal(x.penerbit) === U.normal(baru.penerbit) && x.id !== baru.id); if (ind && /umum/i.test(ind.nama)) baru.induk = ind.id;
    S.bank.templat.push(baru); await St.simpanBank(S.bank, 'templat'); S.ui.templatPilih = baru.id; S.toast('Templat ditambahkan.'); S.render();
  };
  A.templatDocx = async () => {
    const [f] = await S.pilihBerkas('.docx'); if (!f) return;
    const d = await U.bacaDocx(await S.bacaBerkas(f)); const h = U.headingDariBlok(d.blok);
    const nm = f.name.toLowerCase(); const tebak = /buku|book|naskah|monograf|chapter/.test(nm) ? 'buku' : /policy/.test(nm) ? 'policybrief' : /ringkasan|executive/.test(nm) ? 'ringkasan' : /pkm|pengabdian/.test(nm) ? (/artikel|jurnal|journal/.test(nm) ? 'jurnal-pkm' : 'pkm') : /artikel|article|jurnal|journal/.test(nm) ? 'jurnal' : 'laporan';
    const jawab = await S.isian('Jenis templat (menentukan menu yang memakainya):\njurnal / jurnal-pkm / buku / laporan / pkm / policybrief / ringkasan\n\nBisa diubah lagi di editor templat.', tebak); if (jawab === null) return;
    const jenis = JENIS_TPL[jawab.trim()] ? jawab.trim() : tebak;
    const baru = { id: U.id('tpl'), jenis, nama: f.name.replace(/\.docx$/i, ''), penerbit: '', induk: null, sumber: 'templat', bawaan: false, catatan: `Diunggah dari ${f.name}; ${h.length} heading terbaca. Periksa struktur bab di bawah.`, aturan: { bahasa: 'id' }, format: { kertas: 'A4', margin: [3, 3, 3, 3], font: 'Times New Roman', ukuran: 12, spasi: 1.5 } };
    if (/laporan|pkm/.test(jenis)) {
      const bab = []; let kini = null;
      h.forEach((x) => { const t = x.teks.replace(/^BAB\s+[IVX\d]+\s*/i, '').trim(); if (x.level === 1) { if (/^BAB\b/i.test(x.teks) || bab.length || /pendahuluan/i.test(x.teks)) { if (!t) return; kini = { judul: t.toUpperCase(), sub: [] }; bab.push(kini); } } else if (x.level === 2 && kini) kini.sub.push(t.replace(/^\d+(\.\d+)*\s*/, '')); });
      baru.aturan.bab = bab.filter((b) => !/daftar|lampiran/i.test(b.judul)); baru.aturan.bagianDepan = ['Halaman Judul', 'Halaman Pengesahan', 'Kata Pengantar', 'Daftar Isi']; baru.aturan.tahapProposal = [1, 2, 3]; baru.aturan.labelGambar = 'Gambar {bab}.{n}'; baru.aturan.labelTabel = 'Tabel {bab}.{n}';
    } else if (/jurnal/.test(jenis)) { baru.aturan.bagianTetap = h.filter((x) => x.level <= 2).map((x) => x.teks.replace(/^\d+\.?\s*/, '')).filter((t) => !/abstract|references|keywords/i.test(t)); baru.aturan.bahasa = 'en'; }
    S.bank.templat.push(baru); await St.simpanBank(S.bank, 'templat'); S.ui.templatPilih = baru.id; S.toast('Templat ditambahkan. Periksa dan sesuaikan profilnya.'); S.ke('#/bank/templat');
  };

  // ------------------------------------------------------------------
  // BANK: Tim, Logo
  // ------------------------------------------------------------------
  const FIELD_TIM = [['nama', 'Nama lengkap dengan gelar'], ['nidn', 'NIDN'], ['nip', 'NIP'], ['jabatan', 'Jabatan fungsional'], ['prodi', 'Program studi'], ['afiliasi', 'Afiliasi (untuk artikel)'], ['orcid', 'ORCID'], ['email', 'Email'], ['telp', 'No. telepon'], ['peran', 'Peran biasa'], ['jk', 'Jenis kelamin'], ['alamat', 'Alamat'], ['provinsi', 'Provinsi'], ['kota', 'Kota/Kab'], ['kecamatan', 'Kecamatan'], ['kelurahan', 'Kelurahan'], ['kodepos', 'Kode pos']];
  S.bankView.tim = () => `<h1>Profil Tim</h1><p class="kecil">Dipakai untuk sampul, halaman pengesahan, daftar penulis, dan formulir HKI. NIK tidak disimpan. Data hanya ada di browser ini dan ikut dalam cadangan.</p>
    <div class="baris" style="margin-bottom:10px"><button class="utama" data-a="tambahTim">+ Tambah anggota</button></div>
    ${S.bank.tim.map((t, i) => `<div class="kartu"><div class="baris" style="justify-content:space-between"><h3>${esc(t.nama || '(tanpa nama)')}</h3><button class="kecil bahaya" data-a="hapusTim" data-x="${t.id}">Hapus</button></div><div class="kisi k4">${FIELD_TIM.map(([k, n]) => `<div><label>${n}</label><input type="text" data-bk="tim.${i}.${k}" value="${esc(t[k] || '')}"></div>`).join('')}</div></div>`).join('') || '<div class="kartu kosong">Belum ada anggota.</div>'}`;
  A.tambahTim = async () => { S.bank.tim.push({ id: U.id('tim'), nama: '' }); await St.simpanBank(S.bank, 'tim'); S.render(); };
  A.hapusTim = async (el) => { if (!await S.yakin('Hapus anggota ini?')) return; S.bank.tim = S.bank.tim.filter((t) => t.id !== el.dataset.x); await St.simpanBank(S.bank, 'tim'); S.render(); };
  S.bankView.logo = () => `<h1>Logo</h1><p class="kecil">Unggah sekali (Unmul, FEB, pemberi dana, mitra), lalu centang di sampul tiap proyek. PNG transparan paling baik.</p>
    <div class="baris" style="margin-bottom:10px"><button class="utama" data-a="tambahLogo">+ Unggah logo</button></div>
    <div class="kisi k4">${S.bank.logo.map((l, i) => `<div class="kartu" style="text-align:center">${l.data ? `<img src="${l.data}" style="max-height:90px;max-width:100%">` : '<div class="kosong">gambar dibuang dari cadangan; unggah ulang</div>'}<input type="text" data-bk="logo.${i}.nama" value="${esc(l.nama || '')}" style="margin-top:6px"><button class="kecil bahaya" data-a="hapusLogo" data-x="${l.id}" style="margin-top:6px">Hapus</button></div>`).join('')}</div>`;
  A.tambahLogo = async () => { const fs = await S.pilihBerkas('image/*', true); for (const f of fs) { const g = await S.kecilkanGambar(await S.bacaBerkas(f, 'url'), 800); S.bank.logo.push({ id: U.id('logo'), nama: f.name.replace(/\.[^.]+$/, ''), data: g.data, w: g.w, h: g.h }); } await St.simpanBank(S.bank, 'logo'); S.render(); };
  A.hapusLogo = async (el) => { S.bank.logo = S.bank.logo.filter((l) => l.id !== el.dataset.x); await St.simpanBank(S.bank, 'logo'); S.render(); };

  // ------------------------------------------------------------------
  // BANK: Aturan
  // ------------------------------------------------------------------
  S.bankView.aturan = () => {
    const a = Object.assign({}, D.ATURAN, S.bank.aturan); const daftar = (k, n, ket) => `<div><label>${n}</label><textarea data-a-list="${k}" style="min-height:120px">${esc((a[k] || []).join('\n'))}</textarea><div class="kecil">${ket || 'Satu per baris.'}</div></div>`;
    return `<h1>Bank Aturan</h1><p class="kecil">Aturan ini dipakai lint di semua menu, termasuk SCRIBO. Semua hasilnya hanya peringatan.</p>
      <div class="kartu"><div class="kisi k3"><div><label>Batas kata per kalimat</label><input type="number" id="maksKata" value="${a.maksKataKalimat}"></div></div>
      <div class="kisi k2" style="margin-top:10px">${daftar('pembukaTerlarang', 'Frasa pembuka terlarang')}${daftar('istilahMetodeHasil', 'Istilah terlarang di Metode/Hasil (artikel)', 'Contoh: moderating. Disarankan "interaction term".')}${daftar('nadaInstansi', 'Kata bernada menyudutkan instansi (laporan)')}${daftar('kataRencana', 'Penanda kalimat rencana (cek realisasi)')}${daftar('akronimUmum', 'Akronim umum (tidak perlu dijabarkan)')}<div><label>Bidang</label><textarea id="daftarBidang" style="min-height:120px">${esc(S.bank.bidang.join('\n'))}</textarea></div></div>
      <div class="baris" style="margin-top:10px"><button class="utama" data-a="simpanAturan">Simpan aturan</button><button data-a="aturanBawaan">Kembalikan bawaan</button></div></div>
      <div class="kartu"><h3>Aturan pelajaran dari editor (SCRIBO)</h3>${S.bank.aturanPelajaran.length ? `<table class="data"><tr><th>Dari</th><th>Menjadi</th><th>Sumber</th><th></th></tr>${S.bank.aturanPelajaran.map((r, i) => `<tr><td>${esc(r.dari)}</td><td>${esc(r.ke)}</td><td class="kecil">${esc(r.sumber || '')}</td><td><button class="kecil bahaya" data-a="hapusPelajaran" data-x="${i}">Hapus</button></td></tr>`).join('')}</table>` : '<p class="kecil">Belum ada. Unggah naskah dengan tracked changes editor di menu SCRIBO.</p>'}</div>
      <div class="kartu"><h3>Ambang uji statistik</h3><textarea id="jsonAmbang" style="min-height:200px">${esc(JSON.stringify(Object.fromEntries(Object.entries(D.AMBANG).map(([k, v]) => [k, { nama: v.nama, arah: v.arah, batas: v.batas, catatan: v.catatan || '' }])), null, 2))}</textarea><div class="kecil">Ubah "batas" bila jurnal/pembimbing memakai ambang lain. Disimpan per perangkat.</div><button style="margin-top:6px" data-a="simpanAmbang">Simpan ambang</button></div>`;
  };
  A.simpanAturan = async () => {
    const a = {}; document.querySelectorAll('[data-a-list]').forEach((t) => { a[t.dataset.aList] = t.value.split('\n').map((x) => x.trim()).filter(Boolean); });
    a.maksKataKalimat = Number($('#maksKata').value) || 45; S.bank.aturan = a; S.bank.bidang = $('#daftarBidang').value.split('\n').map((x) => x.trim()).filter(Boolean);
    await St.simpanBank(S.bank, ['aturan', 'bidang']); S.toast('Aturan disimpan.');
  };
  A.aturanBawaan = async () => { if (!await S.yakin('Kembalikan semua aturan ke bawaan?')) return; S.bank.aturan = {}; await St.simpanBank(S.bank, 'aturan'); S.render(); };
  A.hapusPelajaran = async (el) => { S.bank.aturanPelajaran.splice(Number(el.dataset.x), 1); await St.simpanBank(S.bank, 'aturanPelajaran'); S.render(); };
  A.simpanAmbang = async () => { let j; try { j = JSON.parse($('#jsonAmbang').value); } catch (e) { S.toast('JSON tidak valid.', true); return; } Object.entries(j).forEach(([k, v]) => { if (D.AMBANG[k]) Object.assign(D.AMBANG[k], { batas: v.batas, arah: v.arah, catatan: v.catatan }); }); await St.simpan('setelan', 'ambang', j); S.toast('Ambang disimpan.'); };

  // ------------------------------------------------------------------
  // BANK: Harga, biaya, pajak, skema
  // ------------------------------------------------------------------
  S.bankView.biaya = () => `<h1>Harga, Biaya & Pajak</h1>
    <div class="kartu"><h3>Profil pajak</h3><p class="kecil">Tarif bawaan WAJIB Bapak periksa dan sesuaikan dengan ketentuan yang berlaku.</p><table class="data"><tr><th>Kode</th><th>Nama</th><th>Tarif (%)</th><th>Catatan</th></tr>${S.bank.pajak.map((x, i) => `<tr><td><input type="text" data-bk="pajak.${i}.kode" value="${esc(x.kode)}"></td><td><input type="text" data-bk="pajak.${i}.nama" value="${esc(x.nama)}"></td><td><input type="number" step="0.01" data-bk="pajak.${i}.tarif" value="${x.tarif}"></td><td><input type="text" data-bk="pajak.${i}.catatan" value="${esc(x.catatan || '')}"></td></tr>`).join('')}</table><button class="kecil" data-a="tambahBaris" data-x="pajak" style="margin-top:6px">+ Baris</button></div>
    <div class="kartu"><h3>Skema hibah (batas persentase kategori RAB)</h3>${S.bank.skema.map((sk, i) => `<details ${i === 0 ? 'open' : ''}><summary>${esc(sk.nama)}</summary><input type="text" data-bk="skema.${i}.nama" value="${esc(sk.nama)}" style="margin:6px 0"><table class="data"><tr><th>Kategori</th><th>Maks % dari total (kosong = tanpa batas)</th></tr>${sk.kategori.map((k, j) => `<tr><td><input type="text" data-bk="skema.${i}.kategori.${j}.nama" value="${esc(k.nama)}"></td><td><input type="number" data-bk="skema.${i}.kategori.${j}.maks" value="${k.maks == null ? '' : k.maks}"></td></tr>`).join('')}</table><button class="kecil" data-a="tambahKategori" data-x="${i}">+ Kategori</button></details>`).join('')}<button class="kecil" data-a="tambahSkema" style="margin-top:8px">+ Skema baru</button></div>
    <div class="kartu"><h3>Standar biaya (honorarium & satuan biaya)</h3><p class="kecil">Isi dari standar biaya masukan tahun berjalan atau ketentuan kampus. Dipakai untuk cek RAB.</p><table class="data"><tr><th>Uraian</th><th>Satuan</th><th>Tarif maksimum (Rp)</th><th>Tahun/sumber</th></tr>${S.bank.standar.map((x, i) => `<tr><td><input type="text" data-bk="standar.${i}.uraian" value="${esc(x.uraian || '')}"></td><td><input type="text" data-bk="standar.${i}.satuan" value="${esc(x.satuan || '')}"></td><td><input type="number" data-bk="standar.${i}.tarif" value="${x.tarif || ''}"></td><td><input type="text" data-bk="standar.${i}.sumber" value="${esc(x.sumber || '')}"></td></tr>`).join('')}</table><button class="kecil" data-a="tambahBaris" data-x="standar" style="margin-top:6px">+ Baris</button></div>
    <div class="kartu"><h3>Bank Harga (${S.bank.harga.length})</h3><table class="data"><tr><th>Uraian</th><th>Spesifikasi</th><th>Satuan</th><th>Harga</th><th>Sumber</th><th>Tanggal</th></tr>${S.bank.harga.slice(-200).reverse().map((h) => `<tr><td>${esc(h.uraian)}</td><td>${esc(h.spesifikasi || '')}</td><td>${esc(h.satuan || '')}</td><td>${U.rupiah(h.harga)}</td><td>${h.tautan ? `<a href="${esc(h.tautan)}" target="_blank" rel="noopener">${esc(h.sumber || 'tautan')}</a>` : esc(h.sumber || '')}</td><td>${esc(h.tanggal || '')}${h.tanggal && Date.parse(h.tanggal) < Date.now() - 183 * 864e5 ? ' <span class="lencana kuning">lama</span>' : ''}</td></tr>`).join('')}</table></div>`;
  A.tambahBaris = async (el) => { const k = el.dataset.x; S.bank[k].push(k === 'pajak' ? { kode: '', nama: '', tarif: 0, catatan: '' } : { uraian: '', satuan: '', tarif: '' }); await St.simpanBank(S.bank, k); S.render(); };
  A.tambahKategori = async (el) => { S.bank.skema[Number(el.dataset.x)].kategori.push({ nama: '', maks: null }); await St.simpanBank(S.bank, 'skema'); S.render(); };
  A.tambahSkema = async () => { S.bank.skema.push({ id: U.id('skema'), nama: 'Skema baru', kategori: [{ nama: 'Honorarium', maks: null }] }); await St.simpanBank(S.bank, 'skema'); S.render(); };

  // ------------------------------------------------------------------
  // SCRIBO (proofreading berbasis aturan, tanpa AI)
  // ------------------------------------------------------------------
  S.view.scribo = async () => {
    const s = S.ui.scribo = S.ui.scribo || { teks: '', bahasa: 'en', jenis: 'jurnal', bagian: '' };
    const temuan = s.teks ? MAS.lint(s.teks, { bahasa: s.bahasa, jenis: s.jenis, bagian: s.bagian }, S.bank.aturan) : [];
    let sorot = esc(s.teks || '');
    temuan.filter((t) => t.cuplikan && t.cuplikan.length > 3 && t.tingkat !== 'abu').slice(0, 150).forEach((t) => { const c = esc(t.cuplikan.slice(0, 120)); sorot = sorot.split(c).join(`<mark title="${esc(t.pesan)}">${c}</mark>`); });
    return `<h1 style="letter-spacing:3px">SCRIBO</h1><div class="kecil" style="margin-top:-6px;margin-bottom:12px">Words, Well Written. Proofreading berbasis aturan, tanpa AI. Gaya tulisan Bapak tidak diubah; hanya kesalahan yang ditandai.</div>
      <div class="kartu baris"><button data-a="scriboDocx">Buka .docx</button><select data-ui="scribo.bahasa" data-render="1"><option value="en" ${s.bahasa === 'en' ? 'selected' : ''}>English</option><option value="id" ${s.bahasa === 'id' ? 'selected' : ''}>Indonesia</option></select><select data-ui="scribo.jenis" data-render="1"><option value="jurnal">Artikel jurnal</option><option value="laporan" ${s.jenis === 'laporan' ? 'selected' : ''}>Laporan/policy brief</option></select><select data-ui="scribo.bagian" data-render="1"><option value="">Semua bagian</option><option value="metode" ${s.bagian === 'metode' ? 'selected' : ''}>Metode</option><option value="hasil" ${s.bagian === 'hasil' ? 'selected' : ''}>Hasil</option></select><button data-a="scriboPerbaiki">Perbaiki otomatis (aman)</button><button class="utama" data-a="scriboEkspor">Unduh .docx terkoreksi</button><button data-a="scriboPelajaran">Belajar dari tracked changes editor</button></div>
      <div class="dua" style="grid-template-columns:1fr 380px"><div><div class="kartu"><textarea class="teks" style="min-height:300px" data-ui="scribo.teks" placeholder="Tempel naskah di sini, atau buka .docx.">${esc(s.teks)}</textarea><button class="kecil" data-a="render" style="margin-top:6px">Periksa ulang</button></div>${s.teks ? `<div class="pratinjau" style="white-space:pre-wrap">${sorot}</div>` : ''}</div>
      <div class="kartu sticky" style="max-height:88vh;overflow:auto"><h3>Temuan ${S.lencanaTemuan(temuan)}</h3><div class="kecil">${U.kata(s.teks)} kata • ${U.kalimat(s.teks).length} kalimat${S.bank.aturanPelajaran.length ? ' • ' + S.bank.aturanPelajaran.length + ' aturan pelajaran aktif' : ''}</div>${S.htmlTemuan(temuan)}</div></div>`;
  };
  A.render = () => S.render();
  A.scriboDocx = async () => { const [f] = await S.pilihBerkas('.docx'); if (!f) return; const d = await U.bacaDocx(await S.bacaBerkas(f)); S.ui.scribo.teks = d.blok.filter((b) => b.t === 'p').map((b) => (/heading/i.test(b.gaya) ? '## ' : '') + b.teks).join('\n\n').replace(/\n{3,}/g, '\n\n'); S.ui.scribo.nama = f.name; S.render(); };
  A.scriboPerbaiki = async () => { const r = U.perbaiki(S.ui.scribo.teks, { aturan: S.bank.aturanPelajaran }); S.ui.scribo.teks = r.teks; S.toast(`${r.jumlah} perbaikan diterapkan (tanda pisah panjang, spasi, aturan pelajaran).`); S.render(); };
  A.scriboEkspor = async () => { const p = { kartu: { bahasa: S.ui.scribo.bahasa }, registri: MAS.registri.kosong(), judul: 'SCRIBO' }; const doc = MAS.ekspor.generik(p, S.bank, S.ui.scribo.nama ? S.ui.scribo.nama.replace(/\.docx$/i, '') : 'Naskah', S.ui.scribo.teks, { format: { kertas: 'A4', font: 'Times New Roman', ukuran: 12, spasi: 2, margin: [2.54, 2.54, 2.54, 2.54] } }); MAS.ekspor.unduh(await MAS.ekspor.blob(doc), U.namaBerkas((S.ui.scribo.nama || 'naskah').replace(/\.docx$/i, '')) + ' SCRIBO.docx'); };
  A.scriboPelajaran = async () => {
    const [f] = await S.pilihBerkas('.docx'); if (!f) return; const d = await U.bacaDocx(await S.bacaBerkas(f));
    const pas = d.terlacak.pasangan.filter((x) => x.dari.trim() && x.dari.length < 60);
    if (!pas.length) { S.toast('Tidak ada pasangan hapus-sisip pada tracked changes.', true); return; }
    const teks = pas.slice(0, 60).map((x, i) => `${i + 1}. "${x.dari}" → "${x.ke}"`).join('\n');
    const pilih = await S.isian(`Ditemukan ${pas.length} koreksi editor. Masukkan nomor yang ingin dijadikan aturan (pisahkan koma), atau "semua":\n\n${teks}`, 'semua'); if (!pilih) return;
    const idx = pilih.trim() === 'semua' ? pas.map((_, i) => i) : pilih.split(',').map((x) => Number(x.trim()) - 1);
    idx.forEach((i) => { const x = pas[i]; if (x && !S.bank.aturanPelajaran.some((r) => r.dari === x.dari)) S.bank.aturanPelajaran.push({ dari: x.dari, ke: x.ke, sumber: f.name }); });
    await St.simpanBank(S.bank, 'aturanPelajaran'); S.toast('Aturan pelajaran disimpan.'); S.render();
  };

  // ------------------------------------------------------------------
  // CADANGAN & PANDUAN
  // ------------------------------------------------------------------
  S.view.cadangan = async () => {
    const c = await St.perluCadangan();
    return `<h1>Cadangan</h1><div class="kartu"><p>${root.MAS_ARTEFAK ? 'Isi kerja tersimpan di penyimpanan pribadi akun Claude Bapak dan di browser ini. Cadangan tetap perlu sebagai pegangan sendiri.' : 'Semua isi kerja tersimpan di browser ini.'} Cadangkan secara rutin dan simpan file .json di Google Drive atau flashdisk. Untuk pindah perangkat: buka dashboard di perangkat lain, lalu Pulihkan.</p>
      <p class="kecil">Terakhir: ${c.terakhir ? new Date(c.terakhir).toLocaleString('id-ID') : 'belum pernah'} • ${c.perubahan} perubahan sejak itu.</p>
      <div class="baris"><button class="utama" data-a="cadangkan" data-x="1">Cadangkan (dengan gambar)</button><button data-a="cadangkan" data-x="0">Cadangkan ringan (tanpa gambar)</button><button data-a="pulihkan">Pulihkan dari file…</button></div>
      <p class="kecil">Pemulihan menggabungkan data: proyek yang di perangkat ini lebih baru tidak ditimpa, dan Bapak akan diberi tahu.</p></div>`;
  };
  A.cadangkan = async (el) => { const d = await St.buatCadangan(el.dataset.x === '1'); S.unduhTeks(JSON.stringify(d), `MRK Academic Studio cadangan ${U.tanggal()}${el.dataset.x === '1' ? '' : ' ringan'}.json`, 'application/json'); S.toast('Cadangan diunduh.'); S.render(); };
  A.pulihkan = async () => { const [f] = await S.pilihBerkas('.json'); if (!f) return; const d = JSON.parse(await S.bacaBerkas(f, 'teks')); const h = await St.pulihkan(d); S.bank = await St.muatBank(); S.proyek = await St.semuaProyek(); await S.labeli(true); S.toast(`${h.proyek} proyek dipulihkan.`); if (h.peringatan.length) await S.info(h.peringatan.join('\n')); S.render(); };

  S.view.panduan = async () => `<h1>Panduan</h1>
    <div class="kartu"><h3>Alur kerja</h3><ol><li><b>Ide</b>: isi tema dan batasan (boleh kosong). Claude menyusun lima konsep lengkap dengan pertanyaan risetnya, menguji pilihan Bapak, lalu memperkuatnya. Bapak memilih dan menyetujui.</li><li><b>Kontrak</b>: kunci celah, hipotesis, arti variabel, dan istilah. Kontrak ikut di setiap permintaan, jadi isi antarbagian tetap sejalan.</li><li><b>Referensi</b>: Claude menyiapkan kueri; Bapak menjalankannya di Scite dan mengimpor hasilnya.</li><li><b>Olah data</b>: satu langkah setiap kali, keluaran dikirim balik untuk diperiksa.</li><li><b>Telaah</b> (SLR dan bibliometrik): salin kueri ke Scopus, unggah hasilnya, lalu biarkan Claude menilai dua kali; Bapak memutuskan yang berbeda dan mengunggah PDF sekaligus. Diagram PRISMA dan tabelnya dibuat dari hitungan nyata. <b>Jurnal</b>: cari jurnal tujuan yang cocok beserta biayanya; hasilnya tersimpan di Bank Jurnal. <b>Data Kualitatif</b>: Claude mencarikan dokumen, Bapak mengunggah, setiap kutipan dicocokkan dengan sumbernya.</li><li><b>Naskah</b>: isi Arahan Bapak, tulis, periksa, lalu "Setujui dan lanjut".</li><li><b>Penilaian</b>: penilai terpisah memberi status layak atau belum layak.</li><li><b>Ekspor</b>: naskah Word dan turunannya.</li><li><b>Revisi</b>: bekukan versi yang dikirim, tempel komentar reviewer, setujui strateginya, lalu unduh surat tanggapan dan naskahnya. <b>Ubah tujuan</b> (konferensi atau jurnal) ada di Kartu.</li></ol>${root.MAS_ARTEFAK ? '<p class="kecil">Di versi ini Claude dipanggil langsung dari tombol. Instruksi ARIA v6 ikut dikirim otomatis, jadi tidak perlu membuka Project. Pemakaiannya dihitung ke batas akun Claude Bapak.</p>' : '<p class="kecil">Versi ini memakai cara salin-tempel. Versi yang tersambung langsung tersedia sebagai artefak di akun Claude Bapak.</p>'}</div>
    <div class="kartu manual"><h3>1. Pasang "Mode Dashboard" di setiap Project Claude</h3><p>Tambahkan teks berikut ke instruksi Project <b>NEW_Scopus Research</b>, <b>Academic Book System</b>, dan <b>RISET HIBAH PRO</b>. Tanpa ini, Claude bisa tetap membuat berkas .docx sendiri. <b>Diperbarui di v2.0</b> (aturan 9 baru: patuhi Kontrak Naskah). Untuk Project Scopus, pakai berkas instruksi ARIA v6 lengkap, yang sudah memuat blok ini. Bila Project sudah memuat versi lama, ganti seluruh bloknya.</p><div class="prompt">${esc(MAS.prompt.MODE_DASHBOARD)}</div><button style="margin-top:6px" data-a="salinMode">Salin teks Mode Dashboard</button></div>
    <div class="kartu manual"><h3>2. Alur bolak-balik dengan Claude</h3><ol><li><b>Kartu Proyek</b>: isi bidang, metode, data, target.</li><li><b>Ideasi</b>: salin prompt → tempel di Project → tempel jawaban kembali → pilih kandidat → kunci ringkasan.</li><li><b>Referensi</b>: jalankan Scite seperti biasa, lalu impor hasilnya. Atau pilih dari saran Pustaka Global.</li><li><b>Registri</b>: tempel/unggah output EViews, SmartPLS, Stata. Dashboard memeriksa ambang uji dan menyiapkan tabel.</li><li><b>Outline</b> lalu <b>Naskah</b> per bagian: salin prompt → tempel jawaban. Bila terpotong, dashboard menyiapkan prompt lanjutan dan menyambung otomatis.</li><li><b>Periksa</b>: semua temuan hanya peringatan. "Catat dan lanjut" untuk melewati.</li><li><b>Output</b>: sampul, ekspor .docx/.xlsx/PNG, policy brief, ringkasan, turunan, HKI.</li></ol><p class="kecil">Mode cepat: bagian yang dikerjakan langsung di Claude atau Word cukup ditempel ke kotak draf.</p></div>
    ${root.MAS_ARTEFAK ? '' : `<div class="kartu"><h3>3. Kata sandi</h3><p>Sama dengan Novela Studio. Untuk mengganti: buka <a href="alat/ganti-sandi.html">alat/ganti-sandi.html</a>, lalu ganti baris GARAM dan HASH di <code>js/kunci.js</code>. Gerbang ini hanya menghalangi pengunjung iseng; kode tetap publik, isi kerja tetap di browser Bapak.</p><button data-a="keluar">Keluar (lupakan sandi di perangkat ini)</button></div>`}
    <div class="kartu"><h3>4. Catatan ekspor</h3><ul><li>Daftar isi, daftar tabel, dan daftar gambar adalah field Word: saat dibuka, pilih "Ya" untuk memperbarui field (atau klik kanan → Update Field).</li><li>Untuk dokumen resmi, simpan PDF dari Word, bukan dari browser.</li><li>Gambar yang belum diunggah muncul sebagai kotak placeholder bertanda ID.</li><li>Buku dengan lebih dari satu bab: tabel dan gambar dinomori per bab (Tabel 1.1, Tabel 2.1), sama dengan templat buku akademik LARAYA. Book chapter (satu bab), artikel, dan laporan mengikuti pola templatnya.</li><li>Rujukan [[T1]] atau [[GBR-1]] di kalimat diganti nomor resmi (misalnya Tabel 2.1) saat ekspor. Rujukan yang tidak cocok tampil sebagai [[T9: tidak ditemukan]] dan muncul di pemeriksaan.</li></ul></div>`;
  A.salinMode = () => S.salin(MAS.prompt.MODE_DASHBOARD);
  A.keluar = () => root.MAS_GERBANG_KELUAR && root.MAS_GERBANG_KELUAR();

  // ------------------------------------------------------------------
  // MULAI
  // ------------------------------------------------------------------
  S.mulai = async () => {
    await root.MAS_GERBANG; await St.buka();
    S.bank = await St.muatBank(); S.proyek = await St.semuaProyek();
    const amb = await St.ambil('setelan', 'ambang', null); if (amb) Object.entries(amb).forEach(([k, v]) => { if (D.AMBANG[k]) Object.assign(D.AMBANG[k], { batas: v.batas, arah: v.arah, catatan: v.catatan }); });
    if (!root.MAS_ARTEFAK && S.betulkanNama) await S.betulkanNama(); S.render(); if (root.MAS_SAMBUNG) await root.MAS_SAMBUNG.mulai();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', S.mulai); else setTimeout(S.mulai, 0);
})(window);
