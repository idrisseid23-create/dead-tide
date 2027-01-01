"""Kokoro speech with a cache, so a line is only spoken again when its words or voice change."""
import hashlib, os, re
import numpy as np
from dsp import *

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
CACHE = os.path.join(ROOT, '.cache/voice'); KDIR = '/opt/dt-tools/kokoro'
_k = None
def kokoro():
    global _k
    if _k is None:
        import onnxruntime as rt
        from kokoro_onnx import Kokoro
        o = rt.SessionOptions(); o.intra_op_num_threads = int(os.environ.get('VOICE_THREADS', 2))
        _k = Kokoro.from_session(rt.InferenceSession(KDIR + '/model.onnx', o, providers=['CPUExecutionProvider']), KDIR + '/voices.npz')
    return _k

def speak(text, mix, speed):
    """Dry speech for one phrase, trimmed."""
    os.makedirs(CACHE, exist_ok=True)
    key = hashlib.sha1(repr((text, sorted(mix.items()), round(speed, 4))).encode()).hexdigest()[:20]; path = f'{CACHE}/{key}.npy'
    if os.path.exists(path): return np.load(path)
    k = kokoro(); style = sum(k.get_voice_style(v) * w for v, w in mix.items()).astype(np.float32)
    x, sr = k.create(text, voice=style, speed=float(np.clip(speed, .5, 2)), lang='en-gb', trim=False); assert sr == SR
    x = np.asarray(x, np.float32)
    if not np.all(np.isfinite(x)): raise ValueError('not a number in: ' + text)
    x = trim(x); np.save(path, x); return x

MARKS = []                 # (seconds, words) for the line made last
TOKEN = re.compile(r'\[([^\]]*)\]')
def shown(t): return re.sub(r'\{([^|}]*)\|[^}]*\}', r'\1', t).strip()
def spoken(t): return re.sub(r'\{[^|}]*\|([^}]*)\}', r'\1', t).strip()
def parse(say):
    """'[q0.3]Hugh. [1.5] Half.' -> list of ('say', words, state) ('gap', s) ('breath', out) ('cough',)"""
    st = dict(s=1., p=0., q=None, w=None); out = []; pos = 0
    def words(t):
        if re.search(r'\w', t): out.append(('say', spoken(t), dict(st), shown(t)))
    for m in TOKEN.finditer(say):
        words(say[pos:m.start()]); pos = m.end(); c = m.group(1)
        if c in 'bo' and c: out.append(('breath', c == 'o'))
        elif c == 'c': out.append(('cough',))
        elif c[0] in 'spqw': st[c[0]] = float(c[1:])
        else: out.append(('gap', float(c)))
    words(say[pos:]); return out

def dry(line, r):
    """The whole line, spoken and performed, before any radio, tape or echo. Notes when each phrase starts in MARKS, for subtitles."""
    s = line['settings']; out = silence(.01); MARKS.clear()
    for part in parse(line['say']):
        if part[0] == 'gap': out = np.concatenate([out, silence(part[1] * r.uniform(.92, 1.1))])
        elif part[0] == 'breath': out = np.concatenate([out, breath(r, part[1], .5) * .8, silence(.06)])
        elif part[0] == 'cough': out = np.concatenate([out, cough(r) * .8])
        else:
            _, t, st, text = part; MARKS.append((len(out) / SR, text)); pitch = s.get('pitch', 0) + st['p']; ratio = 2 ** (pitch / 12)
            x = speak(t, s['mix'], s['speed'] * st['s'] / ratio); x = x * (.09 / rms(x[np.abs(x) > .01] if np.any(np.abs(x) > .01) else x))
            x = shift(x, pitch); x = shake(x, st['q'] if st['q'] is not None else s.get('shake', 0), r)
            x = whisper(x, st['w'] if st['w'] is not None else s.get('whisper', 0), r)
            out = np.concatenate([out, fade(x)])
    return filt(out, 'high', 48, 2)

def cues(line, marks, pre, total):
    """Short subtitles: phrases are joined while they stay readable, and a long silence starts a new one."""
    out = []
    for i, (t, w) in enumerate(marks):
        gap = t - prev_end if i else 9; n = len(w)
        if out and len(out[-1][1]) + n < 88 and gap < 1.0: out[-1][1] += ' ' + w
        else: out.append([round(t + pre if i else 0, 2), w])
        prev_end = t + n * .062
    return out or [[0, line['text']]]
