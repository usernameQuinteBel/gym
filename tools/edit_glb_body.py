import trimesh, numpy as np
exec(open(__file__.replace('edit_glb_body.py','makehuman_obj.py')).read())
s=trimesh.load('/tmp/glb/raw.glb')
W={}
for node in s.graph.nodes_geometry:
    T,g=s.graph[node]; m=s.geometry[g].copy(); m.apply_transform(T); W[node]=m
def drop(m, mask):
    m=m.copy(); m.update_faces(~mask); m.remove_unreferenced_vertices(); return m
c=lambda m: m.triangles_center
del W['neck']
FACE=c(W['other']); FACE=FACE[FACE[:,2]>620]
W['other']=drop(W['other'], (c(W['other'])[:,2]>520) | (c(W['other'])[:,2]<-790))
W['tibialis']=drop(W['tibialis'], c(W['tibialis'])[:,2]<-785)
WR=-22
for n in ['forearm_flexors','forearm_extensors','brachioradialis']:
    W[n]=drop(W[n], c(W[n])[:,2]<WR)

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
head=part(P[:,2] > J('joint-neck')[2]+0.35*(J('joint-head')[2]-J('joint-neck')[2]))
o=W['other']; oc=c(o)
face=FACE
tgt=np.array([0,(face[:,1].min()+face[:,1].max())/2,0])
hb=head.vertices
src=np.array([0,(hb[hb[:,2]>hb[:,2].max()-200][:,1].min()+hb[hb[:,2]>hb[:,2].max()-200][:,1].max())/2,0])
head.apply_translation([0, tgt[1]-src[1], 838-hb[:,2].max()])
out.append(head)

for side,sx in (('r',-1),('l',1)):
    # hand
    wrist=J(f'joint-{side}-hand'); tip=J(f'joint-{side}-finger-3-4'); thumb=J(f'joint-{side}-finger-1-3'); elbow=J(f'joint-{side}-elbow')
    fa=(wrist-elbow)/np.linalg.norm(wrist-elbow)
    d=P-wrist
    hv=((d@fa) > -0.12*SC) & (np.linalg.norm(d,axis=1) < 2.6*SC) & (P[:,0]*sx > 0)
    hand=part(hv)
    # onze pols en onderarm-richting
    arm=trimesh.util.concatenate([W[n] for n in ['forearm_flexors','forearm_extensors','brachioradialis']])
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
    tib=c(W['tibialis']); sol=c(W['soleus'])
    leg=np.concatenate([tib[tib[:,0]*sx>0], sol[sol[:,0]*sx>0]])
    low=leg[leg[:,2]<leg[:,2].min()+60]
    ank_t=np.array([low[:,0].mean(), low[:,1].mean(), 0])
    fvv=foot.vertices
    foot.apply_translation([ank_t[0]-ank[0], ank_t[1]-ank[1], -836-fvv[:,2].min()])
    out.append(foot)
skin=trimesh.util.concatenate(out)
skin=skin.subdivide_loop(1) if hasattr(skin,'subdivide_loop') else skin
W['other']=trimesh.util.concatenate([W['other'],skin])
sc=trimesh.Scene()
for n,m in W.items(): sc.add_geometry(m,node_name=n,geom_name=n)
b=sc.bounds; sc.apply_translation(-(b[0]+b[1])/2)
sc.export('/tmp/glb/new.glb'); print(sc.bounds.round(0), len(skin.faces))
