"""Where each voice is heard: on a 1962 radio, on a worn tape, from a cellar, through a door.
Every treatment takes (dry sound, line, rng) and gives (finished sound, clean voice at the same timing). The clean one drives jaws."""
from dsp import *
import speech
from speech import speak, dry

PRE = [0.0]                # quiet put before the voice in the line made last, seconds
def _pad(x, a, b): PRE[0] = a; return np.concatenate([silence(a), x, silence(b)])

def _radio(x, r, lo=350, hi=3000, drive=1.9):
    x = level(filt(x, 'band', (lo, hi), 4), .55); x = np.tanh(x * drive * 3) / 3 / drive * 1.6
    return filt(x + .8 * filt(x, "band", (1300, 2600), 1), 'band', (lo, hi), 4)
def radio(x, l, r, noise=1.0):
    c = _pad(x, .16, .2); y = _radio(c, r) + crackle(len(c), r, 9, -49, .0022) * noise
    y = add(y, click(r), 0, .7); y = add(y, click(r), len(c) - secs(.06), .5); return fade(y, .01, .03), c
def ship(x, l, r):
    """Wheelhouse radio with the engine turning over behind him."""
    c = _pad(x, .18, .22); n = len(c); t = np.arange(n) / SR; f = r.uniform(9.5, 13); ph = np.cumsum(f * (1 + .015 * smooth_noise(n, 2, r))) / SR
    thump = np.exp(-((ph % 1) * 7)) * (1 + .3 * np.sin(2 * np.pi * ph / 4)); eng = filt(r.standard_normal(n) * thump, 'band', (160, 700), 2) * .05 + .012 * signal.sawtooth(2 * np.pi * ph * 8)
    y = _radio(c + eng.astype(np.float32), r, 420, 2700, 2.6) + crackle(n, r, 16, -44); y = add(y, click(r), 0, .9); return fade(add(y, click(r), n - secs(.06), .6), .01, .03), c
def fakeship(x, l, r):
    """No engine, no crackle, no click. Too clean for a ship. Players may notice."""
    c = _pad(x, .12, .2); y = level(filt(c, 'band', (300, 3200), 4), .45); return fade(y + .22 * echo(y, room(.5, .6, r), 1, 0)[:len(y)], .01, .05), c
def tape(x, l, r):
    w = l['settings'].get('worn', .2); c = _pad(x, .3, .25); n = len(c); t = np.arange(n) / SR
    wow = np.sin(2 * np.pi * (.55 * t + .2 * smooth_noise(n, .5, r))) * (.0035 + .011 * w) + smooth_noise(n, 1.3, r) * (.002 + .013 * w) + np.sin(2 * np.pi * 8.3 * t) * (.0008 + .0026 * w)
    c = warp(c, 1 + wow); n = len(c); y = filt(c, 'band', (110, 7200 - 3600 * w), 2); y = np.tanh(y * (3 + 3 * w)) / (3 + 3 * w) * 1.25
    gate = np.ones(n, np.float32)
    for _ in range(int(r.poisson(w * n / SR * .5))):                    # worn spots: short dips, never a lost word
        i = int(r.integers(0, n)); m = secs(r.uniform(.03, .09)); k = np.hanning(m); j = min(n, i + m); gate[i:j] *= 1 - k[:j - i] * r.uniform(.3, .65)
    y = y * gate + filt(r.standard_normal(n), 'band', (900, 6500), 1) * db(-47 + 9 * w) + .003 * (1 + w) * np.sin(2 * np.pi * 100 * np.arange(n) / SR)
    y = add(y, click(r, .05, (180, 1900), .3), secs(.03)); y = add(y, click(r, .06, (150, 1500), .34), n - secs(.1)); return fade(y.astype(np.float32), .005, .02), c
def dry_(x, l, r):
    c = _pad(x, .02, .05); return filt(c, 'high', 60, 2) + .28 * filt(c, 'low', 220, 2) + .1 * filt(c, 'high', 3500, 2), c
def clean(x, l, r): c = _pad(x, .02, .05); return c.copy(), c
def close(x, l, r): c = _pad(x, .02, .1); return filt(c, 'high', 70, 2) + .45 * filt(c, 'low', 260, 2) + .25 * filt(c, 'high', 3000, 2), c
def cellar(x, l, r):
    c = _pad(x, .02, .9); y = echo(c, room(1.9, .7, r, .026, 8, .016), .32, .9)[:len(c)]; return fade(y, .002, .5), c
def trapdoor(x, l, r):
    c = _pad(x, .02, .9); y = filt(echo(c, room(1.5, .8, r, .014, 8, .016), .8, .5)[:len(c)], 'low', 750, 3); return fade(y, .002, .5), c
def deep(x, l, r):
    """Crowe: as if the sea were still in his chest, with his ship's bell somewhere under it."""
    c = _pad(x, .25, 1.5); n = len(c); t = np.arange(n) / SR; low = filt(c, 'low', 1150, 3); wob = map_coordinates(low, [np.clip(np.arange(n) - SR * (.016 + .006 * np.sin(2 * np.pi * .7 * t)), 0, n - 1)], order=1)
    y = c * .6 + low * .5 + wob * .3 + .3 * filt(c, 'low', 180, 2); y = echo(y.astype(np.float32), room(2.3, .9, r, .04, 6, .03), .3, .95)[:n]
    y = add(y, filt(bell(311, min(3.2, n / SR - .05), r, .8), 'low', 1500, 2), secs(.03), .17)[:n]; return fade(y, .01, .8), c
def drip_(x, l, r):
    c = _pad(x, .15, .7); y = filt(c, 'high', 120, 2) + .3 * filt(c, 'high', 2600, 2); ir = room(.45, .4, r, .004, 6, .009); y = echo(y, ir, .16)[:len(c)]; t = r.uniform(.02, .2)
    while t < len(c) / SR - .15: d = drip(r) * r.uniform(.25, .8); y = add(y, echo(d, ir, .5), secs(t))[:len(c)]; t += r.uniform(.28, .95)
    return fade(y, .003, .3), c
def shiver(x, l, r): c = _pad(x, .03, .12); return filt(c, 'high', 90, 2) + .2 * filt(c, 'high', 2800, 2), c
def door(x, l, r): c = _pad(x, .03, .3); y = filt(c, 'band', (160, 2100), 2); return fade(echo(y, room(.35, .7, r, .004, 5, .007), .25)[:len(c)], .003, .15), c
def floor(x, l, r): c = _pad(x, .05, .5); y = filt(echo(c, room(.6, .8, r), .5)[:len(c)], 'band', (90, 620), 3); return fade(y, .003, .2), c
def hollow(x, l, r):
    c = _pad(x, .05, 1.0); y = c * .7
    for d, g in ((.017, .4), (.031, .33)): y = add(y, warp(c, np.full(len(c), 1 + r.uniform(-.006, .006))), secs(d), g)[:len(c)]
    return fade(echo(filt(y, 'band', (130, 4200), 2), room(1.5, .7, r, .02, 6, .022), .34, .8)[:len(c)], .003, .5), c
def page(x, l, r): c = _pad(x, .03, .25); y = filt(c, 'band', (85, 6200), 2); return fade(echo(y, room(.4, .7, r), .12)[:len(c)], .003, .15), c
def copyradio(x, l, r):
    """Your own voice, on a set nobody switched on. A second copy runs a hair behind it."""
    c = _pad(x, .16, .25); y = c * .8; y = add(y, warp(c, np.full(len(c), .991)), secs(.011), .45)[:len(c)]; y = _radio(y.astype(np.float32), r) + crackle(len(c), r, 5, -47); return fade(y, .01, .05), c
def copycellar(x, l, r):
    c = _pad(x, .05, 1.0); y = add(c * .8, warp(c, np.full(len(c), .992)), secs(.012), .4)[:len(c)]; y = filt(echo(y, room(1.6, .8, r, .025, 8, .016), .48, .75)[:len(c)], 'band', (140, 1500), 2); return fade(y, .003, .5), c
def roomradio(x, l, r):
    """Roll Call: she starts on the radio and ends in the room with you."""
    c = _pad(x, .16, .5); n = len(c); k = np.clip((np.arange(n) / SR - n / SR * .36) / (n / SR * .12), 0, 1).astype(np.float32); a = _radio(c, r) + crackle(n, r, 9, -49, .0022); b = filt(c, 'high', 80, 2) + .3 * filt(c, 'low', 250, 2)
    return fade(a * (1 - k) * .8 + echo(b, room(.35, .8, r), .1)[:n] * k, .01, .2), c

TREAT = dict(radio=radio, ship=ship, fakeship=fakeship, tape=tape, dry=dry_, clean=clean, close=close, cellar=cellar, trapdoor=trapdoor, deep=deep, drip=drip_, shiver=shiver, door=door, floor=floor, hollow=hollow, page=page, copyradio=copyradio, copycellar=copycellar, roomradio=roomradio)

# ---------------------------------------------------------------- lines that are not plain speech
TUNE = [(0, 1.2), (3, .9), (7, 1.2), (5, .9), (2, 2.3)]                 # semitones above the first note, seconds. The same five as the accordion in tools/sound/make_fx.py
def hum(l, r):
    """June humming the accordion tune. A made voice: a soft buzz through the nose, then the radio."""
    out = silence(.1); f0 = 196.0
    for s, d in TUNE:
        n = secs(d); t = np.arange(n) / SR; f = f0 * 2 ** (s / 12) * (1 + .006 * np.sin(2 * np.pi * 5.2 * t) * np.clip(t / .5, 0, 1) - .035 * np.exp(-t * 14) + .003 * smooth_noise(n, 5, r)); ph = np.cumsum(f) / SR
        g = np.maximum(0, np.sin(2 * np.pi * ph)) ** 2.2 - .28 + r.standard_normal(n) * .03; y = filt(g, 'band', (200, 420), 1) + .5 * filt(g, 'band', (850, 1250), 1) + .3 * filt(g, 'band', (2100, 2700), 1)
        e = np.minimum(1, t / .09) * np.minimum(1, (d - t) / .16) * (1 + .1 * smooth_noise(n, 4, r)); out = np.concatenate([out, (y * e * .3).astype(np.float32), silence(.04)])
    return out
def tangle_hum(l, r):
    """The same tune from five men who each have only one note of it. They come in late and never quite stop."""
    c = silence(sum(d for _, d in TUNE) * 1.25 + 1.6); q = .3
    for i, (s, d) in enumerate(TUNE):
        d = d * 1.25 + .5; n = secs(d); t = np.arange(n) / SR; own = (.996, 1.006, .992, 1.004, .989)[i]; f = 110.0 * own * 2 ** (s / 12) * (1 - .05 * np.exp(-t * 7) + .012 * smooth_noise(n, 3, r)); ph = np.cumsum(f) / SR
        g = np.maximum(0, np.sin(2 * np.pi * ph)) ** 2.6 - .25 + r.standard_normal(n) * .1; a = (360, 400, 330, 420, 380)[i]; y = filt(g, 'band', (a * .6, a * 1.3), 1) + .45 * filt(g, 'band', (a * 2.1, a * 3.2), 1)
        e = np.minimum(1, t / .22) * np.minimum(1, (d - t) / .5) * (1 + .25 * smooth_noise(n, 5, r)); c = add(c, fade((y * e * .25).astype(np.float32)), secs(q), 1); q += TUNE[i][1] * 1.25
    return hollow(c, l, r)
def crowd_breath(l, r):
    """Hundreds of people breathing in at the same moment, then nothing."""
    n = secs(3.4); y = np.zeros(n, np.float32); t = np.arange(n) / SR
    for i in range(70):
        a = r.uniform(0, .5); e = np.clip((t - a) / (2.9 - a), 0, 1) ** r.uniform(1.1, 2) * (t < 2.95 + r.uniform(-.07, .05)); c = r.uniform(.8, 1.25); x = r.standard_normal(n) * e * (1 + .3 * smooth_noise(n, 11, r))
        y += filt(x, 'band', (420 * c, 800 * c), 2) * .5 + filt(x, 'band', (1250 * c, 2100 * c), 2) * .8 + filt(x, 'band', (2900 * c, 4300 * c), 2) * .35
    y = _pad(y / 9, .02, 1.3); return fade(echo(y, room(1.7, .6, r, .02, 6, .04), .55, .7)[:len(y)], .01, .6), y
CREW = [dict(bm_george=.7, am_fenrir=.3), dict(am_puck=.6, bm_lewis=.4), dict(bm_fable=.6, am_echo=.4), dict(am_onyx=.6, bm_daniel=.4), dict(am_liam=.6, bm_lewis=.4)]
ARGUE = {  # who, when, what
    'tangle.1': [(0, 0, 'Left. Left.'), (1, .55, 'No. Up.'), (2, .9, 'Who has the rope?'), (3, 1.7, 'Up.'), (4, 2.0, 'I had it. I had the rope.'), (0, 2.9, 'Left.')],
    'tangle.2': [(3, 0, 'Mind my arm.'), (1, .6, "That's my arm."), (4, 1.25, "That isn't yours."), (2, 1.6, 'Hold still.'), (0, 2.3, 'Mind my arm.')],
    'tangle.3': [(2, 0, 'Is it lit?'), (4, .5, 'Is it still lit?'), (0, 1.1, "Don't look."), (1, 1.5, "I can't see it."), (3, 2.1, "It's lit.")]}
def tangle(l, r):
    c = silence(.1)
    for who, at, words in ARGUE[l['id']]: p = (-3, 0, 1, -4, -1)[who]; x = speak(words, CREW[who], .82 / 2 ** (p / 12)); x = whisper(shift(x * (.09 / rms(x)), p), .35, r); c = add(c, fade(x), secs(at), 1 if who != 4 else .8)
    return hollow(c, l, r)
def helmet(r):
    """A brass helmet screwed shut: five turns, each tighter, then it seats."""
    out = silence(.5)
    for i in range(5):
        d = .62 - .05 * i; n = secs(d); t = np.arange(n) / SR; f = (74 - 9 * i) * (1 - .35 * t / d) * (1 + .12 * smooth_noise(n, 18, r)); tick = (np.diff(np.floor(np.cumsum(f) / SR), prepend=0) > 0) * r.uniform(.5, 1, n); y = np.zeros(n, np.float32)
        for fm, g, q in ((610 + 25 * i, 1, 60), (1490 + 40 * i, .8, 80), (2380, .6, 110), (3650, .35, 140)): m = secs(.05); k = np.sin(2 * np.pi * fm * np.arange(m) / SR) * np.exp(-np.arange(m) / SR * q); y += signal.fftconvolve(tick, k)[:n].astype(np.float32) * g
        out = np.concatenate([out, fade((y * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .5 * .16).astype(np.float32), .02, .04), silence(.2 + .04 * i)])
    m = secs(.5); t = np.arange(m) / SR; clunk = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) * g for f, d, g in ((142, 14, 1), (388, 20, .6), (905, 28, .3), (2210, 45, .12))); return np.concatenate([out, fade((clunk * .35).astype(np.float32), .001, .1), silence(.5)])
def suit_breath(r, total=11.0):
    """Eleven seconds of air through a valve: a hiss in, a slow bubbling out."""
    y = silence(total); at = .1
    for i in range(4):
        d = 1.15; n = secs(d); t = np.linspace(0, 1, n); x = r.standard_normal(n); a = (filt(x, 'band', (1400, 4200), 2) * .8 + filt(x, 'band', (500, 900), 2) * .6) * np.sin(np.pi * t ** .8) ** .8 * .075; y = add(y, fade(a.astype(np.float32), .05, .08), secs(at))[:secs(total)]
        d = 1.3; n = secs(d); t = np.arange(n) / SR; b = filt(r.standard_normal(n), 'band', (150, 600), 2) * .1 * np.sin(np.pi * t / d) ** .7
        for _ in range(26): j = int(r.integers(0, n - secs(.08))); m = secs(.07); k = np.arange(m) / SR; f = r.uniform(180, 620); b[j:j + m] += np.sin(2 * np.pi * (f * k + f * 2.5 * k * k)) * np.exp(-k * 50) * .07 * r.uniform(.3, 1)
        y = add(y, fade(b.astype(np.float32), .08, .15), secs(at + 1.3))[:secs(total)]; at += 2.76
    return y

def finish(line):
    """-> (finished sound, clean voice) for any line."""
    r = rng_for(line['id']); s = line['settings']; sp = s.get('special'); speech.MARKS.clear()
    if sp == 'hum': return radio(hum(line, r), line, r, .8)
    if sp == 'crowdbreath': return crowd_breath(line, r)
    if sp == 'tangle': return tangle(line, r)
    if sp == 'tanglehum': return tangle_hum(line, r)
    if sp == 'cough': return shiver(np.concatenate([cough(r), silence(.25), cough(r)]), line, r)
    x = dry(line, r)
    if sp == 'tape7':
        n = len(x) / SR; speech.MARKS += [(n + .5, '(a brass helmet is screwed shut)'), (n + 5.4, '(eleven seconds of breathing)')]
        x = np.concatenate([x, helmet(r), suit_breath(r)])
    return TREAT[s['treatment']](x, line, r)
