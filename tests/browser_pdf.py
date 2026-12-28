"""Uji naskah review dari PDF + OCR (Playwright). Jalankan: python3 -m http.server 8765 & python3 tests/browser_pdf.py
PDF contoh dibuat dengan reportlab: nomor baris kontinu, header berulang, watermark miring; versi scan = gambar halamannya."""
import os, sys, subprocess, glob
from playwright.sync_api import sync_playwright
from reportlab.pdfgen import canvas
from PIL import Image
BASE = 'http://localhost:8765/index.html'; OUT = '/tmp/smoke'; os.makedirs(OUT, exist_ok=True); galat = []
def cek(k, m):
    print(('OK   ' if k else 'GAGAL ') + m)
    if not k: galat.append(m)
K = 'Trade policy uncertainty affects regional banks through several'; L = 'channels that differ across markets and across listed firms.'
isi = ['Tariff Shocks and Regional Banks', '', 'Abstract', 'This study examines tariff shocks and regional banks in Indonesia', 'with an event study of daily stock returns.', 'Keywords: tariff; banks; event study', '', '1. Introduction'] + [K, L] * 10 + ['', '2. Results', 'The average abnormal return is 0.012 and is statistically signif-', 'icant at the five percent level.'] + [K, L] * 12 + ['', 'Disclosure statement', 'No potential conflict of interest was reported by the authors.']
def buat(jalur, polos=False):
    c = canvas.Canvas(jalur, pagesize=(595, 842)); n = 0; per = 26
    for h in range(0, len(isi), per):
        c.setFont('Times-Roman', 10); c.drawString(90, 805, 'Manuscript submitted to Applied Economics'); c.drawCentredString(297, 30, str(h // per + 1)); y = 760
        if not polos: c.saveState(); c.setFont('Helvetica', 60); c.setFillGray(.88); c.translate(297, 420); c.rotate(50); c.drawCentredString(0, 0, 'For Peer Review'); c.restoreState()
        for t in isi[h:h + per]:
            if t:
                n += 1; c.setFont('Times-Roman', 9); c.drawRightString(70, y, str(n)); c.setFont('Times-Bold' if len(t) < 34 and not t.startswith('Key') else 'Times-Roman', 12); c.drawString(90, y, t)
            y -= 26
        c.showPage()
    c.save()
buat('/tmp/uji.pdf'); buat('/tmp/uji_polos.pdf', True); [os.remove(x) for x in glob.glob('/tmp/uji_s-*')]
subprocess.run(['pdftoppm', '-r', '150', '-gray', '/tmp/uji_polos.pdf', '/tmp/uji_s'], check=True); g = [Image.open(x) for x in sorted(glob.glob('/tmp/uji_s-*'))]; g[0].save('/tmp/uji_scan.pdf', save_all=True, append_images=g[1:], resolution=150)
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 1400, 'height': 900}); ctx.grant_permissions(['clipboard-read', 'clipboard-write']); page = ctx.new_page(); page.add_locator_handler(page.locator('#dialog-ya'), lambda: page.click('#dialog-ya')); luar = []
    page.route('**/js/kunci.js', lambda r: r.fulfill(body='window.MAS_GERBANG=Promise.resolve(true);', content_type='text/javascript')); page.route('**fonts.googleapis**', lambda r: r.abort())
    page.on('request', lambda r: luar.append(r.url) if r.url.startswith('http') and 'localhost' not in r.url and 'fonts.g' not in r.url else None)
    page.on('pageerror', lambda e: galat.append('pageerror: ' + str(e))); page.on('dialog', lambda d: d.accept())
    page.goto(BASE + '#/baru/review'); page.wait_for_selector('text=Buat proyek review'); page.fill('[data-ui="rev.judul"]', 'PDF X'); page.select_option('[data-ui="rev.profil"]', 'rev-tf-ae'); page.wait_for_timeout(300); page.click('text=Buat proyek review'); page.wait_for_selector('text=Mode lembar kerja manual')
    def buka(f):
        with page.expect_file_chooser() as fc: page.click('[data-a="reviewBerkas"]')
        fc.value.set_files(f)
    naskah = lambda: page.locator('[data-p="review.naskah"]').input_value()
    buka('/tmp/uji.pdf'); page.wait_for_selector('text=nomor baris dikenali'); t = naskah()
    cek('For Peer' not in t and 'Manuscript submitted' not in t, 'watermark dan header dibuang'); cek('significant at the five' in t and '0.012' in t, 'kata terpenggal disambung, angka utuh')
    cek('\n1. Introduction\n' in t and '\n2. Results\n' in t, 'judul bagian berdiri sendiri'); cek(all(not x.strip().isdigit() for x in t.split('\n')), 'nomor baris tidak bocor')
    m = page.inner_text('#main'); cek('3 kata kunci' in m and 'Abstrak 18 kata' in m and 'perkiraan' in m, 'cek kepatuhan dari PDF')
    cek('Trade policy' not in (page.inner_text('.prompt') if page.locator('.prompt').count() else ''), 'alur Claude mati: naskah tidak masuk prompt')
    page.check('[data-p="review.modeAI"]'); page.wait_for_timeout(300); page.click('[data-a="salinReview"]'); page.wait_for_timeout(300); c = page.evaluate('navigator.clipboard.readText()')
    cek('[p.1 l.' in c and 'CATATAN SUMBER NASKAH' in c and '[p.' not in naskah(), 'lokasi hanya ada di prompt')
    # scan: peringatan, batal, lalu OCR
    buka('/tmp/uji_scan.pdf'); page.wait_for_selector('text=tampaknya hasil scan (berupa gambar)'); cek(naskah().strip() == '', 'scan: teks kosong + peringatan')
    page.click('[data-a="ocrNaskah"]'); page.wait_for_selector('[data-a="batalOcr"]'); page.click('[data-a="batalOcr"]'); page.wait_for_selector('[data-a="ocrNaskah"]', timeout=60000); cek(naskah().strip() == '', 'OCR bisa dibatalkan')
    page.click('[data-a="ocrNaskah"]'); page.wait_for_selector('text=berasal dari OCR', timeout=120000); t = naskah(); page.screenshot(path=OUT + '/review_ocr.png', full_page=True)
    cek('Trade policy uncertainty affects regional banks' in t and '0.012' in t and 'Manuscript submitted' not in t, 'OCR membaca naskah'); cek('nomor baris dikenali' in page.inner_text('#main'), 'OCR: nomor baris dipisahkan'); open(OUT + '/ocr.txt', 'w').write(t)
    open('/tmp/rusak.pdf', 'w').write('bukan pdf'); buka('/tmp/rusak.pdf'); page.wait_for_selector('text=PDF tidak bisa dibuka'); cek(len(naskah()) > 500, 'PDF rusak tidak menghapus naskah')
    cek(not luar, f'tidak ada permintaan ke situs lain {luar[:2]}')
    b.close()
print('\n'.join(galat) if galat else 'SEMUA LULUS'); sys.exit(1 if galat else 0)
