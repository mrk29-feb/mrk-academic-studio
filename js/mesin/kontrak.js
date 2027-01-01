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
    data: ['Data minimum', 'Untuk tiap pertanyaan: RQ | kelompok data | jumlah minimum (angka) | sumbernya. Satu per baris.'],
    istilah: ['Istilah baku', 'Satu istilah untuk satu konsep, satu per baris.'],
    klaim: ['Klaim utama', 'Diisi setelah hasil ada. Tiap klaim menunjuk tabel dan kolomnya.'],
    batas: ['Batas klaim', 'Apa yang TIDAK dibuktikan studi ini.']
  };
  const BUKU = { celah: ['Celah yang diisi buku', 'Buku apa yang sudah ada dan apa yang belum tersedia.'], kebaruan: ['Posisi buku', 'Yang membedakan buku ini.'], rq: ['Busur argumen', 'Pertanyaan yang dijawab dari bab ke bab, satu per baris.'], sampel: ['Pembaca dan konteks', 'Pembaca sasaran, mata kuliah, dan konteks contoh.'], istilah: F.istilah, batas: ['Batas cakupan', 'Apa yang sengaja tidak dibahas.'] };
  K.bidang = (p) => Object.entries(p.jenis === 'buku' ? BUKU : F).map(([k, v]) => ({ k, nama: v[0], bantu: v[1] }));
  K.pakaiVariabel = (p) => p.jenis !== 'buku';
  // Peran tiap variabel ditetapkan di awal. Tidak semua variabel punya hipotesis, tetapi semuanya wajib punya peran.
  K.PERAN = { bebas: 'Bebas', mediator: 'Mediator', moderator: 'Moderator', terikat: 'Terikat', kontrol: 'Kontrol', kelompok: 'Pembeda kelompok', pembanding: 'Pembanding' };
  K.UTAMA = ['bebas', 'mediator', 'moderator', 'terikat'];
  K.KOLOM = [['nama', 'Variabel'], ['inggris', 'Nama Inggris'], ['singkatan', 'Singkatan'], ['peran', 'Peran'], ['definisi', 'Definisi & satuan'], ['tinggi', 'Arti nilai TINGGI'], ['sumber', 'Sumber']];
  // Baris tabel variabel saja: catatan di bawah tabel (mis. [BENTURAN KONTRAK: ...]) tidak ikut
  const barisVariabel = (teks) => { const b = String(teks || '').split('\n'); const pipa = b.filter((x) => (x.match(/\|/g) || []).length >= 2); const baris = U.parseTabel((pipa.length ? pipa : b.filter((x) => !/^\s*\[/.test(x))).join('\n')).filter((r) => r.length >= 2); const RK = [['inggris', /inggris|english/i], ['singkatan', /singkat|kode/i], ['peran', /^peran|role/i], ['definisi', /definisi/i], ['tinggi', /tinggi/i], ['sumber', /sumber/i], ['nama', /^variabel|^nama/i]]; const kep = baris.find((r) => /^variabel$/i.test(r[0])); const kol = kep ? kep.map((h) => (RK.find(([, re]) => re.test(h)) || [''])[0]) : ['nama', 'singkatan', 'definisi', 'tinggi', 'sumber'];
    return baris.filter((r) => r !== kep).map((r) => { const o = { nama: '', singkatan: '', definisi: '', tinggi: '', sumber: '' }; kol.forEach((k, i) => { if (k) o[k] = r[i] || ''; }); if (o.peran) o.peran = K.bacaPeran(o.peran); return o; }); };
  K.bacaPeran = (s) => { const x = U.normal(s); return (Object.entries({ kontrol: /kontrol|control/, kelompok: /kelompok|subsampel|sub-sampel|group/, pembanding: /pembanding|pemeriksa|validasi|check/, moderator: /moderat/, mediator: /mediat/, terikat: /terikat|dependen(?!.*in)|outcome|endogen/, bebas: /bebas|independen|eksogen/ }).find(([, re]) => re.test(x)) || [''])[0]; };
  // Kontrak yang tersimpan sebelum v2.7 bisa memuat baris yang terbelah di titik koma; dirangkai ulang sekali saja
  const pulihkan = (k) => { if (!(k.variabel || []).some((v) => /^\s*\|/.test(v.nama || ''))) return; const terkunci = k.sidik && k.sidik === sidik(k); k.variabel = [].concat(...k.variabel.map((v) => (/^\s*\|/.test(v.nama) ? barisVariabel([v.nama, v.singkatan, v.definisi, v.tinggi, v.sumber].filter(Boolean).join('; ')) : /^\s*\[/.test(v.nama) ? [] : [v]))); if (terkunci) k.sidik = sidik(k); };
  K.siapkan = (p) => { p.kontrak = Object.assign({ versi: 0, dikunci: false, isi: {}, variabel: [], sidik: '' }, p.kontrak || {}); pulihkan(p.kontrak); return p.kontrak; };
  K.ada = (p) => { const k = p.kontrak; return !!(k && (Object.values(k.isi || {}).some((x) => String(x || '').trim()) || (k.variabel || []).length)); };
  const sidik = (k) => JSON.stringify([k.isi, k.variabel]);
  K.berubah = (p) => { const k = K.siapkan(p); return k.dikunci && k.sidik !== sidik(k); };
  // Kunci: nomor versi naik hanya bila isinya berubah; bagian yang ditulis dengan versi lama ditandai untuk diperiksa ulang
  K.kunci = (p) => { const k = K.siapkan(p); const s = sidik(k); if (k.sidik !== s) { k.versi++; k.sidik = s; } k.inti = K.inti(p); k.dikunci = true; k.tanggal = U.tanggal(); return k.versi; };
  K.perluPeriksa = (p) => (p.kontrak && p.kontrak.versi ? p.unit.filter((u) => u.draf && u.kontrakVersi && u.kontrakVersi < p.kontrak.versi) : []);
  K.teks = (p, polos) => {
    if (!K.ada(p)) return ''; const k = p.kontrak; const out = [`KONTRAK NASKAH v${k.versi || 'draf'}${k.dikunci ? ' (dikunci)' : ''}`];
    K.bidang(p).forEach((f) => { const v = String(k.isi[f.k] || '').trim(); if (v) out.push(`${f.nama}:\n${v}`); });
    if ((k.variabel || []).length && K.pakaiVariabel(p)) out.push('Variabel (nama | nama Inggris | singkatan | peran | definisi | arti nilai TINGGI | sumber):\n' + K.peran(p).filter((v) => v.nama || v.singkatan).map((v) => '- ' + K.KOLOM.map(([x]) => (x === 'peran' ? K.PERAN[v.peran] || 'belum ditetapkan' : v[x] || '-')).join(' | ')).join('\n'));
    const pb = MAS.bib ? MAS.bib.pengaturan(p) : []; if (pb.length) out.push('Pengaturan peta (dicatat otomatis dari berkas):\n' + pb.map((x) => '- ' + x).join('\n'));
    const bt = !polos && MAS.data ? MAS.data.batas(p) : []; if (bt.length) out.push('Batas data yang sudah diputuskan penulis (akui terus terang di metode dan keterbatasan; jangan mengklaim pertanyaannya terjawab penuh):\n' + bt.map((x) => '- ' + x).join('\n'));
    const nk = !polos && MAS.konsep ? MAS.konsep.untukNaskah(p) : []; if (nk.length) out.push('Catatan penguji untuk naskah (ikuti di bagian yang sesuai):\n' + nk.map((x) => '- ' + x).join('\n'));
    return out.join('\n');
  };
  K.formatJawaban = (p) => K.bidang(p).map((f) => `## ${f.nama}\n<${f.bantu}>`).join('\n') + (K.pakaiVariabel(p) ? '\n## Variabel\n| Variabel | Nama Inggris | Singkatan | Peran | Definisi & satuan | Arti nilai tinggi | Sumber |\n|---|---|---|---|---|---|---|\n| ... | ... | ... | bebas, mediator, moderator, terikat, kontrol, pembeda kelompok, atau pembanding | ... | ... | ... |\n## Usulan perubahan\n<perubahan pada konsep awal yang menurutmu perlu, beserta alasannya; tulis "tidak ada" bila tidak ada>' : '');
  K.urai = (p, teks) => {
    const t = U.bacaJawaban(teks).teks; const bag = {}; let kini = null;
    t.split('\n').forEach((b) => { const m = b.match(/^#{2,3}\s+(.+?)\s*$/); if (m) { kini = U.normal(m[1]); bag[kini] = []; } else if (kini) bag[kini].push(b); });
    const k = K.siapkan(p); let n = 0;
    K.bidang(p).forEach((f) => { const x = Object.keys(bag).find((z) => z.startsWith(U.normal(f.nama))); const v = x ? bag[x].join('\n').trim() : ''; if (v) { k.isi[f.k] = v; n++; } });
    const v = Object.keys(bag).find((z) => z.startsWith('variabel'));
    if (v && K.pakaiVariabel(p)) { const rows = barisVariabel(bag[v].join('\n')); if (rows.length) { k.variabel = rows; n++; } }
    const us = Object.keys(bag).find((z) => z.startsWith('usulan perubahan')); if (us) { const x = bag[us].join('\n').trim(); k.usulan = /^\W*tidak ada\b.{0,3}$/i.test(x) ? '' : x; }
    return n;
  };
  // Baris hipotesis → {id, arah, pernyataan}
  K.hipotesis = (p) => String((((p.kontrak || {}).isi || {}).hipotesis) || '').split('\n').map((b) => b.match(/^\W*(H\d+[a-z]?)\s*(?:\(\s*([+\-−≠])\s*\))?\s*[:.]\s*(.+)$/i)).filter(Boolean).map((m) => ({ id: m[1].toUpperCase(), arah: (m[2] || '≠').replace('−', '-'), pernyataan: m[3].split('|')[0].trim() }));
  // Jalur tiap hipotesis: siapa memengaruhi siapa, lewat apa, dan siapa moderatornya (nomor variabel)
  K.jalur = (p, vars) => {
    const kenal = MAS.registri.pengenal(vars || (p.kontrak || {}).variabel || []);
    return K.hipotesis(p).map((h) => {
      const t = h.pernyataan; const m = kenal(t); const o = { id: h.id, dari: [], ke: null, lewat: [], moderator: null }; if (m.length < 2) return o;
      const belah = t.split(/\b(?:melalui|through|via)\b/i);
      if (belah.length === 2) { const a = kenal(belah[0]); const z = kenal(belah[1]); if (a.length >= 2 && z.length) return Object.assign(o, { dari: a.slice(0, -1), ke: a[a.length - 1], lewat: z }); }
      const y = m[m.length - 1]; if (/moderat|weaken|strengthen|memoderasi|(?:mem|me)?per(?:lemah|kuat)|m?elemahkan|(?:me)?nguatkan|interact/i.test(t) && m.length >= 3) return Object.assign(o, { dari: m.slice(1, -1), ke: y, moderator: m[0] });
      if (/mediat|memediasi/i.test(t) && m.length === 3) return Object.assign(o, { dari: [m[1]], ke: y, lewat: [m[0]] });
      return Object.assign(o, { dari: m.slice(0, -1), ke: y });
    });
  };
  // Peran: yang ditulis di Kontrak menang; yang kosong dibaca dari hipotesis
  K.peran = (p) => {
    const v = (p.kontrak || {}).variabel || []; const j = K.jalur(p); const x = new Set(), y = new Set(), md = new Set(), mo = new Set();
    j.forEach((h) => { h.dari.forEach((i) => x.add(i)); if (h.ke != null) y.add(h.ke); h.lewat.forEach((i) => md.add(i)); if (h.moderator != null) mo.add(h.moderator); });
    return v.map((a, i) => { const hip = j.filter((h) => h.dari.includes(i) || h.ke === i || h.lewat.includes(i) || h.moderator === i).map((h) => h.id); const oto = mo.has(i) ? 'moderator' : md.has(i) || (x.has(i) && y.has(i)) ? 'mediator' : y.has(i) ? 'terikat' : x.has(i) ? 'bebas' : ''; return Object.assign({}, a, { peran: a.peran || oto, oto: !a.peran, hip }); });
  };
  // Inti model: hipotesis dan variabel. Perubahan inti harus disengaja.
  K.inti = (p) => ({ h: K.hipotesis(p).map((h) => `${h.id} (${h.arah}) ${h.pernyataan}`), v: K.peran(p).map((v) => `${v.nama} (${K.PERAN[v.peran] || 'tanpa peran'})`) });
  K.bedaInti = (p) => { const a = (p.kontrak || {}).inti; if (!a) return []; const b = K.inti(p); const beda = (l, m, n) => l.filter((z) => !m.includes(z)).map((z) => n + ' ' + z); return beda(a.h, b.h, 'Hilang atau berubah:').concat(beda(b.h, a.h, 'Baru:'), beda(a.v, b.v, 'Hilang atau berubah:'), beda(b.v, a.v, 'Baru:')); };
  K.hipotesisAwal = (p) => [...new Map(String(p.ringkasan || '').split('\n').map((b) => b.match(/^\W*(H\d+[a-z]?)\s*(?:\([^)]*\))?\s*[:.]\s*(.+)$/i)).filter(Boolean).map((m) => [m[1].toUpperCase(), m[2].trim()])).entries()].map(([id, pernyataan]) => ({ id, pernyataan }));
  // Keselarasan dari ide sampai instrumen
  K.selaras = (p) => {
    const t = []; if (p.jenis === 'buku' || !K.ada(p)) return t; const T = (tingkat, pesan, saran) => t.push({ tingkat, kode: 'selaras', pesan, cuplikan: '', saran: saran || '' }); const v = K.peran(p).filter((x) => x.nama); const h = K.hipotesis(p); const awal = K.hipotesisAwal(p);
    const hilang = awal.filter((a) => !h.some((x) => x.id === a.id)); if (hilang.length) T('merah', `${hilang.map((x) => x.id).join(', ')} ada di konsep awal (tab Ideasi) tetapi tidak ada di Kontrak. Konsep awal memuat ${awal.length} hipotesis, Kontrak ${h.length}.`, 'Perbarui Kontrak agar hipotesisnya kembali seperti konsep awal, atau ubah ringkasan bila memang sengaja.');
    const tambah = awal.length ? h.filter((x) => !awal.some((a) => a.id === x.id)) : []; if (tambah.length) T('kuning', `${tambah.map((x) => x.id).join(', ')} ada di Kontrak tetapi tidak ada di konsep awal.`);
    if (p.jenis === 'artikel' && !(p.cekData || {}).baris && !p.unit.some((u) => u.draf)) { const s = String((p.kontrak.isi || {}).data || ''); if (!/\d/.test(s)) T('kuning', 'Data minimum tiap pertanyaan belum berupa angka.', 'Isi kolom Data minimum sebelum mengunci. Tanpa itu, kekurangan data baru ketahuan setelah naskah ditulis.'); }
    if (MAS.konsep.berhipotesis(p)) v.filter((x) => !x.peran).forEach((x) => T('kuning', `${x.nama} belum punya peran dan tidak muncul di hipotesis.`, 'Pilih perannya di Kamus variabel, atau hapus bila tidak dipakai.'));
    v.filter((x) => K.UTAMA.includes(x.peran) && !x.hip.length).forEach((x) => T('merah', `${x.nama} berperan sebagai ${K.PERAN[x.peran].toLowerCase()} tetapi tidak ada di hipotesis mana pun.`, 'Tambahkan hipotesisnya, atau ubah perannya menjadi kontrol, pembeda kelompok, atau pembanding.'));
    const kk = (p.instrumen || {}).konstruk || []; const cocok = (k) => v.some((x) => (x.singkatan && U.normal(x.singkatan) === U.normal(k.singkatan)) || U.normal(x.nama) === U.normal(k.nama)); kk.filter((k) => !cocok(k)).forEach((k) => T('merah', `Konstruk "${k.nama}" ada di instrumen tetapi tidak ada di Kontrak.`, 'Samakan nama atau singkatannya dengan Kontrak.')); return t;
  };
  K.keRegistri = (p) => { let n = 0; { const ada = new Set(K.hipotesis(p).map((h) => h.id)); if (ada.size) p.registri.hipotesis = p.registri.hipotesis.filter((h) => ada.has(h.id) || h.tabel || !/^H\d/.test(h.id)); } K.hipotesis(p).forEach((h) => { const a = p.registri.hipotesis.find((x) => x.id === h.id); if (a) { a.pernyataan = h.pernyataan; a.arah = h.arah; } else { p.registri.hipotesis.push(Object.assign({ tabel: '', baris: '', kolKoef: '', kolP: '' }, h)); n++; } }); return n; };
  K.hubungkan = (p) => (p.registri && (p.registri.hipotesis || []).length ? MAS.registri.hubungkan(p.registri, ((p.kontrak || {}).variabel || []).concat((p.instrumen || {}).konstruk || [])) : 0);
  // Matriks: hipotesis → uji → hasil → muncul di pembahasan & simpulan
  K.matriks = (p) => {
    const cari = (re) => p.unit.filter((u) => re.test(u.kunci || '') && u.draf).map((u) => u.draf).join('\n'); const hasil = cari(/^(hasil|robust|diskusi)/) || p.unit.filter((u) => /hasil|pembahasan/i.test(u.judul) && u.draf).map((u) => u.draf).join('\n');
    const simpul = cari(/^simpulan/) || p.unit.filter((u) => /kesimpulan/i.test(u.judul) && u.draf).map((u) => u.draf).join('\n');
    const sebut = (t, id) => new RegExp('\\b(' + id + '|' + id.replace(/^H/, 'Hypothesis ') + '|' + id.replace(/^H/, 'Hipotesis ') + ')\\b', 'i').test(t);
    return MAS.registri.ringkasHipotesis(p.registri).map((h) => ({ id: h.id, pernyataan: h.pernyataan, tabel: h.tabel ? `${h.tabel}${h.kolKoef ? ', ' + h.kolKoef : ''}` : '', status: h.status, bahas: hasil ? sebut(hasil, h.id) : null, simpul: simpul ? true : null }));
  };
})(typeof window !== 'undefined' ? window : globalThis);
