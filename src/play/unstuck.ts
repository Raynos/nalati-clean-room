// The unstuck facility (docs/SAVES.md): a watch on the rider's body that frees him from every
// stuck state the controller can fall into, the last safe spot it remembers, and the Unstuck button.
// "We should never be stuck in the terrain." Pure TypeScript over the physics wrapper, so the tests
// drive it with the real controller in the real world under plain node.

import { type Ground, MAX_SLOPE, type Spot, WADE_MAX, BODY, nearestOpen, openAt } from './safe-ground.ts';
import { CHASM } from './dungeon-plan.ts';
import { GROUP } from '../core/physics.ts';
import { HALF, getPoi } from '../world/layout.ts';

export type StuckKind = 'nan' | 'bounds' | 'fell' | 'buried' | 'wedged' | 'crease' | 'water';
export type RescueKind = StuckKind | 'button' | 'home';

/** One frame of the rider's body, after it moved. */
export interface BodyState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  grounded: boolean;
  /** y of the ground normal under the feet (1 when flat or unknown). */
  normalY: number;
  /** How hard the stick pushes, 0..1. */
  push: number;
  /** Barrow room, '' on the surface. */
  room: string;
  /** The groups the body collides with right now (a threading horse leaves trunks out). */
  collides: number;
}

export interface UnstuckHost {
  /** The ground probe for a room ('' = the surface). */
  ground(room: string): Ground;
  /** Surface terrain height (the heightfield): the rider below it has fallen through. */
  terrain(x: number, z: number): number;
  /** The designed respawn: the camp fire (or the road in, before the first quest is done); outside the barrow below. */
  home(): Spot & { room: string };
}

export interface Rescue extends Spot {
  room: string;
  kind: RescueKind;
}

export interface SafeSpot extends Spot {
  room: string;
}

/** Seconds a state must last before the rider is moved. */
export const HOLD = { buried: 0.5, wedged: 0.5, crease: 0.75, water: 3 } as const;
/** How often the last safe spot is refreshed, seconds. */
const SAFE_EVERY = 1;
/** A second press of the button within this many seconds goes home. */
export const BUTTON_AGAIN = 5;
/** Below this the rider has left the world, wherever he is. */
const KILL_Y = -80;
/** On the surface, this far under the heightfield is a fall through it. */
const UNDER = 1.5;
/** The edge walls' inner faces are at HALF + 1.5: past this he is outside them. */
const OUT = HALF + 2;

export class Unstuck {
  /** The last spot the rider stood on open ground (never buried, on a rock, in a crease or in deep water). */
  lastSafe: SafeSpot | null = null;
  /** Seconds since the watch began (drives the button's double press). */
  clock = 0;
  private readonly host: UnstuckHost;
  private buriedT = 0;
  private wedgedT = 0;
  private creaseT = 0;
  private waterT = 0;
  private safeT = 0;
  private lastButton = -Infinity;
  private px = Number.NaN;
  private py = Number.NaN;
  private pz = Number.NaN;

  constructor(host: UnstuckHost) {
    this.host = host;
  }

  /** Forget the timers and the previous frame (after a teleport, a travel, a revive). */
  reset(): void {
    this.buriedT = this.wedgedT = this.creaseT = this.waterT = 0;
    this.px = this.py = this.pz = Number.NaN;
  }

  /**
   * Watch one live frame (the rider alive, not frozen in a talk, a menu or a fade). Returns where to
   * put him when he is stuck, else null. The caller moves him and calls reset().
   */
  update(dt: number, s: BodyState): Rescue | null {
    this.clock += dt;
    if (!(dt > 0)) return null;
    if (![s.x, s.y, s.z, s.vx, s.vy, s.vz].every(Number.isFinite)) return this.toHome('nan');
    const g = this.host.ground(s.room);
    const moved = Number.isFinite(this.px) ? Math.hypot(s.x - this.px, s.z - this.pz) : 0;
    const moved3 = Number.isFinite(this.px) ? Math.hypot(s.x - this.px, s.y - this.py, s.z - this.pz) : 1;
    this.px = s.x;
    this.py = s.y;
    this.pz = s.z;

    // out of the world: past the edge walls, or under it
    if (s.room === '' && (Math.abs(s.x) > OUT || Math.abs(s.z) > OUT || s.y > 650)) return this.toSafe('bounds');
    if (s.y < KILL_Y || (s.room === '' && s.y < this.host.terrain(s.x, s.z) - UNDER) || (s.room !== '' && s.y < CHASM.abyssY - 6)) return this.toSafe('fell');

    // buried: the body inside a solid it collides with (not the edge walls: the controller leans a few cm into
    // those, and past them is the bounds check's)
    const solids = g.solids & s.collides & ~GROUP.EDGE;
    const inside = g.physics.overlapsCapsule(s.x, s.y + 0.05, s.z, BODY.r - 0.05, BODY.h - 0.1, solids);
    this.buriedT = inside ? this.buriedT + dt : 0;
    if (this.buriedT >= HOLD.buried) return this.near('buried', s, g);

    // wedged: pushing the stick, going nowhere, with no ground to stand on (or only ground too steep to)
    const footless = !s.grounded || s.normalY < Math.cos(MAX_SLOPE);
    this.wedgedT = s.push > 0.3 && footless && moved < dt * 0.3 ? this.wedgedT + dt : 0;
    if (this.wedgedT >= HOLD.wedged) return this.near('wedged', s, g);

    // a crease or a V-notch: not standing, and not falling either, stick or no stick
    this.creaseT = !s.grounded && moved3 < dt * 0.2 ? this.creaseT + dt : 0;
    if (this.creaseT >= HOLD.crease) return this.near('crease', s, g);

    // held under water: in over the head and making no headway
    const depth = g.water(s.x, s.z);
    this.waterT = depth > BODY.h - 0.2 && moved < dt * 0.5 ? this.waterT + dt : 0;
    if (this.waterT >= HOLD.water) return this.near('water', s, g);

    // the last safe spot: open ground, the feet on it (not on a boulder or a cart), dry enough
    if ((this.safeT += dt) >= SAFE_EVERY) {
      this.safeT = 0;
      if (s.grounded && s.normalY >= Math.cos(MAX_SLOPE) && depth <= WADE_MAX && !inside) {
        const o = openAt(g, s.x, s.z);
        if (o.why === 'open' && Math.abs(s.y - o.y) < 0.3) this.lastSafe = { x: s.x, y: o.y, z: s.z, room: s.room };
      }
    }
    return null;
  }

  /**
   * The Unstuck button: the nearest open ground (at least 2 m off if he already stands on some, so the
   * press always moves him); pressed again within BUTTON_AGAIN seconds, or with nothing open near, home.
   */
  button(s: Pick<BodyState, 'x' | 'z' | 'room'>): Rescue {
    const again = this.clock - this.lastButton < BUTTON_AGAIN;
    this.lastButton = this.clock;
    if (again || !Number.isFinite(s.x) || !Number.isFinite(s.z)) return this.toHome(again ? 'home' : 'nan');
    const g = this.host.ground(s.room);
    const here = openAt(g, s.x, s.z).why === 'open';
    const to = nearestOpen(g, s.x, s.z, 12, here ? 2 : 0);
    return to ? { ...to, room: s.room, kind: 'button' } : this.toHome('home');
  }

  /** The nearest open ground around a stuck rider; else the last safe spot; else home. */
  private near(kind: StuckKind, s: BodyState, g: Ground): Rescue {
    const to = nearestOpen(g, s.x, s.z, 10);
    return to ? { ...to, room: s.room, kind } : this.toSafe(kind);
  }

  private toSafe(kind: StuckKind): Rescue {
    const l = this.lastSafe;
    if (l && openAt(this.host.ground(l.room), l.x, l.z).why === 'open') return { ...l, kind };
    return this.toHome(kind);
  }

  /** The designed respawn, itself checked (and nudged to the nearest open ground should a remaster crowd it). */
  private toHome(kind: RescueKind): Rescue {
    const h = this.host.home();
    const g = this.host.ground(h.room);
    const to = nearestOpen(g, h.x, h.z, 10) ?? { x: h.x, y: h.y, z: h.z };
    return { ...to, room: h.room, kind };
  }
}

/** Where a rider wakes by the camp fire (beside it, not in it): the death respawn and the designed home. */
export function campWake(): { x: number; z: number } {
  const camp = getPoi('camp');
  return { x: camp.x - 4, z: camp.z + 5 };
}
