import sys,numpy as np,soundfile as sf
from scipy.signal import resample_poly,butter,sosfilt,find_peaks
sys.path.insert(0,'/home/user/Appl/audio'); import studio
from scipy.io import wavfile
SR=48000; BEAT=25600
def line(k,j):
    x,sr=sf.read(f'v/an_{k}_{j}.wav'); x=resample_poly(x,2,1); n=480
    e=np.array([np.sqrt((x[i:i+n]**2).mean()) for i in range(0,len(x)-n,n)]); on=np.flatnonzero(np.convolve(e>.05*np.percentile(e,98),np.ones(5),'same')>=4)
    y=x[max(0,(on[0]-1)*n):on[-1]*n+3000].copy(); y[:96]*=np.linspace(0,1,96); y[-1920:]*=np.linspace(1,0,1920); return y/np.sqrt((y[abs(y)>.01]**2).mean())*.1
def syl(y):
    """음절이 시작되는 때(초)와 세기"""
    b=sosfilt(butter(2,[250,3500],'bandpass',fs=SR,output='sos'),y); n=240; e=np.array([np.sqrt((b[i:i+n]**2).mean()) for i in range(0,len(b)-n,n)]); e=np.convolve(e,np.hanning(9)/np.hanning(9).sum(),'same')
    d=np.maximum(0,np.diff(e,prepend=0)); d=np.convolve(d,np.ones(3)/3,'same'); p,_=find_peaks(d,distance=19,height=.035*d.max()); return [(q*n/SR,float(e[q:q+16].max()/e.max())) for q in p]
def eq(v):
    v=v+.35*sosfilt(butter(2,[1500,5000],'bandpass',fs=SR,output='sos'),v); return np.tanh(v*4)/4
def out(m,f):
    m=studio.master(m,-15); print(f,'%.1f초 LUFS %.1f peak %.2f'%(len(m)/SR,studio.loudness(m),abs(m).max())); wavfile.write(f,SR,(np.clip(m,-1,1)*32767).astype(np.int16))
