/* ==========================================================================
   MRK ACADEMIC STUDIO: RAB & SPJ (tanpa AI)
   RAB per kategori skema, cek batas & standar biaya, Bank Harga, SPJ dengan
   struktur induk-anak (pos RAB ← transaksi), kamus pemetaan yang belajar,
   potongan pajak dari profil yang Bapak kendalikan.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const U = MAS.U;
  const K = MAS.keuangan = {};

  K.kosong = () => ({ skema: 'skema-umum', periode: { mulai: '', selesai: '' }, rab: [], spj: [], standarBiaya: [], kamus: {}, petaKolom: {} });
  K.jumlahItem = (x) => (Number(x.volume) || 0) * (Number(x.harga) || 0);
  K.totalRAB = (rab) => rab.reduce((a, x) => a + K.jumlahItem(x), 0);
  K.perKategori = (rab) => { const o = {}; rab.forEach((x) => { o[x.kategori || 'Lain-lain'] = (o[x.kategori || 'Lain-lain'] || 0) + K.jumlahItem(x); }); return o; };

  K.cekRAB = (keu, skema) => {
    const t = []; const total = K.totalRAB(keu.rab); const per = K.perKategori(keu.rab);
    (skema && skema.kategori || []).forEach((k) => {
      if (k.maks != null && k.maks !== '' && total > 0) { const pct = (per[k.nama] || 0) / total * 100; if (pct > Number(k.maks)) t.push({ tingkat: 'merah', kode: 'rab-batas', pesan: `${k.nama} ${pct.toFixed(1).replace('.', ',')}% dari total, melebihi batas ${k.maks}%.`, cuplikan: U.rupiah(per[k.nama]) }); }
    });
    const enamBulan = Date.now() - 183 * 864e5;
    keu.rab.forEach((x) => {
      const std = (keu.standarBiaya || []).find((s) => s.uraian && U.normal(x.uraian).includes(U.normal(s.uraian)));
      if (std && Number(x.harga) > Number(std.tarif)) t.push({ tingkat: 'merah', kode: 'rab-standar', pesan: `${x.uraian}: ${U.rupiah(x.harga)} melebihi standar biaya ${U.rupiah(std.tarif)}/${std.satuan || 'satuan'}.`, cuplikan: std.uraian });
      if (!/honor/i.test(x.kategori || '') && !std && !x.sumber && !x.tautan) t.push({ tingkat: 'kuning', kode: 'rab-sumber', pesan: `${x.uraian || '(tanpa uraian)'}: harga belum punya sumber/tautan.`, cuplikan: '' });
      if (x.tanggal && Date.parse(x.tanggal) < enamBulan) t.push({ tingkat: 'abu', kode: 'rab-lama', pesan: `${x.uraian}: harga diakses ${x.tanggal}, lebih dari 6 bulan lalu. Cek ulang.`, cuplikan: '' });
      if (!(Number(x.volume) > 0) || !(Number(x.harga) > 0)) t.push({ tingkat: 'kuning', kode: 'rab-nol', pesan: `${x.uraian || '(tanpa uraian)'}: volume atau harga kosong.`, cuplikan: '' });
    });
    if (MAS.panduan) t.push(...MAS.panduan.cekRAB(keu, skema));
    return t;
  };

  // Bank Harga: simpan hasil pencarian harga (dari jawaban TSV Claude)
  K.uraiHarga = (teks) => U.parseTSV(U.bacaJawaban(teks).teks, ['uraian', 'spesifikasi', 'satuan', 'harga', 'sumber', 'tautan', 'tanggal_akses'])
    .map((r) => ({ uraian: r.uraian, spesifikasi: r.spesifikasi, satuan: r.satuan, harga: U.angka(r.harga, 'uang'), sumber: r.sumber, tautan: r.tautan, tanggal: r.tanggal_akses || U.tanggal() }))
    .filter((r) => r.uraian && !isNaN(r.harga));
  K.cariBank = (bank, uraian) => (bank || []).filter((b) => U.normal(b.uraian).includes(U.normal(uraian).split(' ')[0] || '~')).slice(0, 8);

  // ------------------------------------------------------------------
  // SPJ
  // ------------------------------------------------------------------
  const tok = (s) => U.normal(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  K.belajar = (keu, uraian, pos) => { tok(uraian).forEach((w) => { keu.kamus[w] = keu.kamus[w] || {}; keu.kamus[w][pos] = (keu.kamus[w][pos] || 0) + 1; }); };
  K.saranPos = (keu, uraian) => {
    const skor = {}; tok(uraian).forEach((w) => { const k = keu.kamus[w]; if (k) Object.entries(k).forEach(([p, n]) => { skor[p] = (skor[p] || 0) + n; }); });
    // cocokkan juga dengan uraian item RAB
    keu.rab.forEach((x) => { const kena = tok(x.uraian).filter((w) => tok(uraian).includes(w)).length; if (kena) skor[x.kategori] = (skor[x.kategori] || 0) + kena * 2; });
    const urut = Object.entries(skor).sort((a, b) => b[1] - a[1]); return urut.length ? urut[0][0] : '';
  };
  K.uraiNota = (teks) => U.parseTSV(U.bacaJawaban(teks).teks, ['tanggal', 'no_bukti', 'uraian', 'volume', 'satuan', 'harga_satuan', 'jumlah', 'vendor'])
    .map((r) => ({ id: U.id('trx'), tanggal: r.tanggal, noBukti: r.no_bukti, uraian: r.uraian, volume: U.angka(r.volume) || 1, satuan: r.satuan, harga: U.angka(r.harga_satuan, 'uang'), jumlah: U.angka(r.jumlah, 'uang'), vendor: r.vendor, pos: '', peneliti: '', pajak: '-' }))
    .filter((r) => r.uraian);
  // Impor baris tabel (XLSX/CSV/DOCX) dengan peta kolom {fieldDashboard: indeksKolom}
  K.FIELD_SPJ = ['tanggal', 'noBukti', 'uraian', 'volume', 'satuan', 'harga', 'jumlah', 'vendor', 'peneliti', 'pos'];
  K.tebakPeta = (kepala) => {
    const pola = { tanggal: /tanggal|tgl|date/i, noBukti: /no.*(bukti|nota|kuitansi|kwitansi)|bukti/i, uraian: /uraian|keterangan|deskripsi|item|barang/i, volume: /vol|qty|jumlah barang|kuantitas/i, satuan: /satuan|unit/i, harga: /harga\s*satuan|harga/i, jumlah: /jumlah|total|nilai/i, vendor: /vendor|toko|penerima|penyedia/i, peneliti: /peneliti|pelaksana|penanggung/i, pos: /pos|akun|kategori|mata anggaran/i };
    const peta = {}; Object.entries(pola).forEach(([f, re]) => { const j = kepala.findIndex((h, i) => re.test(h) && !Object.values(peta).includes(i)); if (j >= 0) peta[f] = j; });
    return peta;
  };
  K.imporBaris = (baris, peta) => baris.map((r) => {
    const g = (f) => (peta[f] != null ? r[peta[f]] : '');
    const vol = U.angka(g('volume')); const har = U.angka(g('harga'), 'uang'); let jml = U.angka(g('jumlah'), 'uang');
    if (isNaN(jml)) jml = (isNaN(vol) ? 1 : vol) * (isNaN(har) ? 0 : har);
    return { id: U.id('trx'), tanggal: String(g('tanggal') || ''), noBukti: String(g('noBukti') || ''), uraian: String(g('uraian') || ''), volume: isNaN(vol) ? 1 : vol, satuan: String(g('satuan') || ''), harga: isNaN(har) ? jml : har, jumlah: jml, vendor: String(g('vendor') || ''), peneliti: String(g('peneliti') || ''), pos: String(g('pos') || ''), pajak: '-' };
  }).filter((x) => x.uraian && x.jumlah);

  K.potongan = (trx, pajak) => { const p = (pajak || []).find((x) => x.kode === trx.pajak); return p ? Math.round((Number(trx.jumlah) || 0) * (Number(p.tarif) || 0) / 100) : 0; };

  K.cekSPJ = (keu, pajak) => {
    const t = []; const lihat = {};
    const m = keu.periode.mulai ? Date.parse(keu.periode.mulai) : null; const s = keu.periode.selesai ? Date.parse(keu.periode.selesai) : null;
    keu.spj.forEach((x) => {
      const kunci = U.normal(x.noBukti) + '|' + U.normal(x.vendor);
      if (x.noBukti && lihat[kunci] && lihat[kunci] !== x.uraian + x.jumlah) t.push({ tingkat: 'kuning', kode: 'spj-ganda', pesan: `Nomor bukti ${x.noBukti} (${x.vendor || '-'}) muncul lebih dari sekali.`, cuplikan: x.uraian });
      if (x.noBukti) lihat[kunci] = lihat[kunci] || x.uraian + x.jumlah;
      const d = Date.parse(x.tanggal);
      if (!isNaN(d) && ((m && d < m) || (s && d > s))) t.push({ tingkat: 'merah', kode: 'spj-periode', pesan: `${x.uraian}: tanggal ${x.tanggal} di luar periode hibah.`, cuplikan: '' });
      if (x.tanggal && isNaN(d)) t.push({ tingkat: 'abu', kode: 'spj-tgl', pesan: `${x.uraian}: format tanggal tidak dikenali (${x.tanggal}).`, cuplikan: '' });
      if (!x.pos) t.push({ tingkat: 'kuning', kode: 'spj-pos', pesan: `${x.uraian}: belum dipetakan ke pos RAB.`, cuplikan: '' });
      const hit = (Number(x.volume) || 0) * (Number(x.harga) || 0);
      if (hit && Math.abs(hit - Number(x.jumlah)) > 1) t.push({ tingkat: 'kuning', kode: 'spj-hitung', pesan: `${x.uraian}: volume × harga (${U.rupiah(hit)}) tidak sama dengan jumlah (${U.rupiah(x.jumlah)}).`, cuplikan: '' });
    });
    K.rekapPos(keu).forEach((r) => { if (r.realisasi > r.anggaran && r.anggaran > 0) t.push({ tingkat: 'merah', kode: 'spj-lebih', pesan: `Pos ${r.pos}: realisasi ${U.rupiah(r.realisasi)} melebihi anggaran ${U.rupiah(r.anggaran)}.`, cuplikan: '' }); if (r.anggaran === 0 && r.realisasi > 0 && r.pos !== '(belum dipetakan)') t.push({ tingkat: 'kuning', kode: 'spj-tanpa-anggaran', pesan: `Pos ${r.pos} punya realisasi tetapi tidak ada di RAB.`, cuplikan: '' }); });
    return t;
  };
  K.rekapPos = (keu) => {
    const ang = K.perKategori(keu.rab); const real = {};
    keu.spj.forEach((x) => { const p = x.pos || '(belum dipetakan)'; real[p] = (real[p] || 0) + (Number(x.jumlah) || 0); });
    const semua = [...new Set([...Object.keys(ang), ...Object.keys(real)])];
    return semua.map((p) => ({ pos: p, anggaran: ang[p] || 0, realisasi: real[p] || 0, sisa: (ang[p] || 0) - (real[p] || 0), persen: ang[p] ? (real[p] || 0) / ang[p] * 100 : null }));
  };
  K.rekapPeneliti = (keu, pajak) => {
    const o = {}; keu.spj.forEach((x) => { const p = x.peneliti || '(tanpa nama)'; o[p] = o[p] || { peneliti: p, jumlah: 0, potongan: 0, transaksi: 0 }; o[p].jumlah += Number(x.jumlah) || 0; o[p].potongan += K.potongan(x, pajak); o[p].transaksi++; });
    return Object.values(o);
  };
  // Terbilang rupiah untuk kuitansi
  const SAT = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  K.terbilang = (n) => {
    n = Math.floor(Math.abs(Number(n) || 0));
    const f = (x) => {
      if (x < 12) return SAT[x];
      if (x < 20) return f(x - 10) + ' belas';
      if (x < 100) return f(Math.floor(x / 10)) + ' puluh' + (x % 10 ? ' ' + f(x % 10) : '');
      if (x < 200) return 'seratus' + (x - 100 ? ' ' + f(x - 100) : '');
      if (x < 1000) return f(Math.floor(x / 100)) + ' ratus' + (x % 100 ? ' ' + f(x % 100) : '');
      if (x < 2000) return 'seribu' + (x - 1000 ? ' ' + f(x - 1000) : '');
      if (x < 1e6) return f(Math.floor(x / 1000)) + ' ribu' + (x % 1000 ? ' ' + f(x % 1000) : '');
      if (x < 1e9) return f(Math.floor(x / 1e6)) + ' juta' + (x % 1e6 ? ' ' + f(x % 1e6) : '');
      if (x < 1e12) return f(Math.floor(x / 1e9)) + ' miliar' + (x % 1e9 ? ' ' + f(x % 1e9) : '');
      return f(Math.floor(x / 1e12)) + ' triliun' + (x % 1e12 ? ' ' + f(x % 1e12) : '');
    };
    const s = n === 0 ? 'nol' : f(n); return (s.charAt(0).toUpperCase() + s.slice(1) + ' rupiah').replace(/\s+/g, ' ');
  };
})(typeof window !== 'undefined' ? window : globalThis);
