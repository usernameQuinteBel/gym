# Bouwt apps/desktop/public/models/muscles.glb uit Z-Anatomy (CC BY-SA 4.0, op basis van BodyParts3D)
# Bron: https://github.com/LluisV/Z-Anatomy (Resources/Models/FBX)
# Gebruik: python3 tools/build_model_za.py <map met MuscularSystem100.fbx, SkeletalSystem100.fbx, NervousSystem100.fbx, "Regions of human body100.fbx" en FMA7163.stl (huid uit BodyParts3D)>
#          npx gltf-transform meshopt /tmp/muscles_raw.glb apps/desktop/public/models/muscles.glb
import sys, os, re, numpy as np, trimesh, fast_simplification
from scipy import ndimage
from skimage import measure
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fbx_reader import extract

SRC = sys.argv[1] if len(sys.argv) > 1 else '.'
MUS = extract(os.path.join(SRC, 'MuscularSystem100.fbx'))
SKL = extract(os.path.join(SRC, 'SkeletalSystem100.fbx'))
REG = extract(os.path.join(SRC, 'Regions of human body100.fbx'))
NRV = extract(os.path.join(SRC, 'NervousSystem100.fbx'))

def base(n):
    return re.sub(r'\.(l|r|j)$', '', n)

# spiergroepen van de app -> namen in Z-Anatomy
GROUPS = {
    'pec_upper': ['Clavicular head of pectoralis major muscle'],
    'pec_mid': ['Sternocostal head of pectoralis major muscle'],
    'pec_lower': ['(Abdominal part of pectoralis major muscle)'],
    'serratus': ['Serratus anterior muscle'],
    'delt_front': ['Clavicular part of deltoid muscle'],
    'delt_side': ['Acromial part of deltoid muscle'],
    'delt_rear': ['Scapular spinal part of deltoid muscle'],
    'traps_upper': ['Descending part of trapezius muscle'],
    'traps_mid': ['Transverse part of trapezius muscle'],
    'traps_lower': ['Ascending part of trapezius muscle'],
    'lats': ['Latissimus dorsi muscle'],
    'rhomboids': ['Rhomboid major muscle', 'Rhomboid minor muscle'],
    'teres_major': ['Teres major muscle'],
    'infraspinatus': ['Infraspinatus muscle', 'Teres minor muscle'],
    'erectors': ['Iliocostalis lumborum muscle', 'Iliocostalis thoracis muscle', 'Longissimus thoracis muscle', 'Spinalis thoracis muscle'],
    'biceps_brachii': ['Long head of biceps brachii', 'Short head of biceps brachii'],
    'brachialis': ['Brachialis muscle'],
    'triceps_long': ['Long head of triceps brachii'],
    'triceps_lateral': ['Lateral head of triceps brachii'],
    'triceps_medial': ['Medial head of triceps brachii'],
    'brachioradialis': ['Brachioradialis muscle'],
    'forearm_flexors': ['Flexor carpi radialis', 'Palmaris longus muscle', 'Humeral head of flexor carpi ulnaris', 'Ulnar head of flexor carpi ulnaris',
                        'Humero-ulnar head of flexor digitorum superficialis', 'Radial head of flexor digitorum superficialis', 'Flexor digitorum profundus',
                        'Flexor pollicis longus', 'Superficial head of pronator teres', 'Deep head of pronator teres'],
    'forearm_extensors': ['Extensor carpi radialis longus', 'Extensor carpi radialis brevis', 'Extensor digitorum', 'Extensor digiti minimi',
                          'Humeral head of extensor carpi ulnaris', 'Ulnar head of extensor carpi ulnaris', 'Abductor pollicis longus',
                          'Extensor pollicis brevis', 'Extensor pollicis longus', 'Extensor indicis', 'Anconeus muscle'],
    'rectus_abdominis': ['Rectus abdominis muscle', 'Pyramidalis muscle'],
    'obliques': ['External abdominal oblique muscle'],
    'glute_max': ['Gluteus maximus muscle'],
    'glute_med': ['Gluteus medius muscle', 'Gluteus minimus muscle'],
    'rectus_femoris': ['Rectus femoris muscle'],
    'vastus_lateralis': ['Vastus lateralis muscle'],
    'vastus_medialis': ['Vastus medialis muscle'],
    'vastus_intermedius': ['Vastus intermedius muscle'],
    'adductors': ['Adductor brevis', 'Adductor longus', 'Adductor magnus', '(Adductor minimus)', 'Gracilis muscle', 'Pectineus muscle'],
    'biceps_femoris': ['Long head of biceps femoris', 'Short head of biceps femoris'],
    'semitendinosus': ['Semitendinosus muscle'],
    'semimembranosus': ['Semimembranosus muscle'],
    'gastrocnemius': ['Lateral head of gastrocnemius', 'Medial head of gastrocnemius'],
    'soleus': ['Soleus muscle'],
    'tibialis': ['Tibialis anterior muscle'],
}
# overige spieren en banden die je ziet, zonder eigen groep (neutraal)
OTHER = ['Sartorius muscle', 'Tensor fasciae latae', 'Iliotibial tract', 'Fibularis longus muscle', 'Fibularis brevis muscle', 'Fibularis tertius muscle',
         'Extensor digitorum longus', 'Tendon of extensor digitorum longus', 'Extensor hallucis longus', 'Flexor digitorum longus', 'Flexor hallucis longus',
         'Tibialis posterior muscle', 'Calcaneal tendon', 'Plantaris muscle', 'Popliteus muscle', 'Linea alba', 'Supraspinatus muscle', 'Levator scapulae',
         'Coracobrachialis muscle', 'Subscapularis muscle', 'Pectoralis minor muscle', 'Subclavius muscle', 'Serratus posterior inferior muscle',
         'Serratus posterior superior muscle', 'Internal abdominal oblique muscle', 'Transversus abdominis muscle', 'External intercostal muscles',
         'Internal intercostal muscles', 'Quadratus lumborum muscle', 'Iliacus muscle', 'Psoas major', 'Piriformis muscle', 'Superior gemellus muscle',
         'Inferior gemellus muscle', 'Obturator internus', 'Obturator externus', 'Quadratus femoris muscle', 'Supinator', 'Pronator quadratus',
         'Multifidus lumborum muscle', 'Multifidus thoracis muscle', 'Semispinalis thoracis muscle', 'Rotatores', 'Diaphragm',
          'Inguinal ligament',
         'Lateral patellar retinaculum', 'Medial patellar retinaculum', 'Posterior layer of thoracolumbar fascia']
BONES = re.compile(r'^(Scapula|Clavicle|Humerus|Radius|Ulna|Femur|Patella|Tibia|Fibula|Hip bone|Sacrum|Coccyx|Manubrium of sternum|Body of sternum|Xiphoid process|'
                   r'(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth) rib|Costal cartilage of .* rib|Vertebra [TL]\d+)(\.[lr])?$')
HEAD = ['Frontal region', 'Parietal region', 'Occipital region', 'Temporal region', 'Orbital region', 'Infra-orbital region', 'Nasal region', 'Oral region',
        'Buccal region', 'Zygomatic region', 'Mental region', 'Parotideomasseteric region', 'Mastoid region', 'Auricular region', 'Helix', 'Antihelix',
        'Scapha', 'Tragus', 'Antitragus', 'Lobule of auricle', 'Concha of auricle', 'Cavity of concha', 'Cymba conchae', 'Triangular fossa',
        'Crura of antihelix', 'Fossa antihelica', 'Eminentia conchae', 'Eminentia fossae triangularis', 'Eminentia scaphae', 'Apex of auricle',
        'Anterior notch of auricle', 'Intertragic incisure', 'Auricular tubercle', 'Posterior auricular groove', 'Eyebrow', 'Angle of mouth',
        'Labial commissure', 'Philtrum', 'Tubercle of upper lip', 'Mentolabial sulcus', 'Nasolabial sulcus', 'Submandibular triangle', 'Submental triangle',
        # hals
        'Lateral region of neck', 'Posterior region of neck', 'Carotid triangle', 'Muscular triangle', 'Sternocleidomastoid region',
        'Lesser supraclavicular fossa']
HAND_FOOT = re.compile(r'(hand|Palm|foot|Sole|Heel region|Hallucial eminence|Metatarsal region)')

M = np.array([[10, 0, 0], [0, 0, -10], [0, 10, 0]], float)   # cm, Y op, Z voor  ->  mm, Z op, -Y voor
def tm(v, f):
    return trimesh.Trimesh(v @ M.T, f, process=True)
def simp(t, keep, floor=150):
    n = len(t.faces); k = max(keep, min(1.0, floor / max(n, 1)))
    if k >= 0.999: return t
    v, f = fast_simplification.simplify(t.vertices.astype(np.float32), t.faces.astype(np.int64), target_reduction=1 - k)
    return trimesh.Trimesh(v, f, process=True)

def collect(src, names, keep):
    parts = [simp(tm(v, f), keep) for n, (v, f) in src.items() if base(n) in names]
    return trimesh.util.concatenate(parts) if parts else None

out = {}
for g, names in GROUPS.items():
    t = collect(MUS, set(names), 0.35)
    if t is None: print('ontbreekt', g); continue
    out[g] = t
out['other'] = collect(MUS, set(OTHER), 0.3)
out['bone'] = trimesh.util.concatenate([simp(tm(v, f), 0.35) for n, (v, f) in SKL.items() if BONES.match(n)])
def remesh(meshes, pitch, open_end, cut):
    """Losse huidregio's samensmelten tot één gladde huid zonder naden.
    open_end: 'top' of 'bottom' (waar de huid overgaat in spieren); cut: hoogte waar die rand komt."""
    m = trimesh.util.concatenate(meshes)
    pts, _ = trimesh.sample.sample_surface(m, int(m.area / (pitch * pitch / 10)))
    lo = m.bounds[0] - 4 * pitch
    idx = np.floor((pts - lo) / pitch).astype(int)
    vox = np.zeros(idx.max(0) + 5, bool); vox[tuple(idx.T)] = True
    st = ndimage.generate_binary_structure(3, 1)
    vox = ndimage.binary_closing(vox, st, iterations=2)
    zs = np.where(vox.any((0, 1)))[0]
    end = zs[-1] if open_end == 'top' else zs[0]
    for k in ([end, end - 1, end - 2] if open_end == 'top' else [end, end + 1, end + 2]):
        vox[:, :, k] = ndimage.binary_fill_holes(vox[:, :, k])
    vox = ndimage.binary_fill_holes(vox)
    vox = ndimage.binary_opening(vox, st, iterations=1) | ndimage.binary_erosion(vox, st, iterations=1)
    v, f, _, _ = measure.marching_cubes(ndimage.gaussian_filter(vox.astype(np.float32), 0.8), 0.5)
    t = trimesh.Trimesh(v * pitch + lo, f[:, ::-1], process=True)
    trimesh.smoothing.filter_taubin(t, iterations=6)
    c = t.triangles_center
    keep = c[:, 2] < cut if open_end == 'top' else c[:, 2] > cut
    t.update_faces(keep); t.remove_unreferenced_vertices()
    return t

def regions(pred):
    return [tm(v, f) for n, (v, f) in REG.items() if not n.endswith('.j') and pred(n)]
WRIST = re.compile(r'region of wrist')
head = regions(lambda n: base(n) in HEAD)
eyes = [tm(v, f) for n, (v, f) in NRV.items() if base(n) in ('Sclera', 'Cornea')]
def stitch(meshes, tol=2.5):
    """Huidregio's aan elkaar naaien: randpunten die bijna samenvallen op dezelfde plek zetten,
    zodat de normalen over de naad doorlopen en je geen lijnen meer ziet."""
    from scipy.spatial import cKDTree
    m = trimesh.util.concatenate(meshes)
    e = m.edges_sorted; u, cnt = np.unique(e, axis=0, return_counts=True)
    bnd = np.unique(u[cnt == 1].ravel())
    V = m.vertices.copy(); P = V[bnd]
    tree = cKDTree(P)
    for i, j in tree.query_pairs(tol):
        mid = (P[i] + P[j]) / 2; V[bnd[i]] = mid; V[bnd[j]] = mid
    m.vertices = V; m.merge_vertices(); m.update_faces(m.nondegenerate_faces()); m.remove_unreferenced_vertices()
    return m
# Huid uit BodyParts3D (één doorlopend oppervlak, zonder naden tussen regio's), op het Z-Anatomy-lichaam gezet.
# Z-Anatomy is afgeleid van BodyParts3D: za = 1.033 * bp + (0.86, 100.7, 13.9) (in mm, bepaald op spieren).
BP_SKIN = os.environ.get('BP3D_SKIN', os.path.join(SRC, 'FMA7163.stl'))
bps = trimesh.load(BP_SKIN, force='mesh'); bps.merge_vertices()
bps.apply_scale(1.033); bps.apply_translation([0.86, 100.7, 13.9])
def crop(box, pad, keep_faces):
    c = bps.triangles_center
    sel = np.all((c > box[0] - pad) & (c < box[1] + pad), axis=1)
    t = bps.copy(); t.update_faces(sel); t.remove_unreferenced_vertices()
    t = max(t.split(only_watertight=False), key=lambda q: np.prod(q.extents) + q.area) if len(t.faces) else t  # buitenste huid, niet de binnenkant
    return simp(t, min(1, keep_faces / max(len(t.faces), 1)))
def bbox(ms): return trimesh.util.concatenate(ms).bounds
def taper(t, band=10.0, amount=0.2):
    # bovenrand (pols/enkel) iets naar binnen laten lopen, zodat de huid in de pezen verdwijnt i.p.v. als manchet te eindigen
    V = t.vertices.copy(); top = V[:, 2].max()
    w = np.clip((V[:, 2] - (top - band)) / band, 0, 1)
    ring = V[V[:, 2] > top - 3]; c = ring[:, :2].mean(0)
    V[:, :2] = c + (V[:, :2] - c) * (1 - amount * w[:, None] ** 1.5)
    t.vertices = V; return t
hb = bbox(head); skin = [crop(hb, np.array([12, 12, 0]), 40000)]
for side in ('.l', '.r'):
    hd = regions(lambda n: n.endswith(side) and (re.search(r'(hand|Palm)', n) or WRIST.search(n)))
    skin.append(taper(crop(bbox(hd), np.array([6, 6, 6]), 14000), 14, 0.22))
    ft = regions(lambda n: n.endswith(side) and re.search(r'(foot|Sole|Heel region|Hallucial eminence|Metatarsal region)', n))
    skin.append(taper(crop(bbox(ft), np.array([8, 8, 30]), 9000), 18, 0.18))
out['skin'] = trimesh.util.concatenate(skin)
print('huid', len(out['skin'].faces))
out['eye'] = trimesh.util.concatenate([simp(tm(v, f), 0.5) for n, (v, f) in NRV.items() if base(n) in ('Sclera', 'Cornea')])
out['iris'] = trimesh.util.concatenate([simp(tm(v, f), 0.5) for n, (v, f) in NRV.items() if base(n) == 'Iris'])

# Hoofd, handen en voeten (huid en ogen) staan standaard uit: ze bedekten de trapezius en de bovenrug.
# Zet WITH_SKIN=1 om ze toch mee te bouwen.
if os.environ.get('WITH_SKIN') != '1':
    for n in ('skin', 'eye', 'iris'): out.pop(n, None)
    # zonder huid ook geen pezen en spiertjes van handen en voeten: alles onder de pols en de enkel weg
    def bounds_of(names):
        return trimesh.util.concatenate([tm(v, f) for n, (v, f) in SKL.items() if base(n) in names]).bounds
    wrist = bounds_of({'Radius', 'Ulna'})[0][2] + 4
    ankle = bounds_of({'Tibia', 'Fibula'})[0][2] + 6
    leg_x = bounds_of({'Femur', 'Tibia'})[1][0] + 25
    for n, t in list(out.items()):
        c = t.triangles_center
        cut = (c[:, 2] < ankle) | ((c[:, 2] < wrist) & (np.abs(c[:, 0]) > leg_x))
        if cut.any():
            t = t.copy(); t.update_faces(~cut); t.remove_unreferenced_vertices(); out[n] = t

def no_needles(t):
    # naaldvormige driehoeken (ontstaan bij vereenvoudigen) weg
    tri = t.triangles; e = np.linalg.norm(tri[:, [1, 2, 0]] - tri, axis=2).max(1)
    bad = (e > 18) & (t.area_faces < 0.04 * e ** 2)
    t = t.copy(); t.update_faces(~bad); t.remove_unreferenced_vertices(); return t
def no_slivers(t):
    # dunne repen en losse snippers (pezen die bij het vereenvoudigen naalden worden) eruit
    keep = [p for p in t.split(only_watertight=False) if not (p.extents.max() > 30 and p.area < 0.012 * p.extents.max() ** 2) and p.area > 40]
    return trimesh.util.concatenate(keep) if keep else t
for n, t in list(out.items()):
    if n not in ('eye', 'iris', 'skin'): t = no_slivers(no_needles(t))
    t.merge_vertices()
    out[n] = t
sc = trimesh.Scene()
for n, t in out.items(): sc.add_geometry(t, node_name=n, geom_name=n)
b = sc.bounds; sc.apply_translation(-(b[0] + b[1]) / 2)
sc.export('/tmp/muscles_raw.glb')
print({n: len(t.faces) for n, t in out.items()}, 'totaal', sum(len(t.faces) for t in out.values()), 'bounds', sc.bounds.round(0).tolist())
