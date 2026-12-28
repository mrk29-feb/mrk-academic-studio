/* ==========================================================================
   MRK ACADEMIC STUDIO: HASIL PENCARIAN SCITE (tanpa AI)
   Mengubah hasil konektor Scite menjadi kandidat, menandai status Scopus dan
   penarikan, mencentang sesuai kuota, lalu menjadi rekaman Pustaka.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const U = MAS.U; const T = MAS.scite = {};
  T.KOLOM = ['doi', 'title', 'year', 'authors', 'journal', 'volume', 'issue', 'page', 'abstract', 'tally', 'editorialNotices', 'fulltextStatus', 'fulltextExcerpts'];
  T.BATAS = 14; // pertanyaan per sekali tekan
  const rapi = (s) => String(s == null ? '' : s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const besar = (s) => s.split(' ').map((w, i) => (i && /^(of|and|in|the|for|on|to|a|an|with|at|by)$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
  T.besar = besar;
  const nama = (s) => U.normal(s).replace(/[^a-z]/g, '');
  // Kalimat temuan dari abstrak: itu yang berguna saat menulis, bukan kalimat pembukanya
  T.temuan = (abstrak) => { const k = U.kalimat(rapi(abstrak)); const t = k.filter((x) => /\b(results?|findings?|find|found|shows?|showed|reveal\w*|indicat\w*|suggest\w*|demonstrat\w*|confirm\w*|conclude\w*)\b/i.test(x)); let s = ''; for (const x of (t.length ? t : k.slice(-2))) { if (s && s.length + x.length > 410) break; s += (s ? ' ' : '') + x; } return s.slice(0, 420); };
  // Jawaban konektor → kandidat ringkas
  T.kandidat = (jawab, kode) => ((jawab && (jawab.hits || jawab.results)) || []).filter((h) => h && h.doi && h.title && h.year).map((h) => {
    const n = (h.editorialNotices || []).map((x) => String((x && x.status) || x).toLowerCase()); const t = h.tally || {}; const ex = (h.fulltextExcerpts || []).map(rapi).filter((x) => x.length > 60).sort((a, b) => (/significan|effect|found|result/i.test(b) ? 1 : 0) - (/significan|effect|found|result/i.test(a) ? 1 : 0))[0] || '';
    return { doi: MAS.pustaka.doiDari(h.doi) || String(h.doi).toLowerCase(), judul: rapi(h.title), tahun: String(h.year), jurnal: rapi(h.journal), volume: rapi(h.volume), isu: rapi(h.issue), halaman: rapi(h.page), penulis: (h.authors || []).map((a) => rapi((a && a.authorName) || a)).filter(Boolean).slice(0, 3), temuan: T.temuan(h.abstract), kutipan: ex.slice(0, 300), dukung: t.supporting || 0, bantah: t.contrasting || 0, sebut: t.mentioning || 0, tarik: n.some((x) => /retract|withdraw/.test(x)), ragu: n.some((x) => /concern/.test(x)), kode: [kode] };
  });
  T.indeks = (k, bank) => { const lama = (bank.pustaka || []).find((r) => r.id === 'doi:' + k.doi); if (lama && MAS.indeks.status(lama)) return { s: MAS.indeks.status(lama), q: MAS.indeks.kuartil(lama) }; if (!bank.sjr || !bank.sjr.t) return { s: '', q: '' }; const x = MAS.indeks.cocokkan({ jurnal: k.jurnal, doi: k.doi, volume: k.volume, apa: '' }, bank.sjr); return { s: x.s, q: x.q || '' }; };
  T.lolos = (p, k, bank) => !k.tarik && (!MAS.indeks.menyaring(p, bank) || k.indeks.s === 'scopus');
  // Gabungkan hasil satu pertanyaan ke daftar; artikel yang sama dari pertanyaan lain cukup ditambah kodenya
  T.gabung = (p, daftar, baru, bank) => { const m = new Map(daftar.map((x) => [x.doi, x])); let n = 0; baru.forEach((k) => { const e = m.get(k.doi); if (e) { k.kode.forEach((z) => { if (!e.kode.includes(z)) e.kode.push(z); }); return; } k.indeks = T.indeks(k, bank); m.set(k.doi, k); daftar.push(k); n++; }); return n; };
  // Centang otomatis: urutan relevansi Scite, cukup untuk kuota bagian ditambah cadangan
  T.centang = (p, daftar, kode, bank) => { const u = MAS.rujukan.unitButuh(p).find((x) => MAS.rujukan.cocokKode(kode, MAS.rujukan.kodeUnit(p, x))); const jml = u ? Math.max(1, MAS.rujukan.itemUnit(p, u).length) : 1; const perlu = (u ? Math.ceil(MAS.rujukan.kuota(p, u, bank) / jml) : 3) + 1; daftar.filter((k) => k.kode[0] === kode && T.lolos(p, k, bank) && !k.ragu).slice(0, perlu).forEach((k) => { k.pilih = true; }); };
  // Kandidat + daftar APA dari Scite → rekaman Pustaka. Tanpa APA, hanya karya dengan daftar penulis yang pasti lengkap.
  T.rekaman = (dipilih, apa) => {
    const baris = new Map(); String(apa || '').split('\n').forEach((b) => { const d = MAS.pustaka.doiDari(b); if (d) baris.set(d, b.trim()); }); const gagal = []; const out = [];
    dipilih.forEach((k) => {
      const b = baris.get(k.doi); let r = b ? MAS.pustaka.uraiAPA(b.replace(/\*/g, '')) : null; const jr = b ? (b.match(/\*([^*]+)\*/) || [])[1] : '';
      if (!r && k.penulis.length && k.penulis.length < 3) { const ps = k.penulis.map((x) => { const w = x.split(' '); return { family: w.pop(), given: w.map((z) => z[0].toUpperCase() + '.').join(' ') }; }); const nm = ps.map((x) => (x.given ? `${x.family}, ${x.given}` : x.family)).join(', & '); r = { penulis: ps, tahun: k.tahun, apaAsli: `${nm} (${k.tahun}). ${k.judul}. ${besar(k.jurnal)}${k.volume ? `, ${k.volume}${k.isu ? `(${k.isu})` : ''}` : ''}${k.halaman ? `, ${k.halaman}` : ''}. https://doi.org/${k.doi}` }; }
      if (!r) { gagal.push(k); return; }
      const teks = [k.temuan, k.kutipan].filter(Boolean); const ps = []; k.kode.forEach((z) => teks.forEach((t) => ps.push({ kode: z, teks: t })));
      const x = { id: 'doi:' + k.doi, doi: k.doi, penulis: r.penulis, tahun: r.tahun, akhiran: '', judul: k.judul, jurnal: jr || besar(k.jurnal), volume: k.volume, isu: k.isu, halaman: k.halaman, apa: r.apaAsli.replace(/\((\d{4})[a-z]?\)/, '($1)'), alias: [nama(r.penulis[0].family) + r.tahun], pernyataan: ps, kode: k.kode.slice(), tag: [], teoriBesar: false, sumber: 'Scite', scite: { dukung: k.dukung, bantah: k.bantah, sebut: k.sebut }, diverifikasi: U.tanggal(), dipakai: [] };
      x.kunci = MAS.pustaka.kunciSitasi(x); out.push(x);
    });
    return { rekaman: out, gagal };
  };
  // Pertanyaan yang dijalankan sekali tekan: semua yang belum dicari dan tidak menunggu hasil
  T.antrean = (p) => { const R = MAS.rujukan; return (p.rencanaRef || []).filter((x) => { if (x.status === 'diimpor' || x.dicari) return false; const u = R.unitButuh(p).find((z) => R.cocokKode(x.kode, R.kodeUnit(p, z))); return !u || !R.menungguHasil(p, u); }); };
})(typeof window !== 'undefined' ? window : globalThis);
