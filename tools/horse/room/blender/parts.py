# What is on him that is not his hide: hooves, eyes, mane, forelock, dock and
# tail, and his tack (felt pad, saddle, flaps, girth, stirrups, bridle, bit)
# and the reins laid to the pommel. Each is fitted to the body as built (a
# strap lies on the skin it crosses: its points are found on the mesh), wears
# the game's mask (kind and colour, blender/dump.py) and takes its weights
# from the bones by rule or from the skin under it (rig.Lender).
import math

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import anatomy as A
import dump
import lib
import rig
from lib import B, G

HORN = (0.075, 0.062, 0.055, 0.6)
EYE = (0.012, 0.008, 0.006, 0.4)
IRON = (0.07, 0.068, 0.066, 0.3)
LEATHER = (0.085, 0.045, 0.026, 0.2)
LEATHER_DARK = (0.035, 0.022, 0.016, 0.2)
REIN = (0.06, 0.034, 0.02, 0.1)
FELT = (0.36, 0.035, 0.03, 0.0)
FELT_TRIM = (0.5, 0.33, 0.06, 0.0)

# places in the texture (u0, v0, u1, v1; v up as Blender has it), beside the hide's sheets (cage.RECT)
UV_HOOF = (0.112, 0.010, 0.200, 0.198)
UV_HAIR = (0.250, 0.010, 0.600, 0.198)
UV_PLAIN = (0.225, 0.100)       # one texel of nothing: no relief, no shade, no tone
HAIR_TILES = 7


class Surf:
    """The body's skin, to lay things on."""

    def __init__(self, body):
        me = body.data
        self.bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])

    def on(self, p, off=0.0):
        """The skin's nearest place to p (the game's frame), lifted off it by `off` toward p's side. Returns place, way out."""
        b = B(p)
        loc, nor, _, _ = self.bvh.find_nearest(b)
        out = b - loc
        if out.length < 1e-4 or out.dot(nor) < 0:
            out = nor
        out = (out.normalized() * 0.6 + nor * 0.4).normalized()
        q = loc + out * off
        return np.array(G(q)), np.array(G(out))


def station(f):
    """The measures between two stations."""
    i = min(len(A.HULL) - 2, max(0, int(math.floor(f))))
    t = f - i
    a, b = A.HULL[i], A.HULL[i + 1]
    mix = lambda x, y: x + (y - x) * t
    return ((mix(a[0][0], b[0][0]), mix(a[0][1], b[0][1])), (mix(a[1][0], b[1][0]), mix(a[1][1], b[1][1])), mix(a[2], b[2]), mix(a[3], b[3]), mix(a[4], b[4]), mix(a[5], b[5]))


def at_z(z):
    """The station (a number) whose section stands at z on his back."""
    for i in range(len(A.HULL) - 1):
        z0, z1 = A.HULL[i][0][1], A.HULL[i + 1][0][1]
        if z0 <= z <= z1:
            return i + (z - z0) / (z1 - z0)
    raise ValueError(z)


class Maker:
    def __init__(self, body, X, W):
        self.surf = Surf(body)
        self.lend = rig.Lender(X, W)
        self.made = []

    def skin(self, f, deg, off, side=1):
        """A place `off` above the skin, at station f and `deg` round from his top line, on his left (side 1) or right."""
        p = A.hull_point(station(f), math.radians(deg), 0.05)
        q, n = self.surf.on((p[0] * side, p[1], p[2]), off)
        return q, n

    def obj(self, name, verts, faces, mask, weights, uv=UV_PLAIN):
        """verts n by 3 (the game's frame); faces lists of indices; mask one colour or one a vertex; weights a bone's
        name, 'lend' (the skin's under each vertex) or n by bones; uv one place or one a vertex."""
        verts = np.asarray(verts, dtype=float)
        n = len(verts)
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(B(v)) for v in verts], [], [tuple(f) for f in faces])
        me.update()
        o = lib.link(bpy.data.objects.new(name, me))
        for p in me.polygons:
            p.use_smooth = True
        uvs = np.asarray(uv, dtype=float)
        if uvs.ndim == 1:
            uvs = np.tile(uvs, (n, 1))
        layer = me.uv_layers.new(name='UVMap')
        lv = np.empty(len(me.loops), dtype=np.int64)
        me.loops.foreach_get('vertex_index', lv)
        layer.data.foreach_set('uv', uvs[lv].ravel())
        M = np.asarray(mask, dtype=float)
        if M.ndim == 1:
            M = np.tile(M, (n, 1))
        dump.set_mask(o, M)
        if isinstance(weights, str):
            if weights == 'lend':
                Wm = np.stack([self.lend.at(tuple(v)) for v in verts])
            else:
                Wm = rig.one(weights, n)
        else:
            Wm = weights
        dump.weights_to_groups(o, rig.limit4(Wm))
        self.made.append(o)
        return o


def grid_faces(rows, cols, at=0, wrap=False, flip=False):
    out = []
    for r in range(rows - 1):
        for c in range(cols - (0 if wrap else 1)):
            a, b = at + r * cols + c, at + r * cols + (c + 1) % cols
            d, e = a + cols, b + cols
            out.append((a, d, e, b) if flip else (a, b, e, d))
    return out


def in_rect(rect, s, t):
    return (rect[0] + (rect[2] - rect[0]) * s, rect[1] + (rect[3] - rect[1]) * t)


# ---------------------------------------------------------------- hooves
def hooves(mk):
    out = []
    marks = rig.SKELETON['marks']
    for kind, table, sole in (('f', A.FORE, marks['soleFore']), ('h', A.HIND, marks['soleHind'])):
        for sfx, sign in (('_L', 1), ('_R', -1)):
            N = 12
            verts, uvs = [], []
            cz, rz = (sole['toe'] + sole['heel']) / 2, (sole['toe'] - sole['heel']) / 2
            cx = table[-1][3]
            rings = []
            for row, grow in ((table[-2], 1.07), (table[-1], 1.13)):
                rings.append([np.array(A.leg_point(row, 2 * math.pi * k / N, grow)) for k in range(N)])
            wall = []
            for k in range(N):
                a = 2 * math.pi * k / N
                # the bearing edge: longer than wide, widest behind the middle, the heels a little in
                w = 0.061 * (1 - 0.12 * max(0.0, -math.cos(a)))
                wall.append(np.array((cx + math.sin(a) * w, 0.004, cz + math.cos(a) * rz)))
            rings.append(wall)
            rings.append([np.array((cx + (p[0] - cx) * 0.86, 0.0, cz + (p[2] - cz) * 0.9)) for p in wall])
            for r, ring in enumerate(rings):
                for k in range(N + 1):
                    p = ring[k % N]
                    verts.append((p[0] * sign, p[1], p[2]))
                    uvs.append(in_rect(UV_HOOF, k / N, 1 - (0.0, 0.22, 0.93, 1.0)[r]))
            faces = grid_faces(len(rings), N + 1, flip=sign < 0)
            c = len(verts)
            verts.append((cx * sign, 0.006, cz))
            uvs.append(in_rect(UV_HOOF, 0.5, 0.0))
            base = (len(rings) - 1) * (N + 1)
            for k in range(N):
                faces.append((base + k, c, base + k + 1) if sign < 0 else (base + k + 1, c, base + k))
            out.append(mk.obj('Hoof_' + kind + sfx, verts, faces, HORN, 'hoof_' + kind + sfx, uvs))
    return out


# ---------------------------------------------------------------- eyes
def eyes(mk):
    out = []
    for sfx, sign in (('_L', 1), ('_R', -1)):
        e = A.EYE
        at, n = mk.surf.on((e['at'][0] * sign + 0.03 * sign, e['at'][1], e['at'][2]), 0.0)
        r = e['r']
        c = at - n * r * 0.55
        # the ball's own frame: n out of the head, u along the face, v across it
        u = np.array((0.0, A._H[0], A._H[1]))
        u = u - n * (u @ n)
        u /= np.linalg.norm(u)
        v = np.cross(n, u)
        verts, faces = [c + n * r], []
        R, S = 3, 8
        for i in range(1, R + 1):
            lat = (math.pi * 0.5) * i / R
            for k in range(S):
                lon = 2 * math.pi * k / S
                verts.append(c + r * (math.cos(lat) * n + math.sin(lat) * (math.cos(lon) * u * 1.25 + math.sin(lon) * v)))
        for k in range(S):
            a, b = 1 + k, 1 + (k + 1) % S
            faces.append((0, a, b) if sign > 0 else (0, b, a))
        for i in range(R - 1):
            for k in range(S):
                a, b = 1 + i * S + k, 1 + i * S + (k + 1) % S
                faces.append((a, a + S, b + S, b) if sign > 0 else (a, b, b + S, a + S))
        out.append(mk.obj('Eye' + sfx, verts, faces, EYE, 'head'))
        # the lids: two bands of dark skin over the ball, the upper covering a third of it, the lower its rim
        up = np.array((0.0, A._N[0], A._N[1]))
        turn = 1.0 if (v @ up) > 0 else -1.0
        verts, faces = [], []
        S = 6
        for cover, half in ((0.56, turn), (0.84, -turn)):
            base = len(verts)
            for k in range(S + 1):
                lon = math.pi * k / S
                way = math.cos(lon) * u * 1.25 + math.sin(lon) * v * half
                for lat, rr in ((math.pi * 0.5 * cover, r * 1.07), (math.pi * 0.5, r * 1.13)):
                    verts.append(c + rr * (math.cos(lat) * n + math.sin(lat) * way))
            for k in range(S):
                a, b = base + k * 2, base + k * 2 + 2
                faces.append((a, a + 1, b + 1, b) if sign * half > 0 else (a, b, b + 1, a + 1))
        out.append(mk.obj('EyeLid' + sfx, verts, faces, (0.0, 1.0, 0.0, 1.0), 'head'))
    return out


# ---------------------------------------------------------------- hair
def hair_mask(free):
    return [(float(f), 0.0, 0.0, 0.8) for f in free]


def resample(pts, length, n):
    """n + 1 places at equal steps along a run of places, to `length` (run on straight down if it is short)."""
    pts = [np.array(p) for p in pts]
    seg = [np.linalg.norm(b - a) for a, b in zip(pts[:-1], pts[1:])]
    total = sum(seg)
    out = []
    for i in range(n + 1):
        d = length * i / n
        if d >= total:
            out.append(pts[-1] + np.array((0.0, -(d - total), 0.0)))
            continue
        k = 0
        while d > seg[k]:
            d -= seg[k]
            k += 1
        out.append(pts[k] + (pts[k + 1] - pts[k]) * (d / seg[k]))
    return out


def lock(verts, uvs, free, faces, path, across, width, tile, bow=0.006, out=None, flip=False):
    """One card of hair down a path: three places across (the middle bowed out), a tile of the strands' texture."""
    n = len(path) - 1
    at = len(verts)
    for i, p in enumerate(path):
        t = i / n
        w = width * (0.8 + 0.5 * math.sin(math.pi * min(1.0, t * 1.2)) - 0.3 * t)
        a = across[i] if isinstance(across, list) else across
        o = out[i] if out is not None else np.zeros(3)
        for c in (-1, 0, 1):
            verts.append(p + a * (w / 2) * c + o * (bow if c == 0 else 0.0))
            uvs.append(in_rect(UV_HAIR, (tile + 0.08 + 0.84 * (c + 1) / 2) / HAIR_TILES, 1 - (0.02 + 0.96 * t)))
            free.append(t ** 1.3)
    faces += grid_faces(n + 1, 3, at, flip=flip)


def mane(mk):
    verts, uvs, free, faces = [], [], [], []
    F0, F1 = 11.35, 17.85
    N = 20
    for layer, (shift, lift, wide) in enumerate(((0.0, 0.0, 0.115), (0.5, 0.010, 0.105), (0.25, 0.021, 0.095))):
        for k in range(N - layer):
            f = F0 + (F1 - F0) * (k + shift + 0.5) / N
            # the crest's own way at f (toward his poll)
            sa, sb = station(f - 0.2), station(f + 0.2)
            tang = np.array((0.0, sb[0][0] - sa[0][0], sb[0][1] - sa[0][1]))
            tang /= np.linalg.norm(tang)
            u = (f - F0) / (F1 - F0)
            length = (0.27 + 0.15 * math.sin(math.pi * min(1.0, u * 1.15))) * (1.0 - 0.14 * layer) * (0.78 + 0.4 * ((k * 7 + layer * 3) % 5) / 4)
            raw = []
            for deg in (-14, 6, 26, 44, 62, 80, 96):
                p = np.array(A.hull_point(station(f), math.radians(abs(deg)), 0.05))
                if deg < 0:
                    p[0] = -p[0]
                raw.append(p - tang * 0.05 * max(0, deg) / 96)
            path, outs = [], []
            pts = resample(raw, length, 6)
            for i, p in enumerate(pts):
                t = i / 6
                q, n = mk.surf.on(p, 0.008 + lift + 0.016 * t)
                # past the neck's side the hair hangs clear of it
                if p[1] < q[1] - 0.03:
                    q = np.array((q[0], p[1], q[2]))
                path.append(q)
                outs.append(n)
            lock(verts, uvs, free, faces, path, tang, wide, (k * 3 + layer * 2) % HAIR_TILES, out=outs)
    W = np.stack([mk.lend.at(tuple(v)) for v in verts])
    return mk.obj('Mane', verts, faces, hair_mask(free), W, uvs)


def forelock(mk):
    verts, uvs, free, faces = [], [], [], []
    j = 0
    for layer, xs in enumerate(((-0.036, -0.018, 0.0, 0.018, 0.036), (-0.027, -0.009, 0.009, 0.027))):
        for x in xs:
            length = (0.27 - 1.1 * abs(x)) * (0.84 if layer else 1.0) * (0.9 + 0.2 * ((j * 3) % 4) / 3)
            path, outs = [], []
            for i in range(6):
                t = i / 5
                q, n = mk.surf.on(A.P3(-0.05 + length * t, -0.04, x * (0.45 + 0.8 * t)), 0.010 + 0.020 * math.sin(math.pi * t * 0.8) + 0.008 * layer)
                path.append(q)
                outs.append(n)
            lock(verts, uvs, free, faces, path, np.array((1.0, 0.0, 0.0)), 0.046, (j * 2 + 1) % HAIR_TILES, out=outs, flip=True)
            j += 1
    # and two locks on edge down its middle, so the tuft has a side to be seen from
    for k, x in enumerate((-0.011, 0.011)):
        path, outs = [], []
        for i in range(6):
            t = i / 5
            q, n = mk.surf.on(A.P3(-0.05 + 0.25 * t, -0.04, x * (0.6 + 0.6 * t)), 0.022 + 0.012 * math.sin(math.pi * t * 0.8))
            path.append(q)
            outs.append(n)
        lock(verts, uvs, free, faces, path, outs, 0.044, (k * 3 + 2) % HAIR_TILES, bow=0.0)
    return mk.obj('Forelock', verts, faces, hair_mask(free), 'head', uvs)


def tail(mk):
    names = ['tail%d' % i for i in range(1, 7)]
    heads = [np.array(rig.BONES[rig.INDEX[n]]['head']) for n in names]
    end = np.array(rig.BONES[rig.INDEX['tail6']]['tail'])
    spine = heads + [end, np.array((0.0, 0.27, -0.965))]
    seg = [np.linalg.norm(b - a) for a, b in zip(spine[:-1], spine[1:])]
    L = sum(seg)
    cum = np.concatenate([[0], np.cumsum(seg)])

    def centre(s):
        s = min(max(s, 0.0), L - 1e-6)
        k = int(np.searchsorted(cum, s, side='right') - 1)
        t = (s - cum[k]) / seg[k]
        p = spine[k] + (spine[k + 1] - spine[k]) * t
        d = (spine[k + 1] - spine[k]) / seg[k]
        # soften the corners of the bones' run
        if t > 0.5 and k + 1 < len(seg):
            d = d + ((spine[k + 2] - spine[k + 1]) / seg[k + 1] - d) * (t - 0.5)
        elif t < 0.5 and k > 0:
            d = d + ((spine[k] - spine[k - 1]) / seg[k - 1] - d) * (0.5 - t)
        return p, d / np.linalg.norm(d)

    def weights(s):
        w = np.zeros(len(rig.ALL_NAMES))
        k = int(min(5, max(0, np.searchsorted(cum, s, side='right') - 1)))
        t = min(1.0, (s - cum[k]) / seg[k])
        # a bone carries its own length; its ends are shared with the bones either side
        if t < 0.5 and k > 0:
            w[rig.ALL_INDEX[names[k - 1]]] = 0.5 - t
            w[rig.ALL_INDEX[names[k]]] = 0.5 + t
        elif t >= 0.5 and k < 5:
            w[rig.ALL_INDEX[names[k]]] = 1.5 - t
            w[rig.ALL_INDEX[names[k + 1]]] = t - 0.5
        else:
            w[rig.ALL_INDEX[names[k]]] = 1
        return w

    X = np.array((1.0, 0.0, 0.0))
    verts, uvs, free, faces, Ws = [], [], [], [], []
    S0 = 0.07
    rho = lambda u: 0.038 + 0.088 * math.sin(math.pi * min(1.0, u * 1.2) ** 0.8) * (1 - 0.5 * u)
    for layer, (N, scale, phase, rows) in enumerate(((11, 1.0, 0.0, 9), (6, 0.62, 0.5, 7), (4, 0.28, 0.25, 6))):
        for k in range(N):
            phi = 2 * math.pi * (k + phase) / N
            start = S0 + 0.035 * ((k * 5 + layer) % 4)
            reach = (L - start) * (0.9 + 0.1 * ((k * 3 + layer) % 4) / 3)
            path, acr, outs = [], [], []
            for i in range(rows + 1):
                u = i / rows
                s = start + reach * u
                p, d = centre(s)
                back = np.cross(X, d)
                way = math.sin(phi) * X + math.cos(phi) * back
                r = rho(s / L) * scale
                path.append(p + way * r)
                acr.append(math.cos(phi) * X - math.sin(phi) * back)
                outs.append(way)
                for _ in range(3):
                    Ws.append(weights(s))
            before = len(verts)
            lock(verts, uvs, free, faces, path, acr, 2.9 * rho(0.4) * scale * math.sin(math.pi / N) * 1.9, (k * 2 + layer * 3) % HAIR_TILES, bow=0.012 * scale, out=outs)
            # how free a hair of the tail is goes by how far down the whole tail it is
            for i in range(rows + 1):
                s = start + reach * i / rows
                for c in range(3):
                    free[before + i * 3 + c] = (s / L) ** 1.4
    hairs = mk.obj('Tail', verts, faces, hair_mask(free), np.stack(Ws), uvs)
    # the dock: the tail's own flesh, under the hair
    verts, faces, Ws = [], [], []
    N = 7
    stops = [0.0, 0.05, 0.12, 0.2, 0.3, 0.4]
    for s in stops:
        p, d = centre(s)
        back = np.cross(X, d)
        r = 0.05 - 0.05 * s
        for k in range(N):
            a = 2 * math.pi * k / N
            verts.append(p + (math.sin(a) * X + math.cos(a) * back) * r)
            Ws.append(weights(s))
    faces = grid_faces(len(stops), N, wrap=True)
    faces.append(tuple(range((len(stops) - 1) * N, len(stops) * N)))
    dock = mk.obj('Dock', verts, faces, (0.0, 0.0, 0.0, 0.8), np.stack(Ws), in_rect(UV_HAIR, 0.5 / HAIR_TILES, 0.97))
    return [hairs, dock]


# ---------------------------------------------------------------- tack
def band(path, outs, width, thick, uv_none=None):
    """A strap along a path on the skin: a top face and an edge down each side."""
    verts, faces = [], []
    n = len(path)
    for i in range(n):
        a, b = path[max(0, i - 1)], path[min(n - 1, i + 1)]
        t = (b - a) / np.linalg.norm(b - a)
        side = np.cross(outs[i], t)
        side /= np.linalg.norm(side)
        for c, lift in ((-1.0, 0.0), (-0.86, thick), (0.86, thick), (1.0, 0.0)):
            verts.append(path[i] + side * (width / 2) * c + outs[i] * lift)
    return verts, grid_faces(n, 4)


def hoop(centre, normal, radius, bar, n=14, m=5, squash=1.0):
    """A ring of round bar (a stirrup, a bit ring) about `normal`."""
    normal = np.array(normal, dtype=float)
    normal /= np.linalg.norm(normal)
    u = np.cross(normal, (0.0, 1.0, 0.0))
    u /= np.linalg.norm(u)
    v = np.cross(normal, u)
    verts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        way = math.cos(a) * u + math.sin(a) * v * squash
        mid = np.array(centre) + way * radius
        wn = way / np.linalg.norm(way)
        for j in range(m):
            b = 2 * math.pi * j / m
            verts.append(mid + (math.cos(b) * wn + math.sin(b) * normal) * bar)
    faces = []
    for i in range(n):
        for j in range(m):
            a, b = i * m + j, i * m + (j + 1) % m
            c, d = ((i + 1) % n) * m + j, ((i + 1) % n) * m + (j + 1) % m
            faces.append((a, b, d, c))
    return verts, faces


def both(fn):
    """A thing made for his left, and its mirror."""
    return [fn(1), fn(-1)]


def tack(mk):
    out = []
    marks = {}
    zs = lambda z0, z1, n: [z0 + (z1 - z0) * i / n for i in range(n + 1)]

    # the felt pad, a border in another colour
    verts, mask = [], []
    Z, D = zs(-0.236, 0.366, 10), [-65.3, -52, -35, -17.5, 0, 17.5, 35, 52, 65.3]
    Z, D = [-0.24] + Z + [0.37], [-66] + D + [66]
    for i, z in enumerate(Z):
        for j, deg in enumerate(D):
            edge = i in (0, len(Z) - 1) or j in (0, len(D) - 1)
            q, n = mk.skin(at_z(z), abs(deg), 0.001 if edge else 0.019, 1 if deg >= 0 else -1)
            if deg == 0:
                q[0] = 0
            verts.append(q)
            near = i in (0, 1, 2, len(Z) - 3, len(Z) - 2, len(Z) - 1) or j in (0, 1, 2, len(D) - 3, len(D) - 2, len(D) - 1)
            mask.append(FELT_TRIM if near else FELT)
    out.append(mk.obj('Pad', verts, grid_faces(len(Z), len(D), flip=True), mask, 'lend'))

    # the saddle: a seat between a high pommel and a cantle
    verts = []
    Z, D = zs(-0.17, 0.28, 12), [-40, -32, -22, -11, 0, 11, 22, 32, 40]
    top = (0.0, 0.0, 0.0)
    for i, z in enumerate(Z):
        for j, deg in enumerate(D):
            edge = i in (0, len(Z) - 1) or j in (0, len(D) - 1)
            fall = math.cos(math.radians(deg) * 1.6) ** 2
            rise = 0.030 + 0.090 * math.exp(-((z - 0.240) / 0.036) ** 2) * fall ** 3 + 0.030 * math.exp(-((z + 0.135) / 0.075) ** 2) * (0.8 + 0.2 * fall)
            q, n = mk.skin(at_z(z), abs(deg), 0.020 if edge else 0.019 + rise, 1 if deg >= 0 else -1)
            if deg == 0:
                q[0] = 0
                if abs(z - 0.2425) < 0.02 and q[1] > top[1]:
                    top = (0.0, float(q[1]), float(q[2]))
            verts.append(q)
    out.append(mk.obj('Saddle', verts, grid_faces(len(Z), len(D), flip=True), LEATHER, 'spine3'))
    marks['pommel'] = [round(v, 4) for v in top]

    # the mark is the middle of the iron, and the game stands a boot on the bar at its foot: a hoop of 62 mm in 8 mm
    # bar, the tread 54 mm under the mark (horse-body.ts, IRON_TREAD)
    stirrup = [0.335, 0.8, 0.17]
    marks['stirrup'] = stirrup

    def flap(side):
        verts = []
        Z, D = zs(-0.02, 0.25, 5), [38, 50, 62, 73, 82]
        for i, z in enumerate(Z):
            for j, deg in enumerate(D):
                edge = i in (0, len(Z) - 1) or j == len(D) - 1
                q, n = mk.skin(at_z(z + 0.03 * (j / 4) ** 2 * (1 if i > 2 else -0.3)), deg, 0.023 if edge else 0.031, side)
                verts.append(q)
        return mk.obj('Flap' + ('_L' if side > 0 else '_R'), verts, grid_faces(len(Z), len(D), flip=side > 0), LEATHER_DARK, 'spine3')
    out += both(flap)

    def leather(side):
        # the stirrup leather: from under the flap's top down to the iron
        topq, n = mk.skin(at_z(0.17), 50, 0.03, side)
        iron = np.array((stirrup[0] * side, stirrup[1], stirrup[2]))
        path, outs = [], []
        for i in range(5):
            t = i / 4
            p = topq + (iron + np.array((0, 0.062, 0)) - topq) * t
            q, nn = mk.surf.on(p, 0.03)
            # it hangs clear of him below the flap
            if (p[0] - q[0]) * side > 0:
                q = p
            path.append(q)
            outs.append(np.array((side * 1.0, 0.0, 0.0)))
        v, f = band(path, outs, 0.028, 0.005)
        a = mk.obj('StirrupLeather' + ('_L' if side > 0 else '_R'), v, f, LEATHER_DARK, 'spine3')
        v, f = hoop(iron, (1.0, 0.0, 0.25 * side), 0.062, 0.008)
        b = mk.obj('Stirrup' + ('_L' if side > 0 else '_R'), v, f, IRON, 'spine3')
        return [a, b]
    for pair in both(leather):
        out += pair

    # the girth: round the barrel behind the elbows
    path, outs = [], []
    for deg in list(range(72, 181, 12)) + list(range(168, 71, -12)):
        left = len(path) < 10
        q, n = mk.skin(at_z(0.325), deg, 0.006, 1 if left else -1)
        if deg == 180:
            q[0] = 0
            n = np.array((0.0, -1.0, 0.0))
        path.append(q)
        outs.append(n)
    v, f = band(path, outs, 0.075, 0.006)
    out.append(mk.obj('Girth', v, f, LEATHER_DARK, 'lend'))

    # the bridle: a crown piece behind the ears and down each cheek to the bit, a browband, a noseband, a throat latch
    def strap(name, pts, width=0.02, side=1, colour=LEATHER, off=0.004):
        path, outs = [], []
        for f, deg in pts:
            q, n = mk.skin(f, abs(deg), off, side * (1 if deg >= 0 else -1))
            if deg in (0, 180):
                q[0] = 0
            path.append(q)
            outs.append(n)
        v, fc = band(path, outs, width, 0.004)
        return mk.obj(name, v, fc, colour, 'lend')

    run = lambda a, b, n: [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]
    out.append(strap('Crown', run((16.9, -96), (16.9, 96), 12)))
    out.append(strap('Browband', run((18.55, -74), (18.55, 74), 8), width=0.018))
    out.append(strap('Noseband', run((22.1, -176), (22.1, 176), 16), width=0.022))
    out.append(strap('ThroatLatch', run((16.75, -100), (17.2, -180), 5) + run((17.2, 168), (16.75, 100), 4), width=0.014))
    bit_at = (23.75, 104)

    def cheek(side):
        a = strap('Cheek' + ('_L' if side > 0 else '_R'), run((16.9, 96), bit_at, 10), side=side)
        c, n = mk.skin(bit_at[0], bit_at[1], 0.008, side)
        c = c + np.array((0.0, -0.012, 0.0))
        v, f = hoop(c, n, 0.027, 0.0045, n=12, m=4)
        b = mk.obj('BitRing' + ('_L' if side > 0 else '_R'), v, f, IRON, 'lend')
        if side > 0:
            marks['bit'] = [round(float(x), 4) for x in c]
        return [a, b]
    for pair in both(cheek):
        out += pair

    # the reins laid from the bit back along the neck to the pommel
    def rein(side):
        bit = np.array(marks['bit']) * np.array((side, 1, 1))
        path, outs = [], []
        first, _ = mk.skin(15.6, 62, 0.012, side)
        for i in range(4):
            a = i / 4
            p = bit + (first - bit) * a
            p[1] -= 0.03 * math.sin(a * math.pi)
            path.append(p)
            outs.append(np.array((side * 1.0, 0.0, 0.0)))
        for f, deg in run((15.6, 62), (11.4, 14), 9):
            q, n = mk.skin(f, deg, 0.012, side)
            path.append(q)
            outs.append(n)
        pm = np.array(marks['pommel'])
        path.append(np.array((side * 0.014, pm[1] - 0.015, pm[2] + 0.02)))
        outs.append(np.array((0.0, 1.0, 0.0)))
        v, f = band(path, outs, 0.014, 0.003)
        W = np.stack([mk.lend.at(tuple(mk.surf.on(p, 0.0)[0])) for p in v])
        return mk.obj('Rein' + ('_L' if side > 0 else '_R'), v, f, REIN, W)
    reins = both(rein)
    return out, reins, marks


def build(body, X, W):
    mk = Maker(body, X, W)
    own = hooves(mk) + eyes(mk) + [mane(mk), forelock(mk)] + tail(mk)
    tk, reins, marks = tack(mk)
    return dict(body=own, tack=tk, reins=reins, marks=marks)
