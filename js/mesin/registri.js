/* ==========================================================================
   MRK ACADEMIC STUDIO: REGISTRI ANGKA, GAMBAR, REKOMENDASI, HIPOTESIS
   Membaca output EViews/SmartPLS/Stata (tempel, CSV, XLSX), memeriksa ambang uji
   secara mekanis, dan mencocokkan tafsiran Claude dengan angka registri.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const U = MAS.U;
  const R = MAS.registri = {};

  R.kosong = () => ({ tabel: [], nilai: [], gambar: [], rekomendasi: [], hipotesis: [] });
  R.idBaru = (reg, awalan, daftar) => { let n = 1; const ada = new Set((reg[daftar] || []).map((x) => x.id)); while (ada.has(awalan + n)) n++; return awalan + n; };

  R.buatTabel = (reg, baris, meta) => {
    const m = meta || {};
    const t = { id: m.id || R.idBaru(reg, 'T', 'tabel'), judul: m.judul || '', sumber: m.sumber || '', catatan: m.catatan || '', baris: baris.map((r) => r.map((c) => String(c == null ? '' : c))), kepala: m.kepala == null ? 1 : m.kepala, bab: m.bab || '' };
    reg.tabel.push(t); return t;
  };
  // XLSX/CSV → array baris (SheetJS global)
  R.dariLembar = (buf, namaLembar) => {
    const X = root.XLSX; const wb = X.read(buf, { type: 'array' });
    const nm = namaLembar || wb.SheetNames[0];
    return { lembar: wb.SheetNames, baris: X.utils.sheet_to_json(wb.Sheets[nm], { header: 1, raw: false, defval: '' }).filter((r) => r.some((c) => String(c).trim())) };
  };

  // Bintang & signifikansi sel
  R.bintang = (s) => (String(s).match(/\*/g) || []).length;
  const kolP = (kepala) => kepala.findIndex((h) => /^\s*(p[\s-]*(value|values)?|prob\.?|sig\.?|p\s*>\s*\|?[tz]\|?)\s*$/i.test(h) || /p[\s-]?value|prob/i.test(h));

  // Semua angka di registri, dengan konteks
  R.semuaAngka = (reg) => {
    const out = [];
    (reg.tabel || []).forEach((t) => {
      const kep = t.baris[0] || []; const ip = kolP(kep);
      t.baris.forEach((r, i) => {
        if (i < t.kepala) return;
        r.forEach((c, j) => {
          const v = U.angka(c); if (isNaN(v) || j === 0 && !/^[-\d.,*()\s]+$/.test(c)) return;
          const des = ((String(c).replace(/[*()\s]/g, '').match(/[.,](\d+)$/) || [])[1] || '').length;
          const pVal = ip >= 0 && ip !== j ? U.angka(r[ip]) : NaN;
          out.push({ nilai: v, tampil: c, des, lokasi: `${t.id} • ${r[0] || 'baris ' + i} • ${kep[j] || 'kolom ' + (j + 1)}`, label: r[0], kolom: kep[j] || '', bintang: R.bintang(c), p: pVal, tabel: t.id });
        });
      });
    });
    (reg.nilai || []).forEach((n) => { const v = U.angka(n.nilai); if (!isNaN(v)) out.push({ nilai: v, tampil: String(n.nilai), des: ((String(n.nilai).match(/[.,](\d+)$/) || [])[1] || '').length, lokasi: `${n.id} • ${n.label}`, label: n.label, kolom: n.satuan || '', bintang: R.bintang(n.nilai), p: NaN, tabel: n.id }); });
    return out;
  };

  // ------------------------------------------------------------------
  // CEK AMBANG UJI per tabel
  // ------------------------------------------------------------------
  R.cekUji = (reg, kunciAmbang) => {
    const A = root.MAS_DATA.AMBANG; const temuan = []; const kunci = kunciAmbang && kunciAmbang.length ? kunciAmbang : Object.keys(A);
    const nilai = (x) => U.angka(x);
    const uji = (a, v, lokasi, kode) => {
      if (isNaN(v) || a.arah === 'info') return;
      if (a.arah === 'min' && v < a.batas) temuan.push({ tingkat: a.lunak != null && v >= a.lunak ? 'kuning' : 'merah', kode: 'ambang-' + kode, pesan: `${a.nama} ${U.angkaID(v, 3)} di bawah ${a.batas}${a.catatan ? ' (' + a.catatan + ')' : ''}.`, cuplikan: lokasi });
      if (a.arah === 'maks' && v > a.batas) temuan.push({ tingkat: kode === 'p' ? 'abu' : 'merah', kode: 'ambang-' + kode, pesan: `${a.nama} ${U.angkaID(v, 3)} di atas ${a.batas}${a.catatan ? ' (' + a.catatan + ')' : ''}.`, cuplikan: lokasi });
      if (a.atas != null && v > a.atas) temuan.push({ tingkat: 'kuning', kode: 'ambang-' + kode, pesan: `${a.nama} ${U.angkaID(v, 3)} di atas ${a.atas} (indikasi redundansi).`, cuplikan: lokasi });
    };
    (reg.tabel || []).forEach((t) => {
      const kep = t.baris[0] || [];
      kunci.forEach((k) => {
        const a = A[k]; if (!a) return;
        if (k !== 'p' && a.pola.test(t.judul || '') && !kep.some((h) => a.pola.test(h))) {
          // seluruh tabel adalah matriks uji (mis. HTMT): cek semua sel numerik kecuali diagonal 1
          t.baris.forEach((r, i) => { if (i < t.kepala) return; r.forEach((c, j) => { if (j === 0) return; const v = nilai(c); if (!isNaN(v) && v !== 1) uji(a, v, `${t.id} • ${r[0]} • ${kep[j] || ''}`, k); }); });
          return;
        }
        kep.forEach((h, j) => { if (j > 0 && a.pola.test(h)) t.baris.forEach((r, i) => { if (i >= t.kepala) uji(a, nilai(r[j]), `${t.id} • ${r[0]} • ${h}`, k); }); });
        if (k !== 'p') t.baris.forEach((r, i) => { if (i >= t.kepala && a.pola.test(r[0] || '')) { const j = r.findIndex((c, jj) => jj > 0 && !isNaN(nilai(c))); if (j > 0) uji(a, nilai(r[j]), `${t.id} • ${r[0]}`, k); } });
      });
    });
    return temuan;
  };

  // ------------------------------------------------------------------
  // CEK TAFSIRAN: angka & klaim di teks Claude vs registri
  // ------------------------------------------------------------------
  const RE_TIDAK = /\b(?:tidak|belum|bukan|tanpa)\b[^.;,]{0,45}?(?:signifikan|bermakna)|\b(?:no|not|nor|neither|never|without|cannot|fail(?:s|ed)? to|lacks?|lacked)\b[^.;,]{0,45}?significan(?:t|ce|tly)|n[’']t\b[^.;,]{0,40}?significan|insignifican|non-?significan/i;
  // Angka baku yang memang tidak ada di tabel hasil: ambang uji dan taraf signifikansi
  const BAKU = new Set([0.001, 0.005, 0.01, 0.02, 0.05, 0.08, 0.1, 0.15, 0.19, 0.2, 0.25, 0.33, 0.35, 0.4, 0.5, 0.6, 0.67, 0.7, 0.708, 0.75, 0.8, 0.85, 0.9, 0.95, 1.28, 1.64, 1.645, 1.65, 1.96, 2.33, 2.57, 2.576, 2.58, 3.3, 3.33]);
  const RE_AMBANG = /[<>≤≥]\s*$|\b(?:below|above|under|over|exceed\w*|surpass\w*|threshold\w*|cut-?offs?|criteri\w+|benchmark\w*|at least|at most|minimum|maximum|recommended|less than|greater than|lower than|higher than|more than|suggested|acceptable|liberal|conservative|stricter|di bawah|di atas|melebihi|minimal|maksimal|ambang|batas|kriteria|kurang dari|lebih dari|disarankan|significance level|level of|taraf)\b[^.;]{0,55}$/i;
  R.angkaBaku = (kal, a) => { const v = Math.abs(a.v); if (/a priori|power analysis|minimum sample|inverse square root|design effect|intracluster|sampel minimum|daya uji/i.test(kal)) return true; // perhitungan ukuran sampel bukan hasil penelitian
    if (!BAKU.has(v)) return false; const s = kal.slice(0, a.idx); const e = kal.slice(a.idx + a.s.length, a.idx + a.s.length + 32); return RE_AMBANG.test(s) || /^\s*(?:%\s*)?(?:\([^)]*\)\s*)?(?:significance\s+)?(?:level|threshold|cut-?off|criterion|taraf|ambang)/i.test(e); };
  // Koefisien dibedakan dari statistik pendampingnya (p, t, SE, CI, R², N)
  const RE_PENDAMPING = /(?:\b(?:p|t|z|f|q|se|s\.e\.|sd|ci|n|vif|srmr|htmt|ave|cr)|(?:adjusted\s+)?[rfq](?:²|2)|chi-?square|χ²|p-?values?|t-?(?:values?|statistics?)|standard errors?|std\.? err\w*)\s*(?:\([^)]*\)\s*)?(?:[=<>≤≥:]|is|was|of|adalah|sebesar)?\s*$/i;
  const RE_SIG = /signifikan|significant|bermakna/i;
  const RE_POS = /\bpositi(f|ve)\b|meningkatkan|increase[sd]?\b|higher\b|lebih tinggi/i;
  const RE_NEG = /\bnegati(f|ve)\b|menurunkan|decrease[sd]?\b|decline[sd]?\b|lower\b|lebih rendah/i;
  R.angkaDiTeks = (teks, bahasa) => {
    const out = []; const re = /(?<![\w.,])[-−–]?\d+(?:[.,]\d+)+(?![\w])|(?<![\w.,])[-−–]?\d+(?:[.,]\d+)?(?=\s?%)/g; let m;
    while ((m = re.exec(teks))) {
      const s = m[0]; if (/^\d{4}$/.test(s)) continue;
      // ribuan: "1,732 firms" (Inggris) atau "1.732 perusahaan" (Indonesia). 0.312 dan 5.115 adalah desimal, wajib dicek.
      const pr = bahasa === 'en' ? ',' : bahasa === 'id' ? '.' : '[.,]'; const benda = /^\s*(?:%|[\p{L}-]+\s+)?(?:firm|compan|observ|respond|respons|participant|customer|consumer|household|sample|subsample|bootstrap|iteration|article|student|store|vendor|seller|bank|event|day|perusahaan|observasi|responden|sampel|rumah tangga|pelanggan|orang|unit|kali|mahasiswa|toko|pedagang)/iu.test(teks.slice(m.index + s.length));
      if (/^[-−–]?[1-9]\d{0,2}([.,]\d{3}){2,}$/.test(s) || (new RegExp('^[1-9]\\d{0,2}' + (pr.length > 1 ? pr : '\\' + pr) + '\\d{3}$').test(s) && (bahasa === 'en' || benda))) continue;
      const v = U.angka(s); const des = ((s.match(/[.,](\d+)$/) || [])[1] || '').length;
      if (!isNaN(v)) out.push({ s, v, des, idx: m.index });
    }
    return out;
  };
  R.cocok = (angkaTeks, daftar) => daftar.filter((a) => {
    const d = angkaTeks.des; if (d === 0) return Math.abs(a.nilai - angkaTeks.v) < 1e-9;
    const f = Math.pow(10, d);
    return Math.round(a.nilai * f) === Math.round(angkaTeks.v * f) || Math.round(a.nilai * 100 * f) === Math.round(angkaTeks.v * f);
  });
  R.cekKlaim = (teks, reg, bahasa) => {
    const temuan = []; const daftar = R.semuaAngka(reg); if (!daftar.length) return temuan;
    U.kalimat(teks).forEach((kal) => {
      const angka = R.angkaDiTeks(kal, bahasa); const inti = angka.filter((a) => a.des >= 2 && !R.angkaBaku(kal, a) && !RE_PENDAMPING.test(kal.slice(0, a.idx))); const satu = inti.length === 1; const adaSitasi = MAS.pustaka.sitasiDiTeks(kal).length > 0;
      angka.forEach((a) => {
        if (a.des < 2) return; // hanya angka berpresisi (≥2 desimal) yang diwajibkan cocok
        if (R.angkaBaku(kal, a)) return;
        const c = R.cocok(a, daftar);
        if (!c.length && adaSitasi) { temuan.push({ tingkat: 'kuning', kode: 'angka-studi-lain', pesan: `Angka ${a.s} tidak ada di registri. Pastikan berasal dari studi yang disitasi di kalimat ini.`, cuplikan: kal }); return; }
        if (!c.length) { temuan.push({ tingkat: 'merah', kode: 'angka-asing', pesan: `Angka ${a.s} tidak ditemukan di registri (kemungkinan angka karangan atau salah ketik).`, cuplikan: kal }); return; }
        if (!satu || inti[0] !== a) return; // klaim hanya dinilai bila ada satu koefisien di kalimat
        const x = c.find((z) => z.label && U.normal(kal).includes(U.normal(z.label))) || c[0];
        const sig = x.bintang > 0 || (!isNaN(x.p) && x.p < 0.05);
        const adaInfoSig = x.bintang > 0 || !isNaN(x.p) || /\*/.test(x.tampil) || daftar.some((d) => d.tabel === x.tabel && d.bintang > 0);
        if (adaInfoSig) {
          if (RE_TIDAK.test(kal) && sig) temuan.push({ tingkat: 'merah', kode: 'klaim-sig', pesan: `Teks menyebut tidak signifikan, tetapi ${a.s} di registri signifikan (${x.bintang ? '*'.repeat(x.bintang) : 'p = ' + U.angkaID(x.p, 3)}).`, cuplikan: kal });
          else if (!RE_TIDAK.test(kal) && RE_SIG.test(kal) && !sig) temuan.push({ tingkat: 'merah', kode: 'klaim-sig', pesan: `Teks menyebut signifikan, tetapi ${a.s} di registri tidak signifikan${!isNaN(x.p) ? ' (p = ' + U.angkaID(x.p, 3) + ')' : ' (tanpa bintang)'}.`, cuplikan: kal });
        }
        {
          if (x.nilai < 0 && RE_POS.test(kal) && !RE_NEG.test(kal)) temuan.push({ tingkat: 'kuning', kode: 'klaim-arah', pesan: `Teks menyebut arah positif, tetapi ${a.s} bernilai negatif di registri.`, cuplikan: kal });
          if (x.nilai > 0 && RE_NEG.test(kal) && !RE_POS.test(kal) && !/^[-−–]/.test(a.s)) temuan.push({ tingkat: 'kuning', kode: 'klaim-arah', pesan: `Teks menyebut arah negatif, tetapi ${a.s} bernilai positif di registri.`, cuplikan: kal });
        }
      });
    });
    return temuan;
  };

  // ------------------------------------------------------------------
  // HIPOTESIS: keputusan otomatis dari sel registri
  // h: {id, pernyataan, arah:'+'|'-'|'≠', tabel, baris (label), kolKoef, kolP}
  // ------------------------------------------------------------------
  R.keputusan = (reg, h) => {
    const t = (reg.tabel || []).find((x) => x.id === h.tabel); if (!t) return { status: 'belum dipetakan' };
    const kep = t.baris[0] || []; const isiB = t.baris.filter((b, i) => i >= t.kepala); const r = h.baris ? isiB.find((b) => U.normal(b[0]) === U.normal(h.baris)) || isiB.find((b) => U.normal(b[0]).includes(U.normal(h.baris))) : null;
    if (!r) return { status: 'baris tidak ditemukan' };
    const jk = kep.findIndex((x) => U.normal(x) === U.normal(h.kolKoef)); const jp = kep.findIndex((x) => U.normal(x) === U.normal(h.kolP));
    const koef = U.angka(r[jk >= 0 ? jk : 1]); const bintang = R.bintang(r[jk >= 0 ? jk : 1]);
    const p = jp >= 0 ? U.angka(r[jp]) : NaN;
    const sig = !isNaN(p) ? p < 0.05 : bintang > 0;
    const arahOk = h.arah === '≠' || (h.arah === '+' && koef > 0) || (h.arah === '-' && koef < 0);
    return { koef, p, bintang, sig, status: sig && arahOk ? 'didukung' : (sig && !arahOk ? 'tidak didukung (arah berlawanan)' : 'tidak didukung') };
  };
  // Hubungkan hipotesis ke baris keluaran SmartPLS, Stata, EViews, atau SPSS. vars: [{nama, singkatan}] dari Kontrak dan Instrumen.
  const RE_KOEF = /original sample|path coeff|^coef|coefficient|koefisien|^beta\b|^β$|^b$|estimate|unstandardized b/i; const RE_P = /p[\s-]*values?|^p$|^p\s*>|p>\|?[tz]|^sig\b|^sig\.|prob/i;
  const sisi = (s) => U.normal(String(s).replace(/[_()]/g, ' ')).replace(/\s+/g, ' ').trim();
  // Pengenal variabel di kalimat: mengembalikan nomor variabel menurut urutan kemunculannya
  R.pengenal = (vars) => {
    const kembar = new Set(); const v = (vars || []).map((x, no) => Object.assign({}, x, { no })).filter((x) => x.nama || x.singkatan).filter((x) => { const k = sisi(x.singkatan || x.nama); const n = sisi(x.nama || x.singkatan); if (kembar.has(k) || kembar.has(n)) return false; kembar.add(k); kembar.add(n); return true; }).map((x) => ({ no: x.no, k: [x.singkatan, x.nama, x.inggris].filter((z) => String(z || '').trim().length > 1).map(sisi), w: sisi(x.nama || '').split(/[^a-z0-9]+/).filter((z) => z.length > 4) })).filter((x) => x.k.length); if (!v.length) return () => [];
    // kata khas satu variabel ("authenticity" untuk Perceived authenticity) ikut dikenali bila tidak dipakai variabel lain
    v.forEach((x) => x.w.filter((w) => !/^(perceived|customer|consumer|social|total|level|index|value|quality|persepsi|tingkat|nilai)$/.test(w) && !v.some((y) => y !== x && y.w.includes(w))).forEach((w) => (x.khas = x.khas || []).push(w)));
    // kata khas hanya dipakai bila nama lengkap atau singkatan tidak cukup mengenali kalimatnya
    const cari = (kunci) => (teks) => { const t = ' ' + sisi(teks).replace(/[^a-z0-9]+/g, ' ') + ' '; return v.map((x) => ({ i: x.no, p: Math.min(1e9, ...kunci(x).map((k) => { const q = t.indexOf(' ' + k.replace(/[^a-z0-9]+/g, ' ') + ' '); return q < 0 ? 1e9 : q; })) })).filter((x) => x.p < 1e9).sort((a, b) => a.p - b.p).map((x) => x.i); };
    const pasti = cari((x) => x.k); const longgar = cari((x) => x.k.concat(x.khas || [])); return (teks, sisiJalur) => { const a = pasti(teks); return a.length >= (sisiJalur ? 1 : 2) ? a : longgar(teks); };
  };
  R.hubungkan = (reg, vars) => {
    const punya = R.pengenal(vars); let n = 0; if (!(vars || []).some((x) => x.nama || x.singkatan)) return 0;
    const cap = (h) => [h.tabel, h.baris, h.kolKoef, h.kolP].join('|');
    const jalur = []; const regresi = [];
    (reg.tabel || []).forEach((t) => { if (!t.baris.length || t.jenis === 'dataset') return; const kep = t.baris[0]; const jp = kep.findIndex((h, j) => j && RE_P.test(String(h).trim())); let jk = kep.findIndex((h, j) => j && RE_KOEF.test(String(h).trim())); const bd = t.baris.slice(t.kepala); const panah = bd.filter((r) => /->|→|=>|<-/.test(r[0]));
      if (panah.length) { if (jk < 0) jk = 1; panah.forEach((r) => { const terbalik = /<-/.test(r[0]); const s = r[0].split(/\s*(?:->|→|=>|<-)\s*/); if (terbalik) s.reverse(); jalur.push({ t, r, jk, jp, s: s.map((x) => punya(x, true)) }); }); return; }
      if (/descript|correlat|deskript|korelasi|vif|loading|reliab|htmt|fornell|univariate/i.test(t.judul || '')) return; const bintang = bd.some((r) => r.slice(1).some((c) => R.bintang(c) > 0)); if (jk < 0 && !bintang) return; bd.forEach((r) => { const s = punya(r[0], true); if (s.length) regresi.push({ t, r, jk, jp, s, bintang }); }); });
    (reg.hipotesis || []).forEach((h) => {
      if (h.tabel && h.oto !== cap(h)) { h.oto = ''; return; } const m = punya(h.pernyataan || ''); if (!m.length) return; const mod = /moderat|weaken|strengthen|memoderasi|(?:mem|me)?per(?:lemah|kuat)|m?elemahkan|(?:me)?nguatkan|interact/i.test(h.pernyataan); const med = /mediat|memediasi|through|melalui|indirect/i.test(h.pernyataan); let c = null; const himp = (a) => a.slice().sort().join();
      if (jalur.length) c = med && m.length >= 3 ? jalur.find((x) => x.s.length === 3 && himp([].concat(...x.s)) === himp(m.slice(0, 3))) : mod && m.length >= 3 ? jalur.find((x) => x.s.length === 2 && x.s[0].length === 2 && himp(x.s[0].concat(x.s[1])) === himp(m.slice(0, 3))) : jalur.find((x) => x.s.length === 2 && x.s[0].length === 1 && x.s[1].length === 1 && x.s[0][0] === m[0] && x.s[1][0] === m[1]);
      else if (!med) c = regresi.find((x) => (mod ? x.s.length >= 2 && x.s.every((i) => m.includes(i)) : x.s.length === 1 && x.s[0] === m[0]));
      if (!c) { if (h.oto) Object.assign(h, { tabel: '', baris: '', kolKoef: '', kolP: '', oto: '' }); return; }
      const kep = c.t.baris[0]; let jk = c.jk; if (jk < 0) { for (let j = kep.length - 1; j > 0; j--) if (!isNaN(U.angka(c.r[j]))) { jk = j; break; } } Object.assign(h, { tabel: c.t.id, baris: c.r[0], kolKoef: kep[jk] || '', kolP: c.jp > 0 ? kep[c.jp] : '' }); h.oto = cap(h); n++;
    });
    return n;
  };
  R.ringkasHipotesis = (reg) => (reg.hipotesis || []).map((h) => Object.assign({}, h, R.keputusan(reg, h)));

  // Tampilan sel untuk dokumen: desimal koma bila bahasa Indonesia
  R.tampil = (sel, bahasa) => {
    const s = String(sel == null ? '' : sel);
    if (bahasa !== 'id') return s;
    return s.replace(/(^|[^A-Za-z\d.,])(-?\d+)\.(\d+)(?![.\d])/g, '$1$2,$3'); // kode seperti X1.1 atau 1.2.3 tidak diubah
  };

  // ------------------------------------------------------------------
  // KEBUTUHAN TABEL & GAMBAR dari jawaban Claude
  // [TABEL BARU: Judul | isi yang dibutuhkan]  (opsional diikuti tabel markdown, ditutup [/TABEL])
  // [GAMBAR BARU: Judul | apa yang ditampilkan]
  // Penanda diganti [TABEL Tn] / [GAMBAR GBR-n]; tabel tanpa isi berstatus "menunggu" sampai penulis mengisinya.
  // ------------------------------------------------------------------
  const RE_BARU = /^\s*\[(TABEL|TABLE|GAMBAR|FIGURE)\s+(?:BARU|NEW)\s*[:\-–]\s*([^\]]+)\]\s*$/i;
  const RE_TUTUP = /^\s*\[\/(TABEL|TABLE)\]\s*$/i;
  const RE_REF_TABEL = /^\s*\[(?:TABEL|TABLE)\s+([^\]:|]+)\]\s*$/i;
  const RE_ISI = /^\s*\[(?:ISI\s+TABEL|TABLE\s+(?:CONTENT|DATA))\s+([^\]]+)\]\s*$/i;
  const RE_ISI_TUTUP = /^\s*\[\/(?:ISI\s+TABEL|TABLE\s+(?:CONTENT|DATA)|TABEL|TABLE)[^\]]*\]\s*$/i;
  const barisTabel = (x) => /^\s*\|/.test(x) || /\t/.test(x) || (x.match(/\|/g) || []).length >= 2;
  const sumberBawaan = (m) => (m && m.bahasa === 'en' ? 'Author’s compilation' : 'Diolah penulis');
  // Cari tabel/gambar yang sudah ada dengan judul sama (agar [TABEL BARU] berulang tidak membuat dobel)
  const samaJudul = (daftar, judul, m) => {
    const j = U.normal(judul).replace(/[^a-z0-9]+/g, ' ').trim(); if (!j) return null;
    return (daftar || []).find((x) => U.normal(x.judul).replace(/[^a-z0-9]+/g, ' ').trim() === j && (!m.unit || !x.unit || x.unit === m.unit) && (!m.bab || !x.bab || Number(x.bab) === Number(m.bab))) || null;
  };
  // Isi (atau buat) tabel dengan ID tertentu dari tempelan apa pun; penanda di naskah tidak disentuh
  R.isiTabelDariTempel = (reg, id, teks, meta) => {
    const m = meta || {}; reg.tabel = reg.tabel || [];
    const h = U.bersihTabel(teks); if (!h.baris.length) return null;
    let t = reg.tabel.find((x) => x.id === id);
    if (!t) { t = R.buatTabel(reg, [], { id, judul: h.judul || m.judul || '', bab: m.bab || '' }); t.unit = m.unit || ''; t.jenis = m.jenis || 'lain'; }
    t.baris = h.baris; t.status = 'terisi';
    if (!t.judul && h.judul) t.judul = h.judul;
    if (!t.sumber) t.sumber = m.sumber || sumberBawaan(m);
    return t;
  };
  R.olahKebutuhan = (reg, teks, meta) => {
    const m = meta || {}; reg.tabel = reg.tabel || []; reg.gambar = reg.gambar || [];
    const baris = String(teks || '').split('\n'); const keluar = []; const baru = []; const diisi = []; const idBaru = [];
    // ambil baris tabel tepat di bawah sebuah penanda (sampai [/TABEL] atau baris kosong setelah tabel)
    const ambilIsi = (i) => {
      let j = i + 1; while (j < baris.length && !baris[j].trim()) j++;
      const isi = []; let ditutup = false;
      if (j < baris.length && barisTabel(baris[j])) {
        while (j < baris.length) { const x = baris[j]; if (RE_TUTUP.test(x)) { ditutup = true; j++; break; } if (!x.trim()) break; isi.push(x); j++; }
        if (!ditutup) { let k2 = j; while (k2 < baris.length && !baris[k2].trim()) k2++; if (k2 < baris.length && RE_TUTUP.test(baris[k2])) j = k2 + 1; }
        return { isi, akhir: j - 1 };
      }
      if (j < baris.length && RE_TUTUP.test(baris[j])) return { isi, akhir: j };
      return { isi, akhir: i };
    };
    for (let i = 0; i < baris.length; i++) {
      // [ISI TABEL Tn] ... [/ISI TABEL]: isi Tn, blok dibuang dari naskah
      const mi = baris[i].match(RE_ISI);
      if (mi) {
        const id = mi[1].trim(); const isi = []; let j = i + 1;
        while (j < baris.length && !RE_ISI_TUTUP.test(baris[j]) && !RE_ISI.test(baris[j]) && !/^\s*#{1,4}\s/.test(baris[j])) { isi.push(baris[j]); j++; }
        if (j < baris.length && RE_ISI_TUTUP.test(baris[j])) i = j; else i = j - 1;
        const t = R.isiTabelDariTempel(reg, id, isi.join('\n'), m);
        if (t) { diisi.push(t.id); keluar.push({ isiId: t.id }); }
        continue;
      }
      // [TABEL Tn] yang langsung diikuti baris tabel: isi Tn bila masih kosong, baris tabel tidak masuk naskah
      const mr = baris[i].match(RE_REF_TABEL);
      if (mr && !RE_BARU.test(baris[i])) {
        keluar.push(baris[i]);
        const a = ambilIsi(i);
        if (a.isi.length) {
          const id = mr[1].trim(); const ada = reg.tabel.find((x) => x.id === id);
          if (!ada || !ada.baris.length) { const t = R.isiTabelDariTempel(reg, id, a.isi.join('\n'), m); if (t) diisi.push(t.id); }
        }
        i = a.akhir; continue;
      }
      const mk = baris[i].match(RE_BARU); if (!mk) { keluar.push(baris[i]); continue; }
      const bag = mk[2].split('|').map((x) => x.trim()); const judul = bag[0].replace(/^(Tabel|Table|Gambar|Figure)\s*[\d.]*\s*[:.]?\s*/i, ''); const ket = bag.slice(1).join(' | ');
      if (/^(TABEL|TABLE)$/i.test(mk[1])) {
        const a = ambilIsi(i); i = a.akhir;
        const rows = a.isi.length ? U.bersihTabel(a.isi.join('\n')).baris : [];
        const lama = samaJudul(reg.tabel, judul, m);
        if (lama) {
          if (rows.length && !lama.baris.length) { lama.baris = rows; lama.status = 'terisi'; if (!lama.sumber) lama.sumber = sumberBawaan(m); diisi.push(lama.id); }
          keluar.push(`[TABEL ${lama.id}]`); idBaru.push(lama.id); continue;
        }
        const t = R.buatTabel(reg, rows, { judul, sumber: rows.length ? sumberBawaan(m) : '', bab: m.bab || '' });
        t.kebutuhan = ket; t.unit = m.unit || ''; t.status = rows.length ? 'terisi' : 'menunggu'; t.jenis = t.jenis || (rows.length ? 'lain' : 'output');
        keluar.push(`[TABEL ${t.id}]`); idBaru.push(t.id); baru.push({ jenis: 'tabel', id: t.id, judul, terisi: !!rows.length });
      } else {
        const lama = samaJudul(reg.gambar, judul, m);
        if (lama) { keluar.push(`[GAMBAR ${lama.id}]`); idBaru.push(lama.id); continue; }
        const g = { id: R.idBaru(reg, 'GBR-', 'gambar'), judul, sumber: '', keterangan: ket, kebutuhan: ket, unit: m.unit || '', bab: m.bab || '' };
        reg.gambar.push(g); keluar.push(`[GAMBAR ${g.id}]`); idBaru.push(g.id); baru.push({ jenis: 'gambar', id: g.id, judul, terisi: false });
      }
    }
    // blok ISI: bila naskah sudah punya penanda [TABEL Tn], blok cukup dibuang; bila belum, penanda dipasang di tempat blok itu
    const adaPenanda = new Set(keluar.filter((x) => typeof x === 'string' && RE_REF_TABEL.test(x)).map((x) => x.match(RE_REF_TABEL)[1].trim()));
    const rapi = []; keluar.forEach((x) => { if (typeof x === 'string') { rapi.push(x); return; } if (!adaPenanda.has(x.isiId)) { rapi.push(`[TABEL ${x.isiId}]`); adaPenanda.add(x.isiId); } });
    // satu tabel/gambar hanya ditempatkan sekali: penanda yang sama berikutnya dibuang (cegah tabel dobel di Word)
    const sudah = new Set(); for (let k = 0; k < rapi.length; k++) { const mm = rapi[k].match(/^\s*\[(TABEL|TABLE|GAMBAR|FIGURE)\s+([^\]:|]+)\]\s*$/i); if (!mm) continue; const kunci = (/^(TABEL|TABLE)$/i.test(mm[1]) ? 't:' : 'g:') + mm[2].trim(); if (sudah.has(kunci)) { rapi.splice(k, 1); k--; } else sudah.add(kunci); }
    // rujukan di kalimat: [[BARU-n]] menunjuk penanda BARU ke-n di jawaban ini; [[Tabel T1]] dirapikan jadi [[T1]]
    const teksAkhir = R.rapikanRujukan(rapi.join('\n'), idBaru);
    return { teks: teksAkhir.replace(/\n{3,}/g, '\n\n'), baru, diisi: [...new Set(diisi)] };
  };

  // ------------------------------------------------------------------
  // RUJUKAN DI KALIMAT: [[T1]], [[GBR-1]] → diganti nomor resmi (Tabel 2.1) saat ekspor
  // ------------------------------------------------------------------
  R.rapikanRujukan = (teks, idBaru) => String(teks || '')
    .replace(/\[\[\s*(?:TABEL|TABLE|GAMBAR|FIGURE)\s+([^\[\]\n:]+?)\s*\]\]/gi, '[[$1]]')
    .replace(/\[\[\s*(?:BARU|NEW)[\s-]*(\d+)\s*\]\]/gi, (m, n) => { const id = (idBaru || [])[Number(n) - 1]; return id ? `[[${id}]]` : m; });
  R.rujukanDi = (teks) => {
    const out = []; const re = /\[\[\s*([^\[\]\n]+?)\s*\]\]/g; let m;
    while ((m = re.exec(String(teks || '')))) { if (/:\s*(belum ditempatkan|tidak ditemukan)$/.test(m[1])) continue; out.push(m[1].replace(/^(?:tabel|table|gambar|figure)\s+/i, '').trim()); }
    return out;
  };
  R.adaId = (reg, id) => (reg.tabel || []).some((z) => z.id === id) || (reg.gambar || []).some((z) => z.id === id);
  // daftar tabel/gambar yang dirujuk sebuah teks beserta statusnya
  R.dirujuk = (reg, teks) => {
    const out = []; const t = String(teks || '');
    (t.match(/^\s*\[(?:TABEL|TABLE)\s+[^\]]+\]\s*$/gim) || []).forEach((x) => { const id = x.replace(/^\s*\[(TABEL|TABLE)\s+|\]\s*$/gi, '').trim(); const tb = (reg.tabel || []).find((z) => z.id === id); out.push({ jenis: 'tabel', id, ada: !!tb, terisi: !!(tb && tb.baris.length), obj: tb }); });
    (t.match(/^\s*\[(?:GAMBAR|FIGURE)\s+[^\]]+\]\s*$/gim) || []).forEach((x) => { const id = x.replace(/^\s*\[(GAMBAR|FIGURE)\s+|\]\s*$/gi, '').trim(); const g = (reg.gambar || []).find((z) => z.id === id); out.push({ jenis: 'gambar', id, ada: !!g, terisi: !!(g && g.data), obj: g }); });
    return out;
  };
  R.menunggu = (reg) => (reg.tabel || []).filter((t) => !t.baris.length).map((t) => ({ jenis: 'tabel', id: t.id, obj: t })).concat((reg.gambar || []).filter((g) => !g.data).map((g) => ({ jenis: 'gambar', id: g.id, obj: g })));

  // Ringkas registri untuk prompt
  R.untukPrompt = (reg, opsi) => {
    const o = opsi || {}; const out = [];
    (reg.tabel || []).forEach((t) => {
      out.push(`[TABEL ${t.id}] ${t.judul || ''}${t.sumber ? ' (sumber: ' + t.sumber + ')' : ''}${t.baris.length ? '' : ' (BELUM DIISI penulis: cukup tempatkan [TABEL ' + t.id + '], jangan menulis atau mengarang isinya)'}`);
      t.baris.slice(0, o.maksBaris || 40).forEach((r) => out.push('  ' + r.join(' | ')));
      if (t.catatan) out.push('  Catatan: ' + t.catatan);
    });
    if ((reg.nilai || []).length) { out.push('[NILAI KUNCI]'); reg.nilai.forEach((n) => out.push(`  ${n.id}: ${n.label} = ${n.nilai}${n.satuan ? ' ' + n.satuan : ''}`)); }
    const hs = R.ringkasHipotesis(reg); if (hs.length) { out.push('[KEPUTUSAN HIPOTESIS DARI REGISTRI]'); hs.forEach((h) => out.push(`  ${h.id}: ${h.pernyataan} → ${h.status}${!isNaN(h.koef) ? ' (koef ' + h.koef + (isNaN(h.p) ? '' : ', p ' + h.p) + ')' : ''}`)); }
    if ((reg.rekomendasi || []).length) { out.push('[REKOMENDASI]'); reg.rekomendasi.forEach((r) => out.push(`  ${r.id}: ${r.judul}${r.isi ? ': ' + r.isi : ''}`)); }
    if ((reg.gambar || []).length) { out.push('[GAMBAR]'); reg.gambar.forEach((g) => out.push(`  ${g.id}: ${g.judul}${g.keterangan ? ' (' + g.keterangan + ')' : ''}${g.data ? '' : ' [gambar menyusul dari penulis]'}`)); }
    return out.join('\n');
  };

  // Cek gambar: dirujuk di teks & punya sumber
  R.cekGambar = (reg, teksSemua) => {
    const t = []; (reg.gambar || []).forEach((g) => {
      if (!new RegExp('\\[(GAMBAR|FIGURE)\\s+' + g.id.replace(/[-]/g, '\\-') + '\\]', 'i').test(teksSemua)) t.push({ tingkat: 'abu', kode: 'gambar-tak-dipakai', pesan: `${g.id} (${g.judul}) belum ditempatkan di naskah.`, cuplikan: '' });
      if (!g.sumber) t.push({ tingkat: 'kuning', kode: 'gambar-sumber', pesan: `${g.id} belum punya baris sumber.`, cuplikan: g.judul });
    });
    (String(teksSemua).match(/\[(?:GAMBAR|FIGURE)\s+([^\]]+)\]/gi) || []).forEach((m) => { const id = m.replace(/^\[(GAMBAR|FIGURE)\s+|\]$/gi, '').trim(); if (!(reg.gambar || []).some((g) => g.id === id)) t.push({ tingkat: 'kuning', kode: 'gambar-asing', pesan: `Placeholder ${m} tidak ada di registri gambar.`, cuplikan: m }); });
    (String(teksSemua).match(/\[(?:TABEL|TABLE)\s+([^\]]+)\]/gi) || []).forEach((m) => { const id = m.replace(/^\[(TABEL|TABLE)\s+|\]$/gi, '').trim(); if (!(reg.tabel || []).some((g) => g.id === id)) t.push({ tingkat: 'kuning', kode: 'tabel-asing', pesan: `Placeholder ${m} tidak ada di registri tabel.`, cuplikan: m }); });
    // rujukan [[Tn]] / [[GBR-n]]: harus menunjuk tabel/gambar yang ditempatkan; tabel/gambar yang ditempatkan sebaiknya dirujuk
    const ditempatkan = new Set(); String(teksSemua).split('\n').forEach((b) => { const mm = b.match(/^\s*\[(?:TABEL|TABLE|GAMBAR|FIGURE)\s+([^\]:|]+)\]\s*$/i); if (mm) ditempatkan.add(mm[1].trim()); });
    const dirujuk = new Set(R.rujukanDi(teksSemua));
    dirujuk.forEach((id) => { if (R.adaId(reg, id) && !ditempatkan.has(id)) t.push({ tingkat: 'kuning', kode: 'rujukan-tak-ditempatkan', pesan: `Rujukan [[${id}]] ada di teks, tetapi ${id} belum ditempatkan dengan baris [TABEL ${id}] atau [GAMBAR ${id}]. Di Word rujukan ini tampil sebagai penanda, bukan nomor.`, cuplikan: `[[${id}]]` }); });
    ditempatkan.forEach((id) => { if (R.adaId(reg, id) && !dirujuk.has(id)) t.push({ tingkat: 'abu', kode: 'tidak-dirujuk', pesan: `${id} ditempatkan tetapi tidak pernah dirujuk di kalimat. Tambahkan [[${id}]] di kalimat yang membahasnya agar nomornya muncul di teks.`, cuplikan: id }); });
    return t;
  };
})(typeof window !== 'undefined' ? window : globalThis);
