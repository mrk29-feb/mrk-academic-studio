/* ==========================================================================
   MRK ACADEMIC STUDIO: MODEL PROYEK
   Membentuk unit kerja (bagian naskah) dari jenis proyek + templat + metode.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const U = MAS.U;
  const PR = MAS.proyek = {};
  const D = () => root.MAS_DATA;

  // Gabungkan profil induk (penerbit) dengan profil jurnal
  const gabungDalam = (a, b) => { const o = U.salin(a || {}); Object.entries(b || {}).forEach(([k, v]) => { o[k] = v && typeof v === 'object' && !Array.isArray(v) ? gabungDalam(o[k], v) : v; }); return o; };
  PR.templat = (semua, id) => {
    let t = (semua || []).find((x) => x.id === id); if (!t) return null;
    // lapis: aturan dari dokumen panduan yang dipasang di lini ini; templat asalnya tidak diubah
    if (t.lapis) { const l = Object.values(t.lapis); t = Object.assign({}, t); l.forEach((z) => { t.aturan = gabungDalam(t.aturan, z.aturan); t.format = gabungDalam(t.format, z.format); }); }
    if (!t.induk) return t;
    const ind = PR.templat(semua, t.induk) || {};
    return Object.assign({}, ind, t, { aturan: gabungDalam(ind.aturan, t.aturan), format: gabungDalam(ind.format, t.format), cover: t.cover || ind.cover });
  };

  const unit = (o) => Object.assign({ id: U.id('u'), kunci: '', judul: '', level: 1, induk: null, target: 0, outline: '', draf: '', status: 'kosong', temuan: [], riwayat: [], tanpaDraf: false, angka: false, scite: [], tahap: 'akhir' }, o);

  PR.baru = (jenis, kartu, judul) => ({
    id: U.id('p'), jenis, judul: judul || '', dibuat: new Date().toISOString(), diubah: new Date().toISOString(),
    kartu: Object.assign({ bidang: [], topik: '', metode: jenis === 'pkm' || jenis === 'artikel-pkm' ? 'pkm' : 'umum', data: '', lokus: '', target: '', targetNama: '', bahasa: jenis === 'artikel' || jenis === 'artikel-pkm' ? 'en' : 'id', tim: [], titikAwal: 'tema', catatan: '' }, kartu || {}),
    ringkasan: '', ideasi: { prompt: '', jawaban: '', kandidat: [], dipilih: null }, outlineJawaban: '',
    unit: [], pustaka: [], registri: MAS.registri.kosong(), tahap: jenis === 'riset' || jenis === 'pkm' ? 'proposal' : null,
    keuangan: MAS.keuangan.kosong(), versiPB: [], ringkasanEksekutif: '', poster: '', cover: {}, turunan: null, review: null, dilewati: [], log: []
  });

  // ------------------------------------------------------------------
  PR.bentukUnit = (p, semuaTemplat) => {
    const t = PR.templat(semuaTemplat, p.kartu.target) || {}; const a = t.aturan || {};
    if (p.jenis === 'artikel' || p.jenis === 'artikel-pkm') {
      const met = D().METODE[p.kartu.metode] || D().METODE.umum;
      const bk = a.batasKata || { min: 6000, max: 7000 }; const absKata = (a.abstrak && a.abstrak.batasKata) || 250;
      // termasukSemua: batas jurnal menghitung referensi dan tabel, jadi isi naskah sekitar 72% dari total (ARIA v6)
      const sasaran = bk.target || (bk.min + bk.max) / 2; const total = Math.round(bk.termasukSemua ? sasaran * 0.7222 : (bk.target ? sasaran * 0.95 : sasaran));
      const out = [unit({ kunci: 'abstrak', judul: 'Abstract', target: absKata, scite: ['I', 'M'], butuhRef: false }), unit({ kunci: 'katakunci', judul: 'Keywords', target: 8, butuhRef: false })];
      let bagian = met.bagian;
      if (a.bagianTetap && a.bagianTetap.length) bagian = a.bagianTetap.map((j, i) => { const cocok = met.bagian.find((b) => U.normal(b.judul).startsWith(U.normal(j).slice(0, 5))) || met.bagian[Math.min(i, met.bagian.length - 1)]; return Object.assign({}, cocok, { judul: a.hurufBesarJudulBagian ? j.toUpperCase() : j }); });
      const sisa = total - absKata; const sumPorsi = bagian.reduce((s, b) => s + b.porsi, 0);
      bagian.forEach((b) => out.push(unit({ kunci: b.kunci, judul: b.judul, target: Math.round(sisa * b.porsi / sumPorsi / 10) * 10, angka: b.angka, scite: b.scite, butuhRef: true, kodeRef: D().KODE_ARTIKEL[b.kunci] || b.kunci.slice(0, 1).toUpperCase() })));
      out.push(unit({ kunci: 'deklarasi', judul: 'Declarations', target: 150, butuhRef: false }));
      return out;
    }
    if (p.jenis === 'buku') {
      const k = p.kartu; const ajar = k.jenisBuku === 'ajar'; const out = [unit({ kunci: 'pengantar', judul: 'Kata Pengantar', target: 350, butuhRef: false })];
      const struktur = p.strukturBuku && p.strukturBuku.length ? p.strukturBuku : Array.from({ length: Number(k.jumlahBab) || 9 }, (_, i) => ({ n: i + 1, judul: 'Judul Bab ' + (i + 1), sub: Array.from({ length: Number(k.subbabPerBab) || 3 }, (__, j) => 'Subbab ' + String.fromCharCode(65 + j)) }));
      struktur.forEach((b) => {
        const bab = unit({ kunci: 'bab' + b.n, judul: b.judul, level: 1, tanpaDraf: false, target: 150, outline: [b.fungsi ? (ajar ? 'Teknik analisis: ' : 'Fungsi argumentatif: ') + b.fungsi : '', b.pertanyaan ? (ajar ? 'Perangkat lunak: ' : 'Pertanyaan kunci: ') + b.pertanyaan : ''].filter(Boolean).join('\n'), nomorBab: b.n, pembukaBab: true, butuhRef: false, perangkat: b.perangkat || [], sumberData: 'claude', rpsMinggu: ajar ? [] : (b.rps || []).slice() });
        out.push(bab);
        const kataBab = (Number(k.kataPerBab) || 2800) - 150;
        if (ajar) {
          D().SUB_AJAR.forEach((sb, j) => out.push(unit({ kunci: `bab${b.n}-${j + 1}`, judul: sb.judul, level: 2, induk: bab.id, target: Math.round(kataBab * sb.porsi / 10) * 10, nomorBab: b.n, hurufSub: String.fromCharCode(65 + j), jenisSub: sb.jenis, butuhRef: sb.ref, angka: sb.jenis === 'interpretasi', kodeRef: `B${b.n}.${j + 1}`, rpsMinggu: (b.rps || []).slice() })));
        } else {
          const per = Math.round(kataBab / Math.max(1, b.sub.length) / 10) * 10;
          b.sub.forEach((s2, j) => out.push(unit({ kunci: `bab${b.n}-${j + 1}`, judul: s2, level: 2, induk: bab.id, target: per, nomorBab: b.n, hurufSub: String.fromCharCode(65 + j), butuhRef: true, kodeRef: `B${b.n}.${j + 1}`, rpsMinggu: ((b.subRps || [])[j] || []).slice() })));
        }
      });
      out.push(unit({ kunci: 'profil', judul: 'Profil Penulis', target: 200, butuhRef: false }));
      return out;
    }
    if (p.jenis === 'riset' || p.jenis === 'pkm') {
      const out = [];
      const depan = (a.bagianDepan || []).filter((x) => /pengantar|ringkasan eksekutif|abstraksi|abstract/i.test(x));
      depan.forEach((x) => out.push(unit({ kunci: U.normal(x).replace(/\s+/g, '-'), judul: x, target: /pengantar/i.test(x) ? 300 : 400, bagianDepan: true, butuhRef: false, tahap: /pengantar/i.test(x) ? 'proposal' : 'akhir' })));
      const prop = a.tahapProposal || [1, 2, 3];
      (a.bab || []).forEach((b, i) => {
        const n = i + 1; const bab = unit({ kunci: 'bab' + n, judul: b.judul, level: 1, tanpaDraf: true, nomorBab: n, batas: b.batas || 0, batasItem: b.batasItem || 0, tahap: prop.includes(n) ? 'proposal' : 'akhir' });
        out.push(bab);
        b.sub.forEach((s, j) => out.push(unit({ kunci: `bab${n}-${j + 1}`, judul: s, level: 2, induk: bab.id, outline: (b.petunjuk || [])[j] ? 'Petunjuk panduan: ' + b.petunjuk[j] : '', target: b.kata ? Math.round(b.kata[j] * 0.92) : 600, nomorBab: n, nomorSub: `${n}.${j + 1}`, tahap: bab.tahap, angka: /hasil|evaluasi|pengujian|deskripsi|pembahasan/i.test(b.judul + ' ' + s), scite: /pustaka|teori|literatur|kajian/i.test(b.judul) ? ['I', 'L'] : (/metod/i.test(b.judul) ? ['M'] : ['I', 'L', 'D']), kodeRef: `S${n}.${j + 1}`, butuhRef: !b.tanpaRef && !/jadwal|lokasi|sistematika|profil responden|gambaran umum|cakupan data|tahapan pelaksanaan|deskripsi profil|kesimpulan|saran|rekomendasi|agenda/i.test(s) })));
      });
      return out;
    }
    return [];
  };

  // Unit yang relevan untuk tahap riset saat ini
  const URUT_TAHAP = { proposal: 0, pendahuluan: 1, kemajuan: 2, akhir: 3 };
  PR.unitAktif = (p) => p.unit.filter((u) => !p.tahap || URUT_TAHAP[u.tahap || 'akhir'] <= URUT_TAHAP[p.tahap] || u.tahap === 'proposal');
  PR.konteksLint = (p, u, semuaTemplat) => {
    const t = PR.templat(semuaTemplat, p.kartu.target) || {};
    const jenis = p.jenis === 'artikel' || p.jenis === 'artikel-pkm' ? 'jurnal' : (p.jenis === 'buku' ? 'buku' : 'laporan');
    return { bahasa: p.kartu.bahasa, jenis, bagian: u ? u.kunci : '', tahap: p.tahap, templat: t };
  };

  // Periksa satu unit: lint + sitasi + klaim angka + batas kata (semua peringatan)
  PR.periksaUnit = (p, u, bank) => {
    const k = PR.konteksLint(p, u, bank.templat);
    let t = MAS.lint(u.draf, k, bank.aturan);
    const pool = (bank.pustaka || []).filter((r) => p.pustaka.includes(r.id));
    if (u.kunci !== 'katakunci') {
      const cs = MAS.pustaka.periksa(u.draf, pool); t = t.concat(cs.temuan, MAS.indeks.temuan(p, cs.dipakai, bank));
      if (MAS.rujukan.tanpaSitasi(p, u) && cs.jumlahSitasi) t.push({ tingkat: 'abu', kode: 'sitasi-simpulan', pesan: `${cs.jumlahSitasi} sitasi di ${u.judul}. Biasanya bagian ini tanpa sitasi baru.`, cuplikan: '', saran: 'Pindahkan ke pembahasan, kecuali jurnal target membolehkannya.' });
      if (MAS.rujukan && MAS.rujukan.butuh(p, u) && u.draf) {
        const pilih = u.refPilih || []; const tak = pilih.filter((id) => !cs.dipakai.includes(id));
        if (pilih.length && tak.length && !u.refOto) t.push({ tingkat: 'abu', kode: 'ref-tak-dipakai', pesan: `${tak.length} dari ${pilih.length} referensi terpilih belum disitasi.`, cuplikan: tak.map((id) => (pool.find((r) => r.id === id) || {}).kunci).filter(Boolean).join('; ') });
        const kuota = MAS.rujukan.kuota(p, u, bank);
        if (!u.refOto && kuota > 2 && cs.dipakai.length < Math.ceil(kuota * 0.6)) t.push({ tingkat: 'kuning', kode: 'ref-tipis', pesan: `Hanya ${cs.dipakai.length} referensi berbeda disitasi; kuota bagian ini sekitar ${kuota}.`, cuplikan: '' });
      }
    }
    t = t.concat(MAS.mutu.teks(p, u), MAS.mutu.cekMirip(u.draf, PR.korpusSendiri(p, bank)), (u.catatanPenilai || []).map((x) => ({ tingkat: 'kuning', kode: 'penilai', pesan: 'Penilai: ' + x, cuplikan: '' })));
    t = t.concat(MAS.registri.cekKlaim(u.draf, p.registri, p.kartu.bahasa)); // semua bagian: angka berpresisi wajib ada di registri
    const n = U.kataNaskah(u.draf);
    if (u.target && n && (n < u.target * 0.75 || n > u.target * 1.3)) t.push({ tingkat: 'abu', kode: 'panjang-bagian', pesan: `Panjang ${n} kata; target sekitar ${u.target}.`, cuplikan: '', saran: n < u.target * 0.75 ? 'Pakai tombol "Salin prompt perluas" di atas draf.' : '' });
    const tg = MAS.registri.dirujuk(p.registri, u.draf); const belum = tg.filter((x) => x.ada && !x.terisi); const hilang = tg.filter((x) => !x.ada);
    if (belum.length) t.push({ tingkat: 'kuning', kode: 'tabel-gambar-menunggu', pesan: `${belum.length} tabel/gambar di bagian ini belum diisi. Isi lewat kotak "Tabel & gambar bagian ini".`, cuplikan: belum.map((x) => x.id + ' ' + ((x.obj && x.obj.judul) || '')).join('; ') });
    const rjAsing = [...new Set(MAS.registri.rujukanDi(u.draf))].filter((id) => !MAS.registri.adaId(p.registri, id));
    if (rjAsing.length) t.push({ tingkat: 'kuning', kode: 'rujukan-asing', pesan: `${rjAsing.length} rujukan [[...]] di kalimat tidak cocok dengan tabel atau gambar di registri. Di Word tampil sebagai penanda "tidak ditemukan".`, cuplikan: rjAsing.map((x) => '[[' + x + ']]').join('; '), saran: 'Ganti dengan ID yang ada, misalnya [[T1]] atau [[GBR-1]].' });
    if (hilang.length) t.push({ tingkat: 'kuning', kode: 'tabel-gambar-hilang', pesan: `${hilang.length} penanda tabel/gambar tidak ada di registri.`, cuplikan: hilang.map((x) => x.id).join('; ') });
    if (/\[PERLU DATA/i.test(u.draf)) t.push({ tingkat: 'kuning', kode: 'perlu-data', pesan: 'Masih ada penanda [PERLU DATA].', cuplikan: (u.draf.match(/\[PERLU DATA[^\]]*\]/i) || [''])[0] });
    if (u.kunci === 'abstrak' && k.templat.aturan && k.templat.aturan.abstrak) {
      const ab = k.templat.aturan.abstrak;
      if (ab.batasKata && n > ab.batasKata) t.push({ tingkat: 'kuning', kode: 'abstrak-panjang', pesan: `Abstrak ${n} kata, batas ${ab.batasKata}.`, cuplikan: '' });
      (ab.jenis === 'terstruktur' ? (ab.wajib || ab.komponen || []) : []).forEach((c) => { if (!new RegExp(c.replace(/[/]/g, '.'), 'i').test(u.draf)) t.push({ tingkat: 'kuning', kode: 'abstrak-komponen', pesan: `Komponen abstrak terstruktur "${c}" belum ada.`, cuplikan: '' }); });
    }
    if (u.kunci === 'katakunci' && k.templat.aturan && k.templat.aturan.kataKunci) {
      const kk = u.draf.split(/[;,\n]/).map((x) => x.trim()).filter(Boolean).length; const b = k.templat.aturan.kataKunci;
      if (kk < b.min || kk > b.max) t.push({ tingkat: 'kuning', kode: 'katakunci', pesan: `${kk} kata kunci; profil meminta ${b.min} sampai ${b.max}.`, cuplikan: '' });
    }
    t.forEach((x, i) => { x.id = u.id + ':' + x.kode + ':' + i + ':' + U.normal(x.cuplikan || x.pesan).slice(0, 40); x.dilewati = (p.dilewati || []).some((d) => d.id === x.id); });
    u.temuan = t; return t;
  };

  // Teks proyek gabungan (untuk ringkasan sumber turunan & cek global)
  PR.teksSemua = (p) => p.unit.map((u) => (u.draf ? `## ${u.judul}\n${u.draf}` : '')).filter(Boolean).join('\n\n');
  PR.ringkasSumber = (p, batas) => {
    const pilih = p.unit.filter((u) => u.draf && /ringkasan|abstrak|kesimpulan|simpulan|rekomendasi|temuan|hasil|pembahasan|tujuan|rumusan|latar/i.test(u.judul));
    const s = (pilih.length ? pilih : p.unit.filter((u) => u.draf)).map((u) => `## ${u.judul}\n${u.draf.slice(0, 1500)}`).join('\n\n');
    return s.slice(0, batas || 9000);
  };

  // Naskah milik sendiri sebagai pembanding kemiripan: artikel terbit di Bank dan proyek artikel lain
  PR.korpusSendiri = (p, bank) => (bank.artikelSaya || []).map((x) => ({ id: x.id, judul: x.judul, teks: x.teks })).concat(((root.MAS_UI || {}).proyek || []).filter((x) => x.id !== p.id && (x.jenis === 'artikel' || x.jenis === 'artikel-pkm') && !(p.turunan && p.turunan.dari === x.id && !p.turunan.konferensi)).map((x) => ({ id: x.id, judul: x.judul, teks: x.unit.map((u) => u.draf || '').join('\n') })).filter((x) => x.teks.length > 1500));
  PR.kebijakanAI = (p, bank) => { const t = PR.templat(bank.templat, p.kartu.target) || {}; const pen = String(t.penerbit || ''); const j = MAS.jurnal ? MAS.jurnal.cari(bank, t.nama || '') : null; return { penerbit: pen || t.nama || '', melarang: (t.aturan || {}).kebijakanAI === 'tidak' || ((j || {}).ai || {}).v === 'larang' || /emerald/i.test(pen), elsevier: /elsevier/i.test(pen) }; };
  // Diingatkan sejak konsep, sebelum ada yang ditulis
  PR.ingatAI = (p, bank) => { if (p.jenis !== 'artikel' && p.jenis !== 'artikel-pkm') return ''; const k = PR.kebijakanAI(p, bank); return k.melarang ? `${k.penerbit || 'Jurnal tujuan ini'} tidak menerima naskah yang disusun AI generatif; AI hanya boleh untuk menyunting tulisan sendiri. Bila naskah akan ditulis lewat dashboard, pilih jurnal lain sekarang. Bila tetap ke sini, tulis sendiri bagian-bagiannya.` : ''; };
  PR.cekKebijakanAI = (p, bank) => {
    if (p.jenis !== 'artikel' && p.jenis !== 'artikel-pkm') return []; const k = PR.kebijakanAI(p, bank); if (!p.unit.some((u) => u.draf && u.dariClaude)) return [];
    if (k.melarang) return [{ tingkat: 'kuning', kode: 'ai-emerald', unit: 'Kebijakan AI', pesan: `${k.penerbit || 'Penerbit ini'} melarang AI generatif untuk menyusun naskah. Naskah yang ditulis Claude belum sesuai untuk penerbit ini.`, cuplikan: '', saran: 'Pilih jurnal lain, atau tulis ulang sendiri dan cek kebijakan terbarunya.' }];
    if (!p.kartu.deklarasiAI) return [{ tingkat: 'kuning', kode: 'ai-deklarasi', unit: 'Kebijakan AI', pesan: k.elsevier ? 'Pernyataan penggunaan AI belum disertakan, padahal Elsevier memintanya.' : 'Pernyataan penggunaan AI belum disertakan. Cek kebijakan jurnal target.', cuplikan: '', saran: 'Centang di tab Output bila ingin disertakan.' }];
    return [];
  };

  // Cek global proyek (sebelum ekspor): kumpulkan semua temuan + registri
  PR.cekGlobal = (p, bank) => {
    let t = [];
    PR.unitAktif(p).forEach((u) => { if (u.draf) t = t.concat((u.temuan || []).map((x) => Object.assign({ unit: u.judul }, x))); else if (!u.tanpaDraf) t.push({ tingkat: 'abu', kode: 'kosong', pesan: 'Bagian belum diisi.', unit: u.judul, cuplikan: '' }); });
    const met = D().METODE[p.kartu.metode];
    t = t.concat(MAS.registri.cekUji(p.registri, met ? met.ambang : null).map((x) => Object.assign({ unit: 'Registri' }, x)));
    t = t.concat(MAS.registri.cekGambar(p.registri, PR.teksSemua(p)).map((x) => Object.assign({ unit: 'Registri' }, x)));
    t = t.concat(MAS.mutu.tabel(p.registri).map((x) => Object.assign({ unit: 'Registri' }, x)), PR.cekKebijakanAI(p, bank).filter((x) => x.kode !== 'ai-deklarasi'), MAS.revisi.temuan(p)); // pernyataan AI cukup diingatkan di tab Output; keputusannya pada Bapak
    const pool = (bank.pustaka || []).filter((r) => p.pustaka.includes(r.id));
    const dipakai = new Set(); p.unit.forEach((u) => MAS.pustaka.periksa(u.draf, pool).dipakai.forEach((i) => dipakai.add(i)));
    const tp = PR.templat(bank.templat, p.kartu.target); const rr = tp && tp.aturan && tp.aturan.referensi;
    if (rr && rr.min && dipakai.size && (dipakai.size < rr.min || (rr.max && dipakai.size > rr.max))) { const lengkap = MAS.rujukan.unitButuh(p).every((u) => u.draf); const kurang = lengkap && dipakai.size < rr.min; t.push({ tingkat: kurang ? 'kuning' : 'abu', kode: 'jumlah-ref', pesan: `${dipakai.size} referensi terpakai; profil ${rr.min} sampai ${rr.max || '-'}.`, unit: 'Referensi', cuplikan: '', saran: kurang ? 'Lihat referensi terpilih yang belum disitasi di tiap bagian, lalu minta Claude memperluas bagian itu.' : '' }); }
    // batas isian formulir hibah: dihitung per bagian, bukan per subbagian
    p.unit.filter((b) => b.batas || b.batasItem).forEach((b) => { const s = p.unit.filter((u) => u.induk === b.id && u.draf); if (!s.length) return; if (b.batasItem) { const k = s.map((u) => u.draf).join(';').split(/[;,\n]/).map((x) => x.trim()).filter(Boolean).length; if (k > b.batasItem) t.push({ tingkat: 'merah', kode: 'batas-isian', pesan: `${b.judul}: ${k} isian, batas ${b.batasItem}.`, unit: b.judul, cuplikan: '' }); return; } const n = s.reduce((z, u) => z + U.kataNaskah(u.draf), 0); if (n > b.batas) t.push({ tingkat: 'merah', kode: 'batas-isian', pesan: `${b.judul}: ${n} kata, batas ${b.batas}. Kelebihan ${n - b.batas} kata.`, unit: b.judul, cuplikan: '', saran: 'Ringkas sebelum disalin ke formulir.' }); });
    { const jm = tp && tp.aturan && tp.aturan.judulMaks; if (jm && U.kata(p.judul) > jm) t.push({ tingkat: 'merah', kode: 'batas-isian', pesan: `Judul ${U.kata(p.judul)} kata, batas ${jm}.`, unit: 'Judul', cuplikan: p.judul }); }
    t = t.concat(MAS.telaah.temuan(p).map((x) => Object.assign({ unit: 'Telaah' }, x)), MAS.kualitatif.temuan(p).map((x) => Object.assign({ unit: 'Data kualitatif' }, x)));
    t = t.concat(MAS.kontrak.selaras(p).map((x) => Object.assign({ unit: 'Peta penelitian' }, x)));
    return { temuan: t, dipakai: [...dipakai] };
  };

  // Urai laporan review lama (.docx/teks) → {editor, penulis, mayor:[], minor:[], rekomendasi}
  PR.uraiLaporanReview = (teks) => {
    const baris = String(teks || '').replace(/\r/g, '').split('\n').map((x) => x.trim());
    const reEd = /^(confidential\s+)?comments?\s+(for|to)\s+(the\s+)?(editors?|reviewers?)\s*:?$/i, rePn = /^comments?\s+(for|to)\s+(the\s+)?authors?\s*:?$/i;
    const reMay = /^(major\s+(concerns?|comments?|issues?|points?)|catatan mayor|hal yang wajib)/i, reMin = /^(minor\s+(concerns?|comments?|issues?|points?)|catatan minor|saran tambahan)/i, reAkhir = /^(recommendation|rekomendasi|overall assessment|conclusion|points i was unable|would you be willing|do you want to get|strengths|summary)\b/i;
    let bag = 'awal'; const ed = [], pn = []; let daftar = null; const mayor = [], minor = []; let kini = null;
    baris.forEach((b) => {
      if (!b) return;
      if (reEd.test(b)) { bag = 'editor'; daftar = null; return; }
      if (rePn.test(b)) { bag = 'penulis'; daftar = null; return; }
      if (bag !== 'editor' && reMay.test(b)) { daftar = mayor; kini = null; return; }
      if (bag !== 'editor' && reMin.test(b)) { daftar = minor; kini = null; return; }
      if (bag !== 'editor' && reAkhir.test(b)) { daftar = null; kini = null; pn.push(b); return; }
      if (bag === 'editor') { ed.push(b); return; }
      pn.push(b);
      const m = b.match(/^(?:\d+[.)]|[•*-])\s+(.*)$/);
      if (daftar && m) { kini = { teks: m[1], induk: true }; daftar.push(kini); return; }
      const judulPendek = b.length <= 120 && !/[.:;,]$/.test(b) && /^[A-Z]/.test(b);
      if (daftar && judulPendek) { kini = { teks: b, induk: true }; daftar.push(kini); return; }
      if (daftar && kini && kini.induk) { kini.teks += '\n' + b; return; }
      if (daftar) { kini = { teks: b, induk: false }; daftar.push(kini); }
    });
    const semua = (ed.join('\n') + '\n' + pn.join('\n')).toLowerCase();
    const rek = ['major revision', 'minor revision', 'reject', 'accept', 'approved with reservations', 'not approved', 'revisi mayor', 'revisi minor', 'ditolak', 'diterima'].find((x) => semua.includes('recommend' ) && semua.includes(x)) || '';
    return { editor: ed.join('\n'), penulis: pn.join('\n'), mayor: mayor.map((x) => x.teks.trim()), minor: minor.map((x) => x.teks.trim()), rekomendasi: rek };
  };
})(typeof window !== 'undefined' ? window : globalThis);
