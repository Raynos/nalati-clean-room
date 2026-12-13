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


def level(src, colours, tris):
    ob = src.copy()
    ob.data = src.data.copy()
    ob.name = src.name + '_' + str(tris)
    bpy.context.collection.objects.link(ob)
    have = len(ob.data.polygons) * 1.0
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
    # a fracture's edge is sharp, a weathered round is not
    me.set_sharp_from_angle(angle=math.radians(34 if tris > 200 else 50))
    cn = me.corner_normals
    verts = {}
    pos, nor, col, idx = [], [], [], []
    for lt in me.loop_triangles:
        for li in lt.loops:
            vi = me.loops[li].vertex_index
            n = cn[li].vector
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


def write(meshes):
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
    hj = json.dumps(dict(rocks=header)).encode()
    hj += b' ' * ((4 - len(hj) % 4) % 4)
    os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
    with open(OUT, 'wb') as f:
        f.write(struct.pack('<I', len(hj)))
        f.write(hj)
        for b in blobs:
            f.write(b)
    say('wrote', OUT, sum(len(b) for b in blobs) + len(hj) + 4, 'bytes')


if __name__ == '__main__':
    fresh()
    meshes = []
    for spec in ROCKS:
        ob, colours = build(*spec)
        for lv, tris in LEVELS:
            m = level(ob, colours, tris)
            meshes.append((spec[0], lv, m))
            say(spec[0], lv, len(m['idx']) // 3, 'tris', len(m['pos']), 'verts')
    write(meshes)
    if BLEND:
        bpy.ops.wm.save_as_mainfile(filepath=BLEND)
