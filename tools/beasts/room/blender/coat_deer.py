# The deer's coat, painted by where a place is on him (the game's frame; both
# sides alike). A maral stag in his summer coat: a close tawny grey-brown
# hide, redder on the flanks; the neck darker and shaggy, darkest in the mane
# under the throat; the legs dark down their fronts; a dark line along the
# back; the rump a pale straw patch round the short tail with a dark edge;
# the belly and the insides of the legs pale; the muzzle dark, the chin pale,
# a pale ring round the eye, the ears dark behind and pale within.
import numpy as np


def coat(P, Nrm, part, have, kit):
    noise, sstep, A = kit['noise'], kit['sstep'], kit['A']
    x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]
    nx, ny, nz = np.abs(Nrm[..., 0]), Nrm[..., 1], Nrm[..., 2]
    Pm = np.stack([x, y, z], axis=-1)
    hull = part == 0
    jaw = part == 1
    tail = part == 2
    # the hair lies back along him: streaks; wear and weather: clouds
    streak = noise(Pm * np.array((1.0, 1.0, 0.22)), 0.022, 4)
    cloud = noise(Pm, 0.22, 8)
    fine = noise(Pm, 0.05, 9)
    head = hull & (z > 0.955 - 0.25 * (y - 1.50)) & (y > 1.42)
    leg = hull & (y < 0.70) & ((z > 0.33) | (z < -0.28)) & (x > 0.06)
    neck = hull & ~head & (z > 0.56) & (y > 0.86)
    top_y = np.interp(z, [s[0][1] for s in A.HULL], [s[0][0] for s in A.HULL])
    under_top = top_y - y
    under = sstep(0.1, -0.6, ny)

    # ---- the rump's patch: what faces back, round the tail
    patch = sstep(-0.30, -0.70, nz) * sstep(0.86, 0.98, y) * sstep(-0.52, -0.66, z)
    edge = np.clip(1 - np.abs(patch - 0.35) / 0.3, 0, 1) * sstep(-0.50, -0.62, z)

    # ---- the dark: the back's line, the neck and its mane, the legs' fronts, the muzzle, the ears' backs
    line = sstep(0.11, 0.02, under_top) * sstep(-0.70, -0.40, z) * (0.6 + 0.4 * cloud)
    dark = np.where(hull, 0.45 * line + 0.18 * sstep(0.55, 0.9, cloud), 0.0)
    mane = sstep(0.56, 0.72, z) * (0.42 + 0.30 * sstep(0.2, -0.5, ny) + 0.25 * streak)
    dark = np.where(neck, np.maximum(dark, mane), dark)
    front = sstep(-0.2, 0.6, nz)
    socks = sstep(0.66, 0.30, y)
    dark = np.where(leg, np.maximum(dark, (0.35 + 0.45 * front) * socks + 0.15 * cloud), dark)
    ear = head & (y > 1.752) & (x > 0.07) & (z < 0.96)
    dark = np.where(ear, 0.30 + 0.45 * sstep(0.2, -0.4, nz), dark)
    muzzle = sstep(1.14, 1.27, z)
    dark = np.where(head & ~ear, np.maximum(0.30 * sstep(1.62, 1.72, y), 0.80 * muzzle * (0.75 + 0.4 * streak)), dark)
    dark = np.where(hull, np.maximum(dark, 0.85 * edge), dark)
    dark = np.where(tail, 0.25 + 0.45 * sstep(-0.2, 0.5, -nz), dark)

    # ---- the pale: the rump's patch, the belly, the insides of the legs, the chin, the eye's ring, the ears within
    pale = np.zeros(y.shape)
    pale = np.where(hull & ~head, 0.28 * under * sstep(0.2, -0.3, z - 0.3) + 0.92 * patch, pale)
    inner = sstep(0.4, -0.3, Nrm[..., 0] * np.sign(P[..., 0]))
    pale = np.where(leg, 0.40 * inner * sstep(0.30, 0.60, y), pale)
    e = np.array(A.EYE['at'])
    ring = np.clip(1 - np.linalg.norm((Pm - e) / np.array((0.040, 0.034, 0.046)), axis=-1), 0, 1) ** 0.8
    pale = np.where(head, np.maximum(0.55 * ring, 0.6 * sstep(1.50, 1.47, y) * sstep(1.20, 1.28, z)), pale)
    pale = np.where(ear, 0.70 * sstep(0.1, 0.6, nz), pale)
    pale = np.where(jaw, 0.62, pale)
    dark = np.where(jaw, 0.10, dark)
    pale = np.where(tail, 0.75 * sstep(0.2, -0.3, -nz), pale)

    # ---- the warm: red in the flanks and the shoulders
    warm = np.zeros(y.shape)
    warm = np.where(hull & ~head & ~neck, 0.28 * sstep(1.26, 1.05, y) * (1 - under) * (0.5 + 0.8 * cloud), warm)
    warm = np.where(head, 0.25 * (1 - muzzle), warm)
    warm = np.where(leg, warm * (1 - socks), warm)

    dark = np.clip(dark, 0, 1)
    pale = np.clip(pale, 0, 1) * (1 - dark)
    warm = np.clip(warm, 0, 1) * (1 - dark) * (1 - pale)

    # ---- the tone
    # (no streaks: a summer coat is short and smooth; the tone is broad, darker toward the back and lighter low)
    tone = 0.5 + 0.12 * (cloud - 0.5) + 0.04 * (fine - 0.5) + np.where(hull & ~head & ~neck & ~leg, -0.08 * (sstep(0.75, 1.25, y) - 0.5), 0.0)
    # the coat's colour follows the muscle: lighter on the shoulder, the ribs and the haunch, darker in the hollows
    # between them
    def at(cy, cz, ry, rz):
        return np.exp(-(((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2))
    side = np.where(hull & ~head & ~leg, sstep(0.05, 0.12, x), 0.0)
    swell = side * (at(0.99, 0.50, 0.20, 0.10) + 0.7 * at(0.98, 0.08, 0.22, 0.18) + at(1.02, -0.52, 0.20, 0.14))
    groove = side * (at(1.00, 0.285, 0.24, 0.05) + at(1.06, -0.27, 0.15, 0.08) + 0.8 * at(1.10, 0.66, 0.20, 0.045) + 0.6 * at(0.96, -0.69, 0.18, 0.03))
    dark = np.clip(dark + 0.26 * groove * (1 - pale), 0, 1)
    pale = np.clip(pale + 0.12 * swell * (1 - dark), 0, 1)
    warm = warm * (1 - 0.5 * groove)
    tone = tone + 0.10 * swell - 0.14 * groove
    # black skin: round the eye, the lips
    liner = np.clip(1 - np.linalg.norm((Pm - e) / np.array((0.024, 0.018, 0.028)), axis=-1), 0, 1) ** 0.6
    lipline = np.interp(z, [s[0][1] for s in A.HULL[-4:]], [s[1][0] for s in A.HULL[-4:]])
    lip = head * sstep(1.13, 1.15, z) * sstep(lipline + 0.016, lipline + 0.006, y)
    black = np.where(head, np.clip(np.maximum(liner, lip), 0, 1), 0.0)
    jawtop = np.interp(z, [j[0] for j in A.JAW], [j[1] for j in A.JAW])
    black = np.where(jaw, sstep(0.012, 0.004, jawtop - y), black)
    dark = np.maximum(dark, black)
    pale = pale * (1 - black)
    warm = warm * (1 - black)
    tone = tone - 0.22 * black
    # how much the coat's grain shows: close hair on the face, the ears and the lower legs
    lie = np.where(neck, 0.85, 0.22)
    lie = np.where(head, 0.35 - 0.2 * muzzle, lie)
    lie = np.where(ear, 0.3, lie)
    lie = np.where(leg, 0.15, lie)
    lie = np.where(jaw, 0.4, lie)
    z0 = np.zeros(y.shape)
    return (np.where(have, dark, z0), np.where(have, pale, z0), np.where(have, warm, z0), np.where(have, tone, 0.5), np.where(have, lie, z0))


# ---------------------------------------------------------------- the fur (parts.py lays the cards by this)
def _ss(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


def fur_rule(p, n, sheet):
    """What grows at a place of the hide: (length m, lift deg, how thick it grows 0..1.5, the way it lies, how wide
    a lock is for its length) or None. A sleek summer coat with no locks on the back and the flanks; the neck shaggy,
    with a mane hanging under the throat; longer hair on the brisket, the belly and the rump's patch; the face, the
    ears and the legs from the knee and the hock down close-haired, with no locks."""
    x, y, z = abs(p[0]), p[1], p[2]
    back = np.array((0.0, -0.25 - 0.5 * abs(n[0]), -1.0))
    down = np.array((0.0, -1.0, -0.2))
    if sheet == 3:
        return None
    if sheet == 1:
        if y < 0.50:
            return None
        return (0.032, 10, 0.6, down * 0.7 + back * 0.3, 0.65)
    if sheet == 2:
        if y < 0.56:
            return None
        return (0.034, 10, 0.6, down * 0.6 + back * 0.4, 0.65)
    if z > 0.955 - 0.25 * (y - 1.50) and y > 1.42:
        if z > 1.10:
            return None                                                  # the face
        return (0.022, 10, 0.7, np.array((0.0, -0.3, -1.0)), 0.6)        # the forehead and the cheek
    if z > 0.60 and y > 0.86:
        # the neck: shaggy on its sides, a mane under the throat
        under = _ss(0.1, -0.5, n[1])
        return (float(0.050 + 0.075 * under), float(14 + 22 * under), 1.5 + 1.0 * under, down * (0.6 + 0.4 * under) + back * 0.6, 0.42)
    if n[1] < -0.5:
        return (0.050, 22, 0.9, np.array((0.0, -0.3, -1.0)), 0.55)       # the belly
    if z < -0.60 and n[2] < -0.3:
        return (0.046, 18, 1.1, down, 0.5)                               # the rump's patch
    if z > 0.40 and y < 0.95:
        return (0.050, 16, 0.9, down * 0.6 + back * 0.6, 0.5)            # the brisket
    # the rest of him is sleek in summer: the hide's own grain, no locks
    return None


def brush(t, along):
    """The tail at t down it (0 its root, 1 its tip): haired all the way, longest at its end."""
    return (float(0.040 + 0.030 * t), 16, 1.3, along + np.array((0.0, -0.3, 0.0)), 0.45)
