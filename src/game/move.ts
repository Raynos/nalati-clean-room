// The move down (order 7.5; V2-BUILD 7.7, V2-PLAN "The two moves"): the camp brought off the high pasture in
// the Storm Walker's weather, down the Coiling Dragon Climb and the roads, over the river by the bridge or by
// the ford, to the road camp on the south bank. No three.js: the game stages it (src/play/move-job.ts) and the
// test runs it on the solid world under node (tests/move.test.ts).
//
//  - The high camp is loaded in the storm. Each load lies at its household's place until it is roped onto its
//    beast. The two riders rope what they reach, one after another; the player ropes one by standing at it.
//    The camp leaves `MOVE.loadSecs` after the storm breaks, or as soon as every load is roped. A load that is
//    not roped when the camp leaves is lost (7.7: the one way a load is lost).
//  - The loads go as a string at a walk along the route, the lead first (7.7: camels; until the camel is made,
//    order 5.13a, they ride on V1's horses). The string waits for the herd when it has fallen far behind. On the
//    bridge one beast at a time: the next waits at the deck's end until the one on it is off. A load whose beast
//    has waded the river is wet; one that took the bridge is dry.
//  - The herd is the camp's mares and their foals, driven through the pressure field (pressure.ts). They know
//    the route as a way (Field.way). The player is one source; the two riders hold the flanks he leaves.
//  - The storm scatters them: a stroke of thunder falls beside the herd, and the few nearest it (a foal first)
//    scatter from it as from a source closing fast (7.4's panic: five seconds each her own way, a foal to her
//    dam). The storm as a whole is no push: a field source of the storm reaches four times a rider's distance
//    and would scatter the whole herd at every stroke. Nothing is lost by luck: no stroke falls with the herd
//    within `thunderClear` m of a brink, or once the string is within `riverWarn` m of the river.
//  - An animal is lost for good by one of three things, each with a sign before it (7.7): she panics within
//    6 m of a brink (the sign: the herd comes up on the brink, and one panics near it); she is left more than
//    80 m behind the last rider (the sign: at 60 m); or the string reaches the river while she is not gathered
//    (the sign: `riverWarn` m before it, naming each one still out).
//  - At the road camp each animal that comes within `arrive` m of its middle has arrived, and grazes at the
//    flock's bed; each load stands roped at its household's place (the road camp is a camp loaded to leave).
//  - What is kept: the move's own blob (MoveSave): which move, by which crossing, how far along, each load's
//    state and each animal's. A save in mid-move resumes there; one made once it is done reads what arrived.
//  - The summer's moves (order 8.7, Trip): after the Khan the camp goes on moving between the road camp and the
//    high camp by the same route, either way, in calm weather: no thunder, and the river takes no one.

import type { Physics } from '../core/physics.ts';
import { getPoi, getRoad, DROVE } from '../world/layout.ts';
import type { NoticeWorld } from './notice.ts';
import { ANIMALS, ARCADE, Field, flockOf, type Animal, type Source } from './pressure.ts';

export interface XZ {
  x: number;
  z: number;
}
export type Via = 'bridge' | 'ford';
export type Site = 'river' | 'high' | 'road';

// ---------------------------------------------------------------- the ground

/** The camp's sites (V2-BUILD section 6, "Places"; docs/look/sites.md): each a pad round its middle. */
export const SITES: Record<Site, XZ & { r: number }> = {
  river: { x: 36, z: 96, r: 30 },
  high: { x: 152, z: -146, r: 30 },
  road: { x: 26, z: 232, r: 14 },
};

export type House = 'elder' | 'marat' | 'temirkhan' | 'gulzhan' | 'yours';
const off = (c: XZ, dx: number, dz: number): XZ => ({ x: c.x + dx, z: c.z + dz });
/** Where each household stands at the high camp and at the road camp (docs/look/sites.md "Households"). */
export const HOUSES: Record<House, { name: string; high: XZ; road: XZ }> = {
  elder: { name: 'Sarybai', high: off(SITES.high, 4, -10), road: off(SITES.road, 0, -2) },
  marat: { name: 'Marat', high: off(SITES.high, 16, -2), road: off(SITES.road, 8, -4) },
  temirkhan: { name: 'Temirkhan', high: off(SITES.high, -14, 8), road: off(SITES.road, -8, 4) },
  gulzhan: { name: 'Apa Gulzhan', high: off(SITES.high, -4, 14), road: off(SITES.road, 6, 6) },
  yours: { name: 'your yurt', high: off(SITES.high, 10, 10), road: off(SITES.road, -5, -7) },
};
/**
 * Where the herd stands at the high camp, gathered on the Herd Track out of it (the way they will go, with the camp
 * and its riders behind them), and where it grazes at the road camp (Marat's flock's beds).
 */
export const HERD_BED: Record<'high' | 'road', XZ> = { high: off(SITES.high, -14, 24), road: off(SITES.road, 20, 6) };

/**
 * A move of the camp from one site to the other. Chapter 12's is the move down, in the storm (DOWN). In the summer
 * after the Khan (order 8.7) the camp goes on moving with the grass, between the road camp and the high camp, by the
 * same route either way and in calm weather: no thunder, and the river takes no one. `herd` and `loads` are the ids
 * that set out (none given: all of them); the rest are not with the camp (lost in an earlier move) from the start.
 */
export interface Trip {
  kind: 'down' | 'summer';
  from: 'high' | 'road';
  to: 'high' | 'road';
  storm: boolean;
  herd?: readonly string[];
  loads?: readonly string[];
}
export const DOWN: Trip = { kind: 'down', from: 'high', to: 'road', storm: true };
/** The summer's move to a site, from the other one, in calm weather. */
export function summerTrip(to: 'high' | 'road', o: { herd?: readonly string[]; loads?: readonly string[] } = {}): Trip {
  return { kind: 'summer', from: to === 'high' ? 'road' : 'high', to, storm: false, herd: o.herd, loads: o.loads };
}
/** The trip a kept move was on. */
export function tripOf(s: Pick<MoveSave, 'move' | 'to'>): Trip {
  return s.move === 'summer' && s.to ? summerTrip(s.to) : DOWN;
}

export type LoadWhat = 'felt' | 'lattice' | 'door' | 'chest' | 'anvil';
export interface LoadDef {
  id: string;
  house: House;
  what: LoadWhat;
}
/** The camp's loads, one to a beast: the string's order from the lead. */
export const LOADS: LoadDef[] = [
  { id: 'elder:felt', house: 'elder', what: 'felt' },
  { id: 'elder:lattice', house: 'elder', what: 'lattice' },
  { id: 'elder:door', house: 'elder', what: 'door' },
  { id: 'marat:felt', house: 'marat', what: 'felt' },
  { id: 'marat:lattice', house: 'marat', what: 'lattice' },
  { id: 'temirkhan:anvil', house: 'temirkhan', what: 'anvil' },
  { id: 'temirkhan:felt', house: 'temirkhan', what: 'felt' },
  { id: 'gulzhan:felt', house: 'gulzhan', what: 'felt' },
  { id: 'gulzhan:chest', house: 'gulzhan', what: 'chest' },
  { id: 'yours:felt', house: 'yours', what: 'felt' },
];

/** The camp's mares, by name, and which have a foal at foot. Marat's old mare is first. */
export const MARES: Array<{ id: string; name: string; foal: boolean }> = [
  { id: 'kerqula', name: 'Kerqula', foal: true },
  { id: 'aqbas', name: 'Aqbas', foal: true },
  { id: 'qaraqasqa', name: 'Qaraqasqa', foal: false },
  { id: 'sarytory', name: 'Sarytory', foal: true },
  { id: 'torybie', name: 'Torybie', foal: false },
  { id: 'kokbie', name: 'Kokbie', foal: true },
  { id: 'ala', name: 'Ala', foal: false },
  { id: 'qasqa', name: 'Qasqa', foal: false },
];

export const MOVE = {
  /** the camp leaves this long after the storm breaks on the high camp, s */
  loadSecs: 90,
  /** the player ropes a load standing within `ropeReach` m of it for `ropeSecs` s */
  ropeReach: 3.5,
  ropeSecs: 2.5,
  /** a rider of the camp ropes a load in this long once at it, s, and goes between at this pace, m/s */
  riderRope: 16,
  riderPace: 3.2,
  /** the string: its pace at a walk, m/s; how far apart the beasts go, m */
  pace: 1.5,
  gap: 4.5,
  /** the string waits when the herd's middle is this far behind its last beast, and goes on at `holdOff`, m */
  hold: 45,
  holdOff: 30,
  /**
   * it waits at most this, s, and the herd closes up on it (the chain's ford: the lead stood ninety seconds at 547 m
   * for one mare). One out of the herd's body, or behind a string that has given up waiting, more than `holdOff` back
   * of its last beast, comes on by herself along the road at a trot: a mare alone goes after the others.
   */
  waitMax: 20,
  /** a beast on the deck: the next waits this far short of it, m */
  deckWait: 3,
  /** a load is wet once its beast stands in water this deep, m */
  wet: 0.12,
  /** the herd knows the route as a way within this of it, m, and leans to the point this far on */
  wayWithin: 22,
  wayAhead: 8,
  /** how much more than the field's own lean they keep to it (Field.way is 0.8 for a way they half know) */
  wayPull: 2.2,
  /** the three ways to be lost (7.7): panicked within `brink` m of a brink; `behind` m behind the last rider */
  brink: 6,
  behind: 80,
  /** the signs: the herd comes within `brinkSign` m of the brink; one is `behindSign` m back; `riverWarn` m of route to go to the river */
  brinkSign: 30,
  behindSign: 60,
  riverWarn: 120,
  /** gathered: in the herd's main body (each within `link` m of another), not in a fright */
  link: 12,
  /** thunder: a stroke every `thunderMin`..`thunderMax` s, `thunderFrom` m out from the herd's edge; the `thunderTakes` nearest it within `thunderR` m scatter */
  thunderMin: 24,
  thunderMax: 40,
  thunderFrom: 6,
  thunderR: 14,
  thunderTakes: 2,
  /** no stroke falls with the herd's middle within this of a brink, m */
  thunderClear: 45,
  /** arrived: within this of the road camp's middle, m; within `home` m of the route's end the camp draws them in */
  arrive: 24,
  home: 45,
  /** the last call: once the string is in, one still out this long after is lost behind (named `lastCall - 30` s before) */
  lastCall: 120,
  /** the riders of the camp hold a flank this far out from the herd's edge, m; the drag this far behind it */
  flank: 7,
  drag: 9,
  /** they sit still while the herd's middle is this far on ahead of the string's lead, m */
  ahead: 15,
  /** they ride to their places at most this fast, m/s, and at a walk inside `calmR` m of an animal */
  riderTop: 5,
  calmR: 12,
} as const;

/**
 * The move as an arcade game (Jake's play, 2026-12-15: the riding quests need to feel "way easier, stickier, and
 * arcadey"). With ARCADE.on the player's rider takes the field's assist (pressure.ts: he reaches farther, never
 * scatters them, turns them straight away from him) and the herd takes the flock's (it holds together from farther
 * off, keeps along the road after he has pressed it, runs back to the others when it has strayed). Over that:
 *  - one out of the herd's body, over her fright, comes on along the road by herself, wherever the string is;
 *  - a stroke of thunder frightens for `panicSecs` (5 without), and a fright at the brink does not take her over it;
 *  - the river takes none: the sign is given, and those still out come on by themselves;
 *  - one left behind is lost only past `behind` m from every rider (80 without).
 * The loads, the string and the last call are as they are without it.
 */
export const MOVE_ARCADE = {
  panicSecs: 2,
  behind: 160,
  /** one caught against a bank, no farther on in this long, s, steps back onto the road */
  stuckSecs: 6,
  /** with the player's rider within `withR` m of one of the herd, the string goes at `pace` m/s (a slow canter;
   * 1.5 without), and the herd is driven on at his pace */
  withR: 40,
  pace: 6,
};

/** A mare's reach ahead of her as she steps (her body's radius), and the step she takes up without a climb, m. */
const MARE_BODY = { r: 0.42, step: 0.35 };
/** a mare goes down ground no steeper than this (rise over run): a bank she could not climb back she does not go down */
const MOVE_DESCENT = 0.9;
/** and climbs ground no steeper than this (the horse's own slope, 0.9 rad), with a step of `MARE_BODY.step` */
const MOVE_CLIMB = 1.26;
/** a mare wades no deeper than this, m (the ford is 0.35 at most) */
const WADE = 0.6;

const dist = (a: XZ, b: XZ): number => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

/** A run of a road's centreline between the points nearest a and b, in travel order (tools/sites/sites.ts). */
function along(id: string, a: XZ, b: XZ): XZ[] {
  const pts = getRoad(id).pts;
  const near = (p: XZ): number => {
    let bi = 0, bd = Infinity;
    pts.forEach((q, i) => {
      const d = dist(p, q);
      if (d < bd) {
        bd = d;
        bi = i;
      }
    });
    return bi;
  };
  const i = near(a), j = near(b);
  const out = i <= j ? pts.slice(i, j + 1) : pts.slice(j, i + 1).reverse();
  return out.map((p) => ({ x: p.x, z: p.z }));
}

/** The point of a road's centreline nearest a place. */
function nearestOnRoad(id: string, p: XZ): XZ {
  const pts = getRoad(id).pts;
  let best = Infinity, out: XZ = pts[0];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const abx = b.x - a.x, abz = b.z - a.z, l2 = abx * abx + abz * abz || 1;
    const t = clamp(((p.x - a.x) * abx + (p.z - a.z) * abz) / l2, 0, 1);
    const q = { x: a.x + abx * t, z: a.z + abz * t };
    const d = dist(p, q);
    if (d < best) {
      best = d;
      out = q;
    }
  }
  return out;
}

/** Resample a polyline at every metre. */
function metres(line: XZ[]): XZ[] {
  const out: XZ[] = [line[0]];
  let carry = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], L = dist(a, b);
    if (L < 1e-6) continue;
    let t = 1 - carry;
    while (t <= L) {
      out.push({ x: a.x + ((b.x - a.x) * t) / L, z: a.z + ((b.z - a.z) * t) / L });
      t += 1;
    }
    carry = L - (t - 1);
  }
  const last = line[line.length - 1];
  if (dist(out[out.length - 1], last) > 0.05) out.push(last);
  return out;
}

/** The known brink of the climb (7.7): forty-odd metres round its second hairpin (docs/look/sites.md "Brinks"). */
export const BRINK: XZ[] = [{ x: 84.3, z: -151.3 }, { x: 81.5, z: -138.3 }, { x: 78.7, z: -125.3 }];

/** How far a place is from the brink, m. */
export function brinkDist(x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < BRINK.length - 1; i++) {
    const a = BRINK[i], b = BRINK[i + 1];
    const abx = b.x - a.x, abz = b.z - a.z, l2 = abx * abx + abz * abz;
    const t = clamp(((x - a.x) * abx + (z - a.z) * abz) / l2, 0, 1);
    best = Math.min(best, Math.hypot(x - a.x - abx * t, z - a.z - abz * t));
  }
  return best;
}

/**
 * The move down's route, by a crossing (tools/sites/sites.ts builds the same for the site sheet): the high camp,
 * the Herd Track, down the Coiling Dragon Climb, the Panlong Road to the crossroads, the River Road south; then by
 * the bridge on down the road, or from the bend down the north ramp, through the ford and up the south ramp past
 * the start; and into the road camp. A point every metre.
 */
export function moveRoute(via: Via): XZ[] {
  const HC = SITES.high, RC = SITES.road;
  const CROSS = { x: 0, z: 0 }, SKY_FOOT = { x: 21, z: -140 }, SKY_TOP = { x: 138, z: -120 };
  const BEND = { x: -5, z: 142 }, START = getPoi('start');
  const highEntry = nearestOnRoad('plateau', HC), roadEntry = nearestOnRoad('south', RC);
  const down = [...along('north', CROSS, SKY_FOOT), ...along('sky', SKY_FOOT, SKY_TOP), ...along('plateau', SKY_TOP, highEntry), HC].reverse();
  if (via === 'bridge') return metres([...down, ...along('south', CROSS, roadEntry), RC]);
  return metres([...down, ...along('south', CROSS, BEND), ...DROVE.slice(0, 3).reverse(), { x: START.x, z: START.z }, RC]);
}

/** The route as the move reads it: its points, how far along each is, and where its marks fall. */
export class Route {
  readonly via: Via;
  readonly pts: XZ[];
  readonly length: number;
  /** the stretch over the river: the deck (bridge) or the wet ford, as distances along */
  readonly river: [number, number];
  /** where the route passes within the brink's reach, as distances along */
  readonly brink: [number, number];

  /** `up`: the route the other way, from the road camp up to the high camp (a summer's move, order 8.7) */
  constructor(via: Via, o: { deck(x: number, z: number): boolean; water(x: number, z: number): number }, up = false) {
    this.via = via;
    this.pts = moveRoute(via);
    if (up) this.pts.reverse();
    this.length = this.pts.length - 1;
    let r0 = -1, r1 = -1, b0 = -1, b1 = -1;
    this.pts.forEach((p, i) => {
      const wet = via === 'bridge' ? o.deck(p.x, p.z) : o.water(p.x, p.z) > 0.02 && p.z > 150;
      if (wet) {
        if (r0 < 0) r0 = i;
        r1 = i;
      }
      if (brinkDist(p.x, p.z) < MOVE.brink) {
        if (b0 < 0) b0 = i;
        b1 = i;
      }
    });
    this.river = [r0, r1];
    this.brink = [b0, b1];
  }

  /** The point s metres along, and the way on there (a unit). */
  at(s: number, out: { x: number; z: number; dx: number; dz: number } = { x: 0, z: 0, dx: 0, dz: 1 }): { x: number; z: number; dx: number; dz: number } {
    const P = this.pts;
    const c = clamp(s, 0, this.length);
    const i = Math.min(P.length - 2, Math.floor(c));
    const t = c - i, a = P[i], b = P[i + 1];
    out.x = a.x + (b.x - a.x) * t;
    out.z = a.z + (b.z - a.z) * t;
    const l = dist(a, b) || 1;
    out.dx = (b.x - a.x) / l;
    out.dz = (b.z - a.z) / l;
    return out;
  }

  /** How far along the route the point nearest a place is, and how far off it the place is. Near `hint`, if given. */
  find(x: number, z: number, hint = -1, span = 60): { s: number; off: number } {
    const P = this.pts;
    const i0 = hint < 0 ? 0 : Math.max(0, Math.floor(hint - span)), i1 = hint < 0 ? P.length - 2 : Math.min(P.length - 2, Math.ceil(hint + span));
    let best = Infinity, s = 0;
    for (let i = i0; i <= i1; i++) {
      const a = P[i], b = P[i + 1];
      const abx = b.x - a.x, abz = b.z - a.z, l2 = abx * abx + abz * abz || 1;
      const t = clamp(((x - a.x) * abx + (z - a.z) * abz) / l2, 0, 1);
      const d = Math.hypot(x - a.x - abx * t, z - a.z - abz * t);
      if (d < best) {
        best = d;
        s = i + t;
      }
    }
    return { s, off: best };
  }
}

// ---------------------------------------------------------------- the move

export interface MoveWorld {
  /** (not read: the herd walks on the ground's own heights, MoveDown.walk) */
  physics?: Physics;
  ground(x: number, z: number): number;
  /** water's depth at a place, m (none on the deck) */
  water(x: number, z: number): number;
  /** the bridge's deck is here */
  deck(x: number, z: number): boolean;
  /** 0..1 tall grass at a place */
  tall(x: number, z: number): number;
  scent(fx: number, fz: number, tx: number, tz: number): number;
  light(): number;
}

/** The player as the move sees him each step. */
export interface MoveRider {
  x: number;
  z: number;
  vx: number;
  vz: number;
  mounted: boolean;
}

export type LoadState = 'dry' | 'wet' | 'lost';
export interface Load extends LoadDef {
  roped: boolean;
  /** seconds of roping done on it */
  rope: number;
  state: LoadState;
  /** its beast: where it is, the way it faces, how far along the route (-1: still at the camp) */
  x: number;
  z: number;
  yaw: number;
  s: number;
  /** its place in the string (0 the lead) once roped */
  slot: number;
  arrived: boolean;
}

export type HerdState = 'with' | 'arrived' | 'lost';
export type LostWhy = '' | 'brink' | 'behind' | 'storm';
export interface HerdMember {
  id: string;
  name: string;
  /** a foal: her mother's id */
  dam: string;
  animal: Animal;
  state: HerdState;
  why: LostWhy;
}

export interface CampRider {
  name: string;
  source: Source;
  /** the load he is roping (-1: none) and how long he has been at it */
  load: number;
  rope: number;
  /** his place in the drive: the left flank, the right, or the drag */
  slot: 'left' | 'right' | 'drag';
  yaw: number;
  speed: number;
}

export type MoveEvent =
  | { t: number; type: 'roped'; load: string; by: string }
  | { t: number; type: 'leave'; lost: string[] }
  | { t: number; type: 'thunder'; x: number; z: number }
  | { t: number; type: 'sign'; why: Exclude<LostWhy, ''>; ids: string[] }
  | { t: number; type: 'lost'; id: string; why: Exclude<LostWhy, ''> }
  | { t: number; type: 'wet'; load: string }
  | { t: number; type: 'arrived'; id: string }
  | { t: number; type: 'done' };

/** What the save keeps of a move (7.7 "What is kept"): its own blob. */
export interface MoveSave {
  v: 1;
  /** chapter 12's move down, or one of the summer's (order 8.7), to `to` */
  move: 'down' | 'summer';
  to?: 'high' | 'road';
  via: Via;
  phase: 'load' | 'road' | 'done';
  t: number;
  /** the lead beast's distance along the route */
  lead: number;
  loads: Record<string, { state: LoadState; roped: boolean; s: number; arrived: boolean }>;
  herd: Record<string, { state: HerdState; why: LostWhy; x: number; z: number; yaw: number }>;
  riders: Array<{ x: number; z: number }>;
  /** the mares that arrived, by name (the parley offers them, chapter 13) */
  mares: string[];
  /** the dice: the next stroke, and its seed */
  thunderT: number;
  seed: number;
  /** how long the string has stood in (the last call) */
  inT?: number;
  waitT?: number;
}

export interface MoveResult {
  phase: MoveSave['phase'];
  secs: number;
  dry: number;
  wet: number;
  lost: number;
  arrived: string[];
  lostAnimals: Array<{ id: string; why: LostWhy }>;
  loadLost: string[];
}

export class MoveDown {
  readonly world: MoveWorld;
  readonly route: Route;
  readonly field: Field;
  readonly loads: Load[];
  readonly herd: HerdMember[] = [];
  readonly riders: CampRider[] = [];
  readonly player: Source;
  readonly events: MoveEvent[] = [];
  phase: MoveSave['phase'] = 'load';
  time = 0;
  /** the lead beast's distance along the route; the string waits while `held` */
  lead = 0;
  held = false;
  /** the storm's thunder: seconds to the next stroke, and where the last fell (what scatters runs from it) */
  thunderT: number;
  readonly thunder: Source;
  private seed: number;
  private dt = 1 / 60;
  private signed = new Set<string>();
  /** how long the whole string has stood in at the road camp, s (the last call) */
  private inT = 0;
  /** how long the string has waited for the herd, s (-1: it has given up waiting, until they are up with it) */
  private waitT = 0;
  private hint = new Map<number, number>();
  /** each one's farthest on along the route and how long since (the assist's unsticking) */
  private stuck = new Map<number, { s: number; t: number }>();
  private readonly _p = { x: 0, z: 0, dx: 0, dz: 1 };
  private readonly _q = { x: 0, z: 0, dx: 0, dz: 1 };
  /** which move: chapter 12's down in the storm, or a summer's (order 8.7) */
  readonly trip: Trip;
  private _arcade = false;

  /** The assist (MOVE_ARCADE): on from ARCADE.on when the move is made; a test of a rule turns it off. */
  get arcade(): boolean {
    return this._arcade && ARCADE.on;
  }
  set arcade(on: boolean) {
    this._arcade = on;
    this.player.assist = on;
    this.field.assist = on;
  }

  constructor(world: MoveWorld, via: Via, seed = 1, trip: Trip = DOWN) {
    this.world = world;
    this.seed = seed | 0 || 1;
    this.trip = trip;
    const from = trip.from;
    this.route = new Route(via, world, from === 'road');
    const nw: NoticeWorld = { cover: (x, z) => (world.tall(x, z) > 0.45 ? 1 : 0), scent: world.scent, light: world.light };
    const F = (this.field = new Field(nw, seed));
    F.move = (a, dx, dz) => this.walk(a, dx, dz);
    F.way = (a) => this.way(a);
    // the loads at their households' places
    this.loads = LOADS.map((d, i) => {
      const h = HOUSES[d.house][from], a = i * 2.39;
      // (one lost in an earlier move is not with the camp: roped so that no one goes to it, and not in the string)
      const out = !!trip.loads && !trip.loads.includes(d.id);
      return { ...d, roped: out, rope: 0, state: out ? 'lost' : 'dry', x: h.x + Math.cos(a) * 2.2, z: h.z + Math.sin(a) * 2.2, yaw: a, s: -1, slot: -1, arrived: false };
    });
    // the herd at its bed by the camp it leaves, each foal at her dam's side
    const bed = HERD_BED[from];
    MARES.forEach((m, i) => {
      const a = i * 2.4, r = 2 + (i % 3) * 2.2;
      const mare = F.add(ANIMALS.mare, bed.x + Math.cos(a) * r, bed.z + Math.sin(a) * r, Math.PI * 0.75, i === 0);
      this.herd.push({ id: 'mare:' + m.id, name: m.name, dam: '', animal: mare, state: 'with', why: '' });
      if (m.foal) {
        const foal = F.add(ANIMALS.mare, mare.x + 1.4, mare.z + 0.8, mare.yaw);
        foal.follow = mare.id;
        this.herd.push({ id: 'foal:' + m.id, name: m.name + "'s foal", dam: 'mare:' + m.id, animal: foal, state: 'with', why: '' });
      }
    });
    // (one lost in an earlier move is not with the camp)
    if (trip.herd) {
      for (const h of this.herd) {
        if (trip.herd.includes(h.id)) continue;
        h.state = 'lost';
        h.animal.out = true;
      }
    }
    const hc = SITES[from];
    this.player = F.source('rider', 'rider', hc.x, hc.z, 2.4);
    for (const [i, name] of ['Asan', 'Bolat'].entries()) {
      const src = F.source('rider', 'rider', hc.x + (i ? -6 : 6), hc.z + 4, 2.4);
      this.riders.push({ name, source: src, load: -1, rope: 0, slot: i ? 'right' : 'left', yaw: 0, speed: 0 });
    }
    this.thunder = F.source('storm', 'storm', 0, 0, 30);
    this.thunder.active = false;
    this.thunderT = MOVE.thunderMin + this.rand() * (MOVE.thunderMax - MOVE.thunderMin);
    // the herd settled at its bed before the storm breaks
    for (const s of F.sources) s.active = false;
    for (let k = 0; k < 120; k++) F.step(this.dt);
    for (const r of [this.player, ...this.riders.map((q) => q.source)]) r.active = true;
    F.time = 0;
    this.arcade = ARCADE.on;
  }

  private rand(): number {
    let t = (this.seed = (this.seed + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * An animal's step over the ground: on its own heights (the deck where the bridge is), as the move up's flock goes
   * (move-up.ts). Not on the physics' character bodies: on the climb's steep shelves a body slid off the road's edge
   * and down the bank, and stood there pressed against a slope it could not climb; held by a rail it went on running
   * on the spot. A step is closed to her where the water is over her knee, where the ground rises more than she
   * climbs, and where it drops more than she would go down (the brink's cliff, a bank, the deck's edge); she turns
   * along it if she can, and stands if she cannot.
   */
  private walk(a: Animal, dx: number, dz: number): void {
    const l = Math.hypot(dx, dz);
    if (l < 1e-7) return;
    const W = this.world;
    let ux = dx / l, uz = dz / l;
    const probe = MARE_BODY.r + 0.3;
    const here = W.ground(a.x, a.z);
    const closed = (x: number, z: number): number => {
      const px = a.x + x * probe, pz = a.z + z * probe;
      const g = W.ground(px, pz);
      return Math.max(W.water(px, pz) - WADE, g - here - (probe * MOVE_CLIMB + MARE_BODY.step), here - g - probe * MOVE_DESCENT);
    };
    if (closed(ux, uz) > 0) {
      const left = closed(-uz, ux), right = closed(uz, -ux);
      if (Math.min(left, right) > 0) {
        a.speed = 0;
        return;
      }
      if (left <= right) [ux, uz] = [-uz, ux];
      else [ux, uz] = [uz, -ux];
      // sideways along the edge, at a walk
      const k = Math.min(1, (ANIMALS.mare.speeds[0] * this.dt) / l);
      a.x += ux * l * k;
      a.z += uz * l * k;
      a.speed = Math.min(a.speed, (l * k) / this.dt);
      return;
    }
    a.x += ux * l;
    a.z += uz * l;
  }

  /** How far along the route an animal is (found near where she was last). */
  along(a: Animal): { s: number; off: number } {
    const hint = this.hint.get(a.id);
    let f = this.route.find(a.x, a.z, hint ?? -1);
    // off the stretch she was on: a corner cut down a switchback puts her on a leg farther on, and she is there;
    // she is put back on a leg behind her only when she is plainly on it and far from where she was (the climb's legs lie
    // close, and the nearest may be one she has done)
    if (hint !== undefined && f.off > 6) {
      const w = this.route.find(a.x, a.z);
      if (w.off < 6 && (w.s > hint || f.off > 25)) f = w;
    }
    this.hint.set(a.id, f.s);
    return f;
  }

  /** The way the herd knows: on along the route from where she stands; off it, back to it a little on. */
  private way(a: Animal): { x: number; z: number } | null {
    const f = this.along(a);
    // near the camp it goes to, the camp is the way
    if (f.s > this.route.length - MOVE.home) {
      const to = SITES[this.trip.to], dx = to.x - a.x, dz = to.z - a.z, d = Math.hypot(dx, dz);
      return d < 0.5 ? null : { x: dx / d, z: dz / d };
    }
    const p = this.wayPoint(a, f, this._p);
    const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz);
    // a road they have gone every autumn: pressed, they keep to it round its bends more than they go as pressed
    return d < 0.5 ? null : { x: (dx / d) * MOVE.wayPull, z: (dz / d) * MOVE.wayPull };
  }

  /** Where the way goes from where she is: the camp near its end, else a point of the route a little on. */
  private wayPoint(a: Animal, f: { s: number; off: number }, out: { x: number; z: number; dx: number; dz: number }): { x: number; z: number } {
    if (f.s > this.route.length - MOVE.home) {
      const to = SITES[this.trip.to];
      out.x = to.x;
      out.z = to.z;
      return out;
    }
    // beside the bridge's deck, off it (on the bank, or in the shallows under its side), the way is back to its end and
    // on from there: the deck stands over her head from the side
    const [d0, d1] = this.route.river;
    const beside = this.route.via === 'bridge' && d0 >= 0 && f.s > d0 - 3 && f.s < d1 && f.off > 1.6 && !this.world.deck(a.x, a.z);
    return this.route.at(beside ? d0 - 4 : f.s + (f.off > 4 ? 3 : MOVE.wayAhead), out);
  }

  /** The way on from a place: toward the route a little ahead of the point of it nearest there (a unit). */
  onward(x: number, z: number): { dx: number; dz: number } {
    const f = this.route.find(x, z);
    const p = this.route.at(f.s + 15, { x: 0, z: 0, dx: 0, dz: 1 });
    const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
    return d < 1 ? { dx: p.dx, dz: p.dz } : { dx: dx / d, dz: dz / d };
  }

  /** The herd still on the move (not lost, not yet arrived). */
  get moving(): HerdMember[] {
    return this.herd.filter((h) => h.state === 'with');
  }

  /** The herd's main body and those out of it (7.7: gathered is in the main body, not in a fright). */
  gathered(): { flock: HerdMember[]; strays: HerdMember[] } {
    const live = this.moving;
    const { flock } = flockOf(live.map((h) => h.animal), MOVE.link);
    const inFlock = new Set(flock.map((a) => a.id));
    const ok = (h: HerdMember): boolean => inFlock.has(h.animal.id) && h.animal.panic <= 0;
    return { flock: live.filter(ok), strays: live.filter((h) => !ok(h)) };
  }

  /** The string's last beast's distance along the route. */
  get tail(): number {
    const roped = this.loads.filter((l) => l.roped && l.state !== 'lost');
    return roped.length ? Math.min(...roped.map((l) => l.s)) : this.lead;
  }

  step(dt: number, r: MoveRider): void {
    if (dt <= 0 || this.phase === 'done') return;
    this.dt = dt;
    this.time += dt;
    const p = this.player;
    p.x = r.x;
    p.z = r.z;
    p.vx = r.vx;
    p.vz = r.vz;
    p.speed = Math.hypot(r.vx, r.vz);
    p.kind = r.mounted ? 'rider' : 'man';
    p.height = r.mounted ? 2.4 : 1.7;
    if (this.phase === 'load') this.loading(dt, r);
    else this.road(dt);
    this.rideRiders(dt);
    this.storm(dt);
    // the herd held at its bed while the camp is loaded; on the road the route is its way
    if (this.phase === 'load') for (const h of this.moving) h.animal.to = { x: HERD_BED[this.trip.from].x, z: HERD_BED[this.trip.from].z, r: 9 };
    else {
      // on the road the route is its way; at the camp's edge the camp draws them in, as a pen through its gate
      const rc = SITES[this.trip.to];
      // (and one fallen behind comes on by herself: see MOVE.waitMax)
      // (and the last few, when most of the herd is in, go after it)
      const strays = new Set(this.gathered().strays), tail = this.tail, live = this.moving;
      const mostIn = this.herd.filter((h) => h.state === 'arrived').length > live.length;
      for (const h of live) {
        const a = h.animal, f = this.along(a), s = f.s, home = a.panic <= 0 && s > this.route.length - MOVE.home && Math.hypot(a.x - rc.x, a.z - rc.z) < MOVE.home + 10;
        if (home) a.to = { x: rc.x, z: rc.z, r: MOVE.arrive - 6 };
        else if (a.panic <= 0 && (mostIn || (this.arcade && strays.has(h)) || (s < tail - MOVE.holdOff && (strays.has(h) || this.waitT < 0)))) {
          // the way the herd knows (off the road, back onto it first: on the climb a line to a point farther on
          // crosses the bank; beside the bridge, back to its end)
          const p = this.wayPoint(a, f, this._q);
          a.to = { x: p.x, z: p.z, r: 1 };
        } else a.to = null;
        // (the assist: one caught against a bank or a ledge, coming no farther on for `stuckSecs`, steps back onto the
        // road where she is, and goes on along it)
        if (this.arcade && !home && a.panic <= 0 && a.to) {
          const b = this.stuck.get(a.id) ?? { s, t: 0 };
          this.stuck.set(a.id, b);
          if (s > b.s + 2) {
            b.s = s;
            b.t = 0;
          } else if ((b.t += dt) > MOVE_ARCADE.stuckSecs && f.off > 1) {
            const q = this.route.at(s + 1, this._q);
            a.x = q.x;
            a.z = q.z;
            a.yaw = Math.atan2(q.dx, q.dz);
            b.t = 0;
          }
        }
      }
    }
    this.field.step(dt);
    this.rules();
  }

  // ---- the high camp, loaded in the storm

  private loading(dt: number, r: MoveRider): void {
    // the player ropes what he stands at
    for (const l of this.loads) {
      if (l.roped) continue;
      if (Math.hypot(l.x - r.x, l.z - r.z) <= MOVE.ropeReach && !this.riders.some((q) => this.loads[q.load] === l)) {
        l.rope += dt;
        if (l.rope >= MOVE.ropeSecs) this.rope(l, 'you');
      }
    }
    // the riders of the camp rope what they reach, the nearest first, each his own
    for (const q of this.riders) {
      let L = q.load >= 0 ? this.loads[q.load] : undefined;
      if (L?.roped) {
        q.load = -1;
        L = undefined;
      }
      if (!L) {
        const mine = new Set(this.riders.filter((o) => o !== q).map((o) => o.load));
        let best = -1, bd = Infinity;
        this.loads.forEach((l, i) => {
          if (l.roped || mine.has(i) || l.rope > 0) return;
          const d = Math.hypot(l.x - q.source.x, l.z - q.source.z);
          if (d < bd) {
            bd = d;
            best = i;
          }
        });
        q.load = best;
        q.rope = 0;
        L = best >= 0 ? this.loads[best] : undefined;
      }
      if (!L) continue;
      if (Math.hypot(L.x - q.source.x, L.z - q.source.z) < 2.5) {
        q.rope += dt;
        if (q.rope >= MOVE.riderRope) {
          this.rope(L, q.name);
          q.load = -1;
        }
      }
    }
    if (this.time >= MOVE.loadSecs || this.loads.every((l) => l.roped)) this.leave();
  }

  private rope(l: Load, by: string): void {
    l.roped = true;
    this.events.push({ t: this.time, type: 'roped', load: l.id, by });
  }

  /** The camp leaves: what is not roped is lost, the rest goes in a string in the loads' own order. */
  private leave(): void {
    const lost: string[] = [];
    let slot = 0;
    for (const l of this.loads) {
      // (not with the camp from the start: an earlier move lost it)
      if (l.state === 'lost') continue;
      if (!l.roped) {
        l.state = 'lost';
        lost.push(l.id);
        continue;
      }
      l.slot = slot++;
      l.s = -l.slot * MOVE.gap;
    }
    for (const q of this.riders) q.load = -1;
    this.phase = 'road';
    this.lead = 0;
    this.events.push({ t: this.time, type: 'leave', lost });
  }

  // ---- the road

  private road(dt: number): void {
    const R = this.route, live = this.loads.filter((l) => l.state !== 'lost');
    // the string waits for the herd when it has fallen far behind
    const g = this.gathered().flock;
    const mid = g.length ? g.reduce((s, h) => s + this.along(h.animal).s, 0) / g.length : this.lead;
    const tail = this.tail;
    // it waits at most `waitMax` s, and then goes on without them until they are up with it again
    if (tail - mid < MOVE.holdOff || !this.moving.length) this.waitT = 0;
    else if ((tail - mid > MOVE.hold || this.waitT > 0) && this.waitT >= 0) this.waitT += dt;
    if (this.waitT > MOVE.waitMax) this.waitT = -1;
    this.held = this.waitT > 0;
    const end = R.length;
    const [d0, d1] = R.river;
    // (arcade: the string trots while the player is up with the herd, or the herd is all in, and walks when he
    // leaves it)
    const P = this.player;
    const up = this.arcade && (!this.moving.length || this.moving.some((h) => Math.hypot(h.animal.x - P.x, h.animal.z - P.z) < MOVE_ARCADE.withR));
    const pace = up ? MOVE_ARCADE.pace : MOVE.pace;
    for (const l of live) {
      if (l.arrived) continue;
      const before = live.find((o) => o.slot === l.slot - 1);
      let want = l.slot === 0 ? (this.held ? l.s : l.s + pace * dt) : Math.min(l.s + pace * 1.3 * dt, (before ? before.s : end) - MOVE.gap);
      // the bridge takes one beast at a time
      if (R.via === 'bridge' && d0 >= 0 && l.s < d0 - MOVE.deckWait + 0.01) {
        const on = live.some((o) => o !== l && o.s >= d0 - 0.5 && o.s <= d1 + 1.5);
        if (on) want = Math.min(want, d0 - MOVE.deckWait);
      }
      const stand = end - l.slot * MOVE.gap;
      l.s = Math.max(l.s, Math.min(want, stand));
      const at = R.at(Math.max(0, l.s), this._p);
      if (l.s >= 0) {
        l.x = at.x;
        l.z = at.z;
        l.yaw = Math.atan2(at.dx, at.dz);
      }
      if (l.state === 'dry' && l.s > 0 && this.world.water(l.x, l.z) > MOVE.wet) {
        l.state = 'wet';
        this.events.push({ t: this.time, type: 'wet', load: l.id });
      }
      if (l.s >= stand - 0.05) {
        l.arrived = true;
        const h = HOUSES[l.house][this.trip.to], a = l.slot * 1.7;
        l.x = h.x + Math.cos(a) * 2.6;
        l.z = h.z + Math.sin(a) * 2.6;
      }
    }
    if (live.length) this.lead = Math.max(...live.map((l) => l.s));
    // into the camp it goes to: each one near its middle has arrived, and grazes at the bed
    const rc = SITES[this.trip.to], bed = HERD_BED[this.trip.to];
    for (const h of this.moving) {
      const a = h.animal;
      if (Math.hypot(a.x - rc.x, a.z - rc.z) > MOVE.arrive) continue;
      h.state = 'arrived';
      this.events.push({ t: this.time, type: 'arrived', id: h.id });
    }
    for (const h of this.herd) if (h.state === 'arrived') h.animal.to = { x: bed.x, z: bed.z, r: 7 };
    // the last call: the string in, each one still out is named, and at the call left behind
    const inNow = live.every((l) => l.arrived);
    this.inT = inNow ? this.inT + dt : 0;
    if (inNow && this.inT > MOVE.lastCall - 30) this.sign('behind', this.moving.map((h) => h.id), 'lastcall');
    if (inNow && this.inT > MOVE.lastCall) for (const h of this.moving) this.lose(h, 'behind');
    if (inNow && !this.moving.length) {
      this.phase = 'done';
      this.events.push({ t: this.time, type: 'done' });
    }
  }

  /**
   * The riders of the camp: at the loads while it is loaded; then one on each flank of the herd's main body. They
   * never ride drag: what drives the herd on is the player behind it (the flanks only keep it together).
   */
  private rideRiders(dt: number): void {
    let goal: XZ[];
    if (this.phase === 'load') {
      goal = this.riders.map((q) => (q.load >= 0 ? this.loads[q.load] : HOUSES.elder[this.trip.from]));
    } else {
      // they hold the flanks of the herd's main body; with no body left to hold (the last few, or one alone) they
      // go with the string's last beast, so as not to hound one with the herd's own pressure
      const herd = this.gathered().flock;
      const back = this.route.at(Math.max(0, this.tail), this._p);
      const withString = this.riders.map((q, i) => ({ x: back.x + back.dz * (i ? -4 : 4), z: back.z - back.dx * (i ? -4 : 4) }));
      if (herd.length < 3) goal = withString;
      else {
        const cx = herd.reduce((s, h) => s + h.animal.x, 0) / herd.length, cz = herd.reduce((s, h) => s + h.animal.z, 0) / herd.length;
        const at = this.onward(cx, cz);
        const spread = Math.max(4, ...herd.map((h) => Math.hypot(h.animal.x - cx, h.animal.z - cz)));
        // on the flanks a little back of the middle (the rear quarters), so as not to pinch the front
        const out = spread + MOVE.flank, back = spread * 0.4;
        const slots: Record<CampRider['slot'], XZ> = {
          left: { x: cx - at.dz * out - at.dx * back, z: cz + at.dx * out - at.dz * back },
          right: { x: cx + at.dz * out - at.dx * back, z: cz - at.dx * out - at.dz * back },
          drag: { x: cx - at.dx * (spread + MOVE.drag), z: cz - at.dz * (spread + MOVE.drag) },
        };
        this.riders.forEach((q, i) => (q.slot = i ? 'right' : 'left'));
        goal = this.riders.map((q) => slots[q.slot]);
        // the herd gone on ahead of the string: they drop back to it and let the herd slow (a rider who follows a
        // herd drives it, and the camp goes down together)
        const mid = herd.reduce((s, h) => s + this.along(h.animal).s, 0) / herd.length;
        if (mid - this.lead > MOVE.ahead) goal = withString;
      }
    }
    this.riders.forEach((q, i) => {
      const s = q.source, t = goal[i];
      const dx = t.x - s.x, dz = t.z - s.z, d = Math.hypot(dx, dz);
      const near = Math.min(...this.moving.map((h) => Math.hypot(h.animal.x - s.x, h.animal.z - s.z)), Infinity);
      const top = this.phase === 'load' ? MOVE.riderPace : near < MOVE.calmR ? ANIMALS.mare.speeds[0] * 1.2 : MOVE.riderTop;
      const want = d < 0.5 ? 0 : Math.min(top, d * 0.8);
      q.speed += clamp(want - q.speed, -4 * dt, 3 * dt);
      if (d > 0.01) q.yaw = Math.atan2(dx, dz);
      const k = d > 0 ? Math.min(d, q.speed * dt) / d : 0;
      s.x += dx * k;
      s.z += dz * k;
      s.vx = d > 0 ? (dx / d) * q.speed : 0;
      s.vz = d > 0 ? (dz / d) * q.speed : 0;
      s.speed = q.speed;
    });
  }

  /** The storm on the move: a stroke of thunder now and then beside the herd. Never at a brink, nor near the river. */
  private storm(dt: number): void {
    if (this.phase !== 'road' || !this.trip.storm) return;
    this.thunderT -= dt;
    if (this.thunderT > 0) return;
    this.thunderT = MOVE.thunderMin + this.rand() * (MOVE.thunderMax - MOVE.thunderMin);
    const g = this.gathered().flock;
    if (!g.length) return;
    const cx = g.reduce((s, h) => s + h.animal.x, 0) / g.length, cz = g.reduce((s, h) => s + h.animal.z, 0) / g.length;
    const [r0] = this.route.river;
    if (brinkDist(cx, cz) < MOVE.thunderClear || (r0 >= 0 && r0 - this.lead < MOVE.riverWarn)) return;
    const spread = Math.max(...g.map((h) => Math.hypot(h.animal.x - cx, h.animal.z - cz)));
    const a = this.rand() * Math.PI * 2, T = this.thunder;
    T.x = cx + Math.sin(a) * (spread + MOVE.thunderFrom);
    T.z = cz + Math.cos(a) * (spread + MOVE.thunderFrom);
    T.vx = T.vz = T.speed = 0;
    this.events.push({ t: this.time, type: 'thunder', x: T.x, z: T.z });
    // the nearest it scatter, a foal before a mare
    const near = g
      .map((h) => ({ h, d: Math.hypot(h.animal.x - T.x, h.animal.z - T.z) - (h.dam ? 4 : 0) }))
      .filter((q) => q.d < MOVE.thunderR)
      .sort((p, q) => p.d - q.d)
      .slice(0, MOVE.thunderTakes);
    for (const { h } of near) {
      const A = h.animal;
      A.panic = this.arcade ? MOVE_ARCADE.panicSecs : 5;
      A.from = T.id;
      A.bias = (this.rand() - 0.5) * 2.2;
      A.upset = true;
      A.eased = 0;
    }
  }

  // ---- what is lost, and the signs before it

  private sign(why: Exclude<LostWhy, ''>, ids: string[], key: string): void {
    if (!ids.length || this.signed.has(key)) return;
    this.signed.add(key);
    this.events.push({ t: this.time, type: 'sign', why, ids });
  }

  private lose(h: HerdMember, why: Exclude<LostWhy, ''>): void {
    h.state = 'lost';
    h.why = why;
    h.animal.out = true;
    this.events.push({ t: this.time, type: 'lost', id: h.id, why });
  }

  private rules(): void {
    if (this.phase !== 'road') return;
    const live = this.moving;
    // a brink: the herd comes up on it (the sign), and one that panics within its reach goes over
    for (const h of live) {
      const a = h.animal, b = brinkDist(a.x, a.z);
      if (b < MOVE.brinkSign) this.sign('brink', [h.id], 'brink');
      if (a.panic > 0 && b < MOVE.brinkSign) this.sign('brink', [h.id], 'brink:' + h.id);
      if (a.panic > 0 && b < MOVE.brink && !this.arcade) this.lose(h, 'brink');
    }
    // left behind: farther than eighty metres back from the last rider
    const riders = [this.player, ...this.riders.map((q) => q.source)];
    const last = Math.min(...riders.map((s) => this.route.find(s.x, s.z).s));
    for (const h of this.moving) {
      const a = h.animal, s = this.along(a).s;
      const near = Math.min(...riders.map((q) => Math.hypot(q.x - a.x, q.z - a.z)));
      if (s >= last) continue;
      if (near > MOVE.behindSign) this.sign('behind', [h.id], 'behind:' + h.id + ':' + Math.floor(this.time / 60));
      if (near > (this.arcade ? MOVE_ARCADE.behind : MOVE.behind)) this.lose(h, 'behind');
    }
    // the river: the string comes within sight of it (the sign, naming those still out), and reaches it (in the
    // storm: in the summer's calm the river is only a river)
    const [r0] = this.route.river;
    if (r0 < 0 || !this.trip.storm) return;
    if (r0 - this.lead < MOVE.riverWarn) this.sign('storm', this.gathered().strays.map((h) => h.id), 'river');
    if (this.lead >= r0 && !this.signed.has('river:reached')) {
      this.signed.add('river:reached');
      if (!this.arcade) for (const h of this.gathered().strays) this.lose(h, 'storm');
    }
  }

  // ---- what is kept

  save(): MoveSave {
    const loads: MoveSave['loads'] = {};
    for (const l of this.loads) loads[l.id] = { state: l.state, roped: l.roped, s: l.s, arrived: l.arrived };
    const herd: MoveSave['herd'] = {};
    for (const h of this.herd) herd[h.id] = { state: h.state, why: h.why, x: h.animal.x, z: h.animal.z, yaw: h.animal.yaw };
    return {
      v: 1, move: this.trip.kind, ...(this.trip.kind === 'summer' ? { to: this.trip.to } : {}), via: this.route.via, phase: this.phase, t: this.time, lead: this.lead, loads, herd,
      riders: this.riders.map((q) => ({ x: q.source.x, z: q.source.z })),
      mares: this.herd.filter((h) => h.state === 'arrived' && !h.dam).map((h) => h.name),
      thunderT: this.thunderT, seed: this.seed, inT: this.inT, waitT: this.waitT,
    };
  }

  /** Put a kept move back: the string where it was, each animal where she stood, what was lost still lost. */
  load(s: MoveSave): void {
    this.phase = s.phase;
    this.time = s.t;
    this.lead = s.lead;
    this.thunderT = s.thunderT;
    this.seed = s.seed;
    this.inT = s.inT ?? 0;
    this.waitT = s.waitT ?? 0;
    this.held = this.waitT > 0;
    let slot = 0;
    for (const l of this.loads) {
      const k = s.loads[l.id];
      if (!k) continue;
      l.state = k.state;
      l.roped = k.roped;
      l.s = k.s;
      l.arrived = k.arrived;
      l.slot = l.roped && l.state !== 'lost' ? slot++ : -1;
      if (l.arrived) {
        const h = HOUSES[l.house][this.trip.to], a = l.slot * 1.7;
        l.x = h.x + Math.cos(a) * 2.6;
        l.z = h.z + Math.sin(a) * 2.6;
      } else if (l.s >= 0 && this.phase !== 'load') {
        const at = this.route.at(l.s, this._p);
        l.x = at.x;
        l.z = at.z;
        l.yaw = Math.atan2(at.dx, at.dz);
      }
    }
    for (const h of this.herd) {
      const k = s.herd[h.id];
      if (!k) continue;
      h.state = k.state;
      h.why = k.why;
      const a = h.animal;
      a.x = k.x;
      a.z = k.z;
      a.yaw = k.yaw;
      a.speed = 0;
      a.panic = 0;
      a.upset = false;
      a.out = k.state === 'lost';
      a.to = k.state === 'arrived' ? { x: HERD_BED[this.trip.to].x, z: HERD_BED[this.trip.to].z, r: 7 } : null;
      this.hint.delete(a.id);
    }
    s.riders.forEach((p, i) => {
      const q = this.riders[i];
      if (!q) return;
      q.source.x = p.x;
      q.source.z = p.z;
      q.speed = 0;
    });
    // the signs already given for what is already lost are not given again; the river, once reached, stays reached
    const [r0] = this.route.river;
    if (r0 >= 0 && this.lead >= r0) this.signed.add('river:reached');
  }

  /**
   * The camp went without the player (a summer's move, order 8.7, summer.ts): everything with it is in at the camp it
   * went to, the loads at their households' places and the herd at its bed, as a move done there leaves them.
   */
  arrive(): void {
    const to = this.trip.to, bed = HERD_BED[to];
    let slot = 0;
    for (const l of this.loads) {
      if (l.state === 'lost') continue;
      l.roped = l.arrived = true;
      l.slot = slot++;
      l.s = this.route.length - l.slot * MOVE.gap;
      const h = HOUSES[l.house][to], a = l.slot * 1.7;
      l.x = h.x + Math.cos(a) * 2.6;
      l.z = h.z + Math.sin(a) * 2.6;
    }
    let i = 0;
    for (const h of this.herd) {
      if (h.state === 'lost') continue;
      h.state = 'arrived';
      const a = i++ * 2.4, r = 2 + (i % 3) * 2, A = h.animal;
      A.x = bed.x + Math.cos(a) * r;
      A.z = bed.z + Math.sin(a) * r;
      A.to = { x: bed.x, z: bed.z, r: 7 };
      this.hint.delete(A.id);
    }
    const c = SITES[to];
    this.riders.forEach((q, k) => {
      q.source.x = c.x + (k ? -6 : 6);
      q.source.z = c.z + 4;
    });
    this.lead = this.route.length;
    this.phase = 'done';
  }

  result(): MoveResult {
    const L = this.loads;
    return {
      phase: this.phase, secs: this.time,
      dry: L.filter((l) => l.state === 'dry').length, wet: L.filter((l) => l.state === 'wet').length, lost: L.filter((l) => l.state === 'lost').length,
      arrived: this.herd.filter((h) => h.state === 'arrived').map((h) => h.id),
      lostAnimals: this.herd.filter((h) => h.state === 'lost').map((h) => ({ id: h.id, why: h.why })),
      loadLost: L.filter((l) => l.state === 'lost').map((l) => l.id),
    };
  }

  dispose(): void {
  }
}

// ---------------------------------------------------------------- the road camp, read from the save

/** What a load that is lost leaves undone: the yurt it was part of stands without it (7.7 "What reads it"). */
export interface RoadCamp {
  /** the loads standing roped at the road camp, each at its household's place, and how it came */
  loads: Array<{ id: string; house: House; what: LoadWhat; state: 'dry' | 'wet'; at: XZ }>;
  /** the two pitched yurts (the elder's and yours) and what each stands without */
  yurts: Array<{ house: 'elder' | 'yours'; at: XZ; missing: LoadWhat[] }>;
  /** the animals that arrived, grazing at the bed: the mares by name, and their foals */
  herd: Array<{ id: string; name: string; at: XZ }>;
  /** the mares that did not, and why */
  lost: Array<{ id: string; why: LostWhy }>;
}

/** The road camp as a finished move left it (null while the move is not done). */
export function roadCamp(s: MoveSave | null | undefined): RoadCamp | null {
  if (!s || s.phase !== 'done') return null;
  const loads: RoadCamp['loads'] = [];
  LOADS.forEach((d, i) => {
    const k = s.loads[d.id];
    if (!k || k.state === 'lost') return;
    const h = HOUSES[d.house].road, a = i * 1.7;
    loads.push({ id: d.id, house: d.house, what: d.what, state: k.state, at: { x: h.x + Math.cos(a) * 2.6, z: h.z + Math.sin(a) * 2.6 } });
  });
  const yurts: RoadCamp['yurts'] = (['elder', 'yours'] as const).map((house) => ({
    house, at: HOUSES[house].road, missing: LOADS.filter((d) => d.house === house && s.loads[d.id]?.state === 'lost').map((d) => d.what),
  }));
  const herd: RoadCamp['herd'] = [];
  const names = new Map<string, string>();
  for (const m of MARES) {
    names.set('mare:' + m.id, m.name);
    names.set('foal:' + m.id, m.name + "'s foal");
  }
  let i = 0;
  for (const [id, k] of Object.entries(s.herd)) {
    if (k.state !== 'arrived') continue;
    const a = i++ * 2.4, r = 2 + (i % 3) * 2;
    herd.push({ id, name: names.get(id) ?? id, at: { x: HERD_BED.road.x + Math.cos(a) * r, z: HERD_BED.road.z + Math.sin(a) * r } });
  }
  const lost = Object.entries(s.herd).filter(([, k]) => k.state === 'lost').map(([id, k]) => ({ id, why: k.why }));
  return { loads, yurts, herd, lost };
}
