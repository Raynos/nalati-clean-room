# A beast's base mesh: a quad cage of its left half, made from the measures
# in its anatomy (beast.A; a Mirror modifier makes the right). One skin: the
# trunk, neck and head are a run of rings, each leg a run of rings bridged
# into an opening in the trunk's lower side, the ear drawn up out of the
# skull. The horse's cage (tools/horse/room/blender/cage.py), on any measures.
#
# The cage carries the texture layout too (subdivision takes it to the game
# mesh): the trunk, neck and head are one sheet from the top line to the
# under line; each leg is a sheet cut down its inner side; the ear another.
# The right half lies on the same texels as the left.
import math
import os
import sys

import bmesh
import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from lib import B
from beast import A, hull_point, leg_point

# where each sheet lies in the texture: u0, v0, u1, v1
RECT = dict(hull=(0.008, 0.425, 0.992, 0.992), fore=(0.008, 0.215, 0.492, 0.410), hind=(0.508, 0.215, 0.992, 0.410), ear=(0.008, 0.008, 0.100, 0.200))
# the rest of the texture (u from 0.11, v under 0.2) is for the jaw, the tail and the small parts (parts.py)


def build_cage():
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    H = A.HALF
    n = len(A.HULL)

    # which sheet a face is of rides on it through every subdivision: 0 trunk, neck and head, 1 fore leg, 2 hind leg, 3 ear
    sheet = bm.faces.layers.int.new('sheet')
    now = [0]

    def mk(verts, uvs):
        f = bm.faces.new(verts)
        f[sheet] = now[0]
        for l, t in zip(f.loops, uvs):
            l[uv].uv = t
        return f

    def inrect(rect, s, t):
        return (rect[0] + (rect[2] - rect[0]) * s, rect[1] + (rect[3] - rect[1]) * t)

    V = [[bm.verts.new(B(hull_point(A.HULL[i], j * math.pi / H))) for j in range(H + 1)] for i in range(n)]
    for i in range(n):
        V[i][0].co.x = 0
        V[i][H].co.x = 0
    # along the sheet a station takes room by its distance from the last, and more where he is slender (the head, the neck)
    mid = [((s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2) for s in A.HULL]
    girth = [math.hypot(s[0][0] - s[1][0], s[0][1] - s[1][1]) + 2 * s[2] for s in A.HULL]
    su = [0.0]
    for i in range(1, n):
        d = math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1])
        su.append(su[-1] + d * (1.1 / ((girth[i] + girth[i - 1]) / 2)) ** 0.6)
    CAPU = 0.014
    su = [CAPU + (1 - 2 * CAPU) * s / su[-1] for s in su]
    huv = lambda i, j: inrect(RECT['hull'], su[i], 1 - j / H)

    holes = set()
    for i0, i1 in (A.HIND_HOLE, A.FORE_HOLE):
        for i in range(i0, i1):
            for j in range(A.HOLE_J[0], A.HOLE_J[1]):
                holes.add((i, j))
    ear_face = (A.THROAT, 1)
    faces = {}
    for i in range(n - 1):
        for j in range(H):
            if (i, j) in holes or (i, j) == ear_face:
                continue
            faces[(i, j)] = mk((V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]), (huv(i, j), huv(i + 1, j), huv(i + 1, j + 1), huv(i, j + 1)))

    # the ends: a ladder across his middle
    def cap(i, push, du):
        mids = [None]
        muv = [None]
        for k in range(1, H):
            g = lib.G(V[i][k].co)
            mids.append(bm.verts.new(B((0, g[1], g[2] + push))))
            muv.append(inrect(RECT['hull'], su[i] + du, 1 - k / H))
        mk((V[i][0], V[i][1], mids[1]), (huv(i, 0), huv(i, 1), muv[1]))
        for k in range(1, H - 1):
            mk((V[i][k], V[i][k + 1], mids[k + 1], mids[k]), (huv(i, k), huv(i, k + 1), muv[k + 1], muv[k]))
        mk((V[i][H - 1], V[i][H], mids[H - 1]), (huv(i, H - 1), huv(i, H), muv[H - 1]))

    cap(0, A.CAPS[0], -CAPU * 0.8)
    cap(n - 1, A.CAPS[1], CAPU * 0.8)

    # the legs: rings of LEGN points; the opening is two faces along the trunk and three round it
    LEGN = 10
    ang = [math.radians(18 + 36 * k) for k in range(LEGN)]
    SEAM = 7  # the inner side: the sheet is cut there

    def leg(table, hole, rect):
        rings = [[bm.verts.new(B(leg_point(row, a))) for a in ang] for row in table]
        i0, i1 = hole
        im = i0 + 1
        j0, j1 = A.HOLE_J
        # round the opening as round the leg, from just outside its front
        rim = [V[i1][j0 + 1], V[i1][j0], V[im][j0], V[i0][j0], V[i0][j0 + 1], V[i0][j0 + 2], V[i0][j1], V[im][j1], V[i1][j1], V[i1][j0 + 2]]
        rows = [rim] + rings
        # down the sheet a ring takes room by its distance from the last, and more where the leg is slender
        ys = [table[0][0] + A.RIM_UP] + [r[0] for r in table]
        gs = [1.0] + [(r[1] - r[2]) + r[4] + r[5] for r in table]
        sv = [0.0]
        for k in range(1, len(rows)):
            sv.append(sv[-1] + (ys[k - 1] - ys[k]) * (0.5 / ((gs[k] + gs[k - 1]) / 2)) ** 0.5)
        sv = [s / sv[-1] for s in sv]
        luv = lambda k, c: inrect(rect, sv[k], c / LEGN)
        for k in range(len(rows) - 1):
            for m in range(LEGN):
                c = (m - SEAM) % LEGN
                m2 = (m + 1) % LEGN
                mk((rows[k][m], rows[k][m2], rows[k + 1][m2], rows[k + 1][m]), (luv(k, c), luv(k, c + 1), luv(k + 1, c + 1), luv(k + 1, c)))
        last = rings[-1]
        e = luv(len(rows) - 1, 0)
        for k in range(4):
            mk((last[k], last[k + 1], last[8 - k], last[9 - k]), (e, e, e, e))
        return rim, rings

    now[0] = 1
    rimF, ringsF = leg(A.FORE, A.FORE_HOLE, RECT['fore'])
    now[0] = 2
    rimH, ringsH = leg(A.HIND, A.HIND_HOLE, RECT['hind'])
    now[0] = 3

    # the shoulder and the haunch stand proud of the trunk's own section: the opening's rim is set out
    def setout(rim, dx_outer, dz_front, dz_back):
        for m, a in enumerate(ang):
            ox, oz = max(0.0, math.sin(a)), math.cos(a)
            g = lib.G(rim[m].co)
            rim[m].co = B((g[0] + dx_outer * ox, g[1], g[2] + (dz_front if oz > 0 else dz_back) * abs(oz)))

    setout(rimF, *A.SETOUT['fore'])
    setout(rimH, *A.SETOUT['hind'])

    # the ear: drawn up out of the poll's side
    base = [V[A.THROAT][1], V[A.THROAT + 1][1], V[A.THROAT + 1][2], V[A.THROAT][2]]  # rear-inner, front-inner, front-outer, rear-outer
    e = A.EAR
    ll = math.sqrt(sum(c * c for c in e['lean']))
    lean = [c / ll for c in e['lean']]
    rows = [base]
    hs = [0.0]
    # height up the ear, half width (x), half depth (z)
    # an upright ear's rings lie level (x, z). A lopped one's ('square') lie square to its own length: across is the
    # way that is x for an upright ear, turned with the lean, and the other way is fore and aft
    eu, ev = (1.0, 0.0, 0.0), (0.0, 0.0, 1.0)
    if e.get('square'):
        eu = (lean[1], -lean[0], 0.0)
        ul = math.sqrt(sum(c * c for c in eu))
        eu = tuple(c / ul for c in eu)
        ev = (eu[1] * lean[2] - eu[2] * lean[1], eu[2] * lean[0] - eu[0] * lean[2], eu[0] * lean[1] - eu[1] * lean[0])
    for hgt, rx, rz in e['rings']:
        c = [e['base'][k] + lean[k] * hgt for k in range(3)]
        rows.append([bm.verts.new(B(tuple(c[k] + sx * rx * eu[k] + sz * rz * ev[k] for k in range(3)))) for sx, sz in ((-1, -1), (-1, 1), (1, 1), (1, -1))])
        hs.append(hgt / e['length'])
    euv = lambda k, c: inrect(RECT['ear'], c / 4, hs[k] * 0.9)
    for k in range(len(rows) - 1):
        for m in range(4):
            m2 = (m + 1) % 4
            mk((rows[k][m], rows[k][m2], rows[k + 1][m2], rows[k + 1][m]), (euv(k, m), euv(k, m + 1), euv(k + 1, m + 1), euv(k + 1, m)))
    tip = bm.verts.new(B([e['base'][k] + lean[k] * e['length'] for k in range(3)]))
    for m in range(4):
        mk((rows[-1][m], rows[-1][(m + 1) % 4], tip), (euv(len(rows) - 1, m), euv(len(rows) - 1, m + 1), inrect(RECT['ear'], (m + 0.5) / 4, 1.0)))

    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    # an open half has no inside to tell by: a face on his side must look out to his left
    if faces[(A.HIND_HOLE[1] + 1, 4)].normal.x < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])

    me = bpy.data.meshes.new('Cage')
    bm.to_mesh(me)
    bm.free()
    obj = lib.link(bpy.data.objects.new('Cage', me))
    for p in me.polygons:
        p.use_smooth = True
    mir = obj.modifiers.new('Mirror', 'MIRROR')
    mir.use_axis = (True, False, False)
    mir.use_clip = True
    mir.use_mirror_merge = True
    mir.merge_threshold = 1e-4
    return obj


if __name__ == '__main__':
    lib.fresh()
    cage = build_cage()
    print('cage: %d verts, %d faces (his left half)' % (len(cage.data.vertices), len(cage.data.polygons)))
    lib.save_blend('cage.blend')
