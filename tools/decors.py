import sys; sys.path.insert(0,'/home/claude/lache-pas/tools')
from persos import *
NB='#f7fbff'; NO='#c3d8f2'
def neige(p,k=1): return melc(NB,NO,ss(.05,-.55,p.z)*k)
def corniche(g):
    r=[boite((1.9,1.55,.62),(0,.18,-.42),0,lambda p: melc('#7d8aa8','#545f80',.5+.7*noise.noise(p*2.3+Vector((g,0,0)))),coupes=7,bruit=.20,freq=1.7,graine=g),boite((1.25,1.2,.55),(.12*(g-1),.3,-.86),0,'#5f6b8d',coupes=6,bruit=.22,freq=1.9,graine=g+4)]
    roc=fusionne(r,.062,2,.42)
    n=[sphere(1,(0,.12,-.10),(1.06,.92,.17),NB,34,16,bosses=.05,freq=2,graine=g)]
    import random; h=random.Random(g)
    for i in range(7):
        x=-0.86+i*.287+h.uniform(-.05,.05); L=h.uniform(.12,.34); n.append(balai([(x,-.62-.1*math.cos(x*1.4),-.05),(x,-.72-.1*math.cos(x*1.4),-.16),(x,-.73-.1*math.cos(x*1.4),-.16-L)],[.17,.15,.075],12,NB,fin=2))
    cap=fusionne(n,.055,5,.45); couleur(cap,lambda p: melc(NB,'#a9c6ec',ss(-.12,-.48,p.z)))
    ombre(roc,[cap],.7,.7,(.35,.35,.6)); ombre(cap,[roc],.4,.35,(.55,.68,.95)); return [matiere(roc,'mat'),matiere(cap,'neige')]
def sapin():
    l=[balai([(0,0,-.1),(0,0,.5)],[.13,.10],10,'#6b4327')]; v=[];
    for i,(z,r,h) in enumerate([(.35,.82,.85),(.85,.66,.78),(1.32,.48,.70),(1.75,.30,.62)]):
        c=balai([(0,0,z-.02),(0,0,z),(0,0,z+h*.35),(0,0,z+h*.75),(0,0,z+h)],[r*.55,r,r*.62,r*.22,.01],36,lambda p,z=z,r=r: melc('#1f6b4d','#0f4437',ss(.3,-.05,p.z-z)),section=lambda a,u,i=i:1+.10*math.cos(9*a+i)*(1-u),fin=3)
        s=balai([(0,0,z+h*.20),(0,0,z+h*.26),(0,0,z+h*.42),(0,0,z+h*.80),(0,0,z+h*1.03)],[r*.66,r*.80,r*.60,r*.21,.015],36,NB,section=lambda a,u,i=i:1+(.13*math.cos(7*a+i*2)+.06*math.cos(4*a))*(1-u),fin=3); v.append(c); l.append(s)
    o=joint(l+v); ombre(o,(),.6,.7,(.3,.45,.6)); return [matiere(o,'mat')]
def refuge():
    B='#9a5f34'; l=[]
    for i in range(9):
        z=.13+i*.235; c=melc(B,'#6f4122',.5+.8*noise.noise(Vector((i*3.3,0,0))))
        l+= [balai([(-1.38,-.02,z),(1.38,-.02,z)],.128,10,c,haut=(0,0,1)),balai([(-1.25,-.18,z+.10),(-1.25,1.5,z+.10)],.120,10,c,haut=(0,0,1)),balai([(1.25,-.18,z+.10),(1.25,1.5,z+.10)],.120,10,c,haut=(0,0,1))]
    for i in range(5): z=2.24+i*.22; w=1.25*(1-(i+.3)/5.4); l.append(balai([(-w,-.02,z),(w,-.02,z)],.122,10,melc(B,'#6f4122',.4),haut=(0,0,1)))
    # porte et fenêtres
    l+=[boite((.72,.10,1.32),(-.48,-.13,.70),.05,'#c8402f'),boite((.84,.08,1.44),(-.48,-.09,.72),.03,'#4b2c18'),sphere(.045,(-.24,-.20,.70),c='#ffd23f',seg=10,anneaux=8),boite((.10,.03,.13),(-.48,-.19,1.08),.02,'#ffd98a')]
    l+=[boite((.74,.09,.66),(.58,-.12,1.10),.03,'#4b2c18')]
    for s in (-1,1): l.append(boite((.26,.06,.62),(.58+s*.50,-.15,1.10),.03,'#2f7f6f'))
    l+=[boite((.05,.05,.56),(.58,-.19,1.10),.01,'#4b2c18'),boite((.60,.05,.05),(.58,-.19,1.10),.01,'#4b2c18')]
    for x in (-.9,.95): l.append(boite((.30,.30,.55),(x*0+.62,.9,3.35),.03,'#8b8fa3') if x<0 else boite((.38,.38,.10),(.62,.9,3.62),.03,NB))
    toit=[]
    for s in (-1,1): toit.append(boite((2.15,2.15,.16),(s*.80,.62,2.70),.05,'#5b3420',rot=(0,s*.72,0)))
    corps=joint(l+toit)
    n=[]
    for s in (-1,1): n.append(boite((2.10,2.30,.26),(s*.80,.62,2.86),0,NB,rot=(0,s*.72,0),coupes=8,bruit=.05,freq=2,graine=s))
    for i in range(7):
        for s in (-1,1): x=s*(.12+i*.235); z=3.50-abs(x)*.877; n.append(balai([(x,-.44,z),(x,-.52,z-.14),(x,-.52,z-.24-.12*((i*7)%3)/2)],[.13,.11,.05],10,NB,fin=2))
    n.append(sphere(.30,(0,.6,3.48),(.8,3.6,.55),NB)); cap=fusionne(n,.075,4,.45); couleur(cap,lambda p: melc(NB,'#a9c6ec',ss(-.25,-.62,p.y)*.5))
    vit=boite((.62,.04,.54),(.58,-.165,1.10),.01,'#ffcf6b'); 
    lan=[tore(.05,.012,(1.25,-.42,1.86),(math.pi/2,0,0),'#2b2f3a',12,6),balai([(1.25,-.1,1.95),(1.25,-.44,1.95)],.02,6,'#2b2f3a',haut=(0,0,1)),boite((.16,.16,.05),(1.25,-.42,1.79),.01,'#2b2f3a'),boite((.16,.16,.05),(1.25,-.42,1.53),.01,'#2b2f3a')]
    corps=joint([corps]+lan); lum=sphere(.075,(1.25,-.42,1.66),(1,1,1.3),'#ffcf6b')
    ombre(corps,[cap],.5,.75,(.35,.25,.35)); ombre(cap,[corps],.4,.3,(.55,.68,.95))
    return [matiere(corps,'mat'),matiere(cap,'neige'),matiere(joint([vit,lum]),'lumiere')]
def bouc():
    T='#b98a5a'; F='#8a5f38'; C='#f3e6cf'
    corps=fusionne([sphere(.42,(0,0,.62),(1.25,.82,.88),lambda p: melc(T,C,ss(.55,.32,p.z)),28,20),sphere(.27,(.38,0,.80),(1,.8,1.1),T),balai([(.40,0,.78),(.62,0,1.06)],[.21,.17],16,T)],.04,5,.6)
    l=[corps,sphere(.24,(.70,0,1.16),(1.08,.86,.96),lambda p:melc(T,C,ss(.78,.92,p.x)),22,16),sphere(.145,(.90,0,1.07),(1.05,.95,.85),C,16,12),sphere(.05,(1.035,0,1.12),(.7,1.3,.8),'#4a2f22',12,8)]
    l.append(balai([(.86,0,.98),(.86,0,.84),(.82,0,.70)],[.085,.06,.008],10,'#6b4a2e',fin=3))
    for s in (-1,1):
        l.append(balai([(.62,s*.10,1.32),(.52,s*.15,1.62),(.26,s*.21,1.80),(-.02,s*.26,1.70),(-.14,s*.28,1.46)],[.080,.075,.062,.045,.010],12,lambda p:'#5b4030',section=lambda a,u:1+.16*math.sin(u*62),fin=9,haut=(0,1,0)))
        l.append(balai([(.60,s*.19,1.22),(.50,s*.34,1.24),(.42,s*.42,1.18)],[(.03,.07),(.035,.085),(.01,.02)],8,T,fin=3)); 
        l.append(sphere(.066,(.835,s*.125,1.235),(.8,.7,1.1),'#ffffff',14,10)); l.append(sphere(.034,(.885,s*.150,1.24),(.6,.6,1.1),'#1b1420',10,8))
        l.append(balai([(.78,s*.08,1.335),(.90,s*.17,1.30)],[.022,.018],6,'#4a2f22'))
        for x in (-.32,.32): l+=[balai([(x,s*.19,.52),(x+.02,s*.20,.12)],[.095,.065],12,lambda p:melc(F,T,ss(.1,.5,p.z))),balai([(x+.02,s*.20,.13),(x+.03,s*.20,0)],[.075,.085],10,'#33241c')]
    l.append(sphere(.09,(-.55,0,.78),(1.2,.8,1),C)); o=joint(l); ombre(o,(),.5,.75); return [matiere(o,'mat')]
def glacon():
    l=[balai([(x,y,.15),(x,y,-L*.35),(x+.02,y,-L*.75),(x+.02,y,-L)],[r,r*.72,r*.34,.008],12,lambda p,L=L: melc('#e9f8ff','#5fb8ee',ss(0,-L,p.z)*.8),section=lambda a,u:1+.10*math.sin(3*a+u*7),fin=4) for x,y,r,L in ((0,0,.26,1.75),(-.30,.08,.16,1.0),(.29,.06,.18,1.2),(.08,.16,.15,.8))]
    o=joint(l); return [matiere(o,'glace')]
def cristal():
    l=[]; import random; h=random.Random(4)
    for i in range(8):
        a=i/8*6.28; t=.18+.5*(i%3)/2; L=h.uniform(.55,1.25)*(1.35 if i==0 else 1); r=.09+.07*L; d=Vector((math.cos(a)*t,-.25-abs(math.sin(a))*t*.6,math.sin(a)*t+.35)) if i else Vector((.05,-.35,1)); d.normalize(); P=Vector((math.cos(a)*.16,0,math.sin(a)*.10))
        q=balai([P-d*.2,P+d*L*.80,P+d*L],[r,r*.92,.004],6,lambda p: melc('#4a2fd0','#ffffff',ss(0,1.15,p.length)**1.2*.9)); 
        for f in q.data.polygons: f.use_smooth=False
        l.append(q)
    return [matiere(joint(l),'cristal')]
def edelweiss():
    l=[]
    for k,(n,r,z,L) in enumerate(((8,.10,0,.34),(6,.07,-.03,.24))):
        for i in range(n):
            a=i/n*6.283+k*.4; d=(math.cos(a),math.sin(a)); l.append(balai([(d[0]*.05,z,d[1]*.05),(d[0]*L*.5,z-.05,d[1]*L*.5),(d[0]*L,z+.02,d[1]*L)],[(.035,.02),(.085,.03),(.008,.006)],8,lambda p: melc('#ffffff','#cfe0c8',ss(.12,.02,math.hypot(p.x,p.z))),haut=(0,1,0),fin=4))
    for i in range(6): a=i/6*6.28; l.append(sphere(.052,(math.cos(a)*.062,-.075,math.sin(a)*.062),c='#ffd23f',seg=10,anneaux=8))
    l.append(sphere(.055,(0,-.10,0),c='#ffb21f',seg=10,anneaux=8)); o=joint(l); ombre(o,(),.2,.5); return [matiere(o,'mat')]
def thermos():
    l=[balai([(0,0,-.34),(0,0,-.32),(0,0,.18),(0,0,.24)],[.15,.17,.17,.13],22,lambda p:'#ffe7c2' if -.12<p.z<.02 else '#d8412f'),balai([(0,0,.22),(0,0,.24),(0,0,.42),(0,0,.44)],[.13,.145,.135,.10],22,'#dfe7ee'),tore(.12,.028,(.17,0,-.05),(math.pi/2,0,0),'#2b2f3a',16,8,ech=(1,1,1.4))]
    o=joint(l); ombre(o,(),.2,.5); return [matiere(o,'brillant')]
def drapeau():
    l=[balai([(0,0,-.3),(0,0,3.3)],.045,10,'#c98a4a'),sphere(.09,(0,0,3.36),c='#ffd23f',seg=14,anneaux=10)]; o=joint(l); return [matiere(o,'mat')]
def mammouth():
    P=lambda p: melc('#8a5a3a','#5a3524',.5+.9*noise.noise(p*5))
    corps=fusionne([sphere(1.0,(0,0,1.45),(1.25,.72,.95),P,30,22,bosses=.10,freq=5),sphere(.62,(1.10,0,2.0),(.95,.85,1.1),P,24,18,bosses=.10,freq=5),sphere(.30,(1.05,0,2.62),(1,1,.8),P)],.075,3,.5)
    l=[corps]
    for x in (-.70,.62):
        for s in (-1,1): l.append(balai([(x,s*.38,1.1),(x,s*.40,.10),(x,s*.40,0)],[.32,.27,.30],14,P))
    l.append(balai([(1.60,0,1.95),(1.92,0,1.45),(1.95,0,.85),(2.20,0,.55),(2.42,0,.72)],[.27,.20,.15,.12,.09],14,P,fin=4))
    for s in (-1,1):
        l.append(balai([(1.50,s*.28,1.62),(2.05,s*.50,1.02),(2.75,s*.48,1.05),(3.05,s*.28,1.62)],[.12,.11,.085,.01],12,'#fff3d6',fin=5)); l.append(sphere(.30,(.92,s*.52,2.02),(.55,.22,1),'#7a4e34')); l.append(sphere(.07,(1.62,s*.30,2.18),c='#1b1420'))
    o=joint(l); ombre(o,(),.8,.7); return [matiere(o,'mat')]
def tente():
    n=26; l=[]
    d=balai([(0,1.0,0),(0,.9,0),(0,0,0),(0,-.9,0),(0,-1.0,0)],[.5,.78,1.0,.78,.5],40,lambda p: '#ff7a3d' if int((math.atan2(p.z,p.x)+.2)/.6)%2==0 else '#ffd23f',haut=(0,0,1),fin=4,section=lambda a,u:1); bouge(d,ech=(1.05,1,1.0))
    l.append(d); l.append(sphere(.42,(0,-.93,.18),(1,.22,1.1),'#4a2432')); o=joint(l); ombre(o,(),.5,.5); return [matiere(o,'mat')]
if __name__=='__main__':
    neuf(); G=[]
    items=[('corniche0',lambda:corniche(0)),('corniche1',lambda:corniche(1)),('corniche2',lambda:corniche(2)),('sapin',sapin),('refuge',refuge),('bouc',bouc),('glacon',glacon),('cristal',cristal),('edelweiss',edelweiss),('thermos',thermos),('drapeau',drapeau),('mammouth',mammouth),('tente',tente)]
    for nom,f in items:
        o=f(); g=joint(o,nom) if len(o)==1 else None
        # plusieurs matières : on garde un seul objet à plusieurs matières
        if g is None:
            for q in o: pass
            g=joint(o,nom)
        g.data.name=nom; G.append(g); print(nom,'faces',len(g.data.polygons))
    exporte(SORTIE+'decors.glb',G); print(os.path.getsize(SORTIE+'decors.glb')//1024,'Ko')
    x=0; larg=dict(refuge=4.2,mammouth=5,corniche0=2.6,corniche1=2.6,corniche2=2.6)
    for g in G:
        w=larg.get(g.name,1.9); g.location=(x+w/2-(1 if g.name=='mammouth' else 0),0,1.0 if g.name[:4] in('corn','glac') else 0); x+=w
    photo(VUES+'decors.png',(x/2,0,1.2),32,0,7,(1800,420),50,20)
