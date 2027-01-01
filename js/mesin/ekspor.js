/* ==========================================================================
   MRK ACADEMIC STUDIO: EKSPOR (DOCX via docx.js, XLSX via SheetJS, PNG via canvas)
   Sampul hibrida: lapisan latar = gambar (canvas), lapisan teks & logo = elemen Word asli.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const U = MAS.U;
  const E = MAS.ekspor = {};
  const X = () => root.docx;
  const cm = (v) => Math.round(v * 566.93); // twip
  const px = (v) => Math.round(v / 2.54 * 96); // cm → px (96 dpi) untuk ukuran gambar
  const pt = (v) => Math.round(v * 2); // half-points

  E.kertas = (nama) => root.MAS_DATA.KERTAS[nama] || root.MAS_DATA.KERTAS.A4;
  E.dataURLkeBytes = (d) => { const b = atob(String(d).split(',')[1] || ''); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  const ROMAWI = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];

  // ------------------------------------------------------------------
  // Paragraf & potongan teks
  // ------------------------------------------------------------------
  E.run = (teks, o) => new (X().TextRun)(Object.assign({ text: String(teks == null ? '' : teks).replace(/[\u0001\u0002]/g, '') }, o || {}));
  // \u0001 dan \u0002 mengapit teks baru di naskah revisi berwarna
  E.runs = (teks, o) => { let baru = false; return [].concat(...U.inline(teks).map((s) => { const g = Object.assign({}, o || {}, s.b ? { bold: true } : {}, s.i ? { italics: true } : {}); if (!/[\u0001\u0002]/.test(s.teks) && !baru) return [E.run(s.teks, g)]; return s.teks.split(/([\u0001\u0002])/).map((x) => { if (x === '\u0001') { baru = true; return null; } if (x === '\u0002') { baru = false; return null; } return x ? E.run(x, baru ? Object.assign({}, g, { color: '1F4FD8' }) : g) : null; }).filter(Boolean); })); };
  E.para = (teks, o) => { const x = X(); const opt = o || {}; return new x.Paragraph(Object.assign({ children: E.runs(teks, opt.run), alignment: opt.rata || x.AlignmentType.JUSTIFIED, spacing: { after: opt.setelah == null ? 120 : opt.setelah, before: opt.sebelum || 0 } }, opt.indent ? { indent: opt.indent } : {}, opt.gaya ? { style: opt.gaya } : {}, opt.heading ? { heading: opt.heading } : {}, opt.pageBreakBefore ? { pageBreakBefore: true } : {}, opt.keepNext ? { keepNext: true } : {})); };
  E.kosong = (n) => Array.from({ length: n || 1 }, () => new (X().Paragraph)({ children: [] }));

  // ------------------------------------------------------------------
  // Tabel registri → tabel Word
  // ------------------------------------------------------------------
  // Lebar kolom mengikuti isinya: kata terpanjang tidak boleh terpotong, sisanya dibagi menurut panjang teks. Hasilnya persen, berjumlah 100.
  E.lebarKolom = (baris) => {
    const n = Math.max(...baris.map((r) => r.length), 1); const MUAT = 92; const a = Array.from({ length: n }, (_, j) => { const sel = baris.map((r) => String(r[j] == null ? '' : r[j]).replace(/\*+/g, '')); const kata = Math.max(3, ...sel.map((c) => Math.max(0, ...c.split(/[\s]+|(?<=[-–/])/).map((w) => w.length)))) + 2; const isi = Math.max(kata, Math.min(70, Math.max(...sel.map((c) => c.length)) + 2)); return { min: kata, isi }; });
    const jm = a.reduce((t, x) => t + x.min, 0); const ji = a.reduce((t, x) => t + x.isi, 0); const w = jm >= MUAT || ji <= jm ? a.map((x) => x.min) : ji <= MUAT ? a.map((x) => x.isi) : a.map((x) => x.min + ((MUAT - jm) * (x.isi - x.min)) / (ji - jm)); const jw = w.reduce((t, x) => t + x, 0); return w.map((x) => (100 * x) / jw);
  };
  E.tabel = (t, ctx) => {
    const x = X(); const apa = ctx.gayaTabel === 'apa'; const bhs = ctx.bahasa;
    const garis = { style: x.BorderStyle.SINGLE, size: 4, color: '000000' }; const nihil = { style: x.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
    const lebar = E.lebarKolom(t.baris.map((r) => r.map((c) => MAS.registri.tampil(c, bhs)))); const isi = t.baris.slice(t.kepala); const teks = lebar.map((_, j) => j === 0 || isi.some((r) => String(r[j] || '').length > 24)); // kolom berisi kalimat rata kiri, angka di tengah
    const baris = t.baris.map((r, i) => new x.TableRow({ tableHeader: i < t.kepala, cantSplit: true, children: r.map((c, j) => new x.TableCell({
      width: { size: Math.round(lebar[j] * 10) / 10 + '%', type: x.WidthType.PERCENTAGE },
      children: [new x.Paragraph({ alignment: teks[j] ? x.AlignmentType.LEFT : x.AlignmentType.CENTER, spacing: { before: 0, after: 0, line: 240 }, children: [E.run(MAS.registri.tampil(c, bhs), { bold: i < t.kepala, size: pt(ctx.ukuranTabel || 10) })] })],
      borders: apa ? { top: i === 0 ? garis : nihil, bottom: i === t.kepala - 1 || i === t.baris.length - 1 ? garis : nihil, left: nihil, right: nihil } : { top: garis, bottom: garis, left: garis, right: garis },
      margins: { top: 40, bottom: 40, left: 80, right: 80 }
    })) }));
    return new x.Table({ rows: baris, width: { size: 100, type: x.WidthType.PERCENTAGE }, columnWidths: lebar.map((w) => Math.round(w * 90)) });
  };
  const labelNomor = (pola, bab, n) => String(pola || 'Table {n}.').replace('{bab}', bab || '').replace('{n}', n).replace(/^(\w+)\s\.(\d)/, '$1 $2').replace(/\s\./, ' ');

  // ------------------------------------------------------------------
  // Penomoran tabel & gambar + rujukan [[T1]] / [[GBR-1]] di kalimat
  // Buku berbab banyak: nomor per bab (Tabel 2.1) walau pola templat tidak memuat {bab}.
  // ------------------------------------------------------------------
  E.polaBab = (pola) => (/\{bab\}/.test(String(pola || '')) ? pola : String(pola || 'Tabel {n}').replace('{n}', '{bab}.{n}'));
  E.nomorBerikut = (ctx, jenis) => {
    const tabel = jenis === 'tabel'; let n;
    if (tabel) { ctx.nTabel = (ctx.nTabel || 0) + 1; n = ctx.nTabelBab != null ? ++ctx.nTabelBab : ctx.nTabel; }
    else { ctx.nGambar = (ctx.nGambar || 0) + 1; n = ctx.nGambarBab != null ? ++ctx.nGambarBab : ctx.nGambar; }
    const pola = tabel ? ctx.labelTabel : ctx.labelGambar;
    return labelNomor(ctx.perBab && ctx.bab ? E.polaBab(pola) : pola, ctx.bab, n);
  };
  // Label untuk kalimat: tanpa titik penutup gaya keterangan ("Table 1." menjadi "Table 1")
  E.labelKalimat = (lbl) => String(lbl || '').trim().replace(/[.:]+$/, '');
  E.RE_RUJUK = /\[\[\s*([^\[\]\n]+?)\s*\]\]/g;
  E.idRujukan = (isi) => String(isi || '').trim().replace(/^(?:tabel|table|gambar|figure)\s+/i, '').trim();
  // Simulasi urutan ekspor: urutan = [{ babBaru?, teks }]. Hasil: peta id → label, memakai hitungan yang sama dengan keterangan.
  E.siapkanRujukan = (ctx, urutan) => {
    const s = { labelTabel: ctx.labelTabel, labelGambar: ctx.labelGambar, perBab: ctx.perBab, bab: ctx.bab, nTabel: 0, nGambar: 0, nTabelBab: null, nGambarBab: null };
    const peta = {}; const reg = ctx.registri || {};
    (urutan || []).forEach((x) => {
      if (x.babBaru != null) { s.bab = x.babBaru; s.nTabelBab = 0; s.nGambarBab = 0; }
      U.mdKeBlok(x.teks || '').forEach((b) => {
        if (b.t === 'tabelref') { if (!(reg.tabel || []).some((z) => z.id === b.id)) return; const l = E.nomorBerikut(s, 'tabel'); if (!(b.id in peta)) peta[b.id] = E.labelKalimat(l); }
        else if (b.t === 'gambarref') { const l = E.nomorBerikut(s, 'gambar'); if (!(b.id in peta)) peta[b.id] = E.labelKalimat(l); }
      });
    });
    ctx.peta = peta; return peta;
  };
  E.gantiRujukan = (teks, ctx) => {
    if (!ctx || !ctx.peta || !teks || String(teks).indexOf('[[') < 0) return teks;
    const reg = ctx.registri || {};
    return String(teks).replace(E.RE_RUJUK, (m, isi) => {
      if (/:\s*(belum ditempatkan|tidak ditemukan)$/.test(isi)) return m;
      const id = E.idRujukan(isi);
      if (Object.prototype.hasOwnProperty.call(ctx.peta, id)) return ctx.peta[id];
      const ada = (reg.tabel || []).some((z) => z.id === id) || (reg.gambar || []).some((z) => z.id === id);
      return `[[${id}: ${ada ? 'belum ditempatkan' : 'tidak ditemukan'}]]`;
    });
  };

  // ------------------------------------------------------------------
  // Blok markdown unit → elemen Word
  // ------------------------------------------------------------------
  E.blokUnit = (teks, ctx) => {
    const x = X(); const out = []; const blok = U.mdKeBlok(teks); let nomor = 0;
    blok.forEach((b) => {
      if (b.teks) b.teks = E.gantiRujukan(b.teks, ctx);
      if (/^h\d$/.test(b.t)) { const lv = Math.min(4, Number(b.t[1]) + (ctx.geserHeading || 0)); out.push(E.para(b.teks, { heading: lv <= 2 ? x.HeadingLevel.HEADING_2 : (lv === 3 ? x.HeadingLevel.HEADING_3 : x.HeadingLevel.HEADING_4), rata: x.AlignmentType.LEFT, keepNext: true })); return; }
      if (b.t === 'butir') { out.push(new x.Paragraph({ children: E.runs(b.teks), bullet: { level: 0 }, alignment: x.AlignmentType.JUSTIFIED, spacing: { after: 60 } })); return; }
      if (b.t === 'nomor') { nomor = b.n; out.push(new x.Paragraph({ children: [E.run(b.n + '. ')].concat(E.runs(b.teks)), indent: { left: 360, hanging: 360 }, alignment: x.AlignmentType.JUSTIFIED, spacing: { after: 60 } })); return; }
      if (b.t === 'tabelref') {
        const t = (ctx.registri.tabel || []).find((z) => z.id === b.id);
        if (!t) { out.push(E.para(`[TABEL ${b.id}: tidak ada di registri]`, { run: { color: 'C00000' } })); return; }
        const lbl = E.nomorBerikut(ctx, 'tabel');
        out.push(new x.Paragraph({ style: 'KeteranganTabel', keepNext: true, alignment: ctx.tengahKeterangan ? x.AlignmentType.CENTER : x.AlignmentType.LEFT, children: [E.run(lbl + ' ', { bold: true }), E.run(t.judul || '', { bold: !!ctx.tengahKeterangan })], spacing: { before: 120, after: 60 } }));
        if (!t.baris.length) out.push(new x.Table({ width: { size: 100, type: x.WidthType.PERCENTAGE }, rows: [new x.TableRow({ children: [new x.TableCell({ shading: { type: x.ShadingType.CLEAR, color: 'auto', fill: 'FFF4CE' }, margins: { top: 400, bottom: 400, left: 200, right: 200 }, children: [new x.Paragraph({ alignment: x.AlignmentType.CENTER, children: [E.run(`[${t.id}] Tabel belum diisi${t.kebutuhan ? ': ' + t.kebutuhan : ''}`, { italics: true, color: '7F6000' })] })] })] })] }));
        else out.push(E.tabel(t, ctx));
        if (t.catatan || t.sumber) out.push(E.para((t.catatan ? (ctx.bahasa === 'id' ? 'Catatan: ' : 'Note(s): ') + t.catatan + ' ' : '') + (t.sumber ? (ctx.bahasa === 'id' ? 'Sumber: ' : 'Source(s): ') + t.sumber : ''), { run: { size: pt(9) }, setelah: 160 }));
        ctx.daftarTabel.push(lbl + ' ' + (t.judul || ''));
        return;
      }
      if (b.t === 'gambarref') {
        const g = (ctx.registri.gambar || []).find((z) => z.id === b.id);
        const lbl = E.nomorBerikut(ctx, 'gambar');
        if (g && g.data && root.atob) {
          const lebar = Math.min(ctx.lebarIsiPx, g.w || ctx.lebarIsiPx); const tinggi = g.w ? Math.round(lebar * (g.h / g.w)) : Math.round(lebar * 0.6);
          out.push(new x.Paragraph({ alignment: x.AlignmentType.CENTER, keepNext: true, children: [new x.ImageRun({ data: E.dataURLkeBytes(g.data), transformation: { width: lebar, height: tinggi } })] }));
        } else {
          out.push(new x.Table({ width: { size: 100, type: x.WidthType.PERCENTAGE }, rows: [new x.TableRow({ children: [new x.TableCell({ shading: { type: x.ShadingType.CLEAR, color: 'auto', fill: 'F2F2F2' }, margins: { top: 600, bottom: 600, left: 200, right: 200 }, children: [new x.Paragraph({ alignment: x.AlignmentType.CENTER, children: [E.run(`[${b.id}] ${g ? g.judul : 'gambar belum terdaftar'}`, { bold: true, color: '7F7F7F' })] }), new x.Paragraph({ alignment: x.AlignmentType.CENTER, children: [E.run('Sisipkan gambar di sini' + (g && g.keterangan ? ': ' + g.keterangan : ''), { color: '7F7F7F', size: pt(9) })] })] })] })] }));
        }
        out.push(new x.Paragraph({ style: 'KeteranganGambar', alignment: x.AlignmentType.CENTER, children: [E.run(lbl + ' ' + (g ? g.judul : b.id))], spacing: { before: 60, after: g && g.sumber ? 0 : 160 } }));
        if (g && g.sumber) out.push(E.para((ctx.bahasa === 'id' ? 'Sumber: ' : 'Source: ') + g.sumber, { rata: x.AlignmentType.CENTER, run: { size: pt(9) }, setelah: 160 }));
        ctx.daftarGambar.push(lbl + ' ' + (g ? g.judul : b.id));
        return;
      }
      out.push(E.para(b.teks, { indent: ctx.indentParagraf ? { firstLine: ctx.indentParagraf } : undefined }));
    });
    return out;
  };

  // ------------------------------------------------------------------
  // Gaya dokumen
  // ------------------------------------------------------------------
  E.gaya = (f, warnaHeading) => {
    const ukuran = pt(f.ukuran || 12); const baris = Math.round(240 * (f.spasi || 1.5));
    const h = (id, nama, sz, o) => Object.assign({ id, name: nama, basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { bold: true, size: sz, font: f.font, color: warnaHeading || '000000' }, paragraph: { spacing: { before: 240, after: 120 }, keepNext: true } }, o || {});
    return {
      default: { document: { run: { font: f.font || 'Times New Roman', size: ukuran }, paragraph: { spacing: { line: baris, lineRule: X().LineRuleType.AUTO } } } },
      paragraphStyles: [
        h('Heading1', 'Heading 1', ukuran + 4, { paragraph: { spacing: { before: 0, after: 240 }, alignment: 'center', keepNext: true } }),
        h('Heading2', 'Heading 2', ukuran), h('Heading3', 'Heading 3', ukuran, { run: { bold: true, italics: true, size: ukuran, font: f.font } }), h('Heading4', 'Heading 4', ukuran, { run: { italics: true, size: ukuran, font: f.font } }),
        { id: 'KeteranganTabel', name: 'Keterangan Tabel', basedOn: 'Normal', run: { size: ukuran - 2 }, paragraph: { spacing: { line: 240 } } },
        { id: 'KeteranganGambar', name: 'Keterangan Gambar', basedOn: 'Normal', run: { size: ukuran - 2 }, paragraph: { spacing: { line: 240 } } },
        { id: 'Pustaka', name: 'Daftar Pustaka', basedOn: 'Normal', paragraph: { indent: { left: 567, hanging: 567 }, spacing: { after: 100, line: 240 } } }
      ]
    };
  };
  const halaman = (f, opsi) => {
    const k = E.kertas(f.kertas); const m = f.margin || [2.54, 2.54, 2.54, 2.54]; const o = opsi || {};
    return { page: Object.assign({ size: { width: cm(k.w), height: cm(k.h) }, margin: o.tanpaMargin ? { top: 0, right: 0, bottom: 0, left: 0, header: 0, footer: 0 } : { left: cm(m[0]), right: cm(m[1]), top: cm(m[2]), bottom: cm(m[3]) } }, o.nomor ? { pageNumbers: { start: o.mulai || 1, formatType: o.nomor } } : {}) };
  };
  const footer = (teksJudul, posisi, warna) => {
    const x = X();
    const anak = teksJudul ? [E.run(teksJudul.toUpperCase(), { size: pt(8), color: warna || '595959' }), E.run('\t'), new x.TextRun({ children: [x.PageNumber.CURRENT], size: pt(9), bold: true })] : [new x.TextRun({ children: [x.PageNumber.CURRENT], size: pt(10) })];
    return new x.Footer({ children: [new x.Paragraph({ alignment: teksJudul ? x.AlignmentType.LEFT : (posisi || x.AlignmentType.CENTER), tabStops: [{ type: x.TabStopType.RIGHT, position: 9000 }], border: teksJudul ? { top: { style: x.BorderStyle.SINGLE, size: 6, color: warna || '2F5D86' } } : undefined, children: anak })] });
  };

  // ------------------------------------------------------------------
  // Sampul hibrida: gambar latar (melayang di belakang teks) + teks Word asli
  // ------------------------------------------------------------------
  E.latarMelayang = (dataURL, kertas) => {
    const x = X(); const k = E.kertas(kertas);
    return new x.Paragraph({ children: [new x.ImageRun({ data: E.dataURLkeBytes(dataURL), transformation: { width: px(k.w), height: px(k.h) },
      floating: { horizontalPosition: { relative: x.HorizontalPositionRelativeFrom.PAGE, offset: 0 }, verticalPosition: { relative: x.VerticalPositionRelativeFrom.PAGE, offset: 0 }, behindDocument: true, wrap: { type: x.TextWrappingType.NONE }, allowOverlap: true } })] });
  };
  E.barisLogo = (logos, tinggiCm, rata) => {
    const x = X(); if (!logos || !logos.length) return null;
    const anak = []; logos.forEach((l, i) => { if (!l.data) return; const h = px(tinggiCm || 2.2); const w = l.w && l.h ? Math.round(h * l.w / l.h) : h; if (i) anak.push(E.run('    ')); anak.push(new x.ImageRun({ data: E.dataURLkeBytes(l.data), transformation: { width: w, height: h } })); });
    return anak.length ? new x.Paragraph({ alignment: rata || x.AlignmentType.CENTER, children: anak }) : null;
  };

  // ------------------------------------------------------------------
  // Konteks bersama
  // ------------------------------------------------------------------
  E.konteks = (p, t) => {
    const f = Object.assign({ kertas: 'A4', margin: [2.54, 2.54, 2.54, 2.54], font: 'Times New Roman', ukuran: 12, spasi: 1.5 }, (t && t.format) || {});
    const k = E.kertas(f.kertas); const lebarIsi = k.w - f.margin[0] - f.margin[1];
    const jurnal = p.jenis === 'artikel' || p.jenis === 'artikel-pkm';
    return { f, registri: p.registri, bahasa: p.kartu.bahasa, gayaTabel: jurnal ? 'apa' : 'kisi', labelTabel: (t && t.aturan && t.aturan.labelTabel) || (p.kartu.bahasa === 'id' ? 'Tabel {n}' : 'Table {n}.'), labelGambar: (t && t.aturan && t.aturan.labelGambar) || (p.kartu.bahasa === 'id' ? 'Gambar {n}' : 'Figure {n}.'), lebarIsiPx: px(lebarIsi), daftarTabel: [], daftarGambar: [], perBab: false, peta: null, ukuranTabel: f.ukuran > 11 ? 10 : 9, tengahKeterangan: !jurnal };
  };
  const daftarPustaka = (p, bank, gaya, judul, ctx) => {
    const x = X(); const pool = (bank.pustaka || []).filter((r) => p.pustaka.includes(r.id));
    const dipakai = new Set(); p.unit.forEach((u) => MAS.pustaka.periksa(u.draf, pool).dipakai.forEach((i) => dipakai.add(i)));
    const daftar = MAS.pustaka.daftar(pool, dipakai.size ? [...dipakai] : null, gaya);
    const out = [E.para(judul, { heading: ctx && ctx.h1 ? x.HeadingLevel.HEADING_1 : x.HeadingLevel.HEADING_2, rata: ctx && ctx.h1 ? x.AlignmentType.CENTER : x.AlignmentType.LEFT, pageBreakBefore: !!(ctx && ctx.h1) })];
    daftar.forEach((d) => out.push(new x.Paragraph({ style: 'Pustaka', children: E.runs(d.replace(/“([^”]+)”, ([^,]+),/, '“$1”, *$2*,')) })));
    if (!daftar.length) out.push(E.para('[Daftar pustaka kosong: tambahkan referensi ke proyek]', { run: { color: 'C00000' } }));
    return out;
  };
  const tim = (p, bank) => (bank.tim || []).filter((t) => (p.kartu.tim || []).includes(t.id)).sort((a, b) => (p.kartu.tim || []).indexOf(a.id) - (p.kartu.tim || []).indexOf(b.id));
  E.logoProyek = (p, bank) => (bank.logo || []).filter((l) => (p.cover.logo || []).includes(l.id));

  // ------------------------------------------------------------------
  // ARTIKEL
  // ------------------------------------------------------------------
  // Sitasi yang benar-benar muncul di naskah, termasuk di tabel yang ditempatkan
  const RE_TBL = /^\s*\[(?:TABEL|TABLE)\s+([^\]]+)\]\s*$/i;
  E.idSitasi = (p, pool) => { const s = new Set(); p.unit.forEach((u) => { if (!u.draf) return; MAS.pustaka.periksa(u.draf, pool).dipakai.forEach((i) => s.add(i)); u.draf.split('\n').forEach((b) => { const m = b.match(RE_TBL); const t = m && (p.registri.tabel || []).find((z) => z.id === m[1].trim()); if (t) t.baris.forEach((r) => r.forEach((c) => { const a = MAS.pustaka.selSitasi(c, pool); if (a) a.ada.forEach((z) => s.add(z.id)); else if (t.telaah === 'bib-ruj') { const q = U.normal(c); pool.filter((z) => String(z.judul || '').length > 15 && q.includes(U.normal(z.judul))).forEach((z) => s.add(z.id)); } })); }); }); return [...s]; };
  // Salinan proyek dengan sitasi menurut gaya jurnal; data aslinya tidak disentuh
  E.sesuaiGaya = (p0, bank, opsi) => {
    const p = MAS.tulis ? MAS.tulis.terjemah(p0) : p0;
    const a = (MAS.proyek.templat(bank.templat, p.kartu.target) || {}).aturan || {}; const rr = a.referensi || {}; const pool = (bank.pustaka || []).filter((r) => p.pustaka.includes(r.id)); const nomor = rr.gaya === 'Vancouver'; const nom = nomor ? MAS.pustaka.penomor(pool, { titik: rr.inisialTitik }) : null; const W = (opsi || {}).warna || {}; const tabel = (p.registri.tabel || []).map((t) => Object.assign({}, t, { baris: t.baris.map((b) => b.slice()) })); const sudah = new Set(); const dan = rr.gaya === 'Emerald' || rr.gaya === 'Harvard';
    const olah = (s) => String(s || '').split('\n').map((b) => { const m = b.match(RE_TBL); if (m && nomor) { const t = tabel.find((z) => z.id === m[1].trim()); if (t && !sudah.has(t.id)) { sudah.add(t.id); t.baris = t.baris.map((r) => r.map((c) => nom.sel(c))); } return b; } if (m) return b; if (nomor) return nom.ubah(b); const z = MAS.pustaka.rapikanSitasi(b); return dan ? z.replace(/\(([^()]*\d{4}[a-z]?)\)/g, (q, i) => `(${i.replace(/ & /g, ' and ')})`) : z; }).join('\n');
    const unit = p.unit.map((u) => Object.assign({}, u, { draf: u.draf ? olah(W[u.id] || u.draf) : u.draf })); const salin = Object.assign({}, p, { unit, registri: Object.assign({}, p.registri, { tabel }) });
    const daftar = nomor ? nom.daftar() : MAS.pustaka.daftar(pool, E.idSitasi(p, pool).concat('-'), rr.gaya); return { p: salin, daftar };
  };
  E.artikel = (p0, bank, opsi) => {
    const sg = E.sesuaiGaya(p0, bank, opsi); const p = sg.p; opsi = Object.assign({}, opsi || {}, { warna: null });
    const x = X(); const t = MAS.proyek.templat(bank.templat, p.kartu.target) || {}; const a = t.aturan || {}; const ctx = E.konteks(p, t); const o = opsi || {}; const dr = (u) => (o.warna || {})[u.id] || u.draf;
    E.siapkanRujukan(ctx, p.unit.filter((u) => u.draf && !['abstrak', 'katakunci'].includes(u.kunci)).map((u) => ({ teks: u.draf })));
    const isi = [E.para(p.judul || 'Untitled', { rata: x.AlignmentType.CENTER, run: { bold: true, size: pt(ctx.f.ukuran + 2) }, setelah: 240 })];
    if (!o.anonim) {
      const ang = tim(p, bank); if (ang.length) { isi.push(E.para(ang.map((m) => m.nama).join(', '), { rata: x.AlignmentType.CENTER, setelah: 60 })); const afi = [...new Set(ang.map((m) => m.afiliasi).filter(Boolean))]; afi.forEach((af) => isi.push(E.para(af, { rata: x.AlignmentType.CENTER, run: { italics: true, size: pt(ctx.f.ukuran - 1) }, setelah: 0 }))); isi.push(E.kosong(1)[0]); }
    }
    let nomorBagian = 0;
    p.unit.forEach((u) => {
      if (!u.draf && !o.sertakanKosong) return;
      if (u.kunci === 'abstrak') {
        const kk = p.unit.find((z) => z.kunci === 'katakunci') || {}; if (a.abstrakGanda && u.lain) { const en = p.kartu.bahasa === 'id'; isi.push(E.para(en ? 'Abstract' : 'Abstrak', { heading: x.HeadingLevel.HEADING_2, rata: x.AlignmentType.LEFT }), ...U.mdKeBlok(u.lain).filter((b) => b.teks).map((b) => E.para(E.gantiRujukan(b.teks, ctx), { run: { italics: en } }))); if (kk.lain) isi.push(new x.Paragraph({ spacing: { after: 200 }, children: [E.run(en ? 'Keywords: ' : 'Kata kunci: ', { bold: true }), E.run(kk.lain.replace(/\n+/g, '; ').replace(/;\s*;/g, ';'), { italics: en })] })); }
        isi.push(E.para(p.kartu.bahasa === 'id' ? 'Abstrak' : 'Abstract', { heading: x.HeadingLevel.HEADING_2, rata: x.AlignmentType.LEFT }));
        U.mdKeBlok(dr(u)).forEach((b) => { if (b.teks) b.teks = E.gantiRujukan(b.teks, ctx); const m = (b.teks || '').match(/^\**(Purpose|Design\/methodology\/approach|Findings|Research limitations\/implications|Practical implications|Social implications|Originality\/value)\**\s*[:–-]?\s*(.*)$/i); if (m) isi.push(new x.Paragraph({ alignment: x.AlignmentType.JUSTIFIED, spacing: { after: 80 }, children: [E.run(m[1] + ' – ', { bold: true })].concat(E.runs(m[2])) })); else if (b.teks) isi.push(E.para(b.teks)); });
        return;
      }
      if (u.kunci === 'katakunci') { isi.push(new x.Paragraph({ spacing: { after: 120 }, children: [E.run(p.kartu.bahasa === 'id' ? 'Kata kunci: ' : 'Keywords: ', { bold: true }), E.run(u.draf.replace(/\n+/g, '; ').replace(/;\s*;/g, ';'))] })); if (a.jel && p.kartu.jel) isi.push(new x.Paragraph({ spacing: { after: 240 }, children: [E.run('JEL Classifications: ', { bold: true }), E.run(p.kartu.jel)] })); if (a.jenisPaper) isi.push(new x.Paragraph({ spacing: { after: 240 }, children: [E.run('Paper type: ', { bold: true }), E.run(p.kartu.jenisPaper || 'Research paper')] })); return; }
      if (u.kunci === 'deklarasi') { isi.push(...E.blokUnit(dr(u), Object.assign(ctx, { geserHeading: 0 }))); return; }
      nomorBagian++;
      isi.push(E.para((a.penomoranBagian ? nomorBagian + '. ' : '') + (a.hurufBesarJudulBagian ? u.judul.toUpperCase() : u.judul), { heading: x.HeadingLevel.HEADING_2, rata: x.AlignmentType.LEFT, keepNext: true }));
      isi.push(...E.blokUnit(dr(u), Object.assign(ctx, { geserHeading: 0 })));
    });
    if (p.kartu.deklarasiAI) { const d = root.MAS_DATA.DEKLARASI_AI; isi.push(E.para(d.judul, { heading: x.HeadingLevel.HEADING_3, rata: x.AlignmentType.LEFT, keepNext: true }), E.para(p.kartu.teksDeklarasiAI || d.teks)); }
    isi.push(E.para(p.kartu.bahasa === 'id' ? (a.hurufBesarJudulBagian ? 'DAFTAR PUSTAKA' : 'Daftar Pustaka') : 'References', { heading: x.HeadingLevel.HEADING_2, rata: x.AlignmentType.LEFT }));
    sg.daftar.forEach((d) => isi.push(new x.Paragraph({ style: 'Pustaka', children: E.runs(d.replace(/“([^”]+)”, ([^,]+),/, '“$1”, *$2*,')) })));
    if (!sg.daftar.length) isi.push(E.para('[Belum ada sitasi di naskah]', { run: { color: 'C00000' } }));
    return new x.Document({ creator: 'MRK Academic Studio', title: p.judul, styles: E.gaya(ctx.f), features: { updateFields: false },
      sections: [{ properties: halaman(ctx.f), footers: { default: footer(null) }, children: isi }] });
  };

  // ------------------------------------------------------------------
  // BUKU
  // ------------------------------------------------------------------
  E.buku = (p, bank, opsi) => {
    const x = X(); const t = MAS.proyek.templat(bank.templat, p.kartu.target) || {}; const a = t.aturan || {}; const ctx = E.konteks(p, t);
    const penulis = tim(p, bank).map((m) => m.nama).join(', ') || '[Nama Penulis]';
    // Buku berbab banyak: nomor tabel/gambar per bab (Tabel 1.1, 2.1), sama dengan templat buku akademik LARAYA.
    // Book chapter (satu bab) tetap Tabel 1, Tabel 2.
    ctx.perBab = p.unit.filter((u) => u.pembukaBab).length > 1;
    { const pg = p.unit.find((u) => u.kunci === 'pengantar'); const pf = p.unit.find((u) => u.kunci === 'profil'); const urut = [];
      if (pg) urut.push({ teks: pg.draf || '' });
      p.unit.filter((u) => u.kunci.startsWith('bab')).forEach((u) => urut.push(u.pembukaBab ? { babBaru: u.nomorBab, teks: u.draf || '' } : { teks: u.draf || '' }));
      if (pf) urut.push({ teks: pf.draf || '' });
      E.siapkanRujukan(ctx, urut); }
    const sek = [];
    if (opsi && opsi.latar) sek.push({ properties: halaman(ctx.f, { tanpaMargin: true }), children: [E.latarMelayang(opsi.latar, ctx.f.kertas)] });
    sek.push({ properties: halaman(ctx.f), children: [...E.kosong(6), E.para((p.judul || '').toUpperCase(), { rata: x.AlignmentType.CENTER, run: { bold: true, size: pt(16) } }), E.para(p.kartu.subjudul ? '(' + p.kartu.subjudul + ')' : '', { rata: x.AlignmentType.CENTER, run: { size: pt(13) } }), ...E.kosong(8), E.para('Penulis:', { rata: x.AlignmentType.CENTER, run: { bold: true } }), E.para(penulis, { rata: x.AlignmentType.CENTER })] });
    const depan = []; const pengantar = p.unit.find((u) => u.kunci === 'pengantar');
    if (pengantar) { depan.push(E.para('KATA PENGANTAR', { heading: x.HeadingLevel.HEADING_1 })); depan.push(...E.blokUnit(pengantar.draf || '[Kata pengantar]', ctx)); }
    depan.push(new x.Paragraph({ pageBreakBefore: true, heading: x.HeadingLevel.HEADING_1, children: [E.run('DAFTAR ISI')] }), new x.TableOfContents('Daftar Isi', { hyperlink: true, headingStyleRange: '1-2' }));
    sek.push({ properties: halaman(ctx.f, { nomor: x.NumberFormat.LOWER_ROMAN, mulai: 1 }), footers: { default: footer(p.judul) }, children: depan });
    const isi = [];
    p.unit.filter((u) => u.kunci.startsWith('bab')).forEach((u) => {
      if (u.pembukaBab) {
        ctx.bab = u.nomorBab; ctx.nTabelBab = 0; ctx.nGambarBab = 0;
        isi.push(new x.Paragraph({ pageBreakBefore: isi.length > 0, heading: x.HeadingLevel.HEADING_1, alignment: x.AlignmentType.RIGHT, children: [E.run('BAB ' + u.nomorBab, { bold: false, size: pt(20) }), new x.TextRun({ break: 1 }), E.run(u.judul.toUpperCase(), { bold: true, size: pt(16) })], border: { bottom: { style: x.BorderStyle.THICK, size: 18, color: 'A6A6A6' } } }));
        if (u.draf) isi.push(...E.blokUnit(u.draf, ctx));
        return;
      }
      isi.push(E.para(`${u.hurufSub}. ${u.judul}`, { heading: x.HeadingLevel.HEADING_2, rata: x.AlignmentType.LEFT, keepNext: true }));
      isi.push(...E.blokUnit(u.draf || '[Belum ditulis]', Object.assign(ctx, { geserHeading: 1 })));
    });
    isi.push(...daftarPustaka(p, bank, 'APA7', 'DAFTAR PUSTAKA', { h1: true }));
    const prof = p.unit.find((u) => u.kunci === 'profil'); if (prof) { isi.push(E.para('PROFIL PENULIS', { heading: x.HeadingLevel.HEADING_1, pageBreakBefore: true })); isi.push(...E.blokUnit(prof.draf || '[Profil penulis]', ctx)); }
    sek.push({ properties: halaman(ctx.f, { nomor: x.NumberFormat.DECIMAL, mulai: 1 }), footers: { default: footer(p.judul) }, children: isi });
    return new x.Document({ creator: 'MRK Academic Studio', title: p.judul, styles: E.gaya(ctx.f), features: { updateFields: true }, sections: sek });
  };

  // ------------------------------------------------------------------
  // LAPORAN RISET / PKM
  // ------------------------------------------------------------------
  // Isian proposal hibah (mis. BIMA): tanpa sampul dan BAB, bagian berhuruf, sitasi bernomor
  E.formulir = (p, bank) => {
    const x = X(); const t = MAS.proyek.templat(bank.templat, p.kartu.target) || {}; const a = t.aturan || {}; const ctx = E.konteks(p, t); const pool = (bank.pustaka || []).filter((r) => p.pustaka.includes(r.id)); const bernomor = (a.referensi || {}).gaya === 'Vancouver'; const nom = MAS.pustaka.penomor(pool); const huruf = (n) => String.fromCharCode(64 + n);
    const aktif = MAS.proyek.unitAktif(p).filter((u) => u.kunci.startsWith('bab')); E.siapkanRujukan(ctx, aktif.filter((u) => u.level === 2).map((u) => ({ teks: u.draf || '' })));
    const H = (s) => E.para(s, { heading: x.HeadingLevel.HEADING_1, rata: x.AlignmentType.LEFT, keepNext: true }); const isi = a.judulTanpaHuruf ? [E.para(p.judul || '', { rata: x.AlignmentType.CENTER, run: { bold: true } })] : [H('A. JUDUL'), E.para(p.judul || '')]; let n = a.judulTanpaHuruf ? 0 : 1;
    aktif.forEach((u) => { if (u.level === 1) { n++; isi.push(H(`${huruf(n)}. ${u.judul.toUpperCase()}`)); return; } const saudara = aktif.filter((z) => z.induk === u.induk); if (saudara.length > 1) isi.push(E.para(`${huruf(n)}.${saudara.indexOf(u) + 1} ${u.judul}`, { heading: x.HeadingLevel.HEADING_2, rata: x.AlignmentType.LEFT, keepNext: true })); isi.push(...E.blokUnit(u.draf ? (bernomor ? nom.ubah(u.draf) : u.draf) : '[Belum ditulis]', Object.assign(ctx, { geserHeading: 1 }))); });
    n++; isi.push(H(`${huruf(n)}. DAFTAR PUSTAKA`)); const dp = bernomor ? nom.daftar() : null; if (dp) { dp.forEach((d) => isi.push(new x.Paragraph({ style: 'Pustaka', children: E.runs(d) }))); if (!dp.length) isi.push(E.para('[Belum ada sitasi di naskah]', { run: { color: 'C00000' } })); } else isi.push(...daftarPustaka(p, bank, 'APA7', '', {}).slice(1));
    return new x.Document({ creator: 'MRK Academic Studio', title: p.judul, styles: E.gaya(ctx.f), sections: [{ properties: halaman(ctx.f), children: isi }] });
  };
  E.laporan = (p, bank, opsi) => {
    const x = X(); const t = MAS.proyek.templat(bank.templat, p.kartu.target) || {}; const a = t.aturan || {}; const cv = Object.assign({}, t.cover || {}, p.cover || {}); const ctx = E.konteks(p, t); const o = opsi || {};
    const anggota = tim(p, bank); const ketua = anggota[0]; const tahun = p.kartu.tahun || new Date().getFullYear();
    const tahapNama = { proposal: 'PROPOSAL', pendahuluan: 'LAPORAN PENDAHULUAN', kemajuan: 'LAPORAN KEMAJUAN', akhir: 'LAPORAN AKHIR' }[p.tahap] || 'LAPORAN AKHIR';
    const judulDok = p.jenis === 'pkm' ? tahapNama + '\nPENGABDIAN KEPADA MASYARAKAT' : tahapNama;
    { const akt = MAS.proyek.unitAktif(p); const urut = p.unit.filter((u) => u.bagianDepan && akt.includes(u)).map((u) => ({ teks: u.draf || '' }));
      akt.filter((u) => u.kunci.startsWith('bab')).forEach((u) => urut.push(u.level === 1 ? { babBaru: u.nomorBab, teks: '' } : { teks: u.draf || '' }));
      E.siapkanRujukan(ctx, urut); }
    const sek = [];
    // --- sampul
    const putih = !!o.latar && cv.gaya !== 'logo-tengah'; const warnaTeks = putih ? 'FFFFFF' : '000000';
    const sampul = [];
    if (putih) sampul.push(E.latarMelayang(o.latar, ctx.f.kertas));
    const logo = E.barisLogo(E.logoProyek(p, bank), putih ? 1.8 : 3, putih ? x.AlignmentType.RIGHT : x.AlignmentType.CENTER);
    if (putih) { if (logo) sampul.push(logo); sampul.push(...E.kosong(1)); judulDok.split('\n').forEach((l) => sampul.push(E.para(l, { rata: x.AlignmentType.LEFT, run: { bold: true, size: pt(24), color: warnaTeks }, setelah: 120 }))); sampul.push(E.para((p.judul || '').toUpperCase(), { rata: x.AlignmentType.JUSTIFIED, run: { bold: true, size: pt(16), color: warnaTeks }, setelah: 120 })); sampul.push(...E.kosong(14)); }
    else { judulDok.split('\n').forEach((l) => sampul.push(E.para(l, { rata: x.AlignmentType.CENTER, run: { bold: true, size: pt(14) }, setelah: 60 }))); sampul.push(...E.kosong(1), E.para((p.judul || '').toUpperCase(), { rata: x.AlignmentType.CENTER, run: { bold: true, size: pt(14) } }), ...E.kosong(2)); if (logo) sampul.push(logo); sampul.push(...E.kosong(2), E.para('Diajukan oleh:', { rata: x.AlignmentType.CENTER, run: { bold: true } })); anggota.forEach((m) => { sampul.push(E.para(m.nama, { rata: x.AlignmentType.CENTER, run: { bold: true }, setelah: 0 })); if (m.nidn || m.nip) sampul.push(E.para([m.nidn, m.nip].filter(Boolean).join(' / '), { rata: x.AlignmentType.CENTER, setelah: 60 })); }); sampul.push(...E.kosong(3)); }
    const pemberi = p.kartu.pemberiDana || cv.pemberi; const pelaksana = p.kartu.pelaksana || cv.pelaksana;
    if (putih) { if (pemberi) sampul.push(E.para(pemberi.toUpperCase(), { rata: x.AlignmentType.CENTER, run: { bold: true, size: pt(12), color: warnaTeks }, setelah: 0 })); if (pemberi && pelaksana) sampul.push(E.para('DAN', { rata: x.AlignmentType.CENTER, run: { bold: true, color: warnaTeks }, setelah: 0 })); if (pelaksana) sampul.push(E.para(pelaksana.toUpperCase(), { rata: x.AlignmentType.CENTER, run: { bold: true, size: pt(12), color: warnaTeks }, setelah: 0 })); sampul.push(E.para(String(tahun), { rata: x.AlignmentType.CENTER, run: { bold: true, color: warnaTeks } })); }
    else { if (pemberi) sampul.push(E.para(pemberi.toUpperCase(), { rata: x.AlignmentType.CENTER, run: { bold: true } })); sampul.push(...E.kosong(1)); if (pelaksana) pelaksana.split(/\s(?=UNIVERSITAS)/).forEach((l) => sampul.push(E.para(l.toUpperCase(), { rata: x.AlignmentType.CENTER, run: { bold: true }, setelah: 0 }))); sampul.push(E.para((p.kartu.kota || 'SAMARINDA').toUpperCase(), { rata: x.AlignmentType.CENTER, run: { bold: true }, setelah: 0 }), E.para(String(tahun), { rata: x.AlignmentType.CENTER, run: { bold: true } })); }
    sek.push({ properties: putih ? { page: Object.assign(halaman(ctx.f).page, { margin: { top: cm(2.5), bottom: cm(2), left: cm(2.5), right: cm(2.5) } }) } : halaman(ctx.f), children: sampul });
    // --- halaman pengesahan, pengantar, ringkasan/abstraksi, daftar isi
    const depan = [];
    if ((a.bagianDepan || []).some((b) => /pengesahan/i.test(b))) {
      depan.push(E.para('HALAMAN PENGESAHAN', { heading: x.HeadingLevel.HEADING_1 }));
      const baris = [['Judul', p.judul || '']];
      if (ketua) baris.push(['Ketua', ketua.nama], ['NIDN/NIP', [ketua.nidn, ketua.nip].filter(Boolean).join(' / ')], ['Jabatan Fungsional', ketua.jabatan || ''], ['Program Studi', ketua.prodi || '']);
      anggota.slice(1).forEach((m, i) => baris.push([`Anggota ${i + 1}`, `${m.nama}${m.nidn || m.nip ? ' (' + [m.nidn, m.nip].filter(Boolean).join(' / ') + ')' : ''}`]));
      if (p.kartu.lokus) baris.push(['Lokasi', p.kartu.lokus]);
      const total = MAS.keuangan.totalRAB(p.keuangan.rab); if (total) baris.push(['Biaya', U.rupiah(total)]);
      depan.push(new x.Table({ width: { size: 100, type: x.WidthType.PERCENTAGE }, rows: baris.map((b) => new x.TableRow({ children: [new x.TableCell({ width: { size: 32, type: x.WidthType.PERCENTAGE }, borders: tanpaBatas(x), children: [new x.Paragraph({ children: [E.run(b[0])] })] }), new x.TableCell({ borders: tanpaBatas(x), children: [new x.Paragraph({ children: [E.run(': ' + b[1])] })] })] })) }));
      depan.push(...E.kosong(2), E.para(`${p.kartu.kota || 'Samarinda'}, ${p.kartu.tanggalSah || '..............................'}`, { rata: x.AlignmentType.RIGHT }));
      const ttd = (jab, nama, nip) => [new x.Paragraph({ alignment: x.AlignmentType.CENTER, children: [E.run(jab)] }), ...E.kosong(3), new x.Paragraph({ alignment: x.AlignmentType.CENTER, children: [E.run(nama || '(..............................)', { bold: true, underline: {} })] }), new x.Paragraph({ alignment: x.AlignmentType.CENTER, children: [E.run(nip ? 'NIP. ' + nip : 'NIP. ..............................')] })];
      depan.push(new x.Table({ width: { size: 100, type: x.WidthType.PERCENTAGE }, rows: [new x.TableRow({ children: [new x.TableCell({ borders: tanpaBatas(x), children: [new x.Paragraph({ alignment: x.AlignmentType.CENTER, children: [E.run('Mengetahui,')] }), ...ttd(p.kartu.pejabatJabatan || 'Dekan / Ketua LP2M', p.kartu.pejabatNama, p.kartu.pejabatNip)] }), new x.TableCell({ borders: tanpaBatas(x), children: [new x.Paragraph({ children: [E.run(' ')] }), ...ttd(p.jenis === 'pkm' ? 'Ketua Pelaksana' : 'Ketua Peneliti', ketua && ketua.nama, ketua && ketua.nip)] })] })] }));
    }
    p.unit.filter((u) => u.bagianDepan && MAS.proyek.unitAktif(p).includes(u)).forEach((u) => { depan.push(E.para(u.judul.toUpperCase(), { heading: x.HeadingLevel.HEADING_1, pageBreakBefore: depan.length > 0 })); depan.push(...E.blokUnit(u.draf || '[Belum ditulis]', ctx)); });
    depan.push(new x.Paragraph({ pageBreakBefore: depan.length > 0, heading: x.HeadingLevel.HEADING_1, children: [E.run('DAFTAR ISI')] }), new x.TableOfContents('Daftar Isi', { hyperlink: true, headingStyleRange: '1-2' }));
    if (p.registri.tabel.length) depan.push(new x.Paragraph({ pageBreakBefore: true, heading: x.HeadingLevel.HEADING_1, children: [E.run('DAFTAR TABEL')] }), new x.TableOfContents('Daftar Tabel', { hyperlink: true, stylesWithLevels: [new x.StyleLevel('KeteranganTabel', 1)] }));
    if (p.registri.gambar.length) depan.push(new x.Paragraph({ pageBreakBefore: true, heading: x.HeadingLevel.HEADING_1, children: [E.run('DAFTAR GAMBAR')] }), new x.TableOfContents('Daftar Gambar', { hyperlink: true, stylesWithLevels: [new x.StyleLevel('KeteranganGambar', 1)] }));
    sek.push({ properties: halaman(ctx.f, { nomor: x.NumberFormat.LOWER_ROMAN, mulai: 1 }), footers: { default: footer(null) }, children: depan });
    // --- isi bab
    const isi = []; const aktif = MAS.proyek.unitAktif(p);
    aktif.filter((u) => u.kunci.startsWith('bab')).forEach((u) => {
      if (u.level === 1) { ctx.bab = u.nomorBab; ctx.nTabelBab = 0; ctx.nGambarBab = 0; isi.push(new x.Paragraph({ pageBreakBefore: isi.length > 0, heading: x.HeadingLevel.HEADING_1, children: [E.run('BAB ' + ROMAWI[u.nomorBab]), new x.TextRun({ break: 1 }), E.run(u.judul.toUpperCase())] })); return; }
      isi.push(E.para(`${u.nomorSub} ${u.judul}`, { heading: x.HeadingLevel.HEADING_2, rata: x.AlignmentType.LEFT, keepNext: true }));
      isi.push(...E.blokUnit(u.draf || '[Belum ditulis]', Object.assign(ctx, { geserHeading: 1, indentParagraf: 567 })));
    });
    isi.push(...daftarPustaka(p, bank, 'APA7', 'DAFTAR PUSTAKA', { h1: true }));
    sek.push({ properties: halaman(ctx.f, { nomor: x.NumberFormat.DECIMAL, mulai: 1 }), footers: { default: footer(null) }, children: isi });
    return new x.Document({ creator: 'MRK Academic Studio', title: p.judul, styles: E.gaya(ctx.f), features: { updateFields: true }, sections: sek });
  };
  const tanpaBatas = (x) => { const n = { style: x.BorderStyle.NONE, size: 0, color: 'FFFFFF' }; return { top: n, bottom: n, left: n, right: n }; };

  // ------------------------------------------------------------------
  // POLICY BRIEF & RINGKASAN EKSEKUTIF
  // ------------------------------------------------------------------
  E.policyBrief = (p, bank, versi, opsi) => {
    const x = X(); const o = opsi || {}; const t = MAS.proyek.templat(bank.templat, versi.templat || 'pb-standar') || {}; const cv = Object.assign({ warna: '#2f5d86', aksen: '#f0b866' }, t.cover || {}, versi.cover || {});
    const f = Object.assign({ kertas: 'F4', margin: [2, 2, 2, 2], font: 'Lato', ukuran: 10, spasi: 1.15 }, t.format || {});
    const ctx = Object.assign(E.konteks(p, t), { f, gayaTabel: 'kisi' }); const W = (cv.warna || '#2f5d86').replace('#', ''); const AK = (cv.aksen || '#f0b866').replace('#', '');
    const teks = versi.teks || ''; E.siapkanRujukan(ctx, [{ teks }]); const blok = U.mdKeBlok(teks).map((b) => (b.teks ? Object.assign(b, { teks: E.gantiRujukan(b.teks, ctx) }) : b));
    const judul = (blok.find((b) => b.t === 'h1') || {}).teks || p.judul || 'Policy Brief'; const subjudul = (blok.find((b) => b.t === 'h2' && /subjudul/i.test(b.teks)) ? '' : (versi.subjudul || '')) || versi.subjudul || '';
    const label = (o.labelAtas || `POLICY BRIEF  |  ${(p.kartu.lokus || '').toUpperCase()}`).trim();
    const PUTIH = o.latar ? 'FFFFFF' : W; // tanpa latar: teks sampul memakai warna utama
    const sampul = [];
    if (o.latar) sampul.push(E.latarMelayang(o.latar, f.kertas));
    sampul.push(E.para(label, { rata: x.AlignmentType.LEFT, run: { bold: true, size: pt(9), color: PUTIH }, setelah: 600 }));
    const bagJudul = judul.split(/,\s*|\n/); sampul.push(E.para(bagJudul[0] + (bagJudul.length > 1 ? ',' : ''), { rata: x.AlignmentType.LEFT, run: { bold: true, size: pt(34), color: PUTIH, font: 'Georgia' }, setelah: 0 }));
    if (bagJudul.length > 1) sampul.push(E.para(bagJudul.slice(1).join(' '), { rata: x.AlignmentType.LEFT, run: { bold: true, size: pt(34), color: AK, font: 'Georgia' }, setelah: 200 }));
    if (subjudul) sampul.push(E.para(subjudul, { rata: x.AlignmentType.LEFT, run: { size: pt(12), color: PUTIH } }));
    sampul.push(...E.kosong(22));
    if (versi.tagline) sampul.push(E.para(versi.tagline, { rata: x.AlignmentType.LEFT, run: { italics: true, size: pt(12), color: PUTIH }, setelah: 200 }));
    sampul.push(E.para('Disusun untuk', { rata: x.AlignmentType.LEFT, run: { size: pt(8), color: PUTIH }, setelah: 0 }), E.para(versi.audiens || '', { rata: x.AlignmentType.LEFT, run: { bold: true, size: pt(11), color: PUTIH } }), E.para(String(p.kartu.tahun || new Date().getFullYear()), { rata: x.AlignmentType.LEFT, run: { bold: true, size: pt(9), color: AK } }));
    const isi = [E.para(`${label}  |  ${p.kartu.tahun || new Date().getFullYear()}  |  Untuk ${versi.audiens || ''}`, { rata: x.AlignmentType.LEFT, run: { size: pt(7), color: W, bold: true }, setelah: 120 }), E.para(judul.replace(/\n/g, ' '), { rata: x.AlignmentType.LEFT, run: { bold: true, size: pt(16), color: W, font: 'Georgia' }, setelah: 60 })];
    // kartu angka dari registri
    const kartu = (versi.kartu || []).map((id) => (p.registri.nilai || []).find((n) => n.id === id)).filter(Boolean);
    if (kartu.length) isi.push(new x.Table({ width: { size: 100, type: x.WidthType.PERCENTAGE }, rows: [new x.TableRow({ children: kartu.map((n, i) => new x.TableCell({ shading: { type: x.ShadingType.CLEAR, color: 'auto', fill: i === kartu.length - 1 ? 'FBF0DC' : 'E8EEF4' }, borders: tanpaBatas(x), margins: { top: 120, bottom: 120, left: 160, right: 160 }, children: [new x.Paragraph({ children: [E.run(MAS.registri.tampil(n.nilai, 'id'), { bold: true, size: pt(22), color: W })] }), new x.Paragraph({ children: [E.run(n.label, { size: pt(7.5), color: '404040' })] })] })) })] }));
    let nomor = 0;
    blok.forEach((b) => {
      if (b.t === 'h1') return;
      if (b.t === 'h2') { if (/^subjudul$/i.test(b.teks)) return; const utama = !/temuan utama|arah kebijakan|apa artinya|batas klaim|rujukan/i.test(b.teks); if (utama) nomor++; isi.push(E.para((utama ? nomor + '.  ' : '') + b.teks.toUpperCase(), { rata: x.AlignmentType.LEFT, run: { bold: true, size: pt(10), color: W }, sebelum: 200, setelah: 80, keepNext: true })); return; }
      isi.push(...E.blokUnit(b.t === 'p' ? b.teks : (b.t === 'butir' ? '- ' + b.teks : (b.t === 'nomor' ? b.n + '. ' + b.teks : (b.t === 'tabelref' ? '[TABEL ' + b.id + ']' : (b.t === 'gambarref' ? '[GAMBAR ' + b.id + ']' : '### ' + b.teks)))), ctx));
    });
    const gaya = E.gaya(f, W);
    return new x.Document({ creator: 'MRK Academic Studio', title: judul, styles: gaya, sections: [
      { properties: { page: Object.assign(halaman(f).page, { margin: { top: cm(1.8), bottom: cm(1.5), left: cm(1.8), right: cm(1.8) } }) }, children: sampul },
      { properties: halaman(f, { nomor: x.NumberFormat.DECIMAL, mulai: 1 }), footers: { default: footer(judul.replace(/\n/g, ' '), null, W) }, children: isi }] });
  };

  // Dokumen generik dari teks markdown (ringkasan eksekutif, modul, buku saku)
  E.generik = (p, bank, judul, teks, opsi) => {
    const x = X(); const o = opsi || {}; const t = MAS.proyek.templat(bank.templat, o.templat || 're-standar') || {};
    const f = Object.assign({ kertas: 'A4', margin: [2.5, 2.5, 2.5, 2.5], font: 'Times New Roman', ukuran: 11, spasi: 1.5 }, t.format || {}, o.format || {});
    const ctx = Object.assign(E.konteks(p, t), { f, gayaTabel: 'kisi' }); const W = ((t.cover || {}).warna || '#2f5d86').replace('#', '');
    E.siapkanRujukan(ctx, [{ teks: teks || '' }]);
    const sek = [];
    if (o.latar) sek.push({ properties: { page: Object.assign(halaman(f).page, { margin: { top: cm(2.5), bottom: cm(2), left: cm(2.2), right: cm(2.2) } }) }, children: [E.latarMelayang(o.latar, f.kertas), E.para(judul.toUpperCase(), { rata: x.AlignmentType.LEFT, run: { bold: true, size: pt(14), color: 'F0B866' }, setelah: 200 }), E.para(p.judul || '', { rata: x.AlignmentType.LEFT, run: { bold: true, size: pt(16), color: 'FFFFFF' } }), ...E.kosong(20), E.para(o.kaki || '', { rata: x.AlignmentType.LEFT, run: { bold: true, size: pt(10), color: 'FFFFFF' } }), E.para(String(p.kartu.tahun || new Date().getFullYear()), { rata: x.AlignmentType.LEFT, run: { bold: true, color: 'F0B866' } })] });
    sek.push({ properties: halaman(f, { nomor: x.NumberFormat.DECIMAL, mulai: 1 }), footers: { default: footer(o.latar ? judul : null, null, W) }, children: [E.para(judul.toUpperCase(), { rata: x.AlignmentType.LEFT, run: { bold: true, size: pt(14), color: W }, setelah: 200 }), ...E.blokUnit(teks || '', Object.assign(ctx, { geserHeading: 0 }))] });
    return new x.Document({ creator: 'MRK Academic Studio', title: judul, styles: E.gaya(f, W), sections: sek });
  };

  // ------------------------------------------------------------------
  // HKI: formulir + surat pernyataan
  // ------------------------------------------------------------------
  E.hki = (p, bank, ciptaan) => {
    const x = X(); const f = { kertas: 'A4', margin: [2.5, 2.5, 2.5, 2.5], font: 'Times New Roman', ukuran: 12, spasi: 1.15 };
    const pencipta = (bank.tim || []).filter((t) => (ciptaan.pencipta || []).includes(t.id));
    const baris = (k, v) => new x.TableRow({ children: [new x.TableCell({ width: { size: 35, type: x.WidthType.PERCENTAGE }, children: [new x.Paragraph({ children: [E.run(k)] })] }), new x.TableCell({ children: [new x.Paragraph({ children: [E.run(v || '')] })] })] });
    const form = [E.para('FORM PENDAFTARAN HKI (HAK CIPTA)', { rata: x.AlignmentType.CENTER, run: { bold: true } }), E.para('Data untuk sertifikat Hak Cipta', { run: { bold: true }, sebelum: 200 })];
    pencipta.forEach((m, i) => { form.push(E.para(`Pencipta (${i + 1})`, { run: { bold: true }, sebelum: 160 })); form.push(new x.Table({ width: { size: 100, type: x.WidthType.PERCENTAGE }, rows: [baris('Nama Pencipta', m.nama), baris('NIK', '(diisi saat pendaftaran)'), baris('Email', m.email), baris('No. Telepon', m.telp), baris('Alamat', m.alamat), baris('Jenis Kelamin', m.jk), baris('Provinsi', m.provinsi), baris('Kota/Kab', m.kota), baris('Kecamatan', m.kecamatan), baris('Kelurahan', m.kelurahan), baris('Kode Pos', m.kodepos), baris('Termasuk Pemegang Hak Cipta?', (ciptaan.pemegang || []).includes(m.id) ? 'Ya' : 'Tidak')] })); });
    form.push(E.para('Data Ciptaan', { run: { bold: true }, sebelum: 240 }), new x.Table({ width: { size: 100, type: x.WidthType.PERCENTAGE }, rows: [baris('Judul Ciptaan', ciptaan.judul), baris('Jenis Ciptaan', ciptaan.jenis), baris('Tanggal dan tempat pertama diumumkan', ciptaan.diumumkan || '')] }), E.para('Deskripsi/Sinopsis Ciptaan', { run: { bold: true }, sebelum: 240 }), ...E.blokUnit(ciptaan.sinopsis || '[sinopsis]', E.konteks(p, null)));
    const tahun = new Date().getFullYear();
    const surat = [E.para('SURAT PERNYATAAN', { rata: x.AlignmentType.CENTER, run: { bold: true } }), E.para('Yang bertanda tangan di bawah ini, pemegang hak cipta:', { sebelum: 200 }),
      new x.Table({ width: { size: 100, type: x.WidthType.PERCENTAGE }, rows: [baris('Nama', pencipta.filter((m) => (ciptaan.pemegang || []).includes(m.id)).map((m, i) => `${i + 1}. ${m.nama}`).join('   ')), baris('Kewarganegaraan', 'Indonesia'), baris('Alamat', ((pencipta[0] || {}).alamat) || '')] }),
      E.para('Dengan ini menyatakan bahwa:', { sebelum: 160 }), E.para('1. Karya Cipta yang saya mohonkan:'), new x.Table({ width: { size: 100, type: x.WidthType.PERCENTAGE }, rows: [baris('Berupa', ciptaan.jenis), baris('Berjudul', ciptaan.judul)] }),
      ...['Tidak meniru dan tidak sama secara esensial dengan Karya Cipta milik pihak lain atau obyek kekayaan intelektual lainnya sebagaimana dimaksud dalam Pasal 68 ayat (2);', 'Bukan merupakan Ekspresi Budaya Tradisional sebagaimana dimaksud dalam Pasal 38;', 'Bukan merupakan Ciptaan yang tidak diketahui penciptanya sebagaimana dimaksud dalam Pasal 39;', 'Bukan merupakan hasil karya yang tidak dilindungi Hak Cipta sebagaimana dimaksud dalam Pasal 41 dan 42;', 'Bukan merupakan Ciptaan seni lukis yang berupa logo atau tanda pembeda yang digunakan sebagai merek dalam perdagangan barang/jasa atau digunakan sebagai lambang organisasi, badan usaha, atau badan hukum sebagaimana dimaksud dalam Pasal 65; dan', 'Bukan merupakan Ciptaan yang melanggar norma agama, norma susila, ketertiban umum, pertahanan dan keamanan negara atau melanggar peraturan perundang-undangan sebagaimana dimaksud dalam Pasal 74 ayat (1) huruf d Undang-Undang Nomor 28 Tahun 2014 tentang Hak Cipta.'].map((s) => E.para('- ' + s, { indent: { left: 567 } })),
      E.para('2. Sebagai pemohon mempunyai kewajiban untuk menyimpan asli contoh ciptaan yang dimohonkan dan harus memberikan apabila dibutuhkan untuk kepentingan penyelesaian sengketa perdata maupun pidana sesuai dengan ketentuan perundang-undangan.'),
      E.para('3. Karya Cipta yang saya mohonkan pada Angka 1 tersebut di atas tidak pernah dan tidak sedang dalam sengketa pidana dan/atau perdata di Pengadilan.'),
      E.para('4. Dalam hal ketentuan sebagaimana dimaksud dalam Angka 1 dan Angka 3 tersebut di atas saya/kami langgar, maka saya/kami bersedia secara sukarela bahwa: (a) permohonan karya cipta yang saya ajukan dianggap ditarik kembali; atau (b) Karya Cipta yang telah terdaftar dalam Daftar Umum Ciptaan dihapuskan sesuai dengan ketentuan perundang-undangan yang berlaku.'),
      E.para('Demikian Surat Pernyataan ini saya/kami buat dengan sebenarnya dan untuk dipergunakan sebagaimana mestinya.', { sebelum: 160 }),
      E.para(`${p.kartu.kota || 'Samarinda'}, .................... ${tahun}`, { rata: x.AlignmentType.RIGHT, sebelum: 240 }), E.para('E-Meterai / Meterai tempel 10.000', { rata: x.AlignmentType.RIGHT, run: { color: '7F7F7F', size: pt(10) }, sebelum: 600 }),
      ...pencipta.filter((m) => (ciptaan.pemegang || []).includes(m.id)).map((m) => E.para(`(${m.nama})`, { rata: x.AlignmentType.RIGHT, sebelum: 400 })), E.para('Pemegang Hak Cipta*', { rata: x.AlignmentType.RIGHT }), E.para('* Semua pemegang hak cipta agar menandatangani di atas meterai.', { run: { size: pt(9) }, sebelum: 200 })];
    return new x.Document({ creator: 'MRK Academic Studio', styles: E.gaya(f), sections: [{ properties: halaman(f), children: form }, { properties: halaman(f), children: surat }] });
  };

  // Kuitansi honor (satu halaman per transaksi)
  E.kuitansi = (p, trxs, pajak) => {
    const x = X(); const f = { kertas: 'A4', margin: [2.5, 2.5, 2.5, 2.5], font: 'Times New Roman', ukuran: 12, spasi: 1.15 };
    const sek = trxs.map((t) => { const pot = MAS.keuangan.potongan(t, pajak); const b = (k, v) => new x.TableRow({ children: [new x.TableCell({ width: { size: 30, type: x.WidthType.PERCENTAGE }, borders: tanpaBatas(x), children: [new x.Paragraph({ children: [E.run(k)] })] }), new x.TableCell({ borders: tanpaBatas(x), children: [new x.Paragraph({ children: E.runs(v) })] })] });
      return { properties: halaman(f), children: [E.para('KUITANSI', { rata: x.AlignmentType.CENTER, run: { bold: true, size: pt(16) } }), E.para('No. ' + (t.noBukti || '....................'), { rata: x.AlignmentType.CENTER }), ...E.kosong(1),
        new x.Table({ width: { size: 100, type: x.WidthType.PERCENTAGE }, rows: [b('Sudah terima dari', `: Ketua ${p.jenis === 'pkm' ? 'Pelaksana' : 'Peneliti'} ${p.judul ? '"' + p.judul + '"' : ''}`), b('Uang sejumlah', ': **' + MAS.keuangan.terbilang(t.jumlah) + '**'), b('Untuk pembayaran', ': ' + t.uraian), b('Jumlah bruto', ': ' + U.rupiah(t.jumlah)), b('Potongan pajak', ': ' + U.rupiah(pot) + (t.pajak && t.pajak !== '-' ? ' (' + t.pajak + ')' : '')), b('Jumlah diterima', ': **' + U.rupiah(t.jumlah - pot) + '**')] }),
        ...E.kosong(2), E.para(`${p.kartu.kota || 'Samarinda'}, ${t.tanggal || '....................'}`, { rata: x.AlignmentType.RIGHT }), E.para('Yang menerima,', { rata: x.AlignmentType.RIGHT }), ...E.kosong(3), E.para('(' + (t.vendor || t.peneliti || '..............................') + ')', { rata: x.AlignmentType.RIGHT, run: { bold: true } })] }; });
    return new x.Document({ creator: 'MRK Academic Studio', styles: E.gaya(f), sections: sek.length ? sek : [{ children: [E.para('Tidak ada transaksi honorarium.')] }] });
  };

  E.blob = async (doc) => X().Packer.toBlob(doc);
  E.unduh = (blob, nama) => {
    if (root.MAS_SAMBUNG && root.MAS_SAMBUNG.ada) return root.MAS_SAMBUNG.unduh(blob, nama);
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };

  // ------------------------------------------------------------------
  // XLSX: RAB, SPJ
  // ------------------------------------------------------------------
  E.xlsxRAB = (p) => {
    const XL = root.XLSX; const wb = XL.utils.book_new(); const K = MAS.keuangan;
    const rows = [['No', 'Kategori', 'Uraian', 'Spesifikasi', 'Satuan', 'Volume', 'Harga Satuan', 'Jumlah', 'Sumber Harga', 'Tautan', 'Tanggal Akses']];
    p.keuangan.rab.forEach((x, i) => rows.push([i + 1, x.kategori, x.uraian, x.spesifikasi || '', x.satuan || '', Number(x.volume) || 0, Number(x.harga) || 0, K.jumlahItem(x), x.sumber || '', x.tautan || '', x.tanggal || '']));
    rows.push(['', '', 'TOTAL', '', '', '', '', K.totalRAB(p.keuangan.rab)]);
    XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet(rows), 'RAB');
    const per = K.perKategori(p.keuangan.rab); const tot = K.totalRAB(p.keuangan.rab);
    XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet([['Kategori', 'Jumlah', 'Persen']].concat(Object.entries(per).map(([k, v]) => [k, v, tot ? +(v / tot * 100).toFixed(2) : 0]))), 'Rekap Kategori');
    return XL.write(wb, { bookType: 'xlsx', type: 'array' });
  };
  E.xlsxSPJ = (p, pajak) => {
    const XL = root.XLSX; const wb = XL.utils.book_new(); const K = MAS.keuangan;
    const rows = [['No', 'Tanggal', 'No. Bukti', 'Uraian', 'Volume', 'Satuan', 'Harga', 'Jumlah', 'Vendor/Penerima', 'Pos RAB', 'Peneliti', 'Pajak', 'Potongan', 'Diterima']];
    p.keuangan.spj.forEach((x, i) => { const pot = K.potongan(x, pajak); rows.push([i + 1, x.tanggal, x.noBukti, x.uraian, x.volume, x.satuan, x.harga, x.jumlah, x.vendor, x.pos, x.peneliti, x.pajak, pot, x.jumlah - pot]); });
    XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet(rows), 'Transaksi');
    XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet([['Pos RAB', 'Anggaran', 'Realisasi', 'Sisa', 'Persen Realisasi']].concat(K.rekapPos(p.keuangan).map((r) => [r.pos, r.anggaran, r.realisasi, r.sisa, r.persen == null ? '' : +r.persen.toFixed(2)]))), 'Realisasi per Pos');
    XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet([['Peneliti', 'Jumlah Transaksi', 'Jumlah Bruto', 'Potongan Pajak']].concat(K.rekapPeneliti(p.keuangan, pajak).map((r) => [r.peneliti, r.transaksi, r.jumlah, r.potongan]))), 'Per Peneliti');
    const honor = p.keuangan.spj.filter((x) => /honor/i.test(x.pos + ' ' + x.uraian));
    XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet([['No', 'Nama Penerima', 'Uraian', 'Bruto', 'Pajak', 'Potongan', 'Diterima', 'Tanda Tangan']].concat(honor.map((x, i) => { const pot = K.potongan(x, pajak); return [i + 1, x.vendor || x.peneliti, x.uraian, x.jumlah, x.pajak, pot, x.jumlah - pot, '']; }))), 'Daftar Honor');
    return XL.write(wb, { bookType: 'xlsx', type: 'array' });
  };

  // ------------------------------------------------------------------
  // CANVAS: latar sampul & poster (hanya di browser)
  // ------------------------------------------------------------------
  E.muatGambar = (src) => new Promise((ok, gagal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = gagal; i.src = src; });
  const hexRgba = (h, a) => { const n = parseInt(String(h || '#2f5d86').replace('#', ''), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
  E.latar = async (opsi) => {
    const o = Object.assign({ kertas: 'A4', warna: '#2f5d86', gaya: 'foto-penuh', dpi: 150 }, opsi); const k = E.kertas(o.kertas);
    const W = Math.round(k.w / 2.54 * o.dpi), H = Math.round(k.h / 2.54 * o.dpi); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = o.warna; g.fillRect(0, 0, W, H);
    if (o.gambar) {
      const im = await E.muatGambar(o.gambar);
      if (o.gaya === 'pb') { const y0 = H * 0.36, h0 = H * 0.5; const s = Math.max(W / im.width, h0 / im.height); g.drawImage(im, (W - im.width * s) / 2, y0 + (h0 - im.height * s) / 2, im.width * s, im.height * s); g.fillStyle = o.warna; g.fillRect(0, 0, W, y0); g.fillRect(0, y0 + h0, W, H - y0 - h0); }
      else { const s = Math.max(W / im.width, H / im.height); g.drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, hexRgba(o.warna, 0.92)); gr.addColorStop(0.38, hexRgba(o.warna, 0.35)); gr.addColorStop(0.7, hexRgba(o.warna, 0.25)); gr.addColorStop(1, hexRgba(o.warna, 0.95)); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    } else {
      const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, hexRgba(o.warna, 1)); gr.addColorStop(1, hexRgba('#0b1f33', 1)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 2; for (let i = -H; i < W; i += 38) { g.beginPath(); g.moveTo(i, H); g.lineTo(i + H, 0); g.stroke(); }
    }
    if (o.aksen) { g.fillStyle = o.aksen; g.fillRect(0, H * 0.86, W * 0.28, Math.max(4, H * 0.004)); }
    return c.toDataURL('image/jpeg', 0.9);
  };

  // Poster/infografis: tata letak dari teks berjudul "## "
  E.poster = async (p, bank, teks, opsi) => {
    const o = Object.assign({ w: 2480, h: 3508, warna: '#1f3b57', aksen: '#f0b866' }, opsi); const c = document.createElement('canvas'); c.width = o.w; c.height = o.h; const g = c.getContext('2d');
    const s = o.w / 2480; const bag = {}; let kini = '_';
    String(teks || '').split('\n').forEach((b) => { const m = b.match(/^#{1,3}\s+(.+)$/); if (m) { kini = m[1].trim().toLowerCase(); bag[kini] = []; } else if (b.trim()) (bag[kini] = bag[kini] || []).push(b.trim()); });
    const ambil = (k) => (Object.entries(bag).find(([kk]) => kk.startsWith(k)) || [null, []])[1];
    g.fillStyle = '#f7f5f0'; g.fillRect(0, 0, o.w, o.h);
    g.fillStyle = o.warna; g.fillRect(0, 0, o.w, 640 * s);
    const bungkus = (txt, x0, y0, lebar, uk, warna, tebal, jarak) => { g.font = `${tebal ? '700 ' : ''}${uk * s}px Lato, Arial, sans-serif`; g.fillStyle = warna; const kata = String(txt).replace(/\*\*/g, '').split(/\s+/); let baris = '', y = y0; kata.forEach((w) => { const coba = baris ? baris + ' ' + w : w; if (g.measureText(coba).width > lebar && baris) { g.fillText(baris, x0, y); y += (jarak || uk * 1.35) * s; baris = w; } else baris = coba; }); if (baris) { g.fillText(baris, x0, y); y += (jarak || uk * 1.35) * s; } return y; };
    const judul = (ambil('judul')[0] || p.judul || '').replace(/^#\s*/, '');
    g.font = `700 ${86 * s}px Georgia, serif`; let y = bungkus(judul, 120 * s, 200 * s, o.w - 600 * s, 86, '#ffffff', true, 104);
    const tim2 = (bank.tim || []).filter((t) => (p.kartu.tim || []).includes(t.id)).map((t) => t.nama).join(', ');
    bungkus(tim2, 120 * s, Math.max(y + 10 * s, 470 * s), o.w - 600 * s, 36, o.aksen, false);
    const logos = E.logoProyek(p, bank).filter((l) => l.data); let lx = o.w - 140 * s;
    for (const l of logos.reverse()) { const im = await E.muatGambar(l.data); const hh = 170 * s, ww = hh * im.width / im.height; lx -= ww; g.drawImage(im, lx, 90 * s, ww, hh); lx -= 30 * s; }
    const kotak = (judulK, isi, x0, y0, lebar, warnaJ) => { g.fillStyle = warnaJ || o.warna; g.fillRect(x0, y0, lebar, 74 * s); g.font = `700 ${40 * s}px Lato, Arial`; g.fillStyle = '#fff'; g.fillText(judulK.toUpperCase(), x0 + 30 * s, y0 + 52 * s); let yy = y0 + 130 * s; isi.forEach((ln) => { const butir = /^[-*•]\s/.test(ln); yy = bungkus((butir ? '• ' : '') + ln.replace(/^[-*•]\s/, ''), x0 + 30 * s, yy, lebar - 60 * s, 34, '#222', false, 46) + 14 * s; }); return yy + 40 * s; };
    const kol = (o.w - 120 * s * 2 - 80 * s) / 2; let yk = 740 * s, yk2 = 740 * s;
    yk = kotak('Latar', ambil('latar'), 120 * s, yk, kol); yk = kotak('Metode', ambil('metode'), 120 * s, yk, kol);
    const kartu = (p.registri.nilai || []).slice(0, 3);
    if (kartu.length) { const kw = (kol - 40 * s * (kartu.length - 1)) / kartu.length; kartu.forEach((n, i) => { const kx = 120 * s + kol + 80 * s + i * (kw + 40 * s); g.fillStyle = i === kartu.length - 1 ? '#fbf0dc' : '#e6edf3'; g.fillRect(kx, yk2, kw, 260 * s); g.font = `700 ${72 * s}px Georgia, serif`; g.fillStyle = o.warna; g.fillText(MAS.registri.tampil(n.nilai, 'id'), kx + 24 * s, yk2 + 110 * s); bungkus(n.label, kx + 24 * s, yk2 + 170 * s, kw - 48 * s, 26, '#333', false, 32); }); yk2 += 300 * s; }
    yk2 = kotak('Temuan', ambil('temuan'), 120 * s + kol + 80 * s, yk2, kol); yk2 = kotak('Rekomendasi', ambil('rekomendasi'), 120 * s + kol + 80 * s, yk2, kol, '#8a5a12');
    g.fillStyle = o.warna; g.fillRect(0, o.h - 160 * s, o.w, 160 * s); bungkus((ambil('kontak')[0] || '') + '   ' + (p.kartu.pelaksana || ''), 120 * s, o.h - 70 * s, o.w - 240 * s, 32, '#fff', false);
    E.posterTerlaluPanjang = Math.max(yk, yk2) > o.h - 180 * s;
    return c.toDataURL('image/png');
  };
})(typeof window !== 'undefined' ? window : globalThis);
