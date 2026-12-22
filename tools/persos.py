import sys, math, os
sys.path.insert(0,'/home/claude/lache-pas/tools')
from forge import *
SORTIE='/home/claude/lache-pas/web/assets/'; VUES='/home/claude/lache-pas/build/vues/'; os.makedirs(VUES,exist_ok=True)
def melc(a,b,t):
    a=srgb(a) if isinstance(a,str) else a; b=srgb(b) if isinstance(b,str) else b; t=max(0,min(1,t)); return tuple(a[i]+(b[i]-a[i])*t for i in range(3))
def ss(a,b,v): t=max(0,min(1,(v-a)/(b-a))); return t*t*(3-2*t)

def torse(cA, cB=None, bourrelets=4, creux=.075, motif=None, large=1.0):
    n=72 if motif else 44; pts=[]; ray=[]
    for i in range(n+1):
        u=i/n; z=-.45+u*.88; prof=math.sin(math.pi*min(1,max(0,.10+u*.80)))**.55
        R=(.415-.10*max(0,u-.45)/.55*1.0)*prof; b=abs(math.sin(math.pi*bourrelets*u))**.55
        R*=1-creux+creux*b; pts.append((0,0,z)); ray.append((R*large,R*.90*large))
    def col(p):
        if motif:
            m=motif(p); 
            if m: return m
        u=(p.z+.45)/.88; c=cA if (cB is None or u<.70) else cB
        s=abs(math.sin(math.pi*bourrelets*u))**.55; return melc(melc(c,'#000000',.32),c,ss(0,.45,s)) if creux>.02 else (srgb(c) if isinstance(c,str) else c)
    return balai(pts,ray,84 if motif else 30,col)
def manche(c, poignet, bourrelets=3, L=.50, gros=.135, creux=.09):
    n=22; pts=[]; ray=[]
    for i in range(n+1):
        u=i/n; b=abs(math.sin(math.pi*bourrelets*u))**.55; pts.append((0,0,-L*u)); ray.append(gros*(1-.12*u)*(1-creux+creux*b)*(ss(-.12,.10,u)))
    a=balai(pts,ray,18,lambda p: melc(melc(c,'#000000',.32),c,ss(0,.45,abs(math.sin(math.pi*bourrelets*(-p.z/L)))**.55)))
    return joint([a,tore(.098,.042,(0,0,-L-.01),c=poignet,seg=18,s2=8)])
def moufle(c, revers):
    # origine au poignet, doigts vers -Z
    m=fusionne([sphere(.150,(0,0,-.13),(1.0,.80,1.12),c),sphere(.070,(.125,-.02,-.075),(1,.95,1.35),c,rot=(0,-.75,0)),balai([(0,0,.0),(0,0,-.09)],[.09,.12],16,c)],.017,5,.55)
    return joint([m,tore(.112,.040,(0,0,-.012),c=revers,seg=20,s2=8)])
def jambe(c, L=.30):
    n=14; pts=[(0,0,.06-(L+.06)*i/n) for i in range(n+1)]; ray=[(.165-.035*i/n)*ss(-.2,.12,i/n) for i in range(n+1)]
    return balai(pts,ray,18,lambda p: melc(c,'#000000',.12*ss(.1,-.3,p.z)))
def botte(c, semelle, lacet, crampon=True):
    # origine cheville ; pointe vers -Y
    corps=fusionne([balai([(0,0,.10),(0,0,-.10)],[.135,.13],18,c),sphere(.155,(0,-.12,-.115),(.92,1.25,.68),c),sphere(.135,(0,.02,-.11),(1,1,.75),c)],.02,5,.6)
    p=[corps, tore(.128,.043,(0,0,.105),c=lacet,seg=18,s2=8), boite((.29,.47,.07),(0,-.065,-.215),.032,semelle,seg=3)]
    for z,y in ((.0,-.135),(-.05,-.19)): p.append(balai([(-.075,y,z),(0,y-.03,z+.012),(.075,y,z)],.017,8,lacet))
    if crampon:
        for x in (-.10,.10):
            for y in (-.24,-.07,.10): p.append(balai([(x,y,-.235),(x,y,-.315)],[.026,.004],6,'#c9d3dc'))
    return joint(p)
def tete(peau, joue='#ff8f86', nez=.115, cnez=None, oreilles=True):
    def col(p):
        k=max(ss(.20,.05,math.hypot(abs(p.x)-.235,p.z+.135)) if p.y<0 else 0,0); return melc(peau,joue,k*.75)
    h=sphere(.40,(0,0,0),(1.03,.95,1.0),col,36,26); l=[h,sphere(nez,(0,-.405,-.075),(1.12,1,.95),cnez or melc(peau,joue,.62),18,12)]
    if oreilles:
        for s in (-1,1): l+= [sphere(.085,(s*.405,.01,-.03),(.6,1,1.15),melc(peau,joue,.3),14,10)]
    return l
def bonnet(c, bord, pompon, cotes=16, haut=.36, bande=None):
    n=16; pts=[]; ray=[]
    for i in range(n+1): a=i/n*math.pi/2; pts.append((0,.02,.10+math.sin(a)*haut)); ray.append(.425*math.cos(a)**.75+.004)
    def col(p):
        k=bande(p) if bande else None; b=k or c; return melc(melc(b,'#000000',.22),b,ss(-1,.2,math.cos(cotes*math.atan2(p.y-.02,p.x))))
    b=balai(pts,ray,cotes*4,col,section=lambda a,u:1+.022*math.cos(cotes*a)*(1-u*.6))
    r=balai([(0,.02,.045),(0,.02,.06),(0,.02,.13),(0,.02,.195),(0,.02,.21)],[.40,.452,.466,.452,.41],cotes*4,lambda p: melc(melc(bord,'#000000',.22),bord,ss(-1,.2,math.cos(cotes*math.atan2(p.y-.02,p.x)))),section=lambda a,u:1+.02*math.cos(cotes*a))
    l=[b,r]
    if pompon:
        l.append(sphere(.165,(0,.02,.10+haut+.105),(1,1,.95),lambda p: melc(pompon,'#c9d3e8',.5-.9*noise.noise(p*14)),26,20,bosses=.34,freq=4.5))
    for o in l: bouge(o,(0,.015,.055),(-.24,0,0))
    return l
def sac(c, rabat, sangle, matelas='#5b7fd6', extra=None):
    y=.44; l=[boite((.50,.27,.56),(0,y,.05),.10,c,seg=4),boite((.54,.31,.17),(0,y-.005,.30),.07,rabat,seg=4),boite((.30,.09,.22),(0,y+.15,-.03),.04,melc(c,'#000000',.15),seg=3)]
    m=balai([(-.34,y+.03,.455),(.34,y+.03,.455)],.098,18,lambda p: melc(matelas,'#000000',.30*(math.sin(math.hypot(p.y-y-.03,p.z-.455)*150)>0) if abs(p.x)>.33 else 0),haut=(0,0,1)); l+=[m]
    for x in (-.19,.19): l+= [tore(.108,.020,(x,y+.03,.455),(0,math.pi/2,0),sangle,seg=16,s2=6),boite((.045,.02,.17),(x,y+.165,.24),.008,sangle)]
    if extra: l+=extra(y)
    return l
def harnais(c='#2b2f3a', boucle='#ffd23f'):
    l=[tore(.392,.034,(0,0,-.17),c=c,seg=30,s2=8,ech=(1.02,.93,1)),tore(.078,.019,(0,-.405,-.17),(math.pi/2,0,0),boucle,seg=18,s2=8,ech=(.8,1,1.3))]
    return l
def bretelles(c):
    l=[]
    for s in (-1,1): l.append(balai([(s*.20,.33,.30),(s*.215,.12,.405),(s*.205,-.12,.375),(s*.20,-.285,.24),(s*.215,-.375,.05),(s*.22,-.385,-.10)],[(.042,.018)]*6,8,c,haut=(1,0,0),fin=4))
    return l
def echarpe(c, c2=None, pan=True):
    col=(lambda p: melc(c,c2,1 if math.sin(math.atan2(p.y,p.x)*9)>.2 else 0)) if c2 else c
    l=[tore(.245,.082,(0,-.005,.40),(.10,0,0),col,seg=30,s2=10,ech=(1.05,1.0,.9))]
    if pan: l.append(balai([(.14,-.25,.38),(.17,-.36,.24),(.175,-.405,.08),(.17,-.40,-.02)],[(.075,.034),(.085,.032),(.085,.03),(.088,.028)],10,(lambda p: melc(c,c2,1 if math.sin(p.z*60)>.2 else 0)) if c2 else c,haut=(1,0,0),fin=5))
    return l
def piolet(manche='#e9a23b', tete='#d7e0e8', bout='#2b2f3a'):
    # origine = main ; pointe vers +Z (plantée), lame vers la paroi (+Y)
    l=[balai([(0,0,-.30),(0,0,.40)],[.030,.027],10,manche),balai([(0,0,-.30),(0,0,-.36)],[.034,.012],10,tete),tore(.034,.013,(0,0,-.12),c=bout,seg=12,s2=6),tore(.034,.013,(0,0,.06),c=bout,seg=12,s2=6)]
    l.append(balai([(0,-.17,.385),(0,-.08,.425),(0,.06,.43),(0,.20,.395),(0,.32,.315)],[(.050,.016),(.034,.026),(.034,.030),(.028,.022),(.008,.006)],10,tete,haut=(1,0,0),fin=4))
    return joint(l)

def lunettes(c, verre, z=.22, r=.42):
    l=[tore(r+.055,.030,(0,.02,z),c='#20242e',seg=34,s2=8,ech=(1,.98,1.25))]
    l+= [boite((.50,.13,.20),(0,-.455,z+.005),.075,c,seg=4),boite((.42,.06,.13),(0,-.515,z+.005),.03,lambda p: melc(verre[0],verre[1],ss(-.2,.2,p.x+(p.z-z)*.8)),seg=4)]
    return l

PERSOS={}
def momo():
    peau='#ffcaa0'; R='#e8372c'
    corps=[torse(R,'#ffe7c2'),*harnais(),*bretelles('#2b3a67'),*sac('#2f6fb0','#224f86','#ffd23f',matelas='#7ed0c0'),*echarpe('#ffe7c2','#e8372c')]
    t=tete(peau)+bonnet('#ffe7c2',R,'#ffffff',bande=lambda p: R if .24<p.z<.33 else None)
    return dict(corps=corps,tete=t,manche=(R,'#ffe7c2'),moufle=('#2b3a67','#ffd23f'),jambe='#2b3a67',botte=('#b5652b','#2d2622','#ffe7c2'),piolet=('#ffd23f',))
def zaza():
    peau='#f0b184'; J='#f7b21b'; F='#a9743c'
    def ventre(p): return melc('#ffe9b8',J,ss(.17,.25,math.hypot(p.x*1.0,(p.z+.08)*.72))) if p.y<0 else None
    corps=[torse(J,None,3,.03,ventre),*harnais('#7a4a21','#ffffff'),*bretelles('#7a4a21'),*sac('#8fbf5a','#6b9a3c','#7a4a21',matelas='#ff8b6b'),*echarpe('#ffffff',None,False)]
    t=tete(peau,oreilles=False)
    n=18; pts=[]; ray=[]
    cap=fusionne([sphere(.485,(0,.055,.045),(1.0,.96,1.0),J,40,28),sphere(.125,(-.34,.06,.42),(1,.62,1),J),sphere(.125,(.34,.06,.42),(1,.62,1),J)],.034,6,.62)
    # ouverture du visage
    c2=sphere(.41,(0,-.36,-.055),(.90,.62,.90),J,32,24); b=cap.modifiers.new('b','BOOLEAN'); b.object=c2; b.operation='DIFFERENCE'; applique(cap); bpy.data.objects.remove(c2)
    couleur(cap,J); t+= [lisse(cap),tore(.352,.043,(0,-.335,-.055),(math.pi/2-.16,0,0),'#ffe9b8',seg=36,s2=10)]
    for s in (-1,1): t.append(sphere(.075,(s*.345,-.035,.43),(1,.4,1),'#ff9d8a'))
    for s in (-1,1): t+= [balai([(s*.26,-.36,-.24),(s*.31,-.42,-.36),(s*.30,-.42,-.50),(s*.27,-.40,-.60)],[.055,.066,.058,.03],10,lambda p: melc('#8a4b22','#5e3014',ss(-.2,.6,math.sin(p.z*55))),fin=5),sphere(.045,(s*.283,-.41,-.575),(1,1,.7),'#e8372c')]
    # dents de marmotte
    t+= [boite((.075,.035,.085),(s*.041,-.392,-.285),.014,'#fffdf4') for s in (-1,1)]
    return dict(corps=corps,tete=t,manche=(J,'#ffe9b8'),moufle=(F,'#ffe9b8'),jambe=J,botte=(F,'#3b2412','#ffe9b8'),piolet=('#ff6b57',))
def rene():
    peau='#ffbf98'; V='#1f8a83'; C='#f4ead2'
    def jacquard(p):
        a=math.atan2(p.x,-p.y); z=p.z
        if .02<z<.26:
            q=(a*7.0)%2-1; r=(z-.02)/.24
            if abs(r-.5)>.44: return srgb(C)
            if abs(q)*.95+abs(r-.5)*2.0<.62: return srgb('#d8412f') if abs(q)*.95+abs(r-.5)*2.0<.30 else srgb(C)
            return srgb('#166b66')
        if -.36<z<-.30: return srgb(C)
        return srgb(V)
    corps=[torse(V,None,1,.0,jacquard),*harnais('#5a3a22','#e8c15a'),*bretelles('#5a3a22'),*sac('#a8703a','#8a5527','#4b2f1a',matelas='#d8412f'),tore(.235,.075,(0,0,.405),c=V,seg=28,s2=10)]
    t=tete(peau,nez=.135,cnez='#ff8d78')
    # moustache et sourcils viennent du jeu ; favoris blancs
    for s in (-1,1):
        t.append(balai([(s*.02,-.445,-.135),(s*.11,-.455,-.155),(s*.215,-.415,-.145),(s*.30,-.345,-.085)],[.045,.078,.062,.012],12,lambda p: melc('#ffffff','#cfd6e4',.5+.5*math.sin(p.x*70+p.z*50)),haut=(0,0,1),fin=6))
        t.append(sphere(.10,(s*.375,-.06,-.02),(.55,.9,1.5),'#f7f7fb',14,10,bosses=.3,freq=4))
    F='#3f6b3a'
    ch=[balai([(0,.02,.175),(0,.02,.19),(0,.02,.205),(0,.02,.225)],[.42,.60,.60,.44],64,F,section=lambda a,u:1+.05*math.cos(2*a)),balai([(0,.02,.18),(0,.02,.30),(0,.02,.45),(0,.02,.56),(0,.02,.585)],[.415,.405,.36,.26,.02],48,lambda p: melc(F,'#2a4a27',ss(.12,0,abs(p.x))*ss(.45,.56,p.z)*.8),fin=5),tore(.408,.034,(0,.02,.255),c='#d8412f',seg=32,s2=8,ech=(1,1,1.3))]
    ch.append(balai([(.36,-.06,.27),(.45,-.02,.46),(.50,.06,.64),(.48,.16,.78)],[(.012,.02),(.016,.066),(.014,.058),(.004,.012)],8,lambda p: melc('#ffffff','#e8372c',ss(.50,.70,p.z)),haut=(1,0,0),fin=6))
    for o in ch: bouge(o,rot=(0,.07,0))
    return dict(corps=corps,tete=t+ch,manche=(V,C),moufle=('#d8412f',C),jambe='#6b5237',botte=('#5a3a22','#241711','#d8412f'),piolet=('#9a6433',))
def gigi():
    peau='#c98458'; M='#ff3d8b'; N='#2a1a5e'
    def zeb(p):
        if p.y<0 and abs(p.x+(p.z-.02)*.55)<.10: return srgb('#ffffff')
        if p.y<0 and abs(p.x+(p.z-.02)*.55+.17)<.045: return srgb('#38e1d0')
        return None
    corps=[torse(M,N,1,.0,zeb),*harnais(N,'#38e1d0'),*bretelles(N),*sac(N,'#3b2780','#38e1d0',matelas='#ffd23f'),*echarpe('#38e1d0','#ffffff')]
    t=tete(peau,joue='#f06a6a',oreilles=False)
    cas=fusionne([sphere(.475,(0,.04,.06),(1,1.02,1.0),lambda p: '#ffffff' if abs(p.x)<.085 else M,44,30)],.034,3,.62)
    c2=sphere(.42,(0,-.40,-.12),(.97,.66,.92),M,32,24); b=cas.modifiers.new('b','BOOLEAN'); b.object=c2; b.operation='DIFFERENCE'; applique(cas); bpy.data.objects.remove(c2)
    couleur(cas,lambda p: '#ffffff' if abs(p.x)<.085 else (N if .115<abs(p.x)<.15 else M)); t+=[lisse(cas)]
    t+=lunettes('#ffffff',('#38e1d0','#ffd23f'),.30,.46)
    for s in (-1,1): t.append(sphere(.105,(s*.455,.02,-.07),(.55,1,1.05),N,18,12))
    # couettes frisées
    for s in (-1,1): t.append(sphere(.155,(s*.40,.20,-.27),(1,1,1.1),'#3a1c12',20,16,bosses=.45,freq=4,graine=s))
    return dict(corps=corps,tete=t,manche=(M,'#ffffff'),moufle=('#38e1d0','#ffffff'),jambe=N,botte=('#ffffff','#ff3d8b','#38e1d0'),piolet=('#38e1d0',))
def yeti():
    B='#eef6ff'; O='#a9cdf2'; P='#5a86c9'
    poil=lambda p: melc(B,O,.5+.9*noise.noise(p*9))
    corps=[sphere(.44,(0,0,-.03),(1,.92,1.03),poil,44,34,bosses=.16,freq=5),*harnais('#b0323a','#ffd23f'),*echarpe('#b0323a','#ffe7c2')]
    corps.append(sphere(.30,(0,-.20,-.10),(1,.72,1.1),'#cfe3fa',28,20))
    t=[sphere(.44,(0,.03,.02),(1.05,.96,1.02),poil,46,36,bosses=.17,freq=5),sphere(.335,(0,-.155,-.035),(1.05,.82,.98),P,34,24),sphere(.10,(0,-.445,-.02),(1.2,.9,.8),'#27406e')]
    for s in (-1,1): t.append(balai([(s*.26,.02,.36),(s*.38,.0,.50),(s*.40,-.05,.66)],[.075,.055,.008],12,lambda p: melc('#ffe9c4','#c98a4a',ss(.42,.64,p.z)),fin=5))
    for s in (-1,1): t.append(balai([(s*.10,-.415,-.245),(s*.105,-.435,-.165)],[.034,.006],8,'#ffffff'))
    return dict(corps=corps,tete=t,manche=(B,O),moufle=(P,O),jambe=B,botte=(P,'#27406e',O),piolet=('#b0323a',),fourrure=True)
PERSOS=dict(momo=momo,zaza=zaza,rene=rene,gigi=gigi,yeti=yeti)

def monter(d, dx=0, tot=None):
    """pose de présentation, pour juger"""
    pos=dict(corps=(0,0,0),tete=(0,-.02,.72)); 
def fabrique(nom, vue=True):
    neuf(); d=PERSOS[nom]()
    P={}; P['corps']=joint(d['corps'],'corps'); P['tete']=joint(d['tete'],'tete'); P['manche']=manche(*d['manche']); P['manche'].name='manche'
    P['moufle']=moufle(*d['moufle']); P['moufle'].name='moufle'; P['jambe']=jambe(d['jambe']); P['jambe'].name='jambe'; P['botte']=botte(*d['botte']); P['botte'].name='botte'; P['piolet']=piolet(*d['piolet']); P['piolet'].name='piolet'
    P['tete'].location=(0,-.02,.73); bpy.context.view_layer.update()
    for a in ('corps','tete'): ombre(P[a],[P['tete' if a=='corps' else 'corps']],.42,.80)
    for a in ('manche','moufle','jambe','botte','piolet'): ombre(P[a],(),.22,.6)
    P['tete'].location=(0,0,0)
    for k,o in P.items(): matiere(o,'brillant' if k=='piolet' else 'mat'); o.data.name=nom+'_'+k
    exporte(SORTIE+f'perso_{nom}.glb',list(P.values()))
    n=sum(len(o.data.polygons) for o in P.values()); print(nom,'faces',n,{k:len(o.data.polygons) for k,o in P.items()},os.path.getsize(SORTIE+f'perso_{nom}.glb')//1024,'Ko')
    if vue:
        P['tete'].location=(0,-.02,.73)
        def place(k,loc,rot,mir=1):
            o=copie(P[k]); o.location=loc; o.rotation_euler=rot; o.scale=(mir,1,1); return o
        for s in (-1,1):
            r=(0,math.radians(-28)*s,0) if s<0 else (math.radians(8),math.radians(168),0)
            M=Matrix.Translation((s*.36,-.02,.25))@Matrix.Rotation(r[1] if s<0 else math.radians(-150),4,'Y'); b=copie(P['manche']); b.matrix_world=M; h=copie(P['moufle']); h.matrix_world=M@Matrix.Translation((0,0,-.52))@Matrix.Diagonal((s,1,1,1))
            if s>0: p=copie(P['piolet']); p.matrix_world=M@Matrix.Translation((0,0,-.68))@Matrix.Rotation(math.pi,4,'X')
            j=copie(P['jambe']); j.location=(s*.17,0,-.40); q=copie(P['botte']); q.location=(s*.18,0,-.70)
            j.rotation_euler=(0,math.radians(-6*s),0)
        ouvre={'yeti':(.135,-.375,.09)}.get(nom,(.150,-.330,.075))
        for s in (-1,1):
            e=sphere(.128,(s*ouvre[0],ouvre[1],.73+ouvre[2]),(1,.62,1.12),'#ffffff',22,16); matiere(e,'brillant'); u=sphere(.055,(s*ouvre[0]*.92,ouvre[1]-.075,.73+ouvre[2]),(1,.35,1.1),'#1b1420',16,12); matiere(u,'brillant')
            r=balai([(s*(ouvre[0]-.09),ouvre[1]-.07,.73+ouvre[2]+.17),(s*ouvre[0],ouvre[1]-.09,.73+ouvre[2]+.20),(s*(ouvre[0]+.10),ouvre[1]-.05,.73+ouvre[2]+.17)],[.018,.030,.014],8,'#5b3420' if nom!='rene' else '#ffffff'); matiere(r,'mat')
        for k in ('manche','moufle','jambe','botte','piolet'): P[k].hide_render=True
        photo(VUES+nom+'.png',(0,0,.28),6.4,22,6,(480,620),75,20)
if __name__=='__main__':
    for n in (sys.argv[1:] or PERSOS): fabrique(n)
