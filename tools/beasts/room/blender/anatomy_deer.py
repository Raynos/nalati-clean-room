# The deer's measures: every number his body is built from, in the game's
# frame (metres; +z his nose, +x his left, y up, the ground at y = 0).
# Nothing here needs Blender.
#
# A maral, the red deer of the Tian Shan, a stag 1.32 m at the withers in his
# summer coat. He is taken off the reference set's photographs
# (photo-maral-8m-hind-willow-01, photo-maral-6m-hind-walking-01,
# photo-maral-3m-stag-face-01): a deep chest on long fine legs, the belly
# drawn up to the flank, a level back that rises a little to the withers and
# the croup; a long neck carried up and forward, thick with a mane under the
# throat; a long narrow head, the face's line straight, the muzzle dark and
# square; big ears set at the sides of the poll and held out; a short tail in
# a pale patch on the rump. His antlers are five points a side.
#
# The stations, the legs' rings and the small parts are laid out as the wolf's
# are (anatomy_wolf.py says what each number is). The bones' names and order
# are the wolf's, so src/actors/beast-body.ts moves him by the same names; his
# kind (DEER) names the ones it turns.
NAME = 'deer'

SKELETON = dict(
    name='deer',
    about='The deer: 32 bones. Metres; +z his nose, +x his left, y up, the ground at y = 0. A bone turns about its head.',
    bones=[
        dict(name='root', parent=None, head=[0, 1.08, 0.0]),
        dict(name='spine2', parent='root', head=[0, 1.17, 0.0]),
        dict(name='spine1', parent='spine2', head=[0, 1.17, -0.30]),
        dict(name='spine3', parent='spine2', head=[0, 1.19, 0.30]),
        dict(name='neck1', parent='spine3', head=[0, 1.20, 0.58]),
        dict(name='neck2', parent='neck1', head=[0, 1.44, 0.75]),
        dict(name='head', parent='neck2', head=[0, 1.66, 0.90]),
        dict(name='jaw', parent='head', head=[0, 1.56, 1.00]),
        dict(name='ear_L', parent='head', head=[0.078, 1.745, 0.905]),
        dict(name='ear_R', parent='head', head=[-0.078, 1.745, 0.905]),
        dict(name='blade_L', parent='spine3', head=[0.11, 1.22, 0.42]),
        dict(name='blade_R', parent='spine3', head=[-0.11, 1.22, 0.42]),
        dict(name='tail1', parent='spine1', head=[0, 1.235, -0.772]),
        dict(name='tail2', parent='tail1', head=[0, 1.190, -0.794]),
        dict(name='tail3', parent='tail2', head=[0, 1.145, -0.806]),
        dict(name='tail4', parent='tail3', head=[0, 1.105, -0.808]),

        dict(name='upper_f_L', parent='spine3', head=[0.140, 0.920, 0.560]),
        dict(name='lower_f_L', parent='upper_f_L', head=[0.150, 0.760, 0.400]),
        dict(name='cannon_f_L', parent='lower_f_L', head=[0.146, 0.420, 0.452]),
        dict(name='foot_f_L', parent='cannon_f_L', head=[0.146, 0.105, 0.455]),
        dict(name='upper_f_R', parent='spine3', head=[-0.140, 0.920, 0.560]),
        dict(name='lower_f_R', parent='upper_f_R', head=[-0.150, 0.760, 0.400]),
        dict(name='cannon_f_R', parent='lower_f_R', head=[-0.146, 0.420, 0.452]),
        dict(name='foot_f_R', parent='cannon_f_R', head=[-0.146, 0.105, 0.455]),

        dict(name='upper_h_L', parent='spine1', head=[0.130, 1.080, -0.520]),
        dict(name='lower_h_L', parent='upper_h_L', head=[0.155, 0.800, -0.420]),
        dict(name='cannon_h_L', parent='lower_h_L', head=[0.152, 0.480, -0.690]),
        dict(name='foot_h_L', parent='cannon_h_L', head=[0.152, 0.105, -0.660]),
        dict(name='upper_h_R', parent='spine1', head=[-0.130, 1.080, -0.520]),
        dict(name='lower_h_R', parent='upper_h_R', head=[-0.155, 0.800, -0.420]),
        dict(name='cannon_h_R', parent='lower_h_R', head=[-0.152, 0.480, -0.690]),
        dict(name='foot_h_R', parent='cannon_h_R', head=[-0.152, 0.105, -0.660]),
    ],
    tails=dict(tail4=[0, 1.070, -0.804], jaw=[0, 1.470, 1.300], head=[0, 1.500, 1.320], ear_L=[0.215, 1.860, 0.865], ear_R=[-0.215, 1.860, 0.865],
               blade_L=[0.140, 0.950, 0.540], blade_R=[-0.140, 0.950, 0.540],
               foot_f_L=[0.146, 0.015, 0.525], foot_f_R=[-0.146, 0.015, 0.525], foot_h_L=[0.152, 0.015, -0.590], foot_h_R=[-0.152, 0.015, -0.590]),
    marks=dict(
        about='sole: the middle of each foot on the ground, as z; eye: where he looks from; height: the withers.',
        soleFore=0.479, soleHind=-0.636, eye=[0, 1.675, 1.085], height=1.32, length=2.12),
)

# ---------------------------------------------------------------- trunk, neck, head
# A (y, z), B (y, z), half width, widest at, squareness above, below
HULL = [
    # the buttocks close under the root of the tail
    ((1.150, -0.805), (0.900, -0.780), 0.050, 0.50, 2.0, 2.0),
    ((1.262, -0.745), (0.800, -0.735), 0.128, 0.52, 2.1, 2.0),   # 1: the hind leg's opening begins
    ((1.305, -0.585), (0.770, -0.560), 0.180, 0.52, 2.2, 2.0),   # the croup
    ((1.302, -0.400), (0.790, -0.385), 0.186, 0.50, 2.2, 2.0),   # 3: and ends; the flank, drawn up
    ((1.282, -0.200), (0.770, -0.200), 0.196, 0.48, 2.1, 2.1),   # the loin
    ((1.264, 0.000), (0.715, 0.000), 0.212, 0.46, 2.1, 2.2),     # the belly
    ((1.272, 0.180), (0.670, 0.180), 0.214, 0.46, 2.1, 2.3),     # the chest at its deepest
    ((1.292, 0.340), (0.665, 0.350), 0.204, 0.48, 2.0, 2.3),     # 7: the fore leg's opening begins
    ((1.335, 0.480), (0.700, 0.500), 0.182, 0.50, 1.9, 2.2),     # the withers
    ((1.348, 0.600), (0.840, 0.640), 0.150, 0.52, 1.9, 2.1),     # 9: and ends; the breast
    # the neck: long, carried up and forward, deep at its root
    ((1.505, 0.700), (1.030, 0.800), 0.116, 0.50, 2.0, 2.0),
    ((1.665, 0.800), (1.310, 0.935), 0.092, 0.50, 2.0, 2.0),
    # the head: long and narrow, the face's line straight
    ((1.745, 0.885), (1.505, 0.965), 0.072, 0.52, 2.1, 2.0),     # 12: the poll; the ear stands on the next span
    ((1.750, 0.975), (1.530, 1.020), 0.075, 0.50, 2.3, 2.1),     # 13: the cheeks at their widest, the jaw's angle under
    ((1.715, 1.075), (1.520, 1.100), 0.066, 0.54, 2.4, 2.3),     # 14: the eyes, at the sides; the mouth's corner is under and before them
    ((1.650, 1.175), (1.512, 1.185), 0.047, 0.52, 2.4, 2.8),     # 15: the muzzle: from here B is the upper lip's edge
    ((1.590, 1.260), (1.490, 1.265), 0.040, 0.50, 2.5, 3.0),
    ((1.545, 1.315), (1.475, 1.318), 0.035, 0.50, 2.8, 3.0),     # the muzzle's end: square
]
HIND_HOLE = (1, 3)
FORE_HOLE = (7, 9)
THROAT = 12
HALF = 8
HOLE_J = (4, 7)
CAPS = (-0.012, 0.008)
SETOUT = dict(fore=(0.020, 0.018, -0.008), hind=(0.022, 0.008, -0.010))
RIM_UP = 0.11
LEG_GROW = 1.0

# ---------------------------------------------------------------- legs (the left; the right is its mirror)
# y, front z, back z, middle x, half width outer, inner, squareness
FORE = [
    (0.800, 0.590, 0.335, 0.146, 0.070, 0.060, 2.0),   # the collar: the upper arm
    (0.740, 0.556, 0.362, 0.146, 0.056, 0.050, 2.0),   # the elbow's level, its point behind
    (0.680, 0.530, 0.392, 0.146, 0.047, 0.043, 2.0),
    (0.600, 0.512, 0.410, 0.146, 0.040, 0.037, 2.0),   # the forearm
    (0.500, 0.496, 0.416, 0.146, 0.033, 0.031, 2.1),
    (0.420, 0.496, 0.410, 0.146, 0.034, 0.032, 2.3),   # the knee
    (0.380, 0.489, 0.418, 0.146, 0.029, 0.028, 2.3),
    (0.280, 0.481, 0.428, 0.146, 0.023, 0.022, 2.2),   # the cannon
    (0.180, 0.481, 0.430, 0.146, 0.023, 0.022, 2.2),
    (0.125, 0.489, 0.420, 0.146, 0.028, 0.027, 2.2),   # the fetlock, the dew claws behind it
    (0.080, 0.501, 0.424, 0.146, 0.028, 0.027, 2.3),   # the pastern; the hoof's coronet
    (0.048, 0.511, 0.430, 0.146, 0.030, 0.029, 2.4),
    (0.024, 0.517, 0.434, 0.146, 0.031, 0.030, 2.6),   # the foot inside its horn
    (0.005, 0.521, 0.438, 0.146, 0.031, 0.030, 2.6),   # the sole
]
HIND = [
    (0.820, -0.300, -0.700, 0.150, 0.080, 0.066, 2.0),  # the collar: the thigh
    (0.760, -0.330, -0.690, 0.152, 0.066, 0.056, 2.0),  # the stifle's level
    (0.680, -0.400, -0.676, 0.152, 0.052, 0.046, 2.0),  # the gaskin
    (0.600, -0.480, -0.672, 0.152, 0.042, 0.038, 2.0),
    (0.530, -0.560, -0.686, 0.152, 0.034, 0.032, 2.2),  # the tendon to the hock's point
    (0.480, -0.606, -0.726, 0.152, 0.033, 0.031, 2.3),  # the hock, its point behind
    (0.430, -0.626, -0.706, 0.152, 0.029, 0.028, 2.3),
    (0.300, -0.636, -0.688, 0.152, 0.024, 0.023, 2.2),  # the hind cannon
    (0.180, -0.636, -0.684, 0.152, 0.024, 0.023, 2.2),
    (0.125, -0.628, -0.692, 0.152, 0.028, 0.027, 2.2),  # the fetlock
    (0.080, -0.616, -0.690, 0.152, 0.028, 0.027, 2.3),
    (0.048, -0.606, -0.684, 0.152, 0.030, 0.029, 2.4),
    (0.024, -0.600, -0.680, 0.152, 0.031, 0.030, 2.6),
    (0.005, -0.596, -0.676, 0.152, 0.031, 0.030, 2.6),
]
# cloven feet: two toes of horn over each foot's end, and dew claws (parts.hooves)
FEET = 'hooves'
# no fangs, no upper front teeth
TEETH = 'grazer'
HORN = (0.035, 0.030, 0.026, 0.55)

# ---------------------------------------------------------------- small parts
# the ear: big, a long leaf held out and up from the side of the poll
EAR = dict(base=(0.078, 1.745, 0.905), length=0.190, lean=(0.75, 0.62, -0.22),
           rings=((0.015, 0.034, 0.022), (0.070, 0.046, 0.015), (0.130, 0.036, 0.009), (0.175, 0.012, 0.005)))
# at the sides of the head, dark
EYE = dict(at=(0.062, 1.675, 1.085), r=0.017, forward=0.25, iris=((0.20, 0.12, 0.05), (0.08, 0.05, 0.02)))
# the nose: a broad dark wet pad across the muzzle's end
NOSE = dict(at=(0.0, 1.516, 1.323), r=(0.026, 0.020, 0.014), colour=(0.035, 0.028, 0.028, 0.5))
# the lower jaw: stations of (z, top y, bottom y, half width) from inside the cheek to the chin
JAW = [
    (1.060, 1.542, 1.494, 0.044),
    (1.120, 1.540, 1.490, 0.042),
    (1.185, 1.536, 1.486, 0.034),
    (1.245, 1.520, 1.474, 0.027),
    (1.300, 1.502, 1.462, 0.019),
]
# the tail: short, hung down the pale patch of the rump
TAIL = [((1.235, -0.772), 0.020), ((1.190, -0.794), 0.022), ((1.145, -0.806), 0.019), ((1.105, -0.808), 0.014), ((1.070, -0.804), 0.006)]
TAIL_UNDER = 0.3
# the antlers, the left one: each a run of (place, radius) from its root to its point. The beam goes up, back and
# out from the pedicle over the eye and turns in at the top; the brow tine and the bez go forward over the face,
# the trez higher; the top forks.
ANTLERS = dict(
    colour=(0.150, 0.100, 0.060, 0.65),
    runs=[
        # the beam
        [((0.056, 1.730, 0.955), 0.027), ((0.085, 1.810, 0.930), 0.024), ((0.150, 1.930, 0.865), 0.022), ((0.240, 2.080, 0.780), 0.020),
         ((0.320, 2.240, 0.705), 0.018), ((0.365, 2.390, 0.655), 0.015), ((0.360, 2.530, 0.650), 0.011), ((0.325, 2.650, 0.690), 0.004)],
        # the brow tine
        [((0.074, 1.795, 0.940), 0.017), ((0.092, 1.810, 1.040), 0.014), ((0.112, 1.870, 1.130), 0.009), ((0.122, 1.940, 1.170), 0.003)],
        # the bez
        [((0.118, 1.880, 0.895), 0.016), ((0.160, 1.905, 0.985), 0.013), ((0.195, 1.980, 1.060), 0.008), ((0.205, 2.050, 1.085), 0.003)],
        # the trez
        [((0.255, 2.110, 0.765), 0.015), ((0.320, 2.150, 0.850), 0.012), ((0.365, 2.250, 0.915), 0.007), ((0.378, 2.320, 0.930), 0.003)],
        # the top's back point
        [((0.362, 2.390, 0.655), 0.013), ((0.415, 2.470, 0.575), 0.010), ((0.445, 2.580, 0.530), 0.003)],
    ])
# the fur: how thick the cards stand for their size, and how long a lock is before it is bent in the middle
FUR_COVER = 1.1
# a stag's mane is one dark brown: no pale bands near its tips
FUR_GRIZZLE = False
FUR_BEND = 0.07


def lerp(a, b, t):
    return a + (b - a) * t


def sstep(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)
