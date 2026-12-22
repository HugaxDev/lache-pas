import sys; sys.path.insert(0,'/home/claude/lache-pas/tools')
from persos import *
import cv2,numpy as np
neuf(); d=PERSOS['momo'](); c=joint(d['corps'],'corps'); t=joint(d['tete'],'tete'); t.location=(0,-.02,.73); t.rotation_euler=(math.radians(6),math.radians(-9),0); bpy.context.view_layer.update(); ombre(c,[t],.42,.8); ombre(t,[c],.42,.8); matiere(c,'mat'); matiere(t,'mat')
L=[]; 
for s in (-1,1):
    L+=[sphere(.140,(s*.150,-.335,.075),(1,.62,1.14),'#ffffff',30,20),sphere(.062,(s*.128+.02,-.420,.105),(1,.36,1.14),'#17121c',18,12),sphere(.020,(s*.128+.045,-.442,.135),(1,.4,1),'#ffffff',10,8),balai([(s*.06,-.41,.285),(s*.155,-.43,.315),(s*.25,-.375,.275)],[.020,.032,.014],10,'#5b3420',fin=4)]
L+=[sphere(1,(0,-.345,-.235),(.125,.05,.095),'#4a1420',22,16),sphere(1,(0,-.385,-.285),(.08,.035,.036),'#ff6b7a',16,10)]
v=joint(L); v.matrix_world=t.matrix_world.copy(); matiere(v,'brillant')
M=Matrix.Translation((.36,-.02,.25))@Matrix.Rotation(math.radians(-146),4,'Y'); b=manche(*d['manche']); b.matrix_world=M; h=moufle(*d['moufle']); h.matrix_world=M@Matrix.Translation((0,0,-.52)); p=piolet(*d['piolet']); p.matrix_world=M@Matrix.Translation((0,0,-.68))@Matrix.Rotation(math.pi,4,'X')
for o in (b,h): matiere(o,'mat')
matiere(p,'brillant'); b2=manche(*d['manche']); b2.matrix_world=Matrix.Translation((-.36,-.02,.25))@Matrix.Rotation(math.radians(38),4,'Y'); matiere(b2,'mat')
r=balai([(0,-.42,-.17),(-.25,-.62,-.40),(-.55,-.6,-.9),(-.8,-.5,-1.6)],.062,14,lambda q: '#e8372c' if (q.length*5)%1<.5 else '#fff3e0',fin=14); matiere(r,'mat')
s=bpy.context.scene; s.render.film_transparent=True; s.render.image_settings.color_mode='RGBA'
photo(VUES+'icone.png',(.10,0,.70),5.0,12,-4,(768,768),84,64); i=cv2.imread(VUES+'icone.png',-1).astype(np.float32); a=i[...,3:]/255
y=np.linspace(0,1,768)[:,None,None]; bg=np.array([224,150,52])*(1-y)+np.array([240,205,150])*y; bg=np.repeat(bg,768,1); X,Y=np.meshgrid(np.arange(768),np.arange(768)); 
for (cx,w,hh,col) in ((190,330,330,(232,214,196)),(560,380,420,(244,232,220))):
    k=np.clip((Y-(768-hh)-np.abs(X-cx)*hh/w)*.5,0,1)[...,None]; bg=bg*(1-k)+np.array(col)*k
o=(bg*(1-a)+i[...,:3]*a).astype(np.uint8)
for n in (512,192,180): cv2.imwrite(SORTIE+f'icone-{n}.png',cv2.resize(o,(n,n),interpolation=cv2.INTER_AREA))
