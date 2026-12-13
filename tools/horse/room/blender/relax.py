"""The skin's weights, relaxed against the walk itself.

Heat weights and ramps say which bones carry a vertex; they do not know how far those bones swing. Here the walk's
own frames (build/walk-bones.bin, from walkbones.ts: the deformation check's frames) are played on the skin
and the weights are moved until the edges that stretch or fold past a quarter, and the vertices that lurch in
their bone's frame, do so as little as they can (the sum of the squares of what is over), while staying near the
first weights. What it measures is what tools/measure.ts measures: an edge's length against its rest length, a
vertex's second difference at 60 frames a second in the frame of the bone that carries most of it.

Only the left half and the midline are fitted; the right half is the mirror. A vertex one bone alone carried is
left that bone's.

What was tried and dropped (ROUNDS.md, round 2): holding a vertex one bone mostly carries to the check's tighter
between-joints limits made the fit sharpen every ramp to buy room; snapping such vertices to their bone after the
fit, or before its last rounds, steepened the joints beside them.
"""
import hashlib
import json
import os

import numpy as np

import lib
import rig

# how near the limit an edge or a vertex may come before it is pushed back (the check's limits are 1.0)
ROOM = float(os.environ.get('HORSE_ROOM', '0.8'))
# where a leg leaves the trunk the walk carries the bones further than any skin fixed to both can follow (the elbow
# travels half a metre in the horse's own frame): there the limits are this many times looser, and the fit only
# spreads what cannot be removed
LOOSE = float(os.environ.get('HORSE_LOOSE', '1.3'))
# the pull back to the first weights, and to smoothness
STAY = float(os.environ.get('HORSE_STAY', '0.01'))
SMOOTH = float(os.environ.get('HORSE_SMOOTH', '0.003'))
# rounds of the fit with every candidate bone, then with four a vertex; steps a round
ROUNDS = [int(x) for x in os.environ.get('HORSE_ROUNDS', '8,3').split(',')]
STEPS = int(os.environ.get('HORSE_STEPS', '40'))
CANDIDATES = 12
# what can be kept whole is kept first: an edge clear of the trunk (a knee, a hock, a fetlock, the neck) counts this
# many times an edge where the leg leaves it, so the fit does not pay for the shoulder with the knee
FIRST = float(os.environ.get('HORSE_FIRST', '20'))
# the bones inside the trunk's own mass: skin they share slides
UPPER = ('scapula', 'humerus', 'h_radius', 'hip', 'femur', 'h_tibia')
LIM = dict(strain=0.25, jerk=2.5)


def walk():
    """(R, T): frames x bones (ALL_NAMES) rotations and places, the game's frame; None if the walk is not dumped."""
    meta_path = os.path.join(lib.ROOT, 'build/walk-bones.json')
    if not os.path.exists(meta_path):
        return None
    meta = json.load(open(meta_path))
    A = np.fromfile(os.path.join(lib.ROOT, 'build/walk-bones.bin'), dtype=np.float32).astype(np.float64)
    A = A.reshape(meta['frames'], len(meta['names']), 3, 4)
    if set(meta['names']) != set(rig.ALL_NAMES):
        return None
    order = [meta['names'].index(n) for n in rig.ALL_NAMES]
    A = A[:, order]
    return A[..., :3], A[..., 3]


def part_sides(W, X):
    """Where a vertex is shared by a left leg and a right, what they share goes to the trunk: the two legs swing
    opposite ways, and the skin between them (the breast, the groin, the midline) is the trunk's."""
    names = rig.ALL_NAMES if W.shape[1] == len(rig.ALL_NAMES) else rig.NAMES
    L = np.array([n.endswith('_L') for n in names])
    Rr = np.array([n.endswith('_R') for n in names])
    C = ~(L | Rr)
    wl, wr = W[:, L].sum(axis=1), W[:, Rr].sum(axis=1)
    m = np.minimum(wl, wr)
    out = W.copy()
    out[:, L] *= ((wl - m) / np.maximum(wl, 1e-9))[:, None]
    out[:, Rr] *= ((wr - m) / np.maximum(wr, 1e-9))[:, None]
    wc = W[:, C].sum(axis=1)
    give = 2 * m
    has = wc > 1e-6
    scale = np.where(has, 1 + give / np.maximum(wc, 1e-9), 1)
    cols = np.nonzero(C)[0]
    out[:, cols] *= scale[:, None]
    # no trunk bone on it at all: the trunk bone the heavier leg hangs from
    parent = {b['name']: b['parent'] for b in rig.BONES}
    for v in np.nonzero(~has & (give > 1e-6))[0]:
        b = names[int(np.argmax(W[v]))]
        b = rig.HELPERS[names.index(b) - len(rig.NAMES)]['of'] if b.startswith('h_') else b
        while b.endswith('_L') or b.endswith('_R'):
            b = parent[b]
        out[v, names.index(b)] += give[v]
    return out / out.sum(axis=1, keepdims=True)


def quad_edges(obj):
    """Every side and both diagonals of every face, once each."""
    seen = set()
    for p in obj.data.polygons:
        vs = list(p.vertices)
        n = len(vs)
        for i in range(n):
            for j in range(i + 1, n):
                seen.add((min(vs[i], vs[j]), max(vs[i], vs[j])))
    return np.array(sorted(seen), dtype=np.int64)


def limits(loose):
    """A vertex's limits: the check's own for skin over a joint, times the room left, looser where the leg leaves
    the trunk."""
    k = ROOM * (1 + (LOOSE - 1) * loose)
    return LIM['strain'] * k, LIM['jerk'] * k


def descend(f, x, steps, memory=8):
    """Limited-memory BFGS with a backtracking line search: f(x) -> (value, slope). Returns x."""
    fx, g = f(x)
    S, Yl = [], []
    for _ in range(steps):
        q = g.copy()
        hist = []
        for s_, y_ in zip(reversed(S), reversed(Yl)):
            rho = 1.0 / float((y_ * s_).sum())
            al = rho * float((s_ * q).sum())
            hist.append((al, rho, s_, y_))
            q -= al * y_
        if S:
            q *= float((S[-1] * Yl[-1]).sum()) / float((Yl[-1] ** 2).sum())
        else:
            q *= 0.5 / max(float(np.abs(g).max()), 1e-12)
        for al, rho, s_, y_ in reversed(hist):
            q += s_ * (al - rho * float((y_ * q).sum()))
        d = -q
        gd = float((g * d).sum())
        if gd >= 0:
            d, S, Yl = -g * (0.5 / max(float(np.abs(g).max()), 1e-12)), [], []
            gd = float((g * d).sum())
        t = min(1.0, 3.0 / max(float(np.abs(d).max()), 1e-12))
        for _ in range(14):
            xn = x + t * d
            fn, gn = f(xn)
            if fn <= fx + 1e-4 * t * gd:
                break
            t *= 0.5
        else:
            break
        s_, y_ = xn - x, gn - g
        if float((s_ * y_).sum()) > 1e-10:
            S.append(s_)
            Yl.append(y_)
            S, Yl = S[-memory:], Yl[-memory:]
        x, fx, g = xn, fn, gn
    return x


def run(W0, body, X, say=print):
    """W0: n by ALL_NAMES (after the helpers' tent). Returns the relaxed weights, four bones a vertex at most."""
    got = walk()
    if got is None:
        say('relax: no walk to fit (build/walk-bones.bin); the first weights stand')
        return rig.limit4(W0)
    R, T = got
    key = hashlib.sha1()
    for part in (X, W0, R, T, np.array([ROOM, LOOSE, STAY, SMOOTH, STEPS, CANDIDATES, FIRST] + ROUNDS), open(__file__, 'rb').read()):
        key.update(part if isinstance(part, bytes) else np.ascontiguousarray(part).tobytes())
    kept = os.path.join(lib.ROOT, 'build/relax-%s.npy' % key.hexdigest()[:16])
    if os.path.exists(kept) and not os.environ.get('HORSE_RELAX_SAY'):
        say('relax: as fitted before (%s)' % os.path.basename(kept))
        return np.load(kept)
    F = R.shape[0] // 2 + 3                       # one stride of the two, and its ends
    R, T = R[:F], T[:F]
    names = rig.ALL_NAMES
    B = len(names)
    heads = np.array([b['head'] for b in rig.BONES] + [h['head'] for h in rig.HELPERS], dtype=np.float64)
    mv = rig.mirror_map(X)
    mb = rig.bone_mirror(names)
    S = np.nonzero(X[:, 0] > -1e-5)[0]
    Ns = len(S)
    at = -np.ones(len(X), dtype=np.int64)
    at[S] = np.arange(Ns)
    Xs = X[S]
    mid = np.abs(Xs[:, 0]) < 1e-5
    right = np.array([n.endswith('_R') for n in names])
    sided = np.array([n.endswith('_R') or n.endswith('_L') for n in names])
    upper = np.array([n[:-2] in UPPER for n in names])

    E = quad_edges(body)
    E = E[(at[E[:, 0]] >= 0) & (at[E[:, 1]] >= 0)]
    ea, eb = at[E[:, 0]], at[E[:, 1]]
    L0 = np.linalg.norm(Xs[ea] - Xs[eb], axis=1)
    ok = L0 > 1e-5
    ea, eb, L0 = ea[ok], eb[ok], L0[ok]
    Ne = len(ea)

    # an edge's pull lands on its two ends, with opposite signs: the ends sorted once, summed in runs
    ends = np.concatenate([ea, eb])
    order = np.argsort(ends, kind='stable')
    uniq, starts = np.unique(ends[order], return_index=True)

    def scatter(g, axis):
        """g: one row an edge along the axis. Returns one row a vertex: +g at an edge's first end, -g at its second."""
        both = np.concatenate([g, -g], axis=axis)
        sums = np.add.reduceat(np.take(both, order, axis=axis), starts, axis=axis)
        shape = list(g.shape)
        shape[axis] = Ns
        out = np.zeros(shape)
        if axis == 0:
            out[uniq] = sums
        else:
            out[:, uniq] = sums
        return out

    # the bones a vertex may take: its own and its neighbours' (a few rings), none from the far side
    W0s = W0[S].copy()
    W0s[:, right] = 0
    W0s[np.ix_(mid, sided)] = 0
    W0s /= W0s.sum(axis=1, keepdims=True)
    spread = W0s.copy()
    for _ in range(4):
        nx = spread.copy()
        np.add.at(nx, ea, spread[eb] * 0.5)
        np.add.at(nx, eb, spread[ea] * 0.5)
        spread = nx / nx.sum(axis=1, keepdims=True)
    rank = spread + W0s * 4
    rank[:, right] = 0
    rank[np.ix_(mid, sided)] = 0
    cand = np.argsort(-rank, axis=1)[:, :CANDIDATES]
    rows = np.arange(Ns)[:, None]
    live = rank[rows, cand] > 2e-4
    Wc0 = W0s[rows, cand] * live
    Wc0 /= Wc0.sum(axis=1, keepdims=True)
    # where the leg leaves the trunk: by how much of a vertex those bones carried at first, spread a little
    loose = np.minimum(1.0, spread[:, upper].sum(axis=1) * 2.5)
    # a vertex one bone alone carried stays that bone's: the bones must read as bones
    free = W0s.max(axis=1) < 0.985
    live &= free[:, None] | (cand == cand[:, :1])

    # where each bone would carry each vertex, each frame
    Y = np.einsum('fvcij,vcj->fvci', R[:, cand], Xs[:, None, :] - heads[cand]) + T[:, cand]

    state = dict(live=live)
    first_e = 1 + (FIRST - 1) * (1 - np.minimum(1.0, loose[ea] + loose[eb]))
    first_v = 1 + (FIRST - 1) * (1 - np.minimum(1.0, 2 * loose))

    def weights(logit):
        z = np.where(state['live'], logit, -1e9)
        z = z - z.max(axis=1, keepdims=True)
        w = np.exp(z)
        return w / w.sum(axis=1, keepdims=True)

    def full(Wc):
        Wf = np.zeros((Ns, B))
        Wf[rows, cand] = Wc
        return Wf

    def classify(Wc):
        top = cand[np.arange(Ns), np.argmax(Wc, axis=1)]
        le, lv = limits(loose)
        state['lim_v'] = lv
        state['lim_e'] = (le[ea] + le[eb]) / 2
        state['Rtop'] = np.ascontiguousarray(R[:, top])
        state['Ttop'] = T[:, top]

    def measure(Wc):
        P = np.einsum('vc,fvck->fvk', Wc, Y)
        D = P[:, ea] - P[:, eb]
        L = np.linalg.norm(D, axis=2)
        s = L / L0 - 1
        Lc = np.einsum('fvji,fvj->fvi', state['Rtop'], P - state['Ttop'])
        J = (Lc[2:] - 2 * Lc[1:-1] + Lc[:-2]) * 1000
        return P, D, L, s, J

    def cost(logit):
        Wc = weights(logit)
        lim_e, lim_v, Rtop = state['lim_e'], state['lim_v'], state['Rtop']
        P, D, L, s, J = measure(Wc)
        u = s / lim_e
        ex = np.maximum(np.abs(u) - 1, 0)
        g = (2 * first_e * ex * np.sign(u) / (lim_e * L0) / F)[..., None] * D / np.maximum(L, 1e-9)[..., None]
        GP = scatter(g, 1)
        jn = np.linalg.norm(J, axis=2)
        exj = np.maximum(jn / lim_v - 1, 0)
        gj = (2 * first_v * exj / lim_v / F / np.maximum(jn, 1e-9))[..., None] * J * 1000
        GL = np.zeros_like(P)
        GL[2:] += gj
        GL[1:-1] -= 2 * gj
        GL[:-2] += gj
        GP += np.einsum('fvij,fvj->fvi', Rtop, GL)
        GW = np.einsum('fvk,fvck->vc', GP, Y)
        Wf = full(Wc)
        dW = Wf[ea] - Wf[eb]
        away = Wf - W0s
        GF = 2 * STAY * away + scatter(2 * SMOOTH * dW, 0)
        GW += GF[rows, cand]
        parts = ((first_e * ex ** 2).sum() / F, (first_v * exj ** 2).sum() / F, STAY * (away ** 2).sum(), SMOOTH * (dW ** 2).sum())
        state['parts'] = parts
        return sum(parts), Wc * (GW - (Wc * GW).sum(axis=1, keepdims=True)) * state['live']

    def report(tag, Wc):
        classify(Wc)
        _, _, _, s, J = measure(Wc)
        worst = np.abs(s).max(axis=0)
        u = worst / (state['lim_e'] / ROOM)
        jw = np.linalg.norm(J, axis=2).max(axis=0)
        j = jw / (state['lim_v'] / ROOM)
        tight = (loose[ea] + loose[eb]) < 0.02
        say('relax %s: off the trunk an edge stretches or folds %.2f at the worst and %d of %d are over their limit; where a leg leaves it %.2f (99 in 100 under %.2f); a vertex lurches %.1f mm at the worst, %d of %d over; weights moved %.3f'
            % (tag, worst[tight].max(), int((u[tight] > 1).sum()), int(tight.sum()), worst[~tight].max(), float(np.quantile(worst[~tight], 0.99)), jw.max(), int((j > 1).sum()), Ns, float(np.abs(full(Wc) - W0s).sum(axis=1).mean())))
        if os.environ.get('HORSE_RELAX_SAY') == '2':
            top = cand[np.arange(Ns), np.argmax(Wc, axis=1)]
            tally = {}
            for e in np.nonzero(u > 1)[0]:
                a, b = sorted((names[top[ea[e]]], names[top[eb[e]]]))
                t = tally.setdefault('%s/%s' % (a, b), [0, 0.0])
                t[0] += 1
                t[1] = max(t[1], worst[e])
            for k, t in sorted(tally.items(), key=lambda kv: -kv[1][0])[:14]:
                say('    edges %-34s %4d over, worst %.2f' % (k, t[0], t[1]))
            tally = {}
            for v in np.nonzero(j > 1)[0]:
                t = tally.setdefault(names[top[v]], [0, 0.0])
                t[0] += 1
                t[1] = max(t[1], jw[v])
            for k, t in sorted(tally.items(), key=lambda kv: -kv[1][0])[:10]:
                say('    jerk  %-34s %4d over, worst %.2f mm' % (k, t[0], t[1]))

    logit = np.log(np.maximum(Wc0, 1e-3))
    report('before', Wc0)
    for phase, rounds in enumerate(ROUNDS):
        if phase == 1:
            # four bones a vertex: the four it leans on most, and the fit goes on with those alone
            Wc = weights(logit)
            keep = np.argsort(-Wc, axis=1)[:, :4]
            mask = np.zeros_like(live)
            mask[rows, keep] = True
            state['live'] = state['live'] & mask & (Wc > 0.004)
        for k in range(rounds):
            classify(weights(logit))
            logit = descend(cost, logit, STEPS)
            if os.environ.get('HORSE_RELAX_SAY'):
                say('    %d.%d  strain %.3f  jerk %.3f  home %.4f  smooth %.4f' % ((phase + 1, k) + state['parts']))
        report('after %d' % (phase + 1), weights(logit))

    Wf = full(weights(logit))
    Wf[Wf < 0.004] = 0
    Wf /= Wf.sum(axis=1, keepdims=True)
    out = np.zeros_like(W0)
    out[S] = Wf
    other = np.nonzero(at < 0)[0]
    out[other] = out[mv[other]][:, mb]
    np.save(kept, out)
    return out
