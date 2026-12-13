# A beast's flesh over its cage: muscle masses, bony points, tendons and
# grooves, each a hand-placed shape with a height, laid on the subdivided
# cage as a displacement (the horse's sculpt.py; the shapes themselves are
# the beast's own, sculpt_<beast>.py). Two scales:
#   - MASSES move the game mesh itself (the cage subdivided once): forms a
#     silhouette shows;
#   - DETAIL is laid on the high mesh only and reaches the game mesh as a
#     normal map.
# A shape is an ellipsoid (middle, half sizes, turned about x) or a run of
# round bar (points, radius); its height falls off smoothly to nothing at its
# edge; it pushes along the skin's own way out ('n') or along a fixed way.
# All in the game's frame, for the left side (x >= 0); the right is the mirror.
import importlib
import math

import numpy as np

import beast

# a line drawn on the side lies only on skin this far clear of the middle
FLAT_CLEAR = 0.04


def ell(c, r, amp, tilt=0.0, way='n', yaw=0.0, power=2.0):
    return dict(kind='ell', c=c, r=r, amp=amp, tilt=tilt, yaw=yaw, way=way, power=power)


def bar(pts, r, amp, way='n', power=2.0):
    return dict(kind='bar', pts=pts, r=r, amp=amp, way=way, power=power)


def side(pts, r, amp, power=2.0):
    """A line drawn on the side as seen from the side: points are (y, z), and it lies on whatever skin faces out there."""
    return dict(kind='bar', pts=pts, r=r * 1.9, amp=amp * 0.8, way='n', power=power, flat=True)


def _shape(S, X, N):
    """The push of one shape at the places X (n by 3) whose way out is N: n by 3."""
    if S['kind'] == 'ell':
        c, r = np.array(S['c']), np.array(S['r'])
        d = X - c
        ct, st = math.cos(S['tilt']), math.sin(S['tilt'])
        cy, sy = math.cos(S['yaw']), math.sin(S['yaw'])
        # own = turn back by yaw about y, then by tilt about x
        x1 = d[:, 0] * cy - d[:, 2] * sy
        z1 = d[:, 0] * sy + d[:, 2] * cy
        y2 = d[:, 1] * ct + z1 * st
        z2 = -d[:, 1] * st + z1 * ct
        q = (x1 / r[0]) ** 2 + (y2 / r[1]) ** 2 + (z2 / r[2]) ** 2
    else:
        pts = np.array(S['pts'])
        flat = S.get('flat', False)
        whole, X = X, (X[:, 1:3] if flat else X)
        best = np.full(len(X), np.inf)
        along = np.zeros(len(X))
        seg = [np.linalg.norm(b - a) for a, b in zip(pts[:-1], pts[1:])]
        total, done = sum(seg), 0.0
        for (a, b), sl in zip(zip(pts[:-1], pts[1:]), seg):
            e = b - a
            t = np.clip(((X - a) @ e) / (e @ e), 0, 1)
            dd = np.linalg.norm(X - (a + t[:, None] * e), axis=1)
            near = dd < best
            best = np.where(near, dd, best)
            along = np.where(near, (done + t * sl) / total, along)
            done += sl
        # a bar thins to nothing toward its ends
        thin = np.sin(np.clip(along, 0, 1) * math.pi) ** 0.6
        q = (best / np.maximum(S['r'] * thin, 1e-6)) ** 2
    g = np.clip(1 - q, 0, 1) ** S['power'] * S['amp']
    if S.get('flat', False):
        # only the skin that faces out, clear of his middle
        g = g * np.clip((whole[:, 0] - FLAT_CLEAR) / (FLAT_CLEAR * 0.5), 0, 1) * np.clip((N[:, 0] - 0.15) / 0.3, 0, 1)
    if isinstance(S['way'], str):
        return g[:, None] * N
    w = np.array(S['way'], dtype=float)
    w /= np.linalg.norm(w)
    return g[:, None] * w[None, :]


def height(X, shapes):
    """How far each shape stands out (or in) at the places X, summed: for the coat's tone over a muscle or in a groove."""
    N = np.zeros_like(X)
    N[:, 0] = 1
    out = np.zeros(len(X))
    for S in shapes:
        d = _shape(S, X, N)
        out += np.linalg.norm(d, axis=1) * (1 if S['amp'] > 0 else -1)
    return out


def displace(X, N, shapes):
    """Where the places X go: the sum of every shape's push. X, N in the game's frame, his left side."""
    out = np.zeros_like(X)
    for S in shapes:
        out += _shape(S, X, N)
    # his middle stays his middle
    mid = np.abs(X[:, 0]) < 1e-5
    out[mid, 0] = 0
    return out


_S = importlib.import_module('sculpt_' + beast.NAME)
MASSES, DETAIL = _S.shapes(ell, bar, side)
