# The Snow Crag (order 8.6), built by script:
#   /opt/homebrew/bin/blender -b --python tools/rocks/blender/crag.py -- <out dir> [--blend <file.blend>]
# A tower of jointed granite for the climb at the back of Lotus Ledge (src/game/data/climbs.ts SNOW_CRAG): its solid
# in the game is a plumb round 3.2 m in radius, from 4 m under the ledge it stands on to its crown 24.1 m over it,
# and the climb's eleven ledges wind round that round. So the rock is built inside the round and its fabric leans:
#   - the rock's own frame (its joints and its sheeting) is tipped 0.1 rad toward the bluff behind (north, -z). Two
#     sets of upright joints part it into square pillars 2 to 3 m through, which lean as the frame does; sheeting
#     joints across them, a storey every 5 or 6 m, dip into the bluff. The plumb round cuts through the leaning
#     pillars, so pillars leave it on the north side as they rise and new ones enter on the south;
#   - each block of a pillar stands back from the round by its own measure (5 to 55 cm, now and then an alcove), and
#     its face is flat: planes and arrises, never a turned column. The joints are open cracks 16 to 34 cm wide, one
#     of them a split half a metre wide that runs the whole height;
#   - under each ledge of the climb a row of blocks stands out to the round, their tops level at the ledge's height
#     and their lips on it; the blocks over a ledge stand back a third of a metre, so the ledge has a top;
#   - the crown is cut level at 24.1 m and wears a mantle of snow: a drifted sheet a few centimetres deep that rolls
#     over the rim as a small cornice, scooped out round the snow lotus (src/play/snow.ts LOTUS_AT).
# Written as two files of the rocks' own format (rocks.py: positions, normals, colour, indices; colour r the sky's
# view, g the block's tone, b how far the place stands out), read by src/world/rocks.ts loadRockFile:
#   crag.bin       'snow-crag' at 'mid': the blocks themselves, flat-faced (the phone's, and the desktop's far one);
#   crag-near.bin  'snow-crag' at 'near': the blocks joined by a voxel remesh (7 cm), worn and weathered.
# Colour a is the snow: 255 bare rock, 0 snow (the rocks' paint lays snow by it; every other piece is 255).
# The mesh's frame is the game's: x east, y up, z south, its origin the tower's middle at the ledge's height.
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rocks  # noqa: E402  (level, write_file, hash1, say)

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = ARGS[0] if ARGS else '/tmp/crag'
BLEND = ARGS[ARGS.index('--blend') + 1] if '--blend' in ARGS else ''

# the climb's numbers (src/game/data/climbs.ts SNOW_CRAG) and the lotus's place on the crown (src/play/snow.ts)
R, TOP, FIRST, RISE, LEDGES, FOOT = 3.2, 24.1, 3.1, 2.1, 11, 4.6
LOTUS = (-0.9, -1.1)
# the fabric: its lean toward the bluff, and the joints' bearing in plan
PHI, PSI = 0.10, math.radians(24)
SEED = 131
NEAR_TRIS = 16000


def say(*a):
    print('[crag]', *a, flush=True)


def smooth(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


def ledge(k):
    """A ledge of the climb: its arc (degrees, 0 south, 90 east), its height, whether it is the rim."""
    top = k == LEDGES - 1
    a0 = -60 + 65 * k
    return a0, a0 + (40 if top else 70), FIRST + RISE * k, top


def in_arc(a, a0, a1):
    return ((a - a0) % 360) <= (a1 - a0)


def to_world(X, h, Z):
    """A place in the fabric's frame (X east, h up its lean, Z down its dip) in the mesh's."""
    return Vector((X, h * math.cos(PHI) + Z * math.sin(PHI), -h * math.sin(PHI) + Z * math.cos(PHI)))


def to_fabric(p):
    return p.x, p.y * math.cos(PHI) - p.z * math.sin(PHI), p.y * math.sin(PHI) + p.z * math.cos(PHI)


def plan(s, t):
    return s * math.cos(PSI) - t * math.sin(PSI), s * math.sin(PSI) + t * math.cos(PSI)


def grid(X, Z):
    return X * math.cos(PSI) + Z * math.sin(PSI), -X * math.sin(PSI) + Z * math.cos(PSI)


def clip(poly, cx, cz, r):
    """A convex outline (x, z) cut to the round of radius r about (cx, cz), and the round's arc then struck off
    flat: a chord from where the outline enters the round to where it leaves, or two where that chord is over
    2.8 m. So a block's face is a plane or two that meet at an arris, never a turned surface."""
    n = 48
    out = [(p[0], p[1], frozenset()) for p in poly]
    for i in range(n):
        a0 = i * math.tau / n
        a1 = (i + 1) * math.tau / n
        ax, az = cx + r * math.sin(a0), cz + r * math.cos(a0)
        bx, bz = cx + r * math.sin(a1), cz + r * math.cos(a1)
        # inside: on the middle's side of the edge a -> b
        side = lambda p: (bx - ax) * (p[1] - az) - (bz - az) * (p[0] - ax)
        ref = side((cx, cz))
        nxt = []
        for j, p in enumerate(out):
            q = out[(j + 1) % len(out)]
            sp, sq = side(p) * ref, side(q) * ref
            if sp >= 0:
                nxt.append(p)
            if (sp >= 0) != (sq >= 0):
                f = sp / (sp - sq)
                # (a place on two of the round's sides is one of its own corners: on the arc)
                nxt.append((p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, (p[2] & q[2]) | {i}))
        out = nxt
        if len(out) < 3:
            return []
    m = len(out)
    arc = [len(p[2]) >= 2 for p in out]
    if all(arc):
        return [(p[0], p[1]) for p in out[::6]]
    keep = [not a for a in arc]
    start = next(i for i in range(m) if not arc[i])
    i = 0
    while i < m:
        k = (start + i) % m
        if not arc[k]:
            i += 1
            continue
        run = []
        while arc[(start + i) % m]:
            run.append((start + i) % m)
            i += 1
        before, after = out[(run[0] - 1) % m], out[(run[-1] + 1) % m]
        if math.hypot(after[0] - before[0], after[1] - before[1]) > 2.8:
            keep[run[len(run) // 2]] = True
    return [(p[0], p[1]) for p, k in zip(out, keep) if k]


def section(cell, surf, rb):
    """A pillar's cell (s0, s1, t0, t1) where a surface cuts it, kept inside the round of radius rb: world points.
    The surface is one of the fabric's sheeting planes ('f', its height) or a level plane of the world ('w', y)."""
    s0, s1, t0, t1 = cell
    corners = [plan(s0, t0), plan(s1, t0), plan(s1, t1), plan(s0, t1)]
    if surf[0] == 'f':
        h = surf[1]
        pts = clip(corners, 0.0, h * math.tan(PHI), rb)
        return [to_world(X, h, Z) for X, Z in pts]
    Y = surf[1]
    pts = clip([(X, Z / math.cos(PHI) - Y * math.tan(PHI)) for X, Z in corners], 0.0, 0.0, rb)
    return [Vector((x, Y, z)) for x, z in pts]


def hull(points):
    """The convex block through some points: its vertices and its faces (each a list of indices, outward)."""
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in points]
    res = bmesh.ops.convex_hull(bm, input=vs)
    junk = [e for e in res['geom_interior'] + res['geom_unused'] if isinstance(e, bmesh.types.BMVert)]
    if junk:
        bmesh.ops.delete(bm, geom=junk, context='VERTS')
    bmesh.ops.dissolve_limit(bm, angle_limit=0.02, verts=bm.verts, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.verts.index_update()
    out = ([v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces])
    bm.free()
    return out


def build_blocks():
    rng = random.Random(SEED)

    def lines(lo, hi, a, b):
        out = []
        p = lo
        while p < hi:
            out.append(dict(pos=p, gap=rng.uniform(0.16, 0.34)))
            p += rng.uniform(a, b)
        return out
    S = lines(-8.2, 10.0, 1.7, 2.6)
    T = lines(-8.0, 10.0, 2.2, 3.2)
    # the split: the joint of the first set nearest the tower's middle, half a metre wide, the whole height
    split = min(S, key=lambda l: abs(l['pos'] - 0.9))
    split['gap'] = 0.5
    blocks = []
    for i in range(len(S) - 1):
        for j in range(len(T) - 1):
            cell = (S[i]['pos'] + S[i]['gap'] / 2, S[i + 1]['pos'] - S[i + 1]['gap'] / 2, T[j]['pos'] + T[j]['gap'] / 2, T[j + 1]['pos'] - T[j + 1]['gap'] / 2)
            if cell[1] - cell[0] < 0.4 or cell[3] - cell[2] < 0.4:
                continue
            # each pillar parts across at its own heights (sheeting joints all at one height made a stack of
            # drums), but for one joint that runs through the whole tower
            cuts = [-FOOT]
            h = -FOOT + rng.uniform(2.5, 7.0)
            while h < 22.0:
                cuts.append(h)
                h += rng.uniform(3.2, 7.5)
            cuts = sorted([c for c in cuts if abs(c - 11.8) > 1.3] + [11.8])
            for n, h0 in enumerate(cuts):
                last = n == len(cuts) - 1
                low = ('f', h0 + 0.08)
                up = ('w', TOP) if last else ('f', cuts[n + 1] - 0.08)
                r0 = rng.random()
                # how far it stands back from the round: an alcove now and then; the crown's blocks and the foot's
                # hardly at all (the crown is stood on, and at the foot the solid is walked into)
                back = rng.uniform(0.05, 0.8) if r0 > 0.15 else rng.uniform(1.0, 1.5)
                if last:
                    back = rng.uniform(0.04, 0.26)
                elif h0 < 0.5:
                    back = min(back, rng.uniform(0.05, 0.3))
                blocks.append(dict(cell=cell, low=low, up=up, back=back, tone=rng.random()))
    # the blocks over a ledge of the climb stand back, so the ledge has a top
    for b in blocks:
        pts = section(b['cell'], b['low'], R - 0.04) + section(b['cell'], b['up'], R - 0.04)
        if len(pts) < 6:
            continue
        y0, y1 = min(p.y for p in pts), max(p.y for p in pts)
        rim = [math.degrees(math.atan2(p.x, p.z)) for p in pts if math.hypot(p.x, p.z) > R - 1.2]
        for k in range(LEDGES - 1):
            a0, a1, y, _ = ledge(k)
            if y1 > y + 0.05 and y0 < y + 0.9 and any(in_arc(a, a0 - 3, a1 + 3) for a in rim):
                b['back'] = max(b['back'], 0.32 + 0.1 * b['tone'])
    solids = []
    for b in blocks:
        rb = R - b['back']
        pts = section(b['cell'], b['low'], rb) + section(b['cell'], b['up'], rb)
        if len(pts) < 6:
            continue
        vs, fs = hull(pts)
        if len(fs) >= 4:
            solids.append(dict(verts=vs, faces=fs, tone=b['tone']))
    # the ledges: two or three blocks under each, out to the round, their tops level and their lips on the round;
    # each a block in its own right, a metre or so through, its underside cut back to the wall
    for k in range(LEDGES):
        a0, a1, y, top = ledge(k)
        n = 2 if top else rng.choice((2, 3, 3))
        marks = [0.0] + sorted(rng.uniform(0.25, 0.75) for _ in range(n - 1)) + [1.0]
        for i in range(n):
            b0 = math.radians(a0 - 1.2 + (a1 - a0 + 2.4) * marks[i] + 0.3)
            b1 = math.radians(a0 - 1.2 + (a1 - a0 + 2.4) * marks[i + 1] - 0.3)
            deep = rng.uniform(1.3, 1.9)
            lip = rng.uniform(0.5, 1.1)
            drop = lip + rng.uniform(0.8, 1.6)
            under = R - rng.uniform(0.6, 0.95)
            pts = []
            steps = max(3, int(math.degrees(b1 - b0) / 5) + 1)
            for q in range(steps + 1):
                a = b0 + (b1 - b0) * q / steps
                pts.append(Vector((math.sin(a) * R, y, math.cos(a) * R)))
                pts.append(Vector((math.sin(a) * (R - 0.03), y - lip, math.cos(a) * (R - 0.03))))
            for a in (b0, b1):
                pts.append(Vector((math.sin(a) * (R - deep), y, math.cos(a) * (R - deep))))
                pts.append(Vector((math.sin(a) * (R - deep), y - drop, math.cos(a) * (R - deep))))
                pts.append(Vector((math.sin(a) * under, y - drop, math.cos(a) * under)))
            vs, fs = hull(pts)
            solids.append(dict(verts=vs, faces=fs, tone=rng.random()))
    return solids


def lip_near(p):
    """How near a place is to a ledge's lip (1 on it, 0 from 0.5 m off): the weather spares the lips."""
    a = math.degrees(math.atan2(p.x, p.z))
    best = 9.0
    for k in range(LEDGES):
        a0, a1, y, _ = ledge(k)
        if in_arc(a, a0 - 2, a1 + 2):
            best = min(best, math.hypot(math.hypot(p.x, p.z) - R, p.y - y))
    return 1.0 - smooth(0.15, 0.5, best)


def snow_at(p, n, sky):
    """How much snow lies at a place (0 to 1): on what faces the sky from a third of the way up, more to the top and
    on the shaded side; frost in the cracks of the upper half; and the crown is all snow."""
    wob = noise.noise(Vector((p.x * 0.5, p.y * 0.35, p.z * 0.5)))
    s = smooth(0.35, 0.8, n.y) * smooth(7.0, 17.0, p.y + wob * 3.0) * (0.75 + 0.25 * max(0.0, -p.z / R))
    frost = (1.0 - smooth(0.12, 0.4, sky)) * smooth(10.0, 20.0, p.y + wob * 2.0) * 0.55
    if p.y > TOP - 0.12 and n.y > 0.5:
        s = 1.0
    return min(1.0, max(s, frost))


def join(solids):
    """The blocks as one object."""
    bm = bmesh.new()
    for s in solids:
        vs = [bm.verts.new(p) for p in s['verts']]
        for f in s['faces']:
            try:
                bm.faces.new([vs[i] for i in f])
            except ValueError:
                pass
    me = bpy.data.meshes.new('snow-crag')
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new('snow-crag', me)
    bpy.context.collection.objects.link(ob)
    return ob


def apply(ob, kind, **kw):
    md = ob.modifiers.new(kind.lower(), kind)
    for k, v in kw.items():
        setattr(md, k, v)
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.ops.object.modifier_apply(modifier=md.name)


def near_build(solids):
    """The full build: the blocks joined into one solid by a voxel remesh, their arrises worn, their faces weathered;
    then brought down to NEAR_TRIS, with the sky's view measured against the full solid."""
    ob = join(solids)
    apply(ob, 'REMESH', mode='VOXEL', voxel_size=0.07, adaptivity=0.0)
    apply(ob, 'SMOOTH', factor=0.5, iterations=1)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.normal_update()
    for v in bm.verts:
        p = v.co
        w = noise.fractal(p * 1.7 + Vector((SEED, 0, 0)), 0.55, 2.1, 4)
        w1 = noise.noise(p * 0.45 + Vector((0, 0, SEED)))
        w2 = noise.noise(p * 6.0 + Vector((0, SEED, 0)))
        k = 1.0 - 0.8 * lip_near(p)
        q = p + v.normal * (w * 0.04 + w1 * 0.05 + w2 * 0.012) * k
        # (never out past the round, never over the crown)
        r = math.hypot(q.x, q.z)
        if r > R + 0.03:
            q.x *= (R + 0.03) / r
            q.z *= (R + 0.03) / r
        q.y = min(q.y, TOP)
        v.co = q
    # the foot is in the ground
    gone = [f for f in bm.faces if f.calc_center_median().y < -FOOT + 0.3]
    bmesh.ops.delete(bm, geom=gone, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.normal_update()
    bm.to_mesh(ob.data)
    tree = BVHTree.FromBMesh(bm)
    bm.free()
    say('full build', len(ob.data.polygons), 'faces')
    dec = ob.copy()
    dec.data = ob.data.copy()
    bpy.context.collection.objects.link(dec)
    have = sum(len(p.vertices) - 2 for p in dec.data.polygons)
    apply(dec, 'DECIMATE', ratio=min(1.0, NEAR_TRIS / have))
    # the sky's view of each place of the lighter build, by rays against the full one
    dirs = []
    for i in range(24):
        z = (i + 0.5) / 24
        r = math.sqrt(1 - z * z)
        a = i * 2.39996
        dirs.append(Vector((r * math.cos(a), z, r * math.sin(a))))
    bm = bmesh.new()
    bm.from_mesh(dec.data)
    bm.normal_update()
    colours = {}
    for v in bm.verts:
        n = v.normal
        t = n.orthogonal().normalized()
        bt = n.cross(t)
        o = v.co + n * 0.06
        free = 0
        for d in dirs:
            w = t * d.x + n * d.y + bt * d.z
            if tree.ray_cast(o, w, 2.5)[0] is None and o.y + w.y * 1.25 > -0.2:
                free += 1
        nb = [e.other_vert(v).co for e in v.link_edges]
        mean = sum(nb, Vector()) / max(1, len(nb))
        conv = (v.co - mean).dot(n)
        colours[v.index] = (free / len(dirs), tone_at(v.co - n * 0.25), max(0.0, min(1.0, conv * 14.0)))
    bm.free()
    m = rocks.level(dec, colours, 10 ** 9)
    return m, dec, colours


TONES = {}


def tone_at(p):
    """A block's own tone: by the pillar and the storey the place lies in (a fixed scatter in the fabric's frame)."""
    X, h, Z = to_fabric(p)
    s, t = grid(X, Z)
    key = (int(math.floor(s / 2.1)), int(math.floor(t / 2.7)), int(math.floor((h + FOOT) / 5.4)))
    if key not in TONES:
        TONES[key] = rocks.hash1(key[0] * 31 + key[1] * 17 + key[2] * 7 + 500, SEED)
    return TONES[key]


def with_snow(m):
    """Colour a from the snow at each place of a build."""
    col = []
    for p, n, c in zip(m['pos'], m['nor'], m['col']):
        s = snow_at(Vector(p), Vector(n), c[0] / 255)
        col.append((c[0], c[1], c[2], int(round(255 * (1 - s)))))
    m['col'] = col
    return m


def mid_build(solids, dec, colours):
    """The blocks themselves, each face flat: jointed stone at any distance (a build decimated this far is pillows)."""
    kd = KDTree(len(dec.data.vertices))
    for v in dec.data.vertices:
        kd.insert(v.co, v.index)
    kd.balance()
    pos, nor, col, idx = [], [], [], []
    for s in solids:
        mid = sum(s['verts'], Vector()) / len(s['verts'])
        for f in s['faces']:
            ps = [s['verts'][i] for i in f]
            n = Vector()
            for i in range(1, len(ps) - 1):
                n += (ps[i] - ps[0]).cross(ps[i + 1] - ps[0])
            if n.length < 1e-9:
                continue
            n.normalize()
            c = sum(ps, Vector()) / len(ps)
            if n.dot(c - mid) < 0:
                ps = ps[::-1]
                n = -n
            # (a face wholly under the ground, or the tower's own bed: not drawn)
            if max(p.y for p in ps) < -0.6 or (n.y < -0.9 and c.y < 0):
                continue
            base = len(pos)
            for q in ps:
                pos.append(tuple(q))
                nor.append(tuple(n))
                _, i, d = kd.find(q + (c - q) * 0.25 + n * 0.03)
                sky, tone, edge = colours[i]
                # (a face deep in a joint is far from the full build's skin: it is in the dark)
                if d > 0.6:
                    sky = min(sky, 0.15)
                col.append((int(sky * 255), int(s['tone'] * 255), int(edge * 255), 255))
            for i in range(1, len(ps) - 1):
                idx.extend((base, base + i, base + i + 1))
    return dict(pos=pos, nor=nor, col=col, idx=idx)


def snow_cap(rings, segs):
    """The crown's mantle: a drifted sheet that rolls over the rim, scooped out round the lotus."""
    pos, nor, col, idx = [], [], [], []
    rim = ledge(LEDGES - 1)

    def edge(a):
        d = math.degrees(a) % 360
        e = 3.0 + 0.1 * math.sin(3 * a + 1.0) + 0.05 * math.sin(7 * a + 0.3)
        # (drawn in from the rim's own ledge, where a hand comes over)
        if in_arc(d, rim[0] - 8, rim[1] + 8):
            e -= 0.3 * smooth(0.0, 8.0, min((d - (rim[0] - 8)) % 360, ((rim[1] + 8) - d) % 360))
        return e

    def height(x, z):
        d = noise.fractal(Vector((x * 0.7, 3.1, z * 0.7)), 0.6, 2.0, 3)
        ridge = 0.5 + 0.5 * math.sin(x * 2.3 + z * 0.9 + d * 2.0)
        h = 0.035 + 0.035 * d + 0.03 * ridge
        scoop = smooth(0.22, 0.7, math.hypot(x - LOTUS[0], z - LOTUS[1]))
        return max(0.004, h) * scoop + 0.004

    grid_ = []
    for j in range(segs):
        a = j * math.tau / segs
        e = edge(a)
        row = []
        for i in range(1, rings + 1):
            f = i / rings
            r = e * (1.0 - (1.0 - f) ** 1.6)
            x, z = math.sin(a) * r, math.cos(a) * r
            y = TOP + height(x, z)
            # the roll over the rim: the last tenth of the way out comes down round
            t = smooth(0.86, 1.0, f)
            y -= t * t * 0.07
            row.append(Vector((x, y, z)))
        # the cornice's face and its underside, back to the rock
        row.append(Vector((math.sin(a) * (e + 0.03), TOP - 0.16, math.cos(a) * (e + 0.03))))
        row.append(Vector((math.sin(a) * (e - 0.02), TOP - 0.3, math.cos(a) * (e - 0.02))))
        row.append(Vector((math.sin(a) * (e - 0.35), TOP - 0.22, math.cos(a) * (e - 0.35))))
        grid_.append(row)
    bm = bmesh.new()
    vs = [[bm.verts.new(p) for p in row] for row in grid_]
    mid = bm.verts.new(Vector((0, TOP + height(0, 0), 0)))
    n = len(grid_[0])
    for j in range(segs):
        k = (j + 1) % segs
        bm.faces.new([mid, vs[j][0], vs[k][0]])
        for i in range(n - 1):
            bm.faces.new([vs[j][i], vs[j][i + 1], vs[k][i + 1], vs[k][i]])
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.normal_update()
    # (outward: the sheet's own top faces the sky)
    top = next(f for f in bm.faces if mid in f.verts)
    if top.normal.y < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.normal_update()
    bm.verts.index_update()
    for v in bm.verts:
        pos.append(tuple(v.co))
        nor.append(tuple(v.normal))
        # (the hollows a little shaded: the sky's view from the sheet's own lie)
        col.append((int(255 * (0.72 + 0.28 * smooth(0.5, 1.0, v.normal.y))), 128, 0, 0))
    for f in bm.faces:
        idx.extend(v.index for v in f.verts)
    bm.free()
    return dict(pos=pos, nor=nor, col=col, idx=idx)


def add(a, b):
    base = len(a['pos'])
    a['pos'] += b['pos']
    a['nor'] += b['nor']
    a['col'] += b['col']
    a['idx'] += [i + base for i in b['idx']]
    return a


if __name__ == '__main__':
    rocks.fresh()
    solids = build_blocks()
    say(len(solids), 'blocks')
    near, dec, colours = near_build(solids)
    near = add(with_snow(near), snow_cap(10, 48))
    mid = add(with_snow(mid_build(solids, dec, colours)), snow_cap(5, 24))
    for name, m in (('near', near), ('mid', mid)):
        say(name, len(m['idx']) // 3, 'tris', len(m['pos']), 'verts')
    rocks.write_file(os.path.join(OUT, 'crag.bin'), [('snow-crag', 'mid', mid)])
    rocks.write_file(os.path.join(OUT, 'crag-near.bin'), [('snow-crag', 'near', near)])
    if BLEND:
        bpy.ops.wm.save_as_mainfile(filepath=BLEND)
