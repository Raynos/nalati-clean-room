# From the cage to the two bodies the rest of the build works on:
#   Game  his left half as the game draws it: the cage subdivided once, the
#         muscle masses laid on (sculpt.MASSES);
#   High  the same subdivided three times more, with every detail
#         (sculpt.DETAIL): the source of the normal map.
#
#   blender -b --python blender/body.py -- [--views left,front,...] [--of Game|High]
# reads the measures (anatomy.py), writes build/body.blend and, with --views,
# one sheet of inspection stills, build/body-<of>.png
import os
import subprocess
import sys

import bmesh
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
import cage as cage_mod
import sculpt


def game_arrays(obj):
    me = obj.data
    n = len(me.vertices)
    co = np.empty(n * 3)
    me.vertices.foreach_get('co', co)
    no = np.empty(n * 3)
    me.vertices.foreach_get('normal', no)
    co = co.reshape(n, 3)
    no = no.reshape(n, 3)
    # Blender (x, y, z) -> game (x, z, -y)
    X = np.stack([co[:, 0], co[:, 2], -co[:, 1]], axis=1)
    N = np.stack([no[:, 0], no[:, 2], -no[:, 1]], axis=1)
    return X, N


def put(obj, X):
    co = np.stack([X[:, 0], -X[:, 2], X[:, 1]], axis=1)
    obj.data.vertices.foreach_set('co', co.ravel())
    obj.data.update()


def add_mirror(obj):
    mir = obj.modifiers.new('Mirror', 'MIRROR')
    mir.use_axis = (True, False, False)
    mir.use_clip = True
    mir.use_mirror_merge = True
    mir.merge_threshold = 1e-4
    return mir


def subdivide(obj, levels):
    """Subdivide his half as the whole of him is subdivided: mirror, subdivide, and keep the left half again."""
    lib.activate(obj)
    for m in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)
    m = obj.modifiers.new('Subsurf', 'SUBSURF')
    m.levels = m.render_levels = levels
    bpy.ops.object.modifier_apply(modifier=m.name)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x < -1e-6], context='VERTS')
    for v in bm.verts:
        if abs(v.co.x) < 1e-5:
            v.co.x = 0
    bm.to_mesh(obj.data)
    bm.free()
    add_mirror(obj)


def fit(cage, rounds=4):
    """Move the cage's points so that the subdivided skin passes through where the measures put them (subdivision draws a cage in)."""
    n = len(cage.data.vertices)
    want = np.empty(n * 3)
    cage.data.vertices.foreach_get('co', want)
    want = want.reshape(n, 3)
    cur = want.copy()
    for r in range(rounds):
        tmp = lib.duplicate(cage, 'FitTmp')
        lib.activate(tmp)
        for m in list(tmp.modifiers):
            bpy.ops.object.modifier_apply(modifier=m.name)
        m = tmp.modifiers.new('Subsurf', 'SUBSURF')
        m.levels = 2
        bpy.ops.object.modifier_apply(modifier=m.name)
        got = np.empty(len(tmp.data.vertices) * 3)
        tmp.data.vertices.foreach_get('co', got)
        got = got.reshape(-1, 3)[:n]
        bpy.data.objects.remove(tmp, do_unlink=True)
        err = want - got
        if r == 0 and np.abs(err).max() > 0.2:
            raise RuntimeError('the subdivided mesh does not keep the cage\'s points first')
        cur = cur + err * 0.85
        cur[np.abs(want[:, 0]) < 1e-6, 0] = 0
        cage.data.vertices.foreach_set('co', cur.ravel())
        cage.data.update()
    return float(np.abs(err).max())


def lay(obj, shapes, passes=1):
    for _ in range(passes):
        X, N = game_arrays(obj)
        X = X + sculpt.displace(X, N, shapes) / passes
        X[np.abs(X[:, 0]) < 2e-4, 0] = 0
        X[:, 0] = np.maximum(X[:, 0], 0)
        put(obj, X)


def build_bodies():
    cage = cage_mod.build_cage()
    print('fit: the skin stands within %.1f mm of the measures' % (fit(cage) * 1000))
    game = lib.duplicate(cage, 'Game')
    subdivide(game, 1)
    lay(game, sculpt.MASSES, passes=2)
    high = lib.duplicate(game, 'High')
    subdivide(high, 3)
    lay(high, sculpt.DETAIL)
    for o in (game, high):
        for p in o.data.polygons:
            p.use_smooth = True
    cage.hide_render = True
    return cage, game, high


def sheet(paths, out, cols=2):
    rows = [paths[i:i + cols] for i in range(0, len(paths), cols)]
    ins = sum((['-i', p] for p in paths), [])
    f = ''
    k = 0
    for r, row in enumerate(rows):
        f += ''.join(f'[{k + i}:v]' for i in range(len(row))) + (f'hstack=inputs={len(row)}[r{r}];' if len(row) > 1 else f'copy[r{r}];')
        k += len(row)
    f += ''.join(f'[r{r}]' for r in range(len(rows))) + (f'vstack=inputs={len(rows)}' if len(rows) > 1 else 'copy')
    subprocess.run(['/opt/homebrew/bin/ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', f, out], check=True)
    for p in paths:
        os.remove(p)


if __name__ == '__main__':
    a = lib.args()
    lib.fresh()
    cage, game, high = build_bodies()
    print('game half: %d verts, %d faces; high half: %d faces' % (len(game.data.vertices), len(game.data.polygons), len(high.data.polygons)))
    lib.save_blend('body.blend')
    if a.get('views'):
        of = a.get('of', 'High')
        for o in (game, high):
            o.hide_render = o.name != of
        views = a['views'].split(',')
        span = float(a.get('span', 2.9))
        tgt = tuple(float(v) for v in a.get('target', '0,0.95,0.25').split(','))
        lib.render_views(lib.BUILD + '/v', views, mat=lib.clay(), res=(1100, 800), samples=12, span=span, target=tgt)
        sheet([f'{lib.BUILD}/v-{v}.png' for v in views], f'{lib.BUILD}/body-{of}.png', cols=int(a.get('cols', 2)))
        print('sheet', f'{lib.BUILD}/body-{of}.png')
