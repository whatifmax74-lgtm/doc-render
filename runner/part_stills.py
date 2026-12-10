# Local look check: one still in the middle of every sentence of a part, tiled into out/<part>_sheet.jpg
# usage: py runner/part_stills.py p1 [cols]
import json, os, pathlib, subprocess, sys, glob
ROOT = pathlib.Path(__file__).resolve().parent.parent
p = sys.argv[1]; cols = sys.argv[2] if len(sys.argv) > 2 else '4'
EP = os.environ.get('EP', 'ep01')
T = json.load(open(ROOT / 'site' / EP / 'timing.json', encoding='utf-8'))[p]
ts = [round((s['s'] + s['e']) / 2, 2) for s in T['sents']]
for f in glob.glob(str(ROOT / 'out' / 'still_*.jpg')): os.remove(f)
env = dict(os.environ, PAGE=f'{EP}/index.html?p={p}')
r = subprocess.run([sys.executable, str(ROOT / 'runner' / 'render_chunk.py'), 'stills', ','.join(map(str, ts))], env=env, capture_output=True, text=True)
print(r.stdout[-1500:], r.stderr[-1500:])
files = sorted(glob.glob(str(ROOT / 'out' / 'still_*.jpg')))
lst = ROOT / 'out' / 'list.txt'; lst.write_text(''.join(f"file '{f}'\n" for f in files))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(lst), '-vf', f'scale=480:-1,tile={cols}x{-(-len(files) // int(cols))}', '-frames:v', '1', str(ROOT / 'out' / f'{EP}_{p}_sheet.jpg')])
print('sheet', len(files))
