#!/usr/bin/env node
// Route E of the bake-off (order 2.8): a walk read from film. Muybridge's
// plate 574 (Animal Locomotion, 1887; public domain) shows a horse walking
// free in 24 frames side-on. Its points were traced by hand, a frame at a
// time (data/muybridge-574.trace.json says how); this script turns them into
// one stride of numbers that fit.mjs puts on our horse.
//
//   node tools/horse/motion/film.mjs [--trace data/muybridge-574.trace.json] --out <cycle.json>
//
// How:
//   - The ground in a frame is the lowest toe in it. Lengths are put in
//     metres by the height of a planted knee and a planted hock over the
//     ground against our horse's (0.47 m and 0.555 m).
//   - The hoof's turn is the line from the fetlock to the toe (the gait
//     model turns the pastern and hoof as one piece about the sole). The
//     sole's middle is carried on that piece from where it is when planted.
//   - Each frame is from its own camera of a bank along the track, so places
//     along him are taken from the middle of his back (between withers and
//     croup), not from the picture.
//   - The plate's 24 frames are a little under one stride. The walk is
//     taken as the same on both sides half a stride apart, so a hind foot
//     at a moment and the other hind half a stride later are one curve, as
//     are the two fore feet; the stride's length in frames is the one that
//     makes the two halves agree best. Each curve is then a smooth sum of
//     six harmonics of the stride, the trunk's of its second, fourth and
//     sixth (it rises and falls twice a stride).
//   - The knee's and hock's bend need the elbow and the stifle, which are
//     hidden under the skin; each is placed once (frame 1) and carried with
//     the line of the back.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const TRACE = opt('trace', join(HERE, 'data/muybridge-574.trace.json'));
const OUT = opt('out');
const N = Number(opt('n', 120));
if (!OUT) throw new Error('--out <cycle.json>');
const OUR = { knee: 0.47, hock: 0.555 };
const HARM = 6;

const T = JSON.parse(readFileSync(TRACE, 'utf8'));
const F = T.frames;
const ang = (dy, dz) => Math.atan2(dz, -dy);
const median = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

// ---- the ground and the scale
const ground = F.map((f) => Math.max(...['h1', 'h2', 'f1', 'f2'].map((l) => f[l][2][1])));
const planted = (k, l) => ground[k] - F[k][l][2][1] < 3;
const knees = [], hocks = [];
F.forEach((f, k) => {
  for (const l of ['f1', 'f2']) if (planted(k, l)) knees.push(ground[k] - f[l][0][1]);
  for (const l of ['h1', 'h2']) if (planted(k, l)) hocks.push(ground[k] - f[l][0][1]);
});
const scale = (OUR.knee / median(knees) + OUR.hock / median(hocks)) / 2;

// ---- the elbow and stifle, carried with the back: in frame 1, as shares along C->W and across it
const j0 = F[T.frameOfJoints - 1];
const local = (p) => {
  const ax = j0.W[0] - j0.C[0], ay = j0.W[1] - j0.C[1], L2 = ax * ax + ay * ay;
  const dx = p[0] - j0.C[0], dy = p[1] - j0.C[1];
  return [(dx * ax + dy * ay) / L2, (dx * -ay + dy * ax) / L2];
};
const elbowL = local(T.elbow), stifleL = local(T.stifle);
const carried = (f, [u, v]) => {
  const ax = f.W[0] - f.C[0], ay = f.W[1] - f.C[1];
  return [f.C[0] + u * ax - v * ay, f.C[1] + u * ay + v * ax];
};

// ---- the sole's middle: the plate shows the toe, the gait model puts the middle of the sole. The hoof and pastern
// are one rigid piece below the fetlock; where the sole's middle lies on it is read off the planted frames (on the
// ground, SOLE m behind the toe) and carried with the piece in every frame.
const SOLE = 0.075;
const soleOn = {};
for (const kind of ['f', 'h']) {
  let u = 0, v = 0, m = 0;
  F.forEach((f, k) => {
    for (const l of [kind + '1', kind + '2']) {
      if (!planted(k, l)) continue;
      const [, Fe, To] = f[l];
      const dx = Fe[0] - To[0], dy = Fe[1] - To[1], L2 = dx * dx + dy * dy;
      const sx = -SOLE / scale, sy = ground[k] - To[1];
      u += (sx * dx + sy * dy) / L2; v += (sx * -dy + sy * dx) / L2; m++;
    }
  });
  soleOn[kind] = [u / m, v / m];
}
const soleOf = (Fe, To, [u, v]) => {
  const dx = Fe[0] - To[0], dy = Fe[1] - To[1];
  return [To[0] + u * dx - v * dy, To[1] + u * dy + v * dx];
};

// ---- each frame's numbers: y up from the ground, z forward from the middle of his back, in metres
const legOf = (f, k, l) => {
  const hind = l[0] === 'h';
  const [K, Fe, To0] = f[l];
  const To = soleOf(Fe, To0, soleOn[l[0]]);
  const top = carried(f, hind ? stifleL : elbowL);
  const x0 = (f.W[0] + f.C[0]) / 2;
  const upper = ang(-(K[1] - top[1]), K[0] - top[0]);
  const lower = ang(-(Fe[1] - K[1]), Fe[0] - K[0]);
  return {
    toe: (ground[k] - To0[1]) * scale,
    y: (ground[k] - To[1]) * scale,
    z: (To[0] - x0) * scale,
    th: ang(-(To0[1] - Fe[1]), To0[0] - Fe[0]),
    fold: hind ? lower - upper : upper - lower,
  };
};
const rows = F.map((f, k) => {
  const pitch = Math.atan2(f.C[1] - f.W[1], f.W[0] - f.C[0]);
  return {
    legs: Object.fromEntries(['h1', 'h2', 'f1', 'f2'].map((l) => [l, legOf(f, k, l)])),
    y: (ground[k] - (f.W[1] + f.C[1]) / 2) * scale,
    pitch,
    neck: Math.atan2(f.W[1] - f.P[1], f.P[0] - f.W[0]) - pitch,
  };
});

// ---- a smooth periodic curve through points (phase, value): least squares on harmonics `hs` of the stride
function solve(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    for (let r = i + 1; r < n; r++) {
      const m = A[r][i] / A[i][i];
      for (let c = i; c < n; c++) A[r][c] -= m * A[i][c];
      b[r] -= m * b[i];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c];
    x[i] = s / A[i][i];
  }
  return x;
}
const basis = (hs, t) => [1, ...hs.flatMap((h) => [Math.cos(2 * Math.PI * h * t), Math.sin(2 * Math.PI * h * t)])];
function fitCurve(pts, hs) {
  const m = 1 + 2 * hs.length;
  const A = Array.from({ length: m }, () => new Array(m).fill(0)), b = new Array(m).fill(0);
  for (const [t, v] of pts) {
    const r = basis(hs, t);
    for (let i = 0; i < m; i++) { b[i] += r[i] * v; for (let j = 0; j < m; j++) A[i][j] += r[i] * r[j]; }
  }
  const c = solve(A, b);
  const at = (t) => basis(hs, t).reduce((s, v, i) => s + v * c[i], 0);
  let res = 0;
  for (const [t, v] of pts) res += (at(t) - v) ** 2;
  return { at, rms: Math.sqrt(res / pts.length) };
}
const HS = Array.from({ length: HARM }, (_, i) => i + 1);
/** one side's hind and fore (h1, f2) at the frame's phase, the other side's half a stride on */
function generic(S, key) {
  const hind = [], fore = [];
  rows.forEach((r, k) => {
    const t = k / S;
    hind.push([t, r.legs.h1[key]], [t + 0.5, r.legs.h2[key]]);
    fore.push([t, r.legs.f2[key]], [t + 0.5, r.legs.f1[key]]);
  });
  return { hind, fore };
}
// the stride, in frames: where the two halves agree best (the soles' height and place)
let best = null;
for (let S = 20; S <= 34.001; S += 0.1) {
  let e = 0;
  for (const key of ['toe', 'z']) {
    const g = generic(S, key);
    e += fitCurve(g.hind, HS).rms ** 2 + fitCurve(g.fore, HS).rms ** 2;
  }
  if (!best || e < best.e) best = { S, e };
}
const S = best.S;
const curves = {};
for (const key of ['toe', 'y', 'z', 'th', 'fold']) {
  const g = generic(S, key);
  curves[key] = { hind: fitCurve(g.hind, HS), fore: fitCurve(g.fore, HS) };
}
const TR = [2, 4, 6];
const trunkFit = (key) => fitCurve(rows.map((r, k) => [k / S, r[key]]), TR);
const ty = trunkFit('y'), tp = trunkFit('pitch'), tn = trunkFit('neck');

// ---- the cycle, the same shape library.mjs writes: feet LF RF LH RH (one side is h1 and f2; it is called the left)
const r4 = (a) => a.map((v) => +v.toFixed(4));
const foot = (part, shift) => {
  const o = { toe: [], y: [], z: [], th: [], fold: [] };
  for (let i = 0; i < N; i++) for (const key of Object.keys(o)) o[key].push(curves[key][part].at(i / N + shift));
  // a sole is never under the ground
  o.y = o.y.map((v) => Math.max(0, v));
  return { toe: r4(o.toe.map((v) => Math.max(0, v))), y: r4(o.y), z: r4(o.z), th: r4(o.th), fold: r4(o.fold) };
};
const ph = Array.from({ length: N }, (_, i) => i / N);
writeFileSync(OUT, JSON.stringify({
  made: 'node tools/horse/motion/film.mjs',
  source: { name: T.source.work, licence: 'public domain', scan: T.source.scan, frames: F.length },
  n: N, scale: +scale.toFixed(5), strideFrames: +S.toFixed(1),
  fit: { soles: +Math.sqrt(best.e / 4).toFixed(4), trunk: +ty.rms.toFixed(4) },
  feet: [foot('fore', 0), foot('fore', 0.5), foot('hind', 0), foot('hind', 0.5)],
  trunk: { y: r4(ph.map(ty.at)), pitch: r4(ph.map(tp.at)), neck: r4(ph.map(tn.at)) },
}) + '\n');
console.log(`film: plate ${T.source.plate}, ${F.length} frames, ${(scale * 1000).toFixed(2)} mm a pixel (knee ${median(knees).toFixed(0)} px, hock ${median(hocks).toFixed(0)} px), a stride is ${S.toFixed(1)} frames, the halves agree to ${(Math.sqrt(best.e / 4) * 100).toFixed(1)} cm -> ${OUT}`);
