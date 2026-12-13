// Bodies keep apart (clip QA B, 2026-12-13): riders rode through each other and through the rider's horse, and the
// wild herd ran through him and through itself. A horse is not the circle he was kept apart by, which is short of
// his length fore and aft: he is a capsule along his heading. The enemy simulation (src/play/encounters.ts) and the
// wild herd (src/game/ai/herd.ts) both keep their horses apart by it, and the rider's own horse is one too.

/** A horse as bodies keep apart: `half` m either side of his middle along his heading, `r` m round. */
export const HORSE_BODY = { half: 0.85, r: 0.5 };

/** The closest points of two segments in the ground plane (a from a0 to a1, b from b0 to b1): out = [ax, az, bx, bz]. */
export function closestSegs(a0x: number, a0z: number, a1x: number, a1z: number, b0x: number, b0z: number, b1x: number, b1z: number, out: number[]): number[] {
  const ux = a1x - a0x, uz = a1z - a0z, vx = b1x - b0x, vz = b1z - b0z, wx = a0x - b0x, wz = a0z - b0z;
  const A = ux * ux + uz * uz, B = ux * vx + uz * vz, C = vx * vx + vz * vz, D = ux * wx + uz * wz, E = vx * wx + vz * wz;
  const den = A * C - B * B;
  let s = A > 1e-9 && den > 1e-9 ? (B * E - C * D) / den : 0;
  s = s < 0 ? 0 : s > 1 ? 1 : s;
  let t = C > 1e-9 ? (B * s + E) / C : 0;
  if (t < 0 || t > 1) {
    t = t < 0 ? 0 : 1;
    s = A > 1e-9 ? (B * t - D) / A : 0;
    s = s < 0 ? 0 : s > 1 ? 1 : s;
  }
  out[0] = a0x + ux * s; out[1] = a0z + uz * s; out[2] = b0x + vx * t; out[3] = b0z + vz * t;
  return out;
}

const _seg = [0, 0, 0, 0];

/**
 * From body a's nearest point to body b's, in the ground plane, writing [dx, dz] into out. Each is a segment `half`
 * m either side of (x, z) along its heading (half 0: a point, a circle's centre). Returns out.
 */
export function capsuleGap(ax: number, az: number, ayaw: number, ahalf: number, bx: number, bz: number, byaw: number, bhalf: number, out: number[]): number[] {
  if (ahalf <= 0 && bhalf <= 0) {
    out[0] = bx - ax;
    out[1] = bz - az;
    return out;
  }
  const fa = Math.sin(ayaw) * ahalf, ga = Math.cos(ayaw) * ahalf, fb = Math.sin(byaw) * bhalf, gb = Math.cos(byaw) * bhalf;
  const c = closestSegs(ax - fa, az - ga, ax + fa, az + ga, bx - fb, bz - gb, bx + fb, bz + gb, _seg);
  out[0] = c[2] - c[0];
  out[1] = c[3] - c[1];
  return out;
}
