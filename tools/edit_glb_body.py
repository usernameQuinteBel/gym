import trimesh, numpy as np
s=trimesh.load('/tmp/glb/raw.glb')
W={}
for node in s.graph.nodes_geometry:
    T,g=s.graph[node]; m=s.geometry[g].copy(); m.apply_transform(T); W[node]=m
def drop(m, mask):
    m=m.copy(); m.update_faces(~mask); m.remove_unreferenced_vertices(); return m
del W['neck']
c=lambda m: m.triangles_center
W['other']=drop(W['other'], (c(W['other'])[:,2]>520) | (c(W['other'])[:,2]<-790))
W['tibialis']=drop(W['tibialis'], c(W['tibialis'])[:,2]<-785)
for n in ['forearm_flexors','forearm_extensors','brachioradialis']:
    W[n]=drop(W[n], c(W[n])[:,2]<-22)
def blob(center, half, rot=None, sub=4):
    e=trimesh.creation.icosphere(subdivisions=sub); e.apply_scale(half)
    if rot is not None: e.apply_transform(rot)
    e.apply_translation(center); return e
shapes=[]
# hoofd + eenvoudige hals (geen spieren)
shapes.append(blob((0,6,668),(64,82,92)))
shapes.append(blob((0,18,570),(40,42,52),sub=3))
for sx in (1,-1):
    # hand: plat, hangt naar beneden, handpalm naar voren
    shapes.append(blob((sx*250,-34,-98),(30,13,78)))
    shapes.append(blob((sx*246,-26,-24),(24,18,26),sub=3))      # pols
    shapes.append(blob((sx*228,-44,-62),(9,9,28),trimesh.transformations.rotation_matrix(sx*0.45,(0,1,0)),sub=3))  # duim
    # voet: tenen naar voren (-y)
    shapes.append(blob((sx*100,-40,-814),(34,104,20)))
    shapes.append(blob((sx*96,34,-790),(33,36,30),sub=3))        # enkel/hiel
body=trimesh.util.concatenate(shapes)
W['other']=trimesh.util.concatenate([W['other'],body])
sc=trimesh.Scene()
for n,m in W.items(): sc.add_geometry(m,node_name=n,geom_name=n)
b=sc.bounds; sc.apply_translation(-(b[0]+b[1])/2)
sc.export('/tmp/glb/new.glb'); print(sc.bounds.round(0), sum(len(m.faces) for m in W.values()))
