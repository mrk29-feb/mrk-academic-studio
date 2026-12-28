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
      const sum = butuh.reduce((s, x) => s + (x.target || 500), 0) || 1;
      return Math.max(2, Math.round(total * (u.target || 500) / sum));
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
    const nilai = new Map(a.map((r) => [r.id, []])); un.forEach((u) => { const it = (p.rencanaRef || []).find((x) => x.kode === R.kodeUnit(p, u)); const q = [it ? it.pertanyaan + ' ' + it.boolean.replace(/AND|OR|NOT|[()"*]/g, ' ') : '', u.outline].join(' ').trim() || u.judul; const h = MAS.pustaka.saran(a, q, [], a.length); const maks = h.length ? h[0].skor : 1; h.forEach((x) => nilai.get(x.r.id).push({ kode: R.kodeUnit(p, u), skor: x.skor / Math.sqrt(maks) })); });
    return a.map((r) => { const s = nilai.get(r.id).sort((x, y) => y.skor - x.skor)[0]; return { r, kode: s ? s.kode : '' }; });
  };

  // ---- peta cakupan
  R.cakupan = (p, bank) => {
    const pool = R.pool(p, bank); const semua = R.semua(p, bank);
    return R.unitButuh(p).map((u) => {
      const kode = R.kodeUnit(p, u); const tersedia = pool.filter((r) => R.kodeRef(p, r).some((k) => R.cocokKode(k, kode))).length;
      const dipakai = u.draf ? MAS.pustaka.periksa(u.draf, semua).dipakai.length : 0; const tersaring = semua.filter((r) => !pool.includes(r) && R.kodeRef(p, r).some((k) => R.cocokKode(k, kode))).length; const kuota = R.kuota(p, u, bank);
      return { u, kode, kuota, tersedia, tersaring, dipilih: (u.refPilih || []).filter((id) => pool.some((r) => r.id === id)).length, dipakai, status: tersedia >= kuota ? 'cukup' : (tersedia ? 'kurang' : 'kosong') };
    });
  };

  R.namaUnit = (p, u) => { const ind = u.induk && p.unit.find((x) => x.id === u.induk); return ind ? `Bab ${u.nomorBab || ''} ${ind.judul}: ${u.judul}` : u.judul; };

  // ---- rencana referensi (pertanyaan terarah + Boolean query dari Claude)
  R.promptRencana = (p, bank, tim) => {
    const units = R.unitButuh(p);
    const daftar = units.map((u) => `### ${R.kodeUnit(p, u)} | ${R.namaUnit(p, u)}${u.outline ? '\n' + u.outline.slice(0, 300) : ''}`).join('\n');
    const isi = units.slice(0, 2).map((u) => `### ${R.kodeUnit(p, u)}\nPertanyaan: <satu pertanyaan terarah berbahasa Inggris untuk Scite Assistant>\nBoolean: <Boolean query untuk Scite/ScienceDirect>`).join('\n') + '\n...';
    return `MODE DASHBOARD | MRK Academic Studio | Project: ${MAS.prompt.PROJECT[p.jenis] || ''}\nTugas: Susun rencana pencarian referensi Scite, SATU kebutuhan per bagian di bawah (pakai kodenya persis).\n\n${MAS.prompt.kartu(p, tim)}\n${p.ringkasan ? '\nRINGKASAN PROYEK (dikunci)\n' + p.ringkasan + '\n' : ''}\nBAGIAN YANG BUTUH REFERENSI\n${daftar}\n\nKETENTUAN\n- Pertanyaan harus spesifik pada klaim yang akan didukung di bagian itu, bukan topik umum.\n- Boolean query memakai AND/OR, tanda kutip untuk frasa, dan wildcard (*) bila perlu.\n- Jangan menyebut judul artikel atau penulis tertentu.\n\nFORMAT JAWABAN\nTulis seluruh jawaban di antara dua penanda berikut, tanpa teks lain di luar penanda:\n${U.MULAI}\n${isi}\n${U.SELESAI}\n`;
  };
  R.uraiRencana = (teks, p) => {
    const t = U.bacaJawaban(teks).teks; const out = []; let kini = null;
    t.split('\n').forEach((b) => {
      const m = b.match(/^#{2,4}\s*([A-Z]\d*(?:\.\d+)?)\b/);
      if (m) { kini = { kode: m[1], pertanyaan: '', boolean: '', status: 'belum' }; out.push(kini); return; }
      if (!kini) return; const q = b.match(/^\s*(Pertanyaan|Question)\s*:\s*(.+)$/i); const bo = b.match(/^\s*Boolean\s*:\s*(.+)$/i);
      if (q) kini.pertanyaan = q[2].trim(); else if (bo) kini.boolean = bo[1].trim().replace(/^`|`$/g, '');
    });
    const lama = p.rencanaRef || [];
    return out.filter((x) => x.pertanyaan || x.boolean).map((x) => { const l = lama.find((y) => y.kode === x.kode); return Object.assign(x, l ? { status: l.status } : {}); });
  };
  R.kandidatGlobal = (p, item, bank) => MAS.pustaka.saran((bank.pustaka || []).filter((r) => MAS.indeks.boleh(p, r, bank)), item.pertanyaan + ' ' + item.boolean.replace(/AND|OR|NOT|[()"*]/g, ' '), p.pustaka, 10).filter((x) => x.skor >= 4).map((x) => x.r);
  const SCOPUS = ' Use only articles published in journals indexed in Scopus; any quartile from Q1 to Q4 is acceptable. Do not use preprints or national and local journals that are not indexed in Scopus.';
  // jurnal Scopus (Q1 sampai Q4) yang sudah terbukti ada di pustaka dan paling dekat topiknya: titik awal, bukan pembatas
  R.jurnalSaran = (kueri, bank, n) => { const a = (bank.pustaka || []).filter((r) => MAS.indeks.status(r) === 'scopus' && (r.indeks || {}).jenis !== 'p'); const skor = new Map(); MAS.pustaka.saran(a, kueri, [], 80).forEach((x) => { const j = ((r) => (r.indeks || {}).judul || r.jurnal)(x.r).replace(/\s*\([^)]*\)\s*$/, ''); if (j) skor.set(j, (skor.get(j) || 0) + x.skor); }); const urut = [...skor.entries()].sort((x, y) => y[1] - x[1]); return urut.filter((x) => x[1] >= urut[0][1] * 0.35).slice(0, n || 12).map((x) => x[0]); };
  const kalimatJurnal = (j) => (j.length >= 3 ? ` Journals such as ${j.join('; ')} are good starting points, but do not limit the search to them.` : '');
  R.promptBatch = (items, scopus, bank) => `Please answer each of the following questions separately, citing peer-reviewed sources.${scopus ? SCOPUS + (bank ? kalimatJurnal(R.jurnalSaran(items.map((x) => x.pertanyaan + ' ' + x.boolean).join(' '), bank)) : '') : ''}\nStart each answer on a new line with its code exactly as given (for example "${items[0] ? items[0].kode : 'B3.2'}. <question>").\nAfter all answers, give one combined list headed "References:" in APA 7th style, each entry with its DOI.\n\n${items.map((x) => `${x.kode}. ${x.pertanyaan}`).join('\n')}`;
  R.promptSusulan = (p, u, bank) => {
    const kode = R.kodeUnit(p, u); const it = (p.rencanaRef || []).find((x) => x.kode === kode); const ada = R.kandidat(p, u, bank).terpetakan; const semua = R.semua(p, bank).filter((r) => R.kodeRef(p, r).some((k) => R.cocokKode(k, kode)));
    return `${kode}. ${it && it.pertanyaan ? it.pertanyaan : 'Find peer-reviewed evidence for: ' + u.judul + (u.outline ? ' (' + u.outline.replace(/\n/g, '; ').slice(0, 200) + ')' : '')}\nI need ${Math.max(1, R.kuota(p, u, bank) - ada.length)} additional sources that are NOT in this list: ${semua.map((r) => r.kunci).join('; ') || '-'}.${p.jenis === 'artikel' && p.kartu.saringScopus !== false ? SCOPUS + kalimatJurnal(R.jurnalSaran([it ? it.pertanyaan + ' ' + it.boolean : '', u.judul, u.outline, p.judul].join(' '), bank)) : ''}\nStart the answer with the code "${kode}." and finish with a "References:" list in APA 7th style with DOIs.${it && it.boolean ? '\nBoolean query (for database search): ' + it.boolean : ''}`;
  };

  // ---- referensi terpilih untuk prompt draf (pernyataan Scite yang kodenya cocok didahulukan)
  R.untukPrompt = (p, u, bank) => {
    const kode = R.kodeUnit(p, u); const pool = R.pool(p, bank); const ids = u.refPilih || [];
    return ids.map((id) => pool.find((r) => r.id === id)).filter(Boolean).map((r) => {
      const st = (r.pernyataan || []).slice().sort((a, b) => (R.cocokKode(b.kode, kode) ? 1 : 0) - (R.cocokKode(a.kode, kode) ? 1 : 0))[0];
      return `- [${r.kunci}] ${r.judul}. ${r.jurnal}${st ? `\n  Temuan (Scite ${st.kode}): ${st.teks.slice(0, 300)}` : ''}`;
    }).join('\n');
  };
})(typeof window !== 'undefined' ? window : globalThis);
