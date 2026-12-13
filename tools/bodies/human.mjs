// The people of the corner (order 2.9), built in code: the rider, Marat the
// shepherd and the rider on the far bank. One builder, three people: each has
// a face of his own (the skull's widths, the nose, the sockets, the cheeks and
// the lips are numbers in his look), a neck, hands with fingers, a coat whose
// skirts ride on bones of their own, and a hat that says who he is at two
// hundred metres.
//
// The skeleton keeps V1's eighteen joints, in V1's order and at V1's places
// (src/actors/humanoid.ts REST), so the game's animator moves this body bone
// for bone and V1's gear fits its hands. After them come the joints V1's body
// did not have: the jaw, the lids, the brows, the eyes, two finger joints and
// a thumb a hand, a skirt a side, the braid, the staff.
//
// Rest pose: standing, arms hanging, palms to the thighs, thumbs forward.
// Metres; +z his nose, +x his left, y up, the ground at y = 0.
import { Body, KIND, TAU, blendWeights, hash2, lerp, noise2, paint, smoothRows, sstep } from './kit.mjs';
import { EYE_Y, LID_SHUT, buildHead, faceOf, headBones } from './head.mjs';

const g = (v, c, s) => Math.exp(-(((v - c) / s) ** 2));
const pw = (c, e) => Math.sign(c) * Math.abs(c) ** (2 / e);

export const LOOKS = {
  rider: {
    label: 'the rider', height: 1, bulk: 1,
    skin: 0xc68a5e, hair: 0x1a1210, coat: 0x2f4a6e, trim: 0xd8a83a, sash: 0xa8281e, trousers: 0x3a2e28, boots: 0x3a2418,
    hem: 0.5, front: 'wrap', hat: 'borik', hatColor: 0x2f4a6e, fur: 0x6a4a30, plume: 0xf2ecdc, braid: true,
  },
  marat: {
    label: 'Marat the shepherd', height: 0.97, bulk: 0.93,
    skin: 0xa9744c, hair: 0xb9b3a8, coat: 0x8a6f4d, trim: 0x3b2c20, sash: 0x55705c, trousers: 0x4a4038, boots: 0x2e2018,
    hem: 0.36, front: 'centre', hat: 'kalpak', hatColor: 0xe6e0d0, fur: 0x1c1a18, beard: 'full', collar: 0xd8d0bc, staff: true, stoop: 0.11,
  },
  'far-rider': {
    label: 'the rider on the far bank', height: 1.03, bulk: 1.12,
    skin: 0xb87f52, hair: 0x14100e, coat: 0x6e2a22, trim: 0x1d1a17, sash: 0xc9a04a, trousers: 0x2c2a2c, boots: 0x1e1814,
    hem: 0.44, front: 'centre', hat: 'tymak', hatColor: 0x7a2a20, fur: 0x86522c, beard: 'moustache', furTrim: 0x3a2a1e,
  },
};

/** The joints: V1's eighteen first, then this body's own. */
export function skeletonOf(L, name) {
  const b = (n, parent, head) => ({ name: n, parent, head });
  const bones = [
    b('root', null, [0, 0, 0]), b('hips', 'root', [0, 0.98, 0]), b('spine', 'hips', [0, 1.1, 0]), b('chest', 'spine', [0, 1.27, 0]),
    b('neck', 'chest', [0, 1.52, 0]), b('head', 'neck', [0, 1.6, 0.01]),
    b('armL', 'chest', [0.2, 1.45, 0]), b('foreL', 'armL', [0.213, 1.18, 0]), b('handL', 'foreL', [0.225, 0.92, 0]),
    b('armR', 'chest', [-0.2, 1.45, 0]), b('foreR', 'armR', [-0.213, 1.18, 0]), b('handR', 'foreR', [-0.225, 0.92, 0]),
    b('thighL', 'hips', [0.095, 0.93, 0]), b('shinL', 'thighL', [0.1, 0.5, 0]), b('footL', 'shinL', [0.1, 0.09, 0]),
    b('thighR', 'hips', [-0.095, 0.93, 0]), b('shinR', 'thighR', [-0.1, 0.5, 0]), b('footR', 'shinR', [-0.1, 0.09, 0]),
    ...headBones(faceOf(L.faceOf || name)),
  ];
  for (const [s, sfx] of [[1, 'L'], [-1, 'R']]) {
    bones.push(b('fing1' + sfx, 'hand' + sfx, [s * 0.225, 0.838, 0]), b('fing2' + sfx, 'fing1' + sfx, [s * 0.225, 0.8, 0]), b('thumb' + sfx, 'hand' + sfx, [s * 0.222, 0.9, 0.028]));
    bones.push(b('skirt' + sfx, 'hips', [s * 0.095, 0.93, 0]));
  }
  if (L.braid) bones.push(b('braid1', 'head', [0, 1.62, -0.095]), b('braid2', 'braid1', [0, 1.47, -0.125]), b('braid3', 'braid2', [0, 1.32, -0.13]));
  if (L.staff) bones.push(b('staff', 'root', [-0.3, 1.12, 0.16]));
  return {
    name,
    about: `${L.label} (order 2.9): ${bones.length} bones, V1's eighteen joints first. Metres; +z the nose, +x the left, y up.`,
    bones,
    marks: { eye: [0, EYE_Y, 0.09], height: 1.82, crotch: 0.86, sole: 0.0, gripDrop: 0.075 },
  };
}

/**
 * A column of level rings. rows: [y, cx, cz, half width, front, back, squareness, weights].
 * A ring has m points, from the front round by the left; `dense` crowds them to the front.
 * color(p, a, w) and weights(p, a, blended) are asked a vertex; shape(p, a, t) may move it.
 */
function column(B, rows, { m = 12, per = 1, dense = 0, color, weights, shape, capStart = false, capEnd = false } = {}) {
  const perOf = typeof per === 'function' ? per : () => per;
  const num = smoothRows(rows.map((r) => r.slice(0, 7)), perOf);
  const wts = blendWeights(rows.map((r) => r[7]), perOf);
  const rings = num.map(([y, cx, cz, w, f, b, e], i) => {
    const pts = [], as = [];
    for (let k = 0; k < m; k++) {
      const u = (k / m) * TAU;
      const a = u - dense * Math.sin(u);
      const s = Math.sin(a), c = Math.cos(a);
      let p = [cx + w * pw(s, e), y, cz + (c >= 0 ? f : b) * pw(c, e)];
      if (shape) p = shape(p, a, i / (num.length - 1)) || p;
      pts.push(p);
      as.push(a);
    }
    return {
      pts,
      color: typeof color === 'function' ? (k, p) => color(p, as[k], wts[i]) : color,
      weights: weights ? (k, p) => weights(p, as[k], wts[i]) : wts[i],
    };
  });
  const up = rows[rows.length - 1][0] > rows[0][0];
  return B.loft(rings, { flip: up, capStart, capEnd });
}

export function buildPerson(name) {
  const L = LOOKS[name];
  if (!L) throw new Error('no such person: ' + name);
  const SK = skeletonOf(L, name);
  const B = new Body(SK);
  const K = L.bulk;

  const SKIN = paint(L.skin, KIND.skin);
  const HAIR = paint(L.hair, KIND.hair);
  const DYE = [1, 0, 0, KIND.dyed], TRIM = [0, 1, 0, KIND.dyed], SASH = [0, 0, 1, KIND.dyed];
  const TROUSERS = paint(L.trousers, KIND.cloth);
  const BOOT = paint(L.boots, KIND.leather);
  const SOLE = paint(L.boots, KIND.leather, 0.55);
  const FUR = paint(L.fur, KIND.hair);
  const dyeMix = (trim, sash) => [Math.max(0, 1 - trim - sash), trim, sash, KIND.dyed];
  const tone = (c, k) => [c[0] * k, c[1] * k, c[2] * k, c[3]];
  const toward = (c, d, t) => [lerp(c[0], d[0], t), lerp(c[1], d[1], t), lerp(c[2], d[2], t), c[3]];

  // ------------------------------------------------------------ the legs: trousers into tall boots
  for (const s of [1, -1]) {
    const sfx = s > 0 ? 'L' : 'R';
    const T = 'thigh' + sfx, S = 'shin' + sfx, Ft = 'foot' + sfx;
    column(B, [
      [0.955, s * 0.088, 0, 0.074 * K, 0.084 * K, 0.09 * K, 2.1, [['hips', 0.65], [T, 0.35]]],
      [0.87, s * 0.094, 0, 0.078 * K, 0.086 * K, 0.086 * K, 2.1, [[T, 0.9], ['hips', 0.1]]],
      [0.72, s * 0.097, 0.004, 0.068 * K, 0.076 * K, 0.07 * K, 2, [[T, 1]]],
      [0.56, s * 0.1, 0.006, 0.057 * K, 0.064 * K, 0.056 * K, 2, [[T, 0.75], [S, 0.25]]],
      [0.5, s * 0.1, 0.004, 0.055 * K, 0.06 * K, 0.057 * K, 2, [[T, 0.4], [S, 0.6]]],
      [0.45, s * 0.1, 0, 0.053 * K, 0.054 * K, 0.06 * K, 2, [[S, 1]]],
    ], { m: 12, per: 2, color: TROUSERS, capStart: true });
    // the boot: a soft leg, a turned-down top, a heel and a toe that lifts
    column(B, [
      [0.475, s * 0.1, 0, 0.061 * K, 0.062 * K, 0.066 * K, 2.1, [[S, 1]]],
      [0.455, s * 0.1, 0, 0.062 * K, 0.063 * K, 0.068 * K, 2.1, [[S, 1]]],
      [0.34, s * 0.1, -0.004, 0.056 * K, 0.053 * K, 0.066 * K, 2, [[S, 1]]],
      [0.2, s * 0.1, -0.002, 0.045, 0.045, 0.05, 2, [[S, 1]]],
      [0.11, s * 0.1, 0, 0.042, 0.048, 0.047, 2, [[S, 0.55], [Ft, 0.45]]],
      [0.065, s * 0.1, 0.004, 0.044, 0.062, 0.05, 2.2, [[Ft, 1]]],
    ], { m: 12, per: 2, color: (p) => (p[1] > 0.45 ? tone(BOOT, 1.25) : BOOT), capStart: true });
    B.tube([
      { at: [s * 0.1, 0.05, -0.058], r: [0.036, 0.042], color: BOOT, weights: [[Ft, 1]] },
      { at: [s * 0.1, 0.05, -0.02], r: [0.043, 0.048], color: BOOT, weights: [[Ft, 1]] },
      { at: [s * 0.1, 0.045, 0.05], r: [0.046, 0.043], color: BOOT, weights: [[Ft, 1]] },
      { at: [s * 0.102, 0.036, 0.115], r: [0.047, 0.034], color: BOOT, weights: [[Ft, 1]] },
      { at: [s * 0.103, 0.034, 0.155], r: [0.037, 0.026], color: BOOT, weights: [[Ft, 1]] },
      { at: [s * 0.103, 0.045, 0.182], r: [0.018, 0.014], color: BOOT, weights: [[Ft, 1]] },
    ], { m: 10, side: [1, 0, 0], shape: (a) => (Math.cos(a) > 0.3 ? 0.9 : 1) });
    // the heel
    column(B, [
      [0.03, s * 0.1, -0.03, 0.034, 0.03, 0.03, 2.6, [[Ft, 1]]],
      [0.0, s * 0.1, -0.03, 0.033, 0.03, 0.03, 2.6, [[Ft, 1]]],
    ], { m: 8, color: SOLE, capEnd: true });
  }

  // ------------------------------------------------------------ the coat: a body, two skirts, two sleeves
  const hem = L.hem;
  const frontX = (y) => (L.front === 'wrap' ? (y > 1.08 ? lerp(-0.085, 0.0, sstep(1.08, 1.5, y)) : -0.085 + (1.08 - y) * 0.05) : 0);
  const coatColor = (p) => {
    const [x, y, z] = p;
    let trim = 0, sash = 0;
    if (z > 0 && y < 1.52) trim = Math.max(trim, sstep(0.024, 0.01, Math.abs(x - frontX(y))));
    if (y < hem + 0.035) trim = 1;
    if (y > 1.02 && y < 1.095) { sash = 1; trim = 0; }
    return dyeMix(trim, sash);
  };
  column(B, [
    [0.93, 0, 0, 0.168 * K, 0.118 * K, 0.128 * K, 2.3, [['hips', 1]]],
    [1.0, 0, 0, 0.158 * K, 0.112 * K, 0.118 * K, 2.3, [['hips', 0.7], ['spine', 0.3]]],
    [1.06, 0, 0, 0.15 * K, 0.108 * K, 0.108 * K, 2.3, [['hips', 0.3], ['spine', 0.7]]],
    [1.14, 0, 0, 0.152 * K, 0.112 * K, 0.106 * K, 2.3, [['spine', 1]]],
    [1.24, 0, 0, 0.166 * K, 0.122 * K, 0.112 * K, 2.3, [['spine', 0.4], ['chest', 0.6]]],
    [1.34, 0, 0, 0.18 * K, 0.126 * K, 0.118 * K, 2.3, [['chest', 1]]],
    [1.425, 0, 0, 0.178 * K, 0.114 * K, 0.112 * K, 2.2, [['chest', 1]]],
    [1.475, 0, 0, 0.128 * K, 0.088, 0.096, 2.1, [['chest', 1]]],
    [1.505, 0, 0, 0.074, 0.064, 0.072, 2, [['chest', 0.7], ['neck', 0.3]]],
  ], {
    m: 28, per: 2, dense: 0.4, capStart: true,
    color: (p, a) => coatColor(p, a),
    shape: (p) => (p[1] > 1.02 && p[1] < 1.095 ? [p[0] * 1.035, p[1], p[2] * 1.04] : p),
  });
  // the collar: it stands; Marat's is sheepskin
  column(B, [
    [1.492, 0, 0, 0.08, 0.07, 0.078, 2, [['chest', 0.6], ['neck', 0.4]]],
    [1.522, 0, 0.002, 0.07, 0.066, 0.072, 2, [['neck', 0.7], ['chest', 0.3]]],
    [1.552, 0, 0.002, 0.066, 0.064, 0.07, 2, [['neck', 1]]],
  ], {
    m: 16, per: 2,
    color: L.collar ? paint(L.collar, KIND.hair) : TRIM,
    shape: L.collar ? (p, a, t) => { const k = 1.22 + (noise2(a * 2.2, t * 3, 5, 0) - 0.5) * 0.24; return [p[0] * k, p[1] - 0.012, p[2] * k]; } : (p, a) => (Math.cos(a) > 0.9 ? [p[0], p[1] - 0.02, p[2]] : p),
  });
  // the skirts: one a side, each round its thigh, lapped at the middle
  for (const s of [1, -1]) {
    const Sk = 'skirt' + (s > 0 ? 'L' : 'R');
    const rows = [
      [0.985, s * 0.05, 0, 0.112 * K, 0.112 * K, 0.122 * K, 2.4, [['hips', 1]]],
      [0.93, s * 0.054, 0, 0.12 * K, 0.118 * K, 0.128 * K, 2.4, [['hips', 0.7], [Sk, 0.3]]],
      [0.86, s * 0.057, 0, 0.13 * K, 0.124 * K, 0.134 * K, 2.5, [['hips', 0.25], [Sk, 0.75]]],
      [0.76, s * 0.06, 0, 0.142 * K, 0.132 * K, 0.142 * K, 2.6, [[Sk, 1]]],
      [(0.76 + hem) / 2, s * 0.063, 0, 0.156 * K, 0.142 * K, 0.152 * K, 2.6, [[Sk, 1]]],
      [hem, s * 0.066, 0, 0.17 * K, 0.152 * K, 0.162 * K, 2.6, [[Sk, 1]]],
    ];
    column(B, rows, { m: 18, per: 2, color: (p) => coatColor(p) });
    if (L.furTrim) {
      const r = rows[rows.length - 1];
      column(B, [
        [hem + 0.055, r[1], 0, r[3] * 0.99, r[4] * 0.99, r[5] * 0.99, 2.6, [[Sk, 1]]],
        [hem + 0.03, r[1], 0, r[3] * 1.05, r[4] * 1.07, r[5] * 1.07, 2.6, [[Sk, 1]]],
        [hem - 0.012, r[1], 0, r[3] * 1.04, r[4] * 1.06, r[5] * 1.06, 2.6, [[Sk, 1]]],
      ], { m: 18, per: 2, color: (p, a) => paint(L.furTrim, KIND.hair, 0.85 + 0.3 * noise2(a * 4, 1, 3, 0)) });
    }
  }
  // the sash's knot and its ends, at the left hip
  for (let i = 0; i < 2; i++) {
    B.tuft([0.11 * K, 1.06, 0.09 * K], [0.13 * K + i * 0.03, 0.86 - i * 0.05, 0.115 * K + i * 0.006], 0.05, [1, 0, -0.5], SASH, (t) => [['hips', 1 - t * 0.6], ['skirtL', t * 0.6]], { thick: 0.3, m: 4, belly: 0.5 });
  }
  B.ball([0.112 * K, 1.058, 0.096 * K], [0.03, 0.026, 0.022], { m: 8, n: 5, color: SASH, weights: [['hips', 0.6], ['spine', 0.4]] });

  // the sleeves
  for (const s of [1, -1]) {
    const sfx = s > 0 ? 'L' : 'R';
    const A = 'arm' + sfx, Fo = 'fore' + sfx;
    column(B, [
      [1.478, s * 0.15, 0, 0.03, 0.04, 0.04, 2, [['chest', 0.65], [A, 0.35]]],
      [1.452, s * 0.186, 0, 0.05 * K, 0.062 * K, 0.06 * K, 2, [['chest', 0.4], [A, 0.6]]],
      [1.4, s * 0.204, 0, 0.06 * K, 0.066 * K, 0.062 * K, 2, [[A, 0.9], ['chest', 0.1]]],
      [1.3, s * 0.208, 0, 0.054 * K, 0.057 * K, 0.055 * K, 2, [[A, 1]]],
      [1.2, s * 0.212, 0, 0.05 * K, 0.051 * K, 0.052 * K, 2, [[A, 0.6], [Fo, 0.4]]],
      [1.15, s * 0.214, 0, 0.049 * K, 0.05 * K, 0.05 * K, 2, [[A, 0.3], [Fo, 0.7]]],
      [1.05, s * 0.219, 0, 0.045 * K, 0.046 * K, 0.046 * K, 2, [[Fo, 1]]],
      [0.965, s * 0.223, 0, 0.044 * K, 0.045 * K, 0.045 * K, 2, [[Fo, 1]]],
      [0.94, s * 0.224, 0, 0.046 * K, 0.047 * K, 0.047 * K, 2, [[Fo, 1]]],
    ], {
      m: 12, per: 2, capStart: true, capEnd: true,
      color: (p) => (p[1] < 0.985 && !L.furTrim ? TRIM : DYE),
    });
    if (L.furTrim) {
      column(B, [
        [0.992, s * 0.222, 0, 0.046 * K, 0.047 * K, 0.047 * K, 2, [[Fo, 1]]],
        [0.972, s * 0.223, 0, 0.053 * K, 0.054 * K, 0.054 * K, 2, [[Fo, 1]]],
        [0.932, s * 0.224, 0, 0.052 * K, 0.053 * K, 0.053 * K, 2, [[Fo, 1]]],
      ], { m: 12, per: 2, capEnd: true, color: paint(L.furTrim, KIND.hair) });
    }
  }

  // ------------------------------------------------------------ the hands: a palm, four fingers and a thumb
  const NAIL = toward(SKIN, [0.9, 0.8, 0.72, KIND.skin], 0.35);
  for (const s of [1, -1]) {
    const sfx = s > 0 ? 'L' : 'R';
    const H = 'hand' + sfx, F1 = 'fing1' + sfx, F2 = 'fing2' + sfx, Th = 'thumb' + sfx;
    const hx = s * 0.225;
    column(B, [
      [0.95, hx, 0, 0.021, 0.025, 0.025, 2, [['fore' + sfx, 1]]],
      [0.92, hx, 0, 0.019, 0.027, 0.026, 2, [[H, 1]]],
      [0.892, hx, 0.002, 0.018, 0.036, 0.032, 2.3, [[H, 1]]],
      [0.86, hx, 0.002, 0.0175, 0.041, 0.037, 2.5, [[H, 1]]],
      [0.836, hx, 0.002, 0.016, 0.04, 0.036, 2.6, [[H, 0.6], [F1, 0.4]]],
    ], { m: 10, per: 1, color: SKIN, capEnd: true });
    const fz = [0.0295, 0.0105, -0.008, -0.026];
    const fl = [0.07, 0.078, 0.072, 0.057];
    for (let f = 0; f < 4; f++) {
      const top = 0.84, tip = top - fl[f], r = f === 3 ? 0.0078 : 0.0088;
      B.tube([
        { at: [hx, top, fz[f]], r: [r, r], color: SKIN, weights: [[H, 0.5], [F1, 0.5]] },
        { at: [hx, top - fl[f] * 0.25, fz[f]], r: [r, r], color: SKIN, weights: [[F1, 1]] },
        { at: [hx, top - fl[f] * 0.5, fz[f]], r: [r * 0.95, r * 0.95], color: SKIN, weights: [[F1, 0.5], [F2, 0.5]] },
        { at: [hx, top - fl[f] * 0.78, fz[f]], r: [r * 0.88, r * 0.88], color: SKIN, weights: [[F2, 1]] },
        { at: [hx, tip, fz[f]], r: [r * 0.6, r * 0.6], color: NAIL, weights: [[F2, 1]] },
      ], { m: 6, side: [1, 0, 0] });
    }
    B.tube([
      { at: [hx - s * 0.004, 0.905, 0.026], r: [0.012, 0.013], color: SKIN, weights: [[H, 0.6], [Th, 0.4]] },
      { at: [hx - s * 0.006, 0.878, 0.044], r: [0.0105, 0.0115], color: SKIN, weights: [[Th, 1]] },
      { at: [hx - s * 0.008, 0.852, 0.056], r: [0.0095, 0.01], color: SKIN, weights: [[Th, 1]] },
      { at: [hx - s * 0.009, 0.832, 0.062], r: [0.006, 0.0065], color: NAIL, weights: [[Th, 1]] },
    ], { m: 6, side: [1, 0, 0] });
  }

  // ------------------------------------------------------------ the head and neck: one skin, grown in tools/bodies/head.mjs
  const RIM = { borik: 1.744, kalpak: 1.754, tymak: 1.742 };
  const HEAD = buildHead(B, { ...L, hatRim: RIM[L.hat] }, L.faceOf || name, K);

  // ------------------------------------------------------------ the braid, the hat
  if (L.braid) {
    const st = [[1.672, -0.074, 0.024], [1.6, -0.082, 0.027], [1.52, -0.116, 0.026], [1.44, -0.128, 0.025], [1.36, -0.13, 0.024], [1.28, -0.13, 0.022], [1.215, -0.128, 0.02], [1.19, -0.126, 0.012]];
    const w = [[['head', 1]], [['braid1', 1]], [['braid1', 0.6], ['braid2', 0.4]], [['braid2', 1]], [['braid2', 0.5], ['braid3', 0.5]], [['braid3', 1]], [['braid3', 1]], [['braid3', 1]]];
    const rows = smoothRows(st, 3), ws = blendWeights(w, 3);
    B.tube(rows.map(([y, z, r], i) => ({ at: [0, y, z], r: [r * (1 + 0.16 * Math.sin(i * 2.1)), r * 0.8], color: HAIR, weights: ws[i] })), { m: 8, side: [1, 0, 0] });
    B.tube([[1.245, 0.027], [1.215, 0.025]].map(([y, r]) => ({ at: [0, y, -0.129], r: [r, r * 0.85], color: paint(L.sash, KIND.cloth), weights: [['braid3', 1]] })), { m: 8, side: [1, 0, 0] });
    B.tuft([0, 1.2, -0.127], [0, 1.1, -0.125], 0.05, [1, 0, 0], HAIR, [['braid3', 1]], { thick: 0.6, m: 3, belly: 0.5 });
  }
  const HATC = paint(L.hatColor, KIND.cloth);
  const HW = [['head', 1]];
  const lumpy = (seed, amt) => (p, a, t) => { const k = 1 + (noise2(Math.sin(a) * 1.7 + 5, Math.cos(a) * 1.7 + t * 4, seed, 0) - 0.5) * amt; return [p[0] * k, p[1], (p[2] + 0.004) * k - 0.004]; };
  if (L.hat === 'borik') {
    // a round cap with a band of fur and owl feathers at the crown
    column(B, [
      [1.728, 0, -0.004, 0.086, 0.1, 0.106, 2.1, HW], [1.75, 0, -0.004, 0.094, 0.108, 0.113, 2.1, HW], [1.778, 0, -0.004, 0.093, 0.106, 0.112, 2.1, HW], [1.795, 0, -0.004, 0.082, 0.094, 0.1, 2.1, HW],
    ], { m: 18, per: 2, color: FUR, shape: lumpy(3, 0.14), capStart: true, capEnd: true });
    column(B, [
      [1.785, 0, -0.004, 0.08, 0.09, 0.096, 2, HW], [1.83, 0, -0.006, 0.076, 0.084, 0.09, 2, HW], [1.868, 0, -0.008, 0.058, 0.062, 0.068, 2, HW], [1.888, 0, -0.008, 0.03, 0.03, 0.034, 2, HW],
    ], { m: 16, per: 2, capEnd: true, color: HATC });
    B.ball([0, 1.893, -0.008], [0.014, 0.012, 0.014], { m: 6, n: 4, color: paint(L.trim, KIND.cloth), weights: HW });
    const PL = paint(L.plume, KIND.hair);
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.32;
      B.tuft([Math.sin(a) * 0.01, 1.89, -0.01], [Math.sin(a) * 0.075, 1.99 - Math.abs(a) * 0.05, -0.05 - Math.abs(a) * 0.02], 0.034, [Math.cos(a), 0, 0.2], (t) => (t > 0.72 ? toward(PL, paint(0x4a3a2a, KIND.hair), 0.7) : PL), HW, { thick: 0.18, m: 4, belly: 0.55 });
    }
  } else if (L.hat === 'kalpak') {
    // white felt, tall, its brim turned up and black
    column(B, [
      [1.762, 0, -0.004, 0.083, 0.096, 0.102, 2.1, HW], [1.81, 0, -0.004, 0.082, 0.092, 0.098, 2.1, HW], [1.87, 0, -0.006, 0.07, 0.076, 0.082, 2, HW], [1.925, 0, -0.008, 0.046, 0.05, 0.054, 2, HW], [1.955, 0, -0.008, 0.018, 0.02, 0.022, 2, HW],
    ], { m: 20, per: 2, capEnd: true, color: (p, a) => (Math.abs(Math.sin(a * 2)) < 0.07 ? paint(L.fur, KIND.cloth) : HATC) });
    column(B, [
      [1.752, 0, -0.004, 0.084, 0.097, 0.103, 2.1, HW], [1.772, 0, -0.004, 0.096, 0.112, 0.113, 2.1, HW], [1.808, 0, -0.004, 0.105, 0.126, 0.12, 2.1, HW],
    ], { m: 20, per: 2, color: (p) => (p[1] > 1.798 ? paint(L.fur, KIND.cloth) : HATC), shape: (p, a) => (Math.abs(Math.sin(a)) > 0.96 ? [p[0] * 0.93, p[1] - 0.012, p[2]] : p) });
    B.tuft([0, 1.955, -0.008], [0.012, 1.9, -0.03], 0.016, [1, 0, 0], paint(L.fur, KIND.cloth), HW, { thick: 0.8, m: 3 });
  } else if (L.hat === 'tymak') {
    // fox fur round the face and down over the ears and the nape, a pointed crown of cloth
    column(B, [
      [1.535, 0, -0.045, 0.085, 0.05, 0.075, 2, [['head', 0.6], ['neck', 0.4]]], [1.6, 0, -0.04, 0.097, 0.068, 0.086, 2, HW], [1.68, 0, -0.03, 0.1, 0.084, 0.098, 2, HW],
      [1.735, 0, -0.012, 0.098, 0.106, 0.108, 2.1, HW], [1.775, 0, -0.008, 0.1, 0.116, 0.114, 2.1, HW], [1.805, 0, -0.008, 0.09, 0.1, 0.104, 2.1, HW],
    ], { m: 20, per: 2, color: (p, a, w) => tone(FUR, 0.82 + 0.3 * noise2(a * 3, p[1] * 40, 9, 0)), shape: lumpy(7, 0.16), capStart: true, capEnd: true });
    column(B, [
      [1.795, 0, -0.008, 0.082, 0.09, 0.096, 2, HW], [1.85, 0, -0.01, 0.07, 0.076, 0.082, 2, HW], [1.905, 0, -0.014, 0.044, 0.046, 0.05, 2, HW], [1.945, 0, -0.018, 0.012, 0.012, 0.014, 2, HW],
    ], { m: 14, per: 2, capEnd: true, color: (p, a) => (Math.abs(Math.sin(a * 2)) < 0.12 ? paint(L.sash, KIND.cloth) : HATC) });
  }

  // ------------------------------------------------------------ Marat's staff: taller than he is, with a crook
  if (L.staff) {
    const WOOD = paint(0x6a4a2c, KIND.cloth);
    const x = -0.3, z = 0.16, W = [['staff', 1]];
    const path = [[0, 0], [0.5, 0], [1.0, 0], [1.5, 0], [1.74, 0], [1.83, 0.02], [1.875, 0.07], [1.86, 0.125], [1.81, 0.14]];
    B.tube(path.map(([y, dz], i) => ({ at: [x, y, z + dz], r: i > 5 ? 0.0125 : 0.0155 - (i === 0 ? 0.003 : 0), color: tone(WOOD, 0.9 + 0.2 * hash2(i, 3, 1)), weights: W })), { m: 7, side: [1, 0, 0] });
  }

  const model = B.finish();
  return {
    model, skeleton: SK,
    extras: { marks: SK.marks, coat: { coat: L.coat, points: L.trim, white: L.sash }, height: L.height, label: L.label, stoop: L.stoop ?? 0, face: { lidShut: LID_SHUT } },
  };
}
