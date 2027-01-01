"""Listens to every finished voice line by measuring the MP3 the player gets. Prints one JSON object.
  /opt/dt-tools/voice/bin/python tools/voice/measure.py            all lines, plus the special checks for June, Elias and Crowe
"""
import json, os, subprocess, sys
import numpy as np, pyloudnorm
from dsp import *
import speech, treat

V = json.load(open(os.path.join(speech.ROOT, 'voices.json'))); D = os.path.join(speech.ROOT, 'assets/audio/voices'); meter = pyloudnorm.Meter(SR); A = {}
def pack(f):
    if f not in A: A[f] = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(speech.ROOT, f), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout, '<f4')
    return A[f]
def cut(l): a = pack(l['file']); return a[int(l['at'] * SR):int((l['at'] + l['dur']) * SR)]
def lufs(x):
    while len(x) < SR: x = np.concatenate([x, x])
    return meter.integrated_loudness(x.astype(np.float64))
def band(x, lo, hi): return float(np.mean(np.square(filt(x, 'band', (lo, hi), 4))))
def share(x, lo, hi): S = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); return float(S[(f >= lo) & (f < hi)].sum() / S.sum())
def f0(x, lo=55, hi=330):
    """Median pitch of the voiced parts."""
    N, H, out = 1536, 480, []
    top = np.max(np.abs(x)) + 1e-9
    for i in range(0, len(x) - N, H):
        w = x[i:i + N]
        if rms(w) < .12 * top: continue
        w = (w - w.mean()) * np.hanning(N); r = np.fft.irfft(np.abs(np.fft.rfft(w, 4096)) ** 2)[:N]; a, b = int(SR / hi), int(SR / lo); k = a + int(np.argmax(r[a:b]))
        if r[k] > .35 * r[0]: out.append(SR / k)
    return float(np.median(out)) if out else 0.

res = dict(lines=len(V), bad=[], loud=[], short=99, long=0, peak=0); need = ('id', 'speaker', 'text', 'file', 'dur')
for l in V:
    why = [k + ' missing' for k in need if not l.get(k)]
    if not os.path.exists(os.path.join(speech.ROOT, l['file'])): res['bad'].append([l['id'], 'no file']); continue
    x = cut(l); pk = float(np.abs(x).max()) if len(x) else 0
    if len(x) < (l['dur'] - .03) * SR: why.append('file ends early')
    if not np.isfinite(x).all(): why.append('broken')
    if pk > .99: why.append('clipped %.2f' % pk)
    if rms(x) < db(-45): why.append('silent')
    tail, whole = rms(x[-secs(.03):]), rms(x)
    if tail > whole * .9: why.append('cut at the end')
    e = np.sqrt(np.convolve(np.square(x), np.ones(secs(.05)) / secs(.05), 'same')); q = e < db(-58); run = best = 0
    for b in q[::secs(.01)]: run = run + 1 if b else 0; best = max(best, run)
    if best > 260: why.append('%.1f s of nothing inside' % (best / 100))
    L = lufs(x); res['loud'].append(L); res['peak'] = max(res['peak'], pk); res['short'] = min(res['short'], l['dur']); res['long'] = max(res['long'], l['dur'])
    if abs(L + 20) > 1.5: why.append('loudness %.1f' % L)
    words = len(l['text'].split()); rate = l['dur'] / max(1, words)
    if l['dur'] < .18 * words: why.append('too short for its words')
    if l.get('checked') is False: why.append('not checked by reading')
    if why: res['bad'].append([l['id'], ', '.join(why)])
L = np.array(res.pop('loud')); res['loudness'] = dict(mean=round(float(L.mean()), 2), low=round(float(L.min()), 2), high=round(float(L.max()), 2))
by = {l['id']: l for l in V}
# June: a radio between about 300 and 3400 Hz, with crackle
j = [cut(l) for l in V if l['speaker'] == 'june' and l['settings'].get('treatment', 'radio') == 'radio' and l['dur'] > 2][:40]; res['june'] = dict(n=len(j), inBand=round(float(np.mean([share(x, 300, 3400) for x in j])), 3), below200=round(float(np.mean([share(x, 20, 200) for x in j])), 4), above4500=round(float(np.mean([share(x, 4500, 12000) for x in j])), 4))
def clicks(x): # little spikes that stand out of the quiet parts
    h = np.abs(filt(x, 'high', 1500, 2)); m = uniform_filter1d(h, secs(.02)) + 1e-5; return int(np.sum((h[1:-1] > 5.5 * m[1:-1]) & (h[1:-1] > h[:-2]) & (h[1:-1] >= h[2:])))
res['june']['cracklePerSecond'] = round(float(np.mean([clicks(x) / (len(x) / SR) for x in j])), 2)
# Elias: each tape's hiss in the gaps, and how far its speed wanders (the 100 Hz hum printed on the tape is steady, so measure the recipe and the hiss)
res['elias'] = []
for n in range(1, 8):
    l = by['elias.tape%d' % n]; x = cut(l); e = np.sqrt(uniform_filter1d(np.square(filt(x, 'band', (900, 6500), 1)), secs(.06))); hiss = 20 * np.log10(np.percentile(e, 4) + 1e-9); w = l['settings'].get('worn', .2)
    dry = speech.dry(l, rng_for(l['id'])); tr = treat.tape(dry, l, rng_for(l['id'] + 'x'))[0]; flat = filt(dry, 'band', (110, 7200), 2); k = min(len(tr), len(flat))
    res['elias'].append(dict(tape=n, worn=w, wobblePercent=round((.0035 + .011 * w + .002 + .013 * w + .0008 + .0026 * w) * 100, 2), hissDb=round(float(hiss), 1), whisper=l['settings'].get('whisper', 0), voiced=round(f0(x), 0)))
# Crowe: his pitch against the same voice with no shift
c = [l for l in V if l['speaker'] == 'crowe'][:6]; rows = []
for l in c:
    low = speech.dry(l, rng_for(l['id'])); s = dict(l['settings']); s['pitch'] = 0; m = dict(l); m['settings'] = s; plain = speech.dry(m, rng_for(l['id'])); a, b = f0(low), f0(plain)
    if a and b: rows.append(12 * np.log2(a / b))
x = cut(c[1]); t60 = x[-secs(1.2):]; res['crowe'] = dict(lines=len(c), semitones=[round(float(r), 1) for r in rows], setting=sorted({l['settings']['pitch'] for l in c}), echoTailDb=round(20 * np.log10(rms(t60[:secs(.4)]) / rms(x) + 1e-9), 1), bell311=round(10 * np.log10(band(x[:secs(.24)], 290, 335) / (band(x[:secs(.24)], 400, 900) + 1e-12) + 1e-12), 1))
print(json.dumps(res))
