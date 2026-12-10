# usage (cloud_render): py runner/ep04_sheet.py p1 [step]   -> stills every <step> s, tiled into out/p1_sheet.jpg
import sys, os, glob, json, subprocess
from PIL import Image, ImageDraw
p = sys.argv[1]; step = float(sys.argv[2]) if len(sys.argv) > 2 else 5
times = sys.argv[3].split(',') if len(sys.argv) > 3 else None
dur = json.load(open('site/ep04/timing.json'))[p]['dur']
for f in glob.glob('out/still_*.jpg'): os.remove(f)
ts = times or [f'{x * step + step / 2:.1f}' for x in range(int(dur // step) + 1)]
env = dict(os.environ, PAGE=f'ep04/index.html?p={p}')
subprocess.run(['py', 'runner/render_chunk.py', 'stills', ','.join(ts)], env=env, check=True, capture_output=True)
fs = sorted(glob.glob('out/still_*.jpg'), key=lambda f: float(f[10:-4]))
W, H, C = 480, 270, 4; R = (len(fs) + C - 1) // C
sh = Image.new('RGB', (W * C, H * R)); d = ImageDraw.Draw(sh)
for i, f in enumerate(fs):
    sh.paste(Image.open(f).resize((W, H)), ((i % C) * W, (i // C) * H)); d.rectangle(((i % C) * W, (i // C) * H, (i % C) * W + 70, (i // C) * H + 18), fill='black'); d.text(((i % C) * W + 4, (i // C) * H + 3), f[10:-4], fill='yellow')
sh.save(f'out/{p}_sheet.jpg', quality=82); print(f'out/{p}_sheet.jpg', len(fs))
