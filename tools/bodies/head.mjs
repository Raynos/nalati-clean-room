// A person's head, built in code (the faces order; docs/DECISIONS.md, "faces"):
// the head and the neck are one surface, a distance field written here (the
// skull, the brow, the cheekbones, the nose, the lips, the jaw and its edge,
// the chin, the sockets, the folds of an old face) and sampled along rays
// into one grid. A vertex's normal is the field's own gradient, so no facet
// and no ring shows and the neck has no seam; its creases are darkened by the
// field's own occlusion. One row of the grid runs along the parting of the
// lips and is cut there, so the jaw opens a mouth.
//
// What a field sampled from the skull's middle cannot hold is a part of its
// own: the eyes (a ball each, turned by a bone), the lids (a ring of skin
// round each eye whose inner edge is the lash line; the upper half shuts on a
// bone), the ears, the brows, the mouth's inside and the teeth, the beard and
// the moustache. Each part that continues the skin takes its place, its
// normal and its colour from the same field, so where it sinks into the skin
// no join shows.
//
// A face is numbers (FACES): one builder, a face a person.
//
// Metres; +z the nose, +x his left, y up, the ground at y = 0 (the body's own
// frame at rest, tools/bodies/human.mjs).
import { KIND, TAU, lerp, noise2, paint, sstep } from './kit.mjs';

export const EYE_Y = 1.695;
/** the height the skull's rays leave from */
const CY = 1.705;
/** how far a lid stands off the eye's ball */
const LID_T = 0.0013;
/** the rest of a closed upper lid's turn, radians: the bone turns this far to shut the eye */
export const LID_SHUT = 0.62;

// ---------------------------------------------------------------- the faces

const BASE = {
  // the skull: its half width, half height, half depth, and where its middle is
  skullW: 0.0755, skullH: 0.089, skullD: 0.094, skullY: 1.722, skullZ: 0.002,
  // the face's outline, as scales on the one drawn below: all of it, the cheekbones, the jaw's angle, the chin
  faceW: 1, cheekW: 1, jaw: 1, chinW: 1,
  // the chin: longer (m), further forward (m); the jaw's edge: how sharp (m, smaller is sharper), how steep
  chinLen: 0, chinFwd: 0, jawEdge: 0.011, jawSlope: 0.4,
  // forms worked into it, m: the brow's ridge, the sockets, the cheekbones, a full cheek, a hollow one, the temples
  brow: 0.0025, browY: 1.7165, socket: 0.0075, cheek: 0.003, full: 0.001, hollow: 0, temple: 0.0012,
  // the eye: where it is, its ball, its opening (to the nose and to the temple, m from its middle; up and down,
  // radians about the ball),
  // how much higher the outer corner sits, the lid's weight over it, the bag under it
  eyeX: 0.0325, eyeZ: 0.069, eyeR: 0.0145, eyeIn: 0.016, eyeOut: 0.0152, eyeUp: 0.3, eyeLow: 0.32, eyeRise: 0.2, hood: 0.5, bag: 0,
  iris: 0x2a170c, white: 0xd9d2c4,
  // the nose: its root (how deep it sits between the eyes) and how thick, its tip (height, how far out, how round),
  // a hump on the bridge, the wings (how wide apart, how round)
  noseRoot: 0.0835, noseRootR: 0.0072, noseTipY: 1.654, noseTip: 0.1035, noseTipR: 0.0098, hump: 0, alar: 0.0148, alarR: 0.0072,
  // the mouth: the parting's height, its half width, the lips' heights, how far they stand out, the corners' turn (m, + up)
  mouthY: 1.6208, lipW: 0.0255, lipUp: 0.0072, lipLow: 0.009, lipOut: 0.0032, mouthTurn: -0.0006, lipRed: 0.45,
  // the neck: its width as a scale, the cords and the throat's knot (m)
  neck: 1, cords: 0.002, knot: 0.002,
  // an old face, 0..1: the folds from the nose, the lines, the weight under the jaw
  age: 0,
  // colour: the cheeks' red, a shaved beard's shadow, how weathered (darker, redder, spotted)
  ruddy: 0.3, shadow: 0.2, weather: 0.2,
  // the brows: their height on the face (m over the eye), thickness (m), arch (m), the tilt of the outer end (m, + up)
  browLift: 0.0205, browThick: 0.0082, browArch: 0.002, browTilt: -0.001, browFrom: 0.008, browTo: 0.053,
  // the ears: a scale, and how far they stand out (radians)
  ear: 1, earOut: 0.3,
  // hair on the head: 0 shaved .. 1 a full head; where it begins on the brow (y); the side locks (m down from the temple)
  hairLine: 1.776, sideburn: 0.03,
};

/** Each person's face: what differs from the one above. */
export const FACES = {
  // the rider: a young Kazakh herder; a broad smooth face, high cheekbones, a low bridge, a clear narrow eye
  rider: {
    cheekW: 1.02, cheek: 0.0036, full: 0.0016, jaw: 0.97, chinW: 0.96, jawEdge: 0.01,
    socket: 0.007, brow: 0.002, hood: 0.6, eyeUp: 0.3, eyeLow: 0.32, eyeRise: 0.24,
    noseRoot: 0.083, noseTip: 0.1025, noseTipR: 0.0096, alar: 0.0146,
    lipUp: 0.0076, lipLow: 0.0096, lipRed: 0.5, ruddy: 0.34, shadow: 0.1, weather: 0.15,
    browThick: 0.0078, browArch: 0.0016, browTilt: 0.0004,
  },
  // Marat: an old shepherd; the face fallen in under the cheekbones, a long nose with a hump, eyes deep under a
  // heavy brow and half shut against forty summers of sun, folds, a grey beard
  marat: {
    faceW: 0.985, cheekW: 1.01, cheek: 0.0042, full: -0.0006, hollow: 0.003, jaw: 0.94, chinW: 0.94, chinLen: 0.003, jawEdge: 0.014,
    socket: 0.0105, brow: 0.0046, browY: 1.7155, temple: 0.0026, hood: 1, eyeUp: 0.23, eyeLow: 0.28, eyeRise: 0.1, bag: 1, eyeZ: 0.0672,
    iris: 0x38241a, white: 0xcfc4b0,
    noseRoot: 0.0845, noseRootR: 0.0076, noseTipY: 1.6505, noseTip: 0.108, noseTipR: 0.0108, hump: 0.0032, alar: 0.0158, alarR: 0.0078,
    mouthY: 1.6196, lipUp: 0.0042, lipLow: 0.0058, lipOut: 0.0016, mouthTurn: -0.0016, lipRed: 0.3,
    neck: 1.04, cords: 0.0058, knot: 0.0052, age: 1, ruddy: 0.5, shadow: 0, weather: 0.75,
    browLift: 0.0188, browThick: 0.0098, browArch: 0.0012, browTilt: -0.0026, ear: 1.1,
  },
  // the rider on the far bank: a big man in his forties; a wide heavy jaw, thick neck, a broad nose, a hard brow
  'far-rider': {
    faceW: 1.03, cheekW: 1.04, cheek: 0.0034, full: 0.0022, jaw: 1.13, chinW: 1.16, chinLen: 0.0015, chinFwd: 0.002, jawEdge: 0.0125,
    socket: 0.0085, brow: 0.0038, hood: 0.8, eyeUp: 0.24, eyeLow: 0.3, eyeRise: 0.16, eyeX: 0.0335,
    noseRoot: 0.084, noseRootR: 0.008, noseTip: 0.1045, noseTipR: 0.0108, alar: 0.0172, alarR: 0.0082,
    lipW: 0.026, lipUp: 0.0054, lipLow: 0.0076, mouthTurn: -0.0012, lipRed: 0.38,
    neck: 1.12, cords: 0.002, knot: 0.0036, age: 0.4, ruddy: 0.26, shadow: 0.42, weather: 0.45,
    browLift: 0.0192, browThick: 0.0094, browArch: 0.001, browTilt: 0.0012,
  },
};

export function faceOf(name) {
  if (!FACES[name]) throw new Error('no face for ' + name);
  return { ...BASE, ...FACES[name] };
}

// ---------------------------------------------------------------- small maths

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const gs = (v, c, s) => { const t = (v - c) / s; return Math.exp(-t * t); };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/** an ellipsoid, as a distance near its skin */
function ell(x, y, z, cx, cy, cz, rx, ry, rz) {
  const px = (x - cx) / rx, py = (y - cy) / ry, pz = (z - cz) / rz;
  const k0 = Math.hypot(px, py, pz);
  if (k0 < 1e-6) return -Math.min(rx, ry, rz);
  const k1 = Math.hypot(px / rx, py / ry, pz / rz);
  return (k0 * (k0 - 1)) / k1;
}
/** how far from a line's stretch a to b, and how far along it (0..1) */
function seg(x, y, z, ax, ay, az, bx, by, bz, out) {
  const ex = bx - ax, ey = by - ay, ez = bz - az;
  const t = clamp(((x - ax) * ex + (y - ay) * ey + (z - az) * ez) / (ex * ex + ey * ey + ez * ez), 0, 1);
  out[0] = Math.hypot(x - ax - ex * t, y - ay - ey * t, z - az - ez * t);
  out[1] = t;
  return out;
}
/** rows of numbers keyed by their first, joined by a smooth curve (y -> the row there) */
function table(rows) {
  const n = rows.length, m = rows[0].length;
  const tan = rows.map((r, i) => {
    const a = rows[Math.max(0, i - 1)], b = rows[Math.min(n - 1, i + 1)];
    return r.map((_, k) => (b[k] - a[k]) / (b[0] - a[0]));
  });
  const out = new Array(m).fill(0);
  return (y) => {
    if (y <= rows[0][0]) return rows[0];
    if (y >= rows[n - 1][0]) return rows[n - 1];
    let i = 0;
    while (rows[i + 1][0] < y) i++;
    const a = rows[i], b = rows[i + 1], h = b[0] - a[0], t = (y - a[0]) / h, t2 = t * t, t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
    for (let k = 1; k < m; k++) out[k] = h00 * a[k] + h10 * h * tan[i][k] + h01 * b[k] + h11 * h * tan[i + 1][k];
    return out;
  };
}

// ---------------------------------------------------------------- the field

/**
 * The head and neck of a face as a field: under zero inside the skin. `outer` is the whole skin with the lids
 * shut over the eyes; `grid` is the same with each eye's place sunk behind its ball (the lids are a part of
 * their own, laid where `outer` has them).
 */
export function fieldOf(F, K = 1) {
  const dy = F.chinLen;
  const mouthY = F.mouthY;
  const lipW = F.lipW;
  const jw = F.jaw * F.faceW, cw = F.chinW * F.faceW, zw = F.cheekW * F.faceW, fw = F.faceW;
  // the face in level sections, from under the chin to the brow: y, half width, front, back, squareness
  const T = table([
    [1.562 - dy, 0.012 * cw, 0.05 + F.chinFwd, 0.01, 2],
    [1.58 - dy, 0.027 * cw, 0.079 + F.chinFwd, 0.012, 2],
    [1.59 - dy, 0.0375 * cw, 0.0862 + F.chinFwd, 0.014, 2.05],
    [1.604 - dy * 0.6, 0.048 * lerp(cw, jw, 0.6), 0.0858 + F.chinFwd * 0.5, 0.016, 2.15],
    [1.621, 0.0565 * jw, 0.0885, 0.018, 2.25],
    [1.643, 0.0625 * lerp(jw, fw, 0.5), 0.0905, 0.022, 2.35],
    [1.665, 0.067 * lerp(fw, zw, 0.6), 0.0905, 0.03, 2.45],
    [1.685, 0.0712 * zw, 0.089, 0.04, 2.5],
    [1.7, 0.072 * zw, 0.089, 0.05, 2.5],
    [1.716, 0.0715 * fw, 0.0935, 0.06, 2.4],
    [1.745, 0.069 * fw, 0.09, 0.07, 2.3],
    [1.775, 0.056 * fw, 0.07, 0.07, 2.2],
    [1.8, 0.04, 0.04, 0.06, 2],
  ]);
  // under the jaw: a plane through the chin's underside, rising to the jaw's angle
  const yM = 1.578 - dy, zM = 0.072 + F.chinFwd;
  const cosA = Math.cos(F.jawSlope), sinA = Math.sin(F.jawSlope);
  const ex = F.eyeX, ey = EYE_Y, ez = F.eyeZ, rl = F.eyeR + LID_T;
  const tipY = F.noseTipY, tipZ = F.noseTip, tipR = F.noseTipR;
  const rootY = EYE_Y + 0.005;
  // the lips lie on the teeth's arch: z is straightened by this much of x squared before a lip is measured
  const ARCH = 13;
  const S = [0, 0];
  const mouthLine = (x) => mouthY + F.mouthTurn * (x / lipW) * (x / lipW);
  const age = F.age;

  const outer = (x, y, z) => {
    const ax = Math.abs(x);
    // ---- the skull
    let d = ell(ax, y, z, 0, F.skullY, F.skullZ, F.skullW, F.skullH, F.skullD);
    // ---- the face and the jaw
    if (y < 1.82 && z > -0.09) {
      const r = T(y);
      const w = r[1], dep = z >= 0 ? r[2] : r[3], e = r[4];
      const R = Math.hypot(ax, z);
      let dl;
      if (R < 1e-5) dl = -Math.min(w, dep);
      else {
        const g = Math.pow(ax / w, e) + Math.pow(Math.abs(z) / dep, e);
        dl = Math.max(-0.05, R * (1 - 1 / Math.pow(g, 1 / e)));
      }
      dl = Math.max(dl, y - 1.8);
      dl = smax(dl, -((y - yM) * cosA + (z - zM) * sinA), F.jawEdge);
      d = smin(d, dl, 0.014);
    }
    // ---- the neck: a column leaning forward into the skull, and its two cords
    if (y < 1.72) {
      const t = clamp((y - 1.44) / 0.18, 0, 1);
      const cz = lerp(-0.022, -0.005, t), rx = lerp(0.06, 0.049, t) * F.neck * (0.6 + 0.4 * K), rz = lerp(0.058, 0.051, t) * (0.75 + 0.25 * F.neck);
      let dn = (Math.hypot(ax / rx, (z - cz) / rz) - 1) * Math.min(rx, rz);
      dn = smax(dn, y - 1.66, 0.02);
      d = smin(d, dn, 0.016);
      if (F.cords > 0 && y < 1.67) {
        seg(ax, y, z, 0.046, 1.65, -0.03, 0.016, 1.47, 0.04, S);
        d = smin(d, S[0] - (0.007 + F.cords * 0.5), 0.016 + F.cords);
        // the throat's knot
        d = smin(d, ell(ax, y, z, 0, 1.537, 0.04 * (0.75 + 0.25 * F.neck), 0.015, 0.017, 0.009 + F.knot), 0.024);
      }
    }
    if (z < 0.01) return d;
    // ---- what is worked into the face's own surface
    let b = 0;
    // the brow's ridge, heavier toward the temple, and the knot between the brows
    b += F.brow * gs(y, F.browY, 0.0075) * sstep(0.004, 0.02, ax) * sstep(0.064, 0.04, ax);
    b += F.brow * 0.5 * gs(y, F.browY - 0.002, 0.007) * gs(ax, 0, 0.011);
    // the sockets
    b -= F.socket * gs(ax, ex - 0.006, 0.02) * gs(y, ey + 0.0015, 0.012);
    // the cheekbones, the cheek under them, the hollow of an old one
    b += F.cheek * gs(ax, 0.05, 0.02) * gs(y, 1.6745, 0.0135) * gs(z, 0.062, 0.03);
    b += F.full * gs(ax, 0.041, 0.02) * gs(y, 1.642, 0.02);
    b -= F.hollow * gs(ax, 0.05, 0.016) * gs(y, 1.641, 0.019) * gs(z, 0.058, 0.03);
    b -= F.temple * gs(ax, 0.068, 0.016) * gs(y, 1.722, 0.02) * gs(z, 0.045, 0.03);
    if (age > 0) {
      // jowls: the cheek's weight comes to rest beside the chin
      b += age * 0.0022 * gs(ax, 0.036, 0.011) * gs(y, 1.598 - dy * 0.5, 0.011) * gs(z, 0.068, 0.025);
    }
    d -= b;
    // ---- the mouth's mound (the teeth under the lips) and the chin
    d = smin(d, ell(ax, y, z, 0, mouthY + 0.003, 0.052, 0.033, 0.026, 0.0425), 0.012);
    d = smin(d, ell(ax, y, z, 0, 1.5935 - dy, 0.0665 + F.chinFwd, 0.0235 * F.chinW, 0.0185, 0.0225), 0.012);
    // ---- the nose: the bridge from its root to the tip, the tip, the wings, the post between the nostrils
    if (y < rootY + 0.02 && y > tipY - 0.03 && ax < 0.04) {
      const tz = tipZ, ty = tipY;
      let dn;
      if (F.hump > 0) {
        const my = lerp(rootY, ty, 0.42), mz = lerp(F.noseRoot, tz, 0.42) + F.hump;
        seg(ax, y, z, 0, rootY, F.noseRoot, 0, my, mz, S);
        dn = S[0] - lerp(F.noseRootR, F.noseRootR * 1.04, S[1]);
        seg(ax, y, z, 0, my, mz, 0, ty, tz, S);
        dn = smin(dn, S[0] - lerp(F.noseRootR * 1.04, tipR * 0.86, S[1]), 0.006);
      } else {
        seg(ax, y, z, 0, rootY, F.noseRoot, 0, ty, tz, S);
        dn = S[0] - lerp(F.noseRootR, tipR * 0.86, S[1]);
      }
      d = smin(d, dn, 0.011);
      d = smin(d, ell(ax, y, z, 0, ty, tz, tipR * 1.06, tipR * 0.9, tipR), 0.006);
      d = smin(d, ell(ax, y, z, F.alar, ty - 0.0042, tz - 0.0115, F.alarR, F.alarR * 0.92, F.alarR * 1.2), 0.006);
      d = smin(d, ell(ax, y, z, 0, ty - 0.0075, tz - 0.006, 0.0042, 0.004, 0.009), 0.004);
    }
    // ---- the lips, laid on the arch
    if (y < mouthY + 0.02 && y > mouthY - 0.022 && ax < lipW + 0.012) {
      const za = z + ARCH * x * x;
      const ml = mouthLine(x);
      const off = ml - mouthY;
      d = smin(d, ell(ax, y - off, za, 0, mouthY + F.lipUp * 0.62, 0.0885 + F.lipOut, lipW * 0.95, F.lipUp * 0.82, 0.0068), 0.004);
      // the upper lip's middle is fuller, and dips where the furrow from the nose comes down
      d = smin(d, ell(ax, y - off, za, 0, mouthY + F.lipUp * 0.5, 0.0895 + F.lipOut, 0.0075, F.lipUp * 0.6, 0.0068), 0.004);
      d = smin(d, ell(ax, y - off, za, 0, mouthY - F.lipLow * 0.66, 0.0872 + F.lipOut, lipW * 0.8, F.lipLow * 0.78, 0.0072), 0.004);
      // the parting
      d += 0.0024 * gs(y, ml, 0.0015) * sstep(lipW + 0.004, lipW - 0.004, ax);
      // the corners
      d += 0.0018 * gs(ax, lipW + 0.0015, 0.004) * gs(y, ml, 0.004);
    }
    // the furrow from the nose to the lip, the fold under the lower lip
    d += 0.0011 * gs(ax, 0, 0.0034) * sstep(mouthY + F.lipUp * 0.8, mouthY + F.lipUp + 0.003, y) * sstep(tipY - 0.004, tipY - 0.011, y);
    d += 0.0022 * gs(y, mouthY - F.lipLow - 0.0065, 0.0045) * gs(ax, 0, 0.018);
    // the fold from the nose's wing down past the mouth's corner: faint on a young face, cut deep on an old one
    {
      seg(ax, y, z, F.alar + 0.0045, tipY - 0.004, 0.089, lipW + 0.0085, mouthY - 0.004, 0.079, S);
      const k = (0.0006 + 0.0026 * age) * Math.exp(-(S[0] * S[0]) / (0.0042 * 0.0042));
      d += k;
      if (age > 0) {
        seg(ax, y, z, lipW + 0.003, mouthY - 0.003, 0.081, lipW + 0.0065, mouthY - 0.024, 0.074, S);
        d += 0.0018 * age * Math.exp(-(S[0] * S[0]) / (0.0036 * 0.0036));
      }
    }
    // ---- the lids, shut over the ball; the weight of the upper one; the bag under an old eye
    if (y > ey - 0.03 && y < ey + 0.03 && ax > ex - 0.03 && ax < ex + 0.03) {
      d = smin(d, ell(ax, y, z, ex, ey, ez, rl * 1.04, rl, rl), 0.0045);
      d -= 0.0016 * F.hood * gs(ax, ex + 0.003, 0.014) * gs(y, ey + 0.0118, 0.0048);
      if (F.bag > 0) {
        d -= 0.0013 * F.bag * gs(ax, ex + 0.001, 0.011) * gs(y, ey - 0.0125, 0.0038);
        d += 0.0012 * F.bag * gs(ax, ex - 0.002, 0.013) * gs(y, ey - 0.0185, 0.003);
      }
    }
    // ---- the nostrils
    d = Math.max(d, -ell(ax, y, z, F.alar * 0.5, tipY - 0.0122, tipZ - 0.0075, 0.0036, 0.0036, 0.0052));
    return d;
  };

  // ---- the eye's opening (his left eye; the right is its mirror): the lash line as a loop, from the inner
  // corner along the upper lid to the outer corner and back along the lower. A place on it is told by two
  // angles about the ball: lam toward the temple, and beta up, about the line through both eyes, which is the
  // lid's hinge, so a lid's turn carries its lash line round the ball.
  const E = [ex, ey, ez];
  const dirOf = (lam, beta) => [Math.sin(lam), Math.cos(lam) * Math.sin(beta), Math.cos(lam) * Math.cos(beta)];
  const lashAt = (lam, beta) => hit(outer, E, dirOf(lam, beta), 0.038, 0.006, 0.0008);
  // the corners are told by how far from the eye's middle they lie as the lens sees them from the front
  const lamFor = (dx) => {
    let a = 0, b = dx < 0 ? -1.45 : 1.45;
    for (let i = 0; i < 24; i++) {
      const m = (a + b) / 2, h = lashAt(m, 0);
      // (no further than the skin keeps to the ball: past that the ray is on the nose's flank or the temple)
      if (h && Math.abs(h[0] - ex) < Math.abs(dx) && Math.hypot(h[0] - ex, h[1] - ey, h[2] - ez) < F.eyeR * 1.3) a = m; else b = m;
    }
    return a;
  };
  const lamI = lamFor(-F.eyeIn), lamO = lamFor(F.eyeOut), span = lamO - lamI;
  const base = (lam) => lerp(-F.eyeRise * 0.42, F.eyeRise * 0.58, (lam - lamI) / span);
  const aU = Math.log(0.5) / Math.log(0.44), aL = Math.log(0.5) / Math.log(0.57);
  const upper = (lam) => base(lam) + F.eyeUp * Math.pow(Math.sin(Math.PI * Math.pow(clamp((lam - lamI) / span, 0, 1), aU)), 0.72);
  const lower = (lam) => base(lam) - F.eyeLow * Math.pow(Math.sin(Math.PI * Math.pow(clamp((lam - lamI) / span, 0, 1), aL)), 0.8);
  const NU = 12, NL = 10;
  const loop = [];
  for (let k = 0; k <= NU; k++) { const lam = lerp(lamI, lamO, k / NU); loop.push({ lam, beta: upper(lam), up: 1, open: upper(lam) - lower(lam), k: k / NU }); }
  for (let k = 1; k < NL; k++) { const lam = lerp(lamO, lamI, k / NL); loop.push({ lam, beta: lower(lam), up: 0, open: upper(lam) - lower(lam), k: 1 - k / NL }); }
  for (const pt of loop) {
    pt.p = lashAt(pt.lam, pt.beta);
    if (!pt.p) throw new Error(`a lash line's ray finds no skin (lam ${pt.lam.toFixed(2)}, beta ${pt.beta.toFixed(2)})`);
  }
  const midLam = (lamI + lamO) / 2;
  const eyeMid = lashAt(midLam, base(midLam));
  /** how far a place on the face, seen from the front, lies outside the opening (under zero inside it), m */
  const outside = (x, y) => {
    const px = Math.abs(x);
    let best = 1e9, inside = false;
    for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
      const a = loop[i].p, b2 = loop[j].p;
      const exx = b2[0] - a[0], eyy = b2[1] - a[1];
      const t = clamp(((px - a[0]) * exx + (y - a[1]) * eyy) / (exx * exx + eyy * eyy), 0, 1);
      best = Math.min(best, Math.hypot(px - a[0] - exx * t, y - a[1] - eyy * t));
      if ((a[1] > y) !== (b2[1] > y) && px < ((b2[0] - a[0]) * (y - a[1])) / (b2[1] - a[1]) + a[0]) inside = !inside;
    }
    return inside ? -best : best;
  };
  // the grid's skin is sunk behind the ball inside the opening and for a little way round it
  // (at the inner corner only a little: there the ball has turned away, and what shows is the lids' own red)
  const SUNK = 0.0066, SUNK_TO = 0.0062;
  const innerX = ex - F.eyeIn;
  const grid = (x, y, z) => {
    const d = outer(x, y, z);
    const ax = Math.abs(x);
    if (z < 0.03 || Math.abs(y - ey) > 0.03 || Math.abs(ax - ex) > 0.035) return d;
    const o = outside(x, y);
    return o < SUNK_TO ? d + SUNK * (1 - sstep(0.001, SUNK_TO, o)) * lerp(0.19, 1, sstep(innerX + 0.001, innerX + 0.006, ax)) : d;
  };

  const grad = (x, y, z, f = outer) => {
    const h = 0.0005;
    return norm([f(x + h, y, z) - f(x - h, y, z), f(x, y + h, z) - f(x, y - h, z), f(x, y, z + h) - f(x, y, z - h)]);
  };
  return { outer, grid, grad, outside, loop, eyeMid, mouthLine, eye: [ex, ey, ez], yM, zM, rootY, ARCH };
}

/** Where a ray from `o` along `d` (a unit way) last leaves the field `f`, coming in from `far`: [x, y, z, t], or null. */
function hit(f, o, d, far = 0.26, near = 0.004, step = 0.0015) {
  // `far` may itself be under the skin (a lid's ray that runs into the nose): go out until it is not
  for (let k = 0; f(o[0] + d[0] * far, o[1] + d[1] * far, o[2] + d[2] * far) < 0; k++) {
    if (k > 60) return null;
    far += step;
  }
  let t1 = far;
  for (let t = far - step; t > near; t -= step) {
    if (f(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t) < 0) {
      let a = t, b = t1;
      for (let i = 0; i < 18; i++) {
        const m = (a + b) / 2;
        if (f(o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m) < 0) a = m; else b = m;
      }
      const m = (a + b) / 2;
      return [o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m, m];
    }
    t1 = t;
  }
  return null;
}

/** How shut in a place is, 0 open .. 1 buried: the field looked at along the normal. */
function shut(f, p, n) {
  let o = 0;
  const H = [0.002, 0.005, 0.01, 0.019];
  const W = [0.9, 0.7, 0.5, 0.34];
  for (let i = 0; i < 4; i++) {
    const h = H[i];
    o += W[i] * Math.max(0, h - f(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h)) / h;
  }
  return clamp(o * 0.62, 0, 1);
}

// ---------------------------------------------------------------- the head

/** The bones a head adds after V1's eighteen (tools/bodies/human.mjs puts them in the skeleton). */
export function headBones(F) {
  const b = (n, parent, head) => ({ name: n, parent, head });
  const out = [
    b('jaw', 'head', [0, 1.676, 0.004]),
    b('lid', 'head', [0, EYE_Y, F.eyeZ]), b('lidLow', 'head', [0, EYE_Y, F.eyeZ]),
    b('eyeL', 'head', [F.eyeX, EYE_Y, F.eyeZ]), b('eyeR', 'head', [-F.eyeX, EYE_Y, F.eyeZ]),
  ];
  for (const [s, sfx] of [[1, 'L'], [-1, 'R']]) {
    out.push(b('brow' + sfx, 'head', [s * 0.031, EYE_Y + F.browLift, 0.094]));
    out.push(b('corner' + sfx, 'head', [s * F.lipW, F.mouthY, 0.083]));
  }
  return out;
}

/**
 * Build the head and neck of `name` into the body B. L is the person's look (tools/bodies/human.mjs): its skin
 * and hair, its beard, its hat. K is his bulk. Returns what the rest of him is fitted by: `fit(y)`, the skull's
 * half width, front and back at a height (a hat's band), and the field.
 */
export function buildHead(B, L, name, K = 1) {
  const F = faceOf(name);
  const fld = fieldOf(F, K);
  const { outer, grid, grad } = fld;
  const [ex, ey, ez] = fld.eye;
  const age = F.age;
  const count0 = B.idx.length / 3;

  // ---------------------------------------------------------- colour
  const lin = (hex) => paint(hex, 0).slice(0, 3);
  const SKIN = lin(L.skin);
  const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const RUD = mix3(SKIN, lin(0xa8402c), 0.6);
  const LIP = mix3(SKIN, lin(0x8a3428), 0.72);
  const HAIR = lin(L.hair);
  const SHADOW = mix3(mul3(SKIN, 0.62), [HAIR[0] * 0.8 + 0.02, HAIR[1] * 0.8 + 0.024, HAIR[2] * 0.8 + 0.03], 0.45);
  const DEEP = mix3(mul3(SKIN, 0.3), lin(0x5a1e14), 0.45);
  const mouthY = F.mouthY, lipW = F.lipW;
  const hatRim = L.hatRim ?? 9;
  /** the shade a hat lays on the brow under its rim */
  const underHat = (p, n) => {
    if (hatRim > 5) return 0;
    const below = hatRim - p[1];
    return below > 0 ? 0.55 * sstep(0.03, 0.0, below) * sstep(-0.3, 0.5, n[2] + 0.4) : 0.8;
  };
  /** the skin's colour at a place on it: p, its normal n, how shut in it is */
  const skinAt = (p, n, occ) => {
    const x = p[0], y = p[1], z = p[2], ax = Math.abs(x);
    let c = SKIN;
    const front = sstep(0.0, 0.035, z);
    if (front > 0) {
      // sun and wind: the cheekbones, the nose's ridge and tip, the chin
      const wx = 0.7 * F.ruddy * (gs(ax, 0.045, 0.028) * gs(y, 1.662, 0.026) + 0.75 * gs(ax, 0, 0.014) * gs(y, F.noseTipY + 0.004, 0.014) + 0.3 * gs(ax, 0, 0.02) * gs(y, 1.596, 0.012));
      c = mix3(c, RUD, clamp(wx, 0, 0.8) * front);
      if (F.weather > 0) {
        // weathered: darker where the sun falls, mottled
        const mott = noise2(x * 260 + 9, y * 260, 7) * 0.6 + noise2(x * 620, y * 620 + 4, 11) * 0.4;
        c = mul3(c, 1 - F.weather * (0.1 + 0.16 * (mott - 0.5)) * front);
        c = mix3(c, RUD, F.weather * 0.12 * front);
      }
      // round the eye the skin is thinner and darker
      c = mix3(c, mul3(RUD, 0.72), 0.3 * gs(ax, ex, 0.019) * gs(y, ey - 0.001, 0.0115) * (1 + 0.8 * age));
      // the lips
      const ml = fld.mouthLine(x);
      const up = F.lipUp * Math.pow(Math.max(0, 1 - (ax / lipW) * (ax / lipW)), 0.6) * (1 - 0.2 * gs(ax, 0, 0.004));
      const lo = F.lipLow * Math.pow(Math.max(0, 1 - (ax / (lipW * 0.86)) * (ax / (lipW * 0.86))), 0.55);
      const inLip = y >= ml ? sstep(up + 0.0012, up - 0.0012, y - ml) : sstep(lo + 0.0012, lo - 0.0012, ml - y);
      const lipK = inLip * sstep(lipW + 0.002, lipW - 0.003, ax);
      c = mix3(c, y >= ml ? mul3(LIP, 0.86) : LIP, lipK * F.lipRed * 1.6 > 1 ? 1 : lipK * F.lipRed * 1.6);
      // the lower lip takes the light along its swell
      c = mul3(c, 1 + 0.16 * lipK * gs(ml - y, lo * 0.45, 0.0022) * gs(ax, 0, lipW * 0.55));
      // the parting and the corners are dark
      c = mix3(c, DEEP, 0.75 * gs(y, ml, 0.0013) * sstep(lipW + 0.005, lipW - 0.002, ax));
      // a shaved beard's shadow: the lip, the chin, the jaw
      if (F.shadow > 0) {
        const jawBand = sstep(1.652, 1.628, y) * sstep(0.02, 0.05, z) + gs(y, mouthY + 0.013, 0.007) * sstep(0.03, 0.02, ax);
        c = mix3(c, SHADOW, clamp(F.shadow * jawBand * (1 - lipK), 0, 0.7));
      }
      // inside the lids, at the eye's inner corner: wet and red
      // inside the nostrils
      c = mix3(c, DEEP, 0.6 * sstep(0.5, 0.9, occ) * gs(ax, F.alar * 0.5, 0.004) * gs(y, F.noseTipY - 0.0122, 0.0035));
    }
    // hair on the skull: from the brow's line back, down past the ear to the nape
    const line = hairLineAt(p);
    if (line > 0) c = mix3(c, mul3(HAIR, 0.9 + 0.3 * noise2(Math.atan2(x, z) * 30, y * 300, 3)), line);
    // an old skin: spots
    if (age > 0.5 && front > 0) {
      const sp = sstep(0.83, 0.9, noise2(x * 420 + 31, y * 420 + 7, 23)) * sstep(1.655, 1.7, y);
      c = mix3(c, mul3(RUD, 0.55), 0.35 * sp * age);
    }
    // what is shut in is dark, and warm
    let o = clamp(occ, 0, 1) * 0.8;
    // inside the lids, at the eye's inner corner: wet and red, and not as dark as it is deep
    if (z > 0.03 && Math.abs(y - ey) < 0.02 && Math.abs(ax - ex) < 0.03) {
      const inn = sstep(0.0012, -0.0004, fld.outside(x, y));
      c = mix3(c, mix3(RUD, lin(0x8a2a22), 0.5), inn);
      o = lerp(o, 0.35, inn);
    }
    c = [c[0] * (1 - 0.62 * o), c[1] * (1 - 0.76 * o), c[2] * (1 - 0.8 * o)];
    const h = underHat(p, n);
    c = [c[0] * (1 - 0.5 * h), c[1] * (1 - 0.55 * h), c[2] * (1 - 0.56 * h)];
    return [c[0], c[1], c[2], KIND.skin];
  };
  /** how much of the skin here is hair, 0..1 */
  function hairLineAt(p) {
    const x = p[0], y = p[1], z = p[2], ax = Math.abs(x);
    // the line on the brow, falling at the temple to the lock before the ear, then behind the ear to the nape
    const temple = sstep(0.02, 0.066, ax);
    const lineY = z > 0.012
      ? lerp(F.hairLine, 1.752, temple) + (z > 0.03 ? 0 : -lerp(0, 0.048 + F.sideburn, sstep(0.03, 0.012, z)))
      : z > -0.03 ? lerp(1.704 - F.sideburn, 1.7, sstep(0.012, -0.03, z)) + 0.04 * sstep(0.012, -0.01, z) * sstep(-0.03, -0.01, z)
        : lerp(1.7, 1.632, sstep(-0.03, -0.085, z));
    const edge = 0.005 + 0.004 * noise2(Math.atan2(x, z) * 9, 0, 5) + 0.006 * sstep(0.03, 0.0, z);
    return sstep(lineY - edge, lineY + edge, y);
  }

  // ---------------------------------------------------------- the weights of a place on the skin
  const cornerAt = [lipW, mouthY, 0.083];
  const browAt = [0.031, EYE_Y + F.browLift, 0.094];
  /** [bone, weight] pairs for a place; `lip`: +1 the upper lip's edge of the cut, -1 the lower's */
  const weightsAt = (p, lip = 0) => {
    const x = p[0], y = p[1], z = p[2], ax = Math.abs(x);
    const sfx = x >= 0 ? 'L' : 'R', other = x >= 0 ? 'R' : 'L';
    // the trunk: chest, neck, head by height (the chin hangs from the head, so the line leans)
    const hy = y + 0.3 * z;
    const head = sstep(1.545, 1.628, hy);
    const chest = 1 - sstep(1.455, 1.535, y);
    // the jaw: under the line from the mouth's corner back to the hinge before the ear
    let jaw = 0;
    if (z > -0.03 && y < 1.69) {
      const lineY = lerp(1.668, fld.mouthLine(x), sstep(0.0, 0.08, z));
      const hw = lerp(0.0016, 0.015, sstep(lipW - 0.004, lipW + 0.03, ax));
      jaw = sstep(-hw, hw, lineY - y) * sstep(-0.03, 0.012, z);
      // the neck takes it back below the jaw's edge
      jaw *= sstep(fld.yM - 0.032, fld.yM + 0.004, y + 0.4 * (z - fld.zM) * 0.6);
      if (lip > 0) jaw = ax < lipW - 0.001 ? 0 : jaw;
      if (lip < 0) jaw = ax < lipW - 0.001 ? 1 : jaw;
    }
    const out = [];
    let left = 1;
    if (z > 0.03) {
      // a mouth's corner pulls the lips' outer thirds and the cheek beside it
      const cd = Math.hypot(ax - cornerAt[0], y - cornerAt[1], (z - cornerAt[2]) * 0.6);
      const cw = 0.92 * Math.exp(-(cd * cd) / (0.0165 * 0.0165));
      if (cw > 0.01) { out.push(['corner' + sfx, cw]); left -= cw; }
      // a brow lifts its own ridge, the skin over it and a little of the lid under it
      const by = y - browAt[1];
      const bw = 0.95 * gs(ax, browAt[0] + 0.004, 0.03) * (by > 0 ? gs(by, 0, 0.02) : gs(by, 0, 0.0085));
      if (bw > 0.01) {
        // between the brows each takes its share
        const mine = sstep(-0.012, 0.012, ax);
        out.push(['brow' + sfx, bw * mine * left]);
        if (mine < 0.99) out.push(['brow' + other, bw * (1 - mine) * left]);
        left -= bw * left;
      }
    }
    const jw = jaw * head * left, hd = (1 - jaw) * head * left, nk = (1 - head) * (1 - chest) * left, ch = (1 - head) * chest * left;
    if (jw > 0.004) out.push(['jaw', jw]);
    if (hd > 0.004) out.push(['head', hd]);
    if (nk > 0.004) out.push(['neck', nk]);
    if (ch > 0.004) out.push(['chest', ch]);
    return out;
  };

  /** a vertex on the skin's field at p: its normal the field's, its colour and its weights the skin's */
  const skinVert = (p, { lip = 0, sink = 0, f = outer, color = null, weights = null } = {}) => {
    const n = grad(p[0], p[1], p[2]);
    const occ = shut(outer, p, n);
    const at = sink ? [p[0] - n[0] * sink, p[1] - n[1] * sink, p[2] - n[2] * sink] : p;
    const v = B.vert(at, color ? color(p, n, occ) : skinAt(p, n, occ), weights || weightsAt(p, lip));
    B.setNormal(v, n);
    return v;
  };
  /** turn each triangle from `first` on to face the way its vertices' own normals look */
  const orient = (first) => {
    const P = B.pos, I = B.idx, N = B.normals;
    for (let t = first; t < I.length; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2];
      const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
      const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
      const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
      const na = N.get(a), nb = N.get(b), nc = N.get(c);
      if (gx * (na[0] + nb[0] + nc[0]) + gy * (na[1] + nb[1] + nc[1]) + gz * (na[2] + nb[2] + nc[2]) < 0) { I[t + 1] = c; I[t + 2] = b; }
    }
  };

  // ---------------------------------------------------------- the grid: the rows and the columns
  const M = 60;
  const half = M / 2;
  const thetaOf = (i) => { const u = -Math.PI + (TAU * i) / M; return u - 0.6 * Math.sin(u); };
  const RF = 0.092;
  // a row: where its ray leaves the axis and how it is pitched, to the front and to the back
  const ROWS = [];
  const row = (aF, pF, aB, pB, tag = '') => ROWS.push({ aF, pF, aB, pB, tag });
  for (const deg of [74, 57, 43, 33, 25.2, 21.6, 18, 14.2, 10.6]) row(CY, (deg * Math.PI) / 180, CY, (deg * Math.PI) / 180);
  const faceY = [1.7165, 1.7108, 1.7056, 1.7006, 1.6956, 1.6906, 1.6856, 1.6802, 1.6742, 1.6676, 1.6612, 1.6556, 1.651, 1.647, 1.6432,
    1.6394, 1.6356, 1.6318, 1.6284, 1.6256, 1.6232, 1.6208, 1.6184, 1.616, 1.6132, 1.6098, 1.6058, 1.6012, 1.5966, 1.592, 1.5876, 1.5836, 1.58];
  let jMouth = -1;
  faceY.forEach((y0, k) => {
    // the lower face goes with the chin's length and the mouth's height
    let y = y0;
    if (y0 < 1.645) y += (F.mouthY - 1.6208) * sstep(1.645, 1.632, y0) - (y0 < 1.6208 ? F.chinLen * sstep(1.6208, 1.585, y0) : 0);
    const s = 0.35 * sstep(1.72, 1.665, y0) + 0.5 * sstep(1.6, 1.58, y0);
    const yB = lerp(1.716, 1.612, k / (faceY.length - 1));
    if (y0 === 1.6208) jMouth = ROWS.length;
    row(y + s * RF, -Math.atan(s), yB, 0, y0 === 1.6208 ? 'mouth' : '');
  });
  // under the jaw, from the chin's underside back to the neck
  {
    const { yM, zM } = fld;
    const pts = [[zM - 0.007, yM + 0.0036], [zM - 0.016, yM + 0.0072], [zM - 0.025, yM + 0.011]];
    const yB = [1.603, 1.594, 1.585];
    pts.forEach(([z, y], k) => row(CY, -Math.atan((CY - y) / z), yB[k], 0));
  }
  // the throat under it: the first rows still look down from the skull's middle, so none of them finds the chin again
  for (const y of [1.574, 1.558]) row(CY, -Math.atan((CY - y) / 0.046), y, 0);
  for (const y of [1.54, 1.52, 1.5, 1.482, 1.468]) row(y, 0, y, 0);
  const N = ROWS.length;
  const rayOf = (j, theta, dp = 0) => {
    const r = ROWS[j];
    const t = sstep(1.0, 2.3, Math.abs(theta));
    const a = lerp(r.aF, r.aB, t), p = lerp(r.pF, r.pB, t) + dp;
    return [[0, a, 0], [Math.sin(theta) * Math.cos(p), Math.sin(p), Math.cos(theta) * Math.cos(p)]];
  };
  // the mouth's row is bent to lie along the parting, and the rows about it give way
  const bend = new Float64Array(M);
  const cornerTheta = Math.atan2(lipW, 0.083);
  let kc = 1;
  for (let k = 1; k < half; k++) if (Math.abs(thetaOf(half + k) - cornerTheta) < Math.abs(thetaOf(half + kc) - cornerTheta)) kc = k;
  const thetaC = thetaOf(half + kc);
  for (let i = 0; i < M; i++) {
    const th = thetaOf(i), ath = Math.abs(th);
    if (ath > thetaC + 0.4) continue;
    const g = (dp) => { const [o, d] = rayOf(jMouth, th, dp); const h = hit(grid, o, d); return h ? h[1] - fld.mouthLine(h[0]) : 0; };
    let a = -0.16, b = 0.16;
    for (let k = 0; k < 22; k++) { const m = (a + b) / 2; if (g(m) < 0) a = m; else b = m; }
    bend[i] = ((a + b) / 2) * (1 - sstep(thetaC + 0.02, thetaC + 0.4, ath));
  }

  // ---------------------------------------------------------- the grid: the skin
  const first = B.idx.length;
  const from = B.count;
  const V = [];
  const top = skinVert(hit(grid, [0, CY, 0], [0, 1, 0]), { f: grid });
  const cutLo = new Map(); // a column of the cut: the lower lip's own vertex
  for (let j = 0; j < N; j++) {
    const rowV = [];
    for (let i = 0; i < M; i++) {
      const th = thetaOf(i);
      const dj = j - jMouth;
      const dp = Math.abs(dj) < 5 ? bend[i] * (1 - Math.abs(dj) / 5) : 0;
      const [o, d] = rayOf(j, th, dp);
      const h = hit(grid, o, d);
      if (!h) throw new Error(`${name}: the head's ray ${j},${i} finds no skin`);
      const inCut = j === jMouth && Math.abs(i - half) < kc;
      rowV.push(skinVert(h, { f: grid, lip: inCut ? 1 : 0 }));
      if (inCut) cutLo.set(i, skinVert(h, { f: grid, lip: -1 }));
    }
    V.push(rowV);
  }
  for (let i = 0; i < M; i++) B.tri(top, V[0][i], V[0][(i + 1) % M]);
  for (let j = 0; j + 1 < N; j++) {
    for (let i = 0; i < M; i++) {
      const i1 = (i + 1) % M;
      const lo = (k) => (j === jMouth && cutLo.has(k) ? cutLo.get(k) : V[j][k]);
      const a = lo(i), b = lo(i1), c = V[j + 1][i1], d = V[j + 1][i];
      // the diagonal runs down and out from the face's middle on both sides, so the two halves are one face mirrored
      if (i < half) { B.tri(a, b, d); B.tri(b, c, d); } else { B.tri(a, b, c); B.tri(a, c, d); }
    }
  }
  orient(first);
  const gridTris = (B.idx.length - first) / 3;

  // ---------------------------------------------------------- the eyes, the brows, the ears, the mouth's inside
  const front = (x, y) => hit(outer, [x, y, 0.02], [0, 0, 1], 0.13, 0.01, 0.0008);
  const H = { skinVert, skinAt, weightsAt, orient, mix3, mul3, SKIN, RUD, HAIR, DEEP, lin, age, name, front, underHat, L };
  const eyes = buildEyes(B, F, fld, H);
  buildBrows(B, F, fld, H);
  buildEars(B, F, fld, H);
  {
    const cols = [];
    for (let i = half - kc; i <= half + kc; i++) cols.push({ up: V[jMouth][i], low: cutLo.get(i) ?? V[jMouth][i], end: !cutLo.has(i) });
    buildMouth(B, F, fld, H, cols);
  }
  // ---------------------------------------------------------- hair on the skull, and the skin it hides taken out
  H.hairLineAt = hairLineAt;
  const hairy = (L.hairThick ?? 0.007) > 0;
  if (hairy) {
    buildHair(B, F, fld, H);
    const P = B.pos;
    const under = new Set();
    for (const rowV of V) for (const v of rowV) {
      const q = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]];
      if (hairLineAt(q) > 0.999 && hairLineAt([q[0] * 1.08, q[1] - 0.016, q[2] > 0 ? q[2] * 1.1 : q[2]]) > 0.999 && hairLineAt([q[0], q[1] - 0.008, q[2] + 0.012]) > 0.999) under.add(v);
    }
    under.add(top);
    B.cut((v) => under.has(v));
  }
  if (L.beard) buildBeard(B, F, fld, H);
  /** the skull at a height: its half width, its front and its back (m from the middle) */
  const fit = (y) => {
    const a = hit(outer, [0, y, 0], [1, 0, 0]), f = hit(outer, [0, y, 0], [0, 0, 1]), b = hit(outer, [0, y, 0], [0, 0, -1]);
    return a && f && b ? { w: a[0], f: f[2], b: -b[2] } : null;
  };

  return { F, field: fld, counts: { grid: gridTris, all: B.idx.length / 3 - count0 }, skinVert, skinAt, weightsAt, orient, hit: (o, d, far) => hit(outer, o, d, far), eyes, from, fit };
}

// ---------------------------------------------------------------- the eyes and their lids

function buildEyes(B, F, fld, H) {
  const { outer } = fld;
  const [ex, ey, ez] = fld.eye;
  const re = F.eyeR;
  const { skinVert, orient, mix3, mul3, SKIN, RUD, lin, age } = H;
  const IRIS = lin(F.iris), WHITE = lin(F.white);
  const LASH = mix3(mul3(SKIN, 0.16), [0.012, 0.009, 0.008], 0.7);
  const loop = fld.loop, n = loop.length;
  for (const s of [1, -1]) {
    const E = [s * ex, ey, ez];
    const eb = s > 0 ? 'eyeL' : 'eyeR';
    // ---- the ball: rings about the way it looks; a dark iris, darker at its rim, lighter low where light crosses it
    {
      const first = B.idx.length;
      const m = 16;
      const ia = Math.asin(0.0059 / re);
      const rings = [[ia * 0.3, 'pupil'], [ia * 0.64, 'iris'], [ia * 0.93, 'rim'], [ia * 1.05, 'white'], [0.7, 'white'], [0.98, 'far'], [1.3, 'far']];
      const colorOf = (kind, a) => {
        if (kind === 'pupil') return [0.004, 0.003, 0.003];
        // a = 0 at the top, going round: the iris is lighter low and to one side, away from the catch of light
        const low = 0.5 - 0.5 * Math.cos(a - 0.6);
        if (kind === 'iris') return mix3(IRIS, mul3(IRIS, 2.6), 0.25 + 0.75 * low);
        if (kind === 'rim') return mul3(IRIS, 0.5);
        if (kind === 'white') return mul3(WHITE, 1 - 0.3 * sstep(0.2, 0.95, Math.cos(a)));
        return mix3(WHITE, [0.55, 0.3, 0.26], 0.35);
      };
      const put = (dir, kind, a) => {
        const v = B.vert([E[0] + dir[0] * re, E[1] + dir[1] * re, E[2] + dir[2] * re], [...colorOf(kind, a), KIND.eye], [[eb, 1]]);
        B.setNormal(v, dir);
        return v;
      };
      const pole = put([0, 0, 1], 'pupil', 0);
      let prev = null;
      for (const [ang, kind] of rings) {
        const ring = [];
        for (let k = 0; k < m; k++) {
          const a = (k / m) * TAU;
          ring.push(put([Math.sin(ang) * Math.sin(a), Math.sin(ang) * Math.cos(a), Math.cos(ang)], kind, a));
        }
        for (let k = 0; k < m; k++) {
          const k1 = (k + 1) % m;
          if (!prev) B.tri(pole, ring[k], ring[k1]);
          else { B.tri(prev[k], ring[k], ring[k1]); B.tri(prev[k], ring[k1], prev[k1]); }
        }
        prev = ring;
      }
      orient(first);
    }
    // ---- the lids: a ring of skin about the opening, laid on the shut-lid field. Its inner edge is the lash
    // line; out from it the ring is laid on the face as the lens sees it from the front, to where the grid's
    // skin has come back up to it, and there it sinks under.
    const OUT = [0, 0.0008, 0.0028, 0.0052, 0.0079];
    const first = B.idx.length;
    const rows = OUT.map(() => []);
    const front = (x, y) => hit(outer, [x, y, 0.02], [0, 0, 1], 0.13, 0.01, 0.0008);
    const cI = loop[0].p, cO = loop.find((pt) => pt.up && pt.k === 1).p;
    const fA = [lerp(cI[0], cO[0], 0.3), lerp(cI[1], cO[1], 0.3)], fB = [lerp(cI[0], cO[0], 0.7), lerp(cI[1], cO[1], 0.7)];
    loop.forEach((pt, li) => {
      const p0 = pt.p;
      // the way out from the opening: from the nearest place on its middle line
      const ft = clamp(((p0[0] - fA[0]) * (fB[0] - fA[0]) + (p0[1] - fA[1]) * (fB[1] - fA[1])) / ((fB[0] - fA[0]) ** 2 + (fB[1] - fA[1]) ** 2), 0, 1);
      let ux = p0[0] - lerp(fA[0], fB[0], ft), uy = p0[1] - lerp(fA[1], fB[1], ft);
      const ul = Math.hypot(ux, uy) || 1;
      ux /= ul; uy /= ul;
      // how much of the lid's turn this place takes: all of it at the lash line, none at the ring's rim
      const shutW = clamp(pt.open / LID_SHUT, 0, 1);
      OUT.forEach((out, r) => {
        const h0 = r === 0 ? p0 : front(p0[0] + ux * out, p0[1] + uy * out);
        if (!h0) throw new Error(`${H.name}: a lid's place finds no skin (${r}, lam ${pt.lam.toFixed(2)})`);
        const h = [s * h0[0], h0[1], h0[2]];
        const fall = Math.pow(1 - out / OUT[OUT.length - 1], 1.6);
        const lidBone = pt.up ? 'lid' : 'lidLow';
        const lw = (pt.up ? shutW : 0.5 * sstep(0, 0.25, pt.open)) * fall;
        const lash = pt.up ? (r === 0 ? 1 : r === 1 ? 0.8 : 0) : (r === 0 ? 0.45 : 0);
        // crow's feet: an old eye's outer corner, every other spoke darker
        const crow = age > 0 && r >= 2 && r <= 3 && pt.k > 0.8 && li % 2 === 0 ? 0.3 * age : 0;
        const v = skinVert(h, {
          sink: r === OUT.length - 1 ? 0.0007 : 0,
          color: (p, nn, occ) => {
            const c = H.skinAt(p, nn, occ * (r < 2 ? 0.8 : 1));
            const k = lash * (0.7 + 0.3 * sstep(0, 0.2, pt.k) * sstep(1, 0.8, pt.k));
            return [lerp(c[0], LASH[0], k) * (1 - crow), lerp(c[1], LASH[1], k) * (1 - crow), lerp(c[2], LASH[2], k) * (1 - crow), KIND.skin];
          },
          weights: (() => {
            const w = H.weightsAt(h).map(([bn, bw]) => [bn, bw * (1 - lw)]);
            if (lw > 0.004) w.push([lidBone, lw]);
            return w;
          })(),
        });
        rows[r].push(v);
      });
    });
    for (let r = 0; r + 1 < OUT.length; r++) {
      for (let k = 0; k < n; k++) {
        const k1 = (k + 1) % n;
        B.tri(rows[r][k], rows[r][k1], rows[r + 1][k1]);
        B.tri(rows[r][k], rows[r + 1][k1], rows[r + 1][k]);
      }
    }
    orient(first);
    // ---- the lid's edge: from the lash line in to the ball, dark above (the lashes), the skin's own red below
    {
      const firstE = B.idx.length;
      const inner = [], edge = [];
      const midP = [s * fld.eyeMid[0], fld.eyeMid[1], fld.eyeMid[2]];
      loop.forEach((pt, k) => {
        const v0 = rows[0][k];
        const p = [B.pos[v0 * 3], B.pos[v0 * 3 + 1], B.pos[v0 * 3 + 2]];
        const d = norm([p[0] - E[0], p[1] - E[1], p[2] - E[2]]);
        const q = [E[0] + d[0] * (re - 0.0007), E[1] + d[1] * (re - 0.0007), E[2] + d[2] * (re - 0.0007)];
        // it looks toward the opening's middle
        const nn = norm([midP[0] - p[0], midP[1] - p[1], midP[2] - p[2] + 0.004]);
        const col = pt.up ? [...LASH, KIND.skin] : [...mix3(mul3(RUD, 0.7), LASH, 0.25), KIND.skin];
        const w = B.wts[v0];
        const a = B.vert(p, col, w), b = B.vert(q, [col[0] * 0.6, col[1] * 0.6, col[2] * 0.6, KIND.skin], w);
        B.setNormal(a, nn); B.setNormal(b, nn);
        edge.push(a); inner.push(b);
      });
      for (let k = 0; k < n; k++) {
        const k1 = (k + 1) % n;
        B.tri(edge[k], edge[k1], inner[k1]);
        B.tri(edge[k], inner[k1], inner[k]);
      }
      orient(firstE);
    }
  }
  return { lash: LASH };
}

// ---------------------------------------------------------------- the brows

/** A brow: hair laid on the ridge, thick at the nose's end, thin at the temple's; its edges are the skin's own. */
function buildBrows(B, F, fld, H) {
  const { skinVert, orient, mix3, mul3, lin, front, L } = H;
  const HAIRC = lin(L.brow ?? L.hair);
  const NA = 9;
  const ACROSS = [-1, -0.7, 0, 0.7, 1];
  const first = B.idx.length;
  for (const s of [1, -1]) {
    const rows = ACROSS.map(() => []);
    for (let k = 0; k <= NA; k++) {
      const t = k / NA;
      const x = lerp(F.browFrom, F.browTo, t);
      const yb = EYE_Y + F.browLift + F.browArch * Math.sin(Math.PI * Math.pow(t, 0.85) * 0.78) + F.browTilt * t - 0.0045 * sstep(0.62, 1, t) * sstep(0.62, 1, t);
      const th = F.browThick * lerp(1, 0.34, sstep(0.25, 1, t)) * lerp(0.7, 1, sstep(0, 0.16, t));
      ACROSS.forEach((a, r) => {
        const h0 = front(x, yb + a * th * 0.5);
        const h = [s * h0[0], h0[1], h0[2]];
        const hairy = (r === 0 || r === ACROSS.length - 1 || k === 0 || k === NA) ? 0 : 1;
        rows[r].push(skinVert(h, {
          sink: hairy ? -0.0009 : 0.0003,
          color: (p, n, occ) => {
            const c = H.skinAt(p, n, occ);
            const streak = 0.75 + 0.5 * noise2(k * 3.1 + r * 7.7, s * 5 + r, 13);
            const hc = mul3(HAIRC, streak);
            return [...mix3(c, hc, hairy * 0.94), KIND.skin];
          },
        }));
      });
    }
    for (let r = 0; r + 1 < ACROSS.length; r++) for (let k = 0; k < NA; k++) B.quad(rows[r][k], rows[r][k + 1], rows[r + 1][k + 1], rows[r + 1][k]);
  }
  orient(first);
}

// ---------------------------------------------------------------- the ears

/**
 * An ear: a dish standing off the head's side, told about its middle by an angle and a ring. Its rim (the
 * helix) rolls forward, a ridge runs inside it, the bowl before the ear's hole is deep and dark, the lobe hangs.
 */
function buildEars(B, F, fld, H) {
  const { mix3, mul3, SKIN, RUD, underHat } = H;
  const k = 0.031 * F.ear;
  const out = F.earOut, tb = 0.2;
  const NP = 12;
  const RINGS = [0.3, 0.55, 0.72, 0.86, 0.95, 1.0];
  const EAR = mix3(SKIN, RUD, 0.4);
  for (const s of [1, -1]) {
    const root = hit(fld.outer, [0, 1.681, -0.004], [s, 0, 0]);
    const O = [root[0] - s * 0.003, 1.681, -0.004];
    const A = [s * Math.sin(out), 0, -Math.cos(out)];
    const Bv = [0, Math.cos(tb), -Math.sin(tb)];
    const C = [s * Math.cos(out), 0, Math.sin(out)];
    const firstI = B.idx.length;
    const place = (r, phi, lift) => {
      const sn = Math.sin(phi), cs = Math.cos(phi);
      // rounder than an ellipse above, drawn in to the lobe below
      const pw2 = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
      const ra = k * (sn > 0 ? 0.52 : 0.42) * (cs < 0 ? lerp(1, 0.66, cs * cs) : 1);
      const a = k * 0.44 + ra * pw2(sn, cs > 0 ? 0.9 : 1) * r, b = k * (cs > 0 ? 0.96 * pw2(cs, 1.12) : 0.94 * cs) * r;
      return [O[0] + A[0] * a + Bv[0] * b + C[0] * lift, O[1] + A[1] * a + Bv[1] * b + C[1] * lift, O[2] + A[2] * a + Bv[2] * b + C[2] * lift];
    };
    const relief = (r, phi) => {
      const sn = Math.sin(phi), cs = Math.cos(phi);
      // toward the face the forms run out into the cheek; in the lobe they run out into its flesh
      const fade = sstep(-1, -0.2, sn) * (1 - 0.85 * sstep(0.55, 1, -cs));
      const g = (c, w) => Math.exp(-((r - c) * (r - c)) / (w * w));
      return k * (-0.22 * (1 - sstep(0.2, 0.6, r)) * lerp(0.4, 1, fade) + (0.07 * g(0.6, 0.1) - 0.05 * g(0.8, 0.08) + 0.1 * g(0.94, 0.07)) * fade) + k * 0.1;
    };
    const shade = (r, phi) => {
      const fade = sstep(-1, -0.2, Math.sin(phi));
      return 0.62 * (1 - sstep(0.15, 0.6, r)) + 0.22 * Math.exp(-((r - 0.8) * (r - 0.8)) / 0.006) * fade;
    };
    const put = (p, sh) => {
      const h = underHat(p, [s, 0, 0]);
      const c = [EAR[0] * (1 - 0.6 * sh) * (1 - 0.5 * h), EAR[1] * (1 - 0.74 * sh) * (1 - 0.55 * h), EAR[2] * (1 - 0.78 * sh) * (1 - 0.56 * h)];
      return B.vert(p, [...c, KIND.skin], [['head', 1]]);
    };
    const mid = put(place(0, 0, relief(0, 0)), shade(0, 0));
    const rings = RINGS.map((r) => {
      const ring = [];
      for (let i = 0; i < NP; i++) { const phi = (i / NP) * TAU; ring.push(put(place(r, phi, relief(r, phi)), shade(r, phi))); }
      return ring;
    });
    // the back of it, going in to the head
    const back = [];
    for (let i = 0; i < NP; i++) { const phi = (i / NP) * TAU; back.push(put(place(0.6, phi, -k * 0.42), 0.3)); }
    for (let i = 0; i < NP; i++) {
      const i1 = (i + 1) % NP;
      B.tri(mid, rings[0][i], rings[0][i1]);
      for (let r = 0; r + 1 < rings.length; r++) B.quad(rings[r][i], rings[r + 1][i], rings[r + 1][i1], rings[r][i1]);
    }
    // the front looks the way the dish does
    faceTo(B, firstI, () => C);
    const firstB = B.idx.length;
    const last = rings[rings.length - 1];
    for (let i = 0; i < NP; i++) { const i1 = (i + 1) % NP; B.quad(last[i], back[i], back[i1], last[i1]); }
    const ctr = place(0, 0, 0);
    faceTo(B, firstB, (c) => [c[0] - ctr[0] - C[0] * 0.02, c[1] - ctr[1] - C[1] * 0.02, c[2] - ctr[2] - C[2] * 0.02]);
  }
}

/** turn each triangle from `first` on to look the way `dir(its middle)` points */
function faceTo(B, first, dir) {
  const P = B.pos, I = B.idx;
  for (let t = first; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const d = dir([(P[a * 3] + P[b * 3] + P[c * 3]) / 3, (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3, (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3]);
    if ((uy * vz - uz * vy) * d[0] + (uz * vx - ux * vz) * d[1] + (ux * vy - uy * vx) * d[2] < 0) { I[t + 1] = c; I[t + 2] = b; }
  }
}

// ---------------------------------------------------------------- the mouth's inside

/**
 * Behind the lips: a dark pocket from the upper lip's edge back and round to the lower's, and the teeth, the
 * upper row hung from the head and the lower set in the jaw. Shut, none of it shows; it is what a talking
 * mouth opens on. cols: the cut's columns from one corner to the other, { up, low, end }.
 */
function buildMouth(B, F, fld, H, cols) {
  const { DEEP, mul3 } = H;
  const P = B.pos;
  const at = (v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]];
  const first = B.idx.length;
  const DARK = [0.018, 0.006, 0.005, KIND.skin];
  const EDGE = [...mul3(DEEP, 0.45), KIND.skin];
  const fwd = [0, 0, 1];
  const mk = (p, col, w) => { const v = B.vert(p, col, w); B.setNormal(v, fwd); return v; };
  const C = cols.map((c) => {
    const u = at(c.up), l = at(c.low);
    if (c.end) {
      const e = mk([u[0], u[1], u[2] - 0.0004], EDGE, B.wts[c.up]);
      const r = mk([u[0] * 0.8, u[1], u[2] - 0.011], DARK, [['head', 0.5], ['jaw', 0.5]]);
      return { u: e, l: e, ru: r, rl: r };
    }
    return {
      u: mk([u[0], u[1], u[2] - 0.0004], EDGE, B.wts[c.up]), l: mk([l[0], l[1], l[2] - 0.0004], EDGE, B.wts[c.low]),
      ru: mk([u[0] * 0.8, u[1] + 0.006, u[2] - 0.019], DARK, [['head', 1]]), rl: mk([l[0] * 0.8, l[1] - 0.009, l[2] - 0.019], DARK, [['jaw', 1]]),
    };
  });
  for (let i = 0; i + 1 < C.length; i++) {
    const a = C[i], b = C[i + 1];
    B.quad(a.u, b.u, b.ru, a.ru);
    B.quad(a.ru, b.ru, b.rl, a.rl);
    B.quad(a.rl, b.rl, b.l, a.l);
  }
  // the teeth: two bands on the arch, behind the lips
  const TOOTH = [0.52, 0.47, 0.38, KIND.horn], GUM = [0.3, 0.1, 0.09, KIND.horn];
  const inner = cols.filter((c) => !c.end);
  const band = (yTop, yEdge, zBack, bone, edgeIsLow) => {
    const top = [], edge = [];
    for (const c of inner) {
      const u = at(c.up);
      const x = u[0] * 0.9, z = u[2] - zBack - 6 * u[0] * u[0];
      const ml = fld.mouthLine(0);
      const n = norm([x * 14, 0, 1]);
      const a = B.vert([x, ml + yTop, z - 0.0012], edgeIsLow ? GUM : TOOTH, [[bone, 1]]), b = B.vert([x, ml + yEdge, z], edgeIsLow ? TOOTH : GUM, [[bone, 1]]);
      B.setNormal(a, n); B.setNormal(b, n);
      top.push(a); edge.push(b);
    }
    for (let i = 0; i + 1 < top.length; i++) B.quad(top[i], top[i + 1], edge[i + 1], edge[i]);
  };
  band(0.0088, 0.0006, 0.005, 'head', true);
  band(-0.0026, -0.0105, 0.0062, 'jaw', false);
  H.orient(first);
}

// ---------------------------------------------------------------- hair

/**
 * Hair on the skull: a cap standing a little off it, from the crown down each side of the head to that side's
 * own hair line (the brow, the temple, the lock before the ear, behind the ear, the nape), where it goes thin
 * and into the skin. L.hairThick: how far it stands off (m); L.hairStyle: 'short' (default), 'long' falls on
 * down the back of the neck to the shoulders, 'bun' gathers a knot at the back, 'fringe' comes down on the brow.
 */
function buildHair(B, F, fld, H) {
  const { L, mul3, lin, hairLineAt } = H;
  const { outer, grad } = fld;
  const HAIRC = lin(L.hair);
  const thick = L.hairThick ?? 0.007;
  const style = L.hairStyle || 'short';
  const MC = 28;
  const FR = [0.3, 0.56, 0.78, 0.92, 1];
  const O = [0, CY, 0];
  const first = B.idx.length;
  const col = (az, f) => [...mul3(HAIRC, (0.78 + 0.44 * noise2(az * 14, f * 2.2, 17)) * lerp(1, 0.72, f * f)), KIND.hair];
  const dirAt = (az, pitch) => [Math.sin(az) * Math.cos(pitch), Math.sin(pitch), Math.cos(az) * Math.cos(pitch)];
  const top = B.vert([0, hit(outer, O, [0, 1, 0])[1] + thick, 0], col(0, 0), [['head', 1]]);
  const rows = FR.map(() => []);
  const ends = [];
  for (let i = 0; i < MC; i++) {
    const az = (i / MC) * TAU;
    // down this side, where the hair ends
    let a = Math.PI / 2, b = -1.25;
    for (let k = 0; k < 18; k++) {
      const m = (a + b) / 2;
      const h = hit(outer, O, dirAt(az, m));
      if (h && hairLineAt(h) > 0.5) a = m; else b = m;
    }
    const end = a;
    ends.push(end);
    FR.forEach((f, r) => {
      const pitch = lerp(Math.PI / 2, end, f);
      const h = hit(outer, O, dirAt(az, pitch));
      const n = grad(h[0], h[1], h[2]);
      // thin at its edge, and the edge goes in under the skin; a fringe stands thicker at the brow
      let t = thick * lerp(1, 0.3, f * f) * (r === FR.length - 1 ? -0.12 : 1);
      if (style === 'fringe' && Math.abs(Math.sin(az / 2)) < 0.42 && r >= 2) t = r === FR.length - 1 ? thick * 0.5 : thick * 1.15;
      const p = [h[0] + n[0] * t, h[1] + n[1] * t, h[2] + n[2] * t];
      rows[r].push(B.vert(p, col(az, f), H.weightsAt(h)));
    });
  }
  for (let i = 0; i < MC; i++) {
    const i1 = (i + 1) % MC;
    B.tri(top, rows[0][i], rows[0][i1]);
    for (let r = 0; r + 1 < FR.length; r++) B.quad(rows[r][i], rows[r + 1][i], rows[r + 1][i1], rows[r][i1]);
  }
  B.faceAway(first, [0, 1.72, 0]);
  if (style === 'long' || style === 'bun') {
    // the back hair: from under the cap's rim at the back, down the nape
    const firstB = B.idx.length;
    const len = style === 'long' ? (L.hairLen ?? 0.2) : 0.03;
    const cols = [];
    const NB = 9;
    for (let k = 0; k < NB; k++) {
      const u = k / (NB - 1) * 2 - 1;
      const az = Math.PI + u * 1.25;
      const h = hit(outer, O, dirAt(az, lerp(0.05, -0.2, 1 - u * u)));
      const n = grad(h[0], h[1], h[2]);
      const strip = [];
      for (let r = 0; r <= 4; r++) {
        const f = r / 4;
        const drop = len * f * (1 - 0.25 * u * u);
        const out = thick * (1.3 + 0.8 * Math.sin(Math.PI * f)) + 0.02 * f * f;
        const p = [h[0] * (1 - 0.12 * f) + n[0] * out * 0.6, h[1] - drop, Math.min(h[2] + n[2] * out, -0.062 - 0.05 * sstep(0.1, 0.5, f) * (1 - 0.4 * u * u))];
        const w = p[1] > 1.6 ? [['head', 1]] : p[1] > 1.5 ? [['head', 0.5], ['neck', 0.5]] : [['neck', 0.4], ['chest', 0.6]];
        strip.push(B.vert(p, col(az, 0.3 + 0.5 * f), w));
      }
      cols.push(strip);
    }
    for (let k = 0; k + 1 < NB; k++) for (let r = 0; r < 4; r++) B.quad(cols[k][r], cols[k][r + 1], cols[k + 1][r + 1], cols[k + 1][r]);
    B.faceAway(firstB, [0, 1.6, 0]);
    if (style === 'bun') B.ball([0, 1.672, -0.098], [0.034, 0.03, 0.03], { m: 9, n: 6, color: (p) => col(p[0] * 30, 0.4), weights: [['head', 1]] });
  }
}

// ---------------------------------------------------------------- a beard

/**
 * A beard: a shell of hair grown off the skin of the cheeks, the lip's underside and the chin, hanging under
 * the jaw; a moustache over the lip. L.beard: 'full' the whole of it, 'short' the same cut close, 'moustache'
 * the lip alone. It goes with the jaw and the mouth's corners, as the skin under it does.
 */
function buildBeard(B, F, fld, H) {
  const { L, mul3, lin, front } = H;
  const { outer, grad } = fld;
  const C = lin(L.beardColor ?? L.hair);
  const col = (az, f, k = 1) => [...mul3(C, k * (0.5 + 0.55 * noise2(az * 26 + 3, f * 1.5, 29)) * lerp(0.62, 1, f)), KIND.hair];
  const mouthY = F.mouthY, lipW = F.lipW;
  if (L.beard === 'full' || L.beard === 'short') {
    const long = L.beard === 'full' ? 1 : 0.28;
    const first = B.idx.length;
    const NC = 21, SPAN = 1.32;
    const colsV = [];
    for (let i = 0; i < NC; i++) {
      const az = lerp(-SPAN, SPAN, i / (NC - 1)), aa = Math.abs(az);
      const d = [Math.sin(az), 0, Math.cos(az)];
      const mouthAz = Math.atan2(lipW, 0.083);
      // where it begins on this side: under the lower lip, round the mouth's corner, then up the cheek to the ear
      const yTop = aa < mouthAz * 0.8 ? mouthY - F.lipLow - 0.005
        : lerp(mouthY - F.lipLow - 0.005, 1.668, Math.pow(sstep(mouthAz * 0.8, SPAN, aa), 0.7));
      // the jaw's edge on this side
      const yJaw = lerp(fld.yM + 0.004, 1.612, Math.pow(sstep(0.15, SPAN, aa), 1.6));
      const at = (y) => { const h = hit(outer, [0, y, 0], d); const n = grad(h[0], h[1], h[2]); return [h, n]; };
      const deep = (0.004 + 0.011 * Math.pow(1 - aa / SPAN, 1.5)) * lerp(0.45, 1, long);
      const len = (0.016 + 0.062 * Math.pow(Math.cos(Math.min(aa, 1.4) * 1.05), 2)) * long;
      const strip = [];
      const [h0, n0] = at(yTop);
      strip.push(B.vert([h0[0] - n0[0] * 0.0008, h0[1] - n0[1] * 0.0008, h0[2] - n0[2] * 0.0008], col(az, 0, 0.8), H.weightsAt(h0)));
      const [h1, n1] = at(lerp(yTop, yJaw, 0.42));
      strip.push(B.vert([h1[0] + n1[0] * deep * 0.8, h1[1] + n1[1] * deep * 0.8, h1[2] + n1[2] * deep * 0.8], col(az, 0.25), H.weightsAt(h1)));
      const [h2, n2] = at(yJaw);
      const hang = [['jaw', 0.85], ['head', 0.15]];
      strip.push(B.vert([h2[0] + n2[0] * deep, h2[1] + n2[1] * deep - 0.002, h2[2] + n2[2] * deep], col(az, 0.5), H.weightsAt(h2)));
      // hanging: down from the jaw's edge, drawing in to a blunt end
      strip.push(B.vert([h2[0] * 0.9 + d[0] * deep * 0.8, h2[1] - len * 0.55, h2[2] * 0.97 + d[2] * deep * 0.8], col(az, 0.75), hang));
      strip.push(B.vert([h2[0] * 0.62, h2[1] - len, h2[2] * 0.86 + 0.002], col(az, 1), hang));
      // and back up under the chin to the throat
      strip.push(B.vert([h2[0] * 0.5, h2[1] - len * 0.45 - 0.004, Math.min(h2[2] * 0.55, 0.05)], col(az, 0.6, 0.6), hang));
      strip.push(B.vert([h2[0] * 0.55, h2[1] + 0.004, Math.min(h2[2] * 0.42, 0.04)], col(az, 0.3, 0.5), hang));
      colsV.push(strip);
    }
    for (let i = 0; i + 1 < NC; i++) for (let r = 0; r + 1 < colsV[i].length; r++) B.quad(colsV[i][r], colsV[i][r + 1], colsV[i + 1][r + 1], colsV[i + 1][r]);
    // its two ends shut
    for (const e of [colsV[0], colsV[NC - 1]]) for (let r = 1; r + 1 < e.length - 1; r++) B.tri(e[0], e[r], e[r + 1]);
    B.faceAway(first, [0, 1.585, 0.03]);
  }
  // the moustache: two wings from under the nose out past the mouth's corners
  const droop = L.beard === 'full' ? 0.016 : L.beard === 'moustache' ? 0.022 : 0.008;
  const wide = L.beard === 'short' ? 0.014 : L.beard === 'moustache' ? 0.03 : 0.022;
  for (const s of [1, -1]) {
    const r0 = front(0.0025, mouthY + F.lipUp + 0.0065), t0 = front(lipW + 0.007, mouthY - droop * 0.5);
    B.tuft([s * r0[0], r0[1], r0[2] + 0.0025], [s * (t0[0] + 0.003), t0[1] - droop * 0.5, t0[2] + 0.004], wide, [0, 1, 0.25], (t) => col(s * 2 + t * 3, 0.4 + 0.5 * t), [['head', 0.7], ['corner' + (s > 0 ? 'L' : 'R'), 0.3]], { thick: 0.55, m: 5, belly: 0.32 });
  }
}
