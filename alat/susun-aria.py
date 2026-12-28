"""Menyusun js/data/aria.js dari panduan/aria-v6/*.md.
Jalankan dari folder repo setiap kali instruksi diubah: python3 alat/susun-aria.py"""
import json, re, pathlib
R = pathlib.Path(__file__).resolve().parent.parent; S = R / 'panduan' / 'aria-v6'
baca = lambda n: (S / n).read_text(encoding='utf-8')
tanpa_kepala = lambda t: re.sub(r'\A---\n.*?\n---\n', '', t, flags=re.S)
rapi = lambda t: re.sub(r'\n-{3,}\s*(?=\n|$)', '', re.sub(r'\n\*ARIA v6[^\n]*\*\s*$', '', t.strip())).strip()
utama = tanpa_kepala(baca('ARIA_v6_Project_Instructions.md'))
bag = {m[1]: rapi(m[0]) for m in re.finditer(r'^## (\d+)\. .*?(?=^## \d+\. |\Z)', utama, re.S | re.M)}
sub = {m[1]: rapi(m[0]) for m in re.finditer(r'^### (7\.\d) .*?(?=^### 7\.\d |^## |\Z)', utama, re.S | re.M)}
an = tanpa_kepala(baca('ARIA_skill_analisis.md'))
huruf = {m[1]: rapi(m[0]) for m in re.finditer(r'^## ([A-J])\. .*?(?=^## [A-J]\. |\Z)', an, re.S | re.M)}
cara = rapi(re.search(r'^## CARA KERJA.*?(?=^## PAKET)', an, re.S | re.M)[0]); paket = rapi(re.search(r'^## PAKET.*?(?=^## A\. )', an, re.S | re.M)[0])
gm = tanpa_kepala(baca('ARIA_skill_godmode.md'))
ide = rapi(re.search(r'^## UJI IDE.*?(?=^## UJI NOVELTY)', gm, re.S | re.M)[0]); nov = rapi(re.search(r'^## UJI NOVELTY.*?(?=^## PENUTUP)', gm, re.S | re.M)[0])
A = dict(versi='6.0', bagian=bag, tulis=sub, tulisUmum=rapi(re.search(r'^## 7\. .*?(?=^### 7\.1)', utama, re.S | re.M)[0]), analisis=huruf, analisisCara=cara, analisisPaket=paket, ujiIde=ide, ujiNovelty=nov,
         qc=rapi(tanpa_kepala(baca('ARIA_skill_qc.md'))), hibah=rapi(baca('ARIA_ringkas_hibah.md')), buku=rapi(baca('ARIA_ringkas_buku.md')))
assert len(bag) == 12 and len(sub) == 6 and len(huruf) == 10, (list(bag), list(sub), list(huruf))
out = '/* DIBUAT OTOMATIS oleh alat/susun-aria.py dari panduan/aria-v6. Jangan disunting langsung. */\n(function (root) { root.MAS_ARIA = ' + json.dumps(A, ensure_ascii=False, indent=1) + ';\n})(typeof window !== \'undefined\' ? window : globalThis);\n'
(R / 'js' / 'data' / 'aria.js').write_text(out, encoding='utf-8'); print('aria.js', len(out), 'karakter')
