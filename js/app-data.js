/* ==========================================================================
   MRK ACADEMIC STUDIO: LAYAR KECUKUPAN DATA
   Satu kartu yang sama di tab Data, Naskah, dan Penilaian. Muncul hanya bila
   ada kekurangan. Pilihannya tiga, dan tidak ada tahap yang dikunci.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAS = root.MAS; const U = MAS.U; const S = root.MAS_UI; const A = S.aksi; const G = MAS.data; const Q = MAS.konsep; const esc = U.esc; const korpus = (p) => S.dataKorpus(p).korpus;
  S.promptMutu.cekdata = (p) => { if (!G.berlaku(p)) throw new Error('Isi dulu pertanyaan riset di Kontrak.'); const c = S.ctxData(p); return MAS.prompt.cekdata(p, korpus(p), c.data || c.registri || ''); };
  S.terimaMutu.cekdata = async (p, h) => { const c = G.urai(p, h, korpus(p)); S.simpanP(p); const k = G.kurang(p); S.toast(!c.baris.length ? 'Kebutuhan data tidak terbaca, jadi dilewati.' : k.length ? `Data belum cukup untuk ${G.rq(k).join(', ')}.` : 'Data cukup untuk semua pertanyaan.', !!k.length); };
  // Diperiksa otomatis sebelum menulis dan memperbaiki. true = boleh lanjut
  S.cekData = async (pid) => { const k = () => S.proyek.find((x) => x.id === pid); if (G.perlu(k(), korpus(k()))) { if (!await A.kerjakan({ dataset: { x: 'cekdata', pid, asal: 'salinPrompt' } })) return false; } return !G.kurang(k()).length; };
  A.lanjutData = () => { const p = S.p(); G.lanjut(p); S.simpanP(p); S.toast('Dicatat sebagai keterbatasan. Penulis dan penilai akan mengikutinya.'); S.render(); };
  A.batalLanjutData = () => { const p = S.p(); delete p.cekData.lanjut; S.simpanP(p); S.render(); };
  A.sempitData = () => { const p = S.p(); const k = MAS.kontrak.siapkan(p); const u = G.usulSempit(p); if (!String(k.usulan || '').includes(u)) k.usulan = [k.usulan, u].filter(Boolean).join('\n\n'); S.simpanP(p); S.ke(`#/proyek/${p.id}/kontrak`); };
  const tab = (p) => (Q.kualitatif(p) ? 'kualitatif' : Q.tinjauan(p) ? 'telaah' : 'olah');
  // Kode sumber yang punya tautan langsung bisa dibuka
  const cari = (p, s) => esc(s || '-').replace(/\bD\d+\b/g, (z) => { const d = ((p.kual || {}).daftar || []).find((x) => x.kode === z); return d && d.tautan ? `<a href="${esc(d.tautan)}" target="_blank" rel="noopener" title="${esc(d.judul)}">${z}</a>` : z; });
  S.kartuData = (p, di) => {
    if (!G.berlaku(p) || !p.cekData) return ''; const a = G.pendek(p); const c = p.cekData; if (!a.length) return di === 'data' && (c.baris || []).length ? '<p class="kecil"><span class="lencana hijau">data cukup</span> Jumlah minimum untuk semua pertanyaan di Kontrak sudah terpenuhi.</p>' : '';
    if (c.lanjut) return di === 'data' ? `<p class="kecil"><span class="lencana kuning">diakui sebagai keterbatasan</span> Data ${esc(G.rq(a).join(', '))} belum mencapai jumlah minimum. <button class="kecil" data-a="batalLanjutData">Tinjau lagi</button></p>` : '';
    const usang = G.perlu(p, korpus(p)); return `<div class="kartu" style="border-width:2px;margin-top:12px"><h3>Data belum cukup untuk ${esc(G.rq(a).join(' dan '))}</h3><p>Menulis ulang tidak akan menutup kekurangan ini. Lengkapi datanya, atau putuskan sekarang bagaimana menanganinya.</p><div style="overflow:auto"><table class="data"><tr><th>Pertanyaan</th><th>Data yang dibutuhkan</th><th>Ada</th><th>Yang perlu dicari</th></tr>${a.map((x) => `<tr><td><b>${esc(x.rq)}</b></td><td>${esc(x.kelompok)}</td><td><span class="lencana ${x.ada ? 'kuning' : 'merah'}">${x.ada} dari ${x.min}</span></td><td class="kecil">${cari(p, x.cari)}</td></tr>`).join('')}</table></div>${usang ? '<p class="kecil">Data berubah sejak diperiksa. Pemeriksaan diulang otomatis saat Bapak mengodekan atau menulis.</p>' : ''}
      <div class="baris" style="margin-top:10px">${di === 'data' ? '' : `<a class="tombol utama" href="#/proyek/${p.id}/${tab(p)}">Tambah data</a>`}<button data-a="sempitData">Sempitkan pertanyaan</button><button data-a="lanjutData">Lanjut, akui sebagai keterbatasan</button></div>${Object.keys(c.sisa || {}).length ? `<details style="margin-top:8px"><summary>Yang masih boleh ditulis bila tidak dilengkapi</summary><ul>${G.rq(a).filter((r) => c.sisa[r]).map((r) => `<li><b>${esc(r)}</b>: ${esc(c.sisa[r])}</li>`).join('')}</ul></details>` : ''}</div>`;
  };
  // Data bertambah setelah naskah ditulis: hanya bagian yang memakai data yang ditulis ulang
  const BAG = /^(metode|hasil|robust|sintesis|diskusi|simpulan|abstrak)$/;
  S.dasarData = (p) => { if (!G.berlaku(p) || (p.dataNaskah || '') || !p.unit.some((u) => u.draf)) return; p.dataNaskah = G.sidikData(p, korpus(p)); };
  S.dataBaru = (p) => G.berlaku(p) && Q.kualitatif(p) && !!p.dataNaskah && p.dataNaskah !== G.sidikData(p, korpus(p)) && p.unit.some((u) => u.draf && BAG.test(u.kunci || '') && !u.tulisUlang);
  S.kartuDataBaru = (p) => { if (S.jalan || !S.dataBaru(p)) return ''; const n = ((p.kual || {}).hitung || {}).belum || 0; return `<div class="kartu" style="border-width:2px"><h3>Data berubah sejak naskah ditulis</h3><p>${n ? `Masih ada ${n} bagian sumber yang belum dikodekan. Kodekan dulu di <a href="#/proyek/${p.id}/kualitatif">tab Data</a>.` : 'Metode, hasil, pembahasan, simpulan, dan abstrak perlu mengikuti data terbaru. Pendahuluan dan tinjauan pustaka tetap. Naskah sekarang disimpan sebagai versi.'}</p>${n ? '' : '<button class="utama" data-a="ulangData">Tulis ulang bagian yang memakai data</button>'}</div>`; };
  A.ulangData = async () => { const p = S.p(); await S.bekukan(p, 'Sebelum data bertambah', ''); const t = MAS.tulis.siapkan(p); p.unit.forEach((u) => { if (u.draf && BAG.test(u.kunci || '')) { u.tulisUlang = true; delete u.rapi; if (t.coba) { delete t.coba[u.id]; delete t.coba[u.id + 'l']; } } }); t.mulai = t.mulai || U.tanggal(); p.perbaiki = null; p.dataNaskah = G.sidikData(p, korpus(p)); await S.simpanP(p, true); S.render(); if (S.tersambung) await A.tulisNaskah(); };
})(window);
