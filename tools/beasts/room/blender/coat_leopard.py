# The leopard's coat, painted by where a place is on him (the game's frame;
# both sides alike). A snow leopard: smoke grey with a wash of buff along the
# back, white under him, on the chin, the throat and the insides of the legs;
# large open rings of black with the coat showing darker through their middles
# on the back, the sides and the tail; solid black spots, smaller, on the head,
# the neck and the legs; the backs of the ears black with a pale middle; a
# black line to the lips and round the eyes.
#
# The rings are laid on the hide, not in the air about it: on the trunk by how
# far along him a place is and how far round him, on the tail by how far down
# it and how far round it. So every ring is whole.
import math

import numpy as np


def _hash(ix, iy, iz, seed):
    h = (ix * 73856093) ^ (iy * 19349663) ^ (iz * 83492791) ^ (seed * 2654435761)
    h = (h ^ (h >> 13)) * 1274126177
    h = h ^ (h >> 16)
    return (h & 0xFFFFFF) / float(0x1000000)


def _cells(P, size, seed):
    """The nearest of a scatter of points in space, one a cell of `size` m: how far it is, and a number of its own."""
    Q = P / size
    I = np.floor(Q).astype(np.int64)
    best = np.full(P.shape[:-1], 1e9)
    r1 = np.zeros(P.shape[:-1])
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                cx, cy, cz = I[..., 0] + dx, I[..., 1] + dy, I[..., 2] + dz
                px = cx + 0.15 + 0.7 * _hash(cx, cy, cz, seed)
                py = cy + 0.15 + 0.7 * _hash(cx, cy, cz, seed + 1)
                pz = cz + 0.15 + 0.7 * _hash(cx, cy, cz, seed + 2)
                d = np.sqrt((Q[..., 0] - px) ** 2 + (Q[..., 1] - py) ** 2 + (Q[..., 2] - pz) ** 2) * size
                near = d < best
                best = np.where(near, d, best)
                r1 = np.where(near, _hash(cx, cy, cz, seed + 3), r1)
    return best, r1


def _rings(u, v, size, seed, squash=1.0):
    """The nearest of a scatter of points on a sheet (u along, v round; m), one a cell: how far it is, the way to it
    as an angle, and two numbers of its own. squash < 1 draws the rings longer along u than round."""
    qu, qv = u / size, v / size
    iu, iv = np.floor(qu).astype(np.int64), np.floor(qv).astype(np.int64)
    best = np.full(u.shape, 1e9)
    ang = np.zeros(u.shape)
    r1 = np.zeros(u.shape)
    r2 = np.zeros(u.shape)
    zero = np.zeros(u.shape, dtype=np.int64)
    for du in (-1, 0, 1):
        for dv in (-1, 0, 1):
            cu, cv = iu + du, iv + dv
            pu = cu + 0.22 + 0.56 * _hash(cu, cv, zero, seed)
            pv = cv + 0.22 + 0.56 * _hash(cu, cv, zero, seed + 1)
            a, b = (qu - pu) * size * squash, (qv - pv) * size
            d = np.sqrt(a * a + b * b)
            near = d < best
            best = np.where(near, d, best)
            ang = np.where(near, np.arctan2(b, a), ang)
            r1 = np.where(near, _hash(cu, cv, zero, seed + 2), r1)
            r2 = np.where(near, _hash(cu, cv, zero, seed + 3), r2)
    return best, ang, r1, r2


def _rosette(u, v, size, seed, sstep, squash=1.0, thick=0.0085):
    """A sheet of rosettes: (the black of the ring, the dusk inside it). A ring is two or three thick strokes about
    a middle, its outline uneven."""
    d, ang, r1, r2 = _rings(u, v, size, seed, squash)
    radius = size * (0.27 + 0.09 * r1)
    lobes = 2.0 + np.floor(r2 * 2.99)
    wave = np.cos(ang * lobes + 6.283 * r1)
    rad = radius * (1 + 0.10 * np.cos(ang * 3.0 + 9.0 * r2))
    stroke = sstep(thick * 1.5, thick * 0.6, np.abs(d - rad)) * sstep(-0.86, -0.52, wave)
    inside = sstep(rad, rad * 0.55, d)
    return stroke, inside


def coat(P, Nrm, part, have, kit):
    noise, sstep, A = kit['noise'], kit['sstep'], kit['A']
    x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]
    nx, ny, nz = np.abs(Nrm[..., 0]), Nrm[..., 1], Nrm[..., 2]
    Pm = np.stack([x, y, z], axis=-1)
    hull = part == 0
    jaw = part == 1
    tail = part == 2
    e = np.array(A.EYE['at'])
    nose = np.array(A.NOSE['at'])
    z_head = A.HULL[A.THROAT][0][1]            # where the skull begins
    z_stop = e[2] - 0.010                       # the root of the nose
    cloud = noise(Pm, 0.13, 8)
    fine = noise(Pm, 0.035, 9)
    head = hull & (z > z_head - 0.01)
    neck = hull & (z > 0.40) & (z <= z_head - 0.01)
    leg = hull & (y < 0.40) & ((z > 0.2) | (z < -0.13)) & (x > 0.04)
    under = sstep(0.1, -0.6, ny)

    # ---- the pale: white under him
    pale = np.zeros(y.shape)
    belly = np.clip(0.95 * under + 0.9 * sstep(0.50, 0.40, y) * sstep(0.30, 0.45, z), 0, 1)
    pale = np.where(hull & ~head, belly, pale)
    pale = np.where(neck, np.maximum(pale, 0.9 * sstep(0.66, 0.58, y)), pale)
    face_low = sstep(nose[1] - 0.012, nose[1] - 0.040, y) * sstep(z_head + 0.03, z_head + 0.10, z)
    brow = 0.55 * np.clip(1 - np.linalg.norm((Pm - (e + np.array((-0.006, 0.030, -0.004)))) / np.array((0.022, 0.013, 0.020)), axis=-1), 0, 1)
    pads = 0.8 * sstep(e[2] + 0.004, e[2] + 0.028, z) * sstep(nose[1] + 0.022, nose[1] - 0.004, y)
    pale = np.where(head, np.maximum(np.maximum(0.9 * face_low, brow), pads), pale)
    pale = np.where(jaw, 0.95, pale)
    inner = sstep(0.1, -0.4, Nrm[..., 0] * np.sign(P[..., 0] + 1e-9))
    pale = np.where(leg, np.maximum(pale, 0.8 * inner), pale)
    pale = np.where(tail, 0.55 * sstep(0.1, 0.8, -ny), pale)

    # ---- the warm: buff along the back
    warm = np.zeros(y.shape)
    warm = np.where(hull & ~head, 0.5 * sstep(0.54, 0.72, y) * (0.6 + 0.6 * cloud), warm)
    warm = np.where(head, 0.4 * sstep(e[1] - 0.05, e[1] + 0.02, y) * sstep(nose[2] - 0.01, e[2] - 0.01, z), warm)
    warm = np.where(tail, 0.35 * sstep(-0.2, 0.6, ny), warm)

    # ---- the dark: rings on the trunk and the tail, spots on the head, the neck and the legs
    # round the trunk: the way out from his middle, as metres of hide
    round_ = np.arctan2(x, y - 0.53) * 0.165
    ring, inside = _rosette(z + 0.02 * (cloud - 0.5), round_, 0.092, 11, sstep, squash=0.86)
    d2, s1 = _cells(Pm, 0.046, 31)
    spot = sstep(0.0165, 0.0105, d2 - 0.005 * s1) * (s1 > 0.14)
    d4, s4 = _cells(Pm, 0.030, 37)
    small = sstep(0.0135, 0.0085, d4 - 0.003 * s4) * (s4 > 0.12)
    # where: rings on the trunk above the belly and back of the shoulder; spots before it and down the legs
    body = sstep(0.37, 0.29, z) * sstep(0.43, 0.50, y) * (1 - 0.9 * belly)
    nd, _, n1, _ = _rings(z, round_, 0.040, 53)
    fore = np.where(z > 0.42, sstep(0.0135, 0.0090, nd - 0.003 * n1) * (n1 > 0.1) * sstep(0.60, 0.66, y), spot)   # small and close on the neck
    dark = np.where(hull & ~head & ~leg, ring * body + fore * (1 - body) * (1 - 0.85 * belly), 0.0)
    dusk = np.where(hull & ~head & ~leg, inside * body, 0.0)
    dark = np.where(leg, spot * (1 - 0.7 * inner) * sstep(0.05, 0.10, y), dark)
    crown = sstep(e[1] - 0.045, e[1] + 0.005, y) * sstep(z_stop + 0.004, z_stop - 0.03, z)
    cheek = sstep(e[1] - 0.02, e[1] - 0.06, y) * sstep(e[2] - 0.02, e[2] - 0.06, z) * sstep(nose[1] - 0.075, nose[1] - 0.045, y)
    hd, _, h1, _ = _rings(z, np.arctan2(x, y - 0.745) * 0.095, 0.029, 51)
    hspot = sstep(0.0105, 0.0070, hd - 0.002 * h1) * (h1 > 0.08)
    cheek = cheek * sstep(e[1] - 0.075, e[1] - 0.045, y)            # the ruff below is unmarked
    dark = np.where(head, hspot * np.maximum(crown, 0.9 * cheek), dark)
    # the tail: how far down it a place is (it falls away behind him), and how far round it
    t_along = (-z - 0.45) * 1.25 + (0.67 - y) * 0.5
    t_round = np.arctan2(nx, ny) * 0.085
    tring, tin = _rosette(t_along, t_round, 0.105, 41, sstep, squash=1.25, thick=0.011)
    tip = sstep(-1.24, -1.31, z)
    dark = np.where(tail, np.maximum(tring * (1 - 0.6 * sstep(0.2, 0.9, -ny)), tip), dark)
    dusk = np.where(tail, tin, dusk)
    # the ears' backs: black, a pale middle
    ear_y = A.EAR['base'][1] + 0.022
    ear = head & (y > ear_y) & (x > 0.05)
    behind = nz < 0.15
    dark = np.where(ear, np.where(behind, 0.9 * sstep(0.010, 0.020, np.abs(y - (ear_y + 0.026))) + 0.25, 0.0), dark)
    pale = np.where(ear, np.where(behind, 0.5 * sstep(0.016, 0.006, np.abs(y - (ear_y + 0.026))), 0.6), pale)

    dark = np.clip(dark, 0, 1)
    pale = np.clip(pale, 0, 1) * (1 - dark)
    warm = np.clip(warm + 0.35 * dusk, 0, 1) * (1 - dark) * (1 - pale)

    # ---- the tone
    tone = 0.5 + 0.10 * (cloud - 0.5) + 0.08 * (fine - 0.5) - 0.10 * dusk
    tone = tone + np.where(head | leg, 0.08 * (fine - 0.5), 0.0)
    # black skin: round the eye and its line down beside the nose, the lips
    liner = np.clip(1 - np.linalg.norm((Pm - e) / np.array((0.022, 0.016, 0.023)), axis=-1), 0, 1) ** 0.6
    tear = np.clip(1 - np.linalg.norm((Pm - (e + np.array((-0.018, -0.026, 0.026)))) / np.array((0.008, 0.028, 0.028)), axis=-1), 0, 1)
    lipline = np.interp(z, [s[0][1] for s in A.HULL[-4:]], [s[1][0] for s in A.HULL[-4:]])
    lip = head * sstep(e[2] - 0.035, e[2] - 0.015, z) * sstep(lipline + 0.010, lipline + 0.004, y)
    black = np.where(head, np.clip(np.maximum(np.maximum(liner, 0.55 * tear), lip), 0, 1), 0.0)
    jawtop = np.interp(z, [j[0] for j in A.JAW], [j[1] for j in A.JAW])
    black = np.where(jaw, sstep(0.008, 0.003, jawtop - y), black)
    dark = np.maximum(dark, black)
    pale = pale * (1 - black)
    warm = warm * (1 - black)
    tone = tone - 0.2 * black
    # how much the coat's grain shows: close hair on the face, the ears and the paws
    lie = np.ones(y.shape)
    lie = np.where(head, 0.4 + 0.6 * sstep(e[2], e[2] - 0.11, z), lie)
    lie = np.where(ear, 0.2, lie)
    lie = np.where(leg, 0.5 + 0.5 * sstep(0.1, 0.3, y), lie)
    lie = np.where(jaw, 0.4, lie)
    z0 = np.zeros(y.shape)
    return (np.where(have, dark, z0), np.where(have, pale, z0), np.where(have, warm, z0), np.where(have, tone, 0.5), np.where(have, lie, z0))


# ---------------------------------------------------------------- the fur (parts.py lays the cards by this)
def _ss(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


def fur_rule(p, n, sheet):
    """What grows at a place of the hide: (length m, lift deg, how thick it grows 0..1.5, the way it lies, how wide
    a lock is for its length) or None. A thick, close coat: the rings are painted on the hide, so the locks over the
    back and sides are small and lie flat enough to let them read; long and full under him, on the cheeks, behind
    the legs and on the tail."""
    x, y, z = abs(p[0]), p[1], p[2]
    sx = 1.0 if p[0] >= 0 else -1.0
    back = np.array((0.0, -0.2 - 0.5 * abs(n[0]), -1.0))
    down = np.array((0.0, -1.0, -0.15))
    if sheet == 3:
        return None
    if sheet == 1:
        if y < 0.12:
            return None
        if n[2] < -0.3:
            return (0.036, 14, 1.0, down, 0.8)                           # the feather behind the fore leg
        return (0.022, 7, 0.5, down * 0.7 + back * 0.3, 1.0) if y > 0.26 else None
    if sheet == 2:
        if y < 0.14:
            return None
        if n[2] < -0.3:
            return (0.042, 16, 1.1, down * 0.8 + back * 0.2, 0.75)       # the breeches
        return (0.024, 7, 0.5, down * 0.6 + back * 0.4, 1.0) if y > 0.26 else None
    if z > 0.690:
        return None
    if z > 0.565:
        if y < 0.765 and x > 0.04:
            return (0.038, 22, 1.2, np.array((sx * 0.45, -0.5, -1.0)), 0.7)   # the cheek's ruff
        if z < 0.675:
            return (0.017, 8, 0.7, back, 1.1)                                # the crown: close
        return None
    if n[1] < -0.4:
        return (0.060, 26, 1.1, np.array((0.0, -0.15, -1.0)), 0.62)      # the belly: long and white
    if z > 0.40:
        if y < 0.62:
            return (0.052, 22, 1.2, np.array((0.0, -0.5, -1.0)), 0.66)   # the throat and the breast
        return (0.030, 9, 0.55, back, 1.0)
    if z > 0.28 and n[2] > 0.25:
        return (0.052, 20, 1.1, down, 0.66)                              # the breast
    low = _ss(0.50, 0.40, y)
    return (0.028 + 0.018 * low, 7 + 8 * low, 0.5 + 0.5 * low, back, 1.0 - 0.3 * low)


def brush(t, along):
    """The tail at t down it (0 its root, 1 its tip): thick with fur all the way, a little fuller toward its end."""
    return (0.050 + 0.016 * _ss(0.1, 0.6, t), 22, 1.3, along + np.array((0.0, -0.25, 0.0)), 0.7)
