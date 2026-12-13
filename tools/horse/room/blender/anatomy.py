# The horse's measures: every number his body is built from, in the game's
# own frame (metres; +z his nose, +x his left, y up, the ground at y = 0).
# blender/build.py turns them into a quad cage; nothing here needs Blender.
#
# The trunk, neck and head are one run of stations from the buttocks to the
# lips. A station is a line across him in his middle plane from A (his top
# line: croup, back, withers, crest, poll, forehead, nose) to B (his under
# line: belly, breast, throat, jaw, chin), a half width, the share of the
# way from B to A at which he is widest, and how square the upper and lower
# halves are (2 is an ellipse). A leg is a run of level rings from the
# gaskin or the forearm down to the coronet: its front and back, its middle
# and its half widths (outer, inner).
#
# The skeleton's joints (skeleton.json) are fixed: the body is drawn on them.
import math

# ---------------------------------------------------------------- the head's own frame
# The face runs PHI below level from the poll. P(a, b): a metres down the face from the poll, b metres below the
# line of the face (toward the jaw).
PHI = math.radians(44)
POLL = (1.885, 1.015)
_H = (-math.sin(PHI), math.cos(PHI))
_N = (math.cos(PHI), math.sin(PHI))


def P(a, b):
    return (POLL[0] + a * _H[0] - b * _N[0], POLL[1] + a * _H[1] - b * _N[1])


def P3(a, b, x):
    y, z = P(a, b)
    return (x, y, z)


# ---------------------------------------------------------------- trunk, neck, head
# A (y, z), B (y, z), half width, widest at, squareness above, below
HULL = [
    # the buttocks close under the dock
    ((1.305, -0.885), (1.150, -0.890), 0.080, 0.50, 2.0, 2.0),
    ((1.372, -0.846), (1.085, -0.858), 0.188, 0.55, 2.1, 2.0),   # 1: the hind leg's opening begins
    ((1.445, -0.600), (1.000, -0.600), 0.285, 0.58, 2.3, 2.0),
    ((1.448, -0.360), (0.900, -0.360), 0.292, 0.54, 2.3, 2.1),   # 3: and ends
    ((1.415, -0.220), (0.790, -0.220), 0.305, 0.50, 2.2, 2.3),
    ((1.388, -0.080), (0.735, -0.080), 0.328, 0.50, 2.2, 2.4),
    ((1.372, 0.060), (0.712, 0.060), 0.336, 0.50, 2.2, 2.4),
    ((1.372, 0.190), (0.712, 0.190), 0.328, 0.50, 2.1, 2.4),
    ((1.390, 0.300), (0.725, 0.300), 0.306, 0.50, 1.95, 2.3),
    ((1.426, 0.400), (0.748, 0.405), 0.278, 0.50, 1.8, 2.2),     # 9: the fore leg's opening begins
    ((1.450, 0.495), (0.800, 0.552), 0.246, 0.50, 1.7, 2.1),
    ((1.495, 0.560), (0.890, 0.712), 0.222, 0.48, 1.7, 2.1),     # 11: and ends
    # the neck: crest and under line
    ((1.572, 0.600), (0.950, 0.842), 0.206, 0.45, 1.75, 2.0),
    ((1.682, 0.640), (1.068, 0.918), 0.174, 0.42, 1.8, 2.0),
    ((1.768, 0.698), (1.215, 0.952), 0.144, 0.42, 1.8, 2.0),
    ((1.828, 0.770), (1.368, 0.952), 0.120, 0.42, 1.85, 2.0),
    ((1.860, 0.848), (1.508, 0.930), 0.099, 0.44, 1.9, 2.0),
    ((1.874, 0.928), (1.614, 0.904), 0.085, 0.50, 2.0, 2.0),     # 17: the throat latch, just behind the poll
    # the head
    (P(0.020, -0.004), P(0.135, 0.265), 0.100, 0.70, 2.5, 1.9),  # 18: the poll, and the jowl's lowest
    (P(0.100, -0.012), P(0.210, 0.268), 0.117, 0.70, 2.6, 1.9),
    (P(0.200, -0.008), P(0.290, 0.240), 0.112, 0.68, 2.6, 1.9),  # the eye lies between this and the last
    (P(0.300, 0.000), P(0.355, 0.186), 0.080, 0.64, 2.5, 2.0),
    (P(0.390, 0.005), P(0.425, 0.160), 0.070, 0.58, 2.4, 2.1),
    (P(0.465, 0.010), P(0.485, 0.152), 0.066, 0.55, 2.4, 2.2),
    (P(0.525, 0.012), P(0.535, 0.154), 0.072, 0.54, 2.4, 2.3),
    (P(0.568, 0.030), P(0.565, 0.142), 0.062, 0.52, 2.3, 2.3),   # the lips: a cap closes it
]
HIND_HOLE = (1, 3)
FORE_HOLE = (9, 11)
THROAT = 17
POLL_ST = 18
# round the section a ring has HALF + 1 points a side, from A (0) to B (HALF); a leg opens between these
HALF = 8
HOLE_J = (4, 7)

# ---------------------------------------------------------------- legs (the left; the right is its mirror)
# y, front z, back z, middle x, half width outer, inner, squareness
FORE = [
    (0.965, 0.712, 0.398, 0.178, 0.094, 0.090, 2.0),   # the collar: the upper arm, between the trunk and the elbow
    (0.865, 0.676, 0.410, 0.177, 0.084, 0.074, 2.0),   # the elbow's level
    (0.790, 0.644, 0.432, 0.174, 0.072, 0.062, 2.0),
    (0.700, 0.618, 0.448, 0.171, 0.060, 0.053, 2.0),
    (0.610, 0.600, 0.462, 0.168, 0.050, 0.046, 2.0),
    (0.535, 0.592, 0.470, 0.166, 0.046, 0.043, 2.1),
    (0.495, 0.598, 0.464, 0.165, 0.050, 0.047, 2.4),   # the knee
    (0.455, 0.598, 0.466, 0.165, 0.050, 0.047, 2.5),
    (0.420, 0.586, 0.478, 0.165, 0.042, 0.040, 2.3),
    (0.375, 0.572, 0.488, 0.165, 0.032, 0.031, 2.2),   # the cannon
    (0.290, 0.568, 0.492, 0.165, 0.030, 0.030, 2.2),
    (0.245, 0.572, 0.486, 0.165, 0.033, 0.033, 2.1),
    (0.215, 0.580, 0.472, 0.165, 0.040, 0.040, 2.0),   # the fetlock
    (0.185, 0.588, 0.478, 0.165, 0.040, 0.040, 2.0),
    (0.155, 0.602, 0.506, 0.165, 0.034, 0.034, 2.0),   # the pastern
    (0.118, 0.630, 0.538, 0.165, 0.035, 0.035, 2.0),
    (0.090, 0.654, 0.561, 0.165, 0.042, 0.042, 2.0),   # the coronet
    (0.066, 0.667, 0.574, 0.165, 0.046, 0.046, 2.0),
]
HIND = [
    (1.020, -0.325, -0.852, 0.190, 0.112, 0.096, 2.0),  # the collar: the thigh over the stifle
    (0.890, -0.360, -0.812, 0.192, 0.096, 0.078, 2.0),  # the stifle's level
    (0.815, -0.395, -0.776, 0.189, 0.080, 0.066, 2.0),
    (0.740, -0.468, -0.766, 0.186, 0.066, 0.056, 2.0),
    (0.665, -0.555, -0.782, 0.182, 0.054, 0.048, 2.0),
    (0.610, -0.616, -0.804, 0.179, 0.048, 0.045, 2.1),
    (0.575, -0.648, -0.830, 0.177, 0.050, 0.046, 2.3),  # the hock, its point behind
    (0.535, -0.674, -0.824, 0.175, 0.051, 0.047, 2.4),
    (0.495, -0.696, -0.806, 0.175, 0.045, 0.042, 2.3),
    (0.440, -0.708, -0.794, 0.175, 0.035, 0.034, 2.2),  # the cannon
    (0.310, -0.710, -0.790, 0.175, 0.032, 0.032, 2.2),
    (0.255, -0.706, -0.794, 0.175, 0.035, 0.035, 2.1),
    (0.225, -0.698, -0.806, 0.175, 0.042, 0.042, 2.0),  # the fetlock
    (0.195, -0.692, -0.803, 0.175, 0.042, 0.042, 2.0),
    (0.162, -0.678, -0.776, 0.175, 0.036, 0.036, 2.0),  # the pastern
    (0.124, -0.648, -0.742, 0.175, 0.036, 0.036, 2.0),
    (0.094, -0.624, -0.716, 0.175, 0.043, 0.043, 2.0),  # the coronet
    (0.068, -0.609, -0.702, 0.175, 0.047, 0.047, 2.0),
]

# ---------------------------------------------------------------- small parts
EAR = dict(base=(0.062, 1.872, 0.985), length=0.150, lean=(0.22, 1.0, 0.02),
           rings=((0.022, 0.028, 0.032), (0.062, 0.035, 0.030), (0.105, 0.026, 0.020), (0.136, 0.012, 0.010)))
EYE = dict(at=P3(0.192, 0.052, 0.0955), r=0.0235)
NOSTRIL = P3(0.545, 0.052, 0.040)


def lerp(a, b, t):
    return a + (b - a) * t


def sstep(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


def hull_point(st, t, off=0.0):
    """The point of a station's section at angle t (0 at A, pi at B, his left side between)."""
    (ay, az), (by, bz), w, q, ea, eb = st
    uy, uz = ay - by, az - bz
    L = math.hypot(uy, uz)
    cu, cv = math.sin(t), math.cos(t)
    b = L * (1 - q) if cv >= 0 else L * q
    e = ea if cv >= 0 else eb
    R = 1.0 / (abs(cu / w) ** e + abs(cv / b) ** e) ** (1.0 / e) + off
    return (cu * R, by + q * uy + uy / L * cv * R, bz + q * uz + uz / L * cv * R)


# a steppe horse's legs are short and stout: every ring of the tables, this much thicker
LEG_GROW = 1.13


def leg_point(row, a, grow=1.0):
    """The point of a leg's ring at angle a (0 its front, a quarter turn his outer side)."""
    y, zf, zb, xc, wo, wi, e = row
    grow = grow * LEG_GROW
    rz, zc = (zf - zb) / 2 * grow, (zf + zb) / 2
    cu, cv = math.sin(a), math.cos(a)
    w = (wo if cu >= 0 else wi) * grow
    R = 1.0 / (abs(cu / w) ** e + abs(cv / rz) ** e) ** (1.0 / e)
    return (xc + cu * R, y, zc + cv * R)
