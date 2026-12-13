#!/usr/bin/env node
// The bake-off's fitting (order 2.8): one stride of a route's numbers (a
// cycle: library.mjs or film.mjs writes it) put on our horse's walk, as the
// gait model's source (src/actors/gait.ts, GaitSource).
//
//   node tools/horse/motion/fit.mjs --cycle <cycle.json> [--out <walk.json>]
//
// (make.mjs runs it for each route and deals the candidates their numbers.)
//
// Every route is fitted the same way:
//   - The table's footfalls stay the table's (7.1: LH 0, LF .25, RH .5,
//     RF .75, each foot down 0.62 of the stride). A source's own footfalls
//     are found (a sole within 4 cm of the ground is down) and its trunk is
//     slid between them, piece by piece, so each of its four footfalls falls
//     where the table has it: what the trunk does at a footfall it still
//     does at that footfall.
//   - Each foot's swing, lift-off to landing, is taken in its own time: the
//     sole's height, how far along its way over the ground it is (the
//     source walks in place or past a camera, so the body's own travel is
//     put back: the speed a planted sole goes back along the body), the
//     hoof's turn from where it stands in the middle of a stance, and the
//     knee's or hock's bend past what it is at lift-off and landing.
//   - At landing the hoof's turn is brought to flat over the last third of
//     the swing (a planted hoof is flat; the body rolls it over the toe
//     itself), and the height comes down to nothing. At lift-off the sole
//     keeps the height it has: a hoof that leaves rolled over its toe has
//     its middle up already.
//   - The trunk: height, pitch and neck about their own middles. The neck's
//     angle is given as the gait model's nod (V1's neck takes 1.4 of it).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const TABLE = { down: [0.25, 0.75, 0, 0.5], duty: 0.62 };
const POSES = 32, SWING = 17, DOWN = 0.04;
const NOD = 1.4;

const fract = (v) => v - Math.floor(v);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** a periodic series of n samples at phase t (strides) */
const at = (a, t) => {
  const n = a.length, x = fract(t) * n, i = Math.floor(x) % n;
  return a[i] + (a[(i + 1) % n] - a[i]) * (x - Math.floor(x));
};
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;

export function fit(c) {
  const n = c.n;
  // ---- each foot's stance: where it comes down and goes up, in strides of the source
  const feet = c.feet.map((f, k) => {
    // contact: the lowest point of the hoof (a source that has the toe gives it; the sole's middle rises as the heel
    // comes up, but the hoof is down until the toe leaves). The stance is the longest run down.
    const y = f.toe ?? f.y;
    const down = y.map((v) => v < DOWN);
    const ons = [], offs = [];
    for (let i = 0; i < n; i++) {
      const a = down[i], b = down[(i + 1) % n];
      // the crossing, between samples
      const cross = (y0, y1) => (i + clamp((DOWN - y0) / (y1 - y0 || 1e-9), 0, 1)) / n;
      if (!a && b) ons.push(cross(y[i], y[(i + 1) % n]));
      if (a && !b) offs.push(cross(y[i], y[(i + 1) % n]));
    }
    if (!ons.length || !offs.length) throw new Error('foot ' + k + ' has no stance in the cycle');
    let on = -1, off = -1;
    for (const a of ons) {
      const b = offs.reduce((m, o) => (fract(o - a) < fract(m - a) ? o : m), offs[0]);
      if (on < 0 || fract(b - a) > fract(off - on)) { on = a; off = b; }
    }
    const duty = fract(off - on);
    // how fast a planted sole goes back along the body (m a stride): the body's own travel, put back
    const zOn = at(f.z, on + duty * 0.1), zOff = at(f.z, off - duty * 0.1);
    const back = (zOn - zOff) / (duty * 0.8);
    return { on, off, duty, back };
  });
  const [LF, RF, LH, RH] = feet;
  const rel = (t) => fract(t - LH.on);
  const s = { LF: rel(LF.on), RH: rel(RH.on), RF: rel(RF.on) };
  if (!(s.LF < s.RH && s.RH < s.RF)) throw new Error(`the source's footfalls are not the walk's order: LH 0, LF ${s.LF.toFixed(3)}, RH ${s.RH.toFixed(3)}, RF ${s.RF.toFixed(3)}`);
  // ---- the trunk, slid so its footfalls fall where the table's do
  const knots = [[0, 0], [0.25, s.LF], [0.5, s.RH], [0.75, s.RF], [1, 1]];
  const warp = (ph) => {
    for (let i = 0; i < 4; i++) {
      const [a, sa] = knots[i], [b, sb] = knots[i + 1];
      if (ph <= b) return LH.on + sa + ((ph - a) / (b - a)) * (sb - sa);
    }
    return LH.on + 1;
  };
  const y0 = mean(c.trunk.y), p0 = mean(c.trunk.pitch), n0 = mean(c.trunk.neck);
  const trunk = { bounce: [], pitch: [], flex: [], nod: [] };
  for (let k = 0; k < POSES; k++) {
    const t = warp(k / POSES);
    trunk.bounce.push(at(c.trunk.y, t) - y0);
    trunk.pitch.push(at(c.trunk.pitch, t) - p0);
    trunk.flex.push(0);
    trunk.nod.push((at(c.trunk.neck, t) - n0) / NOD);
  }
  // ---- each foot's swing, in its own time
  const swing = c.feet.map((f, k) => {
    const F = feet[k];
    const len = fract(F.on - F.off);
    const ground = mean(f.y.filter((_, i) => (f.toe ?? f.y)[i] < DOWN));
    const mid = F.on + F.duty / 2;
    const th0 = at(f.th, mid);
    const fold0 = (at(f.fold, F.off) + at(f.fold, F.on)) / 2;
    const tAt = (u) => F.off + u * len;
    const wz = (u) => at(f.z, tAt(u)) + F.back * u * len;
    const z0 = wz(0), z1 = wz(1);
    // what the hoof's lowest point stands off the ground at lift-off and landing (the crossing's own margin) is not
    // lift; a sole whose middle is already up because the hoof has rolled over its toe keeps that height
    const toe = f.toe ?? f.y, tg = mean(toe.filter((v) => v < DOWN));
    const h0 = at(toe, tAt(0)) - tg, h1 = at(toe, tAt(1)) - tg;
    const out = { h: [], p: [], th: [], fold: [] };
    let pmax = 0;
    const th1 = at(f.th, tAt(1)) - th0;
    for (let i = 0; i < SWING; i++) {
      const u = i / (SWING - 1);
      out.h.push(Math.max(0, at(f.y, tAt(u)) - ground - (h0 + (h1 - h0) * u)));
      pmax = Math.max(pmax, clamp((wz(u) - z0) / (z1 - z0), 0, 1));
      out.p.push(i === SWING - 1 ? 1 : pmax);
      out.th.push(at(f.th, tAt(u)) - th0 - th1 * sstep(0.66, 1, u));
      out.fold.push(Math.max(0, at(f.fold, tAt(u)) - fold0));
    }
    out.h[SWING - 1] = 0; out.p[0] = 0;
    return out;
  });
  const facts = {
    footfalls: { LH: 0, LF: +s.LF.toFixed(3), RH: +s.RH.toFixed(3), RF: +s.RF.toFixed(3) },
    duty: feet.map((f) => +f.duty.toFixed(3)),
    stride: +mean(feet.map((f) => f.back)).toFixed(3),
    lift: swing.map((w) => +Math.max(...w.h).toFixed(3)),
    fold: swing.map((w) => +Math.max(...w.fold).toFixed(3)),
    bounce: +(Math.max(...trunk.bounce) - Math.min(...trunk.bounce)).toFixed(4),
    pitch: +(Math.max(...trunk.pitch) - Math.min(...trunk.pitch)).toFixed(4),
    neck: +((Math.max(...trunk.nod) - Math.min(...trunk.nod)) * NOD).toFixed(4),
  };
  return { trunk, swing, facts };
}

const r4 = (a) => a.map((v) => +v.toFixed(4));
/** The candidate's file, as the game reads it, and what was found fitting it. */
export function walkFile(c) {
  const { trunk, swing, facts } = fit(c);
  const text = JSON.stringify({
    about: 'A candidate walk for the bake-off (order 2.8), as the gait model takes it (src/actors/gait.ts, GaitSource). Made by tools/horse/motion/make.mjs; see docs/look/horse-walk/README.md.',
    bounce: r4(trunk.bounce), pitch: r4(trunk.pitch), flex: r4(trunk.flex), nod: r4(trunk.nod),
    swing: swing.map((w) => ({ h: r4(w.h), p: r4(w.p), th: r4(w.th), fold: r4(w.fold) })),
  }, null, 1) + '\n';
  return { text, facts };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
  const CYCLE = opt('cycle'), OUT = opt('out');
  if (!CYCLE) throw new Error('--cycle <cycle.json> [--out <walk.json>]');
  const { text, facts } = walkFile(JSON.parse(readFileSync(CYCLE, 'utf8')));
  if (OUT) writeFileSync(OUT, text);
  console.log('fit: ' + JSON.stringify(facts));
}
