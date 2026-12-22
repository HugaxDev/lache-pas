import numpy as np, cv2
rng=np.random.default_rng(7); N=512
def fbm(f0,oct=5,g=.5,s=0):
    r=np.random.default_rng(s); o=np.zeros((N,N),np.float32); a=1
    for k in range(oct):
        f=f0*2**k; n=r.random((f,f),dtype=np.float32); n=np.tile(n,(3,3)); b=cv2.resize(n,(N*3,N*3),interpolation=cv2.INTER_CUBIC)[N:2*N,N:2*N]; o+=a*b; a*=g
    return (o-o.min())/(o.max()-o.min())
Y,X=np.mgrid[0:N,0:N].astype(np.float32)/N
wx=(fbm(5,4,s=3)-.5)*.10; wy=(fbm(5,4,s=4)-.5)*.10
def facettes(n,s,ax=1.0):
    r=np.random.default_rng(s); P=r.random((n,2)); T=r.normal(0,1,(n,2)); H=r.random(n); best=np.full((N,N),9.,np.float32); sec=best.copy(); idx=np.zeros((N,N),int)
    for i in range(n):
        dx=np.abs(((X+wx-P[i,0]+.5)%1)-.5)*ax; dy=np.abs(((Y+wy-P[i,1]+.5)%1)-.5); d=np.sqrt(dx*dx+dy*dy)
        m=d<best; sec=np.where(m,best,np.minimum(sec,d)); idx=np.where(m,i,idx); best=np.where(m,d,best)
    return T[idx],H[idx],sec-best
t1,h1,e1=facettes(46,1,1.25); t2,h2,e2=facettes(230,2,1.1)
nx=t1[...,0]*.20+t2[...,0]*.12; ny=t1[...,1]*.20+t2[...,1]*.12
f=fbm(16,4,.6,9); gx=(np.roll(f,-1,1)-np.roll(f,1,1))*3; gy=(np.roll(f,-1,0)-np.roll(f,1,0))*3
nx=cv2.GaussianBlur(np.tile(nx,(3,3)).astype(np.float32),(0,0),1.6)[N:2*N,N:2*N]+gx*.8; ny=cv2.GaussianBlur(np.tile(ny,(3,3)).astype(np.float32),(0,0),1.6)[N:2*N,N:2*N]+gy*.8
al=.5+(h1-.5)*.32+(h2-.5)*.22+(f-.5)*.35; al*=.72+.28*np.clip(e1*26,0,1); al*=.86+.14*np.clip(e2*40,0,1)
nb=lambda v:np.clip(v*.5+.5,0,1)
img=np.dstack([np.clip(al,0,1),nb(ny),nb(nx)])*255   # BGR -> R=nx G=ny B=albedo
cv2.imwrite('../web/assets/roche.jpg',img.astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,90])
# neige / glace : grain doux + stries
f=fbm(10,5,.55,21); s=fbm(6,5,.55,22); st=cv2.resize(np.tile(np.random.default_rng(5).random((8,64),dtype=np.float32),(3,3)),(N*3,N*3),interpolation=cv2.INTER_CUBIC)[N:2*N,N:2*N]
h=f*.6+st*.25; gx=(np.roll(h,-1,1)-np.roll(h,1,1))*7; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*7
br=np.clip((np.abs(fbm(5,4,.6,31)-.5)*2),0,1); br=np.exp(-br*28)   # veines blanches dans la glace
img=np.dstack([np.clip(br*.9+s*.25,0,1),nb(gy),nb(gx)])*255
cv2.imwrite('../web/assets/glace.jpg',img.astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,90])
