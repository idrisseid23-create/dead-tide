"""Speech-to-text check: each line is played to pocketsphinx, which must pick it out of every line in the game.
Lines with an echo on them are judged before the echo is added, because this old recogniser cannot hear through any echo at all.

Install once:  /opt/dt-tools/voice/bin/pip install --no-deps --target /opt/dt-tools/sphinx pocketsphinx
  hear.py run [part parts]     judge every line not judged yet (or one share of them)
  hear.py save                 write the results into voices.json as check.heard (run after make.py pack, which clears them)"""
import glob, hashlib, json, os, re, subprocess, sys
sys.path.insert(0, os.environ.get('SPHINX', '/opt/dt-tools/sphinx'))
from scipy import signal
from dsp import *
import lines, speech, treat

ECHO = {'cellar', 'trapdoor', 'deep', 'hollow', 'floor', 'copycellar'}
SOUNDS = {  # names and words the recogniser's dictionary lacks
    'pugh': 'P Y UW', 'skerry': 'S K EH R IY', 'voss': 'V AA S', 'ellery': 'EH L ER IY', 'joss': 'JH AA S', 'tarrant': 'T AE R AH N T',
    'orme': 'AO R M', 'deeley': 'D IY L IY', 'ivo': 'IY V OW', 'kessel': 'K EH S AH L', 'garrow': 'G AE R OW', 'achter': 'AE K T ER',
    'penhale': 'P EH N HH EY L', 'moyle': 'M OY L', 'tully': 'T AH L IY', 'sato': 'S AA T OW', 'rudd': 'R AH D', 'sarn': 'S AA R N',
    'ainslie': 'EY N Z L IY', 'vane': 'V EY N', 'botham': 'B OW TH AH M', 'weiss': 'V AY S', 'alaric': 'AE L ER IH K', 'stroud': 'S T R AW D',
    'farrow': 'F AE R OW', 'ida': 'AY D AH', 'brandt': 'B R AE N T', 'callum': 'K AE L AH M', 'reeve': 'R IY V', 'baptiste': 'B AE P T IY S T',
    'kittiwake': 'K IH T IY W EY K', 'solan': 'S OW L AH N', 'corran': 'K AO R AH N', 'dunlin': 'D AH N L IH N', 'sula': 'S UW L AH', 'muir': 'M Y UH R',
    'isobel': 'IH Z AH B EH L', 'kirsten': 'K ER S T AH N', 'mallaig': 'M AE L EY G', 'silas': 'S AY L AH S', 'elias': 'IH L AY AH S', 'thorne': 'TH AO R N',
    'gannet': 'G AE N AH T', 'hallam': 'HH AE L AH M', 'crowe': 'K R OW', 'amos': 'EY M AH S', 'lyle': 'L AY L', 'edmund': 'EH D M AH N D',
    'tuesday': 'T Y UW Z D EY', 'nash': 'N AE SH', 'lind': 'L IH N D', 'porthole': 'P AO R T HH OW L', 'readvertised': 'R IY AE D V ER T AY Z D', "mug's": 'M AH G Z',
    "shan't": 'SH AE N T', "view's": 'V Y UW Z', "cellar's": 'S EH L ER Z', "dunlin's": 'D AH N L IH N Z', "fog's": 'F AA G Z', "thorne's": 'TH AO R N Z'}
rows = json.load(open(speech.ROOT + '/voices.json')); use = [r for r in rows if 'special' not in r['settings'] and r['at'] is not None]
sig = lambda r: hashlib.sha1(json.dumps([r['id'], r['say'], r['settings']], sort_keys=True).encode()).hexdigest()[:16]
def known():
    out = {}
    for f in glob.glob(speech.CACHE + '/heard_*.json'): out.update(json.load(open(f)))
    return out
def words(r):
    t = speech.shown(re.sub(r'\[[^\]]*\]', ' ', r['say'])).replace('1962', 'nineteen sixty two').replace('2022', 'twenty twenty two').replace('re-adv', 'readv').lower()
    return [w for w in (w.strip("'") for w in re.sub(r"[^a-z' ]", ' ', t.replace('-', ' ')).split()) if w]

def run(part, parts):
    import pocketsphinx
    m = os.path.join(os.path.dirname(pocketsphinx.__file__), 'model/en-us'); have = {re.sub(r'\(\d\)', '', l.split()[0]) for l in open(m + '/cmudict-en-us.dict')}
    lost = sorted({w for r in use for w in words(r)} - have - set(SOUNDS))
    if lost: print('add to SOUNDS:', lost)
    d = pocketsphinx.Decoder(hmm=m + '/en-us', lm=None, dict=m + '/cmudict-en-us.dict', samprate=16000, loglevel='FATAL', beam=1e-60, wbeam=1e-40, pbeam=1e-60)
    for w in sorted({w for r in use for w in words(r)} - have): w in SOUNDS and d.add_word(w, SOUNDS[w], False)
    can = [r for r in use if not set(words(r)) & set(lost)]; texts = sorted({' '.join(words(r)) for r in can})
    d.add_jsgf_string('all', '#JSGF V1.0;\ngrammar g;\npublic <l> = ' + ' | '.join(texts) + ' ;'); d.activate_search('all')
    done, out, files = known(), {}, {}; todo = [r for r in can if sig(r) not in done][part::parts]
    for r in todo:
        f = r['file']
        if r['settings']['treatment'] in ECHO: x = speech.dry(r, rng_for(r['id']))
        else:
            if f not in files: files[f] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', speech.ROOT + '/' + f, '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-'], capture_output=True, check=True).stdout, '<f4')
            x = files[f][secs(r['at']):secs(r['at'] + r['dur'])]
        y = signal.resample_poly(np.concatenate([silence(.2), x, silence(.2)]), 2, 3); d.start_utt(); d.process_raw((y / np.abs(y).max() * 20000).astype('<i2').tobytes(), full_utt=True); d.end_utt()
        got = d.hyp().hypstr if d.hyp() else ''; want = ' '.join(words(r)); ok = got == want or (len(got) > .75 * len(want) and want.startswith(got)); out[sig(r)] = bool(ok)
        if not ok: print('  missed', r['id'], '|', want[:50], '| heard:', got[:50], flush=True)
        json.dump(out, open(f'{speech.CACHE}/heard_{os.getpid()}.json', 'w'))
    print(f'{sum(out.values())} of {len(out)} picked right out of {len(texts)}')

if __name__ == '__main__':
    if sys.argv[1:2] == ['save']:
        k = known(); n = [0, 0]
        for r in use:
            if sig(r) in k: r['check']['heard'] = k[sig(r)]; r['check']['heard_on'] = 'before echo' if r['settings']['treatment'] in ECHO else 'finished'; n[0] += k[sig(r)]; n[1] += 1
        lines.save(rows); print(f'{n[0]} of {n[1]} lines heard right, {len(rows) - n[1]} not judged')
    else: run(*(int(a) for a in (sys.argv[2:4] or (0, 1))))
