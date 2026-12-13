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
const sstep5 = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
/** a periodic series of n samples at phase t (strides) */
const at = (a, t) => {
  const n = a.length, x = fract(t) * n, i = Math.floor(x) % n;
  return a[i] + (a[(i + 1) % n] - a[i]) * (x - Math.floor(x));
};
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;

/**
 * Every curve of a source's stride, filtered round the stride (a Gaussian of SMOOTH samples): a clip keyed at a few
 * dozen frames a second and read straight between its keys has a corner at every key, and the leg would turn with
 * one too. The filter takes the corners off and leaves the shape.
 */
const SMOOTH = 2;
function smooth(a) {
  const n = a.length, r = Math.ceil(SMOOTH * 3), w = [];
  for (let k = -r; k <= r; k++) w.push(Math.exp(-(k * k) / (2 * SMOOTH * SMOOTH)));
  const sum = w.reduce((x, y) => x + y, 0);
  return a.map((_, i) => w.reduce((acc, wk, j) => acc + wk * a[(((i + j - r) % n) + n) % n], 0) / sum);
}
function smoothCycle(c) {
  const f = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? smooth(v) : v]));
  return { ...c, feet: c.feet.map(f), trunk: f(c.trunk) };
}
/**
 * A source with no pastern (the library's skeleton: its hoof's turn is its cannon's) is given the fetlock's fold in
 * its swing: on Muybridge's plate 574 (traced, data/muybridge-574.trace.json) the fetlock of a fore leg folds in the
 * swing about as far as its knee, a hind one a little less. Without it the hoof hangs toe down off a stiff leg.
 */
const FETLOCK = { fore: 1.0, hind: 0.8 };
/** How much of the swing's end the hoof takes to come to a stand. */
const LAND = 0.25;

/** The table's foot order (LF RF LH RH), the same feet with left and right swapped, and the walk's row. */
export const FEET = ['LF', 'RF', 'LH', 'RH'];
export const MIRROR = [1, 0, 3, 2];
const WALK = { down: TABLE.down, map: [0, 1, 2, 3] };

/**
 * One stride of a source fitted to a row of the gait table.
 *  - `opts.down`: the row's footfalls (LF RF LH RH, strides from LH's); the trunk is slid so the source's footfalls
 *    fall on them. Where the row puts two feet down together (the trot's pairs, the canter's middle beat) the hind
 *    foot's footfall is the one the trunk keeps.
 *  - `opts.map`: which of the source's feet each of the row's is (MIRROR puts a left-lead source on the right lead).
 *  - `opts.low`: how much lower (m) the trunk is carried than at rest (a horse at speed goes lower, his legs more
 *    bent through the stance, so that a long stance is within their reach).
 *  - `opts.pitch`, `opts.bounce`, `opts.nod`: how much of the source's pitch, rise and nod the trunk keeps. The
 *    walk keeps a third of its pitch: the library's walk rocks the trunk with every nod, and a walking horse's back
 *    stays level while his neck nods.
 *  - `opts.legs`: only the swing (the trunk is not fitted, and the source's order need not be the row's).
 *  - `opts.stride` and `opts.duty`: the row's stride (m) and duty, for a source whose stride is not the row's (a slow clip of a quick gait,
 *    in place). The hoof then goes over the ground at an even pace from where it lifts to where it lands, and off
 *    that pace by the metres the library's hoof is off an even pace along the body: its reach behind and before
 *    is the library's, whatever the stride. Scaled by the strides instead, a hoof the library lifts behind a slow
 *    body would fall far behind ours, and reach far past it.
 *  - `opts.lift`: how much of the library's lift a hoof keeps (a lowered body has its hips nearer the hoofs).
 *  - `opts.land`: over how much of the swing (its last part) the knee or hock straightens to land (LAND unless
 *    given; the hoof's own way comes down over `opts.landWay`, LAND unless given).
 *  - `opts.hockMax`: the most a hock folds (rad), come to softly (the body's own limit is REACH.hockMax).
 *  - `opts.blur`: the swing's curves are averaged over this share of it (a bell's width).
 */
/** How far (m) a quick gait's hoof may reach past where it lands, and behind where it lifted; met over REACH_SOFT. */
const REACH_ON = 0, REACH_BACK = 0.15, REACH_SOFT = 0.1;
/** x, but no more than c, met softly over w either side (the bend comes and goes gradually: 2v³ - v⁴ across it) */
function softAtMost(x, c, w) {
  const v = (x - c + w) / (2 * w);
  return v <= 0 ? x : v >= 1 ? c : x - w * (2 * v ** 3 - v ** 4);
}

/**
 * fn on 0..1 at u, averaged under a bell sd wide; past either end fn is turned over about its value there (so the
 * ends keep their values, and a steady change runs on through them unbent)
 */
function blur(fn, u, sd) {
  const f0 = fn(0), f1 = fn(1);
  const ext = (v) => (v < 0 ? 2 * f0 - fn(Math.min(1, -v)) : v > 1 ? 2 * f1 - fn(Math.max(0, 2 - v)) : fn(v));
  let sum = 0, wsum = 0;
  for (let i = -12; i <= 12; i++) {
    const s = (i / 4) * sd, w = Math.exp(-0.5 * (i / 4) ** 2);
    sum += w * ext(u + s);
    wsum += w;
  }
  return sum / wsum;
}

export function fit(c0, opts = {}) {
  const c = smoothCycle(c0);
  const PITCH = opts.pitch ?? 1, BOUNCE = opts.bounce ?? 1, NODS = opts.nod ?? 1;
  const DOWN_AT = opts.down ?? WALK.down, MAP = opts.map ?? WALK.map;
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
  // the row's feet, as the source's
  const mine = MAP.map((k) => feet[k]);
  const LH = mine[2];
  const rel = (t) => fract(t - LH.on);
  const s = Object.fromEntries(FEET.map((nm, j) => [nm, +rel(mine[j].on).toFixed(3)]));
  let trunk = null;
  if (!opts.legs) {
    // ---- the trunk, slid so its footfalls fall where the table's do (hind feet first, so a pair keeps the hind's)
    const knots = [[0, 0]];
    for (const j of [3, 0, 1]) {
      const a = DOWN_AT[j];
      if (a > 0 && !knots.some(([t]) => Math.abs(t - a) < 1e-6)) knots.push([a, rel(mine[j].on)]);
    }
    knots.sort((x, y) => x[0] - y[0]);
    knots.push([1, 1]);
    for (let i = 1; i < knots.length; i++) {
      if (!(knots[i][1] > knots[i - 1][1])) throw new Error(`the source's footfalls are not the row's order: ${JSON.stringify(s)} against ${JSON.stringify(DOWN_AT)}`);
    }
    const warp = (ph) => {
      for (let i = 0; i < knots.length - 1; i++) {
        const [a, sa] = knots[i], [b, sb] = knots[i + 1];
        if (ph <= b) return LH.on + sa + ((ph - a) / (b - a)) * (sb - sa);
      }
      return LH.on + 1;
    };
    const y0 = mean(c.trunk.y), p0 = mean(c.trunk.pitch), n0 = mean(c.trunk.neck);
    trunk = { bounce: [], pitch: [], flex: [], nod: [] };
    for (let k = 0; k < POSES; k++) {
      const t = warp(k / POSES);
      trunk.bounce.push((at(c.trunk.y, t) - y0) * BOUNCE - (opts.low ?? 0));
      trunk.pitch.push((at(c.trunk.pitch, t) - p0) * PITCH);
      trunk.flex.push(0);
      trunk.nod.push(((at(c.trunk.neck, t) - n0) / NOD) * NODS);
    }
  }
  // ---- each foot's swing, in its own time
  const swing = MAP.map((k, j) => {
    const f = c.feet[k], F = feet[k];
    const len = fract(F.on - F.off);
    const ground = mean(f.y.filter((_, i) => (f.toe ?? f.y)[i] < DOWN));
    const mid = F.on + F.duty / 2;
    const th0 = at(f.th, mid);
    const fold0 = (at(f.fold, F.off) + at(f.fold, F.on)) / 2;
    const tAt0 = (u) => F.off + u * len, tAt = tAt0;
    // (blurred over the swing, for a quick gait: the library's gallop whips a fore hoof from behind the body to before
    // it in a sixteenth of its swing, which at our gallop's stride would be some 40 m/s)
    const B = opts.blur ?? 0;
    const smooth = (ch) => (B > 0 ? (u) => blur((v) => at(ch, tAt0(v)), u, B) : (u) => at(ch, tAt0(u)));
    const wz = (u) => at(f.z, tAt(u)) + F.back * u * len;
    const z0 = wz(0), z1 = wz(1), bz0 = at(f.z, tAt(0)), bz1 = at(f.z, tAt(1));
    // what the hoof's lowest point stands off the ground at lift-off and landing (the crossing's own margin) is not
    // lift; a sole whose middle is already up because the hoof has rolled over its toe keeps that height
    const toe = f.toe ?? f.y, tg = mean(toe.filter((v) => v < DOWN));
    const h0 = at(toe, tAt(0)) - tg, h1 = at(toe, tAt(1)) - tg;
    const out = { h: [], p: [], th: [], fold: [] };
    let pmax = 0;
    const th1 = at(f.th, tAt(1)) - th0;
    const fOff = at(f.fold, tAt(0)), fOn = at(f.fold, tAt(1));
    const hind = j >= 2;
    const sY = smooth(f.y), sZ = smooth(f.z), sF = smooth(f.fold), sT = smooth(f.th);
    for (let i = 0; i < SWING; i++) {
      const u = i / (SWING - 1);
      // the hoof comes down to a stand: its rise, its pace over the ground, the knee's or hock's fold and its own
      // turn all run down to nothing as it lands (the library's clip sets it down at speed, toe still swinging)
      // (a quick gait's comes in by a quintic, whose bend starts from nothing: at speed a cubic's start is a jolt)
      const ramp = opts.quintic ? sstep5 : sstep;
      const down = ramp(1, 1 - (opts.landWay ?? LAND), u), downFold = ramp(1, 1 - (opts.land ?? LAND), u);
      out.h.push(Math.max(0, sY(u) - ground - (h0 + (h1 - h0) * u)) * down * (opts.lift ?? 1));
      // (at a row's own stride: on over the ground at an even pace, and off that by as many metres as the library's
      // hoof is off an even pace along the body from where it lifts to where it lands)
      // (but no further before where it lands than REACH_ON, nor behind where it lifted than REACH_BACK, come to
      // softly: the library's hoof reaches far past its landing, which is under its body; ours lands well before)
      let pu = (wz(u) - z0) / (z1 - z0);
      if (opts.stride) {
        const sweep = opts.stride * opts.duty;
        let dev = sZ(u) - bz0 - (bz1 - bz0) * u;
        dev = softAtMost(dev - sweep * (1 - u), REACH_ON, REACH_SOFT) + sweep * (1 - u);
        dev = -softAtMost(-(dev + sweep * u), REACH_BACK, REACH_SOFT) - sweep * u;
        pu = u + dev / opts.stride;
      }
      pmax = Math.max(pmax, clamp(pu, 0, 1));
      out.p.push(i === SWING - 1 ? 1 : 1 - (1 - pmax) * down);
      // the fold past a straight line from lift-off's to landing's: none at either end
      let fold = Math.max(0, sF(u) - (fOff + (fOn - fOff) * u));
      // (a hock folds no further than the body lets it, met softly: the library's gallop folds it to 1.04 rad)
      if (hind && opts.hockMax) fold = softAtMost(fold, opts.hockMax, 0.15);
      fold *= downFold;
      out.fold.push(fold);
      out.th.push((sT(u) - th0 - th1 * ramp(0.66, 1, u)) * down - (c.pastern === false ? (hind ? FETLOCK.hind : FETLOCK.fore) * fold : 0));
    }
    out.h[SWING - 1] = 0; out.p[0] = 0;
    return out;
  });
  const range = (a) => +(Math.max(...a) - Math.min(...a)).toFixed(4);
  const facts = {
    footfalls: s,
    duty: mine.map((f) => +f.duty.toFixed(3)),
    stride: +mean(mine.map((f) => f.back)).toFixed(3),
    lift: swing.map((w) => +Math.max(...w.h).toFixed(3)),
    fold: swing.map((w) => +Math.max(...w.fold).toFixed(3)),
    ...(trunk ? { bounce: range(trunk.bounce), pitch: range(trunk.pitch), neck: +(range(trunk.nod) * NOD).toFixed(4) } : {}),
  };
  return { trunk, swing, facts };
}

const r4 = (a) => a.map((v) => +v.toFixed(4));
/** A gait's file, as the game reads it (its trunk and its swing, fitted apart if they come from apart). */
export function gaitText(about, trunk, swing) {
  return JSON.stringify({
    about,
    bounce: r4(trunk.bounce), pitch: r4(trunk.pitch), flex: r4(trunk.flex), nod: r4(trunk.nod),
    swing: swing.map((w) => ({ h: r4(w.h), p: r4(w.p), th: r4(w.th), fold: r4(w.fold) })),
  }, null, 1) + '\n';
}
/** The candidate's file, as the game reads it, and what was found fitting it. */
export function walkFile(c, opts = { pitch: 1 / 3 }) {
  const { trunk, swing, facts } = fit(c, opts);
  const text = JSON.stringify({
    about: "The walk (order 2.8: the free motion library's stride, fitted to the gait table), as the gait model takes it (src/actors/gait.ts, GaitSource). Made by tools/horse/motion/make.mjs.",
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
