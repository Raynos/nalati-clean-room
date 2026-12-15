// The corner's job (order 2.3; V2-PLAN 11, "The corner"): bring Marat's dozen
// sheep over the ford, past the wolf and through the gate of his fold, and
// recover the one that breaks away. It is the pressure field (game/pressure.ts,
// 7.4) and the noticing service (game/notice.ts, 7.6) on the ground order 2.2
// cut, with the drive (game/drive.ts, 7.14) as its step.
//
// CornerJob is the job itself and has no three.js in it: the tests run it on
// the solid world under node. startCornerJob() puts it in the game: it stages
// the corner's cast (corner-cast.ts, the bodies of order 2.9) and takes over
// the minds of the sheep, the wolf and the mare.
//
//  - The flock: twelve sheep of the field, each a sheep's body (SHEEP_BODY) on
//    the game's character controller: her capsule, her step, the slope she
//    climbs. She takes water only at the ford, and does not take the bridge.
//    Moved, she takes the way home she knows (WAY_HOME), beside what the
//    rider turns her.
//  - The wolf lies in his grass and presses nothing while no sheep has noticed
//    him. When the flock comes within reach of him he stands and shows above
//    the grass: the nearest ewe breaks from the flock, and the rest give
//    ground together. He looks a few seconds and goes, away from the rider.
//  - The gate is the fold's, three metres on the road. A ewe that is through
//    it goes on to the pen and is pressed no more.
//  - The mare is Marat's, lent: the rider can sit her and owns no horse. Her
//    ears go to the wolf when she has half noticed him, before he shows.
//  - The drive passes when nine are through the gate. It fails when the time
//    is up or more than three are lost, and the beat begins again as it was.
//
// The door fixture (tools/fixtures: corner-job) reaches it through
// Game.startJob(). Chapter 1 (order 4.2) plays it `onward`: the same flock,
// ford, wolf and fold, and the drive goes on through the fold's gate and up
// the road (flock-job.ts WAY_UP) to the corral at camp. It passes with nine
// through the corral's gate; the fold's gate is on the way they know.

import type { CharacterBody, Physics } from '../core/physics.ts';
import { Drive, type Tally } from '../game/drive.ts';
import { SENSES, type NoticeWorld } from '../game/notice.ts';
import { ANIMALS, FIELD, Field, flockOf, type Animal, type Gate, type Source } from '../game/pressure.ts';
import { CORRAL, FOLD, FORD } from '../world/layout.ts';
import type { BeastMember, Place } from './cast.ts';
import { SHEEP_BODY, SITES, flockSpot, type Corner, type CornerGame } from './corner-cast.ts';
import { WAY_UP } from './flock-job.ts';

export const JOB = {
  /** how many of the dozen through the gate passes the drive */
  pass: 9,
  /** seconds the drive may take */
  limit: 480,
  /** a ewe farther than this from the gate is lost, m */
  bounds: 150,
  /** where the rider sits the mare when the beat begins, and the way he faces: the south bank, east of the flock */
  start: { x: 2, z: 228, yaw: -2.1 },
  /** tall grass stands this high, m, where the surface says tall (the player hides in it over the same mark) */
  grass: 1.0,
  tall: 0.45,
  wolf: {
    /** he shows when a ewe is this near, m (inside his reach of her, 22.5), or the rider this near */
    showAt: 21,
    riderAt: 12,
    /** how high he is lying, and standing with his head up, m */
    low: 0.45,
    high: 1.05,
    /** he stands and looks this long, s, unless the rider comes this near, m */
    stand: 4,
    flee: 8,
    /** his run, m/s, and how far from the rider he is gone, m */
    speed: 8.5,
    gone: 70,
  },
  /** the mare's ears go to him when she has noticed him this far (0 to 1), within this distance, m (7.6) */
  heed: 0.3,
  heedWithin: 40,
  /** Marat's mare has met wolves: for the smell of one her nose is this much keener than a horse's */
  mareNose: 2.2,
  /** a ewe that broke is back when she has been within touch of two of the flock this long, s */
  back: 1.5,
  /** the way home: a pressed ewe within this of it takes it, m; she makes for a place this far along it, m */
  wayWithin: 16,
  wayAhead: 6,
  /** off the ford she puts no foot in water deeper than this, m */
  wet: 0.04,
} as const;

/** The rider as the job sees him each step. */
export interface RiderIn {
  x: number;
  z: number;
  vx: number;
  vz: number;
  mounted: boolean;
  crouching: boolean;
}

/** What the job reads of the world it is in. */
export interface JobWorld {
  physics: Physics;
  /** the height to stand on: the land, or a deck over it */
  ground(x: number, z: number): number;
  /** the river's depth at a place, m, bridge or no bridge: a ewe does not take the bridge, nor go under it */
  water(x: number, z: number): number;
  /** 0..1 tall grass at a place */
  tall(x: number, z: number): number;
  /** the one wind's factor on a scent's distance, from a place to a nose */
  scent(fx: number, fz: number, tx: number, tz: number): number;
  /** 1 by day, 0.7 at night */
  light(): number;
}

export interface Breakaway {
  id: number;
  /** when she broke, and when she was back (-1: not yet), s into the beat */
  at: number;
  back: number;
  /** back in the flock, or straight through the gate */
  by: '' | 'flock' | 'gate';
}

export interface JobResult extends Tally {
  state: Drive['state'];
  why: string;
  secs: number;
  passedAt: number;
  broke: number;
  back: number;
  retries: number;
  paid: number;
}

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const ease = (v: number, to: number, rate: number, dt: number): number => v + (to - v) * Math.min(1, rate * dt);

/**
 * The way home, which the flock is taken every evening: from their grass to the ford, over it, to the middle of the
 * funnel's mouth and through the gate.
 */
export const WAY_HOME: Array<{ x: number; z: number }> = (() => {
  const g = FOLD.gate, [w, e] = FOLD.wings;
  const mouth = { x: (w.bx + e.bx) / 2, z: (w.bz + e.bz) / 2 };
  return [
    { x: FORD.x, z: 219 }, { x: FORD.x, z: FORD.south }, { x: FORD.x, z: FORD.north }, { x: mouth.x - g.fx * 5, z: mouth.z - g.fz * 5 }, mouth,
    { x: g.x, z: g.z }, { x: g.x + g.fx * 6, z: g.z + g.fz * 6 },
  ];
})();

/**
 * Chapter 1's way (order 4.2): the way home as far as the fold's gate, and on from it up the River Road and along
 * the camp road to the corral's gate (flock-job.ts WAY_UP), the way the flock is taken up to camp.
 */
export const WAY_ROAD: Array<{ x: number; z: number }> = [...WAY_HOME.slice(0, WAY_HOME.length - 1), ...WAY_UP];

/** The way home from a place: the unit direction to take, or null when the place is off it. */
export function wayHome(x: number, z: number): { x: number; z: number } | null {
  return along(WAY_HOME, x, z);
}

/** Chapter 1's way up to the corral from a place, as wayHome. */
export function wayRoad(x: number, z: number): { x: number; z: number } | null {
  return along(WAY_ROAD, x, z);
}

function along(W: ReadonlyArray<{ x: number; z: number }>, x: number, z: number): { x: number; z: number } | null {
  let best = Infinity, at = 0, s = 0;
  for (let i = 0; i < W.length - 1; i++) {
    const a = W[i], b = W[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz);
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (l * l), 0, 1);
    const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
    if (d < best - 1e-6) {
      best = d;
      at = s + t * l;
    }
    s += l;
  }
  if (best > JOB.wayWithin) return null;
  // off it, back onto it; on it, along it
  let left = at + (best > 3 ? 2 : JOB.wayAhead);
  let p = W[W.length - 1];
  for (let i = 0; i < W.length - 1; i++) {
    const a = W[i], b = W[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z);
    if (left <= l) {
      p = { x: a.x + (b.x - a.x) * (left / l), z: a.z + (b.z - a.z) * (left / l) };
      break;
    }
    left -= l;
  }
  const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
  return d < 0.5 ? null : { x: dx / d, z: dz / d };
}

type GateAt = { x: number; z: number; width: number; fx: number; fz: number };

/** Chapter 1's drive (order 4.2): how long it may take, s, and the ground it keeps to (a ewe farther off is lost). */
export const ROAD = { limit: 900, bounds: { x: 25, z: 160, r: 150 } } as const;

/** The mare's id in the noticing service (she is no animal of the field), and her senses for the wolf. */
const MARE = 60000;
const MARE_SENSES = { ...SENSES.horse, scent: SENSES.horse.scent * JOB.mareNose };


export class CornerJob {
  readonly world: JobWorld;
  readonly field: Field;
  readonly drive: Drive;
  readonly sheep: Animal[] = [];
  readonly rider: Source;
  /** the wolf as the field's source, and what his body is doing */
  readonly wolf: Source;
  wolfState: 'lie' | 'show' | 'run' | 'gone' = 'lie';
  /** 1 lying .. 0 on his feet */
  wolfLie = 1;
  wolfYaw = 0;
  /** seconds since he showed */
  wolfT = 0;
  /** how far the mare has noticed the wolf, 0 to 1 */
  mareHeed = 0;
  readonly broke: Breakaway[] = [];
  /** seconds since the beat began */
  time = 0;
  /** the job's places on the ground (the bot reads them: tools/job) */
  readonly places: { gate: GateAt; fold: GateAt; ford: typeof FORD; pen: typeof FOLD.pen; start: typeof JOB.start };
  /** chapter 1's drive (order 4.2): on through the fold's gate and up the road to the corral, whose gate passes it */
  readonly onward: boolean;
  /** the fold's gate: the drive's own, or (onward) on the way */
  readonly fold: Gate;
  /** the play side puts the rider back where the beat began (a retry) */
  onRestore: (() => void) | null = null;
  /** the play side pays the step */
  onPay: (() => void) | null = null;
  private bodies = new Map<number, CharacterBody>();
  private vy = new Map<number, number>();
  /** each ewe's way to the pen once she is through: 0 on past the gate, 1 to the pen's mouth, 2 in */
  private stage = new Map<number, number>();
  private touch = new Map<number, number>();
  private wolfSpeed = 0;
  private dt = 1 / 60;

  constructor(world: JobWorld, seed = 1, limit?: number, o: { onward?: boolean } = {}) {
    this.world = world;
    this.onward = !!o.onward;
    this.places = { gate: this.onward ? CORRAL.gate : FOLD.gate, fold: FOLD.gate, ford: FORD, pen: FOLD.pen, start: JOB.start };
    const nw: NoticeWorld = {
      cover: (x, z) => (world.tall(x, z) > JOB.tall ? JOB.grass : 0),
      scent: world.scent,
      light: world.light,
    };
    const F = (this.field = new Field(nw, seed));
    for (let i = 0; i < 12; i++) {
      const p = flockSpot(i);
      const a = F.add(ANIMALS.sheep, p.x, p.z, i * 2.4 * 1.7, i === 0);
      this.sheep.push(a);
      const b = world.physics.createCharacter({ radius: SHEEP_BODY.r, height: SHEEP_BODY.h, stepHeight: SHEEP_BODY.step, maxSlope: SHEEP_BODY.slope, snap: 0.3 });
      b.teleport(p.x, world.ground(p.x, p.z) + 0.05, p.z);
      this.bodies.set(a.id, b);
    }
    F.move = (a, dx, dz) => this.walk(a, dx, dz);
    F.way = this.onward ? (a) => wayRoad(a.x, a.z) : (a) => wayHome(a.x, a.z);
    this.rider = F.source('rider', 'rider', JOB.start.x, JOB.start.z, 2.4);
    this.rider.assist = F.assist = true;
    this.wolf = F.source('wolf', 'wolf', SITES.wolf.x, SITES.wolf.z, JOB.wolf.low);
    this.wolfYaw = Math.atan2(-18 - SITES.wolf.x, 160 - SITES.wolf.z);
    // the flock as it grazes when the beat begins: twenty seconds for the cast's spots to close up to a flock
    this.rider.active = this.wolf.active = false;
    for (let k = 0; k < 1200; k++) F.step(this.dt);
    this.rider.active = this.wolf.active = true;
    F.time = 0;
    this.fold = F.gate(FOLD.gate);
    const gate = this.onward ? F.gate(CORRAL.gate) : this.fold;
    const bounds = this.onward ? { ...ROAD.bounds } : { x: FOLD.gate.x, z: FOLD.gate.z, r: JOB.bounds };
    const secs = limit ?? (this.onward ? ROAD.limit : JOB.limit);
    this.drive = new Drive({ id: this.onward ? 'road' : 'corner', animals: this.sheep.map((a) => a.id), pass: JOB.pass, limit: secs, bounds }, F, gate, {
      save: () => this.save(),
      load: (s) => this.load(s),
      pay: () => this.onPay?.(),
    });
  }

  /** The beat begins: what a retry puts back is the world as it is now. */
  begin(): void {
    this.time = 0;
    this.drive.begin();
  }

  /**
   * A ewe's step on the solid world: her body on the character controller. She takes water only at the ford, where
   * it is no deeper than her knee; anywhere else on the river she stops at its edge and goes along the bank.
   */
  private walk(a: Animal, dx: number, dz: number): void {
    const b = this.bodies.get(a.id);
    const l = Math.hypot(dx, dz);
    if (!b || l < 1e-7) return;
    const W = this.world;
    let ux = dx / l, uz = dz / l;
    const probe = SHEEP_BODY.r + 0.2;
    // how far a step that way is closed to her: water over her knee at the ford, any water at all off it, and the
    // dark under the bridge's deck (the ground there stands over her back)
    const deep = (x: number, z: number): number => {
      const px = a.x + x * probe, pz = a.z + z * probe;
      const ford = Math.abs(px - FORD.x) <= FORD.half && pz < FORD.south + 3 && pz > FORD.north - 3;
      return Math.max(W.water(px, pz) - (ford ? SHEEP_BODY.wade : JOB.wet), W.ground(px, pz) - b.position.y - 0.6);
    };
    if (deep(ux, uz) > 0) {
      // along the bank, the shallower way, or not at all (one already in it may come out)
      const left = deep(-uz, ux), right = deep(uz, -ux);
      if (Math.min(left, right) > 0 && deep(0, 0) <= 0) return;
      if (Math.min(left, right) <= 0) {
        if (left <= right) [ux, uz] = [-uz, ux];
        else [ux, uz] = [uz, -ux];
      }
    }
    const vy = b.grounded ? -1 : Math.max(-50, (this.vy.get(a.id) ?? 0) - 9.81 * this.dt);
    this.vy.set(a.id, vy);
    b.move(ux * l, vy * this.dt, uz * l);
    a.x = b.position.x;
    a.z = b.position.z;
  }

  step(dt: number, r: RiderIn): void {
    if (dt <= 0) return;
    this.dt = dt;
    const D = this.drive;
    if (D.state === 'idle' || D.state === 'failed') return;
    this.time += dt;
    const F = this.field, G = D.gate;

    // ---- the rider, as the field's source
    const s = this.rider;
    s.x = r.x;
    s.z = r.z;
    s.vx = r.vx;
    s.vz = r.vz;
    s.speed = Math.hypot(r.vx, r.vz);
    s.kind = r.mounted ? 'rider' : 'man';
    s.height = r.mounted ? 2.4 : r.crouching ? 0.95 : 1.7;

    // ---- the wolf
    this.wolfMind(dt, r);

    // ---- the ones through the gate go on to the pen (onward: into the corral's ring, and graze there)
    const pen = FOLD.pen;
    for (const a of this.sheep) {
      if (a.out) continue;
      if (this.onward) {
        if (!G.through.has(a.id)) a.to = null;
        else a.to ??= { x: CORRAL.x + ((a.id % 5) - 2) * 1.5, z: CORRAL.z + 1, r: 4 };
        continue;
      }
      if (!G.through.has(a.id)) {
        if (a.to) {
          a.to = null;
          this.stage.delete(a.id);
        }
        continue;
      }
      let st = this.stage.get(a.id) ?? 0;
      const past = { x: G.x + G.fx * 3.2, z: G.z + G.fz * 3.2 };
      const mouth = { x: pen.x + pen.mx * (pen.r + 1.3), z: pen.z + pen.mz * (pen.r + 1.3) };
      if (st === 0 && Math.hypot(a.x - past.x, a.z - past.z) < 1.6) st = 1;
      if (st === 1 && Math.hypot(a.x - mouth.x, a.z - mouth.z) < 1.1) st = 2;
      if (Math.hypot(a.x - pen.x, a.z - pen.z) < pen.r - 0.5) st = 2;
      this.stage.set(a.id, st);
      const to = a.to ?? (a.to = { x: 0, z: 0, r: 0 });
      if (st === 0) Object.assign(to, past, { r: 0.6 });
      else if (st === 1) Object.assign(to, mouth, { r: 0.5 });
      else Object.assign(to, { x: pen.x, z: pen.z, r: pen.r - 2.2 });
    }

    // ---- the field
    const before = F.events.length;
    F.step(dt);
    for (let i = before; i < F.events.length; i++) {
      const e = F.events[i];
      if (e.type === 'broke') this.broke.push({ id: e.id, at: this.time, back: -1, by: '' });
    }

    // ---- the one that broke away, and whether she is back
    for (const b of this.broke) {
      if (b.back >= 0) continue;
      const a = this.sheep.find((q) => q.id === b.id);
      if (!a || a.out) continue;
      if (G.through.has(a.id)) {
        b.back = this.time;
        b.by = 'gate';
        continue;
      }
      let near = 0;
      if (a.panic <= 0) for (const q of this.sheep) if (q !== a && !q.out && !this.broke.some((o) => o.id === q.id && o.back < 0) && Math.hypot(q.x - a.x, q.z - a.z) < FIELD.far) near++;
      const t = near >= 2 ? (this.touch.get(a.id) ?? 0) + dt : 0;
      this.touch.set(a.id, t);
      if (t >= JOB.back) {
        b.back = this.time;
        b.by = 'flock';
      }
    }

    // ---- the mare's notice of the wolf (7.6: her ears turn to him before anything on the screen says so)
    const w = this.wolf;
    this.mareHeed = w.active ? F.notice.observe(MARE, MARE_SENSES, r.x, r.z, w.id, w, dt) : 0;

    D.update(dt);
  }

  private wolfMind(dt: number, r: RiderIn): void {
    const K = JOB.wolf, w = this.wolf, W = this.world, G = this.drive.gate;
    if (this.wolfState === 'gone') return;
    const dr = Math.hypot(r.x - w.x, r.z - w.z);
    let ds = Infinity, fx = 0, fz = 0, n = 0;
    for (const a of this.sheep) {
      if (a.out || G.through.has(a.id)) continue;
      ds = Math.min(ds, Math.hypot(a.x - w.x, a.z - w.z));
      fx += a.x;
      fz += a.z;
      n++;
    }
    const toRider = Math.atan2(r.x - w.x, r.z - w.z);
    if (this.wolfState === 'lie') {
      this.wolfLie = ease(this.wolfLie, 1, 2, dt);
      if (ds < K.showAt || dr < K.riderAt) {
        this.wolfState = 'show';
        this.wolfT = 0;
      }
    } else if (this.wolfState === 'show') {
      // up out of the grass, head high, eyes on the flock
      this.wolfT += dt;
      this.wolfLie = Math.max(0, this.wolfLie - dt / 0.8);
      const toFlock = n ? Math.atan2(fx / n - w.x, fz / n - w.z) : toRider;
      if (this.wolfLie < 0.3) this.wolfYaw += clamp(wrap(toFlock + 0.5 - this.wolfYaw), -1.2 * dt, 1.2 * dt);
      if (this.wolfT > K.stand || dr < K.flee) this.wolfState = 'run';
    } else {
      // away from the rider and the flock, low and fast
      this.wolfT += dt;
      this.wolfLie = 0;
      let ax = w.x - r.x, az = w.z - r.z;
      const al = Math.hypot(ax, az) || 1;
      ax /= al;
      az /= al;
      if (n) {
        const bx = w.x - fx / n, bz = w.z - fz / n, bl = Math.hypot(bx, bz) || 1;
        ax += (bx / bl) * 0.8;
        az += (bz / bl) * 0.8;
      }
      let yaw = Math.atan2(ax, az);
      // not into the river: the first heading either side of that way that is dry four metres on
      for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4]) {
        if (W.water(w.x + Math.sin(yaw + off) * 4, w.z + Math.cos(yaw + off) * 4) < 0.25) {
          yaw += off;
          break;
        }
      }
      this.wolfYaw += clamp(wrap(yaw - this.wolfYaw), -3.2 * dt, 3.2 * dt);
      this.wolfSpeed = ease(this.wolfSpeed, K.speed, 1.6, dt);
      if (dr > K.gone && ds > 45) {
        this.wolfState = 'gone';
        this.wolfSpeed = 0;
        w.active = false;
      }
    }
    w.vx = Math.sin(this.wolfYaw) * this.wolfSpeed;
    w.vz = Math.cos(this.wolfYaw) * this.wolfSpeed;
    w.speed = this.wolfSpeed;
    w.x += w.vx * dt;
    w.z += w.vz * dt;
    w.height = K.low + (K.high - K.low) * (1 - this.wolfLie);
  }

  /**
   * A save past chapter 1's drive (order 4.2): the flock is in the corral's ring already, the drive passed and paid,
   * the wolf gone from his grass.
   */
  pen(): void {
    if (!this.onward) return;
    const G = this.drive.gate;
    this.sheep.forEach((a, i) => {
      a.x = CORRAL.x + ((i % 4) - 1.5) * 2.2;
      a.z = CORRAL.z + (Math.floor(i / 4) - 1) * 2.4;
      a.to = { x: CORRAL.x + ((a.id % 5) - 2) * 1.5, z: CORRAL.z + 1, r: 4 };
      a.panic = 0;
      for (const g of [this.fold, G]) {
        g.through.set(a.id, 'calm');
        g.side.set(a.id, 1);
      }
      this.bodies.get(a.id)?.teleport(a.x, this.world.ground(a.x, a.z) + 0.05, a.z);
    });
    this.wolfState = 'gone';
    this.wolf.active = false;
    this.drive.state = 'passed';
    this.drive.paid = 1;
  }

  /** Does the mare heed the wolf now? Where he is, for her ears and then her head. */
  mareAttends(r: { x: number; z: number }): boolean {
    const w = this.wolf;
    return w.active && this.mareHeed >= JOB.heed && Math.hypot(w.x - r.x, w.z - r.z) < JOB.heedWithin;
  }

  result(): JobResult {
    const D = this.drive;
    return {
      ...D.tally(), state: D.state, why: D.why, secs: this.time, passedAt: D.passedAt, broke: this.broke.length, back: this.broke.filter((b) => b.back >= 0).length,
      retries: D.retries, paid: D.paid,
    };
  }

  /** The largest body of the ewes still out, and the ones away from it. */
  flock(): { flock: Animal[]; strays: Animal[] } {
    const G = this.drive.gate;
    return flockOf(this.sheep.filter((a) => !G.through.has(a.id)), 7);
  }

  private save(): unknown {
    return {
      field: this.field.save(), wolf: { state: this.wolfState, lie: this.wolfLie, yaw: this.wolfYaw, t: this.wolfT, speed: this.wolfSpeed }, mare: this.mareHeed,
      broke: this.broke.map((b) => ({ ...b })), stage: [...this.stage], touch: [...this.touch],
    };
  }

  private load(snap: unknown): void {
    const s = snap as { field: unknown; wolf: { state: CornerJob['wolfState']; lie: number; yaw: number; t: number; speed: number }; mare: number; broke: Breakaway[]; stage: Array<[number, number]>; touch: Array<[number, number]> };
    this.field.load(s.field);
    this.wolfState = s.wolf.state;
    this.wolfLie = s.wolf.lie;
    this.wolfYaw = s.wolf.yaw;
    this.wolfT = s.wolf.t;
    this.wolfSpeed = s.wolf.speed;
    this.mareHeed = s.mare;
    this.broke.length = 0;
    for (const b of s.broke) this.broke.push({ ...b });
    this.stage = new Map(s.stage);
    this.touch = new Map(s.touch);
    this.time = 0;
    this.vy.clear();
    for (const a of this.sheep) this.bodies.get(a.id)?.teleport(a.x, this.world.ground(a.x, a.z) + 0.05, a.z);
    this.onRestore?.();
  }

  dispose(): void {
    for (const b of this.bodies.values()) b.remove();
    this.bodies.clear();
  }
}

// ---------------------------------------------------------------- in the game

/** What the job needs of the game to be played in it. */
export interface JobGame extends CornerGame {
  physics: Physics;
  player: CornerGame['player'] & { vel: { x: number; z: number }; crouching: boolean; yaw: number; alive: boolean; teleport(x: number, y: number, z: number, yaw?: number): void; mount(): void; dismount(thrown?: boolean): void };
  world: { ground(x: number, z: number): number; zone: { waterDepthAt(x: number, z: number): number }; surface(x: number, z: number): { tall: number }; sky: { phase: string }; press?(x: number, z: number, r: number, dx?: number, dz?: number, k?: number): void };
  weather: { field: { scentFactor(fx: number, fz: number, tx: number, tz: number): number } };
  cast: { stageCorner(game: CornerGame, o?: { marat?: boolean }): Promise<Corner> };
  rig: { yaw: number; pitch: number };
}

/** The job in the game: its sheep, wolf and mare are the cast's bodies (order 2.9), moved by the job. */
export interface StagedJob {
  job: CornerJob;
  corner: Corner;
  /** once a frame, before the cast is posed */
  update(dt: number): void;
  /** the rider on the lent mare where the beat begins */
  place(): void;
}

export async function startCornerJob(game: JobGame, seed = 1, o: { onward?: boolean } = {}): Promise<StagedJob> {
  const { player, steed, world } = game;
  // chapter 1: Marat is the camp's own (people.ts), not the cast's
  const corner = await game.cast.stageCorner(game, o.onward ? { marat: false } : {});
  const job = new CornerJob({
    physics: game.physics,
    ground: (x, z) => world.ground(x, z),
    water: (x, z) => world.zone.waterDepthAt(x, z),
    tall: (x, z) => world.surface(x, z).tall,
    scent: (fx, fz, tx, tz) => game.weather.field.scentFactor(fx, fz, tx, tz),
    light: () => (world.sky.phase === 'night' ? 0.7 : 1),
  }, seed, undefined, { onward: o.onward });
  const eye = (): Place => ({ x: player.pos.x, y: player.pos.y + (player.mounted ? 2.3 : 1.6), z: player.pos.z });
  const wolfAt = (): Place => ({ x: job.wolf.x, y: world.ground(job.wolf.x, job.wolf.z) + 0.6, z: job.wolf.z });

  // ---- the sheep: each body goes where its ewe of the field goes
  corner.sheep.forEach((m: BeastMember, i: number) => {
    const a = job.sheep[i];
    m.mind = (b, dt) => {
      b.x = a.x;
      b.z = a.z;
      b.yaw = a.yaw;
      b.visible = !a.out;
      const grazing = a.alert < 0.3 && a.speed < 0.3;
      b.graze = ease(b.graze, grazing ? 1 : 0, 3, dt);
      b.alert = a.alert;
      b.look = a.look === job.wolf.id ? wolfAt() : a.look === job.rider.id && a.speed < 1.2 ? eye() : null;
    };
  });
  // ---- the wolf
  corner.wolf.mind = (b) => {
    const w = job.wolf;
    b.x = w.x;
    b.z = w.z;
    b.yaw = job.wolfYaw;
    b.lie = job.wolfLie;
    b.alert = job.wolfState === 'show' ? 1 : job.wolfState === 'run' ? 0.2 : 0;
    b.visible = job.wolfState !== 'gone';
    b.look = job.wolfState === 'show' || (job.wolfState === 'run' && job.wolfT < 5.2) ? eye() : null;
    corner.wolfState = job.wolfState;
    corner.shown = job.wolfT;
  };
  // ---- the mare heeds him by the one service
  corner.mare.mind = (h) => {
    h.attend = job.mareAttends(steed) ? wolfAt() : null;
  };

  const place = (): void => {
    const s = JOB.start;
    if (player.mounted) player.dismount();
    const y = world.ground(s.x, s.z);
    player.teleport(s.x, y + 0.1, s.z, s.yaw);
    steed.x = s.x;
    steed.z = s.z;
    steed.y = y;
    steed.yaw = s.yaw;
    steed.speed = 0;
    steed.visible = true;
    player.mount();
    player.yaw = s.yaw;
    game.rig.yaw = s.yaw + Math.PI;
    game.rig.pitch = -0.1;
  };
  job.onRestore = place;
  const rin: RiderIn = { x: 0, z: 0, vx: 0, vz: 0, mounted: false, crouching: false };
  return {
    job,
    corner,
    place,
    update(dt) {
      rin.x = player.pos.x;
      rin.z = player.pos.z;
      rin.mounted = player.mounted;
      rin.crouching = player.crouching;
      // in the saddle his way over the ground is the mare's
      rin.vx = player.mounted ? Math.sin(steed.yaw) * steed.speed : player.vel.x;
      rin.vz = player.mounted ? Math.cos(steed.yaw) * steed.speed : player.vel.z;
      job.step(dt, rin);
      // what passed: the flock leaves a road in the grass and the wolf a bed (src/world/press.ts)
      for (const a of job.sheep) if (!a.out && a.speed > 0.15) world.press?.(a.x, a.z, 0.36, Math.sin(a.yaw), Math.cos(a.yaw), 0.8);
      if (job.wolfState !== 'gone') world.press?.(job.wolf.x, job.wolf.z, job.wolfLie > 0.5 ? 0.7 : 0.3, Math.sin(job.wolfYaw), Math.cos(job.wolfYaw), 0.9);
    },
  };
}
