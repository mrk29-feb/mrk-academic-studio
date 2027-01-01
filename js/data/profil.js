/* ==========================================================================
   MRK ACADEMIC STUDIO: DATA BAWAAN
   Bidang, metode (kerangka bagian + ambang uji), templat bawaan, aturan lint.
   Semua data di sini bisa ditimpa/ditambah dari menu Bank di dashboard.
   ========================================================================== */
(function (root) {
  'use strict';
  const D = {};
  D.VERSI = '2.18.0';

  // ------------------------------------------------------------------
  // BIDANG (tag; bisa ditambah di Bank > Aturan)
  // ------------------------------------------------------------------
  D.BIDANG = [
    'Manajemen Keuangan', 'Keuangan Internasional', 'Pasar Modal & Investasi', 'Perbankan & Fintech',
    'Keuangan Syariah', 'Manajemen Pemasaran', 'Manajemen SDM', 'Manajemen Operasional',
    'Manajemen Strategik', 'Bisnis Internasional', 'Kewirausahaan & UMKM', 'Teori Pengambilan Keputusan',
    'Sistem Informasi Manajemen', 'Ekonomi Regional & Kebijakan Publik', 'Ekonomi Manajerial',
    'Perpajakan', 'ESG & Keberlanjutan', 'Pengabdian Masyarakat',
    'Statistika', 'Statistika Terapan / Lab Statistik', 'Ekonometrika', 'Metodologi Penelitian'
  ];

  // ------------------------------------------------------------------
  // METODE: kerangka bagian artikel & ambang uji
  // porsi = bagian dari total kata badan naskah; scite = kode pertanyaan Scite yang relevan
  // ------------------------------------------------------------------
  const B = (kunci, judul, porsi, scite, angka) => ({ kunci, judul, porsi, scite: scite || [], angka: !!angka });
  D.METODE = {
    'event-study': {
      nama: 'Event study (CAR, regresi cross-section)', jenis: 'kuantitatif',
      bagian: [B('intro', 'Introduction', 0.17, ['I']), B('litrev', 'Literature Review and Hypotheses', 0.21, ['I', 'L']),
        B('metode', 'Data and Methodology', 0.15, ['M']), B('hasil', 'Results and Discussion', 0.29, ['I', 'L', 'D'], true),
        B('robust', 'Robustness Checks', 0.06, ['M'], true), B('simpulan', 'Conclusion', 0.09, ['I'])],
      ambang: ['p', 'car']
    },
    'pls-sem': {
      nama: 'PLS-SEM (SmartPLS)', jenis: 'kuantitatif',
      bagian: [B('intro', 'Introduction', 0.17, ['I']), B('litrev', 'Literature Review and Hypotheses Development', 0.21, ['I', 'L']),
        B('metode', 'Research Method', 0.15, ['M']), B('hasil', 'Results', 0.2, ['M'], true),
        B('diskusi', 'Discussion', 0.15, ['I', 'L', 'D'], true), B('simpulan', 'Conclusion and Implications', 0.09, ['I'])],
      ambang: ['loading', 'ave', 'cr', 'alpha', 'htmt', 'vif', 'srmr', 'r2', 'f2', 'q2', 'p']
    },
    'panel': {
      nama: 'Regresi data panel (FEM/REM, EViews/Stata)', jenis: 'kuantitatif',
      bagian: [B('intro', 'Introduction', 0.17, ['I']), B('litrev', 'Literature Review and Hypotheses', 0.21, ['I', 'L']),
        B('metode', 'Data and Methodology', 0.15, ['M']), B('hasil', 'Results', 0.17, ['M'], true),
        B('robust', 'Robustness Checks', 0.05, ['M'], true), B('diskusi', 'Discussion', 0.13, ['I', 'L', 'D'], true),
        B('simpulan', 'Conclusion', 0.09, ['I'])],
      ambang: ['hausman', 'chow', 'lm', 'vif', 'p', 'r2']
    },
    'gmm': {
      nama: 'Panel dinamis (two-step system GMM)', jenis: 'kuantitatif',
      bagian: [B('intro', 'Introduction', 0.17, ['I']), B('litrev', 'Literature Review and Hypotheses', 0.2, ['I', 'L']),
        B('metode', 'Data and Methodology', 0.16, ['M']), B('hasil', 'Results', 0.17, ['M'], true),
        B('robust', 'Robustness Checks', 0.05, ['M'], true), B('diskusi', 'Discussion', 0.13, ['I', 'L', 'D'], true),
        B('simpulan', 'Conclusion', 0.09, ['I'])],
      ambang: ['ar2', 'hansen', 'p']
    },
    'ahp': {
      nama: 'AHP / multikriteria (+ tematik)', jenis: 'campuran',
      bagian: [B('intro', 'Introduction', 0.17, ['I']), B('litrev', 'Literature Review', 0.19, ['I', 'L']),
        B('metode', 'Methodology', 0.16, ['M']), B('hasil', 'Results', 0.21, ['M'], true),
        B('diskusi', 'Discussion', 0.15, ['I', 'L', 'D'], true), B('simpulan', 'Conclusion', 0.09, ['I'])],
      ambang: ['cr-ahp', 'kendall']
    },
    'kualitatif': {
      nama: 'Kualitatif (dokumen, kasus, wawancara, dan lainnya)', jenis: 'kualitatif',
      bagian: [B('intro', 'Introduction', 0.17, ['I']), B('litrev', 'Literature Review', 0.19, ['I', 'L']),
        B('metode', 'Method', 0.14, ['M']), B('hasil', 'Findings', 0.24, ['M']),
        B('diskusi', 'Discussion', 0.14, ['I', 'L', 'D']), B('simpulan', 'Conclusion', 0.09, ['I'])],
      ambang: []
    },
    'slr': {
      nama: 'Systematic literature review (PRISMA, SPAR-4-SLR)', jenis: 'tinjauan',
      bagian: [B('intro', 'Introduction', 0.16, ['I']), B('litrev', 'Conceptual Background', 0.1, ['I', 'L']),
        B('metode', 'Review Method', 0.16, ['M'], true), B('hasil', 'Descriptive Results', 0.12, ['M'], true),
        B('sintesis', 'Thematic Synthesis and Integrative Framework', 0.25, ['L', 'I'], true),
        B('diskusi', 'Discussion and Future Research Agenda', 0.15, ['I', 'L', 'D'], true), B('simpulan', 'Conclusion', 0.06, ['I'])],
      ambang: []
    },
    'bibliometrik': {
      nama: 'Bibliometrik + sintesis isi', jenis: 'tinjauan',
      bagian: [B('intro', 'Introduction', 0.17, ['I']), B('metode', 'Methodology: Data and Search Strategy', 0.15, ['M'], true),
        B('hasil', 'Results: Performance Analysis and Science Mapping', 0.2, ['M'], true),
        B('sintesis', 'Content Synthesis and Integrative Framework', 0.2, ['L', 'I'], true),
        B('diskusi', 'Discussion and Future Research Agenda', 0.17, ['I', 'L'], true), B('simpulan', 'Conclusion', 0.08, ['I'])],
      ambang: []
    },
    'regresi': {
      nama: 'Regresi umum (OLS, logit, dll.)', jenis: 'kuantitatif',
      bagian: [B('intro', 'Introduction', 0.17, ['I']), B('litrev', 'Literature Review and Hypotheses', 0.21, ['I', 'L']),
        B('metode', 'Data and Methodology', 0.15, ['M']), B('hasil', 'Results', 0.2, ['M'], true),
        B('diskusi', 'Discussion', 0.15, ['I', 'L', 'D'], true), B('simpulan', 'Conclusion', 0.09, ['I'])],
      ambang: ['vif', 'p', 'r2']
    },
    'pkm': {
      nama: 'Pengabdian (pre-test/post-test, pendampingan)', jenis: 'pkm',
      bagian: [B('intro', 'Introduction', 0.25, ['I']), B('metode', 'Method', 0.2, ['M']),
        B('hasil', 'Results and Discussion', 0.4, ['I', 'L', 'D'], true), B('simpulan', 'Conclusion', 0.15, ['I'])],
      ambang: ['p']
    },
    'umum': {
      nama: 'Lainnya / bebas', jenis: 'umum',
      bagian: [B('intro', 'Introduction', 0.17, ['I']), B('litrev', 'Literature Review', 0.21, ['I', 'L']),
        B('metode', 'Methodology', 0.15, ['M']), B('hasil', 'Results', 0.2, ['M'], true),
        B('diskusi', 'Discussion', 0.15, ['I', 'L', 'D'], true), B('simpulan', 'Conclusion', 0.09, ['I'])],
      ambang: ['p']
    }
  };

  // ------------------------------------------------------------------
  // AMBANG UJI STATISTIK (pemeriksaan mekanis, bisa diubah di Bank > Aturan)
  // arah: 'min' = nilai harus >= batas; 'maks' = nilai harus <= batas
  // ------------------------------------------------------------------
  D.AMBANG = {
    loading: { nama: 'Outer loading', pola: /outer\s*loading|loading/i, arah: 'min', batas: 0.70, lunak: 0.40, catatan: '0,40 sampai 0,70 dipertimbangkan bila AVE dan CR terpenuhi' },
    ave: { nama: 'AVE', pola: /\bAVE\b|average variance/i, arah: 'min', batas: 0.50 },
    cr: { nama: 'Composite reliability', pola: /composite reliability|\brho_?c\b|\bCR\b/i, arah: 'min', batas: 0.70, atas: 0.95 },
    alpha: { nama: "Cronbach's alpha", pola: /cronbach|\balpha\b/i, arah: 'min', batas: 0.70 },
    htmt: { nama: 'HTMT', pola: /HTMT/i, arah: 'maks', batas: 0.90, catatan: 'batas ketat 0,85' },
    vif: { nama: 'VIF', pola: /\bVIF\b/i, arah: 'maks', batas: 5, catatan: 'ideal di bawah 3' },
    srmr: { nama: 'SRMR', pola: /SRMR/i, arah: 'maks', batas: 0.08 },
    r2: { nama: 'R²', pola: /\bR\s*(²|2|square)/i, arah: 'info', batas: null, catatan: '0,25 lemah; 0,50 moderat; 0,75 substansial' },
    f2: { nama: 'f²', pola: /\bf\s*(²|2|square)/i, arah: 'info', batas: null, catatan: '0,02 kecil; 0,15 sedang; 0,35 besar' },
    q2: { nama: 'Q²', pola: /\bQ\s*(²|2)/i, arah: 'min', batas: 0 },
    p: { nama: 'Nilai p', pola: /\bp[\s-]*(value)?\b|prob/i, arah: 'maks', batas: 0.05 },
    hausman: { nama: 'Uji Hausman (p < 0,05: FEM)', pola: /hausman/i, arah: 'info', batas: 0.05 },
    chow: { nama: 'Uji Chow (p < 0,05: FEM vs CEM)', pola: /chow/i, arah: 'info', batas: 0.05 },
    lm: { nama: 'Uji LM Breusch-Pagan (p < 0,05: REM vs CEM)', pola: /breusch|\bLM\b/i, arah: 'info', batas: 0.05 },
    ar2: { nama: 'AR(2) (p harus > 0,05)', pola: /AR\s*\(?2\)?/i, arah: 'min', batas: 0.05 },
    hansen: { nama: 'Hansen/Sargan (p harus > 0,05)', pola: /hansen|sargan/i, arah: 'min', batas: 0.05 },
    'cr-ahp': { nama: 'Consistency ratio AHP', pola: /consistency ratio|\bCR\b/i, arah: 'maks', batas: 0.10 },
    kendall: { nama: "Kendall's W", pola: /kendall/i, arah: 'info', batas: null, catatan: '0,1 lemah; 0,3 sedang; 0,5 kuat; 0,7 sangat kuat' },
    car: { nama: 'CAR', pola: /\bCAR\b/i, arah: 'info', batas: null }
  };

  // ------------------------------------------------------------------
  // ATURAN LINT BAWAAN (Bank Aturan bisa menambah/mengubah)
  // tingkat: 'merah' | 'kuning' | 'abu'
  // ------------------------------------------------------------------
  D.ATURAN = {
    maksKataKalimat: 45,
    pembukaTerlarang: [
      "In today's", 'In the realm of', 'In an era', 'In the ever-evolving', 'It is worth noting', 'It is important to note',
      'This paper delves', 'This study delves', 'Delving into', 'In conclusion, it', 'Needless to say', 'In a world where',
      'In recent years', 'As mentioned above', 'Many researchers have studied', 'Di era globalisasi', 'Seiring dengan perkembangan zaman', 'Tidak dapat dipungkiri', 'Perlu dicatat bahwa',
      'Dalam era modern', 'Sebagaimana kita ketahui'
    ],
    // istilah terlarang di bagian Metode/Hasil artikel jurnal (ganti dengan "interaction term")
    istilahMetodeHasil: ['moderating', 'moderation', 'moderator', 'moderates', 'moderated'],
    // kata yang terasa menyudutkan instansi pemerintah (laporan/policy brief)
    nadaInstansi: ['kebocoran', 'lalai', 'kegagalan pemerintah', 'buruknya kinerja', 'korupsi', 'tidak becus', 'gagal total'],
    // kata yang menandai kalimat rencana (proposal) yang tertinggal di laporan akhir
    kataRencana: ['akan dilakukan', 'akan dianalisis', 'akan digunakan', 'akan diukur', 'akan dikumpulkan', 'akan diwawancarai', 'akan dihitung', 'akan diuji', 'akan disusun', 'akan dilaksanakan', 'direncanakan', 'rencananya'],
    // pengecualian akronim umum (tidak perlu dijabarkan)
    akronimUmum: ['UMKM', 'PT', 'CV', 'USD', 'IDR', 'GDP', 'PDB', 'PDRB', 'COVID', 'OLS', 'GMM', 'FEM', 'REM', 'CEM', 'VIF', 'AVE', 'HTMT', 'SRMR', 'ROA', 'ROE', 'BTM', 'LEV', 'CAR', 'AR', 'APA', 'DOI', 'ISBN', 'NIP', 'NIDN', 'NIK', 'ORCID', 'SDGs', 'JEL', 'MSCI', 'GICS', 'WSJ', 'BAB', 'SWOT', 'AHP', 'PLS', 'SEM', 'CR', 'SQ', 'RQ', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UU', 'PP', 'PMK', 'RI', 'DKI', 'IKN', 'USA', 'UK', 'EU', 'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX', 'XI', 'XII', 'OK', 'TV', 'IT', 'TI', 'AI']
  };

  // ------------------------------------------------------------------
  // TEMPLAT BAWAAN
  // sumber: 'guideline' (paling dipercaya) | 'templat' | 'contoh' (hanya struktur & kebiasaan)
  // ------------------------------------------------------------------
  const A4 = { w: 21, h: 29.7 }, F4 = { w: 21.5, h: 33 }, LETTER = { w: 21.59, h: 27.94 }, A5 = { w: 14.8, h: 21 };
  D.KERTAS = { A4, F4, Letter: LETTER, A5, 'B5 buku (15,5 x 23)': { w: 15.5, h: 23 } };

  const decl = (...x) => x;
  // Metode kualitatif. lapangan = butuh informan atau pengamatan; syarat dipakai Uji konsep, tulis dipakai saat menulis naskah
  D.KUAL = {
    'kasus-arsip': { nama: 'Studi kasus berbasis arsip', data: 'Beberapa jenis dokumen tentang kasus yang sama: laporan, peraturan, berita, notulen', syarat: ['Kasus dipilih dengan alasan teoretis, dan batasnya (unit, waktu, tempat) tegas', 'Setiap temuan penting didukung minimal dua jenis sumber yang berdiri sendiri', 'Ada penjelasan tandingan yang diuji terhadap bukti'], tulis: 'Jelaskan alasan pemilihan kasus, rangkaian bukti, triangulasi sumber, dan penjelasan tandingan yang ditolak.' },
    dokumen: { nama: 'Analisis dokumen atau kebijakan', data: 'Peraturan, laporan tahunan, laporan keberlanjutan, notulen, pedoman', syarat: ['Populasi dokumen, kriteria pemilihan, dan periodenya bisa diulang orang lain', 'Keaslian, kredibilitas, keterwakilan, dan makna dokumen dinilai', 'Jumlah dokumen cukup untuk menunjukkan pola, bukan contoh pilihan'], tulis: 'Jelaskan cara dokumen ditemukan, disaring, dan dinilai keasliannya, lalu cara pengodeannya.' },
    isi: { nama: 'Analisis isi atau tematik', data: 'Berita, pidato, laporan perusahaan, ulasan', syarat: ['Unit analisis dan aturan pengodean ditulis sebelum pengodean', 'Ada pengode kedua dan ukuran kesepakatan, atau alasan reflektif mengapa tidak dipakai', 'Tema menjawab pertanyaan, bukan sekadar ringkasan topik'], tulis: 'Tampilkan buku kode, jejak dari kutipan ke tema, dan ukuran kesepakatan bila ada.' },
    wacana: { nama: 'Analisis wacana', data: 'Teks kebijakan, komunikasi publik perusahaan, debat', syarat: ['Aliran analisis wacana disebut dan alat analisisnya cocok', 'Teks dikaitkan dengan konteks produksi dan pembacanya', 'Tafsiran selalu menunjuk pada pilihan bahasa di teks'], tulis: 'Sebut aliran analisis wacananya, dan tunjukkan setiap tafsiran dengan kutipan teks.' },
    netnografi: { nama: 'Netnografi', data: 'Percakapan dan ulasan di komunitas daring', syarat: ['Komunitas dipilih karena relevan, aktif, dan kaya isi', 'Etika jelas: status publik atau tertutup, penyamaran identitas, dan izin bila perlu', 'Periode, jumlah unggahan, dan cara pengambilan dicatat'], tulis: 'Jelaskan pemilihan komunitas, peran peneliti, periode, dan perlindungan identitas.' },
    wawancara: { nama: 'Wawancara mendalam', lapangan: true, data: 'Informan yang mengalami langsung', syarat: ['Kriteria, jumlah, dan akses informan realistis', 'Cara menentukan kejenuhan ditetapkan sejak awal', 'Panduan wawancara diturunkan dari pertanyaan riset'], tulis: 'Jelaskan pemilihan informan, lama wawancara, kejenuhan, dan pemeriksaan ulang kepada informan.' },
    fgd: { nama: 'Diskusi kelompok terarah', lapangan: true, data: 'Kelompok peserta', syarat: ['Interaksi kelompok memang dibutuhkan', 'Komposisi dan jumlah kelompok beralasan', 'Dominasi peserta dikendalikan'], tulis: 'Laporkan susunan kelompok dan interaksinya, bukan hanya pendapat perorangan.' },
    etnografi: { nama: 'Observasi atau etnografi', lapangan: true, data: 'Pengamatan langsung dan catatan lapangan', syarat: ['Lama dan intensitas pengamatan memadai', 'Peran peneliti dan refleksivitas dijelaskan', 'Akses dan etika jelas'], tulis: 'Tampilkan catatan lapangan dan posisi peneliti.' },
    fenomenologi: { nama: 'Fenomenologi', lapangan: true, data: 'Orang yang mengalami fenomena yang sama', syarat: ['Fenomena dan pengalaman yang dicari tegas', 'Informan benar-benar mengalaminya', 'Aliran deskriptif atau interpretatif disebut'], tulis: 'Tampilkan esensi pengalaman dan cara prasangka peneliti dikelola.' },
    grounded: { nama: 'Grounded theory atau induktif (Gioia)', lapangan: true, data: 'Data kaya yang dikumpulkan bertahap', syarat: ['Teori yang ada memang belum menjelaskan gejalanya', 'Pengumpulan dan analisis berjalan bergantian', 'Hasil akhirnya model teori, bukan daftar tema'], tulis: 'Tampilkan struktur data dari konsep urutan pertama, tema, sampai dimensi, lalu model yang menghubungkannya.' }
  };

  D.TEMPLAT = [
    // ---------------- KONFERENSI ----------------
    { id: 'konf-umum', jenis: 'konferensi', nama: 'Konferensi internasional (umum)', penerbit: 'Sesuaikan dengan call for papers', induk: null, sumber: 'contoh', bawaan: true,
      catatan: 'Batas kata, format, dan gaya sitasi mengikuti call for papers. Ubah di Bank Templat bila berbeda.',
      aturan: { bahasa: 'en', abstrak: { jenis: 'biasa', batasKata: 250 }, kataKunci: { min: 4, max: 6 }, batasKata: { min: 4000, max: 6000, target: 5200, termasukSemua: true }, referensi: { gaya: 'APA7', min: 25, max: 40 }, deklarasi: decl('Funding', 'Declaration of competing interest', 'Data availability'), penomoranBagian: true },
      format: { kertas: 'A4', margin: [2.54, 2.54, 2.54, 2.54], font: 'Times New Roman', ukuran: 12, spasi: 1.15 } },
    { id: 'konf-springer', jenis: 'konferensi', nama: 'Springer Proceedings', penerbit: 'Springer Nature', induk: 'konf-umum', sumber: 'resmi', bawaan: true,
      catatan: 'Pedoman prosiding Springer: makalah penuh 10 sampai 20 halaman atau lebih, 300 sampai 400 kata per halaman; abstrak maksimal 250 kata. Makalah di bawah 4 halaman bisa tidak diindeks. Cek templat seri yang dituju dan kebijakan AI.',
      aturan: { batasKata: { min: 3500, max: 7000, target: 5200, termasukSemua: true } }, format: { ukuran: 10, spasi: 1 } },
    { id: 'konf-atlantis', jenis: 'konferensi', nama: 'Atlantis Press Proceedings', penerbit: 'Atlantis Press (Springer Nature)', induk: 'konf-umum', sumber: 'contoh', bawaan: true,
      catatan: 'Atlantis Press mengikuti kebijakan Springer Nature dan meminta penggunaan AI diungkapkan. Abstrak tanpa sitasi. Jumlah halaman ditentukan panitia. Pakai templat Word dari panitia untuk versi akhir.',
      aturan: { batasKata: { min: 3000, max: 5500, target: 4600, termasukSemua: true }, referensi: { gaya: 'APA7', min: 20, max: 35 } }, format: { ukuran: 10, spasi: 1 } },
    { id: 'konf-nasional', jenis: 'konferensi', nama: 'Konferensi nasional (bahasa Indonesia)', penerbit: 'Sesuaikan dengan panduan panitia', induk: null, sumber: 'contoh', bawaan: true,
      catatan: 'Mutu konsep dan metode tetap memakai standar internasional; yang berbeda bahasa dan format. Batas kata mengikuti panitia.',
      aturan: { bahasa: 'id', abstrak: { jenis: 'biasa', batasKata: 250 }, kataKunci: { min: 3, max: 5 }, batasKata: { min: 3500, max: 5500, target: 4600, termasukSemua: true }, referensi: { gaya: 'APA7', min: 20, max: 35 }, deklarasi: decl('Pendanaan', 'Pernyataan konflik kepentingan'), penomoranBagian: true },
      format: { kertas: 'A4', margin: [2.54, 2.54, 2.54, 2.54], font: 'Times New Roman', ukuran: 12, spasi: 1.15 } },
    // ---------------- JURNAL ----------------
    { id: 'jur-sinta', jenis: 'jurnal', nama: 'Jurnal nasional terakreditasi (Sinta)', penerbit: 'Sesuaikan dengan author guidelines', induk: null, sumber: 'contoh', bawaan: true,
      catatan: 'Angka umum, bukan aturan resmi satu jurnal. Cek author guidelines jurnal yang dituju, lalu ubah di sini. Mutu konsep dan metode tetap memakai ukuran jurnal Scopus.',
      aturan: { bahasa: 'en', abstrakGanda: true, abstrak: { jenis: 'biasa', batasKata: 200 }, kataKunci: { min: 3, max: 5 }, batasKata: { min: 5000, max: 7500, target: 6500, termasukSemua: true }, referensi: { gaya: 'APA7', min: 30, max: 50 }, deklarasi: decl('Funding', 'Declaration of competing interest', 'Data availability'), penomoranBagian: true },
      format: { kertas: 'A4', margin: [2.54, 2.54, 2.54, 2.54], font: 'Times New Roman', ukuran: 12, spasi: 1.15 } },
    { id: 'jur-ecoducation', jenis: 'jurnal', nama: 'Ecoducation (Sinta 4, bahasa Indonesia)', penerbit: 'Universitas Insan Budi Utomo', induk: null, sumber: 'templat', bawaan: true,
      catatan: 'Dari templat Desember 2024: abstrak Indonesia dan Inggris paling banyak 250 kata, paling banyak 5 kata kunci, huruf Cambria 11, spasi 1,15, judul bagian huruf besar. Batas kata, gaya sitasi, jumlah referensi, dan margin belum terbaca; yang dipakai di sini angka umum. Cocokkan dengan panduan jurnalnya sebelum dikirim.',
      aturan: { bahasa: 'id', abstrakGanda: true, hurufBesarJudulBagian: true, abstrak: { jenis: 'biasa', batasKata: 250 }, kataKunci: { min: 3, max: 5 }, batasKata: { min: 5000, max: 7500, target: 6500, termasukSemua: true }, referensi: { gaya: 'APA7', min: 20, max: 50 }, deklarasi: [] },
      format: { kertas: 'A4', margin: [2.54, 2.54, 2.54, 2.54], font: 'Cambria', ukuran: 11, spasi: 1.15 } },
    // Elsevier: bawaan mengikuti ARIA v6 (total 6.000 sampai 7.500 kata termasuk referensi dan tabel, sasaran 7.200)
    {
      id: 'pen-elsevier', jenis: 'jurnal', nama: 'Elsevier (umum)', penerbit: 'Elsevier', induk: null, sumber: 'contoh', bawaan: true,
      catatan: 'Bawaan ARIA v6. Batas resmi tiap jurnal berbeda: cek Guide for Authors sebelum finalisasi.',
      aturan: { bahasa: 'en', abstrak: { jenis: 'biasa', batasKata: 160 }, kataKunci: { min: 4, max: 6 }, jel: true,
        batasKata: { min: 6000, max: 7500, target: 7200, termasukSemua: true }, referensi: { gaya: 'APA7', min: 40, max: 50 },
        deklarasi: decl('CRediT authorship contribution statement', 'Funding', 'Declaration of competing interest', 'Data availability'), penomoranBagian: true },
      format: { kertas: 'A4', margin: [2.54, 2.54, 2.54, 2.54], font: 'Times New Roman', ukuran: 12, spasi: 2 }
    },
    { id: 'jur-els-pbfj', jenis: 'jurnal', nama: 'Pacific-Basin Finance Journal', penerbit: 'Elsevier', induk: 'pen-elsevier', sumber: 'contoh', bawaan: true, catatan: 'Pasar modal Asia-Pasifik. Batas kata dan abstrak resmi BELUM dicek: lihat Guide for Authors.', aturan: {}, format: {} },
    { id: 'jur-els-irfa', jenis: 'jurnal', nama: 'International Review of Financial Analysis', penerbit: 'Elsevier', induk: 'pen-elsevier', sumber: 'contoh', bawaan: true, catatan: 'Batas kata dan abstrak resmi BELUM dicek: lihat Guide for Authors.', aturan: {}, format: {} },
    { id: 'jur-els-bir', jenis: 'jurnal', nama: 'Borsa Istanbul Review', penerbit: 'Elsevier', induk: 'pen-elsevier', sumber: 'contoh', bawaan: true, catatan: 'Cocok untuk pasar berkembang dan event study. Batas kata resmi BELUM dicek: lihat Guide for Authors.', aturan: {}, format: {} },
    { id: 'jur-els-frl', jenis: 'jurnal', nama: 'Finance Research Letters', penerbit: 'Elsevier', induk: 'pen-elsevier', sumber: 'contoh', bawaan: true, catatan: 'Artikel pendek, maksimal 2.500 kata. Satu gagasan, 2 sampai 3 tabel. Batas abstrak: cek Guide for Authors.', aturan: { abstrak: { jenis: 'biasa', batasKata: 100 }, batasKata: { min: 2000, max: 2500, target: 2400, termasukSemua: false }, referensi: { gaya: 'APA7', min: 18, max: 28 } }, format: {} },
    {
      id: 'jur-sage-rda', jenis: 'jurnal', nama: 'Risk and Decision Analysis', penerbit: 'Sage', induk: null, sumber: 'contoh', bawaan: true,
      catatan: 'Ditarik dari artikel terbit Kesuma et al. (2026). Periksa ulang dengan author guideline resmi.',
      aturan: { bahasa: 'en', abstrak: { jenis: 'biasa', batasKata: 200 }, kataKunci: { min: 4, max: 6 }, jel: true,
        batasKata: { min: 6000, max: 7500, target: 7200, termasukSemua: true }, referensi: { gaya: 'APA7', min: 40, max: 50 },
        deklarasi: decl('Acknowledgements', 'ORCID iDs', "Authors' Contributions", 'Funding', 'Declaration of Conflicting Interests', 'Availability of Data and Materials'),
        penomoranBagian: true },
      format: { kertas: 'A4', margin: [2.54, 2.54, 2.54, 2.54], font: 'Times New Roman', ukuran: 12, spasi: 2 }
    },
    {
      id: 'jur-tf-jpr', jenis: 'jurnal', nama: 'Journal of Property Research', penerbit: 'Taylor & Francis', induk: null, sumber: 'contoh', bawaan: true,
      catatan: 'Ditarik dari artikel terbit Henrika et al. (2026). Periksa ulang dengan author guideline resmi.',
      aturan: { bahasa: 'en', abstrak: { jenis: 'biasa', batasKata: 200 }, kataKunci: { min: 4, max: 6 }, jel: false,
        batasKata: { min: 6000, max: 7500, target: 7200, termasukSemua: true }, referensi: { gaya: 'APA7', min: 26, max: 60 },
        deklarasi: decl('Disclosure statement', 'Funding', 'Notes on contributors', 'ORCID'), penomoranBagian: true },
      format: { kertas: 'A4', margin: [2.54, 2.54, 2.54, 2.54], font: 'Times New Roman', ukuran: 12, spasi: 2 }
    },
    {
      id: 'pen-emerald', jenis: 'jurnal', nama: 'Emerald (umum)', penerbit: 'Emerald', induk: null, sumber: 'contoh', bawaan: true,
      catatan: 'Profil penerbit. Jurnal Emerald mewarisi aturan ini dan hanya mencatat perbedaannya.',
      aturan: { bahasa: 'en', abstrak: { jenis: 'terstruktur', batasKata: 250,
        komponen: ['Purpose', 'Design/methodology/approach', 'Findings', 'Research limitations/implications', 'Practical implications', 'Originality/value'],
        wajib: ['Purpose', 'Design/methodology/approach', 'Findings', 'Originality/value'] },
        kataKunci: { min: 4, max: 12 }, jenisPaper: true, jel: false, batasKata: { min: 6000, max: 7500, target: 7200, termasukSemua: true },
        referensi: { gaya: 'Emerald', min: 40, max: 50 }, deklarasi: decl('Funding'), penomoranBagian: true, kebijakanAI: 'tidak' },
      format: { kertas: 'A4', margin: [2.54, 2.54, 2.54, 2.54], font: 'Times New Roman', ukuran: 12, spasi: 2 }
    },
    { id: 'jur-emerald-jed', jenis: 'jurnal', nama: 'Journal of Economics and Development', penerbit: 'Emerald', induk: 'pen-emerald', sumber: 'contoh', bawaan: true,
      catatan: 'Ditarik dari Irianto et al. (2026), JED 28(1). Abstrak terstruktur empat komponen.',
      aturan: { abstrak: { komponen: ['Purpose', 'Design/methodology/approach', 'Findings', 'Originality/value'] } }, format: {} },
    { id: 'jur-emerald-jec', jenis: 'jurnal', nama: 'Journal of Enterprising Communities', penerbit: 'Emerald', induk: 'pen-emerald', sumber: 'contoh', bawaan: true, catatan: 'Belum diverifikasi dengan guideline.', aturan: {}, format: {} },
    { id: 'jur-emerald-jsbed', jenis: 'jurnal', nama: 'Journal of Small Business and Enterprise Development', penerbit: 'Emerald', induk: 'pen-emerald', sumber: 'contoh', bawaan: true, catatan: 'Belum diverifikasi dengan guideline.', aturan: {}, format: {} },
    { id: 'jur-emerald-ijoem', jenis: 'jurnal', nama: 'International Journal of Emerging Markets', penerbit: 'Emerald', induk: 'pen-emerald', sumber: 'contoh', bawaan: true, catatan: 'Belum diverifikasi dengan guideline.', aturan: {}, format: {} },
    { id: 'jur-emerald-jeee', jenis: 'jurnal', nama: 'Journal of Entrepreneurship in Emerging Economies', penerbit: 'Emerald', induk: 'pen-emerald', sumber: 'contoh', bawaan: true, catatan: 'Belum diverifikasi dengan guideline.', aturan: {}, format: {} },
    { id: 'jur-emerald-ijbm', jenis: 'jurnal', nama: 'International Journal of Bank Marketing', penerbit: 'Emerald', induk: 'pen-emerald', sumber: 'contoh', bawaan: true, catatan: 'Belum diverifikasi dengan guideline.', aturan: {}, format: {} },
    {
      id: 'jur-wiley-pad', jenis: 'jurnal', nama: 'Public Administration and Development', penerbit: 'Wiley', induk: null, sumber: 'contoh', bawaan: true,
      catatan: 'Profil minimal. Lengkapi dari author guideline.',
      aturan: { bahasa: 'en', abstrak: { jenis: 'biasa', batasKata: 250 }, kataKunci: { min: 4, max: 6 }, batasKata: { min: 6000, max: 8000 },
        referensi: { gaya: 'APA7', min: 26, max: 60 }, deklarasi: decl('Acknowledgements', 'Conflict of Interest Statement', 'Data Availability Statement'), penomoranBagian: true },
      format: { kertas: 'A4', margin: [2.54, 2.54, 2.54, 2.54], font: 'Times New Roman', ukuran: 12, spasi: 2 }
    },
    {
      id: 'jur-pkm-contoh', jenis: 'jurnal-pkm', nama: 'Jurnal Pengabdian (contoh: Informal Performance Appraisal)', penerbit: 'Jurnal pengabdian', induk: null, sumber: 'contoh', bawaan: true,
      catatan: 'Ditarik dari naskah artikel PKM. Ganti nama sesuai jurnal yang dituju.',
      aturan: { bahasa: 'en', abstrak: { jenis: 'biasa', batasKata: 250 }, kataKunci: { min: 3, max: 5 }, batasKata: { min: 3500, max: 4500 },
        referensi: { gaya: 'APA7', min: 15, max: 30 }, deklarasi: decl('Acknowledgment'), penomoranBagian: false, hurufBesarJudulBagian: true,
        bagianTetap: ['Introduction', 'Method', 'Result', 'Conclusion'] },
      format: { kertas: 'Letter', margin: [2.54, 2.54, 2.54, 2.54], font: 'Times New Roman', ukuran: 12, spasi: 1.5 }
    },

    // ---------------- BUKU ----------------
    {
      id: 'buku-stardigital', jenis: 'buku', nama: 'Buku referensi/ajar (StarDigital Publishing)', penerbit: 'PT. Star Digital Publishing', induk: null, sumber: 'contoh', bawaan: true,
      catatan: 'Ditarik dari buku Sistem Informasi Manajemen untuk Transformasi Digital (2026): 9 bab, ~26.000 kata, 15,5 x 23 cm.',
      aturan: { bahasa: 'id', jumlahBab: 9, kataPerBab: 2800, refPerBab: 12, subbabPerBab: 3, labelSubbab: 'huruf',
        bagianDepan: ['Kata Pengantar', 'Daftar Isi'], bagianBelakang: ['Daftar Pustaka', 'Profil Penulis'],
        labelGambar: 'Gambar {bab}.{n}.', labelTabel: 'Tabel {bab}.{n}.', barisSumber: true, referensi: { gaya: 'APA7' } },
      format: { kertas: 'B5 buku (15,5 x 23)', margin: [2.2, 2, 2, 2], font: 'Cambria', ukuran: 11, spasi: 1.15, footerJudul: true }
    },

    // ---------------- PROPOSAL HIBAH ----------------
    {
      id: 'bima-dasar', jenis: 'laporan', nama: 'Proposal BIMA: Penelitian Dasar (Dosen Pemula, Fundamental)', penerbit: 'Kemdiktisaintek', induk: null, sumber: 'panduan', bawaan: true, rev: 1,
      catatan: 'Mengikuti isian substansi panduan 2026. Cocokkan dengan panduan tahun usulan sebelum dikirim.',
      aturan: { bahasa: 'id', formulir: true, judulMaks: 20, bagianDepan: [],
        bab: [
          { judul: 'RINGKASAN', sub: ['Ringkasan Penelitian'], kata: [300], batas: 300, tanpaRef: true },
          { judul: 'KATA KUNCI', sub: ['Kata Kunci (maksimal 5, dipisah titik koma)'], kata: [12], batasItem: 5, tanpaRef: true },
          { judul: 'PENDAHULUAN', sub: ['Latar Belakang dan Rumusan Permasalahan', 'Pendekatan Pemecahan Masalah', 'State of the Art dan Kebaruan', 'Peta Jalan Penelitian 5 Tahun'], kata: [380, 180, 290, 150], batas: 1000 },
          { judul: 'METODE', sub: ['Rancangan, Data, dan Tahapan Penelitian (dengan diagram alir)', 'Teknik Analisis dan Indikator Capaian', 'Luaran dan Pembagian Tugas Tim'], kata: [450, 330, 220], batas: 1000 },
          { judul: 'JADWAL PENELITIAN', sub: ['Jadwal Penelitian'], kata: [120], tanpaRef: true }
        ],
        bagianBelakang: ['Daftar Pustaka'], penomoran: 'huruf', labelGambar: 'Gambar {n}.', labelTabel: 'Tabel {n}.', tahapProposal: [1, 2, 3, 4, 5], referensi: { gaya: 'Vancouver' },
        syarat: ['Target TKT 1 sampai 3 untuk penelitian dasar', 'Luaran wajib: artikel sesuai skema (Dosen Pemula: SINTA 1 sampai 4 atau internasional bereputasi; Fundamental: internasional bereputasi tiap tahun)', 'Anggaran mengikuti Standar Biaya Masukan, tanpa honorarium tim, dan biaya publikasi tidak melebihi batas skema', 'Peta jalan minimal 5 tahun menunjukkan posisi penelitian ini'] },
      format: { kertas: 'A4', margin: [2.54, 2.54, 2.54, 2.54], font: 'Times New Roman', ukuran: 12, spasi: 1.15 }
    },

    // ---------------- LAPORAN RISET ----------------
    {
      id: 'lap-brida-lppm', jenis: 'laporan', nama: 'Laporan akhir riset (BRIDA Kaltim & LP2M Unmul)', penerbit: 'BRIDA Prov. Kaltim', induk: null, sumber: 'templat', bawaan: true,
      catatan: 'Ditarik dari Laporan Akhir Riset BIMP-EAGA 2026.',
      aturan: { bahasa: 'id', bagianDepan: ['Halaman Judul', 'Halaman Pengesahan', 'Kata Pengantar', 'Ringkasan Eksekutif', 'Daftar Isi', 'Daftar Tabel', 'Daftar Gambar', 'Daftar Lampiran'],
        bab: [
          { judul: 'PENDAHULUAN', sub: ['Latar Belakang', 'Rumusan Masalah', 'Tujuan Riset', 'Manfaat Riset', 'Ruang Lingkup dan Batasan', 'Sistematika Laporan'] },
          { judul: 'TINJAUAN PUSTAKA', sub: ['Landasan Teori', 'Penelitian Terdahulu', 'Kerangka Konseptual dan Posisi Penelitian'] },
          { judul: 'METODOLOGI PENELITIAN', sub: ['Jenis dan Pendekatan Penelitian', 'Lokus dan Unit Analisis', 'Data dan Sumber Data', 'Teknik Analisis', 'Tahapan Pelaksanaan Penelitian', 'Luaran Penelitian'] },
          { judul: 'HASIL DAN PEMBAHASAN', sub: ['Cakupan Data Riset', 'Hasil Analisis', 'Pembahasan'] },
          { judul: 'KESIMPULAN DAN REKOMENDASI', sub: ['Kesimpulan', 'Rekomendasi', 'Agenda Penelitian Lanjutan'] }
        ],
        bagianBelakang: ['Daftar Pustaka', 'Lampiran'], penomoran: 'angka', labelGambar: 'Gambar {bab}.{n}', labelTabel: 'Tabel {bab}.{n}',
        tahapProposal: [1, 2, 3], referensi: { gaya: 'APA7' } },
      format: { kertas: 'A4', margin: [4, 3, 4, 3], font: 'Times New Roman', ukuran: 12, spasi: 1.5 },
      cover: { gaya: 'foto-penuh', warna: '#1f4e79', teksJudul: 'LAPORAN AKHIR', pemberi: 'BADAN PENELITIAN DAN PENGEMBANGAN DAERAH PROVINSI KALIMANTAN TIMUR', pelaksana: 'LEMBAGA PENELITIAN DAN PENGABDIAN KEPADA MASYARAKAT UNIVERSITAS MULAWARMAN' }
    },
    {
      id: 'lap-unmul', jenis: 'laporan', nama: 'Laporan akhir penelitian (format Unmul/hibah Pemprov)', penerbit: 'Universitas Mulawarman', induk: null, sumber: 'templat', bawaan: true,
      catatan: 'Ditarik dari laporan Financial Stress (hibah Pemprov Kaltim 2026).',
      aturan: { bahasa: 'id', bagianDepan: ['Halaman Judul', 'Halaman Pengesahan', 'Kata Pengantar', 'Abstraksi', 'Abstract', 'Daftar Isi'],
        bab: [
          { judul: 'PENDAHULUAN', sub: ['Latar Belakang', 'Rumusan Masalah', 'Tujuan Penelitian', 'Manfaat Penelitian', 'Ruang Lingkup dan Batasan Penelitian', 'Orisinalitas Penelitian'] },
          { judul: 'TINJAUAN PUSTAKA', sub: ['Landasan Teori', 'Tinjauan Literatur Empiris', 'Kerangka Konseptual dan Pengembangan Hipotesis'] },
          { judul: 'METODOLOGI PENELITIAN', sub: ['Paradigma dan Pendekatan Penelitian', 'Desain Penelitian', 'Populasi, Sampel, dan Teknik Pengambilan Sampel', 'Definisi Operasional dan Pengukuran Variabel', 'Instrumen Penelitian dan Prosedur Pengumpulan Data', 'Teknik Analisis Data'] },
          { judul: 'HASIL ANALISIS', sub: ['Deskripsi Profil Responden', 'Evaluasi Model Pengukuran', 'Evaluasi Model Struktural', 'Pengujian Hipotesis'] },
          { judul: 'PEMBAHASAN', sub: ['Pembahasan Hasil', 'Implikasi Teoretis', 'Implikasi Praktis'] },
          { judul: 'KESIMPULAN DAN REKOMENDASI', sub: ['Kesimpulan', 'Rekomendasi', 'Keterbatasan dan Penelitian Lanjutan'] }
        ],
        bagianBelakang: ['Daftar Pustaka', 'Lampiran'], penomoran: 'angka', labelGambar: 'Gambar {bab}.{n}', labelTabel: 'Tabel {bab}.{n}',
        tahapProposal: [1, 2, 3], referensi: { gaya: 'APA7' } },
      format: { kertas: 'A4', margin: [4, 3, 3, 3], font: 'Times New Roman', ukuran: 12, spasi: 1.5 },
      cover: { gaya: 'logo-tengah', warna: '#ffffff', teksJudul: 'LAPORAN AKHIR', pemberi: 'HIBAH PEMERINTAH PROVINSI KALIMANTAN TIMUR', pelaksana: 'FAKULTAS EKONOMI DAN BISNIS UNIVERSITAS MULAWARMAN' }
    },

    // ---------------- LAPORAN PKM ----------------
    {
      id: 'pkm-unmul', jenis: 'pkm', nama: 'Laporan akhir PKM (format Unmul)', penerbit: 'Universitas Mulawarman', induk: null, sumber: 'templat', bawaan: true,
      catatan: 'Ditarik dari Laporan Akhir PKM Competency Mapping & HR-Finance Integration (2026).',
      aturan: { bahasa: 'id', bagianDepan: ['Halaman Judul', 'Halaman Pengesahan', 'Kata Pengantar', 'Abstraksi', 'Abstract', 'Daftar Isi'],
        bab: [
          { judul: 'PENDAHULUAN', sub: ['Latar Belakang', 'Identifikasi Masalah', 'Tujuan Kegiatan', 'Manfaat Kegiatan', 'Ruang Lingkup Kegiatan', 'Sistematika Laporan'] },
          { judul: 'TINJAUAN PUSTAKA', sub: ['Landasan Teori', 'Kajian Empiris: Studi Pengabdian dan Penelitian Serupa', 'Profil dan Kondisi Mitra'] },
          { judul: 'METODE PELAKSANAAN', sub: ['Lokasi dan Waktu Kegiatan', 'Mitra Sasaran dan Karakteristiknya', 'Metode Pendekatan', 'Tahapan Pelaksanaan', 'Jadwal Pelaksanaan'] },
          { judul: 'HASIL DAN PEMBAHASAN', sub: ['Gambaran Umum Pelaksanaan Kegiatan', 'Hasil Kegiatan', 'Hasil Evaluasi Pre-Test dan Post-Test', 'Pembahasan', 'Capaian terhadap Tujuan Kegiatan', 'Faktor Pendukung dan Kendala Pelaksanaan'] },
          { judul: 'PENUTUP', sub: ['Kesimpulan', 'Saran'] }
        ],
        bagianBelakang: ['Daftar Pustaka', 'Lampiran'], penomoran: 'angka', labelGambar: 'Gambar {bab}.{n}', labelTabel: 'Tabel {bab}.{n}',
        tahapProposal: [1, 2, 3], referensi: { gaya: 'APA7' } },
      format: { kertas: 'A4', margin: [4, 3, 3, 3], font: 'Times New Roman', ukuran: 12, spasi: 1.5 },
      cover: { gaya: 'logo-tengah', warna: '#ffffff', teksJudul: 'LAPORAN AKHIR\nPENGABDIAN KEPADA MASYARAKAT', pemberi: '', pelaksana: 'FAKULTAS EKONOMI DAN BISNIS UNIVERSITAS MULAWARMAN' }
    },

    // ---------------- POLICY BRIEF & RINGKASAN ----------------
    {
      id: 'pb-standar', jenis: 'policybrief', nama: 'Policy brief (F4, cover desain)', penerbit: '', induk: null, sumber: 'templat', bawaan: true,
      catatan: 'Ditarik dari Policy Brief BIMP-EAGA (versi Pemprov Kaltim dan versi BIMP-EAGA Council).',
      aturan: { bahasa: 'id', bagian: ['Ringkasan Eksekutif', 'Latar Masalah', 'Temuan Utama', 'Arah Kebijakan', 'Alternatif Kebijakan', 'Rekomendasi', 'Tahapan Pelaksanaan', 'Apa Artinya bagi {audiens}', 'Batas Klaim', 'Rujukan'],
        wajib: ['Batas Klaim'], kartuAngka: 3, batasKata: { min: 900, max: 1400 } },
      format: { kertas: 'F4', margin: [2, 2, 2, 2], font: 'Lato', ukuran: 10, spasi: 1.15 },
      cover: { gaya: 'pb', warna: '#2f5d86', aksen: '#f0b866' }
    },
    {
      id: 're-standar', jenis: 'ringkasan', nama: 'Ringkasan eksekutif (A4)', penerbit: '', induk: null, sumber: 'templat', bawaan: true,
      catatan: 'Ditarik dari Ringkasan Eksekutif Riset BIMP-EAGA 2026.',
      aturan: { bahasa: 'id', bagian: ['Pengantar', 'Temuan Utama', 'Rekomendasi'], batasKata: { min: 700, max: 1200 } },
      format: { kertas: 'A4', margin: [2.5, 2.5, 2.5, 2.5], font: 'Lato', ukuran: 11, spasi: 1.5 },
      cover: { gaya: 'pb', warna: '#2f5d86', aksen: '#f0b866' }
    },

    // ---------------- REVIEW ----------------
    {
      id: 'rev-f1000', rev: 4, jenis: 'review', nama: 'F1000Research (reviewer)', penerbit: 'F1000', induk: null, sumber: 'guideline', bawaan: true,
      catatan: 'Formulir Peer Review F1000Research: kuesioner 6 pertanyaan + satu kolom laporan lengkap + rekomendasi. Pedoman sikap reviewer (handbook Bapak) dimasukkan sebagai pedoman internal: dikirim ke Claude, tidak dicetak.',
      aturan: { kebijakanAI: 'periksa', bahasaLaporan: 'en', rekomendasi: ['Approved', 'Approved with Reservations', 'Not Approved'],
        pertanyaan: [
          { teks: 'Is the work clearly and accurately presented and does it cite the current literature?', opsi: ['Yes', 'No', 'Partly'] },
          { teks: 'Is the study design appropriate and is the work technically sound?', opsi: ['Yes', 'No', 'Partly'] },
          { teks: 'Are sufficient details of methods and analysis provided to allow replication by others?', opsi: ['Yes', 'No', 'Partly'] },
          { teks: 'If applicable, is the statistical analysis and its interpretation appropriate?', opsi: ['Yes', 'No', 'Partly', 'Not applicable', 'I cannot comment. A qualified statistician is required.'] },
          { teks: 'Are all the source data underlying the results available to ensure full reproducibility?', opsi: ['Yes', 'No', 'Partly', 'No source data required'] },
          { teks: 'Are the conclusions drawn adequately supported by the results?', opsi: ['Yes', 'No', 'Partly'] }
        ],
        instruksiLaporan: 'Please provide a full report, including a summary of the article and expanding on your answers to the questions above. In particular, if you answered "no" or "partly" to any of the questions, please give constructive and specific details as to how the authors can address any criticisms. Please indicate clearly which points must be addressed to make the article scientifically sound.',
        kriteria: [], pedoman: [],
        // Halaman formulir situs (urut). sumber: 'otomatis:<data>' | 'claude' | 'bapak'. ingat: nilai terakhir dipakai lagi di review berikutnya.
        halaman: [
          { judul: 'Your Report', kolom: [
            { id: 'kuesioner', label: 'Questionnaire', jenis: 'kuesioner', sumber: 'otomatis:kuesioner' },
            { id: 'laporan', label: 'Full report', jenis: 'teks', sumber: 'otomatis:laporan', wajib: true },
            { id: 'sitasi', label: 'Add Citation (PMID or DOI)', jenis: 'teks', sumber: 'otomatis:sitasi' }] },
          { judul: 'Article Approval Status', kolom: [
            { id: 'status', label: 'Please select one status', jenis: 'pilihan', sumber: 'otomatis:rekomendasi', wajib: true, opsi: [
              { nilai: 'Approved', ket: 'No or only minor changes are required. The experimental design, including controls and methods, is adequate; results are presented accurately and the conclusions are justified and supported by the data.' },
              { nilai: 'Approved with Reservations', ket: 'The article does not have full academic merit in its current version, but the criticisms could be addressed with small, or specific, sometimes more significant revisions.' },
              { nilai: 'Not Approved', ket: 'By selecting this status you are confirming that the article requires further mandatory revisions before it can be considered to be fully scientifically valid.' }] },
            { id: 'area', label: 'Your area(s) of research', jenis: 'teks', sumber: 'bapak', wajib: true, ingat: true, petunjuk: 'Please state your area(s) of expertise (e.g. immunogenetics, endocrine disorders, single-cell technologies), particularly if you feel that you are able to assess only certain aspects of this article.' },
            { id: 'signif', label: 'Do you consider all or some aspects of this article of major significance?', jenis: 'pilihan', sumber: 'saran', wajib: true, petunjuk: 'Your Opinion on the Potential Importance of the Presented Work. Your selection will not affect the publication of this article, as it is already published.', opsi: [{ nilai: 'No' }, { nilai: 'Yes' }] },
            { id: 'klasifikasi', label: 'Classification(s) of major significance', jenis: 'centang-ganda', sumber: 'saran', wajib: true, syarat: { kolom: 'signif', nilai: 'Yes' }, opsi: [
              { nilai: 'Major discovery', ket: 'An important step forward in the understanding of a problem or the development of a solution' },
              { nilai: 'Good for Teaching', ket: 'An outstanding example of research or method in practice, or an accessible overview of the topic' },
              { nilai: 'Implications for Policy/Practice', ket: 'Includes, for example, significant recommendations for new guidelines, or specific changes to existing policy or practice' },
              { nilai: 'Robust Data/Resource', ket: 'The study has generated high quality data, software or other resources that are openly available and that should be particularly valuable for future research.' },
              { nilai: 'Innovative Method', ket: 'Introduces an important new practical/theoretical method or technique, or an especially valuable novel use of an existing method or technique.' }] },
            { id: 'alasanSignif', label: 'Please explain your reasoning', jenis: 'teks', sumber: 'saran', wajib: true, syarat: { kolom: 'signif', nilai: 'Yes' }, petunjuk: 'In a few sentences, explain why you feel this article is of major significance' }] }
        ] },
      format: {}
    },
    {
      id: 'rev-tf-ae', rev: 1, jenis: 'review', nama: 'Applied Economics (reviewer)', penerbit: 'Taylor & Francis', induk: null, sumber: 'guideline', bawaan: true,
      catatan: 'Formulir reviewer Taylor & Francis (Core Requirements, rekomendasi, komentar editor dan penulis). Kebijakan AI T&F: reviewer tidak boleh mengunggah berkas, gambar, atau informasi naskah yang belum terbit ke alat AI generatif.',
      aturan: { kebijakanAI: 'tidak', catatanAI: 'Kebijakan AI Taylor & Francis: editors and peer reviewers must not upload files, images, or information from unpublished manuscripts into Generative AI tools.', bahasaLaporan: 'en', formatLaporan: 'editor-penulis',
        rekomendasi: ['Accept', 'Minor Revision', 'Major Revision', 'Reject'],
        pertanyaan: [
          { teks: 'Does the article fall within the aims and scope of the journal?', opsi: ['Yes', 'No'] },
          { teks: 'Are the Title, Abstract and Introduction clear?', opsi: ['Yes', 'No'] },
          { teks: 'Is the objective / hypothesis clearly stated?', opsi: ['Yes', 'No'] },
          { teks: 'Is the methodology sufficiently detailed and reproducible?', opsi: ['Yes', 'No', 'Not Applicable'] },
          { teks: 'Is the statistical methodology appropriate?', opsi: ['Yes', 'No', 'Not Applicable', 'I am not qualified to answer'] },
          { teks: 'Do any figures and tables presented in the article accurately represent the findings of the article?', opsi: ['Yes', 'No'] },
          { teks: 'Have the authors made available any data, novel code and/or software that contributed to this research?', opsi: ['Yes', 'No', 'Not applicable', 'I am not qualified to advise'] },
          { teks: 'Are the results and analysis sound?', opsi: ['Yes', 'No'] },
          { teks: 'Is the interpretation and discussion sound?', opsi: ['Yes', 'No'] },
          { teks: 'Are the conclusions of the article supported by the results?', opsi: ['Yes', 'No'] },
          { teks: 'Are references relevant and appropriate throughout, with all key references included?', opsi: ['Yes', 'No'] }
        ],
        pedoman: ['Begin the author comments with a brief summary of the work and its main findings, followed by an overall opinion.', 'Direct criticism at the work, never at the author; comments must be suitable to send to the author.', 'Comment on whether the methods are appropriate and whether the work meets the standards of the field.', 'Note any aspects you cannot assess, whether due to lack of clarity or because they are outside your expertise.', 'Suggest improvements to clarity, conciseness and presentation; say whether the length is justified and where to shorten.', 'Do not edit spelling or grammar; note only points where the technical meaning is unclear.', 'Word each comment so the author knows what action to take; avoid vague, rhetorical or irrelevant negative statements.', 'Give unbiased consideration regardless of race, religion, nationality, gender, seniority or affiliation of the authors.', 'Avoid statements that could be read as questioning any person\'s reputation.', 'Any references cited in the report must be accurate and verifiable.', 'Put competing interests, integrity or ethical concerns, and the reasoning behind the recommendation in the confidential comments to the editor.'],
        cekNaskah: { batasKata: 8000, abstrak: 200, kataKunci: [3, 6], deklarasi: ['Data availability', 'Competing interests', 'Funding'] },
        halaman: [
          { judul: 'Review form', kolom: [
            { id: 'wos', label: 'Do you want to get recognition for this review on Web of Science?', jenis: 'pilihan', sumber: 'bapak', ingat: true, opsi: [{ nilai: 'Yes' }, { nilai: 'No' }] },
            { id: 'kuesioner', label: 'Core Requirements', jenis: 'kuesioner', sumber: 'otomatis:kuesioner' },
            { id: 'tanpaNama', label: 'Do not include my name', jenis: 'centang', sumber: 'bapak', ingat: true, petunjuk: 'Do not include my name in the published list of reviewers' },
            { id: 'coi', label: 'Do you have any conflict of interest to declare?', jenis: 'pilihan', sumber: 'bapak', wajib: true, opsi: [{ nilai: 'Yes' }, { nilai: 'No' }] },
            { id: 'coiTeks', label: 'Please state below any direct or indirect factors that might influence or appear to influence your work on this report.', jenis: 'teks', sumber: 'bapak', syarat: { kolom: 'coi', nilai: 'Yes' } },
            { id: 'rekom', label: 'Recommendation', jenis: 'pilihan', sumber: 'otomatis:rekomendasi', wajib: true, opsi: [{ nilai: 'Accept' }, { nilai: 'Minor Revision' }, { nilai: 'Major Revision' }, { nilai: 'Reject' }] },
            { id: 'editor', label: 'Confidential Comments to the Editors', jenis: 'teks', sumber: 'otomatis:editor' },
            { id: 'penulis', label: 'Comments to the Author', jenis: 'teks', sumber: 'otomatis:penulis', wajib: true },
            { id: 'revisi', label: 'Would you be willing to review a revision of this manuscript?', jenis: 'pilihan', sumber: 'bapak', ingat: true, opsi: [{ nilai: 'Yes' }, { nilai: 'No' }] }] }
        ] },
      format: {}
    },
    {
      id: 'rev-tf-cogent', rev: 1, jenis: 'review', nama: 'Cogent (reviewer)', penerbit: 'Taylor & Francis', induk: 'rev-tf-ae', sumber: 'guideline', bawaan: true,
      catatan: 'Formulir Cogent sama dengan Applied Economics (Taylor & Francis). Cek kepatuhan naskah mengikuti instruksi penulis jurnal Cogent yang dituju.',
      aturan: { cekNaskah: { batasKata: null, abstrak: null, kataKunci: null, deklarasi: ['Data availability', 'Competing interests', 'Funding'] } }, format: {}
    },
    {
      id: 'rev-sinta', rev: 1, jenis: 'review', nama: 'Jurnal nasional SINTA (umum, Bahasa Indonesia)', penerbit: 'SINTA', induk: null, sumber: 'contoh', bawaan: true,
      catatan: 'Struktur umum formulir OJS jurnal nasional. Sesuaikan pilihan rekomendasi dan pertanyaan dengan formulir jurnal.',
      aturan: { kebijakanAI: 'periksa', bahasaLaporan: 'id', formatLaporan: 'editor-penulis', rekomendasi: ['Diterima', 'Revisi minor', 'Revisi mayor', 'Ditolak'],
        kriteria: [], pedoman: ['Awali komentar untuk penulis dengan ringkasan singkat naskah dan penilaian umum.', 'Arahkan kritik pada naskah, bukan pada penulis, dan sertakan saran perbaikan yang dapat ditindaklanjuti.', 'Pisahkan perbaikan wajib (mayor) dari saran tambahan (minor).'] },
      format: {}
    },
    {
      id: 'rev-umum', jenis: 'review', nama: 'Reviewer jurnal Scopus (umum)', penerbit: '', induk: null, sumber: 'contoh', bawaan: true,
      catatan: 'Rubrik umum. Ganti dengan reviewer guideline jurnal saat tersedia.',
      aturan: { kebijakanAI: 'periksa', rekomendasi: ['Accept', 'Minor revision', 'Major revision', 'Reject'],
        kriteria: ['Originality and contribution', 'Relationship to the literature', 'Research design and methodology', 'Results and their interpretation',
          'Implications for research, practice and policy', 'Quality of communication', 'References and citation accuracy', 'Ethics and data availability'] },
      format: {}
    }
  ];

  // ------------------------------------------------------------------
  // SKEMA HIBAH (RAB) BAWAAN: aturan persentase diisi Bapak per tahun
  // ------------------------------------------------------------------
  D.SKEMA = [
    { id: 'skema-umum', nama: 'Umum (tanpa batas persentase)', kategori: [
      { nama: 'Honorarium', maks: null }, { nama: 'Bahan habis pakai', maks: null }, { nama: 'Perjalanan', maks: null },
      { nama: 'Pengumpulan data', maks: null }, { nama: 'Analisis data', maks: null }, { nama: 'Pelaporan dan luaran', maks: null }, { nama: 'Lain-lain', maks: null }] },
    { id: 'skema-bima', nama: 'BIMA (isi batas sesuai panduan tahun berjalan)', kategori: [
      { nama: 'Bahan', maks: null }, { nama: 'Pengumpulan data', maks: null },
      { nama: 'Sewa peralatan', maks: null }, { nama: 'Analisis data', maks: null }, { nama: 'Pelaporan dan luaran wajib', maks: null }, { nama: 'Luaran tambahan', maks: null }] }
  ];

  // Profil pajak: tarif sengaja diisi sebagai bawaan yang WAJIB Bapak periksa
  D.PAJAK = [
    { kode: 'PPh21', nama: 'PPh 21 honorarium', tarif: 5, dasar: 'bruto', catatan: 'Sesuaikan dengan status penerima (PNS golongan, non-PNS, ber-NPWP).' },
    { kode: 'PPh22', nama: 'PPh 22 pembelian barang', tarif: 1.5, dasar: 'dpp', catatan: 'Periksa ketentuan berlaku.' },
    { kode: 'PPh23', nama: 'PPh 23 jasa', tarif: 2, dasar: 'dpp', catatan: 'Periksa ketentuan berlaku.' },
    { kode: 'PPN', nama: 'PPN', tarif: 11, dasar: 'dpp', catatan: 'Tarif efektif; periksa ketentuan berlaku.' },
    { kode: '-', nama: 'Tidak dipotong', tarif: 0, dasar: 'bruto', catatan: '' }
  ];

  // Perangkat lunak praktikum (versi menentukan jalur menu di prompt)
  D.PERANGKAT = { spss: 'SPSS 27', eviews: 'EViews 13', smartpls: 'SmartPLS 4', stata: 'Stata MP 17' };
  // Kerangka subbab buku ajar / modul praktikum. ref = butuh referensi & sitasi
  D.SUB_AJAR = [
    { jenis: 'tujuan', judul: 'Tujuan Pembelajaran', porsi: 0.05, ref: false },
    { jenis: 'konsep', judul: 'Konsep dan Rumus', porsi: 0.25, ref: true },
    { jenis: 'kasus', judul: 'Contoh Kasus dan Dataset', porsi: 0.12, ref: false },
    { jenis: 'langkah', judul: 'Langkah Analisis di Perangkat Lunak', porsi: 0.2, ref: false },
    { jenis: 'interpretasi', judul: 'Interpretasi Output', porsi: 0.2, ref: true },
    { jenis: 'latihan', judul: 'Latihan Soal', porsi: 0.12, ref: false },
    { jenis: 'rangkuman', judul: 'Rangkuman', porsi: 0.06, ref: false }
  ];
  // Kode rencana referensi per bagian artikel
  D.KODE_ARTIKEL = { intro: 'I', litrev: 'L', metode: 'M', hasil: 'R', robust: 'R', sintesis: 'S', diskusi: 'D', simpulan: 'C', abstrak: null, katakunci: null, deklarasi: null };

  D.JENIS_PROYEK = {
    artikel: { nama: 'Artikel Scopus', ikon: 'A' },
    konferensi: { nama: 'Artikel Konferensi', ikon: 'C' }, // disimpan sebagai artikel dengan kartu.forum = 'konferensi'
    'artikel-pkm': { nama: 'Artikel PKM', ikon: 'P' },
    buku: { nama: 'Buku Akademik', ikon: 'B' },
    riset: { nama: 'Laporan Riset', ikon: 'R' },
    pkm: { nama: 'Laporan PKM', ikon: 'K' },
    review: { nama: 'Review Artikel', ikon: 'V' }
  };

  D.TAHAP_RISET = [
    { id: 'proposal', nama: 'Proposal' }, { id: 'pendahuluan', nama: 'Laporan pendahuluan' },
    { id: 'kemajuan', nama: 'Laporan kemajuan' }, { id: 'akhir', nama: 'Laporan akhir' }
  ];

  D.DEKLARASI_AI = { judul: 'Declaration of generative AI and AI-assisted technologies in the manuscript preparation process',
    teks: 'During the preparation of this work the author(s) used Claude (Anthropic) in order to assist with drafting, language, and consistency checks. After using this tool, the author(s) reviewed and edited the content as needed and take(s) full responsibility for the content of the published article.' };

  root.MAS_DATA = D;
})(typeof window !== 'undefined' ? window : globalThis);
