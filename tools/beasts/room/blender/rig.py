# The skin: the beast's bones (its anatomy's SKELETON: names, order and
# places), heat-map weights from Blender, then cleaned by script. The game
# moves the bones by name (src/actors/beast-body.ts).
import os

import bpy
import numpy as np
from mathutils import kdtree

import lib
from lib import B
from beast import A, BONES, NAMES, INDEX

ALL_NAMES = NAMES
ALL_INDEX = INDEX
TAILS = A.SKELETON.get('tails', {})
# bones the heat does not weigh: their skin is given by rule
NO_HEAT = {'root', 'jaw', 'ear_L', 'ear_R', 'blade_L', 'blade_R', 'tail1', 'tail2', 'tail3', 'tail4'}


def bone_tail(b):
    if b['name'] in TAILS:
        return TAILS[b['name']]
    kids = [c for c in BONES if c['parent'] == b['name']]
    # a bone goes on to the child that carries on its line (the spine to the spine, a leg bone to the next)
    for c in kids:
        if c['name'][:4] == b['name'][:4] or c['name'].endswith(b['name'][-4:]):
            return c['head']
    if kids:
        return kids[0]['head']
    return [b['head'][0], b['head'][1] + 0.05, b['head'][2]]


# the heat reads a bone as the line from its head to its tail: the three bones of the back are given the run of the
# trunk each turns (the loin behind, the barrel, the chest before), which is not where their pivots stand
def heat_line(b):
    h = b['head']
    if b['name'] == 'spine1':
        return h, [0, h[1] + 0.02, A.HULL[1][0][1] + 0.03]
    if b['name'] == 'spine2':
        return [0, h[1], -0.08], [0, h[1], 0.08]
    if b['name'] == 'spine3':
        return h, BONES[INDEX['neck1']]['head']
    return h, bone_tail(b)


def make_armature():
    arm = bpy.data.armatures.new('Skeleton')
    obj = lib.link(bpy.data.objects.new('Skeleton', arm))
    lib.activate(obj)
    bpy.ops.object.mode_set(mode='EDIT')
    for b in BONES:
        e = arm.edit_bones.new(b['name'])
        h, t = heat_line(b)
        e.head = B(h)
        e.tail = B(t)
        if (e.tail - e.head).length < 0.01:
            e.tail = e.head + (e.tail - e.head).normalized() * 0.01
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


def normals(obj):
    n = len(obj.data.vertices)
    no = np.empty(n * 3)
    obj.data.vertices.foreach_get('normal', no)
    no = no.reshape(n, 3)
    return np.stack([no[:, 0], no[:, 2], -no[:, 1]], axis=1)


def neighbours(obj):
    n = len(obj.data.vertices)
    e = np.empty(len(obj.data.edges) * 2, dtype=np.int64)
    obj.data.edges.foreach_get('vertices', e)
    return n, e.reshape(-1, 2)


def smooth(W, obj, rounds=2, share=0.5):
    n, e = neighbours(obj)
    deg = np.zeros(n)
    np.add.at(deg, e[:, 0], 1)
    np.add.at(deg, e[:, 1], 1)
    for _ in range(rounds):
        S = np.zeros_like(W)
        np.add.at(S, e[:, 0], W[e[:, 1]])
        np.add.at(S, e[:, 1], W[e[:, 0]])
        S /= np.maximum(deg, 1)[:, None]
        W = W * (1 - share) + S * share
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


def symmetrise(W, X):
    return (W + W[mirror_map(X)][:, bone_mirror(NAMES)]) / 2


def sstep(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def kin():
    idx = INDEX
    out = [[] for _ in NAMES]
    for b in BONES:
        if b['parent'] in idx:
            out[idx[b['name']]].append(idx[b['parent']])
            out[idx[b['parent']]].append(idx[b['name']])
    return out


def limit4(W):
    """Four bones a vertex at most. The least share is handed to its kin among those kept, so the skin does not step."""
    W = W.copy()
    W[W < 0.004] = 0
    K = kin()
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


def by_hand(W, body, X):
    """What the heat cannot know: the ears, the shoulder blades' share of the withers, and small weights cleared."""
    W = W.copy()
    W[W < 0.02] = 0
    W /= W.sum(axis=1, keepdims=True)
    sheet = sheets(body)
    for sfx, sign in (('_L', 1), ('_R', -1)):
        # the ear: its own from a little above its root
        ear = INDEX['ear' + sfx]
        base = np.array(BONES[ear]['head'])
        up = np.clip((X[:, 1] - (base[1] - 0.012)) / 0.03, 0, 1) * ((sheet == 3) & (X[:, 0] * sign > 0))
        if A.EAR.get('square'):
            # a lopped ear does not stand above its root: it is its own from a little way out along it
            lean = np.array(A.EAR['lean'], dtype=float) * np.array((sign, 1, 1))
            lean /= np.linalg.norm(lean)
            up = np.clip(((X - base) @ lean + 0.012) / 0.03, 0, 1) * ((sheet == 3) & (X[:, 0] * sign > 0))
        W *= (1 - up)[:, None]
        W[:, ear] += up
        # the blade: the skin over it, on the side of the withers
        bl = INDEX['blade' + sfx]
        h = np.array(BONES[bl]['head'])
        d = np.sqrt(((X[:, 0] - h[0] * 1.3) / 0.07) ** 2 + ((X[:, 1] - (h[1] - 0.03)) / 0.09) ** 2 + ((X[:, 2] - h[2]) / 0.10) ** 2)
        share = 0.6 * np.clip(1 - d, 0, 1) ** 1.5 * (sheet == 0)
        W *= (1 - share)[:, None]
        W[:, bl] += share
    # a fleece (FLEECE: the share of a leg's pull the trunk's hide keeps): the wool over the shoulder, the thigh and
    # the belly hangs from the trunk and does not go fore and aft with the legs under it
    keep = getattr(A, 'FLEECE', 1.0)
    if keep < 1.0:
        legs = [INDEX[n + k + sfx] for n in ('upper_', 'lower_', 'cannon_', 'foot_') for k in ('f', 'h') for sfx in ('_L', '_R')]
        # (and the tops of the legs, inside the fleece, go with it: all of the legs' pull only below the wool's skirt)
        skirt = getattr(A, 'FLEECE_SKIRT', (0.27, 0.44))
        inside = np.clip((X[:, 1] - skirt[0]) / (skirt[1] - skirt[0]), 0, 1)
        inside = inside * inside * (3 - 2 * inside)
        share = np.where(sheet == 0, keep, 1 - (1 - keep) * inside)[:, None]
        W[:, legs] = W[:, legs] * share
        # what a place gives up of its legs goes to the trunk's bones in the shares it has of them already (to the
        # nearer end's alone where it has none), so the trunk's own bend is spread as it was
        lost = 1 - W.sum(axis=1)
        spine = [INDEX['spine1'], INDEX['spine2'], INDEX['spine3']]
        has = W[:, spine].sum(axis=1)
        fore = X[:, 2] > 0
        even = np.stack([np.where(fore, 0.0, 1.0), np.zeros(len(X)), np.where(fore, 1.0, 0.0)], axis=1)
        part = np.where((has > 0.02)[:, None], W[:, spine] / np.maximum(has, 1e-6)[:, None], even)
        W[:, spine] += part * lost[:, None]
        W /= W.sum(axis=1, keepdims=True)
    return W


def skin_body(body, say=print):
    """The body's weights on NAMES: n by bones, four at most a vertex."""
    arm = make_armature()
    W = heat(body, arm)
    X = positions(body)
    W = symmetrise(W, X)
    W = smooth(W, body, rounds=int(os.environ.get('BEAST_SMOOTH', '3')), share=0.5)
    W = by_hand(W, body, X)
    W = symmetrise(W, X)
    W = limit4(W)
    bpy.data.objects.remove(arm, do_unlink=True)
    return W


class Lender:
    """The body's weights, lent to what lies on it (a lock of fur, a claw): the nearest places' weights."""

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
    W = np.zeros((n, len(NAMES)))
    W[:, INDEX[name]] = 1
    return W


def chain(names, pts, soft=0.35):
    """Weights down a chain of bones for places pts: each bone's from its head, eased over `soft` of its length."""
    pts = np.asarray(pts)
    heads = [np.array(BONES[INDEX[n]]['head']) for n in names]
    W = np.zeros((len(pts), len(NAMES)))
    W[:, INDEX[names[0]]] = 1
    for k in range(1, len(names)):
        a = heads[k]
        b = heads[k + 1] if k + 1 < len(heads) else np.array(bone_tail(BONES[INDEX[names[k]]]))
        e = (b - a)
        L = np.linalg.norm(e)
        s = ((pts - a) @ (e / L)) / L
        c = sstep(-soft, soft, s)
        prev = INDEX[names[k - 1]]
        W[:, INDEX[names[k]]] = c * W[:, prev]
        W[:, prev] *= (1 - c)
    return W
