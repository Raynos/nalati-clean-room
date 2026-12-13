# The sheep's measures: every number its body is built from, in the game's
# frame (metres; +z its nose, +x its left, y up, the ground at y = 0).
# Nothing here needs Blender.
#
# A fat-tailed sheep of the Tian Shan's herders, a ewe 0.70 m at the withers
# in her fleece. She is taken off the reference set's photographs
# (photo-sheep-10m-black-grazing-side-01, photo-sheep-8m-cream-lamb-01): a
# deep barrel of coarse wool that hangs in locks to a line just under the
# elbow, on legs longer and finer than a lowland sheep's, bare from the knee
# and the hock down; a level back; a cushion of fat on the rump with a broad
# short tail hung from it; a neck that rises out of the fleece and carries a
# narrow bare head, the nose's line arched, the ears long and lopped out to
# the sides.
#
# The hull here is the fleece's outside, not the skin under it: the sculpt
# breaks it into locks and the fur cards break its edge.
#
# The stations, the legs' rings and the small parts are laid out as the wolf's
# are (anatomy_wolf.py says what each number is). The bones' names and order
# are the wolf's, so src/actors/beast-body.ts moves her by the same names; her
# kind (SHEEP) names the ones it turns.
NAME = 'sheep'

SKELETON = dict(
    name='sheep',
    about='The sheep: 32 bones. Metres; +z her nose, +x her left, y up, the ground at y = 0. A bone turns about its head.',
    bones=[
        dict(name='root', parent=None, head=[0, 0.56, 0.0]),
        dict(name='spine2', parent='root', head=[0, 0.615, 0.0]),
        dict(name='spine1', parent='spine2', head=[0, 0.61, -0.16]),
        dict(name='spine3', parent='spine2', head=[0, 0.62, 0.16]),
        dict(name='neck1', parent='spine3', head=[0, 0.635, 0.335]),
        dict(name='neck2', parent='neck1', head=[0, 0.715, 0.415]),
        dict(name='head', parent='neck2', head=[0, 0.795, 0.485]),
        dict(name='jaw', parent='head', head=[0, 0.690, 0.560]),
        dict(name='ear_L', parent='head', head=[0.056, 0.826, 0.520]),
        dict(name='ear_R', parent='head', head=[-0.056, 0.826, 0.520]),
        dict(name='blade_L', parent='spine3', head=[0.075, 0.655, 0.235]),
        dict(name='blade_R', parent='spine3', head=[-0.075, 0.655, 0.235]),
        dict(name='tail1', parent='spine1', head=[0, 0.655, -0.432]),
        dict(name='tail2', parent='tail1', head=[0, 0.600, -0.460]),
        dict(name='tail3', parent='tail2', head=[0, 0.545, -0.468]),
        dict(name='tail4', parent='tail3', head=[0, 0.490, -0.464]),

        dict(name='upper_f_L', parent='spine3', head=[0.095, 0.470, 0.325]),
        dict(name='lower_f_L', parent='upper_f_L', head=[0.100, 0.380, 0.228]),
        dict(name='cannon_f_L', parent='lower_f_L', head=[0.098, 0.215, 0.264]),
        dict(name='foot_f_L', parent='cannon_f_L', head=[0.098, 0.062, 0.266]),
        dict(name='upper_f_R', parent='spine3', head=[-0.095, 0.470, 0.325]),
        dict(name='lower_f_R', parent='upper_f_R', head=[-0.100, 0.380, 0.228]),
        dict(name='cannon_f_R', parent='lower_f_R', head=[-0.098, 0.215, 0.264]),
        dict(name='foot_f_R', parent='cannon_f_R', head=[-0.098, 0.062, 0.266]),

        dict(name='upper_h_L', parent='spine1', head=[0.090, 0.560, -0.270]),
        dict(name='lower_h_L', parent='upper_h_L', head=[0.105, 0.400, -0.218]),
        dict(name='cannon_h_L', parent='lower_h_L', head=[0.100, 0.235, -0.358]),
        dict(name='foot_h_L', parent='cannon_h_L', head=[0.100, 0.062, -0.345]),
        dict(name='upper_h_R', parent='spine1', head=[-0.090, 0.560, -0.270]),
        dict(name='lower_h_R', parent='upper_h_R', head=[-0.105, 0.400, -0.218]),
        dict(name='cannon_h_R', parent='lower_h_R', head=[-0.100, 0.235, -0.358]),
        dict(name='foot_h_R', parent='cannon_h_R', head=[-0.100, 0.062, -0.345]),
    ],
    tails=dict(tail4=[0, 0.406, -0.442], jaw=[0, 0.646, 0.734], head=[0, 0.676, 0.745], ear_L=[0.168, 0.786, 0.505], ear_R=[-0.168, 0.786, 0.505],
               blade_L=[0.100, 0.500, 0.315], blade_R=[-0.100, 0.500, 0.315],
               foot_f_L=[0.098, 0.012, 0.312], foot_f_R=[-0.098, 0.012, 0.312], foot_h_L=[0.10, 0.012, -0.298], foot_h_R=[-0.10, 0.012, -0.298]),
    marks=dict(
        about='sole: the middle of each foot on the ground, as z; eye: where she looks from; height: the withers.',
        soleFore=0.282, soleHind=-0.329, eye=[0, 0.788, 0.612], height=0.70, length=1.24),
)

# ---------------------------------------------------------------- trunk, neck, head
# A (y, z), B (y, z), half width, widest at, squareness above, below
HULL = [
    # the buttocks close under the root of the tail
    ((0.610, -0.468), (0.440, -0.462), 0.040, 0.50, 2.0, 2.0),
    ((0.668, -0.430), (0.385, -0.430), 0.108, 0.55, 2.1, 2.0),   # 1: the hind leg's opening begins
    ((0.700, -0.330), (0.352, -0.320), 0.158, 0.56, 2.3, 2.0),   # the rump: the cushion of fat makes it broad and square
    ((0.706, -0.210), (0.345, -0.200), 0.166, 0.54, 2.3, 2.0),   # 3: and ends
    ((0.704, -0.100), (0.330, -0.100), 0.174, 0.50, 2.2, 2.1),   # the loin
    ((0.702, 0.000), (0.318, 0.000), 0.182, 0.48, 2.2, 2.2),     # the belly at its deepest and widest: a barrel
    ((0.704, 0.100), (0.318, 0.100), 0.180, 0.48, 2.2, 2.3),
    ((0.708, 0.190), (0.326, 0.195), 0.170, 0.50, 2.1, 2.3),     # 7: the fore leg's opening begins
    ((0.718, 0.275), (0.350, 0.290), 0.156, 0.52, 2.0, 2.2),     # the withers, buried in the fleece
    ((0.738, 0.345), (0.398, 0.372), 0.136, 0.52, 1.9, 2.1),     # 9: and ends; the breast
    # the neck: it rises out of the fleece, the wool on it shorter toward the head
    ((0.782, 0.398), (0.470, 0.440), 0.104, 0.50, 2.0, 2.0),
    ((0.836, 0.440), (0.585, 0.492), 0.078, 0.50, 2.0, 2.0),
    # the head: narrow and bare, the nose's line arched from the brow to the muzzle
    ((0.860, 0.490), (0.655, 0.528), 0.064, 0.52, 2.1, 2.0),     # 12: the poll; the ear hangs from the next span
    ((0.850, 0.545), (0.650, 0.572), 0.061, 0.50, 2.3, 2.1),     # 13: the cheeks at their widest
    ((0.828, 0.605), (0.648, 0.620), 0.054, 0.54, 2.4, 2.3),     # 14: the eyes, at the sides; the mouth's corner is under and before them
    ((0.792, 0.664), (0.662, 0.668), 0.043, 0.52, 2.4, 2.8),     # 15: the muzzle: from here B is the upper lip's edge
    ((0.752, 0.708), (0.655, 0.710), 0.037, 0.50, 2.5, 3.0),
    ((0.712, 0.736), (0.648, 0.737), 0.032, 0.50, 2.8, 3.0),     # the muzzle's end: blunt and deep
]
HIND_HOLE = (1, 3)
FORE_HOLE = (7, 9)
THROAT = 12
HALF = 8
HOLE_J = (4, 7)
CAPS = (-0.008, 0.005)
SETOUT = dict(fore=(0.010, 0.010, -0.004), hind=(0.012, 0.004, -0.006))
RIM_UP = 0.07
LEG_GROW = 1.0

# ---------------------------------------------------------------- legs (the left; the right is its mirror)
# y, front z, back z, middle x, half width outer, inner, squareness
FORE = [
    (0.400, 0.335, 0.192, 0.098, 0.050, 0.044, 2.0),   # the collar: the upper arm, inside the fleece
    (0.362, 0.318, 0.206, 0.098, 0.041, 0.036, 2.0),   # the elbow's level, its point behind
    (0.326, 0.306, 0.222, 0.098, 0.034, 0.030, 2.0),
    (0.290, 0.298, 0.232, 0.098, 0.028, 0.026, 2.0),   # the forearm
    (0.248, 0.291, 0.239, 0.098, 0.023, 0.0215, 2.1),
    (0.215, 0.292, 0.238, 0.098, 0.024, 0.023, 2.3),   # the knee
    (0.195, 0.287, 0.242, 0.098, 0.021, 0.020, 2.3),
    (0.150, 0.283, 0.248, 0.098, 0.017, 0.016, 2.2),   # the cannon
    (0.105, 0.283, 0.249, 0.098, 0.017, 0.016, 2.2),
    (0.076, 0.288, 0.244, 0.098, 0.020, 0.019, 2.2),   # the fetlock, the dew claws behind it
    (0.050, 0.296, 0.246, 0.098, 0.020, 0.019, 2.3),   # the pastern; the hoof's coronet
    (0.030, 0.302, 0.250, 0.098, 0.021, 0.020, 2.4),
    (0.016, 0.306, 0.253, 0.098, 0.022, 0.021, 2.6),   # the foot inside its horn
    (0.004, 0.308, 0.256, 0.098, 0.022, 0.021, 2.6),   # the sole
]
HIND = [
    (0.420, -0.178, -0.400, 0.098, 0.056, 0.046, 2.0),  # the collar: the thigh, inside the fleece
    (0.386, -0.192, -0.392, 0.100, 0.046, 0.039, 2.0),  # the stifle's level
    (0.346, -0.226, -0.380, 0.100, 0.037, 0.032, 2.0),  # the gaskin
    (0.306, -0.266, -0.372, 0.100, 0.030, 0.027, 2.0),
    (0.268, -0.304, -0.374, 0.100, 0.025, 0.023, 2.2),  # the tendon to the hock's point
    (0.236, -0.320, -0.390, 0.100, 0.024, 0.023, 2.3),  # the hock, its point behind
    (0.210, -0.324, -0.380, 0.100, 0.021, 0.020, 2.3),
    (0.155, -0.327, -0.366, 0.100, 0.017, 0.016, 2.2),  # the hind cannon
    (0.105, -0.327, -0.362, 0.100, 0.017, 0.016, 2.2),
    (0.076, -0.322, -0.367, 0.100, 0.020, 0.019, 2.2),  # the fetlock
    (0.050, -0.314, -0.364, 0.100, 0.020, 0.019, 2.3),
    (0.030, -0.308, -0.360, 0.100, 0.021, 0.020, 2.4),
    (0.016, -0.304, -0.358, 0.100, 0.022, 0.021, 2.6),
    (0.004, -0.302, -0.355, 0.100, 0.022, 0.021, 2.6),
]
# cloven feet: two toes of horn over each foot's end, and dew claws (parts.hooves)
FEET = 'hooves'
# no fangs, no upper front teeth
TEETH = 'grazer'
HORN = (0.030, 0.026, 0.022, 0.6)

# ---------------------------------------------------------------- small parts
# the ear: long, thin and lopped, hung from the side of the poll out and a little down and back. Its rings are
# laid square to its own length ('square'), since it lies nearly level: (along it, half its thickness, half its width).
EAR = dict(base=(0.056, 0.826, 0.520), length=0.122, lean=(1.0, -0.34, -0.14), square=True,
           rings=((0.012, 0.011, 0.022), (0.050, 0.009, 0.029), (0.090, 0.007, 0.024), (0.114, 0.004, 0.011)))
# at the sides of the head, amber
EYE = dict(at=(0.048, 0.788, 0.612), r=0.0125, forward=0.15, iris=((0.56, 0.42, 0.18), (0.30, 0.20, 0.08)))
# the nose: a small dark pad on the muzzle's end
NOSE = dict(at=(0.0, 0.692, 0.743), r=(0.0150, 0.0115, 0.0100), colour=(0.060, 0.045, 0.045, 0.6))
# the lower jaw: stations of (z, top y, bottom y, half width) from inside the cheek to the chin
JAW = [
    (0.612, 0.672, 0.640, 0.030),
    (0.645, 0.676, 0.640, 0.029),
    (0.680, 0.674, 0.641, 0.025),
    (0.708, 0.668, 0.642, 0.020),
    (0.730, 0.662, 0.644, 0.014),
]
# the fat tail: a broad cushion hung from the rump, its small end turned in
TAIL = [((0.655, -0.436), 0.036), ((0.604, -0.460), 0.047), ((0.548, -0.468), 0.050), ((0.494, -0.464), 0.043),
        ((0.452, -0.456), 0.030), ((0.424, -0.448), 0.017), ((0.406, -0.442), 0.006)]
TAIL_UNDER = 0.4
# the fleece: how thick the locks stand for their size, and how long a lock is before it is bent in the middle
FUR_COVER = 1.5
# the trunk's hide keeps this share of the legs' pull on it (rig.py): the wool hangs from the trunk
FLEECE = 0.3
FUR_BEND = 0.05


def lerp(a, b, t):
    return a + (b - a) * t


def sstep(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)
