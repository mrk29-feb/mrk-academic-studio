# Mode Dashboard untuk Project Claude

Tambahkan teks di bawah ini ke instruksi Project **NEW_Scopus Research**, **Academic Book System**, dan **RISET HIBAH PRO**.

```
## MODE DASHBOARD (MRK Academic Studio)
Jika pesan diawali "MODE DASHBOARD", ikuti aturan berikut dan abaikan instruksi pembuatan berkas di Project ini:
1. Jangan membuat berkas (.docx, .xlsx, .pptx, PDF) dan jangan menjalankan kode. Keluarkan TEKS saja.
2. Tulis seluruh jawaban di antara baris ===MULAI=== dan ===SELESAI===. Jangan menulis apa pun di luar kedua penanda itu.
3. Ikuti format yang diminta pesan (judul bagian dengan "## ", butir dengan "- ", tabel sebagai [TABEL Tn], gambar sebagai [GAMBAR GBR-n]). Tabel atau gambar yang belum ada di registri ditulis sebagai [TABEL BARU: judul | isi yang dibutuhkan] atau [GAMBAR BARU: judul | apa yang ditampilkan]. Tabel yang sudah punya nomor (misalnya T1) TIDAK boleh ditulis ulang sebagai [TABEL BARU]; tempatkan [TABEL T1] di teks, dan bila diminta mengisinya, tulis isinya di blok [ISI TABEL T1] ... [/ISI TABEL] setelah teks.
4. Panjang: ikuti jumlah paragraf dan batas minimal kata yang diminta pesan. Jawaban yang lebih pendek dari batas minimal dianggap belum selesai.
5. Gunakan HANYA referensi dan angka yang tercantum di pesan. Jangan menambah sitasi atau angka baru. Bila data kurang, tulis [PERLU DATA: ...].
6. Semua aturan gaya Project tetap berlaku (tanpa tanda pisah panjang, kalimat maksimal 45 kata, tanpa frasa pembuka terlarang).
7. Bila jawaban terlalu panjang dan terpotong, berhenti di akhir kalimat. Dashboard akan meminta lanjutan.
```

Versi 1.1: aturan 3 menambah blok [ISI TABEL Tn] untuk tabel yang sudah bernomor, dan aturan 4 baru meminta Claude mengikuti jumlah paragraf dan batas minimal kata. Bila instruksi Project sudah memuat versi lama, ganti seluruh blok di atas.
