# The ibex's coat. A Siberian ibex, a grown male, as the photographs show him: a shaggy brown coat that lies in
# waves; a cream saddle over his back and down his flanks behind the withers; a dark line along his back from the
# neck to a dark tail; the fronts of his legs, his breast and his beard dark; the belly, the backs of his thighs and
# the insides of his legs pale; a short dark face, greyer round the muzzle.
import math

import numpy as np

import anatomy_ibex as _A


def _deer(y, z):
    """A place of his neck or head (y, z) as the deer's it was made from: the head's parts are found by the deer's lines."""
    a = (z - _A._RI[1]) / _A._S
    b = (y - _A._RI[0]) / _A._S
    c, s = math.cos(_A._TURN), math.sin(_A._TURN)
    zd = _A._ROOT[1] + a * c - b * s
    # (his face is the deer's shortened past the poll: anatomy_ibex.py _FACE)
    zd = np.where(zd > _A._FACE[0], _A._FACE[0] + (zd - _A._FACE[0]) / _A._FACE[1], zd)
    return _A._ROOT[0] + a * s + b * c, zd


def coat(P, Nrm, part, have, kit):
    noise, sstep, A = kit['noise'], kit['sstep'], kit['A']
    x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]
    nx, ny, nz = np.abs(Nrm[..., 0]), Nrm[..., 1], Nrm[..., 2]
    Pm = np.stack([x, y, z], axis=-1)
    hull = part == 0
    jaw = part == 1
    tail = part == 2
    cloud = noise(Pm, 0.18, 8)
    fine = noise(Pm, 0.045, 9)
    # the hair lies in waves down him
    wave = noise(Pm * np.array((1.0, 0.45, 1.0)), 0.035, 4)
    yd, zd = _deer(y, z)
    fore = hull & (z > 0.46) & (y > 0.70 + (0.60 - z) * 0.9)
    head = fore & (zd > 0.955 - 0.25 * (yd - 1.50)) & (yd > 1.42)
    neck = fore & ~head
    leg = hull & (y < 0.50) & ((z > 0.22) | (z < -0.19)) & (x > 0.05)
    trunk = hull & ~fore & ~leg
    top_y = np.interp(z, [s[0][1] for s in A.HULL], [s[0][0] for s in A.HULL])
    under_top = top_y - y
    under = sstep(0.1, -0.6, ny)
    ease = sstep(0.50, 0.40, y)                  # a leg's own colours come in below its top, at no line

    # ---- the dark: the back's line, the breast and the neck's front, the legs' fronts, the face, the tail
    line = sstep(0.050, 0.012, under_top) * sstep(-0.60, -0.50, z) * (0.75 + 0.25 * cloud)
    dark = np.where(hull, 0.80 * line + 0.16 * sstep(0.5, 0.9, cloud), 0.0)
    breast = sstep(0.30, 0.44, z) * sstep(0.86, 0.60, y) * sstep(-0.1, 0.5, nz)
    dark = np.where(hull & ~head, np.maximum(dark, 0.55 * breast), dark)
    dark = np.where(neck, np.maximum(dark, 0.22 + 0.25 * sstep(0.2, -0.5, ny) + 0.18 * wave), dark)
    front = sstep(-0.3, 0.5, nz)
    dark = np.where(leg, np.maximum(dark, (0.30 + 0.55 * front) * ease * (0.8 + 0.2 * cloud)), dark)
    ear = head & (yd > 1.752) & (x > 0.055) & (zd < 0.96)
    muzzle = sstep(1.14, 1.27, zd)
    face = sstep(0.2, 0.9, ny) * sstep(0.98, 1.10, zd)                    # down the bridge of his nose
    dark = np.where(head & ~ear, np.maximum(0.34 + 0.30 * face, 0.50 * muzzle), dark)
    dark = np.where(ear, 0.35 + 0.35 * sstep(0.2, -0.4, nz), dark)
    dark = np.where(tail, 0.92, dark)

    # ---- the pale: the saddle, the belly, the backs of the thighs, the insides of the legs, round the eye and the lips
    saddle = sstep(0.30, 0.17, z) * sstep(-0.33, -0.20, z) * sstep(0.30, 0.16, under_top) * sstep(0.004, 0.035, under_top)
    saddle = saddle * (0.75 + 0.35 * cloud)
    rump = sstep(-0.25, -0.75, nz) * sstep(-0.42, -0.52, z) * sstep(0.50, 0.62, y) * sstep(0.93, 0.84, y)
    pale = np.zeros(y.shape)
    pale = np.where(hull & ~head, 0.85 * saddle + 0.45 * under * sstep(0.34, 0.20, z) + 0.60 * rump, pale)
    inner = sstep(0.4, -0.3, Nrm[..., 0] * np.sign(P[..., 0]))
    back = sstep(0.2, -0.6, nz)
    pale = np.where(leg, pale + (0.40 * inner + 0.30 * back * sstep(0.10, 0.30, y) - pale) * ease, pale)
    e = np.array(A.EYE['at'])
    ring = np.clip(1 - np.linalg.norm((Pm - e) / np.array((0.034, 0.028, 0.038)), axis=-1), 0, 1) ** 0.8
    pale = np.where(head, np.maximum(0.40 * ring, 0.45 * muzzle * sstep(0.3, -0.3, ny)), pale)
    pale = np.where(ear, 0.55 * sstep(0.1, 0.6, nz), pale)
    pale = np.where(jaw, 0.25, pale)
    dark = np.where(jaw, 0.45, dark)

    # ---- the warm: redder on the neck, the shoulder and the haunch
    warm = np.zeros(y.shape)
    warm = np.where(hull & ~head, 0.16 * (1 - under) * (0.4 + 0.9 * cloud), warm)
    warm = np.where(head, 0.18 * (1 - muzzle), warm)
    warm = np.where(leg, warm * (1 - 0.6 * ease), warm)

    dark = np.clip(dark, 0, 1)
    pale = np.clip(pale, 0, 1) * (1 - dark)
    warm = np.clip(warm, 0, 1) * (1 - dark) * (1 - pale)

    # ---- the tone: cloud, and the waves his hair lies in
    tone = 0.5 + 0.14 * (cloud - 0.5) + 0.06 * (fine - 0.5) + np.where(trunk | neck, 0.12 * (wave - 0.5), 0.0)
    # black skin: round the eye, the lips, the nostrils' end
    liner = np.clip(1 - np.linalg.norm((Pm - e) / np.array((0.020, 0.015, 0.024)), axis=-1), 0, 1) ** 0.6
    black = np.where(head, np.clip(np.maximum(liner, 0.8 * sstep(1.26, 1.31, zd)), 0, 1), 0.0)
    jawtop = np.interp(z, [j[0] for j in A.JAW], [j[1] for j in A.JAW])
    black = np.where(jaw, sstep(0.010, 0.003, jawtop - y), black)
    dark = np.maximum(dark, black)
    pale = pale * (1 - black)
    warm = warm * (1 - black)
    tone = tone - 0.22 * black
    # how much the coat's grain shows: a shaggy trunk and neck; close hair on the face, the ears and the lower legs
    lie = np.where(trunk | neck, 0.9, 0.3)
    lie = np.where(leg, 0.25 + 0.5 * sstep(0.27, 0.45, y), lie)
    lie = np.where(head, 0.30 - 0.15 * muzzle, lie)
    lie = np.where(jaw, 0.3, lie)
    z0 = np.zeros(y.shape)
    return (np.where(have, dark, z0), np.where(have, pale, z0), np.where(have, warm, z0), np.where(have, tone, 0.5), np.where(have, lie, z0))


# ---------------------------------------------------------------- the fur (parts.py lays the cards by this)
def _ss(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


def fur_rule(p, n, sheet):
    """What grows at a place of the hide: (length m, lift deg, how thick it grows 0..1.5, the way it lies, how wide
    a lock is for its length) or None. Shaggy over the trunk and the neck, longest under the neck, on the breast and
    along the belly; the upper legs shorter; the face, the ears and the legs below the knee and the hock close-haired,
    with no locks."""
    x, y, z = abs(p[0]), p[1], p[2]
    back = np.array((0.0, -0.35 - 0.4 * abs(n[0]), -1.0))
    down = np.array((0.0, -1.0, -0.25))
    if sheet == 3:
        return None
    if sheet == 1:
        if y < 0.30:
            return None
        return (0.030, 12, 0.8, down * 0.7 + back * 0.3, 0.6)
    if sheet == 2:
        if y < 0.34:
            return None
        return (0.032, 12, 0.8, down * 0.6 + back * 0.4, 0.6)
    yd, zd = _deer(y, z)
    if z > 0.46 and y > 0.70 + (0.60 - z) * 0.9:
        if zd > 0.955 - 0.25 * (yd - 1.50) and yd > 1.42:
            return None                                                  # the head
        under = _ss(0.1, -0.5, n[1])
        return (float(0.045 + 0.040 * under), float(14 + 16 * under), 1.2 + 0.5 * under, down * (0.6 + 0.4 * under) + back * 0.6, 0.48)
    if n[1] < -0.5:
        return (0.058, 20, 1.0, np.array((0.0, -0.4, -1.0)), 0.5)        # the belly
    if z > 0.30 and y < 0.72:
        return (0.055, 16, 1.1, down * 0.7 + back * 0.4, 0.5)            # the breast
    # the trunk: locks that lie back and down in waves
    return (0.046, 13, 1.05, back + down * (0.35 + 0.4 * abs(n[0])), 0.52)


def brush(t, along):
    """The tail at t down it (0 its root, 1 its tip): short and dark, bushy to its end."""
    return (float(0.035 + 0.025 * t), 18, 1.3, along + np.array((0.0, -0.3, 0.0)), 0.45)
