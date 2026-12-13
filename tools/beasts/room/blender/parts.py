# What is on a beast that is not its hide: the eyes, the nose, the lower jaw
# with its teeth and tongue, the tail, the claws, and the fur: cards of long
# hair rooted all over the hide, each lying back the way the coat lies.
# Each wears the game's mask (kind and colour, dump.py) and takes its weights
# from the bones by rule or from the skin under it (rig.Lender).
#
# Vertex colour is a mask, and alpha says what it means:
#   1.0 hide      the maps colour it (src/actors/pelt-material.ts)
#   0.8 fur       a card: r how far down the lock (0 its root, 1 its tip), g the lock's own number (0..1)
#   0.7 wet skin  a colour: the nose, the lids, the tongue, the gums
#   0.6 horn      a colour: teeth, claws
#   0.4 eye       a colour, wet
# A card has two texture places: its own in the fur's map (the lock's strands), and where it is rooted on the
# hide (`Root`), so it wears the coat that grows there.
import math
import os

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.interpolate import poly_3d_calc

import importlib

import beast
import dump
import lib
import rig
from beast import A, hull_point

# the beast's own coat: where its hair is long and how it lies (coat_<beast>.py: fur_rule, brush)
C = importlib.import_module('coat_' + beast.NAME)
from lib import B, G

HIDE = (1.0, 0.0, 0.0, 1.0)
WET_BLACK = (0.010, 0.009, 0.009, 0.7)
LID = (0.014, 0.011, 0.010, 0.7)
GUM = (0.070, 0.022, 0.024, 0.7)
TONGUE = (0.42, 0.105, 0.115, 0.7)
TOOTH = (0.70, 0.64, 0.50, 0.6)
CLAW = (0.030, 0.026, 0.022, 0.6)

# places in the hide's maps (u0, v0, u1, v1; v up as Blender has it), beside the hide's sheets (cage.RECT)
UV_JAW = (0.112, 0.010, 0.300, 0.198)
UV_TAIL = (0.310, 0.010, 0.560, 0.198)
UV_PLAIN = (0.600, 0.100)       # a patch of nothing: no relief, no shade, the coat's own tone
# the fur's map: tiles across and down, each a lock
FUR_COLS, FUR_ROWS = 4, 2


def in_rect(rect, s, t):
    return (rect[0] + (rect[2] - rect[0]) * s, rect[1] + (rect[3] - rect[1]) * t)


def grid_faces(rows, cols, at=0, wrap=False, flip=False):
    out = []
    for r in range(rows - 1):
        for c in range(cols - (0 if wrap else 1)):
            a, b = at + r * cols + c, at + r * cols + (c + 1) % cols
            d, e = a + cols, b + cols
            out.append((a, d, e, b) if flip else (a, b, e, d))
    return out


class Surf:
    """A skin, to lay things on and to root fur in: its nearest place, its way out there, its texture place."""

    def __init__(self, obj):
        me = obj.data
        self.me = me
        self.polys = [tuple(p.vertices) for p in me.polygons]
        self.co = [v.co.copy() for v in me.vertices]
        self.bvh = BVHTree.FromPolygons(self.co, self.polys)
        uv = np.empty(len(me.loops) * 2)
        me.uv_layers['UVMap'].data.foreach_get('uv', uv)
        self.uv = uv.reshape(-1, 2)
        self.loop0 = [p.loop_start for p in me.polygons]

    def on(self, p, off=0.0):
        """The skin's nearest place to p (the game's frame), lifted off it by `off`. Returns place, way out."""
        b = B(p)
        loc, nor, _, _ = self.bvh.find_nearest(b)
        out = b - loc
        if out.length < 1e-4 or out.dot(nor) < 0:
            out = nor
        out = (out.normalized() * 0.6 + nor * 0.4).normalized()
        q = loc + out * off
        return np.array(G(q)), np.array(G(out))

    def uv_at(self, face, loc):
        vs = self.polys[face]
        w = poly_3d_calc([self.co[v] for v in vs], loc)
        l0 = self.loop0[face]
        return sum(self.uv[l0 + k] * w[k] for k in range(len(vs)))


class Maker:
    def __init__(self, body, X, W):
        self.body = body
        self.surf = Surf(body)
        self.lend = rig.Lender(X, W)
        self.made = []

    def obj(self, name, verts, faces, mask, weights, uv=UV_PLAIN, root=None, normals=None):
        """verts n by 3 (the game's frame); faces lists of indices; mask one colour or one a vertex; weights a bone's
        name, 'lend' (the skin's under each vertex) or n by bones; uv one place or one a vertex; root: where each
        vertex is rooted on the hide (a card's); normals: one a vertex, when the faces' own will not do."""
        verts = np.asarray(verts, dtype=float)
        n = len(verts)
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(B(v)) for v in verts], [], [tuple(f) for f in faces])
        me.update()
        o = lib.link(bpy.data.objects.new(name, me))
        for p in me.polygons:
            p.use_smooth = True
        lv = np.empty(len(me.loops), dtype=np.int64)
        me.loops.foreach_get('vertex_index', lv)
        for layer_name, src in (('UVMap', uv), ('Root', root)):
            if src is None:
                continue
            uvs = np.asarray(src, dtype=float)
            if uvs.ndim == 1:
                uvs = np.tile(uvs, (n, 1))
            layer = me.uv_layers.new(name=layer_name)
            layer.data.foreach_set('uv', uvs[lv].ravel())
        if normals is not None:
            nb = np.asarray(normals, dtype=float)
            me.normals_split_custom_set_from_vertices([tuple(B(v)) for v in nb])
        M = np.asarray(mask, dtype=float)
        if M.ndim == 1:
            M = np.tile(M, (n, 1))
        dump.set_mask(o, M)
        if isinstance(weights, str):
            Wm = np.stack([self.lend.at(tuple(v)) for v in verts]) if weights == 'lend' else rig.one(weights, n)
        else:
            Wm = weights
        dump.weights_to_groups(o, rig.limit4(Wm))
        self.made.append(o)
        return o


def ball(c, r, n=6, m=10):
    """An ellipsoid: middle c, half sizes r. Returns verts, faces."""
    verts = [(c[0], c[1] + r[1], c[2])]
    for i in range(1, n):
        lat = math.pi * i / n
        for k in range(m):
            lon = 2 * math.pi * k / m
            verts.append((c[0] + r[0] * math.sin(lat) * math.cos(lon), c[1] + r[1] * math.cos(lat), c[2] + r[2] * math.sin(lat) * math.sin(lon)))
    verts.append((c[0], c[1] - r[1], c[2]))
    faces = [(0, 1 + (k + 1) % m, 1 + k) for k in range(m)]
    for i in range(n - 2):
        for k in range(m):
            a, b = 1 + i * m + k, 1 + i * m + (k + 1) % m
            faces.append((a, b, b + m, a + m))
    last = len(verts) - 1
    faces += [(last, 1 + (n - 2) * m + k, 1 + (n - 2) * m + (k + 1) % m) for k in range(m)]
    return verts, faces


def cone(base, tip, r, m=5, squash=1.0):
    """A tooth or a claw: a ring of radius r about `base`, drawn to `tip`, bowed a little."""
    base, tip = np.array(base, dtype=float), np.array(tip, dtype=float)
    d = tip - base
    L = np.linalg.norm(d)
    d /= L
    u = np.cross(d, (1.0, 0.0, 0.0))
    if np.linalg.norm(u) < 1e-3:
        u = np.cross(d, (0.0, 0.0, 1.0))
    u /= np.linalg.norm(u)
    v = np.cross(d, u)
    verts, faces = [], []
    for t, s in ((0.0, 1.0), (0.5, 0.72)):
        for k in range(m):
            a = 2 * math.pi * k / m
            verts.append(base + d * L * t + (u * math.cos(a) + v * math.sin(a) * squash) * r * s)
    verts.append(tip)
    faces += grid_faces(2, m, 0, wrap=True)
    faces += [(m + k, m + (k + 1) % m, 2 * m) for k in range(m)]
    return verts, faces


# ---------------------------------------------------------------- eyes and nose
def eyes(mk):
    out = []
    for sfx, sign in (('_L', 1), ('_R', -1)):
        e = A.EYE
        at, n = mk.surf.on((e['at'][0] * sign + 0.02 * sign, e['at'][1], e['at'][2] + 0.01), 0.0)
        # a hunter's eyes look forward more than his skull's side does (the beast's measures say how much)
        n = n + np.array((0.0, 0.0, e.get('forward', 0.45)))
        n /= np.linalg.norm(n)
        r = e['r']
        c = at - n * r * 0.62
        # the ball's own frame: n out of the head, u along the eye (it slants up toward the ear), v across it
        u = np.array((0.0, 0.34, -1.0))
        u = u - n * (u @ n)
        u /= np.linalg.norm(u)
        v = np.cross(n, u)
        verts, faces, cols = [c + n * r], [], [(0.004, 0.004, 0.004, 0.4)]
        R, S = 4, 10
        iris = e.get('iris', ((0.50, 0.27, 0.035), (0.36, 0.17, 0.02)))
        ring_col = ((0.004, 0.004, 0.004, 0.4), (*iris[0], 0.4), (*iris[1], 0.4), (0.03, 0.02, 0.012, 0.4))
        lats = (0.16, 0.34, 0.62, 1.0)
        for i in range(R):
            lat = (math.pi * 0.5) * lats[i]
            for k in range(S):
                lon = 2 * math.pi * k / S
                verts.append(c + r * (math.cos(lat) * n + math.sin(lat) * (math.cos(lon) * u * 1.2 + math.sin(lon) * v)))
                cols.append(ring_col[i])
        for k in range(S):
            a, b = 1 + k, 1 + (k + 1) % S
            faces.append((0, a, b) if sign > 0 else (0, b, a))
        for i in range(R - 1):
            for k in range(S):
                a, b = 1 + i * S + k, 1 + i * S + (k + 1) % S
                faces.append((a, a + S, b + S, b) if sign > 0 else (a, b, b + S, a + S))
        out.append(mk.obj('Eye' + sfx, verts, faces, cols, 'head'))
        # the lids: two bands of dark skin over the ball, the upper heavy, the lower a rim: an almond, slanted
        up = np.array((0.0, 1.0, 0.0))
        turn = 1.0 if (v @ up) > 0 else -1.0
        verts, faces = [], []
        S = 8
        for cover, half in ((0.50, turn), (0.80, -turn)):
            base = len(verts)
            for k in range(S + 1):
                lon = math.pi * k / S
                pinch = 0.25 + 0.75 * math.sin(lon)
                way = math.cos(lon) * u * 1.3 + math.sin(lon) * v * half
                lat0 = math.pi * 0.5 * (1 - (1 - cover) * pinch)
                for lat, rr in ((lat0, r * 1.06), (math.pi * 0.5, r * 1.16)):
                    verts.append(c + rr * (math.cos(lat) * n + math.sin(lat) * way))
            for k in range(S):
                a, b = base + k * 2, base + k * 2 + 2
                faces.append((a, a + 1, b + 1, b) if sign * half > 0 else (a, b, b + 1, a + 1))
        out.append(mk.obj('EyeLid' + sfx, verts, faces, LID, 'head'))
    return out


def nose(mk):
    c, r = A.NOSE['at'], A.NOSE['r']
    verts, faces = ball(c, r, n=7, m=12)
    verts = np.array(verts)
    if A.NOSE.get('kind') == 'disc':
        # a pig's disc: a flat plate across the snout's end, a little wider than the snout, its rim rounded,
        # two nostrils in its face; it leans back toward its top
        verts[:, 2] = np.minimum(verts[:, 2], c[2] + r[2] * 0.55)
        verts[:, 2] -= (verts[:, 1] - c[1]) * A.NOSE.get('lean', 0.25)
        for s in (1, -1):
            d = np.linalg.norm((verts - np.array((s * r[0] * 0.42, c[1] + r[1] * 0.05, c[2] + r[2] * 0.55))) / np.array((r[0] * 0.28, r[1] * 0.34, r[2] * 1.5)), axis=1)
            verts[:, 2] -= np.clip(1 - d, 0, 1) ** 2 * r[2] * 0.9
        return [mk.obj('Nose', verts, faces, A.NOSE.get('colour', WET_BLACK), 'head')]
    # flat behind (it sits on the muzzle's end), the nostrils dented in at each side of its front
    verts[:, 2] = np.maximum(verts[:, 2], c[2] - r[2] * 0.5)
    # a pad, not a ball: flat on top where it carries on the bridge, its face blunt and leaning back to the lip
    verts[:, 1] = np.minimum(verts[:, 1], c[1] + r[1] * 0.78)
    verts[:, 2] = np.minimum(verts[:, 2], c[2] + r[2] * (0.80 + 0.35 * (verts[:, 1] - c[1]) / r[1]).clip(0.5, 1.0))
    verts[:, 0] *= 0.8 + 0.2 * ((verts[:, 1] - (c[1] - r[1])) / (2 * r[1])).clip(0, 1)
    for s in (1, -1):
        d = np.linalg.norm((verts - np.array((s * r[0] * 0.55, c[1] - r[1] * 0.1, c[2] + r[2] * 0.75))) / np.array((r[0] * 0.42, r[1] * 0.5, r[2] * 0.6)), axis=1)
        verts[:, 2] -= np.clip(1 - d, 0, 1) ** 2 * r[2] * 0.55
    return [mk.obj('Nose', verts, faces, A.NOSE.get('colour', WET_BLACK), 'head')]


# ---------------------------------------------------------------- the lower jaw, the teeth, the tongue
def jaw(mk):
    out = []
    J = A.JAW
    S = 10
    verts, uvs, faces = [], [], []
    # a ring from the top's middle round under the chin and back: the top is the mouth's floor (a part of its own)
    for i, (z, top, bot, hw) in enumerate(J):
        cy, ry = (top + bot) / 2, (top - bot) / 2
        for k in range(S + 1):
            # left edge of the lip at k = 0, the chin's keel at the middle, the right edge at k = S
            t = k / S
            ang = math.pi * t                                 # 0 left, pi right
            x = math.cos(ang) * hw
            y = top - math.sin(ang) ** 0.8 * (top - bot)
            verts.append((x, y, z))
            uvs.append(in_rect(UV_JAW, 0.02 + 0.9 * i / (len(J) - 1), 0.03 + 0.94 * t))
    faces += grid_faces(len(J), S + 1, 0)
    # the chin: closed forward
    z, top, bot, hw = J[-1]
    tip = len(verts)
    verts.append((0.0, (top * 0.65 + bot * 0.35), z + 0.012))
    uvs.append(in_rect(UV_JAW, 0.98, 0.5))
    base = (len(J) - 1) * (S + 1)
    faces += [(base + k, base + k + 1, tip) for k in range(S)]
    out.append(mk.obj('Jaw', verts, faces, HIDE, 'jaw', uvs))
    # the mouth's floor: gums from lip to lip, the tongue lying on it
    verts, faces = [], []
    for i, (z, top, bot, hw) in enumerate(J):
        for s in (-1, -0.5, 0, 0.5, 1):
            verts.append((s * hw * 0.98, top - 0.001 - 0.004 * (1 - s * s), z))
    faces += grid_faces(len(J), 5, 0, flip=True)
    out.append(mk.obj('Gum', verts, faces, GUM, 'jaw'))
    z0, z1 = J[1][0] - 0.02, J[-1][0] - 0.012
    tv, tf = ball((0.0, J[2][1] + 0.001, (z0 + z1) / 2), (J[3][3] * 0.62, 0.006, (z1 - z0) / 2), n=5, m=10)
    out.append(mk.obj('Tongue', tv, tf, TONGUE, 'jaw'))
    # teeth. Lower: the canines, the cutting teeth between them, the cheek teeth. Upper: the same, hanging from the
    # muzzle's under side inside the lip.
    lower, upper = [], []
    # a grazer (TEETH = 'grazer') has no fangs and no upper front teeth (she crops against a pad), and her cheek
    # teeth are low
    grazer = getattr(A, 'TEETH', '') == 'grazer'
    zc, topc, _, hwc = J[-1]
    ztip = zc + 0.004
    lip = lambda z: np.interp(z, [s[0][1] for s in A.HULL[-4:]], [s[1][0] for s in A.HULL[-4:]])
    width = lambda z: np.interp(z, [s[0][1] for s in A.HULL[-4:]], [s[2] for s in A.HULL[-4:]])
    for s in (1, -1):
        zu = zc - 0.022
        xu = min(width(zu) * 0.62, hwc * 0.84)
        if not grazer:
            lower.append(cone((s * hwc * 0.66, topc - 0.004, zc - 0.006), (s * hwc * 0.70, topc + 0.016, zc - 0.002), 0.0042))
            upper.append(cone((s * xu, lip(zu) + 0.010, zu), (s * xu * 1.03, lip(zu) - 0.012, zu + 0.003), 0.0048))
        # cheek teeth: a run of small points each side, the largest near the corner of the mouth
        for k in range(5):
            t = k / 4
            z = J[1][0] + (J[3][0] - J[1][0]) * t + 0.01
            hw = np.interp(z, [j[0] for j in J], [j[3] for j in J])
            top = np.interp(z, [j[0] for j in J], [j[1] for j in J])
            h = (0.009 - 0.004 * t) * (0.45 if grazer else 1.0)
            lower.append(cone((s * hw * 0.74, top - 0.004, z), (s * hw * 0.74, top + h - 0.002, z + 0.001), 0.0042, m=4, squash=1.7))
            zu = z + 0.008
            xu = min(width(zu) * 0.66, hw * 0.70)
            upper.append(cone((s * xu, lip(zu) + 0.006, zu), (s * xu, lip(zu) - h * 0.8 + 0.002, zu + 0.001), 0.0046, m=4, squash=1.7))
    for k in range(6):
        x = (k - 2.5) * hwc * 0.22
        lower.append(cone((x, topc - 0.001, ztip - 0.002 - 0.004 * abs(k - 2.5) / 2.5), (x, topc + 0.007, ztip - 0.004 * abs(k - 2.5) / 2.5), 0.0022, m=4))
        zu = zc + 0.002
        if not grazer:
            upper.append(cone((x * 1.25, lip(zu) + 0.003, zu - 0.004 * abs(k - 2.5) / 2.5), (x * 1.25, lip(zu) - 0.007, zu + 0.001 - 0.004 * abs(k - 2.5) / 2.5), 0.0026, m=4))
    # a boar's tusks: the lower ones stand up out of the jaw past the lip, the upper ones curl out over them
    for base, tip, r in getattr(A, 'TUSKS', {}).get('lower', ()):
        for s in (1, -1):
            lower.append(cone((s * base[0], base[1], base[2]), (s * tip[0], tip[1], tip[2]), r, m=6))
    for base, tip, r in getattr(A, 'TUSKS', {}).get('upper', ()):
        for s in (1, -1):
            upper.append(cone((s * base[0], base[1], base[2]), (s * tip[0], tip[1], tip[2]), r, m=6))
    for name, group, bone in (('TeethLower', lower, 'jaw'), ('TeethUpper', upper, 'head')):
        verts, faces = [], []
        for cv, cf in group:
            at = len(verts)
            verts += [tuple(v) for v in cv]
            faces += [tuple(i + at for i in f) for f in cf]
        out.append(mk.obj(name, verts, faces, TOOTH, bone))
    return out


# ---------------------------------------------------------------- the tail
def tail_path():
    pts = [np.array((0.0, y, z)) for (y, z), _ in A.TAIL]
    rad = [r for _, r in A.TAIL]
    return pts, rad


def tail(mk):
    pts, rad = tail_path()
    seg = [np.linalg.norm(b - a) for a, b in zip(pts[:-1], pts[1:])]
    cum = np.concatenate([[0], np.cumsum(seg)])
    L = cum[-1]
    S, N = 10, 14
    verts, uvs, faces = [], [], []
    for i in range(N + 1):
        s = L * i / N
        k = min(len(seg) - 1, int(np.searchsorted(cum, s, side='right') - 1))
        t = (s - cum[k]) / seg[k]
        c = pts[k] + (pts[k + 1] - pts[k]) * t
        r = rad[k] + (rad[k + 1] - rad[k]) * t
        d = (pts[k + 1] - pts[k]) / seg[k]
        side = np.array((1.0, 0.0, 0.0))
        back = np.cross(d, side)
        for j in range(S + 1):
            a = 2 * math.pi * j / S
            verts.append(c + (side * math.sin(a) * 0.92 + back * math.cos(a)) * r)
            uvs.append(in_rect(UV_TAIL, 0.02 + 0.96 * i / N, j / S))
    faces += grid_faces(N + 1, S + 1, 0)
    tip = len(verts)
    verts.append(pts[-1] + (pts[-1] - pts[-2]) / seg[-1] * 0.012)
    uvs.append(in_rect(UV_TAIL, 0.995, 0.5))
    faces += [((N) * (S + 1) + j, (N) * (S + 1) + j + 1, tip) for j in range(S)]
    # its root is hidden in the rump: closed there too
    root = len(verts)
    verts.append(pts[0] - (pts[1] - pts[0]) / seg[0] * 0.01)
    uvs.append(in_rect(UV_TAIL, 0.005, 0.5))
    faces += [(j + 1, j, root) for j in range(S)]
    verts = np.array(verts)
    W = rig.chain(['spine1', 'tail1', 'tail2', 'tail3', 'tail4'], verts, soft=0.3)
    o = mk.obj('Tail', verts, faces, (1.0, getattr(A, 'TAIL_UNDER', 1.0), 0.0, 1.0), W, uvs)
    # the seam: the ring's first and last places are one place with two texture places
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=1e-5)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    o.select_set(False)
    return [o]


# ---------------------------------------------------------------- claws
def claws(mk):
    if getattr(A, 'FEET', 'paws') == 'hooves':
        return hooves(mk)
    if getattr(A, 'FEET', 'paws') == 'soft':
        return []                                                        # a cat's claws are drawn in
    out = []
    for kind, table in (('f', A.FORE), ('h', A.HIND)):
        y, zf, zb, xc, wo, wi, e = table[-2]
        fwd = 1 if kind == 'f' else 1
        for sfx, sign in (('_L', 1), ('_R', -1)):
            verts, faces = [], []
            for dx, back in ((-0.026, 0.012), (-0.009, 0.0), (0.009, 0.0), (0.026, 0.012)):
                x = sign * (xc + dx)
                cv, cf = cone((x, 0.017, zf - back - 0.006), (x, 0.004, zf - back + 0.016), 0.0045, m=5)
                at = len(verts)
                verts += [tuple(v) for v in cv]
                faces += [tuple(i + at for i in f) for f in cf]
            out.append(mk.obj('Claws_' + kind + sfx, verts, faces, CLAW, 'foot_' + kind + sfx))
    return out


def hooves(mk):
    """A cloven foot: two toes of horn over the foot's end, each a wedge wider at the ground and pointed forward, and
    two dew claws behind the fetlock."""
    out = []
    for kind, table in (('f', A.FORE), ('h', A.HIND)):
        y, zf, zb, xc, wo, wi, e = table[-2]
        top = table[-4][0]
        for sfx, sign in (('_L', 1), ('_R', -1)):
            verts, faces = [], []
            for side, w in ((1, wo), (-1, wi)):
                at = len(verts)
                # a toe from the cleft (the foot's middle) out to its side: six places round it, at the coronet and on the ground
                for yy, grow, fwd in ((top, 0.90, -0.002), (0.0, 1.04, 0.010)):
                    x0, x1 = xc + side * 0.003, xc + side * w * grow
                    xm = (x0 + x1) / 2
                    zF, zB = zf + fwd, zb + (zf - zb) * 0.30
                    ring = [(xm, zF), (x1, zF - (zF - zB) * 0.30), (x1, zB + 0.004), (xm, zB), (x0, zB + 0.004), (x0, zF - (zF - zB) * 0.22)]
                    verts += [(sign * px, yy, pz) for px, pz in ring]
                flip = (side * sign) < 0
                for k in range(6):
                    a, b = at + k, at + (k + 1) % 6
                    faces.append((a, a + 6, b + 6, b) if flip else (a, b, b + 6, a + 6))
                # the toe's top is under the hair of the coronet; its sole is on the ground
            for dx in (-0.016, 0.016):
                cv, cf = cone((sign * (xc + dx), top + 0.030, zb + 0.004), (sign * (xc + dx * 1.2), top + 0.004, zb - 0.014), 0.009, m=5)
                at = len(verts)
                verts += [tuple(v) for v in cv]
                faces += [tuple(i + at for i in f) for f in cf]
            out.append(mk.obj('Claws_' + kind + sfx, verts, faces, getattr(A, 'HORN', CLAW), 'foot_' + kind + sfx))
    return out


# ---------------------------------------------------------------- antlers
def tube(run, m=6):
    """A branch of horn: rings of m places round a run of (place, radius), drawn to a point at its last place."""
    pts = [np.array(p, dtype=float) for p, _ in run]
    verts, faces = [], []
    for i, (_, r) in enumerate(run[:-1]):
        d = pts[i + 1] - pts[max(i - 1, 0)]
        d /= np.linalg.norm(d)
        u = np.cross(d, (1.0, 0.0, 0.0))
        if np.linalg.norm(u) < 1e-3:
            u = np.cross(d, (0.0, 0.0, 1.0))
        u /= np.linalg.norm(u)
        v = np.cross(d, u)
        for k in range(m):
            a = 2 * math.pi * k / m
            verts.append(pts[i] + (u * math.cos(a) + v * math.sin(a)) * r)
    rings = len(run) - 1
    faces += grid_faces(rings, m, 0, wrap=True)
    verts.append(pts[-1])
    faces += [((rings - 1) * m + k, (rings - 1) * m + (k + 1) % m, rings * m) for k in range(m)]
    return verts, faces


def antlers(mk):
    """A stag's antlers (ANTLERS: runs of (place, radius), the left one's): horn on the head's bone, dark at the
    root and worn pale at the points."""
    spec = getattr(A, 'ANTLERS', None)
    if not spec:
        return []
    out = []
    base = np.array(spec['colour'], dtype=float)
    tip = np.array(tuple(spec.get('tip', (0.55, 0.47, 0.34))) + (base[3],))
    for sfx, sign in (('_L', 1), ('_R', -1)):
        verts, faces, mask = [], [], []
        for run in spec['runs']:
            tv, tf = tube([((sign * p[0], p[1], p[2]), r) for p, r in run])
            at = len(verts)
            rings = len(run) - 1
            verts += [tuple(v) for v in tv]
            faces += [tuple(i + at for i in f) for f in tf]
            for i in range(len(tv)):
                t = min(1.0, (i // 6) / max(1, rings)) ** 2.5
                mask.append(tuple(base + (tip - base) * t))
        out.append(mk.obj('Antler' + sfx, verts, faces, np.array(mask), 'head'))
    return out


def beard(mk):
    """A goat's beard (BEARD: one run of (place, radius) down his middle): a dark tuft on the jaw's bone."""
    spec = getattr(A, 'BEARD', None)
    if not spec:
        return []
    tv, tf = tube(spec['run'])
    return [mk.obj('Beard', [tuple(v) for v in tv], [tuple(f) for f in tf], np.tile(np.array(spec['colour'], dtype=float), (len(tv), 1)), 'jaw')]


# ---------------------------------------------------------------- fur
# a lock this long or longer is the full, shaggy lock; one half as long lies as close hair (a card's own mask says which)
SHAGGY = 0.052


def sleek_of(L):
    return float(min(1.0, max(0.0, (SHAGGY - L) / (SHAGGY * 0.5))))


def fur(mk, tail_obj, level='near'):
    """Cards of fur rooted over the hide and the tail. level: 'near' all of them, 'mid' a third of them and wider."""
    rng = np.random.default_rng(5)
    cover, widen, two = dict(near=(float(os.environ.get('BEAST_FUR', getattr(A, 'FUR_COVER', 1.72))), 1.0, True), mid=(0.8 * getattr(A, 'FUR_COVER', 1.72) / 1.72, 1.6, False))[level]
    bend = getattr(A, 'FUR_BEND', 0.05)
    GRIZZLE = getattr(A, 'FUR_GRIZZLE', True)
    tiles = FUR_COLS * FUR_ROWS
    verts, uvs, roots, faces, masks, norms = [], [], [], [], [], []

    def card(p, n, flow, L, lift, uv_root, wide):
        sleek = sleek_of(L)
        f = flow - n * (flow @ n)
        fl = np.linalg.norm(f)
        if fl < 1e-4:
            return
        f /= fl
        la = math.radians(lift)
        d = f * math.cos(la) + n * math.sin(la)
        a = np.cross(n, f)
        a /= np.linalg.norm(a)
        # each lock is turned a little off the way the coat lies
        yaw = rng.uniform(-0.35, 0.35)
        d, a = d * math.cos(yaw) + a * math.sin(yaw), a * math.cos(yaw) - (f * math.cos(la)) * math.sin(yaw)
        a /= np.linalg.norm(a)
        w = L * wide * rng.uniform(0.85, 1.2)
        L = L * rng.uniform(0.8, 1.25)
        tile = int(rng.integers(0, tiles))
        tu, tv = tile % FUR_COLS, tile // FUR_COLS
        flip = rng.random() < 0.5
        own = float(rng.random())
        if not GRIZZLE:
            # (the game paints pale bands near the tips of the locks numbered over 0.45: this coat has none)
            own *= 0.44
        rows = 3 if (two and L > bend) else 2
        at = len(verts)
        root = p + n * 0.003 - d * L * 0.12
        for r in range(rows):
            t = r / (rows - 1)
            # the lock bows out and its tip falls back to the coat
            c = root + d * L * 1.12 * t + n * (0.18 * L * math.sin(math.pi * t) * 0.6 - 0.10 * L * t * t)
            ww = w * (1.0 - 0.12 * t)
            for s in (-1, 1):
                verts.append(c + a * ww / 2 * s)
                u = (tu + (0.5 + 0.47 * (s if not flip else -s))) / FUR_COLS
                # v up as Blender has it: the root at the tile's top
                uvs.append((u, 1 - (tv + 0.02 + 0.96 * t) / FUR_ROWS))
                roots.append(uv_root)
                masks.append((t, own, sleek, 0.8))
                nn = n + d * 0.35 * t
                norms.append(nn / np.linalg.norm(nn))
        faces.extend(grid_faces(rows, 2, at))

    under = np.zeros(len(mk.body.data.vertices))
    for obj, surf, kind in ((mk.body, mk.surf, 'hide'), (tail_obj, Surf(tail_obj), 'tail')):
        me = obj.data
        sheet_of = None
        if kind == 'hide':
            sheet_of = np.zeros(len(me.polygons), dtype=np.int32)
            me.attributes['sheet'].data.foreach_get('value', sheet_of)
        pts, rad = tail_path()
        for fi, poly in enumerate(me.polygons):
            vs = [surf.co[v] for v in poly.vertices]
            c = poly.center
            pc, nc = np.array(G(c)), np.array(G(poly.normal))
            if kind == 'hide':
                rule = C.fur_rule(pc, nc, int(sheet_of[fi]))
            else:
                k = int(np.argmin([np.linalg.norm(pc - q) for q in pts]))
                t = k / (len(pts) - 1)
                along = pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]
                rule = C.brush(t, along / np.linalg.norm(along))
            if rule is None:
                continue
            L, lift, thick, flow, wide = rule
            wide = wide * widen
            if kind == 'hide':
                under[list(poly.vertices)] = np.maximum(under[list(poly.vertices)], 1 - sleek_of(L))
            want = poly.area * cover * thick / (L * L * wide)
            count = int(want) + (1 if rng.random() < want - int(want) else 0)
            for _ in range(count):
                # a place in the face: a blend of its corners
                wts = rng.dirichlet(np.ones(len(vs)))
                loc = Vector((0, 0, 0))
                for wv, v in zip(wts, vs):
                    loc += v * float(wv)
                loc2, nor, face, _ = surf.bvh.find_nearest(loc)
                card(np.array(G(loc2)), np.array(G(nor)), np.array(flow, dtype=float), L, lift, surf.uv_at(face, loc2), wide)
    if level == 'near':
        # the hide says how deep it lies under its coat (its mask's green): the roots of long locks are in their shade
        dump.set_mask(mk.body, np.stack([np.ones(len(under)), under, np.zeros(len(under)), np.ones(len(under))], axis=1))
    if not verts:
        return []
    verts = np.array(verts)
    W = np.stack([mk.lend.at(tuple(v)) for v in verts[::2]])
    W = np.repeat(W, 2, axis=0)
    # a lock on the tail follows the tail
    pts, _ = tail_path()
    on_tail = (verts[:, 2] < pts[0][2] + 0.01) & (np.abs(verts[:, 0]) < 0.16) & (verts[:, 1] < pts[0][1] + 0.03) & \
        (np.array([min(np.linalg.norm(v - q) for q in pts) for v in verts]) < 0.10)
    if on_tail.any():
        W[on_tail] = rig.chain(['spine1', 'tail1', 'tail2', 'tail3', 'tail4'], verts[on_tail], soft=0.3)
    return [mk.obj('Fur', verts, faces, masks, W, uvs, root=roots, normals=norms)]


def build(body, X, W, level='near'):
    mk = Maker(body, X, W)
    made = eyes(mk) + nose(mk) + jaw(mk)
    t = tail(mk)
    made += t + claws(mk) + beard(mk) + antlers(mk)
    made += fur(mk, t[0], level)
    return made
