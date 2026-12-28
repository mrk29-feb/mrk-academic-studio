"""Uji versi Claude dengan tiruan window.claude (sample, db, user, assets, downloads).
   python3 alat/bangun-artefak.py /tmp/artefak && (cd /tmp/artefak && python3 -m http.server 8766 &) ; python3 tests/browser_sambung.py"""
import json, os, base64, glob
from playwright.sync_api import sync_playwright
BASE = 'http://localhost:8766/index.html'; SJR = '/home/claude/uji-sjr/scimagojr 2025.csv'; galat = []; DB = {}; ASET = {}; UNDUH = []; KIRIM = []
def cek(k, p):
    print(('OK   ' if k else 'GAGAL ') + p); galat.append(p) if not k else None
JAWAB = {
 'ideasi': '===MULAI===\n### KANDIDAT 1\nJudul: Tariff Shocks and Materials Firms\nRumusan masalah: apakah\n### KANDIDAT 2\nJudul: Lain\n===SELESAI===',
 'kontrak': '===MULAI===\n## Celah riset\nBelum ada uji lintas negara.\n## Hipotesis\nH1 (-): Tariff exposure lowers CAR | teori A\n## Istilah baku\ntariff announcement\n## Variabel\n| Variabel | Singkatan | Definisi & satuan | Arti nilai tinggi | Sumber |\n|---|---|---|---|---|\n| Book to market | BTM | rasio | saham value | Investing |\n===SELESAI===',
 'analisis': '===MULAI===\n### Langkah 1: Periksa data\n- Mengapa: dasar\n- Perintah atau menu: `summarize car btm`\nSimpan ke Registri: tidak ada\n===SELESAI===',
 'instrumen': '===MULAI===\n## Pengantar\nHalo.\n## Persetujuan\nSukarela.\n## Penyaring\n- Pernah belanja? | Ya; Tidak\n## Profil responden\n- Usia | 17; 26\n## Konstruk: Trust | TR | reflektif | Gefen et al., 2003\nDefinisi: Percaya.\n- TR1 | Saya yakin penjual ini dapat dipercaya. | I believe that this vendor is trustworthy. | asal: S1 | balik: tidak\n- TR2 | Penjual ini menepati janji. | This vendor keeps its promises to customers. | asal: S1 | balik: tidak\n- TR3 | Saya percaya informasi penjual ini. | I trust the information this vendor provides. | asal: S1 | balik: tidak\n- TR4 | Penjual ini cepat menanggapi. | The seller quickly resolves complaints. | asal: S1 | balik: tidak\n- TR5 | Penjual ini jujur. | The seller is honest. | asal: baru | balik: tidak\n## Sampel\nPurposive.\n## Uji coba\n30.\n===SELESAI===',
 'penilaian': '===MULAI===\n## Status\nBELUM LAYAK\n## Alasan\nCelah belum tajam.\n## Syarat gagal\n- tidak ada\n## Nilai\n- Celah dan kebaruan | 3 | paragraf 2 | pertajam\n- Bahasa | 4 | baik | -\n## Wajib diperbaiki\n1. [Introduction] Tegaskan celah.\n## Sebaiknya diperbaiki\n1. [Conclusion] Ringkas.\n## Keberatan reviewer\n### 1. Kausalitas\nKomentar: x\n## Jurnal alternatif\n- X | y\n===SELESAI===',
 'draf1': '===MULAI===\nTariffs reshape trade.\n\nThe announcement of April 2025 changed how investors price', 'draf2': 'exposed firms across several markets.\n===SELESAI==='}
def sample(inp, opts):
    t = inp if isinstance(inp, str) else inp[0]['content']
    if opts.get('model') and opts['model'] != 'claude-fable-5-2': return dict(jawab(inp, t, opts), modelApplied=opts['model'])
    return jawab(inp, t, opts)
def jawab(inp, t, opts):
    KIRIM.append({'n': 1 if isinstance(inp, str) else len(inp), 't': t, 'o': opts})
    if not isinstance(inp, str): return {'text': JAWAB['draf2'], 'truncated': False}
    if 'GAGALKAN' in t: return {'galat': 'rate_limited', 'text': '===MULAI===\nSebagian teks yang sudah ada.'}
    for k, kunci in (('kandidat', 'ideasi'), ('Susun Kontrak', 'kontrak'), ('Perbarui Kontrak', 'kontrak'), ('pendampingan olah data', 'analisis'), ('penilai independen', 'penilaian'), ('Susun instrumen', 'instrumen')):
        if k in t.split('TUGAS\n', 1)[-1][:700]: return {'text': JAWAB[kunci], 'truncated': False}
    return {'text': JAWAB['draf1'], 'truncated': True}
STUB = r'''
window.claude = { use: async (n) => {
  const err = (r) => { const e = new Error(r.galat); e.code = r.galat; e.text = r.text; return e; };
  if (n === 'sample') { const f = async (i, o = {}) => { const r = await window.pySample(i, { modelTier: o.modelTier, model: o.model || null, effort: o.effort || null, web: !!o.webSearch, gambar: (o.images || []).length }); if (r.galat) throw err(r); if (o.onText) { o.onText({ text: r.text.slice(0, 20) }); await new Promise((k) => setTimeout(k, 60)); o.onText({ text: r.text }); } return r; }; f.limits = async () => ({ images: true, webSearch: true }); return f; }
  if (n === 'user') return { id: async () => 'u1' };
  if (n === 'downloads') return { save: async ({ filename, data }) => { const b = new Uint8Array(await data.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 9000) s += String.fromCharCode(...b.subarray(i, i + 9000)); await window.pyUnduh(filename, btoa(s)); } };
  if (n === 'assets') return { upload: async (b, o) => ({ id: await window.pyAset(b.size), url: '' }) };
  if (n === 'db') { const cek = (p, g) => { const s = p.split('/'); if (s.length % 2 !== g) throw new Error('jalur salah ' + p); s.forEach((x) => { if (!/^[A-Za-z0-9_.~:@+-]+$/.test(x)) throw new Error('segmen salah ' + p); }); }; const snap = (id, d) => ({ id, exists: d !== null, data: () => (d === null ? undefined : Object.freeze(d)), metadata: { fromCache: false } });
    return { doc: (p) => { cek(p, 0); return { get: async () => snap(p.split('/').pop(), await window.pyDb('get', p, null)), set: async (d) => { if (JSON.stringify(d).length > 256000) throw new Error('besar'); await window.pyDb('set', p, d); }, delete: async () => { await window.pyDb('del', p, null); } }; }, collection: (p) => { cek(p, 1); return { get: async () => ({ metadata: { fromCache: false }, docs: (await window.pyDb('list', p, null)).map(([id, d]) => snap(id, d)) }) }; } }; }
  return null; } };'''
def pydb(op, p, d):
    if op == 'get': return DB.get(p)
    if op == 'set': DB[p] = d
    if op == 'del': DB.pop(p, None)
    if op == 'list': return [[k.split('/')[-1], v] for k, v in DB.items() if k.rsplit('/', 1)[0] == p]
def aset(n): ASET[f'a{len(ASET)+1}'] = n; return f'a{len(ASET)}'
def perangkat(b, lebar=1400):
    ctx = b.new_context(viewport={'width': lebar, 'height': 900}); page = ctx.new_page()
    page.on('console', lambda m: galat.append('console: ' + m.text) if m.type == 'error' and 'Failed to load' not in m.text else None); page.on('pageerror', lambda e: galat.append('pageerror: ' + str(e)))
    page.route('**fonts.g**', lambda r: r.abort()); page.route('**/_blob/*', lambda r: r.fulfill(body=PNG, content_type='image/png'))
    page.expose_function('pySample', sample); page.expose_function('pyDb', pydb); page.expose_function('pyAset', aset); page.expose_function('pyUnduh', lambda n, s: UNDUH.append((n, base64.b64decode(s))))
    page.add_init_script(STUB); page.goto(BASE); page.wait_for_selector('body.tersambung'); return page
from io import BytesIO
from PIL import Image
im = Image.effect_noise((120, 120), 90); bio = BytesIO(); im.save(bio, 'PNG'); PNG = bio.getvalue()
with sync_playwright() as pw:
    b = pw.chromium.launch(); page = perangkat(b); ke = lambda h: (page.evaluate('(h) => MAS_UI.ke(h)', h), page.wait_for_timeout(250)); isi = lambda: page.inner_text('#main'); beres = lambda: page.wait_for_selector('#kerja-tutup:not([hidden])', timeout=15000)
    page.click('#main a[href="#/baru/artikel"] >> nth=0'); page.fill('[data-ui="baru.judul"]', 'Uji Tarif'); page.select_option('[data-ui="baru.target"]', 'jur-els-pbfj'); page.click('text=Buat proyek'); page.wait_for_selector('text=Cari kandidat ide dengan Claude')
    pid = page.evaluate("MAS_UI.proyek[0].id"); cek(not page.is_visible('[data-p="ideasi.jawaban"]'), 'kotak tempel disembunyikan'); cek('Langkah yang disarankan' in isi(), 'penunjuk langkah')
    page.click('text=Cari kandidat ide dengan Claude'); beres(); cek('Tariff Shocks and Materials Firms' in isi(), 'ideasi langsung'); cek('=== INSTRUKSI ARIA' in KIRIM[-1]['t'] and KIRIM[-1]['o']['model'] == 'claude-opus-5-6' and KIRIM[-1]['o']['effort'] == 'high', 'instruksi ARIA ikut terkirim')
    page.click('details summary >> nth=0') if not page.is_visible('text=Pilih kandidat ini') else None; page.locator('text=Pilih kandidat ini').first.click(); page.wait_for_timeout(200)
    if page.is_visible('#dialog-ya'): page.click('#dialog-ya')
    ke(f'#/proyek/{pid}/kontrak'); page.click('text=Susun Kontrak dengan Claude'); beres(); page.click('text=Kunci kontrak'); page.wait_for_timeout(300); cek('v1, dikunci' in isi() and page.evaluate("MAS_UI.proyek[0].registri.hipotesis.length") == 1, 'kontrak terkunci dan hipotesis masuk registri')
    ke(f'#/proyek/{pid}/olah'); page.click('text=Kirim ke Claude'); beres(); cek('Langkah 1' in isi(), 'olah data langkah 1'); page.fill('[data-ui^="analisis."]', 'Variabel\tCAR\tt\nTARIFF\t-0.0123***\t-3.10\nBTM\t0.0040\t0.80'); page.click('text=Kirim ke Claude'); page.wait_for_timeout(300); beres(); page.click('text=Simpan sebagai tabel di Registri'); page.fill('#dialog-isi', 'Hasil CAR'); page.click('#dialog-ya'); page.wait_for_timeout(300); cek(page.evaluate("MAS_UI.proyek[0].registri.tabel[0].judul") == 'Hasil CAR', 'keluaran menjadi tabel')
    ke(f'#/proyek/{pid}/naskah');
    u = page.evaluate("(() => { const p = MAS_UI.proyek[0]; const u = p.unit.find(x => x.kunci==='intro'); MAS_UI.ui.unit[p.id]=u.id; MAS_UI.render(); return u.id })()"); page.wait_for_timeout(200); page.fill('[data-p$=".arahan"]', 'Tekankan pasar berkembang.'); page.click('text=Tulis dengan Claude'); ke('#/bank/tim'); beres()
    d = page.evaluate("(id) => { const u = MAS_UI.proyek[0].unit.find(x => x.id===id); return [u.draf, u.terpotong, u.kontrakVersi, u.dariClaude] }", u); cek('price exposed firms' in d[0].replace('\n', ' ') and not d[1] and d[2] == 1 and d[3], 'jawaban terpotong disambung otomatis walau halaman ditinggal'); cek('Tekankan pasar berkembang' in KIRIM[-1]['t'] and 'KONTRAK NASKAH v1' in KIRIM[-1]['t'], 'arahan dan kontrak ikut'); cek(page.evaluate('MAS_UI.rute[0]') == 'bank', 'halaman tidak berpindah')
    ke(f'#/proyek/{pid}/penilaian'); page.click('text=Nilai naskah dengan Claude'); beres(); cek('BELUM LAYAK' in isi(), 'penilaian'); cek(page.evaluate("(id) => MAS_UI.proyek[0].unit.find(x => x.id===id).temuan.some(t => t.kode==='penilai')", u), 'catatan penilai masuk temuan bagian')
    ke(f'#/proyek/{pid}/naskah'); page.wait_for_selector('text=Perbaiki dengan Claude'); page.click('text=Setujui dan lanjut'); page.wait_for_timeout(300); cek(page.evaluate("(id) => MAS_UI.proyek[0].unit.find(x => x.id===id).status", u) == 'final' and page.inner_text('#main h2') != 'Introduction', 'setujui dan lanjut')
    page.evaluate("MAS_UI.proyek[0].kartu.catatan='GAGALKAN'"); page.click('#main button:has-text("Tulis dengan Claude")'); page.wait_for_selector('#kerja-pakai:not([hidden])'); cek('Batas pemakaian' in page.inner_text('#kerja'), 'galat batas pemakaian jelas dan hasil sementara tersedia'); page.click('#kerja-pakai'); page.wait_for_timeout(300); page.evaluate("MAS_UI.proyek[0].kartu.catatan=''")
    ke(f'#/proyek/{pid}/output'); cek(not page.is_checked('[data-p="kartu.deklarasiAI"]'), 'pernyataan AI bawaan tidak tercentang'); page.check('[data-p="kartu.deklarasiAI"]'); page.wait_for_timeout(200); page.click('#main button:has-text("Unduh .docx") >> nth=0'); page.wait_for_timeout(1500); cek(UNDUH and UNDUH[-1][0].endswith('.docx') and UNDUH[-1][1][:2] == b'PK', 'unduh Word lewat downloads')
    import zipfile; x = zipfile.ZipFile(BytesIO(UNDUH[-1][1])).read('word/document.xml').decode(); cek('Declaration of generative AI' in x, 'pernyataan AI ada di Word')
    # pilihan model dan effort
    page.select_option('#pilih-model', 'claude-sonnet-5-6'); page.select_option('#pilih-effort', 'medium'); ke(f'#/proyek/{pid}/naskah'); page.evaluate("(id) => { MAS_UI.ui.unit[MAS_UI.proyek[0].id] = id; MAS_UI.render() }", u); page.wait_for_timeout(200); page.click('#main button:has-text("Tulis ulang dengan Claude")'); page.wait_for_timeout(100); beres()
    cek(KIRIM[-1]['o']['model'] == 'claude-sonnet-5-6' and KIRIM[-1]['o']['effort'] == 'medium' and KIRIM[-1]['o']['modelTier'] == 'default', 'model dan effort pilihan terkirim, juga saat menyambung'); cek('ditulis Sonnet 5.6, effort Medium' in isi() and 'Sonnet 5.6' in page.inner_text('#kerja-model'), 'model tercatat di bagian dan panel'); cek('Opus 5.6' in page.evaluate("(id) => MAS_UI.proyek[0].unit.find(x => x.id===id).riwayat[0].model", u), 'model draf lama ada di riwayat')
    page.select_option('#pilih-model', 'claude-fable-5-2'); page.click('#main button:has-text("Tulis ulang dengan Claude")'); page.wait_for_timeout(100); beres(); cek('Model pengganti' in page.inner_text('#kerja-model') and 'Model pengganti' in isi(), 'penggantian model diberitahukan'); page.screenshot(path='/tmp/m.png')
    page.select_option('#pilih-model', ''); page.select_option('#pilih-effort', ''); cek(page.evaluate('JSON.stringify(MAS_SAMBUNG.pilihan(true))') == '{"modelTier":"complex"}' and page.evaluate('JSON.stringify(MAS_SAMBUNG.pilihan(false))') == '{"modelTier":"default"}', 'mode otomatis dan tugas ringan')
    # gambar + sinkron
    page.evaluate("(u) => { const p = MAS_UI.proyek[0]; p.registri.gambar.push({id:'GBR-1', judul:'g', data:u}); MAS_UI.simpanP(p, true); }", 'data:image/png;base64,' + base64.b64encode(PNG).decode()); page.wait_for_timeout(4500)
    cek('Tersimpan di akun Claude' in page.inner_text('#awan'), 'status: ' + page.inner_text('#awan') + ' ' + str(page.get_attribute('#awan', 'title'))); cek(len(ASET) == 1, 'gambar disimpan sebagai aset')
    p2 = perangkat(b); p2.wait_for_function('MAS_UI.proyek.length === 1', timeout=15000); cek(p2.evaluate("(u) => MAS_UI.proyek[0].registri.gambar[0].data === u", 'data:image/png;base64,' + base64.b64encode(PNG).decode()), 'perangkat kedua menerima proyek dan gambar utuh')
    p2.wait_for_timeout(3500); n0 = len(DB)
    p2.evaluate("(() => { const p = MAS_UI.proyek[0]; p.judul = 'Dari HP'; MAS_UI.simpanP(p, true) })()"); p2.wait_for_timeout(3500)
    page.evaluate("(() => { const p = MAS_UI.proyek[0]; p.judul = 'Dari laptop'; MAS_UI.simpanP(p, true) })()"); page.wait_for_timeout(6500); j = sorted(page.evaluate("MAS_UI.proyek.map(p => p.judul)")); cek(j == ['Dari HP', 'Dari laptop (salinan perangkat ini)'], f'bentrok dua perangkat tidak menghilangkan data {j}')
    page.evaluate("MASStore.hapusProyek(MAS_UI.proyek.find(p => p.judul === 'Dari HP').id).then(() => { MAS_UI.proyek = MAS_UI.proyek.filter(p => p.judul !== 'Dari HP') })"); page.wait_for_timeout(3500); p2.evaluate('MAS_SAMBUNG.tarik()'); p2.wait_for_timeout(1500); cek(p2.evaluate("MAS_UI.proyek.map(p => p.judul)") == ['Dari laptop (salinan perangkat ini)'], 'hapus ikut di perangkat lain')
    # review manual tidak naik ke akun
    page.evaluate("(async () => { MAS_UI.ke('#/baru/review'); await new Promise(r=>setTimeout(r,300)); })()"); page.fill('[data-ui="rev.judul"]', 'RAHASIA'); page.select_option('[data-ui="rev.profil"]', 'rev-tf-ae'); page.wait_for_timeout(200); page.click('text=Buat proyek review'); page.wait_for_timeout(3800); cek(not any('RAHASIA' in json.dumps(v) for v in DB.values()), 'review manual tetap di perangkat')
    # PDF di versi artefak
    ctxpdf = glob.glob('/mnt/user-data/uploads/*.pdf')
    if ctxpdf:
        ke('#/bank/artikel')
        with page.expect_file_chooser() as fc: page.click('button:has-text("Unggah artikel")')
        fc.value.set_files(ctxpdf[0]); page.wait_for_selector('#main table.data', timeout=30000); cek(True, 'pdf.js berjalan di versi artefak')
    # instrumen kuesioner + Conclusion tanpa sitasi + referensi unik
    pa = page.evaluate("MAS_UI.proyek.find(x => x.jenis === 'artikel').id"); ke(f'#/proyek/{pa}/kartu'); cek(not page.locator('.tab a:has-text("Instrumen")').count(), 'tab Instrumen tidak muncul untuk event study')
    page.select_option('[data-p="kartu.metode"]', 'pls-sem'); page.wait_for_timeout(300); page.click('.tab a:has-text("Instrumen")'); page.wait_for_timeout(300); cek(page.locator('.langkah a:has-text("Instrumen")').count() == 1 and page.input_value('[data-ganti="gantiSkala"]') == '5' and 'Minimal 155' in isi(), 'tab Instrumen, skala 5, sampel minimum')
    from docx import Document
    d = Document(); [d.add_paragraph(x) for x in ['Measures and items'] + ['The scale items used a Likert format in this questionnaire study of vendors.'] * 25 + ['I believe that this online vendor is trustworthy.', 'This vendor keeps its promises to customers.', 'I trust the information this vendor provides.']]; d.save('/tmp/skala.docx')
    with page.expect_file_chooser() as fc: page.click('#main button:has-text("Unggah artikel")')
    fc.value.set_files('/tmp/skala.docx'); page.wait_for_selector('text=kata yang relevan diambil'); page.click('text=Susun instrumen dengan Claude'); page.wait_for_timeout(150); beres()
    cek('=== S1: skala' in KIRIM[-1]['t'] and 'RANCANGAN KUESIONER' in KIRIM[-1]['t'] and 'skala 5 titik' in KIRIM[-1]['t'].lower().replace('jawaban ', ''), 'sumber skala dan panduan ikut terkirim'); st = page.locator('table.data .lencana').all_inner_texts(); cek(st.count('dari sumber') == 3 and st.count('cek sumber') == 1 and st.count('butir baru') == 1, f'asal butir diperiksa {st}'); cek(page.locator('text=Perbaiki instrumen dengan Claude').count() == 1, 'tombol perbaiki'); page.screenshot(path='/tmp/ins1.png', full_page=True)
    page.click('text=Unduh lembar kertas'); page.wait_for_selector('#dialog-ya'); page.click('#dialog-ya'); page.wait_for_timeout(1200); x = zipfile.ZipFile(BytesIO(UNDUH[-1][1])).read('word/document.xml').decode(); cek('TR1' in x and 'Sangat setuju' in x and 'Trust' not in x, 'lembar kuesioner tanpa nama konstruk'); page.click('text=Unduh skrip Google Form'); page.wait_for_selector('#dialog-ya'); page.click('#dialog-ya'); page.wait_for_timeout(600); cek(b'FormApp.create' in UNDUH[-1][1], 'skrip Google Form'); page.click('text=Unduh templat data'); page.wait_for_timeout(600); cek(UNDUH[-1][0].endswith('.xlsx'), 'templat data'); page.click('text=Kirim tabel operasional'); page.wait_for_timeout(300); cek(page.evaluate("(i) => MAS_UI.proyek.find(x => x.id === i).registri.tabel.some(t => t.judul === 'Constructs, items, and sources')", pa), 'tabel operasional di Registri')
    r = page.evaluate("(i) => { const p = MAS_UI.proyek.find(x => x.id === i); const s = p.unit.find(u => u.kunci === 'simpulan'); const f = (u) => MAS_UI.teksPrompt(p, { x: 'draf', u: u.id }); return { c: MAS.rujukan.cakupan(p, MAS_UI.bank).map(x => x.u.kunci), pr: f(s), m: f(p.unit.find(u => u.kunci === 'metode')) } }", pa); cek('simpulan' not in r['c'] and 'TANPA sitasi' in r['pr'] and 'REFERENSI YANG BOLEH' not in r['pr'], 'Conclusion tanpa kuota dan tanpa daftar referensi'); cek('INSTRUMEN (skala 5' in r['m'], 'instrumen ikut ke bagian metode')
    page.evaluate("(i) => { const p = MAS_UI.proyek.find(x => x.id === i); p.rencanaRef = [{ kode: 'I', pertanyaan: 'a', boolean: 'b', status: 'belum' }, { kode: 'C', pertanyaan: 'c', boolean: 'd', status: 'belum' }]; MAS_UI.ke('#/proyek/' + i + '/referensi') }", pa); page.wait_for_timeout(300); cek('batch Scite 1 (I)' in isi() and 'Perkiraan Daftar Pustaka' in isi(), 'kode C hilang dari batch lama; penghitung unik tampil')
    ke('#/bank/artikel')
    # status Scopus referensi
    if os.path.exists(SJR):
        sebelum = page.evaluate("(() => { const p = MAS_UI.proyek.find(x => x.jenis === 'artikel'); return MAS.indeks.menyaring(p, MAS_UI.bank) })()"); cek(sebelum is False, 'tanpa daftar jurnal, saringan tidak membuat macet')
        pa = page.evaluate("MAS_UI.proyek.find(x => x.jenis === 'artikel').id"); ke(f'#/proyek/{pa}/referensi'); cek('belum diunggah' in isi(), 'peringatan daftar belum diunggah')
        with page.expect_file_chooser() as fc: page.click('#main button:has-text("Impor output Scite")')
        fc.value.set_files('/mnt/user-data/uploads/dde56d8f-Referensi_Scite_Article_A.docx'); page.wait_for_function("MAS_UI.bank.pustaka.length > 100"); ke('#/bank/pustaka')
        with page.expect_file_chooser() as fc: page.click('text=Unggah daftar SCImago')
        fc.value.set_files(SJR); page.wait_for_selector('text=SCImago 2025', timeout=20000); page.select_option('[data-ui="saringPustaka"]', 'bukan'); page.wait_for_timeout(300); cek('JHSS' in isi() and 'Energies' not in isi(), 'saring daftar menurut status'); page.screenshot(path='/tmp/i1.png'); page.select_option('[data-ui="saringPustaka"]', '')
        ke(f'#/proyek/{pa}/referensi'); page.screenshot(path='/tmp/i2.png'); q = "(i) => { const p = MAS_UI.proyek.find(x => x.id === i); const b = MAS_UI.bank; return { semua: MAS.rujukan.semua(p, b).length, pool: MAS.rujukan.pool(p, b), pr: MAS_UI.teksPrompt(p, { x: 'draf', u: p.unit.find(u => u.kunci === 'metode').id }) + MAS_UI.teksPrompt(p, { x: 'penilaian' }) + MAS_UI.teksPrompt(p, { x: 'ideasi' }) } }"
        r = page.evaluate(q, pa); cek(r['semua'] == 112 and 85 < len(r['pool']) < 100 and all(x['indeks']['s'] == 'scopus' for x in r['pool']), f"hanya Scopus yang lolos ({len(r['pool'])} dari {r['semua']})"); kunci = page.evaluate("MAS_UI.bank.pustaka.filter(x => x.indeks.s !== 'scopus').map(x => x.kunci)"); cek(not any(f'[{k}]' in r['pr'] for k in kunci) and f"[{r['pool'][0]['kunci']}]" in r['pr'], 'Claude tidak menerima referensi non-Scopus'); cek([x['indeks']['q'] for x in r['pool'][:20]].count('Q3') == 0, 'Q1 dan Q2 didahulukan')
        # sitasi non-Scopus di naskah
        page.evaluate("(i) => { const p = MAS_UI.proyek.find(x => x.id === i); const u = p.unit.find(u => u.kunci === 'metode'); const n = MAS_UI.bank.pustaka.find(x => x.indeks.s === 'bukan'); window.REF = n.id; u.draf = 'Prior work supports this (' + n.kunci + ').'; MAS.proyek.periksaUnit(p, u, MAS_UI.bank); MAS_UI.render() }", pa); ada = "(i) => MAS_UI.proyek.find(x => x.id === i).unit.find(u => u.kunci === 'metode').temuan.some(t => t.kode === 'bukan-scopus')"; cek(page.evaluate(ada, pa), 'sitasi non-Scopus masuk Temuan')
        rid = page.evaluate('REF'); page.select_option(f'select[data-x="{rid}"]', 'buku'); page.wait_for_timeout(400); page.check(f'input[data-ganti="izinRef"][data-x="{rid}"]'); page.wait_for_timeout(300); cek(not page.evaluate(ada, pa) and len(page.evaluate(q, pa)['pool']) == len(r['pool']) + 1, 'buku atau sumber resmi bisa diizinkan satu per satu')
        page.uncheck('[data-ganti="gantiSaring"]'); page.wait_for_timeout(300); cek(len(page.evaluate(q, pa)['pool']) == 112, 'saringan bisa dimatikan'); page.check('[data-ganti="gantiSaring"]'); page.wait_for_timeout(6000); cek('Tersimpan' in page.inner_text('#awan'), 'daftar jurnal ikut tersimpan di akun: ' + page.inner_text('#awan'))
        p4 = perangkat(b); p4.wait_for_function('MAS_UI.bank && MAS_UI.bank.sjr && MAS_UI.bank.pustaka.length > 100', timeout=30000); cek(p4.evaluate('MAS_UI.bank.sjr.n') > 30000, 'perangkat lain ikut menerima daftar dan label')
        cek(page.evaluate("MASStore.buatCadangan(true).then(d => !d.bank.sjr && d.bank.pustaka.some(r => r.indeksManual))"), 'cadangan tetap ringan dan menyimpan label'); cek(page.evaluate("MASStore.pulihkan ? MASStore.muatBank().then(b => !!b.sjr) : false"), 'daftar di perangkat tidak hilang setelah cadangan')
        ke('#/bank/artikel')
    pages = [('naskah', f'#/proyek/{pid}/naskah')]; page.reload(); page.wait_for_selector('body.tersambung'); page.wait_for_timeout(500); cek(page.input_value('#pilih-model') == '', 'pilihan model bertahan setelah muat ulang'); cek(page.evaluate('MAS_UI.rute.join("/")') == 'bank/artikel', 'posisi halaman bertahan setelah muat ulang')
    for n, h in [('beranda', '#/beranda'), ('ideasi', f'#/proyek/{pid}/ideasi'), ('kontrak', f'#/proyek/{pid}/kontrak'), ('naskah', f'#/proyek/{pid}/naskah')]:
        p3 = page
    b.close()
print('\nGAGAL:' if galat else '\nSEMUA LULUS', *galat, sep='\n')
