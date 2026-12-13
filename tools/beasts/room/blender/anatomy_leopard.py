# The leopard's measures: every number his body is built from, in the game's
# frame (metres; +z his nose, +x his left, y up, the ground at y = 0).
# Nothing here needs Blender.
#
# A snow leopard of the crags, a big male drawn a fifth over life as the
# game's leopards are: 0.72 m at the shoulder. He is long and low: the back is
# level and the rump a little the higher, the chest deep, the legs short and
# thick with paws broad as a hand. The head is short, broad and domed, with
# small round ears set wide and a short deep muzzle. The tail is as long as
# the body and as thick as his fore leg. The reference set has no photograph
# of a snow leopard yet: the measures are what the animal is known to be, not
# taken off a picture.
#
# The stations, the legs' rings and the small parts are laid out as the wolf's
# are (anatomy_wolf.py says what each number is). The bones' names and order
# are the wolf's, so src/actors/beast-body.ts moves him by the same names.
NAME = 'leopard'

SKELETON = dict(
    name='leopard',
    about='The leopard: 32 bones. Metres; +z his nose, +x his left, y up, the ground at y = 0. A bone turns about its head.',
    bones=[
        dict(name='root', parent=None, head=[0, 0.56, 0.0]),
        dict(name='spine2', parent='root', head=[0, 0.615, 0.0]),
        dict(name='spine1', parent='spine2', head=[0, 0.625, -0.17]),
        dict(name='spine3', parent='spine2', head=[0, 0.62, 0.17]),
        dict(name='neck1', parent='spine3', head=[0, 0.64, 0.38]),
        dict(name='neck2', parent='neck1', head=[0, 0.70, 0.48]),
        dict(name='head', parent='neck2', head=[0, 0.745, 0.585]),
        dict(name='jaw', parent='head', head=[0, 0.700, 0.635]),
        dict(name='ear_L', parent='head', head=[0.068, 0.842, 0.632]),
        dict(name='ear_R', parent='head', head=[-0.068, 0.842, 0.632]),
        dict(name='blade_L', parent='spine3', head=[0.065, 0.685, 0.27]),
        dict(name='blade_R', parent='spine3', head=[-0.065, 0.685, 0.27]),
        dict(name='tail1', parent='spine1', head=[0, 0.672, -0.505]),
        dict(name='tail2', parent='tail1', head=[0, 0.575, -0.725]),
        dict(name='tail3', parent='tail2', head=[0, 0.455, -0.925]),
        dict(name='tail4', parent='tail3', head=[0, 0.402, -1.130]),

        dict(name='upper_f_L', parent='spine3', head=[0.098, 0.525, 0.405]),
        dict(name='lower_f_L', parent='upper_f_L', head=[0.102, 0.375, 0.275]),
        dict(name='cannon_f_L', parent='lower_f_L', head=[0.098, 0.152, 0.305]),
        dict(name='foot_f_L', parent='cannon_f_L', head=[0.098, 0.050, 0.310]),
        dict(name='upper_f_R', parent='spine3', head=[-0.098, 0.525, 0.405]),
        dict(name='lower_f_R', parent='upper_f_R', head=[-0.102, 0.375, 0.275]),
        dict(name='cannon_f_R', parent='lower_f_R', head=[-0.098, 0.152, 0.305]),
        dict(name='foot_f_R', parent='cannon_f_R', head=[-0.098, 0.050, 0.310]),

        dict(name='upper_h_L', parent='spine1', head=[0.095, 0.605, -0.335]),
        dict(name='lower_h_L', parent='upper_h_L', head=[0.110, 0.405, -0.205]),
        dict(name='cannon_h_L', parent='lower_h_L', head=[0.105, 0.190, -0.400]),
        dict(name='foot_h_L', parent='cannon_h_L', head=[0.105, 0.050, -0.392]),
        dict(name='upper_h_R', parent='spine1', head=[-0.095, 0.605, -0.335]),
        dict(name='lower_h_R', parent='upper_h_R', head=[-0.110, 0.405, -0.205]),
        dict(name='cannon_h_R', parent='lower_h_R', head=[-0.105, 0.190, -0.400]),
        dict(name='foot_h_R', parent='cannon_h_R', head=[-0.105, 0.050, -0.392]),
    ],
    tails=dict(tail4=[0, 0.455, -1.345], jaw=[0, 0.672, 0.785], head=[0, 0.750, 0.805], ear_L=[0.092, 0.910, 0.624], ear_R=[-0.092, 0.910, 0.624],
               blade_L=[0.095, 0.55, 0.37], blade_R=[-0.095, 0.55, 0.37],
               foot_f_L=[0.098, 0.012, 0.385], foot_f_R=[-0.098, 0.012, 0.385], foot_h_L=[0.105, 0.012, -0.33], foot_h_R=[-0.105, 0.012, -0.33]),
    marks=dict(
        about='sole: the middle of each paw on the ground, as z; eye: where he looks from; height: the withers.',
        soleFore=0.335, soleHind=-0.378, eye=[0, 0.800, 0.722], height=0.725, length=2.15),
)

# ---------------------------------------------------------------- trunk, neck, head
# A (y, z), B (y, z), half width, widest at, squareness above, below
HULL = [
    # the buttocks close under the root of the tail
    ((0.668, -0.535), (0.500, -0.530), 0.045, 0.50, 2.0, 2.0),
    ((0.718, -0.490), (0.420, -0.490), 0.104, 0.55, 2.1, 2.0),   # 1: the hind leg's opening begins
    ((0.738, -0.350), (0.388, -0.340), 0.134, 0.56, 2.2, 2.0),   # the haunch
    ((0.736, -0.205), (0.408, -0.195), 0.130, 0.54, 2.2, 2.0),   # 3: and ends
    ((0.718, -0.100), (0.372, -0.100), 0.126, 0.52, 2.1, 2.1),   # the loin
    ((0.708, 0.020), (0.346, 0.020), 0.136, 0.50, 2.1, 2.2),     # the last ribs
    ((0.706, 0.130), (0.332, 0.130), 0.142, 0.50, 2.1, 2.3),     # the ribs at their widest
    ((0.714, 0.220), (0.322, 0.225), 0.140, 0.50, 2.0, 2.3),     # 7: the brisket at its deepest; the fore leg's opening begins
    ((0.725, 0.310), (0.340, 0.330), 0.132, 0.50, 1.9, 2.2),     # the withers
    ((0.728, 0.390), (0.420, 0.435), 0.120, 0.50, 1.9, 2.1),     # 9: and ends; the breast
    # the neck: short and thick
    ((0.750, 0.455), (0.470, 0.485), 0.116, 0.50, 2.0, 2.0),
    ((0.786, 0.520), (0.545, 0.545), 0.106, 0.50, 2.0, 2.0),
    # the head: short, broad and domed
    ((0.822, 0.575), (0.610, 0.600), 0.100, 0.52, 2.1, 2.0),     # 12: the back of the skull; the ear stands on the next span
    ((0.848, 0.636), (0.636, 0.650), 0.104, 0.50, 2.2, 2.1),     # 13: the dome's top; the cheeks at their widest
    ((0.846, 0.690), (0.656, 0.696), 0.094, 0.54, 2.3, 2.3),     # 14: the brow, as high as the dome; the mouth's corner is under it
    ((0.818, 0.728), (0.672, 0.728), 0.074, 0.54, 2.3, 2.6),     # 15: the eyes look forward past the root of the nose
    ((0.780, 0.760), (0.680, 0.758), 0.058, 0.50, 2.4, 2.8),     # 16: the muzzle: short, deep and broad, its pads full
    ((0.756, 0.790), (0.688, 0.786), 0.048, 0.50, 2.5, 2.6),     # the muzzle's end: a cap closes it
]
HIND_HOLE = (1, 3)
FORE_HOLE = (7, 9)
THROAT = 12
HALF = 8
HOLE_J = (4, 7)
CAPS = (-0.008, 0.006)
SETOUT = dict(fore=(0.014, 0.012, -0.004), hind=(0.016, 0.004, -0.006))
RIM_UP = 0.07
LEG_GROW = 1.0

# ---------------------------------------------------------------- legs (the left; the right is its mirror)
# y, front z, back z, middle x, half width outer, inner, squareness
FORE = [
    (0.430, 0.425, 0.215, 0.100, 0.060, 0.052, 2.0),   # the collar: the upper arm, between the trunk and the elbow
    (0.375, 0.380, 0.232, 0.100, 0.050, 0.044, 2.0),   # the elbow's level, its point behind
    (0.330, 0.366, 0.250, 0.100, 0.044, 0.040, 2.0),
    (0.275, 0.358, 0.262, 0.099, 0.040, 0.037, 2.0),   # the forearm: thick to the wrist
    (0.220, 0.352, 0.268, 0.098, 0.037, 0.035, 2.0),
    (0.180, 0.350, 0.270, 0.098, 0.036, 0.034, 2.1),
    (0.152, 0.352, 0.266, 0.098, 0.037, 0.035, 2.3),   # the wrist
    (0.130, 0.350, 0.270, 0.098, 0.036, 0.034, 2.3),
    (0.105, 0.350, 0.274, 0.098, 0.035, 0.033, 2.2),   # the pastern
    (0.080, 0.354, 0.274, 0.098, 0.036, 0.034, 2.2),
    (0.058, 0.364, 0.270, 0.098, 0.041, 0.039, 2.2),   # the paw begins
    (0.038, 0.384, 0.266, 0.098, 0.050, 0.048, 2.3),   # the toes, forward: a paw as broad as a hand
    (0.017, 0.400, 0.268, 0.098, 0.055, 0.052, 2.5),
    (0.004, 0.380, 0.286, 0.098, 0.036, 0.034, 2.2),   # the sole, rounded under
]
HIND = [
    (0.455, -0.150, -0.470, 0.105, 0.066, 0.056, 2.0),  # the collar: the thigh over the stifle
    (0.400, -0.160, -0.455, 0.107, 0.056, 0.048, 2.0),  # the stifle's level
    (0.345, -0.202, -0.435, 0.107, 0.048, 0.043, 2.0),  # the gaskin
    (0.290, -0.262, -0.418, 0.106, 0.042, 0.039, 2.0),
    (0.245, -0.315, -0.418, 0.105, 0.038, 0.036, 2.1),
    (0.212, -0.345, -0.428, 0.105, 0.036, 0.034, 2.2),  # the tendon to the hock's point
    (0.190, -0.356, -0.440, 0.105, 0.036, 0.034, 2.3),  # the hock, its point behind
    (0.165, -0.360, -0.432, 0.105, 0.035, 0.033, 2.3),
    (0.125, -0.362, -0.424, 0.105, 0.033, 0.031, 2.2),  # the hind pastern
    (0.085, -0.360, -0.424, 0.105, 0.034, 0.032, 2.2),
    (0.060, -0.352, -0.430, 0.105, 0.039, 0.037, 2.2),  # the paw begins
    (0.038, -0.334, -0.434, 0.105, 0.047, 0.045, 2.3),
    (0.017, -0.320, -0.432, 0.105, 0.051, 0.049, 2.5),
    (0.004, -0.338, -0.414, 0.105, 0.034, 0.032, 2.2),
]
# a cat's claws are drawn in: none show
FEET = 'soft'

# ---------------------------------------------------------------- small parts
# the ear: small and round, set wide on the dome
EAR = dict(base=(0.070, 0.836, 0.630), length=0.060, lean=(0.26, 1.0, -0.08),
           rings=((0.006, 0.044, 0.022), (0.026, 0.042, 0.015), (0.046, 0.030, 0.009), (0.058, 0.014, 0.005)))
# large, pale grey-green, looking forward
EYE = dict(at=(0.046, 0.800, 0.722), r=0.0165, forward=0.6, iris=((0.50, 0.56, 0.38), (0.32, 0.38, 0.24)))
# the nose's leather: broad, a dull pink
NOSE = dict(at=(0.0, 0.745, 0.801), r=(0.0250, 0.0180, 0.0140), colour=(0.36, 0.20, 0.19, 0.7))
# the lower jaw: stations of (z, top y, bottom y, half width) from inside the cheek to the chin: a cat's chin is deep
# and comes nearly as far forward as his nose
JAW = [
    (0.640, 0.680, 0.636, 0.050),
    (0.680, 0.684, 0.638, 0.056),
    (0.722, 0.688, 0.644, 0.052),
    (0.756, 0.690, 0.652, 0.044),
    (0.778, 0.692, 0.662, 0.035),
]
# the tail: as long as his body and thick with fur to its end, carried low in a long curve, its tip turned up
TAIL = [((0.672, -0.500), 0.052), ((0.640, -0.610), 0.062), ((0.560, -0.750), 0.066), ((0.470, -0.900), 0.066),
        ((0.410, -1.050), 0.064), ((0.400, -1.200), 0.060), ((0.450, -1.335), 0.044)]
FUR_COVER = 1.5


def lerp(a, b, t):
    return a + (b - a) * t


def sstep(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


def _stout(rows, deep, wide):
    """The legs below the collar as they are under their fur: each ring deeper fore and aft and wider about its
    middle; the paw (the last four) less so."""
    out = [rows[0]]
    for i, (y, f, b, x, wo, wi, sq) in enumerate(rows[1:], 1):
        paw = i >= len(rows) - 4
        d, w = (1 + (deep - 1) * 0.35, 1 + (wide - 1) * 0.3) if paw else (deep, wide)
        m, h = (f + b) / 2, (f - b) / 2
        out.append((y, m + h * d, m - h * d, x, wo * w, wi * w, sq))
    return out


FORE = _stout(FORE, 1.26, 1.3)
HIND = _stout(HIND, 1.22, 1.26)
