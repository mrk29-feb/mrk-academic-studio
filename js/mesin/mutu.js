/* ==========================================================================
   MRK ACADEMIC STUDIO: PEMERIKSAAN MUTU (tanpa AI)
   Bintang vs nilai t, tanda koefisien, baris kembar, angka janggal, jumlah sampel,
   paragraf berulang, sisa kata Indonesia, klaim beda kelompok, kemiripan dengan
   artikel sendiri. Semua hanya peringatan.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const U = MAS.U;
  const M = MAS.mutu = {};
  const T = (tingkat, kode, pesan, cuplikan, saran) => ({ tingkat, kode, pesan, cuplikan: String(cuplikan || '').slice(0, 220), saran: saran || '' });
  const bintangT = (t) => { const a = Math.abs(t); return a >= 2.576 ? 3 : a >= 1.96 ? 2 : a >= 1.645 ? 1 : 0; };
  const kurung = (s) => /^\s*\(\s*[-−–]?\s*\d+(?:[.,]\d+)?\s*\)\s*$/.test(String(s)) ? U.angka(String(s).replace(/[()\s]/g, '')) : NaN;

  M.tabel = (reg) => {
    const out = []; const sidik = new Map();
    (reg.tabel || []).forEach((t) => {
      if (t.jenis === 'dataset' || !t.baris.length) return; const kep = t.baris[0] || [];
      // 1) pasangan koefisien (baris i) dan nilai dalam kurung di bawahnya (baris i+1)
      const pas = [];
      t.baris.forEach((r, i) => { const bw = t.baris[i + 1]; if (i < t.kepala || !bw) return; r.forEach((c, j) => { if (!j) return; const v = U.angka(c); const k = kurung(bw[j]); if (!isNaN(v) && isNaN(kurung(c)) && !isNaN(k)) pas.push({ v, k, b: MAS.registri.bintang(c), c, lok: `${t.id} • ${r[0]} • ${kep[j] || 'kolom ' + (j + 1)}` }); }); });
      // nilai dalam kurung dianggap nilai t hanya bila polanya memang nilai t (bukan standard error atau p)
      const berbintang = pas.filter((x) => x.b > 0); const nilaiT = pas.length >= 3 && berbintang.length >= 2 && berbintang.filter((x) => Math.abs(x.k) >= 1.6).length / berbintang.length >= 0.7;
      if (nilaiT) pas.forEach((x) => {
        const m = bintangT(x.k); const dekat = [1.645, 1.96, 2.576].some((b) => Math.abs(Math.abs(x.k) - b) < 0.03);
        if (m !== x.b && !dekat) out.push(T(Math.abs(m - x.b) > 1 || !m !== !x.b ? 'merah' : 'kuning', 'bintang-t', `Bintang tidak cocok dengan nilai t: ${x.c} dengan t = ${x.k}.`, x.lok, m ? `Untuk uji dua arah sampel besar seharusnya ${'*'.repeat(m)}.` : 'Nilai t ini tidak signifikan pada 10%.'));
        if (x.v * x.k < 0) out.push(T('merah', 'tanda-t', `Tanda koefisien (${x.c}) berlawanan dengan nilai t (${x.k}).`, x.lok, 'Cocokkan dengan keluaran asli.'));
      });
      // 2) baris kembar persis di tempat lain
      t.baris.forEach((r, i) => {
        if (i < t.kepala) return; const ang = r.slice(1).map((c) => String(c).trim()).filter((c) => /\d[.,]\d{2,}/.test(c)); if (ang.length < 4) return;
        const s = ang.join('|'); const lok = `${t.id} • ${r[0]}`; const lama = sidik.get(s);
        if (lama && lama !== lok) out.push(T('merah', 'baris-kembar', 'Dua baris berisi angka yang sama persis.', `${lama}  =  ${lok}`, 'Kemungkinan salah salin. Cocokkan dengan keluaran asli.')); else sidik.set(s, lok);
      });
      // 3) besaran janggal: satu angka ±10 kali tetangganya dan menjadi wajar bila koma digeser
      if (/\bCAR\b|abnormal return|return/i.test(t.judul + ' ' + t.catatan)) t.baris.forEach((r, i) => {
        if (i < t.kepala) return; const a = r.map((c, j) => ({ j, c, v: j ? U.angka(c) : NaN })).filter((x) => !isNaN(x.v) && /[.,]\d{3,}/.test(x.c) && isNaN(kurung(x.c))); if (a.length < 5) return;
        a.forEach((x, n) => { const tt = [a[n - 1], a[n + 1]].filter(Boolean).map((z) => Math.abs(z.v)); const md = tt.reduce((p, q) => p + q, 0) / tt.length; const s = Math.abs(x.v); if (md > 0.003 && s > md * 6 && s / 10 < md * 2.2 && s / 10 > md * 0.4) out.push(T('kuning', 'angka-janggal', `Angka ${x.c} sekitar ${Math.round(s / md)} kali nilai di sebelahnya.`, `${t.id} • ${r[0]} • ${kep[x.j] || ''}`, 'Periksa letak komanya di keluaran asli.')); });
      });
      // 4) jumlah kelompok vs total
      const jn = kep.findIndex((h, j) => j && /^(n|obs\.?|number of (firms?|compan(y|ies)|obs.*)|no\.? of (firms?|company|companies)|jumlah (perusahaan|sampel|responden))$/i.test(String(h).trim()));
      if (jn > 0) { const bd = t.baris.slice(t.kepala).map((r) => ({ l: r[0], n: U.angka(String(r[jn]).replace(/[.,](?=\d{3}\b)/g, '')) })).filter((x) => !isNaN(x.n)); const tot = bd.filter((x) => /^(total|all|full|global|semua|jumlah)/i.test(x.l)); if (tot.length === 1 && bd.length >= 3) { const s = bd.filter((x) => x !== tot[0]).reduce((p, x) => p + x.n, 0); if (s !== tot[0].n) out.push(T('kuning', 'jumlah-n', `Jumlah kelompok ${s.toLocaleString('id-ID')} tidak sama dengan total ${tot[0].n.toLocaleString('id-ID')}.`, `${t.id} • ${t.judul}`, 'Jelaskan selisihnya di naskah bila memang ada yang dikeluarkan.')); } }
    });
    return out;
  };

  const kataPenting = (t) => new Set((U.normal(t).match(/[a-z]{4,}/g) || []));
  M.teks = (p, u) => {
    const out = []; const t = String(u.draf || ''); if (!t.trim()) return out; const en = (p.kartu.bahasa || 'en') === 'en';
    const par = t.split(/\n\s*\n/).map((x) => x.trim()).filter((x) => U.kata(x) > 35 && !/^[#|[\-•]/.test(x)); const him = par.map(kataPenting);
    for (let i = 0; i < him.length; i++) for (let j = i + 1; j < him.length; j++) { let s = 0; him[i].forEach((k) => { if (him[j].has(k)) s++; }); if (s / (him[i].size + him[j].size - s) > 0.5) out.push(T('kuning', 'paragraf-ulang', `Paragraf ${i + 1} dan ${j + 1} isinya sangat mirip.`, par[j], 'Gabungkan atau hapus salah satunya.')); }
    if (en) {
      const sisa = [...new Set((t.replace(/\[[^\]]*\]/g, ' ').match(/\b(yang|dengan|untuk|pada|dari|seperti|adalah|dalam|terhadap|karena|tidak|sebagai|oleh)\b/g) || []))]; if (sisa.length) out.push(T('merah', 'sisa-indonesia', `Kata Indonesia tertinggal di naskah Inggris: ${sisa.join(', ')}.`, U.kalimat(t).find((k) => sisa.some((s) => new RegExp('\\b' + s + '\\b').test(k)))));
      U.kalimat(t).forEach((k) => {
        if (/\b(this|our|the present) (is|study is|paper is|research is|article is)?\s*(the )?first\b/i.test(k) && !/to (the best of )?our (best )?knowledge/i.test(k)) out.push(T('kuning', 'klaim-pertama', 'Klaim "first" tanpa pembatas.', k, 'Pastikan didukung pencarian Scite, lalu tulis "to the best of our knowledge".'));
        if (/^(hasil|robust|diskusi|simpulan|abstrak)$/.test(u.kunci) && /\b(stronger|larger|greater|more pronounced|higher|weaker|smaller)\b[^.]{0,90}\b(than|compared (to|with))\b/i.test(k) && /\b(firms?|markets?|group|sub-?sample|cap|sector|industr)/i.test(k) && !/differ|test|statistic|interaction|formally|p\s*[=<]/i.test(k)) out.push(T('abu', 'beda-kelompok', 'Klaim beda antarkelompok. Pastikan bedanya diuji, bukan hanya membandingkan bintang.', k, 'Tambahkan uji beda, atau tulis "although the difference is not formally tested".'));
      });
    }
    if (p.jenis === 'artikel') { const semua = p.unit.map((x) => x.draf || '').join('\n'); [['This study aims to', 1], ['Furthermore', 2], ['Moreover', 2], ['Interestingly', 2]].forEach(([f, m]) => { const re = new RegExp('\\b' + f + '\\b', 'g'); const n = (semua.match(re) || []).length; if (n > m && re.test(t)) out.push(T('abu', 'ulang-frasa', `"${f}" muncul ${n} kali di seluruh artikel (sasaran maksimal ${m}).`)); }); }
    if (u.kunci === 'metode' && MAS.konsep.berhipotesis(p) && p.kontrak && (p.kontrak.variabel || []).length) { const hl = p.kontrak.variabel.filter((v) => v.singkatan && v.singkatan.length > 1 && !new RegExp('\\b' + v.singkatan.replace(/[^\w]/g, '.') + '\\b').test(t)).map((v) => v.singkatan); if (hl.length) out.push(T('kuning', 'variabel-hilang', `Variabel di Kontrak Naskah belum disebut di bagian metode: ${hl.join(', ')}.`)); }
    if (p.kontrak && u.kontrakVersi && u.kontrakVersi < p.kontrak.versi) out.push(T('kuning', 'kontrak-lama', `Bagian ini ditulis dengan Kontrak Naskah v${u.kontrakVersi}; sekarang v${p.kontrak.versi}.`, '', 'Periksa apakah klaim, istilah, dan hipotesisnya masih sesuai.'));
    if (/\[BENTURAN KONTRAK/i.test(t)) out.push(T('merah', 'benturan', 'Claude menandai benturan dengan Kontrak Naskah.', (t.match(/\[BENTURAN KONTRAK[^\]]*\]/i) || [''])[0], 'Putuskan mana yang benar, lalu hapus penandanya.'));
    return out;
  };

  // ---- kemiripan: rangkaian kata yang sama dengan artikel sendiri
  const tembolok = new Map(); const N = 8;
  const kataList = (t) => String(t || '').toLowerCase().replace(/\([^()]*\d{4}[^()]*\)/g, ' ').replace(/\[[^\]]*\]/g, ' ').match(/[a-zà-ÿ]+/g) || [];
  const indeks = (d) => { const k = d.id + ':' + (d.teks || '').length; if (!tembolok.has(k)) { const w = kataList(d.teks); const s = new Set(); for (let i = 0; i + N <= w.length; i++) s.add(w.slice(i, i + N).join(' ')); tembolok.set(k, s); if (tembolok.size > 60) tembolok.delete(tembolok.keys().next().value); } return tembolok.get(k); };
  M.mirip = (teks, korpus) => {
    const hasil = []; if (!(korpus || []).length) return hasil;
    const kal = U.kalimat(String(teks || '').split(/\n#*\s*References/i)[0]);
    korpus.forEach((d) => { const s = indeks(d); if (!s.size) return; let kena = 0, tot = 0; const contoh = []; kal.forEach((k) => { const w = kataList(k); let ada = false; for (let i = 0; i + N <= w.length; i++) { tot++; if (s.has(w.slice(i, i + N).join(' '))) { kena++; ada = true; } } if (ada) contoh.push(k); }); if (kena) hasil.push({ id: d.id, judul: d.judul, persen: tot ? kena / tot * 100 : 0, contoh }); });
    return hasil.sort((a, b) => b.persen - a.persen);
  };
  M.cekMirip = (teks, korpus) => [].concat(...M.mirip(teks, korpus).filter((h) => h.persen >= 1 || h.contoh.length >= 2).slice(0, 3).map((h) => h.contoh.slice(0, 4).map((k) => T(h.persen >= 8 ? 'merah' : 'kuning', 'mirip-sendiri', `Kalimat sangat mirip dengan artikel Bapak "${h.judul}" (${U.angkaID(h.persen, 1)}% rangkaian ${N} kata di bagian ini sama).`, k, 'Tulis ulang dengan susunan berbeda dan sitasi artikel itu bila relevan.'))));
})(typeof window !== 'undefined' ? window : globalThis);
