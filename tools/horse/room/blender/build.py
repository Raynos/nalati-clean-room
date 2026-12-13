# The whole horse, from the measures to the numbers the game's GLB is packed
# from:
#   /opt/homebrew/bin/blender -b --python blender/build.py -- [--bake] [--views left,q-front] [--of Game|High|all]
# writes build/horse.blend and build/horse.json (then: node tools/pack.mjs).
# With --bake it bakes the textures too (blender/bake.py), into public/horse.
import os
import sys
import time

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
import anatomy as A
import body as body_mod
import dump
import rig

T0 = time.time()


def say(*a):
    print('[%5.1fs]' % (time.time() - T0), *a, flush=True)


def whole(half, name):
    """His two halves as one mesh."""
    o = lib.duplicate(half, name)
    lib.apply_modifiers(o)
    return o


def coat_mask(X):
    """The game's mask for his hide: coat, points, the order of a white marking, kind 1."""
    y = X[:, 1]
    a, b = rig.head_frame(X)
    onhead = (a > 0) & (X[:, 2] > 0.9) & (y > 1.3)
    leg = y < 0.72
    hind = X[:, 2] < 0
    pts = np.where(leg, np.where(hind, rig.sstep(0.66, 0.50, y), rig.sstep(0.58, 0.44, y)), 0.0)
    pts = np.maximum(pts, np.where(onhead, rig.sstep(0.40, 0.54, a) * 0.8, 0.0))
    pts = np.maximum(pts, rig.sstep(1.95, 2.0, y) * 0.6)
    ax = np.abs(X[:, 0])
    star = np.where(onhead, np.clip(1 - np.abs(a - 0.17) / 0.07, 0, 1) * np.clip(1 - np.maximum(0, ax - 0.012) / 0.03, 0, 1) * (b < 0.04), 0.0) * 0.95
    blaze = np.where(onhead & (a > 0.17) & (a < 0.50) & (b < 0.035), 0.7 * np.clip(1 - np.maximum(0, ax - 0.014) / 0.012, 0, 1), 0.0)
    sock = np.where(leg, np.where(hind, rig.sstep(0.36, 0.22, y) * 0.55, rig.sstep(0.27, 0.17, y) * 0.38), 0.0)
    white = np.maximum(np.maximum(star, blaze), sock)
    return np.stack([1 - pts, pts, white, np.ones(len(X))], axis=1)


if __name__ == '__main__':
    a = lib.args()
    lib.fresh()
    cage, game, high = body_mod.build_bodies()
    say('bodies: game half %d faces, high half %d faces' % (len(game.data.polygons), len(high.data.polygons)))
    body = whole(game, 'Body')
    W = rig.skin_body(body, say)
    X = rig.positions(body)
    dump.weights_to_groups(body, W)
    dump.set_mask(body, coat_mask(X))
    say('skin: %d vertices on %d bones' % (len(X), int((W.sum(axis=0) > 0).sum())))
    parts = dict(body=[body], tack=[], reins=[])
    marks = {}
    if not a.get('bare'):
        import parts as parts_mod
        made = parts_mod.build(body, X, W)
        for k in parts:
            parts[k] += made[k]
        marks = made['marks']
        say('parts: ' + ', '.join(o.name for k in ('body', 'tack', 'reins') for o in made[k]))
    levels = [dict(name='near', **parts)]
    if a.get('lods'):
        import lods
        levels += lods.build(parts)
        say('levels made')
    dump.write(os.path.join(lib.BUILD, 'horse.json'), levels, marks)
    say('wrote build/horse.json')
    for o in (cage, game, high):
        o.hide_render = True
    lib.save_blend('horse.blend')
    if a.get('bake'):
        import bake
        bake.run(game, high, body, say)
    if a.get('views'):
        views = a['views'].split(',')
        of = a.get('of', 'all')
        show = {'Game': [game], 'High': [high]}.get(of) or [o for k in parts for o in parts[k]]
        for o in bpy.context.scene.objects:
            o.hide_render = o not in show
        tgt = tuple(float(v) for v in a.get('target', '0,0.95,0.25').split(','))
        lib.render_views(lib.BUILD + '/v', views, mat=lib.clay(), res=(1100, 800), samples=12, span=float(a.get('span', 2.9)), target=tgt)
        body_mod.sheet([f'{lib.BUILD}/v-{v}.png' for v in views], f'{lib.BUILD}/horse-{of}.png', cols=int(a.get('cols', 2)))
        say('sheet build/horse-%s.png' % of)
