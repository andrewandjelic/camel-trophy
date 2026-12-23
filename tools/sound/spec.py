"""Picture of a sound: python3 spec.py in.wav out.png [from s] [to s]. Log frequency 40 Hz-16 kHz upward, time across, level curve (70 dB range) underneath."""
import sys, wave, numpy as np
from PIL import Image, ImageDraw
from scipy import signal
def load(p):
    w=wave.open(p,'rb'); sr=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)/32768; ch=w.getnchannels(); w.close(); return sr,(x.reshape(-1,ch).mean(1) if ch>1 else x)
def spec(p,out,t0=0,t1=None,W=1500,H=560,fmin=40,fmax=16000,rng=80):
    sr,x=load(p); x=x[int(t0*sr):int(t1*sr) if t1 else None]; n=4096 if len(x)/sr>4 else 1024; hop=max(1,len(x)//W)
    f,t,S=signal.stft(x,sr,nperseg=n,noverlap=n-min(hop,n//2),boundary=None); P=20*np.log10(np.abs(S)+1e-9)
    fr=np.geomspace(fmin,fmax,H); idx=np.clip(np.searchsorted(f,fr),0,len(f)-1); Q=P[idx][::-1]; Q=Q[:,np.linspace(0,Q.shape[1]-1,W).astype(int)]
    m=np.percentile(Q,99.7); a=np.clip((Q-(m-rng))/rng,0,1); c=np.stack([np.clip(a*2.2-.35,0,1),np.clip(a*2-0.9,0,1)**1.0,np.clip(np.sin(a*3.1)*.75+(a>.93)*(a-.93)*8,0,1)],-1)
    env=np.array([np.sqrt(np.mean(b**2)) for b in np.array_split(x,W)]); L=20*np.log10(env+1e-6); I=Image.new('RGB',(W+60,H+110),(20,20,22)); I.paste(Image.fromarray((c*255).astype('uint8')),(60,0)); d=ImageDraw.Draw(I)
    for fq in (50,100,200,500,1000,2000,5000,10000,15000):
        if fmin<=fq<=fmax: y=H-1-int(np.log(fq/fmin)/np.log(fmax/fmin)*H); d.line([(55,y),(60,y)],fill=(255,255,255)); d.text((4,y-6),str(fq),fill=(230,230,230))
    pts=[(60+i,H+100-int(np.clip((L[i]+70)/70,0,1)*90)) for i in range(W)]; d.line(pts,fill=(250,190,60))
    T=len(x)/sr
    for k in range(0,11): d.text((60+int(k/10*(W-30)),H+98),'%.1f'%(t0+T*k/10),fill=(230,230,230))
    I.save(out)
if __name__=='__main__':
    a=sys.argv; spec(a[1],a[2],float(a[3]) if len(a)>3 else 0,float(a[4]) if len(a)>4 else None)
