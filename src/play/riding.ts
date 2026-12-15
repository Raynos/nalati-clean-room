// Riding: breaking the wild stallion (mq_horse), baiga races and the courier
// ride, kokpar on the field by the wolf meadows, and the wild herd of the
// Running Ground. No three.js, no DOM: the host reads the plain-data views
// every frame and reacts to the RidingHost callbacks (see riding-types.ts).
//
// Frame order (host):
//   1. fill a RiderState (position, velocity, yaw, speed, mounted, alive) and
//      a RidingInput (lean, hold, pull) from the controls
//   2. riding.update(dt, rider, input)
//   3. on the interact button: riding.interact() (leap / grab / start offer)
//   4. draw: herd arrays, riding.stallion, riding.rivals, riding.kokpar.rivals,
//      checkpoints from riding.race; HUD from phase/balance/calm/race/kokpar
//
// Reuse rules (no per-frame allocation):
//   - `stallion`, the RaceView, the KokparView, every RivalView and TugView
//     and ActivityOffer are single objects updated in place. `race`,
//     `kokpar`, `offer`, `kokpar.tug` switch between that object and null.
//   - `rivals` (race) and `kokpar.rivals` are stable arrays; their length
//     changes only when an activity starts.
//   - The wild herd: read `herd` (a Herd from src/game/ai/herd.ts) directly:
//     herd.n, herd.x/z/yaw/speed/gait/state/role (typed arrays), skip i
//     where herd.active[i] === 0. Index 0 (the wild stallion) is removed from
//     the herd sim: this module drives him and `stallion` is what to draw.
//     herdCoat[i] is a stable 0..1 coat seed per horse.

import { TAU, angleDelta, clamp, hash2, lerp, makeRng, wrapAngle } from '../core/math.ts';
import { type AnimalWorld, Herd, SpatialGrid } from '../game/ai/herd.ts';
import type { ActivityDef, Bus } from '../game/contract.ts';
import { medalFor } from '../game/data/activities.ts';
import { RIDERS } from '../game/data/riders.ts';
import { ARCADE } from '../game/pressure.ts';
import type { Logic } from '../game/logic.ts';
import { getPoi, getRoad } from '../world/layout.ts';
import type {
  AbortReason, ActivityOffer, Checkpoint, FinishResult, Goal, KokparCue, KokparView, RaceView, RiderState, RidingHost,
  RidingInput, RidingOpts, RivalView, RouteDef, StallionState, StallionView, TamePhase, TugView,
} from './riding-types.ts';

// ------------------------------------------------------------ tuning

/** Numbers a HUD / renderer may want. */
export const RIDING = {
  /** Mirrors src/actors/steed.ts GAITS. */
  gaits: { walk: 1.9, trot: 4.4, canter: 8.6, gallop: 14.8 },
  /**
   * Leap onto the stallion from this close, from anywhere but his nose (more than leapArc off it, rad). Arcade
   * (Jake's play, 2026-12-15): it was 2.6 m, alongside only (40 to 150 degrees off his nose); a rider who ran
   * straight at him came up behind him and was never offered the leap.
   */
  leapRange: 4.5,
  leapArc: 0.45,
  /** The leap is still taken this long after he went out of reach (a press a beat late is not a miss), within leapRange * 1.5. */
  leapGrace: 0.6,
  /** A rider on foot this close who has not frightened him: he drops to a walk and lets himself be caught. */
  catchR: 10,
  /** On foot faster than this, straight at his head, and he bolts (a jog is 5.9). */
  sprintSpeed: 6.6,
  /** Bronc ride: balance thrown at |1|, calm filling while |balance| < this (it was 0.3). */
  calmBand: 0.5,
  /**
   * The bronc ride, arcade (2026-12-15). His seat rights itself (tip < 0: it was +1.4, a seat that fell over by
   * itself); the bucks are softer (buck 1.9 -> 1.5); calm fills in `fill` s at the centre (it was 26) while the
   * rider is riding him (leaned or gripped inside the last `engaged` s: hands off it does not fill, and an idle
   * passenger's bucks are `idleBuck` times harder); tipped to the brink while he leans against it he clings on
   * (`cling` of calm lost) instead of falling; and thrown, the calm he had is kept toward the next try (`keep`).
   */
  bronc: { lean: 3.4, tip: -0.6, noise: 0.5, damp: 2.2, buck: 1.5, big: 1.6, idleBuck: 1.8, fill: 11, holdFill: 0.7, engaged: 1.5, cling: 0.06, keep: 0.6 },
  /** Thrown: he is back within this many seconds (it was 20). */
  returnWithin: 12,
  /**
   * A gate's ring, as drawn; it is taken by a rider who passes within checkpointR * gateCatch of its post (arcade,
   * 2026-12-15: it was the ring alone, 7 m, and a gate run past at a gallop meant a circle back). A rider who
   * reaches one of the next two gates has the ones he skipped counted too: no "Missed a gate", no circle back.
   */
  checkpointR: 7,
  gateCatch: 2.2,
  /** Race abort: dismounted this long, or this far from the route. */
  dismountGrace: 5,
  offRoute: 80,
  /** A race or courier ride still running at this many times its bronze time is over, no medal; warned for the last timeWarn seconds. */
  timeLimit: 2.5,
  timeWarn: 10,
  /** Race / kokpar countdown length (3, 2, 1, go). */
  countdown: 3,
  /** Offer prompt radius around a start post. */
  offerR: 8,
  /** After a race or courier ride ends its post offers nothing for this long, and until the rider has moved this far. */
  offerQuiet: 8,
  offerQuietR: 6,
  kokpar: {
    match: 120,
    fieldR: 28,
    /** Past the pennants (they stand at fieldR + 1) by this much he is warned; by leaveR the match is lost. */
    warnR: 4,
    leaveR: 30,
    goalR: 3.5,
    /** Grab the loose goat: this close and slower than a canter (the rivals of the camp's team). */
    grabR: 2.0,
    grabSpeed: 8.6,
    /** The rider's snatch (order 5.6): reached down for at speed, up to a fast canter, from this close. */
    snatchSpeed: 12,
    snatchR: 2.0,
    /**
     * Arcade (Jake's play, 2026-12-15): in the match the rider takes the loose goat from `grabReach` m at any pace,
     * a gallop too (it was the snatch: 2 m and under 12 m/s), and a press `grabGrace` s after it went out of reach
     * still takes it; he scores from goalCatch times the kazan's ring (it was the ring, 3.5 m).
     */
    grabReach: 3.5,
    /** At a gallop (over grabSpeed) the reach is this: a rider who checks his horse at the goat takes it from farther (skill earns, 2026-12-15 finish). */
    gallopReach: 2.6,
    grabGrace: 0.7,
    goalCatch: 1.6,
    /** A rival does not pick up the loose goat while the rider is this close to it: it is his to take (arcade). */
    yieldR: 2.5,
    /** The shoulder: riding into a carrier alongside, this close and no slower than him less `shoulderGive`, knocks the goat loose (it was 2.4 m, 1.5 m/s). */
    shoulderR: 4,
    shoulderGive: 4,
    /** The barging team: a rider alongside the carrier this long shoulders him; a rider bracing (hold) shrugs it off (it was 0.5 s, then 1 s). */
    bargeAfter: 0.6,
    /** A shoulder pressed out of reach: the next is this long coming (it was 1.5 s). */
    missCool: 0.3,
    /** A rival this close for tugAfter seconds starts a tug (it was 1.2 s, then 2 s). */
    tugR: 1.8,
    tugAfter: 0.8,
    tugNeed: 1,
    /** A tug still undecided after this many seconds goes to whoever is ahead. */
    tugMax: 4,
    /** The tug's pull: the rider's at full hold, per s (it was 0.8, then 1.6), against a rival's base + skill * his skill (it was 0.42 + 0.75). */
    tugPull: 1.0,
    tugRival: [0.25, 0.5],
    /** Each fresh pull (a mash) in a tug adds this much (it was 0.1): working the pull beats holding it. */
    tugMash: 0.2,
    /** Cap the player's horse at this while carrying (it was 12.5, under the rivals' gallop, then 11), and at tugSpeed while wrestling. */
    carrySpeed: 10,
    tugSpeed: 6,
    resetT: 2.5,
    /** After a goal the goat is thrown back in up to this far from the middle, m... */
    throwIn: 5,
    /** ...when the rider is this close to the middle, or this long after the reset at the latest (arcade, 2026-12-15). */
    waitR: 12,
    waitMax: 4,
    /** The rivals' gallop, base + skill * this (it was 11.5 + 2), and how long one takes to pick up the goat, base - skill * this. */
    rivalV: [10, 1.5],
    rivalReact: [1.0, 0.5],
    /**
     * A rival with the goat rides for his kazan at this share of his gallop (it was 0.72: the rider on a tired horse
     * never caught him; then 0.6, until the test rider rode the horse's pace in force and seed 3 won only 7 to 6).
     */
    rivalCarry: 0.55,
    /** The rivals sharpen when the rider runs ahead of a goal every 30 s and ease off when he falls behind: this range (it was -0.4..0.6). */
    edge: [-0.6, 0.6],
    /**
     * The catch-up: with the rivals `behind` goals up on the rider, their carrier rides (1 - carry) of his pace and
     * their pull in a tug is (1 - tug) of theirs (in between, in proportion).
     */
    catchUp: { behind: 3, carry: 0.4, tug: 0.4 },
  },
} as const;

/**
 * The snatch (order 5.6): what the rider can reach down for from the saddle, the goat at kokpar and a lost lamb
 * in the grass alike: in the saddle, slower than a fast canter, and this close.
 * Arcade (ARCADE.on, 2026-12-15 finish): at any pace, a gallop too, and from SNATCH_ARCADE.reach m (the match's
 * grabReach): a rider who rides at a lamb takes it as he goes by, though his line is a few metres off.
 */
export const SNATCH_ARCADE = { reach: 3.5 };
export function canSnatch(mounted: boolean, speed: number, dist: number): boolean {
  if (ARCADE.on) return mounted && dist <= SNATCH_ARCADE.reach;
  return mounted && Math.abs(speed) < RIDING.kokpar.snatchSpeed && dist <= RIDING.kokpar.snatchR;
}

/** A lost lamb in the grass, as the director offers it (director-types.ts PickupState). */
export interface SnatchTarget { id: string; kind: string; x: number; z: number; taken: boolean; shown: boolean }
/** The lamb a rider in the saddle can snatch up now by the kokpar snatch (order 5.6), or null. */
export function snatchLamb<T extends SnatchTarget>(pickups: readonly T[], r: { x: number; z: number; speed: number; mounted: boolean }): T | null {
  let best: T | null = null;
  let bd = Infinity;
  for (const p of pickups) {
    if (p.kind !== 'lamb' || p.taken || !p.shown) continue;
    const d = Math.hypot(p.x - r.x, p.z - r.z);
    if (d < bd && canSnatch(r.mounted, r.speed, d)) {
      best = p;
      bd = d;
    }
  }
  return best;
}

/**
 * The teams (order 5.6). The camp's own plays V1's game: two chase, the two sharp ones guard the rider's kazan, and
 * the goat is wrestled for in a tug. The Naiman ride over from the pass and play differently: all four hunt the
 * goat, none guards, and they shoulder a carrier off it rather than wrestle him for it.
 */
export const KOKPAR_TEAMS: Record<string, { names: string[]; skill: number[]; style: 'tug' | 'barge' }> = {
  kokpar: { names: ['Daulet', 'Arman', 'Yerlan', 'Nurbol'], skill: [0.35, 0.5, 0.65, 0.85], style: 'tug' },
  // (the Naiman's best was 0.75: with the carry at 0.55 the sloppy rider's mean against them rose to 11.7, over the strong rider's mark)
  kokpar_naiman: { names: ['Bolat', 'Qairat', 'Ermek', 'Zhaqsylyq'], skill: [0.45, 0.55, 0.6, 0.85], style: 'barge' },
};

/** Good Kazakh horse names offered when naming the stallion. */
export const HORSE_NAMES: readonly string[] = ['Tulpar', 'Taiburyl', 'Baishubar', 'Kara Zhel', 'Aqboz', 'Boran', 'Samal', 'Zhuldyz'];

const G = RIDING.gaits;
const K = RIDING.kokpar;
const SIDE_PROBE = new Float32Array([0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.3, -2.3]);
const NO_CAP = 99;
const ZERO_INPUT: RidingInput = { lean: 0, hold: false, pull: 0 };

// ------------------------------------------------------------ routes

type XZ = [number, number];

/** Points of a road between the samples nearest to a and b, about `step` metres apart. */
function roadPath(id: string, ax: number, az: number, bx: number, bz: number, step: number): XZ[] {
  const pts = getRoad(id).pts;
  let ia = 0;
  let ib = 0;
  let da = Infinity;
  let db = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const d1 = Math.hypot(pts[i].x - ax, pts[i].z - az);
    const d2 = Math.hypot(pts[i].x - bx, pts[i].z - bz);
    if (d1 < da) {
      da = d1;
      ia = i;
    }
    if (d2 < db) {
      db = d2;
      ib = i;
    }
  }
  const out: XZ[] = [[pts[ia].x, pts[ia].z]];
  const dir = ib >= ia ? 1 : -1;
  let acc = 0;
  for (let i = ia + dir; dir > 0 ? i <= ib : i >= ib; i += dir) {
    acc += Math.hypot(pts[i].x - pts[i - dir].x, pts[i].z - pts[i - dir].z);
    if (acc >= step || i === ib) {
      out.push([pts[i].x, pts[i].z]);
      acc = 0;
    }
  }
  return out;
}

/** Drop points closer than `min` to the previous one. */
function dedupe(pts: XZ[], min = 8): XZ[] {
  const out: XZ[] = [];
  for (const p of pts) {
    const q = out[out.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) >= min) out.push(p);
  }
  return out;
}

function makeRoute(id: string, pts: XZ[], laps: number, rivals: number): RouteDef {
  const [sx, sz] = pts[0];
  const cps: Checkpoint[] = [];
  let length = 0;
  for (let i = 1; i < pts.length; i++) {
    cps.push({ x: pts[i][0], z: pts[i][1], r: RIDING.checkpointR });
    length += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return { id, start: { x: sx, z: sz, yaw: Math.atan2(pts[1][0] - sx, pts[1][1] - sz) }, cps, laps, length, rivals };
}

const SKY_LAP: XZ[] = [
  [176, -104], [192, -116], [206, -156], [190, -194], [182, -224], [150, -232], [126, -226], [136, -208], [130, -182], [128, -150], [146, -124],
];

/**
 * Checkpoint routes, generated from the roads where they follow one.
 * race_valley: north up the River Road, round the crossroads cairn, back
 *   down the valley past the post, along the Camp Path through Aq Bulaq and
 *   back over the open valley floor to the finish at the cairn (about 440 m).
 * race_dragon: up the Coiling Dragon switchbacks, round the turn post out on
 *   the Rim of the Sky, and back down (about 600 m).
 * race_sky: two laps of the Sky Grasslands: the Running Ground, the south
 *   meadow, past Mirror Tarn and back up the last rise (about 670 m).
 * courier_lotus: Aq Bulaq camp to the crossroads, up the Snow Lotus Trail to
 *   the eagle hunter's hut (about 290 m).
 */
export const RACE_ROUTES: Record<string, RouteDef> = {
  race_valley: makeRoute('race_valley', dedupe([
    // the road leg ends where the Camp Path leaves it (a gate further north sat behind the turn and cried "missed" on a clean run)
    // (round the cairn in three gates 17 to 19 m apart, each its own: Gate 4, race-valley, they were an 11 m loop of
    // 7 m rings that overlapped, taken in a blur at a gallop)
    [-9, 62], ...roadPath('south', -3, 42, 1, 8, 30), [12, -10], [0, -22], [-10, -6], ...roadPath('south', -2, 24, -9, 100, 35),
    ...roadPath('camp', -8, 100, 86, 104, 30), [96, 84], [98, 64], [66, 40], [30, 20], [6, 8],
  ]), 1, 3),
  race_dragon: makeRoute('race_dragon', dedupe([
    [26, -136], ...roadPath('sky', 21, -140, 138, -120, 24), [158, -108], [184, -106], [190, -120], [176, -130], [156, -128], ...roadPath('sky', 138, -120, 21, -140, 24),
    [26, -136],
  ]), 1, 2),
  race_sky: makeRoute('race_sky', [[146, -124], ...SKY_LAP, ...SKY_LAP], 2, 3),
  courier_lotus: makeRoute('courier_lotus', [...dedupe([
    [30, 94], ...roadPath('camp', 36, 94, -8, 100, 30), ...roadPath('south', -9, 100, -3, 20, 40), [-6, 5], ...roadPath('west', -12, 2, -31, 2, 40),
    // the last leg keeps to the trail's own ramp and turns in at the hut (the gate stood on top of a 55 degree bank above the one before it)
    ...roadPath('lotus', -31, 2, -90, -102, 30),
  ]), [-84, -105]], 1, 0),
};

/** Kokpar field: the player's kazan at the west end, the rivals' at the east end. */
const FIELD = getPoi('kokpar_field');
export const KOKPAR_FIELD = {
  x: FIELD.x,
  z: FIELD.z,
  r: K.fieldR,
  goal: { x: FIELD.x - 25, z: FIELD.z, r: K.goalR } as Goal,
  rivalGoal: { x: FIELD.x + 25, z: FIELD.z, r: K.goalR } as Goal,
};

/** Where the stallion lopes round the Running Ground, and the meadow points he bolts between with you on. */
export const STALLION_LOOP: readonly XZ[] = [[160, -118], [180, -110], [196, -128], [196, -138], [190, -160], [170, -166], [150, -156], [146, -136]];
export const BOLT_POINTS: readonly XZ[] = [[170, -130], [164, -140], [166, -152], [178, -160], [150, -126], [190, -120], [156, -164], [176, -120]];
const RANGE_C = { x: 172, z: -140 };

// ------------------------------------------------------------ shared steering

interface Mover {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  yawRate: number;
}

/**
 * A ridden or wild horse heading for (tx, tz) at speedT, with the player's
 * steed limits: the turning rate falls from 3 rad/s at a stand to 1.05 at a
 * gallop, and a reversal at speed checks hard first.
 */
function steer(m: Mover, dt: number, tx: number, tz: number, speedT: number, host: RidingHost | null, accel = 5, turnK = 1): void {
  const dx = tx - m.x;
  const dz = tz - m.z;
  let want = dx * dx + dz * dz > 0.01 ? Math.atan2(dx, dz) : m.yaw;
  if (host && speedT > 0.5) {
    const L = 3 + m.speed * 0.5;
    if (host.blocked(m.x + Math.sin(want) * L, m.z + Math.cos(want) * L)) {
      for (let k = 0; k < SIDE_PROBE.length; k++) {
        const a = want + SIDE_PROBE[k];
        if (!host.blocked(m.x + Math.sin(a) * L, m.z + Math.cos(a) * L)) {
          want = a;
          break;
        }
      }
    }
  }
  const d = angleDelta(m.yaw, want);
  const rate = lerp(3.0, 1.05, clamp(m.speed / G.gallop, 0, 1)) * turnK;
  const turn = clamp(d * 3.2, -rate, rate);
  m.yawRate += (turn - m.yawRate) * Math.min(1, 9 * dt);
  m.yaw = wrapAngle(m.yaw + m.yawRate * dt);
  const ad = Math.abs(d);
  if (ad > 2.2 && m.speed > G.trot) speedT = Math.min(speedT, G.walk);
  else if (ad > 1.1) speedT = Math.min(speedT, G.canter * 0.8);
  if (m.speed < speedT) m.speed = Math.min(speedT, m.speed + accel * dt);
  else m.speed = Math.max(speedT, m.speed - 8 * dt);
  const nx = m.x + Math.sin(m.yaw) * m.speed * dt;
  const nz = m.z + Math.cos(m.yaw) * m.speed * dt;
  if (host && host.blocked(nx, nz)) {
    if (!host.blocked(nx, m.z)) m.x = nx;
    else if (!host.blocked(m.x, nz)) m.z = nz;
    else m.speed *= 0.5;
  } else {
    m.x = nx;
    m.z = nz;
  }
}

/** Distance from (x, z) to segment a-b. */
function segDist(x: number, z: number, ax: number, az: number, bx: number, bz: number): number {
  const abx = bx - ax;
  const abz = bz - az;
  const l2 = abx * abx + abz * abz;
  let t = l2 > 0 ? ((x - ax) * abx + (z - az) * abz) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(ax + abx * t - x, az + abz * t - z);
}

// ------------------------------------------------------------ the wild stallion

/**
 * The three stallions who look back at you on the Running Ground (V2-PLAN 3, "Choosing him"; order 4.4). They
 * differ in coat and in manner, and in nothing with a number on it: the ride that breaks each is the same ride.
 * The bold one lets a walker come near and stands longest to look at him; the proud one keeps his pace; the shy
 * one is quick to go. `coat` is the steed's coat (src/actors/steed.ts setCoat) once he is yours.
 */
export const STALLIONS = [
  { id: 'kara', word: 'the dark bay with the blaze', coat: { coat: 0x4d2614, points: 0x120d0b, white: 0.9 }, manner: 'bold' },
  { id: 'boz', word: 'the grey', coat: { coat: 0xa9a6a0, points: 0x3a3838, white: 0.2 }, manner: 'proud' },
  { id: 'sary', word: 'the dun with the dark stripe', coat: { coat: 0x9c8468, points: 0x2a2018, white: 0.3 }, manner: 'shy' },
] as const;
export type Manner = (typeof STALLIONS)[number]['manner'];
/** How each manner meets a rider on foot: how fast he grows wary of him, his lope (m/s), how long he stands to look. */
const MANNER: Record<Manner, { wary: number; pace: number; look: number }> = {
  bold: { wary: 0.75, pace: 4.2, look: 1.5 },
  proud: { wary: 1, pace: 4.9, look: 1 },
  shy: { wary: 1.3, pace: 4.4, look: 0.7 },
};
/** He looks back at a rider between these distances, m, when he is not running from him. */
const LOOK_NEAR = 4;
const LOOK_FAR = 45;

/** One of the three: where he is and what he is doing on the Running Ground. */
class Wild implements Mover {
  x: number;
  z: number;
  yaw = 0;
  speed = 0;
  yawRate = 0;
  state: StallionState = 'lope';
  wary = 0;
  wp: number;
  tx: number;
  tz: number;
  timer = 0;
  grazeIn: number;
  rideT = 0;
  /** seconds he has stood looking back at the rider this time */
  lookT = 0;
  readonly view: StallionView;
  readonly manner: Manner;
  readonly idx: number;
  constructor(idx: number, at: number) {
    this.idx = idx;
    const [x, z] = STALLION_LOOP[at];
    this.x = x;
    this.z = z;
    this.wp = (at + 1) % STALLION_LOOP.length;
    this.tx = STALLION_LOOP[this.wp][0];
    this.tz = STALLION_LOOP[this.wp][1];
    this.yaw = Math.atan2(this.tx - this.x, this.tz - this.z);
    this.grazeIn = 16 + idx * 5;
    this.manner = STALLIONS[idx].manner;
    this.view = { x, z, yaw: this.yaw, speed: 0, state: 'lope', buck: 0, visible: true, coat: idx, looking: false };
  }
}

class Taming implements Mover {
  phase: TamePhase = 'none';
  /** The three; `cur` is the one the rider is nearest (or the one he chose): drawn in the steed's own body. */
  readonly cands: Wild[] = [new Wild(0, 0), new Wild(1, 3), new Wild(2, 5)];
  cur: Wild = this.cands[0];
  /** The one he leapt on, -1 until he has: the other two then go back into the herd. */
  chosen = -1;
  get view(): StallionView {
    return this.cur.view;
  }
  readonly views: readonly StallionView[] = this.cands.map((c) => c.view);
  get x(): number { return this.cur.x; }
  set x(v: number) { this.cur.x = v; }
  get z(): number { return this.cur.z; }
  set z(v: number) { this.cur.z = v; }
  get yaw(): number { return this.cur.yaw; }
  set yaw(v: number) { this.cur.yaw = v; }
  get speed(): number { return this.cur.speed; }
  set speed(v: number) { this.cur.speed = v; }
  get yawRate(): number { return this.cur.yawRate; }
  set yawRate(v: number) { this.cur.yawRate = v; }
  get state(): StallionState { return this.cur.state; }
  set state(v: StallionState) { this.cur.state = v; }
  get wary(): number { return this.cur.wary; }
  set wary(v: number) { this.cur.wary = v; }
  get rideT(): number { return this.cur.rideT; }
  set rideT(v: number) { this.cur.rideT = v; }
  private get wp(): number { return this.cur.wp; }
  private set wp(v: number) { this.cur.wp = v; }
  private get tx(): number { return this.cur.tx; }
  private set tx(v: number) { this.cur.tx = v; }
  private get tz(): number { return this.cur.tz; }
  private set tz(v: number) { this.cur.tz = v; }
  private get timer(): number { return this.cur.timer; }
  private set timer(v: number) { this.cur.timer = v; }
  private get grazeIn(): number { return this.cur.grazeIn; }
  private set grazeIn(v: number) { this.cur.grazeIn = v; }
  canLeap = false;
  /** -1 (falling left) .. 1 (falling right). */
  balance = 0;
  bv = 0;
  buckDir = 1;
  buckT = 2;
  bigBuck = false;
  calm = 0;
  grip = 1;
  tries = 0;
  buck = 0;
  private noise = 0;
  private landX = 0;
  private landZ = 0;
  private buckN = 0;
  private asked = false;
  /** the one a leap now would take */
  private leapTo: Wild | null = null;
  /** the one last in reach, and how long ago (the leap's grace) */
  private lastLeap: Wild | null = null;
  private leapAgo = 99;
  /** seconds since the rider last leaned or gripped on the bronc ride */
  private idleT = 0;
  /** the calm he had when he was last thrown */
  private keptCalm = 0;
  private readonly rng: () => number;
  private readonly logic: Logic;
  private readonly bus: Bus;
  private readonly host: RidingHost;

  constructor(logic: Logic, bus: Bus, host: RidingHost, rng: () => number) {
    this.logic = logic;
    this.bus = bus;
    this.host = host;
    this.rng = rng;
    this.sync();
  }

  /** Quest-driven phase. tameStep / nameStep are mq_horse step indices. */
  resolve(tameStep: number, nameStep: number): void {
    if (this.phase === 'riding' || this.phase === 'thrown') return;
    const p = this.logic.progress('mq_horse');
    // (named, he is yours: the steps after it, the whistle, are his own horse's)
    if ((p && (p.done || p.step > nameStep)) || (!p && this.logic.questState('mq_horse') === 'done')) {
      if (this.phase !== 'done') this.finish();
    } else if (p && p.step === nameStep) {
      if (this.phase !== 'naming') {
        this.phase = 'naming';
        this.gone();
      }
      if (!this.asked) this.askName();
    } else if (p && p.step === tameStep) {
      if (this.phase !== 'approach') this.phase = 'approach';
    } else if (this.phase !== 'none') {
      this.phase = 'none';
    }
  }

  private gone(): void {
    for (const c of this.cands) {
      c.state = 'gone';
      c.speed = 0;
      c.view.visible = false;
      c.view.looking = false;
    }
    this.canLeap = false;
    this.leapTo = null;
  }

  /** The three on the meadow: all of them until one is chosen, then he alone. */
  private inPlay(c: Wild): boolean {
    return this.chosen < 0 || c.idx === this.chosen;
  }

  private finish(): void {
    this.phase = 'done';
    this.gone();
  }

  private askName(): void {
    this.asked = true;
    let answered = false;
    const done = (name: string): void => {
      if (answered) return;
      answered = true;
      const n = (name ?? '').trim().slice(0, 24) || HORSE_NAMES[0];
      this.bus.emit('horse:named', { name: n });
      this.phase = 'done';
    };
    if (this.host.askName) this.host.askName(HORSE_NAMES.slice(), done);
    else done(HORSE_NAMES[0]);
  }

  /** A fright nearby (storm, wolves, a whistle). */
  spook(x: number, z: number, strength: number): void {
    const was = this.cur;
    for (const c of this.cands) {
      if (!this.inPlay(c) || c.state === 'gone' || c.state === 'ridden' || c.state === 'calm') continue;
      this.cur = c;
      if (Math.hypot(x - this.x, z - this.z) < 30 + 60 * strength) this.bolt(x, z, 5);
    }
    this.cur = was;
  }

  leap(): boolean {
    if (!this.canLeap || !this.leapTo) return false;
    this.cur = this.leapTo;
    if (this.chosen < 0) {
      // he is chosen: the other two wheel away into the herd
      this.chosen = this.cur.idx;
      for (const c of this.cands) {
        if (c === this.cur) continue;
        let ax = c.x - this.cur.x;
        let az = c.z - this.cur.z;
        const l = Math.hypot(ax, az) || 1;
        ax /= l;
        az /= l;
        c.state = 'bolt';
        c.timer = 7;
        c.tx = c.x + ax * 70;
        c.tz = c.z + az * 70;
        c.view.looking = false;
      }
    }
    this.phase = 'riding';
    this.state = 'ridden';
    this.canLeap = false;
    this.balance = 0;
    this.bv = 0;
    this.grip = 1;
    this.calm = Math.max(Math.min(0.5, 0.15 * this.tries), this.keptCalm * RIDING.bronc.keep);
    this.idleT = 0;
    this.lastLeap = null;
    this.leapAgo = 99;
    this.buckN = 0;
    this.buckT = 1.6;
    this.buckDir = this.rng() < 0.5 ? -1 : 1;
    this.bigBuck = false;
    this.rideT = 0;
    this.noise = 0;
    this.pickBolt();
    this.host.onLeap?.();
    return true;
  }

  update(dt: number, r: RiderState, input: RidingInput): void {
    switch (this.phase) {
      case 'riding':
        this.ride(dt, input, r);
        break;
      case 'thrown':
        this.afterThrow(dt, r);
        break;
      case 'naming':
      case 'done':
        break;
      case 'approach':
        this.roamAll(dt, r);
        break;
      default:
    }
    // the two not chosen run off into the herd and are let go
    if (this.chosen >= 0) {
      const was = this.cur;
      for (const c of this.cands) {
        if (c.idx === this.chosen || !c.view.visible) continue;
        this.cur = c;
        c.timer -= dt;
        steer(this, dt, c.tx, c.tz, 12, this.host);
        if (c.timer <= 0) {
          c.state = 'gone';
          c.view.visible = false;
        }
      }
      this.cur = was;
    }
    this.buck = Math.max(0, this.buck - dt / 0.6);
    this.sync();
  }

  private sync(): void {
    for (const c of this.cands) {
      const v = c.view;
      v.x = c.x;
      v.z = c.z;
      v.yaw = c.yaw;
      v.speed = c.speed;
      v.state = c.state;
      v.buck = c === this.cur ? this.buck : 0;
    }
  }

  // ---- approach: loping round the Running Ground with the herd

  /** Each of the three in play roams; the one the rider is nearest is `cur`, and a leap takes the one in reach. */
  private roamAll(dt: number, r: RiderState): void {
    let near: Wild | null = null;
    let nd = Infinity;
    let leap: Wild | null = null;
    let ld = Infinity;
    for (const c of this.cands) {
      if (!this.inPlay(c)) continue;
      this.cur = c;
      if (c.state === 'gone') c.view.visible = true;
      const d = this.roam(dt, r);
      if (d < nd) {
        nd = d;
        near = c;
      }
      if (this.canLeap && d < ld) {
        ld = d;
        leap = c;
      }
    }
    // the leap's grace: a press a beat after he went out of reach still takes him, while he is near and not bolting
    if (leap) {
      this.lastLeap = leap;
      this.leapAgo = 0;
    } else if (this.lastLeap) {
      this.leapAgo += dt;
      const c = this.lastLeap;
      if (this.leapAgo <= RIDING.leapGrace && c.state !== 'bolt' && r.alive && !r.mounted && Math.hypot(r.x - c.x, r.z - c.z) <= RIDING.leapRange * 1.5) leap = c;
      else this.lastLeap = null;
    }
    this.leapTo = leap;
    this.canLeap = leap !== null;
    this.cur = this.chosen >= 0 ? this.cands[this.chosen] : near ?? this.cands[0];
  }

  /** One of them roams; the rider's distance from him is returned, and canLeap says whether a leap would take him. */
  private roam(dt: number, r: RiderState): number {
    if (this.state === 'gone' || this.state === 'calm' || this.state === 'ridden') this.state = 'lope';
    const c = this.cur;
    const M = MANNER[c.manner];
    const dx = r.x - this.x;
    const dz = r.z - this.z;
    const d = Math.hypot(dx, dz);
    const rel = angleDelta(this.yaw, Math.atan2(dx, dz));
    const front = Math.abs(rel) < 0.9;
    const svx = Math.sin(this.yaw) * this.speed;
    const svz = Math.cos(this.yaw) * this.speed;
    const closing = d > 0.01 ? -(dx * (r.vx - svx) + dz * (r.vz - svz)) / d : 0;
    const tol = 1 / (1 + 0.6 * this.tries);
    let rate = -0.3;
    if (r.alive) {
      if (r.mounted && d < 25 && r.speed > 3) rate = 0.9;
      else if (d < 16) {
        const sprint = r.speed > RIDING.sprintSpeed;
        if (front && sprint && closing > 2) rate = 1.8 * tol;
        else if (front && d < 7 && r.speed > 1) rate = 0.35 * tol;
        else if (sprint && d < 5) rate = 0.4 * tol;
      }
    }
    if (rate > 0) rate *= M.wary;
    if (this.state === 'bolt') rate = Math.min(rate, -0.15);
    this.wary = clamp(this.wary + rate * dt, 0, 1.2);
    // he looks back at you: a rider on foot in sight, and he not running from him; he stands to look the first
    // while, his head on you (the bold one longest), then goes on with the herd, still watching
    const sees = r.alive && !r.mounted && d >= LOOK_NEAR && d <= LOOK_FAR && this.state !== 'bolt' && this.wary < 0.7;
    if (d > LOOK_FAR + 15) c.lookT = 0;
    c.view.looking = sees;

    if (this.state === 'bolt') {
      this.timer -= dt;
      steer(this, dt, this.tx, this.tz, 12, this.host);
      if (this.timer <= 0 || Math.hypot(this.tx - this.x, this.tz - this.z) < 4) {
        this.state = 'lope';
        this.wp = this.nearestLoop();
      }
    } else if (this.wary >= 1) {
      this.bolt(r.x, r.z, 5);
    } else if (sees && c.lookT < 5 * M.look) {
      c.lookT += dt;
      if (this.state !== 'graze') this.state = this.wary > 0.45 ? 'wary' : 'lope';
      steer(this, dt, this.x + Math.sin(this.yaw), this.z + Math.cos(this.yaw), 0, this.host);
    } else {
      // graze now and then so a walker can catch him; lope the loop otherwise
      if (this.state === 'graze') {
        this.timer -= dt;
        steer(this, dt, this.x + Math.sin(this.yaw), this.z + Math.cos(this.yaw), 0, this.host);
        if (this.timer <= 0) {
          this.state = 'lope';
          this.grazeIn = 14 + this.rng() * 8;
        }
      } else {
        this.grazeIn -= dt;
        if (this.grazeIn <= 0 && this.wary < 0.3) {
          this.state = 'graze';
          this.timer = 2.5 + this.rng() * 1.5;
        }
        const [lx, lz] = STALLION_LOOP[this.wp];
        if (Math.hypot(lx - this.x, lz - this.z) < 5) this.wp = (this.wp + 1) % STALLION_LOOP.length;
        const wary = this.wary > 0.45;
        if (this.state !== 'graze') this.state = wary ? 'wary' : 'lope';
        let pace = wary ? 3.2 : M.pace + 0.5 * Math.sin(this.rideT * 0.7);
        // a walker close by who has not frightened him: he walks, and lets himself be caught
        if (r.alive && !r.mounted && d < RIDING.catchR && this.wary < 0.7) pace = Math.min(pace, G.walk);
        this.rideT += dt;
        steer(this, dt, STALLION_LOOP[this.wp][0], STALLION_LOOP[this.wp][1], this.state === 'graze' ? 0 : pace, this.host);
      }
    }

    this.canLeap =
      this.phase === 'approach' && r.alive && !r.mounted && this.state !== 'bolt' && d <= RIDING.leapRange && Math.abs(rel) >= RIDING.leapArc;
    return d;
  }

  private nearestLoop(): number {
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i < STALLION_LOOP.length; i++) {
      const d = Math.hypot(STALLION_LOOP[i][0] - this.x, STALLION_LOOP[i][1] - this.z);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return (best + 1) % STALLION_LOOP.length;
  }

  /** Gallop off away from (fx, fz) for t seconds, staying near the Running Ground. */
  private bolt(fx: number, fz: number, t: number): void {
    this.state = 'bolt';
    this.timer = t;
    this.wary = 0.6;
    let ax = this.x - fx;
    let az = this.z - fz;
    const l = Math.hypot(ax, az) || 1;
    ax /= l;
    az /= l;
    let x = this.x + ax * 45;
    let z = this.z + az * 45;
    const cx = x - RANGE_C.x;
    const cz = z - RANGE_C.z;
    const cl = Math.hypot(cx, cz);
    if (cl > 32) {
      x = RANGE_C.x + (cx / cl) * 32;
      z = RANGE_C.z + (cz / cl) * 32;
    }
    this.tx = x;
    this.tz = z;
    this.canLeap = false;
  }

  // ---- the bronc ride

  private pickBolt(): void {
    let i = Math.floor(this.rng() * BOLT_POINTS.length);
    for (let k = 0; k < 4; k++) {
      const [bx, bz] = BOLT_POINTS[i];
      if (Math.hypot(bx - this.x, bz - this.z) > 14) break;
      i = (i + 1) % BOLT_POINTS.length;
    }
    this.tx = BOLT_POINTS[i][0];
    this.tz = BOLT_POINTS[i][1];
  }

  private ride(dt: number, input: RidingInput, r: RiderState): void {
    this.rideT += dt;
    const calm = this.calm;
    // he bolts over the meadow, slowing as he gives in
    if (Math.hypot(this.tx - this.x, this.tz - this.z) < 6) this.pickBolt();
    steer(this, dt, this.tx, this.tz, lerp(12, 5, calm), this.host, 6, 1.3);

    // bucks: telegraphed by buckDir / buckT
    this.buckT -= dt;
    const B = RIDING.bronc;
    const holding = input.hold && this.grip > 0;
    const lean = clamp(input.lean, -1, 1);
    // riding him, or a passenger: leaned or gripped lately
    this.idleT = Math.abs(lean) > 0.25 || holding ? 0 : this.idleT + dt;
    const riding = this.idleT < B.engaged;
    if (this.buckT <= 0) {
      const strength = B.buck * (this.bigBuck ? B.big : 1) * (1 - 0.45 * calm) * (holding ? 0.35 : 1) * (riding ? 1 : B.idleBuck);
      this.bv += this.buckDir * strength;
      this.buck = 1;
      this.host.onBuck?.(this.buckDir, this.bigBuck);
      this.buckN++;
      this.buckDir = this.rng() < 0.5 ? -1 : 1;
      this.bigBuck = this.buckN % 4 === 3 || this.rng() < 0.1;
      this.buckT = lerp(1.7, 2.8, calm) + this.rng() * 0.7;
    }

    // drift: a wandering weight shift, and the swing of his turns
    this.noise += (this.rng() * 2 - 1) * dt * 3;
    this.noise -= this.noise * Math.min(1, dt * 0.8);
    this.noise = clamp(this.noise, -1, 1);
    const acc =
      B.lean * lean * (holding ? 0.6 : 1) + B.tip * (1 - 0.5 * calm) * this.balance + B.noise * (1 - 0.6 * calm) * this.noise + 0.35 * this.yawRate - B.damp * this.bv;
    this.bv += acc * dt;
    this.balance += this.bv * dt;

    this.grip = clamp(this.grip + (holding ? -0.45 : 0.2) * dt, 0, 1);
    let ab = Math.abs(this.balance);
    if (ab < RIDING.calmBand) {
      if (riding) this.calm += (dt / B.fill) * (holding ? B.holdFill : 1) * (1 - ab / (RIDING.calmBand * 2));
    } else if (ab > 0.8) this.calm = Math.max(0, this.calm - 0.02 * dt);

    // tipped to the brink while he leans against it, he clings on: a little calm lost, not the ride
    if (ab >= 1 && r.alive && lean * this.balance < 0 && Math.abs(lean) > 0.3) {
      this.balance = Math.sign(this.balance) * 0.9;
      this.bv = 0;
      this.calm = Math.max(0, this.calm - B.cling);
      ab = 0.9;
    }
    if (ab >= 1 || !r.alive) this.thrown();
    else if (this.calm >= 1) this.tamed();
  }

  private thrown(): void {
    const side = this.balance >= 0 ? 1 : -1;
    // rider's right is (-cos yaw, sin yaw)
    this.landX = this.x - Math.cos(this.yaw) * side * 2.2;
    this.landZ = this.z + Math.sin(this.yaw) * side * 2.2;
    this.balance = clamp(this.balance, -1, 1);
    this.keptCalm = this.calm;
    this.tries++;
    this.phase = 'thrown';
    this.bolt(this.landX, this.landZ, 6);
    this.timer = 6;
    this.rideT = 0;
    const dmg = Math.max(1, Math.round(this.logic.stats().maxHp * 0.06));
    this.host.onThrown?.(dmg, this.landX, this.landZ);
  }

  /**
   * The rider left the bronc ride by other means (the Unstuck button, a rescue, a fade to elsewhere):
   * no fall, no hurt, no try counted. The stallion bolts off and circles back as after a throw, so the
   * ride can be tried again. False when no ride was on.
   */
  release(): boolean {
    if (this.phase !== 'riding') return false;
    this.balance = 0;
    this.bv = 0;
    this.phase = 'thrown';
    this.bolt(this.x - Math.sin(this.yaw) * 4, this.z - Math.cos(this.yaw) * 4, 6);
    this.timer = 6;
    this.rideT = 0;
    this.sync();
    return true;
  }

  private afterThrow(dt: number, r: RiderState): void {
    this.rideT += dt;
    if (this.state === 'bolt') {
      this.timer -= dt;
      steer(this, dt, this.tx, this.tz, 12, this.host);
      if (this.timer <= 0) this.state = 'return';
      return;
    }
    // circle back to the rider at a canter, then stand for him
    const d = Math.hypot(r.x - this.x, r.z - this.z);
    steer(this, dt, r.x, r.z, d > 20 ? 9 : 4, this.host);
    if (d < 9 || this.rideT > RIDING.returnWithin - 1) {
      this.phase = 'approach';
      this.state = 'graze';
      this.timer = 6;
      this.wary = 0;
    }
  }

  private tamed(): void {
    this.calm = 1;
    this.state = 'calm';
    this.speed = 0;
    this.balance = 0;
    this.bv = 0;
    this.phase = 'naming';
    this.sync();
    // the one he chose is his horse: his coat is kept with the save
    this.logic.setFlag('horse:coat:' + STALLIONS[this.cur.idx].id);
    this.bus.emit('horse:tamed', {});
    this.host.onTamed?.();
    this.gone();
    if (!this.asked) this.askName();
  }
}

// ------------------------------------------------------------ races and the courier

class RouteGeo {
  readonly x: Float32Array;
  readonly z: Float32Array;
  /** Arc length at each vertex (vertex 0 = start line, vertex i = cps[i-1]). */
  readonly s: Float32Array;
  /** Speed factor 0.5..1 per 2 m sample (corners). */
  readonly f: Float32Array;
  readonly length: number;
  constructor(r: RouteDef) {
    const n = r.cps.length + 1;
    this.x = new Float32Array(n);
    this.z = new Float32Array(n);
    this.s = new Float32Array(n);
    this.x[0] = r.start.x;
    this.z[0] = r.start.z;
    for (let i = 1; i < n; i++) {
      this.x[i] = r.cps[i - 1].x;
      this.z[i] = r.cps[i - 1].z;
      this.s[i] = this.s[i - 1] + Math.hypot(this.x[i] - this.x[i - 1], this.z[i] - this.z[i - 1]);
    }
    this.length = this.s[n - 1];
    const m = Math.ceil(this.length / 2) + 1;
    this.f = new Float32Array(m);
    const p = { x: 0, z: 0, tx: 0, tz: 0, seg: 0 };
    const q = { x: 0, z: 0, tx: 0, tz: 0, seg: 0 };
    for (let k = 0; k < m; k++) {
      this.at(k * 2 - 9, p);
      this.at(k * 2 + 9, q);
      const a = Math.abs(angleDelta(Math.atan2(p.tx, p.tz), Math.atan2(q.tx, q.tz)));
      this.f[k] = 1 - 0.5 * clamp(a / 2.2, 0, 1);
    }
  }
  /** Point and unit tangent at arc length s (clamped), seg is a search hint. */
  at(s: number, o: { x: number; z: number; tx: number; tz: number; seg: number }): void {
    const n = this.x.length;
    s = clamp(s, 0, this.length);
    let i = clamp(o.seg, 0, n - 2);
    while (i < n - 2 && this.s[i + 1] < s) i++;
    while (i > 0 && this.s[i] > s) i--;
    o.seg = i;
    const l = this.s[i + 1] - this.s[i];
    const t = l > 0 ? (s - this.s[i]) / l : 0;
    const dx = this.x[i + 1] - this.x[i];
    const dz = this.z[i + 1] - this.z[i];
    o.x = this.x[i] + dx * t;
    o.z = this.z[i] + dz * t;
    o.tx = l > 0 ? dx / l : 0;
    o.tz = l > 0 ? dz / l : 1;
  }
  factor(s: number): number {
    const k = clamp(Math.round(s / 2), 0, this.f.length - 1);
    return this.f[k];
  }
  /** Seconds to ride the route at vmax (with corner factors and a 4 m/s^2 start). */
  timeAt(vmax: number): number {
    let t = 0;
    for (let k = 0; k < this.f.length - 1; k++) {
      const s = k * 2 + 1;
      const v = Math.min(vmax * this.f[k], Math.sqrt(8 * s + 1));
      t += 2 / v;
    }
    return t;
  }
  /** Distance from a point to the polyline. */
  dist(x: number, z: number): number {
    let best = Infinity;
    for (let i = 0; i < this.x.length - 1; i++) {
      const d = segDist(x, z, this.x[i], this.z[i], this.x[i + 1], this.z[i + 1]);
      if (d < best) best = d;
    }
    return best;
  }
}

const RIVAL_LOOKS = ['red', 'blue', 'white', 'black'];

/**
 * Each race's rivals (order 5.5): three of the valley's named riders (src/game/data/riders.ts), the first the
 * route's best. Each better his time a little each day of the clock (rivalPace), so the rider's best does not
 * stand for ever.
 */
export const RACE_RIVALS: Record<string, string[]> = {
  race_valley: ['serik', 'talgat', 'baurzhan'],
  race_dragon: ['erzhan', 'nurbol', 'daulet'],
  race_sky: ['mukhtar', 'asqar', 'talgat'],
  courier_lotus: ['baurzhan', 'daulet', 'serik'],
};
const riderName = (id: string): string => RIDERS.find((r) => r.id === id)?.name ?? id;
/** A rival's time is this share smaller each day, down to `floor` of it (arcade, 2026-12-15: it was 1.2% a day to 88%). */
export const RIVAL_GAIN = { perDay: 0.004, floor: 0.96 };
/**
 * The race rivals' rubber band: a rival `reach` m ahead of the player rides at (1 - trail) of his pace, one as far
 * behind him at (1 + lead) of it.
 */
export const RIVAL_BAND = { reach: 40, trail: 0.2, lead: 0 };
/**
 * The third rival's share of silver, by route (0.96 where none is given). The Sky Circuit's two long laps at the
 * horse's pace in force (steed.ts PACE) had the sloppy rider second behind him at 0.96 (seed 3, 73.2 s to his ~72):
 * there he rides silver (V2-FINISH 6, last list).
 */
export const RIVAL_THIRD: Record<string, number> = { race_sky: 1 };

/**
 * The time a race's rival i is paced to ride on a day of the clock: the first rides silver, the second scrapes
 * bronze, the third (three-rider races) rides a little inside silver; each a little quicker every day. (Arcade,
 * 2026-12-15: they were paced to beat silver, and the third between gold and silver.)
 */
export function rivalPace(def: ActivityDef, i: number, day: number): number {
  const m = def.medals;
  const base = [m.silver, m.bronze * 0.92, m.silver * (RIVAL_THIRD[def.id] ?? 0.96)][i];
  return base * Math.max(RIVAL_GAIN.floor, 1 - RIVAL_GAIN.perDay * Math.max(0, day));
}

/** The rider's best run, kept in the save to ride against as a ghost: its id, a sample every `dt` s, x and z. */
export interface RaceGhost {
  dt: number;
  xz: number[];
}
const GHOST_DT = 0.2;
const ghostKey = (id: string): string => 'ghost:' + id;
const RACE_LANES = [-2.6, 2.6, -5.2];

class RaceRival {
  readonly view: RivalView = { name: '', look: '', x: 0, y: 0, z: 0, yaw: 0, speed: 0, has: false, done: false };
  s = 0;
  v = 0;
  vmax = 10;
  lane = 0;
  finishT = 0;
  readonly p = { x: 0, z: 0, tx: 0, tz: 0, seg: 0 };
}

class RaceRun {
  readonly view: RaceView = {
    id: '', name: '', kind: 'race', t: 0, next: { x: 0, z: 0, r: 0 }, index: 0, total: 0, lap: 1, laps: 1, state: 'countdown', count: 3,
    medalTimes: { gold: 0, silver: 0, bronze: 0 }, limit: 0, abortIn: -1, result: null,
  };
  readonly result: FinishResult = { activity: '', score: 0, medal: 'none', best: 0, newBest: false, place: 1 };
  active = false;
  readonly rivals: RivalView[] = [];
  /** The rider's own best run on this route, ridden as a ghost (null: none yet). */
  ghost: RivalView | null = null;
  private readonly ghostView: RivalView = { name: 'Your best', look: 'ghost', x: 0, y: 0, z: 0, yaw: 0, speed: 0, has: false, done: false };
  private ghostRun: RaceGhost | null = null;
  /** this run's own trail, kept if it is his best */
  private trail: number[] = [];
  private trailT = 0;
  private readonly pool: RaceRival[] = [];
  private nRivals = 0;
  private route!: RouteDef;
  private geo!: RouteGeo;
  private def!: ActivityDef;
  private perLap = 1;
  private countT = 0;
  private dismountT = 0;
  private doneT = 0;
  private px = 0;
  private pz = 0;
  private readonly geos = new Map<string, RouteGeo>();
  private readonly logic: Logic;
  private readonly bus: Bus;
  private readonly host: RidingHost;

  constructor(logic: Logic, bus: Bus, host: RidingHost) {
    this.logic = logic;
    this.bus = bus;
    this.host = host;
    for (const id in RACE_ROUTES) this.geos.set(id, new RouteGeo(RACE_ROUTES[id]));
    for (let i = 0; i < 3; i++) {
      const r = new RaceRival();
      r.view.look = RIVAL_LOOKS[i];
      this.pool.push(r);
    }
  }

  start(id: string, def: ActivityDef): void {
    const route = RACE_ROUTES[id];
    this.route = route;
    this.geo = this.geos.get(id)!;
    this.def = def;
    this.perLap = route.cps.length / route.laps;
    const v = this.view;
    v.id = id;
    v.name = def.name;
    v.kind = def.kind === 'courier' ? 'courier' : 'race';
    v.t = 0;
    v.index = 0;
    v.total = route.cps.length;
    v.laps = route.laps;
    v.lap = 1;
    v.state = 'countdown';
    v.count = RIDING.countdown;
    v.medalTimes.gold = def.medals.gold;
    v.medalTimes.silver = def.medals.silver;
    v.medalTimes.bronze = def.medals.bronze;
    v.limit = def.medals.bronze * RIDING.timeLimit;
    v.abortIn = -1;
    v.result = null;
    this.setNext();
    this.countT = 0;
    this.dismountT = 0;
    this.doneT = 0;
    this.active = true;
    this.px = route.start.x;
    this.pz = route.start.z;

    // rivals: the route's named riders, paced to beat silver, to scrape bronze, and (three-rider races) between
    // gold and silver, each a little quicker every day of the clock (order 5.5)
    this.nRivals = route.rivals;
    this.rivals.length = 0;
    const day = this.logic.day;
    const paces = [0, 1, 2].map((i) => rivalPace(def, i, day));
    // his own best, if he has one, rides with them
    this.trail.length = 0;
    this.trailT = 0;
    const g = this.logic.getBlob<RaceGhost>(ghostKey(id));
    this.ghostRun = g && Array.isArray(g.xz) && g.xz.length >= 4 && g.dt > 0 ? g : null;
    this.ghost = this.ghostRun ? this.ghostView : null;
    if (this.ghost) {
      this.ghost.done = false;
      this.ghost.x = this.ghostRun!.xz[0];
      this.ghost.z = this.ghostRun!.xz[1];
      this.ghost.y = this.host.heightAt(this.ghost.x, this.ghost.z);
    }
    for (let i = 0; i < this.nRivals; i++) {
      const rv = this.pool[i];
      rv.view.name = riderName((RACE_RIVALS[id] ?? RACE_RIVALS.race_valley)[i]);
      rv.s = 0;
      rv.v = 0;
      rv.lane = RACE_LANES[i];
      rv.finishT = 0;
      rv.p.seg = 0;
      rv.view.done = false;
      rv.view.time = undefined;
      rv.view.has = false;
      // bisection: vmax such that the route takes `pace` seconds
      let lo = 3;
      let hi: number = G.gallop;
      for (let k = 0; k < 14; k++) {
        const mid = (lo + hi) / 2;
        if (this.geo.timeAt(mid) > paces[i]) lo = mid;
        else hi = mid;
      }
      rv.vmax = hi;
      this.placeRival(rv);
      this.rivals.push(rv.view);
    }
    this.host.freeze?.(true);
    this.host.placeRider?.(route.start.x, route.start.z, route.start.yaw);
    this.host.onCountdown?.(id, v.count);
  }

  private setNext(): void {
    const v = this.view;
    const c = this.route.cps[Math.min(v.index, v.total - 1)];
    v.next.x = c.x;
    v.next.z = c.z;
    v.next.r = c.r;
    v.lap = Math.min(this.route.laps, 1 + Math.floor(v.index / this.perLap));
  }

  private placeRival(rv: RaceRival): void {
    const g = this.geo;
    g.at(rv.s, rv.p);
    const p = rv.p;
    // lanes merge toward the line through tight corners
    const lane = rv.lane * (0.4 + 0.6 * g.factor(rv.s));
    const x = p.x - p.tz * lane;
    const z = p.z + p.tx * lane;
    const vw = rv.view;
    vw.x = x;
    vw.z = z;
    vw.y = this.host.heightAt(x, z);
    vw.yaw = Math.atan2(p.tx, p.tz);
    vw.speed = rv.v;
  }

  /** Arc progress of the rider along the route (approximate). */
  private riderS(r: RiderState): number {
    const i = this.view.index;
    const g = this.geo;
    const next = g.s[Math.min(i + 1, g.s.length - 1)];
    const prev = g.s[Math.min(i, g.s.length - 1)];
    return Math.max(prev, next - Math.hypot(r.x - g.x[i + 1 < g.x.length ? i + 1 : i], r.z - g.z[i + 1 < g.z.length ? i + 1 : i]));
  }

  abort(reason: AbortReason): void {
    if (!this.active) return;
    const wasCounting = this.view.state === 'countdown';
    this.active = false;
    this.rivals.length = 0;
    this.ghost = null;
    if (wasCounting) this.host.freeze?.(false);
    if (this.view.state !== 'done') this.host.onAbort?.(this.view.id, reason);
  }

  update(dt: number, r: RiderState): void {
    const v = this.view;
    if (v.state === 'countdown') {
      this.countT += dt;
      if (this.countT >= 1) {
        this.countT -= 1;
        v.count--;
        this.host.onCountdown?.(v.id, v.count);
        if (v.count <= 0) {
          v.state = 'run';
          v.t = 0;
          this.host.freeze?.(false);
        }
      }
      this.px = r.x;
      this.pz = r.z;
      return;
    }
    if (v.state === 'done') {
      this.doneT += dt;
      this.stepRivals(dt, r);
      if (this.doneT > 5) {
        this.active = false;
        this.rivals.length = 0;
        this.ghost = null;
      }
      return;
    }

    v.t += dt;
    this.stepRivals(dt, r);
    // his trail, for the ghost if this run is his best
    this.trailT -= dt;
    if (this.trailT <= 0) {
      this.trailT += GHOST_DT;
      this.trail.push(Math.round(r.x * 100) / 100, Math.round(r.z * 100) / 100);
    }

    // aborts
    if (!r.alive) return this.abort('died');
    if (!r.mounted) {
      this.dismountT += dt;
      v.abortIn = Math.max(0, RIDING.dismountGrace - this.dismountT);
      if (this.dismountT >= RIDING.dismountGrace) return this.abort('dismounted');
    } else {
      this.dismountT = 0;
      v.abortIn = -1;
    }
    if (this.geo.dist(r.x, r.z) > RIDING.offRoute) return this.abort('off-route');
    // a rider wedged somewhere or lost is not held forever: the clock runs out
    const left = v.limit - v.t;
    if (left <= 0) return this.abort('time');
    if (left < RIDING.timeWarn) v.abortIn = v.abortIn < 0 ? left : Math.min(v.abortIn, left);

    // checkpoints, in order, mounted, swept from the last position; a near miss counts (gateCatch), and a later gate
    // reached counts the ones skipped on the way to it (arcade, 2026-12-15)
    if (r.mounted) {
      const cps = this.route.cps;
      let hit = -1;
      for (let j = v.index; j <= v.index + 2 && j < v.total; j++) {
        const cj = cps[j];
        if (segDist(cj.x, cj.z, this.px, this.pz, r.x, r.z) <= cj.r * RIDING.gateCatch) {
          hit = j;
          break;
        }
      }
      if (hit >= 0) {
        v.index = hit + 1;
        if (v.index >= v.total) {
          this.finish();
        } else {
          this.setNext();
          this.host.onCheckpoint?.(v.index, v.total);
        }
      }
    }
    this.px = r.x;
    this.pz = r.z;
  }

  /** The ghost where his best run was this far into it. */
  private stepGhost(): void {
    const G0 = this.ghostRun, gv = this.ghost;
    if (!G0 || !gv) return;
    const n = G0.xz.length / 2, u = this.view.t / G0.dt;
    const i = Math.min(n - 2, Math.floor(u)), f = Math.min(1, u - i);
    const x0 = G0.xz[i * 2], z0 = G0.xz[i * 2 + 1], x1 = G0.xz[i * 2 + 2], z1 = G0.xz[i * 2 + 3];
    gv.x = x0 + (x1 - x0) * f;
    gv.z = z0 + (z1 - z0) * f;
    gv.y = this.host.heightAt(gv.x, gv.z);
    const d = Math.hypot(x1 - x0, z1 - z0);
    if (d > 1e-3) gv.yaw = Math.atan2(x1 - x0, z1 - z0);
    gv.speed = gv.done ? 0 : d / G0.dt;
    gv.done = u >= n - 1;
  }

  private stepRivals(dt: number, r: RiderState): void {
    if (this.view.state === 'run') this.stepGhost();
    const g = this.geo;
    const run = this.view.state === 'run' || this.view.state === 'done';
    const ps = this.view.state === 'done' ? g.length : this.riderS(r);
    for (let i = 0; i < this.nRivals; i++) {
      const rv = this.pool[i];
      if (!run) continue;
      if (rv.view.done) {
        rv.v = Math.max(0, rv.v - 6 * dt);
        rv.s = Math.min(g.length, rv.s + rv.v * dt);
      } else {
        // rubber band, in the player's favour (arcade, 2026-12-15): they hold their pace when he leads and ease off
        // hard when he trails (it was +10% when he led, -12% at 50 m behind)
        const lead = clamp((ps - rv.s) / RIVAL_BAND.reach, -1, 1);
        const band = lead > 0 ? 1 + RIVAL_BAND.lead * lead : 1 + RIVAL_BAND.trail * lead;
        const target = Math.min(G.gallop, rv.vmax * g.factor(rv.s) * band);
        rv.v = rv.v < target ? Math.min(target, rv.v + 4 * dt) : Math.max(target, rv.v - 7 * dt);
        rv.s += rv.v * dt;
        if (rv.s >= g.length) {
          rv.s = g.length;
          rv.view.done = true;
          rv.finishT = this.view.t;
          rv.view.time = Math.round(rv.finishT * 100) / 100;
        }
      }
      this.placeRival(rv);
    }
  }

  private finish(): void {
    const v = this.view;
    v.state = 'done';
    v.index = v.total;
    this.doneT = 0;
    const score = Math.round(v.t * 100) / 100;
    // (arcade, 2026-12-15 finish: a run finished inside the race's time is a bronze at least: a rider who trots it
    // through every gate has his medal, and First Baiga with it; silver and gold are still the clock's)
    const timed = medalFor(this.def, score);
    const medal = ARCADE.on && timed === 'none' ? 'bronze' : timed;
    const prev = this.logic.bestScore(v.id);
    const newBest = prev === undefined || score < prev;
    let ahead = 0;
    for (let i = 0; i < this.nRivals; i++) if (this.pool[i].view.done) ahead++;
    const res = this.result;
    res.activity = v.id;
    res.score = score;
    res.medal = medal;
    res.best = newBest ? score : prev!;
    res.newBest = newBest;
    res.place = ahead + 1;
    // his best is kept as a ghost to ride against next time (order 5.5)
    if (newBest) {
      this.trail.push(Math.round(this.px * 100) / 100, Math.round(this.pz * 100) / 100);
      this.logic.setBlob(ghostKey(v.id), { dt: GHOST_DT, xz: this.trail.slice() } satisfies RaceGhost);
    }
    v.result = res;
    this.bus.emit('activity:done', { activity: v.id, score, medal });
    this.host.onFinish?.(res);
  }
}

// ------------------------------------------------------------ kokpar

class KRival implements Mover {
  readonly view: RivalView = { name: '', look: '', x: 0, y: 0, z: 0, yaw: 0, speed: 0, has: false, done: false };
  x = 0;
  z = 0;
  yaw = 0;
  speed = 0;
  yawRate = 0;
  skill = 0.5;
  maxV = 12;
  react = 0.5;
  closeT = 0;
  shakeT = 0;
  grabT = 0;
  homeA = 0;
}


class KokparMatch {
  readonly view: KokparView;
  readonly tugView: TugView = { t: 0, need: K.tugNeed, rival: 0, mode: 'keep' };
  readonly result: FinishResult = { activity: 'kokpar', score: 0, medal: 'none', best: 0, newBest: false, place: 0 };
  active = false;
  private readonly rv: KRival[] = [];
  /** -2 none, -1 player, 0.. rival. */
  private carrier = -2;
  private countT = 0;
  private resetT = 0;
  private doneT = 0;
  private dismountT = 0;
  /** he is past the pennants (warned once each time he goes out) */
  private outside = false;
  private pullPrev = 0;
  private stealCool = 0;
  private tugT = 0;
  /**
   * K.edge's range: how far the player runs ahead of a four-goal pace. The
   * rivals sharpen when he leads and ease off when he trails (arcade,
   * 2026-12-15: easing off further than they sharpen).
   */
  private edge = 0;
  private def!: ActivityDef;
  /** the team played: how they play */
  private style: 'tug' | 'barge' = 'tug';
  private holdPrev = false;
  /** seconds since the loose goat was last in the rider's reach (the grab's grace) */
  private grabAgo = 99;
  /** a barging rider's time alongside the carrier */
  private bargeT: number[] = [0, 0, 0, 0];
  private readonly rng: () => number;
  private readonly logic: Logic;
  private readonly bus: Bus;
  private readonly host: RidingHost;

  constructor(logic: Logic, bus: Bus, host: RidingHost, rng: () => number) {
    this.logic = logic;
    this.bus = bus;
    this.host = host;
    this.rng = rng;
    const rivals: RivalView[] = [];
    for (let i = 0; i < 4; i++) {
      const k = new KRival();
      k.view.look = RIVAL_LOOKS[i];
      k.homeA = (i / 4) * TAU + 0.4;
      this.rv.push(k);
      rivals.push(k.view);
    }
    this.view = {
      t: 0, left: K.match, score: 0, rivalScore: 0, state: 'countdown', count: 3, carrier: 'none', carcass: { x: KOKPAR_FIELD.x, z: KOKPAR_FIELD.z },
      goal: KOKPAR_FIELD.goal, rivalGoal: KOKPAR_FIELD.rivalGoal, rivals, tug: null, canGrab: false, canShoulder: false, brace: false, speedCap: NO_CAP, result: null,
    };
  }

  start(def: ActivityDef): void {
    this.def = def;
    // the team that plays: its riders, their skill and their game
    const team = KOKPAR_TEAMS[def.id] ?? KOKPAR_TEAMS.kokpar;
    this.style = team.style;
    this.result.activity = def.id;
    this.rv.forEach((k, i) => {
      k.view.name = team.names[i];
      k.view.look = team.style === 'barge' ? 'naiman' : RIVAL_LOOKS[i];
      k.skill = team.skill[i];
      k.maxV = K.rivalV[0] + K.rivalV[1] * k.skill;
      k.react = K.rivalReact[0] - K.rivalReact[1] * k.skill;
    });
    this.bargeT.fill(0);
    const v = this.view;
    v.t = 0;
    v.left = K.match;
    v.score = 0;
    v.rivalScore = 0;
    v.state = 'countdown';
    v.count = RIDING.countdown;
    v.tug = null;
    v.canGrab = false;
    v.canShoulder = false;
    v.brace = false;
    v.speedCap = NO_CAP;
    v.result = null;
    this.carrier = -2;
    this.setCarrierView();
    v.carcass.x = KOKPAR_FIELD.x;
    v.carcass.z = KOKPAR_FIELD.z;
    this.countT = 0;
    this.dismountT = 0;
    this.outside = false;
    this.stealCool = 0;
    this.edge = 0;
    this.active = true;
    for (const k of this.rv) {
      k.x = KOKPAR_FIELD.x + Math.sin(k.homeA) * 12;
      k.z = KOKPAR_FIELD.z + Math.cos(k.homeA) * 12;
      k.yaw = Math.atan2(KOKPAR_FIELD.x - k.x, KOKPAR_FIELD.z - k.z);
      k.speed = 0;
      k.yawRate = 0;
      k.closeT = 0;
      k.shakeT = 0;
      k.grabT = 0;
      this.sync(k);
    }
    // the player lines up at his own end, facing the goat
    const sx = KOKPAR_FIELD.x - 14;
    this.host.freeze?.(true);
    this.host.placeRider?.(sx, KOKPAR_FIELD.z, Math.PI / 2);
    this.host.onCountdown?.('kokpar', v.count);
  }

  private sync(k: KRival): void {
    // the field is fenced by the crowd
    const C = KOKPAR_FIELD;
    const dx = k.x - C.x;
    const dz = k.z - C.z;
    const d = Math.hypot(dx, dz);
    if (d > C.r) {
      k.x = C.x + (dx / d) * C.r;
      k.z = C.z + (dz / d) * C.r;
    }
    const w = k.view;
    w.x = k.x;
    w.z = k.z;
    w.y = this.host.heightAt(k.x, k.z);
    w.yaw = k.yaw;
    w.speed = k.speed;
  }

  private setCarrierView(): void {
    const v = this.view;
    v.carrier = this.carrier === -2 ? 'none' : this.carrier === -1 ? 'player' : this.carrier;
    for (let i = 0; i < this.rv.length; i++) this.rv[i].view.has = this.carrier === i;
  }

  private cue(name: KokparCue): void {
    this.host.onCue?.(name, this.view.carcass.x, this.view.carcass.z);
  }

  abort(reason: AbortReason): void {
    if (!this.active) return;
    if (this.view.state === 'countdown') this.host.freeze?.(false);
    this.active = false;
    this.view.tug = null;
    if (this.view.state !== 'done') this.host.onAbort?.('kokpar', reason);
  }

  /**
   * Interact means "pull" here, not "get down", from the countdown to the end: the rider has the goat, is in a tug,
   * is reaching for it, or is riding for a rival who has it, and a press that put him down there lost him the match
   * (Gate 4, Codex: after a steal he took E for the goat 8 m from its carrier and was on foot). (A tug holds the horse
   * under a canter, where interact would otherwise dismount.)
   */
  holdsRider(r: RiderState): boolean {
    return this.active && this.view.state !== 'done' && r.mounted;
  }

  grab(r: RiderState): boolean {
    const v = this.view;
    if (!this.active || v.state !== 'play' || this.carrier !== -2 || !v.canGrab) return false;
    this.carrier = -1;
    this.setCarrierView();
    // snatched from under a rival's hand: straight into a tug
    let near = -1;
    let nd = 2.5;
    for (let i = 0; i < this.rv.length; i++) {
      const k = this.rv[i];
      const d = Math.hypot(k.x - r.x, k.z - r.z);
      if (d < nd && k.shakeT <= 0) {
        nd = d;
        near = i;
      }
    }
    // (snatched at more than a canter, he is past the rival's hand before it closes)
    if (near >= 0 && Math.abs(r.speed) < K.grabSpeed) this.startTug(near, 'keep');
    this.cue('grab');
    return true;
  }

  update(dt: number, r: RiderState, input: RidingInput): void {
    const v = this.view;
    // mashes: rising edges of pull
    const pull = clamp(input.pull, 0, 1);
    const mash = pull >= 0.5 && this.pullPrev < 0.5 ? 1 : 0;
    this.pullPrev = pull;

    if (v.state === 'countdown') {
      this.countT += dt;
      if (this.countT >= 1) {
        this.countT -= 1;
        v.count--;
        this.host.onCountdown?.('kokpar', v.count);
        if (v.count <= 0) {
          v.state = 'play';
          this.host.freeze?.(false);
          this.cue('whistle');
        }
      }
      return;
    }
    if (v.state === 'done') {
      this.doneT += dt;
      for (const k of this.rv) {
        steer(k, dt, k.x + Math.sin(k.yaw) * 5, k.z + Math.cos(k.yaw) * 5, 0, null);
        this.sync(k);
      }
      if (this.doneT > 5) this.active = false;
      return;
    }

    v.t += dt;
    v.left = Math.max(0, K.match - v.t);
    this.edge = clamp((v.score - v.t / 30) / 2, K.edge[0], K.edge[1]);
    if (!r.alive) return this.abort('died');
    const off = Math.hypot(r.x - KOKPAR_FIELD.x, r.z - KOKPAR_FIELD.z);
    if (off > KOKPAR_FIELD.r + K.leaveR) return this.abort('left-field');
    // past the pennants he is told, once each time he goes out, how far on the match is lost (Gate 4 B25: the match
    // ended with nothing on the ground or the screen to say where the field stopped)
    const out = off > KOKPAR_FIELD.r + K.warnR;
    if (out && !this.outside) this.host.onCue?.('edge', r.x, r.z);
    this.outside = out;
    if (!r.mounted) {
      if (this.carrier === -1) this.drop(r.x, r.z);
      this.dismountT += dt;
      if (this.dismountT >= RIDING.dismountGrace) return this.abort('dismounted');
    } else this.dismountT = 0;
    this.stealCool = Math.max(0, this.stealCool - dt);

    if (v.state === 'reset') {
      this.resetT -= dt;
      // the goat goes back in when the rider is back to the middle (arcade: the referee waits for him), or waitMax s on
      const back = Math.hypot(r.x - KOKPAR_FIELD.x, r.z - KOKPAR_FIELD.z) <= K.waitR;
      if (this.resetT <= 0 && (back || this.resetT <= -K.waitMax)) {
        v.state = 'play';
        const a = this.rng() * TAU;
        const d = this.rng() * K.throwIn;
        v.carcass.x = KOKPAR_FIELD.x + Math.sin(a) * d;
        v.carcass.z = KOKPAR_FIELD.z + Math.cos(a) * d;
        this.cue('whistle');
      }
    }

    // the tug
    if (v.tug) this.tug(dt, pull, mash);

    // the player
    if (this.carrier === -1) {
      v.carcass.x = r.x;
      v.carcass.z = r.z;
      const gl = KOKPAR_FIELD.goal;
      // a goal needs clean possession: win the tug first
      if (v.state === 'play' && !v.tug && Math.hypot(r.x - gl.x, r.z - gl.z) <= gl.r * K.goalCatch) {
        v.score++;
        this.cue('goal');
        this.toReset();
      }
    } else if (this.carrier >= 0 && !v.tug && this.stealCool <= 0 && r.mounted && ((input.hold && !this.holdPrev) || mash)) {
      // the shoulder: ridden into the carrier alongside, no slower than him, the goat is knocked loose; a snatch at
      // it (a pull pressed) alongside does it too (arcade, 2026-12-15: it was the shoulder alone, and a miss cost 1.5 s)
      const k = this.rv[this.carrier];
      if (Math.hypot(k.x - r.x, k.z - r.z) <= K.shoulderR && Math.abs(r.speed) + K.shoulderGive >= k.speed) {
        k.shakeT = 2;
        this.drop(k.x, k.z);
        this.stealCool = 1;
        this.cue('steal');
      } else this.stealCool = K.missCool;
    } else if (this.carrier >= 0 && !v.tug && this.stealCool <= 0 && r.mounted && pull >= 0.5) {
      const k = this.rv[this.carrier];
      if (Math.hypot(k.x - r.x, k.z - r.z) <= K.tugR) this.startTug(this.carrier, 'steal');
    }
    this.holdPrev = input.hold;
    v.speedCap = v.tug ? K.tugSpeed : this.carrier === -1 ? K.carrySpeed : NO_CAP;
    // the goat in reach, at any pace; a press a beat after it went by still takes it (arcade, 2026-12-15)
    // (reached down for at a gallop it is nearer: a rider who checks his horse at the goat takes it from farther)
    const goatD = Math.hypot(r.x - v.carcass.x, r.z - v.carcass.z);
    const loose = v.state === 'play' && this.carrier === -2 && r.mounted;
    const reach = Math.abs(r.speed) > K.grabSpeed ? K.gallopReach : K.grabReach;
    if (loose && goatD <= reach) this.grabAgo = 0;
    else this.grabAgo += dt;
    v.canGrab = loose && (goatD <= reach || (this.grabAgo <= K.grabGrace && goatD <= reach * 2));
    // what the prompt offers: the shoulder on a rival carrier alongside, the brace against a barging one
    v.canShoulder = false;
    v.brace = false;
    if (v.state === 'play' && !v.tug && r.mounted) {
      if (this.carrier >= 0 && this.stealCool <= 0) {
        const k = this.rv[this.carrier];
        v.canShoulder = Math.hypot(k.x - r.x, k.z - r.z) <= K.shoulderR && Math.abs(r.speed) + K.shoulderGive >= k.speed;
      } else if (this.carrier === -1 && this.style === 'barge') {
        v.brace = this.rv.some((k) => k.shakeT <= 0 && Math.hypot(k.x - r.x, k.z - r.z) <= K.shoulderR + 1);
      }
    }

    // the barging team shoulders the rider off the goat: alongside him a moment, unless he braces (hold)
    if (this.style === 'barge' && this.carrier === -1 && !v.tug && v.state === 'play') {
      for (let i = 0; i < this.rv.length; i++) {
        const k = this.rv[i];
        const near = k.shakeT <= 0 && Math.hypot(k.x - r.x, k.z - r.z) <= K.shoulderR;
        this.bargeT[i] = near ? this.bargeT[i] + dt : 0;
        if (this.bargeT[i] < K.bargeAfter * (1.2 - 0.4 * k.skill)) continue;
        this.bargeT[i] = 0;
        k.shakeT = 1.5;
        if (input.hold) continue;
        this.drop(r.x + (k.x - r.x) * 0.5, r.z + (k.z - r.z) * 0.5);
        break;
      }
    }

    // rivals
    for (let i = 0; i < this.rv.length; i++) this.stepRival(i, dt, r);

    if (v.t >= K.match) this.end();
  }

  /** 0..1: how far the rivals are ahead on goals (the catch-up) */
  private behind(): number {
    return clamp((this.view.rivalScore - this.view.score) / K.catchUp.behind, 0, 1);
  }

  private drop(x: number, z: number): void {
    this.carrier = -2;
    this.view.carcass.x = x;
    this.view.carcass.z = z;
    this.view.tug = null;
    this.setCarrierView();
    this.cue('lost');
  }

  private toReset(): void {
    const v = this.view;
    this.carrier = -2;
    v.tug = null;
    this.setCarrierView();
    v.state = 'reset';
    this.resetT = K.resetT;
    v.carcass.x = KOKPAR_FIELD.x;
    v.carcass.z = KOKPAR_FIELD.z;
    for (const k of this.rv) {
      k.closeT = 0;
      k.grabT = 0;
    }
  }

  private startTug(i: number, mode: 'keep' | 'steal'): void {
    const t = this.tugView;
    t.rival = i;
    t.mode = mode;
    t.need = K.tugNeed;
    t.t = mode === 'keep' ? K.tugNeed * 0.5 : K.tugNeed * 0.3;
    this.view.tug = t;
    this.tugT = 0;
    this.rv[i].closeT = 0;
  }

  private tug(dt: number, pull: number, mash: number): void {
    const t = this.tugView;
    const k = this.rv[t.rival];
    const strength = (K.tugRival[0] + K.tugRival[1] * k.skill) * (1 + 0.25 * this.edge) * (1 - K.catchUp.tug * this.behind());
    t.t += pull * K.tugPull * dt + mash * K.tugMash - strength * dt;
    this.tugT += dt;
    // a long stalemate goes to whoever has more of the goat
    if (this.tugT >= K.tugMax) t.t = t.t >= t.need * 0.5 ? t.need : 0;
    if (t.t >= t.need) {
      this.view.tug = null;
      k.shakeT = 2.5;
      k.closeT = 0;
      if (t.mode === 'steal') {
        this.carrier = -1;
        this.setCarrierView();
        this.cue('steal');
      }
    } else if (t.t <= 0) {
      this.view.tug = null;
      if (t.mode === 'keep') {
        this.carrier = t.rival;
        k.grabT = 0;
        this.setCarrierView();
        this.cue('lost');
        this.stealCool = 1;
      } else this.stealCool = 3;
    }
  }

  private stepRival(i: number, dt: number, r: RiderState): void {
    const k = this.rv[i];
    const v = this.view;
    const C = KOKPAR_FIELD;
    k.shakeT = Math.max(0, k.shakeT - dt);
    const tug = v.tug;

    // locked side by side with the player while the two wrestle for the goat
    if (tug && tug.rival === i) {
      const side = (i & 1) === 0 ? 1 : -1;
      k.yaw = r.yaw;
      k.speed = r.speed;
      k.x = r.x - Math.cos(r.yaw) * side * 1.5;
      k.z = r.z + Math.sin(r.yaw) * side * 1.5;
      this.sync(k);
      return;
    }

    let tx = C.x;
    let tz = C.z;
    const maxV = Math.min(13.5, k.maxV + 0.6 * this.edge);
    let sp = maxV;
    const dP = Math.hypot(r.x - k.x, r.z - k.z);
    const barge = this.style === 'barge';
    const defender = !barge && i >= 2;
    if (v.state === 'reset') {
      if (defender) {
        // the two sharp ones guard the player's kazan, the others face off in the middle
        const side = i === 2 ? 5 : -5;
        tx = lerp(C.x, C.goal.x, 0.5);
        tz = lerp(C.z, C.goal.z, 0.5) + side;
      } else {
        tx = C.x + Math.sin(k.homeA) * 8;
        tz = C.z + Math.cos(k.homeA) * 8;
      }
      sp = 6;
    } else if (this.carrier === -2) {
      tx = v.carcass.x;
      tz = v.carcass.z;
      const d = Math.hypot(tx - k.x, tz - k.z);
      if (d < 9) sp = Math.min(sp, 4 + d * 0.5);
      // (the rider at the goat has the first go at it: a rival leaves it to him while he is within yield m of it)
      const contested = r.mounted && Math.hypot(r.x - tx, r.z - tz) <= K.yieldR;
      if (d < 1.6 && k.speed < (barge ? K.snatchSpeed : K.grabSpeed) && k.shakeT <= 0 && !contested) {
        k.grabT += dt;
        if (k.grabT >= k.react * (1 - 0.2 * this.edge)) {
          this.carrier = i;
          k.grabT = 0;
          this.setCarrierView();
        }
      } else k.grabT = Math.max(0, k.grabT - dt);
    } else if (this.carrier === -1) {
      // chase the player: the sharp ones cut him off from his kazan
      const lead = 0.3 + 0.4 * k.skill;
      tx = r.x + r.vx * lead;
      tz = r.z + r.vz * lead;
      if (defender && dP > 3) {
        tx = lerp(r.x, C.goal.x, 0.35);
        tz = lerp(r.z, C.goal.z, 0.35);
      }
      if (dP < 4) {
        // come alongside rather than into him
        const side = (i & 1) === 0 ? 1 : -1;
        tx = r.x - Math.cos(r.yaw) * side * 1.4 + r.vx * 0.3;
        tz = r.z + Math.sin(r.yaw) * side * 1.4 + r.vz * 0.3;
        sp = Math.min(maxV, r.speed + 1.5);
      }
      if (!barge && !tug && k.shakeT <= 0 && dP <= K.tugR) {
        k.closeT += dt;
        if (k.closeT >= K.tugAfter) this.startTug(i, 'keep');
      } else k.closeT = Math.max(0, k.closeT - dt * 0.5);
    } else if (this.carrier === i) {
      const gl = C.rivalGoal;
      tx = gl.x;
      tz = gl.z;
      sp = maxV * (tug ? 0.45 : K.rivalCarry) * (1 - K.catchUp.carry * this.behind());
      if (v.state === 'play' && Math.hypot(gl.x - k.x, gl.z - k.z) <= gl.r) {
        v.rivalScore++;
        this.cue('whistle');
        this.toReset();
      }
    } else {
      // escort the rival carrier: ride between him and the player
      const c = this.rv[this.carrier];
      tx = lerp(c.x, r.x, 0.35);
      tz = lerp(c.z, r.z, 0.35);
      sp = maxV * 0.9;
    }

    // separation from the other riders and the player
    let sx = 0;
    let sz = 0;
    for (let j = -1; j < this.rv.length; j++) {
      if (j === i) continue;
      const ox = j < 0 ? r.x : this.rv[j].x;
      const oz = j < 0 ? r.z : this.rv[j].z;
      const dx = k.x - ox;
      const dz = k.z - oz;
      const d = Math.hypot(dx, dz);
      const R = j < 0 ? 1.2 : 3;
      if (d < R && d > 1e-3) {
        sx += (dx / d) * (R - d);
        sz += (dz / d) * (R - d);
      }
    }
    tx += sx * 3;
    tz += sz * 3;
    // stay on the field
    const cx = tx - C.x;
    const cz = tz - C.z;
    const cl = Math.hypot(cx, cz);
    if (cl > C.r - 2) {
      tx = C.x + (cx / cl) * (C.r - 2);
      tz = C.z + (cz / cl) * (C.r - 2);
    }
    steer(k, dt, tx, tz, sp, null, 4.5);
    this.sync(k);
  }

  private end(): void {
    const v = this.view;
    v.state = 'done';
    v.tug = null;
    v.canGrab = v.canShoulder = v.brace = false;
    this.doneT = 0;
    if (this.carrier === -1) {
      this.carrier = -2;
      this.setCarrierView();
    }
    const score = v.score;
    const medal = medalFor(this.def, score);
    const prev = this.logic.bestScore(this.def.id);
    const newBest = prev === undefined || score > prev;
    const res = this.result;
    res.score = score;
    res.medal = medal;
    res.best = newBest ? score : prev!;
    res.newBest = newBest;
    res.place = 0;
    v.result = res;
    this.cue('end');
    this.bus.emit('activity:done', { activity: this.def.id, score, medal });
    this.host.onFinish?.(res);
  }
}

// ------------------------------------------------------------ the facade

export class Riding {
  /** The wild herd (src/game/ai/herd.ts). Index 0 is inactive: draw `stallion` instead. */
  readonly herd: Herd;
  /** Stable 0..1 coat seed per herd horse. */
  readonly herdCoat: Float32Array;
  /** Wolf positions for the herd (x0, z0, x1, z1, ...); see setWolves. */
  readonly wolves = new Float32Array(32);
  wolfCount = 0;
  /** Default output buffer of near(). */
  readonly nearOut = new Int32Array(64);
  /** Start-post prompt when the rider is near one and nothing is running. */
  offer: ActivityOffer | null = null;
  /** Static route data (checkpoint posts to build, start lines). */
  readonly routes = RACE_ROUTES;

  private readonly logic: Logic;
  private readonly bus: Bus;
  private readonly host: RidingHost;
  private readonly taming: Taming;
  private readonly raceRun: RaceRun;
  private readonly match: KokparMatch;
  private readonly world: AnimalWorld;
  private readonly grid: SpatialGrid;
  private readonly offers = new Map<string, ActivityOffer>();
  private readonly tameStep: number;
  private readonly nameStep: number;
  private readonly courierStep: number;
  private readonly herdNear: number;
  private time = 0;
  private frame = 0;
  private herdAcc = 0;
  /** The post of the race that just ended, kept quiet so a press meant for the horse does not start it again. */
  private quietId = '';
  private quietT = 0;
  private quietX = 0;
  private quietZ = 0;
  private quietMoved = false;
  private wasRacing = false;
  private lastRider: RiderState = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, speed: 0, mounted: false, alive: true };

  constructor(logic: Logic, bus: Bus, host: RidingHost, opts: RidingOpts = {}) {
    this.logic = logic;
    this.bus = bus;
    this.host = host;
    const rng = makeRng(opts.seed ?? 77);
    this.herdNear = opts.herdNear ?? 230;
    this.taming = new Taming(logic, bus, host, rng);
    this.raceRun = new RaceRun(logic, bus, host);
    this.match = new KokparMatch(logic, bus, host, rng);

    this.herd = new Herd(opts.herdSize ?? 300, { seed: opts.seed ?? 1234 });
    this.herd.remove(0);
    this.herdCoat = new Float32Array(this.herd.n);
    for (let i = 0; i < this.herd.n; i++) this.herdCoat[i] = hash2(i, 7, opts.seed ?? 1234);
    this.grid = new SpatialGrid(this.herd.n);
    const self = this;
    this.world = {
      time: 0,
      heightAt: (x, z) => host.heightAt(x, z),
      blocked: (x, z) => host.blocked(x, z),
      player: { x: 0, z: 0, speed: 0, mounted: false, concealed: false },
      wolves: this.wolves,
      wolfCount: 0,
      riders: this.riders,
      riderCount: 0,
      cue: (name, i, x, z) => self.host.onHerdCue?.(name, i, x, z),
    };

    const q = logic.data.quests;
    const stepOf = (quest: string, pred: (o: { type: string; activity?: string }) => boolean): number =>
      q[quest] ? q[quest].steps.findIndex((s) => s.objectives.some((o) => pred(o as { type: string; activity?: string }))) : -1;
    this.tameStep = stepOf('mq_horse', (o) => o.type === 'tame');
    this.nameStep = stepOf('mq_horse', (o) => o.type === 'name_horse');
    this.courierStep = stepOf('mq_courier', (o) => o.type === 'activity' && o.activity === 'courier_lotus');

    for (const id in logic.data.activities) {
      const a = logic.data.activities[id];
      let x: number;
      let z: number;
      if (a.kind === 'kokpar') {
        // the camp's match is offered at its own end of the field, the Naiman's at theirs
        x = id === 'kokpar' ? KOKPAR_FIELD.x - 10 : KOKPAR_FIELD.x + 10;
        z = KOKPAR_FIELD.z;
      } else if (RACE_ROUTES[id]) {
        x = RACE_ROUTES[id].start.x;
        z = RACE_ROUTES[id].start.z;
      } else continue;
      this.offers.set(id, { id, name: a.name, desc: a.desc, kind: a.kind, best: undefined, medal: 'none', x, z });
    }
    this.taming.resolve(this.tameStep, this.nameStep);
  }

  // ---------------------------------------------------------------- views

  /** Where breaking the stallion stands. */
  get phase(): TamePhase {
    return this.taming.phase;
  }
  /** The wild stallion (approach, the ride, after a throw): the one of the three the rider is nearest, or the one he chose. */
  get stallion(): StallionView {
    return this.taming.view;
  }
  /** All three stallions (order 4.4): draw each that is visible; `stallion` is one of them. */
  get stallions(): readonly StallionView[] {
    return this.taming.views;
  }
  /** The one he leapt on (index into STALLIONS), -1 until he has. */
  get chosen(): number {
    return this.taming.chosen;
  }
  /** Interact now leaps onto him. */
  get canLeap(): boolean {
    return this.taming.canLeap;
  }
  /** Bronc ride balance -1 (falling left) .. 1 (falling right): thrown at |1|. */
  get balance(): number {
    return this.taming.balance;
  }
  /** Direction of the coming buck (-1 throws you left, 1 right): lean the other way. */
  get buckDir(): number {
    return this.taming.buckDir;
  }
  /** Seconds to the coming buck (show the arrow under ~1 s). */
  get buckT(): number {
    return this.taming.buckT;
  }
  /** The coming buck is a big one: hold. */
  get bigBuck(): boolean {
    return this.taming.bigBuck;
  }
  /** 0..1, he is tamed at 1. */
  get calm(): number {
    return this.taming.calm;
  }
  /** 0..1 grip left for holding. */
  get grip(): number {
    return this.taming.grip;
  }
  /** Times thrown so far. */
  get tries(): number {
    return this.taming.tries;
  }
  /** 0..1 how close he is to bolting during the approach. */
  get wary(): number {
    return Math.min(1, this.taming.wary);
  }
  /** The running race or courier ride, or null. */
  get race(): RaceView | null {
    return this.raceRun.active ? this.raceRun.view : null;
  }
  /** Race rivals to draw as mounted riders (empty when no race). */
  /** The rider's own best on this route, ridden as a ghost during a race (null: no best yet, or no race). */
  get ghost(): RivalView | null {
    return this.raceRun.active ? this.raceRun.ghost : null;
  }

  get rivals(): RivalView[] {
    return this.raceRun.rivals;
  }
  /** The running kokpar match, or null. */
  get kokpar(): KokparView | null {
    return this.match.active ? this.match.view : null;
  }
  /**
   * Interact must not put the rider down: through a kokpar match (it pulls for the goat, or reaches for it), and
   * through a race, from its countdown to its card. Getting down there loses it (Gate 4, Codex B12/B25: after a steal
   * E, taken for the goat, put him on foot and the match was lost). The ease held at a stand still gets him down.
   */
  get saddleBound(): boolean {
    if (!this.lastRider.mounted) return false;
    return this.match.holdsRider(this.lastRider) || (this.raceRun.active && this.raceRun.view.state !== 'done');
  }
  /** A minigame owns the rider (bronc ride, race, kokpar). */
  get busy(): boolean {
    return this.taming.phase === 'riding' || this.raceRun.active || this.match.active;
  }

  // ---------------------------------------------------------------- actions

  /** The one interact button: leap on the stallion, grab the goat, or take the offered activity. */
  interact(): boolean {
    if (this.leap()) return true;
    if (this.grab()) return true;
    if (this.offer) return this.start(this.offer.id);
    return false;
  }

  leap(): boolean {
    return this.taming.leap();
  }

  /** End a bronc ride the rider was taken off by an unstuck rescue or a travel (no throw, no hurt). */
  releaseBronc(): boolean {
    return this.taming.release();
  }

  grab(): boolean {
    return this.match.active && this.match.grab(this.lastRider);
  }

  /** Start an activity: race_valley | race_dragon | race_sky | courier_lotus | kokpar. */
  start(id: string): boolean {
    if (this.busy || !this.available(id)) return false;
    const def = this.logic.data.activities[id];
    this.offer = null;
    if (def.kind === 'kokpar') this.match.start(def);
    else this.raceRun.start(id, def);
    return true;
  }

  /** Give up the running race / courier ride / match (no result). */
  abort(reason: AbortReason = 'cancelled'): void {
    this.raceRun.abort(reason);
    this.match.abort(reason);
  }

  /** Whether an activity can be started now. */
  available(id: string): boolean {
    const def = this.logic.data.activities[id];
    if (!def) return false;
    if (def.kind !== 'kokpar' && !RACE_ROUTES[id]) return false;
    if (!this.logic.hasFlag('unlock:horse')) return false;
    // the Naiman come to play a rider who has a rank at the camp's own game
    if (id === 'kokpar_naiman') return this.logic.medal('kokpar') !== 'none';
    if (def.kind === 'courier') {
      const p = this.logic.progress('mq_courier');
      return (!!p && !p.done && p.step === this.courierStep) || this.logic.questState('mq_courier') === 'done';
    }
    return true;
  }

  /** Scare the herd (and the stallion) from a point: storms, wolves, whistles. strength 0..1 (1 reaches ~100 m). */
  stampede(x: number, z: number, strength = 1): void {
    this.herd.spook(x, z, strength);
    this.taming.spook(x, z, strength);
  }

  /** Herd horses within r of (x, z): indices written to out, returns the count. */
  near(x: number, z: number, r: number, out: Int32Array = this.nearOut): number {
    return this.grid.query(x, z, r, this.herd.x, this.herd.z, out);
  }

  /** The fight's mounted men the herd makes way for this frame (flat x0, z0, yaw0, x1 ...; up to 24). */
  setRiders(xzy: ArrayLike<number>, count: number): void {
    const n = Math.min(count, this.riders.length / 3);
    for (let i = 0; i < n * 3; i++) this.riders[i] = xzy[i];
    this.world.riderCount = n;
  }

  private readonly riders = new Float32Array(72);

  /** Wolves the herd should fear this frame (flat x0, z0, x1, z1 ...; up to 16). */
  setWolves(xz: ArrayLike<number>, count: number): void {
    const n = Math.min(count, this.wolves.length / 2);
    for (let i = 0; i < n * 2; i++) this.wolves[i] = xz[i];
    this.wolfCount = n;
  }

  // ---------------------------------------------------------------- step

  update(dt: number, rider: RiderState, input: RidingInput = ZERO_INPUT): void {
    if (!(dt > 0)) return;
    if (dt > 0.1) dt = 0.1;
    this.time += dt;
    this.frame++;
    const lr = this.lastRider;
    lr.x = rider.x;
    lr.y = rider.y;
    lr.z = rider.z;
    lr.yaw = rider.yaw;
    lr.vx = rider.vx;
    lr.vz = rider.vz;
    lr.speed = rider.speed;
    lr.mounted = rider.mounted;
    lr.alive = rider.alive;
    lr.concealed = rider.concealed;

    // the stallion and the herd
    this.taming.resolve(this.tameStep, this.nameStep);
    this.taming.update(dt, rider, input);
    this.stepHerd(dt, rider);

    // activities
    if (this.raceRun.active) this.raceRun.update(dt, rider);
    if (this.match.active) this.match.update(dt, rider, input);
    const racing = this.raceRun.active && this.raceRun.view.state !== 'done';
    if (this.wasRacing && !racing) {
      this.quietId = this.raceRun.view.id;
      this.quietT = this.time;
      this.quietX = rider.x;
      this.quietZ = rider.z;
      this.quietMoved = false;
    }
    this.wasRacing = racing;
    this.updateOffer(rider);
  }

  private stepHerd(dt: number, rider: RiderState): void {
    const h = this.herd;
    const w = this.world;
    const p = w.player;
    const st = this.taming;
    // when the stallion is in the meadow the bands graze after him
    if (st.view.visible && (st.state === 'lope' || st.state === 'graze' || st.state === 'wary')) {
      const k = Math.min(1, dt * 0.08);
      h.rangeX = clamp(h.rangeX + (st.x - h.rangeX) * k, h.homeX - 30, h.homeX + 30);
      h.rangeZ = clamp(h.rangeZ + (st.z - h.rangeZ) * k, h.homeZ - 30, h.homeZ + 30);
    }
    // (far from the herd's middle it steps one frame in six; not with the rider among its horses at its edge,
    // where they would part round him a step late: clip QA B)
    const far = Math.hypot(rider.x - h.cx, rider.z - h.cz) > this.herdNear && this.near(rider.x, rider.z, 12) === 0;
    this.herdAcc += dt;
    if (far && this.frame % 6 !== 0) return;
    // the player is on the stallion during the ride: the herd sees a galloping rider
    const riding = st.phase === 'riding';
    p.x = riding ? st.x : rider.x;
    p.z = riding ? st.z : rider.z;
    p.speed = riding ? st.speed : rider.speed;
    p.mounted = riding || rider.mounted;
    p.yaw = riding ? st.yaw : rider.yaw;
    p.concealed = !!rider.concealed;
    w.time = this.time;
    w.wolfCount = this.wolfCount;
    h.update(Math.min(0.1, this.herdAcc), w);
    this.herdAcc = 0;
    this.grid.build(h.x, h.z, h.n, h.active);
  }

  private updateOffer(r: RiderState): void {
    this.offer = null;
    if (this.quietId) {
      if (Math.hypot(r.x - this.quietX, r.z - this.quietZ) >= RIDING.offerQuietR) this.quietMoved = true;
      if (this.quietMoved && this.time - this.quietT >= RIDING.offerQuiet) this.quietId = '';
    }
    if (this.busy || !r.alive || this.taming.phase === 'naming') return;
    let best: ActivityOffer | null = null;
    let bd = Infinity;
    for (const o of this.offers.values()) {
      const d = Math.hypot(r.x - o.x, r.z - o.z);
      const reach = o.kind === 'kokpar' ? KOKPAR_FIELD.r + 4 : RIDING.offerR;
      if (d > reach || d >= bd || o.id === this.quietId || !this.available(o.id)) continue;
      best = o;
      bd = d;
    }
    if (best) {
      best.best = this.logic.bestScore(best.id);
      best.medal = this.logic.medal(best.id);
      this.offer = best;
    }
  }

  /** Nothing to release (no bus listeners); kept for symmetry with other systems. */
  dispose(): void {
    this.abort('cancelled');
  }
}
