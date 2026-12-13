# A whole beast, from its measures to the numbers the game's GLB is packed from:
#   BEAST=wolf blender -b --python blender/build.py -- [--bake] [--lods] [--views left,q-front] [--of Game|High|all]
# writes build/<beast>.blend and build/<beast>.json (then: node pack.mjs <beast>). With --bake it bakes the maps too
# (bake.py), into public/bodies/<beast>/.
import os
import sys
import time

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
import beast
import body as body_mod
import dump
import rig

T0 = time.time()


def say(*a):
    print('[%5.1fs]' % (time.time() - T0), *a, flush=True)


def whole(half, name):
    """The two halves as one mesh."""
    o = lib.duplicate(half, name)
    lib.apply_modifiers(o)
    return o


if __name__ == '__main__':
    a = lib.args()
    lib.fresh()
    cage, game, high = body_mod.build_bodies()
    say('bodies: game half %d faces, high half %d faces' % (len(game.data.polygons), len(high.data.polygons)))
    body = whole(game, 'Body')
    W = rig.skin_body(body, say)
    X = rig.positions(body)
    dump.weights_to_groups(body, W)
    dump.set_mask(body, np.tile(np.array((1.0, 0.0, 0.0, 1.0)), (len(X), 1)))
    say('skin: %d vertices on %d bones' % (len(X), int((W.sum(axis=0) > 0).sum())))
    import parts as parts_mod
    made = parts_mod.build(body, X, W)
    near = [body] + made
    say('parts: ' + ', '.join('%s %d' % (o.name, len(o.data.polygons)) for o in made))
    levels = [dict(name='near', body=near)]
    if a.get('lods'):
        import lods
        mk = parts_mod.Maker(body, X, W)
        tail = [o for o in made if o.name == 'Tail'][0]
        levels += lods.build(near, lambda level: parts_mod.fur(mk, tail, level))
        say('levels made')
    dump.write(os.path.join(lib.BUILD, beast.NAME + '.json'), levels, beast.A.SKELETON['marks'])
    say('wrote build/%s.json' % beast.NAME)
    for o in (cage, game, high):
        o.hide_render = True
    lib.save_blend(beast.NAME + '.blend')
    if a.get('bake'):
        import bake
        bake.run(game, high, body, made, say)
    if a.get('views'):
        views = a['views'].split(',')
        of = a.get('of', 'all')
        skip = a.get('skip', '').split(',')
        show = {'Game': [game], 'High': [high]}.get(of) or [o for o in near if o.name not in skip]
        for o in bpy.context.scene.objects:
            o.hide_render = o not in show
        tgt = tuple(float(v) for v in a.get('target', '0,0.52,0.22').split(','))
        lib.render_views(lib.BUILD + '/v', views, mat=lib.clay(), res=(1100, 800), samples=12, span=float(a.get('span', 1.7)), target=tgt)
        body_mod.sheet([f'{lib.BUILD}/v-{v}.png' for v in views], f'{lib.BUILD}/{beast.NAME}-{of}.png', cols=int(a.get('cols', 2)))
        say('sheet build/%s-%s.png' % (beast.NAME, of))
