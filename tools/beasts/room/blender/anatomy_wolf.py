# The wolf's measures: every number his body is built from, in the game's
# frame (metres; +z his nose, +x his left, y up, the ground at y = 0).
# Nothing here needs Blender.
#
# A grey wolf of the Tian Shan, a grown dog wolf 0.80 m at the withers.
# The measures were taken off real photographs of wolves standing side-on
# and three-quarter on (the reference folder, never the repo): he is as long
# from the breast to the buttock as he is high, his elbow stands at half his
# height, his chest is deep and narrow, his loin is tucked, and his head is a
# third of a metre from the nose to the back of the skull.
#
# The trunk, neck and head are one run of stations from the buttocks to the
# nose. A station is a line across him in his middle plane from A (his top
# line) to B (his under line), a half width, the share of the way from B to A
# at which he is widest, and how square the upper and lower halves are (2 is
# an ellipse). From the corner of the mouth forward B is the edge of the upper
# lip: the lower jaw is a part of its own (parts.py), so the mouth opens.
# A leg is a run of level rings from the upper arm or the thigh down to the
# sole: its front and back, its middle and its half widths (outer, inner).
NAME = 'wolf'

# ---------------------------------------------------------------- the skeleton
# The bones' names and order are order 2.9's (src/actors/beast-body.ts moves them by name); their places are his.
SKELETON = dict(
    name='wolf',
    about='The wolf: 32 bones. Metres; +z his nose, +x his left, y up, the ground at y = 0. A bone turns about its head.',
    bones=[
        dict(name='root', parent=None, head=[0, 0.60, 0.0]),
        dict(name='spine2', parent='root', head=[0, 0.665, 0.0]),
        dict(name='spine1', parent='spine2', head=[0, 0.675, -0.17]),
        dict(name='spine3', parent='spine2', head=[0, 0.675, 0.17]),
        dict(name='neck1', parent='spine3', head=[0, 0.705, 0.37]),
        dict(name='neck2', parent='neck1', head=[0, 0.785, 0.48]),
        dict(name='head', parent='neck2', head=[0, 0.85, 0.575]),
        dict(name='jaw', parent='head', head=[0, 0.800, 0.625]),
        dict(name='ear_L', parent='head', head=[0.05, 0.938, 0.605]),
        dict(name='ear_R', parent='head', head=[-0.05, 0.938, 0.605]),
        dict(name='blade_L', parent='spine3', head=[0.06, 0.765, 0.25]),
        dict(name='blade_R', parent='spine3', head=[-0.06, 0.765, 0.25]),
        dict(name='tail1', parent='spine1', head=[0, 0.725, -0.335]),
        dict(name='tail2', parent='tail1', head=[0, 0.625, -0.395]),
        dict(name='tail3', parent='tail2', head=[0, 0.505, -0.425]),
        dict(name='tail4', parent='tail3', head=[0, 0.385, -0.435]),

        dict(name='upper_f_L', parent='spine3', head=[0.085, 0.560, 0.400]),
        dict(name='lower_f_L', parent='upper_f_L', head=[0.090, 0.400, 0.275]),
        dict(name='cannon_f_L', parent='lower_f_L', head=[0.085, 0.165, 0.292]),
        dict(name='foot_f_L', parent='cannon_f_L', head=[0.085, 0.050, 0.296]),
        dict(name='upper_f_R', parent='spine3', head=[-0.085, 0.560, 0.400]),
        dict(name='lower_f_R', parent='upper_f_R', head=[-0.090, 0.400, 0.275]),
        dict(name='cannon_f_R', parent='lower_f_R', head=[-0.085, 0.165, 0.292]),
        dict(name='foot_f_R', parent='cannon_f_R', head=[-0.085, 0.050, 0.296]),

        dict(name='upper_h_L', parent='spine1', head=[0.080, 0.625, -0.250]),
        dict(name='lower_h_L', parent='upper_h_L', head=[0.095, 0.410, -0.130]),
        dict(name='cannon_h_L', parent='lower_h_L', head=[0.090, 0.180, -0.302]),
        dict(name='foot_h_L', parent='cannon_h_L', head=[0.090, 0.050, -0.300]),
        dict(name='upper_h_R', parent='spine1', head=[-0.080, 0.625, -0.250]),
        dict(name='lower_h_R', parent='upper_h_R', head=[-0.095, 0.410, -0.130]),
        dict(name='cannon_h_R', parent='lower_h_R', head=[-0.090, 0.180, -0.302]),
        dict(name='foot_h_R', parent='cannon_h_R', head=[-0.090, 0.050, -0.300]),
    ],
    # a bone with no child ends here
    tails=dict(tail4=[0, 0.255, -0.43], jaw=[0, 0.765, 0.85], head=[0, 0.80, 0.87], ear_L=[0.075, 1.052, 0.60], ear_R=[-0.075, 1.052, 0.60],
               blade_L=[0.085, 0.60, 0.36], blade_R=[-0.085, 0.60, 0.36],
               foot_f_L=[0.085, 0.012, 0.36], foot_f_R=[-0.085, 0.012, 0.36], foot_h_L=[0.09, 0.012, -0.245], foot_h_R=[-0.09, 0.012, -0.245]),
    marks=dict(
        about='sole: the middle of each paw on the ground, as z; eye: where he looks from; height: the withers.',
        soleFore=0.314, soleHind=-0.284, eye=[0, 0.872, 0.722], height=0.80, length=1.72),
)

# ---------------------------------------------------------------- trunk, neck, head
# A (y, z), B (y, z), half width, widest at, squareness above, below
HULL = [
    # the buttocks close under the root of the tail
    ((0.690, -0.362), (0.560, -0.360), 0.036, 0.50, 2.0, 2.0),
    ((0.736, -0.330), (0.468, -0.332), 0.084, 0.55, 2.1, 2.0),   # 1: the hind leg's opening begins
    ((0.778, -0.230), (0.432, -0.220), 0.108, 0.56, 2.2, 2.0),
    ((0.792, -0.118), (0.470, -0.100), 0.102, 0.54, 2.2, 2.0),   # 3: and ends
    ((0.786, -0.030), (0.505, -0.030), 0.086, 0.52, 2.1, 2.1),   # the loin: tucked
    ((0.782, 0.060), (0.455, 0.060), 0.106, 0.50, 2.1, 2.2),     # the last ribs
    ((0.782, 0.140), (0.388, 0.140), 0.118, 0.50, 2.1, 2.3),     # the ribs at their widest
    ((0.796, 0.220), (0.375, 0.222), 0.116, 0.50, 2.0, 2.3),     # 7: the brisket at its deepest; the fore leg's opening begins
    ((0.812, 0.300), (0.395, 0.322), 0.108, 0.50, 1.9, 2.2),     # the withers
    ((0.812, 0.372), (0.472, 0.424), 0.096, 0.50, 1.8, 2.1),     # 9: and ends; the breast
    # the neck: nape and throat
    ((0.835, 0.432), (0.515, 0.468), 0.104, 0.48, 1.9, 2.0),
    ((0.875, 0.492), (0.590, 0.522), 0.096, 0.48, 1.9, 2.0),
    # the head
    # A wolf's head is a wedge: deep and broad at the cheeks, the forehead falling to the stop before the eyes, and
    # from there a muzzle half as deep that narrows all the way to the nose.
    ((0.930, 0.556), (0.685, 0.582), 0.086, 0.55, 2.0, 2.0),     # 12: the back of the skull; the ear stands on the next span
    ((0.953, 0.628), (0.720, 0.650), 0.092, 0.50, 2.3, 2.1),     # 13: the cheek bones at their widest
    ((0.932, 0.694), (0.750, 0.700), 0.076, 0.56, 2.4, 2.4),     # 14: the forehead over the eyes; the mouth's corner is under them
    ((0.904, 0.730), (0.765, 0.726), 0.064, 0.54, 2.4, 2.6),     # 15: the brow's front: the eyes look out from under it
    ((0.858, 0.760), (0.776, 0.752), 0.047, 0.50, 2.3, 3.0),     # 16: the foot of the stop: the muzzle begins, and the eyes look forward past it
    ((0.843, 0.808), (0.779, 0.806), 0.039, 0.50, 2.3, 3.0),
    ((0.828, 0.856), (0.788, 0.848), 0.031, 0.50, 2.4, 2.6),     # the muzzle's end, its lip under and behind the nose: a cap closes it
]
HIND_HOLE = (1, 3)
FORE_HOLE = (7, 9)
THROAT = 12
# round the section a ring has HALF + 1 points a side, from A (0) to B (HALF); a leg opens between these
HALF = 8
HOLE_J = (4, 7)
# how far the ends are closed past their last station (buttocks, nose), and how far a leg's rim stands out of the
# trunk's own section (to his side, forward, back): fore, hind
CAPS = (-0.008, 0.006)
SETOUT = dict(fore=(0.012, 0.012, -0.004), hind=(0.014, 0.004, -0.006))
# the collar's place on the leg's sheet: how far above the first ring the rim is taken to be
RIM_UP = 0.07
LEG_GROW = 1.0

# ---------------------------------------------------------------- legs (the left; the right is its mirror)
# y, front z, back z, middle x, half width outer, inner, squareness
FORE = [
    (0.462, 0.402, 0.214, 0.088, 0.044, 0.040, 2.0),   # the collar: the upper arm, between the trunk and the elbow
    (0.405, 0.346, 0.224, 0.088, 0.036, 0.032, 2.0),   # the elbow's level, its point behind
    (0.360, 0.336, 0.244, 0.087, 0.031, 0.028, 2.0),
    (0.300, 0.329, 0.255, 0.086, 0.028, 0.026, 2.0),   # the forearm
    (0.240, 0.323, 0.262, 0.085, 0.0255, 0.024, 2.0),
    (0.195, 0.321, 0.265, 0.085, 0.0245, 0.023, 2.1),
    (0.168, 0.323, 0.261, 0.085, 0.026, 0.025, 2.3),   # the wrist, its pad behind
    (0.145, 0.321, 0.264, 0.085, 0.025, 0.024, 2.3),
    (0.115, 0.319, 0.272, 0.085, 0.023, 0.022, 2.2),   # the pastern
    (0.085, 0.321, 0.274, 0.085, 0.023, 0.022, 2.2),
    (0.062, 0.328, 0.270, 0.085, 0.027, 0.026, 2.2),   # the paw begins
    (0.040, 0.344, 0.266, 0.085, 0.036, 0.034, 2.3),   # the toes, forward
    (0.018, 0.360, 0.268, 0.085, 0.041, 0.039, 2.5),
    (0.004, 0.357, 0.272, 0.085, 0.039, 0.037, 2.5),   # the sole
]
HIND = [
    (0.470, -0.066, -0.336, 0.092, 0.050, 0.044, 2.0),  # the collar: the thigh over the stifle
    (0.415, -0.082, -0.322, 0.094, 0.042, 0.036, 2.0),  # the stifle's level
    (0.360, -0.124, -0.306, 0.093, 0.035, 0.031, 2.0),  # the gaskin
    (0.300, -0.180, -0.300, 0.092, 0.029, 0.027, 2.0),
    (0.245, -0.235, -0.305, 0.091, 0.0255, 0.024, 2.1),
    (0.205, -0.262, -0.322, 0.090, 0.024, 0.023, 2.2),  # the tendon to the hock's point
    (0.180, -0.272, -0.336, 0.090, 0.025, 0.024, 2.3),  # the hock, its point behind
    (0.155, -0.276, -0.329, 0.090, 0.024, 0.023, 2.3),
    (0.120, -0.279, -0.320, 0.090, 0.0215, 0.0205, 2.2),  # the hind pastern
    (0.085, -0.279, -0.318, 0.090, 0.0215, 0.0205, 2.2),
    (0.062, -0.274, -0.322, 0.090, 0.025, 0.024, 2.2),  # the paw begins
    (0.040, -0.258, -0.325, 0.090, 0.033, 0.031, 2.3),
    (0.018, -0.246, -0.322, 0.090, 0.037, 0.035, 2.5),
    (0.004, -0.249, -0.318, 0.090, 0.035, 0.033, 2.5),
]



def _stout(rows, deep, wide, paw):
    """The legs below the collar as a wolf's are under their coat (the measures above are the bone and sinew): each
    ring deeper fore and aft and wider about its own middle, and the paw (the last four rings) by its own share."""
    out = [rows[0]]
    for i, (y, f, b, x, wo, wi, sq) in enumerate(rows[1:], 1):
        k = paw if i >= len(rows) - 4 else 1.0
        m, h = (f + b) / 2, (f - b) / 2
        out.append((y, m + h * deep * k, m - h * deep * k, x, wo * wide * k, wi * wide * k, sq))
    return out


FORE = _stout(FORE, 1.18, 1.26, 0.92)
HIND = _stout(HIND, 1.12, 1.24, 0.94)

# ---------------------------------------------------------------- small parts
# the ear: where it stands, how long, which way it leans; rings of (height up it, half width across, half depth fore and aft)
EAR = dict(base=(0.056, 0.932, 0.598), length=0.106, lean=(0.20, 1.0, 0.0),
           rings=((0.010, 0.034, 0.022), (0.040, 0.029, 0.015), (0.072, 0.018, 0.009), (0.096, 0.007, 0.0045)))
EYE = dict(at=(0.040, 0.872, 0.740), r=0.0120)
# the nose's leather stands off the muzzle's end, its top level with the bridge
NOSE = dict(at=(0.0, 0.812, 0.863), r=(0.0200, 0.0165, 0.0170))
# the lower jaw, a part of its own: stations of (z, top y, bottom y, half width) from inside the cheek to the chin.
# It is narrower than the muzzle over it (the upper lips hang past it) and its chin stops short of the nose.
JAW = [
    (0.668, 0.776, 0.742, 0.035),
    (0.705, 0.781, 0.745, 0.038),
    (0.752, 0.786, 0.753, 0.035),
    (0.800, 0.788, 0.765, 0.027),
    (0.836, 0.790, 0.775, 0.019),
]
# the tail under its brush: (y, z) down its middle, and its radius there
TAIL = [((0.722, -0.345), 0.030), ((0.672, -0.378), 0.040), ((0.585, -0.412), 0.048), ((0.480, -0.432), 0.049),
        ((0.375, -0.440), 0.042), ((0.300, -0.438), 0.030), ((0.252, -0.432), 0.012)]


def lerp(a, b, t):
    return a + (b - a) * t


def sstep(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)
