# Gebruik: BP3D=<pad naar BodyParts3D stl> MH_OBJ=<pad naar MakeHuman base.obj> python3 tools/build_model.py 0.06
# daarna: npx gltf-transform meshopt /tmp/muscles_raw.glb apps/desktop/public/models/muscles.glb
# Bouwt het spiermodel: BodyParts3D spieren + huid voor hoofd/handen/voeten + gesloten lichaam eronder
import json, trimesh, numpy as np, fast_simplification, os, sys
from scipy import ndimage
from skimage import measure
HERE=os.path.dirname(os.path.abspath(__file__))
m=json.load(open(os.path.join(HERE,'muscle_parts.json')))
base=os.environ.get('BP3D','assets/BodyParts3D_data/stl/')
TARGET=float(sys.argv[1]) if len(sys.argv)>1 else 0.22
src=open(os.path.join(HERE,'build_muscles_glb.py')).read()
# hergebruik de knip-functies uit het oude script
__file__=os.path.join(HERE,'x.py')
exec(src.split('scene=trimesh.Scene()')[0].replace("base='assets/BodyParts3D_data/stl/'", f"base='{base}'").replace("target=float(sys.argv[1]) if len(sys.argv)>1 else 0.12",""))
def simp(t, keep):
    v,f=fast_simplification.simplify(t.vertices.astype(np.float32), t.faces.astype(np.int64), target_reduction=1-keep)
    return trimesh.Trimesh(v,f,process=True)
groups={}
for g,ids in m.items():
    parts=[]
    sources=[(b, lambda t, g=g: clip(g, t)) for b in ids]
    for s_, fn in EXTRA.get(g, []):
        sources += [(b, lambda t, fn=fn: keep(t, fn(t.triangles_center))) for b in m[s_]]
    for b, prep in sources:
        t=prep(load(b))
        if not len(t.faces): continue
        parts.append(simp(t, TARGET))
    mesh=trimesh.util.concatenate(parts); mesh.merge_vertices()
    trimesh.smoothing.filter_taubin(mesh, iterations=6)
    groups[g]=mesh
lo=np.min([g.bounds[0] for g in groups.values()],0); hi=np.max([g.bounds[1] for g in groups.values()],0)
C=(lo+hi)/2
for g in groups.values(): g.apply_translation(-C)
print('center',C.round(1))
def drop(t, mask):
    t=t.copy(); t.update_faces(~mask); t.remove_unreferenced_vertices(); return t
tc=lambda t: t.triangles_center
del groups['neck']
FACE_PTS=tc(groups['other']); FACE_PTS=FACE_PTS[FACE_PTS[:,2]>620]
o=groups['other']; groups['other']=drop(o,(tc(o)[:,2]>470)|(tc(o)[:,2]<-790))
groups['tibialis']=drop(groups['tibialis'], tc(groups['tibialis'])[:,2]<-785)
WR=-22
for n in ['forearm_flexors','forearm_extensors','brachioradialis']:
    groups[n]=drop(groups[n], tc(groups[n])[:,2]<WR)

def clean(t, min_area=900.0):
    parts=t.split(only_watertight=False)
    keep_=[p for p in parts if p.area>=min_area]
    return trimesh.util.concatenate(keep_) if keep_ else t
for n in list(groups): groups[n]=clean(groups[n])
# huid van hoofd, handen en voeten: MakeHuman base mesh (CC0)
MH_OBJ=os.environ.get('MH_OBJ','makehuman/data/3dobjs/base.obj')
exec(open(os.path.join(HERE,'makehuman_obj.py')).read().replace('/tmp/mh/makehuman/data/3dobjs/base.obj', MH_OBJ))
FACE=FACE_PTS
c=tc
# MakeHuman (CC0) huid: x->x, y(op)->z, z(voor)->-y, dm->mm
M=np.array([[1,0,0],[0,0,-1],[0,1,0]],float)
SC=100.0
P=(V@M.T)*SC
J=lambda n: (center(n)@M.T)*SC
F=[]
for f in G['body']:
    F += [[f[0],f[1],f[2]]] + ([[f[0],f[2],f[3]]] if len(f)==4 else [])
F=np.array(F)
body=trimesh.Trimesh(P,F,process=False)

def part(mask_v):
    keepf=mask_v[F].all(1)
    m=trimesh.Trimesh(P,F[keepf],process=False); m.remove_unreferenced_vertices()
    return m

def frame(a, lat):
    a=a/np.linalg.norm(a); lat=lat-a*(lat@a); lat/=np.linalg.norm(lat)
    return np.stack([a,lat,np.cross(a,lat)],1)

out=[]
# hoofd en hals (alleen huid, geen spieren)
mh_top=P[:,2].max()
head=part(P[:,2] > J('joint-neck')[2]-0.1*SC)
o=groups['other']; oc=c(o)
face=FACE
tgt=np.array([0,(face[:,1].min()+face[:,1].max())/2,0])
hb=head.vertices
src=np.array([0,(hb[hb[:,2]>hb[:,2].max()-200][:,1].min()+hb[hb[:,2]>hb[:,2].max()-200][:,1].max())/2,0])
head.apply_translation([0, tgt[1]-src[1], 838-hb[:,2].max()])
# hals verlengen tot op de sleutelbeenderen (MakeHuman heeft een kortere hals)
hv=head.vertices.copy(); z0=hv[:,2].min(); ZC=615.0; ZB=478.0
low=hv[:,2]<ZC; hv[low,2]=ZB+(hv[low,2]-z0)*(ZC-ZB)/(ZC-z0)
# en onderaan breder, zoals een echte hals naar de schouders toe
w=np.clip((ZC-hv[:,2])/(ZC-ZB),0,1)**1.6; cy=hv[low,1].mean() if low.any() else 0
hv[:,0]*=1+0.32*w; hv[:,1]=cy+(hv[:,1]-cy)*(1+0.12*w); head.vertices=hv
out.append(head)

for side,sx in (('r',-1),('l',1)):
    # hand
    wrist=J(f'joint-{side}-hand'); tip=J(f'joint-{side}-finger-3-4'); thumb=J(f'joint-{side}-finger-1-3'); elbow=J(f'joint-{side}-elbow')
    fa=(wrist-elbow)/np.linalg.norm(wrist-elbow)
    d=P-wrist
    hv=((d@fa) > -0.12*SC) & (np.linalg.norm(d,axis=1) < 2.6*SC) & (P[:,0]*sx > 0)
    hand=part(hv)
    # onze pols en onderarm-richting
    arm=trimesh.util.concatenate([groups[n] for n in ['forearm_flexors','forearm_extensors','brachioradialis']])
    ac=c(arm); ac=ac[ac[:,0]*sx>0]
    w_ours=ac[(ac[:,2]>WR)&(ac[:,2]<WR+20)].mean(0)
    e_ours=ac[(ac[:,2]>80)&(ac[:,2]<120)].mean(0)
    a_t=w_ours-e_ours
    lat_t=np.array([sx,0,0.])  # duim naar buiten, handpalm naar voren
    R=frame(a_t,lat_t)@frame(tip-wrist, thumb-tip).T
    v=(hand.vertices-wrist)@R.T*0.97 + w_ours + (a_t/np.linalg.norm(a_t))*4
    hand.vertices=v; out.append(hand)
    # voet
    ank=J(f'joint-{side}-ankle')
    fv=(P[:,2] < ank[2]+0.35*SC) & (P[:,0]*sx>0)
    foot=part(fv)
    tib=c(groups['tibialis']); sol=c(groups['soleus'])
    leg=np.concatenate([tib[tib[:,0]*sx>0], sol[sol[:,0]*sx>0]])
    low=leg[leg[:,2]<leg[:,2].min()+60]
    ank_t=np.array([low[:,0].mean(), low[:,1].mean(), 0])
    fvv=foot.vertices
    foot.apply_translation([ank_t[0]-ank[0], ank_t[1]-ank[1], -836-fvv[:,2].min()])
    out.append(foot)
sk=trimesh.util.concatenate(out).subdivide_loop(1)
print('skin faces', len(sk.faces))

# gesloten lichaam eronder: vult de kieren tussen spieren
P=6.5
allm=trimesh.util.concatenate(list(groups.values())+[sk])
pts,_=trimesh.sample.sample_surface(allm, int(allm.area/(P*P/6)))
lo=allm.bounds[0]-6*P; idx=np.floor((pts-lo)/P).astype(int)
shape=idx.max(0)+7; vox=np.zeros(shape,bool); vox[tuple(idx.T)]=True
st=ndimage.generate_binary_structure(3,1)
vox=ndimage.binary_closing(vox, st, iterations=3)
vox=ndimage.binary_fill_holes(vox)
vox=ndimage.binary_erosion(vox, st, iterations=4)
verts,faces,_,_=measure.marching_cubes(vox.astype(np.float32),0.5)
body=trimesh.Trimesh(verts*P+lo, faces[:,::-1], process=True)
print('raw body', len(body.faces), body.is_watertight)
trimesh.smoothing.filter_taubin(body, iterations=10)
print('body faces', len(body.faces))

sc=trimesh.Scene()
for n,t in groups.items(): sc.add_geometry(t,node_name=n,geom_name=n)
sc.add_geometry(sk,node_name='skin',geom_name='skin')
sc.add_geometry(body,node_name='body',geom_name='body')
b=sc.bounds; sc.apply_translation(-(b[0]+b[1])/2)
sc.export('/tmp/muscles_raw.glb'); print('faces', sum(len(t.faces) for t in sc.geometry.values()))
