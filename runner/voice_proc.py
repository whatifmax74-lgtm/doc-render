# Voice processing for Tiny Town Tales parts.
# usage: py voice_proc.py <raw.wav> <out.wav> <words.json> [--tempo 1.12] [--maxpause 0.55]
# 1) whisper word times on the raw file, 2) shorten every pause longer than maxpause (keeps 0.12 s of room tone
#    on each side), 3) tempo (pitch kept) with ffmpeg atempo, 4) loudness to -18 LUFS (mix does the rest),
# 5) whisper again on the result -> words.json [{w, s, e}] in output time.
import argparse, json, subprocess, sys
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel

ap = argparse.ArgumentParser()
ap.add_argument('raw'); ap.add_argument('out'); ap.add_argument('words')
ap.add_argument('--tempo', type=float, default=1.12); ap.add_argument('--maxpause', type=float, default=0.55)
a = ap.parse_args()
model = WhisperModel('base.en', device='cpu', compute_type='int8')

def words(path):   # decode ourselves: this PyAV build breaks faster-whisper's own decoder
    from scipy.signal import resample_poly
    z, r = sf.read(path, dtype='float32')
    if z.ndim > 1: z = z.mean(1)
    z = resample_poly(z, 16000, r).astype(np.float32)
    segs, _ = model.transcribe(z, word_timestamps=True, language='en', beam_size=5)
    return [{'w': w.word.strip(), 's': round(w.start, 3), 'e': round(w.end, 3)} for s in segs for w in s.words]

x, sr = sf.read(a.raw, dtype='float32')
if x.ndim > 1: x = x.mean(1)
W = words(a.raw)
keep, cur = [], 0.0
for i in range(len(W) - 1):
    gap0, gap1 = W[i]['e'], W[i + 1]['s']
    if gap1 - gap0 > a.maxpause:
        # long pause: keep audio up to gap0+edge, then jump to gap1-edge, leaving maxpause of silence in total
        edge = 0.12; cut0 = gap0 + edge; cut1 = gap1 - (a.maxpause - edge)
        keep.append((cur, cut0)); cur = cut1
keep.append((cur, len(x) / sr))
y = np.concatenate([x[int(s * sr):int(e * sr)] for s, e in keep])
# 8 ms fades at every splice are implicit: splices sit in silence, so no clicks
tmp = a.out + '.tmp.wav'; sf.write(tmp, y, sr)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', f'atempo={a.tempo},loudnorm=I=-18:TP=-2:LRA=11', '-ar', '48000', a.out], check=True)
import os; os.remove(tmp)
W2 = words(a.out)
json.dump(W2, open(a.words, 'w', encoding='utf-8'), indent=0)
d = sf.info(a.out).duration
print(f'raw {len(x)/sr:.2f}s -> {d:.2f}s, {len(W2)} words, {len(W2)/d:.2f} w/s')
print(' '.join(f"{w['w']}@{w['s']:.2f}" for w in W2))
