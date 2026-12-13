# Out of Blender: every object of a level as plain numbers (the game's
# frame), for pack.mjs to write as the game's GLB (the horse's dump.py, with
# a second texture place: where a lock of fur is rooted on the hide). An object carries
# its weights as vertex groups named by bone, its mask (the game's vertex
# colour: coat, points, white, kind) as the point colour attribute 'mask',
# and its texture place as its UV map.
import json

import bpy
import numpy as np

import rig


def weights_to_groups(obj, W, names=None):
    names = names or rig.ALL_NAMES
    obj.vertex_groups.clear()
    groups = {}
    nz = np.argwhere(W > 1e-4)
    for v, b in nz:
        g = groups.get(b)
        if g is None:
            g = groups[b] = obj.vertex_groups.new(name=names[b])
        g.add([int(v)], float(W[v, b]), 'REPLACE')


def groups_to_weights(obj):
    n = len(obj.data.vertices)
    W = np.zeros((n, len(rig.ALL_NAMES)))
    gi = {g.index: rig.ALL_INDEX[g.name] for g in obj.vertex_groups if g.name in rig.ALL_INDEX}
    for v in obj.data.vertices:
        for g in v.groups:
            if g.group in gi:
                W[v.index, gi[g.group]] = g.weight
    return W


def set_mask(obj, M):
    a = obj.data.color_attributes.get('mask') or obj.data.color_attributes.new('mask', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.asarray(M, dtype=np.float32).ravel())


def soup(obj, sharp=None):
    """One object as unique vertices and triangles."""
    me = obj.data
    if sharp is not None:
        me.set_sharp_from_angle(angle=sharp)
    n = len(me.vertices)
    co = np.empty(n * 3)
    me.vertices.foreach_get('co', co)
    co = co.reshape(n, 3)
    nl = len(me.loops)
    lv = np.empty(nl, dtype=np.int64)
    me.loops.foreach_get('vertex_index', lv)
    ln = np.empty(nl * 3)
    me.corner_normals.foreach_get('vector', ln)
    ln = ln.reshape(nl, 3)
    uv = np.empty(nl * 2)
    me.uv_layers['UVMap'].data.foreach_get('uv', uv)
    uv = uv.reshape(nl, 2)
    uv2 = uv
    if 'Root' in me.uv_layers:
        uv2 = np.empty(nl * 2)
        me.uv_layers['Root'].data.foreach_get('uv', uv2)
        uv2 = uv2.reshape(nl, 2)
    M = np.zeros((n, 4))
    a = me.color_attributes.get('mask')
    if a is None:
        raise RuntimeError(obj.name + ' has no mask')
    flat = np.empty(n * 4, dtype=np.float32)
    a.data.foreach_get('color', flat)
    M = flat.reshape(n, 4)
    W = groups_to_weights(obj)
    if (W.sum(axis=1) < 1e-6).any():
        raise RuntimeError(obj.name + ' has vertices with no weight')
    W = rig.limit4(W)
    me.calc_loop_triangles()
    nt = len(me.loop_triangles)
    tl = np.empty(nt * 3, dtype=np.int64)
    me.loop_triangles.foreach_get('loops', tl)
    key = np.concatenate([lv[:, None].astype(np.float64), np.round(uv, 5), np.round(uv2, 5), np.round(ln, 3)], axis=1)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    inv = inv.ravel()
    vi = lv[first]
    order = np.argsort(-W[vi], axis=1)[:, :4]
    rows = np.arange(len(vi))[:, None]
    g = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], axis=1)
    return dict(
        position=g(co[vi]), normal=g(ln[first]), uv=np.stack([uv[first, 0], 1 - uv[first, 1]], axis=1), uv2=np.stack([uv2[first, 0], 1 - uv2[first, 1]], axis=1), color=M[vi],
        joints=order, weights=W[vi][rows, order], index=inv[tl].reshape(-1, 3))


def join(soups):
    out = dict(position=[], normal=[], uv=[], uv2=[], color=[], joints=[], weights=[], index=[])
    at = 0
    for s in soups:
        for k in ('position', 'normal', 'uv', 'uv2', 'color', 'joints', 'weights'):
            out[k].append(s[k])
        out['index'].append(s['index'] + at)
        at += len(s['position'])
    if not soups:
        return None
    return {k: np.concatenate(v) for k, v in out.items()}


def write(path, levels, marks):
    """levels: [{name, body: [objects]}] nearest first."""
    doc = dict(name=rig.A.NAME, skeleton=rig.A.SKELETON, marks=marks, levels=[])
    for lv in levels:
        # a crown (antlers, horns: objects named Antler...) is written last, and the level says how many triangles it is:
        # the game draws a bare-headed one of the kind (a hind) from the same file by leaving them off
        crown = [o for o in lv['body'] if o.name.startswith('Antler')]
        soups = [soup(o, sharp=lv.get('sharp', {}).get(o.name)) for o in [o for o in lv['body'] if o not in crown] + crown]
        s = join(soups)
        doc['levels'].append(dict(name=lv['name'], crown=sum(len(c['index']) for c in soups[len(soups) - len(crown):]) if crown else 0, body={
            'position': np.round(s['position'], 5).ravel().tolist(), 'normal': np.round(s['normal'], 4).ravel().tolist(),
            'uv': np.round(s['uv'], 5).ravel().tolist(), 'uv2': np.round(s['uv2'], 5).ravel().tolist(),
            'color': np.round(s['color'], 4).ravel().tolist(),
            'joints': s['joints'].ravel().tolist(), 'weights': np.round(s['weights'], 5).ravel().tolist(),
            'index': s['index'].ravel().tolist()}))
    with open(path, 'w') as f:
        json.dump(doc, f)
