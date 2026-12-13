// The gait model (docs/V2-BUILD.md 7.1): the one stride clock every horse
// keeps. The rider's steed, the riders' and the red riders' horses, the ghost
// host's, the Khan's and the wild herd all stride by this module, and nothing
// else in src/ advances a horse's stride (tests/gait-clock.test.ts searches).
//
// What it does, each step:
//   - Phase follows the ground. It advances by the distance covered divided by
//     the stride length at that speed, so a horse that slows takes a shorter
//     stride and his feet do not skate. Backing is the walk run in reverse.
//   - Each foot keeps the table's schedule (when it comes down, how long it
//     stays). A foot coming down or going up is an event with its place in
//     the world. The hoof sound and the dust are made from those events and
//     the music takes its beat from them; the hands' bob and the rider's
//     seat read the phase; the pressed grass will read the events.
//   - The pose comes from a table of 32 poses a stride for each gait and
//     lead. The first table is V1's own motion, baked below (bake): V1's
//     swing (eased beside the body, with V1's fold of knee, hock and
//     fetlock) and V1's trunk bounce, pitch, flex and nod, set on the
//     table's footfalls. The bake-off's winner replaces it.
//   - A planted foot is held on its ground point by the leg (solveLeg), not
//     by the table. V1's leg is shorter than the table's stance (1.03 m of
//     leg under 1.24 to 1.57 m of ground), so the leg is given three things
//     V1's rig did not have: the top of the leg slides along the trunk, the
//     leg splays at the hip, and it lengthens (LEG.kMax). The body of order
//     2.7 has a shoulder blade and a pastern for this.
//   - A change of gait or lead blends the pose over one stride. The lead
//     follows the turn and changes only while no foot is down.
//
// Two ways to use it. A horse seen close (plant: true) gets the leg solve
// and feet that stay where they land. The herd (plant: false) is cheap: its
// pose is looked up from the stride phase and nothing more.
//
// No imports: this file runs under plain node (tests/gait.test.ts).

// ---------------------------------------------------------------- the table

/** Feet, in the order V1's rig numbers its legs: +x is the horse's left. */
export const LF = 0;
export const RF = 1;
export const LH = 2;
export const RH = 3;
export const FOOT_NAMES = ['LF', 'RF', 'LH', 'RH'] as const;

export interface GaitRow {
  name: 'walk' | 'trot' | 'canter' | 'gallop';
  /** m/s (V1's speeds) */
  speed: number;
  /** strides a second at that speed */
  rate: number;
  /** stride length, m */
  stride: number;
  /** the phase at which each foot comes down, LF RF LH RH, on the right lead */
  down: readonly [number, number, number, number];
  /** the share of the stride a foot stays down */
  duty: number;
}

/** 7.1's table. Canter and gallop are on the right lead; the left lead mirrors them. */
export const GAIT_TABLE: readonly GaitRow[] = [
  { name: 'walk', speed: 1.9, rate: 0.95, stride: 2.0, down: [0.25, 0.75, 0, 0.5], duty: 0.62 },
  { name: 'trot', speed: 4.4, rate: 1.45, stride: 3.0, down: [0.5, 0, 0, 0.5], duty: 0.42 },
  { name: 'canter', speed: 8.6, rate: 1.75, stride: 4.9, down: [0.28, 0.56, 0, 0.28], duty: 0.32 },
  { name: 'gallop', speed: 14.8, rate: 2.3, stride: 6.4, down: [0.32, 0.44, 0, 0.1], duty: 0.22 },
];
/** Gait numbers: 0 stand, 1 walk, 2 trot, 3 canter, 4 gallop. */
export const GAIT_NAMES = ['stand', 'walk', 'trot', 'canter', 'gallop'] as const;
/** The gallop's still moment: no foot is down from here to the end of the stride. */
export const SUSPENSION = [0.66, 1.0] as const;

/** Poses a stride in the pose table. */
export const POSES = 32;
/** Numbers in a pose: four legs of (hip, knee, hoof, splay), four slides, four stretches, then bounce, pitch, flex, nod. */
export const POSE_SIZE = 28;

/** Below this speed (m/s, at scale 1) he stands. */
const STAND = 0.05;
/** A gait is taken going up past UP[g] and left going down past DOWN[g - 1] (m/s). */
const UP = [STAND, 3.4, 6.9, 12.3];
const DOWN = [0.03, 2.9, 6.1, 11.1];
/** At a crawl the walk's stride shortens to this share of itself. */
const SLOW_STRIDE = 0.6;
/** The lead follows a turn faster than this, rad/s. */
const LEAD_TURN = 0.25;
/** Standing: a foot farther than this from under him steps back there, m; a step takes this long, s. */
const COMFORT = 0.24;
const SETTLE = 0.24;
/** No swing takes longer than this, s (a horse at a crawl does not hang a foot in the air). */
const MAX_SWING = 0.75;
/** A step taken early because the leg ran out (a tight turn), s. */
const QUICK = 0.2;

const MIRROR = [RF, LF, RH, LH];
const DIAGONAL = [RH, LH, RF, LF];
const TAU = Math.PI * 2;

const fract = (v: number): number => v - Math.floor(v);
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const sstep = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Stride length (m, at scale 1) at a ground speed (m/s, at scale 1): a straight blend between the table's speeds. */
export function strideAt(speed: number): number {
  const T = GAIT_TABLE;
  const v = Math.abs(speed);
  if (v <= T[0].speed) return T[0].stride * mix(SLOW_STRIDE, 1, v / T[0].speed);
  for (let i = 0; i < 3; i++) {
    if (v <= T[i + 1].speed) return mix(T[i].stride, T[i + 1].stride, (v - T[i].speed) / (T[i + 1].speed - T[i].speed));
  }
  // past the gallop he reaches farther, at the gallop's beat
  return (T[3].stride * v) / T[3].speed;
}

/** The gait for a ground speed (m/s, at scale 1), given the gait he is in (so it does not flutter at a boundary). */
export function gaitAt(speed: number, now = 0): number {
  const v = Math.abs(speed);
  let g = now;
  while (g < 4 && v > UP[g]) g++;
  while (g > 0 && v < DOWN[g - 1]) g--;
  return g;
}

/** A plain number for a speed, 0 stand .. 4 gallop, whole at the table's speeds (how hard hair streams, how far he leans). */
export function gaitNumber(speed: number): number {
  const T = GAIT_TABLE;
  const v = Math.abs(speed);
  if (v < STAND) return 0;
  if (v < T[0].speed) return v / T[0].speed;
  for (let i = 0; i < 3; i++) if (v < T[i + 1].speed) return i + 1 + (v - T[i].speed) / (T[i + 1].speed - T[i].speed);
  return 4;
}

/**
 * The phase at which foot f comes down: gait 1..4, lead 1 right or -1 left,
 * dir 1 forward or -1 backing (the walk run in reverse: a foot comes down
 * where, going forward, it would have left the ground).
 */
export function footfall(gait: number, lead: number, dir: number, f: number): number {
  const row = GAIT_TABLE[gait - 1];
  const o = row.down[lead < 0 && gait >= 3 ? MIRROR[f] : f];
  return dir < 0 ? fract(-(o + row.duty)) : o;
}

// ---------------------------------------------------------------- the rig

/** One leg of the body the model moves, in the body's own space (m): +z forward, +x his left, y up. */
export interface LegRig {
  hind: boolean;
  x: number;
  hipY: number;
  hipZ: number;
  kneeY: number;
  kneeZ: number;
  fetY: number;
  fetZ: number;
  /** the point of the hoof that stands on the ground */
  soleY: number;
  soleZ: number;
  /** where the leg sits along the spine, -1 croup .. 1 chest (the trunk's flex turns it) */
  sc: number;
  /** the middle of a stance, along the body */
  centre: number;
  // derived
  l2: number;
  /** hip to fetlock at rest */
  w0y: number;
  w0z: number;
  d0: number;
  /** hip to fetlock with the leg straight, and the knee angle that makes it so */
  dMax: number;
  bs: number;
  /** which way the knee folds: the knee angle that shortens the leg has this sign */
  bend: number;
}

/**
 * A gait's motion taken from a source outside this file (the bake-off, order 2.8: gaits from a free motion library or
 * read from film, fitted to this body by tools/horse/motion/): the trunk over the stride and each foot's swing. The
 * table's footfalls stay the table's; the source gives what happens between them.
 */
export interface GaitSource {
  /** the trunk at even phases of the stride, phase 0 the stride's start (LH down): bounce m, pitch rad (nose up), flex rad, nod (the pose's nod) */
  bounce: number[];
  pitch: number[];
  flex: number[];
  nod: number[];
  /**
   * each foot's swing, LF RF LH RH, at even shares of it from lift-off to landing: the sole's height over the ground
   * (m), the share of the way from where it left to where it lands, the hoof's turn (rad, the toe forward positive),
   * and the fold (rad) of the knee (a fore leg) or the hock (a hind leg) past the leg's own
   */
  swing: { h: number[]; p: number[]; th: number[]; fold: number[] }[];
}

/**
 * The second derivatives of a cubic spline through even points (a periodic one round a stride, `loop`; else a
 * swing's, which sets off as it may and comes to rest at its end, as a hoof lands): a curve read through them turns
 * with no corner and no jolt at a point (its slope and its bend both run on through it). Kept per curve.
 */
const BENDS = new WeakMap<object, Float64Array>();
function bends(c: ArrayLike<number>, loop: boolean, stride = 1, at = 0, n = c.length): Float64Array {
  const m = new Float64Array(n), r = new Float64Array(n);
  const y = (i: number): number => c[at + i * stride];
  for (let i = 0; i < n; i++) {
    if (!loop && (i === 0 || i === n - 1)) continue;
    r[i] = 6 * (y((i + 1) % n) - 2 * y(i) + y((i + n - 1) % n));
  }
  // M[i-1] + 4 M[i] + M[i+1] = r[i]: strongly diagonal, so it settles by sweeps (each halves what is left)
  // (a swing's end: still, 2 M[n-1] + M[n-2] = -6 (y[n-1] - y[n-2]))
  for (let k = 0; k < 60; k++) {
    for (let i = 0; i < n; i++) {
      if (!loop && i === 0) continue;
      if (!loop && i === n - 1) m[i] = (-6 * (y(i) - y(i - 1)) - m[i - 1]) / 2;
      else m[i] = (r[i] - m[(i + n - 1) % n] - m[(i + 1) % n]) / 4;
    }
  }
  return m;
}
/** The spline between points b and c (with their bends mb, mc), w of the way. */
function spline(b: number, c: number, mb: number, mc: number, w: number): number {
  const v = 1 - w;
  return v * b + w * c + ((v * v * v - v) * mb + (w * w * w - w) * mc) / 6;
}

/**
 * A curve at even steps over 0..1 (or round a stride, `loop`), at t: a smooth curve through the points (a cubic
 * spline), so a joint read from it turns with no corner and no jolt at a point.
 */
export function curveAt(c: readonly number[], t: number, loop = false): number {
  const n = c.length;
  if (n < 2) return c[0] ?? 0;
  let m = BENDS.get(c);
  if (!m) BENDS.set(c, (m = bends(c, loop)));
  if (loop) {
    const x = fract(t) * n;
    const i = Math.floor(x) % n, j = (i + 1) % n;
    return spline(c[i], c[j], m[i], m[j], x - Math.floor(x));
  }
  const x = clamp(t, 0, 1) * (n - 1);
  const i = Math.min(n - 2, Math.floor(x));
  return spline(c[i], c[i + 1], m[i], m[i + 1], x - i);
}

/** Sources for whole gait numbers (1 walk .. 4 gallop); a rig made after one is set bakes it. */
const SOURCES: (GaitSource | null)[] = [null, null, null, null, null];
/** Take a gait's motion from a source (null: V1's motion again). Rigs made from now on stride by it. */
export function setGaitSource(gait: number, src: GaitSource | null): void {
  SOURCES[gait] = src;
}

export interface GaitRig {
  /** the source each gait's motion was baked from, or null for V1's */
  src: (GaitSource | null)[];
  legs: LegRig[];
  /** the height the trunk pitches and flexes about */
  bodyY: number;
  /** pivots of a rear (about the hind feet) and a buck (about the fore feet): y, z */
  rearY: number;
  rearZ: number;
  buckY: number;
  buckZ: number;
  /** the pose table: [gait 0..4][0 right lead, 1 left] -> POSES poses of POSE_SIZE numbers */
  table: Float32Array[][];
}

/** What the leg solve may do that V1's rig could not. */
export const LEG = {
  /** the top of the leg slides along the trunk by this share of the hoof's reach, to at most slideMax m */
  slide: 0.4,
  slideMax: 0.34,
  /** the leg lengthens to at most this, and under load shortens to this, before the knee gives */
  kMax: 1.17,
  kMin: 0.9,
  /** splay at the hip, rad */
  splayMax: 0.5,
};

interface LegJoints {
  x: number;
  hip: readonly [number, number];
  knee: readonly [number, number];
  fet: readonly [number, number];
  hoof: readonly [number, number];
}
/** The part of a body's description the model needs (src/actors/quadruped.ts QuadSpec has it). */
export interface RigSpec {
  front: LegJoints;
  hind: LegJoints;
  spine: readonly { z: number }[];
}

const angOf = (y: number, z: number): number => Math.atan2(z, -y);
const wrapPi = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

function legRig(j: LegJoints, side: number, hind: boolean, half: number): LegRig {
  const hipY = j.hip[0], hipZ = j.hip[1], kneeY = j.knee[0], kneeZ = j.knee[1], fetY = j.fet[0], fetZ = j.fet[1];
  // the sole: the hoof's ground ring in V1's mesh sits 12 mm ahead of the hoof joint, on the ground
  const soleY = j.hoof[0], soleZ = j.hoof[1] + 0.012;
  const l1 = Math.hypot(kneeY - hipY, kneeZ - hipZ);
  const l2 = Math.hypot(fetY - kneeY, fetZ - kneeZ);
  const w0y = fetY - hipY, w0z = fetZ - hipZ;
  const turn = wrapPi(angOf(fetY - kneeY, fetZ - kneeZ) - angOf(hipY - kneeY, hipZ - kneeZ));
  const bend = turn > 0 ? -1 : 1;
  const th0 = Math.abs(turn);
  return {
    hind, x: side * j.x, hipY, hipZ, kneeY, kneeZ, fetY, fetZ, soleY, soleZ,
    sc: clamp(hipZ / half, -1, 1),
    // a fore foot's stance is centred under its shoulder; a hind foot's a hand ahead of where it stands
    centre: hind ? soleZ + 0.1 : soleZ - 0.03,
    l2, w0y, w0z, d0: Math.hypot(w0y, w0z), dMax: l1 + l2, bs: -bend * (Math.PI - th0), bend,
  };
}

/** The rig of a body, with its pose table baked. */
export function makeRig(spec: RigSpec): GaitRig {
  const half = spec.spine[spec.spine.length - 1].z;
  const F = spec.front, H = spec.hind;
  const rig: GaitRig = {
    src: SOURCES.slice(),
    legs: [legRig(F, 1, false, half), legRig(F, -1, false, half), legRig(H, 1, true, half), legRig(H, -1, true, half)],
    bodyY: (F.hip[0] + H.hip[0]) * 0.5 + 0.08,
    rearY: H.hip[0] * 0.5, rearZ: H.hip[1], buckY: F.hip[0] * 0.5, buckZ: F.hip[1],
    table: [],
  };
  bake(rig);
  return rig;
}

// ---------------------------------------------------------------- leg and trunk arithmetic
// The same arithmetic as the vertex shader's posed path (quadruped.ts,
// QUAD_VERT_CORE under QUAD_POSED), in the same order. rX(a) turns a point
// about the x axis so that a leg hanging down swings forward for a > 0.

const _v = [0, 0, 0];
function rX(p: number[], py: number, pz: number, a: number): void {
  const c = Math.cos(a), s = Math.sin(a);
  const dy = p[1] - py, dz = p[2] - pz;
  p[1] = py + dy * c + dz * s;
  p[2] = pz - dy * s + dz * c;
}
function rZ(p: number[], px: number, py: number, a: number): void {
  const c = Math.cos(a), s = Math.sin(a);
  const dx = p[0] - px, dy = p[1] - py;
  p[0] = px + dx * c - dy * s;
  p[1] = py + dx * s + dy * c;
}

/** The sole of leg L under pose numbers (hip a, knee b, hoof c, splay, slide, stretch k), in leg space. */
function legSole(L: LegRig, a: number, b: number, c: number, splay: number, slide: number, k: number, out: number[]): number[] {
  out[0] = L.x; out[1] = L.soleY; out[2] = L.soleZ;
  rX(out, L.fetY, L.fetZ, c);
  rX(out, L.kneeY, L.kneeZ, b);
  out[1] += (k - 1) * L.w0y;
  rX(out, L.hipY, L.hipZ, a);
  rZ(out, L.x, L.hipY, splay);
  out[2] += slide;
  return out;
}

/** The trunk's turn of a leg about x: flex at its end of the spine, pitch, and a rear or buck. */
function trunkAngle(L: LegRig, pitch: number, flex: number, rear: number): number {
  return (L.sc < 0 ? flex * -L.sc : -flex * 0.5 * L.sc) + pitch + (rear > 0 ? rear * 0.82 : rear * 0.5);
}
/** Leg space to the body's space: the trunk's flex, pitch, bounce, rear and lean, as the shader applies them. */
function trunkFwd(R: GaitRig, L: LegRig, bounce: number, pitch: number, flex: number, rear: number, roll: number, p: number[]): void {
  rX(p, R.bodyY, 0, L.sc < 0 ? flex * -L.sc : -flex * 0.5 * L.sc);
  rX(p, R.bodyY, 0, pitch);
  p[1] += bounce;
  if (rear > 0) rX(p, R.rearY, R.rearZ, rear * 0.82);
  else if (rear < 0) rX(p, R.buckY, R.buckZ, rear * 0.5);
  rZ(p, 0, 0, roll);
}
function trunkInv(R: GaitRig, L: LegRig, bounce: number, pitch: number, flex: number, rear: number, roll: number, p: number[]): void {
  rZ(p, 0, 0, -roll);
  if (rear > 0) rX(p, R.rearY, R.rearZ, -rear * 0.82);
  else if (rear < 0) rX(p, R.buckY, R.buckZ, -rear * 0.5);
  p[1] -= bounce;
  rX(p, R.bodyY, 0, -pitch);
  rX(p, R.bodyY, 0, -(L.sc < 0 ? flex * -L.sc : -flex * 0.5 * L.sc));
}

/** The knee angle that puts the fetlock D from the hip when the leg is shortened by lift (the hip, in effect, that much lower). */
function kneeFor(L: LegRig, D: number, lift: number): number {
  const hy = L.hipY - lift - L.kneeY, hz = L.hipZ - L.kneeZ;
  const l1 = Math.hypot(hy, hz);
  const th0 = Math.abs(wrapPi(angOf(L.fetY - L.kneeY, L.fetZ - L.kneeZ) - angOf(hy, hz)));
  const th = Math.acos(clamp((l1 * l1 + L.l2 * L.l2 - D * D) / (2 * l1 * L.l2), -1, 1));
  return L.bend * (th0 - th);
}

/**
 * Solve leg L so its sole stands at (tx, ty, tz) in leg space with the hoof
 * turned theta about x. strut 1: a leg carrying weight, which lengthens and
 * shortens before its knee gives; 0: a leg in the air, which folds. Writes
 * hip, knee, hoof, splay at o, slide at 16 + f, stretch at 20 + f of pose.
 */
function solveLeg(L: LegRig, f: number, tx: number, ty: number, tz: number, theta: number, strut: number, pose: Float32Array): void {
  const slide = clamp(LEG.slide * (tz - L.centre), -LEG.slideMax, LEG.slideMax);
  const ry0 = L.soleY - L.fetY, rz0 = L.soleZ - L.fetZ;
  const ct = Math.cos(theta), st = Math.sin(theta);
  const ry = ry0 * ct + rz0 * st, rz = -ry0 * st + rz0 * ct;
  // the leg works in one plane, which the splay swings about the hip to hold the sole; in that plane the fetlock
  // sits over a hoof turned theta
  const ex = tx - L.x, ey = ty - L.hipY;
  const splay = clamp(Math.atan2(ex, -ey), -LEG.splayMax, LEG.splayMax);
  const y1 = -Math.hypot(ex, ey) - ry;
  const dz = tz - rz - slide - L.hipZ;
  const D = Math.hypot(y1, dz);
  let b = 0, k = 1;
  if (D >= L.d0) {
    if (D <= L.dMax) b = kneeFor(L, D, 0);
    else {
      // straight, and longer
      b = L.bs;
      _v[0] = 0; _v[1] = L.fetY; _v[2] = L.fetZ;
      rX(_v, L.kneeY, L.kneeZ, b);
      const vz = _v[2] - L.hipZ;
      k = Math.min(LEG.kMax, 1 + (-Math.sqrt(Math.max(0, D * D - vz * vz)) - (_v[1] - L.hipY)) / L.w0y);
    }
  } else {
    const kMin = mix(1, LEG.kMin, strut);
    k = 1 + (-Math.sqrt(Math.max(0, D * D - L.w0z * L.w0z)) - L.w0y) / L.w0y;
    if (k < kMin) {
      k = kMin;
      b = kneeFor(L, D, (k - 1) * L.w0y);
    }
  }
  _v[0] = 0; _v[1] = L.fetY; _v[2] = L.fetZ;
  rX(_v, L.kneeY, L.kneeZ, b);
  const a = wrapPi(angOf(y1, dz) - angOf(_v[1] + (k - 1) * L.w0y - L.hipY, _v[2] - L.hipZ));
  const o = f * 4;
  pose[o] = a;
  pose[o + 1] = b;
  pose[o + 2] = theta - a - b;
  pose[o + 3] = splay;
  pose[16 + f] = slide;
  pose[20 + f] = k;
}

// ---------------------------------------------------------------- the first pose table: V1's motion

/** V1's fold of the leg in the swing, rad, by gait (quadruped.ts PAR, third column). */
const V1_FOLD = [0, 0.55, 0.85, 1.05, 1.35];
/**
 * V1's trunk curves were written against V1's footfalls. Each gait's curves
 * are slid by this much of a stride so they keep their place against the
 * table's: the top of the bounce in the middle of the suspension, the nose
 * down over the fore feet. The rider's seat reads the same slid phase.
 */
const V1_SHIFT = [0, 0, 0.04, 0.01, 0.12];

/** V1's swing at u of the way through it: how high the fold lifts the sole (m) and how far it turns the hoof (rad). */
function v1Swing(L: LegRig, gait: number, u: number, out: { h: number; th: number }): void {
  const lift = Math.sin(Math.PI * u) * V1_FOLD[gait];
  const a = lift * (L.hind ? 0.26 : 0.12);
  const b = lift * (L.hind ? 0.9 : -1);
  const c = -lift * (L.hind ? 0.95 : 0.75);
  legSole(L, a, b, c, 0, 0, 1, _v);
  out.h = Math.max(0, _v[1] - L.soleY);
  out.th = a + b + c;
}

/** V1's trunk at a whole gait number and a stride phase: bounce (m), pitch, flex, nod (rad). */
function v1Trunk(gait: number, phase: number, out: Float32Array, o: number): void {
  const g = gait;
  const p2 = phase * TAU;
  const wWalk = sstep(0.2, 1, g) * (1 - sstep(1.4, 2, g));
  const wTrot = sstep(1.3, 2, g) * (1 - sstep(2.2, 3, g));
  const wGal = sstep(2.2, 3.2, g);
  const amp = mix(0.045, 0.075, sstep(3, 4, g));
  out[o] = wWalk * 0.012 * Math.sin(p2 * 2) + wTrot * 0.04 * Math.sin(p2 * 2 + 0.6) + wGal * amp * Math.cos(p2 - 5.97);
  out[o + 1] = wGal * amp * Math.cos(p2 - 0.63);
  out[o + 2] = sstep(2.6, 4, g) * 0.17 * Math.cos(p2 - 5.78);
  out[o + 3] = wWalk * 0.05 * Math.sin(p2 * 2) + wGal * 0.13 * Math.cos(p2 - 3.4);
}

/**
 * V1's rear, buck and death, laid over a leg's hip, knee and hoof angles as
 * V1's shader laid them over its own: a rear tucks the fore legs and paws,
 * a buck kicks the hind legs out, death folds all four.
 */
function overlay(L: LegRig, f: number, time: number, rear: number, dead: number, abc: number[]): void {
  const rUp = Math.max(rear, 0), rDn = Math.max(-rear, 0);
  if (!L.hind) {
    const paw = Math.sin(time * 9 + f * 2) * 0.3;
    abc[0] += rUp * (0.55 + paw * 0.4) - rDn * 0.25;
    abc[1] -= rUp * (1.5 + paw);
    abc[2] -= rUp * 0.6;
  } else {
    abc[0] -= rUp * 0.5 + rDn * 0.85;
    abc[1] += rUp * 0.35 - rDn * 0.3;
  }
  abc[0] = mix(abc[0], L.hind ? -0.35 : 0.5, dead);
  abc[1] = mix(abc[1], L.hind ? 0.7 : -0.9, dead);
}

/** A leg in the air is a strut only as it leaves the ground and as it comes back to it. */
const strutIn = (u: number): number => 1 - sstep(0, 0.15, u) * (1 - sstep(0.85, 1, u));
const ease = (u: number): number => u * u * (3 - 2 * u);

const _sw = { h: 0, th: 0 };
const _m = [0, 0, 0];

/**
 * Bake V1's motion into the pose table, on the table's footfalls: at each of
 * POSES phases of a stride at the gait's own speed on flat ground, the trunk
 * from V1's curves and each leg solved to where its sole is: on its ground
 * point through the stance, and through the swing on V1's eased path from
 * where it left the ground to where it comes down, lifted and turned by V1's
 * fold.
 */
function bake(R: GaitRig): void {
  const zero = new Float32Array(POSES * POSE_SIZE);
  for (let k = 0; k < POSES; k++) for (let f = 0; f < 4; f++) zero[k * POSE_SIZE + 20 + f] = 1;
  R.table = [[zero, zero]];
  for (let g = 1; g <= 4; g++) {
    const row = GAIT_TABLE[g - 1];
    const d = row.duty, S = row.stride;
    const src = R.src[g];
    const leads: Float32Array[] = [];
    for (const lead of [1, -1]) {
      if (lead < 0 && g < 3) { leads.push(leads[0]); continue; }
      const t = new Float32Array(POSES * POSE_SIZE);
      for (let k = 0; k < POSES; k++) {
        const ph = k / POSES;
        const o = k * POSE_SIZE;
        if (src) {
          // the source's trunk (on the left lead the same, the feet mirrored)
          t[o + 24] = curveAt(src.bounce, ph, true);
          t[o + 25] = curveAt(src.pitch, ph, true);
          t[o + 26] = curveAt(src.flex, ph, true);
          t[o + 27] = curveAt(src.nod, ph, true);
        } else v1Trunk(g, ph + V1_SHIFT[g], t, o + 24);
        const bounce = t[o + 24], pitch = t[o + 25], flex = t[o + 26];
        for (let f = 0; f < 4; f++) {
          const L = R.legs[f];
          const psi = fract(ph - footfall(g, lead, 1, f));
          let z: number, h = 0, th = 0, strut = 1;
          if (psi < d) z = L.centre + (d / 2 - psi) * S;
          else {
            const u = (psi - d) / (1 - d);
            if (src) {
              const sw = src.swing[lead < 0 && g >= 3 ? MIRROR[f] : f];
              h = curveAt(sw.h, u); th = curveAt(sw.th, u);
            } else {
              v1Swing(L, g, u, _sw);
              h = _sw.h; th = _sw.th;
            }
            strut = strutIn(u);
            z = mix(L.centre - (d / 2) * S, L.centre + (d / 2) * S, progress(R, g, lead, f, u));
          }
          _m[0] = L.x; _m[1] = L.soleY + h; _m[2] = z;
          trunkInv(R, L, bounce, pitch, flex, 0, 0, _m);
          solveLeg(L, f, _m[0], _m[1], _m[2], th - trunkAngle(L, pitch, flex, 0), strut, t.subarray(o, o + POSE_SIZE));
        }
      }
      leads.push(t);
    }
    R.table.push(leads);
  }
}

/**
 * How far along its swing, from where it left the ground to where it lands, foot f is at u of the way through it in
 * time: the source's own share, or V1's easing.
 */
function progress(R: GaitRig, g: number, lead: number, f: number, u: number): number {
  const src = g > 0 ? R.src[g] : null;
  if (!src) return ease(u);
  return curveAt(src.swing[lead < 0 && g >= 3 ? MIRROR[f] : f].p, u);
}

/** The table's pose for a gait and lead at a stride phase, between its two nearest poses. */
function lookup(R: GaitRig, gait: number, lead: number, phase: number, out: Float32Array): void {
  const t = R.table[gait][lead < 0 ? 1 : 0];
  const x = fract(phase) * POSES;
  const i0 = Math.floor(x) % POSES;
  const w = x - Math.floor(x);
  // between the table's poses, a smooth curve through them round the stride (no corner or jolt in any joint's turn)
  let m = BENDS.get(t);
  if (!m) {
    m = new Float64Array(POSES * POSE_SIZE);
    for (let i = 0; i < POSE_SIZE; i++) {
      const col = bends(t, true, POSE_SIZE, i, POSES);
      for (let k = 0; k < POSES; k++) m[k * POSE_SIZE + i] = col[k];
    }
    BENDS.set(t, m);
  }
  const b = i0 * POSE_SIZE, c = ((i0 + 1) % POSES) * POSE_SIZE;
  for (let i = 0; i < POSE_SIZE; i++) out[i] = spline(t[b + i], t[c + i], m[b + i], m[c + i], w);
}

// ---------------------------------------------------------------- the model

export type GroundFn = (x: number, z: number) => number;

export interface FootEvent {
  /** LF 0, RF 1, LH 2, RH 3 */
  foot: number;
  /** true: the foot came down; false: it left the ground */
  down: boolean;
  /** its place in the world */
  x: number;
  y: number;
  z: number;
  /** the stride phase at which it happened (strides, not wrapped) */
  phase: number;
  /** the gait he was in: 0 stand .. 4 gallop */
  gait: number;
  /** he came down from a jump on it */
  landing: boolean;
}

export interface GaitIn {
  dt: number;
  /** his place: the ground point under his middle, as he is drawn */
  x: number;
  y: number;
  z: number;
  /** heading, rad: he faces (sin yaw, cos yaw) */
  yaw: number;
  /** signed ground speed along the heading, m/s */
  speed: number;
  /** ground covered this step, m (not speed times dt: a horse held by a wall covers none) */
  dist: number;
  /** turn rate, rad/s (positive turns him to his left) */
  turn: number;
  /** the ground's height at a place; a foot's slope is read from it. Without it the ground is level at y. */
  ground?: GroundFn | null;
  /** the body's tilt to the slope, nose up, as he is drawn */
  pitch?: number;
  /** the body's size, as he is drawn */
  scale?: number;
  /** lean into the turn, -1..1, as the shader is given it */
  lean?: number;
  /** rear 0..1 or buck -1..0, as the shader is given it */
  rear?: number;
  /** falling dead 0..1 */
  dead?: number;
  /** off the ground in a jump */
  air?: boolean;
  /** seconds, for the pawing of a rear */
  time?: number;
}

class Foot {
  down = true;
  /** let go by a rear, a buck, a jump or death: the pose has it, not the ground */
  free = false;
  quick = false;
  lift = false;
  /** how far through its swing */
  u = 0;
  /** the stride clock at which it comes down */
  c1 = 0;
  /** where it stands, or where it left the ground */
  px = 0;
  py = 0;
  pz = 0;
  /** the ground's slope along him where it stands, rad */
  slope = 0;
  /** where the leg puts the sole */
  ax = 0;
  ay = 0;
  az = 0;
  /** how far the leg fell short of its point this step, m */
  short = 0;
  /**
   * The swing runs beside the body, as V1's did: from this place (m, along
   * his left and his heading from his middle), where the foot left the
   * ground or was last re-aimed, to where it would land.
   */
  bx = 0;
  bz = 0;
  /** and the same place in the world: a source's swing runs over the ground from it */
  lx = 0;
  lz = 0;
  /** the eased share of the swing already behind him when it was last re-aimed (the path runs on from where the foot is) */
  e0 = 0;
  /** what is left of the swing's height and hoof turn from before a change of gait, fading with the pose */
  oh = 0;
  oth = 0;
  /** the swing's height (m, at scale 1) and hoof turn as last drawn */
  h = 0;
  th = 0;
  /** the knee's or hock's fold in the swing as the gait's source has it (rad), or NaN: the body's own */
  fold = NaN;
}

const _pose = new Float32Array(POSE_SIZE);
const _abc = [0, 0, 0];
const _p = [0, 0, 0];
const _t = [0, 0];
const _shape = { h: 0, th: 0, fold: NaN };

export class Gait {
  readonly rig: GaitRig;
  /** hold planted feet on their ground points with the legs (a horse seen close); off, the pose is the table's */
  readonly plant: boolean;
  /** 0 stand, 1 walk, 2 trot, 3 canter, 4 gallop */
  gait = 0;
  /** stride phase, strides: whole numbers are where the table's stride begins. It runs back when he backs. */
  phase = 0;
  /** 1 right lead, -1 left */
  lead = 1;
  /** 1 forward, -1 backing */
  dir = 1;
  /** the gait as one number that slides between gaits over the stride of a change (V1's shader and rider read it) */
  number = 0;
  /** the phase V1's trunk curves and the rider's seat run on (the stride phase slid to V1's footfalls) */
  ridePhase = 0;
  /**
   * The gait and lead he is changing from and how much of them is left in the pose (0 when he is not changing), and
   * how far a walk slower than the table's is toward a stand (1 at the table's walk and in every other gait). For a
   * body that looks its pose up by the stride phase and blends for itself (the herd's, horse-herd.ts).
   */
  readonly change = { gait: 0, lead: 1, weight: 0, slow: 1 };
  /** stride length now, m */
  stride = GAIT_TABLE[0].stride * SLOW_STRIDE;
  /** the pose: POSE_SIZE numbers, as the shader takes them */
  readonly pose = new Float32Array(POSE_SIZE);
  /** the trunk's motion now, for whatever sits on it */
  readonly trunk = { bounce: 0, pitch: 0, flex: 0, roll: 0 };
  /** where the swing has a lifted hoof, before the rig's leg is solved to it */
  private swingAt = [0, 0, 0];
  /** this step's footfalls, in order; the objects are reused next step */
  readonly events: FootEvent[] = [];
  readonly feet: Foot[] = [new Foot(), new Foot(), new Foot(), new Foot()];
  /** the most the leg has lengthened, and the farthest a planted foot was dragged in one step, since reset (for the tests) */
  maxStretch = 1;
  maxDrag = 0;
  earlyLifts = 0;

  private pool: FootEvent[] = [];
  private used = 0;
  private fresh = true;
  /** the gait and lead before the last change, and what was left over them of the change before, fading over a stride */
  private fromGait = 0;
  private fromLead = 1;
  private carry = new Float32Array(POSE_SIZE);
  private carryN = 0;
  private carryShift = 0;
  private fade = 1;
  // the step's inputs, kept for the leg solve
  private x = 0;
  private y = 0;
  private z = 0;
  private yaw = 0;
  private sy = 0;
  private cy = 1;
  private pitch = 0;
  private sp = 0;
  private cp = 1;
  private scale = 1;
  private rear = 0;
  private wasAir = false;

  constructor(rig: GaitRig, opts: { plant?: boolean; phase?: number } = {}) {
    this.rig = rig;
    this.plant = opts.plant ?? true;
    this.phase = opts.phase ?? 0;
    for (let f = 0; f < 4; f++) this.pose[20 + f] = 1;
  }

  /** Put the stride at a phase (a tool starting a measure from a known place). */
  setPhase(phase: number): void {
    this.phase = phase;
    this.fresh = true;
  }
  /** He was moved, not ridden, to where the next step finds him: his feet go with him. */
  warp(): void {
    this.fresh = true;
  }
  /** Strides a second at a speed and scale. */
  rate(speed: number, scale = 1): number {
    return Math.abs(speed) / (strideAt(speed / scale) * scale);
  }
  /** True while no foot is down (the gallop's still moment, the canter's, a jump). */
  get aloft(): boolean {
    if (this.gait === 0) return false;
    if (this.plant) return !(this.feet[0].down || this.feet[1].down || this.feet[2].down || this.feet[3].down);
    const d = GAIT_TABLE[this.gait - 1].duty;
    const c = this.dir * this.phase;
    for (let f = 0; f < 4; f++) if (fract(c - footfall(this.gait, this.lead, this.dir, f)) < d) return false;
    return true;
  }

  private emit(foot: number, down: boolean, x: number, y: number, z: number, phase: number, landing = false): void {
    let e = this.pool[this.used];
    if (!e) {
      e = { foot, down, x, y, z, phase, gait: 0, landing: false };
      this.pool[this.used] = e;
    }
    this.used++;
    e.foot = foot; e.down = down; e.x = x; e.y = y; e.z = z; e.phase = phase; e.gait = this.gait; e.landing = landing;
    this.events.push(e);
  }

  /** Body space (as the shader leaves a vertex before the instance's own matrix) to the world. */
  private toWorld(p: number[]): void {
    const s = this.scale;
    const x = p[0] * s, y0 = p[1] * s, z0 = p[2] * s;
    const y = y0 * this.cp + z0 * this.sp;
    const z = -y0 * this.sp + z0 * this.cp;
    p[0] = this.x + x * this.cy + z * this.sy;
    p[1] = this.y + y;
    p[2] = this.z - x * this.sy + z * this.cy;
  }
  private toBody(p: number[]): void {
    const dx = p[0] - this.x, dy = p[1] - this.y, dz = p[2] - this.z;
    const x = dx * this.cy - dz * this.sy;
    const z0 = dx * this.sy + dz * this.cy;
    const s = 1 / this.scale;
    p[0] = x * s;
    p[1] = (dy * this.cp - z0 * this.sp) * s;
    p[2] = (dy * this.sp + z0 * this.cp) * s;
  }

  /** Where the pose puts the sole of foot f, in the world. */
  sole(f: number, out: number[]): number[] {
    const L = this.rig.legs[f], P = this.pose, o = f * 4;
    legSole(L, P[o], P[o + 1], P[o + 2], P[o + 3], P[16 + f], P[20 + f], out);
    trunkFwd(this.rig, L, P[24], P[25], P[26], this.rear, this.trunk.roll, out);
    this.toWorld(out);
    return out;
  }

  /**
   * Where foot f would come down now: under him (or, `ahead` being negative,
   * under him as he was that many metres back), plus half a stance of the
   * foot's own travel (his speed and his turn), so the stance is centred
   * under the leg. `moving` false: where it stands when he stands.
   */
  private landing(f: number, ahead: number, half: number, speed: number, turn: number, moving: boolean, out: number[]): void {
    const L = this.rig.legs[f], s = this.scale;
    const nx = L.x * s, nz = (moving ? L.centre : L.soleZ) * s;
    const cy = this.cy, sy = this.sy;
    const v = Math.abs(speed);
    const rx = nx * cy + nz * sy, rz = -nx * sy + nz * cy;
    const go = this.dir * (ahead + half);
    let tx = this.x + rx + this.sy * go, tz = this.z + rz + this.cy * go;
    if (v > 0.3 && half > 0) {
      const k = clamp((turn * half) / v, -0.5, 0.5);
      tx += rz * k;
      tz -= rx * k;
    }
    out[0] = tx;
    out[1] = tz;
  }

  /**
   * The ground's height under a foot. Where the ground handed in is far from
   * the plane he is drawn on (he stands on a floor or a bridge the height
   * field does not know), his own plane is the ground.
   */
  private groundAt(g: GroundFn | null | undefined, x: number, z: number): number {
    const plane = this.y + ((x - this.x) * this.sy + (z - this.z) * this.cy) * (this.sp / this.cp);
    if (!g) return plane;
    const h = g(x, z);
    return Math.abs(h - plane) < 0.5 * this.scale ? h : plane;
  }
  private plantAt(F: Foot, g: GroundFn | null | undefined, x: number, z: number): void {
    F.px = x; F.pz = z;
    F.py = this.groundAt(g, x, z);
    F.slope = Math.atan2(this.groundAt(g, x + this.sy * 0.12, z + this.cy * 0.12) - this.groundAt(g, x - this.sy * 0.12, z - this.cy * 0.12), 0.24);
    F.down = true; F.free = false; F.quick = false; F.lift = false; F.u = 0; F.short = 0;
  }

  /** The table's swing for foot f at u of the way through: the sole's height over flat ground and the hoof's turn. */
  private swing(f: number, u: number, out: { h: number; th: number; fold: number }): void {
    const g = this.gait;
    out.fold = NaN;
    if (g === 0) { out.h = 0.07 * Math.sin(Math.PI * u); out.th = 0; return; }
    const R = this.rig, L = R.legs[f];
    const src = R.src[g];
    if (src) {
      // the source's own swing (backing, run in reverse)
      const sw = src.swing[this.lead < 0 && g >= 3 ? MIRROR[f] : f], v = this.dir > 0 ? u : 1 - u;
      out.h = curveAt(sw.h, v); out.th = curveAt(sw.th, v); out.fold = curveAt(sw.fold, v);
      return;
    }
    const d = GAIT_TABLE[g - 1].duty;
    const psi = this.dir > 0 ? d + u * (1 - d) : 1 - u * (1 - d);
    lookup(R, g, this.lead, footfall(g, this.lead, 1, f) + psi, _pose);
    const o = f * 4;
    legSole(L, _pose[o], _pose[o + 1], _pose[o + 2], _pose[o + 3], _pose[16 + f], _pose[20 + f], _v);
    trunkFwd(R, L, _pose[24], _pose[25], _pose[26], 0, 0, _v);
    out.h = Math.max(0, _v[1] - L.soleY);
    out.th = _pose[o] + _pose[o + 1] + _pose[o + 2] + trunkAngle(L, _pose[25], _pose[26], 0);
  }

  /**
   * The table's pose for a gait and lead at his stride phase. The legs'
   * swing is scaled to the stride he is taking (between the table's speeds
   * the stride is shorter or longer than the table's own), and below the
   * walk's speed the trunk's motion eases in.
   */
  private target(g: number, lead: number, v: number, out: Float32Array): void {
    lookup(this.rig, g, lead, this.phase, out);
    if (g === 0) return;
    const slow = g === 1 ? clamp(v / GAIT_TABLE[0].speed, 0, 1) : 1;
    const reach = clamp(this.stride / (GAIT_TABLE[g - 1].stride * this.scale), 0.6, 1.3);
    if (reach !== 1) {
      for (let k = 0; k < 20; k++) out[k] *= reach;
      for (let k = 20; k < 24; k++) out[k] = mix(1, out[k], reach);
    }
    if (slow < 1) for (let k = 24; k < POSE_SIZE; k++) out[k] *= slow;
  }

  /** Advance one step. Afterwards gait, phase, lead, number, pose, trunk and events are this step's. */
  step(i: GaitIn): void {
    this.events.length = 0;
    this.used = 0;
    const scale = i.scale ?? 1;
    const dt = i.dt;
    const v = Math.abs(i.speed) / scale;
    let dist = Math.abs(i.dist);
    // moved, not ridden (a whistle from far off, a mount, a rescue): his feet go with him
    if (dist > 1.2 * scale + Math.abs(i.speed) * dt * 2) { this.fresh = true; dist = 0; }
    this.x = i.x; this.y = i.y; this.z = i.z; this.yaw = i.yaw;
    this.sy = Math.sin(i.yaw); this.cy = Math.cos(i.yaw);
    this.pitch = i.pitch ?? 0;
    this.sp = Math.sin(this.pitch); this.cp = Math.cos(this.pitch);
    this.scale = scale;
    this.rear = i.rear ?? 0;
    const dead = i.dead ?? 0;
    const air = !!i.air;

    // ---- gait, direction and lead
    const dir = v >= STAND && i.speed < 0 ? -1 : 1;
    const gait = dir < 0 ? Math.min(1, gaitAt(v, this.gait)) : gaitAt(v, this.gait);
    let lead = this.lead;
    const want = i.turn > LEAD_TURN ? -1 : i.turn < -LEAD_TURN ? 1 : lead;
    // walk and trot have no lead to see, so it is free to follow; canter and gallop change it only in the air
    if (want !== lead && (this.gait < 3 || this.aloft)) lead = want;
    const changed = !this.fresh && (gait !== this.gait || dir !== this.dir || (lead !== this.lead && gait >= 3));
    const slow = gait === 1 ? clamp(v / GAIT_TABLE[0].speed, 0, 1) : 1;
    const numberTo = gait === 1 ? slow : gait;
    const S = (this.stride = strideAt(v) * scale);
    const was = this.gait;
    if (changed) {
      // the gait he was in runs on beside the new one and fades out over the stride to come; so does whatever was
      // left of a change before this one
      const w0 = 1 - ease(this.fade);
      this.target(was, this.lead, v, _pose);
      for (let k = 0; k < POSE_SIZE; k++) this.carry[k] = this.pose[k] - _pose[k];
      this.fromGait = was; this.fromLead = this.lead;
      this.carryN = this.number - numberTo;
      this.carryShift = V1_SHIFT[was] + this.carryShift * w0 - V1_SHIFT[gait];
      this.fade = 0;
    }
    this.gait = gait; this.dir = dir; this.lead = lead;
    if (changed) {
      if (this.plant) {
        for (let f = 0; f < 4; f++) {
          const F = this.feet[f];
          if (F.down) { F.c1 = -Infinity; continue; }
          if (F.free) continue;
          // a foot in the air goes on from where it is, in height and turn as well as place
          this.swing(f, F.u, _shape);
          F.oh = F.h - _shape.h * slow;
          F.oth = F.th - _shape.th * slow;
          this.swingFrom(F, f, F.ax, F.az);
        }
      }
    }

    // ---- the stride: phase follows the ground
    const adv = dist / S;
    this.phase += dir * adv;
    const c = dir * this.phase;
    if (this.fade < 1) this.fade = Math.min(1, this.fade + adv + (gait === 0 ? dt / 0.3 : 0));
    const w = this.fresh ? 0 : 1 - ease(this.fade);

    // ---- the pose from the table
    const P = this.pose;
    this.target(gait, lead, v, P);
    if (w > 0) {
      this.target(this.fromGait, this.fromLead, v, _pose);
      for (let k = 0; k < POSE_SIZE; k++) P[k] += (_pose[k] - P[k] + this.carry[k]) * w;
    }
    this.number = numberTo + this.carryN * w;
    this.change.gait = this.fromGait; this.change.lead = this.fromLead; this.change.weight = w; this.change.slow = slow;
    this.ridePhase = this.phase + V1_SHIFT[gait] + this.carryShift * w;
    const T = this.trunk;
    T.bounce = P[24]; T.pitch = P[25]; T.flex = P[26];
    T.roll = -(i.lean ?? 0) * 0.22 * sstep(0.5, 4, this.number);

    if (!this.plant) this.stepCheap(i, c, adv, changed, dead);
    else this.stepFeet(i, c, adv, S, slow, w, dead, air, changed);
    this.fresh = false;
    this.wasAir = air;
  }

  /** The herd's way: the pose is the table's, and footfalls come from the schedule alone, at the places the table would put them. */
  private stepCheap(i: GaitIn, c: number, adv: number, changed: boolean, dead: number): void {
    const g = this.gait, P = this.pose;
    const d = g > 0 ? GAIT_TABLE[g - 1].duty : 1;
    const half = g > 0 ? (d * this.stride) / 2 : 0;
    for (let f = 0; f < 4; f++) {
      const F = this.feet[f];
      const psi = g > 0 ? fract(c - footfall(g, this.lead, this.dir, f)) : 0;
      const down = psi < d;
      if (down !== F.down && !this.fresh) {
        // a change of gait re-sorts the feet at once; only a foot that crossed its mark this step gets its true phase
        const over = Math.min(changed ? 0 : down ? psi : psi - d, adv);
        this.landing(f, -over * this.stride, down ? half : -half, i.speed, i.turn, g > 0, _t);
        this.emit(f, down, _t[0], i.y, _t[1], this.dir * (c - over));
      }
      F.down = down;
      if (this.rear !== 0 || dead > 0) {
        const o = f * 4;
        _abc[0] = P[o]; _abc[1] = P[o + 1]; _abc[2] = P[o + 2];
        overlay(this.rig.legs[f], f, i.time ?? 0, this.rear, dead, _abc);
        P[o] = _abc[0]; P[o + 1] = _abc[1]; P[o + 2] = _abc[2];
      }
    }
  }

  /** How far along its way foot f's swing is at u of the way through it in time (backing, V1's easing). */
  private prog(f: number, u: number): number {
    return this.dir > 0 ? progress(this.rig, this.gait, this.lead, f, u) : ease(u);
  }

  /** A foot's swing starts, or starts again, from the world place (x, z): kept as its place beside the body. */
  private swingFrom(F: Foot, f: number, x: number, z: number): void {
    const dx = x - this.x, dz = z - this.z;
    F.bx = dx * this.cy - dz * this.sy;
    F.bz = dx * this.sy + dz * this.cy;
    F.lx = x;
    F.lz = z;
    F.e0 = this.prog(f, F.u);
  }

  /** Foot f leaves the ground: by the schedule (psi past the duty), or early because the leg ran out. */
  private liftFoot(F: Foot, f: number, psi: number, d: number, c: number, adv: number): void {
    const early = psi < d;
    const over = early ? 0 : Math.min(psi - d, adv);
    this.emit(f, false, F.px, F.py, F.pz, this.dir * (c - over));
    F.down = false;
    F.c1 = c + 1 - psi;
    // with most of the stance still to come he takes a quick step and stands again; near its end he just goes early
    F.quick = early && d - psi > 0.25 * d;
    F.lift = false;
    F.u = early ? 0 : Math.min(0.99, over / (1 - d));
    this.swingFrom(F, f, F.px, F.pz);
    F.oh = 0; F.oth = 0;
    if (early) this.earlyLifts++;
  }

  private stepFeet(i: GaitIn, c: number, adv: number, S: number, slow: number, w: number, dead: number, air: boolean, changed: boolean): void {
    const R = this.rig, P = this.pose, g = this.gait, ground = i.ground, dt = i.dt;
    const scale = this.scale;
    const d = g > 0 ? GAIT_TABLE[g - 1].duty : 1;
    const half = g > 0 ? (d * S) / 2 : 0;
    const rear = this.rear;
    const T = this.trunk;

    if (this.fresh) {
      // stood where he is, every foot under him
      for (let f = 0; f < 4; f++) {
        this.landing(f, 0, 0, 0, 0, false, _t);
        this.plantAt(this.feet[f], ground, _t[0], _t[1]);
        this.feet[f].c1 = -Infinity;
      }
    }

    let up = 0;
    for (let f = 0; f < 4; f++) if (!this.feet[f].down) up++;

    for (let f = 0; f < 4; f++) {
      const F = this.feet[f], L = R.legs[f];
      const o = f * 4;
      const psi = g > 0 ? fract(c - footfall(g, this.lead, this.dir, f)) : 0;
      // ---- a foot the pose has taken off the ground: a rear lifts the fore feet, a buck the hind, a jump and death all four
      const let_go = air ? 1 : Math.max(sstep(0.03, 0.2, f < 2 ? rear : -rear), sstep(0, 0.25, dead));
      const loose = Math.min(1, let_go * 2);
      // the table's pose with V1's rear, buck and death laid over it
      _abc[0] = P[o]; _abc[1] = P[o + 1]; _abc[2] = P[o + 2];
      if (loose > 0) overlay(L, f, i.time ?? 0, rear, dead, _abc);
      const fa = _abc[0], fb = _abc[1], fc = _abc[2];
      const fs = P[16 + f], fk = P[20 + f];

      if (F.free) {
        if (let_go < 0.5) {
          // back to the ground, where the pose has it
          F.free = false;
          if (g > 0 && psi >= d) {
            F.down = false; F.quick = false;
            F.u = (psi - d) / (1 - d); F.c1 = c + 1 - psi;
            this.swingFrom(F, f, F.ax, F.az);
            F.oh = 0; F.oth = 0;
          } else {
            this.plantAt(F, ground, F.ax, F.az);
            F.c1 = -Infinity;
            if (dead < 0.01) this.emit(f, true, F.px, F.py, F.pz, this.phase, this.wasAir);
          }
        }
      } else if (let_go >= 0.5) {
        if (F.down && dead < 0.01) this.emit(f, false, F.px, F.py, F.pz, this.phase);
        F.down = false; F.free = true;
      } else if (g === 0) {
        // ---- standing: a foot in the air comes down under him; a foot left too far out steps back, a diagonal pair at a time
        if (!F.down) {
          F.u += dt / SETTLE;
          if (F.u >= 1) {
            this.landing(f, 0, 0, 0, 0, false, _t);
            this.plantAt(F, ground, _t[0], _t[1]);
            F.c1 = -Infinity;
            this.emit(f, true, F.px, F.py, F.pz, this.phase);
            up--;
          }
        } else {
          this.landing(f, 0, 0, 0, 0, false, _t);
          const off = Math.hypot(F.px - _t[0], F.pz - _t[1]);
          if ((off > COMFORT * scale || F.lift) && (up === 0 || (up === 1 && !this.feet[DIAGONAL[f]].down))) {
            this.emit(f, false, F.px, F.py, F.pz, this.phase);
            F.down = false; F.u = 0; F.oh = 0; F.oth = 0; F.lift = false; F.quick = false;
            this.swingFrom(F, f, F.px, F.pz);
            up++;
          }
        }
      } else if (F.down) {
        // ---- his turn to go up, by the schedule; or the leg has run out (a tight turn) and he steps early
        if ((psi >= d && c >= F.c1) || F.lift) this.liftFoot(F, f, psi, d, c, adv);
      } else {
        // ---- in the air: on to where the schedule lands him
        if (changed) {
          // a new schedule: his next landing is the new one's. If it has him down by now with most of that stance left, he lands soon.
          F.c1 = psi < d * 0.5 ? c + (1 - F.u) * 0.2 : c + 1 - psi;
          F.quick = false;
        }
        const left = F.c1 - (c - adv);
        if (F.quick) F.u += dt / QUICK;
        else F.u += Math.max(left > 1e-6 ? ((1 - F.u) * adv) / left : 1, dt / MAX_SWING);
        if (F.u >= 1 || left <= adv) {
          // down, where he stood at the stride clock of the landing
          const onTime = !F.quick && left <= adv;
          this.landing(f, onTime ? -(adv - left) * S : 0, half, i.speed, i.turn, true, _t);
          // a quick step may leave again by the schedule; a foot down before its time stays down until its stance is over
          const c1 = F.quick ? -Infinity : F.c1;
          this.plantAt(F, ground, _t[0], _t[1]);
          F.c1 = c1;
          this.emit(f, true, F.px, F.py, F.pz, this.dir * (onTime ? c1 : c));
        }
      }

      // ---- the leg
      if (F.free) {
        P[o] = fa; P[o + 1] = fb; P[o + 2] = fc; P[o + 3] = 0;
        F.h = 0; F.th = 0; F.fold = NaN;
      } else {
        let wx: number, wy: number, wz: number, th: number, strut: number;
        if (F.down) {
          wx = F.px; wy = F.py; wz = F.pz;
          th = F.slope - this.pitch;
          strut = 1;
          F.h = 0; F.th = 0; F.fold = NaN;
        } else {
          // V1's swing: eased, beside the body, from where the foot left the ground to where it would come down now
          // (a source's curve may run a hair past its end before it settles: let it, rather than stop it dead there)
          const e0 = F.e0 < 1 ? (this.prog(f, F.u) - F.e0) / (1 - F.e0) : 1;
          const e = R.src[g] ? Math.max(0, e0) : clamp(e0, 0, 1);
          if (R.src[g] && this.dir > 0 && g > 0 && !F.quick) {
            // a source's swing is its way over the ground, from where the hoof left it to where it will come down
            // (where it would now, and the ground the body covers in the rest of the swing): the hoof leaves the
            // ground and comes down to it at the pace the source's curve has, not at the body's
            this.landing(f, (1 - F.u) * (1 - d) * S, half, i.speed, i.turn, true, _t);
            wx = mix(F.lx, _t[0], e);
            wz = mix(F.lz, _t[1], e);
          } else {
            this.landing(f, 0, half, i.speed, i.turn, g > 0, _t);
            wx = mix(this.x + F.bx * this.cy + F.bz * this.sy, _t[0], e);
            wz = mix(this.z - F.bx * this.sy + F.bz * this.cy, _t[1], e);
          }
          this.swing(f, F.u, _shape);
          F.h = _shape.h * slow + F.oh * w;
          F.th = _shape.th * slow + F.oth * w;
          F.fold = _shape.fold * slow;
          wy = this.groundAt(ground, wx, wz) + (R.src[g] ? Math.max(-0.002, F.h) : Math.max(0, F.h)) * scale;
          th = F.th;
          strut = strutIn(F.u);
        }
        _p[0] = wx; _p[1] = wy; _p[2] = wz;
        this.swingAt[0] = wx; this.swingAt[1] = wy; this.swingAt[2] = wz;
        this.toBody(_p);
        trunkInv(R, L, T.bounce, T.pitch, T.flex, rear, T.roll, _p);
        solveLeg(L, f, _p[0], _p[1], _p[2], th - trunkAngle(L, T.pitch, T.flex, rear), strut, P);
        if (P[20 + f] > this.maxStretch) this.maxStretch = P[20 + f];
        if (loose > 0) {
          P[o] = mix(P[o], fa, loose); P[o + 1] = mix(P[o + 1], fb, loose); P[o + 2] = mix(P[o + 2], fc, loose); P[o + 3] *= 1 - loose;
          P[16 + f] = mix(P[16 + f], fs, loose); P[20 + f] = mix(P[20 + f], fk, loose);
        }
      }
      this.sole(f, _p);
      F.ax = _p[0]; F.ay = _p[1]; F.az = _p[2];
      if (!F.free && !F.down && loose === 0 && R.src[g]) {
        // a source's swing: the hoof is where the swing has it, whether or not this rig's leg (which does not
        // lengthen in the air) reaches it; the body's own leg comes to it, softly (a hoof that waited on the rig
        // would sit on the edge of its reach and leap to the swing as the leg came back into it)
        F.ax = this.swingAt[0]; F.ay = this.swingAt[1]; F.az = this.swingAt[2];
      }
      if (F.down && loose === 0) {
        // the leg could not reach: the foot gives, and takes a step as soon as it may
        const short = Math.hypot(F.ax - F.px, F.az - F.pz);
        F.short = short;
        if (short > 0.004 * scale) {
          if (g > 0) this.liftFoot(F, f, psi, d, c, 0);
          else {
            // standing, he waits his turn to step (a diagonal pair at a time), and the foot gives meanwhile
            if (short > this.maxDrag) this.maxDrag = short;
            F.px = F.ax; F.pz = F.az;
            F.lift = true;
          }
        }
      }
    }
  }
}
