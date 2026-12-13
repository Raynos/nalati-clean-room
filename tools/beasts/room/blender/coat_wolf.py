# The wolf's coat, painted by where a place is on him (the game's frame; both
# sides alike). A grey wolf of the Tian Shan in his summer coat, after real
# photographs: a grizzled dark saddle from the nape over the withers and down
# the back onto the tail, black hair tips thickest over the shoulders; a pale
# muzzle, cheeks, throat, breast, belly and inner legs; warm ochre on the
# bridge of the nose, the backs of the ears, the legs' outer sides and low on
# the flanks; black lips, black round the eyes, a black tip to the tail.
import numpy as np


def coat(P, Nrm, part, have, kit):
    noise, sstep, A = kit['noise'], kit['sstep'], kit['A']
    x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]
    nx, ny, nz = np.abs(Nrm[..., 0]), Nrm[..., 1], Nrm[..., 2]
    Pm = np.stack([x, y, z], axis=-1)
    hull = part == 0
    jaw = part == 1
    tail = part == 2
    # streaks along him (the grizzle: bands of black-tipped hair) and broad clouds
    streak = noise(Pm * np.array((1.0, 1.0, 0.25)), 0.012, 4)
    cloud = noise(Pm, 0.11, 8)
    fine = noise(Pm, 0.035, 9)
    head = hull & (z > 0.555)
    neck = hull & (z > 0.39) & (z <= 0.555)
    leg = hull & (y < 0.42) & ((z > 0.2) | (z < -0.05)) & (x > 0.03)
    low = sstep(0.46, 0.20, y)

    # ---- the dark: the saddle, thickest over the shoulders, thinning down the sides
    top = sstep(0.56, 0.77, y)
    saddle = top * (0.72 + 0.40 * sstep(0.02, 0.2, z) * sstep(0.42, 0.3, z) + 0.15 * sstep(-0.15, -0.3, z))
    saddle = saddle * sstep(0.60, 0.45, z) * (0.55 + 0.9 * streak) * (0.75 + 0.5 * cloud)
    dark = np.where(hull & ~head, saddle, 0.0)
    # the nape, the crown between the ears, the forehead's grizzle
    dark = np.where(neck, 0.55 * sstep(0.70, 0.84, y) * (0.5 + streak), dark)
    crown = sstep(0.875, 0.915, y) * sstep(0.74, 0.66, z) * (0.35 + 0.5 * streak)
    dark = np.where(head, crown, dark)
    # the ears' rims and backs
    ear = head & (y > 0.958)
    dark = np.where(ear, 0.08 + 0.6 * sstep(1.002, 1.034, y), dark)
    # a dark line down the front of the fore leg
    dark = np.where(leg & (z > 0.2), np.maximum(dark, 0.4 * sstep(0.35, 0.8, nz) * sstep(0.15, 0.22, y) * sstep(0.40, 0.30, y) * (0.5 + streak)), dark)
    # the tail: dark along its top, black at its tip
    tip = sstep(0.36, 0.30, y)
    dark = np.where(tail, np.clip(0.55 * sstep(-0.2, 0.5, -nz) * (0.5 + streak) + tip, 0, 1), dark)

    # ---- the pale
    pale = np.zeros(y.shape)
    under = sstep(0.1, -0.6, ny)
    pale = np.where(hull & ~head, 0.75 * under * sstep(0.62, 0.50, y) + 0.5 * sstep(0.52, 0.42, y) * sstep(0.3, 0.42, z) + 0.40 * sstep(0.72, 0.52, y) * (1.1 - cloud), pale)
    pale = np.where(neck, 0.85 * sstep(0.74, 0.62, y), pale)
    # the face: cheeks and the muzzle's sides under the line of the eye, the brows
    # (the muzzle is told by how far a place is under its own bridge: it slopes down to the nose)
    bridge_y = np.interp(z, [s[0][1] for s in A.HULL[-5:]], [s[0][0] for s in A.HULL[-5:]])
    under_bridge = bridge_y - y
    muzzle = sstep(0.725, 0.765, z)
    cheek = (1 - muzzle) * sstep(0.862, 0.835, y) * sstep(0.56, 0.60, z) + muzzle * sstep(0.012, 0.028, under_bridge)
    brow = 0.55 * np.clip(1 - np.linalg.norm((Pm - np.array((0.034, 0.898, 0.730))) / np.array((0.016, 0.012, 0.018)), axis=-1), 0, 1)
    pale = np.where(head, np.maximum(0.9 * cheek, brow), pale)
    pale = np.where(ear, 0.5 * (nz > 0.15) * sstep(1.012, 0.962, y), pale)
    pale = np.where(jaw, 0.92, pale)
    # the inner sides of the legs, and the paws
    inner = sstep(0.1, -0.4, Nrm[..., 0] * np.sign(P[..., 0] + 1e-9))
    pale = np.where(leg, np.maximum(pale, 0.7 * inner + 0.3 * sstep(0.10, 0.03, y)), pale)
    pale = np.where(tail, 0.35 * sstep(0.2, 0.7, nz) * (1 - tip), pale)

    # ---- the warm
    warm = np.zeros(y.shape)
    warm = np.where(hull & ~head, 0.20 * sstep(0.70, 0.52, y) * (1 - under) * (0.6 + 0.8 * cloud), warm)
    warm = np.where(leg, 0.80 * (1 - inner) * (0.7 + 0.5 * cloud), warm)
    warm = np.where(neck, 0.35 * sstep(0.84, 0.72, y) * sstep(0.60, 0.70, y), warm)
    # ochre down the bridge of the nose from the stop, and on the forehead's sides
    bridge = 0.85 * muzzle * sstep(0.026, 0.010, under_bridge) + 0.5 * sstep(0.85, 0.875, y) * sstep(0.60, 0.70, z) * sstep(0.915, 0.89, y) * (1 - muzzle)
    warm = np.where(head, np.clip(bridge, 0, 0.85), warm)
    warm = np.where(ear, np.where(nz < 0.15, 0.75, 0.3) * sstep(1.012, 0.962, y), warm)
    warm = np.where(tail, 0.25 * (1 - tip), warm)

    dark = np.clip(dark, 0, 1)
    pale = np.clip(pale, 0, 1) * (1 - dark)
    warm = np.clip(warm, 0, 1) * (1 - dark) * (1 - pale)

    # ---- the tone
    tone = 0.5 + 0.10 * (cloud - 0.5) + 0.08 * (fine - 0.5) + 0.07 * (streak - 0.5)
    # the close hair of the face and the lower legs has no locks over it: its own grain shows
    tone = tone + np.where(head | leg, 0.10 * (fine - 0.5) + 0.10 * (streak - 0.5), 0.0)
    # black skin: round the eye and its line back toward the ear; the nose's leather and the lips
    e = np.array(A.EYE['at'])
    liner = np.clip(1 - np.linalg.norm((Pm - e) / np.array((0.020, 0.013, 0.022)), axis=-1), 0, 1) ** 0.6
    tear = np.clip(1 - np.linalg.norm((Pm - (e + np.array((0.012, 0.010, -0.030)))) / np.array((0.014, 0.008, 0.030)), axis=-1), 0, 1)
    n0 = np.array(A.NOSE['at'])
    snout = sstep(0.034, 0.024, np.linalg.norm(Pm - n0, axis=-1))
    lipline = np.interp(z, [s[0][1] for s in A.HULL[-4:]], [s[1][0] for s in A.HULL[-4:]])
    lip = head * sstep(0.700, 0.715, z) * sstep(lipline + 0.011, lipline + 0.005, y)
    black = np.where(head, np.clip(np.maximum(np.maximum(liner, 0.7 * tear), np.maximum(snout, lip)), 0, 1), 0.0)
    jawtop = np.interp(z, [j[0] for j in A.JAW], [j[1] for j in A.JAW])
    black = np.where(jaw, sstep(0.008, 0.003, jawtop - y), black)
    dark = np.maximum(dark, black)
    pale = pale * (1 - black)
    warm = warm * (1 - black)
    tone = tone - 0.28 * black
    # how much the coat's locks show: close hair on the face, the ears and the lower legs
    lie = np.ones(y.shape)
    lie = np.where(head, 0.35 + 0.65 * sstep(0.70, 0.60, z), lie)
    lie = np.where(ear, 0.15, lie)
    lie = np.where(leg, 0.45 + 0.55 * sstep(0.2, 0.4, y), lie)
    lie = np.where(jaw, 0.4, lie)
    z0 = np.zeros(y.shape)
    return (np.where(have, dark, z0), np.where(have, pale, z0), np.where(have, warm, z0), np.where(have, tone, 0.5), np.where(have, lie, z0))


# ---------------------------------------------------------------- the fur (parts.py lays the cards by this)
def _ss(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


def fur_rule(p, n, sheet):
    """What grows at a place of the hide: (length m, lift deg, how thick it grows 0..1.5, the way it lies, how wide
    a lock is for its length) or None. A summer coat: close and flat on the flanks, the back and the legs, a ruff
    on the neck that runs out over the shoulders, hackles on the withers, breeches behind the thighs."""
    x, y, z = abs(p[0]), p[1], p[2]
    sx = 1.0 if p[0] >= 0 else -1.0
    ss = _ss
    back = np.array((0.0, -0.2 - 0.5 * abs(n[0]), -1.0))
    down = np.array((0.0, -1.0, -0.15))
    if sheet == 3:
        return None
    if sheet == 1:
        if y < 0.20:
            return None
        if y < 0.36:
            # the forearm: only a short feather down its back
            return (0.018, 10, 0.6, down, 0.9) if n[2] < -0.35 else None
        if n[2] < -0.3:
            return (0.030, 14, 0.9, down, 0.8)                           # behind the elbow
        return (0.022, 7, 0.75, down * 0.7 + back * 0.3, 1.1)
    if sheet == 2:
        if y < 0.22:
            return None
        if y < 0.33:
            return (0.018, 10, 0.5, down, 0.9) if n[2] < -0.35 else None
        if n[2] < -0.3:
            return (0.046, 18, 1.1, down * 0.8 + back * 0.2, 0.66)       # the breeches
        return (0.024, 7, 0.75, down * 0.6 + back * 0.4, 1.1)
    # the trunk, neck and head
    if z > 0.705:
        return None
    if z > 0.565:
        # the head: the cheek's ruff from under the ear to the jaw's corner
        if y < 0.868 and x > 0.030 and z < 0.69:
            return (0.040, 20, 1.2, np.array((sx * 0.35, -0.55, -1.0)), 0.62)
        return None
    if z > 0.395:
        long = 0.060 + 0.018 * ss(0.80, 0.62, y)                         # the ruff, longest under the throat
        return (float(long), 24, 1.3, np.array((0.0, -0.35 - 0.4 * abs(n[0]), -1.0)), 0.62)
    if n[1] < -0.45:
        return (0.032, 22, 0.7, np.array((0.0, -0.1, -1.0)), 0.8)        # the belly and the brisket
    if z > 0.28 and n[2] > 0.25:
        return (0.056, 22, 1.2, down, 0.62)                              # the breast
    # the rest of him is one coat that changes by where it is: how much of the shoulder's ruff, of the hackles, of
    # the back's guard hair and of the rump's is in it
    ruff = ss(0.14, 0.32, z) * ss(0.42, 0.56, y)
    hack = ss(0.69, 0.77, y) * ss(-0.02, 0.14, z)
    top = ss(0.68, 0.77, y)
    rump = ss(-0.20, -0.30, z)
    long = max(ruff, hack)
    L = max(0.026, 0.050 * ruff, 0.054 * hack, 0.034 * top, 0.036 * rump)
    lift = 6 + 12 * long + 3 * top * (1 - long) + 5 * rump * (1 - long)
    thick = 0.9 + 0.3 * long
    wide = 1.15 - 0.5 * max(long, 0.5 * top, 0.6 * rump)
    flow = back * (1 - 0.4 * rump) + down * (0.4 * rump + 0.5 * ruff * (1 - hack))
    return (float(L), float(lift), float(thick), flow, float(wide))


def brush(t, along):
    """The tail's brush at t down it (0 its root, 1 its tip), `along` the way the tail runs there: longest two thirds
    of the way down."""
    import math
    return (0.060 + 0.035 * math.sin(math.pi * min(1.0, t * 1.25)), 26, 1.5, along + np.array((0.0, -0.3, 0.0)), 0.62)
