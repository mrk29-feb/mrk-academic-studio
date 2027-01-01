/* ==========================================================================
   MRK ACADEMIC STUDIO: PENYIMPANAN LOKAL (IndexedDB) + CADANGAN JSON
   Semua isi kerja tersimpan di browser perangkat ini, bukan di GitHub.
   ========================================================================== */
(function (root) {
  'use strict';
  const NAMA_DB = 'mrk_academic_studio';
  const S = { db: null, mode: 'idb' };
  // localStorage bisa ditolak di dalam bingkai; pakai ingatan sementara agar halaman tetap jalan
  class Ingatan { getItem(k) { return Object.prototype.hasOwnProperty.call(this, k) ? this[k] : null; } setItem(k, v) { this[k] = String(v); } removeItem(k) { delete this[k]; } }
  const LS = (() => { try { const l = root.localStorage; l.setItem('mas_uji', '1'); l.removeItem('mas_uji'); return l; } catch (e) { S.sementara = true; return new Ingatan(); } })();
  const BANK_KUNCI = ['pustaka', 'templat', 'templatDihapus', 'tim', 'aturan', 'harga', 'logo', 'pajak', 'skema', 'standar', 'peta', 'aturanPelajaran', 'bidang', 'bidangRev', 'artikelSaya', 'aturanV6', 'sjr', 'skala', 'pelajaran', 'jurnal', 'kursJurnal', 'panduan', 'teksPanduan'];

  S.BANK_KUNCI = BANK_KUNCI;
  S.tulisMentah = async (toko, v, k) => { if (S.mode === 'ls') LS.setItem(toko === 'proyek' ? 'mas_p_' + v.id : `mas_${toko}_${k}`, JSON.stringify(v)); else await tx(toko, 'readwrite', (s) => (toko === 'proyek' ? s.put(salin(v)) : s.put(salin(v), k))); };
  S.buka = () => new Promise((resolve) => {
    try {
      const req = indexedDB.open(NAMA_DB, 1);
      req.onupgradeneeded = () => { const db = req.result; ['proyek'].forEach((n) => { if (!db.objectStoreNames.contains(n)) db.createObjectStore(n, { keyPath: 'id' }); }); ['bank', 'setelan'].forEach((n) => { if (!db.objectStoreNames.contains(n)) db.createObjectStore(n); }); };
      req.onsuccess = () => { S.db = req.result; resolve(S); };
      req.onerror = () => { S.mode = 'ls'; resolve(S); };
    } catch (e) { S.mode = 'ls'; resolve(S); }
  });
  const tx = (nama, mode, fn) => new Promise((resolve, reject) => { const t = S.db.transaction(nama, mode); const r = fn(t.objectStore(nama)); t.oncomplete = () => resolve(r && r.result); t.onerror = () => reject(t.error); t.onabort = () => reject(t.error); });
  const getAll = (nama) => new Promise((resolve, reject) => { const r = S.db.transaction(nama).objectStore(nama).getAll(); r.onsuccess = () => resolve(r.result || []); r.onerror = () => reject(r.error); });
  const get = (nama, k) => new Promise((resolve) => { const r = S.db.transaction(nama).objectStore(nama).get(k); r.onsuccess = () => resolve(r.result); r.onerror = () => resolve(undefined); });
  const salin = (o) => JSON.parse(JSON.stringify(o));

  S.semuaProyek = async () => S.mode === 'ls' ? Object.keys(LS).filter((k) => k.startsWith('mas_p_')).map((k) => JSON.parse(LS.getItem(k))) : getAll('proyek');
  S.simpanProyek = async (p) => { if (!S._pulih) p.diubah = new Date().toISOString(); if (S.mode === 'ls') LS.setItem('mas_p_' + p.id, JSON.stringify(p)); else await tx('proyek', 'readwrite', (s) => s.put(salin(p))); await S.catatPerubahan(); if (S.saatSimpan) S.saatSimpan('proyek', p.id); };
  S.hapusProyek = async (id) => { if (S.saatHapus) S.saatHapus(id); if (S.mode === 'ls') LS.removeItem('mas_p_' + id); else await tx('proyek', 'readwrite', (s) => s.delete(id)); };
  S.ambil = async (toko, k, bawaan) => { let v; if (S.mode === 'ls') { const x = LS.getItem(`mas_${toko}_${k}`); v = x == null ? undefined : JSON.parse(x); } else v = await get(toko, k); return v === undefined ? bawaan : v; };
  S.simpan = async (toko, k, v) => { if (S.mode === 'ls') LS.setItem(`mas_${toko}_${k}`, JSON.stringify(v)); else await tx(toko, 'readwrite', (s) => s.put(salin(v), k)); if (toko === 'bank') { await S.catatPerubahan(); if (S.saatSimpan) S.saatSimpan('bank', k); } };

  // Korpus per proyek (rekaman Scopus, dokumen, keputusan) disimpan terpisah supaya proyek tetap ringan
  S.KORPUS = ['korpus-', 'putus-'];
  S.ambilKorpus = async (pid) => { const [k, v] = await Promise.all(S.KORPUS.map((a) => S.ambil('bank', a + pid, null))); return { korpus: k && k.rekaman ? k : { rekaman: [], dokumen: [] }, putus: v && v.r ? v : { r: {}, kutipan: [] } }; };
  S.simpanKorpus = async (pid, d, hanya) => { if (hanya !== 'putus') await S.simpan('bank', 'korpus-' + pid, d.korpus); if (hanya !== 'korpus') await S.simpan('bank', 'putus-' + pid, d.putus); };
  S.migrasiV6 = (b) => { if (!b.aturanV6) { (b.templat || []).forEach((t) => { const a = t.aturan || {}; if (t.jenis !== 'jurnal') return; if (a.batasKata && a.batasKata.min === 6000 && a.batasKata.max === 7000) a.batasKata = { min: 6000, max: 7500, target: 7200, termasukSemua: true }; if (a.referensi && a.referensi.min === 26 && a.referensi.max === 50) Object.assign(a.referensi, { min: 40, max: 50 }); if (t.id === 'pen-emerald' && !a.kebijakanAI) a.kebijakanAI = 'tidak'; }); b.aturanV6 = 1; } };
  // Bank: muat semua sekaligus, isi bawaan bila kosong
  S.muatBank = async () => {
    const D = root.MAS_DATA; const b = {};
    for (const k of BANK_KUNCI) b[k] = await S.ambil('bank', k, undefined);
    if (!b.pustaka) b.pustaka = [];
    if (!b.templat) b.templat = salin(D.TEMPLAT);
    else D.TEMPLAT.forEach((t) => { if (!b.templat.some((x) => x.id === t.id) && !(b.templatDihapus || []).includes(t.id)) b.templat.push(salin(t)); });
    if (!b.templatDihapus) b.templatDihapus = [];
    // perbarui salinan templat bawaan bila versi bawaannya lebih baru
    D.TEMPLAT.forEach((t) => { const i = b.templat.findIndex((x) => x.id === t.id); if (i >= 0 && b.templat[i].bawaan && (t.rev || 1) > (b.templat[i].rev || 1)) b.templat[i] = Object.assign(salin(t), b.templat[i].lapis ? { lapis: b.templat[i].lapis } : {}); });
    // v2.0: profil jurnal yang masih memakai batas lama persis ikut angka ARIA v6; yang sudah Bapak ubah tidak disentuh
    if (!b.artikelSaya) b.artikelSaya = [];
    if (!b.sjr) b.sjr = null; if (!b.skala) b.skala = []; if (!b.pelajaran) b.pelajaran = []; if (!b.jurnal) b.jurnal = []; if (!b.kursJurnal) b.kursJurnal = null; if (!b.panduan) b.panduan = []; if (!b.teksPanduan) b.teksPanduan = {};
    // Skema BIMA bawaan lama memuat Honorarium, padahal tidak boleh dibiayai; diganti hanya bila belum Bapak ubah
    { const i = (b.skema || []).findIndex((x) => x.id === 'skema-bima'); const s = i >= 0 ? b.skema[i] : null; if (s && s.kategori.length === 7 && s.kategori[0].nama === 'Honorarium' && s.kategori.every((k) => k.maks == null)) b.skema[i] = salin(D.SKEMA.find((x) => x.id === 'skema-bima')); }
    S.migrasiV6(b);
    if (!b.tim) b.tim = [];
    if (!b.aturan) b.aturan = {};
    if (!b.harga) b.harga = [];
    if (!b.logo) b.logo = [];
    if (!b.pajak) b.pajak = salin(D.PAJAK);
    if (!b.skema) b.skema = salin(D.SKEMA);
    if (!b.standar) b.standar = [];
    if (!b.peta) b.peta = {};
    if (!b.aturanPelajaran) b.aturanPelajaran = [];
    if (!b.bidang) b.bidang = D.BIDANG.slice();
    if ((b.bidangRev || 1) < 2) { D.BIDANG.forEach((x) => { if (!b.bidang.includes(x)) b.bidang.push(x); }); b.bidangRev = 2; }
    return b;
  };
  S.simpanBank = async (bank, kunci) => { for (const k of (kunci ? [].concat(kunci) : BANK_KUNCI)) await S.simpan('bank', k, bank[k]); };

  // Pengingat cadangan
  S.catatPerubahan = async () => { const n = (await S.ambil('setelan', 'perubahanSejakCadangan', 0)) + 1; if (S.mode === 'ls') LS.setItem('mas_setelan_perubahanSejakCadangan', JSON.stringify(n)); else await tx('setelan', 'readwrite', (s) => s.put(n, 'perubahanSejakCadangan')); };
  S.perluCadangan = async () => { const n = await S.ambil('setelan', 'perubahanSejakCadangan', 0); const t = await S.ambil('setelan', 'cadanganTerakhir', null); const hari = t ? (Date.now() - Date.parse(t)) / 864e5 : 999; return { perubahan: n, hari: Math.floor(hari), perlu: n >= 40 || (n > 0 && hari >= 3), terakhir: t }; };

  // Cadangan: denganGambar=false membuang data gambar (dataURL) agar file ringan
  S.buatCadangan = async (denganGambar) => {
    const proyek = await S.semuaProyek(); const bank = await S.muatBank(); const setelan = {};
    const out = { aplikasi: 'MRK Academic Studio', versi: root.MAS_DATA.VERSI, dibuat: new Date().toISOString(), denganGambar: !!denganGambar, proyek, bank, setelan };
    out.korpus = {}; for (const p of proyek) if (p.telaah || p.kual) { const d = await S.ambilKorpus(p.id); if (d.korpus.rekaman.length || d.korpus.dokumen.length) out.korpus[p.id] = d; }
    out.versi = {}; for (const p of proyek) { const v = await S.ambil('bank', 'versi-' + p.id, null); if (v && v.length) out.versi[p.id] = v; }
    delete bank.sjr; // daftar jurnal bisa diunduh lagi; label tiap referensi tetap ikut
    if (!denganGambar) {
      out.proyek = salin(proyek).map((p) => { (p.registri.gambar || []).forEach((g) => { if (g.data) { g.data = null; g.gambarDibuang = true; } }); if (p.cover) { delete p.cover.latar; } return p; });
      out.bank = salin(bank); (out.bank.logo || []).forEach((l) => { l.data = null; l.gambarDibuang = true; });
    }
    await S.simpan('setelan', 'cadanganTerakhir', new Date().toISOString());
    if (S.mode === 'ls') LS.setItem('mas_setelan_perubahanSejakCadangan', '0'); else await tx('setelan', 'readwrite', (s) => s.put(0, 'perubahanSejakCadangan'));
    return out;
  };
  // Pulihkan: gabung (bukan hapus); kembalikan peringatan bila cadangan lebih lama
  S.pulihkan = async (data) => {
    if (!data || data.aplikasi !== 'MRK Academic Studio') throw new Error('Berkas bukan cadangan MRK Academic Studio.');
    const lama = await S.semuaProyek(); const peringatan = []; let n = 0;
    for (const p of data.proyek || []) {
      const ada = lama.find((x) => x.id === p.id);
      if (ada && Date.parse(ada.diubah) > Date.parse(p.diubah)) { peringatan.push(`"${p.judul || p.id}" di perangkat ini lebih baru; versi cadangan dilewati.`); continue; }
      if (ada && p.registri) (p.registri.gambar || []).forEach((g) => { if (!g.data) { const ga = (ada.registri.gambar || []).find((x) => x.id === g.id); if (ga && ga.data) g.data = ga.data; } });
      S._pulih = true; try { await S.simpanProyek(p); } finally { S._pulih = false; } n++; if (data.korpus && data.korpus[p.id]) await S.simpanKorpus(p.id, data.korpus[p.id]);
      if (data.versi && data.versi[p.id]) { const l = await S.ambil('bank', 'versi-' + p.id, []) || []; await S.simpan('bank', 'versi-' + p.id, l.concat(data.versi[p.id].filter((v) => !l.some((x) => x.id === v.id)))); if (root.MAS_UI && root.MAS_UI.ui.versi) delete root.MAS_UI.ui.versi[p.id]; }
    }
    const bank = await S.muatBank(); const b = data.bank || {}; S.migrasiV6(b);
    if (b.pustaka) MAS.pustaka.gabung(bank.pustaka, b.pustaka);
    ['templat', 'tim', 'harga', 'logo', 'skema', 'standar', 'artikelSaya', 'pelajaran', 'jurnal', 'panduan'].forEach((k) => { bank[k] = bank[k] || []; (b[k] || []).forEach((x) => { const i = bank[k].findIndex((y) => (y.id && y.id === x.id) || (!y.id && JSON.stringify(y) === JSON.stringify(x))); if (i < 0) bank[k].push(x); else if (!(k === 'logo' && !x.data)) bank[k][i] = x; }); });
    ['aturan', 'peta', 'teksPanduan'].forEach((k) => { if (b[k]) bank[k] = Object.assign({}, bank[k], b[k]); });
    if (b.templatDihapus) { bank.templatDihapus = [...new Set([...(bank.templatDihapus || []), ...b.templatDihapus])]; bank.templat = bank.templat.filter((t) => !bank.templatDihapus.includes(t.id)); }
    if (b.pajak) bank.pajak = b.pajak; if (b.bidang) bank.bidang = [...new Set([...bank.bidang, ...b.bidang])];
    if (b.aturanPelajaran) b.aturanPelajaran.forEach((r) => { if (!bank.aturanPelajaran.some((x) => x.dari === r.dari && x.ke === r.ke)) bank.aturanPelajaran.push(r); });
    await S.simpanBank(bank);
    return { proyek: n, peringatan };
  };

  const MAS = root.MAS;
  root.MASStore = S;
})(window);
