# The sheep's coat, painted by where a place is on her (the game's frame; both
# sides alike). A fat-tailed ewe in full fleece: the wool one colour broken
# into locks, lighter where the locks' tips catch the weather along the back
# and darker in the partings between them; yellowed and soiled low on the
# flanks, under the belly, on the breeches and the tail; the head, the ears
# and the legs from above the knee and the hock down bare of wool and in her
# points' colour (the game's coats give that as the dark: near black on a
# cream ewe, rust on another), the muzzle's end and the eye's rim black skin.
import math

import numpy as np


def coat(P, Nrm, part, have, kit):
    noise, sstep, A = kit['noise'], kit['sstep'], kit['A']
    x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]
    nx, ny, nz = np.abs(Nrm[..., 0]), Nrm[..., 1], Nrm[..., 2]
    Pm = np.stack([x, y, z], axis=-1)
    hull = part == 0
    jaw = part == 1
    tail = part == 2
    # locks hang: the wool's grain is drawn out down her; soil and weather lie in clouds
    lock = noise(Pm * np.array((1.0, 0.45, 1.0)), 0.030, 4)
    curl = noise(Pm, 0.011, 9)
    cloud = noise(Pm, 0.15, 8)
    head = hull & (z > 0.505)
    # the neck's wool thins to the bare head over a hand's width
    bare = sstep(0.455, 0.520, z) * sstep(0.60, 0.66, y)
    leg = hull & (y < 0.42) & ((z > 0.18) | (z < -0.17)) & (x > 0.04)

    # ---- the dark: her points. The bare head and ears, the legs below the fleece
    dark = np.zeros(y.shape)
    dark = np.where(hull, 0.80 * bare, dark)
    dark = np.where(head, 0.92, dark)
    shank = sstep(0.395, 0.335, y)
    dark = np.where(leg, 0.92 * shank, dark)
    # the partings between locks, deep in the fleece
    part_ = sstep(0.42, 0.24, lock) * (1 - bare)
    dark = np.where(hull & ~head & ~leg, np.maximum(dark, 0.30 * part_), dark)
    dark = np.where(tail, 0.12 * sstep(0.45, 0.25, lock), dark)
    dark = np.where(jaw, 0.92, dark)

    # ---- the pale: the locks' tips along the back and the shoulders, and a blaze down the nose
    top = sstep(0.52, 0.70, y) * sstep(-0.3, 0.6, ny)
    pale = np.where(hull & ~head & ~leg, (0.20 + 0.50 * top) * sstep(0.45, 0.75, lock) * (1 - bare), 0.0)
    blaze = sstep(0.030, 0.012, x) * sstep(0.54, 0.60, z) * sstep(0.2, 0.6, ny) * (0.6 + 0.5 * cloud)
    pale = np.where(head, 0.85 * blaze, pale)
    pale = np.where(tail, 0.15 * sstep(0.5, 0.8, lock), pale)

    # ---- the warm: yellowed, soiled wool low on her, on the breeches and the tail
    low = sstep(0.52, 0.34, y)
    breech = sstep(-0.26, -0.42, z) * sstep(0.62, 0.46, y)
    warm = np.where(hull & ~head & ~leg, np.clip(0.55 * low + 0.50 * breech, 0, 0.8) * (0.55 + 0.8 * cloud) * (1 - bare), 0.0)
    warm = np.where(tail, 0.45 + 0.3 * cloud, warm)
    dark = np.where(head, dark * (1 - 0.9 * blaze), dark)

    dark = np.clip(dark, 0, 1)
    pale = np.clip(pale, 0, 1) * (1 - dark)
    warm = np.clip(warm, 0, 1) * (1 - dark) * (1 - pale)

    # ---- the tone: lock by lock, and curl within a lock
    tone = 0.5 + 0.22 * (lock - 0.5) + 0.10 * (curl - 0.5) + 0.10 * (cloud - 0.5)
    tone = np.where(head | leg | jaw, 0.5 + 0.08 * (curl - 0.5) + 0.08 * (cloud - 0.5), tone)
    # black skin: round the eye, the lips, the muzzle's end
    e = np.array(A.EYE['at'])
    liner = np.clip(1 - np.linalg.norm((Pm - e) / np.array((0.020, 0.015, 0.022)), axis=-1), 0, 1) ** 0.6
    lipline = np.interp(z, [s[0][1] for s in A.HULL[-4:]], [s[1][0] for s in A.HULL[-4:]])
    lip = head * sstep(0.640, 0.655, z) * sstep(lipline + 0.012, lipline + 0.004, y)
    muzzle = head * sstep(0.722, 0.740, z)
    black = np.where(head, np.clip(np.maximum(np.maximum(liner, lip), muzzle), 0, 1), 0.0)
    jawtop = np.interp(z, [j[0] for j in A.JAW], [j[1] for j in A.JAW])
    black = np.where(jaw, sstep(0.010, 0.003, jawtop - y), black)
    dark = np.maximum(dark, black)
    pale = pale * (1 - black)
    warm = warm * (1 - black)
    tone = tone - 0.22 * black
    # how much the coat's grain shows: all of it in the wool, little on the short hair of the head and legs
    lie = np.ones(y.shape)
    lie = np.where(hull, 1.0 - 0.7 * bare, lie)
    lie = np.where(head, 0.25, lie)
    lie = np.where(leg, 0.25 + 0.75 * (1 - shank), lie)
    lie = np.where(jaw, 0.25, lie)
    z0 = np.zeros(y.shape)
    return (np.where(have, dark, z0), np.where(have, pale, z0), np.where(have, warm, z0), np.where(have, tone, 0.5), np.where(have, lie, z0))


# ---------------------------------------------------------------- the fleece (parts.py lays the cards by this)
def _ss(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


def fur_rule(p, n, sheet):
    """What grows at a place of the hide: (length m, lift deg, how thick it grows 0..1.5, the way it lies, how wide
    a lock is for its length) or None. Wool in hanging locks over the trunk and the neck, parted along the back and
    longest low on the flanks and under the belly; breeches of it on the thighs; the head, the ears and the legs
    below the fleece bare."""
    x, y, z = abs(p[0]), p[1], p[2]
    sx = 1.0 if p[0] >= 0 else -1.0
    down = np.array((sx * 0.12, -1.0, -0.12))
    if sheet == 3:
        return None
    if sheet == 1:
        if y < 0.345:
            return None
        return (0.050, 24, 1.1, down, 0.60)                              # the fleece's skirt over the elbow
    if sheet == 2:
        if y < 0.350:
            return None
        return (0.056, 26, 1.2, np.array((sx * 0.1, -1.0, -0.3)), 0.60)  # the breeches
    if z > 0.515 and y > 0.60:
        if z < 0.545 and n[1] > 0.5 and x < 0.045:
            return (0.030, 40, 1.2, np.array((0.0, 0.3, 1.0)), 0.7)      # a topknot of wool on the poll
        return None                                                      # the head
    if z > 0.395:
        # the neck: shorter toward the head
        long = 0.058 - 0.030 * _ss(0.42, 0.52, z)
        return (float(long), 26, 1.2, np.array((sx * 0.1, -1.0, -0.35)), 0.62)
    if n[1] < -0.45:
        return (0.070, 34, 1.2, np.array((sx * 0.25, -1.0, -0.1)), 0.55)  # the belly: the longest locks, hanging
    if z > 0.30 and n[2] > 0.3:
        return (0.062, 28, 1.3, down, 0.58)                              # the breast
    # the trunk: parted along the back, the locks falling to each side and longer the lower they hang
    top = _ss(0.45, 0.85, n[1])
    L = 0.046 + 0.022 * _ss(0.62, 0.40, y)
    flow = np.array((sx * (0.25 + 0.9 * top), -1.0 + 0.55 * top, -0.15))
    return (float(L), 24 + 14 * top, 1.25, flow, 0.60)


def brush(t, along):
    """The fat tail at t down it (0 its root, 1 its tip): wool all over it, shorter at its turned-in end."""
    return (0.046 - 0.016 * t, 24, 1.3, along + np.array((0.0, -0.35, -0.1)), 0.60)
