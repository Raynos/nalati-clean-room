# The boar's measures: every number his body is built from, in the game's
# frame (metres; +z his nose, +x his left, y up, the ground at y = 0).
# Nothing here needs Blender.
#
# A wild boar of the reed beds, a grown male 0.99 m at the withers. He is all
# fore end: the withers are his highest point and carry a crest of bristle,
# the back falls from them to a croup a hand lower and narrower, the head is a
# long wedge 0.45 m from the disc of the snout to the poll and is
# carried low on a neck so short there seems to be none, the chest is deep and
# the legs under it are short and fine, with cloven feet. The reference set
# has no photograph of a boar yet: the measures are what a boar is known to
# be (a quarter of his length is head, the elbow at four tenths of his height,
# the body a fifth longer than he is high), not taken off a picture.
#
# The stations, the legs' rings and the small parts are laid out as the wolf's
# are (anatomy_wolf.py says what each number is). The bones' names and order
# are the wolf's, so src/actors/beast-body.ts moves him by the same names.
NAME = 'boar'

SKELETON = dict(
    name='boar',
    about='The boar: 32 bones. Metres; +z his nose, +x his left, y up, the ground at y = 0. A bone turns about its head.',
    bones=[
        dict(name='root', parent=None, head=[0, 0.70, 0.0]),
        dict(name='spine2', parent='root', head=[0, 0.79, 0.0]),
        dict(name='spine1', parent='spine2', head=[0, 0.78, -0.22]),
        dict(name='spine3', parent='spine2', head=[0, 0.80, 0.22]),
        dict(name='neck1', parent='spine3', head=[0, 0.80, 0.50]),
        dict(name='neck2', parent='neck1', head=[0, 0.77, 0.63]),
        dict(name='head', parent='neck2', head=[0, 0.73, 0.74]),
        dict(name='jaw', parent='head', head=[0, 0.585, 0.83]),
        dict(name='ear_L', parent='head', head=[0.082, 0.885, 0.772]),
        dict(name='ear_R', parent='head', head=[-0.082, 0.885, 0.772]),
        dict(name='blade_L', parent='spine3', head=[0.10, 0.915, 0.33]),
        dict(name='blade_R', parent='spine3', head=[-0.10, 0.915, 0.33]),
        dict(name='tail1', parent='spine1', head=[0, 0.775, -0.600]),
        dict(name='tail2', parent='tail1', head=[0, 0.700, -0.650]),
        dict(name='tail3', parent='tail2', head=[0, 0.615, -0.674]),
        dict(name='tail4', parent='tail3', head=[0, 0.530, -0.682]),

        dict(name='upper_f_L', parent='spine3', head=[0.125, 0.585, 0.500]),
        dict(name='lower_f_L', parent='upper_f_L', head=[0.135, 0.410, 0.335]),
        dict(name='cannon_f_L', parent='lower_f_L', head=[0.132, 0.195, 0.389]),
        dict(name='foot_f_L', parent='cannon_f_L', head=[0.132, 0.062, 0.391]),
        dict(name='upper_f_R', parent='spine3', head=[-0.125, 0.585, 0.500]),
        dict(name='lower_f_R', parent='upper_f_R', head=[-0.135, 0.410, 0.335]),
        dict(name='cannon_f_R', parent='lower_f_R', head=[-0.132, 0.195, 0.389]),
        dict(name='foot_f_R', parent='cannon_f_R', head=[-0.132, 0.062, 0.391]),

        dict(name='upper_h_L', parent='spine1', head=[0.115, 0.700, -0.400]),
        dict(name='lower_h_L', parent='upper_h_L', head=[0.135, 0.425, -0.345]),
        dict(name='cannon_h_L', parent='lower_h_L', head=[0.130, 0.215, -0.515]),
        dict(name='foot_h_L', parent='cannon_h_L', head=[0.130, 0.062, -0.500]),
        dict(name='upper_h_R', parent='spine1', head=[-0.115, 0.700, -0.400]),
        dict(name='lower_h_R', parent='upper_h_R', head=[-0.135, 0.425, -0.345]),
        dict(name='cannon_h_R', parent='lower_h_R', head=[-0.130, 0.215, -0.515]),
        dict(name='foot_h_R', parent='cannon_h_R', head=[-0.130, 0.062, -0.500]),
    ],
    tails=dict(tail4=[0, 0.430, -0.684], jaw=[0, 0.515, 1.145], head=[0, 0.57, 1.19], ear_L=[0.135, 1.020, 0.750], ear_R=[-0.135, 1.020, 0.750],
               blade_L=[0.135, 0.63, 0.47], blade_R=[-0.135, 0.63, 0.47],
               foot_f_L=[0.132, 0.012, 0.455], foot_f_R=[-0.132, 0.012, 0.455], foot_h_L=[0.13, 0.012, -0.435], foot_h_R=[-0.13, 0.012, -0.435]),
    marks=dict(
        about='sole: the middle of each foot on the ground, as z; eye: where he looks from; height: the withers.',
        soleFore=0.412, soleHind=-0.479, eye=[0, 0.752, 0.915], height=0.985, length=1.83),
)

# ---------------------------------------------------------------- trunk, neck, head
# A (y, z), B (y, z), half width, widest at, squareness above, below
HULL = [
    # the buttocks close under the root of the tail
    ((0.725, -0.632), (0.500, -0.628), 0.046, 0.50, 2.0, 2.0),
    ((0.778, -0.585), (0.420, -0.585), 0.122, 0.55, 2.1, 2.0),   # 1: the hind leg's opening begins
    ((0.812, -0.440), (0.385, -0.430), 0.162, 0.56, 2.2, 2.0),   # the hams
    ((0.838, -0.280), (0.410, -0.270), 0.172, 0.54, 2.2, 2.0),   # 3: and ends
    ((0.862, -0.150), (0.405, -0.150), 0.180, 0.52, 2.2, 2.1),   # the loin: a boar has little tuck
    ((0.892, -0.020), (0.385, -0.020), 0.196, 0.50, 2.2, 2.2),   # the last ribs
    ((0.930, 0.120), (0.366, 0.120), 0.210, 0.50, 2.2, 2.3),     # the ribs at their widest
    ((0.966, 0.250), (0.360, 0.255), 0.212, 0.50, 2.1, 2.3),     # 7: the brisket at its deepest; the fore leg's opening begins
    ((0.988, 0.380), (0.378, 0.400), 0.204, 0.52, 2.0, 2.2),     # the withers: his highest point
    ((0.978, 0.500), (0.420, 0.535), 0.190, 0.52, 1.9, 2.1),     # 9: and ends; the breast
    # the neck: as thick as the head behind it, and the head hung low from it
    ((0.955, 0.590), (0.420, 0.610), 0.180, 0.50, 2.0, 2.0),
    ((0.925, 0.665), (0.405, 0.680), 0.168, 0.50, 2.0, 2.0),
    # the head: one long wedge, its top line straight from the poll to the disc
    ((0.895, 0.735), (0.392, 0.740), 0.152, 0.52, 2.1, 2.0),     # 12: the poll; the ear stands on the next span
    ((0.862, 0.810), (0.390, 0.822), 0.142, 0.50, 2.3, 2.1),     # 13: the jowls at their widest
    ((0.812, 0.890), (0.410, 0.900), 0.118, 0.54, 2.4, 2.3),     # 14: the eyes, small and high; the mouth's corner is under and before them
    ((0.736, 0.990), (0.515, 0.995), 0.084, 0.52, 2.4, 2.8),     # 15: the snout: from here B is the upper lip's edge
    ((0.668, 1.085), (0.518, 1.090), 0.062, 0.50, 2.4, 3.0),
    ((0.606, 1.165), (0.528, 1.168), 0.047, 0.50, 2.6, 3.0),     # the snout's end: the disc is set on it
]
HIND_HOLE = (1, 3)
FORE_HOLE = (7, 9)
THROAT = 12
HALF = 8
HOLE_J = (4, 7)
CAPS = (-0.010, 0.006)
SETOUT = dict(fore=(0.016, 0.014, -0.006), hind=(0.018, 0.006, -0.008))
RIM_UP = 0.09
LEG_GROW = 1.0

# ---------------------------------------------------------------- legs (the left; the right is its mirror)
# y, front z, back z, middle x, half width outer, inner, squareness
FORE = [
    (0.455, 0.505, 0.285, 0.135, 0.070, 0.060, 2.0),   # the collar: the upper arm, between the trunk and the elbow
    (0.400, 0.468, 0.300, 0.135, 0.058, 0.050, 2.0),   # the elbow's level, its point behind
    (0.350, 0.452, 0.322, 0.134, 0.050, 0.044, 2.0),
    (0.300, 0.442, 0.336, 0.133, 0.043, 0.039, 2.0),   # the forearm
    (0.255, 0.434, 0.344, 0.132, 0.037, 0.034, 2.0),
    (0.220, 0.430, 0.348, 0.132, 0.034, 0.032, 2.1),
    (0.195, 0.433, 0.345, 0.132, 0.036, 0.034, 2.3),   # the knee
    (0.170, 0.428, 0.350, 0.132, 0.032, 0.030, 2.3),
    (0.130, 0.424, 0.357, 0.132, 0.027, 0.026, 2.2),   # the cannon
    (0.095, 0.424, 0.358, 0.132, 0.027, 0.026, 2.2),
    (0.070, 0.430, 0.352, 0.132, 0.031, 0.030, 2.2),   # the fetlock, the dew claws behind it
    (0.045, 0.444, 0.356, 0.132, 0.032, 0.030, 2.3),   # the pastern; the hoof's coronet
    (0.020, 0.454, 0.364, 0.132, 0.033, 0.031, 2.6),   # the foot inside its horn
    (0.004, 0.456, 0.368, 0.132, 0.033, 0.031, 2.6),   # the sole
]
HIND = [
    (0.470, -0.275, -0.600, 0.130, 0.078, 0.064, 2.0),  # the collar: the ham over the stifle
    (0.415, -0.300, -0.585, 0.132, 0.064, 0.054, 2.0),  # the stifle's level
    (0.360, -0.345, -0.565, 0.132, 0.052, 0.046, 2.0),  # the gaskin
    (0.310, -0.395, -0.550, 0.131, 0.043, 0.039, 2.0),
    (0.270, -0.432, -0.548, 0.130, 0.037, 0.034, 2.1),
    (0.240, -0.452, -0.556, 0.130, 0.034, 0.032, 2.2),  # the tendon to the hock's point
    (0.215, -0.460, -0.568, 0.130, 0.035, 0.033, 2.3),  # the hock, its point behind
    (0.185, -0.464, -0.556, 0.130, 0.031, 0.029, 2.3),
    (0.135, -0.466, -0.538, 0.130, 0.026, 0.025, 2.2),  # the hind cannon
    (0.095, -0.466, -0.534, 0.130, 0.026, 0.025, 2.2),
    (0.070, -0.460, -0.540, 0.130, 0.030, 0.029, 2.2),  # the fetlock
    (0.045, -0.446, -0.536, 0.130, 0.031, 0.029, 2.3),
    (0.020, -0.436, -0.528, 0.130, 0.032, 0.030, 2.6),
    (0.004, -0.434, -0.524, 0.130, 0.032, 0.030, 2.6),
]
# cloven feet: two toes of horn over each foot's end, and dew claws (parts.hooves)
FEET = 'hooves'
HORN = (0.022, 0.018, 0.015, 0.6)

# ---------------------------------------------------------------- small parts
# the ear: broad, upright, hairy, set at the side of the poll and leaning out
EAR = dict(base=(0.084, 0.882, 0.772), length=0.140, lean=(0.38, 1.0, -0.14),
           rings=((0.012, 0.046, 0.026), (0.050, 0.044, 0.017), (0.095, 0.030, 0.010), (0.122, 0.011, 0.005)))
# small, dark, and looking out to his side
EYE = dict(at=(0.090, 0.752, 0.915), r=0.0135, forward=0.2, iris=((0.16, 0.085, 0.03), (0.09, 0.045, 0.018)))
# the disc: a plate across the snout's end, wider than the snout, its face leaning back to its top
NOSE = dict(at=(0.0, 0.565, 1.176), r=(0.042, 0.040, 0.016), kind='disc', lean=0.22, colour=(0.075, 0.045, 0.042, 0.7))
# the lower jaw: stations of (z, top y, bottom y, half width) from inside the jowl to the chin
JAW = [
    (0.880, 0.530, 0.420, 0.080),
    (0.945, 0.530, 0.432, 0.072),
    (1.020, 0.530, 0.450, 0.060),
    (1.090, 0.532, 0.472, 0.045),
    (1.138, 0.535, 0.492, 0.031),
]
# the tusks: (base, tip, radius), the left one. The lower stands up out of the jaw and curves back; the upper curls
# out and up before it and whets it.
TUSKS = dict(lower=[((0.048, 0.524, 1.065), (0.088, 0.632, 1.034), 0.0120)],
             upper=[((0.055, 0.542, 1.086), (0.090, 0.580, 1.066), 0.0105)])
# the tail: thin, straight, hanging, a tuft of bristle at its end
TAIL = [((0.772, -0.606), 0.022), ((0.720, -0.642), 0.018), ((0.640, -0.670), 0.014), ((0.560, -0.681), 0.012),
        ((0.490, -0.684), 0.011), ((0.450, -0.684), 0.012), ((0.425, -0.683), 0.006)]
TAIL_UNDER = 0.0
# the fur: how thick the cards stand for their size, and how long a lock is before it is bent in the middle
FUR_COVER = 1.1
FUR_BEND = 0.075


def lerp(a, b, t):
    return a + (b - a) * t


def sstep(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)
