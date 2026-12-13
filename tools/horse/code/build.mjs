#!/usr/bin/env node
// The horse's body, built in code (order 2.7): lofted rings.
//   - the hull: one loft from the buttocks along the back, up the neck and
//     down the head to the muzzle. A station is the top of the section, its
//     bottom, its half width, where it is widest and how square it is;
//   - a loft a leg, cut level from the top of the shoulder (or the croup) to
//     the coronet. Its top spreads into the shoulder or the haunch and lies
//     on the hull, proud of it by a finger or two;
//   - hooves, ears, eyes, nostrils, mane, forelock and tail as shells of
//     their own. The mane is one soft body lying on the neck, not strips;
//   - his tack, after the body in the file so a bare horse leaves it
//     undrawn: a felt pad, a saddle with a high pommel, a girth, stirrups, a
//     bridle and a bit; and last a pair of reins laid from the bit to the
//     pommel, for a horse whose reins no hand holds.
// The same body is built three times, for near, middle and far (7.2).
// Weights are given a station and blended between stations. Vertex colour is
// the mask of tools/horse/glb.mjs: coat, points, white, kind.
//
//   node tools/horse/code/build.mjs            writes public/horse/horse.glb, horse-mid.glb, horse-far.glb
//   node tools/horse/code/build.mjs <out.glb> [near|mid|far]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BONES, BONE_INDEX, countsOf, writeHorseGlb, SKELETON } from '../glb.mjs';
import { Body, blendWeights, lerp, smoothRows, sstep, superPoint } from './loft.mjs';

const TAU = Math.PI * 2;
const head = (name) => BONES[BONE_INDEX.get(name)].head;

/** What each of the three bodies is built with. */
export const LODS = {
  near: { hullM: 34, hullPer: (st) => (st >= HEAD_FROM - 1 ? 2 : 3), hullStep: 1, legM: 19, legPer: () => 2, legStep: 1, hoofM: 14, blob: 10, earM: 8, small: 2, maneJ: 6, maneStep: 1, tailM: 10, tailN: 14, tack: 2 },
  mid: { hullM: 20, hullPer: () => 1, hullStep: 1, legM: 10, legPer: () => 1, legStep: 1, hoofM: 8, blob: 6, earM: 6, small: 1, maneJ: 3, maneStep: 2, tailM: 6, tailN: 7, tack: 1 },
  far: { hullM: 10, hullPer: () => 1, hullStep: 2, legM: 5, legPer: () => 1, legStep: 3, hoofM: 0, blob: 0, earM: 3, small: 0, maneJ: 2, maneStep: 4, tailM: 4, tailN: 4, tack: 0 },
};

// ---------------------------------------------------------------- colour masks (tools/horse/glb.mjs)
const COAT = [1, 0, 0, 1];
const POINTS = [0, 1, 0, 1];
const HORN = [0.075, 0.062, 0.055, 0.6];
const HORN_PALE = [0.16, 0.135, 0.11, 0.6];
const EYE = [0.012, 0.008, 0.006, 0.4];
const IRON = [0.07, 0.068, 0.066, 0.3];
const LEATHER = [0.085, 0.045, 0.026, 0.2];
const LEATHER_DARK = [0.035, 0.022, 0.016, 0.2];
const REIN = [0.06, 0.034, 0.02, 0.1];
const FELT = [0.36, 0.035, 0.03, 0];
const FELT_TRIM = [0.5, 0.33, 0.06, 0];
/** coat to points by t, and a white marking's order w (0 none; the higher, the sooner a horse with little white shows it) */
const coatMask = (t, w = 0) => [1 - t, t, w, 1];
/** long hair: how free it is to move (0 at its root, 1 at its tip) rides in red */
const hair = (free) => [free, 1, 0, 0.8];

// ---------------------------------------------------------------- the hull
// top [y, z], bottom [y, z], half width, widest at (share of the way up), squareness above and below, weights
const HULL = [
  // the trunk closes to a point under the dock, between the buttocks, where the tail covers it (an end cut off flat
  // shows there as a disc with a rim)
  [1.156, -0.846, 1.144, -0.846, 0.006, 0.5, 2.0, 2.0, [['spine1', 1]]],
  [1.335, -0.795, 0.935, -0.805, 0.165, 0.52, 2.1, 2.1, [['spine1', 1]]],
  [1.39, -0.69, 0.88, -0.72, 0.222, 0.55, 2.2, 2.2, [['spine1', 1]]],
  [1.428, -0.565, 0.862, -0.6, 0.248, 0.58, 2.3, 2.2, [['spine1', 1]]],
  [1.444, -0.44, 0.875, -0.46, 0.258, 0.6, 2.3, 2.2, [['spine1', 0.6], ['spine2', 0.4]]],
  [1.43, -0.32, 0.9, -0.32, 0.253, 0.6, 2.2, 2.2, [['spine2', 0.9], ['spine1', 0.1]]],
  [1.405, -0.2, 0.85, -0.2, 0.268, 0.55, 2.2, 2.3, [['spine2', 0.5], ['spine3', 0.5]]],
  [1.385, -0.08, 0.802, -0.08, 0.29, 0.5, 2.2, 2.4, [['spine3', 1]]],
  [1.372, 0.05, 0.786, 0.05, 0.298, 0.5, 2.2, 2.4, [['spine3', 1]]],
  [1.368, 0.18, 0.786, 0.18, 0.295, 0.5, 2.1, 2.4, [['spine3', 0.5], ['spine4', 0.5]]],
  [1.384, 0.3, 0.796, 0.3, 0.28, 0.5, 1.9, 2.3, [['spine4', 1]]],
  [1.428, 0.4, 0.812, 0.42, 0.26, 0.5, 1.7, 2.2, [['spine4', 0.5], ['spine5', 0.5]]],
  [1.447, 0.49, 0.846, 0.56, 0.236, 0.5, 1.7, 2.2, [['spine5', 1]]],
  [1.476, 0.57, 0.912, 0.7, 0.206, 0.47, 1.7, 2.2, [['spine5', 0.75], ['neck1', 0.25]]],
  [1.535, 0.65, 1.02, 0.79, 0.17, 0.42, 1.75, 2.1, [['neck1', 0.7], ['spine5', 0.3]]],
  [1.61, 0.74, 1.17, 0.855, 0.132, 0.4, 1.8, 2.0, [['neck1', 0.5], ['neck2', 0.5]]],
  [1.69, 0.83, 1.31, 0.92, 0.106, 0.4, 1.8, 2.0, [['neck2', 0.5], ['neck3', 0.5]]],
  [1.77, 0.91, 1.44, 0.985, 0.093, 0.4, 1.85, 2.0, [['neck3', 0.5], ['neck4', 0.5]]],
  [1.84, 0.975, 1.55, 1.04, 0.088, 0.42, 1.9, 2.0, [['neck4', 0.6], ['head', 0.4]]],
  [1.886, 1.03, 1.566, 1.07, 0.09, 0.5, 2.2, 2.0, [['head', 1]]],
  [1.862, 1.09, 1.54, 1.105, 0.104, 0.55, 2.6, 2.0, [['head', 1]]],
  [1.786, 1.165, 1.52, 1.165, 0.1, 0.6, 2.8, 2.1, [['head', 1]]],
  [1.695, 1.235, 1.495, 1.22, 0.083, 0.55, 2.6, 2.2, [['head', 1]]],
  [1.605, 1.295, 1.455, 1.27, 0.067, 0.5, 2.4, 2.2, [['head', 1]]],
  [1.525, 1.345, 1.41, 1.31, 0.064, 0.5, 2.4, 2.3, [['head', 1]]],
  [1.465, 1.378, 1.385, 1.34, 0.06, 0.5, 2.4, 2.3, [['head', 1]]],
  [1.432, 1.392, 1.392, 1.366, 0.038, 0.5, 2.2, 2.2, [['head', 1]]],
];
/** a leg's skin wears the trunk's light where it crosses the trunk's, and its own JOIN m from there; below JOIN_FROM m no leg touches the trunk */
const JOIN = 0.06;
const JOIN_FROM = 0.8;
const HEAD_FROM = 19; // the first station that is head
const TRUNK_TO = 13; // the last station that is trunk

// the face is shorter than it was first drawn: the head's stations are drawn in toward the poll, and a little wider
const POLL = [HULL[HEAD_FROM][0], HULL[HEAD_FROM][1]];
const FACE = 0.86;
const faceYZ = (y, z) => [POLL[0] + (y - POLL[0]) * FACE, POLL[1] + (z - POLL[1]) * FACE];
for (let i = HEAD_FROM + 1; i < HULL.length; i++) {
  const s = HULL[i];
  [s[0], s[1]] = faceYZ(s[0], s[1]);
  [s[2], s[3]] = faceYZ(s[2], s[3]);
  if (i < HULL.length - 1) s[4] *= 1.07;
}
// a deeper jaw and a blunter muzzle
HULL[HEAD_FROM + 1][2] -= 0.012;
HULL[HEAD_FROM + 2][2] -= 0.02;
HULL[HULL.length - 2][2] -= 0.012;
HULL[HULL.length - 1][4] = 0.046;

/** the point of a station's ring at angle t (0 the top, growing toward his left), pushed out of the skin by off */
function hullPoint(s, t, off = 0) {
  const [ty, tz, by, bz, w, q, et, eb] = s;
  const len = Math.hypot(ty - by, tz - bz);
  const uy = (ty - by) / len, uz = (tz - bz) / len;
  const cy = by + (ty - by) * q, cz = bz + (tz - bz) * q;
  const ht = len * (1 - q), hb = len * q;
  const at = (a) => {
    const up = Math.cos(a) >= 0;
    return superPoint(Math.PI / 2 - a, w, up ? ht : hb, up ? et : eb);
  };
  let [side, along] = at(t);
  if (off) {
    const a = at(t - 1e-3), b = at(t + 1e-3);
    const ds = b[0] - a[0], da = b[1] - a[1], l = Math.hypot(ds, da) || 1;
    // the way out of the skin: the tangent turned a quarter round
    side += (-da / l) * off;
    along += (ds / l) * off;
  }
  return [side, cy + uy * along, cz + uz * along];
}

/** The hull's rings for a body, and a way to ask for the skin anywhere on it. */
function makeHull(cfg) {
  const keep = new Set([0, HULL.length - 1, HEAD_FROM, TRUNK_TO]);
  const picked = HULL.map((s, i) => ({ s, i })).filter(({ i }) => i % cfg.hullStep === 0 || keep.has(i));
  const per = (k) => Math.max(1, cfg.hullPer(picked[k].i));
  const rows = smoothRows(picked.map((p) => p.s.slice(0, 8)), per);
  const wts = blendWeights(picked.map((p) => p.s[8]), per);
  const at = [];
  for (let k = 0; k + 1 < picked.length; k++) for (let j = 0; j < per(k); j++) at.push(lerp(picked[k].i, picked[k + 1].i, j / per(k)));
  at.push(picked[picked.length - 1].i);
  /** the station's numbers and weights at a station index (between rows: a straight blend) */
  const rowAt = (st) => {
    let i = 0;
    while (i + 2 < at.length && at[i + 1] <= st) i++;
    const t = Math.min(1, Math.max(0, (st - at[i]) / (at[i + 1] - at[i])));
    const m = new Map();
    for (const [b, w] of wts[i]) m.set(b, (m.get(b) ?? 0) + w * (1 - t));
    for (const [b, w] of wts[i + 1]) m.set(b, (m.get(b) ?? 0) + w * t);
    return { s: rows[i].map((v, k) => lerp(v, rows[i + 1][k], t)), w: [...m.entries()] };
  };
  /** the station index whose section's middle stands at z (the trunk only) */
  const stationAtZ = (z) => {
    const mid = (i) => (rows[i][1] + rows[i][3]) / 2;
    for (let i = 0; i + 1 < rows.length && at[i] < TRUNK_TO; i++) {
      if (mid(i) <= z && z <= mid(i + 1)) return lerp(at[i], at[i + 1], (z - mid(i)) / (mid(i + 1) - mid(i)));
    }
    return z < mid(0) ? 0 : TRUNK_TO;
  };
  return { rows, at, wts, m: cfg.hullM, rowAt, stationAtZ, skin: (st, t, off = 0) => hullPoint(rowAt(st).s, t, off) };
}

function buildHull(B, hull) {
  const { rows, at, wts, m } = hull;
  const rings = rows.map((s, i) => {
    const st = at[i];
    const pts = [];
    for (let k = 0; k < m; k++) pts.push(hullPoint(s, (k / m) * TAU));
    return {
      pts,
      color: (k) => {
        const t = (k / m) * TAU, c = Math.cos(t);
        const side = Math.abs(t > Math.PI ? t - TAU : t);
        // the muzzle darkens to the points; a star, a blaze and a snip down the face for a horse with white
        const muzzle = sstep(HULL.length - 5.5, HULL.length - 2.5, st) * (0.75 + 0.25 * (c < -0.2 ? 1 : 0));
        const narrow = Math.max(0, 1 - Math.max(0, side - 0.2) / 0.3);
        const star = Math.max(0, 1 - Math.abs(st - (HEAD_FROM + 1.4)) / 1.1) * Math.max(0, 1 - Math.max(0, side - 0.3) / 0.4);
        const blaze = st > HEAD_FROM + 1.4 && st < HULL.length - 2.2 ? 0.7 * narrow : 0;
        const snip = st >= HULL.length - 2.2 && st < HULL.length - 0.5 ? 0.5 * narrow : 0;
        return coatMask(Math.min(1, muzzle), Math.max(star, blaze, snip));
      },
      weights: (k) => {
        const c = Math.cos((k / m) * TAU);
        const w = wts[i].slice();
        // the lower jaw: the underside of the head from the cheek forward
        if (st > HEAD_FROM + 2.2) return [['head', 1 - sstep(-0.1, -0.7, c) * 0.85], ['jaw', sstep(-0.1, -0.7, c) * 0.85]];
        // the ribs take a share of the barrel's sides and belly, for his breath
        if (st > 5.5 && st < TRUNK_TO - 2.2) w.push(['ribs', 0.3 * sstep(0.35, -0.35, c) * sstep(5.5, 7.5, st) * sstep(TRUNK_TO - 2.2, TRUNK_TO - 4, st)]);
        return w;
      },
    };
  });
  B.loft(rings, { capStart: true, capEnd: true });
}

// ---------------------------------------------------------------- the legs
// y, front z, back z, middle x, half width, squareness, weights. The left leg; the right is its mirror.
const FORE = [
  [1.33, 0.5, 0.37, 0.07, 0.04, 2.0, [['spine5', 0.7], ['scapula', 0.3]]],
  [1.25, 0.585, 0.345, 0.14, 0.075, 2.0, [['spine5', 0.4], ['scapula', 0.6]]],
  [1.14, 0.675, 0.355, 0.178, 0.094, 2.1, [['scapula', 1]]],
  [1.02, 0.745, 0.385, 0.182, 0.097, 2.1, [['scapula', 0.55], ['humerus', 0.45]]],
  [0.93, 0.725, 0.4, 0.18, 0.093, 2.1, [['humerus', 1]]],
  [0.85, 0.65, 0.425, 0.176, 0.08, 2.1, [['humerus', 0.55], ['radius', 0.45]]],
  [0.77, 0.615, 0.445, 0.173, 0.066, 2.0, [['radius', 1]]],
  [0.67, 0.6, 0.462, 0.17, 0.056, 2.0, [['radius', 1]]],
  [0.57, 0.588, 0.478, 0.167, 0.047, 2.1, [['radius', 1]]],
  [0.51, 0.586, 0.48, 0.165, 0.045, 2.3, [['radius', 0.8], ['cannon_f', 0.2]]],
  [0.47, 0.594, 0.474, 0.165, 0.05, 2.6, [['radius', 0.5], ['cannon_f', 0.5]]],
  [0.43, 0.584, 0.482, 0.165, 0.045, 2.5, [['cannon_f', 0.85], ['radius', 0.15]]],
  [0.38, 0.568, 0.49, 0.165, 0.035, 2.3, [['cannon_f', 1]]],
  [0.28, 0.565, 0.492, 0.165, 0.033, 2.3, [['cannon_f', 1]]],
  [0.24, 0.57, 0.486, 0.165, 0.038, 2.2, [['cannon_f', 0.8], ['pastern_f', 0.2]]],
  [0.205, 0.578, 0.474, 0.165, 0.043, 2.1, [['cannon_f', 0.5], ['pastern_f', 0.5]]],
  [0.17, 0.59, 0.498, 0.165, 0.036, 2.1, [['pastern_f', 0.9], ['cannon_f', 0.1]]],
  [0.125, 0.622, 0.535, 0.165, 0.036, 2.1, [['pastern_f', 1]]],
  [0.085, 0.657, 0.568, 0.165, 0.041, 2.1, [['pastern_f', 0.6], ['hoof_f', 0.4]]],
  [0.06, 0.668, 0.58, 0.165, 0.04, 2.1, [['hoof_f', 1]]],
];
const HIND = [
  [1.36, -0.33, -0.6, 0.075, 0.05, 2.0, [['spine1', 0.75], ['hip', 0.25]]],
  [1.3, -0.275, -0.74, 0.145, 0.09, 2.1, [['spine1', 0.45], ['hip', 0.55]]],
  [1.19, -0.25, -0.825, 0.185, 0.1, 2.2, [['hip', 0.5], ['femur', 0.5]]],
  [1.08, -0.258, -0.85, 0.19, 0.098, 2.2, [['femur', 1]]],
  [0.98, -0.275, -0.835, 0.19, 0.094, 2.2, [['femur', 1]]],
  [0.9, -0.305, -0.8, 0.19, 0.086, 2.1, [['femur', 0.7], ['tibia', 0.3]]],
  [0.83, -0.36, -0.775, 0.188, 0.074, 2.1, [['femur', 0.35], ['tibia', 0.65]]],
  [0.75, -0.465, -0.765, 0.185, 0.06, 2.0, [['tibia', 1]]],
  [0.67, -0.57, -0.775, 0.181, 0.05, 2.0, [['tibia', 1]]],
  [0.61, -0.635, -0.805, 0.178, 0.044, 2.1, [['tibia', 0.85], ['cannon_h', 0.15]]],
  [0.575, -0.66, -0.828, 0.176, 0.047, 2.3, [['tibia', 0.6], ['cannon_h', 0.4]]],
  [0.535, -0.686, -0.812, 0.175, 0.048, 2.4, [['tibia', 0.3], ['cannon_h', 0.7]]],
  [0.485, -0.704, -0.796, 0.175, 0.041, 2.3, [['cannon_h', 1]]],
  [0.42, -0.71, -0.788, 0.175, 0.035, 2.3, [['cannon_h', 1]]],
  [0.3, -0.71, -0.788, 0.175, 0.034, 2.3, [['cannon_h', 1]]],
  [0.25, -0.704, -0.796, 0.175, 0.039, 2.2, [['cannon_h', 0.8], ['pastern_h', 0.2]]],
  [0.215, -0.698, -0.806, 0.175, 0.043, 2.1, [['cannon_h', 0.5], ['pastern_h', 0.5]]],
  [0.18, -0.688, -0.782, 0.175, 0.036, 2.1, [['pastern_h', 0.9], ['cannon_h', 0.1]]],
  [0.13, -0.655, -0.742, 0.175, 0.036, 2.1, [['pastern_h', 1]]],
  [0.085, -0.622, -0.708, 0.175, 0.041, 2.1, [['pastern_h', 0.6], ['hoof_h', 0.4]]],
  [0.06, -0.61, -0.697, 0.175, 0.04, 2.1, [['hoof_h', 1]]],
];

function buildLeg(B, table, side, cfg, hind) {
  const sfx = side > 0 ? '_L' : '_R';
  const named = (set) => set.map(([b, w]) => [b.startsWith('spine') ? b : b + sfx, w]);
  const m = cfg.legM;
  const picked = table.filter((_, i) => i % cfg.legStep === 0 || i === table.length - 1);
  const per = () => cfg.legPer();
  const rows = smoothRows(picked.map((s) => s.slice(0, 6)), per);
  const wts = blendWeights(picked.map((s) => named(s[6])), per);
  // a bay's legs are black from above the knee and the hock down; a sock is white from the fetlock down, a hind one higher
  const black = hind ? [0.72, 0.5] : [0.62, 0.42];
  const rings = rows.map(([y, zf, zb, xc, wx, e], i) => {
    const zc = (zf + zb) / 2, rz = (zf - zb) / 2;
    const pts = [];
    for (let k = 0; k < m; k++) {
      const t = (k / m) * TAU; // 0 the front, round by his left
      const [dz, dx] = superPoint(t, rz, wx, e);
      pts.push([side * (xc + dx), y, zc + dz]);
    }
    const white = hind ? sstep(0.36, 0.22, y) * 0.55 : sstep(0.27, 0.17, y) * 0.38;
    return {
      pts, color: coatMask(sstep(black[0], black[1], y), white),
      weights: (k) => {
        if (!hind || y < 0.86) return wts[i];
        // the buttock and the back of the thigh belong to the hip, not to the thigh bone: when the leg swings
        // forward they stay, and the thigh's mass does not come down over the hock
        const front = (Math.cos((k / m) * TAU) + 1) / 2;
        const give = (1 - lerp(0.25, 1, front)) * sstep(0.86, 1.02, y);
        let moved = 0;
        const out = wts[i].map(([b, w]) => {
          if (!b.startsWith('femur') && !b.startsWith('tibia')) return [b, w];
          moved += w * give;
          return [b, w * (1 - give)];
        });
        out.push(['hip' + sfx, moved]);
        return out;
      },
    };
  });
  const sole = hind ? SKELETON.marks.soleHind : SKELETON.marks.soleFore;
  const x = table[table.length - 1][3];
  const hoofBone = [[(hind ? 'hoof_h' : 'hoof_f') + sfx, 1]];
  if (!cfg.hoofM) {
    // far off the hoof is the leg's own last ring, set down on the ground
    const pts = [];
    for (let k = 0; k < m; k++) {
      const t = (k / m) * TAU, c = Math.cos(t);
      pts.push([side * (x + Math.sin(t) * 0.055), 0, sole.z + (c >= 0 ? c * (sole.toe - sole.z) : c * (sole.z - sole.heel))]);
    }
    rings.push({ pts, color: HORN, weights: hoofBone });
    B.loft(rings, { flip: side < 0, capStart: true, capEnd: true });
    return;
  }
  B.loft(rings, { flip: side < 0, capStart: true });

  // the hoof: a horn wall from the coronet to the ground, longer at the toe, and a sole
  const hm = cfg.hoofM;
  const wall = [
    // y front, y back, toe z, heel z, half width
    [0.094, 0.058, sole.z + 0.008, sole.z - 0.074, 0.046],
    [0.05, 0.03, sole.z + 0.04, sole.z - 0.068, 0.054],
    [0.0, 0.0, sole.toe, sole.heel, 0.06],
  ];
  const hoof = wall.map(([yf, yb, zt, zh, w], i) => {
    const zc = (zt + zh) / 2 - 0.006, pts = [];
    for (let k = 0; k < hm; k++) {
      const t = (k / hm) * TAU;
      const c = Math.cos(t);
      // rounder at the toe than at the heels
      const [dz, dx] = superPoint(t, c >= 0 ? zt - zc : zc - zh, w, c >= 0 ? 2.0 : 2.6);
      pts.push([side * (x + dx), lerp(yb, yf, (c + 1) / 2), zc + dz]);
    }
    return { pts, color: i === 0 ? HORN_PALE : HORN, weights: hoofBone };
  });
  B.loft(hoof, { flip: side < 0, capEnd: true });
}

// ---------------------------------------------------------------- small shells
/** a blob: an ellipsoid of half-sizes r at c, turned by `tilt` about x (rad) */
function blob(B, c, r, color, weights, { seg = 8, rings = 5, tilt = 0 } = {}) {
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  const rs = [];
  for (let i = 1; i < rings; i++) {
    const v = (i / rings) * Math.PI;
    const pts = [];
    for (let k = 0; k < seg; k++) {
      const u = (k / seg) * TAU;
      const x = Math.sin(v) * Math.sin(u) * r[0], y = Math.cos(v) * r[1], z = Math.sin(v) * Math.cos(u) * r[2];
      pts.push([c[0] + x, c[1] + y * ct - z * st, c[2] + y * st + z * ct]);
    }
    rs.push({ pts, color, weights });
  }
  B.loft(rs, { capStart: true, capEnd: true });
}

/** a point of the head as it was first drawn, moved to where the shorter face has it */
const onFace = ([x, y, z]) => [x * 1.05, ...faceYZ(y, z)];

function buildHeadParts(B, cfg) {
  for (const s of [1, -1]) {
    const hw = [['head', 1]];
    if (cfg.small >= 1) blob(B, onFace([s * 0.086, 1.724, 1.14]), [0.02, 0.024, 0.03], EYE, hw, { seg: cfg.blob, rings: cfg.small > 1 ? 5 : 3, tilt: -0.6 });
    if (cfg.small >= 2) blob(B, onFace([s * 0.043, 1.468, 1.372]), [0.017, 0.024, 0.013], [0, 1, 0, 1], hw, { seg: 6, rings: 4, tilt: -0.9 });
    // the ear: a leaf, dark inside
    const e = head('ear_' + (s > 0 ? 'L' : 'R'));
    const ew = [['ear_' + (s > 0 ? 'L' : 'R'), 1]];
    const n = cfg.earM;
    const ear = [];
    const prof = n > 3 ? [[0.0, 0.03, 0.03], [0.05, 0.036, 0.026], [0.1, 0.027, 0.018], [0.14, 0.012, 0.009], [0.158, 0.002, 0.002]] : [[0.0, 0.032, 0.03], [0.07, 0.03, 0.022], [0.158, 0.003, 0.003]];
    for (const [h, rx, rz] of prof) {
      const pts = [];
      for (let k = 0; k < n; k++) {
        const t = (k / n) * TAU;
        // the leaf leans out and back a little as it rises
        pts.push([e[0] + s * (h * 0.16 + Math.sin(t) * rx), e[1] - 0.012 + h, e[2] - h * 0.1 + Math.cos(t) * rz]);
      }
      ear.push({ pts, color: (k) => (Math.cos((k / n) * TAU) > 0.3 ? coatMask(0.7) : COAT), weights: ew });
    }
    B.loft(ear, { flip: s > 0, capEnd: true });
  }
}

// ---------------------------------------------------------------- mane, forelock and tail
/**
 * The mane: one soft body lying over the crest and down his right side, thick at the crest and thin at its hem,
 * the hem a slow wave of a few heavy locks. No strip stands off the neck.
 */
function buildMane(B, hull, cfg) {
  const from = 12.5, to = HEAD_FROM + 0.25;
  const n = Math.max(4, Math.round(((to - from) * 6) / cfg.maneStep));
  const J = cfg.maneJ;
  const rings = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, st = lerp(from, to, u);
    const { s } = hull.rowAt(st);
    const [ty, tz, by, bz, w, q, et] = s;
    const len = Math.hypot(ty - by, tz - bz), uy = (ty - by) / len, uz = (tz - bz) / len, ht = len * (1 - q);
    // it tapers to nothing at the withers and behind the ears, and hangs longest at the middle of the neck
    const end = Math.sin(Math.min(1, u * 5) * Math.PI / 2) * Math.sin(Math.min(1, (1 - u) * 6) * Math.PI / 2);
    const lock = Math.sin(u * 23 + 0.6);
    const fall = Math.min(ht * 0.95, lerp(0.15, 0.25, Math.sin(u * Math.PI) ** 0.8) * (1 + 0.13 * lock)) * end + 0.012;
    const thick = (0.02 + 0.006 * lock) * end + 0.003;
    const pts = [[0.024, ty - uy * 0.012 - 0.002, tz - uz * 0.012]];
    const frees = [0];
    for (let j = 0; j <= J; j++) {
      const v = j / J, d = fall * v;
      // the skin's half width that far below the crest, and the way out of the skin there
      const k = Math.min(0.999, d / ht);
      const half = w * (1 - (1 - k) ** et) ** (1 / et);
      const gx = (half / w) ** (et - 1) / w, gu = (1 - k) ** (et - 1) / ht, gl = Math.hypot(gx, gu) || 1;
      const off = j === 0 ? thick * 1.1 : thick * (1 - v) ** 0.7 + 0.004;
      const sweep = -0.035 * v * v * end;
      pts.push([-(half + (gx / gl) * off) + (j === 0 ? 0.004 : 0), ty - uy * d + uy * (gu / gl) * off, tz - uz * d + uz * (gu / gl) * off + sweep]);
      frees.push(v);
    }
    const bones = st >= HEAD_FROM - 0.5 ? [['head', 0.5], ['neck4', 0.5]] : st >= 17.5 ? [['neck4', 1]] : st >= 16.5 ? [['neck3', 1]] : st >= 15.5 ? [['neck2', 1]] : st >= 14.3 ? [['neck1', 1]] : [['spine5', 0.6], ['neck1', 0.4]];
    rings.push({ pts, color: (k) => hair(frees[k]), weights: bones });
  }
  B.loft(rings, { open: true, away: [0, 1.35, 0.72] });
}

function buildForelock(B, cfg) {
  if (cfg.small < 1) return;
  // a tuft between the ears, lying down the forehead
  const rs = [];
  const m = cfg.small > 1 ? 8 : 5;
  for (const [t, r] of [[0, 0.012], [0.25, 0.034], [0.6, 0.03], [0.9, 0.014], [1, 0.003]]) {
    const c = onFace([0, 1.895 - t * 0.2 - t * t * 0.02, 1.02 + t * 0.105]);
    const pts = [];
    for (let k = 0; k < m; k++) {
      const a = (k / m) * TAU;
      pts.push([c[0] + Math.sin(a) * r * 1.5, c[1] + Math.cos(a) * r * 0.25 + 0.006, c[2] + Math.cos(a) * r * 0.45 + 0.016]);
    }
    rs.push({ pts, color: hair(t), weights: [['head', 1]] });
  }
  B.loft(rs, { capStart: true, capEnd: true });
}

function buildTail(B, cfg) {
  const joints = ['tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6'].map(head);
  const end = BONES[BONE_INDEX.get('tail6')].tail;
  const line = [...joints, end, [0, 0.3, -0.97]];
  // the place and the bones at a share t of the way down the tail
  const along = (t) => {
    const f = t * (line.length - 1);
    const i = Math.min(line.length - 2, Math.floor(f)), k = f - i;
    const p = [0, 1, 2].map((a) => lerp(line[i][a], line[i + 1][a], k));
    const b0 = Math.min(5, i), b1 = Math.min(5, i + 1);
    return { p, w: b0 === b1 ? [['tail' + (b0 + 1), 1]] : [['tail' + (b0 + 1), 1 - k], ['tail' + (b1 + 1), k]] };
  };
  // one full tapered body of hair, fullest a third of the way down
  const m = cfg.tailM, n = cfg.tailN;
  const rs = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const { p, w } = along(t * 0.98);
    const r = t < 0.3 ? lerp(0.05, 0.09, t / 0.3) : lerp(0.09, 0.012, ((t - 0.3) / 0.7) ** 1.5);
    const pts = [];
    for (let k = 0; k < m; k++) {
      const a = (k / m) * TAU;
      pts.push([p[0] + Math.sin(a) * r * 1.05, p[1] + Math.cos(a) * r * 0.45 * (1 - t), p[2] - 0.02 * (1 - t) + Math.cos(a) * r * 0.8]);
    }
    rs.push({ pts, color: hair(sstep(0.05, 0.9, t)), weights: w });
  }
  B.loft(rs, { capStart: true, capEnd: true });
}

// ---------------------------------------------------------------- tack
/** a sheet lying on something: pt(u, v) for u, v in 0..1, nu by nv cells; and a hem turned in to rim(u, v) all round */
function sheet(B, pt, nu, nv, color, weights, rim = null, rimColor = null, away = [0, 1.1, 0.03]) {
  const from = B.count;
  const first = B.idx.length;
  const grid = [];
  for (let i = 0; i <= nu; i++) {
    const row = [];
    for (let j = 0; j <= nv; j++) row.push(B.vert(pt(i / nu, j / nv), typeof color === 'function' ? color(i / nu, j / nv) : color, weights(i / nu, j / nv)));
    grid.push(row);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) B.quad(grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]);
  B.shell(from);
  B.faceAway(first, away);
  if (!rim) return;
  const firstRim = B.idx.length;
  // the hem: its own vertices, so the edge is an edge
  const edge = [];
  for (let i = 0; i < nu; i++) edge.push([i / nu, 0]);
  for (let j = 0; j < nv; j++) edge.push([1, j / nv]);
  for (let i = nu; i > 0; i--) edge.push([i / nu, 1]);
  for (let j = nv; j > 0; j--) edge.push([0, j / nv]);
  const h0 = B.count;
  const outer = edge.map(([u, v]) => B.vert(pt(u, v), rimColor ?? (typeof color === 'function' ? color(u, v) : color), weights(u, v)));
  const inner = edge.map(([u, v]) => B.vert(rim(u, v), rimColor ?? (typeof color === 'function' ? color(u, v) : color), weights(u, v)));
  for (let k = 0; k < edge.length; k++) {
    const k2 = (k + 1) % edge.length;
    B.quad(outer[k], inner[k], inner[k2], outer[k2]);
  }
  B.shell(h0);
  // the hem faces the same way round its sheet as the sheet faces off the skin
  const mid = pt(0.5, 0.5), under = rim(0.5, 0.5);
  B.faceAway(firstRim, [lerp(mid[0], under[0], 0.5), lerp(mid[1], under[1], 0.5), lerp(mid[2], under[2], 0.5)]);
}

/** a strap: a square-sectioned run through the points, `wide` across and `thick` off the skin; `out(i)` is the way off the skin at a point */
function strap(B, pts, out, wide, thick, color, weights, closed = false) {
  const n = pts.length;
  const rings = [];
  for (let i = 0; i < n; i++) {
    const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const dir = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const o = out(i);
    let ax = [dir[1] * o[2] - dir[2] * o[1], dir[2] * o[0] - dir[0] * o[2], dir[0] * o[1] - dir[1] * o[0]];
    const l = Math.hypot(...ax) || 1;
    ax = ax.map((v) => (v / l) * wide * 0.5);
    const p = pts[i], t = thick;
    rings.push({
      pts: [
        [p[0] - ax[0], p[1] - ax[1], p[2] - ax[2]],
        [p[0] - ax[0] + o[0] * t, p[1] - ax[1] + o[1] * t, p[2] - ax[2] + o[2] * t],
        [p[0] + ax[0] + o[0] * t, p[1] + ax[1] + o[1] * t, p[2] + ax[2] + o[2] * t],
        [p[0] + ax[0], p[1] + ax[1], p[2] + ax[2]],
      ],
      color, weights: typeof weights === 'function' ? weights(i) : weights,
    });
  }
  if (closed) rings.push(rings[0]);
  B.loft(rings, { capStart: !closed, capEnd: !closed });
}

/** a ring of round bar: a stirrup, a bit ring */
function hoop(B, c, r, bar, axis, color, weights, segs = 8, sides = 3) {
  // two directions across the axis
  const a = Math.abs(axis[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0];
  let u = [axis[1] * a[2] - axis[2] * a[1], axis[2] * a[0] - axis[0] * a[2], axis[0] * a[1] - axis[1] * a[0]];
  const ul = Math.hypot(...u);
  u = u.map((v) => v / ul);
  const v = [axis[1] * u[2] - axis[2] * u[1], axis[2] * u[0] - axis[0] * u[2], axis[0] * u[1] - axis[1] * u[0]];
  const rings = [];
  for (let i = 0; i <= segs; i++) {
    const t = ((i % segs) / segs) * TAU, ct = Math.cos(t), st = Math.sin(t);
    const rad = [u[0] * ct + v[0] * st, u[1] * ct + v[1] * st, u[2] * ct + v[2] * st];
    const pts = [];
    for (let k = 0; k < sides; k++) {
      const s = (k / sides) * TAU, cs = Math.cos(s) * bar, ss = Math.sin(s) * bar;
      pts.push([c[0] + rad[0] * (r + cs) + axis[0] * ss, c[1] + rad[1] * (r + cs) + axis[1] * ss, c[2] + rad[2] * (r + cs) + axis[2] * ss]);
    }
    rings.push({ pts, color, weights });
  }
  B.loft(rings, {});
}

const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

/** His tack: the pad, the saddle, the girth, the stirrups, the bridle and the bit. Returns the marks the game needs. */
function buildTack(B, hull, cfg) {
  const full = cfg.tack === 2, some = cfg.tack >= 1;
  const stz = (z) => hull.stationAtZ(z);
  const skin = (z, t, off) => hull.skin(stz(z), t, off);
  const skinW = (z) => () => hull.rowAt(stz(z)).w.filter(([b]) => b !== 'ribs');
  // the felt pad under the saddle, with a border of another colour
  const padZ = [-0.25, 0.3], padT = 1.12;
  const padPt = (off) => (u, v) => skin(lerp(padZ[0], padZ[1], u), lerp(-padT, padT, v), off);
  const padW = (u) => skinW(lerp(padZ[0], padZ[1], u))();
  const [pu, pv] = full ? [10, 12] : some ? [5, 6] : [3, 4];
  const border = (u, v) => (some && (u < 0.06 || u > 0.94 || v < 0.045 || v > 0.955) ? FELT_TRIM : FELT);
  sheet(B, padPt(0.014), pu, pv, border, padW, padPt(0.001), some ? FELT_TRIM : FELT);
  // the saddle: a seat between a high pommel and a cantle
  const sadZ = [-0.17, 0.27], sadT = 0.6;
  const rise = (z, t) => 0.03 + (0.1 * Math.exp(-(((z - 0.24) / 0.04) ** 2)) + 0.06 * Math.exp(-(((z + 0.145) / 0.045) ** 2))) * Math.cos((t / sadT) * 1.25) ** 2;
  const sadPt = (u, v) => { const z = lerp(sadZ[0], sadZ[1], u), t = lerp(-sadT, sadT, v); return skin(z, t, rise(z, t)); };
  const sadRim = (u, v) => skin(lerp(sadZ[0], sadZ[1], u), lerp(-sadT, sadT, v), 0.013);
  const sadW = (u) => skinW(lerp(sadZ[0], sadZ[1], u))();
  const [su, sv] = full ? [10, 8] : some ? [5, 4] : [2, 2];
  sheet(B, sadPt, su, sv, LEATHER, sadW, sadRim);
  const marks = { pommel: skin(0.24, 0, 0.14), bit: null, stirrup: [0.335, 0.8, 0.17] };
  if (!some) return marks;
  for (const side of [1, -1]) {
    // a flap down each side, and the stirrup leather over it to the stirrup
    const flapPt = (off) => (u, v) => skin(lerp(-0.03, 0.21, u), side * lerp(sadT - 0.04, 1.18, v), off);
    sheet(B, flapPt(0.024), full ? 4 : 2, full ? 3 : 2, LEATHER, (u) => skinW(lerp(-0.03, 0.21, u))(), flapPt(0.013));
    const top = skin(0.11, side * 0.85, 0.03), st = [side * marks.stirrup[0], marks.stirrup[1], marks.stirrup[2]];
    const run = full ? [top, skin(0.115, side * 1.15, 0.032), [side * 0.325, 1.02, 0.15], [st[0], st[1] + 0.075, st[2]]] : [top, [st[0], st[1] + 0.075, st[2]]];
    const w3 = [['spine3', 1]];
    strap(B, run, () => [side, 0, 0], 0.028, 0.006, LEATHER_DARK, w3);
    hoop(B, st, 0.062, 0.008, [0, 0, 1], IRON, w3, full ? 8 : 4, 3);
  }
  // the girth, round under the barrel
  const gn = full ? 14 : 8;
  const girth = [];
  for (let i = 0; i <= gn; i++) girth.push(lerp(1.1, TAU - 1.1, i / gn));
  strap(B, girth.map((t) => skin(0.1, t, 0.004)), (i) => { const a = skin(0.1, girth[i], 0), b = skin(0.1, girth[i], 0.05); return unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); }, 0.055, 0.006, LEATHER_DARK, () => hull.rowAt(stz(0.1)).w);

  // the bridle: a crown piece over the poll and down each cheek to the bit, a noseband, a browband and a throat latch
  const hw = [['head', 1]];
  const headOut = (st, t) => { const a = hull.skin(st, t, 0), b = hull.skin(st, t, 0.05); return unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); };
  const run = (stA, tA, stB, tB, n, bend = 0) => {
    const pts = [], outs = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n, st = lerp(stA, stB, k) + bend * Math.sin(k * Math.PI), t = lerp(tA, tB, k);
      pts.push(hull.skin(st, t, 0.003));
      outs.push(headOut(st, t));
    }
    return [pts, outs];
  };
  const bitSt = HULL.length - 2.55, bitT = 1.95, crownSt = HEAD_FROM - 0.45;
  for (const side of [1, -1]) {
    const [pts, outs] = run(bitSt, side * bitT, crownSt, 0, full ? 8 : 4);
    strap(B, pts, (i) => outs[i], 0.02, 0.006, LEATHER_DARK, hw);
    const ring = hull.skin(bitSt, side * bitT, 0.012);
    hoop(B, ring, 0.026, 0.005, [side, 0, 0], IRON, hw, full ? 8 : 4, 3);
    if (side > 0) marks.bit = ring;
  }
  {
    const nn = full ? 12 : 8, st = HULL.length - 3.7;
    const pts = [], outs = [];
    for (let i = 0; i < nn; i++) { const t = (i / nn) * TAU; pts.push(hull.skin(st, t, 0.003)); outs.push(headOut(st, t)); }
    strap(B, pts, (i) => outs[i], 0.022, 0.006, LEATHER_DARK, hw, true);
  }
  if (full) {
    const [bp, bo] = run(HEAD_FROM + 0.95, -1.15, HEAD_FROM + 0.95, 1.15, 6);
    strap(B, bp, (i) => bo[i], 0.018, 0.005, LEATHER_DARK, hw);
    const tp = [], to = [];
    for (let i = 0; i <= 10; i++) { const t = lerp(1.0, TAU - 1.0, i / 10), st = HEAD_FROM - 0.2 + 0.5 * Math.sin((i / 10) * Math.PI); tp.push(hull.skin(st, t, 0.003)); to.push(headOut(st, t)); }
    strap(B, tp, (i) => to[i], 0.014, 0.005, LEATHER_DARK, [['head', 0.6], ['neck4', 0.4]]);
  }
  return marks;
}

/** A pair of reins laid from the bit back along the neck to the pommel: for a horse whose reins no hand holds. */
function buildReins(B, hull, cfg, marks) {
  if (cfg.tack < 1 || !marks.bit) return;
  const n = cfg.tack === 2 ? 8 : 4;
  for (const side of [1, -1]) {
    const pts = [], ws = [];
    const bit = [side * marks.bit[0], marks.bit[1], marks.bit[2]];
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      if (k < 0.3) {
        // the free run from the bit to the side of the neck
        const to = hull.skin(HEAD_FROM - 2, side * 0.95, 0.022), a = k / 0.3;
        pts.push([lerp(bit[0], to[0], a), lerp(bit[1], to[1], a) - 0.03 * Math.sin(a * Math.PI), lerp(bit[2], to[2], a)]);
        ws.push([['head', 1 - a], ['neck4', a]]);
      } else {
        const a = (k - 0.3) / 0.7, st = lerp(HEAD_FROM - 2, 12.6, a), t = side * lerp(0.95, 0.12, a ** 1.5);
        pts.push(i === n ? [side * 0.012, marks.pommel[1] - 0.02, marks.pommel[2]] : hull.skin(st, t, 0.022));
        ws.push(hull.rowAt(st).w.filter(([b]) => b !== 'ribs'));
      }
    }
    strap(B, pts, () => [side, 0.3, 0], 0.016, 0.005, REIN, (i) => ws[i]);
  }
}

// ---------------------------------------------------------------- where a leg meets the trunk
/** The nearest place to p on the triangle a b c, as weights of its corners (Ericson, Real-Time Collision Detection 5.1.5). */
function nearestOnTriangle(p, a, b, c, out) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const d1 = dot(ab, ap), d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) { out[0] = 1; out[1] = 0; out[2] = 0; return; }
  const bp = [p[0] - b[0], p[1] - b[1], p[2] - b[2]];
  const d3 = dot(ab, bp), d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) { out[0] = 0; out[1] = 1; out[2] = 0; return; }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); out[0] = 1 - v; out[1] = v; out[2] = 0; return; }
  const cp = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
  const d5 = dot(ab, cp), d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) { out[0] = 0; out[1] = 0; out[2] = 1; return; }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); out[0] = 1 - w; out[1] = 0; out[2] = w; return; }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); out[0] = 0; out[1] = 1 - w; out[2] = w; return; }
  const k = 1 / (va + vb + vc);
  out[1] = vb * k; out[2] = vc * k; out[0] = 1 - out[1] - out[2];
}

/** Give the legs' skin (vertices legsFrom to legsTo) the trunk's normals (the triangles before index hullTo) where the two meet. */
function joinNormals(model, hullTo, legsFrom, legsTo) {
  const P = model.position, N = model.normal, I = model.index;
  const at = (v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]];
  const unit = (v) => { const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; return [N[v * 3] / l, N[v * 3 + 1] / l, N[v * 3 + 2] / l]; };
  // the trunk's triangles that a leg can come near: their corners, their normals there, a middle and a reach
  const tris = [];
  for (let t = 0; t < hullTo; t += 3) {
    const v = [I[t], I[t + 1], I[t + 2]], c = v.map(at);
    const mid = [0, 1, 2].map((k) => (c[0][k] + c[1][k] + c[2][k]) / 3);
    if (mid[1] < JOIN_FROM - 0.2 || mid[2] > 1.0) continue;
    tris.push({ c, n: v.map(unit), mid, r: Math.max(...c.map((q) => Math.hypot(q[0] - mid[0], q[1] - mid[1], q[2] - mid[2]))) });
  }
  const w3 = [0, 0, 0];
  for (let v = legsFrom; v < legsTo; v++) {
    const p = at(v);
    if (p[1] < JOIN_FROM) continue;
    let best = Infinity, n = null;
    for (const T of tris) {
      const far = Math.hypot(p[0] - T.mid[0], p[1] - T.mid[1], p[2] - T.mid[2]) - T.r;
      if (far > best) continue;
      nearestOnTriangle(p, T.c[0], T.c[1], T.c[2], w3);
      const q = [0, 1, 2].map((k) => T.c[0][k] * w3[0] + T.c[1][k] * w3[1] + T.c[2][k] * w3[2]);
      const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      if (d >= best) continue;
      best = d;
      n = [0, 1, 2].map((k) => T.n[0][k] * w3[0] + T.n[1][k] * w3[1] + T.n[2][k] * w3[2]);
    }
    if (!n) continue;
    // At the trunk's skin the leg wears the trunk's light whole, and less with every centimetre from it, out of the
    // trunk or into it: skin that lies deep in the trunk at rest comes out when the leg swings, and must then be lit
    // as what it is. Nor does it take a normal that looks another way altogether (the trunk's underside, for the
    // front of a shoulder).
    const own = unit(v), l = Math.hypot(n[0], n[1], n[2]) || 1;
    const agree = (own[0] * n[0] + own[1] * n[1] + own[2] * n[2]) / l;
    const w = (1 - sstep(0, JOIN, best)) * sstep(0, 0.5, agree);
    if (w <= 0) continue;
    for (let k = 0; k < 3; k++) N[v * 3 + k] = lerp(own[k], n[k] / l, w);
  }
}

// ---------------------------------------------------------------- the whole horse
/** Build one of the three bodies. Returns the arrays, with `marks` for the file. */
export function buildHorse(lod = 'near') {
  const cfg = LODS[lod];
  if (!cfg) throw new Error('no body called ' + lod);
  const B = new Body();
  const hull = makeHull(cfg);
  buildHull(B, hull);
  const hullTo = B.idx.length;
  const legsFrom = B.count;
  for (const side of [1, -1]) {
    buildLeg(B, FORE, side, cfg, false);
    buildLeg(B, HIND, side, cfg, true);
  }
  const legsTo = B.count;
  buildHeadParts(B, cfg);
  buildMane(B, hull, cfg);
  buildForelock(B, cfg);
  buildTail(B, cfg);
  const body = B.idx.length / 3;
  const marks = buildTack(B, hull, cfg);
  const tack = B.idx.length / 3 - body;
  buildReins(B, hull, cfg, marks);
  const reins = B.idx.length / 3 - body - tack;
  const model = B.finish();
  // Where a leg's top lies into the trunk the two skins meet at a crease, and the light breaks on it: a dark line
  // round the buttock and the shoulder. So a leg's skin takes the trunk's own way out (the trunk's normal at the
  // nearest place on its skin) where the two skins cross, and turns to its own over JOIN metres either side: the
  // light then runs unbroken from trunk to leg.
  joinNormals(model, hullTo, legsFrom, legsTo);
  // triangles in the file: the body, then his tack, then the laid reins; a bare horse draws the first only
  model.marks = { parts: { body, tack, reins }, bit: marks.bit, pommel: marks.pommel, stirrup: marks.stirrup };
  return model;
}

export const FILES = { near: 'horse.glb', mid: 'horse-mid.glb', far: 'horse-far.glb' };

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
  const jobs = process.argv[2] ? [[process.argv[3] ?? 'near', resolve(process.argv[2])]] : Object.keys(FILES).map((lod) => [lod, join(root, 'public/horse', FILES[lod])]);
  for (const [lod, out] of jobs) {
    const model = buildHorse(lod);
    mkdirSync(dirname(out), { recursive: true });
    const bytes = writeHorseGlb(model);
    writeFileSync(out, bytes);
    const c = countsOf(model), p = model.marks.parts;
    console.log(`${lod.padEnd(5)} ${out}: ${c.triangles} triangles (body ${p.body}, tack ${p.tack}, laid reins ${p.reins}), ${c.vertices} vertices, ${c.bonesWeighted} of ${BONES.length} bones weighted, ${(bytes.length / 1024).toFixed(0)} KB`);
  }
}
