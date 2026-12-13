// The wild herd of the Running Ground: a few hundred horses as plain typed
// arrays. Bands graze and drift round a home range (stallions on the edge,
// foals at their mares); a threat spooks them and the alarm runs through the
// herd until it stampedes as one mass, streams round rough ground, then settles
// and regroups where it stopped. Pure logic: no three.js, no DOM, no per-step
// allocation. The herd owns its positions (the presentation only draws them).
//
// Axes as everywhere: x east, z south, yaw 0 faces +z, yaw = atan2(dx, dz).

import { TAU, angleDelta, clamp, makeRng, wrapAngle } from '../../core/math.ts';
import { HALF, getPoi } from '../../world/layout.ts';
import { HORSE_BODY, capsuleGap, closestSegs } from '../bodies.ts';

// ------------------------------------------------------------ World seam

/** The bits of the player animals care about. An AiPlayer satisfies this. */
export interface AnimalPlayer {
  x: number;
  z: number;
  /** Horizontal speed, m/s. */
  speed: number;
  mounted: boolean;
  /** Crouched or still in tall grass. */
  concealed: boolean;
  /** Heading, radians (his horse's length lies along it when he is mounted; the herd parts round it). */
  yaw?: number;
}

/** What the herd and the critters read from the world each step. */
export interface AnimalWorld {
  /** Seconds since the session started. */
  time: number;
  heightAt(x: number, z: number): number;
  /** Deep water, cliffs, the zone edge, solid props. */
  blocked(x: number, z: number): boolean;
  player: AnimalPlayer;
  /** Wolf positions as x0, z0, x1, z1, ... (reuse one buffer). */
  wolves: ArrayLike<number>;
  /** Number of wolves in `wolves` (pairs). */
  wolfCount: number;
  /** The fight's mounted men as x0, z0, yaw0, x1, ... : the herd makes way for their horses as for the rider's. */
  riders?: ArrayLike<number>;
  /** Number of riders in `riders` (triples). */
  riderCount?: number;
  /** Optional sound / VFX hook. `i` is the animal index, x/z where it happens. */
  cue?(name: string, i: number, x: number, z: number): void;
}
export type HerdWorld = AnimalWorld;

export const HERD_STATE = { graze: 0, walk: 1, alert: 2, run: 3 } as const;
/** wild = the lone stallion the player tames (always index 0). */
export const HORSE_ROLE = { mare: 0, stallion: 1, foal: 2, wild: 3 } as const;
/** Ground speed of each gait: stand, walk, trot, canter, gallop (m/s). */
export const GAIT_SPEED: readonly number[] = [0, 1.6, 3.8, 7.5, 13];

/** Continuous gait 0..4 for a ground speed (scale stretches the table, e.g. 0.6 for a foal-sized animal). */
export function gaitFor(speed: number, scale = 1): number {
  const s = speed / scale;
  if (!(s > 0)) return 0;
  for (let g = 1; g < 5; g++) {
    if (s < GAIT_SPEED[g]) return g - 1 + (s - GAIT_SPEED[g - 1]) / (GAIT_SPEED[g] - GAIT_SPEED[g - 1]);
  }
  return 4;
}

// ------------------------------------------------------------ Spatial grid

/** Uniform bucket grid (linked lists in Int32Arrays). Rebuilt each step, never allocates. */
export class SpatialGrid {
  readonly cell: number;
  readonly min: number;
  readonly dim: number;
  readonly head: Int32Array;
  readonly next: Int32Array;
  constructor(cap: number, cell = 6, min = -(HALF + 30), size = (HALF + 30) * 2) {
    this.cell = cell;
    this.min = min;
    this.dim = Math.ceil(size / cell);
    // (empty until built: a query before the first build finds no one; zeros would chain horse 0 to itself and a
    // query would never end, which froze a load beside the herd before its first step)
    this.head = new Int32Array(this.dim * this.dim).fill(-1);
    this.next = new Int32Array(Math.max(1, cap));
  }
  ci(v: number): number {
    const c = Math.floor((v - this.min) / this.cell);
    return c < 0 ? 0 : c >= this.dim ? this.dim - 1 : c;
  }
  build(xs: Float32Array, zs: Float32Array, n: number, active?: Uint8Array): void {
    this.head.fill(-1);
    for (let i = 0; i < n; i++) {
      if (active && active[i] === 0) continue;
      const k = this.ci(zs[i]) * this.dim + this.ci(xs[i]);
      this.next[i] = this.head[k];
      this.head[k] = i;
    }
  }
  /** Indices within r of (x, z) into `out` (up to its length), skipping `skip`. Returns the count. */
  query(x: number, z: number, r: number, xs: Float32Array, zs: Float32Array, out: Int32Array, skip = -1): number {
    const x0 = this.ci(x - r);
    const x1 = this.ci(x + r);
    const z0 = this.ci(z - r);
    const z1 = this.ci(z + r);
    const r2 = r * r;
    const cap = out.length;
    let c = 0;
    for (let cz = z0; cz <= z1; cz++) {
      for (let cx = x0; cx <= x1; cx++) {
        let j = this.head[cz * this.dim + cx];
        while (j >= 0) {
          if (j !== skip) {
            const dx = xs[j] - x;
            const dz = zs[j] - z;
            if (dx * dx + dz * dz <= r2) {
              out[c++] = j;
              if (c >= cap) return c;
            }
          }
          j = this.next[j];
        }
      }
    }
    return c;
  }
}

// ------------------------------------------------------------ Tuning

const BAND_SIZE = 14;
const BAND_R = 9; // grazing radius of a band
const SEP_R = 2.4; // personal space
const FOAL_BODY = 0.65; // a foal's body against a grown horse's (keepApart)
// keepApart: at most this many passes, each pushing a touching pair a little past touching (a press settles in
// fewer), and done when no two overlap by more than the slack (m)
const APART_PASSES = 6;
const APART_RELAX = 1.25;
const APART_SLACK = 0.02;
/** A horse held off the rider's way (offBody) slips aside: (m along the hold, overlaps straight off) pairs. */
const SLIP = [0, 1, 0.5, 1, -0.5, 1, 1, 1, -1, 1, 1, 0, -1, 0, 2, 0, -2, 0, 3, 0, -3, 0];
const NB_R = 7; // neighbourhood for alignment, cohesion and alarm
const GALLOP = 12.5;
const WALK = 1.4;
const TROT = 3.6;
const FEAR_RISE = 5; // 1/s
const FEAR_DECAY = 0.12; // per second, calm-ish
const FEAR_DECAY_RUN = 0.055; // per second while galloping: a stampede carries
const RUN_ON = 0.5;
const RUN_OFF = 0.3;
const ALERT_ON = 0.22;
const STEEP = 0.62; // rise over run the herd will not take at speed
const CLIFF = 0.7; // the ground's own rise over run (35 degrees) past which no horse stands, grazes or sets a foot
const EDGE = HALF - 4;
/** Probe rotations tried when the way ahead is bad (sign flipped per horse so the mass parts both ways). */
const AVOID = new Float32Array([0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2.0, -2.0, 2.7, -2.7]);
const FLEE_TRY = new Float32Array([0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6, 2.1, -2.1]);

export interface HerdOptions {
  /** Centre and radius of the home range (default: the 'herd_range' POI). */
  x?: number;
  z?: number;
  r?: number;
  seed?: number;
}

export class Herd {
  readonly n: number;
  readonly x: Float32Array;
  readonly z: Float32Array;
  /** Facing, radians. */
  readonly yaw: Float32Array;
  /** Ground speed, m/s (along yaw). */
  readonly speed: Float32Array;
  /** HERD_STATE: 0 graze, 1 walk, 2 alert, 3 run. */
  readonly state: Uint8Array;
  /** 0 stand, 1 walk, 2 trot, 3 canter, 4 gallop (blend between). */
  readonly gait: Float32Array;
  /** HORSE_ROLE: 0 mare, 1 stallion, 2 foal, 3 the wild stallion (index 0). */
  readonly role: Uint8Array;
  /** Band index (255 for the wild stallion). */
  readonly band: Uint8Array;
  /** Foal's mother index, -1 otherwise. */
  readonly mother: Int16Array;
  /** 0..1 alarm per horse. */
  readonly fear: Float32Array;
  /** 0 = removed from the simulation (e.g. the tamed stallion). */
  readonly active: Uint8Array;

  homeX: number;
  homeZ: number;
  homeR: number;
  /** Current centre of the grazing range: follows the herd after a stampede, then drifts home. */
  rangeX: number;
  rangeZ: number;

  /** 0..1, the herd's alarm (max fear). Drive the thunder of hooves from this. */
  panic = 0;
  stampeding = false;
  /** Horses in the run state this step. */
  runners = 0;
  /** Centroid and mean distance from it (wild stallion excluded). */
  cx = 0;
  cz = 0;
  spread = 0;
  /** Direction the stampede is heading (unit). */
  fleeX = 0;
  fleeZ = 1;

  driving = false;
  driveX = 0;
  driveZ = 0;
  /** Arrival radius for driveTo. */
  driveR = 18;

  /** The wild stallion's rise (where he stands apart). */
  riseX = 0;
  riseZ = 0;
  /** 0..1: 1 calm, 0 about to bolt. */
  stallionCalm = 1;
  /** Raw wariness, >= 1 means he bolts. */
  stallionWary = 0;
  stallionFleeing = false;
  /** The player is close enough (and he is calm enough) to start the taming. */
  stallionReachable = false;

  private readonly vx: Float32Array;
  private readonly vz: Float32Array;
  private readonly tx: Float32Array;
  private readonly tz: Float32Array;
  private readonly timer: Float32Array;
  private readonly mult: Float32Array;
  private readonly jit: Float32Array;
  private readonly avd: Float32Array;
  private readonly bands: number;
  private readonly bandAng: Float32Array;
  private readonly bandRad: Float32Array;
  private readonly bandX: Float32Array;
  private readonly bandZ: Float32Array;
  private readonly grid: SpatialGrid;
  private readonly nb = new Int32Array(40);
  private readonly rng: () => number;
  private frame = 0;
  private placed = false;
  private readonly spX = new Float32Array(8);
  private readonly spZ = new Float32Array(8);
  private readonly spS = new Float32Array(8);
  private spN = 0;
  private threatX = 0;
  private threatZ = 0;
  private threatT = -99;
  private fleeBias = 0;
  private lastSnort = -99;

  constructor(n = 300, o: HerdOptions = {}) {
    this.n = Math.max(1, n | 0);
    const N = this.n;
    let hx = o.x;
    let hz = o.z;
    let hr = o.r;
    if (hx === undefined || hz === undefined) {
      const p = getPoi('herd_range');
      hx = p.x;
      hz = p.z;
      hr = hr ?? p.r;
    }
    this.homeX = this.rangeX = hx;
    this.homeZ = this.rangeZ = hz;
    this.homeR = hr ?? 50;
    this.rng = makeRng(o.seed ?? 1234);
    const F = (): Float32Array => new Float32Array(N);
    this.x = F();
    this.z = F();
    this.yaw = F();
    this.speed = F();
    this.gait = F();
    this.fear = F();
    this.vx = F();
    this.vz = F();
    this.tx = F();
    this.tz = F();
    this.timer = F();
    this.mult = F();
    this.jit = F();
    this.avd = F();
    this.state = new Uint8Array(N);
    this.role = new Uint8Array(N);
    this.band = new Uint8Array(N);
    this.mother = new Int16Array(N).fill(-1);
    this.active = new Uint8Array(N).fill(1);
    this.grid = new SpatialGrid(N);

    const bands = Math.max(1, Math.min(250, Math.round((N - 1) / BAND_SIZE)));
    this.bands = bands;
    this.bandAng = new Float32Array(bands);
    this.bandRad = new Float32Array(bands);
    this.bandX = new Float32Array(bands);
    this.bandZ = new Float32Array(bands);
    const rng = this.rng;
    for (let b = 0; b < bands; b++) {
      this.bandAng[b] = (b / bands) * TAU + rng() * 0.6;
      this.bandRad[b] = bands === 1 ? 0 : this.homeR * (0.2 + 0.5 * rng());
    }
    this.updateAnchors(0);

    // roles: per band a stallion first, then mares, every fourth a foal at the mare before it
    this.role[0] = HORSE_ROLE.wild;
    this.band[0] = 255;
    let prevBand = -1;
    let k = 0;
    for (let i = 1; i < N; i++) {
      const b = Math.min(bands - 1, Math.floor(((i - 1) * bands) / Math.max(1, N - 1)));
      if (b !== prevBand) {
        prevBand = b;
        k = 0;
      }
      this.band[i] = b;
      if (k === 0) this.role[i] = HORSE_ROLE.stallion;
      else if (k % 4 === 3) {
        this.role[i] = HORSE_ROLE.foal;
        this.mother[i] = i - 1;
      } else this.role[i] = HORSE_ROLE.mare;
      k++;
    }
    for (let i = 0; i < N; i++) {
      this.jit[i] = rng();
      const r = this.role[i];
      this.mult[i] = r === HORSE_ROLE.foal ? 0.9 : r === HORSE_ROLE.stallion || r === HORSE_ROLE.wild ? 1.06 : 0.95 + rng() * 0.08;
      this.yaw[i] = rng() * TAU - Math.PI;
      this.timer[i] = rng() * 8;
      if (i === 0) {
        this.x[0] = this.riseX = this.homeX;
        this.z[0] = this.riseZ = this.homeZ - this.homeR * 0.9;
      } else {
        const b = this.band[i];
        const a = rng() * TAU;
        const d = Math.sqrt(rng()) * BAND_R;
        this.x[i] = this.bandX[b] + Math.sin(a) * d;
        this.z[i] = this.bandZ[b] + Math.cos(a) * d;
      }
      this.tx[i] = this.x[i];
      this.tz[i] = this.z[i];
    }
  }

  // ---------------------------------------------------------------- hooks

  /** A sudden fright at a point: thunder, a gunshot of a whip, a wolf howl. strength 0..1 (1 reaches ~100 m). */
  spook(x: number, z: number, strength = 1): void {
    if (this.spN >= this.spX.length) return;
    this.spX[this.spN] = x;
    this.spZ[this.spN] = z;
    this.spS[this.spN] = clamp(strength, 0, 1);
    this.spN++;
  }

  /** Run the whole herd at a gallop to (x, z) (a quest drive or a scripted stampede line). Chain calls for a route. */
  driveTo(x: number, z: number, arriveR = 18): void {
    this.driving = true;
    this.driveX = x;
    this.driveZ = z;
    this.driveR = arriveR;
  }

  clearDrive(): void {
    this.driving = false;
  }

  /** Take a horse out of the simulation (the tamed stallion leaves with the player). */
  remove(i: number): void {
    if (i >= 0 && i < this.n) {
      this.active[i] = 0;
      this.speed[i] = 0;
      this.state[i] = HERD_STATE.graze;
      this.gait[i] = 0;
    }
  }

  /** Put a horse back at a point. */
  restore(i: number, x: number, z: number): void {
    if (i < 0 || i >= this.n) return;
    this.active[i] = 1;
    this.x[i] = this.tx[i] = x;
    this.z[i] = this.tz[i] = z;
    this.fear[i] = 0;
  }

  // ---------------------------------------------------------------- step

  update(dt: number, w: HerdWorld): void {
    if (!(dt > 0)) return;
    if (dt > 0.1) dt = 0.1;
    this.frame++;
    if (!this.placed) this.place(w);
    const N = this.n;
    const X = this.x;
    const Z = this.z;
    const p = w.player;
    const time = w.time;

    this.updateAnchors(dt);
    this.grid.build(X, Z, N, this.active);

    // ---- herd stats (previous positions)
    let sx = 0;
    let sz = 0;
    let cnt = 0;
    let maxFear = 0;
    for (let i = 1; i < N; i++) {
      if (this.active[i] === 0) continue;
      sx += X[i];
      sz += Z[i];
      cnt++;
      if (this.fear[i] > maxFear) maxFear = this.fear[i];
    }
    if (cnt > 0) {
      this.cx = sx / cnt;
      this.cz = sz / cnt;
    }
    let sp = 0;
    for (let i = 1; i < N; i++) if (this.active[i] !== 0) sp += Math.hypot(X[i] - this.cx, Z[i] - this.cz);
    this.spread = cnt > 0 ? sp / cnt : 0;
    this.panic = maxFear;

    if (this.driving && Math.hypot(this.driveX - this.cx, this.driveZ - this.cz) < this.driveR) {
      // arrived: ease them down from a gallop rather than overshooting
      this.driving = false;
      for (let i = 1; i < N; i++) if (this.fear[i] > 0.42) this.fear[i] = 0.42;
      maxFear = Math.min(maxFear, 0.42);
      this.panic = maxFear;
    }

    // ---- stampede bookkeeping
    if (!this.stampeding && maxFear > 0.55) {
      this.stampeding = true;
      w.cue?.('stampede', -1, this.cx, this.cz);
    } else if (this.stampeding && maxFear < 0.15 && !this.driving) {
      this.stampeding = false;
      this.rangeX = clamp(this.cx, -EDGE + 30, EDGE - 30);
      this.rangeZ = clamp(this.cz, -EDGE + 30, EDGE - 30);
      w.cue?.('settle', -1, this.cx, this.cz);
    }
    if (!this.stampeding) {
      // the range wanders back toward home at a stroll
      const dx = this.homeX - this.rangeX;
      const dz = this.homeZ - this.rangeZ;
      const d = Math.hypot(dx, dz);
      if (d > 4) {
        this.rangeX += (dx / d) * 0.25 * dt;
        this.rangeZ += (dz / d) * 0.25 * dt;
      }
    }

    // ---- flee heading for the mass
    this.steerFlee(dt, w);

    // ---- player threat parameters
    const ps = p.speed;
    let pR = 0; // radius inside which the player panics the herd
    let pS = 0;
    if (p.mounted ? ps > 4.5 : ps > 4) {
      pR = p.mounted ? 34 : 24;
      pS = clamp((ps - 3) / 6, 0.6, 1);
    }
    const personal = p.concealed ? 3 : p.mounted ? 9 : 7;
    const wolves = w.wolves;
    const wc = w.wolfCount | 0;
    const herdFloor = maxFear > 0.65 ? maxFear * 0.8 : 0;

    let bestS = 0;
    let bestX = 0;
    let bestZ = 0;
    let runners = 0;
    const nb = this.nb;

    for (let i = 1; i < N; i++) {
      if (this.active[i] === 0) continue;
      const xi = X[i];
      const zi = Z[i];

      // -- stimulus (strongest source)
      let s = 0;
      let srcX = 0;
      let srcZ = 0;
      let srcD = 1e9;
      let jolt = 0; // spooks are instantaneous: they set fear, not a target
      {
        const d = Math.hypot(p.x - xi, p.z - zi);
        if (pR > 0 && d < pR) {
          const v = pS * clamp((pR - d) / (pR * 0.45), 0, 1);
          if (v > s) {
            s = v;
            srcX = p.x;
            srcZ = p.z;
            srcD = d;
          }
        } else if (d < personal) {
          const v = 0.26 + 0.08 * (1 - d / personal);
          if (v > s) {
            s = v;
            srcX = p.x;
            srcZ = p.z;
            srcD = d;
          }
        }
      }
      for (let k = 0; k < wc; k++) {
        const wx = wolves[k * 2];
        const wz = wolves[k * 2 + 1];
        const d = Math.hypot(wx - xi, wz - zi);
        if (d < 30) {
          const v = clamp((30 - d) / 12, 0, 1);
          if (v > s) {
            s = v;
            srcX = wx;
            srcZ = wz;
            srcD = d;
          }
        }
      }
      for (let k = 0; k < this.spN; k++) {
        const st = this.spS[k];
        const R = 30 + 70 * st;
        const d = Math.hypot(this.spX[k] - xi, this.spZ[k] - zi);
        if (d < R) {
          const v = st * clamp((R - d) / (R * 0.5), 0, 1);
          if (v > jolt) jolt = v;
          if (v > s) {
            s = v;
            srcX = this.spX[k];
            srcZ = this.spZ[k];
            srcD = d;
          }
        }
      }
      if (s > bestS) {
        bestS = s;
        bestX = srcX;
        bestZ = srcZ;
      }

      // -- neighbours
      const c = this.grid.query(xi, zi, NB_R, X, Z, nb, i);
      let sepX = 0;
      let sepZ = 0;
      let alX = 0;
      let alZ = 0;
      let coX = 0;
      let coZ = 0;
      let nbFear = 0;
      for (let k = 0; k < c; k++) {
        const j = nb[k];
        if (j === 0) continue; // the wild stallion keeps apart
        const dx = xi - X[j];
        const dz = zi - Z[j];
        const d2 = dx * dx + dz * dz;
        if (d2 < SEP_R * SEP_R) {
          const d = Math.sqrt(d2) + 1e-3;
          const f = (SEP_R - d) / (SEP_R * d);
          sepX += dx * f;
          sepZ += dz * f;
        }
        alX += this.vx[j];
        alZ += this.vz[j];
        coX += X[j];
        coZ += Z[j];
        if (this.fear[j] > nbFear) nbFear = this.fear[j];
      }

      // -- fear
      let target = s;
      if (nbFear - 0.1 > target) target = nbFear - 0.1;
      if (herdFloor > target) target = herdFloor;
      if (this.driving && target < 0.85) target = 0.85;
      let f = this.fear[i];
      if (target > f) f += (target - f) * Math.min(1, FEAR_RISE * dt);
      else f = Math.max(target, f - (this.state[i] === HERD_STATE.run ? FEAR_DECAY_RUN : FEAR_DECAY) * dt);
      if (jolt > f) f = jolt;
      this.fear[i] = f;

      // -- state
      let st = this.state[i];
      if (f > RUN_ON || (st === HERD_STATE.run && f > RUN_OFF)) st = HERD_STATE.run;
      else if (f > ALERT_ON) st = HERD_STATE.alert;
      else if (st === HERD_STATE.run || st === HERD_STATE.alert) {
        st = HERD_STATE.walk;
        this.pickTarget(i, w);
      }
      if (st === HERD_STATE.alert && this.state[i] !== HERD_STATE.alert && f > 0.36 && time - this.lastSnort > 1.2) {
        this.lastSnort = time;
        w.cue?.('snort', i, xi, zi);
      }

      // -- desire
      let dvx = 0;
      let dvz = 0;
      let speedT = 0;
      if (st === HERD_STATE.run) {
        runners++;
        dvx = this.fleeX * 1.2 + sepX * 1.6;
        dvz = this.fleeZ * 1.2 + sepZ * 1.6;
        const al = Math.hypot(alX, alZ);
        if (al > 1e-3) {
          dvx += (alX / al) * 0.7;
          dvz += (alZ / al) * 0.7;
        }
        if (c > 0) {
          const ox = coX / c - xi;
          const oz = coZ / c - zi;
          const ol = Math.hypot(ox, oz);
          if (ol > 1.5) {
            dvx += (ox / ol) * 0.3;
            dvz += (oz / ol) * 0.3;
          }
        }
        const gx = this.cx - xi;
        const gz = this.cz - zi;
        const gl = Math.hypot(gx, gz);
        if (gl > 12) {
          dvx += (gx / gl) * 0.25;
          dvz += (gz / gl) * 0.25;
        }
        if (s > 0.2 && srcD < 14) {
          const ax = xi - srcX;
          const az = zi - srcZ;
          const l = Math.hypot(ax, az) + 1e-3;
          const k = 1.6 * (1 - srcD / 14);
          dvx += (ax / l) * k;
          dvz += (az / l) * k;
        }
        const m = this.mother[i];
        if (m >= 0 && this.active[m] !== 0) {
          const mx = X[m] - xi;
          const mz = Z[m] - zi;
          const ml = Math.hypot(mx, mz);
          if (ml > 4) {
            dvx += (mx / ml) * 0.8;
            dvz += (mz / ml) * 0.8;
          }
        }
        // inward from the zone edge
        if (xi > EDGE - 20) dvx -= 1;
        if (xi < -EDGE + 20) dvx += 1;
        if (zi > EDGE - 20) dvz -= 1;
        if (zi < -EDGE + 20) dvz += 1;
        speedT = GALLOP * this.mult[i] * (0.72 + 0.28 * f);
      } else if (st === HERD_STATE.alert) {
        // face the fright; trot clear if it is close
        dvx = srcX - xi;
        dvz = srcZ - zi;
        if (s > 0.15 && srcD < 11) {
          dvx = xi - srcX + sepX;
          dvz = zi - srcZ + sepZ;
          speedT = TROT;
        } else if (s < 0.05) {
          dvx = this.fleeX;
          dvz = this.fleeZ;
        }
      } else {
        st = this.calm(i, st, dt, w);
        const m = this.mother[i];
        if (m >= 0 && this.active[m] !== 0) {
          const a = this.jit[i] * TAU;
          const fx = X[m] + Math.sin(a) * 2.2 - xi;
          const fz = Z[m] + Math.cos(a) * 2.2 - zi;
          const fl = Math.hypot(fx, fz);
          if (fl > 1.2) {
            dvx = fx;
            dvz = fz;
            speedT = fl > 10 ? TROT * 1.2 : fl > 3.5 ? WALK * 1.4 : WALK * 0.7;
            st = HERD_STATE.walk;
          } else st = this.state[m] === HERD_STATE.walk ? HERD_STATE.walk : HERD_STATE.graze;
        } else if (st === HERD_STATE.walk) {
          dvx = this.tx[i] - xi;
          dvz = this.tz[i] - zi;
          const dl = Math.hypot(dvx, dvz);
          speedT = dl > 25 ? TROT : WALK * this.mult[i];
        }
        // personal space while grazing: a step aside
        const sl = Math.hypot(sepX, sepZ);
        if (sl > 0.35 && speedT < 0.5) {
          dvx = sepX;
          dvz = sepZ;
          speedT = 0.6;
        }
      }
      this.state[i] = st;
      this.move(i, dvx, dvz, speedT, sepX, sepZ, dt, w);
    }
    this.runners = runners;
    if (bestS > 0.35) {
      this.threatX = bestX;
      this.threatZ = bestZ;
      this.threatT = time;
    }

    this.updateStallion(dt, w);
    this.keepApart(w);
    this.spN = 0;
  }

  /**
   * Bodies keep apart (clip QA B): personal space (SEP_R) only steers, and in a press or a stampede horses ran
   * through each other and through the rider's horse. Here each horse is his capsule along his heading
   * (HORSE_BODY), and any two that overlap are pushed apart, half each; and a horse that overlaps the rider (his
   * horse's capsule when mounted, his body on foot) is pushed off him, the rider being moved by his own hands.
   * Neighbours come from the grid built at the top of the step (a horse moves under a metre in a step).
   */
  private keepApart(w: HerdWorld): void {
    const N = this.n;
    const X = this.x;
    const Z = this.z;
    const Y = this.yaw;
    // (the grid is the step's start, and the pairs are found where they stand now)
    const reach = HORSE_BODY.r * 2 + HORSE_BODY.half * 2 + 0.2;
    const g = this.gapBuf;
    if (this.gradeHere.length < N) this.gradeHere = new Float32Array(N);
    this.gradeHere.fill(-1);
    // the pairs near enough to touch this step, found once (a pass moves a horse a few centimetres)
    // (the grid's own query, in its order, with the pair's other half (j < i) passed over before its distance is read)
    let np = 0;
    let pairs = this.pairs;
    const grid = this.grid, head = grid.head, next = grid.next, dim = grid.dim;
    const qr = reach + 0.25, qr2 = qr * qr;
    for (let i = 0; i < N; i++) {
      if (this.active[i] === 0) continue;
      const xi = X[i], zi = Z[i];
      const x0 = grid.ci(xi - qr), x1 = grid.ci(xi + qr), z0 = grid.ci(zi - qr), z1 = grid.ci(zi + qr);
      for (let cz = z0; cz <= z1; cz++) {
        for (let cx = x0; cx <= x1; cx++) {
          for (let j = head[cz * dim + cx]; j >= 0; j = next[j]) {
            if (j <= i || this.active[j] === 0) continue; // each pair once (the grid gives both ways)
            const dx = X[j] - xi, dz = Z[j] - zi;
            if (dx * dx + dz * dz > qr2) continue;
            if (np * 2 + 2 > pairs.length) {
              const more = new Int32Array(pairs.length * 2);
              more.set(pairs);
              pairs = this.pairs = more;
            }
            pairs[np * 2] = i;
            pairs[np * 2 + 1] = j;
            np++;
          }
        }
      }
    }
    // in a press one push sets a horse into the next: a few passes, until one finds no two touching
    // (the rider first in each pass, so a horse he shoulders aside is then parted from the ones it lands on;
    // and last, so none is left in him). Two that only brush (under the slack) are left as they stand.
    // (with the rider in the press, twice the passes: the ones he shoulders aside land on the next)
    // (a pair is looked at again only when one of the two moved since it was last looked at: one that stood
    // apart stays apart, and one held by the ground on both sides stays held, so the rest of a pass is the
    // same work done again; the passes end when none moved)
    let passes = APART_PASSES;
    if (this.movedIn.length < N) this.movedIn = new Int32Array(N);
    const movedIn = this.movedIn;
    movedIn.fill(-9);
    if (this.halfX.length < N) {
      // (doubles: the same numbers capsuleGap made, so the herd moves exactly as it did)
      this.halfX = new Float64Array(N);
      this.halfZ = new Float64Array(N);
    }
    if (this.bodyS.length < N) {
      this.bodyS = new Float64Array(N);
      this.bodyFar = new Float64Array(N);
    }
    const HX = this.halfX, HZ = this.halfZ, S = this.bodyS, FAR = this.bodyFar;
    for (let i = 0; i < N; i++) {
      const s = this.role[i] === HORSE_ROLE.foal ? FOAL_BODY : 1;
      const h = HORSE_BODY.half * s;
      HX[i] = Math.sin(Y[i]) * h;
      HZ[i] = Math.cos(Y[i]) * h;
      S[i] = s;
      FAR[i] = (HORSE_BODY.r + HORSE_BODY.half) * s;
    }
    for (let pass = 0; pass < passes; pass++) {
      this.pass = pass;
      let touching = this.offRider(w);
      if (pass === 0 && touching > 0) passes = APART_PASSES * 2;
      {
        for (let q = 0; q < np; q++) {
          const i = pairs[q * 2];
          const j = pairs[q * 2 + 1];
          if (pass > 0 && movedIn[i] < pass - 1 && movedIn[j] < pass - 1) continue;
          // (centres further apart than both bodies' length and girth cannot touch; the headings' half-lengths are
          // read once a step: a pass moves a horse, it never turns him)
          const cx = X[j] - X[i], cz = Z[j] - Z[i], far = FAR[i] + FAR[j];
          if (cx * cx + cz * cz >= far * far) continue;
          const R2 = HORSE_BODY.r * (S[i] + S[j]);
          const fi = HX[i], gi = HZ[i], fj = HX[j], gj = HZ[j];
          const c = closestSegs(X[i] - fi, Z[i] - gi, X[i] + fi, Z[i] + gi, X[j] - fj, Z[j] - gj, X[j] + fj, Z[j] + gj, this.segBuf);
          g[0] = c[2] - c[0];
          g[1] = c[3] - c[1];
          const d2 = g[0] * g[0] + g[1] * g[1];
          if (d2 >= R2 * R2) continue;
          const d = Math.sqrt(d2);
          if (R2 - d <= APART_SLACK) continue;
          touching++;
          let nx = 1, nz = 0;
          if (d > 1e-4) {
            nx = g[0] / d;
            nz = g[1] / d;
          } else {
            const a = (i * 2.399 + j * 0.7) % (Math.PI * 2);
            nx = Math.sin(a);
            nz = Math.cos(a);
          }
          const over = (R2 - d) * APART_RELAX;
          // half each; one held by the ground, the other takes it all
          const mi = this.nudge(w, i, -nx * over * 0.5, -nz * over * 0.5);
          const mj = this.nudge(w, j, nx * over * (mi ? 0.5 : 1), nz * over * (mi ? 0.5 : 1));
          // (both held on a face, they stay as they are: no horse is pushed onto ground steeper than he will stand on)
          if (!mj && mi) this.nudge(w, i, -nx * over * 0.5, -nz * over * 0.5);
        }
      }
      if (touching === 0) break;
    }
    this.offRider(w);
  }

  /**
   * Push every horse in the rider (his horse's capsule when mounted, else his body) off him, and every horse in
   * one of the fight's mounted men (w.riders) off his; how many were.
   */
  private offRider(w: HerdWorld): number {
    const p = w.player;
    let n = this.offBody(w, p.x, p.z, p.yaw ?? 0, p.mounted ? HORSE_BODY.half : 0, p.mounted ? HORSE_BODY.r : 0.32);
    const R = w.riders;
    const rc = R ? Math.min(w.riderCount ?? 0, Math.floor(R.length / 3)) : 0;
    for (let i = 0; i < rc; i++) n += this.offBody(w, R![i * 3], R![i * 3 + 1], R![i * 3 + 2], HORSE_BODY.half, HORSE_BODY.r);
    return n;
  }

  /** Push every horse in a body that does not give way (a capsule `ph` m either side of x, z along py, `pr` round) off it. */
  private offBody(w: HerdWorld, px: number, pz: number, py: number, ph: number, pr: number): number {
    const X = this.x;
    const Z = this.z;
    const Y = this.yaw;
    const nb = this.apartNb;
    const g = this.gapBuf;
    let n = 0;
    const pc = this.grid.query(px, pz, pr + HORSE_BODY.r + ph + HORSE_BODY.half + 0.2, X, Z, nb, -1);
    for (let k = 0; k < pc; k++) {
      const j = nb[k];
      if (this.active[j] === 0) continue;
      const sj = this.role[j] === HORSE_ROLE.foal ? FOAL_BODY : 1;
      const rs = pr + HORSE_BODY.r * sj;
      capsuleGap(px, pz, py, ph, X[j], Z[j], Y[j], HORSE_BODY.half * sj, g);
      const d2 = g[0] * g[0] + g[1] * g[1];
      if (d2 >= rs * rs) continue;
      const d = Math.sqrt(d2);
      const nx = d > 1e-4 ? g[0] / d : Math.sin(Y[j] + Math.PI / 2);
      const nz = d > 1e-4 ? g[1] / d : Math.cos(Y[j] + Math.PI / 2);
      // (a horse held on a steep face still gives way to the rider rather than be ridden through: only a cliff,
      // deep water or the edge holds him then; held there, he slips aside along it, as a horse would)
      const o = rs - d;
      if (!this.nudge(w, j, nx * o, nz * o)) {
        // straight off, then off and aside, then along the hold, further each time (SLIP, m aside and overlaps
        // off): the first that leaves him clear of the rider, else the one that leaves him least in him
        let bx = 0, bz = 0, best = d;
        for (let c = 0; c < SLIP.length; c += 2) {
          const along = SLIP[c], off = SLIP[c + 1] * o;
          const x = X[j] + nx * off - nz * along, z = Z[j] + nz * off + nx * along;
          if (this.bad(w, x, z)) continue;
          capsuleGap(px, pz, py, ph, x, z, Y[j], HORSE_BODY.half * sj, g);
          const dn = Math.hypot(g[0], g[1]);
          if (dn <= best) continue;
          best = dn;
          bx = x;
          bz = z;
          if (dn >= rs - APART_SLACK) break;
        }
        if (best > d) {
          X[j] = bx;
          Z[j] = bz;
          this.movedIn[j] = this.pass;
        }
      }
      if (rs - d > APART_SLACK) n++;
    }
    return n;
  }

  /** Move a horse by (dx, dz) unless that puts him on barred ground (a face, as he walks: barred). Moved? */
  private nudge(w: HerdWorld, i: number, dx: number, dz: number): boolean {
    const x = this.x[i] + dx;
    const z = this.z[i] + dz;
    // (the grade is read across 3 m: where it stood this step was gentle, a nudge of under a metre keeps it so, and
    // only the ground's own bars are asked; else the whole of barred)
    let gh = this.gradeHere[i];
    if (gh < 0) gh = this.gradeHere[i] = this.grade(w, this.x[i], this.z[i]);
    if (gh < CLIFF - 0.2 && dx * dx + dz * dz < 0.8) {
      if (this.bad(w, x, z)) return false;
    } else if (this.barred(w, this.x[i], this.z[i], x, z)) return false;
    this.x[i] = x;
    this.z[i] = z;
    this.movedIn[i] = this.pass;
    return true;
  }

  /** keepApart's pass under way, and the pass each horse last moved in (-9: not this step). */
  private pass = 0;
  private movedIn = new Int32Array(0);
  /** Each horse's half-length along his heading this step (x, z), and closestSegs' room. */
  private halfX = new Float64Array(0);
  private halfZ = new Float64Array(0);
  /** Each horse's body scale (a foal's is less), and his length and girth from his middle. */
  private bodyS = new Float64Array(0);
  private bodyFar = new Float64Array(0);
  private readonly segBuf = [0, 0, 0, 0];

  /** Each horse's grade where it stood as keepApart began (-1: not read yet). */
  private gradeHere = new Float32Array(0);

  private readonly gapBuf = [0, 0];
  private readonly apartNb = new Int32Array(160);
  private pairs = new Int32Array(4096);

  // ---------------------------------------------------------------- internals

  private bad(w: HerdWorld, x: number, z: number): boolean {
    return x < -EDGE || x > EDGE || z < -EDGE || z > EDGE || w.blocked(x, z);
  }

  /** The ground's rise over run at a place, across 3 m. */
  private grade(w: HerdWorld, x: number, z: number): number {
    return Math.hypot(w.heightAt(x + 1.5, z) - w.heightAt(x - 1.5, z), w.heightAt(x, z + 1.5) - w.heightAt(x, z - 1.5)) / 3;
  }

  /** No place for a horse: bad ground, or a face steeper than 35 degrees. */
  private shut(w: HerdWorld, x: number, z: number): boolean {
    return this.bad(w, x, z) || this.grade(w, x, z) > CLIFF;
  }

  /**
   * May a horse at (ox, oz) not step to (nx, nz)? Never onto bad ground, and never onto a face steeper than 35
   * degrees. One that stands on such a face already may step only to where it is less steep (so one at a brink
   * comes back from it), or, well out on the face (put there, with nowhere better found), down it.
   */
  private barred(w: HerdWorld, ox: number, oz: number, nx: number, nz: number): boolean {
    if (this.bad(w, nx, nz)) return true;
    const to = this.grade(w, nx, nz);
    if (to <= CLIFF) return false;
    const from = this.grade(w, ox, oz);
    if (to < from) return false;
    return from <= CLIFF + 0.15 || w.heightAt(nx, nz) >= w.heightAt(ox, oz);
  }

  private updateAnchors(dt: number): void {
    for (let b = 0; b < this.bands; b++) {
      this.bandAng[b] = wrapAngle(this.bandAng[b] + (b & 1 ? 0.004 : -0.003) * dt);
      const a = this.bandAng[b];
      const r = this.bandRad[b];
      this.bandX[b] = this.rangeX + Math.sin(a) * r;
      this.bandZ[b] = this.rangeZ + Math.cos(a) * r;
    }
  }

  /** First step: find the wild stallion's rise and nudge anyone standing on bad ground. */
  private place(w: HerdWorld): void {
    this.placed = true;
    let best = -1e9;
    for (let ri = 0; ri < 3; ri++) {
      const r = this.homeR * (0.7 + ri * 0.25);
      for (let k = 0; k < 20; k++) {
        const a = (k / 20) * TAU;
        const x = this.homeX + Math.sin(a) * r;
        const z = this.homeZ + Math.cos(a) * r;
        if (this.bad(w, x, z)) continue;
        const h = w.heightAt(x, z);
        const g = Math.max(Math.abs(w.heightAt(x + 3, z) - w.heightAt(x - 3, z)), Math.abs(w.heightAt(x, z + 3) - w.heightAt(x, z - 3))) / 6;
        if (g > 0.4) continue;
        if (h > best) {
          best = h;
          this.riseX = x;
          this.riseZ = z;
        }
      }
    }
    this.x[0] = this.tx[0] = this.riseX;
    this.z[0] = this.tz[0] = this.riseZ;
    for (let i = 1; i < this.n; i++) {
      if (!this.shut(w, this.x[i], this.z[i])) continue;
      const b = this.band[i];
      for (let t = 0; t < 12; t++) {
        const a = this.rng() * TAU;
        const d = 2 + this.rng() * (BAND_R + t * 4);
        const x = this.bandX[b] + Math.sin(a) * d;
        const z = this.bandZ[b] + Math.cos(a) * d;
        if (!this.shut(w, x, z)) {
          this.x[i] = this.tx[i] = x;
          this.z[i] = this.tz[i] = z;
          break;
        }
      }
    }
  }

  /** Choose the next grazing spot for a calm horse. */
  private pickTarget(i: number, w: HerdWorld): void {
    const b = this.band[i];
    const ax = this.bandX[b];
    const az = this.bandZ[b];
    for (let t = 0; t < 5; t++) {
      let x: number;
      let z: number;
      if (this.role[i] === HORSE_ROLE.stallion) {
        // the edge of the band, on the outside of the range
        let ox = ax - this.rangeX;
        let oz = az - this.rangeZ;
        const ol = Math.hypot(ox, oz);
        if (ol < 1) {
          ox = Math.sin(this.jit[i] * TAU);
          oz = Math.cos(this.jit[i] * TAU);
        } else {
          ox /= ol;
          oz /= ol;
        }
        const side = (this.rng() - 0.5) * 9;
        x = ax + ox * BAND_R * 1.1 - oz * side;
        z = az + oz * BAND_R * 1.1 + ox * side;
      } else {
        const a = this.rng() * TAU;
        const d = Math.sqrt(this.rng()) * BAND_R;
        x = ax + Math.sin(a) * d;
        z = az + Math.cos(a) * d;
      }
      if (!this.shut(w, x, z) && Math.hypot(x - w.player.x, z - w.player.z) > 12) {
        this.tx[i] = x;
        this.tz[i] = z;
        return;
      }
    }
    this.tx[i] = this.x[i];
    this.tz[i] = this.z[i];
  }

  /** Graze / walk cycle. Returns the state. */
  private calm(i: number, st: number, dt: number, w: HerdWorld): number {
    if (this.mother[i] >= 0) return st;
    const b = this.band[i];
    if (st === HERD_STATE.walk) {
      if (Math.hypot(this.tx[i] - this.x[i], this.tz[i] - this.z[i]) < 1.2) {
        this.timer[i] = 4 + this.rng() * 10;
        return HERD_STATE.graze;
      }
      return st;
    }
    this.timer[i] -= dt;
    const far = Math.hypot(this.x[i] - this.bandX[b], this.z[i] - this.bandZ[b]) > BAND_R * 2.2;
    if (this.timer[i] <= 0 || far) {
      if (far || this.rng() < 0.45) {
        this.pickTarget(i, w);
        return HERD_STATE.walk;
      }
      this.timer[i] = 3 + this.rng() * 8;
    }
    return HERD_STATE.graze;
  }

  /** Mass heading: away from the last threat (or toward the drive target), bent round bad ground ahead. */
  private steerFlee(dt: number, w: HerdWorld): void {
    let tx = this.cx - this.threatX;
    let tz = this.cz - this.threatZ;
    if (this.driving) {
      tx = this.driveX - this.cx;
      tz = this.driveZ - this.cz;
    }
    const tl = Math.hypot(tx, tz);
    if (tl > 2 && (this.driving || w.time - this.threatT < 8)) {
      const want = Math.atan2(tx, tz);
      const cur = Math.atan2(this.fleeX, this.fleeZ);
      const turn = this.stampeding ? 1.1 * dt : 10;
      const a = cur + clamp(angleDelta(cur, want), -turn, turn);
      this.fleeX = Math.sin(a);
      this.fleeZ = Math.cos(a);
    }
    if (this.frame % 8 === 0 && this.panic > 0.3) {
      const base = Math.atan2(this.fleeX, this.fleeZ);
      if (!this.fleeOk(base + this.fleeBias, w)) {
        const sign = this.fleeBias < 0 ? -1 : 1;
        for (let k = 0; k < FLEE_TRY.length; k++) {
          const b = FLEE_TRY[k] * sign;
          if (this.fleeOk(base + b, w)) {
            this.fleeBias = b;
            break;
          }
        }
      } else if (this.fleeBias !== 0 && this.fleeOk(base, w)) this.fleeBias *= 0.5;
    }
    if (this.fleeBias !== 0) {
      const a = Math.atan2(this.fleeX, this.fleeZ) + this.fleeBias;
      this.fleeX = Math.sin(a);
      this.fleeZ = Math.cos(a);
      this.fleeBias *= Math.max(0, 1 - 2 * dt);
      if (Math.abs(this.fleeBias) < 0.01) this.fleeBias = 0;
    }
  }

  private fleeOk(a: number, w: HerdWorld): boolean {
    const x1 = this.cx + Math.sin(a) * 22;
    const z1 = this.cz + Math.cos(a) * 22;
    const x2 = this.cx + Math.sin(a) * 40;
    const z2 = this.cz + Math.cos(a) * 40;
    return !this.bad(w, x1, z1) && !this.bad(w, x2, z2) && Math.abs(w.heightAt(x2, z2) - w.heightAt(this.cx, this.cz)) / 40 < 0.45;
  }

  /** Turn toward the desired heading, ease speed, avoid bad ground, integrate. */
  private move(i: number, dvx: number, dvz: number, speedT: number, sepX: number, sepZ: number, dt: number, w: HerdWorld): void {
    const X = this.x;
    const Z = this.z;
    let yaw = this.yaw[i];
    let hd = yaw;
    if (dvx * dvx + dvz * dvz > 1e-8) hd = Math.atan2(dvx, dvz);
    let sp = this.speed[i];
    if (speedT > 0.4) {
      const run = this.state[i] === HERD_STATE.run;
      if ((i + this.frame) % (run ? 2 : 4) === 0) {
        // probe ahead; turn the first clear way
        const L = 2.5 + Math.max(sp, speedT) * 0.6;
        const h0 = w.heightAt(X[i], Z[i]);
        const sign = this.jit[i] < 0.5 ? 1 : -1;
        let found = 0;
        let a = hd;
        let px = X[i] + Math.sin(a) * L;
        let pz = Z[i] + Math.cos(a) * L;
        if (this.shut(w, px, pz) || Math.abs(w.heightAt(px, pz) - h0) / L > STEEP) {
          found = 99;
          for (let k = 0; k < AVOID.length; k++) {
            a = hd + AVOID[k] * sign;
            px = X[i] + Math.sin(a) * L;
            pz = Z[i] + Math.cos(a) * L;
            if (!this.shut(w, px, pz) && Math.abs(w.heightAt(px, pz) - h0) / L <= STEEP) {
              found = AVOID[k] * sign;
              break;
            }
          }
        }
        this.avd[i] = found === 99 ? Math.PI : found;
      }
      hd += this.avd[i];
    } else this.avd[i] = 0;

    const tr = 4.2 - 2.4 * clamp(sp / GALLOP, 0, 1);
    const err = angleDelta(yaw, hd);
    const step = tr * dt;
    yaw = wrapAngle(yaw + clamp(err, -step, step));
    const ae = Math.abs(err);
    if (ae > 1.3) speedT *= 0.35;
    else if (ae > 0.6) speedT *= 0.75;
    if (speedT > sp) sp = Math.min(speedT, sp + 5 * dt);
    else sp = Math.max(speedT, sp - 7 * dt);

    const ox = X[i];
    const oz = Z[i];
    let nx = ox + Math.sin(yaw) * sp * dt + sepX * 1.2 * dt;
    let nz = oz + Math.cos(yaw) * sp * dt + sepZ * 1.2 * dt;
    if ((nx !== ox || nz !== oz) && this.barred(w, ox, oz, nx, nz)) {
      if (!this.barred(w, ox, oz, nx, oz)) nz = oz;
      else if (!this.barred(w, ox, oz, ox, nz)) nx = ox;
      else {
        nx = ox;
        nz = oz;
        sp *= 0.5;
      }
    }
    X[i] = nx;
    Z[i] = nz;
    this.vx[i] = (nx - ox) / dt;
    this.vz[i] = (nz - oz) / dt;
    this.yaw[i] = yaw;
    this.speed[i] = sp;
    this.gait[i] = gaitFor(sp, this.role[i] === HORSE_ROLE.foal ? 0.85 : 1);
  }

  /** Index 0: the lone stallion on his rise. Bolts from a rider or an upright, hurrying walker; suffers a slow, low approach. */
  private updateStallion(dt: number, w: HerdWorld): void {
    if (this.active[0] === 0) {
      this.stallionReachable = false;
      return;
    }
    const p = w.player;
    const x = this.x[0];
    const z = this.z[0];
    const d = Math.hypot(p.x - x, p.z - z);
    const ps = p.speed;
    let rate = -0.2;
    if (p.concealed && ps <= 1.7) rate = d < 25 ? -0.08 : -0.2;
    else if (!p.mounted && ps <= 1.7) {
      if (d < 10) rate = ps < 0.2 ? 0.03 : 0.08;
    }
    const danger = p.mounted ? (ps > 2.5 ? 36 : 16) : ps > 3.5 ? 28 : ps > 1.7 && !p.concealed ? 15 : 0;
    if (d < danger) rate = 1.8;
    const wc = w.wolfCount | 0;
    for (let k = 0; k < wc; k++) if (Math.hypot(w.wolves[k * 2] - x, w.wolves[k * 2 + 1] - z) < 25) rate = 3;
    let wary = this.stallionWary;
    for (let k = 0; k < this.spN; k++) {
      const st = this.spS[k];
      const R = 30 + 70 * st;
      const ds = Math.hypot(this.spX[k] - x, this.spZ[k] - z);
      if (ds < R) wary += st * clamp((R - ds) / (R * 0.5), 0, 1);
    }
    if (this.stallionFleeing && d < 45 && rate < 0) rate = 0;
    wary = clamp(wary + rate * dt, 0, 1.3);
    if (!this.stallionFleeing && wary >= 1) {
      this.stallionFleeing = true;
      w.cue?.('whinny', 0, x, z);
    } else if (this.stallionFleeing && wary < 0.4 && d > 40) this.stallionFleeing = false;
    this.stallionWary = wary;
    this.stallionCalm = clamp(1 - wary, 0, 1);
    this.fear[0] = clamp(wary, 0, 1);

    let dvx = 0;
    let dvz = 0;
    let speedT = 0;
    let st: number = HERD_STATE.graze;
    if (this.stallionFleeing) {
      st = HERD_STATE.run;
      dvx = x - p.x;
      dvz = z - p.z;
      // keep near the range rather than leaving the zone
      const hx = this.homeX - x;
      const hz = this.homeZ - z;
      const hl = Math.hypot(hx, hz);
      if (hl > this.homeR * 1.6) {
        const dl = Math.hypot(dvx, dvz) + 1e-3;
        dvx = dvx / dl + (hx / hl) * 0.8;
        dvz = dvz / dl + (hz / hl) * 0.8;
      }
      speedT = GALLOP * 1.08;
    } else if (wary > 0.3 && d < 40) {
      st = HERD_STATE.alert;
      dvx = p.x - x;
      dvz = p.z - z;
    } else {
      const rd = Math.hypot(this.riseX - x, this.riseZ - z);
      if (rd > 6) {
        st = HERD_STATE.walk;
        dvx = this.riseX - x;
        dvz = this.riseZ - z;
        speedT = rd > 30 ? TROT : WALK;
        this.tx[0] = this.riseX;
        this.tz[0] = this.riseZ;
      } else {
        st = this.state[0] === HERD_STATE.walk ? HERD_STATE.walk : HERD_STATE.graze;
        if (st === HERD_STATE.walk) {
          dvx = this.tx[0] - x;
          dvz = this.tz[0] - z;
          speedT = WALK * 0.8;
          if (Math.hypot(dvx, dvz) < 1) {
            st = HERD_STATE.graze;
            this.timer[0] = 5 + this.rng() * 8;
          }
        } else {
          this.timer[0] -= dt;
          if (this.timer[0] <= 0) {
            const a = this.rng() * TAU;
            const r = this.rng() * 5;
            this.tx[0] = this.riseX + Math.sin(a) * r;
            this.tz[0] = this.riseZ + Math.cos(a) * r;
            st = HERD_STATE.walk;
          }
        }
      }
    }
    this.state[0] = st;
    this.move(0, dvx, dvz, speedT, 0, 0, dt, w);
    this.stallionReachable = !this.stallionFleeing && d < 3.2 && wary < 0.75;
  }
}
