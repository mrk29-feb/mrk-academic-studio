"""Uji alur penuh di browser (Playwright). Jalankan dari folder repo:
   python3 -m http.server 8765 &   lalu   python3 tests/browser_smoke.py
Gerbang sandi dilewati dengan rute tiruan khusus uji."""
import sys, os, json, time
from playwright.sync_api import sync_playwright
BASE = 'http://localhost:8765/index.html'
UP = '/mnt/user-data/uploads/'
OUT = '/tmp/smoke'; os.makedirs(OUT, exist_ok=True)
galat = []
def cek(kondisi, pesan):
    print(('OK   ' if kondisi else 'GAGAL ') + pesan)
    if not kondisi: galat.append(pesan)
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(accept_downloads=True, viewport={'width': 1400, 'height': 900}); page = ctx.new_page(); page.add_locator_handler(page.locator('#dialog-ya'), lambda: page.click('#dialog-ya'))
    page.route('**/js/kunci.js', lambda r: r.fulfill(body='window.MAS_GERBANG=Promise.resolve(true);window.MAS_GERBANG_KELUAR=()=>{};', content_type='text/javascript'))
    page.on('console', lambda m: galat.append('console: ' + m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    page.on('pageerror', lambda e: galat.append('pageerror: ' + str(e)))
    page.route('**fonts.googleapis**', lambda r: r.abort()); page.goto(BASE); page.wait_for_selector('#nav a')
    cek('Beranda' in page.inner_text('#main'), 'beranda tampil')
    # tim
    page.goto(BASE + '#/bank/tim'); page.click('text=+ Tambah anggota'); page.wait_for_timeout(300)
    page.fill('[data-bk="tim.0.nama"]', 'Muhammad Ramadhani Kesuma, S.E., M.M., BKP.'); page.fill('[data-bk="tim.0.nip"]', '199003292024061001'); page.wait_for_timeout(600)
    # pustaka global: impor scite
    page.goto(BASE + '#/bank/pustaka')
    with page.expect_file_chooser() as fc: page.click('text=Impor output Scite (.docx/.txt)')
    fc.value.set_files(UP + 'dde56d8f-Referensi_Scite_Article_A.docx'); page.wait_for_selector('text=Hasil impor terakhir', timeout=15000)
    cek('112' in page.inner_text('#main'), 'impor Scite: 112 karya unik')
    # proyek riset baru
    page.goto(BASE + '#/baru/riset'); page.fill('[data-ui="baru.judul"]', 'Konektivitas Maritim Kalimantan Timur'); page.click('.chip >> text=Muhammad'); page.click('text=Buat proyek'); page.wait_for_selector('text=Lima konsep dari Claude')
    cek('RISET HIBAH PRO' in page.inner_text('#main'), 'ideasi memakai Project RISET HIBAH PRO')
    page.fill('[data-p="ideasi.jawaban"]', '===MULAI===\n### KANDIDAT 1\nJudul: Maritime Connectivity AHP Stakeholder Kalimantan\nRumusan masalah: x\n### KANDIDAT 2\nJudul: Alternatif\n===SELESAI==='); page.click('text=Urai konsep'); page.wait_for_selector('text=Pilih konsep ini', state='attached')
    page.on('dialog', lambda d: d.accept())
    page.locator('[data-a="pilihKandidat"]').first.evaluate('(e) => e.click()'); page.wait_for_timeout(300)
    # referensi: setujui saran
    url = page.url; pid = url.split('/proyek/')[1].split('/')[0]
    page.goto(BASE + f'#/proyek/{pid}/referensi'); page.wait_for_timeout(300)
    btn = page.locator('button[data-a="tambahKePool"]'); n = btn.count(); cek(n > 0, f'saran referensi dari Pustaka Global ({n})')
    if n: page.click('summary:has-text("Saran lain")')
    for i in range(min(5, n)): page.locator('button[data-a="tambahKePool"]').first.click(); page.wait_for_timeout(150); page.click('summary:has-text("Saran lain")') if page.locator('summary:has-text("Saran lain")').count() and not page.locator('button[data-a="tambahKePool"]').first.is_visible() else None
    # registri
    page.goto(BASE + f'#/proyek/{pid}/registri'); page.fill('[data-ui="tempelTabel"]', 'Simpul\tSkor\nBalikpapan\t0.8984\nMaloy\t0.5807'); page.fill('[data-ui="judulTabel"]', 'Skor kesiapan'); page.click('text=Tambah dari tempelan'); page.wait_for_timeout(300)
    page.click('text=+ Nilai'); page.wait_for_timeout(200); page.fill('[data-p="registri.nilai.0.label"]', 'Skor kesiapan Balikpapan'); page.fill('[data-p="registri.nilai.0.nilai"]', '0,8984')
    page.click('text=+ Placeholder'); page.wait_for_timeout(200); page.fill('[data-p="registri.gambar.0.judul"]', 'Peta simpul')
    page.click('text=+ Rekomendasi'); page.wait_for_timeout(200); page.fill('[data-p="registri.rekomendasi.0.judul"]', 'Kumpulkan muatan'); page.wait_for_timeout(500)
    cek('T1' in page.inner_text('#main'), 'tabel registri T1')
    # naskah: tempel jawaban terpotong lalu lanjutan
    page.goto(BASE + f'#/proyek/{pid}/naskah'); page.wait_for_selector('text=Salin prompt draf')
    sel = page.locator('[data-ui^="tempel."]')
    sel.fill('===MULAI===\nKalimantan Timur berada pada koridor BIMP-EAGA — namun belum ada layanan langsung. Penelitian ini akan dilakukan di Balikpapan dengan skor 0.8984 dan 0.7777 menurut data.\n\n[TABEL T1]\n\n[GAMBAR GBR-1]\n\nDi era globalisasi, konektivitas penting')
    page.click('text=Terima sebagai draf'); page.wait_for_timeout(400)
    t = page.inner_text('#main'); cek('terpotong' in t, 'deteksi jawaban terpotong'); cek('Tanda pisah panjang' in t, 'lint tanda pisah'); cek('0.7777 tidak ditemukan' in t, 'angka asing terdeteksi')
    page.locator('[data-ui^="tempel."]').fill('konektivitas penting bagi daerah. Kalimat lanjutan selesai.\n===SELESAI==='); page.click('button:has-text("Tambahkan di akhir draf")'); page.wait_for_timeout(300)
    cek('Kalimat lanjutan selesai' in page.locator('textarea.teks').input_value(), 'sambung lanjutan')
    page.locator('button:has-text("Catat dan lanjut")').first.click(); page.evaluate("document.querySelector('#dialog-ya').click()"); page.wait_for_timeout(300); cek(page.locator('.temuan.dilewati').count() >= 1, 'catat dan lanjut')
    # tahap → akhir
    page.select_option('select[data-ganti="gantiTahap"]', 'akhir'); page.wait_for_timeout(500)
    # output: ekspor laporan
    page.goto(BASE + f'#/proyek/{pid}/output'); page.wait_for_selector('text=Unduh .docx')
    with page.expect_download() as dl: page.click('button:has-text("Unduh .docx") >> nth=0')
    dl.value.save_as(OUT + '/laporan.docx'); cek(os.path.getsize(OUT + '/laporan.docx') > 5000, 'unduh laporan .docx')
    page.click('text=Pratinjau sampul'); page.wait_for_timeout(600)
    # policy brief
    page.click('text=+ Versi audiens'); page.wait_for_timeout(400)
    page.locator('[data-ui^="tempelPB."]').fill('===MULAI===\n# Muatan Dulu, Dermaga Kemudian\n## Ringkasan Eksekutif\nTeks.\n## Batas Klaim\nTidak kausal.\n===SELESAI==='); page.click('details[open] >> text=Terima'); page.wait_for_timeout(300)
    with page.expect_download() as dl: page.click('details[open] >> button:has-text("Unduh .docx")')
    dl.value.save_as(OUT + '/pb.docx'); cek(os.path.getsize(OUT + '/pb.docx') > 5000, 'unduh policy brief')
    page.fill('[data-p="poster"]', '## Judul\nMuatan Dulu\n## Latar\n- satu\n## Metode\n- AHP\n## Temuan\n- 0,8984\n## Rekomendasi\n- R-1\n## Kontak\nemail'); page.wait_for_timeout(500)
    page.click('text=Render poster (A3, PNG)'); page.wait_for_selector('#pratPoster img', timeout=15000); cek(True, 'render poster')
    with page.expect_download() as dl: page.click('text=Unduh formulir + surat pernyataan (.docx)')
    dl.value.save_as(OUT + '/hki.docx'); cek(os.path.getsize(OUT + '/hki.docx') > 4000, 'unduh HKI')
    # turunan artikel
    page.click('text=Buat artikel Scopus'); page.wait_for_selector('text=Lima konsep dari Claude'); cek('Titik awal: laporan' in page.inner_text('#main') and 'TITIK AWAL: LAPORAN' in page.evaluate("MAS_UI.teksPrompt(MAS_UI.p(), { x: 'ideasi' })"), 'turunan: ideasi dari laporan')
    page.goto(BASE + f'#/proyek/{pid}/keuangan'); page.click('text=+ Item'); page.wait_for_timeout(200)
    page.fill('[data-p="keuangan.rab.0.uraian"]', 'Kertas HVS A4'); page.fill('[data-p="keuangan.rab.0.harga"]', '55000'); page.keyboard.press('Tab'); page.wait_for_timeout(400)
    page.fill('[data-ui="tempelNota"]', 'tanggal\tno_bukti\turaian\tvolume\tsatuan\tharga_satuan\tjumlah\tvendor\n2026-04-02\tN-01\tKertas HVS 80gr\t2\trim\t56000\t112000\tToko A'); page.click('text=Tambahkan transaksi'); page.wait_for_timeout(300)
    n_spj = page.evaluate("MAS_UI.p() ? MAS_UI.p().keuangan.spj.length : -1"); cek(n_spj == 1, f'SPJ dari nota ({n_spj}, ui={page.evaluate("JSON.stringify(MAS_UI.ui.tempelNota||null)")[:60]})')
    with page.expect_download() as dl: page.click('text=Unduh SPJ .xlsx')
    dl.value.save_as(OUT + '/spj.xlsx'); cek(os.path.getsize(OUT + '/spj.xlsx') > 3000, 'unduh SPJ xlsx')
    page.goto(BASE + f'#/proyek/{pid}/temuan'); page.wait_for_timeout(400); cek('Pemeriksaan seluruh proyek' in page.inner_text('#main'), 'temuan global')
    page.screenshot(path=OUT + '/temuan.png', full_page=False)
    # artikel baru + naskah screenshot
    page.goto(BASE + '#/baru/artikel'); page.click('text=Buat proyek'); page.wait_for_selector('text=Lima konsep dari Claude')
    aid = page.url.split('/proyek/')[1].split('/')[0]
    page.goto(BASE + f'#/proyek/{aid}/naskah'); page.wait_for_timeout(400); page.screenshot(path=OUT + '/naskah.png')
    page.goto(BASE + f'#/proyek/{aid}/output')
    with page.expect_download() as dl: page.click('button:has-text("Unduh .docx")')
    dl.value.save_as(OUT + '/artikel.docx')
    # buku
    page.goto(BASE + '#/baru/buku'); page.click('text=Buat proyek'); page.wait_for_selector('text=Prompt ideasi'); bid = page.url.split('/proyek/')[1].split('/')[0]
    page.goto(BASE + f'#/proyek/{bid}/outline'); page.fill('[data-p="outlineJawaban"]', '===MULAI===\nBAB 1 | Fondasi Keputusan | membuka | apa itu keputusan\n- A. Konsep\n- B. Sejarah\nBAB 2 | Analitik | lanjut | bagaimana\n- A. Model\n===SELESAI==='); page.click('text=Terapkan ke bagian'); page.wait_for_timeout(500)
    cek('Fondasi Keputusan' in page.inner_text('#main'), 'struktur buku dari outline')
    # review (profil T&F: mode lembar kerja manual)
    page.goto(BASE + '#/baru/review'); page.wait_for_selector('text=Buat proyek review'); page.fill('[data-ui="rev.judul"]', 'AE X'); page.select_option('[data-ui="rev.profil"]', 'rev-tf-ae'); page.wait_for_timeout(300); page.click('text=Buat proyek review'); page.wait_for_selector('text=Mode lembar kerja manual')
    cek(page.locator('select[data-p^="review.jawabQ"]').count() == 11, 'review: 11 pertanyaan Core Requirements')
    page.fill('[data-p="review.mayor"]', '1. Clear.'); page.click('text=Susun laporan'); page.wait_for_timeout(300); cek('Clear.' in page.locator('[data-p="review.laporan"]').input_value(), 'review: susun laporan')
    # scribo
    page.goto(BASE + '#/scribo'); page.fill('[data-ui="scribo.teks"]', 'In today\'s world, markets react — strongly. The moderating role matters.'); page.click('text=Periksa ulang'); page.wait_for_timeout(300)
    cek('Tanda pisah' in page.inner_text('#main'), 'SCRIBO lint'); page.screenshot(path=OUT + '/scribo.png')
    # cadangan
    page.goto(BASE + '#/cadangan')
    with page.expect_download() as dl: page.click('text=Cadangkan (dengan gambar)')
    dl.value.save_as(OUT + '/cad.json'); d = json.load(open(OUT + '/cad.json')); cek(len(d['proyek']) >= 4 and len(d['bank']['pustaka']) == 112, 'cadangan berisi proyek & pustaka')
    page.goto(BASE + '#/beranda'); page.wait_for_timeout(300); page.screenshot(path=OUT + '/beranda.png')
    b.close()
print('\n'.join(galat) if galat else 'SEMUA LULUS')
sys.exit(1 if galat else 0)
