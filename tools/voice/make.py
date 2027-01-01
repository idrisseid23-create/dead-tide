"""Makes every voice file. Steps can be run alone, each is safe to stop and run again.

  P=/opt/dt-tools/voice/bin/python
  $P tools/voice/make.py speak [seconds]     Kokoro speaks what is missing in .cache/voice, stops after that long
  $P tools/voice/make.py pack [name ...]     treat, level, pack, encode and check (all packs, or the ones named)
"""
import json, os, subprocess, sys, time
import numpy as np, pyloudnorm
from dsp import *
import speech, treat, lines

OUT = os.path.join(speech.ROOT, 'assets/audio/voices'); ENV = os.path.join(OUT, 'levels.json'); VJ = os.path.join(speech.ROOT, 'voices.json')
TARGET, PEAK, GAP, LEAD, RATE = -20.0, db(-2.2), .34, .3, 20
meter = pyloudnorm.Meter(SR)
def lufs(x):
    while len(x) < SR: x = np.concatenate([x, x])                       # the meter needs a second; repeating keeps the level honest
    return meter.integrated_loudness(x.astype(np.float64))
def limit(x):
    """Soft ceiling: only the tips of loud peaks are bent."""
    k = PEAK * .72; a = np.abs(x); return np.where(a > k, np.sign(x) * (k + (PEAK - k) * np.tanh((a - k) / (PEAK - k))), x).astype(np.float32)
def master(x):
    x = x - np.mean(x)
    for _ in range(4): x = limit(x * db(np.clip(TARGET - lufs(x), -40, 40)))
    return x
DIG = '0123456789abcdefghijklmnopqrstuvwxyz'
def envelope(c):
    """Loudness of the clean voice, 20 a second, as one letter each (0..z). Drives jaws."""
    n = SR // RATE; k = max(1, len(c) // n); e = np.sqrt(np.mean(np.square(c[:k * n].reshape(k, n)), 1)) if len(c) >= n else np.zeros(1); top = np.percentile(e[e > e.max() * .1], 92) if e.max() > 0 else 1
    return ''.join(DIG[int(round(35 * min(1, v / top) ** .8))] if v > top * .05 else '0' for v in e)
def words(t): return len([w for w in t.replace('-', ' ').split() if any(ch.isalnum() for ch in w)])

def check(x, line, tail):
    """Real measurements on the decoded MP3, not on what we meant to write."""
    p = float(np.max(np.abs(x))) if len(x) else 0; hot = np.abs(x) >= .999; l = lufs(x); w = secs(.03); dead = rms(x) < db(-50)
    end, gap = rms(x[-w:]), rms(tail); special = 'special' in line['settings']; wps = words(line['text']) / (len(x) / SR)
    res = dict(peak=round(p, 3), lufs=round(float(l), 1), clipped=int(hot.sum()), nan=int((~np.isfinite(x)).sum()), end_db=round(20 * np.log10(end / (p + 1e-9) + 1e-6), 1), gap_db=round(20 * np.log10(gap + 1e-7), 1), wps=round(wps, 2))
    bad = []
    if res['clipped']: bad.append('clipped')
    if res['nan']: bad.append('nan')
    if dead: bad.append('silent')
    if abs(l - TARGET) > 1.6: bad.append('loudness')
    if res['end_db'] > -24: bad.append('cut end')
    if res['gap_db'] > -52: bad.append('no gap after')
    if not special and not .35 < wps < 5: bad.append('odd pace')
    return not bad, {**res, **({'bad': bad} if bad else {})}

def do_speak(rows, budget):
    t0, n, sec = time.time(), 0, 0
    todo = []
    for l in rows:
        s = l['settings']
        if s.get('special') in ('hum', 'crowdbreath', 'cough'): continue
        if s.get('special') == 'tangle':
            for who, _, t in treat.ARGUE[l['id']]: todo.append((t, treat.CREW[who], .82 / 2 ** ((-3, 0, 1, -4, -1)[who] / 12)))
            continue
        for p in speech.parse(l['say']):
            if p[0] == 'say': todo.append((p[1], s['mix'], s['speed'] * p[2]['s'] / 2 ** ((s.get('pitch', 0) + p[2]['p']) / 12)))
    for i, a in enumerate(todo):
        if time.time() - t0 > budget: print(f'stopped at {i} of {len(todo)}'); return
        sec += len(speech.speak(*a)) / SR; n += 1
    print(f'all {len(todo)} phrases ready, {sec:.0f} s of speech')

def do_pack(rows, only):
    levels = json.load(open(ENV)) if os.path.exists(ENV) else {}; packs = {}; os.makedirs(OUT, exist_ok=True)
    for l in rows: packs.setdefault(os.path.basename(l['file'])[:-4], []).append(l)
    for name, ls in packs.items():
        if only and name not in only: continue
        buf = [silence(LEAD)]; at = LEAD
        for l in ls:
            y, c = treat.finish(l)
            if not np.all(np.isfinite(y)): raise ValueError('not a number: ' + l['id'])
            y = master(y); l['at'] = round(at, 4); l['dur'] = round(len(y) / SR, 3); l['cues'] = speech.cues(l, list(speech.MARKS), treat.PRE[0], l['dur']); levels[l['id']] = envelope(c); buf += [y, silence(GAP)]; at += (len(y) + secs(GAP)) / SR
        wav = np.concatenate(buf); path = f'{OUT}/{name}.mp3'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', '-ar', str(SR), '-ac', '1', path], input=wav.astype('<f4').tobytes(), check=True)
        back = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-'], capture_output=True, check=True).stdout, '<f4')
        bad = 0
        for l in ls:
            a = secs(l['at']); n = secs(l['dur']); old = l.get('check') or {}; l['checked'], l['check'] = check(back[a:a + n], l, back[a + n + secs(.12):a + n + secs(GAP - .1)])
            if 'heard' in old and old.get('dur') == l['dur']: l['check']['heard'] = old['heard']
            if not l['checked']: bad += 1; print('  BAD', l['id'], l['check'])
        print(f'{name}: {len(ls)} lines, {len(wav) / SR:.1f} s, {os.path.getsize(path) / 1e6:.2f} MB, drift {len(back) - len(wav)} samples, {bad} bad', flush=True)
        known = {l['id'] for l in rows}; levels = {k: v for k, v in levels.items() if k in known}
        json.dump(levels, open(ENV, 'w'), separators=(',', ':')); lines.save(rows, VJ)

if __name__ == '__main__':
    os.nice(5); cmd = sys.argv[1] if len(sys.argv) > 1 else 'speak'; rows = json.load(open(VJ))
    if cmd == 'speak': do_speak(rows, float(sys.argv[2]) if len(sys.argv) > 2 else 1e9)
    elif cmd == 'pack': do_pack(rows, sys.argv[2:])
