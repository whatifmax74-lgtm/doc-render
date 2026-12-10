# Renders chunk K of job/job.json from the three.js test page in site/ (GitHub Actions machine or local).
# usage: python runner/render_chunk.py <k>        (local quick check: python runner/render_chunk.py stills 2,14,25)
import json, os, pathlib, subprocess, sys, time
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
job = json.load(open(ROOT / 'job' / 'job.json', encoding='utf-8-sig'))
SITE = ROOT / 'site'
fps = job.get('fps', 30)
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']


def serve():   # ES modules do not load from file://, so serve site/ on localhost
    import functools, http.server, threading
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Quiet, directory=str(SITE))
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{s.server_address[1]}/'


def open_page(p, page=None):
    base = serve()
    b = p.chromium.launch(args=ARGS)
    pg = b.new_page(viewport={'width': job.get('w', 1920), 'height': job.get('h', 1080)})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(base + (page or os.environ.get('PAGE') or job['page']))
    pg.wait_for_function('window.ready === true', timeout=300000)
    return b, pg, errs


if __name__ != '__main__': pass
elif sys.argv[1] == 'stills':
    out = ROOT / 'out'; out.mkdir(exist_ok=True)
    with sync_playwright() as p:
        b, pg, errs = open_page(p)
        for t in [float(x) for x in sys.argv[2].split(',')]:
            st = time.time(); gl = pg.evaluate(f'render({t})')
            (out / f'still_{t:05.1f}.jpg').write_bytes(pg.screenshot(type='jpeg', quality=90, timeout=300000))
            print(f't={t}: {time.time() - st:.2f}s  ({gl})', flush=True)
        b.close()
    print('page errors:', errs[:5]); sys.exit(1 if errs else 0)

if __name__ != '__main__': raise SystemExit
import imageio_ffmpeg
k = int(sys.argv[1]); ck = job['chunks'][k]
page, t0, t1 = (ck if len(ck) == 3 else [None] + list(ck))
out = f'chunk_{k:03d}.mp4'
ff = subprocess.Popen([imageio_ffmpeg.get_ffmpeg_exe(), '-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', str(fps), '-i', '-',
                       '-c:v', 'libx264', '-preset', 'veryfast', '-crf', str(job.get('crf', 20)), '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
n = int(round((t1 - t0) * fps)); st = time.time()
print(f'chunk {k}: {t0}-{t1} ({n} frames)', flush=True)
with sync_playwright() as p:
    b, pg, errs = open_page(p, page)
    print('GL renderer:', pg.evaluate('render(0)'), flush=True)
    for i in range(n):
        pg.evaluate(f'render({t0 + i / fps})'); ff.stdin.write(pg.screenshot(type='jpeg', quality=92, timeout=300000))
        if i % 60 == 0: print(f'  {i}/{n} {time.time() - st:.0f}s  ({(i + 1) / (time.time() - st):.2f} fps)', flush=True)
    b.close()
ff.stdin.close(); ff.wait()
dt = time.time() - st
print('page errors:', errs[:5])
print(f'SPEED chunk {k}: {n} frames in {dt:.0f}s = {n / dt:.2f} fps', flush=True)
if ff.returncode or errs: sys.exit(1)
