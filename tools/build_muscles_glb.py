import json, trimesh, numpy as np, fast_simplification, os, sys
m=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'muscle_parts.json')))
base='assets/BodyParts3D_data/stl/'
target=float(sys.argv[1]) if len(sys.argv)>1 else 0.12
# Peesplaten wegknippen die in BodyParts3D aan een spier vastzitten en
# andere spieren bedekken:
# - schuine buikspier: de voorste peesplaat ligt over de rechte buikspier
# - brede rugspier: de peesplaat aan de onderrug ligt over de rugstrekkers
def load(b):
    t=trimesh.load(base+b+'.stl', force='mesh'); t.merge_vertices(); return t

rectus=trimesh.util.concatenate([load(b) for b in m['rectus_abdominis']])
rc=rectus.triangles_center
bins=np.arange(780, 1260, 10)
prof={int(z): (np.abs(rc[(rc[:,2]>=z)&(rc[:,2]<z+10),0]).max() if ((rc[:,2]>=z)&(rc[:,2]<z+10)).any() else 0) for z in bins}
def rectus_half_width(z):
    k=int((z-780)//10)*10+780
    return prof.get(k, 0)

TRAPS_SPLIT = 1260  # hoogte van de schouderbladrand: daarboven loopt de trapezius horizontaal

def drop_mask(g, c):
    """Vlakken die NIET bij deze groep horen."""
    if g=='obliques':
        hw=np.array([rectus_half_width(z) for z in c[:,2]])
        return (np.abs(c[:,0]) < hw+4) & (c[:,1] < -120)
    if g=='lats':
        return ((c[:,2] < 1060) & (np.abs(c[:,0]) < 78)) | ((c[:,2] >= 1060) & (c[:,2] < 1220) & (np.abs(c[:,0]) < 62))
    if g=='traps_lower':
        return c[:,2] > TRAPS_SPLIT
    return None

# Vlakken die van een andere groep overkomen: (bron, masker)
EXTRA = {
    'traps_mid': [('traps_lower', lambda c: c[:,2] > TRAPS_SPLIT)],
    # smalle middenlijn van de buik (linea alba) neutraal, anders kijk je door de spleet
    'other': [('obliques', lambda c: (np.abs(c[:,0]) < 6) & (c[:,1] < -120))],
}

def keep(t, mask):
    t.update_faces(mask); t.remove_unreferenced_vertices(); return t

def clip(g, t):
    d=drop_mask(g, t.triangles_center)
    return t if d is None else keep(t, ~d)

scene=trimesh.Scene(); total=0; raw=0
for g,ids in m.items():
    parts=[]
    sources=[(b, lambda t, g=g: clip(g, t)) for b in ids]
    for src, fn in EXTRA.get(g, []):
        sources += [(b, lambda t, fn=fn: keep(t, fn(t.triangles_center))) for b in m[src]]
    for b, prep in sources:
        t=prep(load(b))
        if not len(t.faces): continue
        raw+=len(t.faces)
        v,f=fast_simplification.simplify(t.vertices.astype(np.float32), t.faces.astype(np.int64), target_reduction=1-target)
        parts.append(trimesh.Trimesh(v,f,process=True))
    mesh=trimesh.util.concatenate(parts); mesh.merge_vertices()
    trimesh.smoothing.filter_taubin(mesh, iterations=4)
    total+=len(mesh.faces)
    scene.add_geometry(mesh, node_name=g, geom_name=g)
# centreren, Y omhoog, meters
b=scene.bounds; c=(b[0]+b[1])/2
T=np.eye(4); T[:3,3]=-c
scene.apply_transform(T)
print('raw',raw,'kept',total, 'bounds', scene.bounds.round(1).tolist())
scene.export('/tmp/muscles.glb')
print(os.path.getsize('/tmp/muscles.glb')/1e6,'MB')
