import numpy as np, json, os, subprocess
from scipy.signal import butter, sosfilt, fftconvolve, sawtooth, lfilter
SR=44100; rng=np.random.default_rng(3); OUT='../web/audio/'; os.makedirs(OUT,exist_ok=True)
def f(sig,typ,fc,o=2): return sosfilt(butter(o,np.clip(np.array(fc)/(SR/2),1e-4,.99),typ,output='sos'),sig)
def env(n,a,d,s=0,r=0,p=1.):
    t=np.arange(n)/SR; return np.minimum(1,t/max(a,1e-4))*(s+(1-s)*np.exp(-np.maximum(0,t-a)/d))**p*(np.clip((n/SR-t)/r,0,1) if r else 1)
def rev(T=1.8,pre=.012,bright=5200,st=1):
    n=int(T*SR); o=[]
    for c in (0,1): x=rng.normal(size=n)*np.exp(-np.arange(n)/SR*6.2/T); x=f(x,'low',bright); x=f(x,'high',220); o.append(np.concatenate([np.zeros(int(pre*SR)),x]))
    o=np.array(o); return o/np.sqrt((o**2).sum(1,keepdims=True))
R1=rev(2.2); R2=rev(.9,.006,7000)
def reverb(x,R,w): x=np.atleast_2d(x); x=np.vstack([x,x]) if len(x)==1 else x; W=np.array([fftconvolve(x[c],R[c]) for c in (0,1)]); d=np.zeros_like(W); d[:,:x.shape[1]]=x; return d+W*w
def ecrit(nom,x,pic=.9,kb=112,norm=True):
    x=np.atleast_2d(x); x=np.vstack([x,x]) if len(x)==1 else x
    if norm: x=x/np.abs(x).max()*pic
    (x.T.clip(-1,1)*32767).astype('<i2').tofile('/tmp/s.raw'); subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','/tmp/s.raw','-b:a',f'{kb}k',OUT+nom+'.mp3'],check=True)
hz=lambda m:440*2**((m-69)/12)
# ---------------- musique : 100 à la noire, 8 mesures ----------------
BPM=100; T=60/BPM; L=int(round(32*T*SR)); AV=.6
acc=[(50,[62,65,69,76]),(46,[62,65,70,74]),(41,[60,65,69,72]),(48,[60,64,67,74]),(50,[62,65,69,77]),(46,[58,65,70,74]),(43,[58,62,67,74]),(45,[61,64,67,73])]
vide=lambda: np.zeros((2,L))
def pose(b,x,t,g=1,pan=0):
    x=np.atleast_2d(x); x=np.vstack([x*np.sqrt(.5*(1-pan)),x*np.sqrt(.5*(1+pan))])*1.2 if len(x)==1 else x; i=int(round(t*SR)); k=(np.arange(x.shape[1])+i)%L; np.add.at(b[0],k,x[0]*g); np.add.at(b[1],k,x[1]*g)
def boucle_rev(b,R,w): x=np.hstack([b,b]); y=reverb(x,R,w); return y[:,L:2*L]
def saw(fr,n,ph=0,vib=0): t=np.arange(n)/SR; return sawtooth(2*np.pi*(fr*t+vib*np.sin(2*np.pi*5*t))+ph)
nap=vide()
for m,(b,n) in enumerate(acc):
    d=int((4*T+1.0)*SR); e=np.clip(np.arange(d)/SR/.7,0,1)*np.clip((d/SR-np.arange(d)/SR)/1.0,0,1)
    for k,x in enumerate(n):
        for s in (-1,0,1):
            y=saw(hz(x)*2**(s*7/1200),d,rng.random()*6); y=f(y,'low',1250+k*170,2)*e; pose(nap,y,m*4*T,.10,s*.7)
    y=np.sin(2*np.pi*hz(b)*np.arange(d)/SR)*e; pose(nap,y,m*4*T,.20)
mel=[(0,81),(1.5,79),(3,77),(4,74),(6.5,77),(8,76),(9.5,72),(11,74),(12,79),(14.5,76),(16,81),(17.5,84),(19,82),(20,77),(22.5,74),(24,79),(25.5,77),(27,74),(28,76),(29.5,73),(31,69)]
for t,n in mel:
    d=int(2.4*SR); tt=np.arange(d)/SR; y=(np.sin(2*np.pi*hz(n)*tt+1.6*np.exp(-tt*5)*np.sin(2*np.pi*hz(n)*3.0*tt))*np.exp(-tt*1.9)); pose(nap,y,t*T,.13,rng.uniform(-.5,.5))
nap=boucle_rev(nap,R1,.55)
arp=vide(); mot=[0,2,1,3,2,1,3,2,0,3,1,2,3,1,2,3]
for m,(b,n) in enumerate(acc):
    for k in range(16):
        x=n[mot[k]]+(12 if k%8 in(3,6) else 0); d=int(.42*SR); tt=np.arange(d)/SR; y=.6*saw(hz(x),d)+.4*np.sign(np.sin(2*np.pi*hz(x)*tt*1.003)); c=700+3600*np.exp(-tt*16); lp=np.zeros(d); 
        y=f(y,'low',2600)*np.exp(-tt*11); y=.55*y+.45*f(y,'low',900); pose(arp,y,(m*4+k*.25)*T,.17*(1 if k%4 else 1.35),.6*np.sin(k*1.9))
dl=np.zeros_like(arp)
for r,g in ((.75,.42),(1.5,.2),(2.25,.09)): s=int(r*T*SR); dl+=np.roll(arp[::-1] if r!=1.5 else arp,s,1)*g
arp=boucle_rev(arp+dl,R1,.22)
bas=vide()
for m,(b,n) in enumerate(acc):
    for k in range(8):
        x=b-12+(12 if k in(3,6) else 0)+(12 if b<44 and k%8==7 else 0); x=x if x>=29 else x+12; d=int(.30*SR); tt=np.arange(d)/SR; y=.6*saw(hz(x),d)+.5*saw(hz(x)*1.006,d); y=f(y,'low',420,3)*1.5+f(y,'low',1300)*np.exp(-tt*22)*.5+np.sin(2*np.pi*hz(x)*tt)*.8; y*=env(d,.004,.22,.35,.04); pose(bas,np.tanh(y*1.1),(m*4+k*.5)*T,.36)
bat=vide()
def kick():
    d=int(.34*SR); tt=np.arange(d)/SR; ph=2*np.pi*np.cumsum(46+118*np.exp(-tt*38))/SR; return np.tanh(1.7*np.sin(ph)*np.exp(-tt*9))+.25*f(rng.normal(size=d),'high',3000)*np.exp(-tt*220)
def caisse():
    d=int(.40*SR); tt=np.arange(d)/SR; x=f(rng.normal(size=d),'band',[900,7800])*(np.exp(-tt*13)+.55*(tt<.20)*np.exp(-tt*2.5)); return x*.7+.6*np.sin(2*np.pi*(188*tt+16*np.exp(-tt*30)/30))*np.exp(-tt*22)
def hat(o=0): d=int((.22 if o else .05)*SR); tt=np.arange(d)/SR; return f(rng.normal(size=d),'high',7600)*np.exp(-tt*(14 if o else 75))
for m in range(8):
    for t in (0,1.5,2.5) if m%2 else (0,2,2.75): pose(bat,kick(),(m*4+t)*T,.62)
    for t in (1,3): pose(bat,caisse(),(m*4+t)*T,.36)
    for k in range(8): pose(bat,hat(k==7),(m*4+k*.5)*T,.10 if k%2 else .065,.25)
    if m in(3,7):
        for k in range(4): pose(bat,caisse(),(m*4+3+k*.25)*T,.14+.06*k,-.3+k*.2)
bat=boucle_rev(bat,R2,.16)
ten=vide()
for m,(b,n) in enumerate(acc):
    for k in range(16):
        d=int(.13*SR); y=sum(saw(hz(q+12)*2**(s/1200),d,rng.random()*6) for q in n[1:3] for s in(-9,8)); y=f(y,'band',[500,3400])*env(d,.012,.09,.2,.03); pose(ten,y,(m*4+k*.25)*T,.060*(1.5 if k%4==0 else 1),.5*(-1)**k)
    for t in (0,.5,2,2.5): d=int(.3*SR); tt=np.arange(d)/SR; pose(ten,np.sin(2*np.pi*(52*tt+3*np.exp(-tt*20)))*np.exp(-tt*13),(m*4+t)*T,.55)
    d=int(4*T*SR); tt=np.arange(d)/SR; y=(np.sin(2*np.pi*hz(b+36)*tt)+np.sin(2*np.pi*hz(b+37)*tt))*np.sin(np.pi*tt/tt[-1]); pose(ten,y,m*4*T,.035)
ten=boucle_rev(ten,R1,.30)
M=dict(nappe=(nap,.50),arpege=(arp,.42),basse=(bas,.52),batterie=(bat,.70),tension=(ten,.60))
for n,(x,p) in M.items():
    pre=int(AV*SR); x=x/np.abs(x).max()*p; y=np.hstack([x[:,-pre:],x,x[:,:pre]]); ecrit('m_'+n,y,norm=False,kb=112)
# ---------------- bruitages ----------------
t_=lambda s:np.arange(int(s*SR))/SR; br=lambda s:rng.normal(size=int(s*SR))
def ton(fr,t,d): return np.sin(2*np.pi*fr*t)*np.exp(-t*d)
FX={}
for k,(a,b_) in enumerate(((2350,1),(2050,1.1),(2700,.9))):
    t=t_(.42); x=f(br(.42),'band',[900,9000])*np.exp(-t*75)*1.2+f(br(.42),'band',[2500,9000])*np.exp(-t*20)*.22+.45*ton(a,t,38)+.3*ton(a*1.51,t,46)+.25*ton(a*2.37,t,60)+.9*ton(150*b_,t,42); FX[f'pioche{k+1}']=reverb(x,R2,.20)
t=t_(.50); ph=2*np.pi*np.cumsum(170+520*(1-np.exp(-t*13))+18*np.sin(2*np.pi*27*t)*np.exp(-t*6))/SR; n=br(.5); sw=sum(f(n,'band',[c*.75,c*1.3])*np.exp(-((t-.05-i*.035)/.05)**2) for i,c in enumerate((500,900,1500,2400,3400))); FX['lance']=reverb(.40*np.sin(ph+.8*np.sin(ph*2))*np.exp(-t*9)+sw*.8,R2,.12)
t=t_(.30); FX['vide']=f(br(.30),'band',[700,3600])*np.exp(-((t-.09)/.045)**2)
t=t_(.40); FX['pose']=reverb(f(br(.4),'low',900)*np.exp(-t*24)*1.4+f(br(.4),'band',[1500,6000])*np.exp(-t*30)*.35*(rng.random(len(t))>.4)+.9*np.sin(2*np.pi*(78*t+4*np.exp(-t*30)))*np.exp(-t*20),R2,.08)
t=t_(.75); g=np.abs(f(br(.75),'low',34))*18; FX['glisse']=f(br(.75),'band',[2600,8500])*(.4+g)*np.clip(t/.04,0,1)*np.clip((.75-t)/.3,0,1)
t=t_(.9); x=np.zeros_like(t)
for i in range(46): p=int(rng.beta(1.2,3)*.75*SR); d=int(.05*SR); x[p:p+d]+=f(rng.normal(size=d),'band',[300,2600+rng.random()*2500])*np.exp(-np.arange(d)/SR*(60+rng.random()*80))*rng.random()
FX['casse']=reverb(x+f(br(.9),'low',260)*np.exp(-t*7)*1.3,R2,.18)
t=t_(.45); x=np.zeros_like(t)
for p_,a in ((.0,1),(.05,.5),(.11,.8),(.16,.4),(.23,.9)): i=int(p_*SR); u=t[:len(t)-i]; x[i:]+=a*(f(rng.normal(size=len(u)),'band',[1800,9000])*np.exp(-u*150)+.3*ton(3100,u,70))
FX['craque']=reverb(x,R2,.22)
t=t_(1.1); x=f(br(1.1),'high',2500)*np.exp(-t*26)
for i in range(38): fr=2200+rng.random()*6500; s=rng.beta(1,4)*.6; i0=int(s*SR); u=t[:len(t)-i0]; x[i0:]+=.28*ton(fr,u,14+rng.random()*30)*rng.random()
FX['brise']=reverb(x,R1,.18)
def voix(T_,f0,vo,souffle=.05,trem=0,br_=0):
    t=t_(T_); F0=np.interp(t/T_,*zip(*f0)); F0=F0*(1+.022*np.sin(2*np.pi*6.2*t)+.008*np.cumsum(br(T_))/np.sqrt(len(t))*3); ph=np.cumsum(F0)/SR; g=(ph%1); src=np.where(g<.62,.5-.5*np.cos(np.pi*g/.62),np.cos(np.pi*.5*(g-.62)/.38)); src=np.diff(src,prepend=0)*9+br(T_)*souffle
    if trem: src*=.55+.45*np.sign(np.sin(2*np.pi*trem*t))
    o=np.zeros_like(t); K=[k for k,_ in vo]
    for j,q in enumerate((9,11,14,16)):
        fr=np.interp(t/T_,K,[v[j] for _,v in vo]); bl=512; zi=np.zeros(2); y=np.zeros_like(t)
        for i in range(0,len(t),bl):
            w=2*np.pi*fr[i]/SR; r=np.exp(-np.pi*fr[i]/q/SR); a=[1,-2*r*np.cos(w),r*r]; y[i:i+bl],zi=lfilter([1-r],a,src[i:i+bl],zi=zi)
        o+=y*(1,.75,.38,.2)[j]
    return o
A=(760,1250,2650,3700); O=(430,820,2550,3600); E_=(480,1850,2600,3600); I=(300,2250,3000,3800); U=(330,700,2400,3500)
def en(x,a=.02,r=.12): t=np.arange(len(x))/SR; return x*np.clip(t/a,0,1)*np.clip((t[-1]-t)/r,0,1)
FX['cri1']=reverb(en(voix(1.05,[(0,300),(.12,560),(.4,520),(1,250)],[(0,O),(.12,A),(.8,A),(1,O)]),.02,.3),R1,.16)
FX['cri2']=reverb(en(voix(.85,[(0,360),(.1,610),(1,330)],[(0,U),(.15,A),(1,A)]),.02,.25),R1,.16)
FX['cri3']=reverb(en(voix(.95,[(0,280),(.15,480),(.3,440),(.45,520),(.6,430),(.75,470),(1,230)],[(0,E_),(.3,A),(1,O)]),.02,.25),R1,.16)
FX['hop1']=en(voix(.20,[(0,210),(.4,330),(1,250)],[(0,O),(1,O)],.12),.008,.07); FX['hop2']=en(voix(.18,[(0,240),(.5,300),(1,190)],[(0,A),(1,E_)],.14),.008,.07); FX['hop3']=en(voix(.24,[(0,200),(.6,400),(1,420)],[(0,U),(1,I)],.1),.008,.08)
FX['ouf']=en(voix(.26,[(0,250),(1,120)],[(0,U),(1,O)],.22),.006,.12)
FX['brr']=en(voix(.8,[(0,300),(1,270)],[(0,U),(1,U)],.06,trem=17),.03,.2)
be=en(voix(.80,[(0,330),(.2,372),(.8,340),(1,270)],[(0,E_),(.5,(620,1700,2600,3500)),(1,E_)],.07,trem=13),.03,.18); t=t_(.8); k=np.zeros_like(be); d=int(.25*SR); k[:d]=np.sin(2*np.pi*(95*t[:d]+5*np.exp(-t[:d]*30)))*np.exp(-t[:d]*18); FX['bouc']=reverb(be/np.abs(be).max()+1.1*k,R2,.14)
t=t_(1.0); FX['fleur']=reverb(sum(np.concatenate([np.zeros(int(i*.055*SR)),ton(hz(n),t,7)+.3*ton(hz(n)*2.76,t,14)])[:len(t)]*.6 for i,n in enumerate((81,86,93))),R1,.25)
t=t_(1.5); x=sum(np.concatenate([np.zeros(int(i*.09*SR)),ton(hz(n),t,3.2)+.4*ton(hz(n)*2,t,5)])[:len(t)]*.5 for i,n in enumerate((62,65,69,74,77,81))); FX['thermos']=reverb(x+f(br(1.5),'band',[2000,7000])*np.exp(-((t-.35)/.22)**2)*.13,R1,.3)
t=t_(1.2); x=np.zeros_like(t)
for i in range(70): i0=int((rng.random()**.7)*.7*SR); u=t[:len(t)-i0]; x[i0:]+=ton(2800+i*45+rng.random()*900,u,34)*.2*rng.random()
FX['gel']=reverb(x+f(br(1.2),'high',5000)*np.clip(t/.5,0,1)*np.exp(-np.maximum(0,t-.5)*9)*.35+.8*ton(110,np.maximum(0,t-.55),9)*(t>.55),R1,.28)
b_=FX['brise'][0][:int(1.1*SR)]; t=t_(1.4); x=np.zeros_like(t); x[:len(b_)]+=b_/np.abs(b_).max()*.7; x+=sum(np.concatenate([np.zeros(int((.10+i*.07)*SR)),ton(hz(n),t,5)])[:len(t)]*.35 for i,n in enumerate((69,74,78,81))); FX['degel']=reverb(x,R1,.22)
t=t_(.5); FX['corde']=reverb(np.sin(2*np.pi*np.cumsum(118+46*np.exp(-t*20))/SR+2.2*np.sin(2*np.pi*236*t)*np.exp(-t*12))*np.exp(-t*9)*.8+f(br(.5),'band',[500,2600])*np.exp(-t*34)*.4,R2,.12)
t=t_(.09); FX['clic']=ton(1250,t,60)+.5*ton(1880,t,80)+f(br(.09),'high',3000)*np.exp(-t*200)*.3
t=t_(1.6); x=f(br(1.6),'low',500)*np.exp(-t*26)*2.2+np.sin(2*np.pi*(58*t+6*np.exp(-t*28)))*np.exp(-t*7)*1.5+f(br(1.6),'band',[900,4000])*np.exp(-t*50)
x[int(.02*SR):]+=sum(saw(hz(n),len(t)-int(.02*SR))*.13 for n in (38,45,50,51))*np.exp(-t[:len(t)-int(.02*SR)]*2.4); FX['tampon']=reverb(f(x,'low',5200),R1,.35)
t=t_(1.1); u=t/1.1; FX['rembobine']=(np.sin(2*np.pi*np.cumsum(500+2400*u**.5+260*np.sin(2*np.pi*21*t))/SR)*.4+f(br(1.1),'band',[1500,6000])*.4)*np.clip(t/.05,0,1)*np.clip((1.1-t)/.12,0,1)
t=t_(2.6); lf=np.exp(-((t-1.2)/.62)**2); n=br(2.6); FX['vent']=(f(n,'band',[250,700])*.9+f(n,'band',[700,1500])*lf*.8+f(n,'band',[1500,2600])*lf**2*.5)*lf
def fanf(notes,T_,dur=.0): 
    t=t_(T_); x=np.zeros_like(t)
    for s,ns,d in notes:
        i=int(s*SR); u=t[:len(t)-i]; x[i:]+=sum((saw(hz(n),len(u))+saw(hz(n)*1.005,len(u)))*.5+.6*np.sin(2*np.pi*hz(n)*u) for n in ns)*np.minimum(1,u/.012)*np.exp(-np.maximum(0,u-d)*7)*.16
    return reverb(f(x,'low',3800),R1,.32)
FX['refuge']=fanf([(0,(62,69),.10),(.15,(65,72),.10),(.30,(69,77),.10),(.45,(74,81,77),.75)],1.9); FX['sommet']=fanf([(0,(62,69,74),.16),(.2,(62,69,74),.08),(.3,(62,69,74),.08),(.42,(65,72,77),.26),(.75,(67,74,79),.26),(1.08,(69,76,81,85),.5),(1.65,(74,81,86,90),1.6)],4.2)
FX['depart']=fanf([(0,(62,69),.12),(.22,(69,74),.35)],1.2)
vol=dict(clic=.5,vide=.5,glisse=.6,fleur=.6,hop1=.6,hop2=.6,hop3=.6,ouf=.7,corde=.7,lance=.75,brr=.6,vent=.75,rembobine=.6,craque=.8,refuge=.75,sommet=.8,depart=.7)
for n,x in FX.items(): ecrit(n,x,vol.get(n,.88),80)
json.dump(dict(pistes=list(M),fx=list(FX),boucle=L/SR,avance=AV),open(OUT+'pistes.json','w'))
print(len(FX),'sons', sum(os.path.getsize(OUT+q) for q in os.listdir(OUT))//1024,'Ko', L/SR)
mix=nap/np.abs(nap).max()*.5+arp/np.abs(arp).max()*.42*.7+bas/np.abs(bas).max()*.52*.8+bat/np.abs(bat).max()*.7*.7
np.save('/tmp/mix.npy',mix)
