/* ==========================================================================
   MRK ACADEMIC STUDIO: ANTARMUKA PROYEK
   Kartu, Ideasi, Referensi, Registri, Outline, Naskah, Output, Keuangan, Temuan, Review
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const U = MAS.U; const D = root.MAS_DATA; const St = root.MASStore;
  const S = root.MAS_UI; const A = S.aksi; const esc = U.esc; const $ = (q) => document.querySelector(q);
  const T = S.T = {};
  const TAB = {
    artikel: [['kartu', 'Kartu'], ['ideasi', 'Ideasi'], ['kontrak', 'Kontrak'], ['referensi', 'Referensi'], ['instrumen', 'Instrumen'], ['telaah', 'Telaah'], ['kualitatif', 'Data Kualitatif'], ['olah', 'Olah Data'], ['registri', 'Registri'], ['jurnal', 'Jurnal'], ['outline', 'Outline'], ['naskah', 'Naskah'], ['temuan', 'Temuan'], ['penilaian', 'Penilaian'], ['output', 'Output'], ['revisi', 'Revisi']],
    buku: [['kartu', 'Kartu'], ['rps', 'RPS'], ['ideasi', 'Ideasi'], ['outline', 'Struktur'], ['kontrak', 'Kontrak'], ['referensi', 'Referensi'], ['registri', 'Tabel & Gambar'], ['naskah', 'Naskah'], ['temuan', 'Temuan'], ['penilaian', 'Penilaian'], ['output', 'Output']],
    riset: [['kartu', 'Kartu'], ['ideasi', 'Ideasi'], ['kontrak', 'Kontrak'], ['referensi', 'Referensi'], ['instrumen', 'Instrumen'], ['telaah', 'Telaah'], ['kualitatif', 'Data Kualitatif'], ['olah', 'Olah Data'], ['registri', 'Registri'], ['outline', 'Outline'], ['naskah', 'Naskah'], ['temuan', 'Temuan'], ['penilaian', 'Penilaian'], ['output', 'Output & Turunan'], ['keuangan', 'RAB & SPJ']]
  };
  TAB['artikel-pkm'] = TAB.artikel; TAB.pkm = TAB.riset;
  const pool = (p) => S.bank.pustaka.filter((r) => p.pustaka.includes(r.id)); const poolTulis = (p) => MAS.rujukan.pool(p, S.bank); // poolTulis = yang boleh dipakai menulis
  const indeksUnit = (p, u) => p.unit.indexOf(u);

  // Konteks prompt: hanya yang dibutuhkan tahap itu
  S.ctxPrompt = (p, u) => {
    const t = MAS.proyek.templat(S.bank.templat, p.kartu.target) || {}; const a = t.aturan || {};
    const c = { tim: S.bank.tim, tahap: p.tahap };
    const perluAngka = !u || u.angka || /abstrak|simpulan|hasil|diskusi|ringkasan|pengantar/.test(u.kunci);
    if (perluAngka && (p.registri.tabel.length || p.registri.nilai.length || p.registri.rekomendasi.length)) c.registri = MAS.registri.untukPrompt(p.registri);
    else if (p.registri.gambar.length && u) c.registri = MAS.registri.untukPrompt({ tabel: [], nilai: [], gambar: p.registri.gambar, rekomendasi: [], hipotesis: [] });
    c.pustaka = MAS.pustaka.untukPrompt(poolTulis(p), u ? u.scite : null, 70);
    if (u) {
      const aktif = MAS.proyek.unitAktif(p).filter((x) => x.draf); const i = aktif.indexOf(u);
      const sebelum = p.unit.slice(0, indeksUnit(p, u)).filter((x) => x.draf).pop(); if (sebelum) c.sebelum = U.ekorKalimat(sebelum.draf);
      if (u.kunci === 'abstrak') { const ab = a.abstrak || {}; c.abstrak = ab.jenis === 'terstruktur' ? `Abstrak terstruktur maksimal ${ab.batasKata || 250} kata dengan komponen berlabel (tulis label tebal lalu titik dua): ${(ab.komponen || []).join('; ')}. Wajib: ${(ab.wajib || ab.komponen || []).join(', ')}.` : `Abstrak satu paragraf, maksimal ${ab.batasKata || 250} kata.`; c.registri = MAS.registri.untukPrompt(p.registri); c.sebelum = ''; const isi = p.unit.filter((x) => x.draf && !/abstrak|katakunci|deklarasi/.test(x.kunci)).map((x) => `## ${x.judul}\n${x.draf.slice(0, 700)}`).join('\n'); if (isi) c.sebelum = 'RINGKASAN ISI NASKAH:\n' + isi.slice(0, 6000); }
      if (u.kunci === 'katakunci') { const kk = a.kataKunci || { min: 4, max: 6 }; c.kataKunci = `Berikan ${kk.min} sampai ${kk.max} kata kunci, dipisah titik koma, tanpa mengulang kata di judul bila bisa.`; c.pustaka = ''; }
      if (u.kunci === 'deklarasi') { c.deklarasi = a.deklarasi || ['Funding', 'Declaration of Conflicting Interests']; c.pustaka = ''; }
      if (u.audiens) c.audiens = u.audiens;
      void i;
      // registri per bab untuk buku (tabel tanpa bab tetap ikut)
      if (p.jenis === 'buku' && u.nomorBab) {
        const reg = { tabel: p.registri.tabel.filter((t2) => !t2.bab || Number(t2.bab) === u.nomorBab), nilai: p.registri.nilai, gambar: p.registri.gambar.filter((g) => !g.bab || Number(g.bab) === u.nomorBab), rekomendasi: [], hipotesis: [] };
        c.registri = (reg.tabel.length || reg.gambar.length) && (u.angka || u.jenisSub) ? MAS.registri.untukPrompt(reg) : (u.jenisSub ? '' : c.registri);
        const bab = p.unit.find((x) => x.id === u.induk); c.bab = bab || {};
        const ds = reg.tabel.find((t2) => t2.jenis === 'dataset'); c.idDataset = ds ? ds.id : '';
        c.adaOutput = reg.tabel.some((t2) => t2.jenis !== 'dataset' && Number(t2.bab) === u.nomorBab);
      }
      // tabel & gambar bernomor yang sudah menunggu di bagian ini: Claude memakai nomornya, bukan [TABEL BARU]
      const dirujuk = MAS.registri.dirujuk(p.registri, u.draf);
      const tb = new Map(); dirujuk.filter((x) => x.jenis === 'tabel' && !x.terisi).forEach((x) => tb.set(x.id, { id: x.id, judul: x.obj ? x.obj.judul : '', kebutuhan: x.obj ? x.obj.kebutuhan : '' }));
      p.registri.tabel.filter((t2) => t2.unit === u.id && !t2.baris.length).forEach((t2) => tb.set(t2.id, { id: t2.id, judul: t2.judul, kebutuhan: t2.kebutuhan }));
      c.tabelMenunggu = [...tb.values()];
      const gb = new Map(); dirujuk.filter((x) => x.jenis === 'gambar').forEach((x) => gb.set(x.id, { id: x.id, judul: x.obj ? x.obj.judul : '' }));
      p.registri.gambar.filter((g2) => g2.unit === u.id).forEach((g2) => gb.set(g2.id, { id: g2.id, judul: g2.judul }));
      c.gambarMenunggu = [...gb.values()];
      // referensi terpilih untuk bagian ini
      if (MAS.rujukan.butuh(p, u) && (u.refPilih || []).length) { c.pustaka = MAS.rujukan.untukPrompt(p, u, S.bank); c.refPilih = true; c.targetSitasi = Math.min(poolTulis(p).filter((r) => u.refPilih.includes(r.id)).length, MAS.rujukan.kuota(p, u, S.bank)); }
      else if (u.jenisSub && !MAS.rujukan.butuh(p, u)) c.pustaka = '';
    }
    if (MAS.rujukan.tanpaSitasi(p, u)) { c.pustaka = ''; c.refPilih = false; c.tanpaSitasi = true; }
    if (MAS.instrumen.ada(p) && (!u || u.kunci === 'metode' || /metod/i.test(u.judul))) { c.registri = [c.registri, MAS.instrumen.ringkas(p)].filter(Boolean).join('\n'); c.instrumen = true; }
    if (u && (MAS.konsep.tinjauan(p) || MAS.konsep.kualitatif(p)) && !/^(katakunci|deklarasi)$/.test(u.kunci)) { const kd = S.dataKorpus(p); const penuh = /^(sintesis|hasil|diskusi|simpulan)$/.test(u.kunci); const x = MAS.konsep.tinjauan(p) ? MAS.telaah.untukPrompt(p, kd.korpus, kd.putus, penuh) : MAS.kualitatif.untukPrompt(p, kd.korpus, kd.putus, penuh); if (x) c.registri = [c.registri, x].filter(Boolean).join('\n\n'); }
    if (p.kartu.titikAwal === 'laporan' && p.turunan) c.sumberLaporan = p.turunan.ringkasanSumber;
    // RPS: subbab hanya membawa bagian RPS yang dicentang; ideasi/struktur membawa versi ringkas
    if (p.jenis === 'buku' && MAS.rps.ada(p)) {
      if (u) { const r = MAS.rps.untukUnit(p, u); if (r.teks) { c.rps = r.teks; c.rpsLabel = r.label; } }
      else c.rpsRingkas = MAS.rps.ringkas(p);
    }
    return c;
  };

  // ------------------------------------------------------------------
  S.view.proyek = async () => {
    const p = S.pRute(); if (!p) return '<div class="kartu">Proyek tidak ditemukan. <a href="#/beranda">Kembali</a></div>';
    if (p.jenis === 'review') return S.reviewView(p);
    const tabs = (TAB[p.jenis] || TAB.artikel).filter(([k]) => (k !== 'instrumen' || MAS.instrumen.cocok(p)) && (k !== 'telaah' || MAS.konsep.tinjauan(p)) && (k !== 'kualitatif' || MAS.konsep.kualitatif(p)) && (k !== 'olah' || !(MAS.konsep.tinjauan(p) || MAS.konsep.kualitatif(p)))); await S.muatKorpus(p); await S.muatVersi(p); const tab = S.rute[2] || 'naskah';
    const t = MAS.proyek.templat(S.bank.templat, p.kartu.target);
    const h = U.hitungTemuan([].concat(...p.unit.map((u) => u.temuan || [])));
    return `<div class="baris" style="justify-content:space-between"><div style="flex:1;min-width:300px"><input type="text" data-p="judul" value="${esc(p.judul)}" placeholder="Judul proyek" style="font:600 20px 'Source Serif 4',Georgia,serif;color:var(--navy);border:0;background:transparent;padding:2px 0"><div class="kecil">${esc(D.JENIS_PROYEK[p.kartu.forum === 'konferensi' ? 'konferensi' : p.jenis].nama)} • ${esc(t ? t.nama : 'tanpa templat')} • ${esc((D.METODE[p.kartu.metode] || {}).nama || '')}${p.turunan ? ' • turunan dari "' + esc(p.turunan.dariJudul || '') + '"' : ''}</div></div>
      <div class="baris">${p.tahap ? `<label style="margin:0">Tahap</label><select data-ganti="gantiTahap" style="width:auto">${D.TAHAP_RISET.map((x) => `<option value="${x.id}" ${p.tahap === x.id ? 'selected' : ''}>${x.nama}</option>`).join('')}</select>` : ''}${h.merah && !MAS.tulis.berlaku(p) ? `<span class="lencana merah">${h.merah} merah</span>` : ''}${h.kuning && !MAS.tulis.berlaku(p) ? `<span class="lencana kuning">${h.kuning} kuning</span>` : ''}<button class="kecil" data-a="duplikatProyek">Duplikat</button><button class="kecil bahaya" data-a="hapusProyek">Hapus</button></div></div>
      ${(() => { const a = ([k, n]) => `<a href="#/proyek/${p.id}/${k}" class="${tab === k ? 'aktif' : ''}">${n}</a>`; if (!MAS.tulis.berlaku(p)) return `<div class="tab">${tabs.map(a).join('')}</div>`; const utama = new Set(S.langkah(p).map((x) => x[0]).concat('kartu', 'output', (p.revisi || []).length || tab === 'revisi' ? 'revisi' : '')); const lain = tabs.filter(([k]) => !utama.has(k)); return `<div class="tab">${tabs.filter(([k]) => utama.has(k)).map(a).join('')}${lain.length ? `<details class="tab-lain" ${lain.some(([k]) => k === tab) ? 'open' : ''}><summary>Lainnya</summary>${lain.map(a).join('')}</details>` : ''}</div>`; })()}
      ${S.barLangkah(p, tab)}${S.spandukPanduan(p, tab)}
      ${(T[tab] || T.naskah)(p)}`;
  };
  A.hapusProyek = async () => { const p = S.p(); if (!await S.yakin(`Hapus proyek "${p.judul}"? Tindakan ini tidak bisa dibatalkan (kecuali dari cadangan).`)) return; await St.hapusProyek(p.id); if (p.telaah || p.kual) await St.simpanKorpus(p.id, { korpus: { rekaman: [], dokumen: [] }, putus: { r: {}, kutipan: [] } }); if (S.ui.versi[p.id] && S.ui.versi[p.id].length) await St.simpan('bank', 'versi-' + p.id, []); S.proyek = S.proyek.filter((x) => x.id !== p.id); S.ke('#/beranda'); };
  A.duplikatProyek = async () => { const p = U.salin(S.p()); const asal = p.id; p.id = U.id('p'); p.judul += ' (salinan)'; if (p.telaah || p.kual) await St.simpanKorpus(p.id, U.salin(await St.ambilKorpus(asal))); { const v = await St.ambil('bank', 'versi-' + asal, null); if (v && v.length) await St.simpan('bank', 'versi-' + p.id, v); } S.proyek.push(p); await St.simpanProyek(p); S.ke(`#/proyek/${p.id}/kartu`); };
  A.gantiTahap = async (el) => { const p = S.p(); const lama = p.tahap; p.tahap = el.value; S.simpanP(p, true); if (D.TAHAP_RISET.findIndex((x) => x.id === el.value) > D.TAHAP_RISET.findIndex((x) => x.id === lama)) { MAS.proyek.unitAktif(p).forEach((u) => { if (u.draf) MAS.proyek.periksaUnit(p, u, S.bank); }); const n = p.unit.filter((u) => (u.temuan || []).some((t) => t.kode === 'rencana')).length; S.toast(n ? `${n} bagian masih memuat kalimat rencana. Lihat tab Naskah (tombol "Prompt realisasi").` : 'Tahap dinaikkan.'); } S.render(); };

  // ------------------------------------------------------------------
  // KARTU
  // ------------------------------------------------------------------
  T.kartu = (p) => {
    const k = p.kartu; const jTpl = { artikel: MAS.konsep.forum(p) ? 'konferensi' : 'jurnal', 'artikel-pkm': 'jurnal-pkm', buku: 'buku', riset: 'laporan', pkm: 'pkm' }[p.jenis];
    const tpls = S.bank.templat.filter((t) => t.jenis === jTpl || (p.jenis === 'artikel-pkm' && t.jenis === 'jurnal'));
    const inp = (jalur, nama, tipe) => `<div><label>${nama}</label><input type="${tipe || 'text'}" data-p="kartu.${jalur}" value="${esc(k[jalur] == null ? '' : k[jalur])}"></div>`;
    return `${S.spandukRps(p)}${S.kartuKeBib(p)}${S.panelPanduan(p)}${S.panelTujuan(p)}${S.panelKonferensi(p)}<div class="kartu"><h3>Kartu Proyek</h3><div class="kisi k3">
      <div><label>Templat / target</label><select data-ganti="gantiTarget">${tpls.map((t) => `<option value="${t.id}" ${k.target === t.id ? 'selected' : ''}>${esc(t.nama)}</option>`).join('')}</select></div>
      <div><label>Metode</label><select data-p="kartu.metode" data-render="1">${Object.entries(D.METODE).map(([a, v]) => `<option value="${a}" ${k.metode === a ? 'selected' : ''}>${esc(v.nama)}</option>`).join('')}</select>${k.metode === 'kualitatif' ? `<select data-p="kartu.jenisKual" data-render="1" style="margin-top:4px"><option value="">pilih jenis kualitatif</option>${Object.entries(D.KUAL).map(([a, v]) => `<option value="${a}" ${k.jenisKual === a ? 'selected' : ''}>${esc(v.nama)}${v.lapangan ? ' (butuh lapangan)' : ''}</option>`).join('')}</select>` : ''}</div>
      <div><label>Bahasa naskah</label><select data-p="kartu.bahasa"><option value="en" ${k.bahasa === 'en' ? 'selected' : ''}>English</option><option value="id" ${k.bahasa === 'id' ? 'selected' : ''}>Indonesia</option></select></div>
      ${inp('lokus', 'Lokus')}${inp('tahun', 'Tahun', 'number')}<div><label>Titik awal</label><select data-p="kartu.titikAwal"><option value="tema">Tema</option><option value="data" ${k.titikAwal === 'data' ? 'selected' : ''}>Data</option><option value="laporan" ${k.titikAwal === 'laporan' ? 'selected' : ''}>Laporan</option></select></div></div>
      <div class="kisi k2" style="margin-top:10px"><div><label>Topik / konteks</label><textarea data-p="kartu.topik">${esc(k.topik)}</textarea>${p.jenis === 'buku' ? '<div class="kecil">Kolom ini ikut di setiap prompt, jadi cukup beberapa kalimat. RPS ditempel di tab <a href="#/proyek/' + p.id + '/rps">RPS</a>.</div>' : ''}</div><div><label>Data yang tersedia</label><textarea data-p="kartu.data">${esc(k.data)}</textarea></div></div>
      <label style="margin-top:10px">Bidang</label><div>${S.bank.bidang.map((b) => `<span class="chip ${(k.bidang || []).includes(b) ? 'pilih' : ''}" data-a="chipBidangP" data-x="${esc(b)}">${esc(b)}</span>`).join('')}</div>
      <label style="margin-top:10px">Tim (urutan klik = urutan penulis/ketua)</label><div>${S.bank.tim.map((t) => `<span class="chip ${(k.tim || []).includes(t.id) ? 'pilih' : ''}" data-a="chipTimP" data-x="${t.id}">${(k.tim || []).includes(t.id) ? (k.tim.indexOf(t.id) + 1) + '. ' : ''}${esc(t.nama)}</span>`).join('') || '<span class="kecil">Tambahkan di <a href="#/bank/tim">Profil Tim</a>.</span>'}</div>
      ${p.jenis === 'artikel' ? `<div class="kisi k3" style="margin-top:10px">${inp('jel', 'Kode JEL (bila jurnal meminta)')}${inp('jenisPaper', 'Paper type (Emerald)')}</div>` : ''}
      ${p.jenis === 'buku' ? `<div class="kisi k4" style="margin-top:10px"><div><label>Jenis buku</label><select data-p="kartu.jenisBuku" data-render="1"><option value="referensi">Buku referensi</option><option value="ajar" ${k.jenisBuku === 'ajar' ? 'selected' : ''}>Buku ajar / modul praktikum</option></select></div>${inp('subjudul', 'Subjudul')}${inp('jumlahBab', 'Jumlah bab', 'number')}${inp('kataPerBab', 'Kata per bab', 'number')}${k.jenisBuku === 'ajar' ? '' : inp('subbabPerBab', 'Subbab per bab', 'number')}${inp('refPerBab', 'Referensi per bab', 'number')}</div>
        ${k.jenisBuku === 'ajar' ? `<label style="margin-top:10px">Versi perangkat lunak (menentukan jalur menu di prompt)</label><div class="kisi k4">${Object.entries(D.PERANGKAT).map(([id, nm]) => `<div><input type="text" data-p="kartu.versiPerangkat.${id}" value="${esc((k.versiPerangkat || {})[id] || nm)}"></div>`).join('')}</div><div class="kecil">Subbab tiap bab tetap: ${D.SUB_AJAR.map((x) => x.judul).join(', ')}. Tekan "Bentuk ulang bagian" setelah mengganti jenis buku.</div>` : ''}` : ''}
      ${p.jenis === 'riset' || p.jenis === 'pkm' ? `<div class="kisi k4" style="margin-top:10px">${inp('refPerSub', 'Referensi per subbab (kuota)', 'number')}</div>` : ''}
      ${p.jenis === 'riset' || p.jenis === 'pkm' ? `<h3 style="margin-top:14px">Sampul & pengesahan</h3><div class="kisi k3">${inp('pemberiDana', 'Pemberi dana (sampul)')}${inp('pelaksana', 'Pelaksana (sampul)')}${inp('kota', 'Kota')}${inp('pejabatJabatan', 'Jabatan pengesah')}${inp('pejabatNama', 'Nama pengesah')}${inp('pejabatNip', 'NIP pengesah')}${inp('tanggalSah', 'Tanggal pengesahan')}${inp('nomorKontrak', 'Nomor kontrak (untuk ucapan terima kasih)')}</div>` : ''}
      <div style="margin-top:10px"><label>Catatan</label><input type="text" data-p="kartu.catatan" value="${esc(k.catatan || '')}"></div>
      <div class="baris" style="margin-top:12px"><button data-a="bentukUlang">Bentuk ulang bagian dari templat & metode</button><span class="kecil">Draf yang sudah ada dipertahankan bila judul bagiannya sama.</span></div></div>`;
  };
  A.chipBidangP = async (el) => { const p = S.p(); const b = el.dataset.x; p.kartu.bidang = (p.kartu.bidang || []).includes(b) ? p.kartu.bidang.filter((x) => x !== b) : (p.kartu.bidang || []).concat(b); el.classList.toggle('pilih'); S.simpanP(p); };
  A.chipTimP = async (el) => { const p = S.p(); const b = el.dataset.x; p.kartu.tim = (p.kartu.tim || []).includes(b) ? p.kartu.tim.filter((x) => x !== b) : (p.kartu.tim || []).concat(b); S.simpanP(p); S.render(); };
  A.gantiTarget = async (el) => { const p = S.p(); p.kartu.target = el.value; const t = MAS.proyek.templat(S.bank.templat, el.value); p.kartu.targetNama = t ? t.nama : ''; S.pasangSkema(p); S.simpanP(p); S.render(); S.toast('Target diganti. Tekan "Bentuk ulang bagian" bila struktur perlu mengikuti templat baru.'); };
  A.bentukUlang = async () => {
    const p = S.p(); const lama = p.unit; const baru = MAS.proyek.bentukUnit(p, S.bank.templat);
    baru.forEach((u) => { const x = lama.find((l) => (U.normal(l.judul) === U.normal(u.judul) && (l.nomorBab || 0) === (u.nomorBab || 0)) || (l.kunci === u.kunci && l.kunci && !/^bab/.test(l.kunci))); if (x) Object.assign(u, { draf: x.draf, outline: x.outline || u.outline, status: x.status, temuan: x.temuan, riwayat: x.riwayat, refPilih: x.refPilih, refOto: x.refOto, perangkat: (x.perangkat && x.perangkat.length) ? x.perangkat : u.perangkat, sumberData: x.sumberData || u.sumberData, arahan: x.arahan, kontrakVersi: x.kontrakVersi, dariClaude: x.dariClaude, model: x.model, catatanPenilai: x.catatanPenilai, rpsMinggu: (u.rpsMinggu && u.rpsMinggu.length) ? u.rpsMinggu : (x.rpsMinggu || []) }); });
    const hilang = lama.filter((l) => l.draf && !baru.some((u) => u.draf === l.draf));
    if (hilang.length && !await S.yakin(`${hilang.length} bagian berisi draf tidak punya padanan di struktur baru dan akan disimpan sebagai riwayat proyek. Lanjutkan?`)) return;
    p.arsip = (p.arsip || []).concat(hilang.map((h) => ({ judul: h.judul, draf: h.draf, tanggal: U.tanggal() })));
    p.unit = baru; S.simpanP(p, true); S.toast('Bagian dibentuk ulang.'); S.render();
  };

  // ------------------------------------------------------------------
  // RPS (khusus buku): disimpan terpisah, dipecah per minggu, dicentang per subbab
  // ------------------------------------------------------------------
  S.spandukRps = (p) => {
    const kd = MAS.rps.kandidat(p); if (!kd.length) return '';
    return `<div class="spanduk peringatan"><b>Teks panjang di kartu proyek ikut di setiap prompt.</b> ${kd.map((k) => `<div class="baris" style="margin-top:6px"><span>${esc(k.label)}: ${k.kata.toLocaleString('id-ID')} kata${k.rps ? ', tampak seperti RPS' : ''}.</span><button class="kecil utama" data-a="pindahRps" data-x="${k.kolom}">Pindahkan ke RPS</button></div>`).join('')}<div class="kecil" style="margin-top:6px">Teks dipindah utuh ke tab RPS dan dipecah per minggu. Kalimat pengantar singkat sebelum RPS tetap di kolomnya. Bisa dikembalikan kapan saja dari tab RPS. Draf yang sudah ditulis tidak berubah.</div></div>`;
  };
  A.pindahRps = async (el) => {
    const p = S.p(); const h = MAS.rps.pindahkan(p, el.dataset.x); if (!h) return;
    S.simpanP(p, true); S.toast(`${h.kata.toLocaleString('id-ID')} kata dipindah ke RPS dan dipecah menjadi ${p.rps.unit.length} bagian. Centang dasar RPS tiap subbab di tab RPS.`);
    S.ke(`#/proyek/${p.id}/rps`);
  };
  A.kembalikanRps = async (el) => {
    const p = S.p(); const a = (p.rps.asal || [])[Number(el.dataset.i)]; if (!a) return;
    if (!await S.yakin(`Kembalikan teks ke kolom "${a.label}"? Teks itu akan ikut lagi di setiap prompt.`)) return;
    const h = MAS.rps.kembalikan(p, Number(el.dataset.i)); S.simpanP(p, true);
    S.toast(h && h.utuh ? 'Teks dikembalikan ke kartu proyek dan dikeluarkan dari RPS.' : 'Teks dikembalikan ke kartu proyek. Teks RPS sudah disunting, jadi dibiarkan apa adanya.'); S.render();
  };
  A.pecahRps = async () => {
    const p = S.p(); const r = MAS.rps.siapkan(p);
    if (r.unit.some((x) => x.disunting) && !await S.yakin('Beberapa bagian RPS sudah Bapak sunting langsung. Pecah ulang akan membentuk bagian dari teks lengkap lagi. Lanjutkan?')) return;
    const n = MAS.rps.pecahUlang(p).length; S.simpanP(p, true); S.toast(n ? `RPS dipecah menjadi ${n} bagian.` : 'Teks RPS kosong.', !n); S.render();
  };
  A.gabungRps = async (el) => {
    const p = S.p(); const r = p.rps; const i = Number(el.dataset.i); const a = r.unit[i]; const b = r.unit[i + 1]; if (!a || !b) return;
    a.isi = (a.isi + '\n' + b.isi).trim(); a.disunting = true; r.unit.splice(i + 1, 1);
    p.unit.forEach((u) => { if ((u.rpsMinggu || []).includes(b.id)) u.rpsMinggu = [...new Set(u.rpsMinggu.map((x) => x === b.id ? a.id : x))]; });
    S.simpanP(p); S.render();
  };
  A.hapusRps = async (el) => {
    const p = S.p(); const i = Number(el.dataset.i); const x = p.rps.unit[i]; if (!x) return;
    if (!await S.yakin(`Hapus bagian "${x.label}" dari daftar? Teks lengkap RPS tidak berubah.`)) return;
    p.rps.unit.splice(i, 1); p.unit.forEach((u) => { if (u.rpsMinggu) u.rpsMinggu = u.rpsMinggu.filter((y) => y !== x.id); }); S.simpanP(p); S.render();
  };
  A.tambahRps = async () => { const p = S.p(); const r = MAS.rps.siapkan(p); let k = 1; while (r.unit.some((x) => x.id === 'x' + k)) k++; r.unit.push({ id: 'x' + k, label: 'Bagian tambahan ' + k, isi: '', disunting: true }); S.simpanP(p); S.render(); };
  A.chipRps = async (el) => {
    const p = S.p(); const u = p.unit.find((x) => x.id === el.dataset.u); if (!u) return; const id = el.dataset.x;
    u.rpsMinggu = (u.rpsMinggu || []).includes(id) ? u.rpsMinggu.filter((x) => x !== id) : (u.rpsMinggu || []).concat(id);
    const urut = (p.rps.unit || []).map((x) => x.id); u.rpsMinggu.sort((a, b) => urut.indexOf(a) - urut.indexOf(b));
    S.simpanP(p); S.render();
  };
  // chip RPS untuk satu bagian naskah
  S.chipRpsUnit = (p, u) => p.rps.unit.map((x) => `<span class="chip ${(u.rpsMinggu || []).includes(x.id) ? 'pilih' : ''}" data-a="chipRps" data-u="${u.id}" data-x="${esc(x.id)}" title="${esc(x.label)}">${esc(MAS.rps.kode(x.id))}</span>`).join('');
  T.rps = (p) => {
    const r = MAS.rps.siapkan(p); const kataTeks = U.kata(r.teks); const bagian = p.unit.filter((u) => u.pembukaBab || (u.level === 2 && u.nomorBab));
    const tanpa = bagian.filter((u) => u.level === 2 && !u.draf && !(u.rpsMinggu || []).length).length;
    return `${S.spandukRps(p)}
      ${(r.asal || []).length ? `<div class="kartu"><h3>Teks yang dipindah dari kartu proyek</h3>${r.asal.map((a, i) => `<div class="baris kecil" style="margin:4px 0">${esc(a.tanggal)} • dari "${esc(a.label)}" • ${U.kata(a.dipindah).toLocaleString('id-ID')} kata <button class="kecil" data-a="kembalikanRps" data-i="${i}">Kembalikan ke kartu</button></div>`).join('')}</div>` : ''}
      <div class="kisi k2"><div class="kartu"><h3>1. Teks RPS lengkap</h3><p class="kecil">Tempel seluruh RPS di sini (boleh langsung dari Word). Teks ini <b>tidak</b> dikirim utuh ke Claude. Setiap prompt subbab hanya membawa bagian RPS yang dicentang untuk subbab itu.</p>
        <textarea class="teks" data-p="rps.teks" style="min-height:260px" placeholder="Tempel RPS: identitas mata kuliah, CPL, CPMK, lalu rencana per minggu/pertemuan.">${esc(r.teks)}</textarea>
        <div class="baris" style="margin-top:6px"><button class="utama" data-a="pecahRps">Pecah per minggu</button><span class="kecil">${kataTeks.toLocaleString('id-ID')} kata</span></div>
        <div class="kecil" style="margin-top:4px">Dashboard mencari baris yang diawali "Minggu ke-n", "Pertemuan n", atau nomor minggu di kolom pertama tabel. Tanpa minggu, RPS dipecah per CPMK. Bila hasilnya kurang tepat, sisipkan baris seperti <code>### Minggu 5</code> atau <code>### Sub-CPMK 2</code> di teks lengkap pada setiap awal bagian, lalu tekan Pecah lagi. Centang yang sudah dibuat tetap berlaku selama nomor minggunya sama.</div></div>
      <div class="kartu"><h3>2. Bagian RPS (${r.unit.length})</h3>${r.unit.length ? `<table class="data"><tr><th>Kode</th><th>Bagian</th><th>Kata</th><th>Dipakai</th><th></th></tr>${r.unit.map((x, i) => `<tr><td><b>${esc(MAS.rps.kode(x.id))}</b></td><td><input type="text" data-p="rps.unit.${i}.label" value="${esc(x.label)}"><details><summary class="kecil">Lihat atau sunting isi</summary><textarea data-p="rps.unit.${i}.isi" data-ganti="suntingRps" data-i="${i}" style="min-height:120px">${esc(x.isi)}</textarea></details></td><td>${U.kata(x.isi)}</td><td>${MAS.rps.dipakaiOleh(p, x.id)} subbab</td><td style="white-space:nowrap">${i + 1 < r.unit.length ? `<button class="kecil" data-a="gabungRps" data-i="${i}" title="Gabungkan dengan bagian di bawahnya">Gabung ↓</button>` : ''}<button class="kecil bahaya" data-a="hapusRps" data-i="${i}">Hapus</button></td></tr>`).join('')}</table>` : '<p class="kosong">Belum ada bagian. Tempel RPS lalu tekan "Pecah per minggu".</p>'}<button class="kecil" data-a="tambahRps" style="margin-top:6px">+ Bagian</button></div></div>
      ${r.unit.length ? `<div class="kartu"><h3>3. Dasar RPS tiap subbab ${tanpa ? `<span class="lencana kuning">${tanpa} subbab yang belum ditulis belum dicentang</span>` : ''}</h3><p class="kecil">Centang sekali bagian RPS yang menjadi dasar tiap subbab. Prompt subbab hanya membawa bagian itu. Pembuka bab tanpa centang memakai gabungan centang subbabnya. Subbab yang sudah ditulis tidak berubah; centangnya hanya berlaku bila Bapak menyalin prompt baru untuk subbab itu. Struktur buku dari Claude yang memuat tanda [RPS: ...] mengisi centang ini otomatis.</p>
        <table class="data"><tr><th>Bagian buku</th><th>Bagian RPS</th><th>Ikut di prompt</th></tr>${bagian.map((u) => { const x = MAS.rps.untukUnit(p, u); return `<tr><td>${u.pembukaBab ? `<b>BAB ${u.nomorBab}. ${esc(u.judul)}</b>` : `&nbsp;&nbsp;${u.hurufSub ? u.hurufSub + '. ' : ''}${esc(u.judul)}`}${u.draf ? ' <span class="lencana hijau">sudah ditulis</span>' : ''}</td><td>${S.chipRpsUnit(p, u)}</td><td class="kecil" style="white-space:nowrap">${x.kata ? x.kata.toLocaleString('id-ID') + ' kata' + (x.dariSubbab ? ' (dari subbab)' : '') : '-'}</td></tr>`; }).join('')}</table></div>` : ''}`;
  };
  A.suntingRps = async (el) => { const p = S.p(); const x = (p.rps.unit || [])[Number(el.dataset.i)]; if (x) { x.disunting = true; S.simpanP(p); } };

  // ------------------------------------------------------------------
  // IDEASI
  // ------------------------------------------------------------------
  T.ideasi = (p) => {
    if (p.jenis !== 'buku') return S.ideasiMutu(p);
    const c = S.ctxPrompt(p); c.pustaka = p.pustaka.length ? MAS.pustaka.untukPrompt(poolTulis(p), null, 25) : '';
    const pr = MAS.prompt.ideasi(p, c);
    return `<div class="kisi k2"><div class="kartu"><h3>1. Cari ide</h3><p class="kecil hanya-sambung">Claude membuat 3 sampai 5 kandidat dari Kartu Proyek dan referensi yang ada.</p><p class="kecil manual">Prompt ideasi: salin ke Project <b>${esc(MAS.prompt.PROJECT[p.jenis])}</b>. Prompt mengikuti alur Project dan meminta 3 sampai 5 kandidat.</p><div class="prompt manual">${esc(pr)}</div><button class="utama" style="margin-top:8px" data-a="salinPrompt" data-x="ideasi">Salin prompt</button></div>
      <div class="kartu manual"><h3>2. Tempel jawaban Claude</h3><textarea data-p="ideasi.jawaban" style="min-height:220px">${esc(p.ideasi.jawaban || '')}</textarea><button style="margin-top:6px" data-a="uraiIdeasi">Urai kandidat</button></div></div>
      ${(p.ideasi.kandidat || []).length ? `<div class="kartu"><h3>3. Pilih kandidat</h3>${p.ideasi.kandidat.map((k, i) => `<details ${p.ideasi.dipilih === i ? 'open' : ''}><summary>${p.ideasi.dipilih === i ? '✓ ' : ''}${esc(k.judul)}</summary><div class="pratinjau" style="white-space:pre-wrap;max-height:300px">${esc(k.isi)}</div><button class="kecil ${p.ideasi.dipilih === i ? '' : 'utama'}" data-a="pilihKandidat" data-x="${i}" style="margin:6px 0">Pilih kandidat ini</button></details>`).join('')}</div>` : ''}
      <div class="kartu"><h3>4. Ringkasan proyek (dibawa ke semua prompt berikutnya)</h3><textarea class="teks" data-p="ringkasan" style="min-height:160px">${esc(p.ringkasan || '')}</textarea><div class="kecil">Boleh disunting. Isi ini menjadi jangkar agar semua bagian konsisten dan hipotesis tidak berubah mengikuti hasil.</div></div>${S.panelUji(p)}`;
  };
  A.salinPrompt = async (el) => { const p = S.p(); let t; try { t = S.teksPrompt(p, el.dataset); } catch (e) { S.toast(e.message, true); return; } S.salin(t, 'Prompt disalin. Tempel ke Project ' + (MAS.prompt.PROJECT[p.jenis] || '') + '.'); };
  S.ctxPenuh = (p) => { const t = MAS.proyek.templat(S.bank.templat, p.kartu.target) || {}; const a = t.aturan || {}; const c = S.ctxPrompt(p); c.pustaka = p.pustaka.length ? MAS.pustaka.untukPrompt(poolTulis(p), null, 70) : ''; if (p.registri.tabel.length || p.registri.nilai.length) c.registri = MAS.registri.untukPrompt(p.registri) + (MAS.instrumen.ada(p) ? '\n' + MAS.instrumen.ringkas(p) : ''); if (MAS.tulis.berlaku(p)) { const ps = pool(p); const id = new Set(MAS.ekspor.idSitasi(p, ps)); c.sitasi = ps.filter((r) => id.has(r.id)).map((r) => `- ${r.kunci}. ${r.judul}. ${r.jurnal || ''}`).join('\n'); c.fakta = MAS.nilai.fakta(p).map((x) => '- ' + x).join('\n'); } c.profil = [t.nama ? `- Nama: ${t.nama}${t.penerbit ? ' (' + t.penerbit + ')' : ''}` : '', a.batasKata ? `- Batas kata: ${a.batasKata.min} sampai ${a.batasKata.max}` : '', a.batasKarakter ? `- Batas karakter: ${a.batasKarakter}, isi naskah sekarang ${MAS.tulis.karakter(p, S.bank).isi}` : '', a.referensi ? `- Referensi: ${a.referensi.min || '-'} sampai ${a.referensi.max || '-'}` : '', a.abstrak ? `- Abstrak maksimal ${a.abstrak.batasKata || 250} kata` : '', t.catatan ? `- Catatan: ${t.catatan}` : ''].filter(Boolean).join('\n'); return c; };
  S.teksPrompt = (p, d) => {
    const jenis = d.x; const el = { dataset: d }; let teks = '';
    const u = d.u ? p.unit.find((x) => x.id === d.u) : null;
    if (jenis === 'rencana') return MAS.rujukan.promptRencana(p, S.bank, S.bank.tim, el.dataset.fase);
    if (jenis === 'review') return MAS.prompt.review(p, profilReview(p.review), { naskah: naskahPrompt(p.review), catatan: p.review.catatan });
    if (jenis === 'kontrak') return MAS.prompt.kontrak(p, S.ctxData(p));
    if (jenis === 'instrumen') { const c = S.ctxPenuh(p); c.temuan = MAS.instrumen.periksa(p).filter((t) => t.tingkat !== 'abu').map((t) => `- ${t.pesan} ${t.cuplikan}`).join('\n'); return MAS.prompt.instrumen(p, c); }
    if (jenis === 'skala') return MAS.prompt.skala(p, S.ctxPenuh(p));
    if (S.promptMutu[jenis]) return S.promptMutu[jenis](p, d);
    if (jenis === 'analisis') return MAS.prompt.analisis(p, S.ctxPenuh(p), ((S.ui.analisis || {})[p.id] || '').trim());
    if (jenis === 'penilaian') { const c = S.ctxPenuh(p); c.bab = p.jenis === 'buku' ? p.nilaiBab : ''; c.temuan = MAS.proyek.cekGlobal(p, S.bank).temuan.filter((t) => t.tingkat !== 'abu' && !t.dilewati && t.kode !== 'penilai').slice(0, 40).map((t) => `- [${t.unit || ''}] ${t.pesan}`).join('\n'); if (c.bab) c.pustaka = ''; return MAS.prompt.penilaian(p, c); }
    if (jenis === 'ideasi') { const c = S.ctxPrompt(p); c.scite = (p.ideasi || {}).scite || ''; c.pustaka = p.pustaka.length ? MAS.pustaka.untukPrompt(poolTulis(p), null, 25) : ''; teks = MAS.prompt.ideasi(p, c); }
    if (jenis === 'outline') { const c = S.ctxPrompt(p); if (MAS.konsep.tinjauan(p)) { const kd = S.dataKorpus(p); c.registri = [c.registri, MAS.telaah.untukPrompt(p, kd.korpus, kd.putus, false)].filter(Boolean).join('\n\n'); } teks = MAS.prompt.outline(p, c); }
    if (jenis === 'draf') teks = MAS.prompt.draf(p, u, S.ctxPrompt(p, u));
    if (jenis === 'lanjutan') teks = MAS.prompt.lanjutan(p, u);
    if (jenis === 'perluas') teks = MAS.prompt.perluas(p, u, S.ctxPrompt(p, u));
    if (jenis === 'perbaikan') teks = MAS.prompt.perbaikan(p, u, (u.temuan || []).filter((t) => !t.dilewati && t.tingkat !== 'abu'), S.ctxPrompt(p, u));
    if (jenis === 'realisasi') teks = MAS.prompt.realisasi(p, u, (u.temuan || []).filter((t) => t.kode === 'rencana').map((t) => t.cuplikan));
    if (jenis === 'ringkasan') teks = MAS.prompt.ringkasanEksekutif(p, Object.assign(S.ctxPrompt(p), { sumber: MAS.proyek.ringkasSumber(p) }));
    if (jenis === 'pb') { const v = p.versiPB.find((x) => x.id === el.dataset.v); const t = MAS.proyek.templat(S.bank.templat, v.templat || 'pb-standar'); v.bagian = ((t.aturan || {}).bagian || []).map((b) => b.replace('{audiens}', v.audiens)); teks = MAS.prompt.policyBrief(p, v, Object.assign(S.ctxPrompt(p), { sumber: MAS.proyek.ringkasSumber(p), batasKata: (t.aturan || {}).batasKata })); }
    if (jenis === 'poster') teks = MAS.prompt.posterTeks(p, Object.assign(S.ctxPrompt(p), { sumber: MAS.proyek.ringkasSumber(p, 5000) }));
    if (jenis === 'sinopsis') teks = MAS.prompt.sinopsisHKI(p, (p.hki || {}).jenis || 'Karya tulis', S.ctxPrompt(p));
    if (jenis === 'gambar') teks = MAS.prompt.gambarCover(p, el.dataset.dok || 'laporan', p.cover.gayaGambar);
    if (jenis === 'harga') { const pilih = p.keuangan.rab.filter((x) => x.pilih); teks = MAS.prompt.cariHarga(p, pilih.length ? pilih : p.keuangan.rab.filter((x) => !/honor/i.test(x.kategori || ''))); }
    if (jenis === 'nota') teks = MAS.prompt.bacaNota();
    return teks;
  };
  A.uraiIdeasi = async () => { const p = S.p(); const h = MAS.prompt.uraiIdeasi(p.ideasi.jawaban); p.ideasi.kandidat = h.kandidat; p.ideasi.peta = h.peta; p.ideasi.rekom = h.rekom; p.ideasi.dipilih = null; if (!p.ideasi.kandidat.length) S.toast('Tidak menemukan "### KANDIDAT". Jawaban disimpan apa adanya; Bapak bisa langsung menyalin ke ringkasan.', true); S.simpanP(p); S.render(); };
  A.pilihKandidat = async (el) => {
    const p = S.p(); const i = Number(el.dataset.x); const k = p.ideasi.kandidat[i]; if (p.kontrak && p.kontrak.versi && !await S.yakin('Kontrak proyek ini sudah dikunci. Memilih konsep lain mengubah dasar penelitiannya. Lanjutkan?')) return; if (!p.judul || /^uji|^\(tanpa/i.test(p.judul) || await S.yakin('Ganti judul proyek dengan judul kandidat?')) p.judul = k.judul;
    p.ideasi.dipilih = i; p.ringkasan = k.isi; p.perkuat = null; p.batasKonsep = null; delete p.uji; const berubah = (k.metode && k.metode !== p.kartu.metode) || (k.jenisKual && k.jenisKual !== p.kartu.jenisKual); if (k.metode) p.kartu.metode = k.metode; if (p.kartu.metode === 'kualitatif' && k.jenisKual) p.kartu.jenisKual = k.jenisKual;
    if (berubah && !p.unit.some((u) => u.draf)) p.unit = MAS.proyek.bentukUnit(p, S.bank.templat); S.simpanP(p); S.toast(berubah ? `Konsep dipilih. Metode proyek menjadi ${D.METODE[p.kartu.metode].nama}.` : 'Konsep dipilih.'); S.render(); if (p.jenis !== 'buku' && S.tersambung) A.kerjakan({ dataset: { x: 'uji', asal: 'salinPrompt' } });
  };

  // ------------------------------------------------------------------
  // REFERENSI
  // ------------------------------------------------------------------
  T.referensi = (p) => {
    MAS.rujukan.rapikanRencana(p);
    const R = MAS.rujukan; const kueri = [p.judul, p.kartu.topik, (p.kartu.bidang || []).join(' '), p.ringkasan].join(' ');
    const sar = MAS.indeks.menyaring(p, S.bank); const saran = MAS.pustaka.saran(S.bank.pustaka.filter((r) => MAS.indeks.boleh(p, r, S.bank)), kueri, p.pustaka, 20); const daftar = pool(p);
    const ren = p.rencanaRef || []; const cak = R.cakupan(p, S.bank);
    const art = R.artikel(p); const batch = S.batchScite(p);
    const unitKode = (kode) => p.unit.find((x) => R.butuh(p, x) && R.cocokKode(kode, R.kodeUnit(p, x))); const tunggu = (x) => { const u = unitKode(x.kode); return x.status !== 'diimpor' && u && R.menungguHasil(p, u); }; const adaHasil = R.adaHasil(p); const lamaSatu = art && ren.length && ren.every((x) => /^[A-Z]$/.test(x.kode));
    const judulUnit = (kode) => { const u = unitKode(kode); return u ? (R.namaUnit ? R.namaUnit(p, u) : u.judul) : ''; };
    const lenc = { cukup: 'hijau', kurang: 'kuning', kosong: 'merah', 'menunggu hasil': 'abu' };
    return `${S.panelImpor(p)}${S.panelSaring(p, daftar)}${S.panelUnik(p)}${S.panelHubung(p)}${S.panelScite ? S.panelScite(p) : ''}<div class="kartu"><h3>1. Rencana referensi</h3><p class="kecil">${art ? 'Beberapa pertanyaan pendek per bagian, dari umum ke khusus. ' + (MAS.konsep.tinjauan(p) ? 'Referensi bagian sintesis datang dari tab Telaah, jadi tidak dicari di sini.' : 'Hasil dan pembahasan disusun belakangan, dari hipotesis yang terbukti dan yang tidak.') : `Satu pertanyaan per subbab yang memerlukan sitasi (${R.unitButuh(p).length} subbab).`} ${S.scite ? 'Setelah rencana ada, tombol pencarian muncul di atas kotak ini.' : 'Bila Scite menjawab "unable to find any relevant sources", tekan <b>Longgarkan</b> lalu salin lagi.'}</p>${lamaSatu ? '<div class="spanduk peringatan">Rencana ini masih versi lama: satu pertanyaan per bagian. Susun ulang untuk mendapat lebih banyak referensi. Referensi yang sudah diimpor tetap terhubung.</div>' : ''}
      ${p.ringkasan ? '' : '<div class="spanduk peringatan">Ringkasan proyek belum dikunci (tab Ideasi). Rencana tetap bisa dibuat, tetapi akan lebih tajam setelah ringkasan ada.</div>'}
      <div class="baris"><button class="utama" data-a="salinRencana" data-fase="awal">Salin prompt rencana referensi</button>${art && adaHasil ? '<button class="utama" data-a="salinRencana" data-fase="hasil">Salin prompt rencana hasil dan pembahasan</button>' : ''}${batch.map((bt, i) => `<button class="salin-scite" data-a="salinBatch" data-i="${i}">Salin batch Scite ${i + 1} (${bt.map((x) => x.kode).join(', ')})</button>`).join('')}</div>${art && !adaHasil ? '<label class="baris kecil" style="font-weight:400;margin-top:6px"><input type="checkbox" data-ganti="hasilSiap"> Rencana hasil dan pembahasan terbuka setelah tabel analisis masuk Registri. Centang bila ingin menyusunnya sekarang.</label>' : ''}
      <div class="manual"><textarea data-p="rencanaJawaban" style="min-height:70px;margin-top:8px" placeholder="Tempel jawaban Claude untuk rencana referensi">${esc(p.rencanaJawaban || '')}</textarea><button class="kecil" data-a="terapkanRencana" style="margin-top:4px">Terapkan rencana</button></div>
      ${ren.length ? `<div style="overflow:auto;margin-top:8px"><table class="data"><tr><th>Kode</th><th>Bagian</th><th>Pertanyaan terarah</th><th>Boolean query</th><th>Pustaka Global</th><th>Status</th><th></th></tr>${ren.map((x, i) => { const kg = R.kandidatGlobal(p, x, S.bank); return `<tr><td><b>${esc(x.kode)}</b></td><td class="kecil">${esc(judulUnit(x.kode))}</td><td>${esc(R.tanya(x))}${x.longgar ? ' <span class="lencana kuning">versi umum</span>' : ''}<div class="baris" style="margin-top:4px">${S.scite && !tunggu(x) ? `<button class="kecil" data-a="cariSciteSatu" data-i="${i}">Cari di Scite</button>` : ''}<button class="kecil salin-scite" data-a="salinSatu" data-i="${i}">Salin</button><button class="kecil" data-a="longgarkan" data-i="${i}">${x.longgar ? 'Kembali ke semula' : 'Longgarkan'}</button></div></td><td><code style="font-size:11.5px">${esc(x.boolean)}</code> <button class="kecil" data-a="salinIsi" data-x="${esc(x.boolean)}">Salin</button></td><td>${kg.length ? `${kg.length} kandidat <button class="kecil" data-a="masukkanGlobal" data-i="${i}">Masukkan</button>` : '<span class="kecil">-</span>'}</td><td><span class="lencana ${x.status === 'diimpor' ? 'hijau' : 'abu'}">${x.status === 'diimpor' ? 'diimpor' : tunggu(x) ? 'menunggu hasil' : x.dicari ? 'sudah dicari' : 'belum'}</span></td><td style="white-space:nowrap"><span class="salin-scite"><button class="kecil" data-a="bukaTempelScite" data-kode="${esc(x.kode)}">Tempel hasil</button><br><button class="kecil" data-a="imporScite" data-x="${p.id}" data-kode="${esc(x.kode)}" style="margin-top:4px">Impor berkas</button></span></td></tr>${(S.ui.bukaTempel || {})[x.kode.replace(/\./g, '_')] ? `<tr><td></td><td colspan="6"><textarea data-ui="tempelScite.${esc(x.kode.replace(/\./g, '_'))}" style="min-height:110px" placeholder="Tempel seluruh jawaban Scite untuk ${esc(x.kode)}, termasuk daftar References di bawahnya.">${esc((S.ui.tempelScite || {})[x.kode.replace(/\./g, '_')] || '')}</textarea><div class="baris" style="margin-top:6px"><button class="kecil utama" data-a="tempelScite" data-x="${p.id}" data-kode="${esc(x.kode)}">Proses tempelan ${esc(x.kode)}</button><button class="kecil" data-a="bukaTempelScite" data-kode="${esc(x.kode)}">Tutup</button></div></td></tr>` : ''}`; }).join('')}</table></div>` : ''}</div>
    <div class="kartu"><h3>2. Peta cakupan</h3><p class="kecil">Unik = tiap referensi dihitung untuk satu bagian saja, jadi jumlahnya sama dengan entri di Daftar Pustaka. Status mengikuti kolom ini. Tersedia = semua yang terhubung, boleh dipakai di beberapa bagian.</p>${cak.length ? `<div style="overflow:auto"><table class="data"><tr><th>Kode</th><th>Bagian</th><th>Kuota</th><th>Unik</th><th>Tersedia</th><th>Dipilih</th><th>Disitasi</th><th>Status</th><th></th></tr>${cak.map((c) => `<tr><td>${esc(c.kode)}</td><td>${esc(R.namaUnit ? R.namaUnit(p, c.u) : c.u.judul)}</td><td>${c.kuota}</td><td><b>${c.unik}</b></td><td>${c.tersedia}${c.tersaring ? `<div class="kecil">+${c.tersaring} tersaring</div>` : ''}</td><td>${c.dipilih}</td><td>${c.dipakai}</td><td><span class="lencana ${lenc[c.status]}">${c.status}</span></td><td>${c.status !== 'cukup' && !c.tunggu ? `${S.scite ? `<button class="kecil" data-a="cariSciteUnit" data-u="${c.u.id}">Cari tambahan</button>` : ''}<button class="kecil salin-scite" data-a="salinSusulan" data-u="${c.u.id}">Prompt susulan</button>` : ''}</td></tr>`).join('')}</table></div>${p.jenis === 'buku' ? `<div class="kecil" style="margin-top:6px">${[...new Set(cak.map((c) => c.u.nomorBab))].map((n) => { const x = cak.filter((c) => c.u.nomorBab === n); const dp = x.reduce((s2, c) => s2 + c.dipilih, 0); return `Bab ${n}: ${dp}/${p.kartu.refPerBab || 12} dipilih${dp > (Number(p.kartu.refPerBab) || 12) ? ' <span class="lencana kuning">melebihi kuota</span>' : ''}`; }).join(' • ')}</div>` : ''}` : '<p class="kosong">Belum ada bagian yang membutuhkan referensi.</p>'}</div>
    <div class="kartu baris"><button data-a="imporScite" data-x="${p.id}">Impor output Scite (kode dibaca dari judul jawaban)</button><span class="kecil">${daftar.length} referensi di proyek.</span></div>
      ${saran.length ? `<details class="kartu"><summary>Saran lain dari Pustaka Global (${saran.length})</summary><table class="data">${saran.map((x) => `<tr><td style="white-space:nowrap">${esc(x.r.kunci)}</td><td>${esc(x.r.judul)}<div class="kecil">${esc(x.r.jurnal)} • cocok: ${x.kena.map(esc).join(', ')}</div></td><td><button class="kecil" data-a="tambahKePool" data-x="${esc(x.r.id)}">Setujui</button></td></tr>`).join('')}</table></details>` : ''}
      <div class="kartu"><h3>Kumpulan referensi proyek</h3>${sar ? '<p class="kecil">Baris yang pudar tersaring: tidak dikirim ke Claude, tetapi tetap tersimpan.</p>' : ''}${daftar.length ? `<table class="data"><tr><th>Sitasi</th><th>Judul</th><th>Indeks</th><th>Kode</th><th></th></tr>${daftar.map((r) => `<tr class="${MAS.indeks.boleh(p, r, S.bank) ? '' : 'tersaring'}"><td style="white-space:nowrap">${esc(r.kunci)}${r.teoriBesar ? ' <span class="lencana">teori besar</span>' : ''}</td><td>${esc(r.judul)}<div class="kecil">${esc(r.jurnal)}</div></td><td>${S.selIndeks(r)}${sar && MAS.indeks.status(r) === 'buku' ? `<label class="baris kecil" style="font-weight:400"><input type="checkbox" data-ganti="izinRef" data-x="${esc(r.id)}" ${(p.refIzin || []).includes(r.id) ? 'checked' : ''}> izinkan di artikel ini</label>` : ''}</td><td>${R.kodeRef(p, r).map((k) => `<span class="lencana">${esc(k)}</span>`).join('')}</td><td><button class="kecil bahaya" data-a="keluarkanPool" data-x="${esc(r.id)}">Keluarkan</button></td></tr>`).join('')}</table>` : '<p class="kosong">Belum ada. Jalankan rencana referensi lalu impor hasil Scite.</p>'}</div>`;
  };
  S.panelSaring = (p, daftar) => {
    const aktif = p.kartu.saringScopus == null ? p.jenis === 'artikel' : !!p.kartu.saringScopus; const ada = MAS.indeks.ada(S.bank); const h = S.hitungIndeks(daftar); const lolos = daftar.filter((r) => MAS.indeks.boleh(p, r, S.bank)).length; const t = MAS.proyek.templat(S.bank.templat, p.kartu.target) || {}; const min = ((t.aturan || {}).referensi || {}).min;
    return `<div class="kartu"><label class="baris" style="margin:0"><input type="checkbox" data-ganti="gantiSaring" ${aktif ? 'checked' : ''}> Hanya referensi Scopus untuk menulis proyek ini</label>${!aktif ? '<div class="kecil">Semua referensi di kumpulan proyek boleh dipakai.</div>' : !ada ? '<div class="spanduk peringatan">Saringan belum bekerja karena daftar jurnal belum diunggah. <a href="#/bank/pustaka">Unggah daftar SCImago</a> cukup sekali.</div>' : `<div class="kecil" style="margin-top:4px"><b>${lolos}</b> dari ${daftar.length} referensi lolos${min ? ` (jurnal target meminta minimal ${min})` : ''}. Tersaring: ${h.bukan} bukan Scopus, ${h.belum + h['']} belum pasti, ${daftar.filter((r) => MAS.indeks.status(r) === 'buku' && !(p.refIzin || []).includes(r.id)).length} buku atau sumber resmi yang belum diizinkan. Q1 dan Q2 didahulukan.</div>${min && lolos < min ? `<div class="spanduk peringatan">Kurang ${min - lolos} referensi Scopus. Lihat bagian yang kurang di Peta cakupan, lalu pakai "${S.scite ? 'Cari tambahan' : 'Prompt susulan'}".</div>` : ''}`}</div>`;
  };
  S.panelImpor = (p) => { const l = S.ui.laporImpor; if (!l || l.pid !== p.id) return ''; return `<div class="kartu"><div class="baris" style="justify-content:space-between"><h3>Hasil impor</h3><button class="kecil" data-a="tutupLapor">Tutup</button></div><p>${l.total} referensi dibaca${l.lolos < l.total ? `, ${l.lolos} boleh dipakai menulis` : ''}.</p>${l.bagian.length ? `<p>${l.bagian.map((x) => `<span class="lencana">${esc(x.kode)}</span> ${esc(x.judul)}: <b>${x.n}</b>`).join(' &nbsp; ')}</p><p class="kecil">Bagian yang belum punya pilihan sudah dipilihkan sesuai kuota. Ubah kapan saja di tab Naskah.</p>` : '<div class="spanduk peringatan">Kode bagian tidak ditemukan di berkas ini. Hubungkan referensinya lewat kotak "Belum terhubung" di bawah.</div>'}</div>`; };
  A.tutupLapor = async () => { S.ui.laporImpor = null; S.render(); };
  S.panelHubung = (p) => {
    const a = MAS.rujukan.belumTerhubung(p, S.bank); const un = MAS.rujukan.unitButuh(p); const kode = [...new Map(un.map((u) => [MAS.rujukan.kodeUnit(p, u), u.judul])).entries()]; const kosong = un.filter((u) => !u.draf && !(u.refPilih || []).length && MAS.rujukan.kandidat(p, u, S.bank).terpetakan.length).length; if (!a.length && !kosong) return ''; const pl = (S.ui.hubung = S.ui.hubung || {}); const siap = a.filter((x) => x.kode || pl[x.r.id]).length; const L = 40;
    return `<div class="kartu">${a.length ? `<h3>Belum terhubung ke bagian mana pun <span class="lencana kuning">${a.length}</span></h3><p class="kecil">Saran dibuat dari kecocokan kata dengan rencana referensi, jadi bisa keliru. Periksa sekilas, ubah bila perlu, lalu setujui.</p><div style="overflow:auto;max-height:420px"><table class="data"><tr><th>Referensi</th><th>Bagian</th></tr>${a.slice(0, L).map((x) => { const v = pl[x.r.id] == null ? x.kode : pl[x.r.id]; return `<tr><td>${esc(x.r.kunci)}<div class="kecil">${esc(x.r.judul)}</div></td><td><select data-ganti="aturHubung" data-x="${esc(x.r.id)}" aria-label="Bagian" style="width:auto"><option value="">lewati</option>${kode.map(([k, j]) => `<option value="${esc(k)}" ${v === k ? 'selected' : ''}>${esc(k)}: ${esc(j)}</option>`).join('')}</select></td></tr>`; }).join('')}</table></div>${a.length > L ? `<p class="kecil">Menampilkan ${L} pertama; sisanya muncul setelah ini disetujui.</p>` : ''}<button class="utama" style="margin-top:8px" data-a="setujuiHubung">Hubungkan ${Math.min(siap, L)} referensi dan pilihkan</button>` : `<h3>Referensi siap dipilihkan</h3><p class="kecil">${kosong} bagian sudah punya referensi terhubung tetapi belum ada yang dipilih.</p><button class="utama" data-a="pilihkanSemua">Pilihkan sesuai kuota</button>`}</div>`;
  };
  A.aturHubung = async (el) => { S.ui.hubung = S.ui.hubung || {}; S.ui.hubung[el.dataset.x] = el.value; };
  A.setujuiHubung = async () => { const p = S.p(); const pl = S.ui.hubung || {}; let n = 0; MAS.rujukan.belumTerhubung(p, S.bank).slice(0, 40).forEach((x) => { const k = pl[x.r.id] == null ? x.kode : pl[x.r.id]; if (k) { MAS.rujukan.petakan(p, x.r.id, k); n++; } }); S.ui.hubung = {}; const b = MAS.rujukan.pilihkan(p, S.bank); S.simpanP(p); S.toast(`${n} referensi dihubungkan; ${b} bagian dipilihkan.`); S.render(); };
  A.pilihkanSemua = async () => { const p = S.p(); const n = MAS.rujukan.pilihkan(p, S.bank); S.simpanP(p); S.toast(`${n} bagian dipilihkan.`); S.render(); };
  S.panelUnik = (p) => {
    if (!MAS.rujukan.artikel(p)) return ''; const x = MAS.rujukan.unik(p, S.bank); const rr = ((MAS.proyek.templat(S.bank.templat, p.kartu.target) || {}).aturan || {}).referensi || {}; const min = rr.min || 0; const lengkap = x.bagian === x.dari && x.dari > 0; const st = !x.unik ? 'abu' : min && x.unik < min ? 'kuning' : 'hijau';
    return `<div class="kartu"><b>Perkiraan Daftar Pustaka: <span class="lencana ${st}">${x.unik} referensi unik</span></b>${min ? ` <span class="kecil">sasaran ${min} sampai ${rr.max || '-'}</span>` : ''}<div class="kecil" style="margin-top:4px">${x.unik ? `Dari ${x.total} pilihan di ${x.bagian} dari ${x.dari} bagian. Referensi yang dipakai di beberapa bagian dihitung satu.` : 'Belum ada referensi yang dipilih. Pilih per bagian di tab Naskah.'}${lengkap && min && x.unik < min ? ` <b>Kurang ${min - x.unik}.</b> Ganti sebagian pilihan yang berulang di tab Naskah, atau cari tambahan lewat Peta cakupan.` : ''}</div></div>`;
  };
  A.gantiSaring = async (el) => { const p = S.p(); p.kartu.saringScopus = el.checked; p.unit.forEach((u) => { if (u.draf) MAS.proyek.periksaUnit(p, u, S.bank); }); S.simpanP(p); S.render(); };
  A.izinRef = async (el) => { const p = S.p(); p.refIzin = (p.refIzin || []).filter((x) => x !== el.dataset.x).concat(el.checked ? [el.dataset.x] : []); p.unit.forEach((u) => { if (u.draf) MAS.proyek.periksaUnit(p, u, S.bank); }); S.simpanP(p); S.render(); };
  A.salinIsi = (el) => S.salin(el.dataset.x);
  // batch 4 pertanyaan; yang menunggu hasil tidak ikut
  S.batchScite = (p) => { const R = MAS.rujukan; const b = (p.rencanaRef || []).filter((x) => { if (x.status === 'diimpor') return false; const u = R.unitButuh(p).find((z) => R.cocokKode(x.kode, R.kodeUnit(p, z))); return !u || !R.menungguHasil(p, u); }); const out = []; for (let i = 0; i < b.length; i += 4) out.push(b.slice(i, i + 4)); return out; };
  A.salinRencana = async (el) => { const p = S.p(); S.salin(MAS.rujukan.promptRencana(p, S.bank, S.bank.tim, el.dataset.fase), 'Prompt rencana referensi disalin.'); };
  A.salinSatu = async (el) => S.salin(MAS.rujukan.promptSatu(S.p().rencanaRef[Number(el.dataset.i)]), 'Pertanyaan disalin. Tempel ke Scite Assistant.');
  A.longgarkan = async (el) => { const p = S.p(); const x = p.rencanaRef[Number(el.dataset.i)]; x.longgar = !x.longgar; S.simpanP(p); if (x.longgar) S.salin(MAS.rujukan.promptSatu(x), 'Versi umum disalin. Tempel ke Scite Assistant.'); S.render(); };
  A.hasilSiap = async (el) => { const p = S.p(); p.hasilSiap = el.checked; S.simpanP(p); S.render(); };
  A.terapkanRencana = async () => { const p = S.p(); const r = MAS.rujukan.uraiRencana(p.rencanaJawaban || '', p); if (!r.length) { S.toast('Tidak menemukan baris "### KODE" berisi Pertanyaan/Boolean.', true); return; } MAS.rujukan.gabungRencana(p, r); S.simpanP(p); S.toast(`${r.length} kebutuhan referensi disimpan.`); S.render(); };
  A.salinBatch = async (el) => { const p = S.p(); S.salin(MAS.rujukan.promptBatch(S.batchScite(p)[Number(el.dataset.i)] || []), 'Batch disalin. Tempel ke Scite Assistant, lalu impor hasilnya.'); };
  A.salinSusulan = async (el) => { const p = S.p(); const u = p.unit.find((x) => x.id === el.dataset.u); S.ui.susulan = S.ui.susulan || {}; const ke = S.ui.susulan[u.id] || 0; S.ui.susulan[u.id] = ke + 1; S.salin(MAS.rujukan.promptSusulan(p, u, ke), 'Prompt susulan disalin. Tekan lagi untuk pertanyaan lain. Tempel atau impor hasilnya di baris kode ini (tab Referensi).'); };
  A.masukkanGlobal = async (el) => { const p = S.p(); const x = p.rencanaRef[Number(el.dataset.i)]; const kg = MAS.rujukan.kandidatGlobal(p, x, S.bank); kg.forEach((r) => { if (!p.pustaka.includes(r.id)) p.pustaka.push(r.id); MAS.rujukan.petakan(p, r.id, x.kode); }); S.simpanP(p); S.toast(`${kg.length} referensi dari Pustaka Global masuk untuk ${x.kode}.`); S.render(); };
  A.tambahKePool = async (el) => { const p = S.p(); if (!p.pustaka.includes(el.dataset.x)) p.pustaka.push(el.dataset.x); S.simpanP(p); S.render(); };
  A.keluarkanPool = async (el) => { const p = S.p(); p.pustaka = p.pustaka.filter((x) => x !== el.dataset.x); S.simpanP(p); S.render(); };

  // ------------------------------------------------------------------
  // REGISTRI
  // ------------------------------------------------------------------
  T.registri = (p) => {
    const r = p.registri; const met = D.METODE[p.kartu.metode]; const cek = MAS.registri.cekUji(r, met ? met.ambang : null).concat(MAS.mutu.tabel(r)); const hs = MAS.registri.ringkasHipotesis(r);
    const tunggu = MAS.registri.menunggu(r);
    return `${tunggu.length ? `<div class="kartu" style="border-left:4px solid #d9a400"><h3>Menunggu diisi (${tunggu.length})</h3><p class="kecil">Tabel dan gambar yang diminta naskah tetapi belum ada isinya. Isi di sini atau di tab Naskah pada bagian terkait.</p><table class="data">${tunggu.map((it) => S.barisKebutuhan(p, it, true)).join('')}</table></div>` : ''}<div class="kartu"><h3>Tabel hasil (${r.tabel.length})</h3><p class="kecil">${p.jenis === 'buku' ? 'Untuk buku ajar: tempel output SPSS/EViews/SmartPLS/Stata per bab dan isi kolom Bab, supaya interpretasi tiap bab hanya memakai outputnya sendiri. ' : ''}Tempel output EViews/Stata (teks), atau unggah ekspor Excel/CSV SmartPLS. Di naskah, tabel ditempatkan dengan baris [TABEL T1]. Dashboard yang membuat tabel Word-nya.</p>
      <div class="kisi k2"><div><textarea data-ui="tempelTabel" placeholder="Tempel tabel (dipisah tab, |, ;, atau dua spasi)">${esc(S.ui.tempelTabel || '')}</textarea><div class="baris" style="margin-top:6px"><input type="text" data-ui="judulTabel" placeholder="Judul tabel" value="${esc(S.ui.judulTabel || '')}" style="max-width:280px">${p.jenis === 'buku' ? `<input type="number" data-ui="babTabel" placeholder="Bab" value="${esc(S.ui.babTabel || '')}" style="max-width:80px">` : ''}<button class="utama" data-a="tambahTabel">Tambah dari tempelan</button><button data-a="unggahTabel">Unggah XLSX/CSV</button></div></div>
      <div class="kecil">Ambang yang diperiksa untuk metode ini: ${(met && met.ambang.length ? met.ambang : ['p']).map((k) => esc((D.AMBANG[k] || {}).nama || k)).join(', ')}. Ubah di Bank Aturan.</div></div>
      ${r.tabel.map((t, i) => `<details style="margin-top:10px"><summary>${esc(t.id)}: ${esc(t.judul || '(tanpa judul)')} <span class="kecil">${t.baris.length} baris</span></summary><div class="kisi k3" style="margin:6px 0"><div><label>Judul</label><input type="text" data-p="registri.tabel.${i}.judul" value="${esc(t.judul)}"></div><div><label>Sumber</label><input type="text" data-p="registri.tabel.${i}.sumber" value="${esc(t.sumber)}"></div><div><label>Catatan (bintang, singkatan)</label><input type="text" data-p="registri.tabel.${i}.catatan" value="${esc(t.catatan)}"></div>${p.jenis === 'buku' ? `<div><label>Bab</label><input type="number" data-p="registri.tabel.${i}.bab" value="${esc(t.bab || '')}"></div><div><label>Jenis</label><select data-p="registri.tabel.${i}.jenis"><option value="output">Output perangkat lunak</option><option value="dataset" ${t.jenis === 'dataset' ? 'selected' : ''}>Dataset</option><option value="lain" ${t.jenis === 'lain' ? 'selected' : ''}>Tabel lain</option></select></div>` : ''}</div><div style="overflow:auto"><table class="data">${t.baris.map((b, j) => '<tr>' + b.map((c) => (j < t.kepala ? '<th>' : '<td>') + esc(c)).join('') + '</tr>').join('')}</table></div><button class="kecil bahaya" data-a="hapusReg" data-x="tabel" data-i="${i}" style="margin-top:6px">Hapus tabel</button></details>`).join('')}</div>
      <div class="kartu"><h3>Pemeriksaan tabel: ambang uji, bintang, tanda, salah salin ${S.lencanaTemuan(cek)}</h3>${S.htmlTemuan(cek)}</div>
      ${p.jenis !== 'buku' ? `<div class="kartu"><h3>Hipotesis</h3><p class="kecil">Keputusan diambil otomatis dari sel registri (koefisien dan p atau bintang). Dirumuskan sebelum hasil keluar.</p><table class="data"><tr><th>ID</th><th>Pernyataan</th><th>Arah</th><th>Tabel</th><th>Label baris</th><th>Kolom koef.</th><th>Kolom p</th><th>Keputusan</th><th></th></tr>${hs.map((h, i) => `<tr><td><input type="text" data-p="registri.hipotesis.${i}.id" value="${esc(h.id)}" style="width:50px"></td><td><input type="text" data-p="registri.hipotesis.${i}.pernyataan" value="${esc(h.pernyataan)}"></td><td><select data-p="registri.hipotesis.${i}.arah" data-render="1">${['+', '-', '≠'].map((a) => `<option ${h.arah === a ? 'selected' : ''}>${a}</option>`).join('')}</select></td><td><select data-p="registri.hipotesis.${i}.tabel" data-render="1"><option value="">-</option>${r.tabel.map((t) => `<option ${h.tabel === t.id ? 'selected' : ''}>${t.id}</option>`).join('')}</select></td><td><input type="text" data-p="registri.hipotesis.${i}.baris" value="${esc(h.baris || '')}" data-render="1"></td><td><input type="text" data-p="registri.hipotesis.${i}.kolKoef" value="${esc(h.kolKoef || '')}" data-render="1"></td><td><input type="text" data-p="registri.hipotesis.${i}.kolP" value="${esc(h.kolP || '')}" data-render="1"></td><td><span class="lencana ${/^didukung/.test(h.status) ? 'hijau' : 'abu'}">${esc(h.status)}</span></td><td><button class="kecil bahaya" data-a="hapusReg" data-x="hipotesis" data-i="${i}">×</button></td></tr>`).join('')}</table><button class="kecil" data-a="tambahReg" data-x="hipotesis" style="margin-top:6px">+ Hipotesis</button></div>` : ''}
      <div class="kartu"><h3>Nilai kunci</h3><p class="kecil">Angka penting di luar tabel (misalnya skor kesiapan, jumlah informan). Dipakai untuk kartu angka policy brief dan poster.</p><table class="data"><tr><th>ID</th><th>Label</th><th>Nilai</th><th>Satuan</th><th>Sumber</th><th></th></tr>${r.nilai.map((n, i) => `<tr><td>${esc(n.id)}</td><td><input type="text" data-p="registri.nilai.${i}.label" value="${esc(n.label)}"></td><td><input type="text" data-p="registri.nilai.${i}.nilai" value="${esc(n.nilai)}"></td><td><input type="text" data-p="registri.nilai.${i}.satuan" value="${esc(n.satuan || '')}"></td><td><input type="text" data-p="registri.nilai.${i}.sumber" value="${esc(n.sumber || '')}"></td><td><button class="kecil bahaya" data-a="hapusReg" data-x="nilai" data-i="${i}">×</button></td></tr>`).join('')}</table><button class="kecil" data-a="tambahReg" data-x="nilai" style="margin-top:6px">+ Nilai</button></div>
      <div class="kartu"><h3>Gambar (${r.gambar.length})</h3><p class="kecil">Tempatkan di naskah dengan baris [GAMBAR GBR-1]. Tanpa unggahan, ekspor membuat kotak placeholder.</p><div class="baris"><button data-a="unggahGambar">Unggah gambar</button><button data-a="tambahReg" data-x="gambar">+ Placeholder</button></div>
      <table class="data" style="margin-top:8px"><tr><th>ID</th><th></th><th>Judul</th><th>Sumber</th><th>Keterangan isi</th><th></th></tr>${r.gambar.map((g, i) => `<tr><td>${esc(g.id)}</td><td>${g.data ? `<img src="${g.data}" style="max-height:48px">` : '<span class="lencana abu">placeholder</span>'}</td><td><input type="text" data-p="registri.gambar.${i}.judul" value="${esc(g.judul || '')}"></td><td><input type="text" data-p="registri.gambar.${i}.sumber" value="${esc(g.sumber || '')}"></td><td><input type="text" data-p="registri.gambar.${i}.keterangan" value="${esc(g.keterangan || '')}"></td><td><button class="kecil" data-a="gantiGambar" data-i="${i}">Unggah</button> <button class="kecil bahaya" data-a="hapusReg" data-x="gambar" data-i="${i}">×</button></td></tr>`).join('')}</table></div>
      ${p.jenis === 'riset' || p.jenis === 'pkm' ? `<div class="kartu"><h3>Rekomendasi (kode R-n)</h3><p class="kecil">Kode yang sama dipakai di laporan, ringkasan eksekutif, dan semua versi policy brief.</p><table class="data"><tr><th>Kode</th><th>Judul</th><th>Isi singkat</th><th></th></tr>${r.rekomendasi.map((x, i) => `<tr><td>${esc(x.id)}</td><td><input type="text" data-p="registri.rekomendasi.${i}.judul" value="${esc(x.judul)}"></td><td><input type="text" data-p="registri.rekomendasi.${i}.isi" value="${esc(x.isi || '')}"></td><td><button class="kecil bahaya" data-a="hapusReg" data-x="rekomendasi" data-i="${i}">×</button></td></tr>`).join('')}</table><button class="kecil" data-a="tambahReg" data-x="rekomendasi" style="margin-top:6px">+ Rekomendasi</button></div>` : ''}`;
  };
  A.tambahTabel = async () => { const p = S.p(); const hb = U.bersihTabel(S.ui.tempelTabel || ''); const rows = hb.baris; if (!rows.length) { S.toast('Tempelan kosong.', true); return; } const tb = MAS.registri.buatTabel(p.registri, rows, { judul: S.ui.judulTabel || hb.judul || '', bab: p.jenis === 'buku' ? (Number(S.ui.babTabel) || '') : '' }); if (p.jenis === 'buku') tb.jenis = 'output'; S.ui.tempelTabel = ''; S.ui.judulTabel = ''; S.simpanP(p); S.render(); };
  const sumberTabel = (p, nama) => (p.kartu.bahasa === 'id' ? 'Diolah dari ' + nama : "Authors' own work"); // nama berkas tidak ikut ke naskah Inggris
  A.unggahTabel = async () => {
    const p = S.p(); const [f] = await S.pilihBerkas('.xlsx,.xls,.csv'); if (!f) return;
    const buf = await S.bacaBerkas(f); let h = MAS.registri.dariLembar(new Uint8Array(buf));
    if (h.lembar.length > 1) { const nm = await S.isian('Lembar mana? ' + h.lembar.join(', '), h.lembar[0]); if (!nm) return; h = MAS.registri.dariLembar(new Uint8Array(buf), nm); }
    MAS.registri.buatTabel(p.registri, h.baris, { judul: f.name.replace(/\.[^.]+$/, ''), sumber: sumberTabel(p, f.name) }); S.simpanP(p); S.render();
  };
  A.tambahReg = async (el) => {
    const p = S.p(); const r = p.registri; const k = el.dataset.x;
    if (k === 'nilai') r.nilai.push({ id: MAS.registri.idBaru(r, 'N', 'nilai'), label: '', nilai: '', satuan: '' });
    if (k === 'gambar') r.gambar.push({ id: MAS.registri.idBaru(r, 'GBR-', 'gambar'), judul: '', sumber: '', keterangan: '' });
    if (k === 'rekomendasi') r.rekomendasi.push({ id: MAS.registri.idBaru(r, 'R-', 'rekomendasi'), judul: '', isi: '' });
    if (k === 'hipotesis') r.hipotesis.push({ id: MAS.registri.idBaru(r, 'H', 'hipotesis'), pernyataan: '', arah: '+', tabel: '', baris: '', kolKoef: '', kolP: '' });
    S.simpanP(p); S.render();
  };
  A.hapusReg = async (el) => { const p = S.p(); if (!await S.yakin('Hapus item registri ini?')) return; p.registri[el.dataset.x].splice(Number(el.dataset.i), 1); S.simpanP(p); S.render(); };
  A.unggahGambar = async () => { const p = S.p(); const fs = await S.pilihBerkas('image/*', true); for (const f of fs) { const g = await S.kecilkanGambar(await S.bacaBerkas(f, 'url'), 2000); p.registri.gambar.push({ id: MAS.registri.idBaru(p.registri, 'GBR-', 'gambar'), judul: f.name.replace(/\.[^.]+$/, ''), sumber: '', keterangan: '', data: g.data, w: g.w, h: g.h }); } S.simpanP(p); S.render(); };
  A.gantiGambar = async (el) => { const p = S.p(); const [f] = await S.pilihBerkas('image/*'); if (!f) return; const g = await S.kecilkanGambar(await S.bacaBerkas(f, 'url'), 2000); Object.assign(p.registri.gambar[Number(el.dataset.i)], { data: g.data, w: g.w, h: g.h }); S.simpanP(p); S.render(); };

  // ------------------------------------------------------------------
  // OUTLINE / STRUKTUR
  // ------------------------------------------------------------------
  T.outline = (p) => {
    const pr = MAS.prompt.outline(p, S.ctxPrompt(p));
    return `<div class="kisi k2"><div class="kartu"><h3>Prompt ${p.jenis === 'buku' ? 'struktur buku' : 'outline'}</h3><p class="kecil hanya-sambung">Claude menyusun kerangka tiap bagian dari ringkasan dan Kontrak Naskah.</p><div class="prompt manual">${esc(pr)}</div><button class="utama" style="margin-top:8px" data-a="salinPrompt" data-x="outline">Salin prompt</button></div>
      <div class="kartu manual"><h3>Tempel jawaban</h3><textarea data-p="outlineJawaban" style="min-height:200px">${esc(p.outlineJawaban || '')}</textarea><button style="margin-top:6px" data-a="terapkanOutline">Terapkan ke bagian</button>${p.jenis === 'buku' ? '<div class="kecil">Untuk buku, struktur bab dan subbab akan dibentuk ulang (draf yang judulnya sama dipertahankan).</div>' : ''}</div></div>
      ${p.jenis === 'buku' && p.kartu.jenisBuku === 'ajar' ? `<div class="kartu"><h3>Perangkat lunak & sumber data per bab</h3><table class="data"><tr><th>Bab</th><th>Perangkat lunak</th><th>Sumber data</th></tr>${p.unit.filter((u) => u.pembukaBab).map((b) => `<tr><td>${b.nomorBab}. ${esc(b.judul)}</td><td>${Object.entries(MAS.prompt.versiPerangkat(p)).map(([id, nm]) => `<span class="chip ${(b.perangkat || []).includes(id) ? 'pilih' : ''}" data-a="chipPerangkat" data-u="${b.id}" data-x="${id}">${esc(nm)}</span>`).join('')}</td><td><select data-ganti="sumberDataBab" data-u="${b.id}" style="width:auto"><option value="claude">Dibuat Claude</option><option value="bapak" ${b.sumberData === 'bapak' ? 'selected' : ''}>Data Bapak</option></select></td></tr>`).join('')}</table></div>` : ''}
      <div class="kartu"><h3>Outline per bagian</h3>${MAS.proyek.unitAktif(p).filter((u) => !u.tanpaDraf).map((u) => `<div style="margin-bottom:8px"><label>${u.level === 2 ? '&nbsp;&nbsp;' : ''}${esc(u.judul)} <span class="kecil">(${u.target || '-'} kata)</span></label><textarea data-p="unit.${indeksUnit(p, u)}.outline" style="min-height:54px">${esc(u.outline || '')}</textarea></div>`).join('')}</div>`;
  };
  A.chipPerangkat = async (el) => { const p = S.p(); const b = p.unit.find((x) => x.id === el.dataset.u); b.perangkat = (b.perangkat || []).includes(el.dataset.x) ? b.perangkat.filter((x) => x !== el.dataset.x) : (b.perangkat || []).concat(el.dataset.x); S.simpanP(p); S.render(); };
  A.terapkanOutline = async () => {
    const p = S.p();
    if (p.jenis === 'buku') {
      const st = MAS.prompt.uraiOutlineBuku(p.outlineJawaban); if (!st.length) { S.toast('Tidak menemukan baris "BAB n | ...".', true); return; }
      p.strukturBuku = st; p.kartu.jumlahBab = st.length; await A.bentukUlang(); return;
    }
    const o = MAS.prompt.uraiOutline(p.outlineJawaban); let n = 0;
    Object.entries(o).forEach(([j, poin]) => { const u = p.unit.find((x) => U.normal(x.judul) === U.normal(j)) || p.unit.find((x) => U.normal(j).includes(U.normal(x.judul)) || U.normal(x.judul).includes(U.normal(j))); if (u) { u.outline = poin.join('\n'); n++; } });
    S.simpanP(p); S.toast(`${n} bagian mendapat outline.`); S.render();
  };

  // ------------------------------------------------------------------
  // NASKAH
  // ------------------------------------------------------------------
  T.naskah = (p) => {
    const aktif = MAS.proyek.unitAktif(p); S.ui.unit = S.ui.unit || {};
    let u = p.unit.find((x) => x.id === S.ui.unit[p.id]) || aktif.find((x) => !x.tanpaDraf); if (!u) return '<div class="kartu kosong">Belum ada bagian. Buka tab Kartu lalu "Bentuk ulang bagian".</div>';
    if (u.tanpaDraf) u = aktif.find((x) => !x.tanpaDraf && x.induk === u.id) || u;
    const nKata = U.kataNaskah(u.draf); const pendek = !!(u.draf && u.target && !u.terpotong && nKata < u.target * 0.75);
    const i = indeksUnit(p, u); const rencana = (u.temuan || []).some((t) => t.kode === 'rencana'); const perlu = (u.temuan || []).filter((t) => !t.dilewati && t.tingkat !== 'abu').length;
    const daftar = aktif.map((x) => x.tanpaDraf ? `<a class="l1h" href="#" data-a="pilihUnit" data-x="${x.id}"><span>${x.nomorBab ? 'BAB ' + x.nomorBab + ' ' : ''}${esc(x.judul)}</span></a>` : `<a href="#" data-a="pilihUnit" data-x="${x.id}" class="${x.id === u.id ? 'aktif' : ''} ${x.level === 2 ? 'l2' : ''}"><span>${x.nomorSub ? x.nomorSub + ' ' : (x.hurufSub ? x.hurufSub + '. ' : (x.pembukaBab ? 'BAB ' + x.nomorBab + ' ' : ''))}${esc(x.judul)}</span><span class="baris" style="gap:4px">${!MAS.tulis.berlaku(p) && (x.temuan || []).filter((t) => t.tingkat === 'merah' && !t.dilewati).length ? `<span class="lencana merah">${(x.temuan || []).filter((t) => t.tingkat === 'merah' && !t.dilewati).length}</span>` : ''}<span class="titik ${x.status}"></span></span></a>`).join('');
    return `<div class="dua"><div class="kartu daftar-unit" style="max-height:82vh;overflow:auto">${daftar}<div class="kecil" style="margin-top:10px">${aktif.filter((x) => x.draf).length}/${aktif.filter((x) => !x.tanpaDraf).length} terisi • ${aktif.reduce((s, x) => s + U.kataNaskah(x.draf), 0).toLocaleString('id-ID')} kata</div></div>
      <div><div class="kartu"><div class="baris" style="justify-content:space-between"><div><h2 style="margin:0">${esc(u.judul)}</h2><div class="kecil">Target ${u.target || '-'} kata • tertulis ${nKata} kata${u.angka ? ' • memakai registri' : ''}${p.tahap ? ' • tahap ' + esc(p.tahap) : ''}${u.draf && u.model ? ' • ditulis ' + esc(u.model) : ''}</div></div>
        <select data-p="unit.${i}.status" style="width:auto"><option value="kosong" ${u.status === 'kosong' ? 'selected' : ''}>kosong</option><option value="draf" ${u.status === 'draf' ? 'selected' : ''}>draf</option><option value="periksa" ${u.status === 'periksa' ? 'selected' : ''}>sedang diperiksa</option><option value="final" ${u.status === 'final' ? 'selected' : ''}>final</option></select></div>
        <div class="baris" style="margin-top:10px"><button class="utama" data-a="salinPrompt" data-x="draf" data-u="${u.id}">Salin prompt draf</button>${u.terpotong ? `<button class="aksen" data-a="salinPrompt" data-x="lanjutan" data-u="${u.id}">Salin prompt lanjutan</button>` : ''}${pendek ? `<button class="aksen" data-a="salinPrompt" data-x="perluas" data-u="${u.id}">Salin prompt perluas (kurang ${Math.round(u.target * 0.9) - nKata} kata)</button>` : ''}${perlu ? `<button data-a="salinPrompt" data-x="perbaikan" data-u="${u.id}">Salin prompt perbaikan (${perlu} temuan)</button>` : ''}${rencana ? `<button data-a="salinPrompt" data-x="realisasi" data-u="${u.id}">Salin prompt realisasi</button>` : ''}${u.draf ? `<button data-a="setujuiLanjut" data-x="${u.id}">Setujui dan lanjut</button>` : ''}</div>
        ${S.panelArahan(p, u, i)}
        ${u.kontrakVersi && p.kontrak && u.kontrakVersi < p.kontrak.versi ? `<div class="spanduk peringatan">Bagian ini ditulis dengan Kontrak v${u.kontrakVersi}; sekarang v${p.kontrak.versi}. Periksa atau tekan Perbaiki.</div>` : ''}
        ${S.panelRpsNaskah(p, u)}
        ${u.outline ? `<details style="margin-top:8px"><summary>Outline bagian ini</summary><textarea data-p="unit.${i}.outline" style="min-height:70px">${esc(u.outline)}</textarea></details>` : ''}
        ${pendek ? `<div class="spanduk peringatan">Draf ${nKata} kata, di bawah 75% target ${u.target} kata. ${S.tersambung ? 'Tekan "Perluas dengan Claude".' : 'Salin prompt perluas, kirim ke Claude, lalu tempel jawabannya dengan "Terima sebagai draf".'} Penanda tabel dan gambar tetap di tempatnya.</div>` : ''}
        ${u.terpotong ? '<div class="spanduk peringatan">Jawaban terakhir tampaknya terpotong (penanda ===SELESAI=== tidak ada). ' + (S.tersambung ? 'Tekan "Lanjutkan dengan Claude".' : 'Salin prompt lanjutan, lalu tempel hasilnya dengan tombol "Tambahkan di akhir draf (lanjutan)".') + '</div>' : ''}</div>
        ${MAS.tulis.berlaku(p) ? '' : S.panelRefBagian(p, u) + (u.jenisSub === 'kasus' ? S.panelDataset(p, u) : '') + S.panelTabelGambar(p, u)}
        <div class="kartu manual"><label>Tempel jawaban Claude</label><textarea data-ui="tempel.${u.id}" style="min-height:90px" placeholder="Tempel seluruh jawaban (penanda ===MULAI=== / ===SELESAI=== akan dibersihkan otomatis).">${esc((S.ui.tempel || {})[u.id] || '')}</textarea>
          <div class="baris" style="margin-top:6px"><button class="utama" data-a="terimaJawaban" data-x="${u.id}">Terima sebagai draf</button>${u.draf ? `<button class="${u.terpotong ? 'aksen' : ''}" data-a="terimaJawaban" data-x="${u.id}" data-lanjut="1" title="Dipakai bila jawaban Claude sebelumnya terpotong: teks tempelan ditambahkan di akhir draf, bukan menggantinya.">Tambahkan di akhir draf (lanjutan)</button>` : ''}</div>
          <div class="kecil" style="margin-top:4px"><b>Terima sebagai draf</b> mengganti draf (yang lama masuk riwayat). <b>Tambahkan di akhir draf</b> hanya untuk jawaban lanjutan setelah draf terpotong.</div></div>
        <div class="kartu"><div class="baris" style="justify-content:space-between"><label style="margin:0">Draf (bisa disunting langsung, atau tempel hasil final = mode cepat)</label><div class="baris"><button class="kecil" data-a="togglePratinjau">${S.ui.pratinjau ? 'Sunting' : 'Pratinjau'}</button><button class="kecil" data-a="periksaUnit" data-x="${u.id}">Periksa</button></div></div>
          ${S.ui.pratinjau ? `<div class="pratinjau">${S.mdHtml(u.draf, p) || '<p class="kosong">Kosong.</p>'}</div>` : `<textarea class="teks" data-p="unit.${i}.draf" style="min-height:360px">${esc(u.draf)}</textarea>`}
          ${(u.riwayat || []).length ? `<details style="margin-top:6px"><summary class="kecil">Riwayat (${u.riwayat.length})</summary>${u.riwayat.map((r, j) => `<div class="baris kecil" style="margin:4px 0">${esc(r.tanggal)} • ${U.kata(r.draf)} kata${r.model ? ' • ' + esc(r.model) : ''} <button class="kecil" data-a="pulihVersi" data-x="${u.id}" data-i="${j}">Pulihkan</button></div>`).join('')}</details>` : ''}</div>
        ${MAS.tulis.berlaku(p) ? `<details class="alat-lanjut"><summary>Alat lanjutan: referensi, tabel, dan pemeriksaan</summary>${S.panelRefBagian(p, u)}${S.panelTabelGambar(p, u)}` : ''}<div class="kartu"><h3>Temuan ${S.lencanaTemuan(u.temuan)}</h3><div class="kecil">Semua temuan hanya peringatan. "Catat dan lanjut" untuk melewati; tahap tidak pernah dikunci.</div>${S.htmlTemuan(u.temuan, { lewati: true })}</div>${MAS.tulis.berlaku(p) ? '</details>' : ''}</div></div>`;
  };

  S.panelRpsNaskah = (p, u) => {
    if (p.jenis !== 'buku') return '';
    const kd = MAS.rps.kandidat(p); let kataPrompt = 0; try { kataPrompt = U.kata(MAS.prompt.draf(p, u, S.ctxPrompt(p, u))); } catch (e) { kataPrompt = 0; }
    const ukuran = kataPrompt ? `<span class="kecil">Prompt draf sekitar ${kataPrompt.toLocaleString('id-ID')} kata</span>` : '';
    if (kd.length) return `<div class="spanduk peringatan" style="margin-top:8px">${ukuran ? ukuran + '. ' : ''}${kd.map((k) => esc(k.label) + ' (' + k.kata.toLocaleString('id-ID') + ' kata)').join(', ')} ikut di setiap prompt. <button class="kecil utama" data-a="pindahRps" data-x="${kd[0].kolom}">Pindahkan ke RPS</button></div>`;
    if (!MAS.rps.ada(p) || !(u.pembukaBab || u.level === 2)) return ukuran ? `<div style="margin-top:6px">${ukuran}</div>` : '';
    const x = MAS.rps.untukUnit(p, u);
    return `<div style="margin-top:8px"><span class="kecil">Dasar RPS:</span> ${S.chipRpsUnit(p, u)} <span class="kecil">${x.kata ? '• ' + x.label + ' (' + x.kata.toLocaleString('id-ID') + ' kata RPS' + (x.dariSubbab ? ', dari subbab' : '') + ')' : '• <span class="lencana kuning">belum dicentang</span> prompt tidak membawa RPS'} • ${ukuran}</span></div>`;
  };

  // ---- tabel & gambar: kebutuhan dari jawaban Claude, diisi penulis
  const kunciId = (id) => String(id).replace(/[^A-Za-z0-9]/g, '_');
  // kotak "Tempel hasil Claude" per penanda tabel, dengan pratinjau sebelum disimpan
  S.kotakTempelTabel = (p, id, uId) => {
    const k = kunciId(id); const isi = (S.ui.isiTabel || {})[k] || ''; const prat = (S.ui.pratTabel || {})[k];
    let pv = '';
    if (prat) {
      const h = U.bersihTabel(isi); const kol = h.baris.reduce((m, r) => Math.max(m, r.length), 0);
      pv = h.baris.length ? `<div class="kecil" style="margin-top:6px"><b>Pratinjau ${esc(id)}</b>${h.judul ? ': ' + esc(h.judul) : ''} • ${h.baris.length} baris × ${kol} kolom${kol < 2 ? ' <span class="lencana kuning">hanya 1 kolom, periksa tempelannya</span>' : ''}</div><div style="overflow:auto;max-height:260px"><table class="data">${h.baris.slice(0, 15).map((r, ri) => '<tr>' + r.map((c) => (ri === 0 ? '<th>' : '<td>') + esc(c)).join('') + '</tr>').join('')}</table></div>${h.baris.length > 15 ? `<div class="kecil">… ${h.baris.length - 15} baris lagi</div>` : ''}<div class="baris" style="margin-top:6px"><button class="kecil utama" data-a="isiTabelId" data-x="${esc(id)}" data-u="${esc(uId || '')}">Simpan ke ${esc(id)}</button><button class="kecil" data-a="batalTabelId" data-x="${esc(id)}">Batal</button></div>`
        : '<div class="spanduk peringatan" style="margin-top:6px">Tidak ada baris tabel yang terbaca. Pastikan tempelan memuat baris tabel (dipisah | atau tab).</div>';
    }
    return `<textarea data-ui="isiTabel.${k}" style="min-height:70px;margin-top:4px" placeholder="Tempel hasil Claude utuh (boleh beserta ===MULAI===, [TABEL BARU ...], [/TABEL]), atau tabel dari Excel, SPSS, EViews, SmartPLS, Stata, Word">${esc(isi)}</textarea>
      <div class="baris" style="margin-top:4px"><button class="kecil ${prat ? '' : 'utama'}" data-a="pratinjauTabelId" data-x="${esc(id)}">Pratinjau</button><button class="kecil" data-a="unggahTabelId" data-x="${esc(id)}" data-u="${esc(uId || '')}">Unggah XLSX/CSV</button><span class="kecil">Isi masuk ke ${esc(id)} di tempat penandanya; tidak ada tabel baru atau tambahan di akhir naskah.</span></div>${pv}`;
  };
  S.barisKebutuhan = (p, it, tampilUnit, uAktif) => {
    const r = p.registri; const o = it.obj; const un = tampilUnit && o && o.unit ? p.unit.find((x) => x.id === o.unit) : null;
    const uId = uAktif ? uAktif.id : (o && o.unit) || '';
    const lokasi = un ? `<div class="kecil">${esc(MAS.rujukan && MAS.rujukan.namaUnit ? MAS.rujukan.namaUnit(p, un) : un.judul)}</div>` : '';
    if (!o) {
      if (it.jenis === 'tabel') return `<tr><td><b>${esc(it.id)}</b><div class="kecil">tabel</div></td><td><span class="lencana merah">tidak ada di registri</span> <span class="kecil">Tempel isinya di bawah; ${esc(it.id)} langsung dibuat dengan isi itu.</span>${S.kotakTempelTabel(p, it.id, uId)}</td><td style="white-space:nowrap"><span class="lencana kuning">menunggu</span></td></tr>`;
      return `<tr><td><b>${esc(it.id)}</b><div class="kecil">gambar</div></td><td><span class="lencana merah">tidak ada di registri</span> <span class="kecil">Unggah gambarnya; ${esc(it.id)} langsung dibuat di tempat penanda ini.</span></td><td style="white-space:nowrap"><span class="lencana kuning">menunggu</span><br><button class="kecil utama" data-a="unggahGambarId" data-x="${esc(it.id)}" data-u="${esc(uId)}" style="margin-top:4px">Unggah gambar</button></td></tr>`;
    }
    if (it.jenis === 'tabel') {
      const i = r.tabel.indexOf(o); const k = kunciId(o.id);
      const kol = o.baris.reduce((m, x) => Math.max(m, x.length), 0); const curiga = o.baris.length > 1 && kol < 2;
      const bukaGanti = curiga || (S.ui.pratTabel || {})[k] || ((S.ui.isiTabel || {})[k] || '').trim();
      return `<tr><td><b>${esc(o.id)}</b><div class="kecil">tabel</div></td><td><input type="text" data-p="registri.tabel.${i}.judul" value="${esc(o.judul || '')}" placeholder="Judul tabel">${lokasi}${o.kebutuhan ? `<div class="kecil">Dibutuhkan: ${esc(o.kebutuhan)}</div>` : ''}
        ${o.baris.length ? `<div class="kecil">${o.baris.length} baris × ${kol} kolom. <a href="#/proyek/${p.id}/registri">Lihat atau ubah di Registri</a></div>${curiga ? '<div class="spanduk peringatan" style="margin-top:4px">Tabel ini hanya punya 1 kolom; kemungkinan tempelan mentah. Tempel ulang hasil Claude di bawah untuk mengganti isinya.</div>' : ''}<details ${bukaGanti ? 'open' : ''} style="margin-top:4px"><summary class="kecil">Ganti isi dengan tempelan baru</summary>${S.kotakTempelTabel(p, o.id, uId)}</details>` : S.kotakTempelTabel(p, o.id, uId)}</td>
        <td style="white-space:nowrap">${o.baris.length ? `<span class="lencana ${curiga ? 'kuning' : 'hijau'}">${curiga ? 'periksa' : 'terisi'}</span>` : '<span class="lencana kuning">menunggu</span>'}</td></tr>`;
    }
    const i = r.gambar.indexOf(o);
    return `<tr><td><b>${esc(o.id)}</b><div class="kecil">gambar</div></td><td><input type="text" data-p="registri.gambar.${i}.judul" value="${esc(o.judul || '')}" placeholder="Judul gambar">${lokasi}${o.kebutuhan || o.keterangan ? `<div class="kecil">Dibutuhkan: ${esc(o.kebutuhan || o.keterangan)}</div>` : ''}${o.data ? `<img src="${o.data}" style="max-height:90px;margin-top:4px">` : ''}<input type="text" data-p="registri.gambar.${i}.sumber" value="${esc(o.sumber || '')}" placeholder="Sumber (mis. Diolah penulis, 2026)" style="margin-top:4px"><div class="kecil">Claude tidak membuat berkas gambar. Unggah gambar Bapak; gambar masuk tepat di penanda ${esc(o.id)}.</div></td>
      <td style="white-space:nowrap">${o.data ? '<span class="lencana hijau">terisi</span><br>' : '<span class="lencana kuning">menunggu</span><br>'}<button class="kecil ${o.data ? '' : 'utama'}" data-a="unggahGambarId" data-x="${esc(o.id)}" data-u="${esc(uId)}" style="margin-top:4px">${o.data ? 'Ganti gambar' : 'Unggah gambar'}</button></td></tr>`;
  };
  S.panelTabelGambar = (p, u) => {
    const its = MAS.registri.dirujuk(p.registri, u.draf); if (!its.length) return '';
    const n = its.filter((x) => !x.terisi).length;
    return `<div class="kartu"><h3>Tabel & gambar bagian ini ${n ? `<span class="lencana kuning">${n} menunggu</span>` : '<span class="lencana hijau">lengkap</span>'}</h3><p class="kecil">Dibaca dari penanda di draf. Tiap tabel punya kotak sendiri: tempel jawaban Claude apa adanya, klik Pratinjau, lalu Simpan. Dashboard membuang penanda ===MULAI===, [TABEL BARU ...], dan [/TABEL], lalu mengisi tabel bernomor itu di tempat penandanya. Nomor, keterangan, dan daftar tabel/gambar dibuat otomatis saat ekspor. Yang belum diisi tampil sebagai kotak kuning di Word.</p><table class="data">${its.map((it) => S.barisKebutuhan(p, it, false, u)).join('')}</table></div>`;
  };
  const cariTabel = (p, id) => p.registri.tabel.find((x) => x.id === id);
  const metaUnit = (p, uId) => { const u = uId ? p.unit.find((x) => x.id === uId) : null; return { unit: u ? u.id : '', bab: u && u.nomorBab ? u.nomorBab : '', bahasa: p.kartu.bahasa }; };
  A.pratinjauTabelId = async (el) => { const k = kunciId(el.dataset.x); if (!((S.ui.isiTabel || {})[k] || '').trim()) { S.toast('Tempel hasil Claude dulu di kotak.', true); return; } S.ui.pratTabel = S.ui.pratTabel || {}; S.ui.pratTabel[k] = true; S.render(); };
  A.batalTabelId = async (el) => { const k = kunciId(el.dataset.x); if (S.ui.pratTabel) delete S.ui.pratTabel[k]; S.render(); };
  A.isiTabelId = async (el) => {
    const p = S.p(); const id = el.dataset.x; const k = kunciId(id); const teks = ((S.ui.isiTabel || {})[k]) || '';
    const m = metaUnit(p, el.dataset.u); m.sumber = p.kartu.bahasa === 'en' ? 'Author’s computation' : 'Diolah penulis';
    const t = MAS.registri.isiTabelDariTempel(p.registri, id, teks, m);
    if (!t) { S.toast('Tidak ada baris tabel yang terbaca di kotak.', true); return; }
    S.ui.isiTabel[k] = ''; if (S.ui.pratTabel) delete S.ui.pratTabel[k];
    S.simpanP(p); S.toast(`${t.id} terisi (${t.baris.length} baris × ${t.baris.reduce((a, r) => Math.max(a, r.length), 0)} kolom).`); S.render();
  };
  A.unggahTabelId = async (el) => { const p = S.p(); let t = cariTabel(p, el.dataset.x); const [f] = await S.pilihBerkas('.xlsx,.xls,.csv'); if (!f) return; const buf = await S.bacaBerkas(f); let h = MAS.registri.dariLembar(new Uint8Array(buf)); if (h.lembar.length > 1) { const nm = await S.isian('Lembar mana? ' + h.lembar.join(', '), h.lembar[0]); if (!nm) return; h = MAS.registri.dariLembar(new Uint8Array(buf), nm); } if (!t) { const m = metaUnit(p, el.dataset.u); t = MAS.registri.buatTabel(p.registri, [], { id: el.dataset.x, bab: m.bab }); t.unit = m.unit; t.jenis = 'lain'; } t.baris = h.baris.map((r) => r.map((c) => String(c == null ? '' : c))); t.status = 'terisi'; if (!t.sumber) t.sumber = sumberTabel(p, f.name); S.simpanP(p); S.render(); };
  A.unggahGambarId = async (el) => { const p = S.p(); let g = p.registri.gambar.find((x) => x.id === el.dataset.x); const [f] = await S.pilihBerkas('image/*'); if (!f) return; if (!g) { const m = metaUnit(p, el.dataset.u); g = { id: el.dataset.x, judul: '', sumber: '', keterangan: '', unit: m.unit, bab: m.bab }; p.registri.gambar.push(g); } const h = await S.kecilkanGambar(await S.bacaBerkas(f, 'url'), 2000); Object.assign(g, { data: h.data, w: h.w, h: h.h }); if (!g.sumber) g.sumber = p.kartu.bahasa === 'en' ? 'Author’s elaboration' : 'Diolah penulis'; S.simpanP(p); S.render(); };

  // ---- referensi untuk bagian yang sedang ditulis
  S.panelRefBagian = (p, u) => {
    const R = MAS.rujukan; if (!R.butuh(p, u) || !R.kodeUnit(p, u)) return '';
    const k = R.kandidat(p, u, S.bank); const kuota = R.kuota(p, u, S.bank); const pilih = u.refPilih || []; const pl = pool(p);
    const baris = (r, tanda) => `<label class="baris" style="font-weight:400;margin:2px 0;align-items:flex-start"><input type="checkbox" data-ganti="pilihRef" data-u="${u.id}" data-x="${esc(r.id)}" ${pilih.includes(r.id) ? 'checked' : ''}> <span>${esc(r.kunci)} ${MAS.indeks.ada(S.bank) && MAS.indeks.status(r) === 'scopus' ? `<span class="lencana hijau">${MAS.indeks.kuartil(r) || 'Scopus'}</span>` : ''}<span class="kecil">${esc(r.judul.slice(0, 90))}</span>${tanda ? ' <span class="lencana">' + tanda + '</span>' : ''}</span></label>`;
    const lainDipilih = pilih.filter((id) => !k.terpetakan.some((r) => r.id === id) && !k.lain.some((r) => r.id === id)).map((id) => pl.find((r) => r.id === id)).filter(Boolean); const buang = lainDipilih.filter((r) => !MAS.indeks.boleh(p, r, S.bank));
    return `<div class="kartu"><details ${pilih.length ? '' : 'open'}><summary>Referensi bagian ini (${esc(k.kode)}): ${pilih.length} dipilih / kuota ${kuota} ${k.terpetakan.length < kuota ? '<span class="lencana kuning">tersedia ' + k.terpetakan.length + '</span>' : ''}</summary>
      <div class="baris" style="margin:6px 0"><button class="kecil utama" data-a="pilihRefOtomatis" data-u="${u.id}">Pilih otomatis</button><button class="kecil" data-a="kosongkanRef" data-u="${u.id}">Kosongkan</button>${k.terpetakan.length < kuota ? `<button class="kecil" data-a="salinSusulan" data-u="${u.id}">Prompt Scite susulan</button>` : ''}<span class="kecil">Referensi terpilih beserta temuan Scite-nya ikut ke prompt draf.</span></div>
      ${k.terpetakan.length ? '<div class="kecil" style="font-weight:600">Terpetakan ke ' + esc(k.kode) + '</div>' + k.terpetakan.map((r) => baris(r)).join('') : ''}
      ${lainDipilih.map((r) => baris(r, buang.includes(r) ? 'tersaring, tidak dikirim' : 'dipilih manual')).join('')}
      ${k.lain.length ? `<details><summary class="kecil">Kandidat lain dari kumpulan proyek (${k.lain.length})</summary>${k.lain.slice(0, 25).map((r) => baris(r)).join('')}</details>` : ''}
      ${!k.terpetakan.length && !k.lain.length ? '<p class="kecil">Belum ada referensi di proyek. Buka tab Referensi untuk rencana dan impor Scite.</p>' : ''}</details></div>`;
  };
  A.pilihRef = async (el) => { const p = S.p(); const u = p.unit.find((x) => x.id === el.dataset.u); u.refPilih = u.refPilih || []; const id = el.dataset.x; u.refOto = false; u.refPilih = el.checked ? [...new Set(u.refPilih.concat(id))] : u.refPilih.filter((x) => x !== id); S.simpanP(p); S.render(); };
  A.pilihRefOtomatis = async (el) => { const p = S.p(); const u = p.unit.find((x) => x.id === el.dataset.u); const r = MAS.rujukan.pilihOtomatis(p, u, S.bank); S.simpanP(p); S.toast(`${r.length} referensi dipilih.`); S.render(); };
  A.kosongkanRef = async (el) => { const p = S.p(); const u = p.unit.find((x) => x.id === el.dataset.u); u.refPilih = []; u.refOto = false; S.simpanP(p); S.render(); };

  // ---- dataset bab (buku ajar)
  S.panelDataset = (p, u) => {
    const bab = p.unit.find((x) => x.id === u.induk) || {}; const ds = p.registri.tabel.find((t2) => t2.jenis === 'dataset' && Number(t2.bab) === u.nomorBab);
    return `<div class="kartu"><h3>Dataset bab ${u.nomorBab}</h3><div class="baris"><label style="margin:0">Sumber data</label><select data-ganti="sumberDataBab" data-u="${bab.id || ''}" style="width:auto"><option value="claude" ${bab.sumberData !== 'bapak' ? 'selected' : ''}>Dibuat Claude (fiktif, ilustratif)</option><option value="bapak" ${bab.sumberData === 'bapak' ? 'selected' : ''}>Data milik Bapak</option></select>${bab.sumberData === 'bapak' ? `<button class="kecil" data-a="unggahDataset" data-u="${u.id}">Unggah dataset (.xlsx/.csv)</button>` : ''}</div>
      ${ds ? `<p class="kecil">${esc(ds.id)}: ${ds.baris.length - 1} baris, ${(ds.baris[0] || []).length} variabel (${(ds.baris[0] || []).map(esc).join(', ')}).</p><button class="kecil" data-a="unduhDataset" data-x="${ds.id}">Unduh dataset .xlsx</button> <span class="kecil">Jalankan di ${(bab.perangkat || []).map((x) => esc(MAS.prompt.versiPerangkat(p)[x])).join(', ') || 'perangkat lunak bab ini'}, lalu tempel output ke Registri dengan Bab = ${u.nomorBab}.</span>` : `<p class="kecil">${bab.sumberData === 'bapak' ? 'Unggah dataset Bapak.' : 'Dataset akan diambil otomatis dari blok [DATASET] saat jawaban Claude diterima.'}</p>`}</div>`;
  };
  A.sumberDataBab = async (el) => { const p = S.p(); const b = p.unit.find((x) => x.id === el.dataset.u); if (b) { b.sumberData = el.value; S.simpanP(p); S.render(); } };
  A.unggahDataset = async (el) => { const p = S.p(); const u = p.unit.find((x) => x.id === el.dataset.u); const [f] = await S.pilihBerkas('.xlsx,.xls,.csv'); if (!f) return; const h = MAS.registri.dariLembar(new Uint8Array(await S.bacaBerkas(f))); p.registri.tabel = p.registri.tabel.filter((t2) => !(t2.jenis === 'dataset' && Number(t2.bab) === u.nomorBab)); const t = MAS.registri.buatTabel(p.registri, h.baris, { judul: 'Dataset Bab ' + u.nomorBab, sumber: f.name }); t.jenis = 'dataset'; t.bab = u.nomorBab; S.simpanP(p); S.render(); };
  A.unduhDataset = async (el) => { const p = S.p(); const t = p.registri.tabel.find((x) => x.id === el.dataset.x); const XL = root.XLSX; const wb = XL.utils.book_new(); XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet(t.baris.map((r, i) => i === 0 ? r : r.map((c) => { const v = U.angka(c); return isNaN(v) ? c : v; }))), 'Data'); MAS.ekspor.unduh(new Blob([XL.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${t.judul || t.id}.xlsx`); };
  // ambil blok [DATASET] & daftarkan placeholder gambar baru saat jawaban diterima
  S.olahJawabanBuku = (p, u) => {
    const kb = MAS.registri.olahKebutuhan(p.registri, u.draf, { bab: u.nomorBab || '', unit: u.id, bahasa: p.kartu.bahasa });
    u.draf = kb.teks;
    if (kb.baru.length || kb.diisi.length) { const tunggu = kb.baru.filter((x) => !x.terisi).length; S.toast([kb.baru.length ? `${kb.baru.length} tabel/gambar baru didaftarkan${tunggu ? `; ${tunggu} menunggu Bapak isi` : ''}` : '', kb.diisi.length ? `${kb.diisi.join(', ')} terisi dari jawaban Claude` : ''].filter(Boolean).join('. ') + '.'); }
    const m = u.draf.match(/\[DATASET\]\s*\n([\s\S]*?)\n\s*\[\/DATASET\]/i);
    if (m) { const rows = U.parseTabel(m[1]); if (rows.length > 1) { p.registri.tabel = p.registri.tabel.filter((t2) => !(t2.jenis === 'dataset' && Number(t2.bab) === u.nomorBab)); const t = MAS.registri.buatTabel(p.registri, rows, { judul: 'Dataset Bab ' + u.nomorBab + ' (ilustratif)', sumber: 'Data ilustratif' }); t.jenis = 'dataset'; t.bab = u.nomorBab; u.draf = u.draf.replace(m[0], `[TABEL ${t.id}]`); S.toast(`Dataset ${rows.length - 1} baris disimpan sebagai ${t.id}.`); } }
    (u.draf.match(/\[(?:GAMBAR|FIGURE)\s+([^\]]+)\]/gi) || []).forEach((g) => { const id = g.replace(/^\[(GAMBAR|FIGURE)\s+|\]$/gi, '').trim(); if (!p.registri.gambar.some((x) => x.id === id)) { const sesudah = u.draf.slice(u.draf.indexOf(g) + g.length).split('\n').map((x) => x.trim()).filter(Boolean)[0] || ''; p.registri.gambar.push({ id, judul: sesudah && sesudah.length < 140 && !/^\[/.test(sesudah) ? sesudah.replace(/^(Gambar|Figure)\s*[\d.]*\s*[:.]?\s*/i, '') : 'Tangkapan layar ' + id, sumber: 'Diolah penulis', keterangan: '', bab: u.nomorBab || '' }); } });
  };
  A.pilihUnit = async (el) => { const p = S.p(); S.ui.unit = S.ui.unit || {}; S.ui.unit[p.id] = el.dataset.x; if (S.rute[2] !== 'naskah') S.ke(`#/proyek/${p.id}/naskah`); else S.render(); };
  A.togglePratinjau = async () => { S.ui.pratinjau = !S.ui.pratinjau; S.render(); };
  A.terimaJawaban = async (el) => {
    const p = S.p(); const u = p.unit.find((x) => x.id === el.dataset.x); const mentah = (S.ui.tempel || {})[u.id] || '';
    if (!mentah.trim()) { S.toast('Kotak tempel masih kosong.', true); return; }
    const r = U.bacaJawaban(mentah);
    if (el.dataset.lanjut && u.draf) u.draf = U.sambung(u.draf, r.teks);
    else { if (u.draf) { u.riwayat = [{ tanggal: new Date().toLocaleString('id-ID'), draf: u.draf, model: u.model || '' }].concat(u.riwayat || []).slice(0, 6); } u.draf = r.teks; }
    u.terpotong = r.terpotong; u.status = 'draf'; u.dariClaude = true; u.model = ''; u.catatanPenilai = []; if (p.kontrak && p.kontrak.versi) u.kontrakVersi = p.kontrak.versi; if ((p.penilaian || [])[0]) p.penilaian[0].usang = true; if (p.reviewer) p.reviewerUsang = true; S.ui.tempel = S.ui.tempel || {}; S.ui.tempel[u.id] = '';
    if (!r.terpotong) S.olahJawabanBuku(p, u); const art = MAS.tulis.berlaku(p); if (art && !r.terpotong) u.draf = MAS.tulis.bersihkan(u.draf);
    MAS.proyek.periksaUnit(p, u, S.bank); S.simpanP(p);
    S.toast(r.terpotong ? 'Diterima, tetapi tampak terpotong. Prompt lanjutan tersedia.' : art ? 'Tersimpan.' : `Diterima. ${U.hitungTemuan(u.temuan).merah} temuan merah.`); S.render();
  };
  A.periksaUnit = async (el) => { const p = S.p(); const u = p.unit.find((x) => x.id === el.dataset.x); MAS.proyek.periksaUnit(p, u, S.bank); if (u.status === 'kosong' && u.draf) u.status = 'draf'; S.simpanP(p); S.render(); };
  A.pulihVersi = async (el) => { const p = S.p(); const u = p.unit.find((x) => x.id === el.dataset.x); const v = u.riwayat[Number(el.dataset.i)]; u.riwayat.splice(Number(el.dataset.i), 1); u.riwayat.unshift({ tanggal: new Date().toLocaleString('id-ID'), draf: u.draf, model: u.model || '' }); u.draf = v.draf; u.model = v.model || ''; S.simpanP(p); S.render(); };
  A.lewati = async (el) => {
    const p = S.p(); if (!p) return; const id = el.dataset.x; p.dilewati = p.dilewati || [];
    const ada = p.dilewati.find((d) => d.id === id);
    if (ada) p.dilewati = p.dilewati.filter((d) => d.id !== id); else { const alasan = await S.isian('Catatan singkat (opsional):', '') ; p.dilewati.push({ id, alasan: alasan || '', tanggal: U.tanggal() }); }
    p.unit.forEach((u) => (u.temuan || []).forEach((t) => { t.dilewati = p.dilewati.some((d) => d.id === t.id); }));
    S.simpanP(p); S.render();
  };

  // ------------------------------------------------------------------
  // TEMUAN GLOBAL
  // ------------------------------------------------------------------
  T.temuan = (p) => {
    p.unit.forEach((u) => { if (u.draf) MAS.proyek.periksaUnit(p, u, S.bank); });
    const g = MAS.proyek.cekGlobal(p, S.bank); S.simpanP(p);
    return `<div class="kartu"><h3>Pemeriksaan seluruh proyek ${S.lencanaTemuan(g.temuan)}</h3><p class="kecil">Ringkasan sebelum ekspor. Tidak mengunci ekspor. ${g.dipakai.length} referensi terpakai di naskah.</p>${S.htmlTemuan(g.temuan, { lewati: true })}</div>`;
  };

  // ------------------------------------------------------------------
  // OUTPUT
  // ------------------------------------------------------------------
  T.output = (p) => {
    const laporan = p.jenis === 'riset' || p.jenis === 'pkm'; const cv = p.cover = p.cover || {};
    const g = MAS.proyek.cekGlobal(p, S.bank); const h = U.hitungTemuan(g.temuan);
    const t = MAS.proyek.templat(S.bank.templat, p.kartu.target) || {};
    const sampul = p.jenis === 'buku' || laporan;
    let html = `<div class="kartu"><h3>Ekspor dokumen utama</h3>${MAS.tulis.berlaku(p) ? S.siapEkspor(p, t) : `<p class="kecil">${h.merah} temuan merah, ${h.kuning} kuning (lihat tab Temuan). Ekspor tetap bisa dilakukan.</p>`}<div class="baris">${p.jenis === 'artikel' || p.jenis === 'artikel-pkm' ? `<label class="baris" style="font-weight:400;margin:0"><input type="checkbox" data-ui="anonim" ${S.ui.anonim ? 'checked' : ''}> Naskah anonim (tanpa nama penulis)</label>` : ''}<button class="utama" data-a="eksporUtama">Unduh .docx</button><button data-a="eksporMd">Unduh .md</button></div></div>`;
    html += S.panelDeklarasiAI(p);
    if (sampul) html += `<div class="kartu"><h3>Sampul</h3><div class="kisi k2"><div>
        <label>Logo yang dipakai</label><div>${S.bank.logo.map((l) => `<span class="chip ${(cv.logo || []).includes(l.id) ? 'pilih' : ''}" data-a="chipLogo" data-x="${l.id}">${esc(l.nama)}</span>`).join('') || '<span class="kecil">Unggah di <a href="#/bank/logo">Bank Logo</a>.</span>'}</div>
        <div class="kisi k2" style="margin-top:8px"><div><label>Gaya</label><select data-p="cover.gaya" data-render="1"><option value="">ikuti templat (${esc((t.cover || {}).gaya || 'logo-tengah')})</option><option value="foto-penuh" ${cv.gaya === 'foto-penuh' ? 'selected' : ''}>Foto penuh + lapisan warna</option><option value="logo-tengah" ${cv.gaya === 'logo-tengah' ? 'selected' : ''}>Putih, logo di tengah (format kampus)</option></select></div><div><label>Warna utama</label><input type="text" data-p="cover.warna" value="${esc(cv.warna || (t.cover || {}).warna || '#1f4e79')}"></div></div>
        <div class="baris" style="margin-top:8px"><button data-a="unggahLatar">Unggah gambar latar</button><button data-a="salinPrompt" data-x="gambar" data-dok="${p.jenis === 'buku' ? 'buku' : 'laporan riset'}">Salin prompt gambar AI</button>${cv.gambar ? '<button class="kecil bahaya" data-a="hapusLatar">Hapus gambar</button>' : ''}</div>
        <label style="margin-top:8px">Gaya gambar AI (opsional)</label><input type="text" data-p="cover.gayaGambar" value="${esc(cv.gayaGambar || '')}" placeholder="mis. foto udara pelabuhan, senja, realistis">
        ${cv.peringatanResolusi ? `<div class="spanduk peringatan">${esc(cv.peringatanResolusi)}</div>` : ''}
        <p class="kecil">Gambar AI hanya untuk latar ilustratif. Untuk foto kegiatan/lokasi, pakai foto asli.</p></div>
        <div><button class="kecil" data-a="pratinjauSampul">Pratinjau sampul</button><div id="pratSampul" style="margin-top:6px"></div></div></div></div>`;
    if (laporan) html += T.outputLaporan(p);
    html += S.panelPresentasi(p) + S.panelVersiJurnal(p);
    html += T.turunanHKI(p);
    return html;
  };
  A.chipLogo = async (el) => { const p = S.p(); const c = p.cover; c.logo = (c.logo || []).includes(el.dataset.x) ? c.logo.filter((x) => x !== el.dataset.x) : (c.logo || []).concat(el.dataset.x); S.simpanP(p); S.render(); };
  A.unggahLatar = async () => {
    const p = S.p(); const [f] = await S.pilihBerkas('image/*'); if (!f) return; const url = await S.bacaBerkas(f, 'url'); const uk = await S.ukuranGambar(url);
    const k = MAS.ekspor.kertas((MAS.proyek.templat(S.bank.templat, p.kartu.target) || {}).format ? MAS.proyek.templat(S.bank.templat, p.kartu.target).format.kertas : 'A4'); const perlu = Math.round(k.w / 2.54 * 150);
    p.cover.peringatanResolusi = uk.w < perlu ? `Lebar gambar ${uk.w} px; untuk cetak yang tajam disarankan minimal ${perlu} px (150 dpi). Gambar mungkin tampak pecah saat dicetak.` : '';
    p.cover.gambar = (await S.kecilkanGambar(url, 2600)).data; S.simpanP(p); S.render();
  };
  A.hapusLatar = async () => { const p = S.p(); p.cover.gambar = null; p.cover.peringatanResolusi = ''; S.simpanP(p); S.render(); };
  S.latarProyek = async (p, kertas, gaya, warna) => { const t = MAS.proyek.templat(S.bank.templat, p.kartu.target) || {}; const tc = t.cover || {}; const g = gaya || p.cover.gaya || tc.gaya || 'logo-tengah'; if (g === 'logo-tengah' && !gaya) return null; return MAS.ekspor.latar({ kertas: kertas || (t.format || {}).kertas || 'A4', warna: warna || p.cover.warna || tc.warna || '#1f4e79', gaya: g === 'pb' ? 'pb' : 'foto-penuh', gambar: p.cover.gambar || null, aksen: tc.aksen }); };
  A.pratinjauSampul = async () => {
    const p = S.p(); const lat = await S.latarProyek(p); const el = $('#pratSampul');
    if (!lat) { el.innerHTML = '<div class="spanduk info">Gaya putih dengan logo di tengah: sampul dibuat dari teks dan logo tanpa gambar latar.</div>'; return; }
    const c = document.createElement('canvas'); const im = await MAS.ekspor.muatGambar(lat); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    g.fillStyle = '#fff'; g.font = `700 ${Math.round(c.width / 16)}px Lato, Arial`; g.fillText(p.jenis === 'buku' ? '' : 'LAPORAN AKHIR', c.width * 0.08, c.height * 0.2);
    g.font = `700 ${Math.round(c.width / 28)}px Lato, Arial`; const kata = (p.judul || '').toUpperCase().split(' '); let b = '', y = c.height * 0.27; kata.forEach((w) => { if (g.measureText(b + ' ' + w).width > c.width * 0.84) { g.fillText(b, c.width * 0.08, y); y += c.width / 22; b = w; } else b = b ? b + ' ' + w : w; }); g.fillText(b, c.width * 0.08, y);
    el.innerHTML = ''; c.className = 'prev'; c.style.maxHeight = '420px'; el.appendChild(c); const k = document.createElement('div'); k.className = 'kecil'; k.textContent = 'Pratinjau perkiraan. Di Word, teks dan logo adalah elemen asli yang bisa disunting.'; el.appendChild(k);
  };
  A.eksporUtama = async () => {
    const p = S.p(); let doc; const lat = await S.latarProyek(p);
    if (p.jenis === 'artikel' || p.jenis === 'artikel-pkm') doc = MAS.ekspor.artikel(p, S.bank, { anonim: S.ui.anonim });
    else if (p.jenis === 'buku') doc = MAS.ekspor.buku(p, S.bank, { latar: p.cover.gambar ? lat : null });
    else if (((MAS.proyek.templat(S.bank.templat, p.kartu.target) || {}).aturan || {}).formulir) doc = MAS.ekspor.formulir(p, S.bank);
    else doc = MAS.ekspor.laporan(p, S.bank, { latar: lat });
    MAS.ekspor.unduh(await MAS.ekspor.blob(doc), U.namaBerkas(p.judul || 'naskah') + '.docx'); S.toast('Saat dibuka di Word, pilih "Ya" untuk memperbarui daftar isi.');
  };
  A.eksporMd = async () => { const p = S.p(); S.unduhTeks(`# ${p.judul}\n\n` + MAS.proyek.teksSemua(p), U.namaBerkas(p.judul) + '.md', 'text/markdown;charset=utf-8'); };

  // Laporan: ringkasan eksekutif & policy brief
  T.outputLaporan = (p) => {
    const nilai = p.registri.nilai;
    const lintRE = p.ringkasanEksekutif ? MAS.lint(p.ringkasanEksekutif, { bahasa: 'id', jenis: 'ringkasan', tahap: p.tahap }, S.bank.aturan).concat(MAS.registri.cekKlaim(p.ringkasanEksekutif, p.registri)) : [];
    return `<div class="kartu"><h3>Ringkasan eksekutif</h3><div class="baris"><button data-a="salinPrompt" data-x="ringkasan">Salin prompt</button><button class="utama" data-a="eksporRingkasan">Unduh .docx</button>${S.lencanaTemuan(lintRE)}</div><textarea class="teks manual" data-ui="tempelRE" placeholder="Tempel jawaban Claude di sini lalu tekan Terima" style="margin-top:8px;min-height:70px">${esc(S.ui.tempelRE || '')}</textarea><button class="kecil manual" data-a="terimaRE" style="margin-top:4px">Terima</button><textarea class="teks" data-p="ringkasanEksekutif" style="margin-top:8px;min-height:160px">${esc(p.ringkasanEksekutif || '')}</textarea>${lintRE.length ? `<details><summary class="kecil">Temuan</summary>${S.htmlTemuan(lintRE)}</details>` : ''}</div>
      <div class="kartu"><h3>Policy brief (satu riset, banyak audiens)</h3><p class="kecil">Inti sama, bagian "Rekomendasi" dan "Apa artinya bagi..." menyesuaikan audiens. Kartu angka ditarik dari registri nilai kunci.</p><button class="utama" data-a="tambahVersiPB">+ Versi audiens</button>
      ${p.versiPB.map((v, i) => { const lt = v.teks ? MAS.lint(v.teks, { bahasa: 'id', jenis: 'policybrief' }, S.bank.aturan).concat(MAS.registri.cekKlaim(v.teks, p.registri)) : []; if (v.teks && !/batas klaim/i.test(v.teks)) lt.push({ tingkat: 'kuning', kode: 'batas-klaim', pesan: 'Bagian "Batas Klaim" belum ada.' }); return `<details style="margin-top:10px" ${S.ui.pbBuka === v.id ? 'open' : ''}><summary>${esc(v.audiens || 'Versi ' + (i + 1))} ${S.lencanaTemuan(lt)}</summary>
        <div class="kisi k3" style="margin-top:6px"><div><label>Audiens</label><input type="text" data-p="versiPB.${i}.audiens" value="${esc(v.audiens || '')}"></div><div><label>Subjudul</label><input type="text" data-p="versiPB.${i}.subjudul" value="${esc(v.subjudul || '')}"></div><div><label>Tagline sampul</label><input type="text" data-p="versiPB.${i}.tagline" value="${esc(v.tagline || '')}"></div></div>
        <label style="margin-top:6px">Kartu angka (maks. 3, dari nilai kunci)</label><div>${nilai.map((n) => `<span class="chip ${(v.kartu || []).includes(n.id) ? 'pilih' : ''}" data-a="chipKartu" data-v="${v.id}" data-x="${n.id}">${esc(n.nilai)} • ${esc(n.label)}</span>`).join('') || '<span class="kecil">Tambahkan nilai kunci di tab Registri.</span>'}</div>
        <div class="baris" style="margin-top:8px"><button data-a="salinPrompt" data-x="pb" data-v="${v.id}">Salin prompt</button><button class="utama" data-a="eksporPB" data-v="${v.id}">Unduh .docx</button><button class="kecil bahaya" data-a="hapusVersiPB" data-v="${v.id}">Hapus versi</button></div>
        <textarea class="manual" data-ui="tempelPB.${v.id}" placeholder="Tempel jawaban Claude lalu tekan Terima" style="margin-top:8px;min-height:60px">${esc((S.ui.tempelPB || {})[v.id] || '')}</textarea><button class="kecil manual" data-a="terimaPB" data-v="${v.id}" style="margin-top:4px">Terima</button>
        <textarea class="teks" data-p="versiPB.${i}.teks" style="margin-top:8px;min-height:200px">${esc(v.teks || '')}</textarea>${lt.length ? S.htmlTemuan(lt) : ''}</details>`; }).join('')}</div>`;
  };
  A.terimaRE = async () => { const p = S.p(); const t = U.bacaJawaban(S.ui.tempelRE || '').teks; if (!t) return; p.ringkasanEksekutif = t; S.ui.tempelRE = ''; S.simpanP(p); S.render(); };
  A.eksporRingkasan = async () => { const p = S.p(); const lat = await S.latarProyek(p, 'A4', 'pb', '#2f5d86'); const doc = MAS.ekspor.generik(p, S.bank, 'Ringkasan Eksekutif', p.ringkasanEksekutif || '', { templat: 're-standar', latar: lat, kaki: [p.kartu.pemberiDana, p.kartu.pelaksana].filter(Boolean).join('\n') }); MAS.ekspor.unduh(await MAS.ekspor.blob(doc), 'Ringkasan Eksekutif ' + U.namaBerkas(p.judul).slice(0, 60) + '.docx'); };
  A.tambahVersiPB = async () => { const p = S.p(); const v = { id: U.id('pb'), audiens: await S.isian('Audiens versi ini (mis. Pemerintah Provinsi Kalimantan Timur):', '') || 'Audiens', templat: 'pb-standar', kartu: p.registri.nilai.slice(0, 3).map((n) => n.id), teks: '' }; p.versiPB.push(v); S.ui.pbBuka = v.id; S.simpanP(p); S.render(); };
  A.hapusVersiPB = async (el) => { const p = S.p(); if (!await S.yakin('Hapus versi ini?')) return; p.versiPB = p.versiPB.filter((v) => v.id !== el.dataset.v); S.simpanP(p); S.render(); };
  A.chipKartu = async (el) => { const p = S.p(); const v = p.versiPB.find((x) => x.id === el.dataset.v); const id = el.dataset.x; v.kartu = (v.kartu || []).includes(id) ? v.kartu.filter((x) => x !== id) : (v.kartu || []).concat(id).slice(-3); S.ui.pbBuka = v.id; S.simpanP(p); S.render(); };
  A.terimaPB = async (el) => { const p = S.p(); const v = p.versiPB.find((x) => x.id === el.dataset.v); const t = U.bacaJawaban((S.ui.tempelPB || {})[v.id] || '').teks; if (!t) return; v.teks = t; S.ui.tempelPB[v.id] = ''; S.ui.pbBuka = v.id; S.simpanP(p); S.render(); };
  A.eksporPB = async (el) => { const p = S.p(); const v = p.versiPB.find((x) => x.id === el.dataset.v); const t = MAS.proyek.templat(S.bank.templat, v.templat || 'pb-standar') || {}; const lat = await MAS.ekspor.latar({ kertas: (t.format || {}).kertas || 'F4', warna: (t.cover || {}).warna || '#2f5d86', gaya: 'pb', gambar: p.cover.gambar || null }); const doc = MAS.ekspor.policyBrief(p, S.bank, v, { latar: lat }); MAS.ekspor.unduh(await MAS.ekspor.blob(doc), `Policy Brief ${U.namaBerkas(v.audiens)}.docx`); };

  // Turunan, poster, HKI
  T.turunanHKI = (p) => {
    const hk = p.hki = p.hki || { jenis: 'Poster', judul: p.judul, pencipta: (p.kartu.tim || []).slice(), pemegang: (p.kartu.tim || []).slice(0, 1), sinopsis: '' };
    const lapor = p.jenis === 'riset' || p.jenis === 'pkm';
    return `${lapor ? `<div class="kartu"><h3>Turunan: laporan menjadi artikel</h3><p class="kecil">Membuat proyek artikel baru yang membawa registri angka, kumpulan referensi, tim, dan ringkasan laporan. Ideasi artikel akan memakai titik awal "laporan" dengan pemeriksaan HARKing. Ucapan terima kasih pemberi dana disiapkan otomatis.</p><div class="baris"><button class="utama" data-a="buatTurunan" data-x="artikel">Buat artikel Scopus</button>${p.jenis === 'pkm' ? '<button class="utama" data-a="buatTurunan" data-x="artikel-pkm">Buat artikel PKM</button>' : ''}</div></div>` : ''}
      <div class="kartu"><h3>Poster ilmiah & infografis</h3><div class="baris"><button data-a="salinPrompt" data-x="poster">Salin prompt teks poster</button><button class="utama" data-a="renderPoster" data-x="poster">Render poster (A3, PNG)</button><button data-a="renderPoster" data-x="info">Render infografis (1080×1350)</button></div>
        <textarea data-p="poster" style="margin-top:8px;min-height:130px" placeholder="Tempel teks poster (bagian ## Judul, ## Latar, ## Metode, ## Temuan, ## Rekomendasi, ## Kontak)">${esc(p.poster || '')}</textarea><div id="pratPoster"></div></div>
      <div class="kartu"><h3>Modul / buku saku (dari teks)</h3><p class="kecil">Tempel teks modul (markdown ringan), unduh sebagai .docx A5.</p><textarea data-p="modul" style="min-height:90px">${esc(p.modul || '')}</textarea><button style="margin-top:6px" data-a="eksporModul">Unduh modul .docx (A5)</button></div>
      <div class="kartu"><h3>Paket pendaftaran hak cipta (HKI)</h3><div class="kisi k3"><div><label>Jenis ciptaan</label><select data-p="hki.jenis">${['Poster', 'Model kanvas (BMC)', 'Infografis', 'Modul / buku saku', 'Program komputer', 'Karya tulis', 'Buku'].map((j) => `<option ${hk.jenis === j ? 'selected' : ''}>${j}</option>`).join('')}</select></div><div style="grid-column:span 2"><label>Judul ciptaan</label><input type="text" data-p="hki.judul" value="${esc(hk.judul || '')}"></div></div>
        <label style="margin-top:8px">Pencipta</label><div>${S.bank.tim.map((t) => `<span class="chip ${hk.pencipta.includes(t.id) ? 'pilih' : ''}" data-a="chipHKI" data-k="pencipta" data-x="${t.id}">${esc(t.nama)}</span>`).join('')}</div>${hk.pencipta.length > 3 ? '<div class="spanduk peringatan">Lebih dari 3 pencipta: sertifikat memuat maksimal 3 nama dan ada biaya tambahan per pencipta (menurut formulir pendaftaran Bapak).</div>' : ''}
        <label style="margin-top:8px">Pemegang hak cipta</label><div>${S.bank.tim.filter((t) => hk.pencipta.includes(t.id)).map((t) => `<span class="chip ${hk.pemegang.includes(t.id) ? 'pilih' : ''}" data-a="chipHKI" data-k="pemegang" data-x="${t.id}">${esc(t.nama)}</span>`).join('')}</div>
        <div class="baris" style="margin-top:8px"><button data-a="salinPrompt" data-x="sinopsis">Salin prompt sinopsis</button></div><textarea class="teks" data-p="hki.sinopsis" style="margin-top:6px;min-height:100px" placeholder="Sinopsis/deskripsi ciptaan">${esc(hk.sinopsis || '')}</textarea>
        <div class="baris" style="margin-top:6px"><button class="utama" data-a="eksporHKI">Unduh formulir + surat pernyataan (.docx)</button><span class="kecil">NIK diisi saat pendaftaran. Tanda tangan dan meterai manual.</span></div></div>`;
  };
  A.chipHKI = async (el) => { const p = S.p(); const k = el.dataset.k; const a = p.hki[k]; p.hki[k] = a.includes(el.dataset.x) ? a.filter((x) => x !== el.dataset.x) : a.concat(el.dataset.x); S.simpanP(p); S.render(); };
  A.eksporHKI = async () => { const p = S.p(); const doc = MAS.ekspor.hki(p, S.bank, p.hki); MAS.ekspor.unduh(await MAS.ekspor.blob(doc), 'Paket HKI ' + U.namaBerkas(p.hki.judul || p.judul).slice(0, 60) + '.docx'); };
  A.eksporModul = async () => { const p = S.p(); const doc = MAS.ekspor.generik(p, S.bank, 'Modul', p.modul || '', { format: { kertas: 'A5', margin: [2, 1.8, 2, 2], font: 'Cambria', ukuran: 10.5, spasi: 1.15 } }); MAS.ekspor.unduh(await MAS.ekspor.blob(doc), 'Modul ' + U.namaBerkas(p.judul).slice(0, 60) + '.docx'); };
  A.renderPoster = async (el) => {
    const p = S.p(); const info = el.dataset.x === 'info'; const teks = U.bacaJawaban(p.poster || '').teks;
    const url = await MAS.ekspor.poster(p, S.bank, teks, info ? { w: 1080, h: 1350 } : {});
    const box = $('#pratPoster'); box.innerHTML = `<img class="prev" src="${url}" style="max-height:480px;margin-top:8px"><div class="baris" style="margin-top:6px"><button class="utama" id="unduh-poster">Unduh PNG</button>${MAS.ekspor.posterTerlaluPanjang ? '<span class="spanduk peringatan">Teks melebihi ruang poster; ringkas teks atau pakai format A3.</span>' : ''}</div>`;
    $('#unduh-poster').onclick = async () => { const c = url.startsWith('data:') ? url.slice(url.indexOf(',') + 1) : ''; const b = c ? new Blob([Uint8Array.from(atob(c), (x) => x.charCodeAt(0))], { type: 'image/png' }) : await (await fetch(url)).blob(); MAS.ekspor.unduh(b, (info ? 'Infografis ' : 'Poster ') + U.namaBerkas(p.judul).slice(0, 60) + '.png'); };
  };
  A.buatTurunan = async (el) => {
    const s = S.p(); const jenis = el.dataset.x;
    const tplJ = S.bank.templat.find((t) => t.jenis === (jenis === 'artikel-pkm' ? 'jurnal-pkm' : 'jurnal'));
    const kartu = Object.assign(U.salin(s.kartu), { target: tplJ ? tplJ.id : '', targetNama: tplJ ? tplJ.nama : '', bahasa: 'en', titikAwal: 'laporan', metode: jenis === 'artikel-pkm' ? 'pkm' : s.kartu.metode });
    const p = MAS.proyek.baru(jenis, kartu, 'Artikel turunan: ' + (s.judul || ''));
    p.registri = U.salin(s.registri); p.pustaka = s.pustaka.slice(); p.sciteJudul = s.sciteJudul;
    p.turunan = { dari: s.id, dariJudul: s.judul, ringkasanSumber: MAS.proyek.ringkasSumber(s, 9000) };
    p.unit = MAS.proyek.bentukUnit(p, S.bank.templat);
    const dek = p.unit.find((u) => u.kunci === 'deklarasi'); if (dek) dek.outline = `Funding: sebutkan pemberi dana "${s.kartu.pemberiDana || '[pemberi dana]'}"${s.kartu.nomorKontrak ? ' dengan nomor kontrak ' + s.kartu.nomorKontrak : ' [PERLU DATA: nomor kontrak]'}.\nSepakati urutan penulis dengan tim: ${S.bank.tim.filter((t) => (s.kartu.tim || []).includes(t.id)).map((t) => t.nama).join(', ')}.`;
    S.proyek.push(p); await St.simpanProyek(p); S.toast('Proyek artikel turunan dibuat. Mulai dari Ideasi.'); S.ke(`#/proyek/${p.id}/ideasi`);
  };

  // ------------------------------------------------------------------
  // KEUANGAN: RAB & SPJ
  // ------------------------------------------------------------------
  T.keuangan = (p) => {
    const k = p.keuangan; const sk = S.bank.skema.find((x) => (x.id || x.nama) === k.skema) || S.bank.skema[0]; k.standarBiaya = S.bank.standar.concat(sk.standar || []);
    const kat = (sk.kategori || []).map((x) => x.nama); const cekR = MAS.keuangan.cekRAB(k, sk); const cekS = MAS.keuangan.cekSPJ(k, S.bank.pajak);
    const tot = MAS.keuangan.totalRAB(k.rab); const per = MAS.keuangan.perKategori(k.rab); const rek = MAS.keuangan.rekapPos(k);
    const ui = S.ui.imporSPJ && S.ui.imporSPJ.proyek === p.id ? S.ui.imporSPJ : null;
    const namaTim = S.bank.tim.filter((t) => (p.kartu.tim || []).includes(t.id)).map((t) => t.nama);
    return `<div class="kartu"><div class="kisi k4"><div><label>Skema</label><select data-p="keuangan.skema" data-render="1">${S.bank.skema.map((x) => `<option value="${esc(x.id || x.nama)}" ${(x.id || x.nama) === k.skema ? 'selected' : ''}>${esc(x.nama)}</option>`).join('')}</select></div><div><label>Periode mulai</label><input type="date" data-p="keuangan.periode.mulai" value="${esc(k.periode.mulai)}"></div><div><label>Periode selesai</label><input type="date" data-p="keuangan.periode.selesai" value="${esc(k.periode.selesai)}"></div><div><label>Total RAB</label><div class="skor">${U.rupiah(tot)}</div></div></div>${sk.pagu ? `<div class="kecil">Pagu: <b>${U.rupiah(sk.pagu)}</b>, ${sk.pagu >= tot ? `sisa ${U.rupiah(sk.pagu - tot)}` : `kelebihan ${U.rupiah(tot - sk.pagu)}`}.</div>` : ''}${(sk.dilarang || []).length ? `<details><summary>Tidak boleh dibiayai (${sk.dilarang.length})</summary><ul>${sk.dilarang.map((z) => `<li>${esc(z.isi)}</li>`).join('')}</ul></details>` : ''}<div class="kecil">Batas persentase skema dan standar biaya diatur di <a href="#/bank/biaya">Bank Harga, Biaya & Pajak</a>.</div></div>
      <div class="kartu"><h3>RAB</h3><div class="baris"><button data-a="tambahRAB">+ Item</button><button data-a="salinPrompt" data-x="harga">Salin prompt cari harga (item dicentang)</button><button class="utama" data-a="eksporRAB">Unduh RAB .xlsx</button></div>
        <div style="overflow:auto;margin-top:8px"><table class="data"><tr><th></th><th>Kategori</th><th>Uraian</th><th>Spesifikasi</th><th>Satuan</th><th>Vol</th><th>Harga</th><th>Jumlah</th><th>Sumber / tautan</th><th>Tgl akses</th><th></th></tr>
        ${k.rab.map((x, i) => `<tr><td><input type="checkbox" data-p="keuangan.rab.${i}.pilih" ${x.pilih ? 'checked' : ''}></td><td><select data-p="keuangan.rab.${i}.kategori" data-render="1">${kat.map((c) => `<option ${x.kategori === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></td><td><input type="text" data-p="keuangan.rab.${i}.uraian" value="${esc(x.uraian || '')}"></td><td><input type="text" data-p="keuangan.rab.${i}.spesifikasi" value="${esc(x.spesifikasi || '')}"></td><td><input type="text" data-p="keuangan.rab.${i}.satuan" value="${esc(x.satuan || '')}" style="width:70px"></td><td><input type="number" data-p="keuangan.rab.${i}.volume" value="${x.volume || ''}" style="width:70px" data-render="1"></td><td><input type="number" data-p="keuangan.rab.${i}.harga" value="${x.harga || ''}" style="width:110px" data-render="1"></td><td style="white-space:nowrap">${U.rupiah(MAS.keuangan.jumlahItem(x))}</td><td><input type="text" data-p="keuangan.rab.${i}.sumber" value="${esc(x.sumber || '')}" placeholder="sumber"><input type="url" data-p="keuangan.rab.${i}.tautan" value="${esc(x.tautan || '')}" placeholder="tautan"></td><td><input type="date" data-p="keuangan.rab.${i}.tanggal" value="${esc(x.tanggal || '')}"></td><td><button class="kecil bahaya" data-a="hapusRAB" data-i="${i}">×</button></td></tr>`).join('')}</table></div>
        <div class="kisi k2" style="margin-top:10px"><div><label>Tempel hasil pencarian harga dari Claude</label><textarea data-ui="tempelHarga" style="min-height:70px">${esc(S.ui.tempelHarga || '')}</textarea><button class="kecil" data-a="terimaHarga" style="margin-top:4px">Terapkan ke RAB & simpan ke Bank Harga</button></div>
        <div><label>Rekap per kategori</label><table class="data">${Object.entries(per).map(([c, v]) => { const b = (sk.kategori || []).find((x) => x.nama === c); return `<tr><td>${esc(c)}</td><td>${U.rupiah(v)}</td><td>${tot ? (v / tot * 100).toFixed(1).replace('.', ',') + '%' : ''}${b && b.maks ? ' / maks ' + b.maks + '%' : ''}</td></tr>`; }).join('')}</table></div></div>
        <h3 style="margin-top:10px">Temuan RAB ${S.lencanaTemuan(cekR)}</h3>${S.htmlTemuan(cekR)}</div>
      <div class="kartu"><h3>SPJ (pertanggungjawaban)</h3><p class="kecil">Masukkan pengeluaran nyata. Transaksi dipetakan ke pos RAB (induk); rincian SPJ boleh lebih spesifik daripada RAB. Kamus pemetaan belajar dari pilihan Bapak.</p>
        <div class="baris"><button data-a="imporSPJ">Impor XLSX/CSV</button><button data-a="imporSPJDocx">Impor tabel dari .docx</button><button data-a="salinPrompt" data-x="nota">Salin prompt baca nota (foto)</button><button data-a="tambahSPJ">+ Transaksi</button><button class="utama" data-a="eksporSPJ">Unduh SPJ .xlsx</button><button data-a="eksporKuitansi">Unduh kuitansi honor .docx</button></div>
        ${ui ? `<div class="kartu" style="margin-top:8px;background:#faf8f3"><h3>Pemetaan kolom</h3><div class="kisi k4">${MAS.keuangan.FIELD_SPJ.map((f) => `<div><label>${f}</label><select data-ui="imporSPJ.peta.${f}"><option value="">-</option>${ui.kepala.map((h, j) => `<option value="${j}" ${String(ui.peta[f]) === String(j) ? 'selected' : ''}>${esc(h || 'kolom ' + (j + 1))}</option>`).join('')}</select></div>`).join('')}</div><div class="baris" style="margin-top:8px"><button class="utama" data-a="terapkanImporSPJ">Impor ${ui.baris.length} baris</button><button data-a="batalImporSPJ">Batal</button><span class="kecil">Pemetaan disimpan untuk sumber berikutnya.</span></div></div>` : ''}
        <div style="margin-top:8px"><label>Tempel hasil baca nota dari Claude</label><textarea data-ui="tempelNota" style="min-height:60px">${esc(S.ui.tempelNota || '')}</textarea><button class="kecil" data-a="terimaNota" style="margin-top:4px">Tambahkan transaksi</button></div>
        <div style="overflow:auto;margin-top:8px"><table class="data"><tr><th>Tanggal</th><th>No. bukti</th><th>Uraian</th><th>Vol</th><th>Harga</th><th>Jumlah</th><th>Vendor/penerima</th><th>Pos RAB</th><th>Peneliti</th><th>Pajak</th><th></th></tr>
        ${k.spj.map((x, i) => { const saran = x.pos ? '' : MAS.keuangan.saranPos(k, x.uraian); return `<tr><td><input type="text" data-p="keuangan.spj.${i}.tanggal" value="${esc(x.tanggal || '')}" style="width:100px"></td><td><input type="text" data-p="keuangan.spj.${i}.noBukti" value="${esc(x.noBukti || '')}" style="width:80px"></td><td><input type="text" data-p="keuangan.spj.${i}.uraian" value="${esc(x.uraian || '')}"></td><td><input type="number" data-p="keuangan.spj.${i}.volume" value="${x.volume || ''}" style="width:60px"></td><td><input type="number" data-p="keuangan.spj.${i}.harga" value="${x.harga || ''}" style="width:100px"></td><td><input type="number" data-p="keuangan.spj.${i}.jumlah" value="${x.jumlah || ''}" style="width:110px"></td><td><input type="text" data-p="keuangan.spj.${i}.vendor" value="${esc(x.vendor || '')}"></td><td><select data-ganti="posSPJ" data-i="${i}"><option value="">${saran ? 'saran: ' + esc(saran) : '-'}</option>${kat.map((c) => `<option ${x.pos === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>${saran ? `<button class="kecil" data-a="pakaiSaran" data-i="${i}" data-x="${esc(saran)}">✓</button>` : ''}</td><td><select data-p="keuangan.spj.${i}.peneliti"><option value="">-</option>${namaTim.map((n) => `<option ${x.peneliti === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></td><td><select data-p="keuangan.spj.${i}.pajak">${S.bank.pajak.map((t) => `<option value="${esc(t.kode)}" ${x.pajak === t.kode ? 'selected' : ''}>${esc(t.kode)}</option>`).join('')}</select></td><td><button class="kecil bahaya" data-a="hapusSPJ" data-i="${i}">×</button></td></tr>`; }).join('')}</table></div>
        <div class="kisi k2" style="margin-top:10px"><div><h3>Realisasi per pos</h3><table class="data"><tr><th>Pos</th><th>Anggaran</th><th>Realisasi</th><th>Sisa</th></tr>${rek.map((r) => `<tr><td>${esc(r.pos)}</td><td>${U.rupiah(r.anggaran)}</td><td>${U.rupiah(r.realisasi)}</td><td style="color:${r.sisa < 0 ? 'var(--merah)' : 'inherit'}">${U.rupiah(r.sisa)}</td></tr>`).join('')}</table></div>
        <div><h3>Per peneliti</h3><table class="data"><tr><th>Peneliti</th><th>Transaksi</th><th>Jumlah</th><th>Potongan pajak</th></tr>${MAS.keuangan.rekapPeneliti(k, S.bank.pajak).map((r) => `<tr><td>${esc(r.peneliti)}</td><td>${r.transaksi}</td><td>${U.rupiah(r.jumlah)}</td><td>${U.rupiah(r.potongan)}</td></tr>`).join('')}</table></div></div>
        <h3 style="margin-top:10px">Temuan SPJ ${S.lencanaTemuan(cekS)}</h3>${S.htmlTemuan(cekS)}</div>`;
  };
  A.tambahRAB = async () => { const p = S.p(); const sk = S.bank.skema.find((x) => (x.id || x.nama) === p.keuangan.skema) || S.bank.skema[0]; p.keuangan.rab.push({ id: U.id('rab'), kategori: (sk.kategori[0] || {}).nama || '', uraian: '', volume: 1, harga: 0 }); S.simpanP(p); S.render(); };
  A.hapusRAB = async (el) => { const p = S.p(); p.keuangan.rab.splice(Number(el.dataset.i), 1); S.simpanP(p); S.render(); };
  A.terimaHarga = async () => {
    const p = S.p(); const h = MAS.keuangan.uraiHarga(S.ui.tempelHarga || ''); if (!h.length) { S.toast('Tidak ada baris harga yang terbaca.', true); return; }
    h.forEach((x) => S.bank.harga.push(x)); await St.simpanBank(S.bank, 'harga');
    let n = 0; p.keuangan.rab.forEach((r) => { const c = h.filter((x) => U.normal(x.uraian) === U.normal(r.uraian) || U.normal(x.uraian).includes(U.normal(r.uraian))); if (c.length && r.uraian) { const m = c.sort((a, b) => a.harga - b.harga)[Math.floor((c.length - 1) / 2)]; Object.assign(r, { harga: m.harga, sumber: m.sumber, tautan: m.tautan, tanggal: m.tanggal, satuan: r.satuan || m.satuan, pilih: false }); n++; } });
    S.ui.tempelHarga = ''; S.simpanP(p); S.toast(`${h.length} harga disimpan ke Bank Harga; ${n} item RAB diisi (nilai tengah bila ada beberapa sumber).`); S.render();
  };
  A.eksporRAB = async () => { const p = S.p(); MAS.ekspor.unduh(new Blob([MAS.ekspor.xlsxRAB(p)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'RAB ' + U.namaBerkas(p.judul).slice(0, 60) + '.xlsx'); };
  A.eksporSPJ = async () => { const p = S.p(); MAS.ekspor.unduh(new Blob([MAS.ekspor.xlsxSPJ(p, S.bank.pajak)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'SPJ ' + U.namaBerkas(p.judul).slice(0, 60) + '.xlsx'); };
  A.eksporKuitansi = async () => { const p = S.p(); const h = p.keuangan.spj.filter((x) => /honor/i.test((x.pos || '') + ' ' + x.uraian)); MAS.ekspor.unduh(await MAS.ekspor.blob(MAS.ekspor.kuitansi(p, h, S.bank.pajak)), 'Kuitansi honor ' + U.namaBerkas(p.judul).slice(0, 50) + '.docx'); };
  A.tambahSPJ = async () => { const p = S.p(); p.keuangan.spj.push({ id: U.id('trx'), tanggal: U.tanggal(), noBukti: '', uraian: '', volume: 1, harga: 0, jumlah: 0, vendor: '', pos: '', peneliti: '', pajak: '-' }); S.simpanP(p); S.render(); };
  A.hapusSPJ = async (el) => { const p = S.p(); p.keuangan.spj.splice(Number(el.dataset.i), 1); S.simpanP(p); S.render(); };
  A.posSPJ = async (el) => { const p = S.p(); const x = p.keuangan.spj[Number(el.dataset.i)]; x.pos = el.value; if (x.pos) MAS.keuangan.belajar(p.keuangan, x.uraian, x.pos); S.simpanP(p); S.render(); };
  A.pakaiSaran = async (el) => { const p = S.p(); const x = p.keuangan.spj[Number(el.dataset.i)]; x.pos = el.dataset.x; MAS.keuangan.belajar(p.keuangan, x.uraian, x.pos); S.simpanP(p); S.render(); };
  A.terimaNota = async () => { const p = S.p(); const t = MAS.keuangan.uraiNota(S.ui.tempelNota || ''); if (!t.length) { S.toast('Tidak ada baris nota yang terbaca.', true); return; } t.forEach((x) => { x.pos = MAS.keuangan.saranPos(p.keuangan, x.uraian) ? '' : ''; }); p.keuangan.spj.push(...t); S.ui.tempelNota = ''; S.simpanP(p); S.toast(`${t.length} transaksi ditambahkan. Periksa kolom Pos RAB.`); S.render(); };
  const siapkanImpor = (p, baris, sumber) => { const kepala = (baris[0] || []).map(String); const peta = S.bank.peta[sumber] || MAS.keuangan.tebakPeta(kepala); S.ui.imporSPJ = { proyek: p.id, kepala, baris: baris.slice(1), peta, sumber }; S.render(); };
  A.imporSPJ = async () => { const p = S.p(); const [f] = await S.pilihBerkas('.xlsx,.xls,.csv'); if (!f) return; const buf = new Uint8Array(await S.bacaBerkas(f)); let h = MAS.registri.dariLembar(buf); if (h.lembar.length > 1) { const nm = await S.isian('Lembar mana? ' + h.lembar.join(', '), h.lembar[0]); if (!nm) return; h = MAS.registri.dariLembar(buf, nm); } siapkanImpor(p, h.baris, (h.baris[0] || []).join('|').slice(0, 120)); };
  A.imporSPJDocx = async () => { const p = S.p(); const [f] = await S.pilihBerkas('.docx'); if (!f) return; const d = await U.bacaDocx(await S.bacaBerkas(f)); const tb = d.blok.filter((b) => b.t === 'tabel').sort((a, b) => b.baris.length - a.baris.length)[0]; if (!tb) { S.toast('Tidak ada tabel di dokumen.', true); return; } siapkanImpor(p, tb.baris, (tb.baris[0] || []).join('|').slice(0, 120)); };
  A.terapkanImporSPJ = async () => { const p = S.p(); const u = S.ui.imporSPJ; const peta = {}; Object.entries(u.peta).forEach(([k, v]) => { if (v !== '' && v != null) peta[k] = Number(v); }); const t = MAS.keuangan.imporBaris(u.baris, peta); p.keuangan.spj.push(...t); S.bank.peta[u.sumber] = peta; await St.simpanBank(S.bank, 'peta'); S.ui.imporSPJ = null; S.simpanP(p); S.toast(`${t.length} transaksi diimpor.`); S.render(); };
  A.batalImporSPJ = async () => { S.ui.imporSPJ = null; S.render(); };

  // ------------------------------------------------------------------
  // REVIEW ARTIKEL
  // ------------------------------------------------------------------
  const KATA_ID = new Set('yang dan untuk dengan tidak ini dalam pada atau bukan harus jika serta oleh dari ke sebagai adalah membaca menilai artikel penulis hanya secara'.split(' '));
  const KATA_EN = new Set('the and of to is that with for are this which not be by as on was were have has should authors article'.split(' '));
  S.skorIndonesia = (t) => { const w = U.normal(t).split(/[^a-z]+/).filter(Boolean); return w.length ? w.filter((x) => KATA_ID.has(x)).length / w.length : 0; };
  S.skorInggris = (t) => { const w = U.normal(t).split(/[^a-z]+/).filter(Boolean); return w.length ? w.filter((x) => KATA_EN.has(x)).length / w.length : 0; };
  const profilReview = (r) => MAS.proyek.templat(S.bank.templat, r.profil) || { id: '', nama: '-', aturan: { kriteria: [], pertanyaan: [], pedoman: [], rekomendasi: [] } };
  const LBL = (r, a) => MAS.prompt.LABEL_REVIEW[r.bahasa || (a && a.bahasaLaporan) || 'en'] || MAS.prompt.LABEL_REVIEW.en;
  const STATUS_POIN = ['Resolved', 'Partially resolved', 'Not resolved', 'Not addressed'];
  const STATUS_ID = { Resolved: 'Sudah diperbaiki', 'Partially resolved': 'Diperbaiki sebagian', 'Not resolved': 'Belum diperbaiki', 'Not addressed': 'Tidak ditanggapi' };

  S.view.reviewBaru = () => {
    const prof = S.bank.templat.filter((t) => t.jenis === 'review');
    const u = S.ui.rev = S.ui.rev || { profil: (prof[0] || {}).id, mode: 'orang' };
    const pr = MAS.proyek.templat(S.bank.templat, u.profil) || { aturan: {} }; const ka = pr.aturan.kebijakanAI || 'periksa';
    return `<h1>Review artikel</h1><div class="tab">${Object.entries(D.JENIS_PROYEK).map(([k, v]) => `<a href="#/baru/${k}" class="${k === 'review' ? 'aktif' : ''}">${v.nama}</a>`).join('')}</div>
      <div class="kartu"><div class="kisi k2"><div><label>Judul / ID naskah</label><input type="text" data-ui="rev.judul" value="${esc(u.judul || '')}"></div><div><label>Profil reviewer (jurnal)</label><select data-ui="rev.profil" data-render="1">${prof.map((t) => `<option value="${t.id}" ${u.profil === t.id ? 'selected' : ''}>${esc(t.nama)}</option>`).join('')}</select><div class="kecil">Tambah formulir jurnal lain di Bank Templat (jenis: review).</div></div>
      <div><label>Jenis review</label><select data-ui="rev.mode"><option value="orang">Naskah orang lain (undangan jurnal)</option><option value="sendiri" ${u.mode === 'sendiri' ? 'selected' : ''}>Naskah sendiri sebelum submit</option></select></div>
      <div><label>Bahasa laporan</label><select data-ui="rev.bahasa"><option value="">ikuti profil (${pr.aturan.bahasaLaporan === 'id' ? 'Indonesia' : 'English'})</option><option value="en" ${u.bahasa === 'en' ? 'selected' : ''}>English</option><option value="id" ${u.bahasa === 'id' ? 'selected' : ''}>Bahasa Indonesia</option></select></div></div>
      <div class="kecil" style="margin-top:8px">Kebijakan AI di profil ini: <b>${ka === 'tidak' ? 'melarang' : ka === 'boleh' ? 'mengizinkan' : 'belum dicek'}</b>. Alur Claude bisa dinyalakan atau dimatikan per review dengan centang di halaman proyek.</div>
      <div class="baris" style="margin-top:12px"><button class="utama" data-a="buatReview">Buat proyek review</button></div></div>`;
  };
  const reviewBaru = (prof, o) => ({ profil: prof.id, mode: o.mode || 'orang', bahasa: o.bahasa || (prof.aturan || {}).bahasaLaporan || 'en', modeAI: o.mode === 'sendiri' || ((prof.aturan || {}).kebijakanAI || 'periksa') !== 'tidak', naskah: '', catatan: '', jawaban: '', perKriteria: {}, jawabQ: {}, isian: {}, saran: {}, ringkas: '', kekuatan: '', editor: '', mayor: '', minor: '', isuBaru: '', rekomendasi: '', laporan: '', laporanEditor: '', putaran: 1, poinLama: [] });
  A.buatReview = async () => { const u = S.ui.rev; const prof = profilReview({ profil: u.profil }); const p = MAS.proyek.baru('review', { target: u.profil, bahasa: u.bahasa || 'en' }, u.judul || 'Review'); p.review = reviewBaru(prof, u); S.proyek.push(p); await St.simpanProyek(p); S.ui.rev = null; S.ke(`#/proyek/${p.id}`); };

  // ---- nilai kolom formulir
  S.nilaiKolom = (r, a, k) => {
    r.isian = r.isian || {};
    if (k.sumber === 'otomatis:laporan' || k.sumber === 'otomatis:penulis') return r.laporan || '';
    if (k.sumber === 'otomatis:editor') return r.laporanEditor || '';
    if (k.sumber === 'otomatis:rekomendasi') return r.rekomendasi || '';
    if (k.sumber === 'otomatis:sitasi') return (r.sitasi || []).join('\n');
    if (k.sumber === 'otomatis:kuesioner') return (a.pertanyaan || []).map((x, i) => `${i + 1}. ${x.teks} ${(r.jawabQ || {})['q' + i] || '-'}`).join('\n');
    const v = r.isian[k.id]; if (v != null && v !== '' && !(Array.isArray(v) && !v.length)) return v;
    return k.ingat ? (k.nilaiIngat || '') : '';
  };
  const semuaKolom = (a) => [].concat(...(a.halaman || []).map((h) => h.kolom || []));
  const kolomTampil = (r, a, k) => { if (!k.syarat) return true; const ks = semuaKolom(a).find((x) => x.id === k.syarat.kolom); return ks && String(S.nilaiKolom(r, a, ks)) === k.syarat.nilai; };
  const teksNilai = (v) => Array.isArray(v) ? v.join('; ') : String(v == null ? '' : v);

  // ---- pemeriksaan konsistensi (peringatan saja)
  S.cekReview = (p, prof) => {
    const r = p.review; const a = prof.aturan || {}; const t = []; const q = a.pertanyaan || []; const jw = q.map((x, i) => (r.jawabQ || {})['q' + i]).filter(Boolean);
    const negatif = jw.filter((x) => /^(No|Partly)$/i.test(x)).length; const semuaYa = jw.length && jw.every((x) => /^Yes$/i.test(x));
    const rek = r.rekomendasi || ''; const berat = /reject|not approved|major|ditolak|mayor/i.test(rek); const ringan = /^(accept|approved|diterima)$/i.test(rek);
    if (semuaYa && berat) t.push({ tingkat: 'kuning', pesan: `Semua jawaban kuesioner "Yes", tetapi rekomendasi ${rek}.` });
    if (negatif >= Math.max(2, Math.ceil(q.length / 2)) && ringan) t.push({ tingkat: 'kuning', pesan: `${negatif} jawaban kuesioner No/Partly, tetapi rekomendasi ${rek}.` });
    const sig = semuaKolom(a).find((k) => k.id === 'signif');
    if (sig && S.nilaiKolom(r, a, sig) === 'Yes') { if (/not approved/i.test(rek)) t.push({ tingkat: 'kuning', pesan: 'Artikel dinilai "major significance", tetapi statusnya Not Approved.' }); if (negatif >= 3) t.push({ tingkat: 'kuning', pesan: `Artikel dinilai "major significance", padahal ${negatif} jawaban kuesioner No/Partly.` }); }
    semuaKolom(a).forEach((k) => { if (k.wajib && kolomTampil(r, a, k) && !teksNilai(S.nilaiKolom(r, a, k)).trim()) t.push({ tingkat: 'merah', pesan: `Kolom wajib belum diisi: ${k.label}` }); });
    const coi = semuaKolom(a).find((k) => k.id === 'coi'); if (coi && S.nilaiKolom(r, a, coi) === 'Yes' && !teksNilai((r.isian || {}).coiTeks).trim()) t.push({ tingkat: 'kuning', pesan: 'Konflik kepentingan "Yes" tetapi uraiannya kosong.' });
    if ((r.putaran || 1) > 1) {
      const may = (r.poinLama || []).filter((x) => x.jenis === 'mayor'); const blm = may.filter((x) => /not/i.test(x.status || '')); const kosong = (r.poinLama || []).filter((x) => !x.status);
      if (kosong.length) t.push({ tingkat: 'kuning', pesan: `${kosong.length} poin putaran sebelumnya belum dinilai.` });
      if (may.length && !blm.length && !kosong.length && /major|reject|mayor|ditolak|not approved/i.test(rek)) t.push({ tingkat: 'kuning', pesan: `Semua poin mayor sudah diperbaiki, tetapi rekomendasi tetap ${rek}.` });
      if (blm.length && ringan) t.push({ tingkat: 'merah', pesan: `${blm.length} poin mayor belum diperbaiki, tetapi rekomendasi ${rek}.` });
      if (/\[LAMA\]/.test(r.isuBaru || '')) t.push({ tingkat: 'kuning', pesan: 'Ada isu baru bertanda [LAMA] (sudah ada di versi pertama). Pertimbangkan apakah cukup serius untuk diangkat sekarang.' });
    }
    const bhs = r.bahasa || a.bahasaLaporan || 'en';
    [r.laporan, r.laporanEditor].forEach((teks) => { if (!teks) return; U.kalimat(teks).filter((x) => U.kata(x) > 6 && (bhs === 'en' ? S.skorIndonesia(x) > 0.12 : S.skorInggris(x) > 0.18)).slice(0, 6).forEach((x) => t.push({ tingkat: 'merah', pesan: `Kalimat berbahasa ${bhs === 'en' ? 'Indonesia' : 'Inggris'} di laporan berbahasa ${bhs === 'en' ? 'Inggris' : 'Indonesia'}.`, cuplikan: x })); });
    return t;
  };
  // ---- cek kepatuhan naskah terhadap instruksi penulis (lokal, tanpa AI)
  S.cekNaskah = (r, a) => {
    const c = a.cekNaskah; const t = []; if (!c || !r.naskah) return t;
    const teks = r.naskah; const n = U.kata(teks);
    if (c.batasKata) t.push({ tingkat: n > c.batasKata ? 'kuning' : 'abu', pesan: `Panjang naskah ${n.toLocaleString('id-ID')} kata (batas ${c.batasKata.toLocaleString('id-ID')} termasuk referensi dan keterangan gambar/tabel).` });
    const ab = (teks.match(/\babstract\b[:\s]*\n?([\s\S]{50,3000}?)\n\s*(keywords?|key words|jel|introduction|1\.?\s*introduction)\b/i) || [])[1];
    if (c.abstrak) t.push(ab ? { tingkat: U.kata(ab) > c.abstrak ? 'kuning' : 'abu', pesan: `Abstrak ${U.kata(ab)} kata (batas ${c.abstrak}).` } : { tingkat: 'abu', pesan: 'Abstrak tidak terdeteksi otomatis.' });
    const kk = (teks.match(/\bkey\s?words?\s*[:—-]\s*(.+)/i) || [])[1];
    if (c.kataKunci) { const j = kk ? kk.split(/[;,·•]/).map((x) => x.trim()).filter(Boolean).length : 0; t.push(kk ? { tingkat: j < c.kataKunci[0] || j > c.kataKunci[1] ? 'kuning' : 'abu', pesan: `${j} kata kunci (diminta ${c.kataKunci[0]} sampai ${c.kataKunci[1]}).` } : { tingkat: 'abu', pesan: 'Kata kunci tidak terdeteksi otomatis.' }); }
    (c.deklarasi || []).forEach((d) => { if (!new RegExp(d.replace(/\s+/g, '\\s*'), 'i').test(teks)) t.push({ tingkat: 'kuning', pesan: `Pernyataan "${d}" tidak ditemukan di naskah.` }); });
    return t;
  };

  const naskahPrompt = (r) => ((r.sumber || {}).jenis === 'pdf' ? MAS.pdf.denganLokasi(r.naskah || '', r.sumber.lokasi) : r.naskah || '');
  S.reviewView = (p) => {
    const r = p.review; const prof = profilReview(r); const a = prof.aturan || {}; const q = a.pertanyaan || []; const k = a.kriteria || []; const L = LBL(r, a);
    r.jawabQ = r.jawabQ || {}; r.perKriteria = r.perKriteria || {}; r.isian = r.isian || {}; r.saran = r.saran || {}; if (r.modeAI == null) r.modeAI = r.kebijakanAI !== 'tidak'; if (!r.bahasa) r.bahasa = a.bahasaLaporan || 'en';
    const ep = a.formatLaporan === 'editor-penulis'; const putaran = (r.putaran || 1) > 1; const ka = r.kebijakanAI || a.kebijakanAI || 'periksa';
    const kriteriaIndo = k.length && k.filter((x) => S.skorIndonesia(x) > 0.08).length >= Math.ceil(k.length / 2);
    const prom = r.modeAI ? MAS.prompt.review(p, prof, { naskah: naskahPrompt(r).slice(0, 60000), catatan: r.catatan }) : '';
    const cek = S.cekReview(p, prof); const cekN = S.cekNaskah(r, a);
    const ta = (jalur, ph, tinggi) => `<textarea class="teks" data-p="review.${jalur}" style="min-height:${tinggi || 80}px" placeholder="${esc(ph || '')}">${esc(S.ambilJalur(r, jalur) || '')}</textarea>`;
    return `<div class="baris" style="justify-content:space-between"><div><input type="text" data-p="judul" value="${esc(p.judul)}" style="font:600 20px 'Source Serif 4',Georgia,serif;color:var(--navy);border:0;background:transparent"><div class="kecil">Review • ${esc(prof.nama)} • ${r.mode === 'sendiri' ? 'naskah sendiri' : 'naskah orang lain'} • putaran ${r.putaran || 1}</div></div><div class="baris"><button class="kecil" data-a="putaranBerikutnya">Buat putaran berikutnya</button><button class="kecil bahaya" data-a="hapusProyek">Hapus</button></div></div>
      <div class="kartu"><div class="kisi k4"><div><label>Profil reviewer</label><select data-p="review.profil" data-render="1">${S.bank.templat.filter((t) => t.jenis === 'review').map((t) => `<option value="${t.id}" ${r.profil === t.id ? 'selected' : ''}>${esc(t.nama)}</option>`).join('')}</select></div>
        <div><label>Bahasa laporan</label><select data-p="review.bahasa" data-render="1"><option value="en" ${r.bahasa === 'en' ? 'selected' : ''}>English</option><option value="id" ${r.bahasa === 'id' ? 'selected' : ''}>Bahasa Indonesia</option></select></div>
        <div><label>Kebijakan AI jurnal</label><select data-p="review.kebijakanAI" data-render="1"><option value="">ikuti profil (${ka === 'tidak' ? 'melarang' : ka === 'boleh' ? 'mengizinkan' : 'belum dicek'})</option><option value="periksa" ${r.kebijakanAI === 'periksa' ? 'selected' : ''}>Belum dicek</option><option value="boleh" ${r.kebijakanAI === 'boleh' ? 'selected' : ''}>Mengizinkan</option><option value="tidak" ${r.kebijakanAI === 'tidak' ? 'selected' : ''}>Melarang</option></select></div>
        <div><label>Alur kerja</label><label class="baris" style="font-weight:400;margin-top:6px"><input type="checkbox" data-p="review.modeAI" data-render="1" ${r.modeAI ? 'checked' : ''}> Pakai alur Claude</label></div></div>
        ${r.modeAI && ka === 'tidak' && r.mode !== 'sendiri' ? `<div class="spanduk galat">Profil jurnal ini melarang reviewer mengunggah naskah yang belum terbit ke alat AI${a.catatanAI ? ` (${esc(a.catatanAI)})` : ''}. Alur Claude tetap tersedia atas keputusan Bapak; matikan centang "Pakai alur Claude" untuk bekerja sebagai lembar kerja manual.</div>` : ''}
        ${r.modeAI && ka === 'periksa' && r.mode !== 'sendiri' ? '<div class="spanduk peringatan">Kebijakan AI jurnal belum dicek. Naskah yang direview bersifat rahasia.</div>' : ''}
        ${!r.modeAI ? '<div class="spanduk info">Mode lembar kerja manual: isi penilaian ditulis Bapak. Dashboard menyusun struktur, memeriksa konsistensi, dan merapikan laporan. Semua pemrosesan berjalan di browser ini' + (root.MAS_ARTEFAK ? ' dan proyek ini tidak disalin ke penyimpanan akun.' : '.') + '</div>' : ''}
        ${kriteriaIndo ? `<div class="spanduk peringatan">Kriteria profil ini tampaknya pedoman sikap reviewer, bukan bagian laporan. <button class="kecil" data-a="kriteriaKePedoman" data-x="${esc(prof.id)}">Jadikan pedoman internal (tidak dicetak)</button></div>` : ''}
        ${/f1000/i.test(prof.nama + ' ' + (prof.penerbit || '')) && !semuaKolom(a).some((x) => x.id === 'signif') ? `<div class="spanduk info">Profil ini belum memuat halaman formulir F1000 terbaru (Article Approval Status, area riset, Potential Importance). <button class="kecil" data-a="tambahHalamanF1000" data-x="${esc(prof.id)}">Perbarui halaman formulir F1000</button></div>` : ''}
        ${(a.pedoman || []).length ? `<div class="kecil">${a.pedoman.length} pedoman internal dikirim ke Claude sebagai cara menulis, tidak dicetak di laporan.</div>` : ''}</div>
      ${putaran ? T.putaranReview(p, prof) : ''}
      <div class="kisi k2"><div class="kartu"><h3>Naskah${putaran ? ' revisi' : ''}</h3><button class="kecil" data-a="reviewBerkas">Buka .docx / .pdf</button>${S.panelSumberNaskah(p)}${ta('naskah', root.MAS_ARTEFAK && r.modeAI ? 'Tempel naskah (disimpan di akun Claude pribadi Bapak)' : 'Tempel naskah (disimpan dan diperiksa di browser ini saja)', 150)}<label style="margin-top:6px">Catatan awal Bapak</label>${ta('catatan', '', 60)}${cekN.length ? `<h3 style="margin-top:8px">Kepatuhan terhadap instruksi penulis</h3><div class="kecil">Dihitung lokal di browser.${(r.sumber || {}).jenis === 'pdf' ? ' Dari PDF, angkanya perkiraan.' : ''}</div>${S.htmlTemuan(cekN)}` : ''}</div>
        ${r.modeAI ? `<div class="kartu"><h3>Penilaian oleh Claude</h3><p class="kecil hanya-sambung">Naskah, profil jurnal, dan catatan Bapak dikirim ke Claude; hasilnya langsung masuk ke bagian laporan di bawah.</p><div class="prompt manual">${esc(prom.slice(0, 2400))}${prom.length > 2400 ? '\n… (naskah lengkap ikut tersalin)' : ''}</div><button class="utama" data-a="salinReview" style="margin-top:6px">Salin prompt</button><div class="manual"><label style="margin-top:8px">Tempel jawaban Claude</label><textarea data-p="review.jawaban" style="min-height:110px">${esc(r.jawaban || '')}</textarea><button class="kecil" data-a="terimaReview" style="margin-top:4px">Masukkan ke laporan</button></div></div>` : '<div class="kartu kosong">Alur Claude dimatikan untuk review ini.</div>'}</div>
      ${ep ? `<div class="kartu"><h3>${esc(L.editor)}</h3><div class="kecil">Konflik kepentingan, temuan integritas, penilaian keseluruhan, alasan rekomendasi. Tidak dibaca penulis.</div>${ta('editor', '', 100)}</div>` : ''}
      <div class="kartu"><h3>${esc(L.ringkas)}</h3>${ta('ringkas', '', 80)}${ep && !putaran ? `<label style="margin-top:6px">${esc(L.kekuatan)}</label>${ta('kekuatan', '', 60)}` : ''}</div>
      ${q.length ? `<div class="kartu"><h3>Kuesioner formulir</h3>${q.map((x, i) => `<div style="margin-top:10px"><label>${i + 1}. ${esc(x.teks)}</label><select data-p="review.jawabQ.q${i}" data-render="1" style="width:auto"><option value="">pilih</option>${x.opsi.map((o) => `<option ${r.jawabQ['q' + i] === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select><textarea class="teks" data-p="review.perKriteria.q${i}" style="min-height:50px;margin-top:4px" placeholder="Penjelasan (wajib spesifik bila No/Partly)">${esc(r.perKriteria['q' + i] || '')}</textarea></div>`).join('')}</div>` : ''}
      ${k.length && !kriteriaIndo ? `<div class="kartu"><h3>Bagian laporan</h3>${k.map((x, i) => `<label style="margin-top:8px">${i + 1}. ${esc(x)}</label><textarea class="teks" data-p="review.perKriteria.k${i}" style="min-height:60px">${esc(r.perKriteria['k' + i] || '')}</textarea>`).join('')}</div>` : ''}
      ${putaran ? `<div class="kartu"><h3>${esc(L.baru)}</h3><div class="kecil">Hanya isu yang muncul karena revisi. Tandai [LAMA] bila isu sebenarnya sudah ada di versi pertama.</div>${ta('isuBaru', '', 80)}</div>` : `<div class="kartu"><div class="kisi k2"><div><label>${esc(ep ? L.mayor : L.wajib)}</label>${ta('mayor', '1. ...', 120)}</div><div><label>${esc(ep ? L.minor : L.saran)}</label>${ta('minor', '1. ...', 120)}</div></div></div>`}
      <div class="kartu baris"><label style="margin:0">${esc(L.rekom)}</label><select data-p="review.rekomendasi" data-render="1" style="width:auto"><option value="">-</option>${(a.rekomendasi || []).map((x) => `<option ${r.rekomendasi === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select><button class="utama" data-a="susunReview">Susun laporan</button></div>
      ${ep ? `<div class="kartu"><h3>${esc(L.editor)} (siap tempel)</h3><textarea class="teks" data-p="review.laporanEditor" style="min-height:140px">${esc(r.laporanEditor || '')}</textarea></div>` : ''}
      <div class="kartu"><h3>${esc(ep ? L.penulis : 'Laporan lengkap')} (siap tempel)</h3><textarea class="teks" data-p="review.laporan" style="min-height:240px">${esc(r.laporan || '')}</textarea><div class="baris" style="margin-top:6px"><button class="utama" data-a="salinLaporanReview">Salin</button><button data-a="unduhReview" data-x="txt">Unduh .txt</button><button data-a="unduhReview" data-x="docx">Unduh .docx</button></div></div>
      <div class="kartu"><h3>Pemeriksaan konsistensi ${S.lencanaTemuan(cek)}</h3><div class="kecil">Hanya peringatan.</div>${S.htmlTemuan(cek)}</div>
      ${S.htmlHalamanFormulir(p, prof)}`;
  };

  // ---- panel putaran kedua dan seterusnya
  T.putaranReview = (p, prof) => {
    const r = p.review; const L = LBL(r, prof.aturan);
    return `<div class="kartu"><h3>Putaran ${r.putaran}: poin dari putaran sebelumnya</h3><div class="baris"><button class="kecil" data-a="imporPutaranLama">Impor laporan putaran sebelumnya (.docx)</button><button class="kecil" data-a="tambahPoinLama">+ Poin</button><span class="kecil">Rekomendasi sebelumnya: <b>${esc(r.rekomLama || '-')}</b></span></div>
      ${r.editorLama ? `<details style="margin-top:6px"><summary class="kecil">Catatan Bapak untuk editor di putaran sebelumnya</summary><div class="pratinjau" style="white-space:pre-wrap;max-height:200px">${esc(r.editorLama)}</div></details>` : ''}
      ${(r.poinLama || []).length ? (r.poinLama || []).map((x, i) => `<div class="temuan ${/not/i.test(x.status || '') ? (x.jenis === 'mayor' ? 'merah' : 'kuning') : x.status ? '' : 'kuning'}" style="margin-top:8px"><div class="baris" style="justify-content:space-between"><b>${esc(x.id)} <span class="lencana">${x.jenis}</span></b><div class="baris"><select data-p="review.poinLama.${i}.status" data-render="1" style="width:auto"><option value="">status?</option>${STATUS_POIN.map((st) => `<option value="${st}" ${x.status === st ? 'selected' : ''}>${r.bahasa === 'id' ? STATUS_ID[st] : st}</option>`).join('')}</select><button class="kecil bahaya" data-a="hapusPoinLama" data-i="${i}">×</button></div></div>
        <details><summary class="kecil">${esc(x.teks.split('\n')[0].slice(0, 160))}</summary><textarea class="teks" data-p="review.poinLama.${i}.teks" style="min-height:60px">${esc(x.teks)}</textarea></details>
        <div class="kisi k2" style="margin-top:4px"><div><label>Tanggapan penulis</label><textarea data-p="review.poinLama.${i}.balasan" style="min-height:50px">${esc(x.balasan || '')}</textarea></div><div><label>Bukti di naskah revisi / sisa permintaan</label><textarea class="teks" data-p="review.poinLama.${i}.catatan" style="min-height:50px">${esc(x.catatan || '')}</textarea></div></div></div>`).join('') : '<p class="kecil">Belum ada poin. Impor laporan putaran sebelumnya atau tambah manual.</p>'}
      <div class="kecil" style="margin-top:6px">Laporan putaran ini akan memuat bagian "${esc(L.putaran)}".</div></div>`;
  };
  A.tambahPoinLama = async () => { const p = S.p(); const r = p.review; r.poinLama = r.poinLama || []; r.poinLama.push({ id: 'M' + (r.poinLama.filter((x) => x.jenis === 'mayor').length + 1), jenis: 'mayor', teks: '', status: '', balasan: '', catatan: '' }); S.simpanP(p); S.render(); };
  A.hapusPoinLama = async (el) => { const p = S.p(); p.review.poinLama.splice(Number(el.dataset.i), 1); S.simpanP(p); S.render(); };
  const poinDari = (may, min) => [...may.map((t, i) => ({ id: 'M' + (i + 1), jenis: 'mayor', teks: t, status: '', balasan: '', catatan: '' })), ...min.map((t, i) => ({ id: 'm' + (i + 1), jenis: 'minor', teks: t, status: '', balasan: '', catatan: '' }))];
  const pecahDaftar = (t) => { const h = MAS.proyek.uraiLaporanReview('Major concerns\n' + String(t || '')); return h.mayor; };
  A.imporPutaranLama = async () => {
    const p = S.p(); const r = p.review; const [f] = await S.pilihBerkas('.docx,.txt'); if (!f) return;
    const teks = /\.docx$/i.test(f.name) ? U.blokKeTeksDaftar((await U.bacaDocx(await S.bacaBerkas(f))).blok) : await S.bacaBerkas(f, 'teks');
    const h = MAS.proyek.uraiLaporanReview(teks);
    if (!h.mayor.length && !h.minor.length) { S.toast('Tidak menemukan bagian Major/Minor. Tambahkan poin manual.', true); return; }
    if ((r.poinLama || []).length && !await S.yakin('Ganti daftar poin yang sudah ada?')) return;
    r.poinLama = poinDari(h.mayor, h.minor); r.editorLama = h.editor; if (h.rekomendasi && !r.rekomLama) r.rekomLama = h.rekomendasi.replace(/\b\w/g, (c) => c.toUpperCase());
    if ((r.putaran || 1) < 2) r.putaran = 2;
    S.simpanP(p); S.toast(`${h.mayor.length} poin mayor dan ${h.minor.length} poin minor diimpor.`); S.render();
  };
  A.putaranBerikutnya = async () => {
    const s = S.p(); const r = s.review; const prof = profilReview(r);
    let poin;
    if ((r.putaran || 1) > 1) poin = (r.poinLama || []).filter((x) => x.status !== 'Resolved').map((x) => Object.assign({}, x, { status: '', balasan: '', catatan: '' })).concat(pecahDaftar(r.isuBaru).map((t, i) => ({ id: 'N' + (i + 1), jenis: 'mayor', teks: t, status: '', balasan: '', catatan: '' })));
    else poin = poinDari(pecahDaftar(r.mayor), pecahDaftar(r.minor));
    const p = MAS.proyek.baru('review', U.salin(s.kartu), (s.judul || 'Review').replace(/\s*\(putaran \d+\)$/, '') + ` (putaran ${(r.putaran || 1) + 1})`);
    p.review = Object.assign(reviewBaru(prof, { mode: r.mode, bahasa: r.bahasa }), { modeAI: r.modeAI, kebijakanAI: r.kebijakanAI, putaran: (r.putaran || 1) + 1, poinLama: poin, rekomLama: r.rekomendasi, editorLama: r.laporanEditor || r.editor, dariId: s.id, isian: Object.fromEntries(Object.entries(r.isian || {}).filter(([kk]) => /area|wos|tanpaNama|revisi/.test(kk))) });
    S.proyek.push(p); await St.simpanProyek(p); S.toast(`Putaran ${p.review.putaran} dibuat dengan ${poin.length} poin dari putaran sebelumnya.`); S.ke(`#/proyek/${p.id}`);
  };

  // ---- halaman formulir situs
  const NAMA_SUMBER_KOLOM = { claude: 'diisi Claude', saran: 'saran Claude, diputuskan Bapak', bapak: 'diisi Bapak', 'otomatis:laporan': 'dari laporan', 'otomatis:penulis': 'dari komentar penulis', 'otomatis:editor': 'dari komentar editor', 'otomatis:rekomendasi': 'dari rekomendasi', 'otomatis:kuesioner': 'dari kuesioner', 'otomatis:sitasi': 'dari sitasi' };
  S.htmlHalamanFormulir = (p, prof) => {
    const r = p.review; const a = prof.aturan || {}; const hal = a.halaman || []; if (!hal.length) return '';
    const atr = (k) => `data-k="${esc(k.id)}" data-prof="${esc(prof.id)}"`;
    return `<div class="kartu"><h3>Halaman formulir ${esc(prof.penerbit || prof.nama)}</h3><p class="kecil">Urutan sama dengan formulir di situs. Salin tiap kolom lalu tempel di situs. Kolom "diisi Bapak" tidak pernah dibuat Claude; kolom "saran Claude" menunggu keputusan Bapak.</p>
      ${hal.map((h, hi) => `<div style="margin-top:12px;border-top:1px solid var(--garis);padding-top:8px"><b>Halaman ${hi + 1}: ${esc(h.judul)}</b>${(h.kolom || []).filter((k) => kolomTampil(r, a, k)).map((k) => { const v = S.nilaiKolom(r, a, k); const kosong = k.wajib && !teksNilai(v).trim(); const sar = r.saran[k.id];
        let isi;
        if (k.jenis === 'kuesioner') isi = `<table class="data">${(a.pertanyaan || []).map((x, i) => `<tr><td>${esc(x.teks)}</td><td><b>${esc(r.jawabQ['q' + i] || '-')}</b></td></tr>`).join('')}</table>`;
        else if (k.sumber === 'otomatis:rekomendasi') isi = `<select data-p="review.rekomendasi" data-render="1" style="width:auto"><option value="">pilih</option>${(k.opsi || []).map((o) => `<option ${r.rekomendasi === (o.nilai || o) ? 'selected' : ''}>${esc(o.nilai || o)}</option>`).join('')}</select>${(k.opsi || []).filter((o) => o.nilai === r.rekomendasi && o.ket).map((o) => `<div class="kecil" style="margin-top:4px;font-style:italic">${esc(o.ket)}</div>`).join('')}`;
        else if (k.sumber === 'bapak' || k.sumber === 'claude' || k.sumber === 'saran') {
          if (k.jenis === 'pilihan') isi = `<select data-ganti="isiKolom" ${atr(k)} style="width:auto"><option value="">pilih</option>${(k.opsi || []).map((o) => `<option ${v === (o.nilai || o) ? 'selected' : ''}>${esc(o.nilai || o)}</option>`).join('')}</select>`;
          else if (k.jenis === 'centang') isi = `<label class="baris" style="font-weight:400"><input type="checkbox" data-ganti="isiKolom" ${atr(k)} ${v ? 'checked' : ''}> ${esc(k.petunjuk || k.label)}</label>`;
          else if (k.jenis === 'centang-ganda') { const arr = Array.isArray(v) ? v : []; isi = (k.opsi || []).map((o) => `<label class="baris" style="font-weight:400;align-items:flex-start;margin:4px 0"><input type="checkbox" data-ganti="isiKolomGanda" ${atr(k)} data-v="${esc(o.nilai || o)}" ${arr.includes(o.nilai || o) ? 'checked' : ''}> <span><b>${esc(o.nilai || o)}</b>${o.ket ? `<br><span class="kecil">${esc(o.ket)}</span>` : ''}</span></label>`).join(''); }
          else isi = `<textarea class="teks" data-ganti="isiKolom" ${atr(k)} style="min-height:60px" placeholder="${esc(k.petunjuk || '')}">${esc(teksNilai(v))}</textarea>`;
          if (k.sumber === 'saran' && sar != null && teksNilai(sar).trim()) isi = `<div class="spanduk info" style="margin:4px 0">Saran Claude: <b>${esc(teksNilai(sar)).slice(0, 600)}</b> <button class="kecil" data-a="pakaiSaranKolom" data-k="${esc(k.id)}">Pakai saran</button></div>` + isi;
        } else isi = `<div class="pratinjau" style="max-height:120px;padding:8px 12px;font-size:13px;white-space:pre-wrap">${esc(teksNilai(v).slice(0, 600)) || '<span class="kosong">kosong</span>'}${teksNilai(v).length > 600 ? '…' : ''}</div>`;
        return `<div style="margin-top:8px"><div class="baris" style="justify-content:space-between"><label style="margin:0">${esc(k.label)}${k.wajib ? ' *' : ''} <span class="lencana">${esc(NAMA_SUMBER_KOLOM[k.sumber] || k.sumber)}</span>${kosong ? '<span class="lencana merah">belum diisi</span>' : ''}</label>${k.jenis !== 'kuesioner' ? `<button class="kecil" data-a="salinKolom" data-k="${esc(k.id)}">Salin</button>` : ''}</div>${k.petunjuk && k.jenis !== 'centang' && k.sumber !== 'bapak' ? `<div class="kecil">${esc(k.petunjuk)}</div>` : ''}${isi}</div>`; }).join('')}</div>`).join('')}</div>`;
  };
  const kolomDari = (prof, id) => semuaKolom(prof.aturan || {}).find((k) => k.id === id) || null;
  const ingatKolom = async (profId, id, v) => { const t = S.bank.templat.find((x) => x.id === profId); const k = t && kolomDari(t, id); if (k && k.ingat) { k.nilaiIngat = v; await St.simpanBank(S.bank, 'templat'); } };
  A.isiKolom = async (el) => { const p = S.p(); const r = p.review; r.isian = r.isian || {}; const v = el.type === 'checkbox' ? el.checked : el.value; r.isian[el.dataset.k] = v; S.simpanP(p); await ingatKolom(el.dataset.prof, el.dataset.k, v); if (el.tagName === 'SELECT' || el.type === 'checkbox') S.render(); };
  A.isiKolomGanda = async (el) => { const p = S.p(); const r = p.review; const arr = Array.isArray(r.isian[el.dataset.k]) ? r.isian[el.dataset.k].slice() : []; const v = el.dataset.v; r.isian[el.dataset.k] = el.checked ? [...new Set(arr.concat(v))] : arr.filter((x) => x !== v); S.simpanP(p); };
  A.pakaiSaranKolom = async (el) => { const p = S.p(); const r = p.review; r.isian[el.dataset.k] = U.salin(r.saran[el.dataset.k]); S.simpanP(p); S.render(); };
  A.salinKolom = async (el) => { const p = S.p(); const prof = profilReview(p.review); const k = kolomDari(prof, el.dataset.k); if (!k) return; const v = teksNilai(S.nilaiKolom(p.review, prof.aturan, k)); if (!v.trim()) { S.toast('Kolom ini masih kosong.', true); return; } S.salin(v, `"${k.label}" disalin.`); };
  A.tambahHalamanF1000 = async (el) => { const t = S.bank.templat.find((x) => x.id === el.dataset.x); if (!t) return; const f = D.TEMPLAT.find((x) => x.id === 'rev-f1000').aturan; t.aturan.halaman = U.salin(f.halaman); if (!(t.aturan.pertanyaan || []).length) { t.aturan.pertanyaan = U.salin(f.pertanyaan); t.aturan.instruksiLaporan = f.instruksiLaporan; } t.aturan.rekomendasi = f.rekomendasi.slice(); await St.simpanBank(S.bank, 'templat'); S.toast('Halaman formulir F1000 diperbarui di profil.'); S.render(); };
  A.kriteriaKePedoman = async (el) => {
    const t = S.bank.templat.find((x) => x.id === el.dataset.x); if (!t) return;
    t.aturan = t.aturan || {}; t.aturan.pedoman = [...(t.aturan.pedoman || []), ...(t.aturan.kriteria || [])]; t.aturan.kriteria = [];
    if (/f1000/i.test(t.nama + ' ' + (t.penerbit || ''))) { const f = D.TEMPLAT.find((x) => x.id === 'rev-f1000').aturan; if (!(t.aturan.pertanyaan || []).length) { t.aturan.pertanyaan = U.salin(f.pertanyaan); t.aturan.instruksiLaporan = f.instruksiLaporan; } t.aturan.rekomendasi = f.rekomendasi.slice(); t.aturan.bahasaLaporan = 'en'; t.aturan.halaman = U.salin(f.halaman); }
    await St.simpanBank(S.bank, 'templat'); S.toast('Kriteria dipindah ke pedoman internal.'); S.render();
  };

  // ---- prompt, terima jawaban, susun laporan
  A.salinReview = async () => { const p = S.p(); S.salin(MAS.prompt.review(p, profilReview(p.review), { naskah: naskahPrompt(p.review), catatan: p.review.catatan })); };
  // ---- naskah .docx / .pdf; PDF dibaca lokal, OCR hanya bila diminta
  let pdfAktif = null; // { pid, dok, halaman } untuk OCR selama tab terbuka
  const pasangPdf = (p, nama, halaman, ocr) => {
    const h = MAS.pdf.susun(halaman); p.review.naskah = h.teks;
    p.review.sumber = { jenis: 'pdf', nama, halaman: h.halaman, tanpaTeks: h.tanpaTeks, nomorBaris: h.nomorBaris, duaKolom: h.duaKolom, lokasi: h.lokasi, ocr: ocr || null };
    S.simpanP(p); return h;
  };
  A.reviewBerkas = async () => {
    const p = S.p(); const [f] = await S.pilihBerkas('.docx,.pdf'); if (!f) return;
    if ((p.review.naskah || '').trim() && !await S.yakin('Ganti teks naskah yang sudah ada?')) return;
    const buf = await S.bacaBerkas(f);
    if (!/\.pdf$/i.test(f.name)) { const d = await U.bacaDocx(buf); p.review.naskah = U.blokKeTeks(d.blok); p.review.sumber = { jenis: 'docx', nama: f.name }; S.simpanP(p); S.render(); return; }
    S.toast('Membaca PDF…');
    try {
      const dok = await MAS.pdf.buka(buf); const halaman = await MAS.pdf.ambil(dok); if (pdfAktif) pdfAktif.dok.destroy();
      pdfAktif = { pid: p.id, dok, halaman }; const h = pasangPdf(p, f.name, halaman);
      if (h.tanpaTeks.length > h.halaman / 2) S.toast('PDF ini tampaknya hasil scan: teksnya tidak bisa dibaca langsung.', true); else S.toast(`${h.halaman} halaman terbaca.`);
    } catch (e) { S.toast(e.message || 'PDF gagal dibaca.', true); }
    S.render();
  };
  let ocrJalan = null;
  A.batalOcr = async () => { if (ocrJalan) { ocrJalan.batal = true; S.toast('OCR dihentikan setelah halaman ini.'); } };
  A.ocrNaskah = async () => {
    const p = S.p(); if (root.MAS_ARTEFAK) { if (!p.review.modeAI) { S.toast('Di versi ini OCR memakai Claude, sedangkan alur Claude dimatikan untuk naskah ini. Pakai OCR di versi GitHub.', true); return; } if (!await S.yakin(`Gambar ${p.review.sumber.tanpaTeks.length} halaman akan dikirim ke Claude untuk dibaca, satu panggilan per halaman. Lanjutkan?`)) return; } const sb = p.review.sumber || {}; if (ocrJalan) { S.toast('OCR masih berjalan.', true); return; }
    if (!pdfAktif || pdfAktif.pid !== p.id) { S.toast('Buka lagi berkas PDF-nya, lalu tekan OCR.', true); return; }
    const akt = pdfAktif; const ini = ocrJalan = { pid: p.id, batal: false, pesan: 'Menyiapkan mesin OCR…' }; const bhs = S.ui.bahasaOcr || (p.review.bahasa === 'id' ? 'ind' : 'eng');
    const lapor = (t) => { ini.pesan = t; const el = document.getElementById('ocr-status'); if (el) el.textContent = t; };
    // tidak ditunggu di sini, supaya tombol Batalkan dan bagian lain tetap bisa dipakai
    (async () => {
      try {
        const salinan = akt.halaman.slice(); const mulai = Date.now();
        const h = await (root.MAS_ARTEFAK ? root.MAS_SAMBUNG : MAS.pdf).ocr(akt.dok, salinan, { bahasa: bhs === 'ind' ? ['ind', 'eng'] : ['eng'], nomor: sb.tanpaTeks.slice(), batal: () => ini.batal, progres: (k, n, hal) => { const sisa = k ? Math.round((Date.now() - mulai) / k * (n - k) / 1000) : 0; lapor(`Membaca halaman ${hal} (${k + 1} dari ${n})${sisa ? `, sisa sekitar ${sisa > 90 ? Math.round(sisa / 60) + ' menit' : sisa + ' detik'}` : ''}`); } });
        if (!h) S.toast('OCR dibatalkan. Teks naskah tidak berubah.');
        else { akt.halaman = salinan; pasangPdf(p, sb.nama, salinan, { yakin: h.yakin, halaman: sb.tanpaTeks.slice() }); S.toast('OCR selesai. Periksa angka dan simbol statistiknya.'); }
      } catch (e) { S.toast('OCR gagal: ' + ((e && e.message) || e), true); }
      ocrJalan = null; S.render();
    })();
    S.render();
  };
  S.panelSumberNaskah = (p) => {
    const b = p.review.sumber; if (!b) return ''; if (b.jenis !== 'pdf') return `<div class="kecil" style="margin-top:4px">Sumber: ${esc(b.nama)}</div>`;
    const n = b.tanpaTeks.length; const scan = n > b.halaman / 2; const jalan = ocrJalan && ocrJalan.pid === p.id;
    let o = `<div class="kecil" style="margin-top:4px">Sumber: ${esc(b.nama)}, ${b.halaman} halaman${b.nomorBaris ? ', nomor baris dikenali dan dipisahkan dari teks' : ''}.</div>`;
    if (b.ocr) o += `<div class="spanduk peringatan">Teks ${b.ocr.halaman.length === b.halaman ? 'naskah ini' : `halaman ${b.ocr.halaman.join(', ')}`} berasal dari OCR${b.ocr.yakin == null ? ' oleh Claude' : ` (keyakinan mesin ${b.ocr.yakin}%)`}. Angka, rumus, dan simbol bisa salah baca; cocokkan dengan PDF aslinya sebelum dikritik di laporan.</div>`;
    if (b.duaKolom) o += '<div class="spanduk peringatan">PDF ini tampaknya bertata letak dua kolom. Urutan kalimat bisa tercampur antarkolom.</div>';
    if (jalan) o += `<div class="spanduk"><span id="ocr-status">${esc(ocrJalan.pesan)}</span> <button class="kecil" data-a="batalOcr">Batalkan</button></div>`;
    else if (n) o += `<div class="spanduk peringatan">${scan ? 'PDF ini tampaknya hasil scan (berupa gambar), jadi teksnya tidak terbaca.' : `Halaman ${b.tanpaTeks.join(', ')} tidak berisi teks (mungkin gambar atau halaman kosong).`} ${scan ? 'Bila ada, pakai versi PDF asli atau .docx. Kalau tidak ada:' : ''}
      <div class="baris" style="margin-top:6px"><button class="kecil" data-a="ocrNaskah">Coba baca dengan OCR (${n} halaman)</button><select data-ui="bahasaOcr" style="width:auto"><option value="eng">Naskah berbahasa Inggris</option><option value="ind" ${(S.ui.bahasaOcr || (p.review.bahasa === 'id' ? 'ind' : 'eng')) === 'ind' ? 'selected' : ''}>Naskah berbahasa Indonesia</option></select></div><div class="kecil">${root.MAS_ARTEFAK ? 'Dibaca oleh Claude, satu halaman setiap kali.' : 'Berjalan di browser ini, beberapa detik per halaman.'} Biarkan tab tetap terbuka.</div></div>`;
    return o;
  };
  A.terimaReview = async () => {
    const p = S.p(); const r = p.review; const prof = profilReview(r); const a = prof.aturan || {}; const q = a.pertanyaan || []; const k = a.kriteria || []; const L = LBL(r, a);
    const t = U.bacaJawaban(r.jawaban).teks; const bag = []; let kini = null;
    t.split('\n').forEach((b) => { const m = b.match(/^#{2,3}\s+(.+)$/); if (m) { kini = { judul: m[1].trim(), isi: [] }; bag.push(kini); } else if (kini) kini.isi.push(b); });
    const isi = (x) => x.isi.join('\n').trim(); const sama = (x, lbl) => U.normal(x).startsWith(U.normal(lbl).slice(0, 14));
    const cari = (re, lbl) => { const x = bag.find((z) => re.test(z.judul) || (lbl && sama(z.judul, lbl))); return x ? isi(x) : ''; };
    r.jawabQ = r.jawabQ || {}; r.perKriteria = r.perKriteria || {}; r.isian = r.isian || {}; r.saran = r.saran || {};
    bag.forEach((x) => {
      let m = x.judul.match(/^Q\s*(\d+)\s*[:.-]?\s*(.*)$/i);
      if (m) { const i = Number(m[1]) - 1; const pq = q[i]; if (!pq) return; let jw = m[2].trim(); let tk = isi(x); const di = tk.match(/^\**(Answer|Jawaban)\**\s*:\s*(.+)$/im); if (!jw && di) { jw = di[2]; tk = tk.replace(di[0], '').trim(); } const pil = pq.opsi.slice().sort((a2, b2) => b2.length - a2.length).find((o) => U.normal(jw).startsWith(U.normal(o).slice(0, 14))); if (pil) r.jawabQ['q' + i] = pil; r.perKriteria['q' + i] = tk; return; }
      m = x.judul.match(/^([MmN]\d+)\s*[:.-]\s*(.*)$/); if (m) { const pt = (r.poinLama || []).find((z) => z.id === m[1]); if (pt) { const st = STATUS_POIN.slice().sort((a2, b2) => b2.length - a2.length).find((o) => U.normal(m[2]).startsWith(U.normal(o))); if (st) pt.status = st; pt.catatan = isi(x); } return; }
      m = x.judul.match(/^Criterion\s*(\d+)/i); if (m && k[Number(m[1]) - 1]) { r.perKriteria['k' + (Number(m[1]) - 1)] = isi(x); return; }
      m = x.judul.match(/^Field\s*:\s*(.+)$/i); if (m) semuaKolom(a).forEach((kk) => { if ((kk.sumber === 'claude' || kk.sumber === 'saran') && U.normal(kk.label) === U.normal(m[1])) { let v = isi(x).replace(/^<|>$/g, '').trim(); if (kk.jenis === 'centang-ganda') v = v.split(/[;\n]/).map((z) => z.replace(/^[-*•]\s*/, '').trim()).map((z) => (kk.opsi || []).map((o) => o.nilai || o).find((o) => U.normal(z).startsWith(U.normal(o).slice(0, 10)))).filter(Boolean); else if (kk.jenis === 'pilihan') v = (kk.opsi || []).map((o) => o.nilai || o).find((o) => U.normal(v).startsWith(U.normal(o))) || v; if (kk.sumber === 'claude') r.isian[kk.id] = v; else r.saran[kk.id] = v; } });
    });
    r.ringkas = cari(/^summary/i, L.ringkas) || r.ringkas; r.kekuatan = cari(/^strengths?/i, L.kekuatan) || r.kekuatan;
    r.editor = cari(/confidential|editor/i, L.editor) || r.editor;
    r.mayor = cari(/must be addressed|major/i, L.wajib) || cari(/x^/, L.mayor) || r.mayor; r.minor = cari(/additional|minor/i, L.saran) || cari(/x^/, L.minor) || r.minor;
    r.isuBaru = cari(/new issues/i, L.baru) || r.isuBaru;
    const rek = cari(/^recommendation/i, L.rekom); const cocok = (a.rekomendasi || []).slice().sort((x, y) => y.length - x.length).find((x) => rek.toLowerCase().includes(x.toLowerCase())); if (cocok) r.rekomendasi = cocok;
    r.sitasi = cari(/^citations?/i).split('\n').map((x) => x.replace(/^(?:[-*•]|\d+[.)])\s+/, '').trim()).filter((x) => /10\.\d{4,}\/|^\d{6,9}$|pmid/i.test(x));
    A.susunReview();
  };
  A.susunReview = async () => {
    const p = S.p(); const r = p.review; const a = profilReview(r).aturan || {}; const q = a.pertanyaan || []; const k = a.kriteria || []; const L = LBL(r, a); const ep = a.formatLaporan === 'editor-penulis'; const putaran = (r.putaran || 1) > 1;
    r.jawabQ = r.jawabQ || {}; r.perKriteria = r.perKriteria || {};
    const out = [];
    if (putaran) out.push(L.terima);
    if (r.ringkas) out.push(L.ringkas + '\n' + r.ringkas);
    if (ep && !putaran && r.kekuatan) out.push(L.kekuatan + '\n' + r.kekuatan);
    if (putaran && (r.poinLama || []).length) out.push(L.putaran + '\n\n' + r.poinLama.map((x) => { const st = x.status ? (r.bahasa === 'id' ? STATUS_ID[x.status] : x.status) : '-'; return `${x.id}. ${x.teks.split('\n')[0]}\n${r.bahasa === 'id' ? 'Status' : 'Status'}: ${st}${x.catatan ? '\n' + x.catatan : ''}`; }).join('\n\n'));
    if (q.length && !ep) { const bq = q.map((x, i) => { const j = r.jawabQ['q' + i]; const e = r.perKriteria['q' + i]; return j || e ? `${i + 1}. ${x.teks}\n${L.jawab}: ${j || '-'}${e ? '\n' + e : ''}` : ''; }).filter(Boolean); if (bq.length) out.push(L.kuesioner + '\n\n' + bq.join('\n\n')); }
    if (q.length && ep) { const bq = q.map((x, i) => { const j = r.jawabQ['q' + i]; const e = r.perKriteria['q' + i]; return e && !/^yes$/i.test(j || '') ? `${x.teks} (${j || '-'})\n${e}` : ''; }).filter(Boolean); if (bq.length) out.push((r.bahasa === 'id' ? 'Catatan atas persyaratan inti' : 'Notes on the core requirements') + '\n\n' + bq.join('\n\n')); }
    k.forEach((x, i) => { const v = r.perKriteria['k' + i]; if (v && S.skorIndonesia(x) <= 0.08) out.push(`${x}\n${v}`); });
    if (putaran) { if (r.isuBaru && r.isuBaru.trim()) out.push(L.baru + '\n' + r.isuBaru.replace(/\s*\[LAMA\]\s*/g, ' ')); }
    else { if (r.mayor) out.push((ep ? L.mayor : L.wajib) + '\n' + r.mayor); if (r.minor) out.push((ep ? L.minor : L.saran) + '\n' + r.minor); }
    if (r.rekomendasi && !q.length && !ep) out.push(L.rekom + ': ' + r.rekomendasi);
    r.laporan = out.join('\n\n');
    if (ep) r.laporanEditor = (r.editor || '').trim();
    S.simpanP(p); S.render();
  };
  A.salinLaporanReview = () => S.salin(S.p().review.laporan || '', 'Laporan disalin.');
  A.unduhReview = async (el) => {
    const p = S.p(); const r = p.review; const a = profilReview(r).aturan || {}; const q = a.pertanyaan || []; const L = LBL(r, a); const ep = a.formatLaporan === 'editor-penulis';
    const gabung = (ep && r.laporanEditor ? `${L.editor.toUpperCase()}\n${r.laporanEditor}\n\n${L.penulis.toUpperCase()}\n` : '') + (r.laporan || '');
    if (el.dataset.x === 'txt') return S.unduhTeks(gabung, 'Review ' + U.namaBerkas(p.judul) + '.txt');
    const judulBag = Object.values(L).filter((x) => x.length < 90 && !/\.$/.test(x)).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    let teks = gabung.replace(new RegExp('^(' + judulBag.join('|') + ')$', 'gmi'), '## $1');
    if (q.length) teks = '## Questionnaire\n' + q.map((x, i) => `- ${x.teks} **${r.jawabQ['q' + i] || '-'}**`).join('\n') + (r.rekomendasi ? `\n- ${L.rekom}: **${r.rekomendasi}**` : '') + '\n\n' + teks;
    const doc = MAS.ekspor.generik(Object.assign({}, p, { kartu: Object.assign({}, p.kartu, { bahasa: r.bahasa }) }), S.bank, r.bahasa === 'id' ? 'Laporan Reviewer' : 'Reviewer Report', teks, { format: { kertas: 'A4', font: 'Times New Roman', ukuran: 12, spasi: 1.5, margin: [2.54, 2.54, 2.54, 2.54] } });
    MAS.ekspor.unduh(await MAS.ekspor.blob(doc), 'Review ' + U.namaBerkas(p.judul) + '.docx');
  };
})(window);
