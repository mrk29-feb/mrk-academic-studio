"""Uji alur buku ajar + rencana referensi (Playwright). Jalankan: python3 -m http.server 8765 & python3 tests/browser_buku_ajar.py"""
import os, sys
from playwright.sync_api import sync_playwright
BASE = 'http://localhost:8765/index.html'; OUT = '/tmp/smoke'; os.makedirs(OUT, exist_ok=True); galat = []
def cek(k, m):
    print(('OK   ' if k else 'GAGAL ') + m)
    if not k: galat.append(m)
SCITE = '''B1.2. What are the core assumptions of multiple linear regression estimated by OLS?
The classical assumptions include linearity and homoscedasticity (Gujarati & Porter, 2009). Violations bias inference (Wooldridge, 2016).
References:
Gujarati, D. N., & Porter, D. C. (2009). Basic econometrics. McGraw-Hill Education, 5(1), 1-922. https://doi.org/10.1000/basic.2009
Wooldridge, J. M. (2016). Introductory econometrics: A modern approach. Cengage Learning, 6(1), 1-789. https://doi.org/10.1000/intro.2016'''
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(accept_downloads=True, viewport={'width': 1400, 'height': 900}); ctx.grant_permissions(['clipboard-read', 'clipboard-write']); page = ctx.new_page(); page.add_locator_handler(page.locator('#dialog-ya'), lambda: page.click('#dialog-ya'))
    page.route('**/js/kunci.js', lambda r: r.fulfill(body='window.MAS_GERBANG=Promise.resolve(true);', content_type='text/javascript')); page.route('**fonts.googleapis**', lambda r: r.abort())
    page.on('pageerror', lambda e: galat.append('pageerror: ' + str(e))); page.on('dialog', lambda d: d.accept())
    page.goto(BASE + '#/baru/buku'); page.wait_for_selector('text=Buat proyek'); page.fill('[data-ui="baru.judul"]', 'Statistika Terapan'); page.select_option('[data-ui="baru.jenisBuku"]', 'ajar'); page.fill('[data-ui="baru.jumlahBab"]', '2')
    cek(page.locator('.chip >> text=Statistika Terapan / Lab Statistik').count() == 1, 'bidang baru tersedia')
    page.click('button:has-text("Buat proyek")'); page.wait_for_selector('text=Prompt ideasi'); pid = page.url.split('/proyek/')[1].split('/')[0]
    page.goto(BASE + f'#/proyek/{pid}/outline'); page.wait_for_selector('text=Salin prompt')
    cek('Teknik analisis' in page.inner_text('.prompt'), 'prompt struktur buku ajar')
    page.fill('[data-p="outlineJawaban"]', '===MULAI===\nBAB 1 | Regresi Linear Berganda | OLS | SPSS 27; EViews 13\nBAB 2 | SEM-PLS | PLS-SEM | SmartPLS 4\n===SELESAI==='); page.click('text=Terapkan ke bagian'); page.wait_for_timeout(600)
    cek(page.locator('.chip.pilih >> text=SPSS 27').count() >= 1, 'perangkat per bab dari outline')
    page.goto(BASE + f'#/proyek/{pid}/referensi'); page.wait_for_selector('text=Rencana referensi')
    page.fill('[data-p="rencanaJawaban"]', '===MULAI===\n### B1.2\nPertanyaan: What are the core assumptions of multiple linear regression estimated by OLS?\nBoolean: ("multiple regression" OR OLS) AND assumption*\n### B1.5\nPertanyaan: How should regression output be interpreted?\nBoolean: regression AND interpret*\n===SELESAI==='); page.click('text=Terapkan rencana'); page.wait_for_timeout(400)
    cek(page.locator('text=Salin batch Scite 1').count() == 1, 'batch Scite tersedia')
    page.click('text=Salin batch Scite 1'); page.wait_for_timeout(200); cek('B1.2.' in page.evaluate('navigator.clipboard.readText()'), 'isi batch berkode')
    open('/tmp/scite_b12.txt', 'w').write(SCITE)
    with page.expect_file_chooser() as fc: page.locator('button[data-kode="B1.2"][data-a="imporScite"]').click()
    fc.value.set_files('/tmp/scite_b12.txt'); page.wait_for_timeout(800)
    cek(page.evaluate("MAS_UI.p().rencanaRef.find(x=>x.kode==='B1.2').status") == 'diimpor', 'impor per kode menandai rencana')
    # batal pilih berkas: tombol harus bisa diklik lagi
    with page.expect_file_chooser() as fc: page.locator('button[data-kode="B1.5"][data-a="imporScite"]').click()
    page.wait_for_timeout(500); page.evaluate("window.dispatchEvent(new Event('focus'))"); page.wait_for_timeout(1300)
    cek(not page.locator('button[data-kode="B1.5"][data-a="imporScite"]').is_disabled(), 'tombol impor aktif lagi setelah batal')
    # tempel hasil langsung
    page.locator('button[data-kode="B1.5"][data-a="bukaTempelScite"]').click(); page.fill('[data-ui="tempelScite.B1_5"]', SCITE.replace('B1.2.', 'B1.5.')); page.click('text=Proses tempelan B1.5'); page.wait_for_timeout(500)
    cek(page.evaluate("MAS_UI.p().rencanaRef.find(x=>x.kode==='B1.5').status") == 'diimpor', 'tempel hasil Scite per kode')
    cek(page.locator('text=B1.2').count() >= 1 and 'kurang' in page.inner_text('#main'), 'peta cakupan tampil')
    # naskah: pilih referensi & kasus dengan dataset
    u = page.evaluate("MAS_UI.p().unit.find(x=>x.kodeRef==='B1.2').id"); page.evaluate(f"MAS_UI.ui.unit={{}};MAS_UI.ui.unit['{pid}']='{u}'")
    page.goto(BASE + f'#/proyek/{pid}/naskah'); cek(page.evaluate(f"MAS_UI.p().unit.find(x=>x.id==='{u}').refPilih.length") > 0, 'impor langsung memilihkan referensi'); page.click('summary:has-text("Referensi bagian ini")'); page.click('button:has-text("Pilih otomatis")'); page.wait_for_timeout(300)
    cek(page.evaluate(f"MAS_UI.p().unit.find(x=>x.id==='{u}').refPilih.length") == 2, 'pilih referensi otomatis')
    page.click('button:has-text("Salin prompt draf")'); page.wait_for_timeout(200); cek('Temuan (Scite B1.2)' in page.evaluate('navigator.clipboard.readText()'), 'prompt draf membawa referensi terpilih')
    k = page.evaluate("MAS_UI.p().unit.find(x=>x.jenisSub==='kasus' && x.nomorBab===1).id"); page.evaluate(f"MAS_UI.ui.unit['{pid}']='{k}'"); page.goto(BASE + f'#/proyek/{pid}/kartu'); page.goto(BASE + f'#/proyek/{pid}/naskah'); page.wait_for_selector('text=Dataset bab 1')
    page.locator('[data-ui^="tempel."]').fill('===MULAI===\nKasus penjualan.\n\n[DATASET]\nY\tX1\tX2\n10.5\t2\t3\n11.2\t3\t4\n12.9\t4\t4\n[/DATASET]\n\n[GAMBAR GBR-1.1]\nTampilan Variable View SPSS\n===SELESAI==='); page.click('text=Terima sebagai draf'); page.wait_for_timeout(500)
    cek(page.evaluate("MAS_UI.p().registri.tabel.some(t=>t.jenis==='dataset'&&t.bab===1)"), 'dataset diambil dari jawaban'); cek(page.evaluate("MAS_UI.p().registri.gambar.some(g=>g.id==='GBR-1.1')"), 'placeholder gambar didaftarkan')
    with page.expect_download() as dl: page.click('text=Unduh dataset .xlsx')
    dl.value.save_as(OUT + '/dataset.xlsx'); cek(os.path.getsize(OUT + '/dataset.xlsx') > 2000, 'unduh dataset')
    # kebutuhan tabel & gambar dari jawaban Claude
    kn = page.evaluate("MAS_UI.p().unit.find(x=>x.jenisSub==='konsep' && x.nomorBab===2).id"); page.evaluate(f"MAS_UI.ui.unit['{pid}']='{kn}'"); page.goto(BASE + f'#/proyek/{pid}/kartu'); page.goto(BASE + f'#/proyek/{pid}/naskah'); page.wait_for_selector('text=Terima sebagai draf')
    page.locator('[data-ui^="tempel."]').fill('===MULAI===\nPLS-SEM memakai model pengukuran dan struktural.\n\n[TABEL BARU: Perbandingan CB-SEM dan PLS-SEM | tujuan, asumsi, ukuran sampel]\n| Aspek | CB-SEM | PLS-SEM |\n|---|---|---|\n| Tujuan | konfirmasi | prediksi |\n[/TABEL]\n\n[TABEL BARU: Hasil outer loading | output SmartPLS outer loadings]\n\n[GAMBAR BARU: Model jalur penelitian | konstruk X1, X2 ke Y]\n\nPembahasan lanjut.\n===SELESAI==='); page.click('text=Terima sebagai draf'); page.wait_for_timeout(500)
    reg = page.evaluate("(()=>{const r=MAS_UI.p().registri;return [r.tabel.filter(t=>t.kebutuhan!=null).map(t=>[t.id,t.baris.length]), r.gambar.filter(g=>g.kebutuhan!=null).map(g=>g.id)]})()")
    cek(len(reg[0]) == 2 and reg[0][0][1] == 2 and reg[0][1][1] == 0 and len(reg[1]) == 1, f'kebutuhan tabel/gambar didaftarkan {reg}')
    cek(page.locator('text=Tabel & gambar bagian ini').count() >= 1 and page.locator('text=2 menunggu').count() >= 1, 'panel tabel & gambar bagian ini ' + str([page.locator('text=Tabel & gambar bagian ini').count(), page.locator('text=2 menunggu').count()]))
    tid = reg[0][1][0]; page.fill(f'[data-ui="isiTabel.{tid}"]', 'Indikator\tLoading\nX1.1\t0.812\nX1.2\t0.774'); page.click(f'button[data-a="pratinjauTabelId"][data-x="{tid}"]'); page.wait_for_timeout(300); page.click(f'button[data-a="isiTabelId"][data-x="{tid}"]'); page.wait_for_timeout(300)
    cek(page.evaluate(f"MAS_UI.p().registri.tabel.find(t=>t.id==='{tid}').baris.length") == 3, 'isi tabel lewat panel')
    import base64; open('/tmp/gbr.png', 'wb').write(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='))
    gid = reg[1][0]
    with page.expect_file_chooser() as fc: page.click(f'button[data-a="unggahGambarId"][data-x="{gid}"]')
    fc.value.set_files('/tmp/gbr.png'); page.wait_for_timeout(600)
    cek(page.evaluate(f"!!MAS_UI.p().registri.gambar.find(g=>g.id==='{gid}').data"), 'unggah gambar lewat panel')
    page.goto(BASE + f'#/proyek/{pid}/registri'); page.wait_for_timeout(300); cek(page.locator('text=Menunggu diisi').count() == 1, 'kartu menunggu di registri')
    page.goto(BASE + f'#/proyek/{pid}/output')
    with page.expect_download() as dl: page.click('button:has-text("Unduh .docx") >> nth=0')
    dl.value.save_as(OUT + '/buku_ajar.docx'); cek(os.path.getsize(OUT + '/buku_ajar.docx') > 5000, 'ekspor buku ajar')
    import zipfile; xml = zipfile.ZipFile(OUT + '/buku_ajar.docx').read('word/document.xml').decode('utf8')
    cek('Perbandingan CB-SEM dan PLS-SEM' in xml and 'Hasil outer loading' in xml and 'Model jalur penelitian' in xml and 'X1.1' in xml, 'tabel & gambar masuk naskah Word ' + str(['Perbandingan CB-SEM dan PLS-SEM' in xml, 'Hasil outer loading' in xml, 'Model jalur penelitian' in xml, 'X1.1' in xml]))
    # templat: jenis bisa diubah
    page.goto(BASE + '#/bank/templat'); page.wait_for_timeout(300); page.locator('[data-a="pilihTemplat"]').first.click(); page.wait_for_timeout(200)
    page.select_option('[data-ganti="jenisTemplat"]', 'buku'); page.wait_for_timeout(300)
    page.goto(BASE + '#/baru/buku'); page.wait_for_timeout(300); cek(page.locator('[data-ui="baru.target"] option').count() >= 2, 'templat yang jenisnya diubah muncul di pilihan penerbit')
    page.screenshot(path=OUT + '/buku_ajar.png')
    b.close()
print('\n'.join(galat) if galat else 'SEMUA LULUS'); sys.exit(1 if galat else 0)
