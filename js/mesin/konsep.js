/* ==========================================================================
   MRK ACADEMIC STUDIO: UJI KONSEP
   Memeriksa ide sebelum apa pun dibangun di atasnya: syarat per metode, syarat
   target (jurnal, konferensi, atau hibah), kelengkapan, lalu penilaian ketat.
   Penguji dan penguat dipisah: yang menilai tidak menulis perbaikannya sendiri.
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
    kualitatif: ['Pertanyaan memang membutuhkan pendekatan kualitatif, dan metodenya cocok dengan pertanyaan itu', 'Cara analisis dan pengodean disebut, dan bisa ditelusuri dari kutipan sampai kesimpulan', 'Hasil akhirnya gagasan teoretis, bukan daftar tema', 'Ada cara menjaga keabsahan data dan etika'],
    slr: ['Belum ada tinjauan serupa yang baru, atau bedanya jelas dan penting', 'Pertanyaan tinjauan bisa dijawab dari literatur, dan cakupannya tidak terlalu lebar atau sempit', 'Basis data, kata kunci, periode, dan kriteria seleksi bisa diulang orang lain', 'Ada kerangka teori untuk menyusun sintesis, sehingga hasilnya kerangka atau proposisi baru, bukan ringkasan artikel', 'Cara menyaring dijelaskan apa adanya dan bisa diulang orang lain'],
    bibliometrik: ['Basis data, kata kunci, periode, dan kriteria seleksi bisa diulang orang lain', 'Topiknya belum punya tinjauan serupa yang baru, atau bedanya jelas', 'Pemetaan digabung dengan sintesis isi artikel inti, sehingga menghasilkan gagasan baru dan bukan hanya peta', 'Jumlah dokumen memadai untuk pemetaan'],
    pkm: ['Masalah mitra terbukti dengan data, bukan dugaan', 'Solusi langsung menjawab masalah itu', 'Perubahan diukur sebelum dan sesudah kegiatan', 'Mitra bersedia dan kegiatan bisa berlanjut'],
    umum: ['Pertanyaan bisa dijawab dengan data dan cara analisis yang disebut', 'Data benar-benar bisa diperoleh dalam waktu yang ada', 'Istilah utama punya definisi', 'Kesimpulan yang mungkin tidak melebihi rancangan']
  };
  Q.UMUM = {
    artikel: ['Celahnya nyata: beda dari studi terdekat bisa disebut dalam satu kalimat, bukan hanya beda lokasi', 'Sumbangan teorinya jelas dan menarik bagi pembaca internasional', 'Judul, pertanyaan, hipotesis, data, dan metode membicarakan hal yang sama', 'Cakupannya cocok dengan jurnal target'],
    hibah: ['Rumusan masalah, tujuan, metode, luaran, dan anggaran saling menjawab satu per satu', 'Urgensi didukung data dan selaras dengan prioritas pemberi dana', 'Kebaruan dan peta jalan jelas, termasuk yang sudah dicapai tim', 'Luaran wajib realistis dalam waktu dan dana yang ada', 'Keahlian dan pembagian tugas tim menutup seluruh metode'],
    buku: ['Posisi buku berbeda dari buku yang sudah ada', 'Busur argumen antarbab runtut', 'Pembaca sasarannya jelas']
  };
  // Aspek mutu: enam hal yang sama dipakai saat mengusulkan, menguji, memperkuat, dan menilai naskah
  Q.ASPEK = {
    artikel: ['Kontribusi teori', 'Kebaruan terhadap studi terdekat', 'Kekuatan data dan metode', 'Pentingnya masalah', 'Kejelasan gagasan', 'Daya tarik temuan apa pun arahnya'],
    hibah: ['Urgensi dan keselarasan prioritas', 'Kebaruan dan peta jalan', 'Kekuatan metode', 'Kelayakan tim, waktu, dan dana', 'Luaran dan dampak', 'Kejelasan gagasan'],
    buku: ['Posisi terhadap buku lain', 'Kedalaman isi', 'Keruntutan argumen', 'Kebutuhan pembaca', 'Kejelasan gagasan', 'Manfaat jangka panjang']
  };
  // Syarat yang dipakai penilai naskah; disebut sejak uji konsep supaya tidak menjadi kejutan di akhir
  Q.AKHIR = ['Setiap klaim utama bisa ditunjukkan di tabel atau kutipan', 'Data cukup untuk setiap pertanyaan riset, bukan hanya sebagian', 'Paket uji atau prosedur minimal metodenya bisa dijalankan lengkap', 'Setiap referensi nyata dan bisa diverifikasi', 'Hasilnya tetap berarti apa pun arahnya'];
  Q.aspek = (p) => Q.ASPEK[Q.jenis(p)];
  Q.forum = (p) => (p.kartu || {}).forum === 'konferensi';
  Q.sebutan = (p) => (Q.jenis(p) === 'hibah' ? 'unggul di antara proposal pesaing' : Q.forum(p) ? 'potensial best paper' : 'kelas jurnal teratas');
  Q.BATASAN = 'Tanpa turun ke lapangan. Data yang bisa dipakai: Scopus, dokumen publik, serta laporan keuangan dan harga pasar.';
  Q.batasan = (p) => ((p.kartu || {}).batasan || '').trim() || ((p.kartu || {}).data ? '' : Q.BATASAN);
  Q.kual = (p) => D().KUAL[(p.kartu || {}).jenisKual] || null;
  Q.tinjauan = (p) => /^(slr|bibliometrik)$/.test((p.kartu || {}).metode) && p.jenis !== 'buku' && p.jenis !== 'review';
  Q.kualitatif = (p) => (p.kartu || {}).metode === 'kualitatif' && p.jenis !== 'buku' && p.jenis !== 'review';
  // Aturan tulis khusus metode; ikut di prompt draf supaya mutunya dijaga sampai naskah
  const LAPOR = {
    slr: ['Judul atau abstrak menyebut systematic literature review', 'Alasan perlunya tinjauan dan beda dari tinjauan terdahulu', 'Pertanyaan tinjauan', 'Kriteria inklusi dan eksklusi beserta alasannya', 'Semua basis data, tanggal pencarian, dan kueri lengkap yang bisa diulang', 'Proses seleksi: jumlah penyaring, cara menyelesaikan beda pendapat, ukuran kesepakatan', 'Cara mengambil data dan butir yang diambil dari tiap artikel', 'Penilaian mutu atau risiko bias artikel, atau alasan bila tidak dilakukan', 'Cara sintesis dan kerangka yang dipakai', 'Diagram alir seleksi dengan jumlah di setiap tahap dan alasan pengeluaran', 'Ciri artikel yang disertakan', 'Hasil sintesis per tema, termasuk temuan yang bertentangan', 'Kerangka atau proposisi baru', 'Keterbatasan bukti dan keterbatasan proses tinjauan', 'Agenda riset yang spesifik dan bisa diuji', 'Pendaftaran protokol atau pernyataan tidak didaftarkan, pendanaan, dan ketersediaan data'],
    bibliometrik: ['Basis data, tanggal, kueri lengkap, dan kriteria seleksi', 'Pembersihan data, termasuk penyatuan kata kunci dan nama', 'Alasan memilih tiap teknik (kinerja, ko-sitasi, kopling, ko-kemunculan)', 'Ambang dan pengaturan perangkat lunak', 'Setiap klaster diberi nama dari isi artikelnya, bukan hanya dari kata kunci', 'Sintesis isi artikel inti tiap klaster', 'Gagasan baru yang tidak terlihat dari peta saja', 'Agenda riset per klaster', 'Keterbatasan basis data dan teknik'],
    kualitatif: ['Alasan memilih metode dan posisi peneliti', 'Kriteria dan proses pemilihan sumber atau informan', 'Jumlah, ciri, dan periode data', 'Cara pengodean dan siapa yang mengode', 'Kejenuhan atau kecukupan data', 'Triangulasi, pemeriksaan ulang, atau jejak audit', 'Setiap temuan ditunjang kutipan yang bisa ditelusuri', 'Bukti yang bertentangan ikut dibahas', 'Model atau proposisi teoretis', 'Etika dan keterbatasan']
  };
  const bibAktif = (p) => !!(MAS.bib && MAS.bib.aktif(p));
  Q.lapor = (p) => (p.jenis === 'buku' ? [] : bibAktif(p) ? LAPOR.bibliometrik.map((x) => (/^Alasan memilih/.test(x) ? 'Alasan memilih tiap teknik yang benar-benar dipakai (sitasi langsung, rujukan bersama, kopling, ko-kemunculan)' : x)).concat(['Cara mengelompokkan artikel beserta istilahnya', 'Cara menghitung harapan acak dan uji ketahanannya']) : LAPOR[p.kartu.metode] || []);
  Q.aturanTulis = (p, u) => {
    if (!u || /^(abstrak|katakunci|deklarasi)$/.test(u.kunci) || p.jenis === 'buku') return ''; const m = p.kartu.metode; const a = []; const met = u.kunci === 'metode' || /metod/i.test(u.judul);
    if (m === 'slr' || m === 'bibliometrik') {
      if (met && bibAktif(p)) a.push('Tulis agar orang lain bisa mengulang: basis data, tanggal, kueri lengkap, aturan pengelompokan dan pengeluaran, penyatuan kata kunci, pengaturan peta, cara menghitung harapan acak, dan uji ketahanan. Angka hanya dari Registri dan RINGKASAN BIBLIOMETRIK.'); else if (met) a.push('Tulis agar orang lain bisa mengulang tinjauan ini: basis data, tanggal, kueri lengkap, kriteria, jumlah di setiap tahap, penyaring, dan kesepakatan. Angka hanya dari Registri dan RINGKASAN TELAAH.'); if (u.kunci === 'hasil') a.push('Jelaskan arti pola, bukan membacakan tabel. Jangan menamai klaster hanya dari kata kuncinya.');
      if (u.kunci === 'sintesis' && bibAktif(p)) a.push('Sintesis menghubungkan artikel, bukan meringkas satu per satu: tunjukkan apa yang dipersoalkan kedua literatur, tema yang mempertemukannya, temuan yang bertentangan, dan pertanyaan yang belum dijawab bersama. Bangun satu kerangka yang menjawab pertanyaan riset di Kontrak. Setiap klaim menunjuk artikel di MATRIKS atau klaster.'); else if (u.kunci === 'sintesis') a.push('Sintesis menghubungkan artikel, bukan meringkas satu per satu: kelompokkan per tema, tunjukkan temuan yang bertentangan dan alasannya, lalu bangun kerangka atau proposisi (P1, P2, ...) yang tidak ada di artikel mana pun. Setiap klaim menunjuk artikel di MATRIKS.'); if (u.kunci === 'diskusi') a.push('Agenda riset harus spesifik: celah, pertanyaan yang bisa diuji, dan data atau metode yang cocok.');
    }
    if (m === 'kualitatif') { const k = Q.kual(p); if (met && k) a.push(k.tulis); if (/^(hasil|diskusi)$/.test(u.kunci)) a.push('Setiap temuan didukung kutipan dari DATA KUALITATIF beserta kode sumbernya, dan bukti yang bertentangan ikut dibahas. Kutipan ditulis persis seperti di data. Akhiri dengan model atau proposisi, bukan daftar tema.'); }
    if (p.turunan && p.turunan.konferensi) a.push('Studi ini pernah terbit di prosiding. Jangan mengulang kalimat prosiding; tonjolkan bagian yang baru di versi jurnal.');
    return a.join('\n');
  };
  Q.jenis = (p) => (p.jenis === 'buku' ? 'buku' : p.jenis === 'riset' || p.jenis === 'pkm' ? 'hibah' : 'artikel');
  // Metode tanpa hipotesis tidak dituntut punya hipotesis
  Q.berhipotesis = (p) => p.jenis !== 'buku' && !/^(kualitatif|bibliometrik|slr|ahp|pkm)$/.test(p.kartu.metode) && !((p.jenis === 'riset' || p.kartu.metode === 'umum') && !MAS.kontrak.hipotesisAwal(p).length);
  Q.syarat = (p, t) => Q.UMUM[Q.jenis(p)].concat(p.jenis === 'buku' ? [] : Q.SYARAT[p.jenis === 'pkm' ? 'pkm' : p.kartu.metode] || Q.SYARAT.umum, p.kartu.metode === 'kualitatif' && p.jenis !== 'pkm' && Q.kual(p) ? Q.kual(p).syarat : [], ((t || {}).aturan || {}).syarat || []);
  const CIRI = { 'pls-sem': /pls|smartpls|structural equation|sem\b/i, panel: /panel|fixed effect|random effect/i, gmm: /gmm|dynamic panel|panel dinamis/i, 'event-study': /event stud|studi peristiwa|abnormal return|\bcar\b/i, ahp: /\bahp\b|hierarch|multikriteria|multi-criteria/i, kualitatif: /kualitatif|qualitative|wawancara|interview|tematik|thematic|netnogra|studi kasus|case study/i, slr: /systematic (literature )?review|tinjauan sistematis|\bslr\b|prisma/i, bibliometrik: /bibliometri|science mapping|sitasi langsung|sitasi silang|kopling|ko-?kemunculan|ko-?sitasi|co-?citation|co-?occurrence|bibliographic coupling|vosviewer/i };
  // Pemeriksaan tanpa AI
  Q.cek = (p) => {
    const t = []; const T = (tingkat, pesan, saran) => t.push({ tingkat, kode: 'konsep', pesan, cuplikan: '', saran: saran || '' }); const r = String(p.ringkasan || ''); if (!r.trim() || p.jenis === 'buku') return t;
    const ciri = CIRI[p.kartu.metode]; const lain = Object.entries(CIRI).filter(([k, re]) => k !== p.kartu.metode && re.test(r)).map(([k]) => D().METODE[k].nama); if (ciri && !ciri.test(r) && lain.length && !(lain.length === 1 && lain[0] === 'kualitatif' && Q.tinjauan(p))) T('merah', `Kartu Proyek memakai ${D().METODE[p.kartu.metode].nama}, tetapi ringkasannya menyebut ${lain[0]}.`, 'Samakan metode di tab Kartu dengan ringkasan.');
    const h = MAS.kontrak.hipotesisAwal(p); if (Q.berhipotesis(p) && !h.length) T('merah', 'Ringkasan belum memuat hipotesis berpola "H1: ...".', 'Tulis satu hipotesis untuk setiap hubungan di model, sebelum Kontrak disusun.');
    if (p.jenis !== 'pkm' && !/kontrol|control/i.test(r) && Q.berhipotesis(p)) T('kuning', 'Variabel kontrol belum disebut.', 'Tetapkan sekarang, atau tulis alasannya bila memang tidak ada.');
    if (!/(pertanyaan|research question|rumusan masalah|permasalahan|SQ1|RQ1)/i.test(r)) T('kuning', 'Pertanyaan riset atau rumusan masalah belum ditulis tegas.'); if (Q.jenis(p) === 'hibah' && !/luaran|output/i.test(r)) T('merah', 'Luaran belum disebut.', 'Hibah dinilai dari luaran yang dijanjikan; tetapkan sejak awal.');
    const k = (r.match(/\[(PERLU DATA|CEK)[^\]]*\]/gi) || []).length; if (k) T('kuning', `Masih ada ${k} penanda [PERLU DATA] atau [CEK].`, 'Putuskan sekarang bila menentukan rancangan.'); return t;
  };
  Q.sidik = (p) => U.normal([p.ringkasan, p.kartu.metode, p.kartu.target].join('|')).replace(/\s+/g, ' ');
  // Suntingan kecil atau ganti target tidak meminta uji ulang; ganti metode atau konsep yang ditulis ulang meminta
  Q.usang = (p) => { const u = p.uji; if (!u || u.sidik === Q.sidik(p)) return false; if (u.metode && u.metode !== p.kartu.metode) return true; if (!u.metode && !Q.panjang(u.sidik)) return true; return Q.panjang(u.sidik) ? Q.diganti(p) : u.ringkas !== U.normal(p.ringkasan).replace(/\s+/g, ' '); };
  Q.kuat = (p) => !!(p.uji && p.uji.status === 'kuat' && !Q.usang(p));
  Q.cukup = (p) => !!(p.uji && (/^(kuat|layak)$/.test(p.uji.status) || p.uji.tutup) && !Q.usang(p)); // boleh lanjut ke Kontrak
  // Satu kali uji dan paling banyak satu kali perkuat; sisanya dibawa ke Kontrak dan naskah. Ganti metode atau konsep memulai hitungan baru.
  Q.MAKS = 1;
  Q.tutup = (p) => { if (p.uji) p.uji.tutup = true; };
  // Catatan penguji yang belum dipenuhi, supaya tidak hilang setelah uji ditutup
  Q.catatan = (p) => { const u = p.uji; if (!u || u.status === 'ganti' || Q.usang(p)) return []; return (u.wajib || []).concat((u.syarat || []).filter((x) => !x.lulus && !x.nanti && x.tindakan && !/^lihat keputusan/i.test(x.tindakan)).map((x) => `${x.syarat}: ${x.tindakan}`), (u.nilai || []).filter((x) => x.n < 4 && x.perbaikan && !/^(tidak|jalankan keputusan)/i.test(x.perbaikan)).map((x) => `${x.aspek}: ${x.perbaikan}`)).slice(0, 16); };
  Q.untukNaskah = (p) => (Q.usang(p) ? [] : ((p.uji || {}).nanti || []).filter((x) => /naskah/i.test(x.tahap)).map((x) => x.hal).slice(0, 8));
  Q.kunciPutaran = (p) => [p.kartu.metode, p.kartu.jenisKual || '', (p.ideasi || {}).dipilih == null ? '' : (p.ideasi || {}).dipilih].join('|');
  Q.putaran = (p) => (p.putaran && p.putaran.k === Q.kunciPutaran(p) ? p.putaran.n : 0);
  // Judul kerja di konsep; kosong bila sama dengan judul proyek
  Q.judulKonsep = (p) => { if (p.jenis === 'buku') return ''; const m = String(p.ringkasan || '').match(/^[\s*#]*Judul kerja[\s*]*:?[ \t*]*\n*[ \t*]*(.+)$/mi); const j = m ? m[1].replace(/\*+/g, '').trim() : ''; return j.length > 12 && j.length < 260 && U.normal(j) !== U.normal(p.judul) ? j : ''; };
  // Konsep yang ditulis ulang dinilai dari awal; permintaan untuk rancangan lama tidak dibawa
  const kataInti = (s) => new Set((U.normal(s).match(/[a-z]{5,}/g) || [])); const mirip = (a, b) => { const x = kataInti(a), y = kataInti(b); let n = 0; x.forEach((w) => { if (y.has(w)) n++; }); return n / Math.max(1, x.size + y.size - n); };
  Q.panjang = (s) => kataInti(s).size > 30;
  Q.diganti = (p) => { const a = [(p.uji || {}).sidik, (p.putaran || {}).s].filter(Boolean); const s = Q.sidik(p); return a.length > 0 && kataInti(a[0]).size > 30 && a.every((x) => mirip(x, s) < 0.5); };
  Q.lemah = (p) => ((p.uji || {}).nilai || []).filter((x) => x.n < 4);
  const seksi = (teks, bebas) => { const t = U.bacaJawaban(teks).teks; const bag = {}; let k = null; let dalam = false; t.split('\n').forEach((b) => { const m = !dalam && b.match(/^##\s+(.+?)\s*$/); if (m) { k = U.normal(m[1]); bag[k] = []; dalam = bebas.test(k); } else if (k) bag[k].push(b); }); return (re) => { const x = Object.keys(bag).find((z) => re.test(z)); return x ? bag[x].join('\n').trim() : ''; }; };
  const baris = (s) => s.split('\n').map((x) => x.match(/^\s*(?:[-•*]|\d+[.)])\s*(.+)$/)).filter(Boolean).map((m) => m[1].trim()).filter((x) => !/^tidak ada\.?$/i.test(x));
  const kolom = (s) => baris(s).map((x) => x.split('|').map((y) => y.trim()));
  Q.seksi = seksi; Q.baris = baris; Q.kolom = kolom;
  const angka = (s) => { const m = String(s || '').match(/[1-5](?:[.,]\d+)?/); return m ? parseFloat(m[0].replace(',', '.')) : 0; };
  Q.urai = (p, teks) => {
    const g = seksi(teks, /^ringkasan yang diperkuat/); const st = U.normal(g(/^status/)); if (!st) return null;
    const syarat = kolom(g(/^syarat/)).filter((x) => x.length >= 2).map((x) => { const v = U.normal(x[1]); const nanti = /nanti|berikut/.test(v); return { syarat: x[0], lulus: !/gagal|tidak|belum/.test(v) && !nanti, nanti, bukti: x[2] || '', tindakan: x[3] || '' }; });
    // Skor 4 atau 5 tanpa bukti yang jelas diturunkan menjadi 3
    const nilai = kolom(g(/^nilai/)).filter((x) => x.length >= 2 && /\d/.test(x[1])).map((x) => { const n = angka(x[1]); const bukti = x[2] || ''; const turun = n >= 4 && U.kata(bukti) < 3; return { aspek: x[0], n: turun ? 3 : n, alasan: bukti, perbaikan: x[3] || '', turun }; });
    // Skor data tidak boleh tinggi sebelum datanya terbukti ada
    const data = kolom(g(/^kebutuhan data/)).filter((x) => x.length >= 4).map((x) => { const v = U.normal(x[x.length - 1]); return { rq: x[0], butuh: x[1], ada: x.slice(2, -1).join(' | '), v: /belum|tidak/.test(v) ? 'belum' : /sebagian/.test(v) ? 'sebagian' : /terbukti|ada/.test(v) ? 'terbukti' : 'belum' }; }); const batas = data.some((x) => x.v === 'belum') ? 2 : data.some((x) => x.v === 'sebagian') ? 3 : 5;
    nilai.forEach((x) => { if (x.n > batas && /data/i.test(x.aspek)) { x.n = batas; x.turun = 'data'; if (!x.perbaikan || /^tidak/i.test(x.perbaikan)) x.perbaikan = 'Temukan dulu datanya sejumlah minimum, atau sempitkan pertanyaannya.'; } });
    const rata = nilai.length ? nilai.reduce((s, x) => s + x.n, 0) / nilai.length : 0; const min = nilai.length ? Math.min(...nilai.map((x) => x.n)) : 0; const gagal = syarat.some((x) => !x.lulus && !x.nanti);
    // Status dihitung dari rinciannya, bukan dari pujian penguji
    // Uji kedua dan seterusnya hanya menahan bila ada kesalahan fatal atau datanya memang tidak ada
    const fatal = baris(g(/^kesalahan fatal/)); const ulang = !!p.uji && !Q.diganti(p); const tahan = fatal.length > 0 || data.some((x) => x.v === 'belum');
    const status = /ganti/.test(st) ? 'ganti' : nilai.length ? (ulang && !tahan ? (min >= 4 && !gagal ? 'kuat' : 'layak') : gagal || tahan || min < 3 || rata < 3 ? 'perlu' : min >= 4 ? 'kuat' : 'layak') : (/perlu|belum/.test(st) || gagal ? 'perlu' : 'kuat');
    const nanti = kolom(g(/^tahap berikutnya/)).map((x) => (x.length > 1 ? { tahap: x[0], hal: x.slice(1).join(' | ') } : { tahap: '', hal: x[0] })).concat(syarat.filter((x) => x.nanti).map((x) => ({ tahap: '', hal: x.tindakan || x.syarat })));
    const ganti = Q.diganti(p); if (ganti) { p.putaran = null; p.batasKonsep = null; } const u = { status, fatal, metode: p.kartu.metode, ringkas: Q.panjang(Q.sidik(p)) ? '' : U.normal(p.ringkasan).replace(/\s+/g, ' '), alasan: g(/^alasan/), syarat, nilai, data, rata, min, wajib: baris(g(/^(putuskan sekarang|wajib)/)), nanti, terdekat: baris(g(/^studi terdekat/)), ringkasan: g(/^ringkasan yang diperkuat/), ke: ganti ? 1 : ((p.uji || {}).ke || 0) + 1, tanggal: U.tanggal(), sidik: Q.sidik(p) }; p.uji = u; return u;
  };
  Q.uraiPerkuat = (p, teks) => {
    const g = seksi(teks, /^ringkasan yang diperkuat/); const r = g(/^ringkasan yang diperkuat/); if (U.kata(r) < 30) return null;
    p.perkuat = { ringkasan: r, perubahan: kolom(g(/^perubahan/)).filter((x) => x.length >= 3).map((x) => ({ aspek: x[0], dari: x[1], ke: x[2] })), batas: kolom(g(/^batas/)).map((x) => ({ pilihan: x[0], akibat: x.slice(1).join(' | ') })), dasar: Q.sidik(p), tanggal: U.tanggal() }; return p.perkuat;
  };
  Q.pakaiPerkuat = (p) => { const k = p.perkuat; if (!k) return false; const n = Q.putaran(p) + 1; p.ringkasanLama = p.ringkasan; p.ringkasan = k.ringkasan; p.putaran = { k: Q.kunciPutaran(p), n }; p.putaran.s = Q.sidik(p); p.batasKonsep = k.batas; p.perkuat = null; if (p.uji) { p.uji.sidik = Q.sidik(p); p.uji.ringkas = Q.panjang(p.uji.sidik) ? '' : U.normal(p.ringkasan).replace(/\s+/g, ' '); Q.tutup(p); } return true; };
})(typeof window !== 'undefined' ? window : globalThis);
