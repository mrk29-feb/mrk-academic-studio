/* ==========================================================================
   MRK ACADEMIC STUDIO: DATA BAWAAN
   Bidang, metode (kerangka bagian + ambang uji), templat bawaan, aturan lint.
   Semua data di sini bisa ditimpa/ditambah dari menu Bank di dashboard.
   ========================================================================== */
(function (root) {
  'use strict';
  const D = {};
  D.VERSI = '1.0.0';

  // ------------------------------------------------------------------
  // BIDANG (tag; bisa ditambah di Bank > Aturan)
  // ------------------------------------------------------------------
  D.BIDANG = [
    'Manajemen Keuangan', 'Keuangan Internasional', 'Pasar Modal & Investasi', 'Perbankan & Fintech',
    'Keuangan Syariah', 'Manajemen Pemasaran', 'Manajemen SDM', 'Manajemen Operasional',
    'Manajemen Strategik', 'Bisnis Internasional', 'Kewirausahaan & UMKM', 'Teori Pengambilan Keputusan',
    'Sistem Informasi Manajemen', 'Ekonomi Regional & Kebijakan Publik', 'Ekonomi Manajerial',
    'Perpajakan', 'ESG & Keberlanjutan', 'Pengabdian Masyarakat'
  ];

  // ------------------------------------------------------------------
  // METODE: kerangka bagian artikel & ambang uji
  // porsi = bagian dari total kata badan naskah; scite = kode pertanyaan Scite yang relevan
  // ------------------------------------------------------------------
  const B = (kunci, judul, porsi, scite, angka) => ({ kunci, judul, porsi, scite: scite || [], angka: !!angka });
  D.METODE = {
    'event-study': {
      nama: 'Event study (CAR, regresi cross-section)', jenis: 'kuantitatif',
      bagian: [B('intro', 'Introduction', 0.17, ['I']), B('litrev', 'Literature Review and Hypotheses', 0.17, ['I', 'L']),
        B('metode', 'Data and Methodology', 0.14, ['M']), B('hasil', 'Results and Discussion', 0.32, ['I', 'L', 'D'], true),
        B('robust', 'Robustness Checks', 0.07, ['M'], true), B('simpulan', 'Conclusion', 0.13, ['I'])],
      ambang: ['p', 'car']
    },
    'pls-sem': {
      nama: 'PLS-SEM (SmartPLS)', jenis: 'kuantitatif',
      bagian: [B('intro', 'Introduction', 0.16, ['I']), B('litrev', 'Literature Review and Hypotheses Development', 0.2, ['I', 'L']),
        B('metode', 'Research Method', 0.13, ['M']), B('hasil', 'Results', 0.2, ['M'], true),
        B('diskusi', 'Discussion', 0.18, ['I', 'L', 'D'], true), B('simpulan', 'Conclusion and Implications', 0.13, ['I'])],
      ambang: ['loading', 'ave', 'cr', 'alpha', 'htmt', 'vif', 'srmr', 'r2', 'f2', 'q2', 'p']
    },
    'panel': {
      nama: 'Regresi data panel (FEM/REM, EViews/Stata)', jenis: 'kuantitatif',
      bagian: [B('intro', 'Introduction', 0.16, ['I']), B('litrev', 'Literature Review and Hypotheses', 0.18, ['I', 'L']),
        B('metode', 'Data and Methodology', 0.14, ['M']), B('hasil', 'Results', 0.2, ['M'], true),
        B('robust', 'Robustness Checks', 0.07, ['M'], true), B('diskusi', 'Discussion', 0.13, ['I', 'L', 'D'], true),
        B('simpulan', 'Conclusion', 0.12, ['I'])],
      ambang: ['hausman', 'chow', 'lm', 'vif', 'p', 'r2']
    },
    'gmm': {
      nama: 'Panel dinamis (two-step system GMM)', jenis: 'kuantitatif',
      bagian: [B('intro', 'Introduction', 0.16, ['I']), B('litrev', 'Literature Review and Hypotheses', 0.18, ['I', 'L']),
        B('metode', 'Data and Methodology', 0.15, ['M']), B('hasil', 'Results', 0.2, ['M'], true),
        B('robust', 'Robustness Checks', 0.07, ['M'], true), B('diskusi', 'Discussion', 0.12, ['I', 'L', 'D'], true),
        B('simpulan', 'Conclusion', 0.12, ['I'])],
      ambang: ['ar2', 'hansen', 'p']
    },
    'ahp': {
      nama: 'AHP / multikriteria (+ tematik)', jenis: 'campuran',
      bagian: [B('intro', 'Introduction', 0.16, ['I']), B('litrev', 'Literature Review', 0.18, ['I', 'L']),
        B('metode', 'Methodology', 0.16, ['M']), B('hasil', 'Results', 0.22, ['M'], true),
        B('diskusi', 'Discussion', 0.16, ['I', 'L', 'D'], true), B('simpulan', 'Conclusion', 0.12, ['I'])],
      ambang: ['cr-ahp', 'kendall']
    },
    'kualitatif': {
      nama: 'Kualitatif (tematik, studi kasus)', jenis: 'kualitatif',
      bagian: [B('intro', 'Introduction', 0.16, ['I']), B('litrev', 'Literature Review', 0.18, ['I', 'L']),
        B('metode', 'Method', 0.14, ['M']), B('hasil', 'Findings', 0.26, ['M']),
        B('diskusi', 'Discussion', 0.15, ['I', 'L', 'D']), B('simpulan', 'Conclusion', 0.11, ['I'])],
      ambang: []
    },
    'bibliometrik': {
      nama: 'Bibliometrik / tinjauan sistematis', jenis: 'kuantitatif',
      bagian: [B('intro', 'Introduction', 0.15, ['I']), B('metode', 'Methodology: Data and Search Strategy', 0.15, ['M']),
        B('hasil', 'Results: Performance Analysis and Science Mapping', 0.35, ['M'], true),
        B('diskusi', 'Discussion and Future Research Agenda', 0.23, ['I', 'L']), B('simpulan', 'Conclusion', 0.12, ['I'])],
      ambang: []
    },
    'regresi': {
      nama: 'Regresi umum (OLS, logit, dll.)', jenis: 'kuantitatif',
      bagian: [B('intro', 'Introduction', 0.17, ['I']), B('litrev', 'Literature Review and Hypotheses', 0.18, ['I', 'L']),
        B('metode', 'Data and Methodology', 0.14, ['M']), B('hasil', 'Results', 0.2, ['M'], true),
        B('diskusi', 'Discussion', 0.18, ['I', 'L', 'D'], true), B('simpulan', 'Conclusion', 0.13, ['I'])],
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
      bagian: [B('intro', 'Introduction', 0.17, ['I']), B('litrev', 'Literature Review', 0.18, ['I', 'L']),
        B('metode', 'Methodology', 0.15, ['M']), B('hasil', 'Results', 0.2, ['M'], true),
        B('diskusi', 'Discussion', 0.17, ['I', 'L', 'D'], true), B('simpulan', 'Conclusion', 0.13, ['I'])],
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
      'Di era globalisasi', 'Seiring dengan perkembangan zaman', 'Tidak dapat dipungkiri', 'Perlu dicatat bahwa',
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
  D.TEMPLAT = [
    // ---------------- JURNAL ----------------
    {
      id: 'jur-sage-rda', jenis: 'jurnal', nama: 'Risk and Decision Analysis', penerbit: 'Sage', induk: null, sumber: 'contoh', bawaan: true,
      catatan: 'Ditarik dari artikel terbit Kesuma et al. (2026). Periksa ulang dengan author guideline resmi.',
      aturan: { bahasa: 'en', abstrak: { jenis: 'biasa', batasKata: 200 }, kataKunci: { min: 4, max: 6 }, jel: true,
        batasKata: { min: 6000, max: 7000 }, referensi: { gaya: 'APA7', min: 26, max: 50 },
        deklarasi: decl('Acknowledgements', 'ORCID iDs', "Authors' Contributions", 'Funding', 'Declaration of Conflicting Interests', 'Availability of Data and Materials'),
        penomoranBagian: true },
      format: { kertas: 'A4', margin: [2.54, 2.54, 2.54, 2.54], font: 'Times New Roman', ukuran: 12, spasi: 2 }
    },
    {
      id: 'jur-tf-jpr', jenis: 'jurnal', nama: 'Journal of Property Research', penerbit: 'Taylor & Francis', induk: null, sumber: 'contoh', bawaan: true,
      catatan: 'Ditarik dari artikel terbit Henrika et al. (2026). Periksa ulang dengan author guideline resmi.',
      aturan: { bahasa: 'en', abstrak: { jenis: 'biasa', batasKata: 200 }, kataKunci: { min: 4, max: 6 }, jel: false,
        batasKata: { min: 6000, max: 7000 }, referensi: { gaya: 'APA7', min: 26, max: 60 },
        deklarasi: decl('Disclosure statement', 'Funding', 'Notes on contributors', 'ORCID'), penomoranBagian: true },
      format: { kertas: 'A4', margin: [2.54, 2.54, 2.54, 2.54], font: 'Times New Roman', ukuran: 12, spasi: 2 }
    },
    {
      id: 'pen-emerald', jenis: 'jurnal', nama: 'Emerald (umum)', penerbit: 'Emerald', induk: null, sumber: 'contoh', bawaan: true,
      catatan: 'Profil penerbit. Jurnal Emerald mewarisi aturan ini dan hanya mencatat perbedaannya.',
      aturan: { bahasa: 'en', abstrak: { jenis: 'terstruktur', batasKata: 250,
        komponen: ['Purpose', 'Design/methodology/approach', 'Findings', 'Research limitations/implications', 'Practical implications', 'Originality/value'],
        wajib: ['Purpose', 'Design/methodology/approach', 'Findings', 'Originality/value'] },
        kataKunci: { min: 4, max: 12 }, jenisPaper: true, jel: false, batasKata: { min: 6000, max: 7000 },
        referensi: { gaya: 'Emerald', min: 26, max: 50 }, deklarasi: decl('Funding'), penomoranBagian: true },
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
      id: 'rev-f1000', rev: 3, jenis: 'review', nama: 'F1000Research (reviewer)', penerbit: 'F1000', induk: null, sumber: 'guideline', bawaan: true,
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
            { id: 'area', label: 'Your area(s) of research', jenis: 'teks', sumber: 'bapak', wajib: true, ingat: true, petunjuk: 'Please state your area(s) of expertise (e.g. immunogenetics, endocrine disorders, single-cell technologies), particularly if you feel that you are able to assess only certain aspects of this article.' }] }
        ] },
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
      { nama: 'Honorarium', maks: null }, { nama: 'Bahan', maks: null }, { nama: 'Pengumpulan data', maks: null },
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

  D.JENIS_PROYEK = {
    artikel: { nama: 'Artikel Scopus', ikon: 'A' },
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

  root.MAS_DATA = D;
})(typeof window !== 'undefined' ? window : globalThis);
