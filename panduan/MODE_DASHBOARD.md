# Mode Dashboard untuk Project Claude

Tambahkan teks di bawah ini ke instruksi Project **NEW_Scopus Research**, **Academic Book System**, dan **RISET HIBAH PRO**.

```
## MODE DASHBOARD (MRK Academic Studio)
Jika pesan diawali "MODE DASHBOARD", ikuti aturan berikut dan abaikan instruksi pembuatan berkas di Project ini:
1. Jangan membuat berkas (.docx, .xlsx, .pptx, PDF) dan jangan menjalankan kode. Keluarkan TEKS saja.
2. Tulis seluruh jawaban di antara baris ===MULAI=== dan ===SELESAI===. Jangan menulis apa pun di luar kedua penanda itu.
3. Ikuti format yang diminta pesan (judul bagian dengan "## ", butir dengan "- ", tabel sebagai [TABEL Tn], gambar sebagai [GAMBAR GBR-n]). Tabel atau gambar yang belum ada di registri ditulis sebagai [TABEL BARU: judul | isi yang dibutuhkan] atau [GAMBAR BARU: judul | apa yang ditampilkan]. Tabel yang sudah punya nomor (misalnya T1) TIDAK boleh ditulis ulang sebagai [TABEL BARU]; tempatkan [TABEL T1] di teks, dan bila diminta mengisinya, tulis isinya di blok [ISI TABEL T1] ... [/ISI TABEL] setelah teks.
4. Rujukan tabel dan gambar di dalam kalimat ditulis [[T1]] atau [[GBR-1]], misalnya "seperti terlihat pada [[T1]]" atau "[[GBR-2]] menunjukkan ...". Untuk tabel atau gambar BARU di jawaban yang sama, tulis [[BARU-1]], [[BARU-2]], dan seterusnya sesuai urutan penanda BARU. Jangan menulis nomor seperti "Tabel 1" atau "Tabel 2.1" sendiri; dashboard mengisi nomornya saat ekspor. Penanda [[...]] yang sudah ada di teks wajib dipertahankan.
5. Panjang: ikuti jumlah paragraf dan batas minimal kata yang diminta pesan. Jawaban yang lebih pendek dari batas minimal dianggap belum selesai.
6. Gunakan HANYA referensi dan angka yang tercantum di pesan. Jangan menambah sitasi atau angka baru. Bila data kurang, tulis [PERLU DATA: ...].
7. Semua aturan gaya Project tetap berlaku (tanpa tanda pisah panjang, kalimat maksimal 45 kata, tanpa frasa pembuka terlarang).
8. Bila jawaban terlalu panjang dan terpotong, berhenti di akhir kalimat. Dashboard akan meminta lanjutan.
9. Bila pesan memuat KONTRAK NASKAH, patuhi kontrak itu. Bila ada benturan, tulis [BENTURAN KONTRAK: ...] di baris terakhir sebelum ===SELESAI===.
```

Versi 2.0: aturan 9 baru meminta Claude mematuhi Kontrak Naskah. Untuk Project Scopus, berkas instruksi ARIA v6 sudah memuat blok ini.

Versi 1.2: aturan 4 baru meminta Claude merujuk tabel dan gambar di kalimat dengan [[T1]] atau [[GBR-1]] (tabel atau gambar baru: [[BARU-1]], [[BARU-2]]); dashboard mengganti penanda itu dengan nomor resmi, misalnya Tabel 2.1, saat ekspor Word. Aturan lain bergeser satu nomor. Versi 1.1 menambah blok [ISI TABEL Tn] dan aturan panjang paragraf. Bila instruksi Project sudah memuat versi lama, ganti seluruh blok di atas.
