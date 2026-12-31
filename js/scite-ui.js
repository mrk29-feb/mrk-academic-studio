/* ==========================================================================
   MRK ACADEMIC STUDIO: PENCARIAN SCITE LANGSUNG (hanya versi Claude)
   Memakai konektor Scite milik Bapak. Hanya membaca: search_literature,
   bibliography, dan manage_subscription tanpa isian (melihat sisa kuota).
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const S = root.MAS_UI; const A = S.aksi; const U = MAS.U; const esc = U.esc; const T = MAS.scite; const C = root.MAS_SAMBUNG; let mcp = null; let kerja = null;
  S.scite = false;
  const PESAN = { needs_reauth: 'Sambungan Scite perlu diperbarui. Buka pengaturan konektor di claude.ai, lalu hubungkan ulang Scite.', server_not_connected: 'Scite belum terhubung atau sedang tidak terjangkau. Periksa konektornya di pengaturan claude.ai.', selection_required: 'Ada lebih dari satu konektor Scite. Pilih salah satu di claude.ai.', approval_required: 'Izin memakai Scite belum diberikan. Tekan tombolnya lagi lalu pilih izinkan.', not_in_manifest: 'Scite tidak diizinkan untuk dashboard ini.', not_granted: 'Scite tidak diizinkan untuk dashboard ini.', blocked_by_policy: 'Scite tidak tersedia untuk dashboard ini.', rate_limited: 'Terlalu banyak permintaan sekaligus. Tunggu sebentar lalu lanjutkan.', server_unavailable: 'Scite sedang tidak menjawab. Coba lagi sebentar lagi.', cancelled: 'Dihentikan.' };
  const HENTI = new Set(['needs_reauth', 'server_not_connected', 'selection_required', 'approval_required', 'not_in_manifest', 'not_granted', 'blocked_by_policy', 'cancelled', 'server_not_found', 'capability_disabled']);
  const pesan = (e) => PESAN[e && e.code] || 'Scite: ' + String((e && e.message) || e).slice(0, 200);
  const tunggu = (ms) => new Promise((k) => setTimeout(k, ms));
  const isi = (r) => { let x = r && (r.payload !== undefined ? r.payload : r.structuredContent); if (x === undefined && r && r.content) x = (r.content.find((c) => c.type === 'text') || {}).text; if (typeof x === 'string') { try { x = JSON.parse(x); } catch (e) { /* teks biasa */ } } return x; };
  const panggil = async (alat, input, sinyal) => {
    const jalan = () => mcp.callTool('Scite', alat, input, alat === 'manage_subscription' ? { cache: false } : { signal: sinyal });
    try { return isi(await jalan()); } catch (e) { if (!e || !e.retryable || (sinyal && sinyal.aborted)) throw e; await tunggu(Math.min(e.retryAfterMs || 1500, 60000) + Math.random() * 500); return isi(await jalan()); }
  };
  const cari = async (q, lewati, sinyal) => {
    const input = (n) => Object.assign({ term: q, limit: n, fields: T.KOLOM }, lewati.length ? { exclude_dois: lewati.slice(0, 1000) } : {});
    try { return await panggil('search_literature', input(15), sinyal); } catch (e) { if (e && e.code === 'response_too_large') return panggil('search_literature', input(6), sinyal); throw e; }
  };
  const kuota = async () => { if (C.tanpaKuota) return; try { const k = await panggil('manage_subscription', {}); if (k && k.limit != null) S.ui.sciteKuota = { sisa: k.remaining, batas: k.limit, tgl: String(k.resets_at || '').slice(0, 10) }; } catch (e) { C.tanpaKuota = true; } };
  const segarkan = (pid) => { if (S.rute[0] === 'proyek' && S.rute[1] === pid && S.rute[2] === 'referensi') S.render(); };
  const maju = () => { const el = document.getElementById('scite-maju'); if (el && kerja) el.textContent = `Mencari ${kerja.selesai} dari ${kerja.total} pertanyaan${kerja.kini.size ? ` (${[...kerja.kini].join(', ')})` : ''}. ${kerja.temu} artikel ditemukan.`; };

  // tugas: [{kode, q, umum, item}]
  const jalankan = async (p, tugas) => {
    if (kerja) { S.toast('Pencarian Scite masih berjalan.', true); return; } if (!tugas.length) { S.toast('Tidak ada pertanyaan yang perlu dicari.'); return; }
    kerja = { pid: p.id, total: tugas.length, selesai: 0, temu: 0, kini: new Set(), henti: new AbortController() }; const w = kerja; const h = p.sciteTemu = p.sciteTemu || { daftar: [], catatan: {} }; let galat = null; const nihil = []; segarkan(p.id); maju();
    const satu = async (t) => {
      w.kini.add(t.kode); maju();
      try {
        const lewati = p.pustaka.filter((x) => x.startsWith('doi:')).map((x) => x.slice(4)); let k = T.kandidat(await cari(t.q, lewati, w.henti.signal), t.kode); const cukup = () => k.filter((x) => { x.indeks = x.indeks || T.indeks(x, S.bank); return T.lolos(p, x, S.bank); }).length; let umum = false;
        if (cukup() < 3 && t.umum && t.umum !== t.q) { umum = true; const k2 = T.kandidat(await cari(t.umum, lewati, w.henti.signal), t.kode); const ada = new Set(k.map((x) => x.doi)); k = k.concat(k2.filter((x) => !ada.has(x.doi))); }
        const n = T.gabung(p, h.daftar, k, S.bank); T.centang(p, h.daftar, t.kode, S.bank); w.temu += n; h.catatan[t.kode] = { q: umum ? t.umum : t.q, umum, n: k.length }; if (t.item) { t.item.dicari = true; } if (!k.length) nihil.push(t.kode); w.selesai++;
      } catch (e) { if (!galat || HENTI.has(e && e.code)) galat = e; if (HENTI.has(e && e.code) || (e && e.code === 'tool_error' && /limit|quota|allowance|usage/i.test(e.message || ''))) w.stop = true; }
      w.kini.delete(t.kode); maju();
    };
    const antre = tugas.slice(); await satu(antre.shift()); // yang pertama sendirian, karena izin ditanyakan di sini
    const pekerja = async () => { while (antre.length && !w.stop && !w.henti.signal.aborted) await satu(antre.shift()); }; await Promise.all([pekerja(), pekerja(), pekerja()]);
    kerja = null; if (!h.daftar.length) delete p.sciteTemu; S.simpanP(p); if (w.selesai) await kuota(); segarkan(p.id);
    if (w.henti.signal.aborted) S.toast('Pencarian dihentikan. Hasil yang sudah masuk tetap tersimpan.'); else if (galat) S.toast(`${pesan(galat).replace(/([^.!?])$/, '$1.')}${w.selesai ? ` ${w.selesai} dari ${w.total} pertanyaan sudah selesai; tekan tombolnya lagi untuk melanjutkan.` : ''}`, true); else S.toast(`${w.temu} artikel ditemukan dari ${w.total} pertanyaan. Periksa centangnya, lalu masukkan ke proyek.${nihil.length ? ` Tanpa hasil: ${nihil.join(', ')}.` : ''}`);
  };
  const tugasDari = (x) => ({ kode: x.kode, q: MAS.rujukan.tanya(x), umum: MAS.rujukan.umum(x), item: x });
  A.cariScite = async () => { const p = S.p(); await jalankan(p, T.antrean(p).slice(0, T.BATAS).map(tugasDari)); };
  A.cariSciteSatu = async (el) => { const p = S.p(); await jalankan(p, [tugasDari(p.rencanaRef[Number(el.dataset.i)])]); };
  // Tambahan untuk satu bagian: versi umum dari dua pertanyaan, bergiliran; artikel yang sudah ada dilewati
  A.cariSciteUnit = async (el) => { const p = S.p(); const u = p.unit.find((x) => x.id === el.dataset.u); const it = MAS.rujukan.itemUnit(p, u); if (!it.length) { S.toast('Susun rencana referensi dulu untuk bagian ini.', true); return; } const belum = it.filter((x) => !x.dicari && x.status !== 'diimpor'); if (belum.length) { await jalankan(p, belum.slice(0, 3).map(tugasDari)); return; } const g = S.ui.giliran = S.ui.giliran || {}; const ke = g[u.id] || 0; g[u.id] = ke + 2; const a = [it[ke % it.length]]; if (it.length > 1) a.push(it[(ke + 1) % it.length]); await jalankan(p, a.map((x) => ({ kode: x.kode, q: MAS.rujukan.umum(x), umum: '', item: x }))); };
  A.hentiScite = () => { if (kerja) kerja.henti.abort(); };
  A.pilihScite = async (el) => { const p = S.p(); const k = p.sciteTemu.daftar.find((x) => x.doi === el.dataset.x); if (k) k.pilih = el.checked; S.simpanP(p); const n = p.sciteTemu.daftar.filter((x) => x.pilih).length; document.querySelectorAll('.scite-setuju').forEach((b) => { b.textContent = `Masukkan ${n} artikel ke proyek`; b.disabled = !n; }); };
  A.semuaScite = async (el) => { S.ui.sciteSemua = el.checked; S.render(); };
  A.buangScite = async () => { const p = S.p(); if (!await S.yakin('Buang hasil pencarian yang belum dimasukkan? Mencarinya lagi memakai kuota Scite.')) return; (p.rencanaRef || []).forEach((x) => { if (x.status !== 'diimpor') delete x.dicari; }); delete p.sciteTemu; S.simpanP(p); S.render(); };
  A.setujuiScite = async (el) => {
    const p = S.p(); const h = p.sciteTemu; const pilih = h.daftar.filter((x) => x.pilih); if (!pilih.length) return; el.disabled = true; let apa = '';
    try { for (let i = 0; i < pilih.length; i += 100) { const r = await panggil('bibliography', { dois: pilih.slice(i, i + 100).map((x) => x.doi), format: 'apa' }); apa += ((r && r.content) || '') + '\n'; } } catch (e) { S.toast('Daftar pustaka belum bisa diambil. ' + pesan(e) + ' Centangan Bapak tetap tersimpan.', true); S.render(); return; }
    const { rekaman, gagal } = T.rekaman(pilih, apa); if (!rekaman.length) { S.toast('Scite tidak mengembalikan daftar pustaka yang bisa dibaca. Centangan Bapak tetap tersimpan.', true); S.render(); return; }
    if (gagal.length) { h.daftar = gagal; gagal.forEach((x) => { x.pilih = false; x.tanpaApa = true; }); } else delete p.sciteTemu;
    await S.masukkanRekaman({ rekaman, judulKode: {}, statistik: { unik: rekaman.length } }, '', p.id); await kuota(); if (gagal.length) S.toast(`${gagal.length} karya tidak dimasukkan karena daftar penulisnya tidak lengkap di Scite.`, true); S.render();
  };

  // Referensi yang kurang saat menulis: paling banyak dua artikel per kueri, hanya yang lolos saringan
  C.sciteTambah = async (p, kurang) => {
    if (!mcp || kerja || !kurang.length) return 0; const punya = new Set(p.pustaka); const pil = []; for (const x of kurang.slice(0, 4)) { const k = T.kandidat(await cari(x.q, p.pustaka.filter((z) => z.startsWith('doi:')).map((z) => z.slice(4))), x.kode).filter((z) => { z.indeks = T.indeks(z, S.bank); return !punya.has('doi:' + z.doi) && !z.ragu && T.lolos(p, z, S.bank); }).slice(0, 2); k.forEach((z) => { punya.add('doi:' + z.doi); pil.push(z); }); } if (!pil.length) return 0;
    const r = await panggil('bibliography', { dois: pil.map((x) => x.doi), format: 'apa' }); const { rekaman } = T.rekaman(pil, (r && r.content) || ''); if (rekaman.length) await S.masukkanRekaman({ rekaman, judulKode: {}, statistik: { unik: rekaman.length } }, '', p.id); await kuota(); return rekaman.length;
  };

  // Peta tema sebelum menyusun konsep: dua kueri singkat, sekali per tema (disimpan di proyek)
  C.sciteTema = async (p) => {
    const k = p.kartu; const tema = [(k.topik || '').trim() || (k.bidang || []).join(', '), (k.gagasan || '').trim()].filter(Boolean).join('. '); if (!tema || p.ideasi.sciteTema === tema) return;
    S.toast('Memeriksa literatur di Scite lebih dulu…');
    try {
      const r = await C.kirim(`Ubah tema riset ini menjadi DUA kueri pencarian literatur berbahasa Inggris, masing-masing 3 sampai 7 kata, tanpa tanda kutip dan tanpa operator. Kueri pertama tentang inti temanya, kueri kedua tentang mekanisme atau teori yang paling sering dipakai. Jawab hanya dua baris.\n\nTema: ${tema.slice(0, 1500)}`, { pilihan: C.pilihan(false), onTeks: () => {} });
      const q = r.teks.split('\n').map((x) => x.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').replace(/["“”*]/g, '').trim()).filter((x) => x && U.kata(x) <= 12).slice(0, 2); const ada = new Set(); const b = [];
      for (const x of q) T.kandidat(await cari(x, []), 'T').filter((z) => !z.tarik && !ada.has(z.doi)).slice(0, 12).forEach((z) => { ada.add(z.doi); b.push(`- ${z.penulis[0] || ''}${z.penulis.length > 1 ? ' dkk.' : ''} (${z.tahun}). ${z.judul}. ${z.jurnal}. https://doi.org/${z.doi} | didukung ${z.dukung}, dibantah ${z.bantah}, disebut ${z.sebut}${z.temuan ? ' | ' + z.temuan.slice(0, 320) : ''}`); });
      if (b.length) { p.ideasi.scite = `Kueri: ${q.join(' ; ')}\n${b.join('\n')}`; p.ideasi.sciteTema = tema; S.simpanP(p); }
      await kuota();
    } catch (e) { S.toast('Scite dilewati, konsep tetap disusun dengan pencarian web. ' + pesan(e), true); }
  };

  const barisQ = (s) => { const L = { scopus: ['hijau', 'Scopus'], bukan: ['merah', 'Bukan Scopus'], buku: ['', 'Buku / resmi'], belum: ['kuning', 'Belum pasti'] }[s.s]; return L ? `<span class="lencana ${L[0]}">${L[1]}${s.q ? ' ' + s.q : ''}</span>` : '<span class="lencana abu">belum diperiksa</span>'; };
  // Tombol dan panel di tab Referensi
  S.panelScite = (p) => {
    if (!S.scite) return ''; const art = MAS.rujukan.artikel(p); const antre = T.antrean(p); const n = Math.min(antre.length, T.BATAS); const jalan = kerja && kerja.pid === p.id; const h = p.sciteTemu; const kt = S.ui.sciteKuota; if (!jalan && !n && !h) return '';
    const hrf = [...new Set(antre.slice(0, n).map((x) => (art ? x.kode[0] : x.kode.split('.')[0])))]; const sebut = hrf.length > 1 ? hrf.slice(0, -1).join(', ') + ' dan ' + hrf[hrf.length - 1] : hrf[0];
    const atas = jalan ? `<div class="baris"><span id="scite-maju" aria-live="polite">Menghubungi Scite…</span><button class="kecil" data-a="hentiScite">Hentikan</button></div>` : n ? `<div class="baris"><button class="utama" data-a="cariScite">Cari ${sebut} di Scite (${n} pertanyaan)</button><span class="kecil">Memakai ${n} sampai ${n * 2} panggilan kuota Scite${kt ? `, sisa ${kt.sisa} dari ${kt.batas}` : ''}. Panggilan kedua hanya bila hasilnya kurang dari tiga.${antre.length > n ? ` ${antre.length - n} pertanyaan berikutnya menyusul.` : ''}</span></div>` : kt ? `<p class="kecil">Sisa kuota Scite ${kt.sisa} dari ${kt.batas}, diatur ulang ${esc(kt.tgl)}.</p>` : '';
    let daftar = '';
    if (h && !jalan) {
      const sar = MAS.indeks.menyaring(p, S.bank); const lihat = (x) => S.ui.sciteSemua || x.pilih || T.lolos(p, x, S.bank); const d = h.daftar.filter(lihat); const sem = h.daftar.length - d.length; const pil = h.daftar.filter((x) => x.pilih).length; const kode = [...new Set(h.daftar.map((x) => x.kode[0]))].sort((a, b) => { const ur = (p.rencanaRef || []).map((x) => x.kode); return ur.indexOf(a) - ur.indexOf(b); });
      const tombol = (id) => `<button class="utama scite-setuju" id="${id}" data-a="setujuiScite" ${pil ? '' : 'disabled'}>Masukkan ${pil} artikel ke proyek</button>`;
      const tabel = (a) => `<div style="overflow:auto"><table class="data"><tr><th></th><th>Artikel</th><th>Indeks</th><th>Sitasi</th></tr>${a.map((x) => `<tr class="${T.lolos(p, x, S.bank) ? '' : 'tersaring'}"><td><input type="checkbox" data-ganti="pilihScite" data-x="${esc(x.doi)}" ${x.pilih ? 'checked' : ''} aria-label="Pilih: ${esc(x.judul)}"></td><td><a href="https://doi.org/${esc(encodeURI(x.doi))}" target="_blank" rel="noopener">${esc(x.judul)}</a><div class="kecil">${esc(x.penulis.slice(0, 2).join(', '))}${x.penulis.length > 2 ? ' dkk.' : ''} (${esc(x.tahun)}) • ${esc(T.besar(x.jurnal))}${x.kode.length > 1 ? ` • juga ${esc(x.kode.slice(1).join(', '))}` : ''}</div>${x.temuan ? `<details class="kecil"><summary>Temuan</summary>${esc(x.temuan)}</details>` : ''}</td><td>${barisQ(x.indeks)}${x.tarik ? '<br><span class="lencana merah">ditarik jurnal</span>' : x.ragu ? '<br><span class="lencana kuning">ada catatan editor</span>' : ''}${x.tanpaApa ? '<br><span class="lencana kuning">penulis tidak lengkap</span>' : ''}</td><td class="kecil" style="white-space:nowrap">${x.dukung} mendukung<br>${x.bantah} membantah</td></tr>`).join('')}</table></div>`;
      daftar = `<p class="kecil">Yang tercentang sudah lolos dan cukup untuk kuota tiap pertanyaan, dengan sedikit cadangan. Baca judulnya, buang yang tidak relevan.${sar ? '' : ' Saringan Scopus belum aktif untuk proyek ini.'}</p>${h.daftar.some((x) => !T.lolos(p, x, S.bank)) ? `<label class="baris kecil" style="font-weight:400"><input type="checkbox" data-ganti="semuaScite" ${S.ui.sciteSemua ? 'checked' : ''}> Tampilkan juga yang tersaring${sem ? ` (${sem})` : ''}</label>` : ''}
      <div class="baris" style="margin:8px 0">${tombol('scite-setuju')}</div>${kode.map((z) => { const a = d.filter((x) => x.kode[0] === z); const c = h.catatan[z] || {}; return `<h4 style="margin:14px 0 4px">${esc(z)} <span class="kecil" style="font-weight:400">${esc(c.q || '')}</span>${c.umum ? ' <span class="lencana kuning">versi umum</span>' : ''}</h4>${a.length ? `${a.some((x) => x.pilih) ? tabel(a.filter((x) => x.pilih)) : ''}${a.some((x) => !x.pilih) ? `<details><summary class="kecil">${a.filter((x) => !x.pilih).length} cadangan</summary>${tabel(a.filter((x) => !x.pilih))}</details>` : ''}` : '<p class="kecil">Tidak ada yang lolos untuk pertanyaan ini.</p>'}`; }).join('')}
      <div class="baris" style="margin-top:12px">${tombol('scite-setuju2')}<button data-a="buangScite">Buang hasil</button></div>`;
    }
    return `<div class="kartu"><h3>Pencarian Scite</h3>${atas}${daftar}</div>`;
  };
  const mulai = C.mulai; C.mulai = async () => { await mulai(); if (!C.ada || !root.claude || !root.claude.use) return; root.claude.use('mcp').then((m) => { if (!m) return; mcp = m; S.scite = true; document.body.classList.add('scite'); S.render(); }).catch(() => {}); };
})(window);
