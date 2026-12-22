"""Petite forge : fabrique des pièces 3D lisses, colorées par sommet, avec ombres de contact cuites."""
import bpy, bmesh, math, random
import numpy as np
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree

def neuf():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def srgb(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)
def _obj(nom, me):
    o=bpy.data.objects.new(nom,me); bpy.context.scene.collection.objects.link(o); return o
def couleur(o, c):
    me=o.data; at=me.color_attributes.get('Color') or me.color_attributes.new('Color','FLOAT_COLOR','POINT')
    for v in me.vertices:
        k=c(v.co) if callable(c) else c
        if isinstance(k,str): k=srgb(k)
        at.data[v.index].color=(*k,1)
    return o
def applique(o):
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); old=o.data; o.modifiers.clear(); o.data=me; bpy.data.meshes.remove(old); return o
def lisse(o):
    for p in o.data.polygons: p.use_smooth=True
    return o
def sphere(r=1, loc=(0,0,0), ech=(1,1,1), c='#ffffff', seg=20, anneaux=14, rot=(0,0,0), bosses=0, freq=3, graine=0):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=anneaux,radius=r)
    if bosses:
        for v in bm.verts: v.co*=1+bosses*noise.noise(v.co/r*freq+Vector((graine*3.1,graine*1.7,0)))
    M=Matrix.Translation(loc)@Matrix.Rotation(rot[2],4,'Z')@Matrix.Rotation(rot[1],4,'Y')@Matrix.Rotation(rot[0],4,'X')@Matrix.Diagonal((*ech,1))
    bm.transform(M); me=bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); return lisse(couleur(_obj('s',me),c))
def _cat(a,b,c,d,t): return .5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)
def balai(pts, ray, seg=16, c='#ffffff', bouts=True, section=None, haut=(0,1,0), fin=1):
    """tube le long d'un chemin ; ray = nombre ou (rx,ry) par point"""
    if fin>1:
        P=[np.array(p,float) for p in pts]; Q=[np.array(r if hasattr(r,'__len__') else (r,r),float) for r in (ray if hasattr(ray,'__len__') else [ray]*len(P))]; a2=[];r2=[]; m=len(P)
        for i in range(m-1):
            for k in range(fin):
                g=lambda L:_cat(L[max(i-1,0)],L[i],L[i+1],L[min(i+2,m-1)],k/fin); a2.append(tuple(g(P))); r2.append(tuple(np.maximum(g(Q),.002)))
        pts=a2+[tuple(P[-1])]; ray=r2+[tuple(Q[-1])]
    pts=[Vector(p) for p in pts]; n=len(pts); bm=bmesh.new(); an=[]; ref=Vector(haut)
    for i,p in enumerate(pts):
        t=(pts[min(i+1,n-1)]-pts[max(i-1,0)]).normalized(); u=ref.cross(t)
        if u.length<1e-4: u=Vector((1,0,0)).cross(t)
        u.normalize(); w=t.cross(u); r=ray[i] if hasattr(ray,'__len__') else ray; rx,ry=(r if hasattr(r,'__len__') else (r,r))
        l=[]
        for k in range(seg):
            a=2*math.pi*k/seg; m=section(a,i/(n-1)) if section else 1
            l.append(bm.verts.new(p+u*math.cos(a)*rx*m+w*math.sin(a)*ry*m))
        an.append(l)
    for i in range(n-1):
        for k in range(seg): bm.faces.new((an[i][k],an[i][(k+1)%seg],an[i+1][(k+1)%seg],an[i+1][k]))
    if bouts:
        for l,p,inv in ((an[0],pts[0],True),(an[-1],pts[-1],False)):
            v=bm.verts.new(p)
            for k in range(seg): bm.faces.new((v,l[(k+1)%seg],l[k]) if inv else (v,l[k],l[(k+1)%seg]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); return lisse(couleur(_obj('b',me),c))
def boite(d=(1,1,1), loc=(0,0,0), rond=.1, c='#ffffff', rot=(0,0,0), seg=3, bruit=0, freq=2, graine=0, coupes=0):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=d,verts=bm.verts)
    if coupes: bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=coupes,use_grid_fill=True)
    if rond and not coupes: bmesh.ops.bevel(bm,geom=bm.edges[:]+bm.verts[:],offset=rond,segments=seg,profile=.5,affect='EDGES')
    if bruit:
        for v in bm.verts: v.co+=Vector([noise.noise(v.co*freq+Vector((graine+q*9.1,0,0))) for q in range(3)])*bruit
    M=Matrix.Translation(loc)@Matrix.Rotation(rot[2],4,'Z')@Matrix.Rotation(rot[1],4,'Y')@Matrix.Rotation(rot[0],4,'X')
    bm.transform(M); me=bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); return lisse(couleur(_obj('c',me),c))
def tore(R, r, loc=(0,0,0), rot=(0,0,0), c='#fff', seg=24, s2=8, arc=2*math.pi, ech=(1,1,1)):
    n=seg if arc<6.28 else seg; pts=[(R*math.cos(arc*i/n),R*math.sin(arc*i/n),0) for i in range(n+1)]
    o=balai(pts,r,s2,c,bouts=arc<6.28,haut=(0,0,1)); M=Matrix.Translation(loc)@Matrix.Rotation(rot[2],4,'Z')@Matrix.Rotation(rot[1],4,'Y')@Matrix.Rotation(rot[0],4,'X')@Matrix.Diagonal((*ech,1)); o.data.transform(M); return o
def subdiv(o,n=1):
    m=o.modifiers.new('s','SUBSURF'); m.levels=n; m.render_levels=n; return lisse(applique(o))
def fusionne(objs, taille=.03, lissage=6, reduc=None):
    """fond plusieurs formes en une seule peau lisse ; les couleurs suivent la pièce d'origine la plus proche"""
    src=[]
    for o in objs:
        bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm,faces=bm.faces); bv=BVHTree.FromBMesh(bm); cols=[tuple(d.color[:3]) for d in o.data.color_attributes['Color'].data]; bm.faces.ensure_lookup_table(); f=[[v.index for v in q.verts] for q in bm.faces]; src.append((bv,cols,f)); bm.free()
    o=joint(objs); m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=taille; m.use_smooth_shade=True
    if lissage: k=o.modifiers.new('l','SMOOTH'); k.iterations=lissage; k.factor=.5
    if reduc: k=o.modifiers.new('d','DECIMATE'); k.ratio=reduc
    applique(o); at=o.data.color_attributes.get('Color') or o.data.color_attributes.new('Color','FLOAT_COLOR','POINT')
    for v in o.data.vertices:
        l=[]
        for bv,cols,f in src:
            r=bv.find_nearest(v.co)
            if r[0] is not None: l.append((r[3],np.mean([cols[i] for i in f[r[2]]],axis=0)))
        l.sort(key=lambda q:q[0]); at.data[v.index].color=(*l[0][1],1)
    return lisse(o)
def joint(objs, nom=None):
    objs=[o for o in objs if o]; a=objs[0]
    if len(objs)>1:
        with bpy.context.temp_override(active_object=a,object=a,selected_objects=objs,selected_editable_objects=objs): bpy.ops.object.join()
    if nom: a.name=nom; a.data.name=nom
    return a
def copie(o):
    n=o.copy(); n.data=o.data.copy(); bpy.context.scene.collection.objects.link(n); return n
def bouge(o, loc=(0,0,0), rot=(0,0,0), ech=(1,1,1)):
    o.data.transform(Matrix.Translation(loc)@Matrix.Rotation(rot[2],4,'Z')@Matrix.Rotation(rot[1],4,'Y')@Matrix.Rotation(rot[0],4,'X')@Matrix.Diagonal((*ech,1)))
    if ech[0]*ech[1]*ech[2]<0: o.data.flip_normals()
    return o
_dirs=None
def ombre(o, autres=(), portee=.6, force=.75, teinte=(.42,.30,.45), n=48):
    """occlusion par lancer de rayons, fondue dans la couleur des sommets"""
    global _dirs
    if _dirs is None:
        g=math.pi*(3-math.sqrt(5)); _dirs=[Vector((math.cos(g*i)*math.sqrt(1-((i+.5)/n)),math.sin(g*i)*math.sqrt(1-((i+.5)/n)),math.sqrt((i+.5)/n))) for i in range(n)]
    arbres=[]
    for q in [o,*autres]:
        bm=bmesh.new(); bm.from_mesh(q.data); bm.transform(o.matrix_world.inverted()@q.matrix_world); arbres.append(BVHTree.FromBMesh(bm)); bm.free()
    at=o.data.color_attributes['Color']; T=Vector(teinte)
    for v in o.data.vertices:
        N=v.normal; q=N.to_track_quat('Z','Y'); s=0; p=v.co+N*.004
        for d in _dirs:
            D=q@d; m=1e9
            for a in arbres:
                h=a.ray_cast(p,D,portee)
                if h[0] is not None: m=min(m,h[3])
            if m<1e8: s+=1-(m/portee)**.7
        ao=1-force*min(1,s/len(_dirs)*1.35); c=at.data[v.index].color
        at.data[v.index].color=[c[i]*(T[i]+(1-T[i])*ao)*(.35+.65*ao) if ao<1 else c[i] for i in range(3)]+[1]
    return o
def matiere(o, nom):
    m=bpy.data.materials.get(nom)
    if not m:
        m=bpy.data.materials.new(nom); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; a=nt.nodes.new('ShaderNodeVertexColor'); a.layer_name='Color'; nt.links.new(a.outputs[0],b.inputs['Base Color'])
        b.inputs['Roughness'].default_value={'mat':.75,'peau':.55,'brillant':.28,'metal':.3,'neige':.8}.get(nom,.7); b.inputs['Metallic'].default_value=.8 if nom=='metal' else 0
    o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.material_index=0
    return o
def exporte(chemin, objs):
    for o in bpy.context.scene.objects: o.select_set(o in objs)
    bpy.ops.export_scene.gltf(filepath=chemin,export_format='GLB',use_selection=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_yup=True,export_apply=False,export_animations=False,export_morph=False,export_skins=False,export_texcoords=False)
def photo(chemin, cible=(0,0,.2), dist=5, az=20, el=8, res=(560,700), focale=60, ech=24, fond=('#bfe3f5')):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=ech; s.cycles.use_denoising=True; s.cycles.device='CPU'
    s.render.resolution_x,s.render.resolution_y=res; s.view_settings.view_transform='Standard'
    if not s.world: s.world=bpy.data.worlds.new('w')
    s.world.use_nodes=True; s.world.node_tree.nodes['Background'].inputs[0].default_value=(*srgb(fond),1); s.world.node_tree.nodes['Background'].inputs[1].default_value=.75
    if 'soleil' not in bpy.data.objects:
        l=bpy.data.lights.new('soleil','SUN'); l.energy=3.2; l.angle=.15; l.color=(1,.93,.82); o=_obj('soleil',l); o.rotation_euler=(math.radians(48),math.radians(12),math.radians(35))
    cam=bpy.data.objects.get('cam') or _obj('cam',bpy.data.cameras.new('cam')); cam.data.lens=focale
    a,e=math.radians(az),math.radians(el); C=Vector(cible); cam.location=C+Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))*dist; cam.rotation_euler=(C-cam.location).to_track_quat('-Z','Y').to_euler(); s.camera=cam
    s.render.filepath=chemin; bpy.ops.render.render(write_still=True)
