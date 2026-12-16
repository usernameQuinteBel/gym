import numpy as np, collections
V=[]; G=collections.defaultdict(list); g=None
for line in open('/tmp/mh/makehuman/data/3dobjs/base.obj'):
    if line.startswith('v '): V.append([float(x) for x in line.split()[1:4]])
    elif line.startswith('g '): g=line.split()[1]
    elif line.startswith('f '): G[g].append([int(t.split('/')[0])-1 for t in line.split()[1:]])
V=np.array(V)
def center(name):
    idx=np.unique(np.concatenate([np.array(f) for f in G[name]])); return V[idx].mean(0)
