"""Measure the supplied stereo mix. No change is made to the song."""
from pathlib import Path
import subprocess, json
import numpy as np
base = Path(__file__).resolve().parent.parent
rate,hz=24000,100
pcm=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(base/'public/audio/source.mp3'),'-f','f32le','-ar',str(rate),'-ac','1','-']),dtype='<f4')
def norm(val,lo=8,hi=99.6):
    a,b=np.percentile(val,[lo,hi])
    return np.clip((val-a)/(b-a),0,1)
def nums(a):
    return np.round(np.array(a,dtype=np.float64),3).tolist()
def lowpass(val,attack=.6,release=.12):
    level=0
    for x in val:
        level += (x-level)*(attack if x>=level else release)
        yield level
step=rate//hz
window=1536
h=np.hanning(window)
x=np.pad(pcm,(window//2,window//2))
bins=np.fft.rfftfreq(window,1/rate)
splits=[(38,125),(125,350),(350,1800),(1800,5200),(5200,10900)]
aud=[]
for j in range(0,len(pcm),step*500):
    chunk=np.lib.stride_tricks.sliding_window_view(x[j:j+step*500+window-1],window)[::step]
    p=np.abs(np.fft.rfft(chunk*h,axis=1))
    aud.append(np.array([np.sqrt((p[:,(bins>=low)&(bins<hi)]**2).mean(axis=1)) for low,hi in splits]))
raw=np.concatenate(aud,axis=1)[:,:len(pcm)//step]
energy=norm(np.linalg.norm(raw*np.array([[.33,.65,1,2,3]]).T,axis=0)**.7,1,99.8)
def transients(a):
    novelty=np.maximum(0,a-np.roll(a,4))
    return np.array(list(lowpass(norm(novelty,1,99.6),.8,.145)))
kick=transients(raw[0])
high=transients(.4*raw[3]+raw[4])
wave=np.array([np.sqrt(np.mean(c*c)) for c in np.array_split(pcm,640)])
data=dict(hz=hz,duration=len(pcm)/rate,kick=nums(kick),high=nums(high),energy=nums(list(lowpass(energy,.5,.075))),wave=nums(norm(wave**.77,0,100)))
(base/'src/data/features.json').write_text(json.dumps(data,separators=(',',':')))
print('track length',len(pcm)/rate,'seconds',len(data['energy']),'frames')
