import json, trimesh, numpy as np, fast_simplification, os, sys
m=json.load(open('/tmp/bpmap2.json'))
base='assets/BodyParts3D_data/stl/'
target=float(sys.argv[1]) if len(sys.argv)>1 else 0.12
scene=trimesh.Scene(); total=0; raw=0
for g,ids in m.items():
    parts=[]
    for b in ids:
        t=trimesh.load(base+b+'.stl', force='mesh'); t.merge_vertices()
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
