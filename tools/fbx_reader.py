# Eenvoudige lezer voor binaire FBX-bestanden (alleen wat nodig is: meshes, modellen, verbindingen)
import struct, zlib, numpy as np
class Node:
    __slots__=('name','props','kids')
    def __init__(s,n,p,k): s.name=n; s.props=p; s.kids=k
    def find(s,n): return next((k for k in s.kids if k.name==n),None)
    def all(s,n): return [k for k in s.kids if k.name==n]
AT={'f':('f',4),'d':('d',8),'l':('q',8),'i':('i',4),'b':('?',1)}
def read(path):
    d=open(path,'rb').read(); assert d[:20]==b'Kaydara FBX Binary  '
    ver=struct.unpack_from('<I',d,23)[0]; big=ver>=7500
    hdr=25 if big else 13
    def prop(o):
        t=chr(d[o]); o+=1
        if t=='Y': return struct.unpack_from('<h',d,o)[0],o+2
        if t=='C': return bool(d[o]),o+1
        if t=='I': return struct.unpack_from('<i',d,o)[0],o+4
        if t=='F': return struct.unpack_from('<f',d,o)[0],o+4
        if t=='D': return struct.unpack_from('<d',d,o)[0],o+8
        if t=='L': return struct.unpack_from('<q',d,o)[0],o+8
        if t in 'SR':
            n=struct.unpack_from('<I',d,o)[0]; v=d[o+4:o+4+n]; return (v.decode('utf8','replace') if t=='S' else v),o+4+n
        if t in AT:
            n,enc,cl=struct.unpack_from('<III',d,o); o+=12; raw=d[o:o+cl]
            if enc: raw=zlib.decompress(raw)
            fmt,sz=AT[t]; return np.frombuffer(raw,dtype='<'+fmt,count=n),o+cl
        raise ValueError(t)
    def node(o):
        if big: end,np_,pl=struct.unpack_from('<QQQ',d,o)
        else: end,np_,pl=struct.unpack_from('<III',d,o)
        if end==0: return None,o+hdr
        nl=d[o+hdr-1]; name=d[o+hdr:o+hdr+nl].decode(); p=o+hdr+nl
        props=[]
        for _ in range(np_):
            v,p=prop(p); props.append(v)
        kids=[]
        while p<end:
            k,p=node(p)
            if k is None: break
            kids.append(k)
        return Node(name,props,kids),end
    o=27; top=[]
    while o<len(d)-hdr:
        k,o=node(o)
        if k is None: break
        top.append(k)
    return Node('root',[],top), ver
def P70(n):
    out={}
    p=n.find('Properties70') if n else None
    for k in (p.kids if p else []): out[k.props[0]]=k.props[4:]
    return out

def euler(r):
    x,y,z=np.radians(r)
    Rx=np.array([[1,0,0],[0,np.cos(x),-np.sin(x)],[0,np.sin(x),np.cos(x)]])
    Ry=np.array([[np.cos(y),0,np.sin(y)],[0,1,0],[-np.sin(y),0,np.cos(y)]])
    Rz=np.array([[np.cos(z),-np.sin(z),0],[np.sin(z),np.cos(z),0],[0,0,1]])
    return Rz@Ry@Rx  # XYZ volgorde
def local(m):
    p=P70(m); M=np.eye(4)
    T=np.array(p.get('Lcl Translation',[0,0,0])[:3],float)
    R=euler(p.get('Lcl Rotation',[0,0,0])[:3]); pre=euler(p.get('PreRotation',[0,0,0])[:3]); post=euler(p.get('PostRotation',[0,0,0])[:3])
    S=np.array(p.get('Lcl Scaling',[1,1,1])[:3],float)
    Rp=np.array(p.get('RotationPivot',[0,0,0])[:3],float); Sp=np.array(p.get('ScalingPivot',[0,0,0])[:3],float)
    Ro=np.array(p.get('RotationOffset',[0,0,0])[:3],float); So=np.array(p.get('ScalingOffset',[0,0,0])[:3],float)
    def Tm(v): A=np.eye(4); A[:3,3]=v; return A
    def Rm(Rr): A=np.eye(4); A[:3,:3]=Rr; return A
    Sm=np.diag([*S,1])
    return Tm(T)@Tm(Ro)@Tm(Rp)@Rm(pre)@Rm(R)@Rm(post.T)@Tm(-Rp)@Tm(So)@Tm(Sp)@Sm@Tm(-Sp)
def geo_mesh(g):
    V=g.find('Vertices').props[0].reshape(-1,3)
    I=g.find('PolygonVertexIndex').props[0]
    faces=[]; poly=[]
    for i in I:
        if i<0: poly.append(~i); 
        else: poly.append(i); continue
        for k in range(1,len(poly)-1): faces.append((poly[0],poly[k],poly[k+1]))
        poly=[]
    return V, np.array(faces,dtype=np.int64)
def extract(path):
    r,_=read(path); ob=r.find('Objects')
    objs={k.props[0]:k for k in ob.kids}
    parent={}; geo_of={}
    for c in r.find('Connections').kids:
        if c.props[0]!='OO': continue
        ch,pa=c.props[1],c.props[2]
        if ch in objs and objs[ch].name=='Geometry' and pa in objs: geo_of[pa]=ch
        elif ch in objs and objs[ch].name=='Model': parent[ch]=pa
    def world(i):
        M=local(objs[i]); p=parent.get(i)
        while p in objs and objs[p].name=='Model':
            M=local(objs[p])@M; p=parent.get(p)
        return M
    out={}
    for mid,gid in geo_of.items():
        m=objs[mid]
        if m.name!='Model': continue
        name=m.props[1].split('\x00')[0]
        V,F=geo_mesh(objs[gid])
        if not len(F): continue
        M=world(mid); W=V@M[:3,:3].T+M[:3,3]
        if np.linalg.det(M[:3,:3])<0: F=F[:,::-1]
        out[name]=(W.astype(np.float32),F)
    return out
