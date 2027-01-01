"""Uji Dokumen Panduan di versi Claude. Argumen: folder berisi 'panduan uji 2027.pdf' dan 'templat proposal scan.pdf'."""
import json, re, base64, sys
from playwright.sync_api import sync_playwright
DIR = sys.argv[1] if len(sys.argv) > 1 else '/tmp'; R = __file__.rsplit('/', 1)[0]; STUB = re.search(r"STUB = r'''(.*?)'''", open(R + '/browser_sambung.py').read(), re.S).group(1); galat = []; DB = {}; KIRIM = []; UNDUH = []
def cek(k, p): print(('OK   ' if k else 'GAGAL ') + str(p)[:300]); galat.append(p) if not k else None
SCAN = 'TEMPLAT PROPOSAL\nA. RINGKASAN (maksimal 300 kata)\nB. PENDAHULUAN (maksimal 1200 kata)\nB.1 Latar Belakang: uraikan urgensi\nB.2 Peta Jalan\nC. METODE (maksimal 1500 kata)\nD. JADWAL\nHuruf Times New Roman 12, spasi 1,5, margin 4, 3, 3, 3 cm. Sitasi sistem nomor.'
JWB = '''===MULAI===
## Umum
- nama | Penelitian Internal Universitas Contoh 2027
- penyelenggara | Lembaga Penelitian Universitas Contoh
- tahun | 2027
## Skema
- tidak ada
## Tampilan
- bentuk | formulir | D2 h1
- font | Times New Roman | D2 h1
- ukuran | 12 | D2 h1
- spasi | 1,5 | D2 h1
- margin | 4, 3, 3, 3 | D2 h1
- sitasi | Vancouver | D2 h1
## Susunan
- BAB | RINGKASAN | 300 | D2 h1
- BAB | PENDAHULUAN | 1200 | D2 h1
- SUB | Latar Belakang | - | Uraikan urgensi | D2 h1
- SUB | Peta Jalan | - | - | D2 h1
- BAB | METODE | 1500 | D2 h1
- BAB | JADWAL | - | D2 h1
## Anggaran
- pagu | 20000000 | D1 h3
- kategori | Honorarium | 30 | D1 h3
- kategori | Bahan dan pengumpulan data | 50 | D1 h3
- kategori | Publikasi | 20 | D1 h3
- dilarang | Membeli laptop, printer, atau pulsa | laptop; printer; pulsa | D1 h3
## Aturan
- syarat | Ketua minimal Asisten Ahli dan memiliki ID SINTA | - | D1 h2
- syarat | Tim paling banyak 7 orang | - | D1 h2
- jadwal | Usulan dikirim paling lambat 28 Februari 2027 | 2027-02-28 | D1 h2
- ai | Penggunaan AI wajib dinyatakan di lampiran | - | D1 h2
- b1 | Penelitian yang melibatkan responden wajib memiliki izin etik | - | D1 h2
## Tidak jelas
- tidak ada
===SELESAI==='''
def sample(i, o):
    t = i if isinstance(i, str) else i[-1]['content']; KIRIM.append((t, o))
    return {'text': SCAN if t.startswith('Salin semua teks') else JWB, 'truncated': False}
def pydb(op, p, d):
    if op == 'get': return DB.get(p)
    if op == 'set': DB[p] = d
    if op == 'del': DB.pop(p, None)
    if op == 'list': return [[k.split('/')[-1], v] for k, v in list(DB.items()) if k.rsplit('/', 1)[0] == p]
with sync_playwright() as pw:
    b = pw.chromium.launch(); page = b.new_context(viewport={'width': 1300, 'height': 950}).new_page(); page.on('console', lambda m: galat.append('console: ' + m.text) if m.type == 'error' and 'Failed to load' not in m.text else None); page.on('pageerror', lambda e: galat.append('pageerror: ' + str(e))); page.route('**fonts.g**', lambda r: r.abort())
    page.expose_function('pySample', sample); page.expose_function('pyDb', pydb); page.expose_function('pyAset', lambda n: 'a1'); page.expose_function('pyUnduh', lambda n, s: UNDUH.append((n, base64.b64decode(s)))); page.add_init_script(STUB); page.goto('http://localhost:8766/index.html'); page.wait_for_selector('body.tersambung')
    isi = lambda: page.inner_text('#main'); ke = lambda h: (page.evaluate('(h) => MAS_UI.ke(h)', h), page.wait_for_timeout(500)); q = lambda js: page.evaluate('() => { const S = MAS_UI; const x = S.bank.panduan[0]; return ' + js + ' }')
    def tutup(): page.wait_for_selector('#kerja-tutup:not([hidden])', timeout=20000); page.click('#kerja-tutup'); page.wait_for_timeout(300)
    asal = q('JSON.stringify(S.bank.templat)'); page.click('#nav a:has-text("Dokumen Panduan")'); page.wait_for_timeout(400)
    with page.expect_file_chooser() as fc: page.click('[data-a="panduanBaru"]')
    fc.value.set_files([DIR + '/panduan uji 2027.pdf', DIR + '/templat proposal scan.pdf']); page.wait_for_selector('#dialog-ya', timeout=20000); cek('1 dari 1 halaman berupa gambar' in page.inner_text('dialog'), 'scan dikenali dan ditanyakan dulu'); page.click('#dialog-ya'); page.wait_for_timeout(2500)
    cek(q('x.dokumen.length') == 2 and q('x.dokumen[0].fungsi.length') == 5 and q('x.dokumen[1].fungsi[0]') == 'format' and 'Honorarium | 30%' in q('S.bank.teksPanduan[x.dokumen[0].id]') and 'PENDAHULUAN' in q('S.bank.teksPanduan[x.dokumen[1].id]'), 'PDF teks dan PDF scan terbaca, kegunaan ditebak')
    page.click('[data-a="bagianPanduan"]'); page.fill('#dialog-isi', 'Etik penelitian'); page.click('#dialog-ya'); page.wait_for_timeout(400); page.locator('[data-a="fungsiDok"][data-f="b1"]').first.click(); page.wait_for_timeout(300); page.screenshot(path='/tmp/pd1.png', full_page=True)
    page.click('[data-a="bacaPanduan"]'); tutup(); pr = KIRIM[-1][0]; cek('b1: Etik penelitian' in pr and '[[hal 3]]' in pr and 'DOKUMEN 2' in pr, 'permintaan memuat kegunaan, halaman, dan kedua dokumen'); cek(q('x.butir.length') == 5 and q('x.butir.filter((b) => b.ragu).length') == 1 and '1 angka tidak ditemukan' in isi(), 'hasil tampil; angka yang salah ditandai'); cek(q('S.bank.templat.length') == len(json.loads(asal)), 'sebelum disetujui belum ada yang berubah')
    page.fill('[data-bk="panduan.0.butir.1.isi"]', 'Tim paling banyak 3 orang'); page.fill('[data-bk="panduan.0.nama"]', 'Penelitian Internal 2027'); page.wait_for_timeout(600); page.screenshot(path='/tmp/pd2.png', full_page=True); page.click('[data-a="pasangPanduan"]'); page.wait_for_timeout(600); cek('terpasang' in isi() and q('x.setuju'), 'lini baru dipasang')
    ke('#/beranda'); cek('+ Penelitian Internal 2027' in isi(), 'lini tampil di Beranda'); page.click('[data-a="baruLini"]'); page.wait_for_timeout(500); cek('Memakai panduan' in isi() and page.input_value('[data-ui="baru.bahasa"]') == 'id', 'proyek baru memakai lini'); page.screenshot(path='/tmp/pd3.png', full_page=True); page.fill('[data-ui="baru.judul"]', 'Uji lini'); page.click('[data-a="buatProyek"]'); page.wait_for_timeout(700)
    pid = q('S.proyek[S.proyek.length - 1].id'); pq = lambda js: page.evaluate('(i) => { const p = MAS_UI.proyek.find((z) => z.id === i); return ' + js + ' }', pid); cek(pq('p.unit.filter((u) => u.level === 1).map((u) => u.judul).join()') == 'RINGKASAN,PENDAHULUAN,METODE,JADWAL' and pq('p.keuangan.skema').startswith('skema-'), 'susunan dan skema RAB mengikuti panduan'); cek('Ketentuan AI di panduan ini' in isi(), 'ketentuan AI tampil di tahap kerja')
    ke(f'#/proyek/{pid}/kartu'); cek('Tim paling banyak 3 orang' in isi() and '28 Feb 2027' in isi() and 'ETIK PENELITIAN' in isi().upper(), 'daftar periksa, tenggat, dan bagian buatan sendiri'); page.locator('[data-p^="panduanCek."]').first.check(); page.wait_for_timeout(600); ke(f'#/proyek/{pid}/kartu'); cek('1 dari 4' in isi(), 'centang tersimpan'); page.screenshot(path='/tmp/pd4.png', full_page=True)
    ke(f'#/proyek/{pid}/keuangan'); page.click('[data-a="tambahRAB"]'); page.wait_for_timeout(300); page.fill('[data-p="keuangan.rab.0.uraian"]', 'Laptop'); page.fill('[data-p="keuangan.rab.0.volume"]', '1'); page.fill('[data-p="keuangan.rab.0.harga"]', '21000000'); page.keyboard.press('Tab'); page.wait_for_timeout(900); ke(f'#/proyek/{pid}/keuangan'); s = isi(); cek('melebihi pagu' in s and 'tidak boleh dibiayai' in s and 'melebihi batas 30%' in s, 'RAB diperiksa terhadap panduan'); page.screenshot(path='/tmp/pd5.png', full_page=True)
    ke(f'#/proyek/{pid}/output'); page.click('#main [data-a="eksporUtama"]'); page.wait_for_timeout(2500); cek(bool(UNDUH), 'Word terunduh'); open('/tmp/pd.docx', 'wb').write(UNDUH[-1][1]) if UNDUH else None
    # lini yang sudah ada
    ke('#/bank/dokumen'); page.select_option('[data-bk="panduan.0.tujuan"]', 'ada'); page.wait_for_timeout(300); page.select_option('[data-bk="panduan.0.tujuan"]', 'baru'); page.wait_for_timeout(600); page.reload(); page.wait_for_selector('body.tersambung'); page.wait_for_timeout(800); ke('#/bank/dokumen'); cek('Penelitian Internal 2027' in isi() and q('x.butir.length') == 5, 'tetap ada setelah dimuat ulang'); cek(any('b-panduan' in k for k in DB), 'ikut tersimpan di akun')
    page.click('[data-a="bukaPanduan"]'); page.wait_for_timeout(300); page.set_viewport_size({'width': 390, 'height': 800}); page.wait_for_timeout(400); lb = page.evaluate('document.documentElement.scrollWidth'); cek(lb <= 395, f'tidak melebar di HP ({lb})'); page.screenshot(path='/tmp/pd6.png')
    page.click('[data-a="hapusPanduan"]'); page.click('#dialog-ya'); page.wait_for_timeout(700); cek(page.evaluate('MAS_UI.bank.panduan.length') == 0 and page.evaluate('(i) => !!MAS_UI.proyek.find((z) => z.id === i).unit.length', pid), 'dilepas, proyek tetap utuh')
print('\nSEMUA LULUS' if not galat else '\nGAGAL:\n ' + '\n '.join(map(str, galat))); sys.exit(1 if galat else 0)
