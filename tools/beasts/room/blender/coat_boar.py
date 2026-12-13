# The boar's coat, painted by where a place is on him (the game's frame; both
# sides alike). A wild boar in his summer coat: dark, coarse bristle over
# grey-brown hide, paler and grizzled on the jowls, the cheeks and low on the
# flanks where the bristles' tips are straw; black-brown down the crest of the
# back, on the legs from the knee and the hock down, on the ears, the tail's
# tuft and round the eyes; the bare disc of the snout a dull flesh grey.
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
    # bristles run back along him: streaks; mud and wear: clouds
    streak = noise(Pm * np.array((1.0, 1.0, 0.22)), 0.016, 4)
    cloud = noise(Pm, 0.16, 8)
    fine = noise(Pm, 0.045, 9)
    head = hull & (z > 0.72)
    leg = hull & (y < 0.44) & ((z > 0.28) | (z < -0.27)) & (x > 0.05)
    top_y = np.interp(z, [s[0][1] for s in A.HULL], [s[0][0] for s in A.HULL])
    under_top = top_y - y

    # ---- the dark: the crest, the legs, the ears, the snout's top and end
    crest = sstep(0.16, 0.03, under_top) * sstep(-0.50, -0.20, z) * (0.55 + 0.6 * streak)
    dark = np.where(hull, 0.85 * crest + 0.25 * sstep(0.5, 0.9, cloud), 0.0)
    socks = sstep(0.34, 0.20, y)
    dark = np.where(leg, np.maximum(dark, 0.9 * socks + 0.3 * streak), dark)
    ear = head & (y > 0.905) & (x > 0.05)
    dark = np.where(ear, 0.85, dark)
    snout = sstep(0.97, 1.11, z)
    dark = np.where(head & ~ear, np.maximum(dark, 0.75 * snout * (0.7 + 0.5 * streak)), dark)
    tuft = sstep(0.56, 0.50, y)
    dark = np.where(tail, 0.45 + 0.5 * tuft, dark)

    # ---- the pale: grizzle on the jowls and cheeks, straw tips low on the sides, the belly
    pale = np.zeros(y.shape)
    under = sstep(0.1, -0.6, ny)
    pale = np.where(hull & ~head, 0.10 * under + 0.34 * sstep(0.74, 0.48, y) * sstep(0.35, 0.75, streak) * (1.2 - cloud), pale)
    jowl = sstep(0.70, 0.60, y) * sstep(1.03, 0.93, z) * (0.45 + 0.5 * streak)
    pale = np.where(head, 0.75 * jowl, pale)
    pale = np.where(jaw, 0.22, pale)
    dark = np.where(jaw, 0.35 + 0.3 * sstep(0.98, 1.10, z), dark)
    pale = np.where(leg, pale * (1 - socks), pale)

    # ---- the warm: rust in the bristle of the shoulders and flanks
    warm = np.zeros(y.shape)
    warm = np.where(hull & ~head, 0.42 * sstep(0.85, 0.60, y) * (1 - under) * (0.5 + 0.9 * cloud), warm)
    warm = np.where(head, 0.30 * sstep(0.80, 0.70, y) * (1 - snout), warm)
    warm = np.where(leg, warm * (1 - socks), warm)

    dark = np.clip(dark, 0, 1)
    pale = np.clip(pale, 0, 1) * (1 - dark)
    warm = np.clip(warm, 0, 1) * (1 - dark) * (1 - pale)

    # ---- the tone
    tone = 0.5 + 0.12 * (cloud - 0.5) + 0.10 * (fine - 0.5) + 0.12 * (streak - 0.5)
    tone = tone + np.where(head | leg, 0.10 * (fine - 0.5) + 0.10 * (streak - 0.5), 0.0)
    # black skin: round the eye, the lips
    e = np.array(A.EYE['at'])
    liner = np.clip(1 - np.linalg.norm((Pm - e) / np.array((0.022, 0.016, 0.026)), axis=-1), 0, 1) ** 0.6
    lipline = np.interp(z, [s[0][1] for s in A.HULL[-4:]], [s[1][0] for s in A.HULL[-4:]])
    lip = head * sstep(0.925, 0.945, z) * sstep(lipline + 0.016, lipline + 0.006, y)
    black = np.where(head, np.clip(np.maximum(liner, lip), 0, 1), 0.0)
    jawtop = np.interp(z, [j[0] for j in A.JAW], [j[1] for j in A.JAW])
    black = np.where(jaw, sstep(0.012, 0.004, jawtop - y), black)
    dark = np.maximum(dark, black)
    pale = pale * (1 - black)
    warm = warm * (1 - black)
    tone = tone - 0.22 * black
    # how much the coat's grain shows: close hair on the snout, the ears and the lower legs
    lie = np.ones(y.shape)
    lie = np.where(head, 1.0 - 0.6 * snout, lie)
    lie = np.where(ear, 0.3, lie)
    lie = np.where(leg, 0.45 + 0.55 * sstep(0.2, 0.4, y), lie)
    lie = np.where(jaw, 0.5, lie)
    z0 = np.zeros(y.shape)
    return (np.where(have, dark, z0), np.where(have, pale, z0), np.where(have, warm, z0), np.where(have, tone, 0.5), np.where(have, lie, z0))


# ---------------------------------------------------------------- the fur (parts.py lays the cards by this)
def _ss(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


def fur_rule(p, n, sheet):
    """What grows at a place of the hide: (length m, lift deg, how thick it grows 0..1.5, the way it lies, how wide
    a lock is for its length) or None. Bristle: coarse and lying back on the sides, a crest standing along the top
    line from the poll to the loin, highest on the withers; beards on the jowls; the legs and the snout close-haired."""
    x, y, z = abs(p[0]), p[1], p[2]
    sx = 1.0 if p[0] >= 0 else -1.0
    back = np.array((0.0, -0.25 - 0.5 * abs(n[0]), -1.0))
    down = np.array((0.0, -1.0, -0.2))
    if sheet == 3:
        return None
    if sheet == 1:
        if y < 0.30:
            return None
        return (0.034, 12, 0.8, down * 0.7 + back * 0.3, 0.6)
    if sheet == 2:
        if y < 0.32:
            return None
        return (0.036, 12, 0.8, down * 0.6 + back * 0.4, 0.6)
    if z > 0.97:
        return None                                                      # the snout
    if z > 0.72:
        if x < 0.07 and n[1] > 0.55 and z < 0.86:
            return (0.075, 50, 2.4, np.array((0.0, 0.5, -1.0)), 0.40)    # the crest begins between the ears
        if y < 0.66:
            return (0.056, 22, 1.1, np.array((sx * 0.3, -0.7, -0.8)), 0.5)   # the jowl's beard
        return (0.030, 12, 0.8, np.array((0.0, -0.3, -1.0)), 0.6)
    if n[1] < -0.5:
        return (0.040, 22, 0.6, np.array((0.0, -0.2, -1.0)), 0.6)        # the belly: thin
    # the crest: the bristles of the top line, standing, longest over the withers
    ridge = _ss(0.075, 0.03, x) * _ss(0.5, 0.8, n[1])
    if ridge > 0.5 and z > -0.42:
        long = 0.095 + 0.075 * _ss(-0.3, 0.3, z) * _ss(0.80, 0.50, z)
        return (float(long), 58, 3.6, np.array((0.0, 0.55, -1.0)), 0.36)
    shield = _ss(0.05, 0.30, z) * _ss(0.50, 0.66, y)
    L = 0.048 + 0.012 * shield
    return (float(L), 14 + 6 * shield, 1.0, back, 0.5)


def brush(t, along):
    """The tail at t down it (0 its root, 1 its tip): bare but for the tuft at its end."""
    if t < 0.62:
        return None
    return (0.060, 16, 1.5, along + np.array((0.0, -0.2, 0.0)), 0.42)
