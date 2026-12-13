# The flora's maps, drawn leaf by leaf (numpy only; run under Blender's Python by build.py).
#
# A Canvas holds one tile at twice its final size: colour, coverage, a normal, a height and how thin the thing is.
# Leaves, needles and twigs are drawn into it by height, each with its own tilt, so every leaf has its own normal
# and the ones beneath are in the shade of the ones above. `finish` halves it, bleeds the colour outward under the
# cut-out so no dark fringe shows in the mips, and gives two images:
#   base  rgb the colour (sRGB) with half the occlusion painted in, a the coverage
#   nrm   r, g the normal's x and y (+y up the image), b the other half of the occlusion, a how thin (1 leaf, 0 wood)
import numpy as np

SS = 2  # supersampling


def srgb_to_lin(c):
    c = np.asarray(c, dtype=np.float32)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lin_to_srgb(c):
    c = np.clip(c, 0.0, 1.0)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055)


def hexlin(h):
    """'#5a8034' as a linear colour."""
    h = h.lstrip('#')
    return srgb_to_lin(np.array([int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)], np.float32))


def box_blur(a, r):
    """A box blur of radius r pixels (clamped at the edges), by running sums."""
    if r < 1:
        return a
    out = a
    for axis in (0, 1):
        n = out.shape[axis]
        pad = [(0, 0)] * out.ndim
        pad[axis] = (r + 1, r)
        c = np.cumsum(np.pad(out, pad, mode='edge'), axis=axis, dtype=np.float64)
        hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
        lo = np.take(c, np.arange(0, n), axis=axis)
        out = ((hi - lo) / (2 * r + 1)).astype(np.float32)
    return out


def blur(a, r):
    """Close to a gaussian: three box blurs."""
    for _ in range(3):
        a = box_blur(a, max(1, int(r)))
    return a


class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w * SS, h * SS
        self.rgb = np.zeros((self.h, self.w, 3), np.float32)       # linear colour
        self.cov = np.zeros((self.h, self.w), np.float32)
        self.nrm = np.zeros((self.h, self.w, 3), np.float32)
        self.nrm[..., 2] = 1.0
        self.z = np.full((self.h, self.w), -1e9, np.float32)
        self.thin = np.zeros((self.h, self.w), np.float32)

    def box(self, cx, cy, r):
        x0 = max(0, int(np.floor(cx - r)))
        x1 = min(self.w, int(np.ceil(cx + r)) + 1)
        y0 = max(0, int(np.floor(cy - r)))
        y1 = min(self.h, int(np.ceil(cy + r)) + 1)
        if x1 <= x0 or y1 <= y0:
            return None
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        return (slice(y0, y1), slice(x0, x1)), xx + 0.5, yy + 0.5

    def put(self, sl, inside, z, rgb, nrm, thin):
        """Write what is inside and above what is there."""
        m = inside & (z > self.z[sl])
        if not m.any():
            return
        self.z[sl][m] = z[m]
        self.rgb[sl][m] = rgb[m]
        self.nrm[sl][m] = nrm[m]
        self.cov[sl][m] = 1.0
        self.thin[sl][m] = thin

    def finish(self, ao_radius=10.0, ao_k=0.05, bleed=12):
        """Halve it, shade what lies beneath, bleed the colour: (base rgba, nrm rgba), float 0..1, sRGB colour."""
        cov = self.cov
        has = cov > 0
        lowest = float(self.z[has].min()) if has.any() else 0.0
        zf = np.where(has, self.z, lowest)
        # how far a place lies under the things round it: its shade
        above = blur(zf, ao_radius * SS) - zf
        wide = blur(zf, ao_radius * SS * 3) - zf
        ao = np.clip(1.0 - np.maximum(above, 0) * ao_k - np.maximum(wide, 0) * ao_k * 0.5, 0.3, 1.0)
        h2, w2 = self.h // SS, self.w // SS

        def down(a):
            return a.reshape(h2, SS, w2, SS, *a.shape[2:]).mean(axis=(1, 3))

        c = down(cov)
        safe = np.maximum(c, 1e-4)
        rgb = down(self.rgb * cov[..., None]) / safe[..., None]
        n = down(self.nrm * cov[..., None])
        n = np.where(c[..., None] > 1e-4, n / safe[..., None], np.array([0, 0, 1], np.float32))
        n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-5)
        a = np.where(c > 1e-4, down(ao * cov) / safe, 1.0)
        t = down(self.thin * cov) / safe
        half = np.sqrt(a)
        rgb = rgb * half[..., None]
        # bleed the colour and the rest outward under the cut-out
        filled = c > 0.02
        layers = [rgb, n, half[..., None].copy(), t[..., None].copy()]
        for _ in range(bleed):
            if filled.all():
                break
            acc = [np.zeros_like(l) for l in layers]
            cnt = np.zeros(filled.shape, np.float32)
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
                f = np.roll(filled, (dy, dx), axis=(0, 1))
                cnt += f
                for i, l in enumerate(layers):
                    acc[i] += np.roll(l, (dy, dx), axis=(0, 1)) * f[..., None]
            grow = (~filled) & (cnt > 0)
            for i, l in enumerate(layers):
                l[grow] = acc[i][grow] / cnt[grow][..., None]
            filled = filled | grow
        rgb, n, half3, t3 = layers
        # what the bleed never reached takes the tile's mean colour, so a far mip is leaf-coloured, not black
        if filled.any() and not filled.all():
            rgb[~filled] = rgb[filled].mean(axis=0)
            half3[~filled] = 1.0
            t3[~filled] = 1.0
            n[~filled] = np.array([0, 0, 1], np.float32)
        base = np.concatenate([lin_to_srgb(rgb), c[..., None]], axis=2).astype(np.float32)
        nm = np.concatenate([n[..., :2] * 0.5 + 0.5, half3, t3], axis=2).astype(np.float32)
        return np.clip(base, 0, 1), np.clip(nm, 0, 1)


# ---- leaf shapes: half-width at u (0 the stalk end .. 1 the tip), 1 at the widest
def profile(kind, u):
    u = np.clip(u, 0.0, 1.0)
    if kind == 'poplar':    # broad near the stalk, drawn out to a point
        return np.power(u, 0.42) * np.power(1 - u, 0.85) / 0.5372
    if kind == 'willow':    # a narrow blade
        return np.power(u, 0.6) * np.power(1 - u, 0.7) / 0.4745
    if kind == 'birch':     # an egg with a point
        return np.power(u, 0.5) * np.power(1 - u, 0.75) / 0.5066
    return np.power(u, 0.5) * np.power(1 - u, 0.5) / 0.5   # an oval (elm)


def leaf(cv, kind, bx, by, ang, length, width, roll, pitch, z0, col, under, rng):
    """One leaf. (bx, by): where its stalk meets the blade, tile pixels, y down. ang: the way the midrib points,
    anticlockwise from +x as seen. roll: its turn about the midrib. pitch: its tip's lift toward the eye.
    col: its colour seen from above (linear); under: from beneath."""
    L = length * SS * max(np.cos(pitch), 0.25)
    W = width * SS * max(abs(np.cos(roll)), 0.18)
    b = cv.box(bx * SS + np.cos(ang) * L * 0.5, by * SS - np.sin(ang) * L * 0.5, max(L, W) * 0.62 + 2)
    if b is None:
        return
    sl, xx, yy = b
    dx = xx - bx * SS
    dy = -(yy - by * SS)
    c, s = np.cos(ang), np.sin(ang)
    u = (dx * c + dy * s) / L
    v = (-dx * s + dy * c) / (W * 0.5)
    w = profile(kind, u)
    # a fine saw edge
    w = w * (1.0 + 0.05 * np.sin(u * 55.0 + rng.uniform(0, 6.28)))
    inside = (u > 0.0) & (u < 1.0) & (np.abs(v) < w)
    if not inside.any():
        return
    # its height over the card: the tip lifted by the pitch, one side by the roll, and a little cup
    z = z0 + u * length * SS * np.sin(pitch) + v * width * SS * 0.5 * np.sin(roll) + 0.6 * SS * (1 - v * v)
    base = np.asarray(under if np.cos(roll) < 0 else col, np.float32)
    # the midrib and the side veins a touch paler, the blade darker toward the stalk
    side = np.abs(np.sin((u * 7.0 - np.abs(v) * 2.2) * np.pi))
    vein = np.maximum(np.exp(-(v * v) * 260.0), 0.5 * np.exp(-(side * side) * 40.0) * (np.abs(v) < w * 0.92))
    shade = (0.82 + 0.3 * u) * (1.0 - 0.1 * np.abs(v))
    rgb = base[None, None, :] * shade[..., None] * (1.0 + 0.45 * vein[..., None])
    # the blade's normal: cupped across, then rolled and pitched, then turned to the way it points
    nx_l = -np.sin(pitch) + 0.15 * (u - 0.5)
    ny_l = np.sin(roll) * np.sign(np.cos(roll) + 1e-6) - v * 0.28
    nz_l = np.full_like(u, max(0.35, abs(np.cos(roll)) * np.cos(pitch)))
    n = np.stack([nx_l * c - ny_l * s, nx_l * s + ny_l * c, nz_l], axis=2)
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    cv.put(sl, inside, z.astype(np.float32), rgb.astype(np.float32), n.astype(np.float32), 1.0)


def twig(cv, pts, r0, r1, z0, col):
    """A twig along a polyline (tile pixels, y down), its radius from r0 to r1."""
    pts = np.asarray(pts, np.float32) * SS
    n = len(pts) - 1
    c0 = np.asarray(col, np.float32)
    for i in range(n):
        a, bb = pts[i], pts[i + 1]
        ra = (r0 + (r1 - r0) * i / n) * SS
        rb = (r0 + (r1 - r0) * (i + 1) / n) * SS
        ln = float(np.hypot(*(bb - a)))
        if ln < 1e-3:
            continue
        mid = (a + bb) / 2
        b = cv.box(mid[0], mid[1], ln / 2 + max(ra, rb) + 1)
        if b is None:
            continue
        sl, xx, yy = b
        t = np.clip(((xx - a[0]) * (bb[0] - a[0]) + (yy - a[1]) * (bb[1] - a[1])) / (ln * ln), 0, 1)
        ex = xx - (a[0] + (bb[0] - a[0]) * t)
        ey = yy - (a[1] + (bb[1] - a[1]) * t)
        dist = np.hypot(ex, ey)
        r = np.maximum(ra + (rb - ra) * t, 1e-3)
        inside = dist < r
        if not inside.any():
            continue
        k = np.clip(dist / r, 0, 1)
        nz = np.sqrt(np.maximum(1 - k * k, 0.05))
        nn = np.stack([ex / r, -ey / r, nz], axis=2)
        nn /= np.linalg.norm(nn, axis=2, keepdims=True)
        rgb = c0[None, None, :] * (0.8 + 0.3 * nz[..., None])
        cv.put(sl, inside, (z0 + nz * r).astype(np.float32), rgb.astype(np.float32), nn.astype(np.float32), 0.0)


def needles(cv, p0, p1, hw, spacing, z0, col, tipcol, rng, slant=0.9):
    """A branchlet of needles from p0 to p1 (tile pixels, y down): a comb on each side, half-width hw."""
    p0 = np.asarray(p0, np.float32) * SS
    p1 = np.asarray(p1, np.float32) * SS
    hw = hw * SS
    sp = spacing * SS
    ln = float(np.hypot(*(p1 - p0)))
    if ln < 1.0:
        return
    mid = (p0 + p1) / 2
    b = cv.box(mid[0], mid[1], ln / 2 + hw + 2)
    if b is None:
        return
    sl, xx, yy = b
    ax, ay = (p1 - p0) / ln
    dx, dy = xx - p0[0], yy - p0[1]
    t = dx * ax + dy * ay
    d = -dx * ay + dy * ax
    ad = np.abs(d)
    # the comb narrows to the tip and a little to the base
    tt = np.clip(t / ln, 0, 1)
    half = hw * np.minimum(1.0, 0.55 + 1.6 * tt) * np.power(np.clip(1.02 - tt, 0, 1), 0.45)
    side = (d > 0).astype(np.float32)
    q = (t - ad / slant) / sp + side * 0.37 + rng.uniform(0, 1)
    k = np.floor(q)
    f = q - k
    # each needle its own length and shade
    h1 = np.abs(np.modf(np.sin(k * 12.9898 + side * 78.233) * 43758.5453)[0])
    reach = half * (0.72 + 0.28 * h1)
    inside = (t > -ad / slant) & (t < ln + hw * 0.6) & (ad < reach) & ((f < 0.52) | (ad < sp * 0.6))
    if not inside.any():
        return
    out = np.clip(ad / np.maximum(half, 1e-3), 0, 1)
    c0 = np.asarray(col, np.float32)
    c1 = np.asarray(tipcol, np.float32)
    rgb = (c0[None, None, :] * (1 - out[..., None]) + c1[None, None, :] * out[..., None]) * (0.78 + 0.44 * h1[..., None])
    sgn = np.sign(d)
    # a needle leans out and forward; across itself it is round
    nxl = 0.25 + 0.1 * (h1 - 0.5)
    nyl = sgn * 0.42 * out + (f - 0.21) * 1.2 * sgn
    nz = np.full_like(t, 0.82)
    n = np.stack([nxl * ax - nyl * ay, -(nxl * ay + nyl * ax), nz], axis=2)
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    z = z0 + (1 - out) * 1.5 * SS + h1 * 1.0 * SS
    cv.put(sl, inside, z.astype(np.float32), rgb.astype(np.float32), n.astype(np.float32), 0.55)


def stamp(cv, base, nm, cx, cy, size, ang, z0, tint=1.0, flip=False, wide=1.0, tall=1.0):
    """Lay a finished tile (base, nrm as `finish` gives them) into the canvas as a sprite: centred at (cx, cy) tile
    pixels, `size` pixels across, turned by ang (its top toward (sin ang, cos ang), y up). wide, tall: it is squeezed
    to that share of `size` across and along itself (a card seen from its side). For far tiles made of whole sprays."""
    sh, sw = base.shape[:2]
    S = size * SS
    b = cv.box(cx * SS, cy * SS, S * 0.72 * max(wide, tall, 0.2))
    if b is None:
        return
    sl, xx, yy = b
    dx = xx - cx * SS
    dy = yy - cy * SS
    c, s = np.cos(ang), np.sin(ang)
    u = (dx * c + dy * s) / (S * wide) + 0.5
    v = (-dx * s + dy * c) / (S * tall) + 0.5
    if flip:
        u = 1.0 - u
    ok = (u >= 0) & (u < 1) & (v >= 0) & (v < 1)
    iu = np.clip((u * sw).astype(np.int32), 0, sw - 1)
    iv = np.clip((v * sh).astype(np.int32), 0, sh - 1)
    px = base[iv, iu]
    pn = nm[iv, iu]
    inside = ok & (px[..., 3] > 0.5)
    if not inside.any():
        return
    rgb = srgb_to_lin(px[..., :3]) * tint
    nx = (pn[..., 0] * 2 - 1) * (-1 if flip else 1)
    ny = pn[..., 1] * 2 - 1
    # the sprite's normal turned with it (y up the image is -y of the array)
    wx = nx * c + ny * s
    wy = -nx * s + ny * c
    nz = np.sqrt(np.clip(1 - wx * wx - wy * wy, 0.05, 1))
    n = np.stack([wx, wy, nz], axis=2)
    lum = rgb.mean(axis=2)
    z = z0 + lum * 4.0 * SS
    cv.put(sl, inside, z.astype(np.float32), rgb.astype(np.float32), n.astype(np.float32), 1.0)
    cv.thin[sl][inside & (cv.z[sl] == z)] = pn[..., 3][inside & (cv.z[sl] == z)]
