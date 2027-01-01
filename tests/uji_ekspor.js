// Uji ekspor DOCX di node (butuh paket docx terpasang); hasil di /tmp/uji_ekspor
global.docx = require(process.env.DOCX_MOD || '/home/claude/vend/node_modules/docx/build/index.cjs');
global.atob = (s) => Buffer.from(s, 'base64').toString('binary');
const MAS = require('./muat.js'); const fs = require('fs'); const D = global.MAS_DATA;
const bank = { templat: JSON.parse(JSON.stringify(D.TEMPLAT)), pustaka: [], tim: [{ id: 't1', nama: 'Muhammad Ramadhani Kesuma, S.E., M.M., BKP.', nidn: '0000000000', nip: '199003292024061001', jabatan: 'Asisten Ahli', prodi: 'S1 Manajemen', afiliasi: 'Universitas Mulawarman' }, { id: 't2', nama: 'Anggota Dua, S.E., M.M.' }], logo: [] };
(async () => {
  const sc = await MAS.U.bacaDocx(fs.readFileSync('/mnt/user-data/uploads/dde56d8f-Referensi_Scite_Article_A.docx'));
  const im = MAS.pustaka.imporScite(MAS.U.blokKeTeks(sc.blok)); MAS.pustaka.gabung(bank.pustaka, im.rekaman);
  fs.mkdirSync('/tmp/uji_ekspor', { recursive: true });
  const isi = (u) => `Port designation does not guarantee service (${im.rekaman[0].kunci}). Further evidence (${im.rekaman[1].kunci}).\n\n### Sub point\nThe readiness score is 0.8984 as shown below.\n\n[TABEL T1]\n\n- butir satu\n- butir **dua**\n\n[GAMBAR GBR-1]`;
  for (const [jenis, tpl] of [['artikel', 'jur-emerald-jed'], ['riset', 'lap-brida-lppm'], ['pkm', 'pkm-unmul'], ['buku', 'buku-stardigital']]) {
    const p = MAS.proyek.baru(jenis, { target: tpl, tim: ['t1', 't2'], metode: jenis === 'artikel' ? 'event-study' : 'umum', bahasa: jenis === 'artikel' ? 'en' : 'id', lokus: 'Kalimantan Timur' }, 'Uji ' + jenis + ': Konektivitas Maritim Kalimantan Timur');
    p.unit = MAS.proyek.bentukUnit(p, bank.templat); p.pustaka = im.rekaman.map((r) => r.id); p.tahap = 'akhir';
    MAS.registri.buatTabel(p.registri, MAS.U.parseTabel('Simpul\tSkor\nBalikpapan\t0.8984\nMaloy\t0.5807'), { judul: 'Skor kesiapan', sumber: 'Hasil analisis' });
    p.registri.gambar.push({ id: 'GBR-1', judul: 'Peta simpul', sumber: 'Diolah peneliti' }); p.registri.nilai.push({ id: 'N1', label: 'Skor Balikpapan', nilai: '0,8984' });
    p.unit.forEach((u) => { if (!u.tanpaDraf) u.draf = u.kunci === 'katakunci' ? 'tariff; event study; materials' : (u.kunci === 'abstrak' ? 'Purpose: test.\nDesign/methodology/approach: test.\nFindings: test.\nOriginality/value: test.' : isi(u)); });
    const doc = jenis === 'artikel' ? MAS.ekspor.artikel(p, bank) : jenis === 'buku' ? MAS.ekspor.buku(p, bank) : MAS.ekspor.laporan(p, bank);
    fs.writeFileSync(`/tmp/uji_ekspor/${jenis}.docx`, await docx.Packer.toBuffer(doc));
    if (jenis === 'riset') {
      const v = { audiens: 'Pemerintah Provinsi Kalimantan Timur', teks: '# Muatan Dulu, Dermaga Kemudian\n## Ringkasan Eksekutif\nTeks ringkas.\n## Temuan Utama\n- satu\n## Batas Klaim\nTidak menyimpulkan kausalitas.', kartu: ['N1'] };
      fs.writeFileSync('/tmp/uji_ekspor/pb.docx', await docx.Packer.toBuffer(MAS.ekspor.policyBrief(p, bank, v)));
      fs.writeFileSync('/tmp/uji_ekspor/hki.docx', await docx.Packer.toBuffer(MAS.ekspor.hki(p, bank, { judul: 'Poster X', jenis: 'Poster', pencipta: ['t1', 't2'], pemegang: ['t1'], sinopsis: 'Sinopsis.' })));
      p.keuangan.spj = [{ tanggal: '2026-04-01', noBukti: 'K1', uraian: 'Honor pewawancara', jumlah: 1250000, pajak: 'PPh21', vendor: 'Budi' }];
      fs.writeFileSync('/tmp/uji_ekspor/kuitansi.docx', await docx.Packer.toBuffer(MAS.ekspor.kuitansi(p, p.keuangan.spj, D.PAJAK)));
    }
    { const w = (M => M.ekspor.lebarKolom)(global.MAS)([['Cluster', 'Theme', 'Leading keywords', 'Articles'], ['K1', 'Digitalization, Capital Structure', 'digital transformation, financial performance, corporate governance, digital economy, emerging markets', '327']]); const z = (M => M.ekspor.lebarKolom)(global.MAS)([['A', 'B'], ['1', '2']]); if (!(Math.abs(w.reduce((a, b) => a + b, 0) - 100) < 0.01 && w[2] > w[1] && w[1] > w[0] && w[0] > 8 && Math.abs(z[0] - 50) < 0.01)) { console.log('GAGAL lebar kolom', w, z); process.exit(1); } }
console.log(jenis, 'ok', p.unit.length, 'unit');
  }
})().catch((e) => { console.error(e); process.exit(1); });
