# The horse's body, made by a Blender script (order 2.7, the Blender route).
#
#   blender --background --factory-startup --python tools/horse/blender/horse.py -- <raw.glb> [--tris 10500]
#   node tools/horse/pack.mjs <raw.glb> <out.glb>      (the game's own layout)
#
# How: the body is laid up as masses, the way a sculptor blocks one in: runs
# of solids along the trunk, the neck, the head and each leg, a solid's half
# height and half width given where it sits. Blender joins them into one
# skin (voxel remesh), smooths it, and thins it to the triangle count
# (decimate). The armature is the shared skeleton (tools/horse/skeleton.json)
# and the skin takes its weights from Blender's bone heat. Hooves, eyes,
# ears, mane and tail are shells of their own with weights given by rule,
# so their edges stay crisp. Vertex colour is the mask of tools/horse/glb.mjs.
#
# The script works in the game's axes (x his left, y up, z his nose) and
# turns a point to Blender's (x, -z, y) as it is placed.
import bpy, bmesh, sys, json, math, os, random
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = args[0] if args else '/tmp/horse-raw.glb'
TRIS = int(args[args.index('--tris') + 1]) if '--tris' in args else 10500
HERE = os.path.dirname(os.path.abspath(__file__))
SK = json.load(open(os.path.join(HERE, '..', 'skeleton.json')))
BONES = SK['bones']
HEAD = {b['name']: b['head'] for b in BONES}
MARKS = SK['marks']
random.seed(7)


def G(x, y, z):
    return Vector((x, -z, y))


def game(v):
    return (v.x, v.z, -v.y)


def sstep(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- masses
# a run of solids: points (x, y, z, r, rx): r the half height in his side view, rx the half width
def run(bm, pts, mirror=False):
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        d = math.dist(a[:3], b[:3])
        n = max(1, int(math.ceil(d / (0.2 * min(a[3], b[3], a[4], b[4])))))
        for s in range(n + (1 if i == len(pts) - 2 else 0)):
            t = s / n
            p = [a[k] + (b[k] - a[k]) * t for k in range(5)]
            for side in ((1, -1) if mirror else (1,)):
                m = Matrix.Translation(G(side * p[0], p[1], p[2])) @ Matrix.Diagonal((p[4], p[3], p[3], 1.0))
                bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0, matrix=m)


TRUNK = [
    (0, 1.14, -0.82, 0.12, 0.10), (0, 1.135, -0.70, 0.25, 0.20), (0, 1.145, -0.56, 0.285, 0.245),
    (0, 1.16, -0.44, 0.285, 0.255), (0, 1.165, -0.30, 0.265, 0.255), (0, 1.13, -0.18, 0.28, 0.27),
    (0, 1.095, -0.05, 0.29, 0.29), (0, 1.08, 0.08, 0.293, 0.298), (0, 1.08, 0.20, 0.29, 0.29),
    (0, 1.095, 0.32, 0.295, 0.275), (0, 1.12, 0.43, 0.305, 0.255), (0, 1.145, 0.52, 0.30, 0.23),
    (0, 1.20, 0.60, 0.27, 0.195),
]
BREAST = [(0, 1.10, 0.64, 0.19, 0.2), (0, 1.02, 0.6, 0.16, 0.19)]
WITHERS = [(0, 1.395, 0.45, 0.07, 0.055), (0, 1.36, 0.30, 0.055, 0.06), (0, 1.335, 0.16, 0.045, 0.06)]
NECK = [
    (0, 1.25, 0.66, 0.25, 0.17), (0, 1.38, 0.775, 0.205, 0.132), (0, 1.50, 0.87, 0.17, 0.108),
    (0, 1.615, 0.945, 0.145, 0.094), (0, 1.715, 1.0, 0.128, 0.09), (0, 1.765, 1.03, 0.105, 0.086),
]
SKULL = [
    (0, 1.74, 1.07, 0.115, 0.098), (0, 1.66, 1.145, 0.102, 0.09), (0, 1.585, 1.215, 0.083, 0.074),
    (0, 1.52, 1.28, 0.067, 0.062), (0, 1.465, 1.33, 0.06, 0.058), (0, 1.428, 1.362, 0.046, 0.05),
]
CHEEK = [(0, 1.645, 1.075, 0.108, 0.09), (0, 1.60, 1.13, 0.088, 0.078), (0, 1.545, 1.195, 0.062, 0.062)]
FORE = [
    (0.15, 1.25, 0.50, 0.10, 0.06), (0.175, 1.10, 0.62, 0.14, 0.085), (0.18, 0.98, 0.68, 0.125, 0.09),
    (0.178, 0.90, 0.58, 0.115, 0.085), (0.175, 0.83, 0.525, 0.09, 0.07), (0.173, 0.75, 0.525, 0.078, 0.062),
    (0.17, 0.62, 0.53, 0.062, 0.05), (0.167, 0.52, 0.532, 0.053, 0.047), (0.165, 0.47, 0.537, 0.058, 0.05),
    (0.165, 0.42, 0.53, 0.043, 0.037), (0.165, 0.30, 0.528, 0.038, 0.034), (0.165, 0.205, 0.528, 0.05, 0.043),
    (0.165, 0.15, 0.565, 0.041, 0.038), (0.165, 0.095, 0.61, 0.045, 0.042),
]
HIND = [
    (0.13, 1.20, -0.50, 0.215, 0.125), (0.17, 1.08, -0.585, 0.235, 0.115), (0.185, 0.95, -0.555, 0.185, 0.098),
    (0.188, 0.84, -0.50, 0.12, 0.08), (0.185, 0.75, -0.58, 0.09, 0.065), (0.18, 0.65, -0.67, 0.07, 0.052),
    (0.176, 0.565, -0.745, 0.062, 0.047), (0.175, 0.50, -0.75, 0.046, 0.039), (0.175, 0.35, -0.748, 0.04, 0.035),
    (0.175, 0.215, -0.75, 0.05, 0.043), (0.175, 0.155, -0.715, 0.041, 0.038), (0.175, 0.095, -0.672, 0.045, 0.042),
]
HOCK = [(0.176, 0.60, -0.785, 0.036, 0.034), (0.176, 0.565, -0.76, 0.05, 0.04)]
TAIL = [
    (0, 1.33, -0.80, 0.05, 0.05), (0, 1.28, -0.88, 0.07, 0.075), (0, 1.18, -0.95, 0.085, 0.09),
    (0, 1.0, -0.99, 0.09, 0.095), (0, 0.8, -1.0, 0.08, 0.085), (0, 0.6, -0.995, 0.06, 0.065),
    (0, 0.42, -0.985, 0.036, 0.04), (0, 0.32, -0.975, 0.018, 0.02),
]
FORELOCK = [(0, 1.875, 1.045, 0.028, 0.05), (0, 1.80, 1.10, 0.024, 0.04), (0, 1.735, 1.14, 0.014, 0.022)]


def new_object(name, bm):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def only(ob):
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob


def skin_of(ob, voxel, smooth, tris):
    """join the solids into one skin, smooth it, thin it to a triangle count"""
    only(ob)
    ob.data.remesh_voxel_size = voxel
    ob.data.remesh_voxel_adaptivity = 0.0
    bpy.ops.object.voxel_remesh()
    if smooth:
        m = ob.modifiers.new('smooth', 'SMOOTH')
        m.factor = 0.5
        m.iterations = smooth
        bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.quads_convert_to_tris()
    bpy.ops.object.mode_set(mode='OBJECT')
    have = len(ob.data.polygons)
    if have > tris:
        m = ob.modifiers.new('thin', 'DECIMATE')
        m.ratio = tris / have
        bpy.ops.object.modifier_apply(modifier=m.name)
    return ob


def crisp(ob, degrees):
    """smooth, but an edge sharper than this stays an edge"""
    for p in ob.data.polygons:
        p.use_smooth = True
    try:
        ob.data.set_sharp_from_angle(angle=math.radians(degrees))
    except Exception as e:  # an older Blender: all smooth
        print('no sharp edges:', e)


def paint(ob, fn):
    """the colour mask a vertex: fn(x, y, z) in the game's axes -> (r, g, b, a)"""
    me = ob.data
    att = me.color_attributes.get('Color') or me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(me.vertices):
        att.data[i].color = fn(*game(v.co))
    me.color_attributes.active_color = att
    me.color_attributes.render_color_index = list(me.color_attributes).index(att)


def weigh(ob, fn):
    """weights by rule: fn(x, y, z) -> [(bone, weight), ...]"""
    groups = {}
    for v in ob.data.vertices:
        for name, w in fn(*game(v.co)):
            if w <= 0:
                continue
            g = groups.get(name) or ob.vertex_groups.get(name) or ob.vertex_groups.new(name=name)
            groups[name] = g
            g.add([v.index], w, 'REPLACE')


COAT = (1, 0, 0, 1)
POINTS = (0, 1, 0, 1)
HAIR = (0, 1, 0, 0.8)
HORN = (0.075, 0.062, 0.055, 0.6)
HORN_PALE = (0.16, 0.135, 0.11, 0.6)
EYE = (0.012, 0.008, 0.006, 0.4)


def mix(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3)) + (a[3],)


def chain_weights(names, y_or_t):
    """blend down a chain of bones by where a point lies between their heads (by height)"""
    hs = [HEAD[n][1] for n in names]
    for i in range(len(names) - 1):
        if y_or_t >= hs[i + 1]:
            t = min(1.0, max(0.0, (hs[i] - y_or_t) / max(1e-6, hs[i] - hs[i + 1])))
            return [(names[i], 1 - t), (names[i + 1], t)]
    return [(names[-1], 1.0)]


# ---------------------------------------------------------------- the scene
bpy.ops.wm.read_factory_settings(use_empty=True)

# ---- the skin
bm = bmesh.new()
for pts in (TRUNK, BREAST, WITHERS, NECK, SKULL, CHEEK):
    run(bm, pts)
for pts in (FORE, HIND, HOCK):
    run(bm, pts, mirror=True)
coat = skin_of(new_object('horse', bm), 0.01, 10, TRIS)


def coat_mask(x, y, z):
    # a bay: black from above the knee and the hock down, and a dark muzzle
    hind = z < 0.1
    leg = sstep(0.72, 0.5, y) if hind else sstep(0.62, 0.42, y)
    muzzle = sstep(1.25, 1.34, z) * sstep(1.62, 1.54, y)
    return mix(COAT, POINTS, max(leg, muzzle * 0.85))


paint(coat, coat_mask)
for p in coat.data.polygons:
    p.use_smooth = True

# ---- the armature: the shared skeleton, a bone from its joint to the next
arm = bpy.data.armatures.new('skeleton')
rig = bpy.data.objects.new('skeleton', arm)
bpy.context.scene.collection.objects.link(rig)
only(rig)
bpy.ops.object.mode_set(mode='EDIT')
NEXT = {'spine3': 'spine4', 'root': 'spine3'}
for b in BONES:
    eb = arm.edit_bones.new(b['name'])
    eb.head = G(*b['head'])
    kids = [c for c in BONES if c.get('parent') == b['name']]
    if 'tail' in b:
        tail = b['tail']
    elif b['name'] in NEXT:
        tail = HEAD[NEXT[b['name']]]
    else:
        tail = kids[0]['head']
    eb.tail = G(*tail)
    if b.get('parent'):
        eb.parent = arm.edit_bones[b['parent']]
        eb.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')

# ---- the skin's weights: bone heat, from the bones that lie inside it
SHELL_BONES = ('root', 'ribs', 'ear_L', 'ear_R', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6',
               'hoof_f_L', 'hoof_f_R', 'hoof_h_L', 'hoof_h_R')
for b in arm.bones:
    b.use_deform = b.name not in SHELL_BONES
bpy.ops.object.select_all(action='DESELECT')
coat.select_set(True)
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
for b in arm.bones:
    b.use_deform = True
bare = sum(1 for v in coat.data.vertices if not v.groups)
print('bone heat: %d groups, %d of %d vertices without a weight' % (len(coat.vertex_groups), bare, len(coat.data.vertices)))
if bare:
    # a vertex the heat did not reach takes the bone whose line it is nearest
    segs = []
    for b in arm.bones:
        if b.name not in SHELL_BONES:
            segs.append((b.name, b.head_local.copy(), b.tail_local.copy()))
    for v in coat.data.vertices:
        if v.groups:
            continue
        best, bd = None, 1e9
        for name, h, t in segs:
            ab = t - h
            k = min(1.0, max(0.0, (v.co - h).dot(ab) / max(1e-9, ab.length_squared)))
            d = (v.co - (h + ab * k)).length
            if d < bd:
                best, bd = name, d
        coat.vertex_groups[best].add([v.index], 1.0, 'REPLACE')

# the ribs take a share of the barrel's sides and belly, for his breath
ribs = coat.vertex_groups.new(name='ribs')
for v in coat.data.vertices:
    x, y, z = game(v.co)
    w = 0.3 * sstep(1.25, 0.95, y) * sstep(-0.32, -0.12, z) * sstep(0.34, 0.14, z) * sstep(0.3, 0.2, abs(x) - 0.02 + (1.0 - sstep(0.75, 0.8, y)))
    if w > 0.01:
        ribs.add([v.index], w, 'REPLACE')

# ---- shells
shells = []

# hooves: a horn wall from the coronet to the ground, longer at the toe
for name, sole, x in (('f', MARKS['soleFore'], 0.165), ('h', MARKS['soleHind'], 0.175)):
    for side, sfx in ((1, 'L'), (-1, 'R')):
        bm = bmesh.new()
        seg = 12
        rings = []
        for (yf, yb, zt, zh, w) in ((0.094, 0.058, sole['z'] + 0.008, sole['z'] - 0.074, 0.046),
                                    (0.05, 0.03, sole['z'] + 0.04, sole['z'] - 0.068, 0.054),
                                    (0.0, 0.0, sole['toe'], sole['heel'], 0.06)):
            zc = (zt + zh) / 2 - 0.006
            ring = []
            for k in range(seg):
                a = k / seg * math.tau
                c, s = math.cos(a), math.sin(a)
                dz = c * ((zt - zc) if c >= 0 else (zc - zh))
                ring.append(bm.verts.new(G(side * (x + s * w), yb + (yf - yb) * (c + 1) / 2, zc + dz)))
            rings.append(ring)
        for i in range(2):
            for k in range(seg):
                a, b, c, d = rings[i][k], rings[i][(k + 1) % seg], rings[i + 1][(k + 1) % seg], rings[i + 1][k]
                bm.faces.new((a, b, c, d) if side < 0 else (a, d, c, b))
        bm.faces.new(rings[2] if side < 0 else list(reversed(rings[2])))
        bm.faces.new(list(reversed(rings[0])) if side < 0 else rings[0])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        ob = new_object('hoof', bm)
        crisp(ob, 50)
        paint(ob, lambda x, y, z: HORN_PALE if y > 0.07 else HORN)
        bone = 'hoof_%s_%s' % (name, sfx)
        weigh(ob, lambda x, y, z, bone=bone: [(bone, 1.0)])
        shells.append(ob)

# eyes, set in the side of the head
for side in (1, -1):
    bm = bmesh.new()
    m = Matrix.Translation(G(side * 0.083, 1.715, 1.118)) @ Matrix.Rotation(-0.6, 4, 'X') @ Matrix.Diagonal((0.02, 0.03, 0.024, 1.0))
    bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=1.0, matrix=m)
    ob = new_object('eye', bm)
    crisp(ob, 180)
    paint(ob, lambda x, y, z: EYE)
    weigh(ob, lambda x, y, z: [('head', 1.0)])
    shells.append(ob)

# ears: a leaf, hollow to the front
for side, sfx in ((1, 'L'), (-1, 'R')):
    e = HEAD['ear_' + sfx]
    bm = bmesh.new()
    seg = 8
    rings = []
    for (h, rx, rz) in ((0.0, 0.03, 0.03), (0.05, 0.036, 0.026), (0.10, 0.027, 0.018), (0.14, 0.012, 0.009)):
        ring = []
        for k in range(seg):
            a = k / seg * math.tau
            hollow = 0.45 if math.cos(a) > 0.3 else 1.0
            ring.append(bm.verts.new(G(e[0] + side * (h * 0.16 + math.sin(a) * rx), e[1] - 0.02 + h, e[2] - h * 0.1 + math.cos(a) * rz * hollow)))
        rings.append(ring)
    tip = bm.verts.new(G(e[0] + side * 0.027, e[1] + 0.142, e[2] - 0.016))
    for i in range(3):
        for k in range(seg):
            bm.faces.new((rings[i][k], rings[i][(k + 1) % seg], rings[i + 1][(k + 1) % seg], rings[i + 1][k]))
    for k in range(seg):
        bm.faces.new((rings[3][k], rings[3][(k + 1) % seg], tip))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    ob = new_object('ear', bm)
    crisp(ob, 70)
    paint(ob, lambda x, y, z, e=e: mix(COAT, POINTS, 0.7) if z > e[2] + 0.004 else COAT)
    bone = 'ear_' + sfx
    weigh(ob, lambda x, y, z, bone=bone: [(bone, 1.0)])
    shells.append(ob)

# the mane: one curtain of hair over the crest, lying on his right, its hem ragged
crest = []
for i in range(len(NECK) - 1):
    a, b = NECK[i], NECK[i + 1]
    for s in range(5):
        t = s / 5
        p = [a[k] + (b[k] - a[k]) * t for k in range(5)]
        dy, dz = b[1] - a[1], b[2] - a[2]
        l = math.hypot(dy, dz)
        crest.append((p[1], p[2], p[3], p[4], dz / l, -dy / l))  # the place, r, rx, and the way up-and-back off the neck's line
crest.append((1.86, 1.035, 0.1, 0.085, 0.62, -0.78))
bm = bmesh.new()
cols = []
names = ['neck1', 'neck2', 'neck3', 'neck4', 'head']
for i, (y, z, r, rx, ny, nz) in enumerate(crest):
    u = i / (len(crest) - 1)
    fall = (0.2 + 0.16 * math.sin(u * math.pi) ** 0.7) * (0.8 + 0.3 * random.random())
    col = []
    for j in range(6):
        t = j / 5
        if j == 0:
            p = (0.02, y + ny * (r + 0.006), z + nz * (r + 0.006))  # a little over the crest, on his left
        else:
            out = min(fall, 1.5 * r) * t  # how far down from the crest, never past the throat
            a = min(1.0, out / r) * math.pi / 2
            p = (-(rx * math.sin(a) + 0.01 + 0.012 * t), y + ny * (r + 0.006 - out), z + nz * (r + 0.006 - out) - 0.03 * t)
        col.append(bm.verts.new(G(*p)))
    cols.append(col)
for i in range(len(cols) - 1):
    for j in range(5):
        bm.faces.new((cols[i][j], cols[i + 1][j], cols[i + 1][j + 1], cols[i][j + 1]))
mane = new_object('mane', bm)
only(mane)
m = mane.modifiers.new('thick', 'SOLIDIFY')
m.thickness = 0.016
m.offset = 0
bpy.ops.object.modifier_apply(modifier=m.name)
paint(mane, lambda x, y, z: HAIR)
crisp(mane, 80)


def mane_bones(x, y, z):
    if y > 1.8:
        return [('head', 0.5), ('neck4', 0.5)]
    if y < 1.3:
        return [('spine5', 0.5), ('neck1', 0.5)]
    ns = ['neck1', 'neck2', 'neck3', 'neck4']
    best = min(range(4), key=lambda i: (HEAD[ns[i]][1] + 0.12 - y) ** 2 + (HEAD[ns[i]][2] - z) ** 2)
    return [(ns[best], 1.0)]


weigh(mane, mane_bones)
shells.append(mane)

# the tail and the forelock: hair laid up as masses too, coarser
bm = bmesh.new()
run(bm, TAIL)
tail = skin_of(new_object('tail', bm), 0.016, 3, 520)
paint(tail, lambda x, y, z: HAIR)
crisp(tail, 180)
TAILS = ['tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6']
weigh(tail, lambda x, y, z: chain_weights(TAILS, y))
shells.append(tail)
bm = bmesh.new()
run(bm, FORELOCK)
lock = skin_of(new_object('forelock', bm), 0.009, 2, 160)
paint(lock, lambda x, y, z: HAIR)
crisp(lock, 180)
weigh(lock, lambda x, y, z: [('head', 1.0)])
shells.append(lock)

# ---- one mesh, smooth where it is round and sharp where a shell has an edge
bpy.ops.object.select_all(action='DESELECT')
for ob in shells:
    ob.select_set(True)
coat.select_set(True)
bpy.context.view_layer.objects.active = coat
bpy.ops.object.join()
me = coat.data

# at most four bones a vertex, and they sum to one
for v in me.vertices:
    gs = sorted(((g.group, g.weight) for g in v.groups), key=lambda t: -t[1])
    for gi, _ in gs[4:]:
        coat.vertex_groups[gi].remove([v.index])
    total = sum(w for _, w in gs[:4])
    if total <= 0:
        raise RuntimeError('a vertex with no weight at %s' % (game(v.co),))
    for gi, w in gs[:4]:
        coat.vertex_groups[gi].add([v.index], w / total, 'REPLACE')
if not any(m.type == 'ARMATURE' for m in coat.modifiers):
    coat.modifiers.new('skeleton', 'ARMATURE').object = rig
coat.parent = rig

me.calc_loop_triangles()
print('horse: %d triangles, %d vertices, %d bones' % (len(me.loop_triangles), len(me.vertices), len(arm.bones)))

# ---- out
bpy.ops.object.select_all(action='DESELECT')
coat.select_set(True)
rig.select_set(True)
bpy.context.view_layer.objects.active = coat
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
kw = dict(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_skins=True, export_animations=False,
          export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True, export_all_vertex_colors=False,
          export_normals=True, export_apply=False)
try:
    bpy.ops.export_scene.gltf(export_influence_nb=4, **kw)
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
print('wrote', OUT)
