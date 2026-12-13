# The wolf's flesh: what stands out of his measures (anatomy_wolf.py) and what is cut into them.
import math


def shapes(ell, bar, side):
    R = math.radians
    MASSES = [
        # ---- the fore hand
        ell((0.100, 0.610, 0.300), (0.050, 0.170, 0.090), 0.012, tilt=R(28), way=(1, 0, 0)),          # the shoulder blade's muscles
        ell((0.085, 0.545, 0.405), (0.050, 0.060, 0.050), 0.010, way=(0.5, 0, 0.85)),                 # the point of the shoulder
        ell((0.105, 0.500, 0.250), (0.045, 0.110, 0.070), 0.012, tilt=R(-20), way=(1, 0, -0.1)),      # the triceps, above the elbow
        ell((0.040, 0.520, 0.440), (0.050, 0.080, 0.045), 0.012, way=(0.1, 0, 1)),                    # the breast
        ell((0.098, 0.340, 0.305), (0.028, 0.070, 0.035), 0.006, way=(0.8, 0, 0.6)),                  # the forearm's muscle
        # ---- the back and the loin
        bar([(0.040, 0.775, -0.20), (0.045, 0.770, 0.0), (0.040, 0.775, 0.20)], 0.05, 0.004),         # the long back muscle
        ell((0.095, 0.560, -0.040), (0.050, 0.090, 0.060), -0.010),                                   # the flank's hollow
        # ---- the quarters
        ell((0.098, 0.610, -0.215), (0.060, 0.170, 0.130), 0.015, way=(1, 0, 0)),                     # the haunch
        ell((0.060, 0.560, -0.335), (0.060, 0.130, 0.045), 0.010, way=(0.25, 0, -1)),                 # the back of the thigh
        ell((0.098, 0.470, -0.090), (0.040, 0.080, 0.040), 0.008, way=(0.4, 0, 0.9)),                 # the thigh's front, over the stifle
        ell((0.105, 0.340, -0.200), (0.028, 0.080, 0.055), 0.008, way=(1, 0, 0)),                     # the gaskin
        # ---- the neck
        ell((0.0, 0.845, 0.465), (0.060, 0.040, 0.110), 0.008, tilt=R(-34)),                          # the nape
        # ---- the head
        ell((0.064, 0.812, 0.655), (0.030, 0.050, 0.055), 0.009, way=(1, 0, 0)),                      # the cheek: the jaw's muscle
        ell((0.038, 0.898, 0.708), (0.026, 0.018, 0.030), 0.006),                                     # the brow over the eye
        ell((0.0, 0.905, 0.690), (0.020, 0.020, 0.050), -0.005),                                      # the furrow up the forehead
        ell((0.030, 0.805, 0.800), (0.018, 0.022, 0.050), 0.004, way=(1, 0, 0)),                      # the whisker bed
        ell((0.050, 0.868, 0.730), (0.016, 0.018, 0.022), -0.006, way=(1, 0, 0.3)),                   # the eye's socket
        ell((0.066, 0.972, 0.622), (0.024, 0.052, 0.018), 0.012, way=(-0.2, 0, -1)),                  # the ear's cup, open forward
    ]
    DETAIL = [
        # the ear's hollow, open forward and out
        ell((0.070, 0.975, 0.612), (0.020, 0.050, 0.020), -0.009, way=(0.45, 0, 0.9)),
        # the upper lip's edge, and the fold at the corner of the mouth
        bar([(0.040, 0.782, 0.705), (0.036, 0.784, 0.760), (0.030, 0.786, 0.820), (0.016, 0.788, 0.860)], 0.008, 0.003),
        # under the eye, the cheek bone's ridge
        bar([(0.058, 0.850, 0.700), (0.070, 0.846, 0.660), (0.070, 0.850, 0.620)], 0.012, 0.004),
        # the elbow's point and the hollow before it; the wrist's pad
        ell((0.090, 0.405, 0.228), (0.022, 0.030, 0.020), 0.005, way=(0.2, 0, -1)),
        ell((0.085, 0.160, 0.262), (0.014, 0.018, 0.012), 0.005, way=(0, 0, -1)),
        # the tendon of the hind leg, from the gaskin to the hock's point, and the hollow before it
        bar([(0.090, 0.185, -0.333), (0.092, 0.300, -0.298)], 0.012, 0.005),
        bar([(0.112, 0.200, -0.305), (0.114, 0.280, -0.275)], 0.014, -0.005),
        bar([(0.068, 0.200, -0.305), (0.070, 0.280, -0.275)], 0.014, -0.004),
        # the last ribs, faint
        side([(0.640, 0.02), (0.540, -0.005), (0.460, 0.01)], 0.012, 0.0015),
        side([(0.640, 0.08), (0.540, 0.055), (0.450, 0.07)], 0.012, 0.0015),
        # the shoulder: the furrow behind the triceps and the one where the neck sets on
        side([(0.700, 0.20), (0.580, 0.20), (0.460, 0.215)], 0.022, -0.005),
        side([(0.740, 0.36), (0.640, 0.41), (0.560, 0.44)], 0.020, -0.004),
        # the flank's fold from the hip down to the stifle
        side([(0.660, -0.08), (0.560, -0.07), (0.470, -0.08)], 0.020, -0.004),
    ]
    # the toes: three partings a paw, fore and hind
    for z0, z1, x0 in ((0.372, 0.330, 0.085), (-0.236, -0.275, 0.090)):
        for dx in (-0.020, 0.0, 0.020):
            DETAIL.append(bar([(x0 + dx, 0.050, z1), (x0 + dx * 1.1, 0.030, (z0 + z1) / 2), (x0 + dx * 1.2, 0.004, z0 + 0.004)], 0.007, -0.007))
    return MASSES, DETAIL
