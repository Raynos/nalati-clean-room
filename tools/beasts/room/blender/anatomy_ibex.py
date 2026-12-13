# The ibex's measures: every number his body is built from, in the game's
# frame (metres; +z his nose, +x his left, y up, the ground at y = 0).
# Nothing here needs Blender.
#
# A Siberian ibex of the Tian Shan's crags, a male 0.98 m at the withers:
# stocky, deep in the chest, on short thick legs; a short thick neck carried
# forward; a short deep head with a beard under the chin; horns as long as his
# back is high, swept up and back in one arc, knotted along their fronts.
#
# He is the deer's layout (anatomy_deer.py) made over, not measured afresh:
# his trunk and legs are the deer's put through one map of heights (the legs
# shortened more than the trunk) and one of lengths, his legs kept as thick
# as the deer's; his neck and head are the deer's made smaller, turned
# forward about the neck's root and thickened. The horns, the ears, the tail
# and the beard are his own. So the stations, the rings and the small parts
# are laid out as every beast's are, and the bones' names and order are the
# wolf's.
import copy
import math

import anatomy_deer as D

NAME = 'ibex'

# ---------------------------------------------------------------- the maps
# heights: the deer's (ground, fetlock, knee, elbow, the back, over the withers) to his
_Y = ((0.0, 0.0), (0.105, 0.085), (0.42, 0.27), (0.76, 0.50), (1.30, 0.965), (1.36, 1.01), (3.0, 2.2))
_Z = 0.76           # lengths, trunk and legs
_W = 0.97           # the trunk's widths
_LX = 0.90          # how far from the middle a leg stands
_LW = 1.15          # a leg's width
_LD = 0.92          # a leg's depth, fore and aft
# the neck and head: about the neck's root, this much smaller, turned this far forward and down
_ROOT = (1.20, 0.58)
_S = 0.70
_TURN = math.radians(10)
_NECK_W = (0.95, 0.95, 0.86)    # widths: the neck's two stations, the head's
# his face is shorter than a deer's: past this of the deer's lengths (the poll), this much of what is left
_FACE = (0.90, 0.80)


def fy(y):
    for (a, b), (c, d) in zip(_Y, _Y[1:]):
        if y <= c:
            return b + (d - b) * (y - a) / (c - a)
    return y


def trunk(p):
    """A place of the deer's trunk or legs (x, y, z) as his."""
    return [p[0] * _W, round(fy(p[1]), 4), round(p[2] * _Z, 4)]


def limb(p):
    return [round(p[0] * _LX, 4), round(fy(p[1]), 4), round(p[2] * _Z, 4)]


_RI = (fy(_ROOT[0]), _ROOT[1] * _Z)


def yz(y, z):
    """A place of the deer's neck or head (y, z) as his."""
    if z > _FACE[0]:
        z = _FACE[0] + (z - _FACE[0]) * _FACE[1]
    dz, dy = z - _ROOT[1], y - _ROOT[0]
    c, s = math.cos(_TURN), math.sin(_TURN)
    return (round(_RI[0] + _S * (-dz * s + dy * c), 4), round(_RI[1] + _S * (dz * c + dy * s), 4))


def fore(p, w=0.86):
    """A place of the deer's neck or head (x, y, z) as his."""
    y, z = yz(p[1], p[2])
    return [round(p[0] * w, 4), y, z]


def is_fore(p):
    """Whether a place of the deer is of his neck or head (and not of his trunk)."""
    return p[2] > 0.60 and p[1] > 0.88 + (0.80 - p[2]) * 0.9


# ---------------------------------------------------------------- the skeleton
_HEAD_BONES = ('neck2', 'head', 'jaw', 'ear_L', 'ear_R')
_LEG = ('upper_', 'lower_', 'cannon_', 'foot_')
SKELETON = copy.deepcopy(D.SKELETON)
SKELETON['name'] = 'ibex'
SKELETON['about'] = 'The ibex: 32 bones. Metres; +z his nose, +x his left, y up, the ground at y = 0. A bone turns about its head.'
for _b in SKELETON['bones']:
    _n = _b['name']
    _b['head'] = fore(_b['head']) if _n in _HEAD_BONES else limb(_b['head']) if _n.startswith(_LEG) else trunk(_b['head'])
for _n, _p in list(SKELETON['tails'].items()):
    SKELETON['tails'][_n] = fore(_p) if _n in _HEAD_BONES else limb(_p) if _n.startswith(_LEG) else trunk(_p)
# his own ears and tail (below) set their bones
_EAR_BASE = fore((0.078, 1.745, 0.905))
_EAR_LEAN = (0.90, 0.42, -0.32)
_EAR_LEN = 0.092
_n = math.sqrt(sum(v * v for v in _EAR_LEAN))
for _sfx, _sg in (('_L', 1), ('_R', -1)):
    SKELETON['tails']['ear' + _sfx] = [round(_sg * (_EAR_BASE[0] + _EAR_LEAN[0] / _n * _EAR_LEN), 4), round(_EAR_BASE[1] + _EAR_LEAN[1] / _n * _EAR_LEN, 4),
                                       round(_EAR_BASE[2] + _EAR_LEAN[2] / _n * _EAR_LEN, 4)]
_eye = fore(D.EYE['at'])
SKELETON['marks'] = dict(
    about='sole: the middle of each foot on the ground, as z; eye: where he looks from; height: the withers.',
    soleFore=round(D.SKELETON['marks']['soleFore'] * _Z, 4), soleHind=round(D.SKELETON['marks']['soleHind'] * _Z, 4),
    eye=[0, _eye[1], _eye[2]], height=round(fy(1.335), 3), length=1.60)

# ---------------------------------------------------------------- trunk, neck, head
HULL = []
for _i, (_a, _b, _hw, _at, _qa, _qb) in enumerate(D.HULL):
    if _i >= 10:
        HULL.append((yz(*_a), yz(*_b), round(_hw * _S * _NECK_W[min(_i - 10, 2)] / 0.70, 4), _at, _qa, _qb))
    else:
        HULL.append(((round(fy(_a[0]), 4), round(_a[1] * _Z, 4)), (round(fy(_b[0]), 4), round(_b[1] * _Z, 4)), round(_hw * _W, 4), _at, _qa, _qb))
HIND_HOLE = D.HIND_HOLE
FORE_HOLE = D.FORE_HOLE
THROAT = D.THROAT
HALF = D.HALF
HOLE_J = D.HOLE_J
CAPS = (-0.010, 0.006)
SETOUT = dict(fore=(0.016, 0.014, -0.006), hind=(0.018, 0.006, -0.008))
RIM_UP = 0.09
LEG_GROW = 1.0


def _rings(table):
    out = []
    for y, zf, zb, xc, wo, wi, e in table:
        mid, half = (zf + zb) / 2 * _Z, (zf - zb) / 2 * _LD
        out.append((round(fy(y), 4), round(mid + half, 4), round(mid - half, 4), round(xc * _LX, 4), round(wo * _LW, 4), round(wi * _LW, 4), e))
    return out


# ---------------------------------------------------------------- legs (the left; the right is its mirror)
FORE = _rings(D.FORE)
HIND = _rings(D.HIND)
FEET = 'hooves'
TEETH = 'grazer'
HORN = (0.030, 0.027, 0.024, 0.55)

# ---------------------------------------------------------------- small parts
# the ear: small, held out and a little back under the horn's root
EAR = dict(base=tuple(_EAR_BASE), length=_EAR_LEN, lean=_EAR_LEAN,
           rings=((0.008, 0.020, 0.013), (0.034, 0.027, 0.009), (0.064, 0.021, 0.006), (0.085, 0.007, 0.004)))
EYE = dict(at=tuple(_eye), r=0.0135, forward=0.25, iris=((0.50, 0.36, 0.14), (0.24, 0.16, 0.06)))
_nose = fore(D.NOSE['at'])
NOSE = dict(at=(0.0, _nose[1], _nose[2]), r=(0.019, 0.015, 0.011), colour=(0.040, 0.032, 0.032, 0.55))
# the lower jaw: each of the deer's stations, its top and its bottom put through the head's map
JAW = []
for _z, _top, _bot, _hw in D.JAW:
    (_ty, _tz), (_by, _bz) = yz(_top, _z), yz(_bot, _z)
    JAW.append((round((_tz + _bz) / 2, 4), _ty, _by, round(_hw * 0.86, 4)))
# the tail: short, dark, carried close
TAIL = [((round(fy(y), 4), round(z * _Z, 4)), round(r * 0.85, 4)) for (y, z), r in D.TAIL]
TAIL_UNDER = 0.2


def _horn():
    """One horn: an arc from the skull's top, up and then back over the neck and down, a little out, thick at the
    root, knotted along it. Its length along the curve and how far it turns are a grown male's of the photographs."""
    top = yz(1.748, 0.955)
    th0, turn, length = math.radians(95), math.radians(150), 0.72
    rad = length / turn
    run = []
    n = 15
    for i in range(n):
        t = i / (n - 1)
        th = th0 + turn * t                                    # the way it runs: up, back, then down
        z = top[1] + 0.012 + rad * (math.sin(th) - math.sin(th0))
        y = top[0] - 0.014 - rad * (math.cos(th) - math.cos(th0))
        x = 0.034 + 0.10 * t ** 1.3
        r = 0.036 * (1 - 0.88 * t ** 1.7) * (1.10 if i % 2 == 1 and i < n - 2 else 1.0)
        run.append(((round(x, 4), round(y, 4), round(z, 4)), round(r, 4)))
    return run


# the horns (the builder's ANTLERS: runs of place and radius, the left one's)
ANTLERS = dict(colour=(0.26, 0.21, 0.15, 0.7), tip=(0.46, 0.40, 0.31), runs=[_horn()])
# the beard: a tuft hung from the chin (on the jaw's bone)
_chin = JAW[3]
BEARD = dict(colour=(0.060, 0.042, 0.032, 0.9), run=[
    ((0.0, _chin[2] + 0.004, _chin[0] - 0.012), 0.015), ((0.0, _chin[2] - 0.040, _chin[0] - 0.026), 0.021),
    ((0.0, _chin[2] - 0.090, _chin[0] - 0.040), 0.016), ((0.0, _chin[2] - 0.140, _chin[0] - 0.048), 0.004)])
# the fur
FUR_COVER = 1.0
# his locks are one brown to their tips: no pale bands near them (they read as a fawn's spots)
FUR_GRIZZLE = False
FUR_BEND = 0.07


def lerp(a, b, t):
    return a + (b - a) * t


def sstep(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)
