/* ==========================================================================
   MRK ACADEMIC STUDIO: SAMBUNGAN KE CLAUDE (hanya aktif di versi Claude)
   Mengirim prompt + instruksi ARIA langsung, menyimpan data di akun Claude,
   mengunduh berkas. Di GitHub modul ini diam dan alur salin-tempel tetap dipakai.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const U = MAS.U; const S = root.MAS_UI; const A = S.aksi; const St = root.MASStore; const esc = U.esc;
  const C = root.MAS_SAMBUNG = { ada: !!root.MAS_ARTEFAK, setelan: { model: 'claude-opus-5-6', effort: 'high' }, manual: false };
  S.tersambung = false;
  const pakai = (n) => (root.claude && typeof root.claude.use === 'function' ? root.claude.use(n).catch(() => null) : Promise.resolve(null));

  // ---------------------------------------------------------------- unduhan
  C.unduh = async (blob, nama) => {
    const d = await pakai('downloads'); if (!d) { S.toast('Unduhan tidak tersedia di tampilan ini. Buka dashboard dari claude.ai di browser.', true); return false; }
    try { await d.save({ filename: nama, data: blob }); return true; } catch (e) { S.toast(e && e.code === 'declined' ? 'Unduhan dibatalkan.' : 'Unduhan gagal: ' + ((e && e.message) || e), true); return false; }
  };

  // ---------------------------------------------------------------- memanggil Claude
  const PESAN = { not_granted: 'Izin memakai Claude belum diberikan. Tekan tombolnya lagi lalu pilih izinkan.', sampling_disabled: 'Pemanggilan Claude dimatikan untuk akun ini.', rate_limited: 'Batas pemakaian Claude sedang tercapai. Coba lagi nanti.', refused: 'Claude menolak permintaan ini.', cancelled: 'Dihentikan.', prompt_too_large: 'Bahan yang dikirim terlalu besar. Kurangi isi atau nilai per bab.', upstream_error: 'Claude sedang bermasalah. Coba lagi sebentar lagi.' };
  C.pesan = (e) => PESAN[e && e.code] || ('Gagal: ' + ((e && e.message) || e));
  // Model dan effort dipilih Bapak; tugas ringan (OCR, nota, harga, poster, sinopsis) tetap memakai model harian
  C.MODEL = [['claude-opus-5-6', 'Opus 5.6'], ['claude-sonnet-5-6', 'Sonnet 5.6'], ['claude-haiku-5-5', 'Haiku 5.5'], ['claude-fable-5-2', 'Fable 5.2'], ['', 'Biarkan Claude memilih']];
  C.EFFORT = [['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['', 'Bawaan']];
  const nama = (daftar, k) => (daftar.find((x) => x[0] === k) || ['', k])[1];
  C.pilihan = (berat) => { if (!berat) return { modelTier: 'default' }; const { model, effort } = C.setelan; const o = { modelTier: /sonnet|haiku/.test(model) ? 'default' : 'complex' }; if (model) o.model = model; if (effort) o.effort = effort; return o; };
  C.sebutan = (o) => (o.model ? nama(C.MODEL, o.model) : o.modelTier === 'complex' ? 'Model pilihan Claude' : 'Model harian') + (o.effort ? ', effort ' + nama(C.EFFORT, o.effort) : '');
  // Yang benar-benar menjawab: modelApplied hanya ada bila model yang diminta dipakai
  C.dijawab = (o, r) => (!o.model || r.modelApplied === o.model ? { teks: C.sebutan(o), ganti: false } : { teks: 'Model pengganti dari Claude (bukan ' + nama(C.MODEL, o.model) + ')', ganti: true });
  // Jawaban panjang disambung otomatis sampai penanda ===SELESAI=== muncul (maksimal 3 sambungan)
  C.kirim = async (teks, o) => {
    const sample = await pakai('sample'); if (!sample) throw new Error('Claude tidak tersedia di tampilan ini. Pakai tombol salin prompt.');
    if (new Blob([teks]).size > 250000) throw Object.assign(new Error('terlalu besar'), { code: 'prompt_too_large' });
    const pil = o.pilihan || C.pilihan(o.berat); let hasil = ''; let sumber = []; let jawab = null; const pesan = [{ role: 'user', content: teks }];
    for (let k = 0; k < 4; k++) {
      const awal = hasil; const opsi = Object.assign({}, pil, { cache: false, signal: o.sinyal, onText: ({ text }) => o.onTeks(k ? U.sambung(awal, text) : text) });
      if (o.gambar && o.gambar.length && !k) opsi.images = o.gambar; if (o.web && !k) opsi.webSearch = true;
      let r; try { r = await sample(k ? pesan : teks, opsi); } catch (e) { if (e && e.text) hasil = k ? U.sambung(awal, e.text) : e.text; throw Object.assign(new Error((e && e.message) || String(e)), { code: e && e.code, sebagian: hasil }); }
      hasil = k ? U.sambung(awal, r.text) : r.text; sumber = sumber.concat(r.sources || []); const j = C.dijawab(pil, r); if (!jawab || j.ganti) jawab = j;
      if (!o.penanda || hasil.includes(U.SELESAI) || (k && !String(r.text).trim())) break;
      if (o.gambar && o.gambar.length) break; // gambar tidak ikut di percakapan lanjutan
      pesan.length = 1; pesan.push({ role: 'assistant', content: hasil }, { role: 'user', content: `Jawabanmu terpotong. Lanjutkan tepat dari karakter terakhir, tanpa mengulang dan tanpa kalimat pembuka. Akhiri dengan ${U.SELESAI} bila sudah selesai.` });
      if (new Blob([JSON.stringify(pesan)]).size > 250000) break;
    }
    return { teks: hasil, sumber, jawab };
  };

  // ---------------------------------------------------------------- panel kerja (di luar #main agar tidak hilang saat render)
  let kerja = null;
  const panel = () => {
    let el = document.getElementById('kerja'); if (el) return el;
    el = document.createElement('section'); el.id = 'kerja'; el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<div class="baris kerja-atas"><b id="kerja-judul"></b><span id="kerja-status" class="kecil"></span><span id="kerja-model" class="lencana"></span><span style="flex:1"></span><button class="kecil" id="kerja-lipat">Kecilkan</button><button class="kecil" id="kerja-stop">Hentikan</button><button class="kecil" id="kerja-pakai" hidden>Pakai hasil sementara</button><button class="kecil" id="kerja-salin" hidden>Salin teks</button><button class="kecil" id="kerja-tutup" hidden>Tutup</button></div><pre id="kerja-teks"></pre><div id="kerja-sumber" class="kecil"></div>';
    document.body.appendChild(el);
    el.querySelector('#kerja-lipat').onclick = (e) => { el.classList.toggle('lipat'); e.target.textContent = el.classList.contains('lipat') ? 'Buka' : 'Kecilkan'; };
    el.querySelector('#kerja-stop').onclick = () => { if (kerja) kerja.henti.abort(); };
    el.querySelector('#kerja-tutup').onclick = () => el.remove();
    el.querySelector('#kerja-salin').onclick = () => S.salin(el.querySelector('#kerja-teks').textContent);
    return el;
  };
  const q = (id) => document.getElementById(id); const bersih = (t) => String(t).replace(U.MULAI, '').replace(U.SELESAI, '').trim();
  const selesai = (status, o) => { const el = q('kerja'); if (!el) return; q('kerja-status').textContent = status; el.classList.toggle('galat', !!o.galat); q('kerja-stop').hidden = true; q('kerja-tutup').hidden = false; q('kerja-salin').hidden = !q('kerja-teks').textContent; if (!o.galat) el.classList.add('lipat'); q('kerja-lipat').textContent = el.classList.contains('lipat') ? 'Buka' : 'Kecilkan'; };

  // tugas: { judul, teks, berat, penanda, web, gambar, terima(hasil) }
  C.jalankan = async (t) => {
    if (kerja) { S.toast('Claude masih mengerjakan "' + kerja.judul + '". Tunggu atau hentikan dulu.', true); return false; }
    const lama = q('kerja'); if (lama) lama.remove(); const el = panel(); const ini = kerja = { judul: t.judul, henti: new AbortController() };
    q('kerja-judul').textContent = t.judul; const pil = C.pilihan(t.berat); q('kerja-model').textContent = C.sebutan(pil); const mulai = Date.now(); let kata = 0;
    const detik = setInterval(() => { const s = q('kerja-status'); if (s) s.textContent = `${kata ? kata.toLocaleString('id-ID') + ' kata' : 'Claude sedang berpikir'} • ${Math.round((Date.now() - mulai) / 1000)} detik`; }, 1000);
    const pakaiHasil = async (teks, model) => { try { await t.terima(teks, model); return true; } catch (e) { console.error(e); S.toast('Hasil belum bisa diterapkan: ' + e.message, true); return false; } };
    try {
      const r = await C.kirim(t.teks, { pilihan: pil, penanda: t.penanda !== false, web: t.web, gambar: t.gambar, sinyal: ini.henti.signal, onTeks: (x) => { kata = U.kata(x); const pre = q('kerja-teks'); if (!pre) return; const bawah = pre.scrollHeight - pre.scrollTop - pre.clientHeight < 60; pre.textContent = bersih(x); if (bawah) pre.scrollTop = pre.scrollHeight; } });
      q('kerja-teks').textContent = bersih(r.teks); const sb = q('kerja-sumber');
      r.sumber.filter((x) => /^https?:\/\//.test(x.url)).slice(0, 12).forEach((x) => { const a = document.createElement('a'); a.href = x.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = x.title || x.url; sb.append(a, ' • '); });
      q('kerja-model').textContent = 'Dijawab: ' + r.jawab.teks; q('kerja-model').classList.toggle('kuning', r.jawab.ganti); if (r.jawab.ganti && C.sudahKabar !== C.setelan.model) { C.sudahKabar = C.setelan.model; S.toast('Model yang Bapak pilih tidak tersedia; Claude memakai model lain.', true); } const ok = await pakaiHasil(r.teks, r.jawab.teks); selesai(ok ? 'Selesai dan sudah dimasukkan' : 'Selesai, tetapi belum bisa diterapkan', { galat: !ok }); return ok;
    } catch (e) {
      const sebagian = e.sebagian || ''; const batal = ini.henti.signal.aborted; selesai(batal ? 'Dihentikan' : C.pesan(e), { galat: true });
      if (sebagian.trim() && q('kerja-pakai')) { const b = q('kerja-pakai'); b.hidden = false; b.onclick = async () => { if (await pakaiHasil(sebagian, C.sebutan(pil))) el.remove(); }; }
      if (!batal) S.toast(C.pesan(e), true); return false;
    } finally { clearInterval(detik); if (kerja === ini) kerja = null; }
  };
  // Aksi lama memakai S.p(); pastikan proyeknya tetap yang memulai tugas walau Bapak sudah pindah halaman
  C.untuk = async (pid, f) => { const p = S.proyek.find((x) => x.id === pid); if (!p) throw new Error('Proyek sudah tidak ada.'); S._pPaksa = pid; try { await f(p); } finally { S._pPaksa = null; } S.render(); };

  const BERAT = new Set(['ideasi', 'outline', 'kontrak', 'instrumen', 'skala', 'uji', 'analisis', 'penilaian', 'draf', 'perluas', 'lanjutan', 'perbaikan', 'realisasi', 'review', 'rencana', 'pb', 'ringkasan', 'perkuat', 'reviewer', 'presentasi', 'protokol', 'ekstraksi', 'dokumen', 'koding', 'penuh', 'petareview', 'revisibagian', 'balasan', 'pelajaran', 'jurnalpilih', 'jurnalcek', 'jurnalcocok', 'jurnalakhir', 'skema', 'kodebukti', 'pilihref', 'rapikan', 'pilah', 'periksakode', 'susunkode', 'cekdata', 'klaster', 'skemaunit', 'antarunit', 'alih', 'kamus']);
  const WEB = new Set(['harga', 'skala', 'ideasi', 'uji', 'perkuat', 'cekkonf', 'protokol', 'dokumen', 'legal', 'jurnalpilih', 'jurnalcek', 'jurnalakhir']);
  const NAMA = { alih: 'Mengalihbahasakan', kamus: 'Menerjemahkan judul dan isi tabel', klaster: 'Menamai klaster dari isi artikelnya', cekdata: 'Memeriksa kecukupan data', skemaunit: 'Menyusun tabel analisis menurut Kontrak', antarunit: 'Menautkan antarsumber', susunkode: 'Merapikan struktur kode', pilah: 'Memilah catatan penilai', periksakode: 'Membaca ulang kode bukti', skema: 'Menyusun skema pengodean', kodebukti: 'Mengodekan bukti', pilihref: 'Memilih referensi', rapikan: 'Merapikan', jurnalcocok: 'Menilai jurnal dari bank', jurnalpilih: 'Memilih jurnal', jurnalcek: 'Memeriksa situs jurnal', jurnalakhir: 'Cek akhir jurnal', saring2: 'Penilaian kedua', penuh: 'Membaca naskah', legal: 'Mencari versi legal', arah: 'Membaca arah temuan', petareview: 'Memecah komentar reviewer', revisibagian: 'Merevisi', balasan: 'Menyusun surat tanggapan', pelajaran: 'Mengambil pelajaran', perkuat: 'Memperkuat konsep', reviewer: 'Menilai naskah', cekkonf: 'Memeriksa konferensi', presentasi: 'Menyusun bahan presentasi', protokol: 'Menyusun protokol dan kueri', saring: 'Mengusulkan penyaringan', ekstraksi: 'Mengisi matriks', dokumen: 'Menyusun daftar data', koding: 'Mengodekan sumber', ideasi: 'Memetakan literatur dan menyusun konsep', outline: 'Menyusun outline', kontrak: 'Menyusun Kontrak Naskah', instrumen: 'Menyusun instrumen kuesioner', skala: 'Mencari sumber skala', uji: 'Menguji konsep', analisis: 'Mendampingi olah data', penilaian: 'Menilai naskah', draf: 'Menulis', perluas: 'Memperluas', lanjutan: 'Melanjutkan', perbaikan: 'Memperbaiki', realisasi: 'Mengubah ke realisasi', ringkasan: 'Menulis ringkasan eksekutif', pb: 'Menulis policy brief', poster: 'Menulis teks poster', sinopsis: 'Menulis sinopsis', harga: 'Mencari harga', nota: 'Membaca nota', rencana: 'Menyusun rencana referensi', review: 'Menilai artikel' };
  A.kerjakan = async (el) => {
    const d = Object.assign({}, el.dataset); const p = d.pid ? S.proyek.find((x) => x.id === d.pid) : S.p(); if (!p) return false; const j = d.asal === 'salinRencana' ? 'rencana' : d.asal === 'salinReview' ? 'review' : d.x; const u = d.u ? p.unit.find((x) => x.id === d.u) : null;
    let gambar = []; if (j === 'nota') { const fs = await S.pilihBerkas('image/*', true); if (!fs.length) return; gambar = await C.gambarKirim(fs.slice(0, 8)); }
    if (j === 'analisis') { gambar = (S.ui.gambarAnalisis || {})[p.id] || []; if (!((S.ui.analisis || {})[p.id] || '').trim() && (((p.analisis || {}).riwayat) || []).length && !gambar.length) { S.toast('Tulis pertanyaan atau tempel keluaran dulu.', true); return; } }
    if (j === 'ideasi' && p.jenis !== 'buku' && S.scite && C.sciteTema && !kerja) await C.sciteTema(p);
    let isi; try { isi = S.teksPrompt(p, Object.assign({}, d, { x: j })); } catch (e) { S.toast(e.message, true); return false; } const pid = p.id; const tanya = j === 'analisis' ? ((S.ui.analisis || {})[pid] || '') : '';
    return C.jalankan({ judul: (NAMA[j] || 'Mengerjakan') + (d.sebut ? ': ' + d.sebut : u ? ': ' + u.judul : ''), teks: MAS.prompt.instruksi(p, j, u) + isi, berat: BERAT.has(j), web: WEB.has(j), gambar, terima: (h, model) => C.untuk(pid, async (p2) => {
      const klik = (nama, dt) => A[nama]({ dataset: dt || {} });
      if (S.terimaMutu[j]) { await S.terimaMutu[j](p2, h, d); if (j === 'rapikan') { const u2 = p2.unit.find((x) => x.id === d.u); u2.model = model; S.simpanP(p2); } }
      else if (j === 'ideasi') { p2.ideasi.jawaban = h; await klik('uraiIdeasi'); if (!p2.ideasi.kandidat.length) throw new Error('kandidat tidak terbaca, salin teksnya ke ringkasan.'); }
      else if (j === 'outline') { p2.outlineJawaban = h; await klik('terapkanOutline'); }
      else if (j === 'kontrak') { p2.kontrakJawaban = h; await klik('terapkanKontrak'); }
      else if (j === 'instrumen') { p2.instrumenJawaban = h; await klik('terapkanInstrumen'); if (!MAS.instrumen.ada(p2)) throw new Error('konstruk tidak terbaca.'); }
      else if (j === 'skala') { p2.skalaJawaban = h; await klik('terapkanSkala'); }
      else if (j === 'penilaian') { p2.penilaianJawaban = h; await klik('terimaPenilaian'); }
      else if (j === 'analisis') { S.terimaAnalisis(p2, tanya, h, gambar.length); }
      else if (j === 'rencana') { p2.rencanaJawaban = h; await klik('terapkanRencana'); }
      else if (j === 'review') { p2.review.jawaban = h; await klik('terimaReview'); }
      else if (['draf', 'perluas', 'perbaikan', 'realisasi', 'lanjutan'].includes(j)) { S.ui.tempel = S.ui.tempel || {}; S.ui.tempel[d.u] = h; await klik('terimaJawaban', j === 'lanjutan' ? { x: d.u, lanjut: '1' } : { x: d.u }); const u2 = p2.unit.find((x) => x.id === d.u); u2.model = model; S.simpanP(p2); }
      else if (j === 'ringkasan') { S.ui.tempelRE = h; await klik('terimaRE'); }
      else if (j === 'pb') { S.ui.tempelPB = S.ui.tempelPB || {}; S.ui.tempelPB[d.v] = h; await klik('terimaPB', { v: d.v }); }
      else if (j === 'poster') { p2.poster = U.bacaJawaban(h).teks; S.simpanP(p2); }
      else if (j === 'sinopsis') { p2.hki.sinopsis = U.bacaJawaban(h).teks; S.simpanP(p2); }
      else if (j === 'harga') { S.ui.tempelHarga = h; S.toast('Harga ditemukan. Periksa dulu, lalu tekan "Terapkan ke RAB".'); }
      else if (j === 'nota') { S.ui.tempelNota = h; S.toast('Nota terbaca. Periksa dulu, lalu tekan "Tambahkan transaksi".'); }
    }) });
  };
  // Rangkaian: satu tugas demi satu, berhenti bila dihentikan, gagal, atau tidak ada kemajuan
  A.tigaReviewer = async () => { const p = S.p(); for (const r of Object.keys(MAS.prompt.PERAN)) if (!await A.kerjakan({ dataset: { x: 'reviewer', r, pid: p.id, sebut: MAS.prompt.peran(p, r)[0], asal: 'salinPrompt' } })) return; S.toast('Tiga reviewer selesai menilai.'); };
  const ANTRE = { saring: [40, (p, k, v) => MAS.telaah.antreSaring(k, v, 1e6)], ekstraksi: [12, (p, k, v) => MAS.telaah.antreMatriks(p, k, v, 1e6)], saring2: [40, (p, k, v, ragu) => MAS.telaah.antreKedua(k, v, 1e6, ragu)], legal: [10, (p, k, v) => MAS.telaah.antreLegal(k, v, 1e6)], arah: [40, (p, k, v) => MAS.telaah.antreArah(k, v, 1e6)] };
  A.batchTelaah = async (el) => {
    const p = S.p(); const j = el.dataset.x; const ragu = el.dataset.ragu || ''; const [per, f] = ANTRE[j]; const sisa = () => { const { korpus, putus } = S.dataKorpus(p); return f(p, korpus, putus, !!ragu).length; }; let n = sisa(); const kali = Math.ceil(n / per);
    if (kali > 1 && !await S.yakin(`${n.toLocaleString('id-ID')} artikel dikerjakan dalam ${kali} kali panggilan Claude, satu per satu. Hasil tiap panggilan langsung tersimpan, dan bisa dihentikan lalu dilanjutkan kapan saja. Mulai?`)) return;
    for (let k = 1; n; k++) { if (!await A.kerjakan({ dataset: Object.assign({ x: j, pid: p.id, sebut: `${k} dari ${kali}`, asal: 'salinPrompt' }, ragu ? { ragu } : {}) })) return; const m = sisa(); if (m >= n) return; n = m; }
  };
  // Satu tombol: periksa kecukupan data, susun tabel analisis, kodekan, tautkan, lalu kirim ke Registri
  A.kodekanSemua = async () => {
    const pid = S.p().id; const W = MAS.kualitatif; const G = MAS.data; const kini = () => S.proyek.find((x) => x.id === pid); const dt = () => S.dataKorpus(kini()); const kerja = (d) => A.kerjakan({ dataset: Object.assign({ pid, asal: 'salinPrompt' }, d) }); if (S.jalan) { S.toast('Pekerjaan lain masih berjalan.', true); return; }
    const n0 = W.sisaKode(kini(), dt().korpus, dt().putus).length; if (n0 > 1 && !await S.yakin(`${n0} bagian sumber dikerjakan satu per satu. Hasil tiap bagian langsung tersimpan, dan bisa dilanjutkan kapan saja. Mulai?`)) return;
    S.jalan = pid; let tuntas = false; try {
      if (G.perlu(kini(), dt().korpus) && !await kerja({ x: 'cekdata' })) return; if (G.berlaku(kini()) && !kini().kual.unit && !await kerja({ x: 'skemaunit' })) return;
      for (let lalu = ''; ;) { const a = W.sisaKode(kini(), dt().korpus, dt().putus); if (!a.length) break; const x = a[0]; const z = [x.d.id, x.b, x.unit || 0].join(':'); if (z === lalu) break; lalu = z; if (!await kerja({ x: 'koding', r: x.d.id, b: x.b, sebut: `${x.d.kode}${x.n > 1 ? ' bagian ' + (x.b + 1) : ''}${a.length > 1 ? ` (sisa ${a.length})` : ''}`, ...(x.unit ? { unit: '1' } : {}) })) return; }
      if (W.perluAntar(kini(), dt().putus) && !await kerja({ x: 'antarunit' })) return;
      const p = kini(); const h = W.ringkaskan(p, dt().korpus, dt().putus); if (h.kutipan && !W.pecah(h)) { W.keRegistri(p, dt().korpus, dt().putus); p.kual.dikirim = U.tanggal(); } await S.simpanP(p, true); tuntas = true;
    } finally { S.jalan = null; S.render(); if (tuntas) S.toast(G.kurang(kini()).length ? 'Selesai, tetapi datanya belum cukup untuk semua pertanyaan.' : 'Semua sumber selesai dikodekan.'); }
  };
  C.gambarKirim = async (berkas) => { const out = []; for (const f of berkas) { const g = await S.kecilkanGambar(await S.bacaBerkas(f, 'url'), 1800); out.push(C.kaDataUrl(g.data)); } return out; };
  C.kaDataUrl = (s) => { const m = s.match(/^data:([^;,]+)(;base64)?,([\s\S]*)$/); const b = m[2] ? atob(m[3]) : decodeURIComponent(m[3]); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: m[1] }); };

  // Tombol "dengan Claude" menggantikan tombol salin sebagai tombol utama
  const LABEL = { klaster: 'Beri nama klaster dengan Claude', jurnalakhir: 'Periksa naskah dengan Claude', petareview: 'Pecah komentar dengan Claude', revisibagian: 'Perbaiki dengan Claude', balasan: 'Susun surat tanggapan dengan Claude', pelajaran: 'Ambil pelajaran dengan Claude', perkuat: 'Perkuat konsep dengan Claude', cekkonf: 'Periksa dengan Claude', presentasi: 'Susun presentasi dengan Claude', protokol: 'Susun protokol dan kueri dengan Claude', dokumen: 'Cari dokumen dengan Claude', koding: 'Kodekan dengan Claude', ideasi: 'Susun lima konsep dengan Claude', outline: 'Susun outline dengan Claude', kontrak: 'Susun Kontrak dengan Claude', instrumen: 'Susun instrumen dengan Claude', skala: 'Cari sumber skala dengan Claude', uji: 'Uji konsep dengan Claude', analisis: 'Kirim ke Claude', penilaian: 'Nilai naskah dengan Claude', draf: 'Tulis dengan Claude', perluas: 'Perluas dengan Claude', lanjutan: 'Lanjutkan dengan Claude', perbaikan: 'Perbaiki dengan Claude', realisasi: 'Ubah ke realisasi dengan Claude', ringkasan: 'Tulis dengan Claude', pb: 'Tulis dengan Claude', poster: 'Tulis teks poster dengan Claude', sinopsis: 'Tulis sinopsis dengan Claude', harga: 'Cari harga dengan Claude (item dicentang)', nota: 'Baca foto nota dengan Claude', rencana: 'Susun rencana referensi dengan Claude', review: 'Nilai artikel dengan Claude' };
  S.setelahHtml = (m) => {
    if (!S.tersambung) return;
    m.querySelectorAll('[data-a="salinPrompt"],[data-a="salinRencana"],[data-a="salinReview"]').forEach((b) => {
      const j = b.dataset.a === 'salinRencana' ? 'rencana' : b.dataset.a === 'salinReview' ? 'review' : b.dataset.x; if (!LABEL[j]) return;
      const n = document.createElement('button'); Object.assign(n.dataset, b.dataset, { a: 'kerjakan', asal: b.dataset.a }); const kr = b.textContent.match(/\((kurang [^)]+|\d+ temuan|putaran \d+ dari \d+)\)/);
      let lb = LABEL[j]; if (j === 'draf') { const u = (S.p() || { unit: [] }).unit.find((x) => x.id === b.dataset.u); if (u && u.draf) lb = 'Tulis ulang dengan Claude'; } if (j === 'rencana' && b.dataset.fase === 'hasil') lb = 'Susun rencana hasil dan pembahasan dengan Claude'; if (j === 'instrumen' && MAS.instrumen.ada(S.p() || {})) lb = 'Perbaiki instrumen dengan Claude'; if (j === 'ideasi' && (S.p() || {}).jenis === 'buku') lb = 'Cari kandidat ide dengan Claude'; if (j === 'protokol' && /perbaikan/.test(b.textContent)) lb = 'Perbaiki kueri dengan Claude'; if (j === 'dokumen' && /rencana/.test(b.textContent)) lb = 'Susun rencana data dengan Claude'; if (j === 'koding') { const g = b.textContent.match(/bagian \d+/); if (g) lb = `Kodekan ${g[0]}`; } n.textContent = lb + (kr ? ` (${kr[1]})` : '');
      n.className = lb === 'Tulis ulang dengan Claude' || (/^(ideasi|uji|perkuat|protokol|dokumen|koding|cekkonf|presentasi)$/.test(j) && !b.classList.contains('utama')) ? (b.classList.contains('kecil') ? 'kecil' : '') : (b.classList.contains('kecil') ? 'kecil ' : '') + (b.classList.contains('aksen') ? 'aksen' : 'utama'); b.before(n); b.classList.remove('utama', 'aksen'); b.classList.add('manual'); if (b.parentElement.classList.contains('kartu')) n.style.margin = '8px 8px 0 0';
    });
  };
  A.gantiManual = (el) => { C.manual = el.checked; document.body.classList.toggle('lihat-manual', C.manual); };
  const ingat = async () => { await St.simpan('setelan', 'claude', C.setelan); const h = document.getElementById('model-catatan'); if (h) h.textContent = catatanModel(); };
  const catatanModel = () => (/haiku/.test(C.setelan.model) ? 'Haiku untuk tugas ringan, bukan menulis naskah.' : /fable/.test(C.setelan.model) ? 'Fable bisa memakai kredit berbayar. Cek pemakaian akun.' : '');
  A.gantiModel = async (el) => { C.setelan.model = el.value; await ingat(); };
  A.gantiEffort = async (el) => { C.setelan.effort = el.value; await ingat(); };

  // ---------------------------------------------------------------- OCR lewat Claude
  C.ocr = async (dok, halaman, o) => {
    const sample = await pakai('sample'); if (!sample) throw new Error('Claude tidak tersedia di tampilan ini.'); const henti = new AbortController();
    for (let k = 0; k < o.nomor.length; k++) {
      if (o.batal()) { henti.abort(); return null; } const n = o.nomor[k]; o.progres(k, o.nomor.length, n); const g = await MAS.pdf.gambarHalaman(dok, n);
      const r = await sample('Salin semua teks pada gambar halaman ini apa adanya, urut dari atas ke bawah. Satu paragraf satu baris. Baris tabel: pisahkan sel dengan " | ". Jangan menerjemahkan, meringkas, membetulkan, atau menambah komentar. Bagian yang tidak terbaca tulis [?]. Bila halaman kosong, jawab KOSONG.', { images: [g.blob], modelTier: 'default', cache: false, signal: henti.signal });
      const t = /^\s*KOSONG\s*$/.test(r.text) ? '' : r.text; if (o.batal()) return null; halaman[n - 1] = MAS.pdf.halamanDariTeks(t, g.w, g.h);
    }
    return { yakin: null };
  };

  // ---------------------------------------------------------------- penyimpanan di akun Claude
  const AWAN = C.awan = { siap: false, db: null, aset: null, akar: '', tahu: {}, antre: new Set(), sibuk: false, status: '', galat: '' };
  const hash = (s) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
  const amanId = (s) => String(s).replace(/[^A-Za-z0-9_-]/g, '-'); const UKURAN = 60000; const TANDA = '@@aset:';
  const status = (t, galat) => { AWAN.status = t; AWAN.galat = galat || ''; const e = document.getElementById('awan'); if (e) { e.textContent = t; e.classList.toggle('galat', !!galat); e.title = galat || ''; } };
  const jelajah = async (o, f) => { if (typeof o === 'string') return f(o); if (Array.isArray(o)) { const a = []; for (const x of o) a.push(await jelajah(x, f)); return a; } if (o && typeof o === 'object') { const h = {}; for (const k of Object.keys(o)) h[k] = await jelajah(o[k], f); return h; } return o; };
  const lokal = async (kunci) => { const [t, id] = [kunci.slice(0, 1), kunci.slice(2)]; if (t === 'p') return S.proyek.find((x) => x.id === id); return St.ambil('bank', id, undefined); };
  // Penilaian artikel dalam mode manual tetap hanya di perangkat ini
  const hanyaLokal = (o) => !!(o && o.review && !o.review.modeAI);
  const simpanTahu = () => St.simpan('setelan', 'awan', { tahu: AWAN.tahu, peta: AWAN.peta });
  const coll = (n) => AWAN.db.collection(`${AWAN.akar}/${n}`); const dok = (n, id) => AWAN.db.doc(`${AWAN.akar}/${n}/${id}`);

  const naik = async (kunci) => {
    const id = amanId(kunci); const o = await lokal(kunci); if (o === undefined) return; if (hanyaLokal(o)) { if (AWAN.tahu[id]) await hapusAwan(kunci.slice(2)); return; } const teks = JSON.stringify(o); const sidik = hash(teks); if (AWAN.tahu[id] === sidik) return;
    const k0 = await dok('kepala', id).get(); const kd = k0.exists ? k0.data() : null;
    if (kd && !kd.hapus && kd.sidik !== AWAN.tahu[id] && kd.sidik !== sidik) { await turun(kunci, kd, true); return; }
    // gambar besar diunggah sebagai aset; dokumen hanya menyimpan penunjuknya
    const isi = JSON.stringify(await jelajah(o, async (s) => { if (s.length < 3000 || !/^data:image\/(png|jpeg|webp|gif);base64,/.test(s)) return s; const h = hash(s); if (!AWAN.peta[h]) { if (!AWAN.aset) throw new Error('penyimpanan gambar tidak tersedia'); const b = C.kaDataUrl(s); AWAN.peta[h] = (await AWAN.aset.upload(b, { type: b.type })).id; } return TANDA + AWAN.peta[h]; }));
    const n = Math.ceil(isi.length / UKURAN);
    for (let i = 0; i < n; i++) await dok('potong', `${id}~${sidik}~${i}`).set({ t: isi.slice(i * UKURAN, (i + 1) * UKURAN) });
    await dok('kepala', id).set({ kunci, sidik, n, hapus: false, waktu: new Date().toISOString() }); AWAN.tahu[id] = sidik; await simpanTahu();
    if (kd && kd.sidik !== sidik) for (let i = 0; i < (kd.n || 0); i++) await dok('potong', `${id}~${kd.sidik}~${i}`).delete().catch(() => {});
  };
  const turun = async (kunci, kd, bentrok) => {
    const id = amanId(kunci); let t = ''; for (let i = 0; i < kd.n; i++) { const s = await dok('potong', `${id}~${kd.sidik}~${i}`).get(); if (!s.exists) throw new Error('data belum lengkap'); t += s.data().t; }
    const o = await jelajah(JSON.parse(t), async (s) => { if (!s.startsWith(TANDA)) return s; const r = await fetch('/_blob/' + s.slice(TANDA.length)); if (!r.ok) throw new Error('gambar tidak terbaca'); const d = await S.bacaBerkas(await r.blob(), 'url'); AWAN.peta[hash(d)] = s.slice(TANDA.length); return d; });
    const pid = kunci.slice(2); St.diam = true;
    try {
      if (kunci[0] === 'p') {
        const i = S.proyek.findIndex((x) => x.id === pid);
        if (bentrok && i >= 0) { const s = U.salin(S.proyek[i]); s.id = U.id('p'); s.judul += ' (salinan perangkat ini)'; S.proyek.push(s); await St.tulisMentah('proyek', s); AWAN.antre.add('p-' + s.id); S.toast(`"${o.judul}" juga diubah di perangkat lain. Versi perangkat ini disimpan sebagai salinan.`, true); }
        if (i >= 0) S.proyek[i] = o; else S.proyek.push(o); await St.tulisMentah('proyek', o);
      } else {
        let v = o; const l = await St.ambil('bank', pid, undefined);
        if (bentrok && Array.isArray(l) && Array.isArray(o)) { const kc = (x) => (x && x.id) || JSON.stringify(x); const ada = new Set(o.map(kc)); v = o.concat(l.filter((x) => !ada.has(kc(x)))); }
        // keputusan artikel yang diubah di dua perangkat digabung per artikel, tidak ada yang dibuang
        if (bentrok && /^putus-/.test(pid) && l && l.r && o && o.r) { v = Object.assign({}, o, { r: Object.assign({}, o.r) }); Object.keys(l.r).forEach((k) => { v.r[k] = Object.assign({}, o.r[k], l.r[k]); }); const ada = new Set((o.kutipan || []).map((x) => x.id)); v.kutipan = (o.kutipan || []).concat((l.kutipan || []).filter((x) => !ada.has(x.id))); }
        await St.tulisMentah('bank', v, pid); { const m = pid.match(/^(?:korpus|putus|versi)-(.+)$/); if (m && S.ui.korpus) delete S.ui.korpus[m[1]]; if (m && S.ui.versi) delete S.ui.versi[m[1]]; } if (JSON.stringify(v) !== JSON.stringify(o)) AWAN.antre.add(kunci); AWAN.bankBerubah = true;
      }
    } finally { St.diam = false; }
    AWAN.tahu[id] = hash(JSON.stringify(o)) === kd.sidik ? kd.sidik : hash(JSON.stringify(o)); if (AWAN.tahu[id] !== kd.sidik) AWAN.antre.add(kunci); await simpanTahu();
  };
  const jam = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  let tunda = null; let ulang = 0;
  const kerjakanAntre = async () => {
    if (!AWAN.siap || AWAN.sibuk || !AWAN.antre.size) return; AWAN.sibuk = true; status('Menyimpan ke akun Claude…'); let gagal = '';
    for (const k of [...AWAN.antre]) { AWAN.antre.delete(k); try { if (k.startsWith('x-')) await hapusAwan(k.slice(2)); else await naik(k); } catch (e) { console.error('sinkron', k, e); gagal = (e && e.message) || String(e); AWAN.antre.add(k); } }
    AWAN.sibuk = false; if (AWAN.bankBerubah) { AWAN.bankBerubah = false; S.bank = await St.muatBank(); }
    if (gagal) { ulang = Math.min(ulang + 1, 5); status('Belum tersimpan di akun, dicoba lagi', gagal); clearTimeout(tunda); tunda = setTimeout(kerjakanAntre, 15000 * ulang); } else { ulang = 0; status('Tersimpan di akun Claude, ' + jam()); if (AWAN.antre.size) antrekan(); }
  };
  const antrekan = () => { clearTimeout(tunda); tunda = setTimeout(kerjakanAntre, 2500); };
  const hapusAwan = async (pid) => { for (const k of ['p-' + pid, 'b-korpus-' + pid, 'b-putus-' + pid, 'b-versi-' + pid]) await hapusKunci(k); };
  const hapusKunci = async (kunci) => { const id = amanId(kunci); const s = await dok('kepala', id).get(); if (!s.exists) return; const kd = s.data(); await dok('kepala', id).set({ kunci, sidik: '', n: 0, hapus: true, waktu: new Date().toISOString() }); for (let i = 0; i < (kd.n || 0); i++) await dok('potong', `${id}~${kd.sidik}~${i}`).delete().catch(() => {}); delete AWAN.tahu[id]; await simpanTahu(); };
  let tarikTerakhir = 0;
  C.tarik = async () => {
    if (!AWAN.siap || AWAN.sibuk) return; AWAN.sibuk = true; tarikTerakhir = Date.now(); let berubah = 0; let gagal = '';
    try {
      const s = await coll('kepala').get(); if (s.metadata && s.metadata.fromCache && !s.docs.length) throw new Error('belum tersambung'); const ada = new Set();
      for (const d of s.docs) {
        const kd = d.data(); const id = amanId(kd.kunci); ada.add(kd.kunci); const l = await lokal(kd.kunci);
        if (kd.hapus) { if (l && AWAN.tahu[id] === hash(JSON.stringify(l))) { S.proyek = S.proyek.filter((x) => 'p-' + x.id !== kd.kunci); St.diam = true; try { await St.hapusProyek(kd.kunci.slice(2)); } finally { St.diam = false; } delete AWAN.tahu[id]; berubah++; } continue; }
        const sl = l === undefined ? null : hash(JSON.stringify(l)); if (sl === kd.sidik) { AWAN.tahu[id] = kd.sidik; continue; } if (AWAN.tahu[id] === kd.sidik && l !== undefined) { AWAN.antre.add(kd.kunci); continue; }
        try { await turun(kd.kunci, kd, l !== undefined && AWAN.tahu[id] !== sl); berubah++; } catch (e) { gagal = e.message; console.error('turun', kd.kunci, e); }
      }
      S.proyek.forEach((p) => { if (!ada.has('p-' + p.id)) AWAN.antre.add('p-' + p.id); });
      for (const k of St.BANK_KUNCI) if (!ada.has('b-' + k) && (await St.ambil('bank', k, undefined)) !== undefined) AWAN.antre.add('b-' + k);
      for (const p of S.proyek) { const k = 'versi-' + p.id; if (!ada.has('b-' + k) && ((await St.ambil('bank', k, null)) || []).length) AWAN.antre.add('b-' + k); }
      for (const p of S.proyek) if (p.telaah || p.kual) for (const k of ['korpus-' + p.id, 'putus-' + p.id]) if (!ada.has('b-' + k) && (await St.ambil('bank', k, undefined)) !== undefined) AWAN.antre.add('b-' + k);
      if (AWAN.bankBerubah) { AWAN.bankBerubah = false; S.bank = await St.muatBank(); } await simpanTahu();
      status(gagal ? 'Sebagian data belum terbaca' : 'Tersimpan di akun Claude, ' + jam(), gagal);
    } catch (e) { console.error('tarik', e); status('Belum tersambung ke penyimpanan akun', (e && e.message) || String(e)); clearTimeout(tunda); tunda = setTimeout(C.tarik, 20000); }
    AWAN.sibuk = false; if (berubah) S.render(); if (AWAN.antre.size) antrekan();
  };
  const mulaiAwan = async () => {
    status('Menghubungkan penyimpanan…'); const [db, user, aset] = await Promise.all([pakai('db'), pakai('user'), pakai('assets')]);
    if (!db || !user) { status('Hanya tersimpan di browser ini', 'Penyimpanan akun tidak tersedia. Buat Cadangan secara rutin.'); return; }
    let id; try { id = await user.id(); } catch (e) { id = null; } if (!id) { status('Hanya tersimpan di browser ini', 'Identitas akun tidak terbaca.'); return; }
    Object.assign(AWAN, { db, aset, akar: `data/users/${id}/lists`, siap: true }); const t = await St.ambil('setelan', 'awan', null); AWAN.tahu = (t && t.tahu) || {}; AWAN.peta = (t && t.peta) || {}; await C.tarik(); if (!AWAN.galat && await S.betulkanNama()) S.render(); // setelah data akun terbaca, supaya tidak bertabrakan dengan perangkat lain
  };
  // daftar pribadi berupa koleksi data/users/<id>/lists/<nama>, jadi potongannya data/users/<id>/lists/<nama>/<dok>
  St.saatSimpan = (t, k) => { if (!C.ada || St.diam) return; AWAN.antre.add((t === 'proyek' ? 'p-' : 'b-') + k); if (AWAN.siap) antrekan(); };
  St.saatHapus = (id) => { if (!C.ada || St.diam) return; AWAN.antre.delete('p-' + id); AWAN.antre.add('x-' + id); if (AWAN.siap) antrekan(); };

  // ---------------------------------------------------------------- mulai
  C.mulai = async () => {
    if (!C.ada) return; document.body.classList.add('artefak'); { const s = await St.ambil('setelan', 'claude', {}); if (s.hemat && s.model == null) s.model = 'claude-sonnet-5-6'; delete s.hemat; C.setelan = Object.assign(C.setelan, s); }
    const sisi = document.querySelector('.sisi'); const k = document.createElement('div'); k.className = 'sisi-bawah';
    k.innerHTML = `<div id="awan" class="kecil"></div><label for="pilih-model">Model</label><select id="pilih-model" data-ganti="gantiModel">${C.MODEL.map(([v, n]) => `<option value="${v}" ${C.setelan.model === v ? 'selected' : ''}>${n}</option>`).join('')}</select><label for="pilih-effort">Effort</label><select id="pilih-effort" data-ganti="gantiEffort">${C.EFFORT.map(([v, n]) => `<option value="${v}" ${C.setelan.effort === v ? 'selected' : ''}>${n}</option>`).join('')}</select><div id="model-catatan" class="kecil">${catatanModel()}</div><label class="baris" style="margin-top:8px"><input type="checkbox" data-ganti="gantiManual"> Tampilkan cara salin-tempel</label>`; sisi.appendChild(k);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - tarikTerakhir > 60000) C.tarik(); else if (document.hidden && AWAN.antre.size) kerjakanAntre(); });
    try { const h = root.claude && root.claude.hot; if (h && h.snapshot) h.snapshot(() => ({ ui: JSON.parse(JSON.stringify(S.ui, (kk, v) => (v instanceof Blob || kk === 'korpus' || kk === 'pdfTelaah' ? undefined : v))), hash: S.hash() })); if (h && h.ready) h.ready((s) => { if (s && s.ui) { S.ui = s.ui; S.ui.korpus = {}; S.ke(s.hash); } }); } catch (e) { /* abaikan */ }
    pakai('sample').then((s) => { if (!s) return; S.tersambung = true; document.body.classList.add('tersambung'); S.render(); });
    mulaiAwan().catch((e) => status('Hanya tersimpan di browser ini', e.message));
  };
  void esc;
})(window);
