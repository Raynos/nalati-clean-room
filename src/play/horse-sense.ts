// The game's side of his mind (order 2.8a): it asks the world the mind's questions (what his body fits, the
// water, the plunge he cannot swim), gathers what he may notice (wolves, the job's wolf, the herd on the wind,
// riders, a lightning strike), and hands the mind's answers to the steed: where he walks when loose, a shy's
// swing when ridden, his carriage, his small bones and what he heeds.

import { GROUP, type Physics } from '../core/physics.ts';
import { GAITS, type Steed } from '../actors/steed.ts';
import { RIDE_WATER } from '../actors/swim.ts';
import { HALF } from '../world/layout.ts';
import { HorseMind, type Thing } from './horse-mind.ts';
import type { PathGround } from './horse-path.ts';

/** What his body is kept clear of when he goes of his own will: rock, props, walls and trunks. */
const KEEP = GROUP.STATIC | GROUP.EDGE | GROUP.TRUNK;
/** The room the way he is sent by keeps from anything his body would meet, m. */
const ROOM = 0.35;
/** The plunge under the fall: water over his chest this near its foot he will not go into, m. */
export const PLUNGE = 14;
/**
 * The whistle, arcade (V2-FINISH 6): whistled from further than `far` m he is put down `at` m off, out of the
 * picture, and gallops in from there (he came the whole way before: 10 to 93 s from the horse-mind test's places).
 */
export const FETCH = { far: 20, at: 34 };
/** the ways round the rider tried for a place to put him down, from straight behind the camera out (rad) */
const TURNS = [0, ...[1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((k) => [k * 0.35, -k * 0.35])];
/** where he is put down when no way to the rider is found twice running: at his side, m */
const MIND_SIDE = 4;

export interface SenseWorld {
  ground(x: number, z: number): number;
  /** water depth to wade (none on a deck) */
  wade(x: number, z: number): number;
  /** the foot of the fall */
  fallFoot: { x: number; z: number };
}

/** The questions the path and the mind ask, over the real world. */
export function senseGround(physics: Physics, w: SenseWorld): PathGround & { noSwim(x: number, z: number): boolean; roomy(x: number, z: number): boolean } {
  const noSwim = (x: number, z: number): boolean => Math.hypot(x - w.fallFoot.x, z - w.fallFoot.z) < PLUNGE && w.wade(x, z) > RIDE_WATER.chest;
  return {
    ground: (x, z) => w.ground(x, z),
    water: (x, z) => w.wade(x, z),
    noSwim,
    fits: (x, z) => {
      if (Math.abs(x) > HALF - 2 || Math.abs(z) > HALF - 2) return false;
      const y = w.ground(x, z);
      // his barrel at the chest, and his legs (a rock under his chest is a rock in his way)
      return !physics.overlapsBall(x, y + 1.15, z, 0.6, KEEP) && !physics.overlapsBall(x, y + 0.45, z, 0.4, KEEP);
    },
    roomy: (x, z) => {
      if (Math.abs(x) > HALF - 3 || Math.abs(z) > HALF - 3) return false;
      const y = w.ground(x, z);
      return !physics.overlapsBall(x, y + 1.15, z, 0.6 + ROOM, KEEP) && !physics.overlapsBall(x, y + 0.45, z, 0.4 + ROOM, KEEP);
    },
  };
}

export class HorseSense {
  readonly mind: HorseMind;
  readonly things: Thing[] = [];
  private sounds: Thing[] = [];

  constructor(ground: PathGround, seed = 7) {
    this.mind = new HorseMind(ground, GAITS, seed);
  }

  /** A sound he may hear this frame (a lightning strike: `startle` when it is close, and `thunder`). */
  sound(x: number, z: number, range: number, startle: boolean, thunder = false): void {
    this.sounds.push({ kind: 'sound', x, z, range, startle, thunder });
  }

  /**
   * Where he can be put down at (x, z): open ground his body fits (the game wires it to safe-ground's rideSpot), and
   * where the camera is, so he is put down out of the picture. Unset, he is never put down: he comes from where he is.
   */
  place: ((x: number, z: number) => { x: number; y: number; z: number } | null) | null = null;
  eye: (() => { x: number; z: number }) | null = null;
  /** the last time he was put down by the rider (the mind's clock, s) */
  private putAt = -1e9;
  private clock = 0;

  /**
   * The whistle: loose, he comes. Arcade (V2-FINISH 6): from further than FETCH.far, he is first put down FETCH.at m
   * from the rider, behind the camera, and comes in at a gallop from there.
   */
  call(steed: Steed, rx: number, rz: number): void {
    // (not when he has a straight way in already from no further than a few seconds' gallop: he simply comes)
    const d = Math.hypot(steed.x - rx, steed.z - rz);
    if (d > FETCH.far && !(d < FETCH.at && this.straight(steed.x, steed.z, rx, rz))) this.putNear(steed, rx, rz, Math.min(d, FETCH.at));
    this.mind.call({ dt: 0, x: steed.x, z: steed.z, yaw: steed.yaw, speed: steed.speed, mounted: false, rx, rz, things: this.things });
  }

  /** A straight way from (x, z) to the rider a horse takes: his body fits every 1.5 m, no step over 1 m, no deep water. */
  private straight(x: number, z: number, rx: number, rz: number): boolean {
    const g = this.mind.ground;
    const n = Math.ceil(Math.hypot(rx - x, rz - z) / 1.5);
    let last = g.ground(x, z);
    for (let k = 1; k < n; k++) {
      const px = x + ((rx - x) * k) / n, pz = z + ((rz - z) * k) / n;
      const y = g.ground(px, pz);
      // (with room to spare where the ground can say so: his way is searched on such ground, and goes round the rest)
      if (!(g.roomy ?? g.fits)(px, pz) || Math.abs(y - last) > 1 || g.water(px, pz) > RIDE_WATER.chest) return false;
      last = y;
    }
    return true;
  }

  /** Put him down `r` m from the rider, out of the picture if it can be, facing the rider. True when he was. */
  private putNear(steed: Steed, rx: number, rz: number, r: number): boolean {
    if (!this.place) return false;
    const eye = this.eye?.();
    const back = eye && Math.hypot(eye.x - rx, eye.z - rz) > 0.5 ? Math.atan2(eye.x - rx, eye.z - rz) : steed.yaw + Math.PI;
    // (a place with a straight way in first; failing that, open ground a few metres off him, behind the camera)
    for (const strict of [true, false]) for (const turn of TURNS) {
      for (const k of [1, 0.7, 0.45, 0.25]) {
        const a = back + turn;
        const rr = strict ? r * k : Math.min(r, MIND_SIDE + 2) * k;
        const at = this.place(rx + Math.sin(a) * rr, rz + Math.cos(a) * rr);
        if (!at || (strict && !this.straight(at.x, at.z, rx, rz))) continue;
        steed.x = at.x;
        steed.y = at.y;
        steed.z = at.z;
        steed.yaw = Math.atan2(rx - at.x, rz - at.z);
        steed.speed = 0;
        this.putAt = this.clock;
        return true;
      }
    }
    return false;
  }

  /**
   * Before the rider moves: his mind for this frame, from what was gathered into `things` (the game clears and
   * fills it). Loose, he walks where it says; ridden, a shy swings him and checks him.
   */
  update(dt: number, steed: Steed, mounted: boolean, rx: number, rz: number): void {
    const m = this.mind;
    for (const s of this.sounds) this.things.push(s);
    this.sounds.length = 0;
    m.update({ dt, x: steed.x, z: steed.z, yaw: steed.yaw, speed: steed.speed, mounted, rx, rz, things: this.things });
    this.clock += dt;
    // called and no way found to the rider (arcade, V2-FINISH 6): he is put down near him and comes from there; a
    // second time running, at his side
    if (m.lost) {
      m.lost = false;
      if (!mounted && this.putNear(steed, rx, rz, this.clock - this.putAt < 8 ? MIND_SIDE : FETCH.at)) {
        m.call({ dt: 0, x: steed.x, z: steed.z, yaw: steed.yaw, speed: 0, mounted: false, rx, rz, things: this.things });
      }
    }
    if (mounted) {
      if (m.kick !== 0) steed.yaw += m.kick * dt;
      if (Math.abs(steed.speed) > m.check) steed.speed = Math.sign(steed.speed) * Math.max(m.check, Math.abs(steed.speed) - 12 * dt);
    } else if (dt > 0) steed.roam(dt, m.tx, m.tz, m.pace, m.arrive);
    // his carriage is his own in the saddle unless he heeds something or is startled
    steed.headWant = mounted && !m.attend && m.act !== 'shy' ? null : m.head;
    steed.idle = m.idle;
    steed.body.attend = m.attend ? { x: m.attend.x, y: m.attend.y + steed.y, z: m.attend.z } : null;
  }
}
