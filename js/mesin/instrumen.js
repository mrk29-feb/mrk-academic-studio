/* ==========================================================================
   MRK ACADEMIC STUDIO: INSTRUMEN KUESIONER
   Konstruk dan butir disusun Claude dari Kontrak Naskah dan artikel sumber skala;
   pemeriksaan butir, asal butir, ukuran sampel, dan ekspor berjalan tanpa AI.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const U = MAS.U; const N = MAS.instrumen = {};
  const METODE = ['pls-sem', 'regresi', 'umum', 'pkm', 'ahp'];
  N.cocok = (p) => p.jenis !== 'buku' && p.jenis !== 'review' && (METODE.includes(p.kartu.metode) || N.ada(p));
  N.ada = (p) => !!(p.instrumen && (p.instrumen.konstruk || []).length);
  N.siapkan = (p) => { p.instrumen = Object.assign({ skala: 5, pengantar: '', persetujuan: '', penyaring: '', profil: '', sampel: '', uji: '', konstruk: [], berkas: [], jalur: 0.2, efek: 0.15, prediktor: '', cadangan: 20, lembar: 'id' }, p.instrumen || {}); return p.instrumen; };
  N.SKALA = {
    5: { id: ['Sangat tidak setuju', 'Tidak setuju', 'Netral', 'Setuju', 'Sangat setuju'], en: ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'] },
    7: { id: ['Sangat tidak setuju', 'Tidak setuju', 'Agak tidak setuju', 'Netral', 'Agak setuju', 'Setuju', 'Sangat setuju'], en: ['Strongly disagree', 'Disagree', 'Somewhat disagree', 'Neutral', 'Somewhat agree', 'Agree', 'Strongly agree'] }
  };
  N.butir = (p) => [].concat(...((p.instrumen || {}).konstruk || []).map((k) => (k.butir || []).map((b) => Object.assign({ konstruk: k }, b))));

  // Ambil bagian artikel yang memuat butir skala saja, supaya permintaan tidak membengkak
  N.cuplik = (teks) => {
    const par = String(teks || '').split(/\n/).map((x) => x.trim()); const re = /\b(items?|scales?|likert|measur\w+|questionnaire|construct|instrument|appendix|loadings?|kuesioner|skala|butir|indikator|pernyataan)\b/i; const ambil = new Set();
    par.forEach((x, i) => { if (re.test(x)) for (let j = Math.max(0, i - 1); j <= Math.min(par.length - 1, i + 8); j++) ambil.add(j); });
    const iR = par.findIndex((x) => /^(references|daftar pustaka)\s*$/i.test(x)); const iA = par.findIndex((x) => /^appendix/i.test(x)); if (iA >= 0) for (let j = iA; j < Math.min(par.length, iA + 80); j++) ambil.add(j);
    const pilih = [...ambil].sort((a, b) => a - b).filter((j) => iR < 0 || j < iR || (iA > iR && j >= iA)).map((j) => par[j]).filter(Boolean).join('\n'); return (pilih.length > 400 ? pilih : par.filter(Boolean).join('\n')).slice(0, 18000);
  };

  // Butir yang ditempel dari tabel atau lampiran artikel: disimpan apa adanya, teks pendek pun diterima
  N.tambahTempelan = (p, nama, konstruk, teks) => { const t = String(teks || '').trim(); if (U.kata(t) < 5 || !String(nama || '').trim()) return null; const s = N.siapkan(p); const b = { no: s.berkas.reduce((m, x) => Math.max(m, x.no), 0) + 1, nama: String(nama).trim(), konstruk: String(konstruk || '').trim(), teks: t.slice(0, 18000), tempel: true }; s.berkas.push(b); return b; };
  N.BARU = 'Developed for this study';

  // ---- jawaban Claude → instrumen
  N.urai = (p, teks) => {
    const t = U.bacaJawaban(teks).teks; const bag = []; let kini = null; t.split('\n').forEach((b) => { const m = b.match(/^##\s+(.+?)\s*$/); if (m) { kini = { j: m[1], isi: [] }; bag.push(kini); } else if (kini) kini.isi.push(b); });
    const g = (re) => { const x = bag.find((z) => re.test(z.j)); return x ? x.isi.join('\n').trim() : ''; }; const kk = bag.filter((z) => /^(konstruk|construct)\s*:/i.test(z.j)); if (!kk.length) return 0; const s = N.siapkan(p);
    s.konstruk = kk.map((z) => {
      const [nama, singkatan, jenis, sumber] = z.j.replace(/^\w+\s*:\s*/, '').split('|').map((x) => x.trim()); const df = z.isi.map((x) => x.match(/^\s*(?:Definisi|Definition)\s*:\s*(.+)$/i)).find(Boolean);
      const butir = z.isi.map((x) => x.match(/^\s*[-•]\s*(.+)$/)).filter(Boolean).map((m) => m[1].split('|').map((y) => y.trim())).filter((r) => r.length >= 3).map((r) => { const ks = r.slice(3).join(' | '); const a = ks.match(/\bS(\d+)\b/); return { kode: r[0].replace(/[^\w.]/g, ''), id: r[1], en: r[2], asal: a ? 'S' + a[1] : 'baru', balik: /balik\s*:\s*ya|reverse\w*\s*:\s*yes/i.test(ks) }; });
      return { nama: nama || '', singkatan: (singkatan || '').replace(/\W/g, ''), jenis: /formatif|formative/i.test(jenis || '') ? 'formatif' : 'reflektif', sumber: sumber || '[CEK SUMBER]', definisi: df ? df[1] : '', butir };
    });
    [['pengantar', /^pengantar/i], ['persetujuan', /^persetujuan/i], ['penyaring', /^penyaring/i], ['profil', /^profil/i], ['sampel', /^sampel/i], ['uji', /^(rencana )?uji/i]].forEach(([k, re]) => { const v = g(re); if (v) s[k] = v; });
    return s.konstruk.length;
  };
  // "- pertanyaan | a; b; c" → {tanya, opsi[]}
  N.tanya = (teks) => String(teks || '').split('\n').map((x) => x.replace(/^\s*(?:[-•]|\d+[.)])\s*/, '').trim()).filter(Boolean).map((x) => { const [a, ...b] = x.split('|'); return { tanya: a.trim(), opsi: b.join('|').split(/[;|]/).map((y) => y.trim()).filter(Boolean) }; });

  // ---- pemeriksaan (peringatan saja)
  const kata = (s) => (U.normal(s).match(/[a-z]{4,}/g) || []);
  // Butir yang mengaku berasal dari berkas harus benar-benar mirip dengan kalimat di berkas itu
  N.asalTerbukti = (b, berkas) => { const f = (berkas || []).find((x) => 'S' + x.no === b.asal); if (!f) return false; const k = [...new Set(kata(b.en))]; if (!k.length) return false; const w = kata(f.teks); const set = new Set(k); const L = Math.max(12, k.length * 2 + 4); let ada = 0; const hit = {}; for (let i = 0; i < w.length; i++) { if (set.has(w[i])) { hit[w[i]] = (hit[w[i]] || 0) + 1; if (hit[w[i]] === 1) ada++; } const j = i - L; if (j >= 0 && set.has(w[j])) { hit[w[j]]--; if (!hit[w[j]]) ada--; } if (ada / k.length >= 0.6) return true; } return false; };
  N.status = (b, berkas) => (b.asal === 'baru' || !b.asal ? 'baru' : N.asalTerbukti(b, berkas) ? 'terbukti' : 'cek');
  N.periksa = (p) => {
    const s = p.instrumen || {}; const t = []; const T = (tingkat, pesan, cuplikan, saran) => t.push({ tingkat, kode: 'instrumen', pesan, cuplikan: cuplikan || '', saran: saran || '' }); const semua = N.butir(p); if (!semua.length) return t;
    (s.konstruk || []).forEach((k) => {
      const n = k.butir.length; if (k.jenis === 'reflektif' && n < 3) T('merah', `${k.nama}: hanya ${n} butir. Konstruk reflektif minimal 3, sebaiknya 4 sampai 5 agar masih cukup bila ada yang gugur.`); if (n > 8) T('kuning', `${k.nama}: ${n} butir. Kuesioner panjang menurunkan kualitas jawaban.`);
      if (!k.definisi) T('kuning', `${k.nama}: definisi konstruk belum ada.`); if (!k.sumber || /CEK SUMBER/i.test(k.sumber)) T('merah', `${k.nama}: sumber skala belum dipastikan.`, '', 'Unggah artikel sumber skalanya, lalu susun ulang atau cocokkan butirnya.');
      if (k.jenis === 'formatif') T('abu', `${k.nama} bersifat formatif. Tiap butir harus mewakili sisi yang berbeda; penilaiannya memakai VIF dan bobot, bukan Cronbach's alpha.`);
      const bl = k.butir.filter((b) => b.balik).length; if (bl === 1) T('abu', `${k.nama}: satu butir bernada terbalik. Nilainya harus dibalik sebelum dianalisis dan butir seperti ini sering gugur.`);
    });
    const kode = {}; const isi = {};
    semua.forEach((b) => {
      const c = `${b.kode}: ${b.id}`; if (kode[b.kode]) T('merah', `Kode ${b.kode} dipakai dua kali.`, c); kode[b.kode] = 1; const nm = U.normal(b.id); if (nm && isi[nm]) T('merah', 'Dua butir berbunyi sama.', c); isi[nm] = 1;
      if (!String(b.id).trim() || !String(b.en).trim()) T('kuning', `${b.kode}: versi ${String(b.id).trim() ? 'Inggris' : 'Indonesia'} belum ada.`);
      const st = N.status(b, s.berkas); if (st === 'cek') T('merah', `${b.kode} disebut berasal dari ${b.asal}, tetapi kata-katanya tidak ditemukan di berkas itu.`, b.en, 'Cocokkan dengan artikel aslinya, atau ubah asalnya menjadi "baru".');
      if (/\b(dan|serta|atau|sekaligus)\b/i.test(b.id)) T('kuning', 'Mungkin memuat dua gagasan sekaligus.', c, 'Pecah menjadi dua butir bila responden bisa setuju pada satu bagian saja.');
      if (U.kata(b.id) > 20) T('kuning', `Terlalu panjang (${U.kata(b.id)} kata).`, c, 'Usahakan maksimal 20 kata.');
      if (/\b(seharusnya|tentu saja|jelas bahwa|sudah pasti|sangat penting bahwa|bukankah)\b/i.test(b.id)) T('kuning', 'Kalimatnya mengarahkan jawaban.', c); if (/\b(selalu|tidak pernah|semua orang|setiap saat)\b/i.test(b.id)) T('abu', 'Memakai kata mutlak; responden cenderung menolak.', c); if (/\btidak\b.*\b(tidak|tanpa)\b/i.test(b.id)) T('kuning', 'Penyangkalan ganda.', c);
    });
    const baru = semua.filter((b) => N.status(b, s.berkas) === 'baru').length; if (baru) T(baru > semua.length / 2 ? 'kuning' : 'abu', `${baru} dari ${semua.length} butir disusun baru, bukan dari artikel sumber.`, '', 'Butir baru perlu penilaian ahli dan uji coba sebelum dipakai. Jangan ditulis sebagai "diadaptasi dari".');
    if (semua.length > 45) T('kuning', `Total ${semua.length} butir. Perkiraan waktu isi lebih dari ${Math.round(semua.length * 8 / 60)} menit.`); if (!s.persetujuan) T('kuning', 'Persetujuan responden belum ada.'); if (!s.penyaring) T('abu', 'Pertanyaan penyaring belum ada.');
    const hip = MAS.kontrak ? MAS.kontrak.hipotesis(p).map((h) => h.pernyataan).join(' ') : ''; const nmK = (s.konstruk || []).map((k) => [k.singkatan, k.nama]); ((p.kontrak || {}).variabel || []).filter((v) => v.nama && (hip.toLowerCase().includes(String(v.nama).toLowerCase()) || (v.singkatan && new RegExp('\\b' + String(v.singkatan).replace(/\W/g, '.') + '\\b').test(hip)))).forEach((v) => { if (!nmK.some(([a, b]) => (v.singkatan && U.normal(a) === U.normal(v.singkatan)) || U.normal(b) === U.normal(v.nama))) T('merah', `Variabel "${v.nama}" ada di hipotesis tetapi belum punya butir.`); });
    return t;
  };
  // Metode akar kuadrat terbalik (Kock & Hadaya, 2018): taraf 5%, daya uji 80%
  N.sampelMinimum = (jalur) => { const j = Math.abs(Number(jalur)); return j > 0 && j < 1 ? Math.ceil((2.486 / j) ** 2) : null; };
  // ---- uji daya a priori untuk regresi berganda, sama dengan G*Power (F test, R² deviation from zero): taraf 5%, daya uji 80%
  const lnG = (x) => { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953]; let y = x; const t = x + 5.5 - (x + 0.5) * Math.log(x + 5.5); let s = 1.000000000190015; c.forEach((v) => { s += v / ++y; }); return -t + Math.log(2.5066282746310005 * s / x); };
  const beta = (x, a, b) => { // beta tak lengkap teregularisasi (pecahan bersambung)
    if (x <= 0) return 0; if (x >= 1) return 1; if (x > (a + 1) / (a + b + 2)) return 1 - beta(1 - x, b, a); const k = 1e-300; let c = 1; let d = 1 - (a + b) * x / (a + 1); d = 1 / (Math.abs(d) < k ? k : d); let h = d;
    for (let m = 1; m < 400; m++) { let q = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m)); d = 1 + q * d; d = 1 / (Math.abs(d) < k ? k : d); c = 1 + q / c; if (Math.abs(c) < k) c = k; h *= d * c; q = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1)); d = 1 + q * d; d = 1 / (Math.abs(d) < k ? k : d); c = 1 + q / c; if (Math.abs(c) < k) c = k; h *= d * c; if (Math.abs(d * c - 1) < 1e-12) break; }
    return Math.exp(lnG(a + b) - lnG(a) - lnG(b) + a * Math.log(x) + b * Math.log(1 - x)) * h / a;
  };
  N.daya = (n, k, f2, taraf) => { const v = n - k - 1; if (v < 1) return 0; let lo = 0, hi = 1; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (beta(m, k / 2, v / 2) < 1 - (taraf || 0.05)) lo = m; else hi = m; } const x = (lo + hi) / 2; const l = f2 * n / 2; let w = Math.exp(-l), s = 0; for (let j = 0; j < 400; j++) { s += w * beta(x, k / 2 + j, v / 2); w *= l / (j + 1); if (j > l && w < 1e-12) break; } return 1 - s; };
  N.sampelDaya = (k, f2) => { k = Math.round(Number(k)); f2 = Number(f2); if (!(k >= 1 && k <= 30) || !(f2 >= 0.01 && f2 <= 2)) return null; let lo = k + 2, hi = 4000; if (N.daya(hi, k, f2) < 0.8) return null; while (lo < hi) { const m = (lo + hi) >> 1; if (N.daya(m, k, f2) >= 0.8) hi = m; else lo = m + 1; } return lo; };
  // Prediktor terbanyak yang menuju satu variabel, dibaca dari hipotesis di Kontrak
  N.prediktor = (p) => {
    const kenal = MAS.registri.pengenal(((p.kontrak || {}).variabel || []).concat((p.instrumen || {}).konstruk || [])); const ke = new Map(); const tambah = (y, x) => { if (!ke.has(y)) ke.set(y, new Set()); ke.get(y).add(x); };
    MAS.kontrak.hipotesis(p).forEach((h) => { const m = kenal(h.pernyataan); if (m.length < 2) return; const lewat = h.pernyataan.split(/\b(?:melalui|through|via)\b/i); if (lewat.length === 2) { const a = kenal(lewat[0]); const z = kenal(lewat[1]); if (a.length >= 2 && z.length) { const akhir = a[a.length - 1]; a.slice(0, -1).forEach((x) => { tambah(akhir, x); z.forEach((md) => tambah(md, x)); }); z.forEach((md) => tambah(akhir, md)); return; } } const y = m[m.length - 1]; m.slice(0, -1).forEach((x) => tambah(y, x)); if (/moderat|weaken|strengthen|memoderasi|(?:mem|me)?per(?:lemah|kuat)|m?elemahkan|(?:me)?nguatkan|interact/i.test(h.pernyataan)) tambah(y, m.slice(0, -1).join('×')); if (/^\W*\S.*\bmediat|memediasi/i.test(h.pernyataan) && m.length === 3) tambah(m[0], m[1]); });
    return [...ke.values()].reduce((a, s) => Math.max(a, s.size), 0);
  };
  // Ringkasan sampel: metode yang berlaku, angka terbesar, dan target setelah cadangan
  N.rencanaSampel = (p) => {
    const s = p.instrumen; const sem = p.kartu.metode === 'pls-sem'; if (!sem && !/^(regresi|umum)$/.test(p.kartu.metode)) return null; const oto = N.prediktor(p); const k = Number(s.prediktor) || oto; const akar = sem ? N.sampelMinimum(s.jalur) : null; const daya = k ? N.sampelDaya(k, s.efek) : null; const minimum = Math.max(akar || 0, daya || 0) || null; const cad = Math.max(0, Math.min(100, Number(s.cadangan) || 0));
    return { sem, k, oto, akar, daya, minimum, cadangan: cad, target: minimum ? Math.ceil(minimum * (1 + cad / 100) - 1e-9) : null };
  };
  const UKURAN = { 0.02: 'small', 0.15: 'medium', 0.35: 'large' };
  N.kalimatSampel = (p) => {
    const r = N.rencanaSampel(p); if (!r || !r.minimum) return ''; const s = p.instrumen; const a = []; const n2 = (v) => Number(v).toFixed(2); const u = UKURAN[Number(s.efek)];
    if (r.akar) a.push(`We determined the minimum sample size before data collection. The inverse square root method (Kock & Hadaya, 2018) requires at least ${r.akar} respondents to detect a path coefficient of ${n2(s.jalur)} at a 5% significance level with 80% power.`);
    if (r.daya) a.push(`${r.akar ? 'As a second check, an' : 'We determined the minimum sample size before data collection. An'} a priori power analysis for multiple regression (Faul et al., 2009) with ${r.k} predictor${r.k > 1 ? 's' : ''}${r.akar ? ' of the most complex construct' : ''} and a ${u ? u + ' ' : ''}effect size of f² = ${n2(s.efek)}${u ? ' (Cohen, 1992)' : ''} requires at least ${r.daya} respondents at the same significance level and power.`.replace('at the same significance level and power', r.akar ? 'at the same significance level and power' : 'at a 5% significance level with 80% power'));
    if (r.akar && r.daya) a.push(`We adopted the larger requirement of ${r.minimum}.`); if (r.cadangan) a.push(`To allow for incomplete or invalid responses, we set a target of ${r.target} respondents.`); return a.join(' ');
  };
  const ref = (doi, penulis, tahun, judul, jurnal, volume, isu, halaman, teks) => { const nm = penulis.map(([f, g]) => `${f}, ${g}`); const x = { id: 'doi:' + doi, doi, penulis: penulis.map(([family, given]) => ({ family, given })), tahun, akhiran: '', judul, jurnal, volume, isu, halaman, apa: `${nm.length > 1 ? nm.slice(0, -1).join(', ') + ', & ' + nm[nm.length - 1] : nm[0]} (${tahun}). ${judul}. ${jurnal}, ${volume}(${isu}), ${halaman}. https://doi.org/${doi}`, alias: [penulis[0][0].toLowerCase() + tahun], pernyataan: [{ kode: 'M', teks }], kode: ['M'], tag: [], teoriBesar: false, sumber: 'Ukuran sampel', diverifikasi: U.tanggal(), dipakai: [] }; x.kunci = MAS.pustaka.kunciSitasi(x); return x; };
  N.rujukanSampel = (p) => { const r = N.rencanaSampel(p) || {}; const a = []; if (r.akar) a.push(ref('10.1111/isj.12131', [['Kock', 'N.'], ['Hadaya', 'P.']], '2018', 'Minimum sample size estimation in PLS-SEM: The inverse square root and gamma-exponential methods', 'Information Systems Journal', '28', '1', '227-261', 'Proposes the inverse square root method for estimating the minimum sample size in PLS-SEM.')); if (r.daya) a.push(ref('10.3758/brm.41.4.1149', [['Faul', 'F.'], ['Erdfelder', 'E.'], ['Buchner', 'A.'], ['Lang', 'A.-G.']], '2009', 'Statistical power analyses using G*Power 3.1: Tests for correlation and regression analyses', 'Behavior Research Methods', '41', '4', '1149-1160', 'Describes a priori power analysis for multiple regression as implemented in G*Power 3.1.')); if (r.daya && UKURAN[Number(p.instrumen.efek)]) a.push(ref('10.1037/0033-2909.112.1.155', [['Cohen', 'J.']], '1992', 'A power primer', 'Psychological Bulletin', '112', '1', '155-159', 'Gives conventional small, medium, and large effect sizes, including f² of 0.02, 0.15, and 0.35 for multiple regression.')); return a; };
  N.urutan = (n) => { let s = ''; n++; while (n) { s = String.fromCharCode(65 + (n - 1) % 26) + s; n = Math.floor((n - 1) / 26); } return s; };
  N.ringkas = (p) => (N.ada(p) ? `INSTRUMEN (skala ${p.instrumen.skala} titik; bukan angka hasil)\n` + p.instrumen.konstruk.map((k) => `- ${k.nama} (${k.singkatan}, ${k.jenis}, sumber skala: ${k.sumber}): ${k.butir.map((b) => `${b.kode} "${b.en}"${N.status(b, p.instrumen.berkas) === 'terbukti' ? '' : ' [asal belum dipastikan]'}`).join('; ')}`).join('\n') + (p.instrumen.sampel ? `\nSampel: ${p.instrumen.sampel}` : '') : '');
  N.tabelOperasional = (p) => [['Construct', 'Code', 'Item', 'Source']].concat(...p.instrumen.konstruk.map((k) => k.butir.map((b, i) => [i ? '' : k.nama, b.kode, b.en, N.status(b, p.instrumen.berkas) === 'terbukti' ? k.sumber : N.status(b, p.instrumen.berkas) === 'baru' ? 'Developed for this study' : '[CEK SUMBER]'])));
  const teksButir = (b, bhs) => (bhs === 'en' ? b.en : bhs === 'dua' ? `${b.id} / ${b.en}` : b.id);

  // ---- Word untuk responden
  N.docx = (p) => {
    const x = root.docx; const E = MAS.ekspor; const s = p.instrumen; const cm = (v) => Math.round(v * 567); const en = s.lembar === 'en'; const lab = N.SKALA[s.skala][en ? 'en' : 'id']; const L = x.AlignmentType.LEFT, C = x.AlignmentType.CENTER; const g = { style: x.BorderStyle.SINGLE, size: 4, color: '808080' }; const tepi = { top: g, bottom: g, left: g, right: g }; const W = 9640;
    const sel = (teks, w, o) => new x.TableCell({ width: { size: w, type: x.WidthType.DXA }, borders: tepi, verticalAlign: x.VerticalAlign.CENTER, margins: { top: 50, bottom: 50, left: 70, right: 70 }, shading: (o || {}).isi ? { type: x.ShadingType.CLEAR, color: 'auto', fill: o.isi } : undefined, children: [new x.Paragraph({ alignment: (o || {}).kiri ? L : C, children: [E.run(teks, { bold: !!(o || {}).tebal, size: (o || {}).uk || 21, color: (o || {}).warna })] })] });
    const H = (t) => E.para(t, { heading: x.HeadingLevel.HEADING_2, rata: L, keepNext: true }); const isi = [E.para(en ? 'Research Questionnaire' : 'Kuesioner Penelitian', { rata: C, run: { bold: true, size: 30 }, setelah: 160 })];
    const teks = (t) => String(t || '').split(/\n+/).filter((y) => y.trim()).forEach((y) => isi.push(E.para(y.trim().replace(/^[-•]\s*/, ''), { rata: L })));
    teks(s.pengantar); if (s.persetujuan) { isi.push(H(en ? 'Consent' : 'Persetujuan')); teks(s.persetujuan); isi.push(E.para(en ? '☐ I agree to participate     ☐ I do not agree' : '☐ Saya bersedia     ☐ Saya tidak bersedia', { rata: L, setelah: 200 })); }
    const pilihan = (jd, a) => { if (!a.length) return; isi.push(H(jd)); a.forEach((q, i) => { isi.push(E.para(`${i + 1}. ${q.tanya}`, { rata: L, keepNext: true, setelah: 40 })); isi.push(E.para(q.opsi.length ? q.opsi.map((o) => '☐ ' + o).join('     ') : '....................................................', { rata: L, indent: { left: 320 }, setelah: 140 })); }); };
    pilihan(en ? 'Screening' : 'Pertanyaan awal', N.tanya(s.penyaring)); pilihan(en ? 'About you' : 'Tentang Anda', N.tanya(s.profil));
    isi.push(H(en ? 'Instructions' : 'Petunjuk pengisian'), E.para((en ? 'Mark one number for each statement. ' : 'Beri tanda pada satu angka untuk setiap pernyataan. ') + lab.map((l, i) => `${i + 1} = ${l}`).join('; ') + '.', { rata: L }));
    const wk = s.skala === 7 ? 560 : 700; const wn = 780; const wt = W - wn - wk * s.skala;
    s.konstruk.forEach((k, i) => { isi.push(H(`${en ? 'Section' : 'Bagian'} ${N.urutan(i)}`)); isi.push(new x.Table({ width: { size: W, type: x.WidthType.DXA }, columnWidths: [wn, wt].concat(Array(s.skala).fill(wk)), rows: [new x.TableRow({ tableHeader: true, cantSplit: true, children: [sel(en ? 'Code' : 'Kode', wn, { tebal: 1, isi: 'E8EEF5', uk: 18 }), sel(en ? 'Statement' : 'Pernyataan', wt, { tebal: 1, isi: 'E8EEF5', kiri: 1 })].concat(lab.map((_, j) => sel(String(j + 1), wk, { tebal: 1, isi: 'E8EEF5' }))) })].concat(k.butir.map((b) => new x.TableRow({ cantSplit: true, children: [sel(b.kode, wn, { uk: 16, warna: '707070' }), sel(teksButir(b, s.lembar), wt, { kiri: 1 })].concat(lab.map(() => sel('☐', wk, { uk: 24 }))) }))) }), E.kosong(1)[0]); });
    isi.push(E.para(en ? 'Thank you for your time.' : 'Terima kasih atas waktu dan jawaban Anda.', { rata: C, sebelum: 120 }));
    return new x.Document({ creator: 'MRK Academic Studio', title: 'Kuesioner', styles: E.gaya({ font: 'Calibri', ukuran: 11, spasi: 1.1 }), sections: [{ properties: { page: { size: { width: cm(21), height: cm(29.7) }, margin: { top: cm(2), bottom: cm(2), left: cm(2), right: cm(2) } } }, children: isi }] });
  };
  // ---- Google Form: skrip Apps Script (dijalankan Bapak di akunnya) dan daftar butir untuk disalin
  N.skripForm = (p) => {
    const s = p.instrumen; const en = s.lembar === 'en'; const lab = N.SKALA[s.skala][en ? 'en' : 'id']; const J = (v) => JSON.stringify(v); const tny = (a) => a.map((q) => (q.opsi.length ? `  f.addMultipleChoiceItem().setTitle(${J(q.tanya)}).setChoiceValues(${J([...new Set(q.opsi)])}).setRequired(true);` : `  f.addTextItem().setTitle(${J(q.tanya)}).setRequired(true);`)).join('\n');
    return `// Buka script.google.com, buat proyek baru, tempel seluruh teks ini, lalu jalankan fungsi buatKuesioner.\n// Tautan formulir muncul di "Execution log".\nfunction buatKuesioner() {\n  var f = FormApp.create(${J('Kuesioner: ' + (p.judul || 'Penelitian'))});\n  f.setTitle(${J(en ? 'Research Questionnaire' : 'Kuesioner Penelitian')});\n  f.setDescription(${J([s.pengantar, s.persetujuan].filter(Boolean).join('\n\n'))});\n  f.setProgressBar(true);\n  var setuju = f.addMultipleChoiceItem().setTitle(${J(en ? 'Are you willing to participate?' : 'Apakah Anda bersedia menjadi responden?')}).setRequired(true);\n  var awal = f.addPageBreakItem().setTitle(${J(en ? 'About you' : 'Tentang Anda')});\n  setuju.setChoices([setuju.createChoice(${J(en ? 'Yes' : 'Bersedia')}, awal), setuju.createChoice(${J(en ? 'No' : 'Tidak bersedia')}, FormApp.PageNavigationType.SUBMIT)]);\n${tny(N.tanya(s.penyaring).concat(N.tanya(s.profil)))}\n  var kolom = ${J(lab.map((l, i) => `${i + 1} ${l}`))};\n${s.konstruk.map((k, i) => `  f.addPageBreakItem().setTitle(${J((en ? 'Section ' : 'Bagian ') + N.urutan(i))});\n  f.addGridItem().setTitle(${J(en ? 'Choose one answer for each statement' : 'Pilih satu jawaban untuk setiap pernyataan')}).setRows(${J(k.butir.map((b) => `${b.kode}. ${teksButir(b, s.lembar)}`))}).setColumns(kolom).setRequired(true);`).join('\n')}\n  Logger.log('Untuk disunting: ' + f.getEditUrl());\n  Logger.log('Untuk disebar: ' + f.getPublishedUrl());\n}\n`;
  };
  N.teksSalin = (p) => { const s = p.instrumen; const en = s.lembar === 'en'; const d = (a) => a.map((q, i) => `${i + 1}. ${q.tanya}${q.opsi.length ? '\n' + q.opsi.map((o) => '   ' + o).join('\n') : ''}`).join('\n'); return [s.pengantar, s.persetujuan, d(N.tanya(s.penyaring)), d(N.tanya(s.profil)), (en ? 'Scale: ' : 'Skala: ') + N.SKALA[s.skala][en ? 'en' : 'id'].map((l, i) => `${i + 1} = ${l}`).join('; ')].concat(s.konstruk.map((k, i) => `${en ? 'Section' : 'Bagian'} ${N.urutan(i)}\n` + k.butir.map((b) => `${b.kode}. ${teksButir(b, s.lembar)}`).join('\n'))).filter(Boolean).join('\n\n'); };
  // ---- templat input data: kolom memakai kode butir yang sama dengan SmartPLS
  N.xlsx = (p) => { const XL = root.XLSX; const wb = XL.utils.book_new(); const s = p.instrumen; const b = N.butir(p); const pr = N.tanya(s.penyaring).concat(N.tanya(s.profil)); XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet([['ID'].concat(pr.map((_, i) => 'P' + (i + 1)), b.map((y) => y.kode))]), 'Data'); XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet([['Kode', 'Konstruk', 'Isi', 'Nilai', 'Dibalik sebelum analisis']].concat(pr.map((q, i) => ['P' + (i + 1), 'Profil', q.tanya, q.opsi.map((o, j) => `${j + 1} = ${o}`).join('; '), '']), b.map((y) => [y.kode, y.konstruk.nama, y.id, `1 sampai ${s.skala}`, y.balik ? `ya: ${s.skala + 1} dikurangi nilai` : '']))), 'Kamus kode'); return XL.write(wb, { bookType: 'xlsx', type: 'array' }); };
})(typeof window !== 'undefined' ? window : globalThis);
