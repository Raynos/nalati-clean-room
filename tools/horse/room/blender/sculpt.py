# The horse's flesh over the cage: every muscle mass, bony point, tendon,
# groove and vein, each a hand-placed shape with a height, laid on the
# subdivided cage as a displacement. Two scales:
#   - MASSES move the game mesh itself (the cage subdivided once): the
#     shoulder, the haunch, the jowl, the breast: forms a silhouette shows;
#   - DETAIL is laid on the high mesh only (the cage subdivided four times)
#     and reaches the game mesh as a normal map: tendons, the knee's and the
#     hock's bones, veins, the lids, the lips, skin folds.
# A shape is an ellipsoid (middle, half sizes, turned about x) or a run of
# round bar (points, radius); its height falls off smoothly to nothing at its
# edge; it pushes along the skin's own way out ('n') or along a fixed way.
# All in the game's frame, for his left side (x >= 0); the right is the mirror.
import math

import numpy as np

from anatomy import P3


def ell(c, r, amp, tilt=0.0, way='n', yaw=0.0, power=2.0):
    return dict(kind='ell', c=c, r=r, amp=amp, tilt=tilt, yaw=yaw, way=way, power=power)


def bar(pts, r, amp, way='n', power=2.0):
    return dict(kind='bar', pts=pts, r=r, amp=amp, way=way, power=power)


def side(pts, r, amp, power=2.0):
    """A line drawn on his side as seen from the side: points are (y, z), and it lies on whatever skin faces out
    there (a furrow between two muscles, a rib, the blade's spine)."""
    # wide and shallow: a furrow between muscles under a coat is a soft turn of the light, not a crease
    return dict(kind='bar', pts=pts, r=r * 1.9, amp=amp * 0.8, way='n', power=power, flat=True)


# the head's lean, for shapes that lie along the face
from anatomy import PHI
FACE = math.pi / 2 + PHI  # a shape's own y laid along the face (turned about x from up toward his nose)

MASSES = [
    # ---- the fore hand
    ell((0.215, 1.175, 0.590), (0.13, 0.31, 0.17), 0.040, tilt=math.radians(34), way=(1, 0, 0)),       # the shoulder blade's muscles
    ell((0.195, 1.010, 0.735), (0.10, 0.11, 0.10), 0.030, way=(0.55, 0, 0.83)),                       # the point of the shoulder
    ell((0.240, 1.000, 0.500), (0.10, 0.20, 0.13), 0.042, tilt=math.radians(-18), way=(1, 0, -0.1)),   # the triceps, above the elbow
    ell((0.205, 0.880, 0.440), (0.07, 0.07, 0.06), 0.016, way=(0.3, 0, -1)),                          # the point of the elbow
    ell((0.090, 1.010, 0.770), (0.10, 0.14, 0.10), 0.040, way=(0.15, 0, 1)),                          # the breast
    ell((0.230, 0.930, 0.330), (0.10, 0.15, 0.085), -0.014),                                          # the girth's hollow behind the elbow
    ell((0.230, 0.770, 0.600), (0.06, 0.15, 0.075), 0.028, way=(0.8, 0, 0.6)),                        # the forearm's muscle
    # ---- the barrel and the back
    bar([(0.095, 1.385, -0.34), (0.10, 1.365, 0.0), (0.095, 1.375, 0.30)], 0.10, 0.008),              # the long back muscle
    ell((0.275, 1.170, -0.265), (0.10, 0.14, 0.10), -0.020),                                          # the flank's hollow
    # ---- the quarters
    ell((0.235, 1.130, -0.600), (0.15, 0.31, 0.27), 0.046, way=(1, 0, 0)),                            # the haunch
    ell((0.130, 1.395, -0.530), (0.14, 0.10, 0.24), 0.014),                                           # the croup's roundness
    ell((0.110, 1.090, -0.850), (0.13, 0.26, 0.10), 0.032, way=(0.25, 0, -1)),                        # the buttock, down the back of the thigh
    ell((0.215, 1.290, -0.335), (0.07, 0.07, 0.07), 0.012),                                           # the point of the hip
    ell((0.205, 1.020, -0.380), (0.10, 0.19, 0.10), 0.018, way=(0.3, 0, 1)),                          # the thigh's front
    ell((0.220, 0.895, -0.395), (0.07, 0.09, 0.08), 0.026, way=(0.5, 0, 0.85)),                       # the stifle
    ell((0.240, 0.770, -0.590), (0.05, 0.14, 0.11), 0.028, way=(1, 0, 0)),                            # the gaskin
    # ---- the neck
    ell((0.0, 1.700, 0.735), (0.10, 0.08, 0.27), 0.022, tilt=math.radians(-48)),                      # the crest
    bar([(0.085, 1.10, 0.775), (0.075, 1.36, 0.86), (0.062, 1.58, 0.89)], 0.075, 0.009),             # the long muscle from the poll to the arm
    # ---- the head
    ell(P3(0.135, 0.150, 0.075), (0.055, 0.105, 0.12), 0.024, tilt=FACE, way=(1, 0, 0)),              # the jowl
    ell(P3(0.170, 0.012, 0.080), (0.04, 0.04, 0.05), 0.009),                                          # the brow over the eye
    ell(P3(0.540, 0.060, 0.045), (0.04, 0.05, 0.05), 0.008, way=(1, 0, 0)),                           # the nostril's flare
    ell(P3(0.520, 0.135, 0.0), (0.05, 0.04, 0.05), 0.008),                                            # the chin
    ell(P3(0.330, 0.200, 0.0), (0.045, 0.05, 0.16), -0.012, tilt=PHI),                                # the hollow between the jaw's branches
]

DETAIL = [
    bar([(0.09, 1.10, 0.815), (0.075, 1.36, 0.895), (0.06, 1.55, 0.900)], 0.03, -0.006),              # the jugular groove
    bar([P3(0.225, 0.088, 0.084), P3(0.290, 0.090, 0.074), P3(0.345, 0.090, 0.062)], 0.020, 0.010),
    # the lids: the upper heavy over the eye, the lower fine; the hollow over the eye; the nose's flat side
    bar([P3(0.158, 0.046, 0.093), P3(0.190, 0.020, 0.096), P3(0.224, 0.040, 0.090)], 0.013, 0.007),
    bar([P3(0.164, 0.064, 0.094), P3(0.195, 0.082, 0.094), P3(0.224, 0.066, 0.089)], 0.010, 0.004),
    ell(P3(0.150, 0.018, 0.068), (0.024, 0.024, 0.022), -0.006),
    bar([P3(0.300, 0.045, 0.058), P3(0.380, 0.048, 0.050), P3(0.460, 0.050, 0.046)], 0.022, -0.004),
    # the nostril's wing over its opening, and the lower lip
    bar([P3(0.518, 0.030, 0.050), P3(0.546, 0.018, 0.048), P3(0.572, 0.044, 0.040)], 0.012, 0.006),
    ell(P3(0.545, 0.128, 0.020), (0.03, 0.02, 0.03), 0.005),   # the cheek's ridge under the eye
    # the knee's bones and the tendons behind the cannon
    ell((0.165, 0.475, 0.600), (0.05, 0.05, 0.03), 0.005),
    ell((0.165, 0.480, 0.468), (0.035, 0.04, 0.03), 0.006),
    bar([(0.165, 0.40, 0.492), (0.165, 0.25, 0.490)], 0.016, 0.004),
    bar([(0.198, 0.40, 0.515), (0.198, 0.25, 0.512)], 0.012, -0.003),
    bar([(0.132, 0.40, 0.515), (0.132, 0.25, 0.512)], 0.012, -0.003),
    # the hock: its point, the tendon up to the gaskin and the hollow before it
    ell((0.176, 0.590, -0.832), (0.03, 0.05, 0.03), 0.006),
    bar([(0.176, 0.60, -0.828), (0.182, 0.78, -0.752)], 0.018, 0.006),
    bar([(0.215, 0.62, -0.775), (0.220, 0.74, -0.715)], 0.022, -0.007),
    bar([(0.140, 0.62, -0.775), (0.142, 0.74, -0.715)], 0.022, -0.006),
    bar([(0.175, 0.45, -0.792), (0.175, 0.27, -0.790)], 0.016, 0.004),
    bar([(0.208, 0.45, -0.765), (0.208, 0.27, -0.763)], 0.012, -0.003),
    bar([(0.142, 0.45, -0.765), (0.142, 0.27, -0.763)], 0.012, -0.003),
    # the shoulder: the blade's spine, the furrow before it where the neck sets on, the furrow behind the triceps,
    # and the triceps' own parting
    side([(1.36, 0.47), (1.18, 0.60), (1.03, 0.70)], 0.035, 0.006),
    side([(1.40, 0.56), (1.22, 0.70), (1.08, 0.80)], 0.035, -0.007),
    side([(1.34, 0.36), (1.12, 0.38), (0.92, 0.41)], 0.040, -0.008),
    side([(1.14, 0.46), (0.98, 0.56)], 0.025, -0.005),
    # the last ribs, faint under a good coat
    side([(1.22, -0.12), (1.02, -0.155), (0.86, -0.14)], 0.022, 0.0018),
    side([(1.22, -0.02), (1.02, -0.055), (0.86, -0.04)], 0.022, 0.0018),
    side([(1.22, 0.08), (1.02, 0.045), (0.86, 0.06)], 0.022, 0.0018),
    side([(1.22, 0.18), (1.02, 0.145), (0.86, 0.16)], 0.022, 0.0018),
    # the flank's fold from the hip's point down to the stifle
    side([(1.26, -0.31), (1.08, -0.30), (0.94, -0.33)], 0.035, -0.007),
    # the quarter: the furrow under the croup's muscle, and the one down the back of the thigh
    side([(1.33, -0.50), (1.12, -0.66), (0.92, -0.70)], 0.030, -0.006),
    side([(1.25, -0.74), (1.02, -0.80), (0.82, -0.76)], 0.028, -0.006),
    # the neck: where the crest's muscle parts from the one below it
    side([(1.30, 0.70), (1.55, 0.80), (1.78, 0.89)], 0.030, -0.005),
    # veins: down the face, the forearm and the gaskin
    bar([P3(0.24, 0.11, 0.093), P3(0.33, 0.125, 0.078), P3(0.42, 0.115, 0.064)], 0.006, 0.0022),
    bar([(0.236, 0.84, 0.60), (0.226, 0.72, 0.575), (0.214, 0.60, 0.565)], 0.006, 0.0022),
    bar([(0.262, 0.86, -0.52), (0.240, 0.74, -0.60), (0.226, 0.64, -0.68)], 0.006, 0.0022),
    # the lips' line and the nostril's rim
    bar([P3(0.566, 0.100, 0.0), P3(0.545, 0.105, 0.045), P3(0.470, 0.110, 0.056)], 0.009, -0.009),
    ell(P3(0.547, 0.052, 0.045), (0.018, 0.030, 0.017), -0.024, tilt=PHI),
]


# below the knee and the hock the skin lies on bone and tendon with nothing between: what is there reads hard
for _S in DETAIL:
    _ys = [_S['c'][1]] if _S['kind'] == 'ell' else [p[1] for p in _S['pts']]
    if max(_ys) < 0.8 and not _S.get('flat'):
        _S['amp'] *= 1.8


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
        g = g * np.clip((whole[:, 0] - 0.11) / 0.05, 0, 1) * np.clip((N[:, 0] - 0.15) / 0.3, 0, 1)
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
