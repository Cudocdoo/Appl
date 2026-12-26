"""전체 들어보기판: 절(목소리)과 후렴(드럼+글자)을 이어 붙인다."""
from vt import *
import subprocess
from PIL import Image,ImageDraw,ImageFont
B=BEAT/SR; S=[]; V=[]; SIL=[]; TXT=[]
def add(b,k,g=1,pan=0,**o): S.append(dict(frame=round(b*16),kind=k,gain=g,pan=pan,**o))
def tom(b,p,g=1,pan=0): add(b,'tom',g,pan,pitch=p)
UP=['D2','F2','A2','C3','D3','F3','A3','C4']
def hit(b,g=1): add(b,'kick',1.8*g); tom(b,'D2',2*g); add(b,'snare',1.1*g); add(b,'bass',1.3*g,pitch='D1',seconds=.6)
def groove(b,n,riff,g=1,hats=True,root='D1'):
    for k in range(n//4):
        c=b+4*k
        for u,p in riff: tom(c+u,p,1.2*g,.3 if p in('A2','F3','D3') else -.2)
        for u in (0,.75,2,2.75): add(c+u,'kick',1.2*g)
        for u in (1,3): add(c+u,'snare',1.35*g); add(c+u,'snap',1.05*g)
        if hats:
            for i in range(16):
                if i%4: add(c+i/4,'hat',.42,.3 if i%2 else -.3)
        for u in (0,2): add(c+u,'bass',1.15*g,pitch=root,seconds=.35)
def roll(b,n,g=1):
    for i in range(int(n*4)): add(b+i/4,'snare',(.45+.7*i/(n*4))*g); tom(b+i/4,UP[i*8//int(n*4)],(.9+.4*i/(n*4))*g)
R1=[(0,'D2'),(.75,'D2'),(1.5,'A2'),(2,'D2'),(2.75,'F2'),(3.25,'A2'),(3.5,'D3'),(3.75,'F3')]
R2=[(0,'D2'),(.5,'A2'),(.75,'A2'),(1.5,'D2'),(2.25,'F2'),(2.5,'F2'),(3.5,'A2')]
R3=[(0,'F2'),(.25,'F2'),(1,'D2'),(1.75,'A2'),(2,'F2'),(2.25,'F2'),(3,'D2'),(3.75,'D3')]
def say(b,*w): 
    for i,(u,s,c) in enumerate(w): TXT.append((b+u,s,c,b+(w[i+1][0] if i+1<len(w) else None or 99)))
def c0(b):      # 고르기: 북 여섯 번
    hit(b); 
    for i in range(16): add(b+i/2,'step' if i%2==0 else 'hat',.7)
    for i in (1,3,5,7): add(b+i,'snap',.8)
    for i in range(6): tom(b+8+i,UP[i],1.6); add(b+8+i,'kick',1.1); add(b+8+i+.5,'hat',.5)
    say(b,(0,'로또 번호 여섯 개, 골라보세요.',0),*[(8+i,'● '*(i+1)+'○ '*(5-i),0) for i in range(6)]); return 15
def c2(b): hit(b); groove(b,16,R1); roll(b+6,2); hit(b+8,1.1); say(b,(0,'50장',0),(9,'한 장에',0),(10,'한 장에 4억 3천만 원',1)); return 16
def c3(b):
    hit(b,.9); groove(b,12,R2,.95)
    for i in range(24): add(b+i/2,'paper',.9,.4 if i%2 else -.4)
    hit(b+6); say(b,(0,'50장 중 42장,',0),(6,'직접 고른 번호',0)); return 12
def c4(b):
    for i in range(6): tom(b+i/2,UP[i],1.7,.3 if i%2 else -.3); add(b+i/2,'ball',1,pitch='D4'); add(b+i/2,'kick',.9)
    hit(b+4); groove(b+4,8,R3,.95); say(b,*[(i/2,'  '.join(['7','12','15','24','25','43'][:i+1]),0) for i in range(6)],(4,'이미 1등이었던 번호',0)); return 12
def c5(b):
    for i in range(6): tom(b+i,UP[i],1.8); add(b+i,'kick',1.2); add(b+i+.5,'snap',.7); add(b+i,'ball',1,pitch='D4')
    roll(b+6,2); hit(b+8,1.1); groove(b+8,8,R1); say(b,*[(i,'  '.join('123456'[:i+1]),0) for i in range(6)],(8,'만 천 장',0),(11,'1등이었다면,',0),(12,'1등이었다면, 195만 원',1)); return 16
def c6(b):
    for h in (0,3):
        for i in range(6): tom(b+h+i/4,UP[7-i],1.6,.5-.2*i); add(b+h+i/4,'chop',.7)
        hit(b+h+1.5,.9)
    hit(b+6); groove(b+8,8,R2); say(b,(0,'7  14  21  28  35  42',0),(3,'4  11  18  25  32  39',0),(6,'그냥, 한 줄',0),(11,'1등이었다면,',0),(12,'1등이었다면, 171만 원',1)); return 16
def c7(b):
    for i in range(6): hit(b+i/2,1.05) if i in(0,) else (tom(b+i/2,UP[i],2),add(b+i/2,'kick',1.5),add(b+i/2,'ball',1.1,pitch='D4'))
    hit(b+4,1.2); groove(b+4,16,R1,1.1); roll(b+10,2,1.1); hit(b+16,1.3)
    say(b,*[(i/2,'  '.join(['1','13','17','27','34','43'][:i+1]),0) for i in range(6)],(4,'가장 자주 나온 번호 여섯 개',0),(9,'약 만 6천 장',0),(14,'1등이었다면,',0),(16,'1등이었다면, 137만 원',1)); return 20
def c8(b):      # 텅 빈 데서 한 방, 그리고 다시
    add(b,'step',1); add(b,'paper',1.2); tom(b,'A2',.9); add(b+3,'rim',.9); roll(b+6,2,1.05); hit(b+8,1.3); groove(b+8,8,R3,1.05)
    say(b,(0,'딱 한 장만 팔린 번호,',0),(3,'딱 한 장만 팔린 번호, 1,149개',0),(7,'1등이었다면,',0),(8,'1등이었다면, 219억 원',1)); return 16
def c9(b): hit(b); groove(b,16,R1,.95); hit(b+8); say(b,(0,'나눌 사람 수',0),(6,'나만의 번호인 줄 알았는데,',0),(11,'다들 고른 번호',0)); return 16
def c10(b):
    for i in range(6): tom(b+i/2,UP[i],1.6,.3 if i%2 else -.3); add(b+i/2,'paper',1); add(b+i/2,'kick',.9)
    hit(b+4,1.1); say(b,*[(i/2,'  '.join(['1','13','17','27','34','43'][:i+1]),1) for i in range(6)]); return 6
def c11(b): tom(b,'A2',1.5); tom(b+.5,'D2',1.7); add(b+.5,'kick',1.4); add(b+1,'snare',1.8); add(b+1,'snap',1.5); return 6
def voice(k):
    y,sr=sf.read(f'v/long/{k}.wav'); y=resample_poly(y,2,1); n=480; e=np.array([np.sqrt((y[i:i+n]**2).mean()) for i in range(0,len(y)-n,n)]); on=np.flatnonzero(e>.05*np.percentile(e,98)); y=y[max(0,on[0]*n-480):on[-1]*n+3200].copy(); y[:240]*=np.linspace(0,1,240); y[-1920:]*=np.linspace(1,0,1920)
    a=y[abs(y)>.01]; return y*.13/np.sqrt((a**2).mean())
b=c0(0); print('%3s %6s %6s %6s'%('절','목소리','끝','후렴끝'))
for k in range(1,12):
    y=voice(k); L=len(y)/BEAT; gap=2 if k==7 else .22                      # 1위 앞은 정적 2박
    C=int(np.ceil(b+.6+L+gap)); s=C-gap-L; V.append((y,s)); 
    if k!=11:
        for u in range(b+(1 if k>1 else 0),int(C-gap-.6),2): add(u,'kick',.42); add(u+.25,'kick',.2)
    if k in(7,11): SIL.append((C-gap+.05,C)) if k==7 else SIL.append((b,C))
    e=dict(c2=c2,c3=c3,c4=c4,c5=c5,c6=c6,c7=c7,c8=c8,c9=c9,c10=c10,c11=c11).get(f'c{k}'); n=e(C) if e else 1
    print('%3d %6.1f %6.1f %6.1f'%(k,s*B,(s+L)*B,(C+n)*B)); TXT.append((C+n,'',0,99)); b=C+n
END=b; NF=END*16; d=studio.render(dict(sampleRate=SR,fps=30,totalFrames=NF,framesPerBeat=16,sounds=S,story=dict(lufs=-13.5,silence=[[int(np.ceil(p*16)),int(q*16)] for p,q in SIL])))
tt=np.arange(len(d)); d*=np.clip((len(d)-tt)/(.5*SR),0,1)[:,None]; v=np.zeros(len(d))
for y,s in V: a=int(s*BEAT); v[a:a+len(y)]+=y
out(d+v[:,None],'v/full.wav')
W,H=1920,1080; FP='/home/user/Appl/node_modules/pretendard/dist/public/static/Pretendard-Bold.otf'; TXT.sort(key=lambda q:q[0]); cache={}
def frame(n):
    b=n/16; cur=[q for q in TXT if q[0]<=b+1e-6]; q=cur[-1] if cur else (0,'',0,0); age=int(min(5,(b-q[0])*16)); key=(q[1],q[2],age)
    if key not in cache:
        im=Image.new('RGB',(W,H),'white')
        if q[1]: ImageDraw.Draw(im).text((W/2,H/2),q[1],font=ImageFont.truetype(FP,int(104*(1+.12*(1-age/5)**2))),fill=(240,101,74) if q[2] else (29,29,31),anchor='mm')
        cache[key]=im.tobytes()
    return cache[key]
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r','30','-i','-','-i','v/full.wav','-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-preset','ultrafast','-c:a','aac','-b:a','256k','-movflags','+faststart','/home/user/Appl/out/voice-test/lotto-long-voice.mp4'],stdin=subprocess.PIPE)
for n in range(NF): p.stdin.write(frame(n))
p.stdin.close(); p.wait(); print('%.1f초'%(NF/30))
