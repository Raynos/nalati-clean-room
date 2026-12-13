// The wolf (order 2.9), built in code: a steppe wolf, 0.8 m at the shoulder,
// long in the leg, deep in the chest and tucked behind it. A hull from the
// rump along the back and up the neck, a head with a broad skull and a long
// muzzle, upright ears, shoulder blades with bones of their own (they stand
// above the back when he stalks), four long legs on paws, and a brush of a
// tail. The ruff, the hackles and the brush are tufts that break his outline;
// the rest of him is cut clean. Vertex colour is the kit's mask: coat, the
// dark of his saddle and points, and the pale of his throat and legs.
import { Body, KIND, TAU, hash2, lerp, sstep } from './kit.mjs';
import { buildHull, buildLeg } from './beast.mjs';

export const SKELETON = {
  name: 'wolf',
  about: 'The wolf of order 2.9: 32 bones. Metres; +z his nose, +x his left, y up, the ground at y = 0. A bone turns about its head.',
  bones: [
    { name: 'root', parent: null, head: [0, 0.62, 0] },
    { name: 'spine2', parent: 'root', head: [0, 0.66, -0.02] },
    { name: 'spine1', parent: 'spine2', head: [0, 0.67, -0.3] },
    { name: 'spine3', parent: 'spine2', head: [0, 0.68, 0.24] },
    { name: 'neck1', parent: 'spine3', head: [0, 0.72, 0.42] },
    { name: 'neck2', parent: 'neck1', head: [0, 0.8, 0.55] },
    { name: 'head', parent: 'neck2', head: [0, 0.86, 0.66] },
    { name: 'jaw', parent: 'head', head: [0, 0.815, 0.7] },
    { name: 'ear_L', parent: 'head', head: [0.052, 0.955, 0.675] },
    { name: 'ear_R', parent: 'head', head: [-0.052, 0.955, 0.675] },
    { name: 'blade_L', parent: 'spine3', head: [0.07, 0.79, 0.3] },
    { name: 'blade_R', parent: 'spine3', head: [-0.07, 0.79, 0.3] },
    { name: 'tail1', parent: 'spine1', head: [0, 0.69, -0.53] },
    { name: 'tail2', parent: 'tail1', head: [0, 0.61, -0.63] },
    { name: 'tail3', parent: 'tail2', head: [0, 0.5, -0.69] },
    { name: 'tail4', parent: 'tail3', head: [0, 0.39, -0.71] },

    { name: 'upper_f_L', parent: 'spine3', head: [0.095, 0.6, 0.36] },
    { name: 'lower_f_L', parent: 'upper_f_L', head: [0.1, 0.45, 0.25] },
    { name: 'cannon_f_L', parent: 'lower_f_L', head: [0.095, 0.19, 0.29] },
    { name: 'foot_f_L', parent: 'cannon_f_L', head: [0.095, 0.055, 0.31] },
    { name: 'upper_f_R', parent: 'spine3', head: [-0.095, 0.6, 0.36] },
    { name: 'lower_f_R', parent: 'upper_f_R', head: [-0.1, 0.45, 0.25] },
    { name: 'cannon_f_R', parent: 'lower_f_R', head: [-0.095, 0.19, 0.29] },
    { name: 'foot_f_R', parent: 'cannon_f_R', head: [-0.095, 0.055, 0.31] },

    { name: 'upper_h_L', parent: 'spine1', head: [0.09, 0.64, -0.38] },
    { name: 'lower_h_L', parent: 'upper_h_L', head: [0.105, 0.44, -0.27] },
    { name: 'cannon_h_L', parent: 'lower_h_L', head: [0.1, 0.24, -0.5] },
    { name: 'foot_h_L', parent: 'cannon_h_L', head: [0.1, 0.055, -0.47] },
    { name: 'upper_h_R', parent: 'spine1', head: [-0.09, 0.64, -0.38] },
    { name: 'lower_h_R', parent: 'upper_h_R', head: [-0.105, 0.44, -0.27] },
    { name: 'cannon_h_R', parent: 'lower_h_R', head: [-0.1, 0.24, -0.5] },
    { name: 'foot_h_R', parent: 'cannon_h_R', head: [-0.1, 0.055, -0.47] },
  ],
  marks: {
    about: 'sole: the middle of each paw on the ground, as z; eye: where he looks from; height: the withers.',
    soleFore: 0.335, soleHind: -0.445, eye: [0, 0.925, 0.76], height: 0.82, length: 1.9,
  },
};

const COAT = [1, 0, 0, KIND.pelt];
const DARK = [0, 1, 0, KIND.pelt];
const PALE = [0, 0, 1, KIND.pelt];
const NOSE = [0.012, 0.011, 0.011, KIND.skin];
const CLAW = [0.03, 0.027, 0.024, KIND.horn];
const mask = (coat, dark, pale, kind = KIND.pelt) => { const s = Math.max(1, coat + dark + pale); return [coat / s, dark / s, pale / s, kind]; };

// top [y, z], bottom [y, z], half width, widest at, squareness above and below, weights
const HULL = [
  [0.7, -0.565, 0.585, -0.555, 0.045, 0.5, 2.0, 2.0, [['spine1', 1]]],
  [0.775, -0.505, 0.5, -0.5, 0.105, 0.5, 2.1, 2.1, [['spine1', 1]]],
  [0.8, -0.4, 0.46, -0.4, 0.15, 0.55, 2.2, 2.1, [['spine1', 1]]],
  [0.792, -0.27, 0.49, -0.27, 0.148, 0.55, 2.2, 2.0, [['spine1', 0.6], ['spine2', 0.4]]],
  [0.782, -0.12, 0.505, -0.12, 0.142, 0.55, 2.2, 2.0, [['spine2', 1]]],
  [0.783, 0.02, 0.465, 0.02, 0.156, 0.5, 2.2, 2.1, [['spine2', 0.6], ['spine3', 0.4]]],
  [0.796, 0.16, 0.415, 0.16, 0.172, 0.5, 2.2, 2.2, [['spine3', 1]]],
  [0.818, 0.28, 0.395, 0.29, 0.174, 0.5, 2.1, 2.2, [['spine3', 1]]],
  [0.838, 0.37, 0.42, 0.41, 0.158, 0.5, 2.0, 2.1, [['spine3', 0.7], ['neck1', 0.3]]],
  [0.868, 0.445, 0.5, 0.515, 0.146, 0.5, 2.0, 2.0, [['neck1', 1]]],
  [0.908, 0.52, 0.6, 0.6, 0.138, 0.5, 2.0, 2.0, [['neck1', 0.5], ['neck2', 0.5]]],
  [0.944, 0.59, 0.69, 0.66, 0.126, 0.5, 2.0, 2.0, [['neck2', 0.7], ['head', 0.3]]],
  [0.962, 0.645, 0.76, 0.695, 0.104, 0.5, 2.0, 2.0, [['head', 0.7], ['neck2', 0.3]]],
];
const HEAD = [
  [0.96, 0.625, 0.79, 0.66, 0.08, 0.5, 2.2, 2.0, [['head', 1]]],
  [0.978, 0.68, 0.778, 0.7, 0.099, 0.55, 2.4, 2.1, [['head', 1]]],
  [0.968, 0.73, 0.775, 0.745, 0.094, 0.55, 2.5, 2.1, [['head', 1]]],
  [0.936, 0.778, 0.778, 0.786, 0.064, 0.5, 2.4, 2.2, [['head', 1]]],
  [0.912, 0.83, 0.782, 0.835, 0.05, 0.5, 2.4, 2.2, [['head', 1]]],
  [0.896, 0.885, 0.79, 0.886, 0.044, 0.5, 2.4, 2.2, [['head', 1]]],
  [0.88, 0.93, 0.802, 0.924, 0.035, 0.5, 2.3, 2.2, [['head', 1]]],
];
// y, front z, back z, middle x, half width, squareness, weights
const FORE = [
  [0.72, 0.43, 0.25, 0.066, 0.05, 2.0, [['spine3', 0.55], ['blade', 0.45]]],
  [0.63, 0.44, 0.27, 0.092, 0.056, 2.0, [['spine3', 0.25], ['upper_f', 0.6], ['blade', 0.15]]],
  [0.54, 0.4115, 0.2435, 0.1, 0.0531, 2.0, [['upper_f', 1]]],
  [0.465, 0.349, 0.211, 0.101, 0.0476, 2.0, [['upper_f', 0.5], ['lower_f', 0.5]]],
  [0.4, 0.3275, 0.2225, 0.099, 0.0397, 2.0, [['lower_f', 1]]],
  [0.3, 0.3215, 0.2435, 0.097, 0.0333, 2.0, [['lower_f', 1]]],
  [0.218, 0.3251, 0.2599, 0.095, 0.0301, 2.1, [['lower_f', 0.8], ['cannon_f', 0.2]]],
  [0.19, 0.3311, 0.2569, 0.095, 0.0326, 2.2, [['lower_f', 0.5], ['cannon_f', 0.5]]],
  [0.16, 0.333, 0.269, 0.095, 0.0282, 2.1, [['cannon_f', 1]]],
  [0.09, 0.3402, 0.2838, 0.095, 0.0269, 2.1, [['cannon_f', 0.8], ['foot_f', 0.2]]],
  [0.058, 0.352, 0.279, 0.095, 0.032, 2.0, [['foot_f', 0.8], ['cannon_f', 0.2]]],
];
const HIND = [
  [0.75, -0.25, -0.52, 0.056, 0.05, 2.0, [['spine1', 0.7], ['upper_h', 0.3]]],
  [0.67, -0.232, -0.535, 0.088, 0.063, 2.1, [['spine1', 0.3], ['upper_h', 0.7]]],
  [0.57, -0.2166, -0.5154, 0.1, 0.0612, 2.1, [['upper_h', 1]]],
  [0.475, -0.2046, -0.4624, 0.105, 0.0555, 2.0, [['upper_h', 0.6], ['lower_h', 0.4]]],
  [0.4, -0.2477, -0.4502, 0.105, 0.045, 2.0, [['lower_h', 1]]],
  [0.32, -0.3443, -0.4818, 0.102, 0.035, 2.0, [['lower_h', 1]]],
  [0.262, -0.4285, -0.5235, 0.1, 0.0294, 2.1, [['lower_h', 0.7], ['cannon_h', 0.3]]],
  [0.236, -0.4494, -0.5356, 0.1, 0.0294, 2.2, [['lower_h', 0.4], ['cannon_h', 0.6]]],
  [0.2, -0.4487, -0.5112, 0.1, 0.0263, 2.1, [['cannon_h', 1]]],
  [0.1, -0.4394, -0.4956, 0.1, 0.025, 2.1, [['cannon_h', 0.8], ['foot_h', 0.2]]],
  [0.058, -0.427, -0.497, 0.1, 0.0306, 2.0, [['foot_h', 0.8], ['cannon_h', 0.2]]],
];

export function buildWolf(detail = 1) {
  const B = new Body(SKELETON);
  const m = detail > 0.7 ? 22 : detail > 0.4 ? 14 : 8;
  const per = Math.max(1, Math.round(3 * detail));

  // ---- the hull: a dark saddle along the back, the coat on his sides, pale under him and at the throat
  buildHull(B, HULL, {
    m, per,
    color: (st, k, c) => {
      const saddle = sstep(0.45, 0.95, c) * (0.75 - 0.35 * sstep(8, 12, st));
      const under = sstep(-0.25, -0.8, c) * (0.55 + 0.45 * sstep(7, 10, st));
      return mask(1 - saddle - under, saddle, under);
    },
    weights: (st, k, c, w) => {
      // the shoulder blades carry the withers
      const s = Math.sin((k / m) * TAU);
      const bl = sstep(0.25, 0.8, c) * sstep(5.6, 6.6, st) * sstep(8.6, 7.6, st) * 0.5;
      if (bl < 0.02) return w;
      return [...w.map(([b, v]) => [b, v * (1 - bl)]), [s >= 0 ? 'blade_L' : 'blade_R', bl]];
    },
  });

  // ---- the head: grey above, pale at the cheeks and the lower jaw; the underside from the stop forward is the jaw
  buildHull(B, HEAD, {
    m: detail > 0.7 ? 16 : 8, per: Math.max(1, Math.round(2 * detail)),
    color: (st, k, c) => {
      const top = sstep(0.2, 0.8, c);
      const cheek = sstep(0.15, -0.5, c) * sstep(0.5, 2, st);
      const blaze = top * sstep(3, 5.5, st) * 0.55;
      return mask(1 - cheek - top * 0.35 - blaze, top * 0.35 + blaze, cheek);
    },
    weights: (st, k, c, w) => (st > 2.6 ? [['head', 1 - sstep(-0.25, -0.75, c) * 0.92], ['jaw', sstep(-0.25, -0.75, c) * 0.92]] : w),
  });
  B.ball([0, 0.868, 0.94], [0.022, 0.019, 0.017], { m: 8, n: 5, color: NOSE, weights: [['head', 1]] });
  // the lips: a dark line along the mouth
  for (const s of [1, -1]) {
    B.tube([
      { at: [s * 0.034, 0.824, 0.915], r: [0.004, 0.006], color: NOSE, weights: [['head', 1]] },
      { at: [s * 0.046, 0.818, 0.86], r: [0.004, 0.007], color: NOSE, weights: [['head', 1]] },
      { at: [s * 0.06, 0.814, 0.8], r: [0.004, 0.006], color: NOSE, weights: [['head', 1]] },
    ], { m: 5, side: [0, 0, 1] });
  }

  // ---- eyes: amber, set forward under the brow, each with a dark rim that runs back toward the ear
  for (const s of [1, -1]) {
    B.ball([s * 0.058, 0.936, 0.763], [0.0135, 0.012, 0.0135], {
      m: 10, n: 6,
      color: (lat, lon) => {
        const a = lon * TAU;
        // the pupil looks forward and a little out
        const f = Math.cos(a) * 0.8 + Math.sin(a) * s * 0.6;
        return f > 0.82 && Math.abs(lat - 0.5) < 0.2 ? [0.004, 0.004, 0.004, KIND.eye] : [0.5, 0.33, 0.06, KIND.eye];
      },
      weights: [['head', 1]],
    });
    B.tuft([s * 0.04, 0.955, 0.776], [s * 0.086, 0.957, 0.722], 0.022, [0, 1, 0.2], [0, 0.9, 0, KIND.pelt], [['head', 1]], { thick: 0.6, m: 3, belly: 0.4 });
  }

  // ---- ears: upright, dark behind and pale within
  for (const s of [1, -1]) {
    const ear = s > 0 ? 'ear_L' : 'ear_R';
    const w = (t) => [[ear, sstep(0, 0.25, t) * 0.92 + 0.08], ['head', 1 - (sstep(0, 0.25, t) * 0.92 + 0.08)]];
    B.tuft([s * 0.058, 0.955, 0.672], [s * 0.088, 1.085, 0.655], 0.086, [1, 0, 0.35 * s], (t) => mask(0.5, 0.5, 0), w, { thick: 0.22, m: 5, belly: 0.3 });
    B.tuft([s * 0.06, 0.962, 0.68], [s * 0.084, 1.06, 0.666], 0.054, [1, 0, 0.35 * s], PALE, w, { thick: 0.2, m: 4, belly: 0.3 });
  }

  // ---- legs on paws
  for (const s of [1, -1]) {
    for (const hind of [false, true]) {
      const table = hind ? HIND : FORE;
      const sfx = s > 0 ? '_L' : '_R';
      buildLeg(B, table, s, {
        m: detail > 0.7 ? 12 : 6, per: Math.max(1, Math.round(2 * detail)),
        color: (y, k, c) => {
          // paler down the leg and on its inside; a dark line down the front of the fore leg
          const low = sstep(0.55, 0.2, y);
          const stripe = hind ? 0 : sstep(0.75, 1, c) * sstep(0.5, 0.35, y) * sstep(0.1, 0.2, y) * 0.6;
          return mask(1 - low * 0.55 - stripe, stripe, low * 0.55);
        },
        capEnd: false,
      });
      // the paw: long toes on a pad, claws at the front
      const foot = (hind ? 'foot_h' : 'foot_f') + sfx;
      const x = s * table[table.length - 1][3];
      const zb = table[table.length - 1][2], zf = table[table.length - 1][1];
      B.tube([
        { at: [x, 0.05, zb - 0.004], r: [0.024, 0.018], color: mask(0.45, 0, 0.55), weights: [[foot, 1]] },
        { at: [x, 0.036, (zb + zf) / 2 + 0.01], r: [0.031, 0.034], color: mask(0.45, 0, 0.55), weights: [[foot, 1]] },
        { at: [x, 0.026, zf + 0.022], r: [0.033, 0.026], color: mask(0.45, 0, 0.55), weights: [[foot, 1]] },
        { at: [x, 0.017, zf + 0.05], r: [0.027, 0.017], color: mask(0.45, 0, 0.55), weights: [[foot, 1]] },
      ], { m: 8, side: [1, 0, 0], capStart: true, capEnd: true, flip: true });
      for (const toe of [-1.5, -0.5, 0.5, 1.5]) {
        B.tuft([x + toe * 0.012, 0.014, zf + 0.052], [x + toe * 0.014, 0.004, zf + 0.074], 0.008, [1, 0, 0], CLAW, [[foot, 1]], { thick: 0.8, m: 2 });
      }
    }
  }

  // ---- the brush: thick where it hangs, dark at the tip
  const tailAt = [[0.705, -0.545], [0.655, -0.6], [0.575, -0.655], [0.485, -0.69], [0.4, -0.71], [0.325, -0.715], [0.27, -0.71]];
  const tailR = [0.036, 0.06, 0.074, 0.078, 0.07, 0.052, 0.018];
  const tailW = [[['spine1', 0.5], ['tail1', 0.5]], [['tail1', 1]], [['tail2', 1]], [['tail3', 1]], [['tail4', 1]], [['tail4', 1]], [['tail4', 1]]];
  B.tube(tailAt.map(([y, z], i) => ({ at: [0, y, z], r: [tailR[i] * 0.85, tailR[i]], color: mask(1 - sstep(3.5, 6, i) * 0.9 - 0.2, sstep(3.5, 6, i) * 0.9 + 0.2, 0, KIND.long), weights: tailW[i] })), {
    m: detail > 0.7 ? 10 : 6, side: [1, 0, 0], shape: (a, i) => 1 + (hash2(Math.round((a / TAU) * 10), i, 2) - 0.5) * 0.3,
  });

  if (detail > 0.4) {
    const tuft = (root, tip, w, across, color, weights) => B.tuft(root, tip, w, across, color, weights, { thick: 0.45, m: 3, belly: 0.4 });
    // the ruff: locks round the neck and the cheeks, lying back
    for (let i = 0; i < 30; i++) {
      const u = hash2(i, 1, 21), q = hash2(i, 2, 21), v = hash2(i, 3, 21);
      const st = lerp(8.6, 12, u);
      const i0 = Math.floor(st), row = HULL[i0], row2 = HULL[Math.min(HULL.length - 1, i0 + 1)], f = st - i0;
      const L = (k) => lerp(row[k], row2[k], f);
      const a = lerp(0.5, 2.9, q) * (i % 2 ? 1 : -1); // down each side, not over the crest
      const cy = L(2) + (L(0) - L(2)) * 0.5, cz = L(3) + (L(1) - L(3)) * 0.5, hw = L(4), hh = Math.hypot(L(0) - L(2), L(1) - L(3)) / 2;
      const px = Math.sin(a) * hw, py = cy + Math.cos(a) * hh * 0.9, pz = cz + Math.cos(a) * (L(1) - L(3)) * 0.45;
      const bone = st < 9.6 ? 'neck1' : st < 11 ? 'neck2' : 'head';
      const pale = sstep(1.6, 2.6, Math.abs(a));
      tuft([px * 0.96, py, pz], [px * 1.32, py - 0.06 - v * 0.03, pz - 0.1 - v * 0.04], 0.07 + v * 0.03, [Math.cos(a), -Math.sin(a) * Math.sign(a), 0], mask(1 - pale, 0, pale, KIND.long), [[bone, 1]]);
    }
    // the hackles: a few dark locks on the withers and the neck's crest, lying back
    for (let i = 0; i < 7; i++) {
      const z = lerp(0.5, 0.12, i / 6), side = (i % 2 ? 1 : -1) * 0.03;
      const st = z > 0.445 ? 9 : z > 0.37 ? 8 : z > 0.28 ? 7 : 6;
      const y = HULL[st][0] - 0.006;
      tuft([side, y, z], [side * 1.5, y + 0.012, z - 0.1], 0.07, [1, 0, 0], mask(0.25, 0.75, 0, KIND.long), [[z > 0.42 ? 'neck1' : 'spine3', 1]]);
    }
    // breeches behind the thighs, and the brush's loose hair
    for (const s of [1, -1]) {
      for (let i = 0; i < 4; i++) {
        const y = 0.66 - i * 0.055;
        tuft([s * 0.085, y, -0.515 + i * 0.012], [s * 0.095, y - 0.06, -0.58 + i * 0.02], 0.06, [1, 0, 0], mask(0.7, 0, 0.3, KIND.long), [['upper_h' + (s > 0 ? '_L' : '_R'), 0.6], ['spine1', 0.4]]);
      }
    }
    for (let i = 0; i < 14; i++) {
      const k = 1 + (i % 5), a = hash2(i, 5, 4) * TAU, r = tailR[k];
      const [y, z] = tailAt[k];
      const dark = sstep(3, 5.5, k);
      tuft([Math.sin(a) * r * 0.7, y, z + Math.cos(a) * r * 0.7], [Math.sin(a) * r * 1.5, y - 0.07, z + Math.cos(a) * r * 1.5 - 0.01], 0.045, [Math.cos(a), 0, -Math.sin(a)], mask(1 - dark * 0.9, dark * 0.9, 0, KIND.long), tailW[k]);
    }
  }

  return { model: B.finish(), skeleton: SKELETON, extras: { marks: SKELETON.marks, coat: { coat: 0x7d7667, points: 0x211e1b, white: 0xcdc6b6 } } };
}
