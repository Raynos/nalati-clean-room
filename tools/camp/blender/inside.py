# The inside of your yurt, by script (order 5.8a): what is seen behind the "Your yurt" panel. One piece, 'inside',
# in the yurt's own frame (camp.py: y up, the door facing +z, the reference radius 3 m), every face turned inward:
# the felt wall behind the lattice (kerege), the woven band round its head (baskur), the red roof poles (uyk) up to
# the crown's ring (shanyrak, open to the sky), the roof felt between them, the floor's felt and its rugs, the
# hearth with its trivet and cauldron, the chest and the stacked quilts at the place of honour, the bed, the low
# table, the tack rail and the door.
#   /opt/homebrew/bin/blender -b --python tools/camp/blender/inside.py -- <out.bin> [--blend <file.blend>]
# It writes <out>-near.bin and <out>-lite.bin in camp.py's format, read by src/play/yurt-inside.ts, with the
# colour's four bytes its own:
#   r  how much of the crown's opening the place sees (the day's light comes in there)
#   g  the material (an index, below)
#   b  how much of the hearth's fire the place sees
#   a  how open the place is to the room within half a metre (the dark in corners and under things)
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import camp
from camp import CR, R, TAU, WH, Mesh, roof_r, roof_y, say

# the inside's materials (src/play/yurt-inside.ts reads the same numbers)
FELT, ROOF, LATTICE, POLE, CROWN, BAND, FLOOR, RUG, WOOD, WOOD_D, RED, BLUE, CREAM, IRON, EMBER, STONE, BRASS, DOOR, CHEST, OCHRE, SKY = range(21)

RI = 2.94  # the felt's inner face
RL = 2.9  # the lattice
TOP = roof_y(1.0)  # the crown's height
RING = CR * 1.12
HEARTH = Vector((0.0, 0.0, 0.15))


def inward(m, start):
    """Turn the faces added since `start` to face the other way."""
    m.f[start:] = [(ids[::-1], mat, uvs[::-1]) for ids, mat, uvs in m.f[start:]]


def blob(m, c, size, mat, yaw=0.0, n=7, seed=0.0):
    """A rounded lump (a hearth stone): a ball of uneven girth, its half-sizes `size`, turned by `yaw`."""
    c = Vector(c)
    n0 = len(m.v)
    m.lathe([(0.001, -1.0), (0.62, -0.78), (0.95, -0.25), (0.9, 0.3), (0.55, 0.8), (0.001, 1.0)], 0, TAU, n, mat)
    cy, sy = math.cos(yaw), math.sin(yaw)
    for i in range(n0, len(m.v)):
        v = m.v[i]
        k = 1.0 + 0.16 * math.sin(v.x * 5.1 + seed * 9) * math.cos(v.z * 4.3 + v.y * 3.7 + seed * 5)
        x, y, z = v.x * size[0] * k, v.y * size[1], v.z * size[2] * k
        m.v[i] = c + Vector((x * cy + z * sy, y, -x * sy + z * cy))


class Stand:
    """A place by the wall: x along the wall (to the right as you face the wall from the middle), z toward the middle."""

    def __init__(self, a, r):
        self.a = a
        self.o = Vector((math.sin(a) * r, 0.0, math.cos(a) * r))
        self.x = Vector((-math.cos(a), 0.0, math.sin(a)))
        self.z = Vector((-math.sin(a), 0.0, -math.cos(a)))
        # the turn about y that takes the box's own x to self.x and its z to self.z
        self.yaw = a + math.pi

    def p(self, x, y, z):
        return self.o + self.x * x + self.z * z + Vector((0, y, 0))

    def box(self, m, c, size, mat, yaw=0.0, tilt=(0.0, 0.0)):
        m.box(self.p(*c), size, mat, rot=(tilt[0], self.yaw + yaw, tilt[1]))

    def slab(self, m, c, size, mat, nx=4, nz=3):
        """A flat thing lying, its top a grid (so the room's light lies on it in more than four corners)."""
        hx, hy, hz = size[0] / 2, size[1] / 2, size[2] / 2

        def P(u, v):
            return self.p(c[0] - hx + size[0] * u, c[1] + hy, c[2] + hz - size[2] * v)

        m.grid(P, nx, nz, mat, uv=lambda u, v: (size[0] * u, size[2] * v))
        s0 = len(m.f)
        m.box(self.p(c[0], c[1] - 0.004, c[2]), (size[0], size[1] - 0.008, size[2]), mat, rot=(0, self.yaw, 0))
        return s0


def shell(m, D):
    """The wall's felt, the lattice before it, the band, the roof poles, the roof's felt and the crown's ring."""
    gap = math.asin(0.6 / RI)
    a0, a1 = gap, TAU - gap
    N = max(28, int(64 * D))
    # the felt behind the lattice, up to where the roof's felt comes down to it
    t_eave = 0.086
    s = len(m.f)
    m.lathe([(RI, 0.0), (RI, 0.55), (RI, 1.1), (RI, WH), (RI, roof_y(t_eave) + 0.03)], a0, a1, N, FELT)
    inward(m, s)
    # the lattice: two families of slats crossing at a slant, each a low ridge standing off the felt
    n = 54 if D >= 1 else 30
    seg = 4 if D >= 1 else 2
    span = WH / RL
    hw = 0.017 if D >= 1 else 0.026
    for fam in (-1, 1):
        for k in range(n):
            base = (k + (0.5 if fam > 0 else 0.0)) / n * TAU
            pts = []
            for j in range(seg + 1):
                y = WH * j / seg
                a = base + fam * span * (j / seg - 0.5)
                pts.append((a, y))
            for j in range(seg):
                (aa, ya), (ab, yb) = pts[j], pts[j + 1]
                am = ((aa + ab) / 2) % TAU
                if am < gap + 0.04 or am > TAU - gap - 0.04:
                    continue
                pa = Vector((math.sin(aa) * RL, ya, math.cos(aa) * RL))
                pb = Vector((math.sin(ab) * RL, yb, math.cos(ab) * RL))
                t = (pb - pa).normalized()
                ra = Vector((math.sin(aa), 0, math.cos(aa)))
                rb = Vector((math.sin(ab), 0, math.cos(ab)))
                wa, wb = t.cross(ra).normalized() * hw, t.cross(rb).normalized() * hw
                e = [m.vert(pa + wa), m.vert(pa - ra * 0.016), m.vert(pa - wa), m.vert(pb + wb), m.vert(pb - rb * 0.016), m.vert(pb - wb)]
                L0, L1 = ya * 1.41, yb * 1.41
                f0 = (e[0], e[3], e[4], e[1])
                f1 = (e[1], e[4], e[5], e[2])
                for q in (f0, f1):
                    # (whichever way this family leans, the face looks to the middle)
                    nrm = (m.v[q[1]] - m.v[q[0]]).cross(m.v[q[3]] - m.v[q[0]])
                    mid = (m.v[q[0]] + m.v[q[2]]) / 2
                    if nrm.x * mid.x + nrm.z * mid.z > 0:
                        q = q[::-1]
                    m.face(q, LATTICE, [(0, L0), (0, L1), (0.03, L1), (0.03, L0)])
    # the woven band round the lattice's head (its pattern is painted: the uv's v runs 0..1 up it)
    yb0, yb1 = WH - 0.3, WH - 0.03
    s = len(m.f)
    m.lathe([(RL - 0.03, yb0), (RL - 0.034, (yb0 + yb1) / 2), (RL - 0.03, yb1)], a0, a1, N, BAND, uvy=lambda y: (y - yb0) / (yb1 - yb0))
    inward(m, s)
    # the roof's felt, sagging a little between the poles, open at the crown
    NP = 48 if D >= 1 else 28
    ts = [t_eave, 0.2, 0.36, 0.52, 0.68, 0.84, 1.0] if D >= 1 else [t_eave, 0.4, 0.7, 1.0]
    NU = NP * 2

    def roof(u, v):
        k = min(len(ts) - 2, int(v * (len(ts) - 1)))
        f = v * (len(ts) - 1) - k
        t = ts[k] + (ts[k + 1] - ts[k]) * f
        a = u * TAU
        sag = math.cos(math.pi * ((a * NP / TAU + 0.5) % 1.0)) ** 2 * math.sin(math.pi * min(1.0, t * 1.15)) * 0.03
        return Vector((math.sin(a) * (roof_r(t) - 0.03), roof_y(t) - 0.03 + sag, math.cos(a) * (roof_r(t) - 0.03)))

    s = len(m.f)
    m.grid(roof, NU, len(ts) - 1, ROOF, uv=lambda u, v: (u * TAU * R, v * 2.6), closed_u=True)
    inward(m, s)
    # the roof poles: bent at the foot where they are tied to the lattice's heads, straight up to the ring
    for k in range(NP):
        a = (k + 0.5) / NP * TAU
        pts = [(RL - 0.01, WH - 0.02), (RL + 0.0, WH + 0.16)]
        for t in (0.2, 0.44, 0.72, 1.0):
            pts.append((roof_r(t) - 0.075, roof_y(t) - 0.075))
        pts[-1] = (RING + 0.03, TOP - 0.05)
        m.tube([(math.sin(a) * r, y, math.cos(a) * r) for r, y in pts], [0.024, 0.024, 0.022, 0.021, 0.02, 0.018], 5 if D >= 1 else 3, POLE, caps=False)
    # the crown's ring from below, and the two tassels that hang from it
    m.torus((0, TOP - 0.05, 0), RING, 0.07, 24 if D >= 1 else 12, 6 if D >= 1 else 4, CROWN)
    # its crossed bars, bowed up over the opening, and the sky seen between them (a disc the shader lights as the sky)
    nb = 3 if D >= 1 else 2
    for fam in range(2):
        for i in range(nb):
            off = (i - (nb - 1) / 2) * RING * 0.34
            half = math.sqrt(max(0.01, RING * RING - off * off))
            pts = []
            for j in range(7):
                u = j / 6 * 2 - 1
                y = TOP - 0.04 + (1 - u * u) * 0.2
                pts.append((off, y, u * half) if fam == 0 else (u * half, y + 0.015, off))
            m.tube(pts, 0.018, 4, CROWN, caps=False)
    disc = [m.vert((math.sin(a) * RING * 1.08, TOP + 0.24, math.cos(a) * RING * 1.08)) for a in [i / 16 * TAU for i in range(16)]]
    s = len(m.f)
    m.cap(disc, SKY)
    for i in range(s, len(m.f)):
        ids, mat, uvs = m.f[i]
        nrm = (m.v[ids[1]] - m.v[ids[0]]).cross(m.v[ids[2]] - m.v[ids[0]])
        if nrm.y > 0:
            m.f[i] = (ids[::-1], mat, uvs[::-1])
    for a, ln in ((0.9, 1.15), (4.0, 0.9)):
        x, z = math.sin(a) * RING, math.cos(a) * RING
        m.tube([(x, TOP - 0.1, z), (x * 0.98, TOP - 0.1 - ln, z * 0.98)], 0.008, 3, RED, caps=False)
        m.tube([(x * 0.98, TOP - 0.1 - ln, z * 0.98), (x * 0.98, TOP - 0.24 - ln, z * 0.98)], [0.014, 0.04], 5, RED)
        m.tube([(x * 0.98, TOP - 0.07 - ln, z * 0.98), (x * 0.98, TOP - 0.11 - ln, z * 0.98)], 0.022, 5, OCHRE)


def floor(m, D):
    NA, NR = (48, 7) if D >= 1 else (24, 4)

    def P(u, v):
        a = u * TAU
        r = RI * (0.02 + 0.98 * v)
        return Vector((math.sin(a) * r, 0.02, math.cos(a) * r))

    s = len(m.f)
    m.grid(P, NA, NR, FLOOR, uv=lambda u, v: (math.sin(u * TAU) * RI * v, math.cos(u * TAU) * RI * v), closed_u=True)
    inward(m, s)
    # the great rug before the place of honour, and a runner in from the door
    back = Stand(math.pi, 0.0)
    back.slab(m, (0.0, 0.035, -1.42), (2.9, 0.03, 1.55), RUG, 7, 4)
    door = Stand(0.0, 0.0)
    door.slab(m, (0.0, 0.032, -1.9), (1.05, 0.024, 1.5), RUG, 3, 4)


def hearth(m, D):
    c = HEARTH
    rnd = [0.31, 0.77, 0.12, 0.58, 0.93, 0.44, 0.66, 0.05, 0.84, 0.25]
    # the ring of stones, the bed of coals in it, three charred billets
    for i in range(9):
        a = i / 9 * TAU + 0.2
        s = 0.085 + rnd[i] * 0.04
        blob(m, c + Vector((math.sin(a) * 0.43, s * 0.55, math.cos(a) * 0.43)), (s * 1.35, s * 0.8, s), STONE, a + rnd[(i + 3) % 10] * 2, 7 if D >= 1 else 5, rnd[(i + 5) % 10])
    m.lathe([(0.34, 0.03), (0.24, 0.07), (0.1, 0.1), (0.001, 0.105)], 0, TAU, 12 if D >= 1 else 8, EMBER)
    for i in range(3):
        a = i / 3 * TAU + 0.5
        p0 = c + Vector((math.sin(a) * 0.3, 0.07, math.cos(a) * 0.3))
        p1 = c + Vector((-math.sin(a) * 0.12, 0.17, -math.cos(a) * 0.12))
        m.tube([p0, p1], [0.045, 0.035], 6 if D >= 1 else 4, WOOD_D)
    # the iron trivet and the cauldron on it, milk tea to its brim
    for i in range(3):
        a = i / 3 * TAU + 1.1
        m.tube([c + Vector((math.sin(a) * 0.38, 0.0, math.cos(a) * 0.38)), c + Vector((math.sin(a) * 0.27, 0.43, math.cos(a) * 0.27))], 0.014, 4, IRON)
    m.torus(c + Vector((0, 0.43, 0)), 0.27, 0.014, 16 if D >= 1 else 10, 4, IRON)
    prof = [(0.001, 0.36), (0.13, 0.37), (0.23, 0.42), (0.29, 0.5), (0.31, 0.6), (0.33, 0.62)]
    off = lambda pr: [(r, y) for r, y in pr]
    s = len(m.f)
    m.lathe(off(prof), 0, TAU, 16 if D >= 1 else 10, IRON)
    for i, (ids, mat, uvs) in enumerate(m.f[s:]):
        m.f[s + i] = (ids, mat, uvs)
    for v in range(len(m.v) - (len(prof)) * (16 if D >= 1 else 10), len(m.v)):
        m.v[v] = m.v[v] + c
    disc = [m.vert(c + Vector((math.sin(a) * 0.3, 0.585, math.cos(a) * 0.3))) for a in [i / 14 * TAU for i in range(14)]]
    m.cap(disc, CREAM, flip=True)
    # the tall ewer standing by the stones
    e = c + Vector((0.72, 0.0, 0.3))
    ew = [(0.001, 0.0), (0.075, 0.0), (0.11, 0.09), (0.1, 0.2), (0.05, 0.29), (0.04, 0.36), (0.058, 0.39)]
    n0 = len(m.v)
    m.lathe(ew, 0, TAU, 10 if D >= 1 else 6, BRASS)
    for v in range(n0, len(m.v)):
        m.v[v] = m.v[v] + e
    m.tube([e + Vector((0.09, 0.14, 0)), e + Vector((0.2, 0.3, 0)), e + Vector((0.24, 0.37, 0))], [0.02, 0.014, 0.01], 4, BRASS)
    m.torus(e + Vector((-0.09, 0.22, 0)), 0.075, 0.01, 8, 4, BRASS, a0=0.0, a1=math.pi, axis='x')


def honour(m, D):
    """The place of honour, at the back: the painted chest and the quilts stacked on it, a second chest beside."""
    s = Stand(math.pi, 2.5)
    for sx in (-0.5, 0.5):
        s.box(m, (sx, 0.04, 0.0), (0.1, 0.08, 0.56), WOOD_D)
    s.box(m, (0.0, 0.37, 0.0), (1.3, 0.58, 0.5), CHEST)
    for sx in (-0.56, 0.0, 0.56):
        s.box(m, (sx, 0.37, 0.004), (0.05, 0.6, 0.51), BRASS)
    s.box(m, (0.0, 0.45, 0.26), (0.1, 0.12, 0.02), BRASS)
    y = 0.66
    for i, (mat, h, w) in enumerate(((RED, 0.12, 1.22), (BLUE, 0.1, 1.18), (OCHRE, 0.11, 1.2), (CREAM, 0.09, 1.14), (RED, 0.11, 1.16), (BLUE, 0.1, 1.1))):
        s.slab(m, (0.02 * (i % 2), y + h / 2, 0.01 * (i % 3)), (w, h, 0.45 - 0.01 * i), mat, 3, 1)
        y += h
    for (x0, x1, mat) in ((-0.5, 0.0, RED), (0.04, 0.5, OCHRE)):
        m.tube([s.p(x0, y + 0.12, 0.0), s.p((x0 + x1) / 2, y + 0.135, 0.0), s.p(x1, y + 0.12, 0.0)], [0.115, 0.13, 0.115], 8 if D >= 1 else 5, mat)
    # your own chest, to the left of it
    c = Stand(math.pi + 0.62, 2.48)
    for sx in (-0.32, 0.32):
        c.box(m, (sx, 0.035, 0.0), (0.08, 0.07, 0.46), WOOD_D)
    c.box(m, (0.0, 0.3, 0.0), (0.86, 0.46, 0.44), CHEST)
    for sx in (-0.34, 0.34):
        c.box(m, (sx, 0.3, 0.004), (0.045, 0.48, 0.45), BRASS)
    c.box(m, (0.0, 0.38, 0.23), (0.08, 0.1, 0.02), BRASS)
    c.slab(m, (0.0, 0.575, 0.0), (0.8, 0.09, 0.4), BLUE, 2, 1)


def bed(m, D):
    """The bed along the wall to the right of the place of honour: a low frame, its felt, a quilt and a bolster."""
    s = Stand(math.pi - 0.98, 2.28)
    for sx in (-0.9, 0.9):
        for sz in (-0.36, 0.36):
            s.box(m, (sx, 0.14, sz), (0.08, 0.28, 0.08), WOOD_D)
    s.box(m, (0.0, 0.3, 0.0), (1.95, 0.08, 0.86), WOOD)
    s.box(m, (0.985, 0.48, 0.0), (0.05, 0.5, 0.86), WOOD)
    s.box(m, (0.985, 0.75, 0.0), (0.07, 0.07, 0.9), WOOD_D)
    s.slab(m, (0.0, 0.39, 0.0), (1.88, 0.1, 0.8), CREAM, 5, 2)
    s.slab(m, (-0.3, 0.465, 0.0), (1.25, 0.06, 0.84), RED, 4, 2)
    s.slab(m, (-0.3, 0.5, 0.0), (0.3, 0.012, 0.85), OCHRE, 1, 2)
    m.tube([s.p(0.78, 0.53, -0.34), s.p(0.78, 0.55, 0.0), s.p(0.78, 0.53, 0.34)], [0.1, 0.115, 0.1], 8 if D >= 1 else 5, BLUE)
    # a felt to sit on, before the bed
    f = Stand(math.pi - 0.98, 1.3)
    f.slab(m, (0.0, 0.05, 0.0), (1.5, 0.05, 0.62), BLUE, 4, 2)
    f.slab(m, (0.0, 0.078, 0.0), (1.2, 0.012, 0.36), OCHRE, 3, 1)


def table(m, D):
    """The low round table on the great rug, bread and three bowls on it."""
    c = Vector((0.15, 0.0, -1.2))
    n0 = len(m.v)
    m.lathe([(0.001, 0.25), (0.44, 0.25), (0.46, 0.275), (0.44, 0.3), (0.001, 0.3)], 0, TAU, 16 if D >= 1 else 10, WOOD)
    for v in range(n0, len(m.v)):
        m.v[v] = m.v[v] + c
    for i in range(3):
        a = i / 3 * TAU + 0.4
        m.tube([c + Vector((math.sin(a) * 0.3, 0.03, math.cos(a) * 0.3)), c + Vector((math.sin(a) * 0.27, 0.26, math.cos(a) * 0.27))], [0.03, 0.04], 5, WOOD_D)
    if D < 1:
        return
    n0 = len(m.v)
    m.lathe([(0.001, 0.3), (0.15, 0.3), (0.17, 0.315), (0.15, 0.335), (0.001, 0.34)], 0, TAU, 10, OCHRE)
    for v in range(n0, len(m.v)):
        m.v[v] = m.v[v] + c + Vector((0.08, 0, 0.06))
    for i in range(3):
        a = i / 3 * TAU + 2.0
        b = c + Vector((math.sin(a) * 0.3, 0.3, math.cos(a) * 0.3))
        n0 = len(m.v)
        m.lathe([(0.001, 0.0), (0.03, 0.0), (0.055, 0.035), (0.062, 0.05)], 0, TAU, 8, CREAM)
        s = len(m.f)
        m.lathe([(0.001, 0.012), (0.03, 0.012), (0.05, 0.04), (0.062, 0.05)], 0, TAU, 8, CREAM)
        inward(m, s)
        for v in range(n0, len(m.v)):
            m.v[v] = m.v[v] + b


def rail(m, D):
    """The tack rail, by the wall to the left of the door as you come in: two forked posts and a pole across."""
    s = Stand(-1.95, 2.42)
    for sx in (-0.78, 0.78):
        m.tube([s.p(sx, 0.0, 0.0), s.p(sx, 1.24, 0.0)], [0.05, 0.04], 6 if D >= 1 else 4, WOOD)
        m.tube([s.p(sx, 1.14, 0.0), s.p(sx, 1.36, 0.07)], [0.034, 0.024], 5, WOOD)
        m.tube([s.p(sx, 1.14, 0.0), s.p(sx, 1.36, -0.07)], [0.034, 0.024], 5, WOOD)
    m.tube([s.p(-0.92, 1.21, 0.0), s.p(0.0, 1.2, 0.0), s.p(0.92, 1.21, 0.0)], 0.034, 6 if D >= 1 else 4, WOOD_D)


def door(m, D):
    """The door from inside: its frame, two painted leaves shut, the bar across them."""
    dz = RI - 0.03
    for sx in (-0.56, 0.56):
        m.box((sx, 0.9, dz), (0.14, 1.8, 0.2), WOOD_D)
    m.box((0, 1.78, dz), (1.3, 0.16, 0.22), WOOD_D)
    m.box((0, 0.05, dz), (1.2, 0.1, 0.22), WOOD_D)
    for sx in (-0.245, 0.245):
        m.box((sx, 0.9, dz + 0.02), (0.47, 1.6, 0.07), DOOR)
        for sy in (0.52, 1.26):
            m.box((sx, sy, dz - 0.02), (0.34, 0.6, 0.02), DOOR)
            m.box((sx, sy, dz - 0.034), (0.17, 0.17, 0.016), OCHRE, rot=(0, 0, math.pi / 4))
    m.box((0, 0.95, dz - 0.05), (0.9, 0.07, 0.035), WOOD)
    # the felt above the lintel, and the gap's felt beside the posts
    s = len(m.f)
    gap = math.asin(0.6 / RI)
    m.lathe([(RI, 1.84), (RI, roof_y(0.086) + 0.03)], -gap, gap, 4, FELT)
    inward(m, s)


def instrument(m, D):
    """A dombra hung on the lattice to the right of the door."""
    if D < 1:
        return
    s = Stand(0.95, RL - 0.07)
    m.tube([s.p(0, 0.92, 0.0), s.p(0, 0.98, 0.0), s.p(0, 1.1, 0.0), s.p(0, 1.22, 0.0), s.p(0, 1.3, 0.0)], [0.02, 0.085, 0.105, 0.07, 0.022], 8, WOOD)
    m.tube([s.p(0, 1.3, 0.0), s.p(0.01, 1.86, 0.0)], [0.018, 0.014], 5, WOOD_D)
    s.box(m, (0.012, 1.9, 0.0), (0.035, 0.1, 0.03), WOOD_D)


def inside(D):
    m = Mesh()
    shell(m, D)
    floor(m, D)
    hearth(m, D)
    honour(m, D)
    bed(m, D)
    table(m, D)
    rail(m, D)
    door(m, D)
    instrument(m, D)
    return m


# ------------------------------------------------------------------------------------------------------------ the export


def bake(m):
    """Into Blender, and what each place sees: the crown's opening, the hearth's fire, the room about it."""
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
    hole = [Vector((0, TOP + 0.03, 0))]
    for k, rr in ((6, 0.5), (8, 0.9)):
        for i in range(k):
            a = i / k * TAU + rr
            hole.append(Vector((math.sin(a) * RING * rr, TOP + 0.03, math.cos(a) * RING * rr)))
    fire = [HEARTH + Vector((0, 0.2, 0))]
    for i in range(6):
        a = i / 6 * TAU
        fire.append(HEARTH + Vector((math.sin(a) * 0.3, 0.16 + 0.1 * (i % 2), math.cos(a) * 0.3)))
    dirs = []
    for i in range(24):
        z = (i + 0.5) / 24
        r = math.sqrt(1 - z * z)
        a = i * 2.39996
        dirs.append(Vector((r * math.cos(a), z, r * math.sin(a))))

    def sees(o, n, pts):
        got = 0
        for s in pts:
            d = s - o
            ln = d.length
            if ln < 1e-4 or d.dot(n) <= 0:
                continue
            if tree.ray_cast(o, d / ln, ln - 0.03)[0] is None:
                got += 1
        return got / len(pts)

    sky, hearth_, room = [], [], []
    for v in bm.verts:
        n = v.normal if v.normal.length > 0.5 else Vector((0, 1, 0))
        o = v.co + n * 0.012
        sky.append(sees(o, n, hole))
        hearth_.append(sees(o, n, fire))
        t = n.orthogonal().normalized()
        bt = n.cross(t)
        free = 0
        for d in dirs:
            if tree.ray_cast(o, t * d.x + n * d.y + bt * d.z, 0.5)[0] is None:
                free += 1
        room.append(free / len(dirs))
    return bm, sky, hearth_, room


def export(name, m):
    bm, sky, fire, room = bake(m)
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
    b8 = lambda x: int(round(max(0.0, min(1.0, x)) * 255))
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
                col.append((b8(sky[vi]), mat, b8(fire[vi]), b8(room[vi])))
            idx.append(k)
    return dict(pos=pos, nor=nor, uv=uv, col=col, idx=idx)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    meshes = []
    for lv, D in camp.LEVELS:
        e = export('inside_' + lv, inside(D))
        meshes.append(('inside', lv, e))
        say('inside', lv, len(e['idx']) // 3, 'tris', len(e['pos']), 'verts')
    camp.write(meshes)
    if camp.BLEND:
        bpy.ops.wm.save_as_mainfile(filepath=camp.BLEND)
