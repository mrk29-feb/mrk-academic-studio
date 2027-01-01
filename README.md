# MRK Academic Studio (v2.19.0)

Dashboard penulisan akademik untuk GitHub Pages. Prinsipnya: **Claude menulis, dashboard menjaga.** Claude (melalui Project NEW_Scopus Research, Academic Book System, dan RISET HIBAH PRO) menghasilkan isi; dashboard menyusun prompt yang ringkas, memeriksa setiap jawaban, menjaga angka dan sitasi, lalu membuat berkas .docx, .xlsx, dan .png.

Semua pemeriksaan hanya **peringatan**. Tidak ada tahap yang dikunci; setiap temuan bisa "dicatat dan dilewati".

## Menu

| Menu | Isi |
|---|---|
| Artikel Scopus / Artikel PKM | Kartu proyek, ideasi (lima aspek kebaruan, cegah HARKing), referensi, registri, outline, naskah per bagian, ekspor sesuai profil jurnal |
| Buku Akademik | Pengaturan bab/kata di awal, struktur bab dari Claude, ekspor format StarDigital (15,5 x 23 cm) |
| Laporan Riset / Laporan PKM | Tahap proposal → pendahuluan → kemajuan → akhir, sampul hibrida, pengesahan, ringkasan eksekutif, policy brief multi-audiens, RAB & SPJ |
| Turunan | Laporan → artikel Scopus/PKM, poster & infografis PNG, modul A5, paket HKI (formulir + surat pernyataan) |
| Review Artikel | Rubrik per profil reviewer (F1000, umum), naskah .docx/.pdf, penanda kebijakan AI jurnal, laporan .txt/.docx |
| SCRIBO | Proofreading berbasis aturan (tanpa AI), belajar dari tracked changes editor |
| Bank | Pustaka Referensi (impor Scite, satukan per DOI, perbaiki akhiran a/b), Templat, Profil Tim, Logo, Aturan, Harga/Biaya/Pajak |
| Cadangan | Cadangkan/pulihkan .json (dengan atau tanpa gambar) |

## Berkas

| Berkas | Fungsi |
|---|---|
| `index.html`, `css/studio.css` | Halaman dan tampilan |
| `js/kunci.js`, `alat/ganti-sandi.html` | Gerbang kata sandi (sama dengan Novela Studio) dan alat ganti sandi |
| `js/data/profil.js` | Bidang, metode (kerangka bagian + ambang uji), templat bawaan, aturan lint, skema RAB, profil pajak |
| `js/mesin/*.js` | Mesin tanpa AI: lint, pustaka, registri & cek klaim statistik, prompt, proyek, keuangan, ekspor |
| `js/store.js` | Penyimpanan IndexedDB di browser + cadangan |
| `js/app.js`, `js/app-proyek.js` | Antarmuka |
| `js/app-alur.js`, `js/sambung.js` | Kontrak, Olah Data, Penilaian; sambungan langsung ke Claude (diam di GitHub) |
| `alat/susun-aria.py`, `alat/bangun-artefak.py` | Menyusun instruksi ARIA (tidak ikut repo) dan membangun versi Claude |
| `js/vendor/` | JSZip, docx, SheetJS (lisensi disertakan) |
| `panduan/MODE_DASHBOARD.md` | Teks yang perlu ditambahkan ke instruksi tiap Project Claude |
| `tests/` | Uji otomatis (tidak wajib) |

## Memasang

1. GitHub Pages aktif dari branch `main` (folder root). Alamat: `https://mrk29-feb.github.io/mrk-academic-studio/`.
2. Tambahkan teks di `panduan/MODE_DASHBOARD.md` ke instruksi ketiga Project Claude.
3. Isi Profil Tim dan Logo, lalu cadangkan.

Kata sandi sama dengan Novela Studio. Untuk mengganti: buka `alat/ganti-sandi.html`, lalu ganti baris `GARAM` dan `HASH` di `js/kunci.js`. Gerbang ini hanya menghalangi pengunjung iseng; kode tetap publik. Isi kerja (naskah, tim, pustaka, templat) tersimpan di browser Bapak, bukan di repo.

## Perubahan

- **v2.19.0** Dokumen Panduan: unggah panduan, ketentuan, atau templat (PDF, hasil scan, Word, teks), tentukan kegunaannya untuk lini yang ada atau lini baru, periksa aturan beserta halamannya, lalu pasang. Aturannya mengisi susunan, batas kata, RAB, daftar periksa, tenggat, dan permintaan ke Claude; bisa dilepas lagi tanpa mengubah templat asal.
- **v2.18.0** Uji konsep cukup sekali dan paling banyak sekali diperkuat; hanya kesalahan fatal yang menahan, catatan lain dibawa ke Kontrak dan naskah. Penilaian naskah sekali dengan satu perbaikan; tiga reviewer opsional. Alih bahasa naskah (isi, judul, tabel, gambar) saat tujuan jurnal berganti, dengan pencocokan angka dan sitasi. Templat Ecoducation. Tiga tabel bibliometrik baru: acuan sitasi per arah, rujukan bersama dibanding acak, dan batas kelompok.
- **v2.17.0**: uji konsep, perkuat, Kontrak, dan pemeriksaan data menerima angka yang sudah dihitung dashboard; perkuat tidak boleh mengganti data yang ada atau mengusulkan analisis yang tidak bisa dijalankan; konsep yang diganti dinilai dari awal; tabel uji ketahanan dan sitasi per tahun; tabel artikel inti berbahasa naskah; semua artikel yang disebut uraian klaster masuk referensi; pertanyaan riset di Telaah mengikuti konsep dan Kontrak; mengunggah ulang berkas yang sama tidak menghapus peta; lebar kolom tabel Word mengikuti isinya; semua karya di tabel sitasi ikut masuk daftar pustaka.
- **v2.16.0**: tombol "Jadikan artikel bibliometrik" memakai lagi hasil pencarian SLR tanpa membawa konsep dan drafnya; membaca rujukan Scopus; mengukur jarak dua literatur (porsi per tahun, sitasi langsung dengan uji permutasi, rujukan bersama); menyatukan kata kunci; berkas dan panduan VOSviewer; membaca berkas petanya; dan peta cadangan di dashboard.
- **v2.15.0**: kecukupan data tiap pertanyaan diperiksa sebelum menulis dan memperbaiki (tambah data, sempitkan pertanyaan, atau akui sebagai keterbatasan); skor data di uji konsep dibatasi bukti; tabel analisis kualitatif mengikuti Kontrak; nomor halaman PDF otomatis; kebijakan AI jurnal diingatkan sejak konsep; syarat penilai tidak lagi terhitung ganda.
- **v2.14.0**: data kualitatif: tombol Rapikan struktur kode menggabungkan kode, tema, dan dimensi yang semakna (usulan dilihat dulu, bisa dikembalikan), peringatan dokumen yang terunggah dua kali, dan kesepakatan pengode kedua dihitung di tingkat tema.
- **v2.13.0**: tombol Perbaiki semua di tab Penilaian: catatan penilai dipilah, kode bukti dibaca ulang, analisis tambahan dihitung (uji kepekaan, tabel silang, peta keterujian), bagian yang terdampak ditulis ulang, lalu dinilai lagi, paling banyak dua putaran dan bisa dibatalkan. Penilai menerima daftar pustaka lengkap dan peran editor jurnal, jawaban penulis langsung masuk ke Declarations, dan berkas pelengkap bisa diunduh di Ekspor.
- **v2.12.0**: satu tombol Tulis naskah untuk artikel: bukti dikodekan dan diuji (uji permutasi), referensi dipilih dashboard, semua bagian ditulis dan dirapikan, dan paling banyak tiga pertanyaan untuk penulis. Tampilan baca, tab yang jarang dipakai dilipat, kuota dan daftar temuan tidak lagi menjadi tugas penulis. Sitasi dan daftar pustaka mengikuti gaya jurnal saat ekspor (bernomor atau nama dan tahun), nama penulis Scopus dibetulkan, dan semua artikel tinjauan ikut menjadi bahan sintesis.
- **v2.11.0**: tab Jurnal: kandidat dihitung dari SCImago dan literatur proyek, situs resminya diperiksa (lingkup, metode yang diterima, biaya kirim dan biaya terbit terpisah, lama review, indeks), lalu dikelompokkan dengan aturan tetap. Bank Jurnal untuk proyek berikutnya, termasuk isian biaya manual dan pengalaman dari tab Revisi. Memilih jurnal langsung menyiapkan templat untuk Ubah tujuan. Uji sampel penyaringan menjadi opsional, 50 artikel.
- **v2.10.0**: Telaah lebih ringan: penilaian kedua yang mencari artikel relevan yang terbuang, hanya yang berbeda yang diputuskan sendiri, unggah banyak PDF sekaligus dengan usulan dan kutipan bukti, pencarian versi legal, email ke penulis, perbandingan arah temuan, dan uji sampel untuk penulis tunggal. Ubah tujuan (konferensi dan jurnal, termasuk Sinta) di proyek yang sama. Tab Revisi: komentar reviewer dipecah, diperbaiki per bagian, surat tanggapan disusun dari perubahan nyata, naskah berwarna, dan versi beku. Bank Pelajaran Review. Bagian yang dibuka tidak lagi menutup sendiri.
- **v2.9.0**: lima konsep dari Claude (pertanyaan riset dirumuskan Claude, metode mengikuti pertanyaan), skor ketat enam aspek dengan tombol Perkuat maksimal dua putaran. Metode SLR baru; bibliometrik selalu digabung sintesis isi; tab Telaah (kueri Scopus dan pemeriksanya, uji artikel kunci, impor CSV/RIS/WoS, dua penyaring dengan kappa, PRISMA, matriks). Tab Data Kualitatif untuk sepuluh jenis kualitatif dengan pencocokan kutipan. Mode konferensi: cek konferensi, tiga reviewer, bahan presentasi, versi jurnal. Sampel responden berkelompok (design effect).
- **v2.8.0**: Uji konsep di tab Ideasi (syarat per metode, jurnal, dan hibah; semua kelemahan disebut sebelum Kontrak disusun). Isian proposal BIMA Penelitian Dasar (batas kata per bagian, sitasi bernomor). Peta penelitian. Konsep awal mengikat: hipotesis dipindahkan apa adanya ke Kontrak, setiap variabel punya peran sejak awal, perubahan inti harus disetujui, dan ketidakselarasan ditandai. Pencarian sumber skala dengan Claude (atau salin-tempel) dan Bank Skala.
- **v2.7.0**: butir skala bisa ditempel dari artikel; konstruk bisa ditandai dikembangkan untuk studi ini; tabel variabel di Kontrak tidak lagi terbelah di titik koma (kontrak lama dipulihkan sendiri).
- **v2.6.0**: ukuran sampel di tab Instrumen memakai dua metode (akar kuadrat terbalik dan uji daya a priori setara G*Power), target dengan cadangan, dan kalimat siap pakai beserta rujukannya.
- **v2.5.0**: versi Claude mencari langsung di Scite lewat konektor. Satu tombol menjalankan semua pertanyaan bagian yang siap; hasil disaring Scopus, dicentang sesuai kuota, lalu disetujui. Daftar pustaka diambil dari Scite, bukan disusun ulang.
- **v2.4.0** (rilis penutup): rencana referensi berisi 3 sampai 5 pertanyaan pendek per bagian dengan tombol Longgarkan; hasil dan pembahasan disusun setelah tabel analisis masuk Registri; cakupan dihitung dari referensi unik; hipotesis terhubung otomatis ke keluaran SmartPLS, Stata, EViews, dan SPSS; peringatan palsu di pemeriksa klaim, ambang uji, dan sitasi diperbaiki. Uji satu artikel penuh dari ide sampai Word: `tests/browser_contoh.py`.
- **v2.3.1**: kode satu huruf (I, L, M, R, D) di jawaban batch Scite dikenali; referensi langsung terhubung ke bagian dan dipilihkan sesuai kuota; panel "Belum terhubung" dengan saran bagian; prompt Scite menerima Q1 sampai Q4 dan menyebut jurnal Scopus dari pustaka sebagai titik awal.
- **v2.3**: tab **Instrumen** untuk kuesioner (konstruk, butir dua bahasa, cek asal butir terhadap artikel sumber, sampel minimum, lembar Word, skrip Google Form, templat data). Conclusion artikel tanpa kuota referensi. Perkiraan jumlah referensi unik di tab Referensi.
- **v2.2**: status Scopus tiap referensi dari daftar SCImago (unggah CSV di Pustaka). Artikel Scopus hanya memakai referensi Scopus, Q1 dan Q2 didahulukan; buku dan sumber resmi diizinkan satu per satu. Sitasi yang tidak lolos muncul di Temuan.
- **v2.1**: di versi Claude, model dan effort dipilih sendiri; panel dan tiap bagian naskah mencatat model yang menjawab.
- **v2.0**: satu kode untuk dua versi. Versi GitHub memakai salin-tempel; versi Claude (artefak pribadi) memanggil Claude langsung dari tombol dan menyimpan data di akun. Baru: penunjuk langkah kerja, **Kontrak Naskah** (celah, hipotesis, arti variabel, istilah; ikut di setiap prompt), **Olah Data** selangkah demi selangkah, **Penilaian** independen, Arahan per bagian, "Setujui dan lanjut", pernyataan AI opsional, Artikel Saya (cek kemiripan). Pemeriksaan tabel: bintang dan tanda terhadap nilai t, baris kembar, koma bergeser, jumlah sampel. Porsi kata mengikuti ARIA v6 (6.000 sampai 7.500 kata, sasaran 7.200 termasuk referensi dan tabel) dan ada profil Elsevier. Proyek lama berubah hanya bila "Bentuk ulang bagian" ditekan. Mode Dashboard punya aturan 9 baru.
- **v1.4**: naskah review bisa dibuka dari **.pdf** selain .docx. Nomor baris, watermark, serta header/footer berulang dipisahkan dari teks; halaman dan nomor baris dicatat untuk prompt. PDF hasil scan mendapat peringatan dan tombol OCR opsional. Semua berjalan di browser (pdf.js dan Tesseract.js ada di `js/vendor`). Mode Dashboard tidak berubah.
- **v1.3**: proyek buku punya tab **RPS** tersendiri. RPS dipecah per minggu/pertemuan (atau per CPMK), tiap subbab mencentang bagian RPS yang menjadi dasarnya, dan prompt subbab hanya membawa bagian itu, bukan seluruh RPS. Prompt struktur buku membawa RPS ringkas dan meminta tanda [RPS: M3] per subbab agar centang terisi otomatis. Proyek yang sudah berjalan: teks panjang mirip RPS di kartu proyek ditandai dengan tombol **Pindahkan ke RPS** (bisa dikembalikan). Mode Dashboard tidak berubah.
- **v1.2**: buku dengan lebih dari satu bab menomori tabel dan gambar per bab (Tabel 1.1, Tabel 2.1), walaupun pola templat hanya "Tabel {n}"; book chapter (satu bab), artikel, dan laporan mengikuti pola templatnya. Rujukan di kalimat ditulis [[T1]] atau [[GBR-1]] dan diganti nomor resmi saat ekspor; [[BARU-n]] dari jawaban Claude dipetakan ke ID tabel/gambar baru. Pemeriksaan mencatat rujukan yang tidak cocok, rujukan ke tabel yang belum ditempatkan, dan tabel yang tidak pernah dirujuk. Mode Dashboard punya aturan 4 baru (salin ulang ke ketiga Project).
- **v1.1**: panjang draf per paragraf, prompt perluas, kotak isi per tabel/gambar.

## Uji

```
node tests/uji_rps.js                                      # RPS terpisah, centang per subbab, pindah dari kartu
node tests/uji_ekspor.js                                   # butuh paket docx (npm)
python3 -m http.server 8765 & python3 tests/browser_smoke.py   # alur penuh di browser (Playwright)
```
