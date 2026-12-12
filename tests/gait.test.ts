// The gait model (src/actors/gait.ts, docs/V2-BUILD.md 7.1, order 2.4).
// 7.1's check: each gait is stepped for ten strides on the flat and on a 15
// degree slope; the footfall order and the duty are within 0.03 of the
// table, and every planted foot stays within 2 cm of where it landed. The
// foot's place is read from the pose the model hands the shader (Gait.sole,
// the shader's own arithmetic), not from the model's notes of where it put it.
// Also here: the left lead mirrors the right, the gallop's still moment,
// phase by distance on a slow-down, backing, the lead changing only in the
// air, a gait change blending over one stride, and the herd's cheap way.
// Run: node tests/gait.test.ts

import assert from 'node:assert/strict';
import { FOOT_NAMES, GAIT_TABLE, Gait, LEG, LF, LH, RF, RH, SUSPENSION, footfall, gaitNumber, makeRig, strideAt, type FootEvent, type GroundFn } from '../src/actors/gait.ts';
import { HORSE } from '../src/actors/quadruped.ts';

// 7.1's table, written out again here so the test does not take the module's word for it.
// speed m/s, strides/s, stride m, feet down at phase (LF, RF, LH, RH), duty
const BOOK = [
  { name: 'walk', speed: 1.9, rate: 0.95, stride: 2.0, down: [0.25, 0.75, 0, 0.5], duty: 0.62 },
  { name: 'trot', speed: 4.4, rate: 1.45, stride: 3.0, down: [0.5, 0, 0, 0.5], duty: 0.42 },
  { name: 'canter', speed: 8.6, rate: 1.75, stride: 4.9, down: [0.28, 0.56, 0, 0.28], duty: 0.32 },
  { name: 'gallop', speed: 14.8, rate: 2.3, stride: 6.4, down: [0.32, 0.44, 0, 0.1], duty: 0.22 },
];
const TOL = 0.03; // of a stride
const HOLD = 0.02; // m
const STRIDES = 10;
const DT = 1 / 60;

const rig = makeRig(HORSE);
const fract = (v: number): number => v - Math.floor(v);
/** The distance between two phases round the stride. */
const around = (a: number, b: number): number => Math.abs(fract(a - b + 0.5) - 0.5);
const cm = (m: number): string => (m * 100).toFixed(2);

interface Run {
  speed: number;
  /** ground height */
  ground: GroundFn;
  /** the body's tilt to that ground, as the game sets it */
  pitch: number;
  yaw?: number;
  lead?: number;
  dt?: (n: number) => number;
  plant?: boolean;
  scale?: number;
}
interface Seen {
  downs: FootEvent[][];
  ups: FootEvent[][];
  /** the farthest a planted sole was found from where it landed, m */
  hold: number;
  /** the most the leg lengthened and shortened, the farthest its top slid, the widest it splayed */
  kMax: number;
  kMin: number;
  slide: number;
  splay: number;
  gait: Gait;
}

/** Ride at one speed in a straight line: three strides to settle, then STRIDES strides measured. */
function ride(o: Run): Seen {
  const g = new Gait(rig, { plant: o.plant ?? true });
  if (o.lead) g.lead = o.lead;
  const yaw = o.yaw ?? 0;
  const sx = Math.sin(yaw), cz = Math.cos(yaw);
  const scale = o.scale ?? 1;
  const seen: Seen = { downs: [[], [], [], []], ups: [[], [], [], []], hold: 0, kMax: 1, kMin: 1, slide: 0, splay: 0, gait: g };
  const landed: (FootEvent | null)[] = [null, null, null, null];
  const p = [0, 0, 0];
  let x = 0, z = 0;
  const from = 3, to = from + STRIDES;
  for (let n = 0; g.phase < to + 0.7 && n < 100000; n++) {
    const dt = o.dt ? o.dt(n) : DT;
    const dist = o.speed * dt;
    x += sx * dist; z += cz * dist;
    g.step({ dt, x, y: o.ground(x, z), z, yaw, speed: o.speed, dist, turn: 0, ground: o.ground, pitch: o.pitch, scale });
    for (const e of g.events) {
      // the measured strides are those whose first footfall (the table's phase 0) falls in [from, to)
      landed[e.foot] = e.down ? { ...e } : null;
      const stride = Math.floor(e.phase - bookDown(g.gait - 1, g.lead)[e.foot] - (e.down ? 0 : BOOK[g.gait - 1].duty) + 1e-6);
      if (stride >= from && stride < to) (e.down ? seen.downs : seen.ups)[e.foot].push({ ...e });
    }
    if (g.phase < from || !g.plant) continue;
    for (let f = 0; f < 4; f++) {
      const at = landed[f];
      if (at) {
        g.sole(f, p);
        seen.hold = Math.max(seen.hold, Math.hypot(p[0] - at.x, p[1] - at.y, p[2] - at.z));
      }
      seen.kMax = Math.max(seen.kMax, g.pose[20 + f]);
      seen.kMin = Math.min(seen.kMin, g.pose[20 + f]);
      seen.slide = Math.max(seen.slide, Math.abs(g.pose[16 + f]));
      seen.splay = Math.max(seen.splay, Math.abs(g.pose[f * 4 + 3]));
    }
  }
  return seen;
}

/** The table's footfalls for a lead: phase of each foot, LF RF LH RH. */
function bookDown(gi: number, lead: number): number[] {
  const d = BOOK[gi].down;
  return lead < 0 && gi >= 2 ? [d[RF], d[LF], d[RH], d[LH]] : d.slice();
}

/** Check a run's footfalls against the book: order, phase and duty. Returns the worst errors. */
function judge(seen: Seen, gi: number, lead: number, label: string): { phase: number; duty: number } {
  const want = bookDown(gi, lead);
  let worstPhase = 0, worstDuty = 0;
  for (let f = 0; f < 4; f++) {
    assert.equal(seen.downs[f].length, STRIDES, `${label}: ${FOOT_NAMES[f]} came down ${seen.downs[f].length} times in ${STRIDES} strides`);
    assert.equal(seen.ups[f].length, STRIDES, `${label}: ${FOOT_NAMES[f]} went up ${seen.ups[f].length} times in ${STRIDES} strides`);
    for (let k = 0; k < STRIDES; k++) {
      const dn = seen.downs[f][k], up = seen.ups[f][k];
      worstPhase = Math.max(worstPhase, around(dn.phase, want[f]));
      worstDuty = Math.max(worstDuty, Math.abs(up.phase - dn.phase - BOOK[gi].duty));
    }
  }
  assert.ok(worstPhase <= TOL, `${label}: a foot came down ${worstPhase.toFixed(3)} of a stride from the table's phase`);
  assert.ok(worstDuty <= TOL, `${label}: duty is ${worstDuty.toFixed(3)} from the table's`);
  // the order: every stride's footfalls, sorted by when they happened, are the table's order (feet that land together in either order)
  const all = seen.downs.flat().sort((a, b) => a.phase - b.phase);
  const order = [0, 1, 2, 3].sort((a, b) => want[a] - want[b]);
  for (let k = 0; k < all.length; k++) {
    const slot = k % 4;
    const fits = order.filter((f) => want[f] === want[order[slot]]);
    assert.ok(fits.includes(all[k].foot), `${label}: footfall ${k} is ${FOOT_NAMES[all[k].foot]}, the table has ${fits.map((f) => FOOT_NAMES[f]).join(' or ')}`);
  }
  return { phase: worstPhase, duty: worstDuty };
}

// ---------------------------------------------------------------- the table is the book's

assert.equal(GAIT_TABLE.length, 4);
for (let i = 0; i < 4; i++) {
  const t = GAIT_TABLE[i], b = BOOK[i];
  assert.equal(t.name, b.name);
  assert.equal(t.speed, b.speed);
  assert.equal(t.rate, b.rate);
  assert.equal(t.stride, b.stride);
  assert.equal(t.duty, b.duty);
  assert.deepEqual([...t.down], b.down);
  // phase advances by distance over stride length, so at the table's speed the beat is the table's (to the book's rounding)
  assert.ok(Math.abs(b.speed / strideAt(b.speed) - b.rate) < 0.03, `${b.name}: ${(b.speed / strideAt(b.speed)).toFixed(3)} strides a second`);
}
assert.deepEqual([...SUSPENSION], [0.66, 1.0]);
// stride length is a straight blend between the table's speeds
assert.ok(Math.abs(strideAt((1.9 + 4.4) / 2) - 2.5) < 1e-9);
assert.ok(Math.abs(strideAt((4.4 + 8.6) / 2) - 3.95) < 1e-9);
assert.ok(Math.abs(strideAt((8.6 + 14.8) / 2) - 5.65) < 1e-9);
assert.equal(gaitNumber(0), 0);
assert.equal(gaitNumber(4.4), 2);
assert.equal(gaitNumber(14.8), 4);
// the left lead is the right lead's mirror; walk and trot have none
for (let g = 1; g <= 4; g++) {
  for (const [a, b] of [[LF, RF], [LH, RH]]) {
    assert.equal(footfall(g, -1, 1, a), g >= 3 ? footfall(g, 1, 1, b) : footfall(g, 1, 1, a));
    assert.equal(footfall(g, -1, 1, b), g >= 3 ? footfall(g, 1, 1, a) : footfall(g, 1, 1, b));
  }
}
console.log('ok   the table is 7.1\'s; stride length blends straight between its speeds; the left lead mirrors the right');

// ---------------------------------------------------------------- 7.1's check

const SLOPE = (15 * Math.PI) / 180;
const flat: GroundFn = () => 0;
const uphill: GroundFn = (_x, z) => z * Math.tan(SLOPE);
const grounds: Array<{ name: string; ground: GroundFn; pitch: number }> = [
  { name: 'flat', ground: flat, pitch: 0 },
  { name: '15 deg up', ground: uphill, pitch: SLOPE },
  { name: '15 deg down', ground: (_x, z) => -z * Math.tan(SLOPE), pitch: -SLOPE },
];
console.log('     gait    ground        lead   phase err  duty err  foot held   leg length    top slid  splay');
let worstHold = 0, longest = 1, farthest = 0;
for (let gi = 0; gi < 4; gi++) {
  for (const gr of grounds) {
    for (const lead of gi >= 2 ? [1, -1] : [1]) {
      const label = `${BOOK[gi].name}, ${gr.name}, ${lead > 0 ? 'right' : 'left'} lead`;
      const seen = ride({ speed: BOOK[gi].speed, ground: gr.ground, pitch: gr.pitch, lead });
      assert.equal(seen.gait.gait, gi + 1, `${label}: he is in gait ${seen.gait.gait}`);
      assert.equal(seen.gait.lead, lead);
      const err = judge(seen, gi, lead, label);
      assert.ok(seen.hold <= HOLD, `${label}: a planted foot was ${cm(seen.hold)} cm from where it landed`);
      worstHold = Math.max(worstHold, seen.hold);
      longest = Math.max(longest, seen.kMax);
      farthest = Math.max(farthest, seen.slide);
      console.log(`ok   ${BOOK[gi].name.padEnd(7)} ${gr.name.padEnd(13)} ${(lead > 0 ? 'right' : 'left').padEnd(6)} ${err.phase.toFixed(3).padStart(8)}  ${err.duty.toFixed(3).padStart(8)}  ${cm(seen.hold).padStart(6)} cm   ${seen.kMin.toFixed(3)}-${seen.kMax.toFixed(3)}   ${cm(seen.slide).padStart(5)} cm  ${((seen.splay * 180) / Math.PI).toFixed(1)} deg`);
    }
  }
}
assert.ok(longest <= LEG.kMax + 1e-6 && farthest <= LEG.slideMax + 1e-6);
console.log(`ok   ten strides of each gait on the flat and on a 15 degree slope, up and down: order and duty are the table's, and the worst planted foot is ${cm(worstHold)} cm from where it landed`);

// the same at another heading, at uneven frame times, and for a foal: nothing depends on the step or on facing north
{
  const jitter = (n: number): number => 1 / (40 + 80 * fract(Math.sin(n * 12.9898) * 43758.5453));
  for (let gi = 0; gi < 4; gi++) {
    const yaw = 2.2;
    const tilted: GroundFn = (x, z) => (x * Math.sin(yaw) + z * Math.cos(yaw)) * Math.tan(SLOPE);
    const a = ride({ speed: BOOK[gi].speed, ground: tilted, pitch: SLOPE, yaw, dt: jitter });
    judge(a, gi, 1, `${BOOK[gi].name}, uneven frames, heading 2.2`);
    assert.ok(a.hold <= HOLD, `${BOOK[gi].name}, uneven frames: a planted foot was ${cm(a.hold)} cm off`);
    const foal = ride({ speed: BOOK[gi].speed * 0.6, ground: flat, pitch: 0, scale: 0.6 });
    judge(foal, gi, 1, `${BOOK[gi].name}, a foal`);
    assert.ok(foal.hold <= HOLD * 0.6, `${BOOK[gi].name}, a foal: a planted foot was ${cm(foal.hold)} cm off`);
  }
  console.log('ok   the same at 40 to 120 frames a second on a slope at another heading, and for a foal at 0.6 of the size');
}

// ---------------------------------------------------------------- the gallop's still moment

{
  const g = new Gait(rig);
  let z = 0, checked = 0;
  for (let n = 0; g.phase < 9; n++) {
    const dist = 14.8 * DT;
    z += dist;
    g.step({ dt: DT, x: 0, y: 0, z, yaw: 0, speed: 14.8, dist, turn: 0 });
    if (g.phase < 3) continue;
    const ph = fract(g.phase);
    const anyDown = g.feet.some((F) => F.down);
    if (ph > SUSPENSION[0] + 0.04 && ph < SUSPENSION[1] - 0.04) { assert.ok(!anyDown && g.aloft, `a foot is down at phase ${ph.toFixed(2)} of the gallop`); checked++; }
    if (ph > 0.04 && ph < SUSPENSION[0] - 0.04) assert.ok(anyDown && !g.aloft, `no foot is down at phase ${ph.toFixed(2)} of the gallop`);
  }
  assert.ok(checked > 20);
  console.log('ok   at the gallop no foot is down from phase 0.66 to 1.0, and one is down at every other time');
}

// ---------------------------------------------------------------- phase goes by distance; a slow-down and a speed-up do not skate

/** Drive a speed curve; returns the worst planted-foot error, the drags, and whether phase kept to the ground covered. */
function drive(speedAt: (t: number) => number, secs: number, turnAt: (t: number) => number = () => 0, ground: GroundFn = flat): { hold: number; gait: Gait; phaseErr: number; flips: Array<{ aloft: boolean; gait: number }>; pops: number; number: number[] } {
  const g = new Gait(rig);
  let x = 0, z = 0, yaw = 0, want = 0, t = 0;
  const landed: (number[] | null)[] = [null, null, null, null];
  const p = [0, 0, 0];
  let hold = 0, pops = 0;
  const flips: Array<{ aloft: boolean; gait: number }> = [];
  const number: number[] = [];
  let last = new Float32Array(g.pose), before = last;
  for (let n = 0; t < secs; n++) {
    const sp = speedAt(t), turn = turnAt(t);
    const dist = Math.abs(sp) * DT;
    yaw += turn * DT;
    x += Math.sin(yaw) * sp * DT; z += Math.cos(yaw) * sp * DT;
    want += (Math.sign(sp) * dist) / strideAt(sp);
    const lead = g.lead, aloft = g.aloft, gaitWas = g.gait;
    g.step({ dt: DT, x, y: ground(x, z), z, yaw, speed: sp, dist, turn, ground });
    if (g.lead !== lead) flips.push({ aloft, gait: gaitWas });
    for (const e of g.events) landed[e.foot] = e.down ? [e.x, e.y, e.z] : null;
    for (let f = 0; f < 4; f++) {
      const at = landed[f];
      if (!at) continue;
      // a foot the leg could not hold is moved by the model (a drag); the test holds it to where it landed all the same
      g.sole(f, p);
      hold = Math.max(hold, Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]));
    }
    // the trunk does not jump: its bounce, pitch, flex and nod turn no sharper from one step to the next than a gallop's own curves (0.01)
    if (n > 1) for (let k = 24; k < 28; k++) pops = Math.max(pops, Math.abs(g.pose[k] - 2 * last[k] + before[k]));
    before = last;
    last = new Float32Array(g.pose);
    number.push(g.number);
    t += DT;
  }
  return { hold, gait: g, phaseErr: Math.abs(g.phase - want), flips, pops, number };
}

{
  // up through every gait at V1's 6.5 to 3.2 m/s2, a hold, then V1's braking (9.5 m/s2) to a stand
  const up = (t: number): number => Math.min(14.8, 5 * t);
  const curve = (t: number): number => (t < 5 ? up(t) : Math.max(0, 14.8 - 9.5 * (t - 5)));
  const r = drive(curve, 8);
  assert.ok(r.phaseErr < 1e-6, `phase is ${r.phaseErr} strides from the ground covered over the stride length`);
  assert.equal(r.gait.gait, 0);
  assert.ok(r.gait.feet.every((F) => F.down), 'he stands on four feet at the end');
  assert.ok(r.hold <= HOLD, `speeding up and pulling up: a planted foot was ${cm(r.hold)} cm from where it landed`);
  assert.ok(r.pops < 0.02, `the trunk jumped ${r.pops.toFixed(3)} in one step at a gait change`);
  assert.ok(r.pops > 0.005, 'the trunk moves at all');
  console.log(`ok   stand to gallop and back to a stand at V1's braking: phase is the ground covered over the stride length, the worst planted foot ${cm(r.hold)} cm, ${r.gait.earlyLifts} early steps`);
}

{
  // a gait change blends over one stride: the gait number slides from the trot's to the canter's over the stride after the change
  const g = new Gait(rig);
  let z = 0, at = -1, done = -1;
  for (let n = 0; n < 600; n++) {
    const sp = n < 240 ? 4.4 : 8.6;
    z += sp * DT;
    g.step({ dt: DT, x: 0, y: 0, z, yaw: 0, speed: sp, dist: sp * DT, turn: 0 });
    if (g.gait === 3 && at < 0) { at = g.phase; assert.ok(Math.abs(g.number - 2) < 0.05, 'the change starts from the trot'); }
    if (at >= 0 && done < 0 && g.number > 2.999) done = g.phase;
    if (at >= 0 && g.phase < at + 0.9) assert.ok(g.number < 2.999, 'the blend is not over before the stride is');
  }
  assert.ok(at > 0 && done > 0 && Math.abs(done - at - 1) < 0.08, `the blend took ${(done - at).toFixed(2)} strides`);
  console.log(`ok   a change of gait blends over one stride (${(done - at).toFixed(2)})`);
}

// ---------------------------------------------------------------- backing is the walk in reverse

{
  const g = new Gait(rig);
  let z = 0;
  const downs: FootEvent[] = [], ups: FootEvent[] = [];
  const landed: (FootEvent | null)[] = [null, null, null, null];
  const p = [0, 0, 0];
  let hold = 0;
  for (let n = 0; n < 60 * 14; n++) {
    const sp = -1.2;
    z += sp * DT;
    g.step({ dt: DT, x: 0, y: 0, z, yaw: 0, speed: sp, dist: Math.abs(sp) * DT, turn: 0 });
    for (const e of g.events) { landed[e.foot] = e.down ? { ...e } : null; if (g.phase < -2) (e.down ? downs : ups).push({ ...e }); }
    if (g.phase < -2) for (let f = 0; f < 4; f++) { const at = landed[f]; if (at) { g.sole(f, p); hold = Math.max(hold, Math.hypot(p[0] - at.x, p[1] - at.y, p[2] - at.z)); } }
  }
  assert.equal(g.gait, 1);
  assert.equal(g.dir, -1);
  assert.ok(g.phase < -5, 'phase runs back');
  // forward the feet come down LH, LF, RH, RF; backward, in time, they come down RF, RH, LF, LH
  const seq = downs.map((e) => FOOT_NAMES[e.foot]).join(' ');
  assert.ok(downs.length >= 16);
  const cycle = ['RF', 'RH', 'LF', 'LH'];
  const start = cycle.indexOf(FOOT_NAMES[downs[0].foot]);
  downs.forEach((e, k) => assert.equal(FOOT_NAMES[e.foot], cycle[(start + k) % 4], `backing footfalls: ${seq}`));
  // each foot comes down where, going forward, it would have left the ground, and stays the walk's duty
  for (const e of downs) {
    assert.ok(around(e.phase, GAIT_TABLE[0].down[e.foot] + 0.62) <= TOL, `backing: ${FOOT_NAMES[e.foot]} down at ${fract(e.phase).toFixed(3)}`);
    // going back, phase falls: the foot's next lift is the nearest one at a lower phase
    const up = ups.filter((u) => u.foot === e.foot && u.phase < e.phase).sort((x, y) => y.phase - x.phase)[0];
    if (up) assert.ok(Math.abs(e.phase - up.phase - 0.62) <= TOL, `backing: ${FOOT_NAMES[e.foot]} stayed down ${(e.phase - up.phase).toFixed(3)} of a stride`);
  }
  assert.ok(hold <= HOLD, `backing: a planted foot was ${cm(hold)} cm from where it landed`);
  console.log(`ok   backing is the walk in reverse: ${cycle.join(', ')}, duty 0.62, the worst planted foot ${cm(hold)} cm`);
}

// ---------------------------------------------------------------- the lead follows the turn, and changes only in the air

for (const sp of [8.6, 14.8]) {
  // a long left turn, then a long right turn
  const r = drive(() => sp, 12, (t) => (t < 1 ? 0 : t < 6 ? 0.5 : -0.5));
  assert.equal(r.flips.length, 2, `${r.flips.length} lead changes in a left turn then a right turn`);
  for (const f of r.flips) assert.ok(f.aloft, 'the lead changed with a foot on the ground');
  assert.equal(r.gait.lead, 1, 'a right turn ends on the right lead');
  assert.ok(r.hold <= HOLD, `turning at ${sp} m/s: a planted foot was ${cm(r.hold)} cm from where it landed`);
  const left = drive(() => sp, 5, (t) => (t < 1 ? 0 : 0.5));
  assert.equal(left.gait.lead, -1, 'a left turn takes the left lead');
  console.log(`ok   at ${sp} m/s the lead follows the turn and changes only while no foot is down (worst planted foot in the turn ${cm(r.hold)} cm)`);
}
{
  // walk and trot have no lead to show: turning does not change the footfalls
  const r = drive(() => 4.4, 6, () => 0.6);
  assert.ok(r.hold <= HOLD, `turning at the trot: a planted foot was ${cm(r.hold)} cm from where it landed`);
  // turning on the spot: he steps round, a diagonal pair at a time, and no foot is dragged far
  const spin = drive(() => 0, 6, () => 1.2);
  assert.ok(spin.hold <= HOLD, `turning on the spot: a planted foot was ${cm(spin.hold)} cm from where it landed`);
  console.log(`ok   a turn at the trot (${cm(r.hold)} cm) and a turn on the spot (${cm(spin.hold)} cm) keep their planted feet`);
}

// ---------------------------------------------------------------- a jump, a rear, a move from far off

{
  const g = new Gait(rig);
  let z = 0;
  const step = (air: boolean, rear: number, y = 0): FootEvent[] => {
    z += 8.6 * DT;
    g.step({ dt: DT, x: 0, y, z, yaw: 0, speed: 8.6, dist: 8.6 * DT, turn: 0, air, rear, time: z });
    return g.events.map((e) => ({ ...e }));
  };
  for (let n = 0; n < 120; n++) step(false, 0);
  let ups = 0;
  for (let n = 0; n < 30; n++) { const ev = step(true, 0.3, 0.5); ups += ev.filter((e) => !e.down).length; assert.ok(ev.every((e) => !e.down), 'no foot comes down in the air'); }
  assert.ok(g.feet.every((F) => !F.down) && g.aloft, 'every foot is off the ground in a jump');
  const land = step(false, 0);
  assert.ok(land.length > 0 && land.every((e) => e.down && e.landing), 'the feet that meet the ground after a jump are marked as a landing');
  for (let n = 0; n < 120; n++) step(false, 0);
  // a rear takes the fore feet off the ground and leaves the hind feet planted
  for (let n = 0; n < 30; n++) g.step({ dt: DT, x: 0, y: 0, z, yaw: 0, speed: 0, dist: 0, turn: 0, rear: 0.9, time: n * DT });
  assert.ok(!g.feet[LF].down && !g.feet[RF].down && g.feet[LH].down && g.feet[RH].down, 'a rear: fore feet up, hind feet down');
  for (let n = 0; n < 60; n++) g.step({ dt: DT, x: 0, y: 0, z, yaw: 0, speed: 0, dist: 0, turn: 0, rear: 0, time: n * DT });
  assert.ok(g.feet.every((F) => F.down), 'he comes back down on four feet');
  // moved from far off: his feet are under him, and no footfall is made of it
  g.step({ dt: DT, x: 300, y: 2, z: -40, yaw: 1, speed: 0, dist: 0, turn: 0 });
  g.warp();
  g.step({ dt: DT, x: 300, y: 2, z: -40, yaw: 1, speed: 0, dist: 0, turn: 0 });
  assert.equal(g.events.length, 0);
  const p = [0, 0, 0];
  for (let f = 0; f < 4; f++) { g.sole(f, p); assert.ok(Math.hypot(p[0] - 300, p[2] + 40) < 1.2 && Math.abs(p[1] - 2) < 0.01, 'his feet are under him'); }
  console.log('ok   a jump lets go of every foot and marks the landing; a rear lifts the fore feet only; a horse moved from far off has his feet under him');
}

// ---------------------------------------------------------------- the herd's cheap way keeps the same footfalls

{
  for (let gi = 0; gi < 4; gi++) {
    const seen = ride({ speed: BOOK[gi].speed, ground: flat, pitch: 0, plant: false });
    judge(seen, gi, 1, `${BOOK[gi].name}, the herd's way`);
  }
  console.log('ok   the herd, which takes its pose from the table alone, makes the same footfalls');
}

console.log(`\ngait: the leg lengthens to at most ${longest.toFixed(3)} of itself and its top slides at most ${cm(farthest)} cm (limits ${LEG.kMax}, ${cm(LEG.slideMax)} cm)`);
