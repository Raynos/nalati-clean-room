# The boar's flesh: what stands out of his measures (anatomy_boar.py) and what is cut into them.
import math


def shapes(ell, bar, side):
    R = math.radians
    MASSES = [
        # ---- the fore end: the hump of the shoulders, the shield over them
        ell((0.0, 0.955, 0.360), (0.110, 0.060, 0.200), 0.018, way=(0, 1, 0)),                        # the withers' hump
        ell((0.165, 0.700, 0.340), (0.080, 0.230, 0.150), 0.020, tilt=R(20), way=(1, 0, 0)),          # the shoulder's shield
        ell((0.130, 0.560, 0.510), (0.070, 0.080, 0.060), 0.012, way=(0.5, 0, 0.85)),                 # the point of the shoulder
        ell((0.150, 0.520, 0.300), (0.060, 0.120, 0.080), 0.012, tilt=R(-18), way=(1, 0, -0.1)),      # the arm, above the elbow
        ell((0.060, 0.500, 0.560), (0.080, 0.100, 0.050), 0.014, way=(0.1, 0, 1)),                    # the breast
        ell((0.140, 0.330, 0.395), (0.036, 0.070, 0.040), 0.006, way=(0.8, 0, 0.6)),                  # the forearm's muscle
        # ---- the back and the belly
        bar([(0.060, 0.830, -0.30), (0.065, 0.880, -0.05), (0.060, 0.925, 0.15)], 0.07, 0.006),       # the long back muscle
        ell((0.170, 0.480, -0.080), (0.080, 0.110, 0.200), 0.010, way=(1, -0.3, 0)),                  # the belly's swell
        # ---- the quarters: round hams
        ell((0.150, 0.640, -0.420), (0.090, 0.200, 0.160), 0.022, way=(1, 0, 0)),                     # the ham
        ell((0.090, 0.580, -0.590), (0.080, 0.150, 0.050), 0.012, way=(0.25, 0, -1)),                 # the back of the thigh
        ell((0.140, 0.470, -0.300), (0.050, 0.090, 0.050), 0.008, way=(0.4, 0, 0.9)),                 # over the stifle
        ell((0.145, 0.340, -0.460), (0.036, 0.080, 0.060), 0.008, way=(1, 0, 0)),                     # the gaskin
        # ---- the head
        ell((0.105, 0.572, 0.825), (0.050, 0.100, 0.085), 0.016, way=(1, -0.2, 0)),                   # the jowl
        ell((0.085, 0.782, 0.875), (0.034, 0.026, 0.040), 0.008),                                     # the brow over the eye
        ell((0.060, 0.620, 1.038), (0.030, 0.040, 0.070), 0.008, way=(1, 0.2, 0)),                    # the cheek's swell over the tusk's root
        ell((0.000, 0.640, 1.133), (0.050, 0.030, 0.030), 0.006, way=(0, 1, 0.3)),                      # the snout's end rises to the disc
        ell((0.092, 0.750, 0.917), (0.018, 0.018, 0.024), -0.006, way=(1, 0, 0.2)),                   # the eye's socket
        ell((0.105, 0.937, 0.773), (0.032, 0.066, 0.022), 0.012, way=(-0.2, 0, -1)),                  # the ear's cup, open forward
    ]
    DETAIL = [
        # the ear's hollow
        ell((0.120, 0.955, 0.778), (0.028, 0.062, 0.022), -0.010, way=(0.45, 0, 0.9)),
        # the upper lip's edge, and the fold at the corner of the mouth
        bar([(0.088, 0.505, 0.935), (0.078, 0.517, 0.995), (0.058, 0.520, 1.090), (0.042, 0.530, 1.160)], 0.012, 0.004),
        bar([(0.100, 0.495, 0.940), (0.106, 0.462, 0.912), (0.104, 0.430, 0.890)], 0.014, -0.005),
        # the wrinkles of the snout behind the disc
        bar([(0.0, 0.632, 1.120), (0.036, 0.612, 1.125), (0.046, 0.570, 1.130)], 0.007, -0.003),
        bar([(0.0, 0.662, 1.085), (0.044, 0.636, 1.090), (0.056, 0.582, 1.096)], 0.007, -0.003),
        # the elbow's point; the knee's bone
        ell((0.137, 0.400, 0.305), (0.028, 0.036, 0.024), 0.006, way=(0.2, 0, -1)),
        ell((0.132, 0.195, 0.432), (0.018, 0.022, 0.012), 0.004, way=(0, 0, 1)),
        # the tendon of the hind leg, from the gaskin to the hock's point, and the hollow before it
        bar([(0.130, 0.220, -0.565), (0.132, 0.340, -0.540)], 0.014, 0.006),
        bar([(0.156, 0.235, -0.530), (0.158, 0.320, -0.500)], 0.016, -0.006),
        bar([(0.104, 0.235, -0.530), (0.106, 0.320, -0.500)], 0.016, -0.005),
        # the shield's edge behind the shoulder, the fold where the neck sets on, the flank's fold
        side([(0.840, 0.200), (0.660, 0.190), (0.480, 0.215)], 0.030, -0.007),
        side([(0.860, 0.560), (0.700, 0.600), (0.540, 0.620)], 0.026, -0.006),
        side([(0.760, -0.240), (0.600, -0.220), (0.460, -0.240)], 0.026, -0.006),
        # the ribs, faint under the hide
        side([(0.760, 0.04), (0.600, 0.01), (0.460, 0.03)], 0.016, 0.002),
        side([(0.760, 0.12), (0.600, 0.09), (0.450, 0.11)], 0.016, 0.002),
    ]
    # the cleft of each foot, fore and hind
    for z0, z1, x0 in ((0.462, 0.420, 0.132), (-0.428, -0.470, 0.130)):
        DETAIL.append(bar([(x0, 0.070, z1), (x0, 0.035, (z0 + z1) / 2), (x0, 0.004, z0 + 0.004)], 0.008, -0.008))
    return MASSES, DETAIL
