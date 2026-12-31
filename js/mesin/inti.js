/* ==========================================================================
   MRK ACADEMIC STUDIO: MESIN INTI (tanpa AI)
   Utilitas teks, pembaca DOCX (regex, jalan di browser & node), lint aturan,
   penanda jawaban AI, sambungan jawaban terpotong.
   Prinsip: semua pemeriksaan menghasilkan TEMUAN, tidak pernah memblokir.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS = root.MAS || {};
  const U = MAS.U = {};

  U.id = (p) => (p || 'x') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  U.esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  U.salin = (o) => JSON.parse(JSON.stringify(o));
  U.kata = (t) => (String(t || '').match(/[\p{L}\p{N}][\p{L}\p{N}'’.,%/-]*/gu) || []).length;
  U.tanggal = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }; // tanggal setempat, bukan UTC
  U.namaBerkas = (s) => String(s || 'dokumen').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 90) || 'dokumen';
  U.normal = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  U.rupiah = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
  U.angkaID = (n, d) => (n == null || isNaN(n)) ? '' : Number(n).toLocaleString('id-ID', { minimumFractionDigits: d == null ? 0 : d, maximumFractionDigits: d == null ? 4 : d });

  // Pecah teks menjadi kalimat (cukup baik untuk akademik; abaikan singkatan umum)
  const SINGKAT = /(?:et al|e\.g|i\.e|vs|cf|Fig|Tab|No|Vol|pp|dkk|dll|dsb|Dr|Prof|S\.E|M\.M|M\.Si|S\.Si|Ph\.D|Jl|hlm)\.$/i;
  U.kalimat = (teks) => {
    const out = []; const para = String(teks || '').split(/\n+/);
    for (const p of para) {
      let buf = '';
      const bag = p.split(/(?<=[.!?])\s+(?=[\p{Lu}\d"“(\[])/u);
      for (const b of bag) {
        buf = buf ? buf + ' ' + b : b;
        if (SINGKAT.test(buf.trim())) continue;
        if (buf.trim()) out.push(buf.trim()); buf = '';
      }
      if (buf.trim()) out.push(buf.trim());
    }
    return out;
  };

  // ------------------------------------------------------------------
  // Penanda jawaban AI & sambungan
  // ------------------------------------------------------------------
  U.MULAI = '===MULAI===';
  U.SELESAI = '===SELESAI===';
  // Bersihkan jawaban: ambil isi di antara penanda bila ada; toleran bila tidak ada
  U.bacaJawaban = (mentah) => {
    let t = String(mentah || '').replace(/\r\n/g, '\n');
    const adaMulai = t.includes(U.MULAI), adaSelesai = t.includes(U.SELESAI);
    if (adaMulai) t = t.slice(t.indexOf(U.MULAI) + U.MULAI.length);
    if (adaSelesai) t = t.slice(0, t.indexOf(U.SELESAI));
    t = t.replace(/^```[a-z]*\n?|```$/gim, '').trim();
    return { teks: t, terpotong: !adaSelesai && t.length > 0, adaPenanda: adaMulai || adaSelesai };
  };
  // Sambung jawaban lanjutan: buang tumpang-tindih di batas
  U.sambung = (lama, baru) => {
    const a = String(lama || '').trimEnd(); let b = String(baru || '').trimStart();
    const ekor = a.slice(-200);
    for (let n = Math.min(200, b.length); n >= 20; n--) { if (ekor.endsWith(b.slice(0, n))) { b = b.slice(n); break; } }
    const perluSpasi = a && !/\n$/.test(a) && !/^[\s.,;:)]/.test(b);
    return a + (perluSpasi ? (/[.!?]$/.test(a) ? '\n\n' : ' ') : '') + b;
  };
  U.ekorKalimat = (t) => { const k = U.kalimat(t); return k.slice(-2).join(' ').slice(-400); };

  // ------------------------------------------------------------------
  // PEMBACA DOCX (regex; tidak butuh DOMParser) → paragraf + tabel + gaya + perubahan terlacak
  // ------------------------------------------------------------------
  const ent = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const teksRun = (xml) => {
    let out = '';
    const re = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:br\b[^>]*\/>|<w:tab\/>|<w:cr\/>/g; let m;
    while ((m = re.exec(xml))) { if (m[1] !== undefined) out += ent(m[1]); else if (m[0].startsWith('<w:tab')) out += '\t'; else out += '\n'; }
    return out;
  };
  const tanpaDel = (xml) => xml.replace(/<w:del\b[\s\S]*?<\/w:del>/g, '');
  U.bacaDocxXml = (xml, gayaMap) => {
    const blok = []; gayaMap = gayaMap || {};
    const body = xml.slice(xml.indexOf('<w:body'));
    const re = /<w:tbl>[\s\S]*?<\/w:tbl>|<w:p\b[\s\S]*?<\/w:p>|<w:p\b[^>]*\/>/g; let m;
    while ((m = re.exec(body))) {
      const x = m[0];
      if (x.startsWith('<w:tbl')) {
        const baris = [];
        (x.match(/<w:tr\b[\s\S]*?<\/w:tr>/g) || []).forEach((tr) => {
          baris.push((tr.match(/<w:tc>[\s\S]*?<\/w:tc>|<w:tc\b[^>]*>[\s\S]*?<\/w:tc>/g) || []).map((tc) =>
            (tc.match(/<w:p\b[\s\S]*?<\/w:p>/g) || []).map((p) => teksRun(tanpaDel(p))).join('\n').trim()));
        });
        blok.push({ t: 'tabel', baris });
      } else {
        const gs = (x.match(/<w:pStyle w:val="([^"]+)"/) || [])[1] || '';
        const gaya = gayaMap[gs] || gs;
        const teks = teksRun(tanpaDel(x));
        const lvl = (x.match(/<w:outlineLvl w:val="(\d)"/) || [])[1];
        const daftar = /<w:numPr>/.test(x);
        blok.push({ t: 'p', gaya, teks, lvl: lvl != null ? Number(lvl) : null, daftar });
      }
    }
    return blok;
  };
  U.gayaDariXml = (stylesXml) => {
    const map = {}; if (!stylesXml) return map;
    (stylesXml.match(/<w:style\b[\s\S]*?<\/w:style>/g) || []).forEach((s) => {
      const id = (s.match(/w:styleId="([^"]+)"/) || [])[1]; const nm = (s.match(/<w:name w:val="([^"]+)"/) || [])[1];
      if (id) map[id] = nm || id;
    });
    return map;
  };
  // Pasangan hapus→sisip dari perubahan terlacak (belajar aturan dari editor)
  U.perubahanTerlacak = (xml) => {
    const out = [];
    const re = /<w:del\b[^>]*>([\s\S]*?)<\/w:del>\s*(?:<w:ins\b[^>]*>([\s\S]*?)<\/w:ins>)?/g; let m;
    while ((m = re.exec(xml))) {
      const del = (m[1].match(/<w:delText[^>]*>([\s\S]*?)<\/w:delText>/g) || []).map((x) => ent(x.replace(/<[^>]+>/g, ''))).join('');
      const ins = m[2] ? teksRun(m[2]) : '';
      if (del.trim() || ins.trim()) out.push({ dari: del, ke: ins });
    }
    const re2 = /<w:ins\b[^>]*>([\s\S]*?)<\/w:ins>/g;
    let jumlahIns = 0; while (re2.exec(xml)) jumlahIns++;
    return { pasangan: out, jumlahSisip: jumlahIns };
  };
  // Baca berkas DOCX (ArrayBuffer) memakai JSZip global
  U.bacaDocx = async (buf) => {
    const Z = root.JSZip; const zip = await Z.loadAsync(buf);
    const xml = await zip.file('word/document.xml').async('string');
    const sx = zip.file('word/styles.xml') ? await zip.file('word/styles.xml').async('string') : '';
    const gaya = U.gayaDariXml(sx);
    return { blok: U.bacaDocxXml(xml, gaya), xml, terlacak: U.perubahanTerlacak(xml) };
  };
  U.blokKeTeksDaftar = (blok) => blok.map((b) => (b.t === 'tabel' ? b.baris.map((r) => r.join('\t')).join('\n') : (b.daftar && b.teks.trim() && !/^\d+[.)]\s/.test(b.teks.trim()) ? '• ' : '') + b.teks)).join('\n');
  U.blokKeTeks = (blok) => blok.map((b) => (b.t === 'tabel' ? b.baris.map((r) => r.join('\t')).join('\n') : b.teks)).join('\n');
  // Heading dari blok (untuk ekstrak struktur templat)
  U.headingDariBlok = (blok) => blok.filter((b) => b.t === 'p' && b.teks.trim() && (
    /heading|judul|title/i.test(b.gaya) || b.lvl != null)).map((b) => {
    const g = b.gaya.match(/(\d)/); return { level: b.lvl != null ? b.lvl + 1 : (g ? Number(g[1]) : 1), teks: b.teks.trim().replace(/\s+/g, ' ') };
  });

  // ------------------------------------------------------------------
  // LINT: menghasilkan temuan {tingkat, kode, pesan, cuplikan, saran}
  // konteks: {bahasa, jenis ('jurnal'|'laporan'|...), bagian ('metode'|'hasil'|...), tahap, aturan(override)}
  // ------------------------------------------------------------------
  const T = (tingkat, kode, pesan, cuplikan, saran) => ({ tingkat, kode, pesan, cuplikan: cuplikan ? String(cuplikan).slice(0, 220) : '', saran: saran || '' });
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  MAS.lint = (teks, konteks, aturanUser) => {
    const D = root.MAS_DATA; const A = Object.assign({}, D.ATURAN, aturanUser || {}); const k = konteks || {};
    const out = []; const t = String(teks || '').replace(/\[(TABEL|TABLE|GAMBAR|FIGURE|PERLU DATA)[^\]]*\]/gi, ' ');
    if (!t.trim()) return out;
    // 1) tanda pisah panjang
    const emd = t.match(/[^\n]{0,40}—[^\n]{0,40}/g) || [];
    emd.forEach((c) => out.push(T('merah', 'emdash', 'Tanda pisah panjang (—) dilarang.', c, 'Ganti dengan koma, titik dua, atau pecah kalimat.')));
    // 2) en dash: boleh untuk rentang angka; di antara kata → kuning
    (t.match(/[^\n]{0,30}\p{L}\s?–\s?\p{L}[^\n]{0,30}/gu) || []).forEach((c) => out.push(T('kuning', 'endash', 'En dash (–) di antara kata. Hanya boleh bila kontekstual (rentang).', c, 'Pakai tanda hubung biasa atau "sampai dengan".')));
    // 3) kalimat panjang
    U.kalimat(t).forEach((s) => { const n = U.kata(s); if (n > A.maksKataKalimat) out.push(T('kuning', 'panjang', `Kalimat ${n} kata (batas ${A.maksKataKalimat}).`, s, 'Pecah menjadi dua kalimat.')); });
    // 4) pembuka terlarang (di awal kalimat)
    const kal = U.kalimat(t);
    (A.pembukaTerlarang || []).forEach((p) => {
      const re = new RegExp('^' + reEsc(p), 'i');
      kal.forEach((s) => { if (re.test(s)) out.push(T('kuning', 'pembuka', `Frasa pembuka terlarang: "${p}".`, s, 'Mulai langsung dengan klaim atau temuan.')); });
    });
    // 5) istilah moderasi di Metode/Hasil (artikel jurnal)
    if (/jurnal/.test(k.jenis || '') && /metode|hasil|robust/.test(k.bagian || '')) {
      (A.istilahMetodeHasil || []).forEach((w) => {
        const re = new RegExp('[^.\\n]{0,40}\\b' + reEsc(w) + '\\b[^.\\n]{0,40}', 'gi');
        (t.match(re) || []).forEach((c) => out.push(T('merah', 'moderasi', `Istilah "${w}" dilarang di Metode/Hasil.`, c, 'Gunakan "interaction term".')));
      });
    }
    // 6) nada terhadap instansi (laporan/policy brief/ringkasan)
    if (/laporan|policybrief|ringkasan|pkm|riset/.test(k.jenis || '')) {
      (A.nadaInstansi || []).forEach((w) => {
        const re = new RegExp('[^.\\n]{0,40}' + reEsc(w) + '[^.\\n]{0,40}', 'gi');
        (t.match(re) || []).forEach((c) => out.push(T('kuning', 'nada', `Kata "${w}" bisa terbaca menyudutkan instansi.`, c, 'Lunakkan pilihan kata.')));
      });
    }
    // 7) kalimat rencana tertinggal di laporan akhir
    if (k.tahap && k.tahap !== 'proposal') {
      kal.forEach((s) => { (A.kataRencana || []).forEach((w) => { if (s.toLowerCase().includes(w)) out.push(T('kuning', 'rencana', `Kalimat rencana ("${w}") di ${k.tahap === 'akhir' ? 'laporan akhir' : 'tahap ' + k.tahap}.`, s, 'Ubah menjadi kalimat realisasi.')); }); });
    }
    // 8) desimal titik pada dokumen berbahasa Indonesia
    if (k.bahasa === 'id') {
      const re = /(^|[\s(=])(-?\d+\.\d{2,})(?=[\s),;%]|$)/gm; let m; const sudah = new Set();
      while ((m = re.exec(t))) { if (sudah.has(m[2])) continue; sudah.add(m[2]); out.push(T('kuning', 'desimal', `Desimal memakai titik (${m[2]}) pada dokumen berbahasa Indonesia.`, m[2], 'Gunakan koma desimal: ' + m[2].replace('.', ','))); }
    }
    // 9) akronim belum dijabarkan saat pertama muncul
    if (k.cekAkronim !== false) {
      const umum = new Set((A.akronimUmum || []).concat(['COVID-19', 'COVID', 'PRISMA', 'SPAR-4-SLR', 'SPAR', 'SLR', 'SWiM', 'PECOS', 'TCCM', 'DOI', 'GDP', 'US', 'UK', 'EU', 'AI', 'ESG', 'ROA', 'ROE', 'SME', 'IT', 'ICT', 'CEO', 'OLS', 'GMM'])); const dilihat = new Set();
      const re = /\b([A-Z][A-Z0-9]{1,7}(?:-[A-Z0-9]{2,8})*s?)\b/g; let m;
      while ((m = re.exec(t))) {
        if (/^(?:T|GBR|RQ|H|P)-?\d*$/.test(m[1]) || /\[[^\]\n]*$/.test(t.slice(Math.max(0, m.index - 200), m.index))) continue; // penanda tabel, gambar, dan catatan kerja bukan akronim
        const a = m[1]; if (umum.has(a) || umum.has(a.replace(/s$/, '')) || dilihat.has(a) || /^\d/.test(a)) continue;
        dilihat.add(a);
        const sekitar = t.slice(Math.max(0, m.index - 120), m.index + a.length + 3);
        if (!sekitar.includes('(' + a + ')') && !new RegExp('^\\s*\\(').test(t.slice(m.index + a.length, m.index + a.length + 3))) {
          out.push(T('abu', 'akronim', `Akronim "${a}" mungkin belum dijabarkan saat pertama muncul.`, sekitar.slice(-90), 'Tulis kepanjangan lalu (' + a + ').'));
        }
      }
    }
    // 10) spasi ganda & spasi sebelum tanda baca
    if (/ {2,}/.test(String(teks))) out.push(T('abu', 'spasi', 'Ada spasi ganda.', '', 'Bisa dirapikan otomatis.'));
    if (/\s[,.;:](?!\d)/.test(String(teks))) out.push(T('abu', 'spasibaca', 'Ada spasi sebelum tanda baca.', (String(teks).match(/.{0,25}\s[,.;:](?!\d).{0,10}/) || [''])[0], 'Bisa dirapikan otomatis.'));
    return out;
  };

  // Perbaikan otomatis yang aman (dipakai SCRIBO & tempel jawaban)
  U.perbaiki = (teks, opsi) => {
    const o = Object.assign({ emdash: true, spasi: true }, opsi || {}); let t = String(teks || ''); let n = 0;
    if (o.emdash) t = t.replace(/\s*—\s*/g, () => { n++; return ', '; });
    if (o.spasi) { t = t.replace(/[ \t]{2,}/g, () => { n++; return ' '; }).replace(/\s+([,.;:])(?!\d)/g, (m, a) => { n++; return a; }); }
    if (o.aturan) o.aturan.forEach((r) => { if (r.dari) { const re = new RegExp(reEsc(r.dari), 'g'); t = t.replace(re, () => { n++; return r.ke; }); } });
    return { teks: t, jumlah: n };
  };

  // Ringkas temuan per tingkat
  U.hitungTemuan = (arr) => { const h = { merah: 0, kuning: 0, abu: 0 }; (arr || []).forEach((x) => { if (!x.dilewati) h[x.tingkat] = (h[x.tingkat] || 0) + 1; }); return h; };

  // Markdown ringan → blok dokumen (dipakai ekspor & pratinjau)
  U.mdKeBlok = (teks) => {
    const blok = []; const baris = String(teks || '').replace(/\r/g, '').split('\n'); let para = [];
    const tutup = () => { if (para.length) { blok.push({ t: 'p', teks: para.join(' ').trim() }); para = []; } };
    for (const b0 of baris) {
      const b = b0.trimEnd();
      if (!b.trim()) { tutup(); continue; }
      let m;
      if ((m = b.match(/^(#{1,4})\s+(.*)$/))) { tutup(); blok.push({ t: 'h' + Math.min(4, m[1].length), teks: m[2].trim() }); continue; }
      if ((m = b.match(/^\s*\[(TABEL|TABLE)\s+([^\]]+)\]\s*$/i))) { tutup(); blok.push({ t: 'tabelref', id: m[2].trim() }); continue; }
      if ((m = b.match(/^\s*\[(GAMBAR|FIGURE)\s+([^\]]+)\]\s*$/i))) { tutup(); blok.push({ t: 'gambarref', id: m[2].trim() }); continue; }
      if ((m = b.match(/^\s*[-*•]\s+(.*)$/))) { tutup(); blok.push({ t: 'butir', teks: m[1] }); continue; }
      if ((m = b.match(/^\s*(\d+)[.)]\s+(.*)$/))) { tutup(); blok.push({ t: 'nomor', n: Number(m[1]), teks: m[2] }); continue; }
      para.push(b.trim());
    }
    tutup();
    return blok;
  };
  // Inline **tebal** dan *miring* → potongan
  U.inline = (teks) => {
    const out = []; const re = /\*\*([^*]+)\*\*|\*([^*]+)\*|_([^_]+)_/g; let i = 0, m; const t = String(teks || '');
    while ((m = re.exec(t))) { if (m.index > i) out.push({ teks: t.slice(i, m.index) }); if (m[1]) out.push({ teks: m[1], b: true }); else out.push({ teks: m[2] || m[3], i: true }); i = re.lastIndex; }
    if (i < t.length) out.push({ teks: t.slice(i) });
    return out;
  };

  // Parser tabel tempelan (tab / ; / 2+ spasi / |)
  U.parseTabel = (teks) => {
    const baris = String(teks || '').replace(/\r/g, '').split('\n').map((x) => x.replace(/\s+$/, '')).filter((x) => x.trim() && !/^\s*\|?\s*:?-{3,}/.test(x));
    if (!baris.length) return [];
    let pem;
    if (baris.some((b) => b.includes('\t'))) pem = /\t/;
    else if (baris.every((b) => (b.match(/\|/g) || []).length >= 2)) pem = /\|/;
    else if (baris.filter((b) => b.includes(';')).length > baris.length / 2) pem = /;/;
    else pem = /\s{2,}/;
    return baris.map((b) => { let c = b.split(pem).map((x) => x.trim()); if (pem.source === '\\|') c = c.filter((x, i, a) => !(x === '' && (i === 0 || i === a.length - 1))); return c; });
  };
  // Kata naskah: tanpa baris penanda ([TABEL T1], [GAMBAR GBR-1], ===MULAI===) dan tanpa baris tabel (| a | b | atau dipisah tab)
  U.kataNaskah = (t) => U.kata(String(t || '').split('\n').filter((b) => !/^\s*\[[^\]]*\]\s*$/.test(b) && !/^\s*={3}[A-Z]+={3}\s*$/.test(b) && (b.match(/\|/g) || []).length < 2 && !b.includes('\t')).join('\n'));
  // Bersihkan tempelan tabel (jawaban Claude utuh, tabel Excel/SPSS, atau markdown) → {baris, judul, id}
  // Membuang ===MULAI===/===SELESAI===, pagar kode, [TABEL BARU: ...], [TABEL Tn], [ISI TABEL Tn], [/TABEL], [/ISI TABEL], baris pemisah |---|, dan kalimat di luar tabel.
  U.bersihTabel = (mentah) => {
    let judul = '', id = '';
    const RE_BARU = /^\s*\[(?:TABEL|TABLE)\s+(?:BARU|NEW)\s*[:\-–]\s*([^\]]+)\]\s*$/i;
    const RE_ID = /^\s*\[(?:ISI\s+TABEL|TABLE\s+(?:CONTENT|DATA)|TABEL|TABLE)\s+([^\]:|]+)\]\s*$/i;
    const sisa = [];
    String(mentah || '').replace(/\r/g, '').split('\n').forEach((b) => {
      const x = b.replace(/\s+$/, '');
      if (!x.trim()) return;
      if (/^\s*={3}\s*(MULAI|SELESAI)\s*={3}\s*$/i.test(x) || /^\s*```/.test(x)) return;
      const mb = x.match(RE_BARU); if (mb) { if (!judul) judul = mb[1].split('|')[0].trim().replace(/^(Tabel|Table)\s*[\d.]*\s*[:.]?\s*/i, ''); return; }
      if (/^\s*\[\/(?:ISI\s+TABEL|TABLE\s+(?:CONTENT|DATA)|TABEL|TABLE)[^\]]*\]\s*$/i.test(x)) return;
      const mi = x.match(RE_ID); if (mi) { if (!id) id = mi[1].trim(); return; }
      sisa.push(x);
    });
    const adaTab = sisa.some((b) => b.includes('\t')); const adaPipa = sisa.some((b) => (b.match(/\|/g) || []).length >= 2);
    let data = sisa;
    if (adaTab || adaPipa) {
      const prosa = sisa.filter((b) => adaTab ? !b.includes('\t') : (b.match(/\|/g) || []).length < 2);
      data = sisa.filter((b) => !prosa.includes(b));
      if (!judul) { const cap = prosa.map((b) => b.trim().replace(/^\*+|\*+$/g, '')).find((b) => /^(Tabel|Table)\s*[\d.]*\s*[:.]/i.test(b)); if (cap) judul = cap.replace(/^(Tabel|Table)\s*[\d.]*\s*[:.]\s*/i, '').trim(); }
    }
    const baris = U.parseTabel(data.join('\n')).map((r) => r.map((c) => c.replace(/\*\*([^*]*)\*\*/g, '$1').replace(/<br\s*\/?>/gi, ' ').trim()));
    return { baris, judul, id };
  };
  // Parser TSV jawaban AI (kolom bernama)
  U.parseTSV = (teks, kolom) => {
    const rows = U.parseTabel(teks); if (!rows.length) return [];
    const kepala = rows[0].map((x) => U.normal(x));
    const pakaiKepala = kolom.some((k) => kepala.includes(U.normal(k)));
    const data = pakaiKepala ? rows.slice(1) : rows;
    return data.map((r) => { const o = {}; kolom.forEach((k, i) => { const j = pakaiKepala ? kepala.indexOf(U.normal(k)) : i; o[k] = j >= 0 ? (r[j] || '') : ''; }); return o; });
  };
  // Angka dari teks Indonesia/Inggris: "1.234.567,89" / "1,234,567.89" / "0,8984" / "-0.0280***"
  U.angka = (s, mode) => {
    if (typeof s === 'number') return s;
    let x = String(s == null ? '' : s).replace(/[*†‡\s]|Rp|IDR|US\$|\$|%/gi, '').replace(/[−–]/g, '-');
    if (!x || !/\d/.test(x)) return NaN;
    const ribuanTitik = mode === 'uang' ? /^-?\d{1,3}(\.\d{3})+(,\d+)?$/ : /^-?[1-9]\d{0,2}(\.\d{3}){2,}(,\d+)?$|^-?[1-9]\d{0,2}(\.\d{3})+,\d+$/;
    if (ribuanTitik.test(x)) x = x.replace(/\./g, '').replace(',', '.');
    else if ((mode === 'uang' ? /^-?\d{1,3}(,\d{3})+(\.\d+)?$/ : /^-?[1-9]\d{0,2}(,\d{3}){2,}(\.\d+)?$|^-?[1-9]\d{0,2}(,\d{3})+\.\d+$/).test(x)) x = x.replace(/,/g, '');
    else if (/^-?\d+,\d+$/.test(x)) x = x.replace(',', '.');
    x = x.replace(/[()]/g, '');
    const v = parseFloat(x); return isNaN(v) ? NaN : v;
  };

  root.MAS = MAS;
})(typeof window !== 'undefined' ? window : globalThis);
