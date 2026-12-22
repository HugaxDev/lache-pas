import sys; sys.path.insert(0,'/home/claude/lache-pas/tools')
from persos import *
import cv2
OUV=dict(momo=(.150,-.330,.075),zaza=(.146,-.335,.060),rene=(.150,-.330,.070),gigi=(.146,-.335,.055),yeti=(.135,-.372,.085)); SO=dict(momo='#5b3420',zaza='#6b3a1c',rene='#ffffff',gigi='#2a1410',yeti='#dfeeff')
for nom in PERSOS:
    neuf(); d=PERSOS[nom](); c=joint(d['corps'],'corps'); t=joint(d['tete'],'tete'); t.location=(0,-.02,.73); bpy.context.view_layer.update(); ombre(c,[t],.42,.8); ombre(t,[c],.42,.8); matiere(c,'mat'); matiere(t,'mat')
    ox,oy,oz=OUV[nom]; z=.73+oz
    for s in (-1,1):
        matiere(sphere(.128,(s*ox,oy-.005,z),(1,.62,1.12),'#ffffff',26,18),'brillant'); matiere(sphere(.058,(s*ox*.90,oy-.080,z+.012),(1,.36,1.14),'#17121c',18,12),'brillant'); matiere(sphere(.018,(s*ox*.90+.02,oy-.100,z+.040),(1,.4,1),'#ffffff',10,8),'brillant')
        a=.30 if nom in('momo','gigi') else -.18
        matiere(balai([(s*(ox-.085),oy-.085,z+.185-(a*.085)),(s*ox*1.04,oy-.105,z+.197),(s*(ox+.10),oy-.055,z+.185+a*.085)],[.020,.031,.014],10,SO[nom],fin=4),'mat')
    by=.73+(-.275 if nom=='rene' else -.17 if nom=='yeti' else -.225); m=sphere(1,(0,-.345 if nom!='yeti' else -.42,by),(.105,.05,.062),'#4a1420',22,16); matiere(m,'mat'); matiere(sphere(1,(0,-.375 if nom!='yeti' else -.45,by-.030),(.07,.035,.026),'#ff6b7a',16,10),'mat')
    for s in (-1,1):
        b=manche(*d['manche']); b.matrix_world=Matrix.Translation((s*.36,-.02,.25))@Matrix.Rotation(math.radians(-24*s if s<0 else -24),4,'Y'); matiere(b,'mat')
    s_=bpy.context.scene; s_.render.film_transparent=True; s_.render.image_settings.color_mode='RGBA'
    photo(VUES+'p_'+nom+'.png',(0,0,.74),5.0,16,3,(360,400),92,48); i=cv2.imread(VUES+'p_'+nom+'.png',-1); cv2.imwrite(SORTIE+'tete_'+nom+'.webp',i,[cv2.IMWRITE_WEBP_QUALITY,88])
import numpy as np
I=[cv2.imread(VUES+'p_'+n+'.png',-1) for n in PERSOS]; J=[(i[...,:3]*(i[...,3:]/255.)+np.array([214,180,120])*(1-i[...,3:]/255.)).astype(np.uint8) for i in I]; cv2.imwrite(VUES+'portraits.png',np.hstack(J))
