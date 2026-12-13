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

  /** The whistle: loose, he comes. */
  call(steed: Steed, rx: number, rz: number): void {
    this.mind.call({ dt: 0, x: steed.x, z: steed.z, yaw: steed.yaw, speed: steed.speed, mounted: false, rx, rz, things: this.things });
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
