/* ==========================================================================
   MRK ACADEMIC STUDIO: PUSTAKA REFERENSI (tanpa AI)
   Impor output Scite, satukan entri ganda per DOI, perbaiki akhiran a/b palsu,
   simpan pernyataan per kode pertanyaan (I1, M2, ...), periksa sitasi di naskah,
   format daftar pustaka (APA 7 / Emerald), saran referensi dari Pustaka Global.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const U = MAS.U;
  const P = MAS.pustaka = {};

  const nama = (s) => U.normal(s).replace(/[^a-z]/g, '');
  P.doiDari = (s) => { const m = String(s || '').match(/10\.\d{4,9}\/[^\s"<>]+/i); return m ? m[0].replace(/[.,;)]+$/, '').toLowerCase() : ''; };

  // Urai satu entri APA
  P.uraiAPA = (s0) => {
    const s = String(s0 || '').replace(/\s+/g, ' ').trim();
    const m = s.match(/^(.+?)\s\((\d{4})([a-z])?(?:,[^)]*)?\)\.\s(.+)$/);
    if (!m) return null;
    const penulisStr = m[1], tahun = m[2], akhiran = m[3] || '', sisa = m[4];
    const mj = sisa.match(/^(.+?[.?!])\s(.+)$/);
    let judul = sisa, sumber = '';
    if (mj) { judul = mj[1].replace(/\.$/, ''); sumber = mj[2]; }
    const doi = P.doiDari(s);
    sumber = sumber.replace(/https?:\/\/\S+/g, '').replace(/\bdoi:\s*\S+/i, '').trim().replace(/\.$/, '');
    const ms = sumber.match(/^(.+?),\s*(\d+)(?:\s*\(([^)]+)\))?(?:,\s*([\w–-]+(?:[–-][\w]+)?))?/);
    const jurnal = ms ? ms[1] : sumber.split(',')[0];
    const penulis = [];
    const re = /([^,&]+?),\s((?:[A-ZÀ-Ž][a-z]?\.(?:\s?-?[A-ZÀ-Ž]\.)*\s?)+)/g; let a;
    const ps = penulisStr.replace(/\s&\s/g, ', ').replace(/,\s*,/g, ',');
    while ((a = re.exec(ps))) penulis.push({ family: a[1].replace(/^,?\s*(and\s)?/, '').trim(), given: a[2].trim() });
    if (!penulis.length) penulis.push({ family: penulisStr.split(',')[0].trim(), given: '' });
    return { penulis, tahun, akhiranAsli: akhiran, judul, jurnal: (jurnal || '').trim(), volume: ms ? ms[2] : '', isu: ms ? (ms[3] || '') : '', halaman: ms ? (ms[4] || '') : '', doi, apaAsli: s };
  };

  P.kunciSitasi = (r) => {
    const f = r.penulis.map((x) => x.family);
    const thn = r.tahun + (r.akhiran || '');
    if (f.length === 1) return `${f[0]}, ${thn}`;
    if (f.length === 2) return `${f[0]} & ${f[1]}, ${thn}`;
    return `${f[0]} et al., ${thn}`;
  };
  P.idRef = (r) => r.doi ? 'doi:' + r.doi : 'ttl:' + nama(r.judul).slice(0, 60) + r.tahun;

  // ------------------------------------------------------------------
  // Ekstrak sitasi di teks: kembalikan [{nama, tahun, akhiran, teks}]
  // ------------------------------------------------------------------
  const BUKAN_NAMA = /^(January|February|March|April|May|June|July|August|September|October|November|December|Januari|Februari|Maret|Mei|Juni|Juli|Agustus|Oktober|Desember|Table|Tabel|Figure|Gambar|Section|Model|Panel|Appendix|Equation|Version|Stata|SmartPLS|SPSS|EViews|Hypothesis|Hipotesis|H\d+)\b/;
  P.sitasiDiTeks = (teks) => {
    const out = []; const t = String(teks || '');
    const reKurung = /\(([^()]*?\b\d{4}[a-z]?\b[^()]*?)\)/g; let m;
    while ((m = reKurung.exec(t))) {
      const isi = m[1];
      if (!/[A-Za-zÀ-ž]{2,}/.test(isi.replace(/\d{4}/g, ''))) continue;
      isi.split(';').forEach((bag) => {
        const b = bag.replace(/^\s*(e\.g\.,?|see|cf\.|lihat|misalnya)\s*/i, '').trim();
        const mn = b.match(/^([A-ZÀ-Ž][\p{L}'’-]+(?:\s(?:de|van|der|von|da|del)\s[\p{L}'’-]+)?)/u);
        if (!mn || BUKAN_NAMA.test(b)) return; const utuh = (b.match(/^(.+?)(?=,?\s*(?:et al\.?|\d{4}|n\.d\.)|,\s|\s&|\sand\s|\sdan\s)/) || [])[1] || mn[1];
        const thn = b.match(/\b(\d{4})([a-z])?\b/g) || [];
        thn.forEach((y) => { const mm = y.match(/(\d{4})([a-z])?/); out.push({ nama: mn[1], calon: [mn[1], utuh.trim()], tahun: mm[1], akhiran: mm[2] || '', teks: '(' + isi + ')' }); });
      });
    }
    // Narasi: "Smith (2020)", "Smith and Lee (2020)", "Hair, Risher, Sarstedt, and Ringle (2019)", "World Bank (2020)"
    const NM = "[A-ZÀ-Ž][\\p{L}'’-]+(?:\\s(?:de|van|der|von|da|del|bin|al)(?=\\s))*(?:\\s[A-ZÀ-Ž][\\p{L}'’-]+)*"; const reNarasi = new RegExp(`(${NM}(?:,\\s${NM})*)(?:,?\\s(?:and|&|dan)\\s(${NM}))?(?:,?\\s(?:et al\\.?|dkk\\.?|and colleagues))?(?:[’']s?)?\\s\\((\\d{4})([a-z])?(?:,\\s*(?:pp?|hlm)\\.[^)]*)?\\)`, 'gu');
    while ((m = reNarasi.exec(t))) { const a = m[1].split(/,\s/).map((x) => x.replace(/[’']s$/, '').trim()); const cl = []; a.forEach((x) => { cl.push(x); const w = x.split(' '); if (w.length > 1) { cl.push(w[w.length - 1]); cl.push(w.slice(1).join(' ')); } }); const akhir = a[a.length - 1].split(' ').pop(); out.push({ nama: a.length > 1 ? a[0] : akhir, calon: [...new Set(cl)], tahun: m[3], akhiran: m[4] || '', teks: m[0] }); }
    return out;
  };

  // ------------------------------------------------------------------
  // IMPOR SCITE: teks penuh (dari DOCX/TXT) → {rekaman[], perbaikan[], statistik}
  // ------------------------------------------------------------------
  // Baris pembuka jawaban → {kode, sisa}. sah: kode yang memang ada di proyek (artikel memakai satu huruf: I, L, M, R, D).
  P.bacaKode = (x, sah, tanya) => {
    const angka = x.match(/^([A-Z]\d+\.\d+)[.:]\s+(.*)$/) || x.match(/^([A-Z]\d+)\.\s+(.*)$/); if (angka) return { kode: angka[1], sisa: angka[2] }; if (!sah || !sah.length) return null;
    const judul = /^(#{1,6}\s|\*\*|__)/.test(x); const b = x.replace(/^#{1,6}\s*/, '').replace(/\*\*|__/g, '').replace(/^(?:\d+[.)]\s+|[-•]\s+)/, '').replace(/^(?:question|section|code|kode|bagian|pertanyaan)\s+/i, '').trim();
    const m = b.match(/^[([]?([A-Z]\d*(?:\.\d+)?)(?:[)\]]\s*[.:–-]?|\s*[.:–-])(?:\s+(.*))?$/) || b.match(/^[([]?([A-Z]\d*(?:\.\d+)?)[)\]]?$/); if (!m || !sah.includes(m[1])) return null; const sisa = (m[2] || '').trim(); if (!sisa) return { kode: m[1], sisa };
    if (/^[A-Z]\.\s/.test(sisa)) return null; // "D. H. Lawrence": inisial nama
    const w = new Set(U.normal((tanya || {})[m[1]] || '').match(/[a-z]{4,}/g) || []); const k = [...new Set(U.normal(sisa).match(/[a-z]{4,}/g) || [])]; if (w.size && k.length && k.filter((z) => w.has(z)).length / Math.min(k.length, w.size) >= 0.5) return { kode: m[1], sisa };
    if (/^[A-Z][\p{L}'’-]+(?:\s+(?:et al\.?|and|&)[^(]*)?,?\s*\(?\d{4}/u.test(sisa)) return null; // "R. Smith (2020) menemukan"
    return judul || /\?\W*$/.test(sisa) || (sisa.length < 200 && !P.sitasiDiTeks(sisa).length) ? { kode: m[1], sisa } : null;
  };
  P.imporScite = (teks, label, kodeDefault, opsi) => {
    const sah = (opsi || {}).sah || null; const tanya = (opsi || {}).tanya || null; const kodeBaris = (x) => P.bacaKode(x, sah, tanya);
    const t = String(teks || '').replace(/\r/g, '');
    const baris = t.split('\n');
    // 1) entri referensi: semua baris setelah judul "References"/"Daftar Pustaka" yang terurai sebagai APA
    const entri = []; let diRef = false;
    for (const b of baris) {
      const x = b.trim();
      if (/^(references|reference list|daftar pustaka|referensi)\s*:?\s*$/i.test(x) || /^references\s*:/i.test(x)) { diRef = true; const sisa = x.replace(/^references\s*:\s*/i, ''); if (sisa) { const r = P.uraiAPA(sisa); if (r) entri.push(r); } continue; }
      if (diRef) { const r = P.uraiAPA(x); if (r) entri.push(r); else if (kodeBaris(x)) diRef = false; }
    }
    // 2) satukan per DOI (atau judul)
    const peta = new Map(); const aliasKe = {}; let ganda = 0;
    entri.forEach((r) => {
      const id = P.idRef(r);
      const kAsli = nama(r.penulis[0].family) + r.tahun + r.akhiranAsli;
      if (!peta.has(id)) peta.set(id, Object.assign({}, r, { id, akhiran: '', alias: [kAsli] }));
      else { ganda++; const e = peta.get(id); if (!e.alias.includes(kAsli)) e.alias.push(kAsli); }
      aliasKe[kAsli] = id;
    });
    // 3) tetapkan akhiran a/b hanya bila memang ada >1 karya berbeda (penulis pertama + tahun sama)
    const grup = {};
    for (const r of peta.values()) { const g = nama(r.penulis[0].family) + r.tahun + (r.penulis.length > 2 ? '+' : r.penulis.length); (grup[g] = grup[g] || []).push(r); }
    const perbaikan = [];
    Object.values(grup).forEach((arr) => {
      if (arr.length > 1) arr.sort((a, b) => a.judul.localeCompare(b.judul)).forEach((r, i) => { r.akhiran = String.fromCharCode(97 + i); });
      arr.forEach((r) => {
        r.alias.forEach((al) => { const suf = al.replace(/^.*\d{4}/, ''); if (suf !== r.akhiran) perbaikan.push({ dari: `${r.penulis[0].family} ${r.tahun}${suf}`, ke: `${r.penulis[0].family} ${r.tahun}${r.akhiran}`, alasan: suf && !r.akhiran ? 'akhiran palsu (entri ganda dari karya yang sama)' : 'akhiran disesuaikan' }); });
      });
    });
    // 4) pernyataan per kode pertanyaan
    let kode = ''; let judulKode = {}; let jumlahPernyataan = 0;
    const idxSitasi = {};
    for (const r of peta.values()) r.alias.forEach((al) => { idxSitasi[al] = r.id; idxSitasi[nama(r.penulis[0].family) + r.tahun] = idxSitasi[nama(r.penulis[0].family) + r.tahun] || r.id; });
    diRef = false;
    for (const b of baris) {
      const x = b.trim(); if (!x) continue;
      const mk = kodeBaris(x);
      if (mk) { kode = mk.kode; judulKode[kode] = mk.sisa.slice(0, 160); diRef = false; if (!sah || !P.sitasiDiTeks(mk.sisa).length) continue; }
      if (/^references\s*:?/i.test(x)) { diRef = true; continue; }
      if (diRef) continue;
      const sit = P.sitasiDiTeks(x);
      sit.forEach((s) => {
        const id = [s.nama].concat(s.calon || []).map((z) => idxSitasi[nama(z) + s.tahun + s.akhiran] || idxSitasi[nama(z) + s.tahun]).find(Boolean);
        const r = id && peta.get(id); if (!r) return;
        r.pernyataan = r.pernyataan || [];
        if (r.pernyataan.filter((p) => p.kode === (kode || kodeDefault || '-')).length < 4 && !r.pernyataan.some((p) => p.teks === x.slice(0, 420))) { r.pernyataan.push({ kode: kode || kodeDefault || '-', teks: x.slice(0, 420) }); jumlahPernyataan++; }
      });
    }
    const rekaman = [...peta.values()].map((r) => ({
      id: r.id, doi: r.doi, penulis: r.penulis, tahun: r.tahun, akhiran: r.akhiran, judul: r.judul, jurnal: r.jurnal, volume: r.volume, isu: r.isu, halaman: r.halaman,
      apa: r.apaAsli.replace(/\((\d{4})[a-z]?\)/, `($1${r.akhiran})`), kunci: P.kunciSitasi(r), alias: r.alias,
      pernyataan: r.pernyataan || [], kode: [...new Set((r.pernyataan || []).map((p) => p.kode).concat(kodeDefault && !(r.pernyataan || []).length ? [kodeDefault] : []))].filter((k) => k && k !== '-'), tag: [], teoriBesar: false,
      sumber: label || 'scite', diverifikasi: U.tanggal(), dipakai: []
    }));
    return { rekaman, perbaikan, judulKode, statistik: { entri: entri.length, unik: rekaman.length, ganda, pernyataan: jumlahPernyataan } };
  };

  // Gabungkan rekaman baru ke pustaka (array) tanpa duplikat; kembalikan jumlah baru
  P.gabung = (pustaka, baru) => {
    const idx = new Map(pustaka.map((r) => [r.id, r])); let n = 0;
    baru.forEach((r) => {
      const e = idx.get(r.id);
      if (!e) { pustaka.push(r); idx.set(r.id, r); n++; return; }
      (r.pernyataan || []).forEach((p) => { const q = e.pernyataan.find((z) => z.teks === p.teks); if (!q) e.pernyataan.push(p); else if (q.kode === '-' && p.kode !== '-') q.kode = p.kode; });
      e.kode = [...new Set([...(e.kode || []), ...(r.kode || [])])];
      e.alias = [...new Set([...(e.alias || []), ...(r.alias || [])])];
      e.diverifikasi = r.diverifikasi || e.diverifikasi;
      if (r.indeksManual && !e.indeksManual) e.indeksManual = r.indeksManual; if (r.indeks && !e.indeks) e.indeks = r.indeks;
    });
    // akhiran ulang lintas pustaka
    const grup = {};
    pustaka.forEach((r) => { const g = nama(r.penulis[0].family) + r.tahun + (r.penulis.length > 2 ? '+' : r.penulis.length); (grup[g] = grup[g] || []).push(r); });
    Object.values(grup).forEach((arr) => {
      arr.sort((a, b) => a.judul.localeCompare(b.judul)).forEach((r, i) => { r.akhiran = arr.length > 1 ? String.fromCharCode(97 + i) : ''; r.kunci = P.kunciSitasi(r); r.apa = r.apa.replace(/\((\d{4})[a-z]?\)/, `($1${r.akhiran})`); });
    });
    return n;
  };

  // ------------------------------------------------------------------
  // PERIKSA SITASI naskah terhadap kumpulan proyek
  // ------------------------------------------------------------------
  P.periksa = (teks, kumpulan) => {
    const temuan = []; const sit = P.sitasiDiTeks(teks);
    const idx = {};
    (kumpulan || []).forEach((r) => {
      const n = nama(r.penulis[0].family);
      idx[n + r.tahun + (r.akhiran || '')] = r; if (!idx[n + r.tahun]) idx[n + r.tahun] = r;
      (r.alias || []).forEach((a) => { idx[a] = idx[a] || r; });
      // izinkan penulis kedua untuk "A & B"
    });
    const dipakai = new Set();
    sit.forEach((s) => {
      const r = [s.nama].concat(s.calon || []).map((z) => nama(z) + s.tahun).map((k) => idx[k + s.akhiran] || idx[k]).find(Boolean);
      if (!r) { temuan.push({ tingkat: 'merah', kode: 'sitasi-luar', pesan: `Sitasi "${s.nama}, ${s.tahun}${s.akhiran}" tidak ada di kumpulan referensi proyek.`, cuplikan: s.teks, saran: 'Tambahkan ke kumpulan (bila memang dari Scite) atau ganti sitasinya.' }); return; }
      dipakai.add(r.id);
      if ((r.akhiran || '') !== s.akhiran) temuan.push({ tingkat: 'kuning', kode: 'akhiran', pesan: `Akhiran tahun tidak cocok: tertulis ${s.tahun}${s.akhiran}, seharusnya ${s.tahun}${r.akhiran || ''}.`, cuplikan: s.teks, saran: `Ganti menjadi ${r.kunci}.` });
    });
    return { temuan, dipakai: [...dipakai], jumlahSitasi: sit.length };
  };

  // ------------------------------------------------------------------
  // FORMAT DAFTAR PUSTAKA
  // ------------------------------------------------------------------
  const inisialRapat = (g) => g.replace(/\s+/g, '');
  P.format = (r, gaya) => {
    if (gaya === 'Vancouver') { const nm = (r.penulis || []).map((p) => `${p.family}${p.given ? ' ' + p.given.replace(/[^\p{Lu}]/gu, '') : ''}`); return `${nm.slice(0, 6).join(', ')}${nm.length > 6 ? ', et al' : ''}. ${r.judul}. ${r.jurnal}. ${r.tahun}${r.volume ? `;${r.volume}${r.isu ? `(${r.isu})` : ''}` : ''}${r.halaman ? `:${r.halaman}` : ''}.${r.doi ? ` https://doi.org/${r.doi}` : ''}`.replace(/\.\./g, '.'); }
    if (gaya === 'Emerald' && r.penulis && r.penulis[0].given) {
      const nm = r.penulis.map((p) => `${p.family}, ${inisialRapat(p.given)}`);
      const daftar = nm.length > 1 ? nm.slice(0, -1).join(', ') + ' and ' + nm[nm.length - 1] : nm[0];
      let s = `${daftar} (${r.tahun}${r.akhiran || ''}), “${r.judul}”, ${r.jurnal}`;
      if (r.volume) s += `, Vol. ${r.volume}`;
      if (r.isu) s += ` No. ${r.isu}`;
      if (r.halaman) s += `, ${/^\d/.test(r.halaman) && /[–-]/.test(r.halaman) ? 'pp. ' + r.halaman.replace('–', '-') : r.halaman}`;
      if (r.doi) s += `, doi: ${r.doi}`;
      return s + '.';
    }
    let s = r.apa || '';
    if (r.doi && !/doi\.org/i.test(s)) s = s.replace(/\.?\s*$/, `. https://doi.org/${r.doi}`);
    return s;
  };
  // Sitasi bernomor menurut urutan kemunculan: (Smith, 2020; Lee, 2021) menjadi [1,2]; Smith (2020) menjadi Smith [1]
  P.penomor = (pool) => {
    const urut = []; const no = (id) => { let i = urut.indexOf(id); if (i < 0) { urut.push(id); i = urut.length - 1; } return i + 1; };
    const ubah = (teks) => {
      const t = String(teks || ''); const kena = []; let m; const re = /\(([^()]*?\b\d{4}[a-z]?\b[^()]*?)\)/g;
      while ((m = re.exec(t))) { if (!/[A-Za-zÀ-ž]{2,}/.test(m[1])) continue; const ids = m[1].split(';').map((x) => P.periksa(`(${x.trim()})`, pool).dipakai); if (ids.length && ids.every((x) => x.length)) kena.push({ i: m.index, n: m[0].length, ids: [].concat(...ids), depan: '' }); }
      let dari = 0; P.sitasiDiTeks(t).filter((s) => !s.teks.startsWith('(')).forEach((s) => { const i = t.indexOf(s.teks, dari); if (i < 0) return; dari = i + s.teks.length; const id = P.periksa(s.teks, pool).dipakai; if (id.length) kena.push({ i, n: s.teks.length, ids: id, depan: s.teks.replace(/\s*\(\d{4}[a-z]?[^)]*\)$/, ' ') }); });
      let out = '', k = 0; kena.sort((a, b) => a.i - b.i).forEach((x) => { if (x.i < k) return; out += t.slice(k, x.i) + x.depan + '[' + [...new Set(x.ids.map(no))].sort((a, b) => a - b).join(',') + ']'; k = x.i + x.n; }); return out + t.slice(k);
    };
    return { ubah, daftar: () => urut.map((id, i) => `[${i + 1}] ` + P.format(pool.find((r) => r.id === id), 'Vancouver')) };
  };
  P.daftar = (kumpulan, idDipakai, gaya) => {
    const set = idDipakai ? new Set(idDipakai) : null;
    return (kumpulan || []).filter((r) => !set || set.has(r.id))
      .sort((a, b) => U.normal(a.penulis[0].family).localeCompare(U.normal(b.penulis[0].family)) || a.tahun.localeCompare(b.tahun) || (a.akhiran || '').localeCompare(b.akhiran || ''))
      .map((r) => P.format(r, gaya));
  };

  // ------------------------------------------------------------------
  // SARAN dari Pustaka Global berdasarkan kata kunci proyek (tanpa AI)
  // ------------------------------------------------------------------
  const BERHENTI = new Set('the of and in on for to a an with by from at as is are be this that its their using based evidence study analysis effect effects role yang dan di ke dari untuk pada dengan dalam atau terhadap sebagai'.split(' '));
  const token = (s) => U.normal(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !BERHENTI.has(w));
  P.saran = (pustaka, kueri, kecuali, batas) => {
    const q = new Set(token(kueri)); if (!q.size) return [];
    const ex = new Set(kecuali || []);
    return (pustaka || []).filter((r) => !ex.has(r.id)).map((r) => {
      const teks = [r.judul, r.jurnal, (r.tag || []).join(' '), (r.pernyataan || []).map((p) => p.teks).join(' ').slice(0, 1500)].join(' ');
      const tk = token(teks); let skor = 0; const kena = new Set();
      tk.forEach((w) => { if (q.has(w)) { skor += 1; kena.add(w); } });
      token(r.judul).forEach((w) => { if (q.has(w)) skor += 3; });
      return { r, skor, kena: [...kena].slice(0, 6) };
    }).filter((x) => x.skor > 2).sort((a, b) => b.skor - a.skor).slice(0, batas || 25);
  };

  // Ringkas kumpulan untuk prompt (dibatasi agar konteks Claude tidak penuh)
  P.untukPrompt = (kumpulan, kodeRelevan, batasEntri) => {
    const rel = (kumpulan || []).filter((r) => !kodeRelevan || !kodeRelevan.length || r.teoriBesar || (r.kode || []).some((k) => kodeRelevan.some((c) => k.startsWith(c))) || !(r.kode || []).length);
    return rel.slice(0, batasEntri || 60).map((r) => {
      const p = (r.pernyataan || [])[0];
      return `- [${r.kunci}] ${r.judul}. ${r.jurnal}${r.teoriBesar ? ' (teori besar)' : ''}${p ? `\n  Temuan (Scite ${p.kode}): ${p.teks.slice(0, 260)}` : ''}`;
    }).join('\n');
  };
})(typeof window !== 'undefined' ? window : globalThis);
