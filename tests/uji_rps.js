// Uji RPS terpisah dari kartu proyek: node tests/uji_rps.js
const MAS = require('./muat.js');
let gagal = 0; const cek = (k, m) => { console.log((k ? 'OK    ' : 'GAGAL ') + m); if (!k) gagal++; };
const U = MAS.U; const R = MAS.rps;

const isiMinggu = (n) => `Mahasiswa mampu menjelaskan konsep pokok bahasan ${n} secara runtut. Indikator: ketepatan penjelasan konsep ${n}. Bentuk penilaian: tugas, kuis. Metode: ceramah, diskusi kelompok, studi kasus. Materi: topik ${n}, contoh kasus perusahaan multinasional, ` + 'kata isian '.repeat(120);
const RPS = 'RENCANA PEMBELAJARAN SEMESTER\nMata kuliah: Bisnis Internasional\nCPL: mampu menganalisis lingkungan bisnis global.\nCPMK-1: menjelaskan teori perdagangan.\nCPMK-2: menganalisis strategi masuk pasar.\n\nMinggu ke\tSub-CPMK\tIndikator\tMateri\n' +
  Array.from({ length: 16 }, (_, i) => i + 1).map((n) => n === 8 ? '8\tUjian Tengah Semester' : `${n}\t${isiMinggu(n)}\n1. butir bernomor di dalam sel\n4. butir lain`).join('\n') +
  '\nDaftar Pustaka\nHill, C. W. L. (2023). International Business. McGraw-Hill.';

// 1. pemecah
const unit = R.pecah(RPS);
cek(unit[0].id === 'u', 'bagian umum terbentuk: ' + unit[0].label);
const minggu = unit.filter((x) => /^m\d/.test(x.id));
cek(minggu.length === 16, '16 minggu terbaca (dapat ' + minggu.length + ')');
cek(unit.some((x) => x.id === 'a'), 'bagian akhir (pustaka) terpisah');
cek(!unit.some((x) => x.id === 'm4' && /pokok bahasan 3\b/.test(x.isi)), 'butir "4." di dalam sel minggu 3 tidak memecah');
const kw = R.pecah('Pertemuan 1: Pengantar\nisi satu\nPertemuan 2-3: Teori\nisi dua\nPertemuan 4: Strategi\nisi tiga');
cek(kw.map((x) => x.id).join(',') === 'm1,m2-3,m4', 'kata kunci Pertemuan + rentang: ' + kw.map((x) => x.id).join(','));
const paksa = R.pecah('### Minggu 1\naaa\n### Minggu 2\nbbb\n### Penutup\nccc');
cek(paksa.map((x) => x.id).join(',') === 'm1,m2,x1' && paksa[0].isi === 'aaa', 'baris ### memaksa pecahan');
const cp = R.pecah('Deskripsi\nSub-CPMK 1 memahami\nisi\nSub-CPMK 2 menganalisis\nisi');
cek(cp.map((x) => x.id).join(',') === 'u,c1,c2', 'cadangan per CPMK: ' + cp.map((x) => x.id).join(','));

// 2. proyek berjalan: RPS di Topik
const p = MAS.proyek.baru('buku', { topik: 'Buku ajar Bisnis Internasional untuk mahasiswa S1 Manajemen.\n' + RPS, jumlahBab: 2, subbabPerBab: 2, kataPerBab: 2800, bahasa: 'id' }, 'Bisnis Internasional');
p.unit = MAS.proyek.bentukUnit(p, []);
const sub = p.unit.filter((u) => u.level === 2);
sub[0].draf = 'Draf yang sudah ditulis.';
const panjangSebelum = U.kata(MAS.prompt.draf(p, sub[1], { tim: [] }));
cek(R.kandidat(p).length === 1 && R.kandidat(p)[0].kolom === 'topik', 'RPS di Topik terdeteksi');
const h = R.pindahkan(p, 'topik');
cek(p.kartu.topik === 'Buku ajar Bisnis Internasional untuk mahasiswa S1 Manajemen.', 'pengantar singkat tetap di Topik');
cek(p.rps.unit.length >= 17 && h.kata > 1000, 'RPS pindah dan terpecah (' + p.rps.unit.length + ' bagian)');
cek(R.kandidat(p).length === 0, 'peringatan hilang setelah dipindah');
cek(sub[0].draf === 'Draf yang sudah ditulis.', 'draf lama tidak berubah');
sub[1].rpsMinggu = ['m3', 'm4'];
const ctx = { tim: [] }; const r = R.untukUnit(p, sub[1]); ctx.rps = r.teks; ctx.rpsLabel = r.label;
const pr = MAS.prompt.draf(p, sub[1], ctx); const panjangSesudah = U.kata(pr);
cek(/RPS YANG MENJADI DASAR BAGIAN INI \(Minggu 3, Minggu 4\)/.test(pr), 'prompt subbab membawa Minggu 3 dan 4');
cek(!/pokok bahasan 5\b/.test(pr) && !/CPMK-2/.test(pr), 'prompt tidak membawa minggu lain atau bagian umum');
cek(panjangSesudah < panjangSebelum / 3, `prompt menyusut: ${panjangSebelum} -> ${panjangSesudah} kata`);
const bab1 = p.unit.find((u) => u.pembukaBab && u.nomorBab === sub[1].nomorBab);
cek(R.idUnit(p, bab1).join(',') === 'm3,m4', 'pembuka bab memakai gabungan centang subbab');
cek(/RPS YANG MENJADI DASAR/.test(MAS.prompt.perluas(p, Object.assign({}, sub[1], { draf: 'pendek', target: 900 }), ctx)), 'prompt perluas membawa RPS');

// 3. pecah ulang mempertahankan centang; kembalikan tanpa kehilangan data
R.pecahUlang(p); cek(R.untukUnit(p, sub[1]).ids.join(',') === 'm3,m4', 'centang tetap setelah pecah ulang');
const salinan = JSON.parse(JSON.stringify(p)); const kb = R.kembalikan(salinan, 0);
cek(kb.utuh && salinan.kartu.topik.includes('Minggu ke') && salinan.kartu.topik.startsWith('Buku ajar') && !salinan.rps.teks.trim() && !salinan.rps.unit.length, 'kembalikan ke kartu memulihkan teks asli');

// 4. struktur buku: RPS ringkas + tanda [RPS: ...]
const out = MAS.prompt.outline(p, { tim: [], rpsRingkas: R.ringkas(p) });
cek(/\[M3\] Minggu 3:/.test(out) && /\[RPS: M2, M3\]/.test(out) && U.kata(out) < 2500, 'prompt struktur membawa RPS ringkas (' + U.kata(out) + ' kata)');
const st = MAS.prompt.uraiOutlineBuku('===MULAI===\nBAB 1 | Teori Perdagangan | Fondasi | Mengapa negara berdagang?\n- A. Merkantilisme [RPS: M1]\n- B. Keunggulan komparatif [RPS: M2, M3]\nBAB 2 | Strategi | Penerapan | Bagaimana masuk pasar? [RPS: M4]\n- A. Mode masuk [RPS: M4, M5]\n===SELESAI===');
cek(st[0].sub[1] === 'Keunggulan komparatif' && st[0].subRps[1].join(',') === 'm2,m3' && st[1].rps.join(',') === 'm4' && st[1].pertanyaan === 'Bagaimana masuk pasar?', 'tanda [RPS] diurai dan dibuang dari judul');
p.strukturBuku = st; const u2 = MAS.proyek.bentukUnit(p, []);
cek(u2.find((u) => u.judul === 'Mode masuk').rpsMinggu.join(',') === 'm4,m5', 'centang subbab terisi dari struktur');
const ajar = MAS.prompt.uraiOutlineBuku('BAB 1 | Regresi | OLS | SPSS 27 [RPS: M6]');
cek(ajar[0].rps.join(',') === 'm6' && ajar[0].pertanyaan === 'SPSS 27', 'buku ajar: tanda RPS per bab');

// 5. kompatibilitas: proyek lama tanpa rps
const lama = MAS.proyek.baru('buku', { topik: 'pendek' }, 'Lama'); lama.unit = MAS.proyek.bentukUnit(lama, []); delete lama.rps;
cek(!R.ada(lama) && R.idUnit(lama, lama.unit[2]).length === 0 && R.kandidat(lama).length === 0, 'proyek lama tanpa RPS tetap jalan');
cek(R.kandidat(MAS.proyek.baru('artikel', { topik: RPS })).length === 0, 'artikel tidak diberi peringatan RPS');

console.log(gagal ? `\n${gagal} GAGAL` : '\nSemua lolos'); process.exit(gagal ? 1 : 0);
