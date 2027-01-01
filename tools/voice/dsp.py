"""Sound tools for the voices: pitch, shake, whisper, echo, radio, tape. 24 kHz mono float arrays. Same input, same output (seeded)."""
import numpy as np
from scipy import signal
from scipy.ndimage import map_coordinates, uniform_filter1d

SR = 24000
db = lambda v: 10 ** (v / 20)
def rng_for(key): return np.random.default_rng(abs(hash_str(key)) % (2 ** 32))
def hash_str(s):
    h = 2166136261
    for c in s.encode(): h = ((h ^ c) * 16777619) & 0xffffffff
    return h
def rms(x): return float(np.sqrt(np.mean(np.square(x)) + 1e-20))
def secs(t): return int(round(t * SR))
def silence(t): return np.zeros(secs(t), np.float32)
def filt(x, kind, f, order=4): return signal.sosfilt(signal.butter(order, f, kind, fs=SR, output='sos'), x).astype(np.float32)
def fade(x, a=.004, b=.012):
    x = x.copy(); n, m = min(secs(a), len(x) // 2), min(secs(b), len(x) // 2)
    if n: x[:n] *= np.linspace(0, 1, n) ** 2
    if m: x[-m:] *= np.linspace(1, 0, m) ** 2
    return x
def add(a, b, at=0, g=1.0):
    """Mix b into a at a sample, growing a if needed."""
    n = at + len(b)
    if n > len(a): a = np.concatenate([a, np.zeros(n - len(a), np.float32)])
    else: a = a.copy()
    a[at:n] += b * g; return a.astype(np.float32)
def smooth_noise(n, rate, r):
    """Slow random curve, about -1..1, changing `rate` times a second."""
    k = max(4, int(n / SR * rate) + 4); return np.interp(np.linspace(0, k - 2, n), np.arange(k), r.uniform(-1, 1, k)).astype(np.float32)
def warp(x, rate):
    """Play x with a changing speed curve (1 = normal). This is how tape wobble and a shaking voice are made."""
    pos = np.cumsum(rate) - rate[0]; n = int(np.searchsorted(pos, len(x) - 1)); pos = pos[:n]
    return map_coordinates(x, [pos], order=3, mode='nearest').astype(np.float32)
def shift(x, semis):
    """Slower tape = lower voice. The speech was made faster first, so the length comes out right."""
    r = 2 ** (semis / 12)
    if abs(semis) < .01: return x
    n = int(len(x) / r); return signal.resample(np.concatenate([x, np.zeros(256)]), int((len(x) + 256) / r))[:n].astype(np.float32)
def trim(x, floor=-46, keep=.05):
    """Cut dead air, keeping a little either side so no word is clipped."""
    w = secs(.01); e = np.sqrt(np.maximum(0, uniform_filter1d(np.square(x.astype(np.float64)), w))); on = np.flatnonzero(e > e.max() * db(floor))
    if not len(on): return x
    return x[max(0, on[0] - secs(keep * .6)):min(len(x), on[-1] + secs(keep))]
def shake(x, amount, r):
    """Fear, cold or tears: uneven tremble in pitch and loudness."""
    if amount <= 0: return x
    n = len(x); t = np.arange(n) / SR; f = 6.1 + 1.2 * smooth_noise(n, 1.5, r); ph = np.cumsum(f) / SR * 2 * np.pi
    depth = np.clip(.6 + .5 * smooth_noise(n, 2.2, r), .1, 1.1)
    y = warp(x, 1 + amount * .022 * depth * np.sin(ph) + amount * .012 * smooth_noise(n, 9, r)); m = len(y)
    return (y * (1 - amount * .32 * depth[:m] * (.5 + .5 * np.sin(ph[:m] + .9)))).astype(np.float32)
def whisper(x, amount, r):
    """Swap the buzz of the voice for air, keeping the shape of the mouth. 1 = all breath."""
    if amount <= 0: return x
    N, H = 768, 192; pad = np.pad(x, N); win = np.hanning(N)
    fr = np.lib.stride_tricks.sliding_window_view(pad, N)[::H] * win; S = np.fft.rfft(fr, axis=1); mag = np.abs(S) + 1e-7
    cep = np.fft.irfft(np.log(mag), axis=1); q = 44; cep[:, q:N - q] = 0; env = np.exp(np.fft.rfft(cep, axis=1).real)
    f = np.fft.rfftfreq(N, 1 / SR); tilt = np.clip((f / 900) ** .55, .25, 2.2)
    Z = (r.standard_normal(S.shape) + 1j * r.standard_normal(S.shape)) * .7071 * env * tilt
    fr = np.fft.irfft(Z, axis=1) * win; out = np.zeros(len(pad) + N, np.float32)
    for i in range(len(fr)): out[i * H:i * H + N] += fr[i]
    w = out[N:N + len(x)] / 1.5; w = w * (rms(x) / (rms(w) + 1e-9))
    return (x * (1 - amount) ** .8 + w * amount * .95).astype(np.float32)
def level(x, strength=.5, win=.12, target=.1):
    """Gentle automatic level, like an old radio's."""
    e = np.sqrt(np.maximum(0, uniform_filter1d(np.square(x.astype(np.float64)), secs(win))) + 1e-6); return (x * np.clip((target / (e + .012)) ** strength, .2, 4)).astype(np.float32)
def room(length, dark, r, pre=.008, early=7, size=.03):
    """A made-up echo: a few early bounces then a dying wash, the high notes dying first."""
    n = secs(length); t = np.arange(n) / SR; h = np.zeros(n, np.float32)
    for lo, hi, k in ((60, 500, 1), (500, 1800, .62), (1800, 6500, .34 * (1 - dark) + .05)):
        h += filt(r.standard_normal(n), 'band', (lo, hi), 2) * np.exp(-t * 6.9 / (length * k * .9)) * (.5 if hi > 2000 else 1)
    h *= np.minimum(1, t / .02); h /= np.sqrt(np.sum(h ** 2))
    for i in range(early): h[min(n - 1, secs(.004 + size * (i + r.uniform(.2, 1))))] += r.choice([-1, 1]) * .35 * .78 ** i
    return np.concatenate([silence(pre), h])
def echo(x, ir, wet, dry=1.0, tail=None):
    y = signal.fftconvolve(x, ir).astype(np.float32) * wet; y[:len(x)] += x * dry
    return fade(y[:len(x) + secs(tail)], 0, tail * .7) if tail is not None else y
def breath(r, out=False, dur=.55, bright=1.0):
    """One breath, in or out."""
    n = secs(dur); t = np.linspace(0, 1, n); e = (np.sin(np.pi * t ** (.75 if not out else .45)) ** 1.5) * (1 + .25 * smooth_noise(n, 14, r))
    x = r.standard_normal(n); y = filt(x, 'band', (380, 900), 2) * .5 + filt(x, 'band', (1300, 2300), 2) * .9 * bright + filt(x, 'band', (3000, 5200), 2) * .5 * bright
    return fade((y * e * .05).astype(np.float32), .03, .05)
def cough(r):
    """Two or three wet coughs. Made from noise and a low buzz, not a recording."""
    out = silence(.02); at = 0
    for i in range(int(r.integers(2, 4))):
        n = secs(.3); t = np.arange(n) / SR; e = np.minimum(1, t / .004) * np.exp(-t * 16) + .35 * np.exp(-((t - .13) / .05) ** 2)
        f = 150 * np.exp(-t * 2.2); buzz = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * np.exp(-((t - .1) / .07) ** 2); src = r.standard_normal(n) * e + buzz * .7
        y = sum(filt(src, 'band', (c * .82, c * 1.2), 1) * g for c, g in ((620, 1), (1150, .8), (2500, .45), (3700, .2)))
        out = add(out, fade(y * .22 * .85 ** i, .001, .05), at); at += secs(r.uniform(.3, .42))
    return add(out, breath(r, dur=.5), at + secs(.08), 1.2)
def crackle(n, r, rate=9, hiss=-50, hum=0):
    """Old radio: specks, hiss, a trace of mains."""
    x = np.zeros(n, np.float32); k = r.poisson(rate * n / SR); i = r.integers(0, max(1, n - 1), k); x[i] = r.choice([-1, 1], k) * r.exponential(.16, k)
    for j in i[:max(1, k // 9)]:                                   # a few little frying bursts
        m = min(n - j, secs(.05)); x[j:j + m] += r.standard_normal(m) * (r.random(m) > .93) * .16
    y = filt(x, 'band', (700, 3400), 2) * 1.1 + filt(r.standard_normal(n), 'band', (400, 3200), 2) * db(hiss) * (1 + .4 * smooth_noise(n, .8, r))
    if hum: t = np.arange(n) / SR; y += hum * (np.sin(2 * np.pi * 400 * t) + .5 * np.sin(2 * np.pi * 500 * t))
    return y.astype(np.float32)
def click(r, n=.03, f=(500, 2600), g=.12): return fade(filt(r.standard_normal(secs(n)) * np.exp(-np.linspace(0, 9, secs(n))), 'band', f, 2) * g * 3, 0, .005)
def bell(f0, dur, r, soft=1.0):
    t = np.arange(secs(dur)) / SR; y = 0
    for m, a, d in ((.5, .5, .5), (1, 1, .9), (1.19, .7, 1.1), (1.5, .35, 1.4), (2, .6, 1.8), (2.66, .25, 2.6), (3.01, .2, 3.2)): y = y + a * np.sin(2 * np.pi * f0 * m * t * (1 + r.uniform(-.001, .001)) + r.uniform(0, 6)) * np.exp(-t * d * 2.1 * soft)
    return fade((y * np.minimum(1, t / .006) * .2).astype(np.float32), 0, .2)
def drip(r):
    """A drop falling into a puddle: a short note that rises."""
    n = secs(.09); t = np.arange(n) / SR; f0 = r.uniform(700, 1250); f = f0 * (1 + 1.1 * t / .09); return fade((np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * r.uniform(45, 75)) * .12).astype(np.float32), .001, .01)
