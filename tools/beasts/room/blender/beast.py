# Which beast is being built (BEAST=wolf in the environment), its measures (anatomy_<beast>.py) as A, its flesh
# (sculpt_<beast>.py) as S, and the two shapes every measure is read through: a section of the hull, a ring of a leg.
import importlib
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
NAME = os.environ.get('BEAST', 'wolf')
A = importlib.import_module('anatomy_' + NAME)
BONES = A.SKELETON['bones']
NAMES = [b['name'] for b in BONES]
INDEX = {n: i for i, n in enumerate(NAMES)}


def head_of(name):
    return BONES[INDEX[name]]['head']


def hull_point(st, t, off=0.0):
    """The point of a station's section at angle t (0 at A, pi at B, the left side between)."""
    (ay, az), (by, bz), w, q, ea, eb = st
    uy, uz = ay - by, az - bz
    L = math.hypot(uy, uz)
    cu, cv = math.sin(t), math.cos(t)
    b = L * (1 - q) if cv >= 0 else L * q
    e = ea if cv >= 0 else eb
    R = 1.0 / (abs(cu / w) ** e + abs(cv / b) ** e) ** (1.0 / e) + off
    return (cu * R, by + q * uy + uy / L * cv * R, bz + q * uz + uz / L * cv * R)


def leg_point(row, a, grow=1.0):
    """The point of a leg's ring at angle a (0 its front, a quarter turn the outer side)."""
    y, zf, zb, xc, wo, wi, e = row
    grow = grow * A.LEG_GROW
    rz, zc = (zf - zb) / 2 * grow, (zf + zb) / 2
    cu, cv = math.sin(a), math.cos(a)
    w = (wo if cu >= 0 else wi) * grow
    R = 1.0 / (abs(cu / w) ** e + abs(cv / rz) ** e) ** (1.0 / e)
    return (xc + cu * R, y, zc + cv * R)


def station(f):
    """The measures between two stations."""
    i = min(len(A.HULL) - 2, max(0, int(math.floor(f))))
    t = f - i
    a, b = A.HULL[i], A.HULL[i + 1]
    mix = lambda x, y: x + (y - x) * t
    return ((mix(a[0][0], b[0][0]), mix(a[0][1], b[0][1])), (mix(a[1][0], b[1][0]), mix(a[1][1], b[1][1])), mix(a[2], b[2]), mix(a[3], b[3]), mix(a[4], b[4]), mix(a[5], b[5]))
