# The flora's tiles and where each lies in its atlas (numpy only; build.py runs it under Blender's Python).
#
# An atlas is 2048 x 1024. A tile's rect is (x, y, w, h) in pixels from the image's top left; the meshes' uv are cut
# from the same table (mesh.py), so a tile is moved here and nowhere else.
#
#   broadleaf  spray0..3     a twig's spray of leaves, for a card about 1.3 m across (the near tree)
#              bough0        a bough of several sprays, for a card about 2.8 m across (the middle tree)
#              far_<kind>    a whole crown from the side, drawn from that tree's own cards (the far tree)
#   conifer    bough0..2     a spruce bough seen from above, its stem at the bottom
#              hang0         branchlets hanging from a bough, their stems at the top
#              far_<kind>    a whole spruce from the side, drawn from that tree's own boughs (the far tree)
import numpy as np
from raster import SS, Canvas, hexlin, leaf, needles, stamp, twig

ATLAS_W, ATLAS_H = 2048, 1024

LAYOUT = {
    'broadleaf': {
        'spray0': (0, 0, 512, 512), 'spray1': (512, 0, 512, 512), 'spray2': (0, 512, 512, 512), 'spray3': (512, 512, 512, 512),
        'bough0': (1024, 0, 512, 512),
        'far_elm': (1536, 0, 512, 512), 'far_poplar': (1024, 512, 512, 512), 'far_poplar-b': (1536, 512, 512, 512),
    },
    'conifer': {
        'bough0': (0, 0, 512, 512), 'bough1': (512, 0, 512, 512), 'bough2': (0, 512, 512, 512), 'hang0': (512, 512, 512, 512),
        'far_spruce': (1024, 0, 341, 1024), 'far_spruce-b': (1365, 0, 341, 1024), 'far_spruce-c': (1706, 0, 342, 1024),
    },
}

# ---- colours (sRGB hex, as a leaf looks in flat light), by kind
PAL = {
    'poplar': {
        'top': ['#4f7a2c', '#5a8732', '#466e2a', '#638f38', '#547f2e'],
        'young': ['#86a843', '#7ba03c'],
        'under': '#8fa86c',
        'stalk': '#93a257',
        'twig': '#6b5a44',
    },
    'elm': {
        'top': ['#3f6a2a', '#4a7730', '#365f27', '#527e33'],
        'young': ['#6f9440'],
        'under': '#6f8f52',
        'stalk': '#7f8e4c',
        'twig': '#5a4a3a',
    },
}
NEEDLE = {'deep': '#1d3a2b', 'mid': '#27483a', 'tip': '#4d6e44', 'new': '#6f8f4e', 'twig': '#5a4334'}


def wander(start, ang, length, steps, wobble, rng, bend=0.0):
    """A polyline from `start` (tile pixels, y down) heading `ang` (anticlockwise from +x as seen), turning by a
    little chance and by `bend` over its length."""
    pts = [np.array(start, np.float32)]
    a = ang
    for i in range(steps):
        a += rng.normal(0, wobble) + bend / steps
        pts.append(pts[-1] + np.array([np.cos(a), -np.sin(a)], np.float32) * (length / steps))
    return np.array(pts), a


def along(pts, t):
    """The point and heading at t (0..1) of a polyline."""
    n = len(pts) - 1
    f = min(max(t, 0.0), 0.9999) * n
    i = int(f)
    p = pts[i] + (pts[i + 1] - pts[i]) * (f - i)
    d = pts[i + 1] - pts[i]
    return p, float(np.arctan2(-d[1], d[0]))


def leaves_on(cv, kind, pts, leaf_px, rng, pal, size, z_lift=0.0, every=0.2, shade=1.0):
    """Leaves down both sides of a twig and one at its tip, each on a stalk."""
    total = float(np.sum(np.hypot(*(pts[1:] - pts[:-1]).T)))
    n = max(3, int(total / (leaf_px * every)))
    tops = [hexlin(h) for h in pal['top']]
    young = [hexlin(h) for h in pal['young']]
    under = hexlin(pal['under'])
    stalk = hexlin(pal['stalk'])
    m = 6.0
    for i in range(n + 1):
        t = 0.06 + 0.94 * i / n
        p, heading = along(pts, t)
        side = 1 if i % 2 == 0 else -1
        tip = i == n
        a = heading + (0 if tip else side * rng.uniform(0.75, 1.35)) + rng.normal(0, 0.18)
        sl = leaf_px * rng.uniform(0.25, 0.75)
        q = p + np.array([np.cos(a), -np.sin(a)], np.float32) * sl
        la = a + rng.normal(0, 0.85)
        ln = leaf_px * rng.uniform(0.8, 1.15) * (0.75 + 0.25 * min(1.0, t * 2.2))
        wd = ln * (0.74 if kind == 'poplar' else 0.55) * rng.uniform(0.9, 1.1)
        end = q + np.array([np.cos(la), -np.sin(la)], np.float32) * ln
        # nothing is cut by the tile's edge
        if not (m < q[0] < size - m and m < q[1] < size - m and m < end[0] < size - m and m < end[1] < size - m):
            continue
        z0 = rng.uniform(0, 16) + z_lift
        twig(cv, [p, q], leaf_px * 0.03, leaf_px * 0.022, z0 - 1.0, stalk)
        col = young[rng.integers(len(young))] if (t > 0.8 and rng.random() < 0.5) else tops[rng.integers(len(tops))]
        col = col * rng.uniform(0.86, 1.14) * shade
        # most lie open to the eye; one in eight shows its pale underside
        roll = rng.normal(0, 0.45) + (np.pi if rng.random() < 0.12 else 0.0)
        leaf(cv, kind, q[0], q[1], la, ln, wd, roll, rng.normal(0, 0.3), z0, col, under * rng.uniform(0.9, 1.1) * shade, rng)


def grow(cv, kind, start, ang, length, depth, leaf_px, rng, pal, size, r0, z_lift=0.0, shade=1.0):
    """A branching twig: at depth 0 it carries leaves, above that it carries smaller twigs and ends in one."""
    pts, _ = wander(start, ang, length, 8, 0.07, rng, bend=rng.normal(0, 0.25))
    twig(cv, pts, r0, r0 * 0.4, -8.0 + z_lift, hexlin(pal['twig']) * shade)
    if depth == 0:
        leaves_on(cv, kind, pts, leaf_px, rng, pal, size, z_lift, shade=shade)
        return
    kids = 9 + depth * 2
    for i in range(kids):
        t = 0.1 + 0.82 * i / (kids - 1)
        p, heading = along(pts, t)
        side = 1 if i % 2 == 0 else -1
        a = heading + side * rng.uniform(0.55, 1.05) + rng.normal(0, 0.1)
        # the longest side twigs are below the middle: the spray is an egg, broad end down
        ln = length * (0.66 - 0.4 * t) * rng.uniform(0.85, 1.15)
        grow(cv, kind, p, a, ln, depth - 1, leaf_px, rng, pal, size, r0 * 0.55, z_lift + rng.uniform(0, 6), shade)
    p, heading = along(pts, 0.92)
    grow(cv, kind, p, heading + rng.normal(0, 0.15), length * 0.3, depth - 1, leaf_px, rng, pal, size, r0 * 0.5, z_lift + 4, shade)


def spray(kind, size, seed, leaf_px, depth=1, fit=1.0):
    """A spray of leaves on a twig that comes in at the bottom middle and fills the tile as an egg."""
    rng = np.random.default_rng(seed)
    pal = PAL.get(kind, PAL['poplar'])
    cv = Canvas(size, size)
    # the spray's own far side first: the same again, turned a little, in the near leaves' shade
    grow(cv, kind, (size * 0.5, size * 0.985), np.pi / 2 + rng.normal(0, 0.12), size * 0.7 * fit, depth, leaf_px * 1.05, rng, pal, size, size * 0.007, -34.0, 0.5)
    grow(cv, kind, (size * 0.5, size * 0.985), np.pi / 2 + rng.normal(0, 0.05), size * 0.72 * fit, depth, leaf_px, rng, pal, size, size * 0.008)
    # leaves low on the stem too, so the card has no bare stalk
    for side in (-1, 1):
        grow(cv, kind, (size * 0.5, size * 0.9), np.pi / 2 + side * rng.uniform(0.9, 1.2), size * 0.3, max(0, depth - 1), leaf_px, rng, pal, size, size * 0.006, 3)
    return cv.finish(ao_radius=leaf_px * 0.3, ao_k=0.035)


# ---------------------------------------------------------------- the spruce

def bough(size, seed):
    """A spruce bough from above: a stem from the bottom middle, branchlets to each side, all in needles."""
    rng = np.random.default_rng(seed)
    cv = Canvas(size, size)
    deep, mid, tip, new = (hexlin(NEEDLE[k]) for k in ('deep', 'mid', 'tip', 'new'))
    stem, _ = wander((size * 0.5, size * 0.985), np.pi / 2 + rng.normal(0, 0.03), size * 0.93, 10, 0.03, rng)
    twig(cv, stem, size * 0.009, size * 0.003, -4.0, hexlin(NEEDLE['twig']))
    sp = size * 0.0085
    rows = 23
    for i in range(rows):
        t = 0.05 + 0.9 * i / (rows - 1)
        p, heading = along(stem, t)
        # the bough is widest a third of the way out and drawn to a point
        reach = size * 0.4 * np.power(np.sin(np.pi * (0.1 + 0.9 * t) ** 0.8), 0.9) * rng.uniform(0.85, 1.1)
        for side in (-1, 1):
            a = heading + side * rng.uniform(0.8, 1.02)
            q = p + np.array([np.cos(a), -np.sin(a)], np.float32) * reach
            m = 6.0
            q = np.clip(q, m, size - m)
            z = rng.uniform(0, 6)
            c0 = (deep if rng.random() < 0.5 else mid) * rng.uniform(0.85, 1.15)
            needles(cv, p, q, size * 0.026, sp, z, c0, tip * rng.uniform(0.85, 1.1), rng)
            # under it and between it and the next, last year's branchlet in the shade: the bough is not bald at its stem
            p2, h2 = along(stem, min(0.97, t + 0.45 / (rows - 1)))
            a3 = h2 + side * rng.uniform(0.55, 0.85)
            q2 = np.clip(p2 + np.array([np.cos(a3), -np.sin(a3)], np.float32) * reach * rng.uniform(0.5, 0.75), m, size - m)
            needles(cv, p2, q2, size * 0.03, sp, -8.0, deep * 0.6, mid * 0.7, rng)
            # the longer branchlets fork
            ln = float(np.hypot(*(q - p)))
            if ln > size * 0.16:
                for k in range(int(ln / (size * 0.075))):
                    tk = 0.3 + 0.55 * k / max(1, int(ln / (size * 0.075)) - 1 + 1e-6)
                    b0 = p + (q - p) * tk
                    for s2 in (-1, 1):
                        a2 = a + s2 * rng.uniform(0.55, 0.8)
                        l2 = ln * (0.42 - 0.22 * tk) * rng.uniform(0.8, 1.15)
                        b1 = np.clip(b0 + np.array([np.cos(a2), -np.sin(a2)], np.float32) * l2, m, size - m)
                        needles(cv, b0, b1, size * 0.022, sp, z + rng.uniform(1, 5), c0, (new if rng.random() < 0.25 else tip) * rng.uniform(0.85, 1.1), rng)
    # the stem's own needles, and its tip
    for i in range(len(stem) - 1):
        needles(cv, stem[i], stem[i + 1], size * 0.022, sp, 3.0, mid, tip, rng)
    return cv.finish(ao_radius=size * 0.02, ao_k=0.09)


def hang(size, seed):
    """Branchlets hanging from a bough like a curtain: their stems at the top of the tile."""
    rng = np.random.default_rng(seed)
    cv = Canvas(size, size)
    deep, mid, tip = (hexlin(NEEDLE[k]) for k in ('deep', 'mid', 'tip'))
    sp = size * 0.0085
    n = 26
    for i in range(n):
        # every other one is behind and in the others' shade
        back = i % 2 == 1
        x = size * (0.05 + 0.9 * (i + rng.uniform(-0.4, 0.4)) / (n - 1))
        ln = size * rng.uniform(0.5, 0.95) * (0.72 + 0.28 * np.sin(np.pi * i / (n - 1)))
        pts, _ = wander((x, size * 0.02), -np.pi / 2 + rng.normal(0, 0.07), ln, 6, 0.05, rng)
        pts = np.clip(pts, 6, size - 6)
        z = rng.uniform(0, 8) - (14.0 if back else 0.0)
        c0 = (deep if rng.random() < 0.5 else mid) * rng.uniform(0.85, 1.15) * (0.6 if back else 1.0)
        t0 = tip * rng.uniform(0.85, 1.1) * (0.65 if back else 1.0)
        twig(cv, pts, size * 0.004, size * 0.002, z - 2, hexlin(NEEDLE['twig']))
        for k in range(len(pts) - 1):
            needles(cv, pts[k], pts[k + 1], size * 0.026, sp, z, c0, t0, rng)
            if k > 0:
                for s2 in (-1, 1):
                    if rng.random() < 0.75:
                        b1 = np.clip(pts[k] + np.array([s2 * size * rng.uniform(0.03, 0.08), size * rng.uniform(0.06, 0.14)], np.float32), 6, size - 6)
                        needles(cv, pts[k], b1, size * 0.022, sp, z + 2, c0, t0, rng)
    return cv.finish(ao_radius=size * 0.02, ao_k=0.07)


def halve(base, nm):
    """A tile at half its size (for stamping it small)."""
    def h(a):
        return a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, a.shape[2]).mean(axis=(1, 3))
    return h(base), h(nm)


def reduce(tile, times):
    """A tile halved `times` times."""
    b, n = tile
    for _ in range(times):
        b, n = halve(b, n)
    return b, n


# ---------------------------------------------------------------- the far trees, each drawn from its own near tree

def far_crown(w, h, far, sprays, seed):
    """A broadleaf's crown from the side, for the far tree's cards: the near tree's own limbs and cards (mesh.py
    gives them as `far`), each card laid as the spray it carries, nearer ones over farther."""
    rng = np.random.default_rng(seed)
    cv = Canvas(w, h)
    x0, y0, x1, y1 = far['box']
    s = w / (x1 - x0)
    bark = hexlin('#605a4b') * 0.75
    for (pts, r0, r1, depth) in far['wood']:
        px = np.array([((q[0] - x0) * s, (y1 - q[1]) * s) for q in pts], np.float32)
        twig(cv, px, max(r0 * s, 0.9), max(r1 * s, 0.6), depth * s * SS, bark)
    for (c, ax, size, tint, ti, depth) in far['cards']:
        ln = float(np.hypot(ax[0], ax[1]))
        ang = float(np.arctan2(ax[0], ax[1])) if ln > 0.05 else 0.0
        b, n = sprays[ti]
        # (a card that rises toward the eye is seen short)
        stamp(cv, b, n, (c[0] - x0) * s, (y1 - c[1]) * s, size * s, ang, depth * s * SS, tint=tint, flip=rng.random() < 0.5, tall=max(0.6, ln))
    return cv.finish(ao_radius=12.0, ao_k=0.0035)


def far_spruce(w, h, far, boughs, hangs, seed):
    """A spruce from the side, for the far tree's cards: its own boughs whorl by whorl (mesh.py gives them as
    `far`). A bough that stands out sideways is seen from its edge, one that comes toward the eye is seen short
    and hanging; under each hang its branchlets."""
    rng = np.random.default_rng(seed)
    cv = Canvas(w, h)
    x0, y0, x1, y1 = far['box']
    s = h / (y1 - y0)

    # The picture is of the tree stood straight: its trunk's lean is taken out, height by height. The cards that
    # wear it cross on a plumb line, and a leaning crown's point would show once for each card.
    ax = far['axis']

    def at(x, y):
        return ((x - ax(y) - x0) * s, (y1 - y) * s)
    tpts, r0, r1 = far['trunk']
    twig(cv, np.array([at(*q) for q in tpts], np.float32), max(r0 * s, 1.0), max(r1 * s, 0.6), 0.0, hexlin('#54402f'))
    # the core: the needles nearest the trunk, dark
    c_lo, c_hi, c_r = far['core']
    twig(cv, np.array([at(ax(y), y) for y in (c_lo, (c_lo + c_hi) / 2, c_hi)], np.float32), c_r * s, 1.0, -c_r * s * SS, hexlin(NEEDLE['deep']) * 0.6)
    hb, hn = hangs
    # the leader, clothed (mesh.py's tip)
    t0, t1, tw = far['tip']
    b, n = boughs[0]
    twig(cv, np.array([at(ax(y), y) for y in (t0 - 1.5, (t0 + t1) / 2, t1 * 0.995)], np.float32), max(0.05 * s, 1.5), 0.8, 2.0, hexlin(NEEDLE['deep']) * 0.8)
    # the crown's point: one bough stood on end, as wide where it is widest as the crown is there, so the spire
    # runs out in a point of needles (the short boughs up there, drawn one by one, are beads on a stick)
    ll = (t1 - t0) / 0.55
    stamp(cv, b, n, *at(ax(t1 - ll / 2), t1 - ll / 2), ll * s, 0.0, 4.0, tint=0.84, wide=tw / ll)
    for (foot, a, ln, f, width, tint) in far['boughs']:
        pts, _ = far['path'](foot, a, ln, f, 4)
        tip, mid = pts[-1], pts[2]
        vx, vy = float(tip[0] - foot[0]), float(tip[1] - foot[1])
        seen = float(np.hypot(vx, vy))
        facing = abs(float(np.sin(a)))
        depth = float(mid[2]) * s * SS
        if seen < 0.25 * ln:
            vx, vy = 0.0, -1.0
        ang = float(np.arctan2(vx, vy))
        # boughs on the far side are in the tree's own shade
        shade = tint * (1.0 if mid[2] >= 0 else 0.68) * (0.78 + 0.22 * f) * rng.uniform(0.9, 1.08)
        cx, cy = (foot[0] + tip[0]) / 2, (foot[1] + tip[1]) / 2
        b, n = boughs[rng.integers(len(boughs))]
        if f > 0.84:
            continue
        stamp(cv, b, n, *at(cx, cy), ln * s, ang, depth, tint=shade * 1.12, flip=rng.random() < 0.5, wide=(width / ln) * max(0.42, facing), tall=max(0.45, seen / ln))
        if ln > 0.7:
            drop = far['drop'](ln)
            span = max(abs(vx) * 0.9, width * facing * 0.8, 0.3)
            size = max(span, drop)
            # (what hangs under a bough is in its shade: the far tree is lit tops over dark hollows, as the near one is)
            stamp(cv, hb, hn, *at(cx, cy - drop * 0.5), size * s, 0.0, depth - 3.0, tint=shade * 0.58, flip=rng.random() < 0.5, wide=span / size, tall=drop / size)
    return cv.finish(ao_radius=7.0, ao_k=0.004)


# ---------------------------------------------------------------- bark (tiles both ways)

def tnoise(w, h, fx, fy, seed):
    """Tileable noise, 0..1: white noise kept only near (fx, fy) cycles across the tile."""
    rng = np.random.default_rng(seed)
    spec = np.fft.fft2(rng.normal(size=(h, w)))
    ky = np.fft.fftfreq(h)[:, None] * h
    kx = np.fft.fftfreq(w)[None, :] * w
    keep = np.exp(-((kx / fx) ** 2 + (ky / fy) ** 2))
    n = np.real(np.fft.ifft2(spec * keep))
    n = (n - n.min()) / (n.max() - n.min() + 1e-9)
    return n.astype(np.float32)


def plates(w, h, n, stretch, seed):
    """Tileable plates: n cells, `stretch` times taller than wide. Gives (edge, lift): edge is 0 in the crack
    between two plates and grows to 1 inside one; lift is each plate's own height, 0..1."""
    rng = np.random.default_rng(seed)
    px = rng.uniform(0, 1, n).astype(np.float32)
    py = rng.uniform(0, 1, n).astype(np.float32)
    lift = rng.uniform(0, 1, n).astype(np.float32)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    # (the place is pushed about a little first, so a plate's edges wander)
    u = xx / w + (tnoise(w, h, 9, 9, seed + 31) - 0.5) * 0.07 + (tnoise(w, h, 30, 30, seed + 33) - 0.5) * 0.015
    v = yy / h + (tnoise(w, h, 9, 9, seed + 32) - 0.5) * 0.07 * (w / h)
    f1 = np.full((h, w), 9.0, np.float32)
    f2 = np.full((h, w), 9.0, np.float32)
    who = np.zeros((h, w), np.int32)
    aspect = (h / w) / stretch
    for i in range(n):
        dx = np.abs(u - px[i])
        dx = np.minimum(dx, 1 - dx)
        dy = np.abs(v - py[i])
        dy = np.minimum(dy, 1 - dy) * aspect
        d = np.sqrt(dx * dx + dy * dy)
        closer = d < f1
        f2 = np.where(closer, f1, np.minimum(f2, d))
        who = np.where(closer, i, who)
        f1 = np.where(closer, d, f1)
    return (f2 - f1) * np.sqrt(n), lift[who]


def bark(kind, w, h, seed):
    """A bark tile: (base rgba, nrm rgba). Poplar: long ridges between deep furrows. Spruce: small scales."""
    from raster import lin_to_srgb
    if kind == 'poplar':
        edge, lift = plates(w, h, 46, 6.5, seed)
        warp = tnoise(w, h, 3, 5, seed + 4)
        crack = np.clip(edge * (3.4 + 2.2 * warp), 0, 1)
        grain = tnoise(w, h, 60, 9, seed + 2) * 0.65 + tnoise(w, h, 170, 26, seed + 12) * 0.35
        height = np.power(crack, 0.55) * (0.5 + 0.25 * lift + 0.42 * grain)
        lo, hi = hexlin('#4b443a'), hexlin('#8a8172')
        moss = hexlin('#6f7a50')
        k = 7.0
    else:
        edge, lift = plates(w, h, 300, 1.5, seed)
        crack = np.clip(edge * 5.5, 0, 1)
        grain = tnoise(w, h, 50, 30, seed + 2) * 0.65 + tnoise(w, h, 150, 90, seed + 12) * 0.35
        # a scale's lower lip stands out from the trunk
        height = np.power(crack, 0.5) * (0.5 + 0.4 * lift + 0.2 * grain)
        lo, hi = hexlin('#3a2d27'), hexlin('#7c6252')
        moss = hexlin('#5d6a48')
        k = 6.0
    height = (height - height.min()) / (height.max() - height.min() + 1e-9)
    tone = tnoise(w, h, 3, 3, seed + 7)
    rgb = lo[None, None, :] + (hi - lo)[None, None, :] * np.power(height, 1.2)[..., None]
    rgb = rgb * (0.8 + 0.4 * tone[..., None]) * (0.85 + 0.3 * lift[..., None])
    patch = np.clip((tnoise(w, h, 4, 3, seed + 9) - 0.6) * 6.0, 0, 1) * height
    rgb = rgb * (1 - 0.5 * patch[..., None]) + moss[None, None, :] * 0.5 * patch[..., None]
    gx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * k * (w / 256.0)
    gy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * k * (w / 256.0)
    n = np.stack([-gx, gy, np.ones_like(gx)], axis=2)
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    ao = np.clip(0.48 + 0.52 * np.power(height, 0.6), 0, 1)
    base = np.concatenate([lin_to_srgb(rgb * np.sqrt(ao)[..., None]), np.ones((h, w, 1), np.float32)], axis=2)
    nm = np.concatenate([n[..., :2] * 0.5 + 0.5, np.sqrt(ao)[..., None], np.zeros((h, w, 1), np.float32)], axis=2)
    return np.clip(base, 0, 1).astype(np.float32), np.clip(nm, 0, 1).astype(np.float32)


# ---------------------------------------------------------------- the atlases

def blank():
    base = np.zeros((ATLAS_H, ATLAS_W, 4), np.float32)
    nm = np.zeros((ATLAS_H, ATLAS_W, 4), np.float32)
    nm[..., 0] = 0.5
    nm[..., 1] = 0.5
    nm[..., 2] = 1.0
    return base, nm


def place(atlas, rect, tile):
    x, y, w, h = rect
    atlas[0][y:y + h, x:x + w] = tile[0]
    atlas[1][y:y + h, x:x + w] = tile[1]


def broadleaf(fars, log=print):
    """The broadleaf atlas. fars: each broadleaf's far view by kind (mesh.py)."""
    L = LAYOUT['broadleaf']
    at = blank()
    sprays = []
    for i in range(4):
        log(f'  spray{i}')
        t = spray('poplar', 512, 100 + i, 36.0, depth=1)
        sprays.append(t)
        place(at, L[f'spray{i}'], t)
    log('  bough0')
    place(at, L['bough0'], spray('poplar', 512, 200, 18.0, depth=2, fit=0.84))
    small = [reduce(t, 2) for t in sprays]
    for i, (kind, far) in enumerate(fars.items()):
        log(f'  far_{kind}')
        x, y, w, h = L['far_' + kind]
        place(at, (x, y, w, h), far_crown(w, h, far, small, 300 + i))
    return at


def conifer(fars, log=print):
    """The conifer atlas. fars: each spruce's far view by kind (mesh.py)."""
    L = LAYOUT['conifer']
    at = blank()
    bs = []
    for i in range(3):
        log(f'  bough{i}')
        b = bough(512, 400 + i)
        bs.append(b)
        place(at, L[f'bough{i}'], b)
    log('  hang0')
    hg = hang(512, 450)
    place(at, L['hang0'], hg)
    small = [reduce(b, 2) for b in bs]
    for i, (kind, far) in enumerate(fars.items()):
        log(f'  far_{kind}')
        x, y, w, h = L['far_' + kind]
        place(at, (x, y, w, h), far_spruce(w, h, far, small, reduce(hg, 2), 500 + i))
    return at
