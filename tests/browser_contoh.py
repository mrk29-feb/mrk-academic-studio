"""Satu artikel penuh dari ide sampai Word dengan tiruan Claude dan Scite.
   python3 alat/bangun-artefak.py <folder> && (cd <folder> && python3 -m http.server 8766 &) ; python3 tests/browser_contoh.py [pls-sem|regresi|panel|gmm|event-study|ahp|kualitatif|bibliometrik] [scite]"""
import sys, re, zipfile, base64, itertools
from io import BytesIO
from playwright.sync_api import sync_playwright
METODE = sys.argv[1] if len(sys.argv) > 1 else 'pls-sem'; PAKAI_SCITE = 'scite' in sys.argv; SJR = '/home/claude/uji-sjr/scimagojr 2025.csv'; PANGGIL = []; RUSAK = {}; BASE = 'http://localhost:8766/index.html'; galat = []; DB = {}; UNDUH = []; KIRIM = []
def cek(k, p):
    print(('OK   ' if k else 'GAGAL ') + p); galat.append(p) if not k else None
SEM = METODE == 'pls-sem'; TINJAUAN = METODE in ('bibliometrik', 'slr'); TANPA = TINJAUAN or METODE in ('ahp', 'kualitatif')
VAR = [('Perceived authenticity', 'PA'), ('Institutional trust', 'IT'), ('Cost shifting', 'CS'), ('Participation intention', 'PI')] if SEM else [('Board independence', 'BIND'), ('Leverage', 'LEV'), ('Firm size', 'SIZE'), ('Tobin Q', 'TQ')]
HIP = ['H1 (+): Perceived authenticity raises participation intention | signaling theory', 'H2 (+): Institutional trust raises participation intention | social exchange theory', 'H3 (-): Cost shifting lowers participation intention | equity theory', 'H4 (+): Institutional trust mediates the effect of perceived authenticity on participation intention | social exchange theory'] if SEM else ['H1 (+): Board independence raises Tobin Q | agency theory', 'H2 (-): Leverage lowers Tobin Q | trade-off theory', 'H3 (+): Firm size raises Tobin Q | resource view']
TABEL = {'Measurement model': '\tOuter loading\tCronbachs alpha\tComposite reliability (rho_c)\tAverage variance extracted (AVE)\nPA\t0.812\t0.846\t0.891\t0.671\nIT\t0.834\t0.861\t0.905\t0.704\nCS\t0.791\t0.823\t0.878\t0.643\nPI\t0.845\t0.872\t0.913\t0.724', 'Structural model': '\tOriginal sample (O)\tSample mean (M)\tStandard deviation (STDEV)\tT statistics (|O/STDEV|)\tP values\nPA -> PI\t0.312\t0.315\t0.061\t5.115\t0.000\nIT -> PI\t0.274\t0.276\t0.058\t4.724\t0.000\nCS -> PI\t-0.041\t-0.040\t0.058\t0.707\t0.480\nPA -> IT -> PI\t0.118\t0.119\t0.031\t3.806\t0.000'} if SEM else {'Descriptive statistics': 'Variable\tMean\tStd. Dev.\nTQ\t1.482\t0.913\nBIND\t0.412\t0.108\nLEV\t0.476\t0.201\nSIZE\t14.832\t1.527', 'Regression results': 'Variable\tCoefficient\tStd. Error\tt-Statistic\tProb.\nBIND\t0.284\t0.071\t4.000\t0.000\nLEV\t-0.153\t0.049\t-3.122\t0.002\nSIZE\t0.018\t0.021\t0.857\t0.392'}
if TANPA:
    HIP = []; VAR = [] if METODE != 'ahp' else [('Cost criterion', 'COST'), ('Risk criterion', 'RISK')]
    TABEL = {'ahp': {'Criteria weights': 'Criterion\tWeight\tRank\nCost\t0.284\t2\nRisk\t0.412\t1\nAccess\t0.304\t3', 'Consistency': 'Matrix\tLambda max\tCR\nCriteria\t3.018\t0.016'}, 'kualitatif': {'Informants': 'Group\tNumber\nSellers\t14\nBuyers\t11', 'Themes': 'Theme\tInformants\nTrust\t18\nCost\t12'}, 'bibliometrik': {'Documents by year': 'Year\tDocuments\n2022\t84\n2023\t112', 'Top sources': 'Source\tDocuments\nJournal A\t37\nJournal B\t29'}}['bibliometrik' if TINJAUAN else METODE]
ANGKA = '0.312' if SEM else {'kualitatif': '18', 'bibliometrik': '112', 'slr': '112'}.get(METODE, '0.284')
NAMA = ['Anderson', 'Baker', 'Castillo', 'Dietrich', 'Eriksson', 'Fernandez', 'Grunert', 'Hartmann', 'Ibrahim', 'Jansen', 'Kowalski', 'Lindqvist', 'Moreau', 'Nakamura', 'Oliveira', 'Petrov', 'Quinn', 'Rahman', 'Schneider', 'Tanaka', 'Urbina', 'Vasquez', 'Whitfield', 'Xiao', 'Yilmaz', 'Zhang']
no = itertools.count(1); TOPIK = ['authentic signals', 'institutional trust', 'cost burdens', 'household participation', 'public programs', 'measurement quality', 'bootstrap inference', 'policy design']
def scite(prompt):
    """Jawaban Scite tiruan: 4 artikel baru per pertanyaan, format seperti Scite Assistant."""
    out = []; ref = []
    for kode, q in re.findall(r'^([A-Z]\d*)\. (.+)$', prompt, re.M):
        out.append(f'{kode}. {q}')
        for _ in range(4):
            n = next(no); a, b2 = NAMA[n % 26], NAMA[(n * 7 + 3) % 26]; th = 2012 + n % 13; t = TOPIK[n % 8]
            out.append(f'Evidence on {t} links the program context to stronger responses among participants ({a} & {b2}, {th}).'); ref.append(f'{a}, A. B., & {b2}, C. ({th}). How {t} shape behaviour: evidence from sample {n}. Journal of Business Research, {n}(2), {n}-{n+14}. https://doi.org/10.1016/j.jbusres.{th}.{1000+n}')
    return '\n'.join(out) + '\n\nReferences:\n' + '\n'.join(ref)
RENC = lambda ks: '===MULAI===\n' + '\n'.join(f'### {k}\nPertanyaan: What drives {TOPIK[i % 8]} in public programs?\nLebih umum: What explains {TOPIK[i % 8]}?\nBoolean: ("{TOPIK[i % 8]}" OR signal*) AND ("public program*")' for i, k in enumerate(ks)) + '\n===SELESAI==='
KAL = {
 'umum': ['Public programs depend on voluntary participation, and participation depends on how residents read the intentions of the sponsor{c}.', 'Prior work treats this decision as a response to price, although residents also weigh who asks and why{c}.', 'This distinction matters because a program can be affordable and still fail to attract residents.', 'Studies in several regions report that residents respond to visible commitments rather than to general statements{c}.', 'The evidence remains scattered across disciplines, and few studies place the competing explanations in one model{c}.', 'Our approach joins these explanations and compares them within the same sample.', 'The setting suits the question because the sponsor changed the program rules while the service itself stayed the same.', 'Residents therefore faced the same service under a different account of its purpose{c}.'],
 'metode': ['We tested the model with {m}, which suits the structure of the data{c}.', 'The sample covers 384 respondents who had used the service in the past year.', 'We adapted the measures from earlier studies and checked their wording in a pilot{c}.', 'Following common guidance, indicator loadings should exceed 0.70 and the average variance extracted should exceed 0.50{c}.', 'We assessed discriminant validity with a cut-off of 0.85 and a more liberal threshold of 0.90{c}.', 'Significance rests on 5,000 bootstrap subsamples and 95% confidence intervals.'],
 'hasil_sem': ['The outer loadings range from 0.791 to 0.845, which is above the 0.70 threshold.', 'Every construct has an average variance extracted above 0.50.', 'The path from perceived authenticity to participation intention is positive and significant (β = 0.312, t = 5.115, p < 0.001), which supports H1.', 'Institutional trust also has a positive and significant association with participation intention (β = 0.274, p < 0.001), in line with H2.', 'Cost shifting shows no significant effect on participation intention (β = −0.041, p = 0.480), so H3 is not supported.', 'The indirect effect through institutional trust is positive and significant (β = 0.118, t = 3.806), which supports H4.'],
 'hasil_reg': ['Board independence has a positive and significant coefficient (β = 0.284, p < 0.001), which supports H1.', 'Leverage has a negative and significant coefficient (β = −0.153, p = 0.002), which supports H2.', 'Firm size does not have a significant effect on Tobin Q (β = 0.018, p = 0.392), so H3 is not supported.', 'The mean value of Tobin Q is 1.482 with a standard deviation of 0.913.'],
 'diskusi': ['The first result agrees with the view that credible signals change behaviour{c}.', 'One reading is that residents use the sponsor\'s record to judge the program{c}.', 'The expected negative effect of cost did not appear, a pattern that earlier studies also report in settings with small fees{c}.', 'A plausible explanation is that the amount stayed below the level that residents notice{c}.', 'For managers, the finding suggests that evidence of commitment deserves more attention than discounts.']}
KAL['hasil_tanpa'] = {'ahp': ['Risk carries the largest weight (0.412).', 'Cost follows with a weight of 0.284.', 'The consistency ratio is 0.016, below the 0.10 limit.', 'Experts agree on the order of the criteria.'], 'kualitatif': ['We interviewed 14 sellers and 11 buyers.', 'Trust appears in the accounts of 18 informants.', 'Cost appears in the accounts of 12 informants.', 'Sellers and buyers describe the same events in different terms.'], 'bibliometrik': ['The number of documents rose from 84 in 2022 to 112 in 2023.', 'Journal A leads with 37 documents.', 'Journal B follows with 29 documents.', 'The themes move from price toward trust.']}.get('bibliometrik' if TINJAUAN else METODE)
RINGKAS = 'Judul: Why Residents Join: Authentic Signals and Trust in Public Programs\nPertanyaan riset: What moves residents to participate?\nCelah: No study joins the explanations.\nMetode: ' + METODE + '\n' + ('Hipotesis awal:\n' + '\n'.join('- ' + h.split('|')[0].strip() for h in HIP) + '\nVariabel kontrol: none, because the design holds the setting constant.' if HIP else 'Data: described in full.')
def uji_konsep(ke):
    st = 'PERLU DIPERKUAT' if ke == 1 else 'KUAT'; asp = re.findall(r'^- (.+?) \| <1 sampai 5>', KIRIM[-1], re.M)
    return f'===MULAI===\n## Status\n{st}\n## Alasan\nDinilai ketat.\n## Syarat\n- Celahnya nyata | lulus | disebut\n- DOI lengkap | nanti | belum | lengkapi\n## Nilai\n' + '\n'.join(f'- {a} | {3 if ke == 1 and k == 0 else 4} | terlihat pada rumusan mekanisme di konsep | tambah pembanding' for k, a in enumerate(asp)) + '\n## Studi terdekat\n- Lee, 2021 | X | https://doi.org/10.1000/x | beda teori\n## Putuskan sekarang\n1. Tentukan jumlah sampel\n## Tahap berikutnya\n- Referensi | Lengkapi DOI\n===SELESAI==='
def perkuat(): return '===MULAI===\n## Perubahan\n- Kebaruan | lama | baru\n## Batas\n- tidak ada\n## Ringkasan yang diperkuat\n' + RINGKAS + '\n===SELESAI==='
def draf(t):
    kunci = re.findall(r'^- \[([^\]]+)\]', t, re.M); BAGIAN.append((t, kunci)); it = itertools.cycle(kunci or ['']); j = SEKARANG[0]
    dasar = {'abstrak': None, 'metode': KAL['metode'], 'hasil': KAL['hasil_tanpa' if TANPA else 'hasil_sem' if SEM else 'hasil_reg'], 'robust': KAL['hasil_tanpa' if TANPA else 'hasil_reg'][:2], 'diskusi': KAL['diskusi']}.get(j, KAL['umum'])
    if j == 'abstrak': return '===MULAI===\n' + ' '.join(['This study examines why residents join public programs.', 'We use survey data and a structural model.', 'Authentic signals and trust raise participation, whereas cost has no clear effect.', 'The findings guide sponsors who plan similar programs.']) + '\n===SELESAI==='
    if j == 'katakunci': return '===MULAI===\nauthenticity; trust; participation; public programs; cost\n===SELESAI==='
    if j == 'simpulan': return '===MULAI===\nResidents join public programs when they find the sponsor credible.\n\nSponsors should show evidence of commitment early. Future studies can follow residents over time.\n===SELESAI==='
    n = max(len(kunci), 4); par = []; k = 0
    for _ in range(max(3, n // 3 + 1)):
        par.append(' '.join(s.format(c=f' ({next(it)})' if kunci else '', m='partial least squares' if SEM else 'panel regression') for s in (dasar[(k + i) % len(dasar)] for i in range(4)))); k += 4
        if j in ('hasil', 'robust') and k >= len(dasar): break
    if j == 'hasil': par += [f'[TABEL T{i+1}]' for i in range(len(TABEL))] + [f'Guidance on these thresholds follows earlier work ({x}).' for x in kunci]
    return '===MULAI===\n' + '\n\n'.join(par) + '\n===SELESAI==='
BAGIAN = []; SEKARANG = ['']; UJI = [0]
def sample(inp, opts):
    t = inp if isinstance(inp, str) else inp[0]['content']; KIRIM.append(t); j = SEKARANG[0]
    if j == 'ideasi': r = '===MULAI===\n### KANDIDAT 1\nJudul: Why Residents Join: Authentic Signals and Trust in Public Programs\nPertanyaan riset: What moves residents to participate?\nCelah: No study joins the explanations.\nMetode (kode): ' + METODE + '\nMetode kualitatif (kode): ' + ('dokumen' if METODE == 'kualitatif' else 'tidak ada') + '\n### REKOMENDASI\nNomor: 1\nAlasan: kuat\n===SELESAI==='
    elif j == 'perkuat': r = perkuat()
    elif j == 'uji': UJI[0] += 1; r = uji_konsep(UJI[0])
    elif j == 'kontrak': r = '===MULAI===\n## Celah riset\nNo study joins the explanations in one model.\n## Kebaruan\nA single test of competing accounts.\n## Hipotesis\n' + '\n'.join(HIP) + '\n## Istilah baku\nparticipation intention\n## Variabel\n| Variabel | Singkatan | Definisi & satuan | Arti nilai tinggi | Sumber |\n|---|---|---|---|---|\n' + '\n'.join(f'| {a} | {b} | skala | tinggi | survei |' for a, b in VAR) + '\n===SELESAI==='
    elif j == 'rencana': r = RENC(re.findall(r'\b([A-Z]\d+)\b', ' '.join(x.split('|')[0] for x in t.split('BAGIAN DAN KODENYA')[1].split('KETENTUAN')[0].split('\n') if x.startswith('- '))))
    elif j == 'penilaian': r = '===MULAI===\n## Status\nLAYAK DENGAN PERBAIKAN\n## Alasan\nArgumen runtut.\n## Syarat gagal\n- tidak ada\n## Nilai\n- Celah dan kebaruan | 4 | paragraf 2 | -\n## Wajib diperbaiki\n1. [Introduction] Pertegas celah.\n===SELESAI==='
    else: r = draf(t)
    return {'text': r, 'truncated': False}
STUB = re.search(r"STUB = r'''(.*?)'''", open(__file__.replace('browser_contoh', 'browser_sambung')).read(), re.S).group(1)
STUB += '''; { const lama = window.claude.use; window.claude.use = async (n) => (n === 'mcp' ? (window.PAKAI_SCITE ? { callTool: async (s, t, i) => { const r = await window.pyMcp(s, t, i || {}); if (r.galat) throw Object.assign(new Error(r.pesan || r.galat), { code: r.galat, retryable: !!r.ulang, retryAfterMs: 50 }); return { content: [], payload: r }; } } : null) : lama(n)); }'''
APA = {}
def pymcp(server, alat, i):
    PANGGIL.append((server, alat, i))
    if alat == 'manage_subscription': return {'plan': 'premium', 'limit': 250, 'remaining': 250 - len(PANGGIL), 'resets_at': '2027-01-18T00:00:00+00:00'}
    if alat == 'bibliography': return {'format': 'apa', 'found': len(i['dois']), 'notFound': [], 'content': '\n'.join(APA[d] for d in i['dois'])}
    n_ = len([1 for x in PANGGIL if x[1] == 'search_literature'])
    if n_ == RUSAK.get('ke'): return {'galat': 'tool_error', 'pesan': 'monthly limit reached'}
    if n_ == 4: return {'galat': 'server_unavailable', 'ulang': True}
    hits = []; sedikit = n_ == 2
    for k in range(i['limit']):
        n = next(no); a, b2, c = NAMA[n % 26], NAMA[(n * 7 + 3) % 26], NAMA[(n * 11 + 5) % 26]; th = 2012 + n % 14; buruk = k % 5 == 4 or (sedikit and k > 0); j = 'jurnal ekonomi abal nusantara' if buruk else ['journal of business research', 'sustainability', 'current issues in tourism'][k % 3]; d = ('10.3390/su' if j == 'sustainability' else '10.1016/j.x') + str(10000 + n); jd = f'How {TOPIK[n % 8]} shape behaviour: evidence from sample {n}'
        hits.append({'doi': d, 'title': jd, 'authors': [{'authorName': f'Ann {a}'}, {'authorName': f'Bob {b2}'}, {'authorName': f'Cy {c}'}], 'journal': j, 'year': th, 'volume': str(n), 'issue': '2', 'page': f'{n}-{n + 14}', 'abstract': 'This paper studies programs. The results show that trust raises participation. We discuss limits.', 'tally': {'supporting': 3, 'contrasting': 1, 'mentioning': 9}, 'fulltextStatus': 'excerpted', 'fulltextExcerpts': ['Trust has a significant effect on participation in public programs across regions and groups.'], **({'editorialNotices': [{'status': 'retracted', 'noticeDoi': 'x'}]} if k == 1 else {})})
        APA[d] = f'{a}, A., {b2}, B., {c}, C., & Dvorak, D. ({th}). {jd}. *{j.title()}*, *{n}*(2), {n}-{n + 14}. https://doi.org/{d}'
    return {'total': 5000, 'count': len(hits), 'hits': hits}
def pydb(op, p, d):
    if op == 'get': return DB.get(p)
    if op == 'set': DB[p] = d
    if op == 'del': DB.pop(p, None)
    if op == 'list': return [[k.split('/')[-1], v] for k, v in DB.items() if k.rsplit('/', 1)[0] == p]
with sync_playwright() as pw:
    b = pw.chromium.launch(); page = b.new_context(viewport={'width': 1400, 'height': 900}, permissions=['clipboard-read', 'clipboard-write']).new_page()
    page.on('console', lambda m: galat.append('console: ' + m.text) if m.type == 'error' and 'Failed to load' not in m.text else None); page.on('pageerror', lambda e: galat.append('pageerror: ' + str(e))); page.route('**fonts.g**', lambda r: r.abort())
    page.expose_function('pySample', sample); page.expose_function('pyDb', pydb); page.expose_function('pyAset', lambda n: 'a1'); page.expose_function('pyUnduh', lambda n, s: UNDUH.append((n, base64.b64decode(s)))); page.expose_function('pyMcp', pymcp); page.add_init_script(('window.PAKAI_SCITE = true;' if PAKAI_SCITE else '') + STUB); page.goto(BASE); page.wait_for_selector('body.tersambung')
    ke = lambda h: (page.evaluate('(h) => MAS_UI.ke(h)', h), page.wait_for_timeout(250)); isi = lambda: page.inner_text('#main'); q = lambda js: page.evaluate('(i) => { const p = MAS_UI.proyek.find((x) => x.id === i); const R = MAS.rujukan; const bank = MAS_UI.bank; return ' + js + ' }', pid)
    def beres(): page.wait_for_selector('#kerja-tutup:not([hidden])', timeout=20000); st = page.inner_text('#kerja-status'); 'Selesai dan sudah' in st or cek(False, 'jawaban diterapkan: ' + SEKARANG[0] + ' ' + st); page.click('#kerja-tutup')
    def minta(j, sel): SEKARANG[0] = j; page.locator(sel).first.click(); page.wait_for_timeout(80); page.click('#dialog-ya') if page.is_visible('#dialog-ya') else None; beres(); page.wait_for_timeout(150)
    # 1) ide dan kontrak
    page.click('#main a[href="#/baru/artikel"] >> nth=0'); page.fill('[data-ui="baru.judul"]', 'Participation in public programs'); page.select_option('[data-ui="baru.target"]', 'pen-elsevier'); page.select_option('[data-ui="baru.metode"]', METODE); page.click('text=Buat proyek'); page.wait_for_selector('text=Susun lima konsep dengan Claude'); pid = page.evaluate('MAS_UI.proyek[0].id')
    minta('ideasi', 'text=Susun lima konsep dengan Claude')
    SEKARANG[0] = 'uji'; page.locator('[data-a="pilihKandidat"]').first.click(); page.wait_for_timeout(200); page.click('#dialog-ya') if page.is_visible('#dialog-ya') else None; page.wait_for_function('!!MAS_UI.p().uji'); beres()
    cek('layak diterima, bisa diperkuat' in isi() and 'Tentukan jumlah sampel' in isi() and q('p.kartu.metode') == METODE, 'uji otomatis setelah konsep dipilih'); page.screenshot(path=f'/tmp/u1-{METODE}.png', full_page=True)
    minta('perkuat', 'button:has-text("Perkuat konsep dengan Claude")'); SEKARANG[0] = 'uji'; page.click('[data-a="setujuPerkuat"]'); page.wait_for_timeout(200); page.click('#dialog-ya') if page.is_visible('#dialog-ya') else None; page.wait_for_function('MAS.konsep.kuat(MAS_UI.p())'); beres(); cek(q('p.ringkasan').strip() == RINGKAS, 'ringkasan yang diperkuat dipakai dan diuji lagi'); cek('JANGAN menambah permintaan baru' in KIRIM[-1], 'uji lanjutan memeriksa permintaan lama saja')
    ke(f'#/proyek/{pid}/kontrak'); minta('kontrak', 'text=Susun Kontrak dengan Claude'); sl = q('MAS.kontrak.selaras(p).filter((t) => t.tingkat === "merah").map((t) => t.pesan)'); cek(not sl, f'kontrak selaras dengan konsep awal {sl}'); page.click('text=Kunci kontrak'); page.wait_for_timeout(300); cek(q('p.registri.hipotesis.length') == len(HIP), 'ide dan kontrak: hipotesis masuk Registri')
    # 2) referensi fase awal
    def cari():
        while True:
            n = page.locator('[data-a="salinBatch"]').count()
            if not n: break
            page.locator('[data-a="salinBatch"]').first.click(); page.wait_for_timeout(100); pr = page.evaluate('navigator.clipboard.readText()'); PANJANG.append(len(pr)); page.evaluate("([t, i]) => MAS_UI.prosesScite(t, 'x', '', i)", [scite(pr), pid]); page.wait_for_timeout(300)
            if page.locator('[data-a="salinBatch"]').count() >= n: cek(False, 'batch tidak berkurang setelah impor'); break
    def cari_langsung(uji=False):
        page.locator('[data-a="cariScite"]').click(); page.wait_for_selector('#scite-setuju', timeout=20000); page.wait_for_timeout(200)
        if uji:
            cek('Hentikan' not in isi() and page.locator('[data-a="cariScite"]').count() == 1, 'berhenti saat kuota habis, hasil sebelumnya tersimpan'); RUSAK.clear(); page.locator('[data-a="cariScite"]').click(); page.wait_for_function("!document.querySelector('[data-a=\"cariScite\"]') && document.querySelector('#scite-setuju')", timeout=20000); page.wait_for_timeout(200)
            d = q('p.sciteTemu.daftar'); cek(all(x['indeks']['s'] == 'scopus' and not x['tarik'] for x in d if x.get('pilih')) and any(x['tarik'] for x in d) and any(x['indeks']['s'] == 'bukan' for x in d), f"yang tercentang hanya Scopus dan tidak ditarik ({sum(1 for x in d if x.get('pilih'))} dari {len(d)})"); cek(q('Object.values(p.sciteTemu.catatan).some((x) => x.umum)'), 'versi umum dipakai otomatis bila hasil kurang'); cek('sisa' in isi().lower(), 'sisa kuota tampil'); page.screenshot(path='/tmp/s1.png', full_page=True)
            page.locator('[data-ganti="pilihScite"]:checked').first.uncheck(); page.wait_for_timeout(100)
        page.click('#scite-setuju'); page.wait_for_function("!document.querySelector('#scite-setuju')", timeout=20000); page.wait_for_timeout(400)
    if PAKAI_SCITE:
        ke('#/bank/pustaka')
        with page.expect_file_chooser() as fc: page.click('text=Unggah daftar SCImago')
        fc.value.set_files(SJR); page.wait_for_selector('text=SCImago 2025', timeout=30000)
    PANJANG = []; ke(f'#/proyek/{pid}/referensi'); cek(page.locator('[data-fase="hasil"]').count() == 0, 'rencana hasil belum terbuka sebelum ada tabel'); minta('rencana', 'text=Susun rencana referensi dengan Claude')
    kode = q('p.rencanaRef.map((x) => x.kode)'); cek(len(kode) == ({'slr': 11, 'bibliometrik': 8}.get(METODE, 12)) and not any(k[0] in 'RD' for k in kode), f'rencana awal {kode}')
    if PAKAI_SCITE: cek('Cari I, L dan M di Scite (12 pertanyaan)' in isi() and not page.is_visible('[data-a="salinBatch"]'), 'satu tombol untuk I, L, dan M'); RUSAK['ke'] = 7; page.screenshot(path='/tmp/s0.png'); cari_langsung(True)
    else:
     page.locator('[data-a="longgarkan"]').first.click(); page.wait_for_timeout(150); cek('What explains authentic signals?' in page.evaluate('navigator.clipboard.readText()') and 'versi umum' in isi(), 'Longgarkan menyalin versi umum'); page.screenshot(path='/tmp/c1.png', full_page=True)
    if not PAKAI_SCITE: cari(); cek(max(PANJANG) < 700, f'prompt Scite pendek (terpanjang {max(PANJANG)} huruf)')
    st = q("R.cakupan(p, bank).map((c) => [c.u.kunci, c.kuota, c.unik, c.status])"); print('     ', st); cek(all(x[3] == ('menunggu hasil' if x[0] in ('hasil', 'robust', 'diskusi', 'sintesis') else 'cukup') for x in st), 'cakupan: yang bisa dicari sudah cukup, sisanya menunggu hasil')
    ke('#/bank/pustaka'); cek('Pustaka' in isi(), 'halaman Pustaka terbuka setelah impor')
    # 3) tabel analisis dan hipotesis otomatis
    ke(f'#/proyek/{pid}/registri')
    for jd, tb in TABEL.items(): page.fill('[data-ui="tempelTabel"]', tb); page.click('[data-a="tambahTabel"]'); page.wait_for_timeout(200); page.evaluate('([i, j]) => { const p = MAS_UI.proyek.find((x) => x.id === i); const t = p.registri.tabel[p.registri.tabel.length - 1]; t.judul = j; MAS_UI.simpanP(p); MAS_UI.render(); }', [pid, jd])
    page.wait_for_timeout(200); kp = q('MAS.registri.ringkasHipotesis(p.registri).map((h) => h.id + " " + h.status)'); cek(kp == ([] if TANPA else ['H1 didukung', 'H2 didukung', 'H3 tidak didukung', 'H4 didukung'] if SEM else ['H1 didukung', 'H2 didukung', 'H3 tidak didukung']), f'hipotesis terhubung sendiri {kp}'); page.screenshot(path='/tmp/c2.png', full_page=True)
    # 4) referensi fase hasil
    ke(f'#/proyek/{pid}/referensi'); minta('rencana', 'text=Susun rencana hasil dan pembahasan dengan Claude'); cek(TANPA or 'H3 (' in KIRIM[-1] and 'tidak didukung' in KIRIM[-1], 'rencana pembahasan membawa hasil hipotesis'); kode2 = q('p.rencanaRef.map((x) => x.kode)'); cek(kode2[:len(kode)] == kode and any(k[0] == ('R' if METODE == 'event-study' else 'D') for k in kode2), f'rencana awal tetap, ditambah {kode2[len(kode):]}'); cari_langsung() if PAKAI_SCITE else cari(); st = q('R.cakupan(p, bank).map((c) => [c.kode, c.kuota, c.unik, c.status])'); cek(all(x[3] == 'cukup' for x in st if not (TINJAUAN and x[0] == 'S')), f'semua bagian cukup {st}'); page.screenshot(path='/tmp/c3.png', full_page=True)
    un = q('R.unik(p, bank)'); cek(40 <= un['unik'] <= 60, f"{un['unik']} referensi unik terpilih")
    # 5) naskah
    ke(f'#/proyek/{pid}/naskah'); units = q("MAS.proyek.unitAktif(p).filter((u) => !u.tanpaDraf && u.kunci !== 'deklarasi').map((u) => [u.id, u.kunci])")
    for uid, k in units:
        page.evaluate('([i, u]) => { MAS_UI.ui.unitBuka = u; }', [pid, uid]); SEKARANG[0] = k; page.evaluate("(u) => MAS_UI.aksi.kerjakan({ dataset: { asal: 'salinPrompt', x: 'draf', u } })", uid); beres(); page.wait_for_timeout(100)
    cek(q('p.unit.filter((u) => u.draf).length') == len(units), f'{len(units)} bagian tertulis')
    tm = q("p.unit.flatMap((u) => (u.temuan || []).filter((t) => t.tingkat !== 'abu').map((t) => u.kunci + ' ' + t.tingkat + ' ' + t.kode + ': ' + t.pesan + ' | ' + (t.cuplikan || '').slice(0, 90)))"); print(*['      ' + x for x in tm], sep='\n'); cek(not [x for x in tm if ' merah ' in x], 'tidak ada peringatan merah palsu pada naskah yang benar')
    gl = q("MAS.proyek.cekGlobal(p, bank).temuan.filter((t) => t.tingkat !== 'abu').map((t) => t.tingkat + ' ' + t.kode + ': ' + t.pesan)"); print(*['      global ' + x for x in gl], sep='\n')
    # kesalahan yang ditanam harus tetap tertangkap
    salah = {'angka karangan': 'The effect is strong (β = 0.456, p < 0.001).', 'tanda terbalik': ('Cost shifting has a positive effect (β = −0.041).' if SEM else 'Leverage has a positive effect (β = −0.153).'), 'klaim signifikan palsu': ('Cost shifting has a significant effect (β = −0.041).' if SEM else 'Firm size has a significant effect (β = 0.018).'), 'sitasi asing': 'This is well known (Nobody & Else, 2018).'}
    if TANPA: salah = {k: v for k, v in salah.items() if k in ('angka karangan', 'sitasi asing')}
    for nm, kal in salah.items(): r = page.evaluate("([i, s]) => { const p = MAS_UI.proyek.find((x) => x.id === i); const u = p.unit.find((x) => x.kunci === 'hasil'); const d = u.draf; u.draf = d + '\\n\\n' + s; MAS.proyek.periksaUnit(p, u, MAS_UI.bank); const h = u.temuan.filter((t) => /^(angka-asing|klaim|sitasi-luar)/.test(t.kode)).map((t) => t.kode); u.draf = d; MAS.proyek.periksaUnit(p, u, MAS_UI.bank); return h }", [pid, kal]); cek(len(r) >= 1, f'tertangkap: {nm} {r}')
    # 6) penilaian dan Word
    ke(f'#/proyek/{pid}/penilaian'); minta('penilaian', 'text=Nilai naskah dengan Claude'); cek('LAYAK' in isi(), 'penilaian terbaca')
    page.evaluate("(i) => { MAS_UI.ke('#/proyek/' + i + '/naskah') }", pid); page.wait_for_timeout(200); page.evaluate('MAS_UI.aksi.eksporUtama({ dataset: {} })'); page.wait_for_timeout(3500)
    dx = [x for x in UNDUH if x[0].endswith('.docx')]; cek(bool(dx), 'berkas Word terunduh')
    if dx:
        open(f'/tmp/contoh-{METODE}.docx', 'wb').write(dx[-1][1]); x = zipfile.ZipFile(BytesIO(dx[-1][1])).read('word/document.xml').decode(); tx = re.sub(r'<[^>]+>', '', x.replace('</w:p>', '\n')); ref = tx.split('References')[-1]; nr = len(re.findall(r'https://doi\.org', ref)); sit = q("(() => { const s = new Set(); const a = R.semua(p, bank); p.unit.forEach((u) => u.draf && MAS.pustaka.periksa(u.draf, a).dipakai.forEach((z) => s.add(z))); return s.size })()"); cek(nr == sit and nr >= 30, f'Daftar Pustaka {nr} entri, sama dengan sitasi unik di naskah ({sit})'); cek(ANGKA in tx and x.count('<w:tbl>') >= 2 and '[TABEL' not in tx and '===MULAI' not in tx, 'tabel masuk Word, tanpa sisa penanda')
    if PAKAI_SCITE: cek({x[0] for x in PANGGIL} == {'Scite'} and all(not x[2] for x in PANGGIL if x[1] == 'manage_subscription'), 'langganan Scite hanya dibaca'); r = q("bank.pustaka.find((x) => x.sumber === 'Scite')"); cek(len(r['penulis']) == 4 and 'trust raises' in r['pernyataan'][0]['teks'] and r['jurnal'][0].isupper(), f"penulis lengkap dari daftar pustaka: {r['kunci']}, {r['jurnal']}"); print('      panggilan Scite:', len([1 for x in PANGGIL if x[1] != 'manage_subscription']))
    b.close()
print('\nGAGAL:' if galat else '\nSEMUA LULUS', *galat, sep='\n')
