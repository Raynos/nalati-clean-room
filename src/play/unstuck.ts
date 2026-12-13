// The unstuck facility (docs/SAVES.md): a watch on the rider's body that frees him from every
// stuck state the controller can fall into, the last safe spot it remembers, and the Unstuck button.
// "We should never be stuck in the terrain." Pure TypeScript over the physics wrapper, so the tests
// drive it with the real controller in the real world under plain node.

import { type Ground, MAX_SLOPE, type Spot, WADE_MAX, buriedAt, embedding, nearestOpen, openAt, reachable } from './safe-ground.ts';
import { CHASM } from './dungeon-plan.ts';
import { GROUP } from '../core/physics.ts';
import { NoProgressWatch } from '../core/unstuck.ts';
import { HALF, getPoi } from '../world/layout.ts';
import { type SiteId, onSite } from '../game/site.ts';

// (V1's rescue from deep water is gone: deeper than the chest, rider and horse swim, V2-BUILD 7.17)
export type StuckKind = 'nan' | 'bounds' | 'fell' | 'buried' | 'wedged' | 'crease' | 'trapped';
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
  /** The stick in world space (x, z), for the no-progress watch. Without it only a fall is watched. */
  pushX?: number;
  pushZ?: number;
  /** A jump that really started this frame (never a press the player refused). */
  jump?: boolean;
  /** On horseback: the horse moves the body, so the no-progress watch rests. */
  mounted?: boolean;
  /**
   * Swimming (V2-BUILD 7.17): the body floats, with no ground under its feet and no fall to make. Afloat and still is
   * neither a crease nor a wedge, and never a fall the no-progress watch counts.
   */
  swimming?: boolean;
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
export const HOLD = { buried: 0.5, wedged: 0.5, crease: 0.75 } as const;
/** How often the last safe spot is refreshed, seconds. */
const SAFE_EVERY = 0.25;
/** A spot becomes the last safe one only once the rider has walked this far off it (a trap is never left, so never kept). */
const SAFE_LEFT = 0.5;
/** A trap the no-progress watch found reads as open ground: its rescue looks at least this far out (m). */
const TRAP_OUT = 1.2;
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
  /** The open spot the rider stands on now: it becomes lastSafe once he walks SAFE_LEFT off it. */
  pending: SafeSpot | null = null;
  /** The no-progress watch (core/unstuck.ts): sees a rider going nowhere whatever holds him. */
  readonly watch = new NoProgressWatch();
  /** Seconds since the watch began (drives the button's double press). */
  clock = 0;
  private readonly host: UnstuckHost;
  private buriedT = 0;
  private wedgedT = 0;
  private creaseT = 0;
  private safeT = 0;
  private lastButton = -Infinity;
  private px = Number.NaN;
  private py = Number.NaN;
  private pz = Number.NaN;

  constructor(host: UnstuckHost) {
    this.host = host;
  }

  /**
   * Forget the timers, the previous frame and the safe spots (after a teleport, a travel, a revive, a
   * rescue): a spot from before a teleport is no way back from after it.
   */
  reset(): void {
    this.buriedT = this.wedgedT = this.creaseT = 0;
    this.px = this.py = this.pz = Number.NaN;
    this.lastSafe = this.pending = null;
    this.watch.reset({ x: Number.NaN, y: Number.NaN, z: Number.NaN });
  }

  /** Pushed and going nowhere just now: this spot is neither kept as safe nor saved. */
  get suspect(): boolean {
    return this.watch.suspect;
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
    const inside = buriedAt(g, s.x, s.y + 0.05, s.z, solids);
    this.buriedT = inside ? this.buriedT + dt : 0;
    if (this.buriedT >= HOLD.buried) return this.near('buried', s, g);

    // going nowhere whatever holds him: pushed one way and back and never 5 cm on; a wall
    // lets him go some other way, so a rider leaning on a wall, a fence or a corner is never moved
    const swim = !!s.swimming;
    this.watch.step(dt, s, !s.mounted, s.pushX ?? 0, s.pushZ ?? 0, !!s.jump, !s.grounded && !swim && s.vy < 0);
    if (!s.mounted && this.watch.trapped(inside)) return this.near('trapped', s, g);

    // wedged: pushing the stick, going nowhere (not even up or down: a jump at a wall is no wedge), with no
    // ground to stand on (or only ground too steep to)
    const footless = !swim && (!s.grounded || s.normalY < Math.cos(MAX_SLOPE));
    this.wedgedT = s.push > 0.3 && footless && moved3 < dt * 0.3 ? this.wedgedT + dt : 0;
    if (this.wedgedT >= HOLD.wedged) return this.near('wedged', s, g);

    // a crease or a V-notch: not standing, and not falling either, stick or no stick
    this.creaseT = !s.grounded && !swim && moved3 < dt * 0.2 ? this.creaseT + dt : 0;
    if (this.creaseT >= HOLD.crease) return this.near('crease', s, g);

    // deep water is no trap: he swims in it (V2-BUILD 7.17), so no rescue comes for standing in it
    const depth = g.water(s.x, s.z);

    // the last safe spot: open ground, the feet on it (not on a boulder or a cart), dry enough, not going
    // nowhere; kept only once he has walked off it, so the spot of a trap no test sees is never kept
    if ((this.safeT += dt) >= SAFE_EVERY) {
      this.safeT = 0;
      if (s.grounded && s.normalY >= Math.cos(MAX_SLOPE) && depth <= WADE_MAX && !inside && !this.watch.suspect) {
        const o = openAt(g, s.x, s.z);
        if (o.why === 'open' && Math.abs(s.y - o.y) < 0.3) {
          const p = this.pending;
          if (!p || p.room !== s.room) this.pending = { x: s.x, y: o.y, z: s.z, room: s.room };
          else if (Math.hypot(s.x - p.x, s.z - p.z) >= SAFE_LEFT) {
            this.lastSafe = p;
            this.pending = { x: s.x, y: o.y, z: s.z, room: s.room };
          }
        }
      }
    }
    return null;
  }

  /**
   * The Unstuck button: the nearest open ground (at least 2 m off if he already stands on some, so the
   * press always moves him); pressed again within BUTTON_AGAIN seconds, or with nothing open near, home.
   */
  button(s: Pick<BodyState, 'x' | 'z' | 'room'> & { y?: number }): Rescue {
    const again = this.clock - this.lastButton < BUTTON_AGAIN;
    this.lastButton = this.clock;
    if (again || !Number.isFinite(s.x) || !Number.isFinite(s.z)) return this.toHome(again ? 'home' : 'nan');
    const g = this.host.ground(s.room);
    const here = openAt(g, s.x, s.z).why === 'open';
    const to = nearestOpen(g, s.x, s.z, 12, here ? 2 : 0, this.reach(g, s));
    return to ? { ...to, room: s.room, kind: 'button' } : this.toHome('home');
  }

  /**
   * Only spots the rider could get to from where he is: lines at the knees and chest clear of every solid
   * but those he is in, so a rescue never crosses a wall, a gate or a door, nor lands in a closed shell.
   */
  private reach(g: Ground, s: Pick<BodyState, 'x' | 'z'> & { y?: number }): ((t: Spot) => boolean) | undefined {
    const y = Number.isFinite(s.y) ? (s.y as number) : g.floor(s.x, s.z);
    if (!Number.isFinite(y)) return undefined;
    const from = { x: s.x, y, z: s.z };
    const skip = embedding(g, s.x, y, s.z);
    return (t) => reachable(g, from, t, skip);
  }

  /** The nearest reachable open ground around a stuck rider; (wedged: the spot he last stood on); else the last safe spot; else home. */
  private near(kind: StuckKind, s: BodyState, g: Ground): Rescue {
    // a trap no test sees reads as open ground where he stands: look a stride out
    const to = nearestOpen(g, s.x, s.z, 10, kind === 'trapped' ? TRAP_OUT : 0, this.reach(g, s));
    if (to) return { ...to, room: s.room, kind };
    const p = this.pending;
    if (kind === 'wedged' && p && p.room === s.room && openAt(g, p.x, p.z).why === 'open') return { ...p, kind };
    return this.toSafe(kind);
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

/**
 * Where a rider wakes by the camp fire (beside it, not in it): the death respawn and the designed home. At the camp's
 * current site (order 6.4); the river camp when none is given.
 */
export function campWake(site: SiteId = 'river'): { x: number; z: number } {
  const camp = getPoi('camp');
  return onSite(site, camp.x - 4, camp.z + 5, 'campfire');
}

/**
 * Take the rider off a bronc ride he is being moved out of (a rescue, the Unstuck button, a travel): the
 * ride ends with no throw and no hurt, and `bronc` is cleared, so the stuck watch (off while the stallion
 * carries him) is on again. Without this the watch stayed off for good after an Unstuck press mid-ride.
 */
export function leaveRide(player: { bronc: boolean }, riding: { releaseBronc(): boolean }): void {
  if (!player.bronc) return;
  riding.releaseBronc();
  player.bronc = false;
}
