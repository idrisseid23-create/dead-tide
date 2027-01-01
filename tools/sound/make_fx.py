#!/usr/bin/env python3
"""Every sound effect in DEAD TIDE, made from maths (noise, struck modes, grains). No recordings.
Run: /opt/dt-tools/voice/bin/python tools/sound/make_fx.py   -> assets/audio/fx/*.mp3 + fx.json
Loops are periodic (made with FFT shaping) and stored with a margin either side, so MP3 padding cannot click."""
import numpy as np, json, subprocess, os, sys
from scipy.signal import butter, sosfilt, fftconvolve
SR=44100; R=np.random.default_rng(1962)
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..'); OUT=os.path.join(ROOT,'assets/audio/fx'); os.makedirs(OUT,exist_ok=True)
N=lambda s:int(s*SR); T=lambda s:np.arange(N(s))/SR
def white(s): return R.standard_normal(N(s))
def shaped(s,f):   # periodic coloured noise; f(freq) -> gain
    n=N(s); X=np.fft.rfft(R.standard_normal(n)); fr=np.fft.rfftfreq(n,1/SR); X*=f(np.maximum(fr,.01)); X[0]=0; x=np.fft.irfft(X,n); return x/(np.std(x)+1e-9)
def peak(c,w): return lambda f:np.exp(-.5*(np.log2(f/c)/w)**2)
def slow(s,hz,lo=0,hi=1): # periodic slow random curve between lo and hi
    x=shaped(s,lambda f:(f<hz)*1.0) ; x=(x-x.min())/(np.ptp(x)+1e-9); return lo+(hi-lo)*x
def bp(x,a,b,o=2): return sosfilt(butter(o,[a/(SR/2),min(b,SR*.49)/(SR/2)],'band',output='sos'),x)
def lp(x,a,o=2): return sosfilt(butter(o,a/(SR/2),'low',output='sos'),x)
def hp(x,a,o=2): return sosfilt(butter(o,a/(SR/2),'high',output='sos'),x)
def ad(s,a,d): t=T(s); return np.minimum(1,t/max(a,1e-4))*np.exp(-np.maximum(0,t-a)/d)
def hump(s,p=.4,k=2): t=np.linspace(0,1,N(s)); return np.sin(np.pi*t**(np.log(.5)/np.log(p)))**k
def modes(s,fs,ds,am,det=0): t=T(s); return sum(a*np.exp(-t/d)*np.sin(2*np.pi*f*(1+R.normal(0,det))*t+R.uniform(0,6)) for f,d,a in zip(fs,ds,am))
def add(x,y,at,g=1): # mix y into x at seconds
    i=N(at); m=min(len(y),len(x)-i); 
    if m>0: x[i:i+m]+=y[:m]*g
    return x
def grains(s,rate,fn,env=None): # many small events
    x=np.zeros(N(s)); k=R.poisson(rate*s)
    for _ in range(k):
        t=R.uniform(0,s); g=1 if env is None else env(t/s)
        if g>0: add(x,fn(),t,g*R.uniform(.3,1))
    return x
def rev(x,d=.6,mix=.25,cut=3500,pre=.01): ir=lp(white(d*2.2),cut)*np.exp(-T(d*2.2)/(d/2.2)); ir/=np.sqrt(np.sum(ir**2)); w=fftconvolve(np.concatenate([x,np.zeros(len(ir))]),ir)[:len(x)+len(ir)]; y=np.concatenate([x,np.zeros(len(ir))]); return y*(1-mix)+np.roll(w,N(pre))*mix
def nm(x,p=.8): return x/(np.max(np.abs(x))+1e-9)*p
def fade(x,a=.003,b=.02): x=x.copy(); i,j=N(a),N(b); x[:i]*=np.linspace(0,1,i); x[-j:]*=np.linspace(1,0,j); return x
def sweep(s,f): # sine with frequency curve f (array)
    return np.sin(2*np.pi*np.cumsum(f)/SR)
def fit(x,n): return x[:n] if len(x)>=n else np.concatenate([x,np.zeros(n-len(x))])
S={}                                   # name -> (array, loop)
def put(n,x,p=.8): S[n]=(fade(nm(x,p)),False)
def loop(n,x,p=.5): S[n]=(nm(x,p),True)
# ---------------------------------------------------------------- footsteps
def step(kind):
    L=.42; x=np.zeros(N(L)); heel,toe=.01,R.uniform(.09,.13)
    thud=lambda f,d,g:modes(.2,[f,f*1.9,f*3.1],[d,d*.6,d*.3],[1,.4,.15],.05)*g
    if kind=='sand':
        for t,g in((heel,1),(toe,.7)): add(x,bp(white(.16),300,2600)*hump(.16,.3)*g,t); add(x,thud(70,.03,1.2),t)
        x+=grains(L,500,lambda:hp(white(.004),3000)*.25,lambda u:np.exp(-((u-.35)/.2)**2))
    if kind=='wetsand':
        for t,g in((heel,1),(toe,.8)): add(x,bp(white(.2),180,1400)*hump(.2,.25)*g,t); add(x,thud(62,.04,1.6),t)
        f=np.linspace(900,350,N(.07))*R.uniform(.8,1.2); add(x,sweep(.07,f)*hump(.07)*.35,.22); add(x,bp(white(.12),700,3200)*hump(.12,.2)*.5,.2)
    if kind=='shell':
        x+=grains(L,900,lambda:modes(.012,[R.uniform(2500,7000)],[.0025],[1]),lambda u:np.exp(-((u-.08)/.06)**2)+.8*np.exp(-((u-.33)/.07)**2)); add(x,thud(95,.025,1),heel)
    if kind=='rock':
        for t,g in((heel,1),(toe,.6)): add(x,bp(white(.03),900,5200)*ad(.03,.001,.006)*g,t); add(x,thud(120,.02,1),t)
        add(x,bp(white(.15),1500,6000)*hump(.15)*.12,.12)
    if kind=='grass':
        for t,g in((heel,1),(toe,.8)): add(x,bp(white(.2),1500,7500)*hump(.2,.35)*g*.6,t); add(x,thud(65,.03,1),t)
    if kind=='wood':
        f=R.uniform(85,125)
        for t,g in((heel,1),(toe,.6)): add(x,modes(.3,[f,f*2.3,f*3.9,f*6.1],[.09,.05,.03,.02],[1,.6,.35,.2],.03)*g,t); add(x,bp(white(.02),1200,5000)*ad(.02,.001,.005)*.5,t)
    if kind=='metal':
        f=R.uniform(260,340)
        for t,g in((heel,1),(toe,.7)): add(x,modes(.4,[f,f*2.76,f*5.4,f*8.9,f*1.5],[.16,.12,.07,.04,.2],[.7,.6,.5,.3,.4],.02)*g,t); add(x,bp(white(.02),2000,8000)*ad(.02,.001,.004),t)
    if kind=='stone':
        for t,g in((heel,1),(toe,.55)): add(x,bp(white(.025),700,4200)*ad(.025,.001,.007)*g,t); add(x,thud(105,.03,.9),t)
        return rev(x,.9,.3,2600)
    if kind=='water':
        x=bp(white(L),250,3000)*hump(L,.3); x+=grains(L,90,lambda:sweep(.05,np.linspace(R.uniform(400,900),R.uniform(1000,1900),N(.05)))*hump(.05)*.6,lambda u:np.sin(np.pi*u))
    return x
for k in 'sand wetsand shell rock grass wood metal stone water'.split():
    for i in range(5): put(f'step_{k}{i+1}',step(k),.55)
# ---------------------------------------------------------------- sea, wind, rain loops
def sea(s,rough):
    x=shaped(s,lambda f:1/(1+(f/120))**.9*(f>25)/(1+(f/5000)**2))*slow(s,.25,.35,1); return x+shaped(s,lambda f:peak(900 if rough else 500,1.3)(f))*slow(s,.4,.05,.55)*(1.2 if rough else .5)
loop('sea_calm',sea(14,0),.42); loop('sea_storm',sea(14,1)+shaped(14,lambda f:peak(60,.7)(f))*slow(14,.5,.1,1)*.9,.6)
def wind(s,c,q,lo,res):
    # noise through a slowly wandering resonance: sum of fixed bands cross-faded by slow curves (stays periodic)
    x=shaped(s,lambda f:peak(c*.5,1)(f))*.5
    for k in range(5): x=x+shaped(s,peak(c*(1.22**k),q))*slow(s,.35,lo,1)**2.5*res
    return x
loop('wind_low',wind(16,160,.5,0,.5),.42); loop('wind_howl',wind(16,420,.07,0,1),.5); loop('wind_gap',wind(12,900,.05,0,1.1),.35)
loop('rain_light',shaped(10,lambda f:peak(5200,.9)(f))*.6+np.roll(grains(10,260,lambda:bp(white(.01),2500,9000)*ad(.01,.0005,.002)*2),0),.35)
loop('rain_heavy',shaped(10,lambda f:peak(3200,1.5)(f))+grains(10,380,lambda:bp(white(.012),900,6000)*ad(.012,.0005,.003)*2.2),.45)
loop('rain_glass',shaped(8,lambda f:peak(2600,.8)(f))*.25+grains(8,110,lambda:modes(.05,[R.uniform(1600,3400)],[.008],[1.6])+bp(white(.05),1500,7000)*ad(.05,.0005,.004)),.4)
loop('underwater',shaped(12,lambda f:peak(90,.9)(f))*slow(12,.3,.4,1)+shaped(12,peak(300,.4))*slow(12,.5,0,.25),.55)
loop('room_tone',shaped(10,lambda f:1/f**1.1*(f>30))*slow(10,.3,.6,1),.18)
# ---------------------------------------------------------------- machines
t=T(8); h=sum(np.sin(2*np.pi*50*k*t+k)*a for k,a in((1,.5),(2,1),(3,.25),(4,.5),(6,.3),(8,.15),(12,.08))); loop('lamp_hum',h*(1+.06*np.sin(2*np.pi*.5*t))+shaped(8,peak(2400,.5))*.06,.4)
def engine(s,hz):
    n=int(s*hz); x=np.zeros(N(s)); L=.16
    for i in range(n):
        p=modes(L,[58,97,171,330],[.035,.03,.016,.009],[1,.8,.45,.25],.03)+bp(white(L),200,2600)*ad(L,.002,.018)*.5
        j=int(i/hz*SR); idx=(np.arange(len(p))+j)%len(x); x[idx]+=p*(1 if i%2 else .82)*R.uniform(.93,1.05)
    return x+shaped(s,lambda f:peak(140,.6)(f))*.12
loop('generator',engine(4,11),.6)
loop('fire',shaped(9,lambda f:peak(150,1)(f))*slow(9,2,.3,1)*.25+grains(9,13,lambda:bp(white(.02),900,7000)*ad(.02,.0004,R.uniform(.001,.005))*3),.35)
loop('static',shaped(6,peak(2000,.9))*slow(6,3,.5,1)+grains(6,25,lambda:white(.003)*3),.3)
loop('tape_hiss',shaped(6,lambda f:peak(5500,1)(f))*slow(6,1,.8,1),.14)
t=T(11); b=np.where(t<4.6,np.sin(np.pi*np.clip(t/4.6,0,1))**1.6,0)+np.where((t>5.2)&(t<10.4),np.sin(np.pi*np.clip((t-5.2)/5.2,0,1))**1.4*.8,0)
loop('deep_breath',(shaped(11,peak(110,.7))+shaped(11,peak(420,.5))*.35+shaped(11,peak(38,.4))*.9)*b,.6)
def drag(s): return bp(white(s),150,1700)*(.4+.6*np.abs(np.sin(2*np.pi*T(s)*1)))
loop('drag_sand',shaped(4,peak(700,1.1))*(.25+.75*np.abs(np.sin(np.pi*T(4)*1.5)))+shaped(4,peak(90,.5))*.3,.4)
loop('tower_groan',sum(shaped(13,peak(f,.03))*slow(13,.4,0,1)**4*g for f,g in((62,1),(93,.8),(141,.5),(210,.3))),.4)
# ---------------------------------------------------------------- shore
for i in range(5):
    s=R.uniform(4.2,5.4); up=hump(s,.22,1.4); x=bp(white(s),180,2600)*up+hp(white(s),3500)*hump(s,.5,1.2)*.2
    x+=grains(s,160,lambda:modes(.02,[R.uniform(1400,4800)],[.003],[1.3]),lambda u:max(0,np.sin(np.pi*np.clip((u-.35)/.65,0,1)))**1.3); put(f'wash{i+1}',x,.5)
for i in range(3): s=.9; x=bp(white(s),300,3500)*ad(s,.01,.16)+grains(s,60,lambda:sweep(.06,np.linspace(R.uniform(350,800),R.uniform(900,1700),N(.06)))*hump(.06)*.7,lambda u:np.exp(-u*3)); put(f'splash_small{i+1}',x,.6)
for i in range(2): s=2.4; x=lp(white(s),900)*ad(s,.02,.35)*1.6+bp(white(s),500,5000)*ad(s,.06,.5)*.6+modes(s,[48,71],[.25,.18],[1.3,.8]); x+=grains(s,70,lambda:sweep(.08,np.linspace(R.uniform(200,600),R.uniform(700,1400),N(.08)))*hump(.08)*.5,lambda u:np.exp(-u*2)); put(f'splash_big{i+1}',x,.85)
for i in range(2): s=2.2; put(f'bubbles{i+1}',lp(grains(s,38,lambda:(lambda d:sweep(d,np.linspace(f0:=R.uniform(140,520),f0*R.uniform(1.3,2),N(d)))*hump(d,.3))(R.uniform(.04,.14)),lambda u:np.sin(np.pi*u)),1200),.55)
for i in range(5): f=R.uniform(900,1900); x=np.zeros(N(.5)); add(x,sweep(.045,np.linspace(f,f*1.55,N(.045)))*ad(.045,.001,.015),0); add(x,bp(white(.01),2000,7000)*ad(.01,.0005,.002)*.3,0); put(f'drip{i+1}',rev(x,1.1,.35,4000),.5)
for i in range(3): s=1.5; x=bp(white(s),220,1900)*hump(s,.3,1.5)*.8+modes(s,[130,205],[.06,.04],[.5,.3]); add(x,modes(.5,[310,470,820],[.05,.04,.02],[.5,.4,.2],.05),.02); put(f'oar{i+1}',x,.55)
# ---------------------------------------------------------------- bells
def bell(f,s,strike=1,rust=0):
    r=[.5,1,1.19,1.5,2,2.52,3.01,4.17,5.43]; d=[3.2,2.4,1.7,1.3,1.1,.7,.5,.3,.2]; a=[.55,.8,.7,.35,.7,.4,.3,.22,.15]; x=modes(s,[f*k*(1+.0025*R.normal()) for k in r],[k*s/5 for k in d],a)+modes(s,[f*k*1.004 for k in r],[k*s/5 for k in d],[k*.5 for k in a])
    add(x,bp(white(.03),1500,7000)*ad(.03,.0005,.006)*2*strike,0)
    if rust: x+=bp(white(s),f*2,f*7)*ad(s,.002,.05)*.5
    return x
for i in range(3): x=np.zeros(N(5.5)); add(x,bell(515,4.5,1,1),0); add(x,bell(515,3.5,.5,1),R.uniform(.55,.8),.5); put(f'bell_beach{i+1}',x,.75)
put('bell_crowe',rev(lp(bell(146,7,.7),1800),2,.35,900),.8); put('bell_far',rev(lp(bell(146,7,.3),420),3,.6,500),.4); put('bell_ship',bell(390,4),.7)
# ---------------------------------------------------------------- knocks, doors, creaks
def knock(f,d=.12): return modes(.5,[f,f*1.7,f*2.6,f*4.3],[d,d*.6,d*.35,d*.15],[1,.6,.35,.2],.02)+fit(bp(white(.02),500,3000)*ad(.02,.0006,.004),N(.5))*.8
for i in range(3): put(f'knock_cellar{i+1}',rev(lp(knock(74,.16),900),1.8,.45,900),.85); put(f'knock_door{i+1}',rev(knock(138,.09),.5,.2),.75)
for i in range(3): x=knock(66,.22)*1.5+fit(bp(white(.35),90,2400)*ad(.35,.002,.06),N(.5)); put(f'door_hit{i+1}',rev(x,.9,.3,2000),.95)
def creak(s,f0,f1,q=1): # stick-slip: pulses through wood modes
    n=N(s); f=np.linspace(f0,f1,n)*(1+.25*slow(s,4,-1,1)); ph=np.cumsum(f)/SR; imp=(np.diff(np.floor(ph),prepend=0)>0)*R.uniform(.4,1,n); x=sum(bp(imp,c*.92,c*1.08)*g for c,g in((310*q,1),(720*q,.8),(1250*q,.5),(2100*q,.3))); return x*hump(s,.4,1)
for i in range(5): put(f'creak{i+1}',rev(creak(R.uniform(.6,1.5),R.uniform(22,50),R.uniform(40,95),R.uniform(.7,1.3)),.7,.2),.4)
for i in range(2): put(f'rope{i+1}',creak(1.6,16,38,.55),.4); put(f'boat_creak{i+1}',creak(1.3,14,30,.45)+np.zeros(1),.42)
def latch(): return modes(.25,[620,1480,2650,4100],[.05,.03,.02,.01],[.6,.7,.5,.3],.03)+fit(bp(white(.012),1500,8000)*ad(.012,.0004,.003)*1.5,N(.25))
x=np.zeros(N(1.9)); add(x,latch(),0); add(x,creak(1.4,18,44,.6),.25,1.3); put('door_open',rev(x,.8,.25),.65)
x=np.zeros(N(1.4)); add(x,creak(.6,42,20,.6),0,.8); add(x,knock(62,.2)*1.8,.62); add(x,latch(),.68); put('door_close',rev(x,.9,.3),.85)
x=np.zeros(N(1.5)); add(x,creak(.5,30,50,.8),0,.6); add(x,knock(95,.13)*1.5,.55); add(x,modes(.6,[210,540,1310],[.15,.1,.05],[.7,.6,.4]),.56); put('door_bar',rev(x,.7,.25),.8)
x=np.zeros(N(1.6)); add(x,creak(.7,12,20,1.7),0,.7); add(x,latch(),.85,.7); put('handle',x,.45)
x=np.zeros(N(2.2)); [add(x,modes(.25,[R.uniform(900,2400),R.uniform(2500,5200)],[.04,.02],[1,.6]),R.uniform(0,1.9),R.uniform(.3,1)) for _ in range(34)]; put('chain',rev(x,.8,.25),.6)
for i in range(3): put(f'tick{i+1}',modes(.3,[R.uniform(1700,2900),R.uniform(3200,5000)],[.03,.02],[1,.5]),.3)
# ---------------------------------------------------------------- lamp and jobs
x=np.zeros(N(2.6)); add(x,latch()*1.5,0); add(x,modes(1.2,[41,63,96],[.4,.3,.15],[1.6,1,.6]),.12); add(x,bp(white(1.5),80,900)*ad(1.5,.02,.3),.12); tt=T(2); add(x,np.sin(2*np.pi*np.cumsum(60+40*(1-np.exp(-tt*3)))/SR)*np.minimum(1,tt*2)*np.exp(-tt*.9)*.4,.3); put('lamp_on',rev(x,1,.3),.95)
x=np.zeros(N(2.8)); add(x,latch()*1.3,0); tt=T(2.5); add(x,np.sin(2*np.pi*np.cumsum(100*np.exp(-tt*1.1)+18)/SR)*np.exp(-tt*1.2),.02); put('lamp_off',rev(x,1.2,.35),.85)
put('switch',rev(latch(),.4,.15),.6); put('click',modes(.05,[2100,3900],[.006,.004],[1,.6])+fit(white(.003),N(.05))*.6,.35)
x=grains(1.3,120,lambda:modes(.1,[R.uniform(2600,8500)],[R.uniform(.01,.04)],[1]),lambda u:np.exp(-u*5)); add(x,bp(white(.06),2000,12000)*ad(.06,.0005,.012)*6,0); put('bulb_break',x,.75)
x=grains(2.6,170,lambda:modes(.16,[R.uniform(1500,7000)],[R.uniform(.02,.07)],[1]),lambda u:np.exp(-u*4)); add(x,bp(white(.2),500,9000)*ad(.2,.0006,.04)*8,0); add(x,modes(.4,[130,240],[.06,.04],[4,3]),0); put('glass_break',rev(x,.8,.25),.97)
for i in range(3): s=.7; f=np.linspace(700,1150,N(s))*(1+.1*slow(s,6,-1,1)); put(f'wipe{i+1}',sweep(s,f)*hump(s,.5)*.22*(1+.8*np.sin(2*np.pi*90*T(s)))+bp(white(s),1500,6000)*hump(s,.5)*.5,.35)
x=np.zeros(N(1.6)); [add(x,creak(.22,60,80,2.6),.3*k,.5) for k in range(4)]; add(x,latch(),1.3,.5); put('bulb_screw',x,.45)
s=6; g=shaped(s,peak(420,.6))*(.6+.4*np.sin(2*np.pi*3.2*T(s)+2*slow(s,2)))+shaped(s,peak(140,.4))*.7*np.abs(np.sin(2*np.pi*1.6*T(s))); x=g*np.minimum(1,T(s)*4); put('pour',fade(x,.1,.5),.55)
for i in range(3): s=1.1; x=grains(s,70,lambda:modes(.05,[R.uniform(700,1500)],[.01],[1]),lambda u:(u<.5)*1.0); add(x,engine(.7,7)*np.linspace(1,0,N(.7)),.3,.5+.25*i); put(f'starter{i+1}',x,.7)
e=engine(3,11); x=e*np.minimum(1,T(3)*1.2); put('gen_start',x,.8)
x=np.zeros(N(2.6)); tt=0; gap=.09
while tt<2.1: add(x,modes(.2,[58,97,171],[.04,.03,.016],[1,.8,.4]),tt,1-tt/2.6); tt+=gap; gap*=1.14
put('gen_die',x,.8)
put('can',rev(modes(.6,[180,415,760,1320],[.12,.1,.07,.04],[1,.7,.5,.3])+fit(lp(white(.3),700)*ad(.3,.01,.08),N(.6))*.5,.4,.15),.6)
for i in range(3): s=.55; put(f'cloth{i+1}',bp(white(s),500,4200)*hump(s,.4,1)*(.5+.5*slow(s,14)),.3)
x=bp(white(1.3),150,1500)*hump(1.3,.3)*.8; add(x,modes(.4,[58,88],[.08,.05],[1.6,1]),.55); put('body_roll',x,.6)
x=np.zeros(N(.9)); add(x,modes(.6,[52,79,120],[.1,.07,.04],[1.6,1,.5]),0); add(x,bp(white(.5),200,2500)*ad(.5,.003,.07),0); put('body_drop',x,.75)
s=1.4; put('sheet',bp(white(s),900,6500)*hump(s,.45,1)*(.4+.6*slow(s,9)),.35)
x=grains(1.4,42,lambda:bp(white(R.uniform(.03,.09)),2200,7500)[:N(.03)]*hump(.03)); put('pen',x,.25)
for i in range(2): s=.5; put(f'page{i+1}',bp(white(s),1400,8000)*hump(s,.3)*(.3+.7*slow(s,20)),.32)
x=np.zeros(N(.9)); [add(x,modes(.3,[R.uniform(3800,4300),R.uniform(6200,7600)],[.06,.04],[1,.6]),q) for q in(0,.07,.19,.25)]; put('coin',x,.35)
x=grains(1.8,24,lambda:modes(.08,[R.uniform(500,1100),R.uniform(1500,2600)],[.02,.01],[1,.6]))+creak(1.8,20,24,.8)*.4; put('winch',x,.5)
x=bp(white(5),100,1800)*np.abs(np.sin(2*np.pi*.5*T(5)))**1.5; put('pump',x,.45)
# ---------------------------------------------------------------- weapons
for i in range(2): s=.35; put(f'swing{i+1}',bp(white(s),300,1800)*hump(s,.55,3),.45)
for i in range(3): x=np.zeros(N(.6)); add(x,modes(.3,[R.uniform(75,100),170,290],[.05,.03,.015],[1.5,.8,.4]),0); add(x,bp(white(.2),250,2600)*ad(.2,.001,.03),0); add(x,bp(white(.3),600,3000)*ad(.3,.02,.06)*.35,.03); put(f'hit_wet{i+1}',x,.8)
s=3; x=bp(white(s),150,3000)*ad(s,.004,.12)*2; x[:]+=bp(white(s),900,7000)*hump(s,.15,1)*.25; put('flare',rev(x,1.2,.25),.85)
x=np.zeros(N(1)); add(x,modes(.5,[92,180,410],[.06,.05,.03],[1.5,1,.6]),0); add(x,bp(white(.5),800,6000)*ad(.5,.001,.05),0); put('harpoon',x,.8)
x=np.zeros(N(1.2)); add(x,white(.6)*ad(.6,.0005,.03)*2,0); add(x,lp(white(1),300)*ad(1,.002,.15)*3,0); put('shotgun',rev(x,1.8,.35,2500),.97)
# ---------------------------------------------------------------- the dead
for i in range(8): # like someone typing on stone
    x=np.zeros(N(.5)); [add(x,bp(white(.014),1700,6500)*ad(.014,.0004,.0025)+fit(modes(.012,[R.uniform(1200,2600)],[.003],[.6]),N(.014)),q,R.uniform(.5,1)) for q in np.sort(R.uniform(0,.34,R.integers(3,6)))]; put(f'climb{i+1}',rev(x,.3,.12),.5)
def throat(s,f0,f1,br=.5,form=(430,900,2300)):
    n=N(s); f=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(f0)),f0) if hasattr(f0,'__len__') else np.linspace(f0,f1,n); f=f*(1+.03*slow(s,9,-1,1)+.05*slow(s,2,-1,1)); ph=np.cumsum(f)/SR; src=(2*(ph%1)-1)*(1-br)+R.standard_normal(n)*br*.5*(.6+.4*np.sin(2*np.pi*ph)); return sum(bp(src,c*.86,c*1.16)*g for c,g in zip(form,(1,.7,.35)))*hump(s,.35,.9)
for i in range(4): s=R.uniform(1.4,2.3); x=lp(throat(s,R.uniform(62,90),R.uniform(48,66),.55,(380,760,2100)),2600)+fit(S[f'bubbles{1+i%2}'][0],N(s))*.35; put(f'dead_moan{i+1}',rev(x,1,.25,2000),.55)
for i in range(3): s=1.2; put(f'dead_gasp{i+1}',(bp(white(s),500,3800)*hump(s,.65,1.2)+throat(s,110,170,.9)*.6),.5)
x=np.zeros(N(2.6)); add(x,bp(white(1.3),300,2400)*hump(1.3,.8,2)*.3,0); add(x,S['splash_big1'][0],1.1); put('fall_sea',x,.8)
s=1.8; put('slosh',lp(grains(s,16,lambda:sweep(.2,np.linspace(R.uniform(90,160),R.uniform(150,260),N(.2)))*hump(.2)),700)+lp(white(s),350)*slow(s,3)*.3,.5)
x=np.zeros(N(2)); add(x,lp(white(1.2),1400)*ad(1.2,.002,.13)*2,0); add(x,modes(.5,[61,95],[.1,.07],[2,1.2]),0); add(x,S['splash_small1'][0],.06); put('burst',x,.9)
x=np.zeros(N(3.2)); add(x,bp(white(1.5),2200,9000)*hump(1.5,.4,1)*.5,0); add(x,modes(1.2,[230,610,1190,2100],[.35,.25,.15,.08],[1,.7,.5,.3]),1.9); put('diver',rev(lp(x,3500),1,.3,1500),.6)
# ---------------------------------------------------------------- horns, thunder, gulls, whistle
def horn(s,f,br=.15): t=T(s); v=sum(np.sin(2*np.pi*f*k*t+.3*np.sin(2*np.pi*4*t))/k**.8 for k in range(1,14)); v=lp(v,f*9); g=np.minimum(1,t/.35)*np.minimum(1,(s-t)/.5); return (v+bp(white(s),f*2,f*12)*br*2)*g
put('horn_fog',rev(horn(4.2,82),3.5,.35,1400),.95); put('horn_echo',lp(rev(horn(3.2,82),3.5,.8,700),600),.45)
for i,f in enumerate((147,118,174)): put(f'horn_ship{i+1}',rev(lp(horn(3,f)+horn(3,f*1.26)*.6,1500),3.5,.4,1100),.7)
put('horn_wrong',lp(horn(3.4,131)*(1+.5*np.sin(2*np.pi*5.5*T(3.4))),1300),.6)     # no echo at all: that is the tell
for i in range(2): s=5; x=white(s)*ad(s,.0005,.03)*2.5+lp(white(s),220)*ad(s,.01,1.1)*4+lp(white(s),900)*slow(s,6)**3*ad(s,.05,.5)*3; put(f'thunder_near{i+1}',x,.97)
for i in range(3): s=8; put(f'thunder_far{i+1}',lp(white(s),130)*(slow(s,1.6)**2)*hump(s,.3,1),.7)
for i in range(2):
    x=np.zeros(N(3)); q=0
    for k in range(R.integers(4,7)): d=R.uniform(.22,.36); f=np.interp(np.linspace(0,1,N(d)),[0,.3,1],[950,1500,1050])*R.uniform(.95,1.05); ph=np.cumsum(f)/SR; add(x,(2*(ph%1)-1)*hump(d,.4,1),q); q+=d+R.uniform(.05,.18)
    put(f'gull{i+1}',rev(bp(x,900,5200),1.5,.4),.3)
s=3; put('whistle',rev(sweep(s,np.interp(np.linspace(0,1,N(s)),[0,.15,.8,1],[620,1180,1210,800]))*hump(s,.5,.6)+bp(white(s),900,2200)*hump(s,.5,.6)*.4,1.6,.3),.6)
# ---------------------------------------------------------------- people, cat, house
for n,a,c in(('breath_in',.62,1500),('breath_out',.3,1000)): s=1.1; put(n,bp(white(s),c*.4,c*2.2)*hump(s,a,1.3),.3)
x=np.zeros(N(1.1)); [add(x,(bp(white(.22),350,3200)*ad(.22,.004,.05)+throat(.22,160,110,.7)*.5),q,g) for q,g in((0,1),(.42,.7))]; put('cough',x,.55)
s=1; put('gasp',bp(white(s),500,4200)*hump(s,.5,1.4)+throat(s,180,240,.85)*.3,.55)
x=np.zeros(N(1)); add(x,modes(.3,[46,70],[.06,.04],[1,.6]),0); add(x,modes(.3,[41,62],[.05,.03],[.8,.4]),.27); put('heart',x,.7)
s=2.4; put('tube_breath',bp(white(s),140,620)*hump(s,.55,1.2)+bp(white(s),880,1020)*hump(s,.55,1.2)*.5,.5)
s=1.1; put('cat_hiss',bp(white(s),2600,10000)*hump(s,.25,.8),.45)
s=.7; put('cat_meow',throat(s,[520,760,700,480],0,.12,(900,1700,3200)),.4)
loop('cat_purr',shaped(4,peak(160,.8))*(.25+.75*np.abs(np.sin(np.pi*25*T(4))))*(.4+.6*np.sin(np.pi*T(4)/2)**2),.35)
# ---------------------------------------------------------------- the three loud ones, and dread
def sting(f): s=3; t=T(s); x=sum(np.sin(2*np.pi*f*k*(1+.012*np.sin(2*np.pi*(5+k)*t))*t)/k**.6 for k in(1,1.06,1.42,2.12,2.98,4.2)); return x*ad(s,.004,.55)+white(s)*ad(s,.001,.09)*3+modes(s,[38,55],[.5,.4],[5,3])
put('sting_grab',sting(196),.97); put('sting_diver',lp(sting(123),2600),.97); put('sting_glass',fit(S['glass_break'][0],N(2.5))*3+fit(sting(233),N(2.5))*.25,.97)
s=9; put('dread',sum(shaped(s,peak(f,.015))*g for f,g in((55,1),(58.3,.9),(87,.5),(116.5,.3)))*hump(s,.7,1.5),.5)
# ---------------------------------------------------------------- Joss's tune: five slow notes on an accordion (written for this game)
def reed(f,s,vol=1):
    t=T(s); v=0
    for d,g in((1,1),(1.0045,.8),(.9962,.5)): ph=(f*d*t+R.uniform())%1; v=v+g*(np.where(ph<.42,1,-.72))
    v=sum(bp(v,c*.7,c*1.35)*g for c,g in((f*1.2,1),(900,.55),(1900,.3))); return v*np.minimum(1,t/.09)*np.minimum(1,(s-t)/.16)*(.85+.15*np.sin(2*np.pi*4.6*t))*vol
A=220; note=lambda k:A*2**(k/12); five=[(0,1.5),(3,1.1),(7,1.5),(5,1.1),(2,2.9)]                     # A C E D B: it never comes home
def tune(seq,low=None,bar=None):
    L=sum(d for _,d in seq)+.6; x=np.zeros(N(L)); q=0
    for k,d in seq: add(x,reed(note(k),d+.12),q); q+=d
    if low:
        q=0
        for ks,d in low: [add(x,reed(note(k-12),d+.1),q,.34) for k in ks]; q+=d
    return x
put('tune',rev(tune(five),2.2,.35,2500),.5)
full=five+[(0,1.5),(3,1.1),(8,1.5),(7,1.1),(5,2.9)]+[(7,1.5),(8,1.1),(10,1.5),(7,1.1),(3,2.9)]+[(5,1.5),(3,1.1),(2,1.5),(-1,1.1),(0,4.2)]     # in the last ending it does
put('tune_full',rev(tune(full,[((0,7),4.1),((2,7),4),((0,8),4.1),((5,8),4),((3,7),4.1),((0,3),4),((5,8),4.1),((0,3,7),5.3)]),2.2,.3,3000),.6)
# ---------------------------------------------------------------- write sprites
G={'loops':[k for k in S if S[k][1]],'steps':[k for k in S if k.startswith('step_')]}; rest=[k for k in S if k not in G['loops'] and k not in G['steps']]; G['a']=rest[:len(rest)//2]; G['b']=rest[len(rest)//2:]
idx={}; MARG=.15; bad=[]
for g,names in G.items():
    parts=[np.zeros(N(.1))]; pos=len(parts[0])
    for k in names:
        x,lo=S[k]; m=N(MARG)
        if not np.isfinite(x).all() or np.max(np.abs(x))>1 or np.std(x)<1e-4: bad.append(k)
        if lo: y=np.concatenate([x[-m:],x,x[:m]]); idx[k]=[g,round((pos+m)/SR,5),round(len(x)/SR,5),1]
        else: y=x; idx[k]=[g,round(pos/SR,5),round(len(x)/SR,5),0]
        parts+=[y,np.zeros(N(.06))]; pos+=len(y)+N(.06)
    a=np.concatenate(parts); raw=(np.clip(a,-1,1)*32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-b:a','80k',os.path.join(OUT,g+'.mp3')],input=raw,check=True); print(g,len(names),'sounds',round(len(a)/SR),'s',os.path.getsize(os.path.join(OUT,g+'.mp3'))//1024,'KB')
json.dump(idx,open(os.path.join(OUT,'fx.json'),'w'),separators=(',',':')); print(len(idx),'sounds, bad:',bad); sys.exit(1 if bad else 0)
