"""Measures every packed sound after MP3: loudness, peak, silence, loop joins."""
import json,subprocess,numpy as np,os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/audio/fx'); idx=json.load(open(D+'/fx.json')); A={}
for g in {v[0] for v in idx.values()}: A[g]=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'{D}/{g}.mp3','-f','f32le','-ac','1','-ar','44100','-'],capture_output=True).stdout,'<f4')
bad=[]
for k,(g,o,d,l) in idx.items():
    i,j=int(o*44100),int((o+d)*44100); x=A[g][i:j]; rms=20*np.log10(np.sqrt(np.mean(x**2))+1e-9); pk=np.abs(x).max()
    if pk>1.02 or rms<-55 or not np.isfinite(x).all(): bad.append((k,round(float(pk),2),round(float(rms))))
    if l:
        e=np.array([np.sqrt(np.mean(x[a:a+44100]**2)) for a in range(0,len(x)-44099,22050)]); jump=abs(A[g][j]-A[g][i]); print(f'{k:12} rms {rms:5.1f} swing {20*np.log10(e.max()/e.min()):5.1f} dB  join {jump:.4f}')
print('bad',bad)
