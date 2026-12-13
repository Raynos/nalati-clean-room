# The sheep's flesh: what stands out of her measures (anatomy_sheep.py) and what is cut into them. Most of her is
# fleece: the hull is its outside, and here it is broken into locks, big ones that the silhouette shows and small
# ones that reach the game as relief.
import math
import random


def _locks(ell, n, seed, size, amp, y0, y1):
    """Locks of wool scattered over the fleece (the trunk from the rump to the base of the neck, her left side): each
    a lump that hangs, longer down than it is wide, standing out of the hull along the skin's own way."""
    rnd = random.Random(seed)
    out = []
    while len(out) < n:
        z = rnd.uniform(-0.44, 0.40)
        y = rnd.uniform(y0, y1)
        # the trunk's half width there, near enough: widest at the belly, drawn in to the rump and the breast
        w = 0.18 - 0.10 * abs((z + 0.02) / 0.46) ** 2.4
        t = (y - 0.33) / (0.71 - 0.33)
        x = w * math.sin(math.pi * min(1.0, max(0.0, t))) ** 0.6 * rnd.uniform(0.8, 1.0)
        s = size * rnd.uniform(0.7, 1.35)
        hang = rnd.uniform(1.25, 1.9) if y < 0.62 else rnd.uniform(0.8, 1.2)
        out.append(ell((x, y, z), (s * 1.2, s * hang, s), amp * rnd.uniform(0.6, 1.2), tilt=rnd.uniform(-0.35, 0.35)))
    return out


def shapes(ell, bar, side):
    R = math.radians
    MASSES = [
        # ---- the fleece's great forms
        ell((0.150, 0.560, 0.200), (0.080, 0.170, 0.130), 0.016, way=(1, 0, 0.2)),                    # the shoulder's wool
        ell((0.165, 0.500, 0.000), (0.080, 0.150, 0.220), 0.014, way=(1, -0.2, 0)),                   # the barrel's swell
        ell((0.150, 0.570, -0.300), (0.080, 0.150, 0.130), 0.018, way=(1, 0, -0.2)),                  # the rump's cushion of fat
        ell((0.000, 0.700, -0.300), (0.130, 0.050, 0.130), 0.012, way=(0, 1, 0)),                     # and over its top
        ell((0.060, 0.520, 0.360), (0.090, 0.130, 0.050), 0.016, way=(0.2, 0, 1)),                    # the breast's ruff
        ell((0.000, 0.330, 0.000), (0.140, 0.040, 0.300), 0.014, way=(0, -1, 0)),                     # the belly's hanging locks
        # ---- the head: bare bone under short hair
        ell((0.000, 0.800, 0.640), (0.034, 0.022, 0.066), 0.010, way=(0, 1, 0.45)),                   # the arch of the nose
        ell((0.050, 0.812, 0.598), (0.022, 0.016, 0.030), 0.006),                                     # the brow over the eye
        ell((0.052, 0.726, 0.585), (0.022, 0.050, 0.042), 0.005, way=(1, -0.2, 0)),                   # the cheek
        ell((0.054, 0.788, 0.614), (0.016, 0.014, 0.018), -0.005, way=(1, 0, 0.2)),                   # the eye's socket
        ell((0.028, 0.686, 0.720), (0.018, 0.020, 0.026), 0.004, way=(1, 0.1, 0.3)),                  # the lip's pad
        # ---- the legs: fine, the joints the widest places on them
        ell((0.098, 0.300, 0.268), (0.026, 0.060, 0.030), 0.004, way=(0.6, 0, 0.8)),                  # the forearm's muscle
        ell((0.104, 0.340, -0.290), (0.030, 0.070, 0.050), 0.006, way=(1, 0, 0)),                     # the gaskin
    ]
    # the big locks: they break the fleece's outline
    MASSES += _locks(ell, 54, 11, 0.056, 0.026, 0.36, 0.70)
    DETAIL = [
        # the upper lip's edge and the cleft down its middle; the nostril
        bar([(0.048, 0.656, 0.640), (0.038, 0.660, 0.688), (0.025, 0.654, 0.732)], 0.008, 0.003),
        bar([(0.0, 0.678, 0.748), (0.0, 0.654, 0.744)], 0.006, -0.004),
        bar([(0.012, 0.698, 0.744), (0.019, 0.686, 0.736)], 0.006, -0.004),
        # the tear groove before the eye
        bar([(0.048, 0.774, 0.632), (0.042, 0.754, 0.660)], 0.007, -0.003),
        # the elbow's point; the knee's bone; the hock's point and its tendon
        ell((0.100, 0.372, 0.212), (0.022, 0.028, 0.020), 0.005, way=(0.2, 0, -1)),
        ell((0.098, 0.215, 0.290), (0.014, 0.018, 0.010), 0.003, way=(0, 0, 1)),
        bar([(0.100, 0.240, -0.388), (0.101, 0.330, -0.372)], 0.011, 0.005),
        bar([(0.118, 0.252, -0.360), (0.119, 0.320, -0.340)], 0.012, -0.004),
    ]
    # the small locks: the fleece's grain, as relief
    DETAIL += _locks(ell, 150, 29, 0.026, 0.009, 0.34, 0.72)
    # the partings between locks: grooves that run down the fleece
    rnd = random.Random(5)
    for k in range(26):
        z = -0.42 + 0.80 * (k + rnd.uniform(0.1, 0.9)) / 26
        top, low = rnd.uniform(0.60, 0.70), rnd.uniform(0.36, 0.48)
        lean = rnd.uniform(-0.03, 0.03)
        DETAIL.append(side([(top, z), ((top + low) / 2, z + lean), (low, z + lean * 2)], 0.012, -0.006))
    # the cleft of each foot, fore and hind
    for z0, z1, x0 in ((0.310, 0.284, 0.098), (-0.300, -0.326, 0.100)):
        DETAIL.append(bar([(x0, 0.060, z1), (x0, 0.030, (z0 + z1) / 2), (x0, 0.004, z0 + 0.003)], 0.006, -0.006))
    return MASSES, DETAIL
