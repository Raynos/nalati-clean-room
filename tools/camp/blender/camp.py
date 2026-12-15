# The camp's built things, by script (docs/REMASTER-ZONE.md, thing 10): the felt yurt (closed, and in summer with its
# lower felt rolled up over the reed screen), the corral's posts, rails and lashings, the fold's wattle hurdles and
# stakes, the two-wheeled arba, the carved balbal, and a hollowed-log trough; and a yurt struck (its roof poles in a
# sheaf, the crown ring, the door, the folded lattice and the rolled felts), for the morning a camp moves.
#   /opt/homebrew/bin/blender -b --python tools/camp/blender/camp.py -- <out.bin> [--blend <file.blend>]
# Each piece is written at two levels (near: the desktop's; lite: the phone's, fewer segments, the same thing) into
# one binary file the game reads (src/world/camp-kit.ts):
#   4 bytes: the header's length; the header (JSON): for each mesh its name, level, counts and offsets;
#   then for each mesh: positions (float32 xyz), normals (float32 xyz), uv (float32, metres along the surface),
#   colour (uint8 rgba), indices (uint32).
# Colour: r how open the place is to the sky (1 open, 0 shut in), g the material (an index, below), b the material's
# own wear: on felt how far the ground's dirt has climbed it, on wood and stone how far it is an edge that stands out.
# Built in the game's frame: y up, a yurt's door facing +z, a rail and a hurdle running along +x from 0.
import json
import math
import os
import random
import re
import struct
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = ARGS[0] if ARGS else '/tmp/camp.bin'
BLEND = ARGS[ARGS.index('--blend') + 1] if '--blend' in ARGS else ''

# the materials (the game's camp-kit.ts reads the same numbers; PATTERN is the ornament band, painted in the band's
# colour)
FELT, ROOF, BAND, BAND2, WOOD, WOOD_D, ROPE, DOOR, OCHRE, DARK, STONE, REED, IRON, LAMP, STRAW, WATER, PATTERN = range(17)

TAU = math.tau


def say(*a):
    print('[camp]', *a, flush=True)


class Mesh:
    """Faces with a material and a uv per corner; a wear value per vertex (None: worked out from the shape)."""

    def __init__(self):
        self.v = []
        self.wear = []
        self.f = []

    def vert(self, p, wear=None):
        self.v.append(Vector(p))
        self.wear.append(wear)
        return len(self.v) - 1

    def face(self, ids, mat, uvs):
        self.f.append((tuple(ids), mat, tuple(tuple(u) for u in uvs)))

    def grid(self, P, nu, nv, mat, uv=None, wear=None, closed_u=False, both=False):
        """A surface P(u, v), u and v in 0..1, cross(dP/du, dP/dv) facing out. uv(u, v) in metres."""
        cols = nu if closed_u else nu + 1
        ids = [[self.vert(P(i / nu, j / nv), wear(i / nu, j / nv) if wear else None) for i in range(cols)] for j in range(nv + 1)]
        for j in range(nv):
            for i in range(nu):
                i1 = (i + 1) % cols if closed_u else i + 1
                u0, u1, v0, v1 = i / nu, (i + 1) / nu, j / nv, (j + 1) / nv
                q = [ids[j][i], ids[j][i1], ids[j + 1][i1], ids[j + 1][i]]
                t = [uv(u0, v0), uv(u1, v0), uv(u1, v1), uv(u0, v1)] if uv else [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
                self.face(q, mat, t)
                if both:
                    self.face(q[::-1], mat, t[::-1])
        return ids

    def cap(self, ring, mat, flip=False, uvs=None):
        ids = ring[::-1] if flip else ring
        self.face(ids, mat, uvs or [(self.v[i].x, self.v[i].z) for i in ids])

    def tube(self, pts, r, sides, mat, caps=True, wear=None, twist=0.0):
        """A tube along a polyline; r a number or a list (one per point). uv: around in metres, along in metres."""
        n = len(pts)
        pts = [Vector(p) for p in pts]
        rs = r if isinstance(r, list) else [r] * n
        T = []
        for i in range(n):
            a = pts[max(0, i - 1)]
            b = pts[min(n - 1, i + 1)]
            T.append((b - a).normalized())
        up = Vector((0, 1, 0)) if abs(T[0].y) < 0.9 else Vector((1, 0, 0))
        N = T[0].cross(up).normalized()
        frames = []
        for i in range(n):
            # carry the frame along (parallel transport), so a bent tube does not twist
            N = (N - T[i] * N.dot(T[i])).normalized()
            B = T[i].cross(N)
            frames.append((N, B))
        L = [0.0]
        for i in range(1, n):
            L.append(L[-1] + (pts[i] - pts[i - 1]).length)
        rings = []
        for i in range(n):
            Nn, Bb = frames[i]
            ring = []
            for s in range(sides):
                t = s / sides * TAU + twist * L[i]
                ring.append(self.vert(pts[i] + (Nn * math.cos(t) + Bb * math.sin(t)) * rs[i], wear))
            rings.append(ring)
        circ = TAU * max(rs)
        for i in range(n - 1):
            for s in range(sides):
                s1 = (s + 1) % sides
                u0, u1 = s / sides * circ, (s + 1) / sides * circ
                self.face([rings[i][s], rings[i][s1], rings[i + 1][s1], rings[i + 1][s]], mat, [(u0, L[i]), (u1, L[i]), (u1, L[i + 1]), (u0, L[i + 1])])
        if caps:
            self.cap(rings[0], mat, flip=True, uvs=[(0, 0)] * sides)
            self.cap(rings[-1], mat, uvs=[(0, L[-1])] * sides)
        return rings

    def box(self, c, size, mat, rot=(0, 0, 0), wear=None):
        c = Vector(c)
        hx, hy, hz = size[0] / 2, size[1] / 2, size[2] / 2
        R = Euler(rot, 'ZYX').to_matrix()
        corners = {}
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    corners[(sx, sy, sz)] = self.vert(c + R @ Vector((sx * hx, sy * hy, sz * hz)), wear)
        # each face: its corners counter-clockwise seen from outside, and the uv axes in metres
        F = [
            ((1, -1, -1), (1, 1, -1), (1, 1, 1), (1, -1, 1), size[2], size[1]),
            ((-1, -1, 1), (-1, 1, 1), (-1, 1, -1), (-1, -1, -1), size[2], size[1]),
            ((-1, 1, -1), (-1, 1, 1), (1, 1, 1), (1, 1, -1), size[0], size[2]),
            ((-1, -1, 1), (-1, -1, -1), (1, -1, -1), (1, -1, 1), size[0], size[2]),
            ((-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1), size[0], size[1]),
            ((1, -1, -1), (-1, -1, -1), (-1, 1, -1), (1, 1, -1), size[0], size[1]),
        ]
        for a, b, cc, d, w, h in F:
            self.face([corners[a], corners[b], corners[cc], corners[d]], mat, [(0, 0), (w, 0), (w, h), (0, h)])

    def torus(self, c, R, r, nu, nv, mat, a0=0.0, a1=TAU, axis='y', wear=None):
        c = Vector(c)
        closed = abs(a1 - a0 - TAU) < 1e-6

        def P(u, v):
            a = a0 + (a1 - a0) * u
            t = v * TAU
            rr = R + r * math.cos(t)
            if axis == 'y':
                return c + Vector((math.sin(a) * rr, r * math.sin(t), math.cos(a) * rr))
            return c + Vector((r * math.sin(t), math.sin(a) * rr, math.cos(a) * rr))

        # (u round the ring, v round the tube: outward when v runs the other way about)
        wf = (lambda u, v: wear) if wear is not None and not callable(wear) else wear
        return self.grid(lambda u, v: P(u, 1 - v), nu, nv, mat, uv=lambda u, v: ((a1 - a0) * u * R, v * TAU * r), wear=wf, closed_u=closed)

    def lathe(self, prof, a0, a1, nu, mat, rfn=None, uvy=None, wear=None):
        """A surface of revolution through the profile [(r, y)] bottom to top, between angles a0..a1 (a 0 is +z)."""
        closed = abs(a1 - a0 - TAU) < 1e-6
        n = len(prof) - 1

        def P(u, v):
            k = min(n - 1, int(v * n))
            f = v * n - k
            r = prof[k][0] + (prof[k + 1][0] - prof[k][0]) * f
            y = prof[k][1] + (prof[k + 1][1] - prof[k][1]) * f
            a = a0 + (a1 - a0) * u
            if rfn:
                r, y = rfn(a, r, y)
            return Vector((math.sin(a) * r, y, math.cos(a) * r))

        rows = []
        # one grid row per profile point (v at each point exactly)
        cols = nu if closed else nu + 1
        for j in range(n + 1):
            v = j / n
            rows.append([self.vert(P(i / nu, v), wear(a0 + (a1 - a0) * i / nu, prof[j][1]) if wear else None) for i in range(cols)])
        for j in range(n):
            for i in range(nu):
                i1 = (i + 1) % cols if closed else i + 1
                aa0 = (a0 + (a1 - a0) * i / nu) * prof[j][0]
                aa1 = (a0 + (a1 - a0) * (i + 1) / nu) * prof[j][0]
                y0 = uvy(prof[j][1]) if uvy else prof[j][1]
                y1 = uvy(prof[j + 1][1]) if uvy else prof[j + 1][1]
                self.face([rows[j][i], rows[j][i1], rows[j + 1][i1], rows[j + 1][i]], mat, [(aa0, y0), (aa1, y0), (aa1, y1), (aa0, y1)])
        return rows

    def add(self, o, M):
        """Another mesh's faces, placed by a matrix (a thing built lying or standing square, then leant where it goes)."""
        base = len(self.v)
        for p, w in zip(o.v, o.wear):
            self.v.append(M @ p)
            self.wear.append(w)
        for ids, mat, uvs in o.f:
            self.f.append((tuple(base + i for i in ids), mat, uvs))


# ------------------------------------------------------------------------------------------------------------ the yurt

R = 3.0  # the reference radius: the game scales a yurt by its own radius / 3
WH = 1.62  # the wall's height
RISE = R * 0.56
CR = R * 0.2


def roof_r(t):
    return R * 1.05 + (CR * 1.2 - R * 1.05) * t


def roof_y(t):
    return WH + 0.1 + RISE * t ** 0.82


def yurt(summer, D):
    m = Mesh()
    gap = math.asin(0.64 / R)
    N = max(32, int(96 * D))
    a0, a1 = gap, TAU - gap

    def bulge(a, r, y):
        return r * (1 + 0.012 * math.sin(math.pi * min(1.0, max(0.0, y / WH)))), y

    dirt = lambda a, y: max(0.0, min(1.0, 1.0 - y / 0.32))
    low = 0.58 if summer else 0.0
    prof = [(R, low), (R, low + 0.2), (R, 0.9), (R, 1.25), (R, WH - 0.4), (R, WH)] if not summer else [(R, low), (R, 0.9), (R, 1.25), (R, WH - 0.4), (R, WH)]
    if not summer:
        prof.insert(1, (R, 0.08))
    m.lathe(prof, a0, a1, N, FELT, rfn=bulge, wear=dirt)
    if summer:
        # the felt rolled up and tied, and under it the reed screen wound with patterned wool, the lattice behind
        m.torus((0, low + 0.02, 0), R + 0.06, 0.075, N, 6 if D < 1 else 8, FELT, a0, a1, wear=0.15)
        m.lathe([(R - 0.015, -0.02), (R - 0.015, low + 0.04)], a0, a1, N, REED)
    # the lashing belts
    for by in ([1.02] if summer else [0.52, 1.02]):
        pts = [(math.sin(a) * (R * 1.012 + 0.02), by, math.cos(a) * (R * 1.012 + 0.02)) for a in np.linspace(a0, a1, N + 1)]
        m.tube(pts, 0.019, 5 if D < 1 else 6, ROPE, caps=True)
    # the ornament band (its pattern is painted: the uv's v runs 0..1 up it) and its two edge cords
    yb0, yb1 = WH - 0.4, WH - 0.06
    rb = R * 1.008 + 0.014
    m.lathe([(rb, yb0), (rb, yb1)], a0, a1, N, PATTERN, uvy=lambda y: (y - yb0) / (yb1 - yb0))
    for yy in (yb0 - 0.006, yb1 + 0.006):
        pts = [(math.sin(a) * (rb + 0.004), yy, math.cos(a) * (rb + 0.004)) for a in np.linspace(a0, a1, N + 1)]
        m.tube(pts, 0.013, 4, BAND2, caps=True)
    # the eave's valance, scalloped, in the band's colour, both faces
    S = N * 2
    rv = R * 1.065

    def valance(u, v):
        a = u * TAU
        ybot = WH - 0.12 - 0.05 * abs(math.sin(a * 21))
        return Vector((math.sin(a) * rv, ybot + (WH + 0.11 - ybot) * v, math.cos(a) * rv))

    m.grid(valance, S, 1, BAND, uv=lambda u, v: (u * TAU * rv, v), closed_u=True, both=True)
    # the roof: felt over the poles, sagging between them
    P = 60 if D >= 1 else 0
    ts = [0, 0.08, 0.18, 0.3, 0.44, 0.58, 0.72, 0.86, 1.0] if D >= 1 else [0, 0.25, 0.5, 0.75, 1.0]
    NU = 2 * P if P else N

    def roof(u, v):
        k = min(len(ts) - 2, int(v * (len(ts) - 1)))
        f = v * (len(ts) - 1) - k
        t = ts[k] + (ts[k + 1] - ts[k]) * f
        a = u * TAU
        r = roof_r(t)
        y = roof_y(t)
        if P:
            sag = math.sin(math.pi * ((a * P / TAU) % 1.0)) ** 2 * math.sin(math.pi * min(1.0, t * 1.15)) * 0.035
            y -= sag
            r -= sag * 0.4
        return Vector((math.sin(a) * r, y, math.cos(a) * r))

    m.grid(roof, NU, (len(ts) - 1) * 2 if D >= 1 else len(ts) - 1, ROOF, uv=lambda u, v: (u * TAU * R, v * 2.6), closed_u=True)
    # the crown: its wooden ring, the bent bars across it, dark inside (the hearth shows in it after dark)
    top = roof_y(1.0) + 0.02
    m.torus((0, top, 0), CR * 1.12, 0.07, 24 if D >= 1 else 14, 6, WOOD_D)
    rr = CR * 1.12
    for axis in (0, 1):
        for o in (-0.24, 0.0, 0.24):
            h = math.sqrt(max(0.0, rr * rr - o * o))
            pts = []
            for i in range(9):
                s = -h + 2 * h * i / 8
                yy = top + 0.03 + 0.17 * (1 - (s / h) ** 2)
                pts.append((s, yy, o) if axis == 0 else (o, yy, s))
            m.tube(pts, 0.03, 5, WOOD_D)
    disc = [m.vert((math.sin(a) * rr * 0.98, top - 0.06, math.cos(a) * rr * 0.98)) for a in np.linspace(0, TAU, 19)[:-1]]
    m.cap(disc, DARK, flip=False)
    # the smoke-hole felt drawn half across, a rope from its corner
    def flap(u, v):
        x = -1.05 + 1.35 * u
        z = -1.0 + 2.0 * v
        d = math.hypot(x, z)
        t = max(0.0, min(1.0, (R * 1.05 - d) / (R * 1.05 - CR * 1.2)))
        y = max(roof_y(t) + 0.035, top + 0.12 - 0.07 * d * d) if d > CR * 1.2 else top + 0.12 - 0.07 * d * d
        return Vector((x, y, z))

    m.grid(lambda u, v: flap(u, 1 - v), 8 if D >= 1 else 4, 8 if D >= 1 else 4, ROOF, uv=lambda u, v: (u * 1.35, v * 2.0), both=True)
    # the ropes over the roof and down the wall to their pegs
    for k in range(12 if D >= 1 else 8):
        a = k / (12 if D >= 1 else 8) * TAU + 0.13
        pts = []
        for t in (1.0, 0.72, 0.44, 0.18, 0.0):
            r = roof_r(t) * 1.004
            pts.append((math.sin(a) * r, roof_y(t) + 0.03, math.cos(a) * r))
        pts.append((math.sin(a) * R * 1.075, WH - 0.04, math.cos(a) * R * 1.075))
        pts.append((math.sin(a) * (R + 0.5), 0.05, math.cos(a) * (R + 0.5)))
        m.tube(pts, 0.016, 4 if D < 1 else 5, ROPE)
        px, pz = math.sin(a) * (R + 0.56), math.cos(a) * (R + 0.56)
        m.tube([(px, -0.1, pz), (px + math.sin(a) * 0.05, 0.22, pz + math.cos(a) * 0.05)], [0.03, 0.022], 5, WOOD_D)
    # the door: a carved frame, two painted leaves with raised panels and diamonds, the felt flap rolled above it
    dz = R - 0.02
    m.box((-0.56, 0.86, dz), (0.14, 1.72, 0.24), WOOD_D)
    m.box((0.56, 0.86, dz), (0.14, 1.72, 0.24), WOOD_D)
    m.box((0, 1.76, dz), (1.36, 0.17, 0.28), WOOD_D)
    m.box((0, 1.9, dz + 0.02), (1.1, 0.08, 0.2), OCHRE)
    m.box((0, 0.05, dz), (1.2, 0.1, 0.26), WOOD_D)
    for sx in (-0.245, 0.245):
        m.box((sx, 0.88, dz + 0.05), (0.47, 1.58, 0.08), DOOR)
        for sy in (0.5, 1.22):
            m.box((sx, sy, dz + 0.095), (0.36, 0.62, 0.02), DOOR)
            m.box((sx, sy, dz + 0.11), (0.19, 0.19, 0.02), OCHRE, rot=(0, 0, math.pi / 4))
            m.box((sx, sy, dz + 0.125), (0.08, 0.08, 0.02), BAND2, rot=(0, 0, math.pi / 4))
    for c, s in (((0, 0.88, dz + 0.092), (0.022, 1.56, 0.012)), ((0, 1.655, dz + 0.092), (0.94, 0.02, 0.012)), ((0, 0.105, dz + 0.092), (0.94, 0.016, 0.012))):
        m.box(c, s, DARK)
    m.tube([(-0.66, 1.98, dz + 0.06), (0.66, 1.98, dz + 0.06)], 0.11, 8 if D >= 1 else 6, FELT, wear=0.1)
    for sx in (-0.42, 0.42):
        m.torus((sx, 1.98, dz + 0.06), 0.115, 0.012, 10, 4, BAND, axis='x')
    # the lantern on its bracket
    m.tube([(0.64, 1.62, dz + 0.12), (0.64, 1.66, dz + 0.44)], 0.014, 4, IRON)
    m.tube([(0.64, 1.4, dz + 0.42), (0.64, 1.6, dz + 0.42)], 0.07, 6, LAMP)
    m.tube([(0.64, 1.6, dz + 0.42), (0.64, 1.68, dz + 0.42)], [0.1, 0.01], 6, IRON)
    # the rug before the door
    m.box((0, 0.035, dz + 1.27), (1.5, 0.03, 2.1), BAND)
    m.box((0, 0.045, dz + 1.27), (1.2, 0.03, 1.8), FELT)
    m.box((0, 0.055, dz + 1.27), (0.7, 0.03, 1.3), BAND2)
    for i in (-1, 0, 1):
        m.box((0, 0.068, dz + 1.27 + i * 0.4), (0.3, 0.03, 0.3), OCHRE, rot=(0, math.pi / 4, 0))
    return m


# ------------------------------------------------------------------------------------------------- the yurt struck


def leant(side, out, tilt, y=0.0):
    """Where a thing leant on the sheaf stands: round it by `side`, its foot `out` m from the middle, tipped in by `tilt`."""
    return Matrix.Rotation(side, 4, 'Y') @ Matrix.Translation((0, y, out)) @ Matrix.Rotation(tilt, 4, 'X')


def struck(D):
    """A yurt down on the morning the camp moves: its roof poles stood in a sheaf and tied, the crown ring leant on
    them, the door in its frame leant on the other side, two sections of the wall's lattice folded and stood on end,
    and the felts rolled and roped beside them. In the yurt's frame: the door's side is +z."""
    rnd = random.Random(41)
    near = D >= 1
    m = Mesh()
    # ---- the roof poles: each bent a forearm above its foot, where it turned up off the wall; they cross at the tie
    n = 26 if near else 12
    tie = Vector((0.0, 2.02, 0.0))
    for i in range(n):
        a = i / n * TAU + rnd.uniform(-0.09, 0.09)
        rb = rnd.uniform(0.56, 0.8)
        out = Vector((math.sin(a), 0, math.cos(a)))
        foot = out * rb + Vector((0, -0.06, 0))
        through = tie + Vector((math.sin(a + 2.2) * 0.07, rnd.uniform(-0.06, 0.06), math.cos(a + 2.2) * 0.07))
        d = (through - foot).normalized()
        top = foot + d * rnd.uniform(2.5, 2.78)
        knee = foot + d * 0.52 + out * 0.075
        if near:
            m.tube([foot, knee, foot + d * 1.45, top], [0.027, 0.025, 0.021, 0.014], 5, WOOD)
        else:
            m.tube([foot, knee, top], [0.03, 0.027, 0.017], 3, WOOD)
    for k, yy in enumerate((2.0, 2.06) if near else (2.03,)):
        m.torus((0, yy, 0), 0.1 - 0.012 * k, 0.024, 10 if near else 6, 4 if near else 3, ROPE)
    # ---- the crown ring, its bent bars outward, leant on the sheaf on the door's side
    c = Mesh()
    rr = CR * 1.12
    c.torus((0, 0, 0), rr, 0.07, 24 if near else 14, 6 if near else 4, WOOD_D)
    for axis in (0, 1):
        for o in ((-0.24, 0.0, 0.24) if near else (0.0,)):
            h = math.sqrt(max(0.0, rr * rr - o * o))
            pts = []
            seg = 8 if near else 4
            for i in range(seg + 1):
                s = -h + 2 * h * i / seg
                yy = 0.03 + 0.17 * (1 - (s / h) ** 2)
                pts.append((s, yy, o) if axis == 0 else (o, yy, s))
            c.tube(pts, 0.03, 5 if near else 3, WOOD_D)
    tilt = math.radians(55)
    m.add(c, leant(0.12, 0.8, tilt, (rr + 0.07) * math.sin(tilt) - 0.03))
    # ---- the door in its frame, its painted leaves outward, leant on the far side from the felts
    d = Mesh()
    d.box((-0.56, 0.95, 0), (0.14, 1.9, 0.2), WOOD_D)
    d.box((0.56, 0.95, 0), (0.14, 1.9, 0.2), WOOD_D)
    d.box((0, 1.84, 0), (1.36, 0.17, 0.24), WOOD_D)
    d.box((0, 0.06, 0), (1.2, 0.1, 0.22), WOOD_D)
    for sx in (-0.245, 0.245):
        d.box((sx, 0.95, 0.03), (0.47, 1.6, 0.08), DOOR)
        if near:
            for sy in (0.56, 1.3):
                d.box((sx, sy, 0.075), (0.36, 0.62, 0.02), DOOR)
                d.box((sx, sy, 0.09), (0.19, 0.19, 0.02), OCHRE, rot=(0, 0, math.pi / 4))
    if near:
        d.box((0, 0.95, 0.072), (0.022, 1.58, 0.012), DARK)
    m.add(d, leant(-1.75, 1.05, -math.radians(24.5), -0.03))
    # ---- two sections of the wall's lattice, folded: the slats lie side by side in two layers, their ends uneven,
    # tied round with rawhide; stood on end against the sheaf
    for b, (side, tip) in enumerate(((2.55, -19.5), (3.5, -21.0))):
        g = Mesh()
        ns = 7 if near else 4
        w = 0.46
        step = w / ns
        g.box((0, 1.1, 0), (w - 0.03, 2.0, 0.1), DARK)
        for layer in (-1, 1):
            for i in range(ns):
                x = -w / 2 + step * (i + 0.5) + layer * step * 0.22
                lo = rnd.uniform(-0.02, 0.14)
                hi = rnd.uniform(2.08, 2.26)
                g.box((x, (lo + hi) / 2, layer * 0.075), (step * 0.74, hi - lo, 0.05), WOOD, rot=(0, 0, rnd.uniform(-0.012, 0.012)))
        for yy in ((0.42, 1.12, 1.82) if near else (1.12,)):
            g.box((0, yy, 0), (w + 0.05, 0.045, 0.235), ROPE)
        m.add(g, leant(side, 0.93, math.radians(tip), -0.03))
    # ---- the felts rolled and roped, two on the ground and one on them, the band's cloth tied round each
    f = Mesh()
    sides = 12 if near else 9
    for k, (cy, cz, mat, half) in enumerate(((0.3, -0.31, FELT, 0.9), (0.31, 0.31, ROOF, 0.84), (0.83, 0.02, FELT, 0.8))):
        x0 = rnd.uniform(-0.06, 0.06)
        f.tube([(x0 - half, cy, cz), (x0 + half, cy, cz)], 0.3 - 0.02 * k, sides, mat, wear=0.25 if cy < 0.5 else 0.05)
        for sx in ((-0.5, 0.5) if near else (0.0,)):
            f.torus((x0 + sx, cy, cz), 0.305 - 0.02 * k, 0.016, 10 if near else 6, 3, BAND, axis='x')
    m.add(f, leant(1.02, 1.72, 0.0, -0.03))
    return m


# -------------------------------------------------------------------------------------------- fences, hurdles, stakes


def post(D, h=2.05, r=0.085, seed=3):
    """A hewn post from y -0.3, its cross-section uneven and its top cut on a slant."""
    m = Mesh()
    rng = random.Random(seed)
    sides = 8 if D >= 1 else 6
    n = 7 if D >= 1 else 3
    pts = [(0.0, -0.3 + h * i / n, 0.0) for i in range(n + 1)]
    rs = [r * (1.0 - 0.18 * i / n) * (1 + rng.uniform(-0.06, 0.06)) for i in range(n + 1)]
    rings = m.tube(pts, rs, sides, WOOD, caps=False)
    for i, ring in enumerate(rings):
        for s, vi in enumerate(ring):
            v = m.v[vi]
            k = 1 + 0.12 * noise.noise(Vector((s * 0.9, i * 0.6, seed)))
            m.v[vi] = Vector((v.x * k, v.y, v.z * k))
    # the slanted top
    for s, vi in enumerate(rings[-1]):
        m.v[vi].y += m.v[vi].x * 0.35
    m.cap(rings[0], WOOD, flip=True)
    m.cap(rings[-1], WOOD)
    return m


def rail(D, seed=5):
    """A split pole one metre along +x (the game stretches it span to span): bowed a little, knotted."""
    m = Mesh()
    rng = random.Random(seed)
    n = 8 if D >= 1 else 3
    pts = [(i / n, 0.012 * math.sin(math.pi * i / n) + rng.uniform(-0.004, 0.004), rng.uniform(-0.006, 0.006)) for i in range(n + 1)]
    rs = [0.05 * (1 - 0.15 * i / n) for i in range(n + 1)]
    m.tube(pts, rs, 6 if D >= 1 else 5, WOOD, twist=0.8)
    return m


def lash(D):
    """A rope wound round a post where a rail meets it."""
    m = Mesh()
    for k in range(3 if D >= 1 else 1):
        m.torus((0, k * 0.03 - 0.03, 0), 0.098, 0.014, 12 if D >= 1 else 8, 4, ROPE)
    return m


def stake(D):
    m = Mesh()
    m.tube([(0, -0.35, 0), (0, 1.0, 0), (0.01, 1.75, 0)], [0.055, 0.047, 0.04], 6 if D >= 1 else 5, WOOD_D)
    return m


def hurdle(D, seed=9):
    """A wattle hurdle two metres along +x, 1.15 m high: five sails and nine withies woven through them."""
    m = Mesh()
    rng = random.Random(seed)
    H = 1.15
    sails = [2.0 * s / 6 for s in range(1, 6)]
    for x in sails:
        h = H + 0.04 + rng.uniform(0, 0.08)
        m.tube([(x, 0.0, 0), (x + rng.uniform(-0.02, 0.02), h, rng.uniform(-0.01, 0.01))], [0.022, 0.017], 5 if D >= 1 else 4, WOOD)
    rows = 9 if D >= 1 else 5
    for r in range(rows):
        y = 0.14 + r / (rows - 1) * (H - 0.2)
        side = 1 if r % 2 else -1
        pts = []
        steps = 25 if D >= 1 else 7
        for i in range(steps + 1):
            x = 0.03 + (2.0 - 0.06) * i / steps
            # over one sail and under the next
            z = side * 0.03 * math.cos(math.pi * x / (2.0 / 6))
            pts.append((x, y + rng.uniform(-0.01, 0.01) + 0.015 * math.sin(x * 2.1 + r), z))
        m.tube(pts, 0.03, 5 if D >= 1 else 4, WOOD, twist=1.4)
    return m


# ------------------------------------------------------------------------------------------------------------ the arba


def wheel(m, cx, D, rad=0.85):
    sp = 12 if D >= 1 else 8
    # the felloes: six bent timbers, their joints showing
    for k in range(6):
        aa, bb = k / 6 * TAU + 0.02, (k + 1) / 6 * TAU - 0.02
        pts = [(cx, rad * math.cos(a), rad * math.sin(a)) for a in np.linspace(aa, bb, 7 if D >= 1 else 3)]
        m.tube(pts, 0.055, 6 if D >= 1 else 4, WOOD_D)
    # the hub and the spokes
    m.tube([(cx - 0.17, 0, 0), (cx - 0.05, 0, 0), (cx + 0.05, 0, 0), (cx + 0.17, 0, 0)], [0.07, 0.11, 0.11, 0.07], 8 if D >= 1 else 6, WOOD_D)
    for k in range(sp):
        a = k / sp * TAU
        m.tube([(cx, 0.1 * math.cos(a), 0.1 * math.sin(a)), (cx, (rad - 0.04) * math.cos(a), (rad - 0.04) * math.sin(a))], [0.032, 0.024], 5 if D >= 1 else 4, WOOD)


def arba(D):
    """The two-wheeled cart, unhitched: high wheels, its long shafts that are its bed's sides resting on the ground."""
    m = Mesh()
    rad = 0.85
    pitch = math.atan2(0.95 - 0.08, 2.9)

    def bed(p):
        # bed frame: z forward, turned down about the axle so the shafts' tips lie on the ground
        x, y, z = p
        c, s = math.cos(pitch), math.sin(pitch)
        return (x, rad + 0.1 + y * c - z * s, y * s + z * c)

    for sx in (-0.62, 0.62):
        wheel(m, sx * 1.28, D, rad)
        # a shaft: the bed's side running on forward
        pts = [bed((sx, 0.0, -1.3 + 4.3 * i / 6)) for i in range(7)]
        m.tube(pts, [0.06] * 5 + [0.05, 0.04], 6 if D >= 1 else 5, WOOD, twist=0.6)
        # the low side rail on its stakes
        for k in range(5):
            z = -1.2 + k * 0.5
            m.tube([bed((sx, 0.04, z)), bed((sx * 1.02, 0.42, z))], 0.025, 4, WOOD_D)
        m.tube([bed((sx * 1.02, 0.42, -1.25)), bed((sx * 1.02, 0.42, 0.85))], 0.03, 5, WOOD)
    # the axle and the cross pieces, then the floor's planks
    m.tube([(-0.85, 0, 0), (0.85, 0, 0)], 0.06, 6, WOOD_D)
    for z in (-1.2, -0.3, 0.6, 1.4):
        m.tube([bed((-0.66, -0.06, z)), bed((0.66, -0.06, z))], 0.045, 5, WOOD_D)
    pl = 7 if D >= 1 else 4
    for k in range(pl):
        x = -0.55 + 1.1 * (k + 0.5) / pl
        c = bed((x, 0.02, -0.25))
        m.box(c, (1.1 / pl - 0.012, 0.035, 2.2), WOOD, rot=(-pitch, 0, 0))
    # the yoke's cross bar at the shafts' end
    m.tube([bed((-0.62, 0.05, 2.75)), bed((0.62, 0.05, 2.75))], 0.035, 5, WOOD_D)
    return m


# ----------------------------------------------------------------------------------------------------------- the balbal


def balbal(D):
    """A stone man: a stele with a head, his face cut in it, a cup held at his breast, his left hand on his belt."""
    m = Mesh()
    NU = 52 if D >= 1 else 28
    NV = 76 if D >= 1 else 34

    # the stele's half width and depth by height, a rounded box in section
    def half(y):
        if y < 0.9:
            return 0.25 - 0.02 * y, 0.15
        if y < 1.0:
            k = (y - 0.9) / 0.1
            return 0.232 - 0.05 * math.sin(k * math.pi / 2), 0.15 - 0.01 * k
        k = min(1.0, (y - 1.0) / 0.5)
        dome = math.sqrt(max(0.0, 1.0 - k ** 2.4))
        return 0.19 * dome, 0.135 * dome

    def bump(x, y, cx, cy, sx, sy):
        return math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2))

    def seg(x, y, ax, ay, bx, by, w):
        dx, dy = bx - ax, by - ay
        t = max(0.0, min(1.0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
        d = math.hypot(x - ax - dx * t, y - ay - dy * t)
        return math.exp(-(d / w) ** 2)

    def relief(x, y):
        h = 0.0
        # the face
        h += 0.022 * seg(x, y, -0.12, 1.25, 0.12, 1.25, 0.018) * (1 - 0.3 * abs(x) / 0.12)
        h -= 0.016 * (bump(x, y, -0.065, 1.2, 0.035, 0.014) + bump(x, y, 0.065, 1.2, 0.035, 0.014))
        h += 0.034 * seg(x, y, 0.0, 1.235, 0.0, 1.1, 0.02) * (0.6 + 0.4 * (1.235 - y) / 0.135)
        h += 0.02 * (seg(x, y, -0.01, 1.09, -0.095, 1.02, 0.016) + seg(x, y, 0.01, 1.09, 0.095, 1.02, 0.016))
        h -= 0.01 * seg(x, y, -0.04, 1.055, 0.04, 1.055, 0.006)
        # the right arm round to the cup, the cup; the left arm down to the belt; the belt; the sword
        h += 0.04 * max(seg(x, y, -0.23, 0.86, -0.2, 0.62, 0.035), seg(x, y, -0.2, 0.62, -0.03, 0.66, 0.032))
        h += 0.06 * bump(x, y, 0.005, 0.69, 0.05, 0.06) + 0.02 * seg(x, y, -0.045, 0.745, 0.055, 0.745, 0.01)
        h += 0.036 * max(seg(x, y, 0.23, 0.86, 0.2, 0.5, 0.034), seg(x, y, 0.2, 0.5, 0.11, 0.43, 0.03))
        h += 0.022 * seg(x, y, -0.3, 0.42, 0.3, 0.42, 0.022)
        h += 0.018 * seg(x, y, 0.15, 0.42, 0.21, 0.02, 0.016)
        return h

    def P(u, v):
        y = -0.3 + 1.8 * v
        a = u * TAU
        w, d = half(max(y, 0.0))
        ca, sa = math.cos(a), math.sin(a)
        # a superellipse section: squarer low down, rounder in the head
        e = 3.4 if y < 0.95 else 2.4
        x = w * math.copysign(abs(sa) ** (2 / e), sa)
        z = d * math.copysign(abs(ca) ** (2 / e), ca)
        front = max(0.0, ca) ** 1.5
        h = relief(x, y) * front
        p = Vector((x, y, z + h))
        # weathering
        p += Vector((sa, 0, ca)) * (noise.fractal(p * 6.0, 0.55, 2.1, 3) * 0.008 + noise.noise(p * 1.7 + Vector((3, 0, 0))) * 0.012)
        return p

    ids = m.grid(P, NU, NV, STONE, uv=lambda u, v: (u * 1.3, v * 1.8), closed_u=True)
    m.cap(ids[0], STONE, flip=True)
    m.cap(ids[-1], STONE)
    return m


def trough(D):
    """A log hollowed to a trough, water standing in it."""
    m = Mesh()
    L, r = 2.4, 0.3
    NU = 20 if D >= 1 else 10

    def P(u, v):
        x = -L / 2 + L * v
        a = math.pi * 0.15 + u * math.pi * 1.7
        return Vector((x, r + r * math.cos(a) + 0.02, r * math.sin(a)))

    m.grid(lambda u, v: P(u, v), NU, 6, WOOD, uv=lambda u, v: (u * 1.6, v * L))
    m.grid(lambda u, v: P(1 - u, v) * 0.86 + Vector((0, 0.08, 0)), NU, 6, WOOD_D, uv=lambda u, v: (u * 1.4, v * L))
    for x in (-L / 2, L / 2):
        ring = [m.vert((x, r + r * math.cos(a) * 0.98 + 0.02, r * math.sin(a) * 0.98)) for a in np.linspace(math.pi * 0.15, math.pi * 1.85, 12)]
        m.cap(ring, WOOD, flip=x > 0)
    m.box((0, 0.46, 0), (L - 0.12, 0.01, 0.4), WATER)
    return m


# ------------------------------------------------------------------------------------------------------------ the export


def measure(m):
    """Into Blender: the sky's view of each place (rays over its hemisphere, the ground a floor), and its edges."""
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in m.v]
    bm.verts.ensure_lookup_table()
    ml = bm.faces.layers.int.new('mat')
    uvl = bm.loops.layers.uv.new('uv')
    for ids, mat, uvs in m.f:
        try:
            f = bm.faces.new([vs[i] for i in ids])
        except ValueError:
            continue
        f[ml] = mat
        for lp, uv in zip(f.loops, uvs):
            lp[uvl].uv = uv
    bm.normal_update()
    tree = BVHTree.FromBMesh(bm)
    dirs = []
    for i in range(20):
        z = (i + 0.5) / 20
        r = math.sqrt(1 - z * z)
        a = i * 2.39996
        dirs.append(Vector((r * math.cos(a), z, r * math.sin(a))))
    sky, edge = [], []
    for v in bm.verts:
        n = v.normal if v.normal.length > 0.5 else Vector((0, 1, 0))
        t = n.orthogonal().normalized()
        bt = n.cross(t)
        o = v.co + n * 0.008
        free = 0
        for d in dirs:
            w = t * d.x + n * d.y + bt * d.z
            if w.y < 0 and o.y + w.y * 4.0 < 0:
                continue
            if tree.ray_cast(o, w, 4.0)[0] is None:
                free += 1
        sky.append(free / len(dirs))
        nb = [e.other_vert(v).co for e in v.link_edges]
        mean = sum(nb, Vector()) / max(1, len(nb))
        edge.append(max(0.0, min(1.0, (v.co - mean).dot(n) * 40.0)))
    return bm, sky, edge


def export(name, m):
    bm, sky, edge = measure(m)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    me.set_sharp_from_angle(angle=math.radians(42))
    me.calc_loop_triangles()
    cn = me.corner_normals
    mats = me.attributes['mat'].data
    uvd = me.uv_layers['uv'].data
    verts = {}
    pos, nor, uv, col, idx = [], [], [], [], []
    for lt in me.loop_triangles:
        mat = mats[lt.polygon_index].value
        for li in lt.loops:
            vi = me.loops[li].vertex_index
            n = cn[li].vector
            u = uvd[li].uv
            key = (vi, round(n.x, 2), round(n.y, 2), round(n.z, 2), round(u.x, 3), round(u.y, 3), mat)
            k = verts.get(key)
            if k is None:
                k = len(pos)
                verts[key] = k
                pos.append(tuple(me.vertices[vi].co))
                nor.append((n.x, n.y, n.z))
                uv.append((u.x, u.y))
                w = m.wear[vi] if vi < len(m.wear) and m.wear[vi] is not None else edge[vi]
                col.append((int(round(sky[vi] * 255)), mat, int(round(max(0.0, min(1.0, w)) * 255)), 255))
            idx.append(k)
    return dict(pos=pos, nor=nor, uv=uv, col=col, idx=idx)


def write(meshes):
    # one file a level, camp-near.bin and camp-lite.bin beside OUT's name: a phone fetches the lite pieces alone (the
    # load budget, docs/FEEL.md)
    for level in ('near', 'lite'):
        header, blobs, off = [], [], 0
        for name, lv, m in meshes:
            if lv != level:
                continue
            n = len(m['pos'])
            p = np.array(m['pos'], dtype='<f4').tobytes()
            nr = np.array(m['nor'], dtype='<f4').tobytes()
            uv = np.array(m['uv'], dtype='<f4').tobytes()
            c = np.array(m['col'], dtype='u1').tobytes()
            i = np.array(m['idx'], dtype='<u4').tobytes()
            cpad = (4 - len(c) % 4) % 4
            header.append(dict(name=name, level=lv, verts=n, tris=len(m['idx']) // 3, pos=off, nor=off + len(p), uv=off + len(p) + len(nr), col=off + len(p) + len(nr) + len(uv), idx=off + len(p) + len(nr) + len(uv) + len(c) + cpad))
            blob = p + nr + uv + c + b'\0' * cpad + i
            blobs.append(blob)
            off += len(blob)
        hj = json.dumps(dict(pieces=header)).encode()
        hj += b' ' * ((4 - len(hj) % 4) % 4)
        path = re.sub(r'\.bin$', '', OUT) + '-' + level + '.bin'
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        with open(path, 'wb') as f:
            f.write(struct.pack('<I', len(hj)))
            f.write(hj)
            for b in blobs:
                f.write(b)
        say('wrote', path, sum(len(b) for b in blobs) + len(hj) + 4, 'bytes')


PIECES = [
    ('yurt', lambda D: yurt(False, D)),
    ('yurt-summer', lambda D: yurt(True, D)),
    ('yurt-struck', lambda D: struck(D)),
    ('post', lambda D: post(D)),
    ('rail', lambda D: rail(D)),
    ('lash', lambda D: lash(D)),
    ('stake', lambda D: stake(D)),
    ('hurdle', lambda D: hurdle(D)),
    ('arba', lambda D: arba(D)),
    ('balbal', lambda D: balbal(D)),
    ('trough', lambda D: trough(D)),
]
LEVELS = [('near', 1.0), ('lite', 0.45)]

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    meshes = []
    for name, fn in PIECES:
        for lv, D in LEVELS:
            m = export(name + '_' + lv, fn(D))
            meshes.append((name, lv, m))
            say(name, lv, len(m['idx']) // 3, 'tris', len(m['pos']), 'verts')
    write(meshes)
    if BLEND:
        bpy.ops.wm.save_as_mainfile(filepath=BLEND)
