# The trees' bodies (numpy only; build.py runs it under Blender's Python).
#
# A tree is grown as a skeleton in metres: a trunk, limbs off it, branches off the limbs. Wood is meshed as tapered
# tubes, the trunk with a lobed flare at its foot. Foliage is cards laid on the outer branches, each cut from an
# atlas tile (tiles.py), folded down its middle so it has depth from every side. Then three builds are made of the
# one skeleton:
#   level 0  the near tree: every tube with bark uv, every card             (two parts: wood, leaf)
#   level 1  the middle tree: trunk and limbs as plain-coloured tubes inside the leaf part, bigger and fewer cards
#   level 2  the far tree: a stub of trunk and crossed cards that carry the tree's own side view
# The far tree's picture is drawn from the near tree's own cards (tiles.py far_crown, far_spruce; `far` below is
# what they need), so a tree keeps its shape as it steps down.
# A build is in metres, its foot at the origin, +y up (build.py writes it one unit tall).
#
# A vertex carries: place, normal, uv, colour (rgb a tint; a 1 where the atlas is read, 0 where the vertex is
# plain-coloured wood inside a leaf part), and four weights `tree`:
#   x  how far the whole tree's bend moves it (0 at the foot .. 1 at the top)
#   y  how far its own limb's sway and a leaf's flutter move it (0 on the trunk .. 1 at a card's free edge)
#   z  its limb's or card's own phase, 0..1
#   w  occlusion: 1 open sky .. 0 shut in
# A leaf vertex's normal is not its card's: it points out from the middle of its limb's foliage and of the crown,
# so a crown is lit as a mass, with a lit side and a shade side, and the leaf maps add the leaves to that.
import numpy as np
from tiles import ATLAS_H, ATLAS_W, LAYOUT


def unit(v):
    return v / max(float(np.linalg.norm(v)), 1e-9)


def perp(d):
    a = np.array([0.0, 1.0, 0.0]) if abs(d[1]) < 0.9 else np.array([1.0, 0.0, 0.0])
    x = unit(np.cross(a, d))
    return x, np.cross(d, x)


class Branch:
    def __init__(self, pts, rad, level, parent=None, at=0.0, limb=-1):
        self.pts = np.asarray(pts, np.float64)
        self.rad = np.asarray(rad, np.float64)
        self.level = level
        self.parent = parent
        self.at = at            # where on its parent it starts, 0..1
        self.limb = limb        # the limb (level 1) it belongs to
        self.phase = 0.0

    def length(self):
        return float(np.sum(np.linalg.norm(self.pts[1:] - self.pts[:-1], axis=1)))

    def point(self, t):
        n = len(self.pts) - 1
        f = min(max(t, 0.0), 0.99999) * n
        i = int(f)
        p = self.pts[i] + (self.pts[i + 1] - self.pts[i]) * (f - i)
        d = unit(self.pts[i + 1] - self.pts[i])
        r = self.rad[i] + (self.rad[i + 1] - self.rad[i]) * (f - i)
        return p, d, r


def grow(start, direction, length, r0, r1, segs, rng, up=0.0, wobble=0.05, taper=0.85):
    """A branch from `start`: it sets off along `direction`, is pulled up (or down) by `up` over its length, and
    wanders by `wobble`."""
    pts = [np.asarray(start, np.float64)]
    d = unit(np.asarray(direction, np.float64))
    for _ in range(segs):
        d = unit(d + np.array([0.0, up / segs, 0.0]) + rng.normal(0, wobble, 3))
        pts.append(pts[-1] + d * (length / segs))
    t = np.arange(segs + 1) / segs
    return np.array(pts), r0 + (r1 - r0) * np.power(t, taper)


class Mesh:
    """Triangles with the tree's vertex layout."""

    def __init__(self):
        self.pos, self.nrm, self.uv, self.col, self.tree, self.idx = [], [], [], [], [], []
        self.n = 0

    def add(self, pos, nrm, uv, col, tree, idx):
        self.pos.append(np.asarray(pos, np.float32).reshape(-1, 3))
        self.nrm.append(np.asarray(nrm, np.float32).reshape(-1, 3))
        self.uv.append(np.asarray(uv, np.float32).reshape(-1, 2))
        self.col.append(np.asarray(col, np.float32).reshape(-1, 4))
        self.tree.append(np.asarray(tree, np.float32).reshape(-1, 4))
        self.idx.append(np.asarray(idx, np.int64).reshape(-1) + self.n)
        self.n += len(self.pos[-1])

    def arrays(self):
        if not self.pos:
            z = np.zeros
            return z((0, 3), np.float32), z((0, 3), np.float32), z((0, 2), np.float32), z((0, 4), np.float32), z((0, 4), np.float32), z((0,), np.int64)
        return (np.concatenate(self.pos), np.concatenate(self.nrm), np.concatenate(self.uv), np.concatenate(self.col), np.concatenate(self.tree), np.concatenate(self.idx))

    def tris(self):
        return sum(len(i) for i in self.idx) // 3


def tube(mesh, br, sides, keep, colour, tint_top, bend, sway, uv_m, around, flare=None, solid=False, ao=None, uv_of=None):
    """A branch as a tube. keep: every which ring is kept (1 all). bend(p), sway(branch, t): the wind weights.
    uv_m: metres of bark to one turn of the map up the trunk; around: turns of the map round it. uv_of(s, t):
    another uv altogether (s round it 0..1, t along it 0..1)."""
    ids = list(range(0, len(br.pts), keep))
    if ids[-1] != len(br.pts) - 1:
        ids.append(len(br.pts) - 1)
    k = len(ids)
    P, N, UV, C, T = [], [], [], [], []
    # a frame carried along the branch so the tube does not twist
    d0 = unit(br.pts[1] - br.pts[0])
    x, y = perp(d0)
    run = 0.0
    total = br.length()
    for j, i in enumerate(ids):
        p = br.pts[i]
        if j > 0:
            run += float(np.linalg.norm(br.pts[i] - br.pts[ids[j - 1]]))
        d = unit(br.pts[min(i + 1, len(br.pts) - 1)] - br.pts[max(i - 1, 0)])
        x = unit(x - d * np.dot(x, d))
        y = np.cross(d, x)
        t = run / max(total, 1e-6)
        for s in range(sides + 1):
            a = s / sides * 2 * np.pi
            r = br.rad[i]
            if flare is not None:
                r = r * flare(p[1], a)
            off = (x * np.cos(a) + y * np.sin(a))
            P.append(p + off * r)
            N.append(off)
            UV.append(uv_of(s / sides, t) if uv_of else (s / sides * around, run / uv_m))
            c = colour * (1 - t) + tint_top * t
            C.append((c[0], c[1], c[2], 0.0 if solid else 1.0))
            T.append((bend(p), sway(br, t), br.phase, 1.0 if ao is None else ao(p)))
    I = []
    for j in range(k - 1):
        for s in range(sides):
            a = j * (sides + 1) + s
            b = a + sides + 1
            I += [a, a + 1, b, a + 1, b + 1, b]
    mesh.add(P, N, UV, C, T, I)


def rect_uv(atlas, tile):
    """A tile's corners as uv (three's: v up, the image's top row at v = 1): (u0, v0, u1, v1), v0 the tile's bottom."""
    x, y, w, h = LAYOUT[atlas][tile]
    inset = 1.5
    return ((x + inset) / ATLAS_W, 1 - (y + h - inset) / ATLAS_H, (x + w - inset) / ATLAS_W, 1 - (y + inset) / ATLAS_H)


def card(mesh, o, axis, side, w, h, fold, rect, col, tree_base, tree_tip, normal_of, rows=1, sag=0.0, flip=False, ao_of=None):
    """A card: its stem end at `o`, rising along `axis` by h, w wide along `side`, folded down its middle by
    `fold` (a share of w) and sagging by `sag` (a share of h) at its tip. rows: how many quads along it."""
    n = np.cross(side, axis)
    u0, v0, u1, v1 = rect
    if flip:
        u0, u1 = u1, u0
    P, N, UV, C, T, I = [], [], [], [], [], []
    for r in range(rows + 1):
        t = r / rows
        for c in range(3):
            s = c / 2.0
            p = o + axis * (h * t) + side * (w * (s - 0.5)) + n * (-fold * w * (1.0 - abs(s - 0.5) * 2.0)) + np.array([0.0, -sag * h * t * t, 0.0])
            P.append(p)
            N.append(normal_of(p))
            UV.append((u0 + (u1 - u0) * s, v0 + (v1 - v0) * t))
            C.append((col[0], col[1], col[2], 1.0))
            # the stem end moves with its branch; the free edges flutter
            k = min(1.0, t * 0.7 + abs(s - 0.5) * 0.6)
            T.append((tree_base[0], tree_base[1] + (tree_tip - tree_base[1]) * k, tree_base[2], ao_of(p) if ao_of else tree_base[3] * (0.82 + 0.18 * t)))
    for r in range(rows):
        for c in range(2):
            a = r * 3 + c
            b = a + 3
            I += [a, a + 1, b, a + 1, b + 1, b]
    mesh.add(P, N, UV, C, T, I)


def sky_open(centres, reach):
    """How open each place is to the sky: 1 with nothing over it, less under the others' leaves."""
    c = np.asarray(centres, np.float64)
    ao = np.ones(len(c))
    for i in range(len(c)):
        d = c - c[i]
        up = d[:, 1]
        flat = np.hypot(d[:, 0], d[:, 2])
        dist = np.linalg.norm(d, axis=1)
        over = (up > 0.15) & (flat < up * 1.1 + 0.6) & (dist < reach)
        ao[i] = np.exp(-0.42 * np.sum((1.0 - dist[over] / reach)))
    return np.clip(ao, 0.22, 1.0)


def hexcol(h):
    h = h.lstrip('#')
    c = np.array([int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


# the bark maps' mean colours (tiles.py bark): what plain-coloured wood is at a distance
BARK_MEAN = {'poplar': hexcol('#605a4b'), 'spruce': hexcol('#604939')}

# ------------------------------------------------------------------------------------------------ broadleaves

BROAD = {
    # Riverside poplars (Populus laurifolia and its kin, real photographs in the reference pack): a thick furrowed
    # trunk, ascending limbs from a third of the way up, a broad egg of a crown over half the height across.
    'poplar': dict(height=16.0, crown_from=0.26, crown_r=3.9, trunk_r=0.46, limbs=11, limb_angle=(0.95, 0.5), limb_up=0.55, leader=0.94,
                   branches=6, card=1.35, cards_per_branch=7, tint=(1.0, 1.0, 1.0), lean=0.03, sweep=0.8),
    'poplar-b': dict(height=17.0, crown_from=0.3, crown_r=3.5, trunk_r=0.42, limbs=12, limb_angle=(0.85, 0.42), limb_up=0.7, leader=0.96,
                     branches=6, card=1.3, cards_per_branch=7, tint=(0.96, 1.0, 0.94), lean=0.05, sweep=0.7),
    # The lone tree of the Wolf Meadows: a short thick bole and great spreading limbs, as wide as it is tall.
    'elm': dict(height=16.0, crown_from=0.2, crown_r=7.6, trunk_r=0.7, limbs=9, limb_angle=(1.25, 0.7), limb_up=0.35, leader=0.62,
                branches=8, card=1.6, cards_per_branch=8, tint=(0.8, 0.9, 0.78), lean=0.04, sweep=1.0),
}


def broadleaf_skeleton(P, rng):
    H = P['height']
    top = H * P['leader']
    # the trunk: a little lean, a little wander, thick to the first limbs and drawn out above them
    tp, _ = grow((0, 0, 0), (rng.normal(0, P['lean']), 1.0, rng.normal(0, P['lean'])), top, 1, 1, 14, rng, up=0.35, wobble=0.035)
    hf = tp[:, 1] / H
    tr = P['trunk_r'] * np.where(hf < P['crown_from'], 1.0 - 0.3 * hf / P['crown_from'], 0.7 * np.power(np.clip(1.0 - (hf - P['crown_from']) / (P['leader'] - P['crown_from'] + 1e-6), 0, 1), 1.15) + 0.03)
    trunk = Branch(tp, tr, 0)
    out = [trunk]
    limbs = []
    n = P['limbs']
    az = rng.uniform(0, 6.283)
    for i in range(n):
        f = i / (n - 1)
        hfrac = P['crown_from'] + (P['leader'] - 0.08 - P['crown_from']) * np.power(f, 0.9)
        t = hfrac * H / top
        p, d, r = trunk.point(t)
        az += 2.399963 + rng.normal(0, 0.25)
        # the lower limbs stand out wide and are long; the upper ones hug the leader and are short
        ang = P['limb_angle'][0] + (P['limb_angle'][1] - P['limb_angle'][0]) * f + rng.normal(0, 0.08)
        ln = P['crown_r'] * (0.55 + 0.75 * np.sin(np.pi * (0.2 + 0.72 * f)) ** 1.1) * rng.uniform(0.88, 1.12) / max(np.sin(ang), 0.45) * P['sweep']
        ln = min(ln, (H * 1.02 - p[1]) / max(np.cos(ang) + P['limb_up'] * 0.5, 0.3))
        direction = np.array([np.cos(az) * np.sin(ang), np.cos(ang), np.sin(az) * np.sin(ang)])
        lp, lr = grow(p, direction, ln, min(r * 0.62, 0.24) + 0.03, 0.035, 8, rng, up=P['limb_up'], wobble=0.06)
        limb = Branch(lp, lr, 1, trunk, t, len(limbs))
        limb.phase = rng.uniform(0, 1)
        limbs.append(limb)
        out.append(limb)
        # branches off the limb, turning round it, shorter toward its tip
        m = P['branches']
        roll = rng.uniform(0, 6.283)
        for k in range(m):
            bt = 0.3 + 0.66 * k / (m - 1)
            bp, bd, brr = limb.point(bt)
            x, y = perp(bd)
            roll += 2.4 + rng.normal(0, 0.3)
            sidev = x * np.cos(roll) + y * np.sin(roll)
            # (a branch that would set off downward is turned over: leaves reach for the light)
            if sidev[1] < -0.35:
                sidev = sidev - 2 * np.array([0, sidev[1], 0])
            bdir = unit(bd * 0.75 + unit(sidev) * 0.85)
            bl = ln * (0.52 - 0.26 * bt) * rng.uniform(0.85, 1.15)
            pp, pr = grow(bp, bdir, bl, min(brr * 0.6, 0.09) + 0.012, 0.014, 4, rng, up=0.3, wobble=0.09)
            b = Branch(pp, pr, 2, limb, bt, limb.limb)
            b.phase = rng.uniform(0, 1)
            out.append(b)
    return out, limbs


def crown_axis(trunk, y):
    """The trunk's place at height y (for normals and occlusion)."""
    ys = trunk.pts[:, 1]
    i = int(np.clip(np.searchsorted(ys, y) - 1, 0, len(ys) - 2))
    f = np.clip((y - ys[i]) / max(ys[i + 1] - ys[i], 1e-6), 0, 1)
    return trunk.pts[i] + (trunk.pts[i + 1] - trunk.pts[i]) * f


def build_broadleaf(kind, seed):
    """Three builds of one broadleaf: ([{'wood': Mesh, 'leaf': Mesh}, ...] in metres, its numbers, its far view)."""
    P = BROAD[kind]
    rng = np.random.default_rng(seed)
    H = P['height']
    sk, limbs = broadleaf_skeleton(P, rng)
    trunk = sk[0]
    crown_lo = H * P['crown_from']
    mean = BARK_MEAN['poplar']
    white = np.array([1.0, 1.0, 1.0])
    leaf_tint = np.array(P['tint'])

    def bend(p):
        return float(np.clip(p[1] / H, 0, 1) ** 2)

    def sway(br, t):
        if br.level == 0:
            return 0.0
        base = 0.0 if br.level == 1 else 0.25 + 0.3 * br.at
        return float(min(0.8, base + (0.45 if br.level == 1 else 0.3) * t * t))

    def flare(y, a):
        # the foot spreads into a few root toes over the first metre
        k = np.exp(-max(y, 0.0) / (0.55 * P['trunk_r'] / 0.46))
        return 1.0 + k * (0.55 + 0.3 * np.cos(a * 5.0 + 1.3) + 0.12 * np.cos(a * 3.0))

    def wood_ao(p):
        # wood inside the crown is in the leaves' shade
        return float(np.clip(1.0 - 0.6 * np.clip((p[1] - crown_lo) / (H * 0.2), 0, 1), 0.35, 1.0))

    # ---- where the leaves go: cards on the branches and the limbs' ends
    spots = []      # (place, the branch's way there, limb index, sway at its stem, phase)
    for br in sk:
        if br.level == 2:
            n = P['cards_per_branch']
            for k in range(n):
                t = 0.25 + 0.75 * (k + rng.uniform(0, 0.6)) / n
                p, d, _ = br.point(t)
                spots.append((p, d, br.limb, sway(br, t), br.phase))
        elif br.level == 1:
            for k in range(4):
                t = 0.72 + 0.28 * k / 3
                p, d, _ = br.point(t)
                spots.append((p, d, br.limb, sway(br, t), br.phase))
    # the leader's top
    for k in range(10):
        t = 0.78 + 0.22 * k / 9
        p, d, _ = trunk.point(t)
        spots.append((p, d, -1, 0.3, 0.5))

    centres = np.array([s[0] for s in spots])
    # each limb's own mass of leaves: its middle
    lobe_c = {}
    for li in set(s[2] for s in spots):
        lobe_c[li] = np.array([s[0] for s in spots if s[2] == li]).mean(axis=0)
    crown_c = centres.mean(axis=0)
    crown_top = float(centres[:, 1].max()) + P['card'] * 0.6
    crown_bot = float(centres[:, 1].min()) - P['card'] * 0.3
    crown_rad = float(np.percentile(np.hypot(centres[:, 0] - crown_c[0], centres[:, 2] - crown_c[2]), 96)) + P['card'] * 0.5
    open_sky = sky_open(centres, 5.5)

    def puff(li):
        lc = lobe_c[li]

        def n_of(p):
            ax = crown_axis(trunk, crown_bot + (p[1] - crown_bot) * 0.55)
            return unit(0.55 * unit(p - lc) + 0.5 * unit(p - ax) + np.array([0.0, 0.18, 0.0]))
        return n_of

    # ---- the far view's window: a square that holds the crown, from the side
    # (it turns about the bole where the crown begins, so the bole in each card's picture is the one bole)
    pivot = crown_axis(trunk, crown_bot)
    reach_max = float(np.max(np.hypot(centres[:, 0] - pivot[0], centres[:, 2] - pivot[2]))) + P['card'] * 0.75
    side_m = max(2.0 * reach_max, crown_top - crown_bot + P['card'] * 0.8)
    mid_y = (crown_top + crown_bot) / 2
    far = dict(box=(pivot[0] - side_m / 2, mid_y - side_m / 2, pivot[0] + side_m / 2, mid_y + side_m / 2), cards=[], wood=[])
    for br in sk:
        if br.level <= 1:
            far['wood'].append(([(q[0], q[1]) for q in br.pts], float(br.rad[0]), float(br.rad[-1]), float(np.mean(br.pts[:, 2]) - pivot[2])))

    builds = []
    for level in range(3):
        wood, leafm = Mesh(), Mesh()
        if level == 0:
            for br in sk:
                sides = 10 if br.level == 0 else (6 if br.level == 1 else 3)
                # the old bark at the foot is dark; the young bark up in the crown is pale and smooth
                c0, c1 = (white * 0.8, white) if br.level == 0 else (white, white)
                tube(wood, br, sides, 1, c0, c1, bend, sway, 1.9, 3 if br.level == 0 else 1, flare if br.level == 0 else None, False, wood_ao)
        elif level == 1:
            for br in sk:
                if br.level > 1:
                    continue
                tube(leafm, br, 6 if br.level == 0 else 3, 2, mean * (0.85 if br.level == 0 else 1.1), mean * 1.15, bend, sway, 2.4, 1, flare if br.level == 0 else None, True, wood_ao)
        else:
            # the bole to where the far view's window begins
            n = int(np.searchsorted(trunk.pts[:, 1], far['box'][1] + 0.8)) + 1
            stub = Branch(trunk.pts[:max(n, 2)], trunk.rad[:max(n, 2)], 0)
            tube(leafm, stub, 4, 1, mean * 0.85, mean, bend, sway, 2.4, 1, None, True, wood_ao)

        if level == 0:
            tiles = ['spray0', 'spray1', 'spray2', 'spray3']
            for i, (p, d, li, sw, ph) in enumerate(spots):
                # two cards to a spot, turned across each other, each rising outward from its limb's middle
                outw = unit(p - lobe_c[li])
                for k in range(2):
                    axis = unit(d * 0.5 + outw * 0.75 + rng.normal(0, 0.35, 3) + np.array([0.0, 0.12, 0.0]))
                    x, y = perp(axis)
                    a = rng.uniform(0, 3.1416) + k * 1.5708
                    side = x * np.cos(a) + y * np.sin(a)
                    size = P['card'] * rng.uniform(0.85, 1.2)
                    shade = rng.uniform(0.86, 1.1)
                    # leaves at the top of the crown are a touch yellower in the sun
                    tint = leaf_tint * shade * np.array([1.0 + 0.1 * open_sky[i], 1.0 + 0.04 * open_sky[i], 1.0 - 0.05 * open_sky[i]])
                    tint = np.clip(tint, 0, 1)
                    base = (bend(p), sw, (ph + rng.uniform(0, 0.25)) % 1.0, float(open_sky[i]))
                    ti = int(rng.integers(4))
                    o = p - axis * size * 0.12
                    card(leafm, o, axis, side, size, size, rng.uniform(0.12, 0.24), rect_uv('broadleaf', tiles[ti]), tint, base, min(1.0, sw + 0.5), puff(li), rows=1, sag=rng.uniform(0.0, 0.12))
                    c = o + axis * size * 0.5
                    far['cards'].append(((c[0], c[1]), (axis[0], axis[1]), size, float(np.mean(tint) * (0.62 + 0.38 * open_sky[i])), ti, float(c[2] - pivot[2])))
        elif level == 1:
            # one bigger card for about three spots, standing out from its limb's middle
            order = rng.permutation(len(spots))
            for i in order[: max(40, len(spots) // 3)]:
                p, d, li, sw, ph = spots[i]
                outw = unit(p - lobe_c[li])
                axis = unit(d * 0.35 + outw * 0.8 + rng.normal(0, 0.25, 3) + np.array([0.0, 0.2, 0.0]))
                x, y = perp(axis)
                a = rng.uniform(0, 3.1416)
                side = x * np.cos(a) + y * np.sin(a)
                size = P['card'] * 2.05 * rng.uniform(0.85, 1.15)
                tint = np.clip(leaf_tint * rng.uniform(0.88, 1.08), 0, 1)
                base = (bend(p), sw, ph, float(open_sky[i]))
                card(leafm, p - axis * size * 0.3, axis, side, size, size, rng.uniform(0.1, 0.2), rect_uv('broadleaf', 'bough0'), tint, base, min(1.0, sw + 0.4), puff(li), rows=1, flip=rng.random() < 0.5)
        else:
            x0, y0, x1, y1 = far['box']
            lit_from = np.array([crown_c[0], crown_bot + (crown_top - crown_bot) * 0.4, crown_c[2]])

            def n_far(p):
                return unit(unit(p - lit_from) + np.array([0.0, 0.2, 0.0]))

            def ao_far(p):
                # the crown's foot is in its own shade
                return float(np.clip(0.5 + 0.5 * (p[1] - crown_bot) / (crown_top - crown_bot), 0.45, 1.0))
            # three upright cards through the crown's middle, each the tree's side view
            for k in range(3):
                a = k / 3 * np.pi + 0.3
                side = np.array([np.cos(a), 0.0, np.sin(a)])
                card(leafm, np.array([pivot[0], y0, pivot[2]]), np.array([0.0, 1.0, 0.0]), side, side_m, side_m, 0.0, rect_uv('broadleaf', 'far_' + kind),
                     np.clip(leaf_tint * (0.97 + 0.03 * k), 0, 1), (bend(np.array([0, mid_y, 0])), 0.3, 0.3 * k, 1.0), 0.55, n_far, rows=2, flip=k == 1, ao_of=ao_far)
        builds.append({'wood': wood, 'leaf': leafm})
    info = dict(kind=kind, height=H, crown_radius=crown_rad, crown_from=crown_bot / H, crown_top=crown_top / H, trunk_radius=P['trunk_r'], atlas='broadleaf', bark='poplar')
    return builds, info, far


# ------------------------------------------------------------------------------------------------ the spruce

SPRUCE = {
    # Schrenk's spruce (Picea schrenkiana, real photographs in the reference pack): a narrow dark spire, its boughs
    # in whorls from near the ground, the lower ones long and hanging with upturned tips, dense to its core.
    'spruce': dict(height=18.0, crown_from=0.1, crown_r=2.45, trunk_r=0.36, whorls=30, per_whorl=5, lean=0.015),
    'spruce-b': dict(height=18.0, crown_from=0.17, crown_r=2.15, trunk_r=0.33, whorls=27, per_whorl=5, lean=0.02),
    'spruce-c': dict(height=16.0, crown_from=0.07, crown_r=2.7, trunk_r=0.38, whorls=27, per_whorl=6, lean=0.02),
}
# the far view's window on a spruce, metres: its foot at the bottom middle (the tile is 341 x 1024)
SPRUCE_WIN = (6.4, 19.2)


def build_spruce(kind, seed):
    P = SPRUCE[kind]
    rng = np.random.default_rng(seed)
    H = P['height']
    tp, _ = grow((0, 0, 0), (rng.normal(0, P['lean']), 1.0, rng.normal(0, P['lean'])), H, 1, 1, 12, rng, up=0.5, wobble=0.012)
    tr = P['trunk_r'] * np.power(np.clip(1.0 - tp[:, 1] / H, 0, 1), 0.9) + 0.02
    trunk = Branch(tp, tr, 0)
    mean = BARK_MEAN['spruce']
    white = np.array([1.0, 1.0, 1.0])
    lo = H * P['crown_from']

    def bend(p):
        return float(np.clip(p[1] / H, 0, 1) ** 2)

    def sway0(br, t):
        return 0.0

    def flare(y, a):
        k = np.exp(-max(y, 0.0) / 0.4)
        return 1.0 + k * (0.45 + 0.22 * np.cos(a * 4.0 + 0.7))

    def reach(f):
        """A bough's length at f (0 the crown's foot .. 1 the tip): longest low down, a point at the top."""
        return P['crown_r'] * (0.1 + 0.9 * np.power(1.0 - f, 0.78)) * (0.86 + 0.14 * np.sin(np.pi * min(1.0, f * 6)))

    # ---- the boughs: (foot on the trunk, azimuth, length, f)
    boughs = []
    az = rng.uniform(0, 6.283)
    for w in range(P['whorls']):
        f = float(np.clip((w + rng.uniform(-0.2, 0.2)) / (P['whorls'] - 1), 0, 1))
        y = lo + (H * 0.985 - lo) * np.power(f, 0.92)
        n = P['per_whorl'] if f < 0.8 else max(3, P['per_whorl'] - 2)
        az += rng.uniform(0.3, 0.9)
        for k in range(n):
            a = az + k / n * 6.283 + rng.normal(0, 0.14)
            # (a real spruce is ragged: boughs of unequal reach, a whorl's boughs not all at one height)
            boughs.append((crown_axis(trunk, y + rng.uniform(-0.42, 0.42) * (1.0 - 0.7 * f)), a, reach(f) * rng.uniform(0.72, 1.14), f))

    def bough_path(foot, a, ln, f, segs):
        """A bough's spine: it leaves the trunk a little upward near the top and level lower down, hangs under its
        own weight, and turns up again at its tip."""
        out = np.array([np.cos(a), 0.0, np.sin(a)])
        rise = 0.5 - 0.8 * (1.0 - f) ** 0.7           # up at the top, down low on the tree
        droop = 0.6 * (1.0 - f) + 0.08
        pts = []
        for i in range(segs + 1):
            s = i / segs
            yy = ln * (rise * s - droop * s * s + 0.67 * droop * s * s * s)
            pts.append(foot + out * (ln * s * (1.0 - 0.12 * droop * s)) + np.array([0.0, yy, 0.0]))
        return np.array(pts), out

    def n_bough(out):
        def n_of(p):
            ax = crown_axis(trunk, p[1] - 0.4)
            return unit(unit(p - ax) * 0.6 + np.array([0.0, 0.62, 0.0]) + out * 0.25)
        return n_of

    def ao_at(p, f):
        ax = crown_axis(trunk, p[1])
        rel = np.hypot(p[0] - ax[0], p[2] - ax[2]) / max(reach(f), 0.3)
        return float(np.clip(0.3 + 0.7 * np.clip(rel, 0, 1) ** 1.2, 0.25, 1.0) * (0.72 + 0.28 * f))

    def drop_of(ln):
        return float(np.clip(0.4 + 0.4 * ln, 0.45, 1.35))

    def strip(mesh, foot, a, ln, f, segs, width, tile, tint, phase, roof=True):
        """A bough's top: a strip along its spine, its sides hanging lower than its middle."""
        pts, out = bough_path(foot, a, ln, f, segs)
        side = np.array([-np.sin(a), 0.0, np.cos(a)])
        u0, v0, u1, v1 = rect_uv('conifer', tile)
        nf = n_bough(out)
        cols = 3 if roof else 2
        Pv, Nv, UVv, Cv, Tv, I = [], [], [], [], [], []
        for i in range(segs + 1):
            s = i / segs
            for c in range(cols):
                e = c / (cols - 1) - 0.5
                p = pts[i] + side * (width * e) + np.array([0.0, -abs(e) * width * 0.34, 0.0])
                Pv.append(p)
                Nv.append(nf(p))
                UVv.append((u0 + (u1 - u0) * (e + 0.5), v0 + (v1 - v0) * s))
                Cv.append((tint[0], tint[1], tint[2], 1.0))
                Tv.append((bend(p), 0.55 * s * s, phase, ao_at(p, f)))
        for i in range(segs):
            for c in range(cols - 1):
                q = i * cols + c
                b = q + cols
                I += [q, q + 1, b, q + 1, b + 1, b]
        mesh.add(Pv, Nv, UVv, Cv, Tv, I)
        return pts, side, out

    def curtain(mesh, top0, top1, drop, tint, f, out, sway_k, phase):
        """Branchlets hanging from a line: a quad from top0 to top1, `drop` deep."""
        u0, v0, u1, v1 = rect_uv('conifer', 'hang0')
        nf = n_bough(out)
        dn = np.array([0.0, drop, 0.0])
        Pv = [top0, top1, top0 - dn, top1 - dn * 0.85]
        Tv = [(bend(top0), 0.15 * sway_k, phase, ao_at(top0, f)), (bend(top1), 0.5 * sway_k, phase, ao_at(top1, f)),
              (bend(top0), 0.45 * sway_k, phase, ao_at(top0, f) * 0.75), (bend(top1), 0.85 * sway_k, phase, ao_at(top1, f) * 0.75)]
        mesh.add(Pv, [nf(p) for p in Pv], [(u0, v1), (u1, v1), (u0, v0), (u1, v0)], [(tint[0] * 0.88, tint[1] * 0.88, tint[2] * 0.88, 1.0)] * 4, Tv, [0, 2, 1, 1, 2, 3])

    # the far view of this tree: what tiles.far_spruce draws
    win_w, win_h = SPRUCE_WIN
    far = dict(box=(-win_w / 2, -0.2, win_w / 2, win_h - 0.2), boughs=[], trunk=([(q[0], q[1]) for q in trunk.pts[:max(2, int(np.searchsorted(trunk.pts[:, 1], lo + 0.8)) + 1)]], float(trunk.rad[0]), float(trunk.rad[0]) * 0.8),
               core=(lo + 0.3, H * 0.93, reach(0.0) * 0.5), tip=(H * 0.8, H * 1.0, 1.7 * reach(float(np.clip((H * 0.8 - lo) / (H * 0.985 - lo), 0, 1)) ** (1 / 0.92))))
    # (the near tree's leader is slimmer: it has its own short boughs under it)
    tip_near = (H * 0.87, H * 1.0, max(0.45, P['crown_r'] * 0.2))

    def tip(mesh, count):
        """The leader, clothed: a spruce ends in a point of needles, not a pole with rungs."""
        t0, t1, tw = tip_near
        o = crown_axis(trunk, t0)
        up = np.array([0.0, 1.0, 0.0])
        for k in range(count):
            a = k * np.pi / count + 0.4
            side = np.array([np.cos(a), 0.0, np.sin(a)])
            card(mesh, o, up, side, tw, t1 - t0, 0.0, rect_uv('conifer', f'bough{k % 3}'), white * 0.95, (bend(o), 0.1, 0.3 * k, 0.95), 0.5,
                 lambda p: unit(unit(p - crown_axis(trunk, p[1] - 0.6) + np.array([1e-4, 0.0, 0.0])) * 0.7 + up * 0.6), rows=2, flip=k % 2 == 1)

    def far_cards(mesh, count, turn):
        """The tree's own side view on `count` upright cards crossed through the trunk. The picture is of the
        tree stood straight (tiles.far_spruce); the cards lean as the trunk does, so the crown's point is where
        the near tree's is."""
        x0, y0, x1, y1 = far['box']
        for k in range(count):
            a = k * np.pi / count + turn
            side = np.array([np.cos(a), 0.0, np.sin(a)])
            u0, v0, u1, v1 = rect_uv('conifer', 'far_' + kind)
            if k % 2 == 1:
                u0, u1 = u1, u0
            Pv, Nv, UVv, Cv, Tv, I = [], [], [], [], [], []
            rows = 2
            for r in range(rows + 1):
                t = r / rows
                for c in range(2):
                    e = c - 0.5
                    yy = y0 + (y1 - y0) * t
                    lean = crown_axis(trunk, float(np.clip(yy, 0.0, H)))
                    p = side * (win_w * e) + np.array([lean[0], yy, lean[2]])
                    Pv.append(p)
                    Nv.append(unit(side * (e * 1.5) + np.array([0.0, 0.6, 0.0])))
                    UVv.append((u0 + (u1 - u0) * c, v0 + (v1 - v0) * t))
                    Cv.append((1.0, 1.0, 1.0, 1.0))
                    Tv.append((bend(p), 0.15, 0.5 * k, 0.6 + 0.4 * t))
            for r in range(rows):
                q = r * 2
                I += [q, q + 1, q + 2, q + 1, q + 3, q + 2]
            mesh.add(Pv, Nv, UVv, Cv, Tv, I)

    n_b = max(3, int(np.searchsorted(trunk.pts[:, 1], H * 0.9)))
    bole = Branch(trunk.pts[:n_b], trunk.rad[:n_b], 0)
    # (the middle tree's needles thin with distance and its bole does not: it stops where the crown closes over it)
    n_m = max(3, int(np.searchsorted(trunk.pts[:, 1], H * 0.55)))
    builds = []
    for level in range(3):
        wood, leafm = Mesh(), Mesh()
        if level == 0:
            tube(wood, bole, 9, 1, white * 0.9, white, bend, sway0, 1.4, 3, flare, False, lambda p: float(np.clip(1.0 - 0.6 * np.clip((p[1] - lo) / 2.0, 0, 1), 0.4, 1.0)))
        elif level == 1:
            tube(leafm, Branch(trunk.pts[:n_m], trunk.rad[:n_m], 0), 5, 3, mean * 0.55, mean * 0.4, bend, sway0, 1.6, 1, flare, True, lambda p: 0.6)
        else:
            n = int(np.searchsorted(trunk.pts[:, 1], lo + 1.0)) + 1
            stub = Branch(trunk.pts[:max(n, 2)], trunk.rad[:max(n, 2)], 0)
            tube(leafm, stub, 4, 1, mean * 0.8, mean * 0.7, bend, sway0, 1.6, 1, None, True, lambda p: 0.6)

        if level < 2:
            # the core: the needles nearest the trunk, as a cone inside the boughs, so the tree is solid and its heart
            # is in shade. It wears the middle of the tree's own far view
            # (stood under, the near tree's heart is the bole and the dead twigs on it, not a tent: its core is slim
            # and begins above a rider's head)
            c_lo = lo + ((H - lo) * 0.38 if level == 0 else 0.3)
            c_k = 0.3 if level == 0 else 0.36
            c_t = [0.0, 0.1, 0.25, 0.45, 0.7, 1.0]
            c_r = [P['trunk_r'] * 1.15] + [max(0.05, reach(t * 0.93) * c_k * (1.0 - 0.1 * t)) for t in c_t[1:-1]] + [0.05]
            core = Branch(np.array([crown_axis(trunk, c_lo + (H * 0.93 - c_lo) * t) for t in c_t]), np.array(c_r), 0)
            fu0, fv0, fu1, fv1 = rect_uv('conifer', 'far_' + kind)
            y_lo, y_hi = far['box'][1], far['box'][3]

            def core_uv(s, t):
                # round it the tile's middle third, there and back; up it the tree's own height
                y = (lo + 0.3) + (H * 0.93 - lo - 0.3) * t
                u = 0.5 + (abs(((s * 4.0) % 2.0) - 1.0) - 0.5) * 0.3
                return (fu0 + (fu1 - fu0) * u, fv0 + (fv1 - fv0) * (y - y_lo) / (y_hi - y_lo))
            tube(leafm, core, 8 if level == 0 else 6, 1, white * 0.62, white * 0.75, bend, sway0, 1.0, 1, None, False, lambda p: 0.45, uv_of=core_uv)
            if level == 0:
                tip(leafm, 3)
            pick = boughs if level == 0 else [b for i, b in enumerate(boughs) if i % 3 == 0]
            if level == 1:
                # the middle tree's body is its far view on three cards (two are thin from the diagonal, and its
                # boughs then stand out of it like rungs); a third of its boughs stand out of that, and its
                # leader is the picture's
                far_cards(leafm, 3, 1.1)
            for (foot, a, ln, f) in pick:
                tile = f'bough{rng.integers(3)}'
                # the upper boughs carry more of the year's growth: a little lighter
                tint = np.clip(white * rng.uniform(0.8, 1.0) * (0.9 + 0.1 * f), 0, 1)
                phase = rng.uniform(0, 1)
                if level == 0:
                    width = max(0.5, ln * 0.95)
                    pts, side, out = strip(leafm, foot, a, ln, f, 3, width, tile, tint, phase)
                    if ln > 0.7:
                        drop = drop_of(ln) * rng.uniform(0.85, 1.15)
                        # branchlets hang from the spine, and across it two thirds of the way out
                        curtain(leafm, pts[1], pts[3], drop, tint, f, out, 1.0, phase)
                        curtain(leafm, pts[2] - side * width * 0.4, pts[2] + side * width * 0.4, drop * 0.9, tint, f, out, 1.0, phase)
                    far['boughs'].append((foot.copy(), a, ln, f, width, float(np.mean(tint))))
                else:
                    # fewer boughs, each two curtains of branchlets crossed: one along its outer part, one across
                    # it. (No bough's top here: from the side a flat one is a paddle and a hanging one a great
                    # leaf. The tops are in the picture.)
                    if ln > 0.9:
                        pts, out = bough_path(foot, a, ln, f, 2)
                        side = np.array([-np.sin(a), 0.0, np.cos(a)])
                        drop = drop_of(ln) * 1.15
                        wide = max(0.7, ln * 1.1)
                        curtain(leafm, pts[1] - out * ln * 0.2, pts[2], drop, tint, f, out, 1.0, phase)
                        mid = (pts[1] + pts[2]) / 2
                        curtain(leafm, mid - side * wide * 0.5, mid + side * wide * 0.5, drop * 0.9, tint, f, out, 1.0, phase)
        else:
            far_cards(leafm, 3, 0.4)
        builds.append({'wood': wood, 'leaf': leafm})
    far['path'] = bough_path
    far['axis'] = lambda y: float(crown_axis(trunk, y)[0])
    far['drop'] = drop_of
    info = dict(kind=kind, height=H, crown_radius=P['crown_r'], crown_from=P['crown_from'], crown_top=1.0, trunk_radius=P['trunk_r'], atlas='conifer', bark='spruce')
    return builds, info, far


KINDS = {**{k: ('broad', i * 7 + 11) for i, k in enumerate(BROAD)}, **{k: ('spruce', i * 5 + 3) for i, k in enumerate(SPRUCE)}}


def build(kind):
    how, seed = KINDS[kind]
    return build_broadleaf(kind, seed) if how == 'broad' else build_spruce(kind, seed)
