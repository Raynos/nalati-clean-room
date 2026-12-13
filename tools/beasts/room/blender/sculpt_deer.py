# The deer's flesh: what stands out of his measures (anatomy_deer.py) and what is cut into them.
import math


def shapes(ell, bar, side):
    R = math.radians
    MASSES = [
        # ---- the fore end: the withers, the shoulder laid on the ribs, the breast
        ell((0.0, 1.312, 0.460), (0.090, 0.050, 0.200), 0.020, way=(0, 1, 0)),                        # the withers
        ell((0.170, 0.985, 0.500), (0.080, 0.220, 0.120), 0.075, tilt=R(20), way=(1, 0, 0)),          # the shoulder's muscle
        bar([(0.150, 1.200, 0.430), (0.176, 1.050, 0.500), (0.166, 0.930, 0.575)], 0.036, 0.022),     # the blade's ridge, from the withers to the shoulder's point
        ell((0.130, 0.905, 0.605), (0.060, 0.070, 0.050), 0.020, way=(0.5, 0, 0.85)),                 # the point of the shoulder
        ell((0.160, 0.800, 0.420), (0.055, 0.110, 0.070), 0.032, tilt=R(-18), way=(1, 0, -0.1)),      # the arm, above the elbow
        ell((0.060, 0.920, 0.640), (0.070, 0.120, 0.050), 0.020, way=(0.1, 0, 1)),                    # the breast
        ell((0.156, 0.620, 0.470), (0.030, 0.090, 0.035), 0.006, way=(0.8, 0, 0.6)),                  # the forearm's muscle
        # ---- the neck: its muscle from the shoulder to the poll
        bar([(0.070, 1.250, 0.620), (0.062, 1.480, 0.760), (0.052, 1.660, 0.860)], 0.060, 0.012),
        # ---- the back and the ribs
        bar([(0.060, 1.250, -0.450), (0.065, 1.240, -0.050), (0.060, 1.270, 0.300)], 0.070, 0.012),   # the long back muscle
        ell((0.190, 0.980, 0.080), (0.080, 0.230, 0.190), 0.050, way=(1, -0.2, 0)),                   # the ribs' swell
        ell((0.175, 1.060, -0.270), (0.080, 0.170, 0.090), -0.060, way=(1, 0, 0)),                    # the flank's hollow, under the loin
        ell((0.185, 1.000, 0.285), (0.080, 0.250, 0.055), -0.055, way=(1, 0, 0)),                     # the hollow behind the shoulder and the elbow
        ell((0.130, 1.100, 0.660), (0.075, 0.200, 0.050), -0.040, way=(1, 0, 0.3)),                   # the hollow before the shoulder, where the neck sets on
        ell((0.165, 0.960, -0.690), (0.065, 0.200, 0.035), -0.026, way=(1, 0, -0.4)),                 # the groove down the back of the haunch
        # ---- the quarters
        ell((0.160, 1.020, -0.520), (0.090, 0.240, 0.160), 0.078, way=(1, 0, 0)),                     # the haunch
        ell((0.090, 0.950, -0.740), (0.070, 0.160, 0.050), 0.018, way=(0.25, 0, -1)),                 # the back of the thigh
        ell((0.150, 0.800, -0.360), (0.045, 0.090, 0.050), 0.014, way=(0.4, 0, 0.9)),                 # over the stifle
        ell((0.155, 0.640, -0.560), (0.035, 0.100, 0.070), 0.014, way=(1, 0, 0)),                     # the gaskin
        ell((0.150, 1.240, -0.420), (0.045, 0.035, 0.050), 0.030, way=(0.6, 0.8, 0)),                 # the hip's point
        # ---- the head
        ell((0.070, 1.585, 1.000), (0.030, 0.070, 0.070), 0.010, way=(1, -0.2, 0)),                   # the cheek, over the jaw's angle
        ell((0.058, 1.712, 1.060), (0.026, 0.020, 0.035), 0.007),                                     # the brow over the eye
        ell((0.064, 1.675, 1.087), (0.018, 0.018, 0.024), -0.006, way=(1, 0, 0.2)),                   # the eye's socket
        ell((0.056, 1.742, 0.955), (0.030, 0.020, 0.032), 0.012, way=(0.2, 1, 0)),                    # the antler's root
        ell((0.120, 1.790, 0.895), (0.035, 0.070, 0.020), 0.008, way=(-0.2, 0, -1)),                  # the ear's back
    ]
    DETAIL = [
        # the ear's hollow
        ell((0.150, 1.810, 0.900), (0.030, 0.070, 0.020), -0.008, way=(0.3, 0, 0.95)),
        # the upper lip's edge, the nostril, the pit before the eye
        bar([(0.060, 1.522, 1.110), (0.046, 1.516, 1.185), (0.038, 1.494, 1.262), (0.030, 1.480, 1.310)], 0.008, 0.003),
        ell((0.022, 1.530, 1.316), (0.010, 0.008, 0.008), -0.005, way=(0.6, 0, 0.8)),
        ell((0.056, 1.655, 1.125), (0.010, 0.008, 0.020), -0.004, way=(1, 0, 0)),
        # the elbow's point; the knee's bone
        ell((0.150, 0.760, 0.366), (0.025, 0.035, 0.022), 0.006, way=(0.2, 0, -1)),
        ell((0.146, 0.420, 0.497), (0.018, 0.025, 0.012), 0.004, way=(0, 0, 1)),
        # the tendon of the hind leg, from the gaskin to the hock's point, and the hollow either side of it
        bar([(0.150, 0.490, -0.722), (0.152, 0.620, -0.672)], 0.012, 0.006),
        bar([(0.176, 0.500, -0.680), (0.178, 0.600, -0.630)], 0.016, -0.006),
        bar([(0.126, 0.500, -0.680), (0.128, 0.600, -0.630)], 0.016, -0.005),
    ]
    # the cleft of each foot, fore and hind
    for z0, z1, x0 in ((0.521, 0.438, 0.146), (-0.596, -0.676, 0.152)):
        DETAIL.append(bar([(x0, 0.100, z1), (x0, 0.050, (z0 + z1) / 2), (x0, 0.005, z0 + 0.004)], 0.010, -0.010))
    return MASSES, DETAIL
