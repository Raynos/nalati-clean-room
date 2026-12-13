# The leopard's flesh: what stands out of his measures (anatomy_leopard.py) and what is cut into them.
import math


def shapes(ell, bar, side):
    R = math.radians
    MASSES = [
        # ---- the fore hand: a cat's shoulder is all muscle, the blade's top standing at the withers
        ell((0.110, 0.560, 0.290), (0.055, 0.170, 0.095), 0.014, tilt=R(26), way=(1, 0, 0)),          # the shoulder
        ell((0.098, 0.500, 0.410), (0.055, 0.065, 0.050), 0.010, way=(0.5, 0, 0.85)),                 # the point of the shoulder
        ell((0.116, 0.455, 0.250), (0.050, 0.100, 0.070), 0.012, tilt=R(-20), way=(1, 0, -0.1)),      # the upper arm, above the elbow
        ell((0.045, 0.470, 0.440), (0.060, 0.080, 0.045), 0.012, way=(0.1, 0, 1)),                    # the breast
        ell((0.112, 0.300, 0.330), (0.034, 0.080, 0.040), 0.008, way=(0.8, 0, 0.6)),                  # the forearm's muscle
        # ---- the back and the loin
        bar([(0.045, 0.700, -0.24), (0.050, 0.690, 0.0), (0.045, 0.695, 0.20)], 0.055, 0.004),        # the long back muscle
        ell((0.110, 0.500, -0.060), (0.055, 0.080, 0.070), -0.008),                                   # the flank's hollow
        # ---- the quarters: a jumper's
        ell((0.118, 0.580, -0.330), (0.070, 0.170, 0.140), 0.018, way=(1, 0, 0)),                     # the haunch
        ell((0.070, 0.530, -0.470), (0.070, 0.130, 0.050), 0.012, way=(0.25, 0, -1)),                 # the back of the thigh
        ell((0.115, 0.450, -0.170), (0.045, 0.085, 0.045), 0.010, way=(0.4, 0, 0.9)),                 # over the stifle
        ell((0.120, 0.320, -0.300), (0.034, 0.085, 0.060), 0.010, way=(1, 0, 0)),                     # the gaskin
        # ---- the head
        ell((0.076, 0.716, 0.648), (0.034, 0.052, 0.054), 0.010, way=(1, 0, 0)),                      # the cheek: the jaw's muscle
        ell((0.040, 0.832, 0.708), (0.028, 0.014, 0.024), 0.006),                                     # the brow over the eye
        ell((0.0, 0.842, 0.684), (0.014, 0.018, 0.046), -0.004),                                      # the furrow up the forehead
        ell((0.032, 0.716, 0.766), (0.026, 0.026, 0.030), 0.012, way=(1, 0, 0.4)),                    # the whisker pad
        ell((0.0, 0.782, 0.748), (0.022, 0.012, 0.034), 0.005, way=(0, 1, 0)),                        # the bridge of the nose: broad
        ell((0.050, 0.796, 0.716), (0.018, 0.018, 0.020), -0.006, way=(0.7, 0, 0.7)),                 # the eye's socket
        ell((0.086, 0.876, 0.632), (0.030, 0.034, 0.016), 0.010, way=(-0.2, 0, -1)),                  # the ear's cup, open forward
    ]
    DETAIL = [
        # the ear's hollow
        ell((0.088, 0.872, 0.638), (0.024, 0.030, 0.016), -0.008, way=(0.45, 0, 0.9)),
        # the upper lip's edge and the parting under the nose
        bar([(0.068, 0.676, 0.700), (0.064, 0.680, 0.730), (0.052, 0.684, 0.760), (0.024, 0.690, 0.788)], 0.009, 0.004),
        bar([(0.0, 0.732, 0.795), (0.0, 0.708, 0.794), (0.0, 0.690, 0.790)], 0.006, -0.004),
        # under the eye, the cheek bone's ridge
        bar([(0.066, 0.770, 0.700), (0.086, 0.762, 0.660), (0.090, 0.764, 0.620)], 0.013, 0.004),
        # the elbow's point; the wrist's pad
        ell((0.102, 0.375, 0.236), (0.026, 0.032, 0.022), 0.005, way=(0.2, 0, -1)),
        ell((0.098, 0.146, 0.266), (0.016, 0.018, 0.012), 0.005, way=(0, 0, -1)),
        # the tendon of the hind leg, from the gaskin to the hock's point, and the hollow before it
        bar([(0.105, 0.195, -0.437), (0.107, 0.300, -0.412)], 0.013, 0.005),
        bar([(0.128, 0.205, -0.408), (0.130, 0.280, -0.380)], 0.015, -0.005),
        bar([(0.082, 0.205, -0.408), (0.084, 0.280, -0.380)], 0.015, -0.004),
        # the shoulder: the furrow behind the upper arm and the one where the neck sets on; the flank's fold
        side([(0.640, 0.19), (0.530, 0.19), (0.420, 0.205)], 0.022, -0.005),
        side([(0.680, 0.38), (0.590, 0.42), (0.510, 0.45)], 0.020, -0.004),
        side([(0.620, -0.16), (0.530, -0.15), (0.450, -0.16)], 0.020, -0.004),
    ]
    # the toes: three partings a paw, fore and hind
    for z0, z1, x0 in ((0.412, 0.360, 0.098), (-0.308, -0.356, 0.105)):
        for dx in (-0.026, 0.0, 0.026):
            DETAIL.append(bar([(x0 + dx, 0.052, z1), (x0 + dx * 1.1, 0.032, (z0 + z1) / 2), (x0 + dx * 1.2, 0.004, z0 + 0.004)], 0.008, -0.008))
    return MASSES, DETAIL
