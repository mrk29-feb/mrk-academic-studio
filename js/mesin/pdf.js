/* ==========================================================================
   MRK ACADEMIC STUDIO: PEMBACA PDF NASKAH (lokal, tanpa mengirim berkas)
   pdf.js mengambil potongan teks + koordinat; P.susun merapikannya menjadi
   paragraf: buang nomor baris, watermark, header/footer berulang; sambung kata
   terpotong; catat halaman dan nomor baris tiap paragraf. OCR (Tesseract.js)
   hanya dimuat bila tombolnya ditekan.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const P = MAS.pdf = {};
  const url = (x) => new URL('js/vendor/' + x, document.baseURI).href;
  const median = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
  const modus = (a, langkah) => { const n = {}; let k = null; a.forEach((x) => { const q = Math.round(x / langkah); n[q] = (n[q] || 0) + 1; if (k === null || n[q] > n[k]) k = q; }); return k === null ? 0 : k * langkah; };

  let lib = null; const EKS = root.MAS_ARTEFAK ? 'js' : 'mjs';
  P.muat = async () => {
    if (lib) return lib;
    lib = await import(url('pdfjs/pdf.min.' + EKS)); lib.GlobalWorkerOptions.workerSrc = url('pdfjs/pdf.worker.min.' + EKS); return lib;
  };
  P.buka = async (buf) => {
    const L = await P.muat();
    // salinan: pdf.js mengambil alih buffer. Eval dimatikan karena PDF datang dari pihak luar.
    try { return await L.getDocument({ data: new Uint8Array(buf.slice(0)), isEvalSupported: false, enableXfa: false, verbosity: 0 }).promise; } catch (e) {
      if (e && e.name === 'PasswordException') throw new Error('PDF ini dikunci kata sandi. Simpan ulang tanpa sandi lalu coba lagi.');
      throw new Error('PDF tidak bisa dibuka (berkas rusak atau bukan PDF).');
    }
  };
  // halaman: [{ w, h, item: [{ s, x, y, l (lebar), t (tinggi), f (font) }] }], y dari atas
  P.ambil = async (dok, progres) => {
    const out = [];
    for (let i = 1; i <= dok.numPages; i++) {
      const hal = await dok.getPage(i); const v = hal.getViewport({ scale: 1 }); const c = await hal.getTextContent(); const arah = { 0: [], 90: [], 270: [] };
      c.items.forEach((it) => {
        if (!it.str || !it.str.trim()) return;
        const a = v.transform; const b = it.transform; // gabungkan transform halaman (rotasi) dengan transform teks
        const m = [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], 0, 0, a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
        const o = { s: it.str, x: m[4], y: m[5], l: it.width, t: it.height || Math.hypot(b[2], b[3]) || 10, f: it.fontName }; const A = Math.abs(m[0]); const B = Math.abs(m[1]);
        if (B <= A * 0.1) arah[0].push(o);
        else if (A <= B * 0.1) { if (m[1] < 0) arah[90].push(Object.assign(o, { x: v.height - m[5], y: m[4] })); else arah[270].push(Object.assign(o, { x: m[5], y: v.width - m[4] })); }
        // selain itu teks miring = watermark, dibuang
      });
      // halaman yang isinya diputar 90 derajat (tabel landscape) dibaca menurut arah isinya; teks tegak lain dibuang
      const jml = (k) => arah[k].reduce((x, q) => x + q.s.length, 0); const pilih = [90, 270].find((k) => jml(k) > 200 && jml(k) > jml(0)) || 0;
      out.push(pilih ? { w: v.height, h: v.width, item: arah[pilih], putar: true } : { w: v.width, h: v.height, item: arah[0] }); hal.cleanup(); if (progres) progres(i, dok.numPages);
    }
    return out;
  };

  // ---- potongan teks → baris
  const keBaris = (item) => {
    const urut = item.slice().sort((a, b) => a.y - b.y || a.x - b.x); const brs = [];
    urut.forEach((it) => {
      let b = null; for (let i = brs.length - 1; i >= 0 && i >= brs.length - 4; i--) { if (Math.abs(brs[i].y - it.y) < Math.max(brs[i].t, it.t) * 0.5) { b = brs[i]; break; } }
      if (!b) { b = { y: it.y, t: it.t, item: [] }; brs.push(b); }
      if (it.t > b.t * 1.15) { b.y = it.y; b.t = it.t; } // superskrip mengikuti baris utamanya
      b.item.push(it);
    });
    return brs.sort((a, b) => a.y - b.y).map((b) => {
      b.item.sort((p, q) => p.x - q.x); let s = ''; let akhir = null; const sel = [[]]; const font = {};
      b.item.forEach((it) => {
        const jarak = akhir === null ? 0 : it.x - akhir;
        if (akhir !== null && jarak > Math.max(b.t * 1.5, 13)) sel.push([]);
        const spasi = akhir !== null && jarak > b.t * 0.14 && !/\s$/.test(s) && !/^\s/.test(it.s);
        s += (spasi ? ' ' : '') + it.s; const k = sel[sel.length - 1]; k.push((spasi && k.length ? ' ' : '') + it.s);
        akhir = it.x + it.l; font[it.f] = (font[it.f] || 0) + it.s.trim().length;
      });
      const ft = Object.keys(font).sort((p, q) => font[q] - font[p])[0];
      return { y: b.y, t: b.t, x: b.item[0].x, x2: akhir, teks: s.replace(/\s+/g, ' ').trim(), sel: sel.map((k) => k.join('').replace(/\s+/g, ' ').trim()).filter(Boolean), f: ft, murni: Object.keys(font).length === 1 };
    }).filter((b) => b.teks);
  };

  // ---- nomor baris di tepi (sejajar teks, atau kisi 1-60 tetap di kiri/kanan)
  const pisahNomor = (hal) => {
    const huruf = (it) => /\p{L}{2}/u.test(it.s) && it.s.trim().length > 12;
    const kiri = modus(hal.flatMap((h) => h.item.filter(huruf).map((i) => i.x)), 2); const kanan = Math.max(0, ...hal.map((h) => { const a = h.item.filter(huruf).map((i) => i.x + i.l).sort((p, q) => p - q); return a.length ? a[Math.floor(a.length * 0.9)] : 0; }));
    let total = 0; const buang = [];
    hal.forEach((h) => {
      const sisi = [h.item.filter((i) => /^\d{1,4}$/.test(i.s.trim()) && i.x + i.l < kiri - 3), h.item.filter((i) => /^\d{1,4}$/.test(i.s.trim()) && i.x > kanan + 3)];
      h.nomor = []; const set = new Set();
      sisi.forEach((a) => {
        // tabel yang melebar juga bisa punya angka di tepi: hanya deret naik teratur yang dianggap nomor baris
        a.sort((p, q) => p.y - q.y); const v = a.map((i) => Number(i.s)); const naik = v.filter((x, i) => i && x > v[i - 1] && x - v[i - 1] <= 5).length;
        if (a.length >= 4 && naik >= (a.length - 1) * 0.8) { a.forEach((i) => set.add(i)); if (!h.nomor.length) h.nomor = a.map((i) => ({ y: i.y, n: Number(i.s) })); }
        else if (a.length) buang.push({ h, a });
      });
      total += h.nomor.length; h.item = h.item.filter((i) => !set.has(i));
    });
    // halaman terakhir yang pendek (kurang dari 4 baris) ikut dibersihkan bila dokumennya memang bernomor
    if (total >= 20) buang.forEach(({ h, a }) => { if (a.length < 4) { if (!h.nomor.length) h.nomor = a.map((i) => ({ y: i.y, n: Number(i.s) })); h.item = h.item.filter((i) => !a.includes(i)); } });
    return total >= 10;
  };

  // ---- header, footer, dan cap sistem jurnal
  const RE_CAP = /^(for (peer )?review( only)?|for peer review|page \d+ of \d+|halaman \d+ dari \d+|url: ?https?:\/\/\S*(manuscriptcentral|editorialmanager|tandf)\S*.*|https?:\/\/mc\.manuscriptcentral\.com\/\S*|manuscript submitted to .{3,80}|powered by .*(editorial manager|scholarone).*|(accepted )?manuscript doi:.*)$/i;
  const buangTepi = (hal) => {
    const kunci = (s) => s.toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' '); const n = {}; const tepi = (h, b) => b.y < h.h * 0.115 || b.y > h.h * 0.9;
    hal.forEach((h) => new Set(h.baris.filter((b) => tepi(h, b)).map((b) => kunci(b.teks))).forEach((k) => { n[k] = (n[k] || 0) + 1; }));
    const min = Math.max(2, Math.ceil(hal.length * 0.25)); const cukup = (b) => n[kunci(b.teks)] >= (b.teks.length > 60 ? Math.max(3, min) : min);
    hal.forEach((h) => { h.baris = h.baris.filter((b) => !(RE_CAP.test(b.teks) || (tepi(h, b) && (cukup(b) || /^[-–]?\s*\d{1,4}\s*[-–]?$/.test(b.teks))))); });
  };

  const RE_JUDUL = /^((\d+(\.\d+)*\.?|[IVX]+\.)\s+)?(abstract|abstrak|key ?words?|kata kunci|introduction|pendahuluan|background|literature review|tinjauan pustaka|theor\w+ .{0,60}|method(s|ology)?|metode( penelitian)?|data( and .{0,40})?|materials and methods|results?( and discussion)?|hasil( dan pembahasan)?|discussion|pembahasan|conclusions?|kesimpulan|simpulan|references|daftar pustaka|bibliography|acknowledge?ments?|funding|disclosure statement|data availability statement|appendix.{0,30}|lampiran.{0,30}|tables?|figures?)$/i;

  // halaman (dari P.ambil atau OCR) → { teks, lokasi, tanpaTeks, nomorBaris, duaKolom }
  P.susun = (halaman) => {
    const hal = halaman.map((h) => ({ w: h.w, h: h.h, item: h.item.slice(), ocr: h.ocr, putar: h.putar }));
    const nomorBaris = pisahNomor(hal); hal.forEach((h) => { h.baris = keBaris(h.item); }); buangTepi(hal);
    const tanpaTeks = []; hal.forEach((h, i) => { if (h.baris.reduce((s, b) => s + b.teks.length, 0) < 40) tanpaTeks.push(i + 1); });
    const semua = hal.flatMap((h) => h.baris); const panjang = semua.filter((b) => b.teks.length > 45 && b.sel.length < 3);
    const kiri = modus(panjang.map((b) => b.x), 2); const isiF = {}; panjang.forEach((b) => { isiF[b.f] = (isiF[b.f] || 0) + b.teks.length; });
    const fIsi = Object.keys(isiF).sort((a, b) => isiF[b] - isiF[a])[0]; const tIsi = median(panjang.map((b) => b.t));
    const kn = panjang.map((b) => b.x2).sort((a, b) => a - b); const kanan = kn.length ? kn[Math.floor(kn.length * 0.9)] : 0; const lebar = Math.max(1, kanan - kiri);
    // dua kolom: banyak baris terbelah tepat di tengah halaman
    let belah = 0; hal.forEach((h) => h.baris.forEach((b) => { if (b.sel.length === 2 && b.sel[0].length > 25 && b.sel[1].length > 25) belah++; })); const duaKolom = semua.length > 20 && belah > semua.length * 0.35;
    // kosakata untuk memutuskan tanda hubung di akhir baris
    const kosa = new Map(); semua.forEach((b) => (b.teks.toLowerCase().match(/\p{L}+(?:-\p{L}+)*/gu) || []).forEach((k) => kosa.set(k, (kosa.get(k) || 0) + 1))); const potong = panjang.filter((b) => /\p{L}-$/u.test(b.teks)).length; const dipenggal = potong > panjang.length * 0.025;
    const sambung = (a, b) => {
      const m = a.match(/(\p{L}[\p{L}-]*)-$/u); const k = b.match(/^\p{L}+/u); if (/\/$/.test(a) || (/https?:\S*$/.test(a) && !/^\p{Lu}/u.test(b) && /[-/._=]$/.test(a))) return a + b;
      if (!m || !k) return a + ' ' + b;
      const rapat = (m[1] + k[0]).toLowerCase(); const hubung = (m[1] + '-' + k[0]).toLowerCase();
      if (!/^\p{Ll}/u.test(b) || (kosa.has(hubung) && !kosa.has(rapat))) return a + b;
      // dua kata utuh yang muncul juga di tempat lain (firm-level) = kata majemuk; selain itu penggalan suku kata
      const majemuk = !dipenggal && (kosa.get(m[1].toLowerCase()) || 0) > 1 && (kosa.get(k[0].toLowerCase()) || 0) > 1;
      return kosa.has(rapat) || !majemuk ? a.slice(0, -1) + b : a + b;
    };
    const par = []; let kini = null; let lalu = null;
    hal.forEach((h, i) => {
      const jr = []; h.baris.forEach((b, j) => { if (j) { const d = b.y - h.baris[j - 1].y; if (d < b.t * 4) jr.push(d); } }); const jarak = median(jr) || 14;
      h.baris.forEach((b, j) => {
        const no = h.nomor && h.nomor.length ? h.nomor.reduce((p, q) => (Math.abs(q.y - b.y) < Math.abs(p.y - b.y) ? q : p)) : null; const baris = no && Math.abs(no.y - b.y) < jarak * 0.8 ? no.n : null;
        const d = j ? b.y - h.baris[j - 1].y : null; const besar = b.t > tIsi * 1.12; const pendek = b.teks.length < 130 && b.x2 < kiri + lebar * 0.97;
        const tabel = !duaKolom && (b.sel.length >= 3 || (b.sel.length === 2 && ((lalu && lalu.tabel) || (h.baris[j + 1] && h.baris[j + 1].sel.length >= 3))));
        const sebelum = lalu ? lalu.b : null; const habis = sebelum && /[.?!:”"\])]\s*\d{0,3}$/.test(sebelum.teks); const buntu = sebelum && sebelum.x2 < kiri + lebar * 0.88;
        const judul = !tabel && pendek && !/[.,;–-]$/.test(b.teks) && (RE_JUDUL.test(b.teks) || (/^(\p{Lu}|\d)/u.test(b.teks) && /\p{L}{3}/u.test(b.teks) && (besar || (!h.ocr && b.murni && b.f !== fIsi && !(h.baris[j + 1] && h.baris[j + 1].f === b.f && h.baris[j + 1].y - b.y < jarak * 1.3 && b.teks.length > 40) && (!sebelum || habis || buntu || lalu.judul)))));
        const inden = b.x > kiri + 7 && sebelum && sebelum.x < b.x - 7 && (habis || buntu); const gantung = sebelum && !lalu.judul && b.x < kiri + 3 && sebelum.x <= kiri + 3 && kini && kini.gantung;
        const butir = /^([•▪◦–-]|\(?[a-z0-9]{1,3}[.)])\s+\p{L}/u.test(b.teks) && (habis || buntu);
        let baru = !kini || tabel || lalu.tabel || judul !== !!lalu.judul || (judul && !(besar && sebelum && Math.abs(sebelum.t - b.t) < 0.6 && d !== null && d < jarak * 1.6)) || butir || gantung;
        if (!baru) baru = d === null ? (habis && (buntu || b.x > kiri + 7)) : (d > jarak * 1.35 || inden || (habis && buntu));
        if (baru) { kini = { teks: tabel ? b.sel.join(' | ') : b.teks, h: i + 1, b: baris, judul, tabel, gantung: false }; par.push(kini); }
        else { if (i + 1 !== kini.akhir) (kini.pindah = kini.pindah || []).push([i + 1, kini.teks.length]); kini.teks = sambung(kini.teks, b.teks); if (sebelum && sebelum.x <= kiri + 3 && b.x > kiri + 9 && !habis) kini.gantung = true; } // daftar pustaka: inden menggantung
        kini.akhir = i + 1; lalu = { b, tabel, judul };
      });
    });
    let teks = ''; const awal = []; const tandai = (h, o) => { if (!awal.length || awal[awal.length - 1][0] < h) awal.push([h, o]); }; par.forEach((q, i) => { const pr = par[i - 1]; teks += (i ? '\n' : '') + (q.judul && i && !pr.judul ? '\n' : '') + (i && q.tabel !== pr.tabel && !q.judul ? '\n' : ''); tandai(q.h, teks.length); (q.pindah || []).forEach(([h, o]) => tandai(h, teks.length + o)); teks += q.teks; });
    return { teks, awal, lokasi: par.filter((q) => q.teks.length > 25).map((q) => [q.h, q.b, q.teks.slice(0, 50)]), tanpaTeks, nomorBaris, duaKolom, halaman: hal.length };
  };

  // sisipkan penanda lokasi hanya untuk prompt; teks yang disunting penulis tetap aman karena dicocokkan dari awal paragraf
  P.denganLokasi = (teks, lokasi) => {
    let pos = 0; let out = ''; let halAkhir = 0;
    (lokasi || []).forEach(([h, b, awal]) => { const i = teks.indexOf(awal, pos); if (i < 0 || (i && teks[i - 1] !== '\n')) return; if (b == null && h === halAkhir) return; out += teks.slice(pos, i) + (b != null ? `[p.${h} l.${b}] ` : `[p.${h}] `); pos = i; halAkhir = h; });
    return out + teks.slice(pos);
  };

  // ------------------------------------------------------------------
  // OCR: halaman digambar ke kanvas lalu dibaca Tesseract di browser
  // ------------------------------------------------------------------
  const muatTesseract = () => new Promise((ok, gagal) => { if (root.Tesseract) return ok(root.Tesseract); const s = document.createElement('script'); s.src = url('tesseract/tesseract.min.js'); s.onload = () => ok(root.Tesseract); s.onerror = () => gagal(new Error('Mesin OCR gagal dimuat. Periksa koneksi internet.')); document.head.appendChild(s); });
  // Halaman → gambar JPEG (untuk dibaca Claude pada versi tersambung)
  P.gambarHalaman = async (dok, n) => {
    const hal = await dok.getPage(n); const d = hal.getViewport({ scale: 1 }); const v = hal.getViewport({ scale: Math.min(2.2, 1900 / Math.max(d.width, d.height)) });
    const kv = document.createElement('canvas'); kv.width = Math.ceil(v.width); kv.height = Math.ceil(v.height); const g = kv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, kv.width, kv.height);
    await hal.render({ canvasContext: g, viewport: v }).promise; const b = await new Promise((ok) => kv.toBlob(ok, 'image/jpeg', 0.85)); kv.width = kv.height = 0; hal.cleanup(); return { blob: b, w: d.width, h: d.height };
  };
  // Teks hasil baca → potongan berkoordinat semu, supaya P.susun memprosesnya seperti halaman lain
  P.halamanDariTeks = (teks, w, h) => ({ w, h, ocr: true, item: String(teks || '').split('\n').map((s) => s.trim()).filter(Boolean).map((s, i) => ({ s, x: 60, y: 70 + i * 24, l: w - 120, t: 10, f: 'ocr' })) });
  // o: { bahasa: ['eng'], nomor: [halaman], progres(ke, dari, hal), batal() }
  P.ocr = async (dok, halaman, o) => {
    const T = await muatTesseract(); if (o.batal()) return null;
    const w = await T.createWorker(o.bahasa, 1, { workerPath: url('tesseract/worker.min.js'), corePath: url('tesseract').replace(/\/$/, ''), langPath: url('tesseract/lang').replace(/\/$/, ''), workerBlobURL: false, gzip: true, errorHandler: () => {} });
    const yakin = [];
    try {
      for (let k = 0; k < o.nomor.length; k++) {
        if (o.batal()) return null; const n = o.nomor[k]; o.progres(k, o.nomor.length, n);
        const hal = await dok.getPage(n); const dasar = hal.getViewport({ scale: 1 }); const skala = Math.min(200 / 72, 2600 / Math.max(dasar.width, dasar.height)); const v = hal.getViewport({ scale: skala });
        const kv = document.createElement('canvas'); kv.width = Math.ceil(v.width); kv.height = Math.ceil(v.height); const g = kv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, kv.width, kv.height);
        await hal.render({ canvasContext: g, viewport: v }).promise; if (o.batal()) return null;
        const { data } = await w.recognize(kv); const item = [];
        (data.lines || []).forEach((b) => { const kata = b.words.filter((x) => x.text.trim() && x.confidence > 15); if (!kata.length) return; const t = Math.min(b.bbox.y1 - b.bbox.y0, median(kata.map((x) => x.bbox.y1 - x.bbox.y0)) * 1.25) / skala; kata.forEach((x) => item.push({ s: x.text, x: x.bbox.x0 / skala, y: b.bbox.y1 / skala, l: (x.bbox.x1 - x.bbox.x0) / skala, t, f: 'ocr' })); });
        halaman[n - 1] = { w: dasar.width, h: dasar.height, item, ocr: true }; if (item.length) yakin.push(data.confidence); kv.width = kv.height = 0; hal.cleanup();
      }
    } finally { await w.terminate(); }
    return { yakin: yakin.length ? Math.round(yakin.reduce((a, b) => a + b, 0) / yakin.length) : 0 };
  };
})(typeof window !== 'undefined' ? window : globalThis);
