"""Speech-to-text check. Plays each finished line, out of the MP3, to pocketsphinx, which must pick it out of every line in the game.
Install once:  /opt/dt-tools/voice/bin/pip install --no-deps --target /opt/dt-tools/sphinx pocketsphinx
Run:           SPHINX=/opt/dt-tools/sphinx /opt/dt-tools/voice/bin/python tools/voice/hear.py 0 0.25      (a share of the lines, 0..1)
               ... hear.py save      writes the results into voices.json as check.heard"""
import sys, json, re, os, subprocess
sys.path.insert(0, os.environ.get('SPHINX', '/opt/dt-tools/sphinx'))
from scipy import signal
from pocketsphinx import Decoder
import pocketsphinx, speech
from dsp import *
m=os.path.join(os.path.dirname(pocketsphinx.__file__),'model','en-us')
rows=json.load(open(speech.ROOT + '/voices.json')); D=set()
for ln in open(m+'/cmudict-en-us.dict'): D.add(re.sub(r'\(\d\)','',ln.split()[0]))
ADD=dict(pugh='P Y UW',skerry='S K EH R IY',voss='V AA S',ellery='EH L ER IY',joss='JH AA S',tarrant='T AE R AH N T',orme='AO R M',deeley='D IY L IY',ivo='IY V OW',kessel='K EH S AH L',garrow='G AE R OW',achter='AE K T ER',penhale='P EH N HH EY L',moyle='M OY L',tully='T AH L IY',sato='S AA T OW',rudd='R AH D',sarn='S AA R N',ainslie='EY N Z L IY',vane='V EY N',botham='B OW TH AH M',weiss='V AY S',alaric='AE L ER IH K',stroud='S T R AW D',farrow='F AE R OW',ida='AY D AH',brandt='B R AE N T',callum='K AE L AH M',reeve='R IY V',baptiste='B AE P T IY S T',kittiwake='K IH T IY W EY K',solan='S OW L AH N',corran='K AO R AH N',dunlin='D AH N L IH N',sula='S UW L AH',muir='M Y UH R',isobel='IH Z AH B EH L',kirsten='K ER S T AH N',mallaig='M AE L EY G',silas='S AY L AH S',elias='IH L AY AH S',thorne='TH AO R N',gannet='G AE N AH T',hallam='HH AE L AH M',crowe='K R OW',amos='EY M AH S',lyle='L AY L',edmund='EH D M AH N D',tuesday='T Y UW Z D EY',nash='N AE SH',lind='L IH N D',porthole='P AO R T HH OW L',readvertised='R IY AE D V ER T AY Z D')
ADD.update({"mug's":'M AH G Z',"shan't":'SH AE N T',"view's":'V Y UW Z',"cellar's":'S EH L ER Z',"dunlin's":'D AH N L IH N Z',"fog's":'F AA G Z',"thorne's":'TH AO R N Z'})
W=lambda t:[w.strip("'") if w.strip("'") not in ("","'") else '' for w in re.sub(r"[^a-z' ]",' ',re.sub(r'\([^)]*\)','',t.lower()).replace('-',' ')).split()]
if sys.argv[1:] == ['save']:
    import glob, lines; res = {}
    for f in glob.glob(speech.CACHE + '/heard_*.json'): res.update(json.load(open(f)))
    for r in rows:
        if r['id'] in res and r.get('check'): r['check']['heard'] = res[r['id']]
    lines.save(rows); print(sum(res.values()), 'of', len(res), 'heard right'); sys.exit()
use=[r for r in rows if 'special' not in r['settings'] and r['at'] is not None]
def norm(r): return [w for w in W(speech.shown(re.sub(r'\[[^\]]*\]',' ',r['say'])).replace('1962','nineteen sixty two').replace('2022','twenty twenty two').replace('re-adv','readv')) if w]
miss=sorted({w for r in use for w in norm(r) if w not in D and w not in ADD}); print('no sound spelling for:',miss)
d=Decoder(hmm=m+'/en-us',lm=None,dict=m+'/cmudict-en-us.dict',samprate=16000,loglevel='FATAL',beam=1e-60,wbeam=1e-40,pbeam=1e-60)
for w in sorted({w for r in use for w in norm(r)}):
    if w not in D and w in ADD: d.add_word(w,ADD[w],False)
ok_rows=[r for r in use if all(w in D or w in ADD for w in norm(r))]
texts=sorted({' '.join(norm(r)) for r in ok_rows})
d.add_jsgf_string('all','#JSGF V1.0;\ngrammar g;\npublic <l> = '+' | '.join(texts)+' ;'); d.activate_search('all')
cache={}; hit=0; wrong=[]; lo,hi=(float(a) for a in (sys.argv[1:3] or (0,1))); part=ok_rows[int(lo*len(ok_rows)):int(hi*len(ok_rows))]; res={}
for r in part:
    f=r['file']
    if f not in cache: cache[f]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',speech.ROOT + '/' + f,'-f','f32le','-ar','24000','-ac','1','-'],capture_output=True).stdout,'<f4')
    a=secs(r['at']); x=cache[f][a:a+secs(r['dur'])]; y=signal.resample_poly(np.concatenate([silence(.2),x,silence(.2)]),2,3); y=(y/np.abs(y).max()*20000).astype('<i2')
    d.start_utt(); d.process_raw(y.tobytes(),full_utt=True); d.end_utt(); h=d.hyp(); got=h.hypstr if h else ''; want=' '.join(norm(r)); good=got==want or (len(got)>.75*len(want) and want.startswith(got)); hit+=good; res[r['id']]=bool(good)
    if not good: wrong.append((r['id'],' '.join(norm(r))[:60],'-> '+got[:60]))
print(f'picked right: {hit} of {len(part)}, out of {len(texts)} choices')
for w in wrong: print(w)
os.makedirs(speech.CACHE, exist_ok=True); json.dump(res, open(f'{speech.CACHE}/heard_{lo}_{hi}.json', 'w'))
