// The bow's shot (order 4.5; V2-PLAN 4, "The pass": the bow wants any gait, any direction, best on the still
// moment). A galloping horse has a moment in every stride when no hoof is down (gait.ts SUSPENSION, 0.66 to
// the stride's end). Loosed then, the shot is at its best: harder, flatter and farther. Off the beat it is still
// a fair shot that goes where it was aimed, and a slower gait is steady all the time, so nobody misses for want
// of rhythm. The still moment is a bonus, never a penalty (V2-PLAN 14).
//
// Pure: no three.js. Combat hands in where the shot leaves, the point it is aimed at (and how that point is
// moving), the draw, and whether the horse is aloft; it gets back the shot to fire. The aim takes the shot's
// own speed, so a shot on the beat and one off it both come down on the point aimed at.

/** The bonus on the still moment: the arrow's power, its speed (flatter and farther) and its knock. */
export const STILL = { power: 1.3, speed: 1.2, force: 1.4 };
/**
 * Where the still moment is in the gait model's terms: at the gallop (gait number 3.5 and over), with no foot
 * down. `late` s after the last foot leaves, a shot still counts: if thumbs cannot find it, the window widens
 * (V2-PLAN 16); the gallop's window is about 0.15 s.
 */
export const WINDOW = { gait: 3.5, late: 0.06 };

/** The beat a shot is loosed on: at a gallop, aloft, or within WINDOW.late s of the last foot coming down. */
export function onStill(gait: number, aloft: boolean, sinceAloft: number): boolean {
  return gait >= WINDOW.gait && (aloft || sinceAloft <= WINDOW.late);
}

export interface Loose {
  cls: 'bow' | 'javelin';
  /** the draw, 0..1 (a javelin: 1) */
  draw: number;
  /** on the still moment */
  still: boolean;
  /** where the shot leaves */
  ox: number;
  oy: number;
  oz: number;
  /** the point aimed at, and how it moves (m/s; 0 for a point on the ground) */
  ax: number;
  ay: number;
  az: number;
  avx?: number;
  avz?: number;
  /** the skill's own speed, where a skill looses it */
  speed?: number;
}

export interface Shot {
  dx: number;
  dy: number;
  dz: number;
  speed: number;
  gravity: number;
  /** the hit's power multiplier, and the knock */
  power: number;
  force: number;
}

/** The arrow's speed at a draw (m/s), as V1 had it: 42 at the least draw to 80 full. */
export function arrowSpeed(draw: number): number {
  return 42 + (80 - 42) * Math.max(0, Math.min(1, draw));
}

/** The power of a draw, as V1 had it: 0.45 to 1.25, and a full draw a little more. */
export function arrowPower(draw: number): number {
  return (0.45 + (1.25 - 0.45) * Math.max(0, Math.min(1, draw))) * (draw > 0.97 ? 1.12 : 1);
}

/**
 * The shot for a loose: its way, speed and fall, aimed so that it comes down on the point aimed at (led by
 * the point's own motion, and lifted for the fall over the time it takes at its own speed), and its power and
 * knock, with the still moment's bonus when it was on the beat.
 */
export function looseShot(L: Loose, out: Shot): Shot {
  const bow = L.cls === 'bow';
  const k = L.still ? STILL : null;
  const speed = (L.speed ?? (bow ? arrowSpeed(L.draw) : 36)) * (k ? k.speed : 1);
  const gravity = bow ? 7 : 11;
  // the time to the mark at this speed, twice over (the lead moves the mark, the first guess moves the time)
  let tx = L.ax;
  let tz = L.az;
  let t = Math.hypot(tx - L.ox, L.ay - L.oy, tz - L.oz) / speed;
  for (let i = 0; i < 2; i++) {
    tx = L.ax + (L.avx ?? 0) * t * 0.85;
    tz = L.az + (L.avz ?? 0) * t * 0.85;
    t = Math.hypot(tx - L.ox, L.ay - L.oy, tz - L.oz) / speed;
  }
  // a straight line to the mark, lifted by the fall over the flight, and the flight's own sag re-measured once
  let ty = L.ay + 0.5 * gravity * t * t;
  const dx = tx - L.ox;
  const dz = tz - L.oz;
  const flat = Math.hypot(dx, dz) || 1e-6;
  for (let i = 0; i < 3; i++) {
    const l = Math.hypot(dx, ty - L.oy, dz) || 1;
    const vh = (speed * flat) / l;
    const tt = flat / vh;
    const yAt = L.oy + ((ty - L.oy) / l) * speed * tt - 0.5 * gravity * tt * tt;
    ty += L.ay - yAt;
  }
  const l = Math.hypot(dx, ty - L.oy, dz) || 1;
  out.dx = dx / l;
  out.dy = (ty - L.oy) / l;
  out.dz = dz / l;
  out.speed = speed;
  out.gravity = gravity;
  out.power = (bow ? arrowPower(L.draw) : 1.7) * (k ? k.power : 1);
  out.force = (bow ? 0.25 + L.draw * 0.4 : 0.8) * (k ? k.force : 1);
  return out;
}

/**
 * The reins dropped (order 4.5; V2-PLAN 4): with the bow up the rider's hands are off the reins, and a horse
 * asked for the gallop holds his gait and his line by himself. Erbol's first lesson in the saddle is to let him:
 * `secs` s at a canter or more with the bow in hand and the stick let go, his heading wandering no more than `drift`.
 */
export const REINS = { secs: 4, drift: 0.2, speed: 7 };

/** Counts the time he has held his line with the reins dropped; true on the frame the lesson is done. */
export class Reins {
  private t = 0;
  private yaw0 = 0;
  /** free: in the saddle, bow in hand, at REINS.speed or more, the stick let go. */
  update(dt: number, free: boolean, yaw: number): boolean {
    if (!free) {
      this.t = 0;
      return false;
    }
    if (this.t === 0) this.yaw0 = yaw;
    const off = Math.abs(Math.atan2(Math.sin(yaw - this.yaw0), Math.cos(yaw - this.yaw0)));
    if (off > REINS.drift) {
      this.t = 0;
      return false;
    }
    this.t += dt;
    if (this.t < REINS.secs) return false;
    this.t = 0;
    return true;
  }
}

/**
 * An aim a thumb can hold (order 4.5): on a phone, with a bow or javelin raised, the look thumb is slowed as the
 * crosshair comes onto a beast (to `slow` of its speed dead on, none at the cone's edge, rad), and while the thumb
 * rests the lens follows `follow` of a running beast's bearing, so the mark stays under the crosshair. It never
 * moves the aim onto a beast by itself.
 */
export const AIM_HOLD = { cone: 0.14, slow: 0.4, follow: 0.7 };

/** The share of the look thumb's speed with the crosshair `off` rad from a beast. */
export function aimSlow(off: number): number {
  const u = Math.min(1, Math.max(0, off / AIM_HOLD.cone));
  return AIM_HOLD.slow + (1 - AIM_HOLD.slow) * u * u;
}
