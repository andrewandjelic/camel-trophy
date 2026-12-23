"""Ears for someone who cannot listen. python3 measure.py a.wav [b.wav] [--from s] [--to s]
Prints: level each second, octave-band levels, brightness, how spiky it is, clicks, any loop the ear could catch, left/right likeness."""
import sys,wave,numpy as np
from scipy import signal
a=sys.argv[1:]; files=[x for x in a if x.endswith('.wav')]; g=lambda k,d: float(a[a.index(k)+1]) if k in a else d
for p in files:
    w=wave.open(p); sr=w.getframerate(); ch=w.getnchannels(); x=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,ch).astype(float)/32768; w.close()
    x=x[int(g('--from',0)*sr):int(g('--to',1e9)*sr)]; m=x.mean(1); dB=lambda v:20*np.log10(np.sqrt(np.mean(np.square(v)))+1e-9)
    print('==',p.split('/')[-1],'%.1f s'%(len(m)/sr)); print(' rms %.1f dBFS  peak %.1f  crest %.1f dB'%(dB(x),20*np.log10(np.abs(x).max()+1e-9),20*np.log10(np.abs(x).max()+1e-9)-dB(x)))
    print(' each second:',' '.join('%.0f'%dB(m[i:i+sr]) for i in range(0,len(m)-sr//2,sr)))
    f,P=signal.welch(m,sr,nperseg=8192); bands=[31.5*2**k for k in range(10)]; tot=P.sum()+1e-20
    print(' octaves:',' '.join('%s:%.0f'%(('%dk'%round(c/1000) if c>=1000 else '%d'%c),10*np.log10(P[(f>=c/1.414)&(f<c*1.414)].sum()*(f[1])+1e-14)) for c in bands),'dB | centroid %.0f Hz | flatness 200-8k %.2f (1 = plain noise)'%((f*P).sum()/tot,(lambda q:np.exp(np.mean(np.log(q+1e-20)))/np.mean(q+1e-20))(P[(f>200)&(f<8000)])))
    # transients: how the short-time level in three bands is spread (plain noise: about 1-3 dB between median and 99 %)
    out=[]
    for lo,hi in ((80,500),(500,2500),(2500,10000)):
        y=signal.sosfiltfilt(signal.butter(3,[lo,hi],btype='band',fs=sr,output='sos'),m); h=int(.004*sr); e=10*np.log10(np.add.reduceat(y*y,np.arange(0,len(y)-h,h))/h+1e-14); out.append('%d-%d: %.1f/%.1f'%(lo,hi,np.percentile(e,99)-np.median(e),np.median(e)-np.percentile(e,5)))
    print(' 4 ms level, 99%%-median / median-5%%: %s dB'%'  '.join(out))
    # clicks: a jump far bigger than its neighbourhood that is not followed by a natural ring
    d=np.abs(np.diff(x,2,axis=0)).max(1); med=signal.medfilt(d[::4],101).repeat(4)[:len(d)]+1e-5; k=np.where((d>40*med)&(d>.02))[0]; k=k[np.insert(np.diff(k)>sr*.01,0,True)] if len(k) else k; print(' possible clicks: %d %s'%(len(k),['%.3f'%(i/sr) for i in k[:12]]))
    # loops: does the pattern of band levels repeat?
    if len(m)>sr*6:
        E=[]; 
        for lo,hi in ((100,400),(400,1600),(1600,6400)):
            y=signal.sosfilt(signal.butter(3,[lo,hi],btype='band',fs=sr,output='sos'),m); h=sr//100; E.append(np.log(np.add.reduceat(y*y,np.arange(0,len(y)-h,h))+1e-12))
        n=min(map(len,E)); C=0
        for e in E: e=signal.detrend(e[:n]); e-=signal.savgol_filter(e,201,1); q=signal.fftconvolve(e,e[::-1])[n-1:]; C=C+q/q[0]*n/np.maximum(1,n-np.arange(n))/3
        r=C[50:int(n*.7)]; i=int(np.argmax(r)); print(' strongest repeat of the level pattern: %.2f at %.2f s (above about 0.25 is a loop an ear can catch)'%(r[i],(i+50)/100))
    if ch==2: print(' left/right likeness %.2f'%np.corrcoef(x[:,0]+1e-9*np.random.randn(len(x)),x[:,1]+1e-9*np.random.randn(len(x)))[0,1])
