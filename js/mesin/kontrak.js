/* ==========================================================================
   MRK ACADEMIC STUDIO: KONTRAK NASKAH
   Celah, hipotesis, arti variabel, istilah, dan klaim utama dikunci di awal lalu
   dibawa ke setiap prompt agar isi antarbagian konsisten. Tidak mengunci tahap.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const U = MAS.U;
  const K = MAS.kontrak = {};
  const F = {
    celah: ['Celah riset', 'Apa yang sudah ada dan oleh siapa, lalu apa yang belum diuji.'],
    kebaruan: ['Kebaruan', '1 sampai 3 butir, beda tajam dari studi terdekat.'],
    rq: ['Pertanyaan riset', 'RQ1: ... (satu per baris)'],
    hipotesis: ['Hipotesis', 'H1 (+): ... | mekanisme dan teori (satu per baris). Tanda: (+), (-), atau (≠).'],
    sampel: ['Sampel dan data', 'N awal, N akhir, N tiap kelompok, periode, sumber data.'],
    istilah: ['Istilah baku', 'Satu istilah untuk satu konsep, satu per baris.'],
    klaim: ['Klaim utama', 'Diisi setelah hasil ada. Tiap klaim menunjuk tabel dan kolomnya.'],
    batas: ['Batas klaim', 'Apa yang TIDAK dibuktikan studi ini.']
  };
  const BUKU = { celah: ['Celah yang diisi buku', 'Buku apa yang sudah ada dan apa yang belum tersedia.'], kebaruan: ['Posisi buku', 'Yang membedakan buku ini.'], rq: ['Busur argumen', 'Pertanyaan yang dijawab dari bab ke bab, satu per baris.'], sampel: ['Pembaca dan konteks', 'Pembaca sasaran, mata kuliah, dan konteks contoh.'], istilah: F.istilah, batas: ['Batas cakupan', 'Apa yang sengaja tidak dibahas.'] };
  K.bidang = (p) => Object.entries(p.jenis === 'buku' ? BUKU : F).map(([k, v]) => ({ k, nama: v[0], bantu: v[1] }));
  K.pakaiVariabel = (p) => p.jenis !== 'buku';
  K.KOLOM = [['nama', 'Variabel'], ['singkatan', 'Singkatan'], ['definisi', 'Definisi & satuan'], ['tinggi', 'Arti nilai TINGGI'], ['sumber', 'Sumber']];
  // Baris tabel variabel saja: catatan di bawah tabel (mis. [BENTURAN KONTRAK: ...]) tidak ikut
  const barisVariabel = (teks) => { const b = String(teks || '').split('\n'); const pipa = b.filter((x) => (x.match(/\|/g) || []).length >= 2); return U.parseTabel((pipa.length ? pipa : b.filter((x) => !/^\s*\[/.test(x))).join('\n')).filter((r) => r.length >= 2 && !/^variabel$/i.test(r[0])).map((r) => ({ nama: r[0] || '', singkatan: r[1] || '', definisi: r[2] || '', tinggi: r[3] || '', sumber: r[4] || '' })); };
  // Kontrak yang tersimpan sebelum v2.7 bisa memuat baris yang terbelah di titik koma; dirangkai ulang sekali saja
  const pulihkan = (k) => { if (!(k.variabel || []).some((v) => /^\s*\|/.test(v.nama || ''))) return; const terkunci = k.sidik && k.sidik === sidik(k); k.variabel = [].concat(...k.variabel.map((v) => (/^\s*\|/.test(v.nama) ? barisVariabel([v.nama, v.singkatan, v.definisi, v.tinggi, v.sumber].filter(Boolean).join('; ')) : /^\s*\[/.test(v.nama) ? [] : [v]))); if (terkunci) k.sidik = sidik(k); };
  K.siapkan = (p) => { p.kontrak = Object.assign({ versi: 0, dikunci: false, isi: {}, variabel: [], sidik: '' }, p.kontrak || {}); pulihkan(p.kontrak); return p.kontrak; };
  K.ada = (p) => { const k = p.kontrak; return !!(k && (Object.values(k.isi || {}).some((x) => String(x || '').trim()) || (k.variabel || []).length)); };
  const sidik = (k) => JSON.stringify([k.isi, k.variabel]);
  K.berubah = (p) => { const k = K.siapkan(p); return k.dikunci && k.sidik !== sidik(k); };
  // Kunci: nomor versi naik hanya bila isinya berubah; bagian yang ditulis dengan versi lama ditandai untuk diperiksa ulang
  K.kunci = (p) => { const k = K.siapkan(p); const s = sidik(k); if (k.sidik !== s) { k.versi++; k.sidik = s; } k.dikunci = true; k.tanggal = U.tanggal(); return k.versi; };
  K.perluPeriksa = (p) => (p.kontrak && p.kontrak.versi ? p.unit.filter((u) => u.draf && u.kontrakVersi && u.kontrakVersi < p.kontrak.versi) : []);
  K.teks = (p) => {
    if (!K.ada(p)) return ''; const k = p.kontrak; const out = [`KONTRAK NASKAH v${k.versi || 'draf'}${k.dikunci ? ' (dikunci)' : ''}`];
    K.bidang(p).forEach((f) => { const v = String(k.isi[f.k] || '').trim(); if (v) out.push(`${f.nama}:\n${v}`); });
    if ((k.variabel || []).length && K.pakaiVariabel(p)) out.push('Variabel (nama | singkatan | definisi | arti nilai TINGGI | sumber):\n' + k.variabel.filter((v) => v.nama || v.singkatan).map((v) => '- ' + K.KOLOM.map(([x]) => v[x] || '-').join(' | ')).join('\n'));
    return out.join('\n');
  };
  K.formatJawaban = (p) => K.bidang(p).map((f) => `## ${f.nama}\n<${f.bantu}>`).join('\n') + (K.pakaiVariabel(p) ? '\n## Variabel\n| Variabel | Singkatan | Definisi & satuan | Arti nilai tinggi | Sumber |\n| ... | ... | ... | ... | ... |' : '');
  K.urai = (p, teks) => {
    const t = U.bacaJawaban(teks).teks; const bag = {}; let kini = null;
    t.split('\n').forEach((b) => { const m = b.match(/^#{2,3}\s+(.+?)\s*$/); if (m) { kini = U.normal(m[1]); bag[kini] = []; } else if (kini) bag[kini].push(b); });
    const k = K.siapkan(p); let n = 0;
    K.bidang(p).forEach((f) => { const x = Object.keys(bag).find((z) => z.startsWith(U.normal(f.nama))); const v = x ? bag[x].join('\n').trim() : ''; if (v) { k.isi[f.k] = v; n++; } });
    const v = Object.keys(bag).find((z) => z.startsWith('variabel'));
    if (v && K.pakaiVariabel(p)) { const rows = barisVariabel(bag[v].join('\n')); if (rows.length) { k.variabel = rows; n++; } }
    return n;
  };
  // Baris hipotesis → {id, arah, pernyataan}
  K.hipotesis = (p) => String((((p.kontrak || {}).isi || {}).hipotesis) || '').split('\n').map((b) => b.match(/^\W*(H\d+[a-z]?)\s*(?:\(\s*([+\-−≠])\s*\))?\s*[:.]\s*(.+)$/i)).filter(Boolean).map((m) => ({ id: m[1].toUpperCase(), arah: (m[2] || '≠').replace('−', '-'), pernyataan: m[3].split('|')[0].trim() }));
  K.keRegistri = (p) => { let n = 0; K.hipotesis(p).forEach((h) => { const a = p.registri.hipotesis.find((x) => x.id === h.id); if (a) { a.pernyataan = h.pernyataan; a.arah = h.arah; } else { p.registri.hipotesis.push(Object.assign({ tabel: '', baris: '', kolKoef: '', kolP: '' }, h)); n++; } }); return n; };
  K.hubungkan = (p) => (p.registri && (p.registri.hipotesis || []).length ? MAS.registri.hubungkan(p.registri, ((p.kontrak || {}).variabel || []).concat((p.instrumen || {}).konstruk || [])) : 0);
  // Matriks: hipotesis → uji → hasil → muncul di pembahasan & simpulan
  K.matriks = (p) => {
    const cari = (re) => p.unit.filter((u) => re.test(u.kunci || '') && u.draf).map((u) => u.draf).join('\n'); const hasil = cari(/^(hasil|robust|diskusi)/) || p.unit.filter((u) => /hasil|pembahasan/i.test(u.judul) && u.draf).map((u) => u.draf).join('\n');
    const simpul = cari(/^simpulan/) || p.unit.filter((u) => /kesimpulan/i.test(u.judul) && u.draf).map((u) => u.draf).join('\n');
    const sebut = (t, id) => new RegExp('\\b(' + id + '|' + id.replace(/^H/, 'Hypothesis ') + '|' + id.replace(/^H/, 'Hipotesis ') + ')\\b', 'i').test(t);
    return MAS.registri.ringkasHipotesis(p.registri).map((h) => ({ id: h.id, pernyataan: h.pernyataan, tabel: h.tabel ? `${h.tabel}${h.kolKoef ? ', ' + h.kolKoef : ''}` : '', status: h.status, bahas: hasil ? sebut(hasil, h.id) : null, simpul: simpul ? true : null }));
  };
})(typeof window !== 'undefined' ? window : globalThis);
