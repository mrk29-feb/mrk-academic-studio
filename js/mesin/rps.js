/* ==========================================================================
   MRK ACADEMIC STUDIO: RPS (Rencana Pembelajaran Semester) untuk proyek buku
   RPS disimpan terpisah dari kartu proyek (p.rps), dipecah per minggu/pertemuan
   atau per CPMK. Tiap subbab mencentang bagian RPS yang menjadi dasarnya
   (u.rpsMinggu), dan prompt subbab hanya membawa bagian itu.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const U = MAS.U;
  const R = MAS.rps = {};

  R.kosong = () => ({ teks: '', unit: [], asal: [] });
  R.siapkan = (p) => { if (!p.rps || typeof p.rps !== 'object') p.rps = R.kosong(); if (!Array.isArray(p.rps.unit)) p.rps.unit = []; if (!Array.isArray(p.rps.asal)) p.rps.asal = []; if (p.rps.teks == null) p.rps.teks = ''; return p.rps; };
  R.ada = (p) => !!(p && p.rps && (p.rps.unit || []).length);
  R.kode = (id) => String(id || '').toUpperCase();

  // ------------------------------------------------------------------
  // PEMECAH: per minggu/pertemuan; cadangan per CPMK; baris "### Label" memaksa pecahan
  // ------------------------------------------------------------------
  const RE_PAKSA = /^\s*###\s+(.+?)\s*$/;
  const RE_MINGGU = /^\s*(?:minggu|pertemuan|week|meeting|sesi|session)\s*(?:ke)?\s*[-–:.]?\s*(\d{1,2})(?:\s*(?:[-–]|s\.?\s*d\.?|sampai|dan|&|,)\s*(\d{1,2}))?/i;
  const RE_ANGKA = /^\s*(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?\s*(?:\t|$)/;
  const RE_CPMK = /^\s*(sub[-\s]?cpmk|cpmk)\s*[-–.]?\s*(\d{1,2})(?:\.(\d{1,2}))?\b/i;
  const RE_AKHIR = /^\s*(?:\d+[.)]\s*)?(daftar pustaka|daftar referensi|referensi utama|pustaka utama|pustaka pendukung|rubrik penilaian|rencana penilaian|rencana asesmen)\s*:?\s*$/i;

  const idPaksa = (label, dipakai) => {
    const m = label.match(RE_MINGGU); let id = m ? 'm' + Number(m[1]) + (m[2] ? '-' + Number(m[2]) : '') : '';
    if (!id) { const c = label.match(RE_CPMK); if (c) id = 'c' + Number(c[2]) + (c[3] ? '.' + Number(c[3]) : ''); }
    if (!id && /^(bagian\s+)?umum|identitas/i.test(label)) id = 'u';
    if (!id || dipakai.has(id)) { let k = 1; while (dipakai.has('x' + k)) k++; id = 'x' + k; }
    return id;
  };

  R.pecah = (teks) => {
    const baris = String(teks || '').replace(/\r\n?/g, '\n').split('\n');
    if (!String(teks || '').trim()) return [];
    const mulai = []; // {i, id, label}
    const dipakai = new Set();
    const adaPaksa = baris.some((b) => RE_PAKSA.test(b));
    if (adaPaksa) {
      baris.forEach((b, i) => { const m = b.match(RE_PAKSA); if (m) { const id = idPaksa(m[1], dipakai); dipakai.add(id); mulai.push({ i, id, label: m[1].trim(), lewatiBaris: true }); } });
    } else {
      let akhir = 0;
      baris.forEach((b, i) => {
        let m = b.match(RE_MINGGU); let n, n2;
        if (m) { n = Number(m[1]); n2 = m[2] ? Number(m[2]) : 0; if (n <= akhir || n > 30) return; }
        else { m = b.match(RE_ANGKA); if (!m) return; n = Number(m[1]); n2 = m[2] ? Number(m[2]) : 0; if (n !== akhir + 1 || n > 30) return; }
        if (n2 && n2 <= n) n2 = 0;
        const id = 'm' + n + (n2 ? '-' + n2 : ''); dipakai.add(id);
        mulai.push({ i, id, label: 'Minggu ' + n + (n2 ? '-' + n2 : '') }); akhir = n2 || n;
      });
      if (!mulai.length) {
        let akhirC = '';
        baris.forEach((b, i) => { const c = b.match(RE_CPMK); if (!c) return; const id = 'c' + Number(c[2]) + (c[3] ? '.' + Number(c[3]) : ''); if (dipakai.has(id) || id === akhirC) return; dipakai.add(id); akhirC = id; mulai.push({ i, id, label: (/sub/i.test(c[1]) ? 'Sub-CPMK ' : 'CPMK ') + Number(c[2]) + (c[3] ? '.' + Number(c[3]) : '') }); });
      }
      // bagian akhir (pustaka, penilaian) setelah minggu terakhir
      if (mulai.length) { const last = mulai[mulai.length - 1].i; for (let i = last + 1; i < baris.length; i++) { if (RE_AKHIR.test(baris[i]) && U.kata(baris[i]) <= 6) { mulai.push({ i, id: 'a', label: 'Bagian akhir (pustaka, penilaian)' }); break; } } }
    }
    const out = [];
    const awal = mulai.length ? mulai[0].i : baris.length;
    const umum = baris.slice(0, awal).join('\n').trim();
    if (umum) out.push({ id: dipakai.has('u') ? 'u0' : 'u', label: 'Bagian umum (identitas, CPL, CPMK)', isi: umum });
    mulai.forEach((m, k) => {
      const ujung = k + 1 < mulai.length ? mulai[k + 1].i : baris.length;
      const isi = baris.slice(m.lewatiBaris ? m.i + 1 : m.i, ujung).join('\n').trim();
      out.push({ id: m.id, label: m.label, isi });
    });
    return out;
  };

  // Pecah ulang: ID tetap (berdasarkan nomor minggu), centang subbab tetap berlaku
  R.pecahUlang = (p) => { const r = R.siapkan(p); r.unit = R.pecah(r.teks); r.dipecah = new Date().toISOString(); return r.unit; };

  // ------------------------------------------------------------------
  // TEKS PANJANG DI KARTU PROYEK (proyek yang sudah berjalan)
  // ------------------------------------------------------------------
  const KOLOM = [
    { kolom: 'topik', label: 'Topik / konteks', ambil: (p) => (p.kartu || {}).topik, atur: (p, v) => { p.kartu.topik = v; } },
    { kolom: 'data', label: 'Data yang tersedia', ambil: (p) => (p.kartu || {}).data, atur: (p, v) => { p.kartu.data = v; } },
    { kolom: 'catatan', label: 'Catatan', ambil: (p) => (p.kartu || {}).catatan, atur: (p, v) => { p.kartu.catatan = v; } },
    { kolom: 'ringkasan', label: 'Ringkasan proyek', ambil: (p) => p.ringkasan, atur: (p, v) => { p.ringkasan = v; } }
  ];
  const RE_TANDA = /(rencana pembelajaran semester|\bRPS\b|sub[-\s]?cpmk|\bCPMK\b|\bCPL\b|capaian pembelajaran)/i;
  R.miripRps = (teks) => {
    const t = String(teks || ''); const n = U.kata(t); if (n < 120) return false;
    const minggu = (t.match(/(?:^|\n)\s*(?:minggu|pertemuan|week)\s*(?:ke)?\s*[-–:.]?\s*\d/gi) || []).length;
    return RE_TANDA.test(t) || minggu >= 3 || n > 350;
  };
  R.kandidat = (p) => p.jenis !== 'buku' ? [] : KOLOM.map((k) => ({ kolom: k.kolom, label: k.label, teks: String(k.ambil(p) || '') })).filter((k) => R.miripRps(k.teks)).map((k) => Object.assign(k, { kata: U.kata(k.teks), rps: RE_TANDA.test(k.teks) }));

  // Pisahkan pengantar singkat (sebelum penanda RPS pertama) agar tetap di kartu
  R.bagiPengantar = (teks) => {
    const t = String(teks || ''); const lines = t.split('\n'); let idx = -1;
    for (let i = 0; i < lines.length; i++) { if (RE_TANDA.test(lines[i]) || RE_MINGGU.test(lines[i])) { idx = i; break; } }
    if (idx <= 0) return { tetap: '', pindah: t.trim() };
    const tetap = lines.slice(0, idx).join('\n').trim(); const pindah = lines.slice(idx).join('\n').trim();
    if (!tetap || U.kata(tetap) > 150) return { tetap: '', pindah: t.trim() };
    return { tetap, pindah };
  };
  R.pindahkan = (p, kolom) => {
    const k = KOLOM.find((x) => x.kolom === kolom); if (!k) return null;
    const asli = String(k.ambil(p) || ''); if (!asli.trim()) return null;
    const r = R.siapkan(p); const b = R.bagiPengantar(asli);
    r.asal.push({ kolom, label: k.label, teksAsli: asli, dipindah: b.pindah, tanggal: U.tanggal() });
    r.teks = r.teks && r.teks.trim() ? r.teks.replace(/\s+$/, '') + '\n\n' + b.pindah : b.pindah;
    k.atur(p, b.tetap); R.pecahUlang(p);
    return { tetap: b.tetap, kata: U.kata(b.pindah) };
  };
  // Kembalikan teks asli ke kolomnya; teks RPS hanya dikurangi bila bagian yang dipindah masih utuh
  R.kembalikan = (p, i) => {
    const r = R.siapkan(p); const a = r.asal[i]; if (!a) return null; const k = KOLOM.find((x) => x.kolom === a.kolom); if (!k) return null;
    const kini = String(k.ambil(p) || '').trim(); const tetapLama = R.bagiPengantar(a.teksAsli).tetap.trim();
    k.atur(p, kini && kini !== tetapLama ? kini + '\n\n' + a.teksAsli : a.teksAsli);
    let utuh = false; const pos = r.teks.indexOf(a.dipindah);
    if (pos >= 0) { r.teks = (r.teks.slice(0, pos) + r.teks.slice(pos + a.dipindah.length)).replace(/\n{3,}/g, '\n\n').trim(); utuh = true; R.pecahUlang(p); }
    r.asal.splice(i, 1);
    return { utuh };
  };

  // ------------------------------------------------------------------
  // UNTUK PROMPT
  // ------------------------------------------------------------------
  const rapikan = (isi) => String(isi || '').split('\n').map((b) => b.replace(/\t+/g, ' | ').replace(/[  ]{2,}/g, ' ').trim()).filter((b, i, a) => b || (a[i - 1] && a[i - 1].trim())).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  R.idUnit = (p, u) => {
    if (!u || !R.ada(p)) return [];
    const ada = new Set(p.rps.unit.map((x) => x.id)); let ids = (u.rpsMinggu || []).filter((x) => ada.has(x));
    if (!ids.length && u.pembukaBab) { const s = new Set(); p.unit.filter((x) => x.induk === u.id).forEach((x) => (x.rpsMinggu || []).forEach((y) => { if (ada.has(y)) s.add(y); })); ids = [...s]; }
    return p.rps.unit.filter((x) => ids.includes(x.id)).map((x) => x.id);
  };
  R.untukUnit = (p, u) => {
    const ids = R.idUnit(p, u); if (!ids.length) return { teks: '', label: '', kata: 0, ids };
    const dipilih = p.rps.unit.filter((x) => ids.includes(x.id));
    const teks = dipilih.map((x) => `[${R.kode(x.id)}] ${x.label}\n${rapikan(x.isi)}`).join('\n\n');
    return { teks, label: dipilih.map((x) => x.label).join(', '), kata: U.kata(teks), ids, dariSubbab: !(u.rpsMinggu || []).length && !!u.pembukaBab };
  };
  // Ringkas per bagian untuk ideasi dan struktur buku (sekali pakai)
  R.ringkas = (p, maksKata) => {
    if (!R.ada(p)) return '';
    const n = maksKata || 45;
    return p.rps.unit.map((x) => { const t = rapikan(x.isi).replace(/\n+/g, ' '); const w = t.split(/\s+/); return `[${R.kode(x.id)}] ${x.label}: ${w.slice(0, n).join(' ')}${w.length > n ? ' ...' : ''}`; }).join('\n');
  };
  // Tanda [RPS: M1, M2] dari jawaban struktur buku
  R.uraiTanda = (baris) => {
    const m = String(baris || '').match(/\[\s*RPS\s*:\s*([^\]]*)\]/i); if (!m) return { baris, ids: [] };
    const ids = m[1].split(/[,;\s]+/).map((x) => x.trim().toLowerCase()).filter(Boolean).filter((x) => !/^(-|tidak|none|kosong)$/.test(x));
    return { baris: baris.replace(m[0], '').replace(/\s+$/, ''), ids };
  };
  R.dipakaiOleh = (p, id) => (p.unit || []).filter((u) => (u.rpsMinggu || []).includes(id)).length;
})(window);
