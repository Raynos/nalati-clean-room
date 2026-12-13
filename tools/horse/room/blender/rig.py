# The skin: the game's 45 bones (tools/horse/skeleton.json: names,
# order and places kept), heat-map weights from Blender, then cleaned by
# script, and the helper bones that keep a joint's volume.
#
# A helper stands at a joint (the head of the bone below it), is a child of
# the bone above, and each frame takes a share (a half) of the lower bone's
# turn: `h_radius_L` is the left elbow's. The game sets it in two lines
# (src/game/horse-body.ts, poseHelpers); the rule rides in the GLB's extras.
# The skin that was shared between the two bones of a joint is handed to
# the helper by the tent: of two weights a and b it takes 2 min(a, b), and
# each bone keeps what is left. So the ring at the middle of a knee turns
# as one, by half the bend, and does not shrink toward the joint's axis.
import json
import os

import bpy
import numpy as np
from mathutils import kdtree

import lib
from lib import B
import anatomy as A

SKELETON = json.load(open(os.path.join(lib.ROOT, '../skeleton.json')))
BONES = SKELETON['bones']
NAMES = [b['name'] for b in BONES]
INDEX = {n: i for i, n in enumerate(NAMES)}

# the joints that get a helper: the lower bone's name, and the share of its turn the helper takes
HELPED = [(n + s, 0.5) for s in ('_L', '_R') for n in ('radius', 'cannon_f', 'pastern_f', 'tibia', 'cannon_h', 'pastern_h')] + [('head', 0.5)]
HELPERS = [dict(bone='h_' + n, of=n, parent=BONES[INDEX[n]]['parent'], head=BONES[INDEX[n]]['head'], share=s) for n, s in HELPED]
ALL_NAMES = NAMES + [h['bone'] for h in HELPERS]
ALL_INDEX = {n: i for i, n in enumerate(ALL_NAMES)}
NO_HEAT = {'root', 'ribs', 'jaw', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6'}


def bone_tail(b):
    if 'tail' in b:
        return b['tail']
    for c in BONES:
        if c['parent'] == b['name']:
            return c['head']
    return [b['head'][0], b['head'][1] + 0.05, b['head'][2]]


def make_armature():
    arm = bpy.data.armatures.new('Skeleton')
    obj = lib.link(bpy.data.objects.new('Skeleton', arm))
    lib.activate(obj)
    bpy.ops.object.mode_set(mode='EDIT')
    for b in BONES:
        e = arm.edit_bones.new(b['name'])
        e.head = B(b['head'])
        e.tail = B(bone_tail(b))
        if (e.tail - e.head).length < 0.01:
            e.tail = e.head + (e.tail - e.head).normalized() * 0.01
    for b in BONES:
        if b['parent']:
            arm.edit_bones[b['name']].parent = arm.edit_bones[b['parent']]
    bpy.ops.object.mode_set(mode='OBJECT')
    for b in arm.bones:
        b.use_deform = b.name not in NO_HEAT
    return obj


def heat(body, arm):
    """Blender's heat-map weights of the body on the bones. Returns n by len(NAMES)."""
    lib.activate(arm, also=[body])
    r = bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    if 'FINISHED' not in r:
        raise RuntimeError('heat weights failed')
    n = len(body.data.vertices)
    W = np.zeros((n, len(NAMES)))
    gi = {g.index: INDEX[g.name] for g in body.vertex_groups if g.name in INDEX}
    for v in body.data.vertices:
        for g in v.groups:
            if g.group in gi:
                W[v.index, gi[g.group]] = g.weight
    if (W.sum(axis=1) < 1e-6).any():
        raise RuntimeError('%d vertices took no weight from the heat' % int((W.sum(axis=1) < 1e-6).sum()))
    # the weights live in numbers from here; the modifier and the groups go
    for m in list(body.modifiers):
        body.modifiers.remove(m)
    body.vertex_groups.clear()
    body.parent = None
    return W / W.sum(axis=1, keepdims=True)


def positions(obj):
    """n by 3, the game's frame."""
    n = len(obj.data.vertices)
    co = np.empty(n * 3)
    obj.data.vertices.foreach_get('co', co)
    co = co.reshape(n, 3)
    return np.stack([co[:, 0], co[:, 2], -co[:, 1]], axis=1)


def neighbours(obj):
    n = len(obj.data.vertices)
    e = np.empty(len(obj.data.edges) * 2, dtype=np.int64)
    obj.data.edges.foreach_get('vertices', e)
    e = e.reshape(-1, 2)
    return n, e


def smooth(W, obj, rounds=2, share=0.5, keep=None):
    n, e = neighbours(obj)
    deg = np.zeros(n)
    np.add.at(deg, e[:, 0], 1)
    np.add.at(deg, e[:, 1], 1)
    for _ in range(rounds):
        S = np.zeros_like(W)
        np.add.at(S, e[:, 0], W[e[:, 1]])
        np.add.at(S, e[:, 1], W[e[:, 0]])
        S /= np.maximum(deg, 1)[:, None]
        W2 = W * (1 - share) + S * share
        if keep is not None:
            W2[keep] = W[keep]
        W = W2
    return W


def mirror_map(X):
    kd = kdtree.KDTree(len(X))
    for i, p in enumerate(X):
        kd.insert(p, i)
    kd.balance()
    out = np.empty(len(X), dtype=np.int64)
    worst = 0.0
    for i, p in enumerate(X):
        _, j, d = kd.find((-p[0], p[1], p[2]))
        out[i] = j
        worst = max(worst, d)
    if worst > 1e-3:
        raise RuntimeError('the body is not the same on both sides (%.4f m)' % worst)
    return out


def bone_mirror(names):
    idx = {n: i for i, n in enumerate(names)}
    out = np.arange(len(names))
    for n, i in idx.items():
        if n.endswith('_L'):
            out[i] = idx[n[:-2] + '_R']
        elif n.endswith('_R'):
            out[i] = idx[n[:-2] + '_L']
    return out


def symmetrise(W, X, names):
    mv = mirror_map(X)
    mb = bone_mirror(names)
    return (W + W[mv][:, mb]) / 2


def sstep(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def head_frame(X):
    """a (down the face from the poll), b (below the face's line) of each place."""
    dy, dz = X[:, 1] - A.POLL[0], X[:, 2] - A.POLL[1]
    a = dy * A._H[0] + dz * A._H[1]
    b = -(dy * A._N[0] + dz * A._N[1])
    return a, b


def by_hand(W, X):
    """What the heat cannot know: the jaw's share of the head, the ribs' share of the barrel, and small weights cleared."""
    W = W.copy()
    W[W < 0.02] = 0
    W /= W.sum(axis=1, keepdims=True)
    # the lower jaw: the underside of the head from the cheek forward
    a, b = head_frame(X)
    onhead = sstep(0.35, 0.75, W[:, INDEX['head']])
    jaw = sstep(0.16, 0.27, a) * sstep(0.095, 0.125, b) * onhead * 0.9
    take = W[:, INDEX['head']] * jaw
    W[:, INDEX['head']] -= take
    W[:, INDEX['jaw']] += take
    # the ribs take a share of the barrel's sides and belly, for his breath
    y, z = X[:, 1], X[:, 2]
    ribs = 0.3 * sstep(1.25, 0.95, y) * sstep(-0.32, -0.08, z) * sstep(0.36, 0.14, z)
    W *= (1 - ribs)[:, None]
    W[:, INDEX['ribs']] += ribs
    return W


def tent(W):
    """Hand the skin shared by the two bones of a helped joint to its helper. Returns n by len(ALL_NAMES)."""
    out = np.concatenate([W, np.zeros((len(W), len(HELPERS)))], axis=1)
    for k, h in enumerate(HELPERS):
        lo, up = INDEX[h['of']], INDEX[h['parent']]
        m = np.minimum(out[:, lo], out[:, up])
        out[:, len(NAMES) + k] += 2 * m
        out[:, lo] -= m
        out[:, up] -= m
    return out


def kin(names):
    """For each bone, the bones that move most like it: the one it hangs from, and those that hang from it."""
    parent = {b['name']: b['parent'] for b in BONES}
    for h in HELPERS:
        parent[h['bone']] = h['parent']
    idx = {n: i for i, n in enumerate(names)}
    out = [[] for _ in names]
    for n, i in idx.items():
        if n.startswith('h_'):
            out[i] += [idx[n[2:]], idx[parent[n]]]
            out[idx[n[2:]]].append(i)
            out[idx[parent[n]]].append(i)
        elif parent.get(n) in idx:
            out[i].append(idx[parent[n]])
            out[idx[parent[n]]].append(i)
    return out


def limit4(W, names=None):
    """Four bones a vertex at most. The least share is not dropped but handed to its kin among those kept (a bone
    that moves much like it), so the skin does not step where a fifth bone comes in."""
    W = W.copy()
    W[W < 0.004] = 0
    K = kin(names or (ALL_NAMES if W.shape[1] == len(ALL_NAMES) else NAMES))
    count = (W > 0).sum(axis=1)
    for v in np.nonzero(count > 4)[0]:
        w = W[v]
        while (w > 0).sum() > 4:
            on = np.nonzero(w > 0)[0]
            b = on[np.argmin(w[on])]
            give = w[b]
            w[b] = 0
            near = [k for k in K[b] if w[k] > 0]
            if near:
                tot = sum(w[k] for k in near)
                for k in near:
                    w[k] += give * w[k] / tot
    return W / W.sum(axis=1, keepdims=True)


def sheets(obj):
    """Which sheet each vertex is of (cage.py): the largest of its faces' (a leg's rim counts as the leg's)."""
    me = obj.data
    tag = np.zeros(len(me.polygons), dtype=np.int32)
    me.attributes['sheet'].data.foreach_get('value', tag)
    out = np.zeros(len(me.vertices), dtype=np.int32)
    for p in me.polygons:
        t = tag[p.index]
        if t:
            for v in p.vertices:
                out[v] = max(out[v], t)
    return out


# A leg, from the trunk down. Each joint cuts the leg in two: what is below it and what is above. A cut is a
# number a vertex, 0 above to 1 below; a bone's weight is the cut at its head less the cut at the next. The
# cuts of the three upper joints (where the leg is in the trunk's flesh) are the heat's, spread wide over the
# skin; the lower joints' (a knee, a hock, a fetlock: a column) are ramps along the bones.
LEGS = dict(
    fore=dict(bones=['scapula', 'humerus', 'radius', 'cannon_f', 'pastern_f', 'hoof_f'], sheet=1,
              spread=[70, 45, 30], lower=(0.02, 0.22), ramps=[(0.15, 0.10), (0.16, 0.145), (0.05, 0.0)]),
    hind=dict(bones=['hip', 'femur', 'tibia', 'cannon_h', 'pastern_h', 'hoof_h'], sheet=2,
              spread=[40, 45, 35], lower=(0.02, 0.24), ramps=[(0.22, 0.19), (0.12, 0.14), (0.05, 0.0)]),
)


# a trial of other numbers without editing: HORSE_SPREAD="f0,f1,f2,h0,h1,h2" HORSE_GUARD="from,to"
if os.environ.get('HORSE_SPREAD'):
    _v = [int(x) for x in os.environ['HORSE_SPREAD'].split(',')]
    LEGS['fore']['spread'], LEGS['hind']['spread'] = _v[:3], _v[3:]
GUARD = [float(x) for x in os.environ.get('HORSE_GUARD', '9,8').split(',')]
# HORSE_RAMPS="knee up,down,fore fetlock up,down,hock up,down,hind fetlock up,down" HORSE_LOWER="fore from,to,hind from,to"
if os.environ.get('HORSE_RAMPS'):
    _v = [float(x) for x in os.environ['HORSE_RAMPS'].split(',')]
    LEGS['fore']['ramps'][:2] = [(_v[0], _v[1]), (_v[2], _v[3])]
    LEGS['hind']['ramps'][:2] = [(_v[4], _v[5]), (_v[6], _v[7])]
if os.environ.get('HORSE_LOWER'):
    _v = [float(x) for x in os.environ['HORSE_LOWER'].split(',')]
    LEGS['fore']['lower'], LEGS['hind']['lower'] = (_v[0], _v[1]), (_v[2], _v[3])
# how gently a ramp starts and ends: 0 is a straight ramp, 1 a smooth step (half as steep again at its middle).
# Tried both ends and a ramp shaped by lever arm; a half is what the walk's fit (relax.py) starts best from
SOFT = float(os.environ.get('HORSE_SOFT', '0.5'))


def ease(t):
    """A ramp from 0 to 1 that starts and ends gently: the skin beside a joint moves less than the skin on it."""
    t = np.clip(t, 0, 1)
    return (1 - SOFT) * t + SOFT * t * t * (3 - 2 * t)


def trim(c, lo=0.05, hi=0.95):
    """A spread cut has tails that never end; a far joint's small share swings a vertex on a long arm. Cut them off."""
    return np.clip((c - lo) / (hi - lo), 0, 1)


def legs(W, body, X):
    W = W.copy()
    sheet = sheets(body)
    y = X[:, 1]
    # a leg's cuts do not reach up the neck: how far past the neck's root a place is, along the neck
    n0, n1 = np.array(BONES[INDEX['neck1']]['head'][1:3]), np.array(BONES[INDEX['neck2']]['head'][1:3])
    upneck = (X[:, 1:3] - n0) @ ((n1 - n0) / np.linalg.norm(n1 - n0))
    for kind, leg in LEGS.items():
        for sfx, sign in (('_L', 1), ('_R', -1)):
            names = [b + sfx for b in leg['bones']]
            idx = [INDEX[n] for n in names]
            side = sstep(-0.03, 0.05, X[:, 0] * sign)
            if kind == 'fore':
                side = side * sstep(GUARD[0], GUARD[1], upneck)
            mine = (sheet == leg['sheet']) & (X[:, 0] * sign > 0)
            # how far down the leg a vertex is, by its height: the length along the bones from the elbow or the
            # stifle (a ring of the leg is level, and takes one weight all round: it turns as a ring)
            heads = [BONES[i]['head'] for i in idx[2:]]
            hy = [h[1] for h in heads] + [0.0]
            hs = [0.0]
            for a, b in zip(heads[:-1], heads[1:]):
                hs.append(hs[-1] + float(np.linalg.norm(np.array(b) - np.array(a))))
            hs.append(hs[-1] + hy[-2])
            s = np.interp(-y, [-v for v in hy], hs)
            cuts = []
            # the upper joints: the heat's cut, spread and trimmed
            for k in range(3):
                c = W[:, idx[k:]].sum(axis=1)
                cuts.append(trim(smooth(c[:, None], body, rounds=leg['spread'][k], share=0.5)[:, 0]) * side)
            # below the elbow (the stifle) the leg is a column: the cut is whole a little way down it
            lo, hi = leg['lower']
            cuts[2] = np.where(mine, cuts[2] + (1 - cuts[2]) * ease((s - lo) / (hi - lo)), cuts[2])
            # the lower joints: ramps
            for k in range(3, 6):
                up, dn = leg['ramps'][k - 3]
                cuts.append(np.where(mine, ease((s - (hs[k - 2] - up)) / (up + dn)), 0.0))
            for k in range(1, 6):
                cuts[k] = np.minimum(cuts[k], cuts[k - 1])
            # what is above the leg keeps its own shares
            rest = W.copy()
            rest[:, idx] = 0
            own = rest.sum(axis=1)
            far = smooth(rest, body, rounds=40, share=0.5)
            # where the heat gave a vertex to the leg alone, the shares of what is above it come from its neighbours
            rest = rest + far * (1 - own)[:, None]
            tot = rest.sum(axis=1)
            none = tot < 1e-4
            cuts[0] = np.where(none, 1.0, cuts[0])
            for k in range(1, 6):
                cuts[k] = np.minimum(cuts[k], cuts[k - 1])
            rest = rest / np.maximum(tot, 1e-4)[:, None] * (1 - cuts[0])[:, None]
            rest[none] = 0
            for k in range(6):
                rest[:, idx[k]] = cuts[k] - (cuts[k + 1] if k < 5 else 0)
            W = rest
    return W


def skin_body(body, say=print):
    """The body's weights on ALL_NAMES (the 45, then the helpers): n by bones, four at most a vertex."""
    import relax
    arm = make_armature()
    W = heat(body, arm)
    X = positions(body)
    W = symmetrise(W, X, NAMES)
    W = smooth(W, body, rounds=2, share=0.5)
    W = legs(W, body, X)
    W = by_hand(W, X)
    W = symmetrise(W, X, NAMES)
    W = relax.part_sides(W, X)
    W = tent(W)
    # HORSE_RELAX=0: the first weights as they stand (to see what the fit to the walk does)
    W = limit4(W) if os.environ.get('HORSE_RELAX') == '0' else relax.run(W, body, X, say)
    bpy.data.objects.remove(arm, do_unlink=True)
    return W


class Lender:
    """The body's weights, lent to what lies on it (a strap, a lock of the mane): the nearest places' weights."""

    def __init__(self, X, W):
        self.W = W
        self.kd = kdtree.KDTree(len(X))
        for i, p in enumerate(X):
            self.kd.insert(p, i)
        self.kd.balance()

    def at(self, p, k=3):
        acc = np.zeros(self.W.shape[1])
        for _, i, d in self.kd.find_n(p, k):
            acc += self.W[i] / (d + 1e-4)
        return acc / acc.sum()


def one(name, n):
    W = np.zeros((n, len(ALL_NAMES)))
    W[:, ALL_INDEX[name]] = 1
    return W
