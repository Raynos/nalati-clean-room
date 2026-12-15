// The flock (order 3.2; V2-PLAN "Herding" and "The pass"): the second gate.
// After Marat's fold, the dozen go on up the River Road and along the camp
// road to the corral, whose gate is on its north side (layout CORRAL): the
// flock is brought round to come at it from the north and turned south
// through it. With them go a mare and her foal, who need room and patience
// (the field's "mare with a foal": she is moved from 14 m, the foal keeps at
// her side and runs to her in a fright; the mare is kept with the flock, so
// she goes where it is driven and comes back to it when a fright has
// scattered them). On the way one wolf does attack: he lies up in the grass beside
// the road, stands to look at the foal (his intent is there to be read), and
// comes in at a run. One pass stops him: a blow from the saddle as the rider
// goes by, and he is off. If he reaches the foal the beat fails, and begins
// again as it was (7.14, rule 6).
//
// FlockJob is the job itself and has no three.js in it: the test runs it on
// the solid world under node. startFlockJob() puts it in the game: it stages
// the bodies (twelve sheep, the wolf, the mare and her foal) and takes over
// their minds.
//
//  - The drive passes with nine of the dozen through the corral's gate and the
//    mare and the foal through it too. It fails when the time is up, when too
//    many are lost or the mare or foal is, or when the wolf gets the foal.
//  - Through the gate, each goes on into the ring and grazes there.
//
// Until order 4.2 puts it in chapter 1 the job is reached only by a door
// fixture (tools/fixtures: flock-job) through Game.startJob('flock').

import type { CharacterBody, Physics } from '../core/physics.ts';
import { Drive, type Tally } from '../game/drive.ts';
import type { NoticeWorld } from '../game/notice.ts';
import { ANIMALS, ARCADE, Field, flockOf, type Animal, type Source } from '../game/pressure.ts';
import { CORRAL, FOLD } from '../world/layout.ts';
import type { BeastMember, HorseMember, Place } from './cast.ts';
import { SHEEP_BODY, type CornerGame } from './corner-cast.ts';

/** A body as the solid world meets it: capsule radius and height, the step taken without a jump, the steepest ground. */
interface BodyDef {
  r: number;
  h: number;
  step: number;
  slope: number;
}
export const MARE_BODY: BodyDef = { r: 0.42, h: 1.55, step: 0.35, slope: 0.6 };
export const FOAL_BODY: BodyDef = { r: 0.28, h: 1.05, step: 0.3, slope: 0.6 };

export const FLOCK = {
  /** of the dozen, how many through the corral's gate pass (with the mare and the foal) */
  pass: 9,
  /** seconds the drive may take */
  limit: 600,
  /** one farther than this from the gate is lost, m */
  bounds: 170,
  /** where the beat begins: the flock just through the fold's gate on the road north of it, the rider behind them */
  flock: { x: -7.5, z: 127 },
  start: { x: -5.4, z: 138.5, yaw: Math.PI },
  /** the foal is this big beside her mother (her body is the horse's, scaled) */
  foal: 0.62,
  wolf: {
    /** where he lies up: the grass west of the River Road, short of the camp */
    bed: { x: -27, z: 108 },
    /** he stands when the foal comes within this of him, m, and looks at her this long, s (Fair first: his intent is read) */
    showAt: 21,
    look: 1.8,
    /** he comes in at a lope, m/s (under the pace that scatters a flock), and rushes the last `rushAt` m; how fast he turns, rad/s */
    lope: 5.5,
    rushAt: 10,
    speed: 9,
    turn: 3.4,
    /** he has her within this, m */
    take: 1.1,
    low: 0.45,
    high: 1.05,
    /** struck, he runs off this fast and is gone this far from the rider */
    flee: 10,
    gone: 60,
  },
  /** a blow lands on him within its reach and this much more (his body), m */
  body: 0.6,
} as const;

/**
 * The wolf with the assist on (src/game/pressure.ts ARCADE; Jake's play, 2026-12-15: the riding quests "easier,
 * stickier, arcadey"). He looks longer and comes slower, a blow reaches him from farther, and a rider who only rides
 * at him drives him off: no blow is needed. He does not take the foal the first time he reaches her: she bolts to
 * her mother, he falls back and comes again, and only on his third go does the beat fail.
 */
export const FLOCK_ARCADE = {
  look: 4,
  lope: 4.4,
  speed: 6.5,
  /** a blow lands within its reach and this much more, m (FLOCK.body without the assist) */
  body: 2.5,
  /** a mounted rider moving this fast, m/s, within this of him, m, has ridden him off */
  rideSpeed: 3,
  rideOff: 5.5,
  /** he takes her on this go; before it he falls back this long, s, and looks again */
  goes: 3,
  back: 3.5,
} as const;

/** The rider as the job sees him each step. */
export interface FlockRider {
  x: number;
  z: number;
  vx: number;
  vz: number;
  mounted: boolean;
  crouching: boolean;
}

/** What the job reads of the world it is in. */
export interface FlockWorld {
  physics: Physics;
  ground(x: number, z: number): number;
  /** water's depth at a place, m */
  water(x: number, z: number): number;
  /** 0..1 tall grass at a place */
  tall(x: number, z: number): number;
  scent(fx: number, fz: number, tx: number, tz: number): number;
  light(): number;
}

export interface FlockResult extends Tally {
  state: Drive['state'];
  why: string;
  secs: number;
  passedAt: number;
  /** how the mare and the foal came through: calm, panicked, or not yet ('') */
  mare: '' | 'calm' | 'panicked';
  foal: '' | 'calm' | 'panicked';
  /** blows struck while he was coming in, and whether one landed */
  swings: number;
  struck: boolean;
  retries: number;
  paid: number;
}

export type WolfState = 'lie' | 'look' | 'run' | 'struck' | 'gone' | 'took';

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const ease = (v: number, to: number, rate: number, dt: number): number => v + (to - v) * Math.min(1, rate * dt);

/**
 * The way the flock knows from the fold to the corral: up the River Road to the camp road, along it east past the
 * yurts, out onto the open ground north of the corral, and south through its gate into the ring.
 */
export const WAY_UP: Array<{ x: number; z: number }> = (() => {
  const g = CORRAL.gate;
  return [
    { x: FOLD.gate.x, z: FOLD.gate.z - 4 }, { x: -8, z: 118 }, { x: -7, z: 102 }, { x: 6, z: 96 }, { x: 28, z: 92 }, { x: 48, z: 89 },
    { x: g.x, z: g.z - 9 }, { x: g.x, z: g.z }, { x: g.x, z: g.z + 5 },
  ];
})();

const WAY_WITHIN = 18, WAY_AHEAD = 6;

/** The way up from a place: the unit direction to take, or null when the place is off it. */
export function wayUp(x: number, z: number): { x: number; z: number } | null {
  const W = WAY_UP;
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
  if (best > WAY_WITHIN) return null;
  let left = at + (best > 3 ? 2 : WAY_AHEAD);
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

/** Where each of the dozen starts, round the flock's place on the road north of the fold. */
export const flockSpotUp = (i: number): { x: number; z: number } => {
  const a = i * 2.4, r = 1.6 + (i % 4) * 1.3;
  return { x: FLOCK.flock.x + Math.cos(a) * r * 0.8, z: FLOCK.flock.z + Math.sin(a) * r };
};

export class FlockJob {
  readonly world: FlockWorld;
  readonly field: Field;
  readonly drive: Drive;
  readonly sheep: Animal[] = [];
  readonly mare: Animal;
  readonly foal: Animal;
  readonly rider: Source;
  readonly wolf: Source;
  wolfState: WolfState = 'lie';
  /** 1 lying .. 0 on his feet */
  wolfLie = 1;
  wolfYaw = 0;
  /** seconds in his state */
  wolfT = 0;
  swings = 0;
  struck = false;
  time = 0;
  readonly places = { gate: CORRAL.gate, start: FLOCK.start, bed: FLOCK.wolf.bed };
  onRestore: (() => void) | null = null;
  onPay: (() => void) | null = null;
  /** the wolf was struck (the play side: his yelp) */
  onStruck: (() => void) | null = null;
  private bodies = new Map<number, CharacterBody>();
  private vy = new Map<number, number>();
  private wolfSpeed = 0;
  /** the assist: how many times he has reached the foal, and the seconds he is still falling back */
  private wolfGoes = 0;
  private wolfBack = 0;
  private dt = 1 / 60;

  constructor(world: FlockWorld, seed = 1, limit: number = FLOCK.limit) {
    this.world = world;
    const nw: NoticeWorld = {
      cover: (x, z) => (world.tall(x, z) > 0.45 ? 1.0 : 0),
      scent: world.scent,
      light: world.light,
    };
    const F = (this.field = new Field(nw, seed));
    const body = (a: Animal, d: BodyDef): void => {
      const b = world.physics.createCharacter({ radius: d.r, height: d.h, stepHeight: d.step, maxSlope: d.slope, snap: 0.3 });
      b.teleport(a.x, world.ground(a.x, a.z) + 0.05, a.z);
      this.bodies.set(a.id, b);
    };
    for (let i = 0; i < 12; i++) {
      const p = flockSpotUp(i);
      const a = F.add(ANIMALS.sheep, p.x, p.z, Math.PI + (i % 3 - 1) * 0.4, i === 0);
      this.sheep.push(a);
      body(a, SHEEP_BODY);
    }
    // the mare and her foal on the flock's east side, toward the pen
    this.mare = F.add(ANIMALS.mare, FLOCK.flock.x + 5, FLOCK.flock.z + 1, Math.PI);
    this.mare.herd = true;
    body(this.mare, MARE_BODY);
    this.foal = F.add(ANIMALS.mare, FLOCK.flock.x + 6.2, FLOCK.flock.z + 2.2, Math.PI);
    this.foal.follow = this.mare.id;
    body(this.foal, FOAL_BODY);
    F.move = (a, dx, dz) => this.walk(a, dx, dz);
    F.way = (a) => wayUp(a.x, a.z);
    this.rider = F.source('rider', 'rider', FLOCK.start.x, FLOCK.start.z, 2.4);
    this.rider.assist = F.assist = true;
    const bed = FLOCK.wolf.bed;
    this.wolf = F.source('wolf', 'wolf', bed.x, bed.z, FLOCK.wolf.low);
    this.wolfYaw = Math.atan2(FLOCK.flock.x - bed.x, FLOCK.flock.z - bed.z);
    // the flock as it stands when the beat begins: settled a few seconds after the gate
    this.rider.active = this.wolf.active = false;
    for (let k = 0; k < 300; k++) F.step(this.dt);
    this.rider.active = this.wolf.active = true;
    F.time = 0;
    const gate = F.gate(CORRAL.gate);
    const all = [...this.sheep, this.mare, this.foal].map((a) => a.id);
    this.drive = new Drive({
      id: 'flock', animals: all, pass: FLOCK.pass + 2, must: [this.mare.id, this.foal.id], limit,
      bounds: { x: CORRAL.gate.x, z: CORRAL.gate.z, r: FLOCK.bounds },
    }, F, gate, {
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

  get animals(): Animal[] {
    return [...this.sheep, this.mare, this.foal];
  }

  /** An animal's step on the solid world: her body on the character controller. She puts no foot in water. */
  private walk(a: Animal, dx: number, dz: number): void {
    const b = this.bodies.get(a.id);
    const l = Math.hypot(dx, dz);
    if (!b || l < 1e-7) return;
    const W = this.world;
    let ux = dx / l, uz = dz / l;
    const probe = (a.kind === ANIMALS.sheep ? SHEEP_BODY.r : MARE_BODY.r) + 0.2;
    const deep = (x: number, z: number): number => W.water(a.x + x * probe, a.z + z * probe) - 0.04;
    if (deep(ux, uz) > 0) {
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

  step(dt: number, r: FlockRider): void {
    if (dt <= 0) return;
    this.dt = dt;
    const D = this.drive;
    if (D.state === 'idle' || D.state === 'failed') return;
    this.time += dt;
    const F = this.field, G = F.gates[0];

    const s = this.rider;
    s.x = r.x;
    s.z = r.z;
    s.vx = r.vx;
    s.vz = r.vz;
    s.speed = Math.hypot(r.vx, r.vz);
    s.kind = r.mounted ? 'rider' : 'man';
    s.height = r.mounted ? 2.4 : r.crouching ? 0.95 : 1.7;

    this.wolfMind(dt, r);

    // through the gate, each goes on into the ring and grazes there
    for (const a of this.animals) {
      if (a.out) continue;
      if (!G.through.has(a.id)) {
        a.to = null;
        continue;
      }
      a.to ??= { x: CORRAL.x + (a.id % 5 - 2) * 1.5, z: CORRAL.z + 1, r: a.kind === ANIMALS.sheep ? 4 : 2.5 };
    }
    F.step(dt);
    D.update(dt);
  }

  /** A blow from the rider at (x, z) with this reach: whether it landed on the wolf. */
  strike(x: number, z: number, reach: number): boolean {
    const S = this.wolfState;
    if (S !== 'run' && S !== 'look') return false;
    const w = this.wolf, d = Math.hypot(w.x - x, w.z - z);
    if (d < 10) this.swings++;
    if (d > reach + (ARCADE.on ? FLOCK_ARCADE.body : FLOCK.body)) return false;
    this.wolfState = 'struck';
    this.wolfT = 0;
    this.struck = true;
    this.onStruck?.();
    return true;
  }

  private wolfMind(dt: number, r: FlockRider): void {
    const K = FLOCK.wolf, w = this.wolf, W = this.world;
    const A = ARCADE.on ? FLOCK_ARCADE : null;
    let S = this.wolfState;
    if (S === 'gone' || S === 'took') return;
    // the assist: a rider who rides at him, up on his feet, has driven him off (the same as a blow that landed)
    if (A && (S === 'look' || S === 'run') && r.mounted && Math.hypot(r.vx, r.vz) >= A.rideSpeed && Math.hypot(r.x - w.x, r.z - w.z) < A.rideOff) {
      S = this.wolfState = 'struck';
      this.wolfT = 0;
      this.struck = true;
      this.onStruck?.();
    }
    this.wolfT += dt;
    const f = this.foal;
    const df = Math.hypot(f.x - w.x, f.z - w.z);
    const toFoal = Math.atan2(f.x - w.x, f.z - w.z);
    let want = 0;
    if (S === 'lie') {
      this.wolfLie = ease(this.wolfLie, 1, 2, dt);
      if (df < K.showAt && !this.field.gates[0].through.has(f.id)) {
        this.wolfState = 'look';
        this.wolfT = 0;
      }
    } else if (S === 'look') {
      // up out of the grass, head high, eyes on the foal: then he comes
      this.wolfLie = Math.max(0, this.wolfLie - dt / 0.6);
      this.wolfYaw += clamp(wrap(toFoal - this.wolfYaw), -2 * dt, 2 * dt);
      if (this.wolfT > (A ? A.look : K.look)) {
        this.wolfState = 'run';
        this.wolfT = 0;
      }
    } else if (S === 'run') {
      this.wolfLie = 0;
      if (this.wolfBack > 0) {
        // the assist: he reached her and she bolted; he falls back, and then stands and looks again
        this.wolfBack -= dt;
        this.wolfYaw += clamp(wrap(toFoal + Math.PI - this.wolfYaw), -K.turn * dt, K.turn * dt);
        want = K.lope;
        if (this.wolfBack <= 0) {
          this.wolfState = 'look';
          this.wolfT = 0;
        }
      } else {
        this.wolfYaw += clamp(wrap(toFoal - this.wolfYaw), -K.turn * dt, K.turn * dt);
        want = df > K.rushAt ? (A ? A.lope : K.lope) : A ? A.speed : K.speed;
      }
      if (this.wolfBack <= 0 && this.wolfState === 'run' && df < K.take && A && this.wolfGoes < A.goes - 1) {
        this.wolfGoes++;
        this.wolfBack = A.back;
        // she bolts to her mother (the field's own fright, from him)
        f.panic = Math.max(f.panic, ARCADE.panicSecs);
        f.from = w.id;
        f.upset = true;
      } else if (this.wolfBack <= 0 && this.wolfState === 'run' && df < K.take) {
        this.wolfState = 'took';
        this.wolfSpeed = 0;
        w.active = false;
        this.drive.fail('wolf');
        return;
      }
    } else {
      // struck: away from the rider, low and fast, and gone
      this.wolfLie = 0;
      let yaw = Math.atan2(w.x - r.x, w.z - r.z);
      for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) {
        if (W.water(w.x + Math.sin(yaw + off) * 4, w.z + Math.cos(yaw + off) * 4) < 0.25) {
          yaw += off;
          break;
        }
      }
      this.wolfYaw += clamp(wrap(yaw - this.wolfYaw), -4 * dt, 4 * dt);
      want = K.flee;
      if (Math.hypot(r.x - w.x, r.z - w.z) > K.gone) {
        this.wolfState = 'gone';
        this.wolfSpeed = 0;
        w.active = false;
      }
    }
    this.wolfSpeed = ease(this.wolfSpeed, want, want > this.wolfSpeed ? 2.5 : 4, dt);
    w.vx = Math.sin(this.wolfYaw) * this.wolfSpeed;
    w.vz = Math.cos(this.wolfYaw) * this.wolfSpeed;
    w.speed = this.wolfSpeed;
    w.x += w.vx * dt;
    w.z += w.vz * dt;
    w.height = K.low + (K.high - K.low) * (1 - this.wolfLie);
  }

  /** The wolf is coming in: what the rider must answer now. */
  get attacking(): boolean {
    return this.wolfState === 'look' || this.wolfState === 'run';
  }

  result(): FlockResult {
    const D = this.drive, G = this.field.gates[0];
    const sheep = this.sheep.map((a) => a.id);
    let through = 0, calm = 0, panicked = 0;
    for (const id of sheep) {
      const st = G.through.get(id);
      if (!st) continue;
      through++;
      if (st === 'calm') calm++;
      else panicked++;
    }
    const lost = this.sheep.filter((a) => a.out).length;
    return {
      through, calm, panicked, lost, out: 12 - through - lost,
      state: D.state, why: D.why, secs: this.time, passedAt: D.passedAt,
      mare: G.through.get(this.mare.id) ?? '', foal: G.through.get(this.foal.id) ?? '',
      swings: this.swings, struck: this.struck, retries: D.retries, paid: D.paid,
    };
  }

  /** The largest body of those still out, and the ones away from it. */
  flock(): { flock: Animal[]; strays: Animal[] } {
    const G = this.field.gates[0];
    return flockOf(this.animals.filter((a) => !G.through.has(a.id)), 7);
  }

  private save(): unknown {
    return {
      field: this.field.save(), wolf: { state: this.wolfState, lie: this.wolfLie, yaw: this.wolfYaw, t: this.wolfT, speed: this.wolfSpeed, goes: this.wolfGoes, back: this.wolfBack },
      swings: this.swings, struck: this.struck,
    };
  }

  private load(snap: unknown): void {
    const s = snap as { field: unknown; wolf: { state: WolfState; lie: number; yaw: number; t: number; speed: number; goes?: number; back?: number }; swings: number; struck: boolean };
    this.field.load(s.field);
    this.wolfState = s.wolf.state;
    this.wolfLie = s.wolf.lie;
    this.wolfYaw = s.wolf.yaw;
    this.wolfT = s.wolf.t;
    this.wolfSpeed = s.wolf.speed;
    this.wolfGoes = s.wolf.goes ?? 0;
    this.wolfBack = s.wolf.back ?? 0;
    this.swings = s.swings;
    this.struck = s.struck;
    this.time = 0;
    this.vy.clear();
    for (const a of this.animals) this.bodies.get(a.id)?.teleport(a.x, this.world.ground(a.x, a.z) + 0.05, a.z);
    this.onRestore?.();
  }

  dispose(): void {
    for (const b of this.bodies.values()) b.remove();
    this.bodies.clear();
  }
}

// ---------------------------------------------------------------- in the game

/** What the job needs of the game to be played in it. */
export interface FlockGame extends CornerGame {
  physics: Physics;
  player: CornerGame['player'] & { vel: { x: number; z: number }; crouching: boolean; yaw: number; teleport(x: number, y: number, z: number, yaw?: number): void; mount(): void; dismount(thrown?: boolean): void };
  world: { ground(x: number, z: number): number; zone: { waterDepthAt(x: number, z: number): number }; surface(x: number, z: number): { tall: number }; sky: { phase: string }; press?(x: number, z: number, r: number, dx?: number, dz?: number, k?: number): void };
  weather: { field: { scentFactor(fx: number, fz: number, tx: number, tz: number): number } };
  cast: {
    beast(kind: 'sheep' | 'wolf', at: { x: number; z: number; yaw?: number }, coat?: undefined, seed?: number): Promise<BeastMember>;
    horse(at: { x: number; z: number; yaw?: number }, coat?: undefined, tacked?: boolean): Promise<HorseMember>;
  };
  rig: { yaw: number; pitch: number };
}

/** The job in the game: its sheep, mare, foal and wolf are bodies of the cast (order 2.9), moved by the job. */
export interface StagedFlock {
  job: FlockJob;
  update(dt: number): void;
  place(): void;
}

export async function startFlockJob(game: FlockGame, seed = 1): Promise<StagedFlock> {
  const { player, steed, world, cast } = game;
  const job = new FlockJob({
    physics: game.physics,
    ground: (x, z) => world.ground(x, z),
    water: (x, z) => world.zone.waterDepthAt(x, z),
    tall: (x, z) => world.surface(x, z).tall,
    scent: (fx, fz, tx, tz) => game.weather.field.scentFactor(fx, fz, tx, tz),
    light: () => (world.sky.phase === 'night' ? 0.7 : 1),
  }, seed);
  const eye = (): Place => ({ x: player.pos.x, y: player.pos.y + (player.mounted ? 2.3 : 1.6), z: player.pos.z });
  const wolfAt = (): Place => ({ x: job.wolf.x, y: world.ground(job.wolf.x, job.wolf.z) + 0.6, z: job.wolf.z });

  const sheep: BeastMember[] = [];
  for (let i = 0; i < 12; i++) {
    const a = job.sheep[i];
    const m = await cast.beast('sheep', { x: a.x, z: a.z, yaw: a.yaw }, undefined, i * 0.31 + 0.5);
    m.mind = (b, dt) => {
      b.x = a.x;
      b.z = a.z;
      b.yaw = a.yaw;
      b.visible = !a.out;
      b.graze = ease(b.graze, a.alert < 0.3 && a.speed < 0.3 ? 1 : 0, 3, dt);
      b.alert = a.alert;
      b.look = a.look === job.wolf.id ? wolfAt() : a.look === job.rider.id && a.speed < 1.2 ? eye() : null;
    };
    sheep.push(m);
  }
  // the mare and her foal: horses of the cast's own, bare, stepped by the gait model at the field's speed
  const horse = async (a: Animal, scale: number): Promise<HorseMember> => {
    const h = await cast.horse({ x: a.x, z: a.z, yaw: a.yaw }, undefined, false);
    h.body.root.scale.setScalar(scale);
    h.mind = (m) => {
      m.x = a.x;
      m.z = a.z;
      m.yaw = a.yaw;
      m.speed = a.speed;
      m.visible = !a.out;
      m.attend = a.look === job.wolf.id || (job.attacking && Math.hypot(job.wolf.x - a.x, job.wolf.z - a.z) < 40) ? wolfAt() : a.look === job.rider.id ? eye() : null;
    };
    return h;
  };
  await horse(job.mare, 1);
  await horse(job.foal, FLOCK.foal);
  const wolf = await cast.beast('wolf', { x: job.wolf.x, z: job.wolf.z, yaw: job.wolfYaw });
  wolf.mind = (b) => {
    const w = job.wolf;
    b.x = w.x;
    b.z = w.z;
    b.yaw = job.wolfYaw;
    b.lie = job.wolfLie;
    b.alert = job.wolfState === 'look' ? 1 : job.wolfState === 'run' ? 0.6 : 0.2;
    b.visible = job.wolfState !== 'gone' && job.wolfState !== 'took';
    b.look = job.wolfState === 'look' ? { x: job.foal.x, y: world.ground(job.foal.x, job.foal.z) + 0.7, z: job.foal.z } : null;
  };

  const place = (): void => {
    const s = FLOCK.start;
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
  const rin: FlockRider = { x: 0, z: 0, vx: 0, vz: 0, mounted: false, crouching: false };
  return {
    job,
    place,
    update(dt) {
      rin.x = player.pos.x;
      rin.z = player.pos.z;
      rin.mounted = player.mounted;
      rin.crouching = player.crouching;
      rin.vx = player.mounted ? Math.sin(steed.yaw) * steed.speed : player.vel.x;
      rin.vz = player.mounted ? Math.cos(steed.yaw) * steed.speed : player.vel.z;
      job.step(dt, rin);
      for (const a of job.animals) if (!a.out && a.speed > 0.15) world.press?.(a.x, a.z, a.kind === ANIMALS.sheep ? 0.36 : 0.5, Math.sin(a.yaw), Math.cos(a.yaw), 0.8);
    },
  };
}
