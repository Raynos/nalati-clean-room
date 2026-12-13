# The ibex's flesh: the deer's (sculpt_deer.py) put through the maps that made his measures from the deer's
# (anatomy_ibex.py), then his own: a goat's deep chest and thick neck, the boss his horns stand on, a short deep face.
import math

import anatomy_ibex as A
import sculpt_deer


def shapes(ell, bar, side):
    def place(p):
        """A place of the deer's as his: of the neck and head, of a leg, or of the trunk."""
        return tuple(A.fore(p) if A.is_fore(p) else A.limb(p) if p[1] < 0.70 else A.trunk(p))

    def size(p, r):
        if A.is_fore(p):
            return (r[0] * 0.86, r[1] * A._S, r[2] * A._S)
        k = (A.fy(p[1] + 0.05) - A.fy(p[1] - 0.05)) / 0.10
        return (r[0] * A._W, r[1] * k, r[2] * A._Z)

    # (a form stands as far out of him as it did of the deer, less a fifth: he is the smaller beast)
    def ell_(c, r, amp, **kw):
        return ell(place(c), size(c, r), amp * 0.8, **kw)

    def bar_(pts, r, amp, **kw):
        return bar([place(p) for p in pts], r * 0.85, amp * 0.8, **kw)

    def side_(pts, r, amp, **kw):
        return side([(A.fy(y), z * A._Z) for y, z in pts], r * 0.85, amp * 0.8, **kw)

    MASSES, DETAIL = sculpt_deer.shapes(ell_, bar_, side_)
    hy, hz = A.yz(1.748, 0.955)
    MASSES += [
        # the boss of the skull his horns stand on, and the brow's ridge before it
        ell((0.030, hy - 0.010, hz + 0.010), (0.040, 0.026, 0.040), 0.014, way=(0.2, 1, 0.2)),
        # a goat's chest: deep between the forelegs, the breastbone forward of them
        ell((0.0, 0.560, 0.420), (0.090, 0.090, 0.110), 0.022, way=(0, -0.6, 0.8)),
        # the neck: thick from the withers to the poll, and its crest
        bar([(0.050, 0.940, 0.470), (0.048, 1.030, 0.570), (0.040, 1.120, 0.670)], 0.070, 0.016),
        bar([(0.0, 1.000, 0.440), (0.0, 1.090, 0.560), (0.0, 1.170, 0.660)], 0.040, 0.012, way=(0, 0.8, -0.5)),
        # the bridge of his nose: a goat's is a little arched
        ell((0.0, 1.135, 0.890), (0.026, 0.016, 0.060), 0.006, way=(0, 1, 0.3)),
    ]
    return MASSES, DETAIL
