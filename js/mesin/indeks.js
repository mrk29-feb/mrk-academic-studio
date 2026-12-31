/* ==========================================================================
   MRK ACADEMIC STUDIO: STATUS SCOPUS REFERENSI (tanpa AI)
   Mencocokkan nama jurnal dengan daftar SCImago (SJR), yang isinya jurnal terindeks
   Scopus. Yang meragukan diberi label "belum pasti", tidak ditebak.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const U = MAS.U;
  const I = MAS.indeks = {};
  I.LABEL = { scopus: 'Scopus', bukan: 'Bukan Scopus', buku: 'Buku / sumber resmi', belum: 'Belum pasti' };
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&amp;|&/g, ' and ').replace(/['’`]/g, '').replace(/[^a-z0-9()]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^the /, '');
  const rapat = (s) => norm(s).replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  const dasar = (s) => norm(s).replace(/\([^)]*\)/g, ' ').replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  I.norm = rapat;

  // CSV bertanda kutip; pemisah ditebak dari baris judul
  const csv = (t) => {
    const awal = t.slice(0, t.indexOf('\n') < 0 ? t.length : t.indexOf('\n')); const sep = [';', '\t', ','].sort((a, b) => awal.split(b).length - awal.split(a).length)[0];
    const out = []; let r = [], s = '', kutip = false;
    for (let i = 0; i < t.length; i++) { const c = t[i]; if (kutip) { if (c === '"') { if (t[i + 1] === '"') { s += '"'; i++; } else kutip = false; } else s += c; } else if (c === '"') kutip = true; else if (c === sep) { r.push(s); s = ''; } else if (c === '\n') { r.push(s.replace(/\r$/, '')); out.push(r); r = []; s = ''; } else s += c; }
    if (s || r.length) { r.push(s); out.push(r); } return out;
  };
  // Hasil: daftar ringkas {tahun, nama, n, t}; satu baris = judul \t kuartil \t negara \t jenis \t penerbit
  // v2: untuk bidang sosial, ekonomi, dan lintas ilmu ditambah \t open access \t jumlah artikel \t kategori
  const LUAS = /business|econom|social|decision|multidisciplinary|environmental|psycholog|computer/i;
  I.uraiDaftar = (baris, nama) => {
    if (typeof baris === 'string') baris = csv(baris.replace(/^\uFEFF/, '')); const h = (baris[0] || []).map((x) => String(x).trim()); const kol = (re) => h.findIndex((x) => re.test(x));
    const k = { j: kol(/^title$/i), q: kol(/best quartile/i), sjr: kol(/^sjr$/i), n: kol(/^country$/i), y: kol(/^type$/i), p: kol(/^publisher$/i), oa: kol(/^open access$/i), od: kol(/diamond/i), dok: kol(/^total docs\. \(20\d\d\)/i), c: kol(/^categories$/i), a: kol(/^areas$/i) };
    if (k.j < 0 || k.sjr < 0 || k.q < 0) return null; const bersih = (x) => String(x == null ? '' : x).replace(/[\t\n\r]+/g, ' ').trim(); const ada = new Set(); const out = [];
    baris.slice(1).forEach((r) => { const j = bersih(r[k.j]); if (!j) return; const q = (bersih(r[k.q]).match(/Q[1-4]/) || [''])[0]; const y = bersih(r[k.y]); const b = [j, q, bersih(r[k.n]), /conference|proceeding/i.test(y) ? 'p' : /book/i.test(y) ? 'b' : /trade/i.test(y) ? 't' : 'j', bersih(r[k.p]).slice(0, 24)].concat(/journal/i.test(y) && LUAS.test(k.a < 0 ? '' : r[k.a]) ? [/^y/i.test(bersih(r[k.od])) ? 'D' : /^y/i.test(bersih(r[k.oa])) ? 'Y' : '', bersih(r[k.dok]), bersih(r[k.c]).replace(/ \((Q[1-4])\)/g, ':$1')] : []).join('\t'); if (!ada.has(b)) { ada.add(b); out.push(b); } });
    if (out.length < 1000) return null; const th = h.join(' ').match(/\((20\d\d)\)/) || String(nama || '').match(/(20\d\d)/);
    return { v: 2, tahun: th ? th[1] : '', nama: nama || '', diunggah: U.tanggal(), n: out.length, t: out.join('\n') };
  };

  let tembolok = null;
  const siapkan = (d) => {
    const sidik = d.t.length + ':' + d.tahun + ':' + d.diunggah; if (tembolok && tembolok.sidik === sidik) return tembolok;
    const persis = new Map(), pokok = new Map(), kata = new Map(); const isi = d.t.split('\n').map((b) => { const [j, q, n, y, p, oa, dok, c] = b.split('\t'); return { j, q, n, y, p, oa: oa || '', dok: dok || '', c: (c || '').split(';').map((z) => z.trim().split(':')).filter((z) => z[0]) }; }); const tambah = (m, k, x) => { if (!k) return; const a = m.get(k); if (a) { if (!a.includes(x)) a.push(x); } else m.set(k, [x]); };
    isi.forEach((x) => { tambah(persis, rapat(x.j), x); tambah(pokok, dasar(x.j), x); const w = [...new Set(dasar(x.j).split(' ').filter((z) => z.length > 3))]; x.w = w; w.forEach((z) => tambah(kata, z, x)); });
    tembolok = { sidik, persis, pokok, kata, isi }; return tembolok;
  };
  I.isi = (d) => siapkan(d).isi;
  // Awalan DOI → penerbit, untuk memastikan jurnal bernama umum (mis. Sustainability)
  const DOI = [['10.3390', /mdpi|multidisciplinary/i], ['10.1016', /elsevier|academic press|keai|pergamon|jai/i], ['10.1108', /emerald/i], ['10.1080', /routledge|taylor|informa|cogent/i], ['10.1007', /springer|physica|palgrave/i], ['10.1057', /palgrave|springer/i], ['10.1186', /biomed|springer/i], ['10.1002', /wiley/i], ['10.1111', /wiley|blackwell/i], ['10.1177', /sage/i], ['10.3389', /frontiers/i], ['10.1371', /public library/i], ['10.1038', /nature/i], ['10.1093', /oxford/i], ['10.1017', /cambridge/i], ['10.1504', /inderscience/i], ['10.1145', /computing machinery/i], ['10.1109', /ieee|electrical and electronics/i], ['10.1142', /world scientific/i], ['10.2307', /./]];
  const penerbit = (r) => { const d = DOI.find(([a]) => String(r.doi || '').startsWith(a + '/')); return d ? d[1] : null; };
  // SCImago menandai jurnal yang dikeluarkan dari Scopus dengan "(discontinued)"; serahkan ke Bapak
  const hasil = (s, x, lain) => (s === 'scopus' && x && /\(discontinued\)/i.test(x.j) ? Object.assign({ s: 'belum', q: '', negara: '', jenis: '', judul: '' }, { saran: x }) : Object.assign({ s, q: x ? x.q : '', negara: x ? x.n : '', jenis: x ? x.y : '', judul: x ? x.j : '' }, lain || {}));
  const RESMI = /\b(press|publish\w*|publications|springer|routledge|palgrave|elgar|mcgraw|pearson|prentice|sage|wiley|penerbit|world bank|bank dunia|imf|oecd|unctad|undp|united nations|asian development bank|badan pusat statistik|bps|kementerian|ministry|bank indonesia|otoritas jasa keuangan|working papers?|nber|report|laporan)\b/i;

  I.cocokkan = (r, d) => {
    const X = siapkan(d); const nm = String(r.jurnal || '').trim().replace(/,\s*\(?\s*(\d|vol\b|[IVXLC]+\s*[(,]).*$/i, ''); const k = rapat(nm); const p = penerbit(r);
    const pilih = (a) => { const j = a.filter((x) => x.y !== 't'); const c = p ? j.filter((x) => p.test(x.p)) : []; return c.length ? { x: c[0], yakin: true } : { x: j[0] || a[0], yakin: false, banyak: j.length > 1 }; };
    if (/^10\.\d+\/.*97[89][-\d]{10}/.test(r.doi || '')) return hasil('buku');
    if (k && X.persis.has(k)) { const h = pilih(X.persis.get(k)); return hasil('scopus', h.x); }
    // nama yang di SCImago memakai keterangan dalam kurung: "Sustainability (Switzerland)"
    const calon = k ? (X.pokok.get(k) || X.pokok.get(dasar(nm))) : null; if (calon) { const h = pilih(calon); return h.yakin ? hasil('scopus', h.x) : hasil('belum', null, { saran: h.x }); }
    // anak judul ikut tertulis: "Supply Chain Management an International Journal"
    if (k) { const w = k.split(' '); for (let n = w.length - 1; n >= 2; n--) { const a = X.pokok.get(w.slice(0, n).join(' ')); if (a) { const h = pilih(a); const sisa = w.slice(n).join(' '); if (h.yakin && /^(an?|the)? ?(international|interdisciplinary|global)? ?(journal|review|quarterly)/.test(sisa)) return hasil('scopus', h.x); if (h.yakin || /journal|review/.test(sisa)) return hasil('belum', null, { saran: h.x }); break; } } }
    // judul jurnal tercampur dengan potongan judul artikel: "... in public decision-making. Journal of X"
    const ekor = nm.split(/[.?!]\s+/).pop(); if (ekor && ekor !== nm && X.persis.has(rapat(ekor))) return hasil('scopus', pilih(X.persis.get(rapat(ekor))).x);
    if (!r.volume && (RESMI.test(nm) || (!nm && RESMI.test(r.apa || '')))) return hasil('buku');
    if (!k || !/[a-z]{3}/.test(k) || k.split(' ').length > 14) return hasil('belum');
    // mirip tetapi tidak sama: beri saran, jangan diputuskan
    const kt = [...new Set(k.split(' ').filter((z) => z.length > 3))]; const skor = new Map(); kt.forEach((z) => { const a = X.kata.get(z); if (a && a.length < 3000) a.forEach((x) => skor.set(x, (skor.get(x) || 0) + 1)); });
    let best = null, nilai = 0; skor.forEach((s, x) => { const v = s / (kt.length + x.w.length - s); if (v > nilai) { nilai = v; best = x; } });
    if (best && kt.length >= 2 && nilai >= 0.8) return hasil('belum', null, { saran: best });
    return hasil('bukan');
  };
  // Beri label semua rekaman; keputusan manual Bapak tidak pernah ditimpa
  I.labeli = (pustaka, d, hanyaBaru) => { if (!d || !d.t) return 0; let n = 0; (pustaka || []).forEach((r) => { if (hanyaBaru && r.indeks) return; const h = I.cocokkan(r, d); if (h.saran) h.saran = { j: h.saran.j, q: h.saran.q, n: h.saran.n, y: h.saran.y }; r.indeks = h; n++; }); return n; };
  I.status = (r) => r.indeksManual || (r.indeks || {}).s || '';
  I.kuartil = (r) => (I.status(r) === 'scopus' ? (r.indeks || {}).q || '' : '');
  I.ada = (bank) => !!(bank.sjr && bank.sjr.t) || (bank.pustaka || []).some((r) => I.status(r));

  // ---- aturan per proyek: artikel Scopus menyaring sejak awal; bisa dimatikan di tab Referensi
  I.menyaring = (p, bank) => (p.kartu.saringScopus == null ? p.jenis === 'artikel' : !!p.kartu.saringScopus) && I.ada(bank);
  I.boleh = (p, r, bank) => !I.menyaring(p, bank) || I.status(r) === 'scopus' || (I.status(r) === 'buku' && (p.refIzin || []).includes(r.id));
  const URUT = { Q1: 0, Q2: 0, Q3: 1, Q4: 2 };
  I.peringkat = (r) => { const q = I.kuartil(r); return q in URUT ? URUT[q] : 1.5; };
  I.lencana = (r) => { const s = I.status(r); const q = I.kuartil(r); const x = r.indeks || {}; if (!s) return '<span class="lencana abu">belum diperiksa</span>'; return `<span class="lencana ${s === 'scopus' ? 'hijau' : s === 'bukan' ? 'merah' : s === 'belum' ? 'kuning' : ''}" title="${U.esc([x.judul, x.negara, r.indeksManual ? 'ditetapkan Bapak' : ''].filter(Boolean).join(', '))}">${I.LABEL[s]}${q ? ' ' + q : s === 'scopus' && x.jenis === 'p' ? ' (prosiding)' : ''}</span>`; };
  // Sitasi di naskah yang tidak lolos saringan
  I.temuan = (p, ids, bank) => { if (!I.menyaring(p, bank)) return []; const s = new Set(ids); return (bank.pustaka || []).filter((r) => s.has(r.id) && !I.boleh(p, r, bank)).map((r) => { const st = I.status(r); return { tingkat: st === 'bukan' ? 'merah' : 'kuning', kode: 'bukan-scopus', pesan: st === 'bukan' ? `Sitasi (${r.kunci}) berasal dari jurnal yang tidak ada di daftar Scopus.` : st === 'buku' ? `Sitasi (${r.kunci}) berupa buku atau sumber resmi dan belum Bapak izinkan.` : `Sitasi (${r.kunci}) belum pasti terindeks Scopus.`, cuplikan: [r.jurnal, r.judul].filter(Boolean).join(': '), saran: st === 'bukan' ? 'Ganti dengan sumber Scopus.' : 'Putuskan di tab Referensi.' }; }); };
})(typeof window !== 'undefined' ? window : globalThis);
