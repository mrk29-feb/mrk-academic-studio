/* ==========================================================================
   MRK ACADEMIC STUDIO: RENCANA REFERENSI & PEMILIHAN PER BAGIAN (tanpa AI)
   Kode per bagian (I/L/M/R/D/C untuk artikel, B3.2 untuk buku, S2.1 untuk laporan),
   kuota referensi, kandidat dari kumpulan proyek, peta cakupan, prompt Scite.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const U = MAS.U; const D = () => root.MAS_DATA;
  const R = MAS.rujukan = {};

  // ---- kode & kebutuhan
  R.kodeUnit = (p, u) => {
    if (u.kodeRef) return u.kodeRef;
    if (p.jenis === 'artikel' || p.jenis === 'artikel-pkm') return D().KODE_ARTIKEL[u.kunci] || null;
    const m = (u.kunci || '').match(/^bab(\d+)-(\d+)$/); if (!m) return null;
    return (p.jenis === 'buku' ? 'B' : 'S') + m[1] + '.' + m[2];
  };
  R.artikel = (p) => p.jenis === 'artikel' || p.jenis === 'artikel-pkm';
  R.tanpaSitasi = (p, u) => !!u && R.artikel(p) && u.kunci === 'simpulan'; // ARIA 7.5: tidak ada sitasi baru di Conclusion
  R.butuh = (p, u) => {
    if (R.tanpaSitasi(p, u)) return false;
    if (u.butuhRef != null) return !!u.butuhRef;
    return !u.tanpaDraf && !u.pembukaBab && !/^(abstrak|katakunci|deklarasi|pengantar|profil)$/.test(u.kunci) && !u.bagianDepan;
  };
  R.unitButuh = (p) => MAS.proyek.unitAktif(p).filter((u) => R.butuh(p, u) && R.kodeUnit(p, u));
  // kode ref cocok dengan kode unit: "I" cocok "I1"; "B3.2" hanya cocok "B3.2" (bukan "B3.21")
  R.cocokKode = (rk, uk) => { if (!rk || !uk) return false; if (rk === uk) return true; if (!rk.startsWith(uk)) return false; return /[A-Za-z]$/.test(uk) ? /^\d/.test(rk.slice(uk.length)) : !/^\d/.test(rk.slice(uk.length)); };
  R.kodeRef = (p, r) => { const k = (p.kodeRef || {})[r.id]; return k && k.length ? k : (r.kode || []).filter((x) => /^[A-Z]\d*$/.test(x)); }; // kode bertitik (B3.2, S2.1) hanya berlaku per proyek
  R.petakan = (p, idRef, kode) => { p.kodeRef = p.kodeRef || {}; const a = p.kodeRef[idRef] || []; if (kode && !a.includes(kode)) a.push(kode); p.kodeRef[idRef] = a; };

  // ---- kuota per bagian
  R.kuota = (p, u, bank) => {
    if (u.kuota) return Number(u.kuota);
    const butuh = R.unitButuh(p);
    if (p.jenis === 'buku') { const seBab = butuh.filter((x) => x.nomorBab === u.nomorBab).length || 1; return Math.max(1, Math.ceil((Number(p.kartu.refPerBab) || 12) / seBab)); }
    if (p.jenis === 'artikel' || p.jenis === 'artikel-pkm') {
      const t = MAS.proyek.templat(bank.templat, p.kartu.target) || {}; const rr = (t.aturan || {}).referensi || {};
      const total = rr.min && rr.max ? Math.round((rr.min + rr.max) / 2) : (rr.min || 30);
      // Porsi per kode: pendahuluan dan telaah pustaka memuat sebagian besar rujukan, hasil hanya ambang uji.
      const kd = (x) => (R.kodeUnit(p, x) || '')[0]; const adaD = butuh.some((x) => kd(x) === 'D'); const adaL = butuh.some((x) => kd(x) === 'L'); const bobot = { I: adaL ? 10 : 18, L: 16, M: 8, R: adaD ? 3 : 11, D: adaL ? 8 : 14 };
      const kods = [...new Set(butuh.map(kd))]; const sumB = kods.reduce((s, k) => s + (bobot[k] || 5), 0) || 1; const se = butuh.filter((x) => kd(x) === kd(u)); const sumT = se.reduce((s, x) => s + (x.target || 500), 0) || 1;
      return Math.max(1, Math.round(total * (bobot[kd(u)] || 5) / sumB * (se.length > 1 ? (u.target || 500) / sumT : 1)));
    }
    return Number(p.kartu.refPerSub) || 4;
  };

  // ---- kandidat & pemilihan
  R.semua = (p, bank) => (bank.pustaka || []).filter((r) => p.pustaka.includes(r.id));
  // yang boleh dipakai menulis; artikel Scopus: hanya Scopus (dan buku/sumber resmi yang diizinkan), Q1-Q2 didahulukan
  R.pool = (p, bank) => { const a = R.semua(p, bank).filter((r) => MAS.indeks.boleh(p, r, bank)); return MAS.indeks.menyaring(p, bank) ? a.sort((x, y) => MAS.indeks.peringkat(x) - MAS.indeks.peringkat(y)) : a; };
  R.kandidat = (p, u, bank) => {
    const kode = R.kodeUnit(p, u); const pool = R.pool(p, bank);
    const terpetakan = pool.filter((r) => R.kodeRef(p, r).some((k) => R.cocokKode(k, kode)));
    const ids = new Set(terpetakan.map((r) => r.id));
    const lain = MAS.pustaka.saran(pool, [u.judul, u.outline, p.judul].join(' '), [...ids], 40).map((x) => x.r);
    return { kode, terpetakan, lain };
  };
  R.pilihOtomatis = (p, u, bank) => {
    const k = R.kandidat(p, u, bank); const n = R.kuota(p, u, bank);
    const sar = MAS.indeks.menyaring(p, bank);
    const urut = k.terpetakan.slice().sort((a, b) => (sar ? MAS.indeks.peringkat(a) - MAS.indeks.peringkat(b) : 0) || (b.pernyataan || []).length - (a.pernyataan || []).length);
    u.refPilih = urut.concat(k.lain).slice(0, n).map((r) => r.id); return u.refPilih;
  };

  // referensi unik yang terpilih di semua bagian: inilah perkiraan panjang Daftar Pustaka
  R.unik = (p, bank) => { const pool = new Set(R.pool(p, bank).map((r) => r.id)); const s = new Set(); let total = 0; const un = R.unitButuh(p); un.forEach((u) => (u.refPilih || []).forEach((id) => { if (pool.has(id)) { s.add(id); total++; } })); return { unik: s.size, total, bagian: un.filter((u) => (u.refPilih || []).length).length, dari: un.length }; };
  // rencana lama untuk bagian yang tidak lagi butuh sitasi dibuang, kecuali hasilnya sudah diimpor
  R.rapikanRencana = (p) => { if (!R.artikel(p) || !(p.rencanaRef || []).length) return; p.rencanaRef = p.rencanaRef.filter((x) => x.kode !== 'C' || x.status === 'diimpor' || p.unit.some((u) => R.kodeUnit(p, u) === 'C' && R.butuh(p, u))); };

  // Kode yang sah di proyek ini, untuk membaca jawaban batch
  R.kodeSah = (p) => [...new Set(R.unitButuh(p).map((u) => R.kodeUnit(p, u)).concat((p.rencanaRef || []).map((x) => x.kode)))];
  // Pilihkan referensi yang sudah terhubung ke tiap bagian. Pilihan Bapak dan bagian yang sudah berdraf tidak disentuh.
  R.pilihkan = (p, bank) => {
    const un = R.unitButuh(p); const bebas = un.filter((u) => !u.draf && (!(u.refPilih || []).length || u.refOto)); const pakai = new Set(); un.filter((u) => !bebas.includes(u)).forEach((u) => (u.refPilih || []).forEach((i) => pakai.add(i))); let n = 0;
    bebas.forEach((u) => { const t = R.kandidat(p, u, bank).terpetakan.slice(); const sar = MAS.indeks.menyaring(p, bank); t.sort((a, b) => (pakai.has(a.id) ? 1 : 0) - (pakai.has(b.id) ? 1 : 0) || (sar ? MAS.indeks.peringkat(a) - MAS.indeks.peringkat(b) : 0) || (b.pernyataan || []).length - (a.pernyataan || []).length); if (!t.length) return; u.refPilih = t.slice(0, R.kuota(p, u, bank)).map((r) => r.id); u.refOto = true; u.refPilih.forEach((i) => pakai.add(i)); n++; });
    return n;
  };
  // Referensi proyek yang belum terhubung ke bagian mana pun, beserta bagian yang paling cocok
  R.belumTerhubung = (p, bank) => {
    const un = R.unitButuh(p); if (!un.length) return []; const sah = un.map((u) => R.kodeUnit(p, u)); const a = R.pool(p, bank).filter((r) => !R.kodeRef(p, r).some((k) => sah.some((s) => R.cocokKode(k, s)))); if (!a.length) return [];
    const nilai = new Map(a.map((r) => [r.id, []])); un.forEach((u) => { const q = [R.itemUnit(p, u).map((it) => it.pertanyaan + ' ' + it.boolean.replace(/AND|OR|NOT|[()"*]/g, ' ')).join(' '), u.outline].join(' ').trim() || u.judul; const h = MAS.pustaka.saran(a, q, [], a.length); const maks = h.length ? h[0].skor : 1; h.forEach((x) => nilai.get(x.r.id).push({ kode: R.kodeUnit(p, u), skor: x.skor / Math.sqrt(maks) })); });
    return a.map((r) => { const s = nilai.get(r.id).sort((x, y) => y.skor - x.skor)[0]; return { r, kode: s ? s.kode : '' }; });
  };

  // ---- fase: bagian hasil dan pembahasan dicari setelah tabel ada di Registri
  R.itemUnit = (p, u) => { const k = R.kodeUnit(p, u); return (p.rencanaRef || []).filter((x) => R.cocokKode(x.kode, k)); };
  R.adaHasil = (p) => !!p.hasilSiap || ((p.registri || {}).tabel || []).some((t) => t.baris && t.baris.length > 1 && t.jenis !== 'dataset' && !/^constructs, items|descriptive|deskriptif|definition|definisi|operasional/i.test(t.judul || ''));
  R.menungguHasil = (p, u) => R.artikel(p) && /^(hasil|robust|diskusi)$/.test(u.kunci) && !R.adaHasil(p) || u.kunci === 'sintesis' && !(p.telaah || {}).dikirim; // bagian sintesis disitasi dari artikel hasil Telaah

  // Satu referensi hanya dihitung untuk satu bagian (pencocokan berkapasitas), supaya jumlahnya sama dengan entri unik di Daftar Pustaka
  R.bagiUnik = (p, bank) => {
    const pool = R.pool(p, bank); const un = R.unitButuh(p).map((u) => ({ id: u.id, kode: R.kodeUnit(p, u), kuota: R.kuota(p, u, bank), isi: [] }));
    const bisa = new Map(pool.map((r) => [r.id, un.filter((x) => R.kodeRef(p, r).some((k) => R.cocokKode(k, x.kode)))]));
    const tempatkan = (id, lihat) => { for (const x of bisa.get(id) || []) { if (lihat.has(x)) continue; lihat.add(x); if (x.isi.length < x.kuota) { x.isi.push(id); return true; } for (let i = 0; i < x.isi.length; i++) { const lama = x.isi[i]; if (tempatkan(lama, lihat)) { x.isi[x.isi.indexOf(lama)] = id; return true; } } } return false; };
    let lebih = 0; pool.forEach((r) => { if (bisa.get(r.id).length && !tempatkan(r.id, new Set())) lebih++; });
    return { per: new Map(un.map((x) => [x.id, x.isi.length])), lebih, total: un.reduce((s, x) => s + x.isi.length, 0) + lebih, kuota: un.reduce((s, x) => s + x.kuota, 0) };
  };

  // ---- peta cakupan
  R.cakupan = (p, bank) => {
    const pool = R.pool(p, bank); const semua = R.semua(p, bank); const bagi = R.bagiUnik(p, bank);
    return R.unitButuh(p).map((u) => {
      const kode = R.kodeUnit(p, u); const tersedia = pool.filter((r) => R.kodeRef(p, r).some((k) => R.cocokKode(k, kode))).length;
      const dipakai = u.draf ? MAS.pustaka.periksa(u.draf, semua).dipakai.length : 0; const tersaring = semua.filter((r) => !pool.includes(r) && R.kodeRef(p, r).some((k) => R.cocokKode(k, kode))).length; const kuota = R.kuota(p, u, bank); const unik = bagi.per.get(u.id) || 0; const tunggu = R.menungguHasil(p, u);
      return { u, kode, kuota, tersedia, unik, tunggu, tersaring, dipilih: (u.refPilih || []).filter((id) => pool.some((r) => r.id === id)).length, dipakai, status: unik >= kuota ? 'cukup' : tunggu ? 'menunggu hasil' : (tersedia ? 'kurang' : 'kosong') };
    });
  };

  R.namaUnit = (p, u) => { const ind = u.induk && p.unit.find((x) => x.id === u.induk); return ind ? `Bab ${u.nomorBab || ''} ${ind.judul}: ${u.judul}` : u.judul; };

  // ---- rencana referensi (pertanyaan terarah + Boolean query dari Claude)
  // Artikel: beberapa pertanyaan pendek per bagian (I1, I2, ...). Buku dan laporan: satu pertanyaan per subbab.
  R.jumlahTanya = (p, u, bank) => { if (!R.artikel(p)) return 1; const k = (R.kodeUnit(p, u) || '')[0]; if (u.kunci === 'robust') return 1; const adaD = R.unitButuh(p).some((x) => x.kunci === 'diskusi'); if (k === 'D' || (k === 'R' && !adaD)) return Math.min(6, Math.max(3, ((p.registri || {}).hipotesis || []).length, Math.ceil(R.kuota(p, u, bank) / 3))); if (k === 'R') return 2; return Math.max(3, Math.min(5, Math.ceil(R.kuota(p, u, bank) / 3))); };
  // fase 'awal' = bagian yang bisa dicari sekarang; 'hasil' = hasil dan pembahasan, disusun dari temuan
  R.promptRencana = (p, bank, tim, fase) => {
    const art = R.artikel(p); const adaD = R.unitButuh(p).some((x) => x.kunci === 'diskusi'); const tahap = (u) => /^(hasil|robust|diskusi)$/.test(u.kunci); let units = R.unitButuh(p).filter((u) => u.kunci !== 'sintesis'); if (art) units = units.filter((u) => (fase === 'hasil' ? tahap(u) : !tahap(u)));
    const awal = {}; const nomor = units.map((u) => { const k = R.kodeUnit(p, u); const n = R.jumlahTanya(p, u, bank); if (!art) return { u, k: [k] }; const m = awal[k] || 0; awal[k] = m + n; return { u, k: Array.from({ length: n }, (_, i) => k + (m + i + 1)) }; });
    const daftar = nomor.map(({ u, k }) => `- ${k.join(', ')} | ${R.namaUnit(p, u)}${u.outline ? '\n' + u.outline.slice(0, 300) : ''}`).join('\n');
    const hip = fase === 'hasil' ? MAS.registri.ringkasHipotesis(p.registri).filter((h) => h.pernyataan) : [];
    const temuan = hip.length ? '\nHASIL HIPOTESIS (dari Registri)\n' + hip.map((h) => `- ${h.id} (${h.arah}): ${h.pernyataan} => ${h.status}${h.koef != null && !isNaN(h.koef) ? `, koefisien ${h.koef}` : ''}${h.p != null && !isNaN(h.p) ? `, p ${h.p}` : ''}`).join('\n') + '\n' : '';
    const contoh = nomor.length ? nomor[0].k.slice(0, 2).concat(nomor[1] ? nomor[1].k[0] : []).slice(0, 3) : ['I1'];
    const isi = contoh.map((k) => `### ${k}\nPertanyaan: <pertanyaan pendek berbahasa Inggris>\nLebih umum: <versi yang lebih luas>\nBoolean: <Boolean query>`).join('\n') + '\n...';
    return `MODE DASHBOARD | MRK Academic Studio | Project: ${MAS.prompt.PROJECT[p.jenis] || ''}\nTugas: Susun rencana pencarian referensi untuk Scite Assistant. Pakai kode di bawah persis, satu pertanyaan per kode.\n\n${MAS.prompt.kartu(p, tim)}\n${p.ringkasan ? '\nRINGKASAN PROYEK (dikunci)\n' + p.ringkasan + '\n' : ''}${temuan}\nBAGIAN DAN KODENYA\n${daftar}\n\nKETENTUAN\n- Setiap pertanyaan PENDEK: paling banyak 16 kata, satu hubungan atau satu konsep saja. Jangan menumpuk syarat konteks, negara, metode, dan teori dalam satu pertanyaan; Scite gagal menemukan sumber bila syaratnya bertumpuk.\n${art ? '- Dalam satu bagian, urutkan dari yang umum ke yang khusus, dan jangan ada dua pertanyaan yang akan menghasilkan artikel yang sama.\n' : ''}- "Lebih umum" adalah versi cadangan: konteks sempit dibuang dan istilah diganti istilah yang lazim di literatur, paling banyak 12 kata.\n- Boolean query paling banyak dua atau tiga kelompok konsep, memakai AND/OR, tanda kutip untuk frasa, dan wildcard (*) bila perlu.\n- Jangan menyebut judul artikel atau penulis tertentu.\n${fase === 'hasil' ? `${adaD ? '- Kode R: acuan ambang uji atau cara membaca hasil metode ini.\n' : ''}- Kode ${adaD ? 'D' : 'R'}: satu pertanyaan per hipotesis. Untuk yang didukung, cari studi yang sejalan dan mekanismenya. Untuk yang TIDAK didukung, cari studi yang juga menemukan pengaruh lemah, nihil, atau berlawanan, beserta penjelasannya.\n` : ''}\nFORMAT JAWABAN\nTulis seluruh jawaban di antara dua penanda berikut, tanpa teks lain di luar penanda:\n${U.MULAI}\n${isi}\n${U.SELESAI}\n`;
  };
  R.uraiRencana = (teks, p) => {
    const t = U.bacaJawaban(teks).teks; const out = []; let kini = null;
    t.split('\n').forEach((b) => {
      const m = b.match(/^#{2,4}\s*\**([A-Z]\d*(?:\.\d+)?)\b/);
      if (m) { kini = { kode: m[1], pertanyaan: '', umum: '', boolean: '', status: 'belum' }; out.push(kini); return; }
      if (!kini) return; const x = b.replace(/\*\*/g, ''); const q = x.match(/^\s*(?:Pertanyaan|Question)\s*:\s*(.+)$/i); const um = x.match(/^\s*(?:Lebih umum|Umum|Broader)\s*:\s*(.+)$/i); const bo = b.match(/^\s*\**Boolean\**\s*:\s*(.+)$/i);
      if (q) kini.pertanyaan = q[1].trim(); else if (um) kini.umum = um[1].trim(); else if (bo) kini.boolean = bo[1].trim().replace(/^`|`$/g, '');
    });
    const lama = p.rencanaRef || [];
    return out.filter((x) => x.pertanyaan || x.boolean).map((x) => { const l = lama.find((y) => y.kode === x.kode && (!R.artikel(p) || y.pertanyaan === x.pertanyaan)); return Object.assign(x, l ? { status: l.status } : {}); });
  };
  // Rencana baru hanya mengganti baris untuk bagian yang ada di jawaban; bagian lain tetap
  R.gabungRencana = (p, baru) => {
    const un = R.unitButuh(p).map((u) => R.kodeUnit(p, u)); const milik = (k) => un.find((s) => R.cocokKode(k, s)) || k; const kena = new Set(baru.map((x) => milik(x.kode))); const urut = (k) => { const i = un.indexOf(milik(k)); return i < 0 ? 999 : i; };
    p.rencanaRef = (p.rencanaRef || []).filter((x) => !kena.has(milik(x.kode))).concat(baru).map((x, i) => [x, i]).sort((a, b) => urut(a[0].kode) - urut(b[0].kode) || a[1] - b[1]).map((x) => x[0]); return p.rencanaRef;
  };
  // Versi longgar: dari rencana bila ada; rencana lama diturunkan dari dua konsep pertama Boolean query
  R.umum = (x) => {
    if (x.umum) return x.umum; const kl = String(x.boolean || '').split(/\s+AND\s+/).map((g) => (g.split(/\s+OR\s+/)[0] || '').replace(/[()"]/g, '').replace(/\*/g, '').trim()).filter(Boolean).slice(0, 2);
    if (kl.length) return `What does research find about ${kl.join(' and ')}?`; return String(x.pertanyaan || '').split(/[,;:]|\s(?:and how|and whether|especially|particularly|in the context of|among)\s/)[0].trim().replace(/\??$/, '?');
  };
  R.tanya = (x) => (x.longgar ? R.umum(x) : x.pertanyaan || R.umum(x));
  R.kandidatGlobal = (p, item, bank) => MAS.pustaka.saran((bank.pustaka || []).filter((r) => MAS.indeks.boleh(p, r, bank)), item.pertanyaan + ' ' + item.boolean.replace(/AND|OR|NOT|[()"*]/g, ' '), p.pustaka, 10).filter((x) => x.skor >= 4).map((x) => x.r);
  // jurnal Scopus (Q1 sampai Q4) yang sudah terbukti ada di pustaka dan paling dekat topiknya: titik awal, bukan pembatas
  R.jurnalSaran = (kueri, bank, n) => { const a = (bank.pustaka || []).filter((r) => MAS.indeks.status(r) === 'scopus' && (r.indeks || {}).jenis !== 'p'); const skor = new Map(); MAS.pustaka.saran(a, kueri, [], 80).forEach((x) => { const j = ((r) => (r.indeks || {}).judul || r.jurnal)(x.r).replace(/\s*\([^)]*\)\s*$/, ''); if (j) skor.set(j, (skor.get(j) || 0) + x.skor); }); const urut = [...skor.entries()].sort((x, y) => y[1] - x[1]); return urut.filter((x) => x[1] >= urut[0][1] * 0.35).slice(0, n || 12).map((x) => x[0]); };
  // Prompt Scite sengaja pendek dan tanpa syarat indeks: syarat panjang membuat Scite tidak menemukan sumber. Penyaringan Scopus terjadi saat impor.
  const EKOR = (k) => `Start the answer with "${k}." and end with a "References:" list in APA 7th style with DOIs.`;
  R.promptSatu = (x) => `${x.kode}. ${R.tanya(x)}\n${EKOR(x.kode)}`;
  R.promptBatch = (items) => (items.length === 1 ? R.promptSatu(items[0]) : `Answer each question separately with peer-reviewed sources.\nStart each answer on a new line with its code exactly as given (for example "${items[0] ? items[0].kode : 'B3.2'}. <question>").\nEnd with one combined "References:" list in APA 7th style with DOIs.\n\n${items.map((x) => `${x.kode}. ${R.tanya(x)}`).join('\n')}`);
  // Pertanyaan susulan: yang belum dicari dulu, lalu versi umum dari yang sudah, bergiliran tiap kali disalin
  R.promptSusulan = (p, u, ke) => {
    const it = R.itemUnit(p, u); const kode = R.kodeUnit(p, u); const a = it.filter((x) => x.status !== 'diimpor').map((x) => ({ kode: x.kode, pertanyaan: R.tanya(x) })).concat(it.filter((x) => !x.longgar).map((x) => ({ kode: x.kode, pertanyaan: R.umum(x) })));
    if (!a.length) a.push({ kode, pertanyaan: `What are the key peer-reviewed studies on ${(p.kartu.topik || p.judul || u.judul).split(/[:.]/)[0].slice(0, 90)}?` }); return R.promptSatu(a[(ke || 0) % a.length]);
  };

  // ---- referensi terpilih untuk prompt draf (pernyataan Scite yang kodenya cocok didahulukan)
  R.untukPrompt = (p, u, bank) => {
    const kode = R.kodeUnit(p, u); const pool = R.pool(p, bank); const ids = u.refPilih || []; const matriks = MAS.konsep.tinjauan(p) && /^(sintesis|hasil|diskusi|simpulan)$/.test(u.kunci); // isinya sudah ada di matriks
    return (matriks ? '- Semua artikel di MATRIKS ARTIKEL boleh disitasi.\n' : '') + ids.map((id) => pool.find((r) => r.id === id)).filter((r) => r && !(matriks && (r.tag || []).includes('telaah'))).map((r) => {
      const st = (r.pernyataan || []).slice().sort((a, b) => (R.cocokKode(b.kode, kode) ? 1 : 0) - (R.cocokKode(a.kode, kode) ? 1 : 0))[0];
      return `- [${r.kunci}] ${r.judul}. ${r.jurnal}${st ? `\n  Temuan (Scite ${st.kode}): ${st.teks.slice(0, 300)}` : ''}`;
    }).join('\n');
  };
})(typeof window !== 'undefined' ? window : globalThis);
