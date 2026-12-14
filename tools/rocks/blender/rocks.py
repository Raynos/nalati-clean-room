# The zone's rocks, built by script (docs/REMASTER-ZONE.md, thing 5; the graphics bible 5.6 and 5.7):
#   /opt/homebrew/bin/blender -b --python tools/rocks/blender/rocks.py -- <out.bin> [--blend <file.blend>]
# Three rocks, each a block of bedded stone: a rounded box (a superellipsoid) split by fracture planes, its beds
# standing out and stepping back where the strata part, weathered by noise, sat on a flat bed buried in the ground.
# Each is written at three levels (near, mid, far) into one binary file the game reads (src/world/rocks.ts):
#   4 bytes: the header's length; the header (JSON): for each mesh its name, level, counts and offsets;
#   then for each mesh: positions (float32 xyz), normals (float32 xyz), colour (uint8 rgba), indices (uint16).
# Colour: r how open the place is to the sky (1 open, 0 in a crease), g the tone of the bed it lies in, b how far
# it is an edge that stands out (the lit lip of a bed, the arris of a fracture), a 255.
# A rock is about 2 m across at scale 1 (x and z in -1..1), its top near y 0.9, its bed at y -0.35 (sunk).
#
# The cliffs (the bible 5.13): three walls of bedded stone for the zone's steep faces (src/world/cliffs.ts), each
# 8 m across (x -4..4) and 8 m up (y 0..8), its face toward +z and its back at z -2.6 (the back and the bottom are
# cut away: they are in the hill). Beds 0.4 to 1.1 m thick and now and then a massive one of 1.4 to 2.4 m, each
# standing out or set back on its own (±0.45 m), split into blocks by three to five joints that run up through
# the beds; a block's face leans and skews, one in ten has fallen out (an alcove); the blocks are joined into one
# solid by a voxel remesh (8 cm), worn round, weathered by noise, and the whole face bows in and out over metres.
# The face steps: ledges where a bed stands out under one set back. They are written as marks (the header's
# `marks`), where the game sets a tuft of grass.
# The tuft: a few blades, colour a 0 (the game paints it as grass; r the light at the blade, g how far up it).
# The scree: two patches of loose stones (4 m across), lying on y 0, for the slopes under the rock.
# The files (the load budget, docs/FEEL.md): rocks.bin, the rocks' middle and far builds, which the world waits for;
# cliffs.bin, the walls', the scree's and the tuft's, and the ledges' marks, fetched after the title; rocks-near.bin,
# every piece's near build, which only the desktop fetches.
import json
import math
import os
import random
import struct
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = ARGS[0] if ARGS else '/tmp/rocks.bin'
BLEND = ARGS[ARGS.index('--blend') + 1] if '--blend' in ARGS else ''

# name, seed, half-size (x, y, z), squareness (superellipsoid exponent), bed spacing (m at scale 1), dip (radians)
ROCKS = [
    ('boulder', 11, (1.0, 0.78, 0.86), 2.8, 0.26, 0.16),
    ('block', 23, (0.95, 0.9, 0.82), 3.3, 0.2, 0.12),
    ('slab', 37, (1.0, 0.56, 0.92), 3.6, 0.18, 0.22),
]
# triangles at each level
LEVELS = [('near', 1600), ('mid', 360), ('far', 72)]
# name, seed, dip (m a metre across)
CLIFFS = [('cliff-a', 51, 0.05), ('cliff-b', 67, -0.07), ('cliff-c', 83, 0.0), ('cliff-d', 29, 0.04)]
# the seeds of the walls that are outcrops (set_back): cliff-c and cliff-d, which the game stands on the steep hills,
# where a wall has grass round it; cliff-a and cliff-b make the cliffs' faces (src/world/cliffs.ts)
CROPS = {83, 29}
# (lite: the phone's far wall)
CLIFF_LEVELS = [('near', 5000), ('mid', 900), ('far', 140), ('lite', 56)]
# how far each level of a wall gathers the full build's normals (metres): wider as the level is coarser
CLIFF_BLUR = {'near': 0.22, 'mid': 0.4, 'far': 0.8, 'lite': 2.4}
# how much each level's relief is smoothed before it is decimated (iterations)
CLIFF_CALM = {'near': 0, 'mid': 3, 'far': 16, 'lite': 30}
SCREES = [('scree-a', 91, 2.0, 2.0), ('scree-b', 97, 1.5, 2.6)]
# how much of a slab level's face normal is the face's own, the rest the wall's (FACE_N, out and a little up)
SLAB_FLAT = {'mid': 0.6, 'far': 0.45, 'lite': 0.45}
FACE_N = Vector((0.0, 0.2, 1.0)).normalized()


def say(*a):
    print('[rocks]', *a, flush=True)


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def sgn_pow(v, p):
    return math.copysign(abs(v) ** p, v)


def hash1(i, seed):
    return random.Random(i * 7919 + seed * 104729).random()


def build(name, seed, half, sq, bed, dip):
    rng = random.Random(seed)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6, radius=1.0)
    ob = bpy.context.active_object
    ob.name = name
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    # the beds' frame: tilted a little, each rock its own way
    az = rng.random() * math.tau
    up = Vector((math.sin(dip) * math.cos(az), math.cos(dip), math.sin(dip) * math.sin(az))).normalized()
    # fracture planes: a few big faces on the sides and one across the top
    planes = []
    for k in range(7):
        a = rng.random() * math.tau
        el = rng.uniform(-0.25, 0.45)
        n = Vector((math.cos(a) * math.cos(el), math.sin(el), math.sin(a) * math.cos(el))).normalized()
        planes.append((n, rng.uniform(0.62, 0.86)))
    planes.append(((up + Vector((rng.uniform(-0.2, 0.2), 0, rng.uniform(-0.2, 0.2)))).normalized(), rng.uniform(0.6, 0.78)))
    beds = {}
    for v in bm.verts:
        d = v.co.normalized()
        # the superellipsoid: a rounded box
        p = Vector((sgn_pow(d.x, 2.0 / sq), sgn_pow(d.y, 2.0 / sq), sgn_pow(d.z, 2.0 / sq)))
        p = Vector((p.x * half[0], p.y * half[1], p.z * half[2]))
        # fractures: past a plane the stone is cut back onto it
        for n, off in planes:
            s = p.dot(n) - off * max(half)
            if s > 0:
                p -= n * s * 0.94
        # the beds: each stands out or steps back on its own, and where two part there is a groove
        b = p.dot(up) / bed
        q = math.floor(b)
        f = b - q
        out = 1.0 + (hash1(int(q) + 50, seed) - 0.5) * 0.2
        groove = 1.0 - 0.07 * (1.0 - min(1.0, min(f, 1.0 - f) / 0.12))
        h = p - up * p.dot(up)
        p = up * p.dot(up) + h * out * groove
        beds[v.index] = (int(q), f)
        # weathering
        w = noise.fractal(p * 2.3 + Vector((seed, 0, 0)), 0.55, 2.1, 4)
        w1 = noise.noise(p * 0.9 + Vector((0, 0, seed)))
        w2 = noise.noise(p * 7.0 + Vector((0, seed, 0)))
        p += d * (w * 0.045 + w1 * 0.07 + w2 * 0.012)
        # the buried bed
        if p.y < -0.35:
            p.y = -0.35 - (p.y + 0.35) * 0.05
        v.co = p
    bm.normal_update()
    # the sky's view of each place (rays over the hemisphere about its normal), and how far it stands out
    tree = BVHTree.FromBMesh(bm)
    dirs = []
    for i in range(24):
        z = (i + 0.5) / 24
        r = math.sqrt(1 - z * z)
        a = i * 2.39996
        dirs.append(Vector((r * math.cos(a), z, r * math.sin(a))))
    colours = {}
    for v in bm.verts:
        n = v.normal
        t = n.orthogonal().normalized()
        bt = n.cross(t)
        o = v.co + n * 0.01
        free = 0
        for d in dirs:
            w = t * d.x + n * d.y + bt * d.z
            hit = tree.ray_cast(o, w, 1.2)
            if hit[0] is None and o.y + w.y * 0.6 > -0.33:
                free += 1
        sky = free / len(dirs)
        # standing out: the place is further from its neighbours' mean along its normal than they are
        nb = [e.other_vert(v).co for e in v.link_edges]
        mean = sum(nb, Vector()) / max(1, len(nb))
        conv = (v.co - mean).dot(n)
        q, f = beds[v.index]
        tone = hash1(q + 900, seed)
        lip = max(0.0, min(1.0, (f - 0.78) / 0.2))
        colours[v.index] = (sky, tone, max(0.0, min(1.0, conv * 60.0 + lip * 0.6)))
    bm.to_mesh(me)
    bm.free()
    return ob, colours


def level(src, colours, tris, blur=0.0, calm=0):
    ob = src.copy()
    ob.data = src.data.copy()
    ob.name = src.name + '_' + str(tris)
    bpy.context.collection.objects.link(ob)
    # (in triangles: a remeshed source is quads)
    have = sum(len(p.vertices) - 2 for p in ob.data.polygons) * 1.0
    if calm:
        # a coarse level of a wall: brought down to 1,500 triangles, its relief smoothed over metres, and only then
        # decimated, so it is a gently bowed face and not a field of spikes whose own shadows fall as triangles (the
        # full build's normals, gathered, then carry the slabs)
        md = ob.modifiers.new('pre', 'DECIMATE')
        md.ratio = min(1.0, 1500 / have)
        bpy.context.view_layer.objects.active = ob
        for o in bpy.context.selected_objects:
            o.select_set(False)
        ob.select_set(True)
        bpy.ops.object.modifier_apply(modifier=md.name)
        have = sum(len(p.vertices) - 2 for p in ob.data.polygons) * 1.0
        md = ob.modifiers.new('calm', 'SMOOTH')
        md.factor = 1.0
        md.iterations = calm
        bpy.context.view_layer.objects.active = ob
        for o in bpy.context.selected_objects:
            o.select_set(False)
        ob.select_set(True)
        bpy.ops.object.modifier_apply(modifier=md.name)
    if tris < have:
        md = ob.modifiers.new('dec', 'DECIMATE')
        md.ratio = tris / have
        bpy.context.view_layer.objects.active = ob
        for o in bpy.context.selected_objects:
            o.select_set(False)
        ob.select_set(True)
        bpy.ops.object.modifier_apply(modifier=md.name)
    me = ob.data
    me.calc_loop_triangles()
    # colours from the full rock's nearest place
    kd = KDTree(len(src.data.vertices))
    for v in src.data.vertices:
        kd.insert(v.co, v.index)
    kd.balance()
    vcol = []
    for v in me.vertices:
        _, i, _ = kd.find(v.co)
        vcol.append(colours[i])
    if blur > 0:
        # a wall: one normal a place, the full build's normals gathered over `blur` metres, so a slab's face shades
        # as one built form and its arrises read bevelled at any level, never as the decimation's facets
        sn = [None] * len(me.vertices)
        for v in me.vertices:
            acc = Vector()
            for _, i, d in kd.find_range(v.co, blur):
                acc += src.data.vertices[i].normal * (1.0 - d / blur * 0.7)
            sn[v.index] = acc.normalized() if acc.length > 1e-6 else v.normal.copy()
        norm_of = lambda li: sn[me.loops[li].vertex_index]
    else:
        # a fracture's edge is sharp, a weathered round is not
        me.set_sharp_from_angle(angle=math.radians(34 if tris > 200 else 50))
        cn = me.corner_normals
        norm_of = lambda li: cn[li].vector
    verts = {}
    pos, nor, col, idx = [], [], [], []
    for lt in me.loop_triangles:
        for li in lt.loops:
            vi = me.loops[li].vertex_index
            n = norm_of(li)
            key = (vi, round(n.x, 2), round(n.y, 2), round(n.z, 2))
            k = verts.get(key)
            if k is None:
                k = len(pos)
                verts[key] = k
                pos.append(tuple(me.vertices[vi].co))
                nor.append((n.x, n.y, n.z))
                c = vcol[vi]
                col.append(tuple(int(max(0, min(255, round(x * 255)))) for x in c) + (255,))
            idx.append(k)
    # (a triangle's winding as the game draws it: counter-clockwise from outside)
    return dict(pos=pos, nor=nor, col=col, idx=idx)


def sky_colours(bm, reach, floor_y, tone_of, lip_of=None):
    """r the sky's view (rays over the hemisphere), g a tone, b how far the place stands out."""
    tree = BVHTree.FromBMesh(bm)
    dirs = []
    for i in range(24):
        z = (i + 0.5) / 24
        r = math.sqrt(1 - z * z)
        a = i * 2.39996
        dirs.append(Vector((r * math.cos(a), z, r * math.sin(a))))
    out = {}
    for v in bm.verts:
        n = v.normal
        t = n.orthogonal().normalized()
        bt = n.cross(t)
        o = v.co + n * 0.02
        free = 0
        for d in dirs:
            w = t * d.x + n * d.y + bt * d.z
            hit = tree.ray_cast(o, w, reach)
            if hit[0] is None and o.y + w.y * reach * 0.5 > floor_y:
                free += 1
        nb = [e.other_vert(v).co for e in v.link_edges]
        mean = sum(nb, Vector()) / max(1, len(nb))
        conv = (v.co - mean).dot(n)
        lip = lip_of(v) if lip_of else 0.0
        out[v.index] = (free / len(dirs), tone_of(v), max(0.0, min(1.0, conv * 30.0 + lip)))
    return out


def set_back(x, yb, W, H, seed, lo=None, hi=None):
    """How far a wall's face stands back at a place (x across it, yb up its own beds), m.
    A wall of a cliff (cliff-a, cliff-b) stands among others that overlap it: its ends go back 0.6 m, so no wall
    shows its outline and the face stays covered, and its top rolls back about a metre, so a face of them is not a
    stair of level treads.
    An outcrop (CROPS: cliff-c) stands on a steep hill with grass round it (3b: a wall there, its ends 0.6 m back,
    stood off the slope as a box with a side 3 m deep, and a hill of them was a stair of cubes). Its two ends turn
    back into the hill, each its own depth and reach, the turn wandering up it, and its top rolls back, so it is a
    buttress that swells out of the slope; and each bed (from `lo` to `hi` across) dives to the back over its own
    last metre and a half, so a bed pinches out into the hill and does not end in a square side."""
    top = 1.9 + 0.8 * hash1(630, seed) + 0.5 * noise.noise(Vector((x * 0.4, seed * 0.9, 3.0)))
    ey = min(1.0, max(0.0, (yb - (H - top)) / (top + 0.4)))
    if seed not in CROPS:
        ex = min(1.0, max(0.0, (abs(x) - (W / 2 - 1.8)) / 2.4))
        return ex * ex * (3 - 2 * ex) * 0.6 + ey * ey * (0.9 + 0.4 * hash1(640, seed))
    dive = 0.0
    if lo is not None:
        e2 = min(1.0, max(0.0, 1.0 - min(x - lo, hi - x) / 1.3))
        dive = e2 * e2 * 2.6
    wob = noise.noise(Vector((yb * 0.33, seed * 1.7, 0.0)))
    side = 0 if x < 0 else 1
    reach = 1.7 + 0.9 * hash1(side + 610, seed) + wob * 0.5
    depth = 1.2 + 0.8 * hash1(side + 620, seed)
    ex = min(1.0, max(0.0, (abs(x) - (W / 2 - reach)) / (reach + 0.5)))
    return ex * ex * (3 - 2 * ex) * depth + ey * ey * (1.5 + 0.6 * hash1(640, seed)) + dive


def cliff(name, seed, dip):
    """A wall of bedded stone: strata of blocks, joined into one solid by a voxel remesh, then weathered."""
    rng = random.Random(seed)
    W, H, D = 8.0, 8.0, 2.6
    layers = []
    y = -0.4
    while y < H + 0.3:
        # slabs: a massive bed now and then, the rest a metre or so (fewer and larger blocks, so a coarse level keeps
        # each one's face, where thin beds of small blocks came down to a field of facets)
        t = rng.uniform(2.2, 3.6) if rng.random() < 0.5 else rng.uniform(1.1, 1.8)
        # (a face runs up through two or three beds on one plane, then steps back or out at a ledge: every bed at its
        # own depth was a wall of tiles)
        lout = layers[-1][2] + rng.uniform(-0.05, 0.05) if layers and rng.random() < 0.55 else rng.uniform(-0.65, 0.55)
        if seed in CROPS:
            # (an outcrop: more and thinner beds, each more its own depth and all further out. Its ends and top go
            # back into the hill, and what is left between them must still be a mass of ledges that stands out of it;
            # three massive beds on one plane were a drum)
            t = rng.uniform(1.8, 2.6) if rng.random() < 0.3 else rng.uniform(0.9, 1.5)
            lout = layers[-1][2] + rng.uniform(-0.08, 0.08) if layers and rng.random() < 0.3 else rng.uniform(0.0, 0.75)
            # (and its top beds do not stand out over the ones under them: a cap on every outcrop was a row of huts)
            if y + t / 2 > 0.62 * H:
                lout = min(lout, 0.2 if y + t / 2 < 0.8 * H else -0.1)
        layers.append((y, y + t, lout))
        y += t
    # (Gate 4, B7: every near and middle cliff was "a quilt of square blocks". A bed of 1 to 3.6 m split every 2 m by
    # joints, each block at its own depth, lean and tone, made a grid of near-square tiles, each with a lit lip and a
    # dark underside. Real rock (refs: tianshan-river-20m-glacial-gorge) parts into a few big masses, each a plane or
    # two that catch the sun or turn from it. So the beds go in packages of one to three that break as one, the
    # joints run up through a whole package, and each mass between two joints is one face, leaning and turned its own
    # way: tall facets, few ledges, and the light, not a tone, tells one from the next.)
    # the packages: runs of beds that stand on one face (an outcrop's beds part more often)
    packs = []
    li = 0
    while li < len(layers):
        n = rng.choice([1, 1, 2] if seed in CROPS else [1, 2, 2, 3])
        packs.append((li, min(len(layers) - 1, li + n - 1)))
        li += n
    # the joints: a few cracks plumb through the wall, each package's own a little to one side, and one in four shut
    nj = rng.randint(2, 3) + (1 if seed in CROPS else 0)
    joints = [-W / 2 + (k + 0.5 + rng.uniform(-0.25, 0.25)) * W / nj for k in range(nj)]
    bm = bmesh.new()
    fronts = [[] for _ in layers]
    blocks = []
    pout = None
    for pi, (l0, l1) in enumerate(packs):
        y0, y1 = layers[l0][0], layers[l1][1]
        # the package's face: as the one under it for the most part, now and then a step out or back
        if pout is None or rng.random() < 0.45:
            pout = rng.uniform(-0.5, 0.4)
        else:
            pout += rng.uniform(-0.12, 0.12)
        lout = pout
        if seed in CROPS:
            lout = max(lout, 0.0) + 0.2
            if (y0 + y1) / 2 > 0.62 * H:
                lout = min(lout, 0.2 if (y0 + y1) / 2 < 0.8 * H else -0.1)
        cuts = sorted(j + rng.uniform(-0.35, 0.35) for j in joints if rng.random() < 0.75)
        # each package ends where it ends: ragged sides that interlock with the next wall, never one rounded outline
        lo, hi = -W / 2 - rng.uniform(-1.4, 1.0), W / 2 + rng.uniform(-1.4, 1.0)
        if seed in CROPS:
            # (an outcrop's upper beds are the shorter, each end its own: its outline is a mound's, not a wall's)
            t = max(0.0, min(1.0, (y0 + y1) / 2 / H)) ** 2
            lo += t * (0.2 + 1.3 * hash1(pi + 700, seed))
            hi -= t * (0.2 + 1.3 * hash1(pi + 720, seed))
        # (a joint is not plumb: it runs up the package at its own slant, so a mass is a trapezoid and not a tile)
        hgt = y1 - y0
        edges = [(lo, lo + rng.uniform(-0.3, 0.3))] + [(c, c + rng.uniform(-0.12, 0.12) * hgt) for c in cuts if lo + 0.6 < c < hi - 0.6] + [(hi, hi + rng.uniform(-0.3, 0.3))]
        row = []
        ptone = rng.random()
        for (x0, t0), (x1, t1) in zip(edges[:-1], edges[1:]):
            # a joint open, a crack, or shut (the masses touch, and their two faces meet at an edge, not a slit)
            r = rng.random()
            gap = rng.uniform(0.07, 0.14) if r < 0.3 else (rng.uniform(0.02, 0.04) if r < 0.65 else 0.0)
            x1, t1 = x1 - gap, t1 - gap
            if min(x1 - x0, t1 - t0) < 0.5:
                continue
            front = lout + rng.uniform(-0.2, 0.2)
            # now and then a mass has fallen out of the face: an alcove
            if rng.random() < 0.06:
                front -= rng.uniform(0.5, 0.9)
            # each mass is a plane of its own, turned so one end stands proud of the other by enough that the sun finds
            # one face and leaves the next (8 to 15 degrees), and near plumb (a face leant back to the sky was a pale
            # shingle); its top is not level: each corner rises into the package over it on its own
            lean = rng.uniform(-0.05, 0.02) * hgt
            skew = rng.uniform(0.07, 0.13) * (x1 - x0) * (1 if rng.random() < 0.5 else -1)
            ya, yb = y1 + rng.uniform(0.0, 0.5), y1 + rng.uniform(0.0, 0.5)
            vs = [bm.verts.new(p) for p in [(x0, y0 + x0 * dip, -D), (x1, y0 + x1 * dip, -D), (t1, yb + t1 * dip, -D), (t0, ya + t0 * dip, -D),
                                             (x0, y0 + x0 * dip, front - skew), (x1, y0 + x1 * dip, front + skew), (t1, yb + t1 * dip, front + skew + lean), (t0, ya + t0 * dip, front - skew + lean)]]
            for f in [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (3, 2, 6, 7), (0, 3, 7, 4), (1, 5, 6, 2)]:
                bm.faces.new([vs[i] for i in f])
            row.append((min(x0, t0), max(x1, t1), front + lean * 0.5, ptone * 0.85 + rng.random() * 0.15, (ya + yb) / 2))
            blocks.append(dict(li=l0, x0=x0, x1=x1, y0=y0, y1=y1, front=front, skew=skew, lean=lean, t0=t0, t1=t1, ya=ya, yb=yb))
        for li in range(l0, l1 + 1):
            fronts[li] = row
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ob.select_set(True)
    md = ob.modifiers.new('remesh', 'REMESH')
    md.mode = 'VOXEL'
    md.voxel_size = 0.08
    md.adaptivity = 0.0
    bpy.ops.object.modifier_apply(modifier=md.name)
    # the arrises worn round a little
    md = ob.modifiers.new('smooth', 'SMOOTH')
    md.factor = 0.5
    md.iterations = 1
    bpy.ops.object.modifier_apply(modifier=md.name)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.normal_update()
    def layer_at(co):
        yy = co.y - co.x * dip
        for li, (y0, y1, _) in enumerate(layers):
            if yy < y1:
                return li, (yy - y0) / (y1 - y0)
        return len(layers) - 1, 1.0
    # each bed's own two ends (set_back)
    ends = {li: (row[0][0], row[-1][1]) for li, row in enumerate(fronts) if row}
    # weathering: the arrises chipped and rounded, the faces rippled, more on the front than the beds
    for v in bm.verts:
        p = v.co
        w = noise.fractal(p * 1.7 + Vector((seed, 0, 0)), 0.55, 2.1, 4)
        w1 = noise.noise(p * 0.45 + Vector((0, 0, seed)))
        w2 = noise.noise(p * 6.0 + Vector((0, seed, 0)))
        # and the whole face bows in and out over metres, so no two walls meet on one plane
        bow = noise.noise(Vector((p.x * 0.16, p.y * 0.16, seed * 0.37))) * 0.7
        # and the wall's own sides and top go back into the hill, so where walls overlap their middles meet in one face
        # and no wall shows its outline (each one read as a cushion when its edges stood as proud as its middle)
        # (less the nearer a place is to the wall's back, which stays where it is: an end block is a thin one)
        lo, hi = ends.get(layer_at(p)[0], (-W / 2, W / 2))
        back = set_back(p.x, p.y - p.x * dip, W, H, seed, lo, hi) * min(1.0, max(0.0, (p.z + D) / (D - 0.6)))
        # (pass 3: a face stays a face. The swell over metres was 26 cm and made every block a pillow; it is 5 cm)
        # (a bed's end that has dived to the wall's back is cut away with the back, below: it is in the hill)
        v.co = p + v.normal * (w * 0.045 + w1 * 0.05 + w2 * 0.014) + Vector((0, 0, bow - back))
    bm.normal_update()
    # the back and the bottom are in the hill: cut away
    gone = [f for f in bm.faces if (f.normal.z < -0.6 and f.calc_center_median().z < -D + 0.5) or (f.normal.y < -0.8 and f.calc_center_median().y < 0.0) or f.calc_center_median().z < -D + 0.2]
    bmesh.ops.delete(bm, geom=gone, context='FACES')
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context='VERTS')
    bm.normal_update()
    tones = {li: hash1(li + 400, seed) for li in range(len(layers))}
    def tone_at(v):
        # each slab its own tone about its bed's, so the wall reads as built blocks, not one sheet
        li, _ = layer_at(v.co)
        x = v.co.x
        for b in fronts[li]:
            if b[0] - 0.15 <= x <= b[1] + 0.15:
                return max(0.0, min(1.0, tones[li] * 0.5 + b[3] * 0.5))
        return tones[li]
    def lip(v):
        li, f = layer_at(v.co)
        return max(0.0, (f - 0.82) / 0.18) * 0.6 * max(0.0, v.normal.y)
    colours = sky_colours(bm, 2.5, -1.0, tone_at, lip)
    bm.to_mesh(ob.data)
    bm.free()
    # the ledges: where a bed stands out under one set back, a tuft can grow on it
    marks = []
    for li in range(len(fronts) - 1):
        y1 = layers[li][1]
        if y1 < 0.3 or y1 > H - 0.2:
            continue
        for x0, x1, f0, _, yt in fronts[li]:
            xm = (x0 + x1) / 2
            above = [r[2] for r in fronts[li + 1] if r[0] <= xm <= r[1]] if fronts[li + 1] is not fronts[li] else [f0]
            # (where no mass stands over this one, its whole top is a ledge)
            above = above or [f0 - 0.6]
            if f0 - above[0] > 0.2 and rng.random() < 0.8:
                # (on the ledge where the face now stands, on the mass's own top; none where it has turned back into
                # the hill)
                sb = set_back(xm, y1, W, H, seed, *ends[li])
                if sb < 1.0:
                    marks.append((round(xm + rng.uniform(-0.3, 0.3), 3), round(yt + xm * dip, 3), round((f0 + above[0]) / 2 + 0.05 - sb, 3)))
    return ob, colours, marks, dict(blocks=blocks, seed=seed, dip=dip, W=W, H=H, D=D, ends=ends)


def slab_level(src, colours, slabs, mode):
    """A wall's coarse level built from its own slabs, not decimated from the full build (pass 3): each slab a
    flat-faced block closed on every side (its front, top, underside, ends and back; at 'mid' its arrises bevelled),
    each face with its own normal. Every block runs back to the wall's own back, so the blocks abut there, and behind
    each bed's joints stands a dark core, so no joint is a slit of sky. (Pass 3 left the backs open and a top or an
    underside off where the next bed covered the block's middle: seen from above, behind or along the wall, the faces
    that were there hung in the air as loose plates.) Decimated, a wall of blocks came down to rounded
    pillows; built, it is square-jointed stone at any distance. 'lite' is a slab a bed."""
    W, H, D, seed, dip = slabs['W'], slabs['H'], slabs['D'], slabs['seed'], slabs['dip']
    kd = KDTree(len(src.data.vertices))
    for v in src.data.vertices:
        kd.insert(v.co, v.index)
    kd.balance()
    def zoff(x, y, li):
        bow = noise.noise(Vector((x * 0.16, y * 0.16, seed * 0.37))) * 0.7
        return bow - set_back(x, y - x * dip, W, H, seed, *slabs['ends'][li])
    blocks = slabs['blocks']
    if mode == 'lite':
        beds = {}
        for b in blocks:
            beds.setdefault(b['li'], []).append(b)
        blocks = []
        for li, row in sorted(beds.items()):
            blocks.append(dict(li=li, x0=min(b['x0'] for b in row), x1=max(b['x1'] for b in row), y0=row[0]['y0'], y1=row[0]['y1'],
                               front=sum(b['front'] for b in row) / len(row), skew=0.0, lean=sum(b['lean'] for b in row) / len(row)))
    if mode == 'far':
        # (3b) across the valley a bed's joints are shut: each block runs to the next, and blocks whose faces stand
        # within a hand of one another are one slab. Open, every joint was a dark line two pixels wide at 200 m and a
        # wall was a grid of them, a mason's; the beds' ledges and the faces that step are what rock shows from there.
        beds = {}
        for b in blocks:
            beds.setdefault(b['li'], []).append(b)
        blocks = []
        for li, row in sorted(beds.items()):
            row = sorted(row, key=lambda b: b['x0'])
            run = None
            for k, b in enumerate(row):
                x1 = row[k + 1]['x0'] if k + 1 < len(row) else b['x1']
                t1 = row[k + 1].get('t0', x1) if k + 1 < len(row) else b.get('t1', x1)
                if run and abs(run['front'] - b['front']) < 0.1:
                    run.update(x1=x1, t1=t1, yb=b.get('yb', b['y1']), skew=0.0)
                else:
                    run = dict(b, x1=x1, t1=t1)
                    blocks.append(run)
    if mode in ('far', 'lite') and seed in CROPS:
        # (and an outcrop's slab that runs through the place where the wall's end begins to turn back parts there, so the turn
        # is two or three faces and not one plane from the wall's middle to its end; on the phone's wall, a slab a
        # bed, its two corners alone would set the whole bed back)
        for cut in (-(W / 2 - 2.6), W / 2 - 2.6):
            for b in list(blocks):
                if not b['x0'] + 0.5 < cut < b['x1'] - 0.5:
                    continue
                if mode == 'lite':
                    # (the phone's: one slab still, its face bent at the two places, 20 triangles and not 36)
                    b['xs'] = sorted(b.get('xs', [b['x0'], b['x1']]) + [cut])
                else:
                    blocks.append(dict(b, x0=cut, t0=cut, skew=0.0))
                    b['x1'] = cut
                    b['t1'] = cut
                    b['skew'] = 0.0
    def front_at(li, x):
        for b in blocks:
            if b['li'] == li and b['x0'] - 0.2 <= x <= b['x1'] + 0.2:
                return b['front']
        return None
    pos, nor, col, idx = [], [], [], []
    def poly(ps, out):
        ps = [Vector(q) for q in ps]
        n = Vector()
        for i in range(1, len(ps) - 1):
            n += (ps[i] - ps[0]).cross(ps[i + 1] - ps[0])
        if n.length < 1e-9:
            return
        n.normalize()
        if n.dot(Vector(out)) < 0:
            ps = ps[::-1]
            n = -n
        mid = sum(ps, Vector()) / len(ps)
        base = len(pos)
        # (Gate 4, B7: each face shaded by its own flat normal made a far wall a patchwork of flat shades, one a face;
        # the normal is drawn part way to the wall's own, as the bible's 5.7 blends a block's, so the masses still
        # turn to the light and from it but a face of many is one face first)
        ns = (n * SLAB_FLAT[mode] + FACE_N * (1.0 - SLAB_FLAT[mode])).normalized()
        for q in ps:
            pos.append(tuple(q))
            nor.append(tuple(ns))
            # (its colour is the full build's a little in from the corner: the face's own, not the joint's)
            _, i, _ = kd.find(q + (mid - q) * 0.22 + n * 0.03)
            col.append(tuple(int(max(0, min(255, round(x * 255)))) for x in colours[i]) + (255,))
        for i in range(1, len(ps) - 1):
            idx.extend((base, base + i, base + i + 1))
    bv = 0.11 if mode == 'mid' else 0.0
    for b in blocks:
        x0, x1, y0, y1 = b['x0'], b['x1'], b['y0'], b['y1']
        # (its top corners: a joint runs up at a slant and a top is not level, so a block is a quad, not a box)
        t0, t1, ya, yb = b.get('t0', x0), b.get('t1', x1), b.get('ya', y1), b.get('yb', y1)
        def at(u, v, back=0.0):
            # a place on the block: across it and up it (0 to 1 each), and how far behind its face
            xb, xt = x0 + (x1 - x0) * u, t0 + (t1 - t0) * u
            x = xb + (xt - xb) * v
            y = y0 + (ya + (yb - ya) * u - y0) * v
            z = b['front'] + b['skew'] * (2 * u - 1) + b['lean'] * v
            yy = y + x * dip
            # (the back stays where it was while the face turns back to it at the wall's ends and top: a block there is
            # a thin one, and no end of a wall shows a side three metres deep)
            if back > D:
                return (x, yy, -D - 0.6)
            return (x, yy, max(-D - 0.5, max(-D, z - back) + zoff(x, yy, b['li'])))
        deep = D + 4.0
        xs = b.get('xs')
        if xs:
            # a slab whose face is bent: its front in two or three faces, its top and underside one each
            us = [(x - x0) / (x1 - x0) for x in xs]
            lo, hi = [at(u, 0) for u in us], [at(u, 1) for u in us]
            Bl, Bh = [at(0, 0, deep), at(1, 0, deep)], [at(0, 1, deep), at(1, 1, deep)]
            for i in range(len(xs) - 1):
                poly([lo[i], lo[i + 1], hi[i + 1], hi[i]], (0, 0, 1))
            poly(hi + [Bh[1], Bh[0]], (0, 1, 0))
            poly(lo + [Bl[1], Bl[0]], (0, -1, 0))
            poly([lo[0], hi[0], Bh[0], Bl[0]], (-1, 0, 0))
            poly([lo[-1], hi[-1], Bh[1], Bl[1]], (1, 0, 0))
            poly([Bl[0], Bl[1], Bh[1], Bh[0]], (0, 0, -1))
            continue
        ub, vb = bv / max(0.3, x1 - x0), bv / max(0.3, y1 - y0)
        F = [at(ub, vb), at(1 - ub, vb), at(1 - ub, 1 - vb), at(ub, 1 - vb)]
        R = [at(0, 0, bv), at(1, 0, bv), at(1, 1, bv), at(0, 1, bv)]
        B = [at(0, 0, deep), at(1, 0, deep), at(1, 1, deep), at(0, 1, deep)]
        poly(F, (0, 0, 1))
        if bv:
            for i, out in enumerate([(0, -1, 1), (1, 0, 1), (0, 1, 1), (-1, 0, 1)]):
                poly([F[i], F[(i + 1) % 4], R[(i + 1) % 4], R[i]], out)
        poly([R[3], R[2], B[2], B[3]], (0, 1, 0))
        poly([R[0], R[1], B[1], B[0]], (0, -1, 0))
        poly([R[0], R[3], B[3], B[0]], (-1, 0, 0))
        poly([R[1], R[2], B[2], B[1]], (1, 0, 0))
        poly([B[0], B[1], B[2], B[3]], (0, 0, -1))
    # the core behind each bed's joints: one dark face a little in front of the wall's back, the bed's whole length
    beds = {}
    for b in blocks:
        beds.setdefault(b['li'], []).append(b)
    for li, row in beds.items():
        if len(row) < 2 or mode in ('far', 'lite'):
            continue
        x0, x1 = min(b['x0'] for b in row), max(b['x1'] for b in row)
        y0, y1 = row[0]['y0'], row[0]['y1']
        zc = min(b['front'] for b in row) - 0.45
        poly([(x, y + x * dip, max(-D - 0.55, max(-D + 0.05, zc) + zoff(x, y + x * dip, li))) for x, y in [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]], (0, 0, 1))
    return dict(pos=pos, nor=nor, col=col, idx=idx)


def tuft(seed):
    """A tuft of grass for a ledge: nine blades from one root, leaning out. Colour a 0: the game paints it."""
    rng = random.Random(seed)
    bm = bmesh.new()
    cols = []
    for i in range(9):
        a = i * 2.39996 + rng.uniform(-0.3, 0.3)
        r0 = rng.uniform(0.0, 0.07)
        h = rng.uniform(0.22, 0.42)
        lean = rng.uniform(0.12, 0.3)
        w = rng.uniform(0.025, 0.04)
        bx, bz = math.cos(a), math.sin(a)
        tx, tz = -bz, bx
        base = Vector((bx * r0, 0.0, bz * r0))
        mid = base + Vector((bx * lean * 0.4, h * 0.6, bz * lean * 0.4))
        tip = base + Vector((bx * lean, h, bz * lean))
        vs = [bm.verts.new(base + Vector((tx * w, 0, tz * w))), bm.verts.new(base - Vector((tx * w, 0, tz * w))),
              bm.verts.new(mid - Vector((tx * w * 0.7, 0, tz * w * 0.7))), bm.verts.new(mid + Vector((tx * w * 0.7, 0, tz * w * 0.7))), bm.verts.new(tip)]
        for f in [(0, 1, 2, 3), (3, 2, 4)]:
            bm.faces.new([vs[k] for k in f])
        for k, v in enumerate(vs):
            up = v.co.y / max(h, 1e-3)
            cols.append((v, (0.4 + 0.6 * up, up, rng.random())))
    bm.normal_update()
    pos, nor, col, idx = [], [], [], []
    vi = {}
    for v, c in cols:
        vi[v] = len(pos)
        pos.append(tuple(v.co))
        n = Vector((v.co.x, 0.6, v.co.z)).normalized()
        nor.append(tuple(n))
        col.append(tuple(int(round(x * 255)) for x in c) + (0,))
    for f in bm.faces:
        ids = [vi[v] for v in f.verts]
        for k in range(1, len(ids) - 1):
            idx += [ids[0], ids[k], ids[k + 1]]
    bm.free()
    return dict(pos=pos, nor=nor, col=col, idx=idx)


def scree(name, seed, rx, rz, lv):
    """Loose stones lying on a slope's floor (y 0), denser at the middle; the level sets how many and how fine."""
    rng = random.Random(seed)
    stones = []
    for i in range(70):
        u = rng.random() ** 0.7
        a = rng.random() * math.tau
        x, z = math.cos(a) * u * rx, math.sin(a) * u * rz
        size = 0.07 + 0.38 * rng.random() ** 2.6 * (1.0 - 0.6 * u)
        stones.append((size, x, z, rng.random() * math.tau, rng.uniform(0.45, 0.75), rng.random()))
    stones.sort(reverse=True)
    keep = {'near': stones, 'mid': [s for s in stones if s[0] > 0.14], 'far': stones[:6]}[lv]
    bm = bmesh.new()
    tone = {}
    for k, (size, x, z, rot, flat, t) in enumerate(keep):
        sub = 2 if (lv == 'near' and size > 0.18) else (1 if lv != 'far' else 0)
        g = bmesh.new()
        bmesh.ops.create_icosphere(g, subdivisions=sub, radius=1.0)
        for v in g.verts:
            d = v.co.normalized()
            j = 1.0 + noise.noise(d * 1.6 + Vector((k * 3.1, seed, 0))) * 0.3
            p = Vector((d.x * j, d.y * j * flat, d.z * j * (0.7 + 0.3 * t)))
            p = Vector((p.x * math.cos(rot) - p.z * math.sin(rot), p.y, p.x * math.sin(rot) + p.z * math.cos(rot)))
            v.co = p * size + Vector((x, size * flat * 0.45, z))
        m = bpy.data.meshes.new('s')
        g.to_mesh(m)
        g.free()
        n0 = len(bm.verts)
        bm.from_mesh(m)
        bpy.data.meshes.remove(m)
        for v in list(bm.verts)[n0:]:
            tone[v.index] = t
    bm.verts.index_update()
    bm.normal_update()
    tone = {v.index: tone.get(v.index, 0.5) for v in bm.verts}
    colours = sky_colours(bm, 0.8, -0.05, lambda v: tone[v.index])
    me = bpy.data.meshes.new(name + '_' + lv)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name + '_' + lv, me)
    bpy.context.collection.objects.link(ob)
    return ob, colours


def pack(meshes):
    header = []
    blobs = []
    off = 0
    for name, lv, m in meshes:
        n = len(m['pos'])
        assert n < 65536, name
        p = np.array(m['pos'], dtype='<f4').tobytes()
        nr = np.array(m['nor'], dtype='<f4').tobytes()
        c = np.array(m['col'], dtype='u1').tobytes()
        i = np.array(m['idx'], dtype='<u2').tobytes()
        pad = (4 - len(i) % 4) % 4
        header.append(dict(name=name, level=lv, verts=n, tris=len(m['idx']) // 3, pos=off, nor=off + len(p), col=off + len(p) + len(nr), idx=off + len(p) + len(nr) + len(c)))
        blob = p + nr + c + i + b'\0' * pad
        blobs.append(blob)
        off += len(blob)
    return header, blobs


def write_file(path, meshes, marks=None):
    header, blobs = pack(meshes)
    hj = json.dumps(dict(rocks=header, **({'marks': marks} if marks else {}))).encode()
    hj += b' ' * ((4 - len(hj) % 4) % 4)
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, 'wb') as f:
        f.write(struct.pack('<I', len(hj)))
        f.write(hj)
        for b in blobs:
            f.write(b)
    say('wrote', path, sum(len(b) for b in blobs) + len(hj) + 4, 'bytes')


def write(meshes, marks):
    # the rocks the world waits for; the cliffs, the scree and the ledges' tuft, which come after the title (the load
    # budget, docs/FEEL.md); and the near level, which only the desktop draws, in a file of its own
    cliffy = lambda n: n.startswith('cliff') or n.startswith('scree') or n == 'tuft'
    write_file(OUT, [m for m in meshes if m[1] != 'near' and not cliffy(m[0])])
    write_file(OUT.replace('rocks.bin', 'cliffs.bin'), [m for m in meshes if m[1] != 'near' and cliffy(m[0])], marks)
    write_file(OUT.replace('.bin', '-near.bin'), [m for m in meshes if m[1] == 'near'])


if __name__ == '__main__':
    fresh()
    meshes = []
    for spec in ROCKS:
        ob, colours = build(*spec)
        for lv, tris in LEVELS:
            m = level(ob, colours, tris)
            meshes.append((spec[0], lv, m))
            say(spec[0], lv, len(m['idx']) // 3, 'tris', len(m['pos']), 'verts')
    marks = {}
    for name, seed, dip in CLIFFS:
        ob, colours, mk, slabs = cliff(name, seed, dip)
        marks[name] = mk
        say(name, 'source', len(ob.data.polygons), 'faces,', len(mk), 'ledge marks')
        for lv, tris in CLIFF_LEVELS:
            # (the full build is decimated, with its arrises sharp; every level below it is built from the slabs)
            m = level(ob, colours, tris) if lv == 'near' else slab_level(ob, colours, slabs, lv)
            meshes.append((name, lv, m))
            say(name, lv, len(m['idx']) // 3, 'tris', len(m['pos']), 'verts')
    t = tuft(5)
    meshes.append(('tuft', 'mid', t))
    say('tuft mid', len(t['idx']) // 3, 'tris')
    for name, seed, rx, rz in SCREES:
        for lv, _ in LEVELS:
            ob, colours = scree(name, seed, rx, rz, lv)
            m = level(ob, colours, 10 ** 9)
            meshes.append((name, lv, m))
            say(name, lv, len(m['idx']) // 3, 'tris', len(m['pos']), 'verts')
    write(meshes, marks)
    if BLEND:
        bpy.ops.wm.save_as_mainfile(filepath=BLEND)
