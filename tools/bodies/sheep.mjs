// The sheep (order 2.9), built in code: a fat-rumped steppe sheep, 0.72 m at
// the shoulder. A woolly hull from the rump along the back and up the neck, a
// bare head with a roman nose and hanging ears, four thin legs that come out
// of the wool at the elbow and the stifle, cloven hooves, and the fat rump.
// The wool is lumps in the hull, not a texture: it shades as fleece and its
// outline is broken. Vertex colour is the kit's mask, so one body wears any
// fleece: wool is coat, face and legs are points.
import { Body, KIND, TAU, hash2, lerp, noise2, sstep } from './kit.mjs';
import { buildHull, buildLeg } from './beast.mjs';

export const SKELETON = {
  name: 'sheep',
  about: 'The sheep of order 2.9: 27 bones. Metres; +z her nose, +x her left, y up, the ground at y = 0. A bone turns about its head.',
  bones: [
    { name: 'root', parent: null, head: [0, 0.56, 0] },
    { name: 'spine2', parent: 'root', head: [0, 0.6, -0.02] },
    { name: 'spine1', parent: 'spine2', head: [0, 0.61, -0.22] },
    { name: 'spine3', parent: 'spine2', head: [0, 0.62, 0.18] },
    { name: 'neck1', parent: 'spine3', head: [0, 0.7, 0.34] },
    { name: 'neck2', parent: 'neck1', head: [0, 0.82, 0.44] },
    { name: 'head', parent: 'neck2', head: [0, 0.91, 0.5] },
    { name: 'jaw', parent: 'head', head: [0, 0.83, 0.555] },
    { name: 'ear_L', parent: 'head', head: [0.06, 0.955, 0.512] },
    { name: 'ear_R', parent: 'head', head: [-0.06, 0.955, 0.512] },
    { name: 'tail1', parent: 'spine1', head: [0, 0.68, -0.47] },

    { name: 'upper_f_L', parent: 'spine3', head: [0.1, 0.56, 0.25] },
    { name: 'lower_f_L', parent: 'upper_f_L', head: [0.105, 0.42, 0.215] },
    { name: 'cannon_f_L', parent: 'lower_f_L', head: [0.1, 0.245, 0.23] },
    { name: 'foot_f_L', parent: 'cannon_f_L', head: [0.1, 0.09, 0.23] },
    { name: 'upper_f_R', parent: 'spine3', head: [-0.1, 0.56, 0.25] },
    { name: 'lower_f_R', parent: 'upper_f_R', head: [-0.105, 0.42, 0.215] },
    { name: 'cannon_f_R', parent: 'lower_f_R', head: [-0.1, 0.245, 0.23] },
    { name: 'foot_f_R', parent: 'cannon_f_R', head: [-0.1, 0.09, 0.23] },

    { name: 'upper_h_L', parent: 'spine1', head: [0.11, 0.6, -0.3] },
    { name: 'lower_h_L', parent: 'upper_h_L', head: [0.115, 0.45, -0.24] },
    { name: 'cannon_h_L', parent: 'lower_h_L', head: [0.11, 0.265, -0.375] },
    { name: 'foot_h_L', parent: 'cannon_h_L', head: [0.11, 0.09, -0.335] },
    { name: 'upper_h_R', parent: 'spine1', head: [-0.11, 0.6, -0.3] },
    { name: 'lower_h_R', parent: 'upper_h_R', head: [-0.115, 0.45, -0.24] },
    { name: 'cannon_h_R', parent: 'lower_h_R', head: [-0.11, 0.265, -0.375] },
    { name: 'foot_h_R', parent: 'cannon_h_R', head: [-0.11, 0.09, -0.335] },
  ],
  marks: {
    about: 'sole: the middle of each foot on the ground, as z; eye: where she looks from; height: the back\'s top.',
    soleFore: 0.245, soleHind: -0.322, eye: [0, 0.94, 0.6], height: 0.8, length: 1.3,
  },
};

const WOOL = [1, 0, 0, KIND.pelt];
const LOCK = [0.94, 0, 0, KIND.pelt];
const FACE = [0, 1, 0, KIND.pelt];
const HORN = [0.05, 0.043, 0.038, KIND.horn];
const mixMask = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), t < 0.5 ? a[3] : b[3]];

// top [y, z], bottom [y, z], half width, widest at, squareness above and below, weights
const HULL = [
  [0.665, -0.515, 0.5, -0.5, 0.075, 0.5, 2.0, 2.0, [['spine1', 1]]],
  [0.74, -0.47, 0.425, -0.46, 0.165, 0.5, 2.2, 2.2, [['spine1', 1]]],
  [0.8, -0.375, 0.36, -0.375, 0.212, 0.5, 2.3, 2.3, [['spine1', 1]]],
  [0.812, -0.24, 0.34, -0.24, 0.224, 0.48, 2.3, 2.4, [['spine1', 0.65], ['spine2', 0.35]]],
  [0.808, -0.1, 0.328, -0.1, 0.23, 0.46, 2.3, 2.4, [['spine2', 1]]],
  [0.804, 0.04, 0.33, 0.04, 0.23, 0.46, 2.3, 2.4, [['spine2', 0.6], ['spine3', 0.4]]],
  [0.806, 0.16, 0.345, 0.16, 0.222, 0.48, 2.3, 2.4, [['spine3', 1]]],
  [0.814, 0.255, 0.37, 0.285, 0.208, 0.5, 2.2, 2.3, [['spine3', 1]]],
  [0.83, 0.325, 0.425, 0.39, 0.18, 0.5, 2.1, 2.2, [['spine3', 0.7], ['neck1', 0.3]]],
  [0.885, 0.37, 0.5, 0.47, 0.152, 0.5, 2.0, 2.0, [['neck1', 1]]],
  [0.94, 0.418, 0.6, 0.54, 0.125, 0.5, 2.0, 2.0, [['neck1', 0.5], ['neck2', 0.5]]],
  [0.982, 0.458, 0.7, 0.585, 0.102, 0.5, 2.0, 2.0, [['neck2', 0.75], ['head', 0.25]]],
  [0.995, 0.492, 0.77, 0.592, 0.074, 0.5, 2.0, 2.0, [['head', 0.6], ['neck2', 0.4]]],
];
// the head: from the back of the skull to the lips
const HEAD = [
  [0.985, 0.475, 0.8, 0.53, 0.058, 0.5, 2.1, 2.0, [['head', 1]]],
  [1.004, 0.525, 0.782, 0.565, 0.073, 0.55, 2.3, 2.0, [['head', 1]]],
  [0.99, 0.585, 0.766, 0.602, 0.071, 0.55, 2.4, 2.1, [['head', 1]]],
  [0.955, 0.642, 0.756, 0.645, 0.06, 0.55, 2.3, 2.2, [['head', 1]]],
  [0.908, 0.69, 0.752, 0.684, 0.049, 0.5, 2.3, 2.3, [['head', 1]]],
  [0.862, 0.724, 0.757, 0.713, 0.041, 0.5, 2.4, 2.4, [['head', 1]]],
  [0.824, 0.742, 0.768, 0.732, 0.031, 0.5, 2.4, 2.4, [['head', 1]]],
];
// y, front z, back z, middle x, half width, squareness, weights
const FORE = [
  [0.6, 0.325, 0.165, 0.085, 0.07, 2.0, [['spine3', 0.75], ['upper_f', 0.25]]],
  [0.52, 0.31, 0.172, 0.102, 0.062, 2.0, [['spine3', 0.3], ['upper_f', 0.7]]],
  [0.455, 0.288, 0.184, 0.106, 0.048, 2.0, [['upper_f', 0.7], ['lower_f', 0.3]]],
  [0.415, 0.268, 0.196, 0.105, 0.036, 2.0, [['upper_f', 0.3], ['lower_f', 0.7]]],
  [0.34, 0.256, 0.206, 0.103, 0.026, 2.0, [['lower_f', 1]]],
  [0.275, 0.253, 0.209, 0.1, 0.0225, 2.1, [['lower_f', 0.85], ['cannon_f', 0.15]]],
  [0.245, 0.258, 0.205, 0.1, 0.0265, 2.3, [['lower_f', 0.5], ['cannon_f', 0.5]]],
  [0.215, 0.251, 0.211, 0.1, 0.021, 2.2, [['cannon_f', 0.9], ['lower_f', 0.1]]],
  [0.13, 0.248, 0.214, 0.1, 0.0175, 2.2, [['cannon_f', 1]]],
  [0.1, 0.251, 0.209, 0.1, 0.0215, 2.1, [['cannon_f', 0.6], ['foot_f', 0.4]]],
  [0.07, 0.26, 0.211, 0.1, 0.0205, 2.1, [['foot_f', 1]]],
  [0.048, 0.268, 0.214, 0.1, 0.022, 2.1, [['foot_f', 1]]],
];
const HIND = [
  [0.64, -0.17, -0.45, 0.085, 0.075, 2.0, [['spine1', 0.75], ['upper_h', 0.25]]],
  [0.55, -0.185, -0.44, 0.11, 0.07, 2.1, [['spine1', 0.3], ['upper_h', 0.7]]],
  [0.47, -0.21, -0.41, 0.116, 0.056, 2.1, [['upper_h', 0.75], ['lower_h', 0.25]]],
  [0.425, -0.24, -0.39, 0.115, 0.043, 2.0, [['upper_h', 0.35], ['lower_h', 0.65]]],
  [0.36, -0.292, -0.388, 0.113, 0.03, 2.0, [['lower_h', 1]]],
  [0.295, -0.336, -0.402, 0.11, 0.024, 2.1, [['lower_h', 0.85], ['cannon_h', 0.15]]],
  [0.265, -0.342, -0.41, 0.11, 0.027, 2.3, [['lower_h', 0.5], ['cannon_h', 0.5]]],
  [0.235, -0.336, -0.39, 0.11, 0.021, 2.2, [['cannon_h', 0.9], ['lower_h', 0.1]]],
  [0.135, -0.318, -0.358, 0.11, 0.0175, 2.2, [['cannon_h', 1]]],
  [0.1, -0.312, -0.358, 0.11, 0.0215, 2.1, [['cannon_h', 0.6], ['foot_h', 0.4]]],
  [0.07, -0.304, -0.352, 0.11, 0.0205, 2.1, [['foot_h', 1]]],
  [0.048, -0.298, -0.35, 0.11, 0.022, 2.1, [['foot_h', 1]]],
];

/** The fleece's lumps: how far a place on the hull stands out, -1..1. */
function lump(st, t, seed) {
  const u = (t / TAU) * 9, v = st * 1.9;
  const big = noise2(u, v, seed, 9) - 0.5;
  const small = noise2(u * 2.4, v * 2.3, seed + 7, Math.round(9 * 2.4)) - 0.5;
  return Math.max(-1, Math.min(1, big * 2.6 + small * 1.3));
}
/** the fleece stands out by its lumps, as a share of the hull's radius */
const fleece = (st, t, m, seed) => 1 + lump(st, t, seed) * 0.085;
/** and is darker down in the partings between them, and where it hangs under her */
function fleeceShade(st, t, seed) {
  const l = lump(st, t, seed);
  const under = sstep(-0.2, -0.95, Math.cos(t));
  return (0.74 + 0.26 * sstep(-0.55, 0.35, l)) * (1 - under * 0.22);
}

export function buildSheep(detail = 1) {
  const B = new Body(SKELETON);
  const m = detail > 0.7 ? 26 : detail > 0.4 ? 14 : 8;
  const per = Math.max(1, Math.round(3 * detail));

  // ---- the woolly hull
  buildHull(B, HULL, {
    m, per,
    color: (st, k) => { const f = fleeceShade(st, (k / m) * TAU, 3); return mixMask([f, 0, 0, KIND.pelt], FACE, sstep(HULL.length - 2.1, HULL.length - 1.2, st)); },
    swell: (st, t) => lerp(fleece(st, t, m, 3), 1, sstep(HULL.length - 3, HULL.length - 1.3, st)),
    weights: (st, k, c, w) => w,
  });

  // ---- the head, bare: the underside from the cheek forward is the jaw
  buildHull(B, HEAD, {
    m: detail > 0.7 ? 14 : 8, per: Math.max(1, Math.round(2 * detail)),
    color: () => FACE,
    weights: (st, k, c, w) => (st > 2.4 ? [['head', 1 - sstep(-0.2, -0.75, c) * 0.9], ['jaw', sstep(-0.2, -0.75, c) * 0.9]] : w),
  });
  // the nose: a dark pad at the lips
  B.ball([0, 0.806, 0.742], [0.021, 0.02, 0.012], { m: 8, n: 5, color: [0.03, 0.025, 0.025, KIND.skin], weights: [['head', 1]] });

  // ---- eyes: amber, with the bar of a sheep's pupil, set on the sides of the head
  for (const s of [1, -1]) {
    B.ball([s * 0.063, 0.948, 0.585], [0.011, 0.016, 0.017], {
      m: 10, n: 6, flip: false,
      color: (lat, lon) => {
        const out = Math.sin(lon * TAU) * s; // 1 facing straight out
        const bar = out > 0.55 && Math.abs(lat - 0.5) < 0.17;
        return bar ? [0.006, 0.005, 0.004, KIND.eye] : [0.42, 0.26, 0.07, KIND.eye];
      },
      weights: [['head', 1]],
    });
    // the lid's shadow over it
    B.tuft([s * 0.058, 0.97, 0.565], [s * 0.07, 0.957, 0.612], 0.026, [s * 0.4, 0.2, 1], [0, 0.85, 0, KIND.pelt], [['head', 1]], { thick: 0.5, m: 3 });
  }

  // ---- ears: they hang out and down
  for (const s of [1, -1]) {
    const ear = s > 0 ? 'ear_L' : 'ear_R';
    B.tuft([s * 0.052, 0.957, 0.512], [s * 0.168, 0.895, 0.5], 0.062, [0, 0.25, 1], [0, 1, 0, KIND.pelt], (t) => [[ear, sstep(0, 0.3, t) * 0.9 + 0.1], ['head', 1 - (sstep(0, 0.3, t) * 0.9 + 0.1)]], { thick: 0.3, m: 5, belly: 0.5 });
  }

  // ---- legs: wool to the elbow and the stifle, bare below
  for (const s of [1, -1]) {
    for (const hind of [false, true]) {
      const table = hind ? HIND : FORE;
      const bare = hind ? [0.46, 0.4] : [0.45, 0.39];
      buildLeg(B, table, s, {
        m: detail > 0.7 ? 10 : 6, per: Math.max(1, Math.round(2 * detail)),
        color: (y) => mixMask(WOOL, FACE, sstep(bare[0], bare[1], y)),
        swell: (y, t) => lerp(1, 1 + (noise2((t / TAU) * 5, y * 22, hind ? 11 : 17, 5) - 0.5) * 0.2, sstep(bare[1], bare[0], y)),
        capEnd: false,
      });
      // the hoof: two toes of horn
      const sfx = s > 0 ? '_L' : '_R';
      const foot = (hind ? 'foot_h' : 'foot_f') + sfx;
      const x = s * table[table.length - 1][3];
      const zf = table[table.length - 1][1], zb = table[table.length - 1][2];
      for (const toe of [1, -1]) {
        const tx = x + toe * 0.0105;
        B.tube([
          { at: [tx, 0.052, (zf + zb) / 2], r: [0.0105, 0.026], color: HORN, weights: [[foot, 1]] },
          { at: [tx, 0.026, (zf + zb) / 2 + 0.006], r: [0.0115, 0.031], color: HORN, weights: [[foot, 1]] },
          { at: [tx, 0.0, (zf + zb) / 2 + 0.012], r: [0.012, 0.035], color: HORN, weights: [[foot, 1]] },
        ], { m: 6, side: [1, 0, 0], capStart: false, capEnd: true, flip: true });
      }
    }
  }

  // ---- the fat rump: a pad of wool that sits over the tail
  B.tube([
    { at: [0, 0.71, -0.46], r: [0.11, 0.05], color: WOOL, weights: [['spine1', 1]] },
    { at: [0, 0.675, -0.525], r: [0.135, 0.075], color: WOOL, weights: [['spine1', 0.5], ['tail1', 0.5]] },
    { at: [0, 0.6, -0.56], r: [0.125, 0.07], color: WOOL, weights: [['tail1', 1]] },
    { at: [0, 0.525, -0.545], r: [0.085, 0.05], color: WOOL, weights: [['tail1', 1]] },
    { at: [0, 0.48, -0.52], r: [0.03, 0.022], color: WOOL, weights: [['tail1', 1]] },
  ], { m: detail > 0.7 ? 12 : 8, side: [1, 0, 0], shape: (a, i) => 1 + (hash2(Math.round((a / TAU) * 12), i, 5) - 0.5) * 0.14 });

  // ---- a topknot of wool between the ears, and locks that break the outline along the back and the breast
  const lock = (root, tip, w, bone, across = [1, 0, 0]) => B.tuft(root, tip, w, across, LOCK, [[bone, 1]], { thick: 0.7, m: 3, belly: 0.45 });
  lock([0, 0.99, 0.5], [0, 1.03, 0.535], 0.07, 'head');
  if (detail > 0.4) {
    for (let i = 0; i < 44; i++) {
      const u = hash2(i, 1, 9), v = hash2(i, 2, 9), q = hash2(i, 3, 9);
      const z = lerp(-0.42, 0.3, u);
      const a = lerp(-1.25, 1.25, v); // from the top, round each side
      const st = lerp(2, 7, (z + 0.42) / 0.72);
      const row = HULL[Math.round(st)];
      const cy = row[2] + (row[0] - row[2]) * row[5], hw = row[4], ht = (row[0] - row[2]) * (1 - row[5]);
      const px = Math.sin(a) * hw * 0.97, py = cy + Math.cos(a) * ht * 0.97;
      const bone = z < -0.15 ? 'spine1' : z < 0.1 ? 'spine2' : 'spine3';
      lock([px, py, z], [px + Math.sin(a) * 0.05, py + Math.cos(a) * 0.05 - 0.015, z - 0.035 - q * 0.04], 0.06 + q * 0.04, bone, [Math.cos(a), -Math.sin(a), 0]);
    }
  }

  return { model: B.finish(), skeleton: SKELETON, extras: { marks: SKELETON.marks, coat: { coat: 0xcfc6ac, points: 0x35291f, white: 0xf0ece0 } } };
}
