#!/usr/bin/env python3
"""The second pack of effects (c.mp3): things that were missing, and more versions of what is heard often. Same tools as make_fx.py, whose packs stay untouched.
Run: /opt/dt-tools/voice/bin/python tools/sound/make_fx2.py   -> assets/audio/fx/c.mp3, and its names added to fx.json"""
import ast, json, os, subprocess, sys
HERE=os.path.dirname(os.path.abspath(__file__)); src=open(os.path.join(HERE,'make_fx.py')).read(); tree=ast.parse(src)
# take only the helpers of make_fx.py (imports, functions, constants), none of the sounds
keep=[n for n in tree.body if isinstance(n,(ast.Import,ast.ImportFrom,ast.FunctionDef)) or isinstance(n,ast.Assign) and isinstance(n.value,(ast.Lambda,ast.Constant))]
__file__=os.path.join(HERE,'make_fx.py'); exec(compile(ast.Module(keep,[]),'make_fx','exec')); R=np.random.default_rng(41); S={}
OUT=os.path.join(HERE,'../../assets/audio/fx')
# ---------------------------------------------------------------- the beach
for i in range(5):
    f=R.uniform(480,900); x=np.zeros(N(.16)); add(x,sweep(.022,np.linspace(f,f*2.1,N(.022)))*ad(.022,.002,.01),.01); add(x,bp(white(.02),1800,6500)*ad(.02,.0004,.003)*.35,.03); add(x,modes(.06,[f*.5],[.012],[.3]),.03); put(f'bubble_pop{i+1}',x,.35)
for i in range(5): # a boot comes out of soft sand: the slurp, then the hole closes
    s=.75; r=np.linspace(.15,1,N(s))**2; x=bp(white(s),120,700)*hump(s,.55,1.4)*.9+bp(white(s),500,2200)*r*hump(s,.7,2)*.5; x*=.55+.45*np.sin(2*np.pi*np.cumsum(np.linspace(16,38,N(s)))/SR); q=R.uniform(150,210); add(x,sweep(.09,np.linspace(q,q*2.6,N(.09)))*hump(.09,.35)*.9,.56); put(f'mud_suck{i+1}',x,.6)
def wave(s,at,boom):
    x=np.zeros(N(s)); add(x,lp(white(s-at),160)*ad(s-at,.02,.28)*5*boom,at); add(x,modes(1.4,[34,52,71],[.4,.3,.2],[2,1.4,.8])*boom,at); add(x,bp(white(s-at),250,2600)*ad(s-at,.05,.45)*1.5,at); add(x,hp(white(s-at),2600)*hump(s-at,.3,1.3)*.55,at)
    add(x,bp(white(at+.2),140,1300)*np.linspace(0,1,N(at+.2))**2*.8,0); x+=grains(s,120,lambda:bp(white(.02),1500,8000)*ad(.02,.0005,.005)*1.1,lambda u:max(0,np.sin(np.pi*np.clip((u-.3)/.7,0,1)))); return x       # the lump coming, the blow, then the spray raining back
for i in range(4): put(f'wave_burst{i+1}',wave(R.uniform(3.2,4),R.uniform(.35,.6),R.uniform(.8,1.1)),.85)
put('wave_big',wave(5.5,1.5,1.3),.9)
# ---------------------------------------------------------------- hands and wood
for i in range(5):
    f=R.uniform(150,190); x=np.zeros(N(.5)); add(x,modes(.4,[f,f*1.9,f*3.3],[.07,.04,.02],[1.2,.7,.4],.03),0); add(x,modes(.4,[2350+90*i,3900,5300],[.05,.03,.02],[.5,.35,.2],.02),0); add(x,bp(white(.012),1800,9000)*ad(.012,.0003,.003)*1.4,0); put(f'hammer{i+1}',rev(x,.5,.2,3200),.8)
for i in range(5): f=R.uniform(88,120); x=np.zeros(N(.6)); add(x,modes(.5,[f,f*1.62,f*2.7,f*4.4],[.13,.09,.05,.02],[1.2,.8,.4,.2],.03),0); add(x,bp(white(.02),400,2600)*ad(.02,.0006,.005)*.6,0); put(f'wood_knock{i+1}',rev(x,.4,.18,1800),.6)
for i in range(2): put(f'bell_hand{i+1}',bell(742,3.2,.8),.6)
for i in range(2):
    x=np.zeros(N(2.6)); add(x,modes(1.6,[96,151,263,420,790],[.5,.4,.28,.16,.08],[1.4,1,.7,.5,.3],.01),1.15); add(x,bp(white(.05),300,4000)*ad(.05,.0005,.01)*1.6,1.15); [add(x,modes(.2,[R.uniform(900,1500),R.uniform(2200,3100)],[.05,.03],[.5,.3]),q) for q in (.02,.16)]; n=N(.9); f=np.linspace(52,30,n)*(1+.2*slow(.9,5,-1,1)); imp=(np.diff(np.floor(np.cumsum(f)/SR),prepend=0)>0)*R.uniform(.4,1,n); add(x,sum(bp(imp,c*.94,c*1.06)*g for c,g in ((540,1),(1180,.8),(2050,.5)))*hump(.9,.5)*3,.22); put(f'door_iron{i+1}',rev(x,1.4,.3,2200),.8)
# ---------------------------------------------------------------- breath: yours when you are hurt or spent, and the sleeping man's
for i in range(5):
    s=R.uniform(.62,.8); c=R.uniform(1150,1500); e=hump(s,.6,1.3)*(1+.18*slow(s,13,-1,1)); put(f'puff_in{i+1}',(bp(white(s),c*.45,c*1.1)*.5+bp(white(s),c,c*2.4))*e,.3)
    s=R.uniform(.7,.95); c=R.uniform(650,900); e=hump(s,.28,1.2)*(1+.15*slow(s,11,-1,1)); put(f'puff_out{i+1}',(bp(white(s),c*.5,c*1.3)+bp(white(s),c*1.7,c*3)*.35)*e,.3)
for i in range(3): # slow and deep, through an open mouth. Somebody finally asleep
    a,b=1.25,1.35; x=np.zeros(N(a+b+.2)); n=N(a); f=np.interp(np.linspace(0,1,n),[0,.5,1],[24,31,27])*(1+.06*slow(a,6,-1,1)); ph=np.cumsum(f)/SR; fl=np.exp(-(ph%1)*5.5); add(x,lp((bp(white(a),180,1100)*.9+bp(white(a),1100,1900)*.25)*(.25+.75*fl),1500)*hump(a,.6,1.2),0); add(x,bp(white(b),260,1300)*hump(b,.25,1.3)*.38,a+.05); put(f'snore{i+1}',rev(x,1.1,.25,1400),.4)
# ---------------------------------------------------------------- the dead, all at once: bare feet and breath, no screaming
s=4.5; x=grains(s,34,lambda:modes(.16,[R.uniform(60,105),R.uniform(150,240)],[.03,.018],[1,.5])+bp(white(.16),300,2400)*ad(.16,.002,.02)*.5,lambda u:min(1,u*4)*min(1,(1-u)*3))
for k in range(26): d=R.uniform(.7,1.5); add(x,bp(white(d),R.uniform(350,700),R.uniform(1500,3200))*hump(d,R.uniform(.3,.7),1.3)*.28,R.uniform(0,s-1.5))
put('crowd_panic',rev(x,1,.3,2000),.75)
# ---------------------------------------------------------------- more versions of what you hear often
for i in range(4,6): s=.9; x=bp(white(s),300,3500)*ad(s,.01,.16)+grains(s,60,lambda:sweep(.06,np.linspace(R.uniform(350,800),R.uniform(900,1700),N(.06)))*hump(.06)*.7,lambda u:np.exp(-u*3)); put(f'splash_small{i}',x,.6)
for i in range(4,6): s=1.5; x=bp(white(s),220,1900)*hump(s,.3,1.5)*.8+modes(s,[130,205],[.06,.04],[.5,.3]); add(x,modes(.5,[310,470,820],[.05,.04,.02],[.5,.4,.2],.05),.02); put(f'oar{i}',x,.55)
def knock(f,d=.12): return modes(.5,[f,f*1.7,f*2.6,f*4.3],[d,d*.6,d*.35,d*.15],[1,.6,.35,.2],.02)+fit(bp(white(.02),500,3000)*ad(.02,.0006,.004),N(.5))*.8
for i in range(4,6): put(f'knock_door{i}',rev(knock(138,.09),.5,.2),.75); s=.55; put(f'cloth{i}',bp(white(s),500,4200)*hump(s,.4,1)*(.5+.5*slow(s,14)),.3); put(f'tick{i}',modes(.3,[R.uniform(1700,2900),R.uniform(3200,5000)],[.03,.02],[1,.5]),.3)
for i in range(4,6): s=.7; f=np.linspace(700,1150,N(s))*(1+.1*slow(s,6,-1,1)); put(f'wipe{i}',sweep(s,f)*hump(s,.5)*.22*(1+.8*np.sin(2*np.pi*90*T(s)))+bp(white(s),1500,6000)*hump(s,.5)*.5,.35)
for i in range(4,6): x=np.zeros(N(.6)); add(x,modes(.3,[R.uniform(75,100),170,290],[.05,.03,.015],[1.5,.8,.4]),0); add(x,bp(white(.2),250,2600)*ad(.2,.001,.03),0); add(x,bp(white(.3),600,3000)*ad(.3,.02,.06)*.35,.03); put(f'hit_wet{i}',x,.8)
def throat(s,f0,f1,br=.5,form=(430,900,2300)):
    n=N(s); f=np.linspace(f0,f1,n)*(1+.03*slow(s,9,-1,1)+.05*slow(s,2,-1,1)); ph=np.cumsum(f)/SR; q=(2*(ph%1)-1)*(1-br)+R.standard_normal(n)*br*.5*(.6+.4*np.sin(2*np.pi*ph)); return sum(bp(q,c*.86,c*1.16)*g for c,g in zip(form,(1,.7,.35)))*hump(s,.35,.9)
for i in range(5,7): s=R.uniform(1.4,2.3); put(f'dead_moan{i}',rev(lp(throat(s,R.uniform(62,90),R.uniform(48,66),.6,(380,760,2100)),2600),1,.25,2000),.55)
for i in range(3,6):
    x=np.zeros(N(3)); q=0
    for k in range(R.integers(3,7)): d=R.uniform(.2,.38); f=np.interp(np.linspace(0,1,N(d)),[0,.3,1],[950,1500,1050])*R.uniform(.9,1.06); ph=np.cumsum(f)/SR; add(x,(2*(ph%1)-1)*hump(d,.4,1),q); q+=d+R.uniform(.05,.25)
    put(f'gull{i}',rev(bp(x,900,5200),1.5,.45),.3)
# ---------------------------------------------------------------- write the sprite
idx=json.load(open(os.path.join(OUT,'fx.json'))); idx={k:v for k,v in idx.items() if v[0]!='c'}; parts=[np.zeros(N(.1))]; pos=len(parts[0]); bad=[]
for k,(x,_) in S.items():
    if k in idx: bad.append('twice '+k)
    if not np.isfinite(x).all() or np.max(np.abs(x))>1 or np.std(x)<1e-4: bad.append(k)
    idx[k]=['c',round(pos/SR,5),round(len(x)/SR,5),0]; parts+=[x,np.zeros(N(.06))]; pos+=len(x)+N(.06)
a=np.concatenate(parts); f=os.path.join(OUT,'c.mp3'); subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-b:a','80k',f],input=(np.clip(a,-1,1)*32767).astype('<i2').tobytes(),check=True)
json.dump(idx,open(os.path.join(OUT,'fx.json'),'w'),separators=(',',':')); print(len(S),'sounds',round(len(a)/SR),'s',os.path.getsize(f)//1024,'KB, bad:',bad); sys.exit(1 if bad else 0)
