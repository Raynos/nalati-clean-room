# The zone's bushes and the low cover under its trees, built in Blender by script (docs/REMASTER-ZONE.md, thing 2).
#
#   blender -b --python tools/bushes/blender/bushes.py -- <out.bin> [--blend <file.blend>]
#
# Four pieces, each in a near build and a lite one (the phone's, and past 30 m on the desktop):
#   juniper   a low creeping juniper, the Tian Shan's archa: a mound a couple of metres across of arching woody limbs
#             under dense sprays of scale-needles
#   shrub     a broadleaf shrub of the forest's edge and the stream sides (rose, honeysuckle, spiraea): stems from one
#             root that open into a vase, clusters of leaves along them
#   fern      a clump of arching fronds, for the floor of the spruce wood
#   herb      a low rosette of round lobed leaves on stalks (lady's mantle and its kind), for the wood's floor and its
#             edges
# Every leaf is a card whose outline the game's shader cuts from its uv (src/world/bushes.ts): no texture is read.
#
# Per vertex: position (metres, the piece's foot at the origin, y up), normal (the card's own leant out along the
# mass's, so a bush is lit as a soft mass), uv (0..1 over a card), and four bytes: r the sky's view (rays over the
# hemisphere in Blender, the ground a floor), g the material (0 wood, 1 needle spray, 2 leaf cluster, 3 frond,
# 4 round leaf), b a number of the card's own, a how far it sways (0 at the root, 1 at a free tip).
#
# The file: a uint32 header length, the header (JSON: pieces with name, level, verts, tris and byte offsets of pos,
# nor, uv, col, idx), padded to 4, then the arrays.
import bpy
import json
import math
import random
import struct
import sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree

TAU = math.pi * 2
WOOD, NEEDLE, LEAF, FROND, ROUND = range(5)


def say(*a):
    print('[bushes]', *a, flush=True)


class Mesh:
    def __init__(self):
        self.p, self.n, self.uv, self.mat, self.rnd, self.sway, self.t = [], [], [], [], [], [], []

    def vert(self, p, n, uv, mat, rnd, sway):
        self.p.append(Vector(p))
        n = Vector(n)
        self.n.append(n.normalized() if n.length > 1e-6 else Vector((0, 1, 0)))
        self.uv.append(uv)
        self.mat.append(mat)
        self.rnd.append(rnd)
        self.sway.append(max(0.0, min(1.0, sway)))
        return len(self.p) - 1

    def card(self, base, along, side, length, width, n, mat, rnd, sway0, sway1, bend=0.0, segs=1, curl=Vector((0, -1, 0))):
        """A card from `base` along `along` (unit) `length` long, `width` wide across `side` (unit), bowed by `bend`
        toward `curl` over its length in `segs` segments; both faces share it (the shader draws both sides)."""
        ids = []
        for k in range(segs + 1):
            t = k / segs
            c = base + along * (length * t) + curl * (bend * length * t * t)
            for s in (-1, 1):
                ids.append(self.vert(c + side * (width * 0.5 * s), n, ((s + 1) * 0.5, t), mat, rnd, sway0 + (sway1 - sway0) * t))
        for k in range(segs):
            a, b, c, d = ids[k * 2], ids[k * 2 + 1], ids[k * 2 + 2], ids[k * 2 + 3]
            self.t += [(a, b, d), (a, d, c)]

    def limb(self, pts, r0, r1, sides, sway0, sway1, rnd):
        """A woody limb along pts, tapering r0..r1."""
        rings = []
        n = len(pts)
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
            a = d.orthogonal().normalized()
            b = d.cross(a)
            r = r0 + (r1 - r0) * (i / (n - 1))
            ring = []
            for k in range(sides + 1):
                th = TAU * k / sides
                o = a * math.cos(th) + b * math.sin(th)
                ring.append(self.vert(p + o * r, o, (k / sides, i / (n - 1)), WOOD, rnd, sway0 + (sway1 - sway0) * i / (n - 1)))
            rings.append(ring)
        for i in range(n - 1):
            for k in range(sides):
                a, b, c, d = rings[i][k], rings[i][k + 1], rings[i + 1][k], rings[i + 1][k + 1]
                self.t += [(a, c, b), (b, c, d)]


def arc(p0, d0, length, droop, n):
    """Points along a limb that leaves p0 along d0 and bows down by droop over its length."""
    pts = []
    for i in range(n):
        t = i / (n - 1)
        pts.append(p0 + d0 * (length * t) + Vector((0, -droop * length * t * t, 0)))
    return pts


def mass_normal(p, centre, card_n, k):
    """A card's normal leant out along the mass's (from its heart), so the bush is lit as one soft form."""
    out = (p - centre)
    out = out.normalized() if out.length > 1e-6 else Vector((0, 1, 0))
    n = card_n.normalized()
    if n.dot(out) < 0:
        n = -n
    return (n * (1 - k) + out * k).normalized()


def juniper(D, seed=21):
    """A creeping juniper: limbs radiate low from one root and arch out, sprays of needles thick along their outer
    halves and over the top, so the mound is a dome with a ragged rim lying on the ground."""
    rng = random.Random(seed)
    m = Mesh()
    limbs = 9 if D >= 1 else 7
    centre = Vector((0, 0.28, 0))
    sprays = 420 if D >= 1 else 90
    tips = []
    for i in range(limbs):
        a = TAU * i / limbs + rng.uniform(-0.25, 0.25)
        d = Vector((math.sin(a), rng.uniform(0.35, 0.6), math.cos(a))).normalized()
        L = rng.uniform(0.8, 1.15)
        pts = arc(Vector((0, 0.04, 0)), d, L, rng.uniform(0.5, 0.75), 6 if D >= 1 else 4)
        if D >= 1:
            m.limb(pts, 0.045, 0.012, 5, 0.0, 0.6, rng.random())
        tips.append(pts)
    for s in range(sprays):
        pts = tips[s % limbs]
        t = rng.uniform(0.25, 1.0) ** 0.7
        f = t * (len(pts) - 1)
        i = min(int(f), len(pts) - 2)
        p = pts[i].lerp(pts[i + 1], f - i)
        # the spray's place: about the limb, more over it than under it, the mound filled toward its heart
        p = p + Vector((rng.gauss(0, 0.12), abs(rng.gauss(0.05, 0.1)), rng.gauss(0, 0.12)))
        if s % 4 == 0:
            p = Vector((p.x * 0.6, p.y + rng.uniform(0.1, 0.3), p.z * 0.6))
        out = Vector((p.x, 0.0, p.z))
        out = out.normalized() if out.length > 1e-6 else Vector((1, 0, 0))
        along = (out * rng.uniform(0.5, 1.0) + Vector((rng.uniform(-0.5, 0.5), rng.uniform(-0.1, 0.5), rng.uniform(-0.5, 0.5)))).normalized()
        side = along.cross(Vector((0, 1, 0)))
        side = side.normalized() if side.length > 1e-6 else Vector((1, 0, 0))
        side = (side + Vector((0, rng.uniform(-0.4, 0.4), 0))).normalized()
        n = along.cross(side)
        L = rng.uniform(0.24, 0.36) * (1.0 if D >= 1 else 1.6)
        W = L * rng.uniform(0.75, 0.95)
        m.card(p - along * (L * 0.3), along, side, L, W, mass_normal(p, centre, n, 0.6), NEEDLE, rng.random(), 0.4 + 0.5 * t, 0.6 + 0.4 * t, bend=0.18, segs=2 if D >= 1 else 1)
    return m


def shrub(D, seed=33):
    """A broadleaf shrub: stems rise from one root and lean out into a vase, branch twice, and carry clusters of leaves
    along their upper two thirds and thick at their tips."""
    rng = random.Random(seed)
    m = Mesh()
    stems = 7 if D >= 1 else 5
    centre = Vector((0, 0.9, 0))
    branches = []
    for i in range(stems):
        a = TAU * i / stems + rng.uniform(-0.3, 0.3)
        lean = rng.uniform(0.25, 0.55)
        d = Vector((math.sin(a) * lean, 1.0, math.cos(a) * lean)).normalized()
        L = rng.uniform(1.2, 1.6)
        pts = arc(Vector((rng.uniform(-0.05, 0.05), 0.0, rng.uniform(-0.05, 0.05))), d, L, rng.uniform(0.15, 0.35), 6 if D >= 1 else 4)
        if D >= 1:
            m.limb(pts, 0.03, 0.008, 5, 0.0, 0.8, rng.random())
        branches.append(pts)
        if D >= 1:
            for j in range(2):
                f = rng.uniform(0.35, 0.7) * (len(pts) - 1)
                k = int(f)
                p0 = pts[k].lerp(pts[min(k + 1, len(pts) - 1)], f - k)
                d2 = (d + Vector((rng.uniform(-0.8, 0.8), rng.uniform(-0.1, 0.3), rng.uniform(-0.8, 0.8)))).normalized()
                p2 = arc(p0, d2, L * rng.uniform(0.35, 0.5), 0.3, 4)
                m.limb(p2, 0.014, 0.005, 4, 0.5, 0.9, rng.random())
                branches.append(p2)
    clusters = 320 if D >= 1 else 80
    for c in range(clusters):
        pts = branches[rng.randrange(len(branches))]
        t = rng.uniform(0.3, 1.0) ** 0.6
        f = t * (len(pts) - 1)
        i = min(int(f), len(pts) - 2)
        p = pts[i].lerp(pts[i + 1], f - i) + Vector((rng.gauss(0, 0.1), rng.gauss(0, 0.08), rng.gauss(0, 0.1)))
        out = (p - Vector((0, p.y * 0.4, 0)))
        out = out.normalized() if out.length > 1e-6 else Vector((0, 1, 0))
        along = (out + Vector((rng.uniform(-0.7, 0.7), rng.uniform(-0.6, 0.3), rng.uniform(-0.7, 0.7)))).normalized()
        side = along.cross(Vector((0, 1, 0)))
        side = side.normalized() if side.length > 1e-6 else Vector((1, 0, 0))
        n = along.cross(side)
        L = rng.uniform(0.3, 0.42) * (1.0 if D >= 1 else 1.6)
        m.card(p - along * (L * 0.2), along, side, L, L * 0.9, mass_normal(p, centre, n, 0.55), LEAF, rng.random(), 0.5 + 0.4 * t, 0.7 + 0.3 * t, bend=0.12)
    return m


def fern(D, seed=45):
    """A fern: fronds rise from one crown, arch over and droop at their tips, each a strip the shader cuts into a
    midrib and its leaflets, smaller toward the tip."""
    rng = random.Random(seed)
    m = Mesh()
    fronds = 9 if D >= 1 else 6
    segs = 6 if D >= 1 else 3
    for i in range(fronds):
        a = TAU * i / fronds + rng.uniform(-0.2, 0.2)
        up = rng.uniform(1.3, 2.4)
        d = Vector((math.sin(a), up, math.cos(a))).normalized()
        L = rng.uniform(0.85, 1.2)
        side = Vector((math.cos(a), 0, -math.sin(a)))
        n = d.cross(side).normalized()
        if n.y < 0:
            n = -n
        n = (n + Vector((0, 0.6, 0))).normalized()
        m.card(Vector((0, 0.02, 0)), d, side, L, L * 0.5, n, FROND, rng.random(), 0.0, 1.0, bend=0.4 + rng.uniform(0, 0.2), segs=segs)
    return m


def herb(D, seed=57):
    """A rosette of round lobed leaves held out on stalks, nearly level, the inner ones higher and smaller."""
    rng = random.Random(seed)
    m = Mesh()
    leaves = 8 if D >= 1 else 5
    for i in range(leaves):
        a = TAU * i / leaves * 1.618 + rng.uniform(-0.2, 0.2)
        r = rng.uniform(0.08, 0.2)
        h = rng.uniform(0.12, 0.26) * (1.2 - r * 2)
        c = Vector((math.sin(a) * r, h, math.cos(a) * r))
        out = Vector((math.sin(a), 0, math.cos(a)))
        side = Vector((math.cos(a), 0, -math.sin(a)))
        along = (out + Vector((0, rng.uniform(-0.15, 0.25), 0))).normalized()
        S = rng.uniform(0.13, 0.19)
        n = along.cross(side).normalized()
        if n.y < 0:
            n = -n
        m.card(c - along * (S * 0.5), along, side, S, S, n, ROUND, rng.random(), 0.3, 0.7, bend=-0.1)
    return m


PIECES = [('juniper', juniper), ('shrub', shrub), ('fern', fern), ('herb', herb)]


def measure(m):
    """The sky's view of each vertex: rays over its hemisphere against the piece itself, the ground a floor."""
    tree = BVHTree.FromPolygons([tuple(v) for v in m.p], [list(t) for t in m.t])
    dirs = []
    N = 24
    for i in range(N):
        z = (i + 0.5) / N
        r = math.sqrt(1 - z * z)
        a = i * 2.39996
        dirs.append(Vector((r * math.cos(a), z, r * math.sin(a))))
    sky = []
    for p, n in zip(m.p, m.n):
        # a card is seen from both sides: the sky is what the place sees all round above it, leant toward its normal
        up = (n * 0.4 + Vector((0, 1, 0))).normalized()
        t = up.orthogonal().normalized()
        bt = up.cross(t)
        o = p + up * 0.01
        free = 0
        for d in dirs:
            w = t * d.x + up * d.y + bt * d.z
            if w.y < 0 and o.y + w.y * 3.0 < 0:
                continue
            if tree.ray_cast(o, w, 3.0)[0] is None:
                free += 1
        sky.append(free / N)
    return sky


def pack(name, level, m, blob):
    sky = measure(m)
    nv = len(m.p)
    out = {'name': name, 'level': level, 'verts': nv, 'tris': len(m.t)}

    def put(key, data):
        while len(blob) % 4:
            blob.append(0)
        out[key] = len(blob)
        blob.extend(data)

    put('pos', struct.pack('<%df' % (nv * 3), *[c for p in m.p for c in (p.x, p.y, p.z)]))
    put('nor', struct.pack('<%df' % (nv * 3), *[c for n in m.n for c in (n.x, n.y, n.z)]))
    put('uv', struct.pack('<%df' % (nv * 2), *[c for uv in m.uv for c in uv]))
    col = bytearray()
    for i in range(nv):
        col += bytes((int(round(sky[i] * 255)), m.mat[i], int(m.rnd[i] * 255) & 255, int(round(m.sway[i] * 255))))
    put('col', col)
    put('idx', struct.pack('<%dI' % (len(m.t) * 3), *[i for t in m.t for i in t]))
    say(name, level, len(m.t), 'tris', nv, 'verts')
    return out


def blend_of(name, level, m, x):
    me = bpy.data.meshes.new(f'{name}-{level}')
    me.from_pydata([tuple(p) for p in m.p], [], [tuple(t) for t in m.t])
    ob = bpy.data.objects.new(me.name, me)
    ob.location = (x, 0, 0)
    ob.rotation_euler = (math.pi / 2, 0, 0)
    bpy.context.collection.objects.link(ob)


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    out = argv[0]
    blend = argv[argv.index('--blend') + 1] if '--blend' in argv else None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    blob = bytearray()
    head = []
    x = 0.0
    for name, fn in PIECES:
        for level, D in (('near', 1), ('lite', 0.45)):
            m = fn(D)
            head.append(pack(name, level, m, blob))
            if blend:
                blend_of(name, level, m, x)
            x += 3.0
    hj = json.dumps({'pieces': head}).encode()
    hj += b' ' * ((4 - len(hj) % 4) % 4)
    with open(out, 'wb') as f:
        f.write(struct.pack('<I', len(hj)))
        f.write(hj)
        f.write(blob)
    say('wrote', out, 4 + len(hj) + len(blob), 'bytes')
    if blend:
        bpy.ops.wm.save_as_mainfile(filepath=blend)


main()
