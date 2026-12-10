# Cloud preview: renders still frames listed in job/preview.json and tiles them into out/preview_sheet.jpg
# job/preview.json = {"page": "ep02/index.html?p=p0", "times": [0.5, 3.1, ...]}
import json, pathlib, sys, time
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
import functools, http.server, threading
ROOT0 = pathlib.Path(__file__).resolve().parent.parent
def open_page(p, page, w=1920, vh=1080):   # same as render_chunk.open_page (that module exits on import)
    h = functools.partial(type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=str(ROOT0 / 'site'))
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h); threading.Thread(target=s.serve_forever, daemon=True).start()
    b = p.chromium.launch(args=['--no-sandbox']); pg = b.new_page(viewport={'width': w, 'height': vh}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(f'http://127.0.0.1:{s.server_address[1]}/' + page); pg.wait_for_function('window.ready === true', timeout=300000)
    return b, pg, errs
ROOT = pathlib.Path(__file__).resolve().parent.parent
cfg = json.load(open(ROOT / 'job' / 'preview.json', encoding='utf-8-sig')); out = ROOT / 'out'; out.mkdir(exist_ok=True)
jobs = cfg.get('jobs') or [{'page': cfg['page'], 'times': cfg['times'], 'name': 'preview'}]
allerr = []
with sync_playwright() as p:
    for jb in jobs:
        W, H = jb.get('w', 1920), jb.get('h', 1080); TW, TH = (480, 270) if W >= H else (360, 640)
        b, pg, errs = open_page(p, jb['page'], W, H); tiles = []
        for t in jb['times']:
            try: pg.evaluate(f'render({t})')
            except Exception as e: errs.append(f'{t}: {e}'); continue
            im = Image.open(__import__('io').BytesIO(pg.screenshot(type='jpeg', quality=85, timeout=300000))).convert('RGB').resize((TW, TH)); ImageDraw.Draw(im).text((6, 4), f"{jb['name']} {t:.1f}", fill='yellow'); tiles.append(im)
        b.close(); allerr += [f"{jb['name']} {e}" for e in errs]
        C = 5; C = 5 if W >= H else 6; sh = Image.new('RGB', (TW * C, TH * ((len(tiles) + C - 1) // C)))
        for i, im in enumerate(tiles): sh.paste(im, ((i % C) * TW, (i // C) * TH))
        sh.save(out / f"sheet_{jb['name']}.jpg", quality=82)
print('page errors:', allerr[:20]); (out / 'errors.txt').write_text(chr(10).join(allerr))
