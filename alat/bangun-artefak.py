"""Membangun versi Claude (artefak) dari kode yang sama. Hasil: folder tujuan berisi berkas siap terbit.
Jalankan dari folder repo: python3 alat/bangun-artefak.py /tmp/artefak"""
import pathlib, re, shutil, sys
R = pathlib.Path(__file__).resolve().parent.parent; T = pathlib.Path(sys.argv[1]).resolve()
if T.exists(): shutil.rmtree(T)
(T / 'css').mkdir(parents=True); shutil.copy(R / 'css/studio.css', T / 'css')
for f in (R / 'js').rglob('*'):
    n = f.relative_to(R).as_posix()
    if f.is_dir() or n == 'js/kunci.js' or '/tesseract/' in n: continue
    if n.endswith('.mjs'): n = n[:-4] + '.js'
    if not re.search(r'\.(js|md|txt)$', n): n += '.txt'
    (T / n).parent.mkdir(parents=True, exist_ok=True); shutil.copy(f, T / n)
# layanan artefak menolak JavaScript yang memuat karakter kendali mentah; tulis sebagai \\xNN (nilainya sama)
for f in T.rglob('*.js'):
    s = f.read_text(encoding='utf-8', newline=''); b = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]', lambda m: '\\x%02x' % ord(m[0]), s)
    if b != s: assert not re.search(r'\\[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]', s); f.write_text(b, encoding='utf-8', newline=''); print('dirapikan:', f.name)
h = (R / 'index.html').read_text(encoding='utf-8')
h = re.sub(r'\?v=[\d.]+', '', h); h = h.replace('<script src="js/kunci.js"></script>', '<script>window.MAS_ARTEFAK = true;</script>'); h = re.sub(r'<meta name="robots"[^>]*>\n', '', h)
h = h.replace('<script src="js/data/profil.js"></script>', '<script src="js/data/profil.js"></script>\n<script src="js/data/aria.js"></script>')
assert (T / 'js/data/aria.js').exists(), 'jalankan alat/susun-aria.py dulu'
shutil.copytree(R / 'panduan/aria-v6', T / 'panduan/aria-v6')
h = h.replace('</title>', '</title>\n<meta name="claude:search" content="Studio penulisan akademik: ide riset, kontrak naskah, referensi Scite, olah data (Stata, EViews, SmartPLS, SPSS), penulisan artikel Scopus, laporan riset dan PKM, buku akademik, review artikel, penilaian naskah, ekspor Word, RAB dan SPJ.">', 1)
(T / 'index.html').write_text(h, encoding='utf-8')
fs = [f for f in T.rglob('*') if f.is_file()]; print(len(fs), 'berkas,', round(sum(f.stat().st_size for f in fs) / 1e6, 1), 'MB')
