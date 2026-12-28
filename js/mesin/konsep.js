/* ==========================================================================
   MRK ACADEMIC STUDIO: UJI KONSEP
   Memeriksa ide sebelum apa pun dibangun di atasnya: syarat per metode, syarat
   target (jurnal atau hibah), kelengkapan, lalu penilaian ketat oleh Claude.
   Hasilnya peringatan; tidak ada tahap yang dikunci.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const U = MAS.U; const D = () => root.MAS_DATA; const Q = MAS.konsep = {};
  Q.SYARAT = {
    'pls-sem': ['Setiap konstruk punya definisi yang tidak tumpang tindih dan bisa diukur dengan skala yang sudah ada, atau alasan kuat untuk skala baru', 'Setiap jalur di model punya satu hipotesis dengan teori; kontrol dan pembeda kelompok sudah ditetapkan', 'Sampel minimum terjangkau, termasuk bila responden tersarang dalam kelompok', 'Ada cara menekan bias metode umum'],
    regresi: ['Jenis variabel terikat cocok dengan model (OLS, logit, dan lainnya)', 'Variabel kontrol utama dari studi terdahulu sudah masuk', 'Ada jawaban untuk endogenitas dan arah sebab akibat', 'Data tersedia dan jumlah observasinya cukup untuk jumlah prediktor'],
    panel: ['Unit dan periode jelas, dan variabel utama berubah dari waktu ke waktu di dalam unit', 'Data untuk semua variabel tersedia pada sumber yang disebut', 'Ada rencana untuk endogenitas, efek tetap, dan galat terklaster', 'Peristiwa besar dalam periode (misalnya krisis) sudah diperhitungkan'],
    gmm: ['Jumlah unit jauh lebih besar daripada jumlah periode', 'Ada alasan teoretis variabel terikat bergantung pada nilai sebelumnya', 'Variabel endogen, predetermined, dan eksogen sudah dibedakan', 'Jumlah instrumen bisa dijaga di bawah jumlah kelompok'],
    'event-study': ['Tanggal peristiwa pasti dan tidak bocor lebih awal, atau kebocorannya diperhitungkan', 'Tidak ada peristiwa lain yang mengganggu di jendela pengamatan', 'Jendela estimasi, jendela peristiwa, dan tolok ukur pasar sudah ditetapkan', 'Regresi lintas perusahaan punya hipotesis dan variabel yang tersedia'],
    ahp: ['Kriteria dan alternatif lengkap serta tidak tumpang tindih', 'Jumlah, keahlian, dan akses pakar jelas', 'Ada batas rasio konsistensi dan cara menggabungkan penilaian', 'Keputusan yang dihasilkan punya pengguna nyata'],
    kualitatif: ['Pertanyaan memang membutuhkan pendekatan kualitatif', 'Kriteria, jumlah, dan akses informan jelas, termasuk cara menentukan kejenuhan', 'Cara analisis dan pengodean disebut', 'Ada cara menjaga keabsahan data dan etika'],
    bibliometrik: ['Basis data, kata kunci, periode, dan kriteria seleksi bisa diulang orang lain', 'Topiknya belum punya tinjauan serupa yang baru, atau bedanya jelas', 'Analisisnya menjawab pertanyaan, bukan hanya menampilkan peta', 'Jumlah dokumen memadai'],
    pkm: ['Masalah mitra terbukti dengan data, bukan dugaan', 'Solusi langsung menjawab masalah itu', 'Perubahan diukur sebelum dan sesudah kegiatan', 'Mitra bersedia dan kegiatan bisa berlanjut'],
    umum: ['Pertanyaan bisa dijawab dengan data dan cara analisis yang disebut', 'Data benar-benar bisa diperoleh dalam waktu yang ada', 'Istilah utama punya definisi', 'Kesimpulan yang mungkin tidak melebihi rancangan']
  };
  Q.UMUM = {
    artikel: ['Celahnya nyata: beda dari studi terdekat bisa disebut dalam satu kalimat, bukan hanya beda lokasi', 'Sumbangan teorinya jelas dan menarik bagi pembaca internasional', 'Judul, pertanyaan, hipotesis, data, dan metode membicarakan hal yang sama', 'Cakupannya cocok dengan jurnal target'],
    hibah: ['Rumusan masalah, tujuan, metode, luaran, dan anggaran saling menjawab satu per satu', 'Urgensi didukung data dan selaras dengan prioritas pemberi dana', 'Kebaruan dan peta jalan jelas, termasuk yang sudah dicapai tim', 'Luaran wajib realistis dalam waktu dan dana yang ada', 'Keahlian dan pembagian tugas tim menutup seluruh metode'],
    buku: ['Posisi buku berbeda dari buku yang sudah ada', 'Busur argumen antarbab runtut', 'Pembaca sasarannya jelas']
  };
  Q.jenis = (p) => (p.jenis === 'buku' ? 'buku' : p.jenis === 'riset' || p.jenis === 'pkm' ? 'hibah' : 'artikel');
  // Metode tanpa hipotesis tidak dituntut punya hipotesis
  Q.berhipotesis = (p) => p.jenis !== 'buku' && !/^(kualitatif|bibliometrik|ahp|pkm)$/.test(p.kartu.metode) && !((p.jenis === 'riset' || p.kartu.metode === 'umum') && !MAS.kontrak.hipotesisAwal(p).length);
  Q.syarat = (p, t) => Q.UMUM[Q.jenis(p)].concat(p.jenis === 'buku' ? [] : Q.SYARAT[p.jenis === 'pkm' ? 'pkm' : p.kartu.metode] || Q.SYARAT.umum, ((t || {}).aturan || {}).syarat || []);
  const CIRI = { 'pls-sem': /pls|smartpls|structural equation|sem\b/i, panel: /panel|fixed effect|random effect/i, gmm: /gmm|dynamic panel|panel dinamis/i, 'event-study': /event stud|studi peristiwa|abnormal return|\bcar\b/i, ahp: /\bahp\b|hierarch|multikriteria|multi-criteria/i, kualitatif: /kualitatif|qualitative|wawancara|interview|tematik|thematic/i, bibliometrik: /bibliometri|systematic review|tinjauan sistematis|scoping/i };
  // Pemeriksaan tanpa AI
  Q.cek = (p) => {
    const t = []; const T = (tingkat, pesan, saran) => t.push({ tingkat, kode: 'konsep', pesan, cuplikan: '', saran: saran || '' }); const r = String(p.ringkasan || ''); if (!r.trim() || p.jenis === 'buku') return t;
    const ciri = CIRI[p.kartu.metode]; const lain = Object.entries(CIRI).filter(([k, re]) => k !== p.kartu.metode && re.test(r)).map(([k]) => D().METODE[k].nama); if (ciri && !ciri.test(r) && lain.length) T('merah', `Kartu Proyek memakai ${D().METODE[p.kartu.metode].nama}, tetapi ringkasannya menyebut ${lain[0]}.`, 'Samakan metode di tab Kartu dengan ringkasan.');
    const h = MAS.kontrak.hipotesisAwal(p); if (Q.berhipotesis(p) && !h.length) T('merah', 'Ringkasan belum memuat hipotesis berpola "H1: ...".', 'Tulis satu hipotesis untuk setiap hubungan di model, sebelum Kontrak disusun.');
    if (p.kartu.metode !== 'kualitatif' && p.kartu.metode !== 'bibliometrik' && p.jenis !== 'pkm' && !/kontrol|control/i.test(r) && Q.berhipotesis(p)) T('kuning', 'Variabel kontrol belum disebut.', 'Tetapkan sekarang, atau tulis alasannya bila memang tidak ada.');
    if (!/(pertanyaan|research question|rumusan masalah|permasalahan|SQ1|RQ1)/i.test(r)) T('kuning', 'Pertanyaan riset atau rumusan masalah belum ditulis tegas.'); if (Q.jenis(p) === 'hibah' && !/luaran|output/i.test(r)) T('merah', 'Luaran belum disebut.', 'Hibah dinilai dari luaran yang dijanjikan; tetapkan sejak awal.');
    const k = (r.match(/\[(PERLU DATA|CEK)[^\]]*\]/gi) || []).length; if (k) T('kuning', `Masih ada ${k} penanda [PERLU DATA] atau [CEK].`, 'Putuskan sekarang bila menentukan rancangan.'); return t;
  };
  Q.sidik = (p) => U.normal([p.ringkasan, p.kartu.metode, p.kartu.target].join('|')).replace(/\s+/g, ' ');
  Q.usang = (p) => !!(p.uji && p.uji.sidik !== Q.sidik(p));
  Q.kuat = (p) => !!(p.uji && p.uji.status === 'kuat' && !Q.usang(p));
  Q.urai = (p, teks) => {
    const t = U.bacaJawaban(teks).teks; const bag = {}; let k = null; let dalam = false;
    t.split('\n').forEach((b) => { const m = !dalam && b.match(/^##\s+(.+?)\s*$/); if (m) { k = U.normal(m[1]); bag[k] = []; dalam = /^ringkasan yang diperkuat/.test(k); } else if (k) bag[k].push(b); });
    const g = (re) => { const x = Object.keys(bag).find((z) => re.test(z)); return x ? bag[x].join('\n').trim() : ''; }; const st = U.normal(g(/^status/)); if (!st) return null; const baris = (s) => s.split('\n').map((x) => x.match(/^\s*(?:[-•]|\d+[.)])\s*(.+)$/)).filter(Boolean).map((m) => m[1].trim()).filter((x) => !/^tidak ada\.?$/i.test(x));
    const syarat = baris(g(/^syarat/)).map((x) => x.split('|').map((y) => y.trim())).filter((x) => x.length >= 2).map((x) => ({ syarat: x[0], lulus: !/gagal|tidak|belum/i.test(x[1]), bukti: x[2] || '', tindakan: x[3] || '' })); const nilai = baris(g(/^nilai/)).map((x) => x.split('|').map((y) => y.trim())).filter((x) => x.length >= 2 && /\d/.test(x[1])).map((x) => ({ aspek: x[0], n: parseFloat(x[1].replace(',', '.')), alasan: x[2] || '' }));
    let status = /ganti/.test(st) ? 'ganti' : /perlu|belum/.test(st) ? 'perlu' : /kuat/.test(st) ? 'kuat' : 'perlu'; const rata = nilai.length ? nilai.reduce((s, x) => s + x.n, 0) / nilai.length : 0; if (status === 'kuat' && (syarat.some((x) => !x.lulus) || (nilai.length && rata < 4))) status = 'perlu'; // status tidak boleh lebih baik dari rinciannya
    const u = { status, alasan: g(/^alasan/), syarat, nilai, rata, wajib: baris(g(/^wajib/)), terdekat: baris(g(/^studi terdekat/)), ringkasan: g(/^ringkasan yang diperkuat/), ke: ((p.uji || {}).ke || 0) + 1, tanggal: U.tanggal(), sidik: Q.sidik(p) }; p.uji = u; return u;
  };
})(typeof window !== 'undefined' ? window : globalThis);
