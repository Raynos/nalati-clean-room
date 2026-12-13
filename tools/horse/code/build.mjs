#!/usr/bin/env node
// The horse's body, built in code (order 2.7, the code route): lofted rings.
//   - the hull: one loft from the buttocks along the back, up the neck and
//     down the head to the muzzle. A station is the top of the section, its
//     bottom, its half width, where it is widest and how square it is;
//   - a loft a leg, cut level from the top of the shoulder (or the croup) to
//     the coronet. Its top spreads into the shoulder or the haunch and lies
//     on the hull, proud of it by a finger or two, so the blade slides on the
//     ribs when it turns;
//   - hooves, ears, eyes, nostrils, mane and tail as shells of their own.
// Weights are given a station and blended between stations. Vertex colour is
// the mask of tools/horse/glb.mjs: coat, points, white, kind.
//
//   node tools/horse/code/build.mjs <out.glb> [--detail 1]
// It writes the game's own layout (tools/horse/glb.mjs).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { BONES, BONE_INDEX, countsOf, writeHorseGlb, SKELETON } from '../glb.mjs';
import { Body, blendWeights, lerp, smoothRows, sstep, superPoint } from './loft.mjs';

const TAU = Math.PI * 2;
const head = (name) => BONES[BONE_INDEX.get(name)].head;

// ---------------------------------------------------------------- colour masks: [coat, points, white, kind]
const COAT = [1, 0, 0, 1];
const POINTS = [0, 1, 0, 1];
const HAIR = [0, 1, 0, 0.8];
const HORN = [0.075, 0.062, 0.055, 0.6];
const HORN_PALE = [0.16, 0.135, 0.11, 0.6];
const EYE = [0.012, 0.008, 0.006, 0.4];
const mixMask = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), a[3]];

// ---------------------------------------------------------------- the hull
// top [y, z], bottom [y, z], half width, widest at (share of the way up), squareness above and below, weights
const HULL = [
  [1.25, -0.85, 1.03, -0.845, 0.08, 0.5, 2.0, 2.0, [['spine1', 1]]],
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
const HEAD_FROM = 19; // the first station that is head
const TRUNK_TO = 13; // the last station that is trunk

/** one ring of the hull: m points from the top round by his left */
function hullRing(s, m) {
  const [ty, tz, by, bz, w, q, et, eb] = s;
  const len = Math.hypot(ty - by, tz - bz);
  const uy = (ty - by) / len, uz = (tz - bz) / len;
  const cy = by + (ty - by) * q, cz = bz + (tz - bz) * q;
  const ht = len * (1 - q), hb = len * q;
  const pts = [];
  for (let k = 0; k < m; k++) {
    const t = (k / m) * TAU; // 0 the top
    const up = Math.cos(t) >= 0;
    const [side, along] = superPoint(Math.PI / 2 - t, w, up ? ht : hb, up ? et : eb);
    pts.push([side, cy + uy * along, cz + uz * along]);
  }
  return pts;
}

function buildHull(B, detail) {
  const m = detail > 0.7 ? 28 : detail > 0.4 ? 16 : 10;
  const per = (i) => Math.max(1, Math.round((i >= HEAD_FROM - 1 ? 2 : 3) * detail));
  const rows = smoothRows(HULL.map((s) => s.slice(0, 8)), per);
  const wts = blendWeights(HULL.map((s) => s[8]), per);
  // which station a row lies at (for the masks)
  const at = [];
  HULL.forEach((_, i) => { if (i + 1 < HULL.length) for (let s = 0; s < per(i); s++) at.push(i + s / per(i)); });
  at.push(HULL.length - 1);
  const rings = rows.map((s, i) => {
    const st = at[i];
    const pts = hullRing(s, m);
    return {
      pts,
      // the muzzle darkens to the points; a bay's coat everywhere else
      color: (k) => {
        const low = Math.cos((k / m) * TAU) < -0.2 ? 1 : 0;
        const muzzle = sstep(HULL.length - 5.5, HULL.length - 2.5, st);
        return mixMask(COAT, POINTS, Math.min(1, muzzle * (0.75 + 0.25 * low)));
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
  return { rows, at, m };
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
  [1.08, -0.258, -0.858, 0.19, 0.098, 2.2, [['femur', 1]]],
  [0.98, -0.275, -0.848, 0.19, 0.094, 2.2, [['femur', 1]]],
  [0.9, -0.3, -0.812, 0.19, 0.088, 2.1, [['femur', 0.7], ['tibia', 0.3]]],
  [0.83, -0.345, -0.79, 0.188, 0.076, 2.1, [['femur', 0.35], ['tibia', 0.65]]],
  [0.75, -0.445, -0.795, 0.185, 0.064, 2.0, [['tibia', 1]]],
  [0.67, -0.555, -0.805, 0.181, 0.052, 2.0, [['tibia', 1]]],
  [0.61, -0.628, -0.818, 0.178, 0.045, 2.1, [['tibia', 0.85], ['cannon_h', 0.15]]],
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

function buildLeg(B, table, side, detail, hind) {
  const sfx = side > 0 ? '_L' : '_R';
  const named = (set) => set.map(([b, w]) => [b.startsWith('spine') ? b : b + sfx, w]);
  const m = detail > 0.7 ? 16 : detail > 0.4 ? 10 : 6;
  const per = (i) => Math.max(1, Math.round((i < 6 ? 2 : i > 14 ? 1 : 2) * detail));
  const rows = smoothRows(table.map((s) => s.slice(0, 6)), per);
  const wts = blendWeights(table.map((s) => named(s[6])), per);
  // a bay's legs are black from above the knee and the hock down
  const black = hind ? [0.72, 0.5] : [0.62, 0.42];
  const rings = rows.map(([y, zf, zb, xc, wx, e], i) => {
    const zc = (zf + zb) / 2, rz = (zf - zb) / 2;
    const pts = [];
    for (let k = 0; k < m; k++) {
      const t = (k / m) * TAU; // 0 the front, round by his left
      const [dz, dx] = superPoint(t, rz, wx, e);
      pts.push([side * (xc + dx), y, zc + dz]);
    }
    return { pts, color: mixMask(COAT, POINTS, sstep(black[0], black[1], y)), weights: wts[i] };
  });
  B.loft(rings, { flip: side < 0, capStart: true });

  // the hoof: a horn wall from the coronet to the ground, longer at the toe, and a sole
  const sole = hind ? SKELETON.marks.soleHind : SKELETON.marks.soleFore;
  const x = table[table.length - 1][3];
  const hoofBone = [[(hind ? 'hoof_h' : 'hoof_f') + sfx, 1]];
  const hm = detail > 0.7 ? 14 : 8;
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
function blob(B, c, r, color, weights, { seg = 8, rings = 5, tilt = 0, flip = false } = {}) {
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
  B.loft(rs, { capStart: true, capEnd: true, flip });
}

function buildHeadParts(B, detail) {
  const seg = detail > 0.7 ? 10 : 6;
  for (const s of [1, -1]) {
    const hw = [['head', 1]];
    // the eye, set in the side of the head under a brow
    blob(B, [s * 0.086, 1.724, 1.14], [0.02, 0.024, 0.03], EYE, hw, { seg, rings: 5, tilt: -0.6 });
    // the nostril: a dark comma at the side of the muzzle
    blob(B, [s * 0.043, 1.468, 1.372], [0.017, 0.024, 0.013], [0, 1, 0, 1], hw, { seg: 6, rings: 4, tilt: -0.9 });
    // the ear: a leaf, open to the front and side
    const e = head('ear_' + (s > 0 ? 'L' : 'R'));
    const ew = [['ear_' + (s > 0 ? 'L' : 'R'), 1]];
    const n = detail > 0.7 ? 8 : 6;
    const ear = [];
    const prof = [[0.0, 0.03, 0.03], [0.05, 0.036, 0.026], [0.1, 0.027, 0.018], [0.14, 0.012, 0.009], [0.158, 0.002, 0.002]];
    for (const [h, rx, rz] of prof) {
      const pts = [];
      for (let k = 0; k < n; k++) {
        const t = (k / n) * TAU;
        // the leaf leans out and back a little as it rises
        pts.push([e[0] + s * (h * 0.16 + Math.sin(t) * rx), e[1] - 0.012 + h, e[2] - h * 0.1 + Math.cos(t) * rz]);
      }
      ear.push({ pts, color: (k) => (Math.cos((k / n) * TAU) > 0.3 ? mixMask(COAT, POINTS, 0.7) : COAT), weights: ew });
    }
    B.loft(ear, { flip: s > 0, capEnd: true });
  }
}

// ---------------------------------------------------------------- mane and tail
/** a lock of hair: a tapered ribbon with a ridge, along `path` (points), `width` at root and tip, facing `out` */
function lock(B, path, w0, w1, out, weightsAt, color = HAIR, across = null) {
  const rs = [];
  const n = path.length;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const p = path[i];
    const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)];
    const dir = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    // across the lock: square to its run and to the way it faces
    let ax = [dir[1] * out[2] - dir[2] * out[1], dir[2] * out[0] - dir[0] * out[2], dir[0] * out[1] - dir[1] * out[0]];
    const l = Math.hypot(ax[0], ax[1], ax[2]) || 1;
    ax = ax.map((v) => v / l);
    if (across) ax = across;
    const w = lerp(w0, w1, t ** 0.8) * 0.5;
    const ridge = 0.012 * (1 - t * 0.6);
    rs.push({
      pts: [
        [p[0] - ax[0] * w, p[1] - ax[1] * w, p[2] - ax[2] * w],
        [p[0] + out[0] * ridge, p[1] + out[1] * ridge, p[2] + out[2] * ridge],
        [p[0] + ax[0] * w, p[1] + ax[1] * w, p[2] + ax[2] * w],
      ],
      color, weights: weightsAt(t, p),
    });
  }
  B.loft(rs, { open: true });
}

function buildMane(B, hull, detail) {
  const rnd = mulberry(11);
  // the crest: the hull's top line from the poll back to the withers
  const crest = [];
  hull.rows.forEach((s, i) => { if (hull.at[i] >= 12.4 && hull.at[i] <= 19.2) crest.push({ s, st: hull.at[i] }); });
  const locks = detail > 0.7 ? 26 : 12;
  const segs = detail > 0.7 ? 5 : 3;
  for (let j = 0; j < locks; j++) {
    const u = (j + 0.5) / locks;
    const c = crest[Math.min(crest.length - 1, Math.floor(u * crest.length))];
    const [ty, tz, by, bz, w, q, et] = c.s;
    const len = Math.hypot(ty - by, tz - bz);
    const uy = (ty - by) / len, uz = (tz - bz) / len;
    // longer in the middle of the neck, short at the withers
    const fall = lerp(0.16, 0.27, Math.sin(u * Math.PI) ** 0.7) * (0.85 + rnd() * 0.3);
    const side = -1; // the mane lies on his right
    const lean = (rnd() - 0.5) * 0.05;
    const path = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const d = fall * t; // how far down the neck's side
      // the neck's own half width that far below the crest, and a finger more
      const hh = len * (1 - q);
      const k = Math.min(1, d / hh);
      const half = w * (1 - (1 - k) ** et) ** (1 / et);
      const x = side * (Math.min(half, w) + 0.012 + 0.02 * t);
      path.push([x * Math.min(1, t * 3 + 0.25), ty - uy * d + 0.006 * (1 - t), tz - uz * d + lean * t - 0.03 * t]);
    }
    const st = c.st;
    const bones = st >= 18.5 ? [['head', 0.5], ['neck4', 0.5]] : st >= 17.5 ? [['neck4', 1]] : st >= 16.5 ? [['neck3', 1]] : st >= 15.5 ? [['neck2', 1]] : st >= 14.3 ? [['neck1', 1]] : [['spine5', 0.6], ['neck1', 0.4]];
    // the lock's width runs along the crest, so its root is the crest's own line
    const tl = Math.hypot(uy, uz);
    lock(B, path, 0.085 + rnd() * 0.02, 0.03, [side, 0.25, 0], () => bones, HAIR, [0, uz / tl, -uy / tl]);
  }
  // the forelock, between the ears and down the forehead
  for (let j = 0; j < (detail > 0.7 ? 4 : 2); j++) {
    const off = (j - 1.5) * 0.022;
    const path = [];
    for (let i = 0; i <= 4; i++) {
      const t = i / 4;
      path.push([off * (1 + t * 0.6), 1.9 - t * 0.2 - t * t * 0.02, 1.02 + t * 0.105 + 0.012]);
    }
    lock(B, path, 0.05, 0.016, [0, 0.45, 0.9], () => [['head', 1]]);
  }
}

function buildTail(B, detail) {
  const rnd = mulberry(5);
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
  // the skirt: one full tapered body of hair
  const m = detail > 0.7 ? 10 : 6;
  const n = detail > 0.7 ? 14 : 7;
  const rs = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const { p, w } = along(t * 0.98);
    const r = t < 0.3 ? lerp(0.05, 0.085, t / 0.3) : lerp(0.085, 0.022, ((t - 0.3) / 0.7) ** 1.4);
    const pts = [];
    for (let k = 0; k < m; k++) {
      const a = (k / m) * TAU;
      pts.push([p[0] + Math.sin(a) * r * 1.05, p[1] + Math.cos(a) * r * 0.45 * (1 - t), p[2] - 0.02 * (1 - t) + Math.cos(a) * r * 0.8]);
    }
    rs.push({ pts, color: HAIR, weights: w });
  }
  B.loft(rs, { capStart: true, capEnd: true });
  // loose locks round it, so its edge is broken
  const locks = detail > 0.7 ? 9 : 4;
  for (let j = 0; j < locks; j++) {
    const a = (j / locks) * TAU + rnd() * 0.5;
    const out = [Math.sin(a), 0.1, Math.cos(a) * 0.8 - 0.3];
    const ol = Math.hypot(...out);
    const o = out.map((v) => v / ol);
    const t0 = 0.12 + rnd() * 0.2, t1 = 0.86 + rnd() * 0.14;
    const path = [];
    for (let i = 0; i <= 6; i++) {
      const t = lerp(t0, t1, i / 6);
      const { p } = along(t);
      const r = (t < 0.3 ? lerp(0.05, 0.085, t / 0.3) : lerp(0.085, 0.03, (t - 0.3) / 0.7)) + 0.01;
      path.push([p[0] + o[0] * r, p[1], p[2] + o[2] * r]);
    }
    lock(B, path, 0.06, 0.018, o, (t) => along(lerp(t0, t1, t)).w);
  }
}

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- the whole horse
export function buildHorse(detail = 1) {
  const B = new Body();
  const hull = buildHull(B, detail);
  for (const side of [1, -1]) {
    buildLeg(B, FORE, side, detail, false);
    buildLeg(B, HIND, side, detail, true);
  }
  buildHeadParts(B, detail);
  buildMane(B, hull, detail);
  buildTail(B, detail);
  return B.finish();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = process.argv[2];
  if (!out) { console.error('usage: node tools/horse/code/build.mjs <out.glb> [--detail 1]'); process.exit(2); }
  const di = process.argv.indexOf('--detail');
  const model = buildHorse(di > 0 ? Number(process.argv[di + 1]) : 1);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, writeHorseGlb(model));
  const c = countsOf(model);
  console.log(`built ${out}: ${c.triangles} triangles, ${c.vertices} vertices, ${c.bonesWeighted} of ${BONES.length} bones weighted`);
}
