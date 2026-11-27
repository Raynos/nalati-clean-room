// Small passive animals in the same typed-array style as the herd: a flock of
// sheep by the camp corral that scatters from wolves, skittish deer that bound
// away, ibex that keep to the crags, marmots that pop up, whistle and dive.
// Lost lambs for a quest can be pinned at spots and follow the player once
// touched. Pure logic, deterministic, no per-step allocation.

import { TAU, angleDelta, clamp, makeRng, wrapAngle } from '../../core/math.ts';
import { HALF, getPoi } from '../../world/layout.ts';
import { type AnimalWorld, SpatialGrid, gaitFor } from './herd.ts';

export type CritterWorld = AnimalWorld;

export const CRITTER = { sheep: 0, deer: 1, ibex: 2, marmot: 3 } as const;
export type CritterKind = (typeof CRITTER)[keyof typeof CRITTER];

/** idle (grazing / sitting up), walk, alert (staring), run (fleeing), hidden (marmot in its burrow), follow (a found lamb), lost (a pinned lamb, bleating). */
export const CRITTER_STATE = { idle: 0, walk: 1, alert: 2, run: 3, hidden: 4, follow: 5, lost: 6 } as const;

interface KindSpec {
  walk: number;
  run: number;
  /** Player notice distance: upright, concealed, mounted. 0 = does not fear the player. */
  notice: number;
  noticeHidden: number;
  noticeMounted: number;
  /** Wolves noticed within this. */
  wolfR: number;
  /** Inside this a threat makes it bolt at once. */
  bolt: number;
  /** Flees until this far from the threat. */
  safe: number;
  homeR: number;
}

const SPEC: readonly KindSpec[] = [
  { walk: 0.9, run: 5.2, notice: 0, noticeHidden: 0, noticeMounted: 0, wolfR: 18, bolt: 18, safe: 26, homeR: 9 }, // sheep
  { walk: 1.3, run: 10.5, notice: 32, noticeHidden: 9, noticeMounted: 42, wolfR: 36, bolt: 14, safe: 60, homeR: 30 }, // deer
  { walk: 1.0, run: 6.5, notice: 22, noticeHidden: 7, noticeMounted: 28, wolfR: 24, bolt: 11, safe: 34, homeR: 18 }, // ibex
  { walk: 0.7, run: 4.2, notice: 18, noticeHidden: 6, noticeMounted: 24, wolfR: 18, bolt: 8, safe: 0, homeR: 3 }, // marmot
];

const F_PINNED = 1;
const F_FOLLOW = 2;
const F_WHISTLED = 4;
const TOUCH_R = 1.8;
const LOSE_R = 45;
const EDGE = HALF - 4;
const AVOID = new Float32Array([0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6]);
const FAN = new Float32Array([0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]);

export class Critters {
  readonly cap: number;
  /** Animals in use (indices 0..n-1). */
  n = 0;
  readonly x: Float32Array;
  readonly z: Float32Array;
  readonly yaw: Float32Array;
  readonly speed: Float32Array;
  /** 0 stand ... 4 full flight (deer bounding, sheep running), scaled per kind. */
  readonly gait: Float32Array;
  /** CRITTER kind. */
  readonly kind: Uint8Array;
  /** CRITTER_STATE. */
  readonly state: Uint8Array;
  readonly homeX: Float32Array;
  readonly homeZ: Float32Array;
  readonly homeR: Float32Array;
  readonly fear: Float32Array;

  private readonly flags: Uint8Array;
  private readonly timer: Float32Array;
  private readonly tx: Float32Array;
  private readonly tz: Float32Array;
  private readonly srcX: Float32Array;
  private readonly srcZ: Float32Array;
  private readonly jit: Float32Array;
  private readonly grid: SpatialGrid;
  private readonly nb = new Int32Array(24);
  private readonly rng: () => number;
  private lastScatter = -99;
  private corralX: number;
  private corralZ: number;

  constructor(cap = 256, seed = 99) {
    this.cap = Math.max(1, cap | 0);
    const N = this.cap;
    const F = (): Float32Array => new Float32Array(N);
    this.x = F();
    this.z = F();
    this.yaw = F();
    this.speed = F();
    this.gait = F();
    this.homeX = F();
    this.homeZ = F();
    this.homeR = F();
    this.fear = F();
    this.timer = F();
    this.tx = F();
    this.tz = F();
    this.srcX = F();
    this.srcZ = F();
    this.jit = F();
    this.kind = new Uint8Array(N);
    this.state = new Uint8Array(N);
    this.flags = new Uint8Array(N);
    this.grid = new SpatialGrid(N, 4);
    this.rng = makeRng(seed);
    const c = getPoi('corral');
    this.corralX = c.x;
    this.corralZ = c.z;
  }

  /** Add an animal with its home at (x, z). Returns its index, or -1 when full. */
  add(kind: CritterKind, x: number, z: number, homeR = SPEC[kind].homeR): number {
    if (this.n >= this.cap) return -1;
    const i = this.n++;
    const a = this.rng() * TAU;
    const d = Math.sqrt(this.rng()) * homeR * (kind === CRITTER.marmot ? 0 : 0.8);
    this.kind[i] = kind;
    this.homeX[i] = x;
    this.homeZ[i] = z;
    this.homeR[i] = homeR;
    this.x[i] = this.tx[i] = x + Math.sin(a) * d;
    this.z[i] = this.tz[i] = z + Math.cos(a) * d;
    this.yaw[i] = this.rng() * TAU - Math.PI;
    this.jit[i] = this.rng();
    this.timer[i] = this.rng() * 6;
    this.state[i] = CRITTER_STATE.idle;
    return i;
  }

  /** Add `count` sheep in a flock round the camp corral (or a given point). Returns the first index. */
  addFlock(count: number, x = this.corralX, z = this.corralZ, r = SPEC[CRITTER.sheep].homeR): number {
    const first = this.n;
    for (let k = 0; k < count; k++) this.add(CRITTER.sheep, x, z, r);
    return first;
  }

  /** Strand an animal (a lost lamb) at a spot: it stays there bleating until the player touches it. */
  pin(i: number, x: number, z: number): void {
    if (i < 0 || i >= this.n) return;
    this.flags[i] = F_PINNED;
    this.x[i] = this.homeX[i] = this.tx[i] = x;
    this.z[i] = this.homeZ[i] = this.tz[i] = z;
    this.speed[i] = 0;
    this.fear[i] = 0;
    this.state[i] = CRITTER_STATE.lost;
    this.timer[i] = 1 + this.rng() * 4;
  }

  /** The player picked this lamb up / called it: it follows from now on. */
  touch(i: number): void {
    if (i < 0 || i >= this.n) return;
    this.flags[i] = F_FOLLOW;
    this.state[i] = CRITTER_STATE.follow;
    this.fear[i] = 0;
  }

  isFollowing(i: number): boolean {
    return i >= 0 && i < this.n && (this.flags[i] & F_FOLLOW) !== 0;
  }

  isPinned(i: number): boolean {
    return i >= 0 && i < this.n && (this.flags[i] & F_PINNED) !== 0;
  }

  /** How many animals follow the player. */
  get followers(): number {
    let c = 0;
    for (let i = 0; i < this.n; i++) if (this.flags[i] & F_FOLLOW) c++;
    return c;
  }

  /** Stop following and rejoin a flock at (x, z) (default: the corral). */
  deliver(i: number, x = this.corralX, z = this.corralZ): void {
    if (i < 0 || i >= this.n) return;
    this.flags[i] = 0;
    this.homeX[i] = x;
    this.homeZ[i] = z;
    this.homeR[i] = SPEC[this.kind[i]].homeR;
    this.state[i] = CRITTER_STATE.walk;
    this.tx[i] = x;
    this.tz[i] = z;
  }

  update(dt: number, w: CritterWorld): void {
    if (!(dt > 0)) return;
    if (dt > 0.1) dt = 0.1;
    const N = this.n;
    const X = this.x;
    const Z = this.z;
    const p = w.player;
    const time = w.time;
    this.grid.build(X, Z, N);
    const wc = w.wolfCount | 0;
    let followK = 0;

    for (let i = 0; i < N; i++) {
      const kind = this.kind[i];
      const spec = SPEC[kind];
      const xi = X[i];
      const zi = Z[i];
      const fl = this.flags[i];
      const dp = Math.hypot(p.x - xi, p.z - zi);
      let st = this.state[i];

      // ---- lost lamb waiting at its pin
      if (fl & F_PINNED) {
        this.timer[i] -= dt;
        if (this.timer[i] <= 0) {
          this.timer[i] = 5 + this.rng() * 4;
          w.cue?.('bleat', i, xi, zi);
        }
        if (dp < TOUCH_R) {
          this.touch(i);
          w.cue?.('lamb_found', i, xi, zi);
        } else {
          this.state[i] = CRITTER_STATE.lost;
          this.move(i, p.x - xi, p.z - zi, 0, 0, 0, dt, w);
          continue;
        }
      }

      // ---- found lamb trotting after the player
      if (this.flags[i] & F_FOLLOW) {
        if (dp > LOSE_R) {
          // left behind: it stops and bleats where it is
          this.pin(i, xi, zi);
          w.cue?.('lamb_lost', i, xi, zi);
          continue;
        }
        const fd = 2.2 + followK * 1.1;
        followK++;
        const spd = clamp((dp - fd) * 1.6, 0, 9);
        this.state[i] = CRITTER_STATE.follow;
        this.move(i, p.x - xi, p.z - zi, spd, 0, 0, dt, w);
        continue;
      }

      // ---- marmot in its burrow
      if (st === CRITTER_STATE.hidden) {
        X[i] = this.homeX[i];
        Z[i] = this.homeZ[i];
        this.speed[i] = 0;
        this.gait[i] = 0;
        const nr = p.concealed ? spec.noticeHidden : p.mounted ? spec.noticeMounted : spec.notice;
        let near = dp < nr * 0.8;
        for (let k = 0; k < wc && !near; k++) if (Math.hypot(w.wolves[k * 2] - xi, w.wolves[k * 2 + 1] - zi) < spec.wolfR) near = true;
        if (near) this.timer[i] = Math.max(this.timer[i], 2);
        else this.timer[i] -= dt;
        if (this.timer[i] <= 0) {
          this.state[i] = CRITTER_STATE.alert;
          this.fear[i] = 0.35;
          this.flags[i] |= F_WHISTLED; // popping up is not a fresh alarm
          w.cue?.('popup', i, xi, zi);
        }
        continue;
      }

      // ---- threat
      let s = 0;
      let sx = 0;
      let sz = 0;
      let sd = 1e9;
      const nr = p.concealed ? spec.noticeHidden : p.mounted ? spec.noticeMounted : spec.notice;
      if (nr > 0 && dp < nr) {
        const fast = p.speed > 4 || (p.mounted && p.speed > 2.5);
        s = dp < spec.bolt || fast ? 1 : 0.5;
        sx = p.x;
        sz = p.z;
        sd = dp;
      }
      for (let k = 0; k < wc; k++) {
        const wx = w.wolves[k * 2];
        const wz = w.wolves[k * 2 + 1];
        const d = Math.hypot(wx - xi, wz - zi);
        if (d < spec.wolfR) {
          const v = d < spec.bolt ? 1 : 0.6;
          if (v > s || (v === s && d < sd)) {
            s = v;
            sx = wx;
            sz = wz;
            sd = d;
          }
        }
      }
      if (s > 0) {
        this.srcX[i] = sx;
        this.srcZ[i] = sz;
      }

      // ---- fear: a notice creeps up to a bolt, a close threat bolts at once
      let f = this.fear[i];
      if (s >= 1) f = 1;
      else if (s > 0) f = Math.max(f, 0.35) + 0.5 * dt;
      else f -= (kind === CRITTER.sheep ? 0.1 : 0.2) * dt;
      // keep running until safe from where the fright came from
      if (f > 0.7 && s === 0 && spec.safe > 0) {
        if (Math.hypot(this.srcX[i] - xi, this.srcZ[i] - zi) < spec.safe) f = Math.max(f, 0.72);
      }
      f = clamp(f, 0, 1);
      this.fear[i] = f;

      // ---- neighbours (separation + flock centroid)
      const c = this.grid.query(xi, zi, kind === CRITTER.sheep ? 6 : 2, X, Z, this.nb, i);
      let sepX = 0;
      let sepZ = 0;
      let coX = 0;
      let coZ = 0;
      let coN = 0;
      for (let k = 0; k < c; k++) {
        const j = this.nb[k];
        if (this.kind[j] !== kind || this.flags[j] !== 0) continue;
        const dx = xi - X[j];
        const dz = zi - Z[j];
        const d2 = dx * dx + dz * dz;
        if (d2 < 1.2 * 1.2) {
          const d = Math.sqrt(d2) + 1e-3;
          sepX += (dx / d) * (1.2 - d);
          sepZ += (dz / d) * (1.2 - d);
        }
        coX += X[j];
        coZ += Z[j];
        coN++;
      }

      let dvx = 0;
      let dvz = 0;
      let spd = 0;
      const prev = st;
      if (f >= 0.7) {
        st = CRITTER_STATE.run;
        if (prev !== CRITTER_STATE.run) {
          if (kind === CRITTER.sheep) {
            if (time - this.lastScatter > 3) {
              this.lastScatter = time;
              w.cue?.('scatter', i, xi, zi);
            }
          } else if (kind !== CRITTER.marmot) w.cue?.('bolt', i, xi, zi);
        }
        if (kind === CRITTER.marmot) {
          dvx = this.homeX[i] - xi;
          dvz = this.homeZ[i] - zi;
          const dh = Math.hypot(dvx, dvz);
          spd = spec.run;
          if (dh < 0.5) {
            this.state[i] = CRITTER_STATE.hidden;
            this.timer[i] = 3 + this.rng() * 5;
            this.fear[i] = 0;
            this.flags[i] &= ~F_WHISTLED;
            X[i] = this.homeX[i];
            Z[i] = this.homeZ[i];
            this.speed[i] = 0;
            this.gait[i] = 0;
            w.cue?.('dive', i, xi, zi);
            continue;
          }
        } else {
          let ax = xi - this.srcX[i];
          let az = zi - this.srcZ[i];
          const al = Math.hypot(ax, az) + 1e-3;
          ax /= al;
          az /= al;
          let a = Math.atan2(ax, az);
          if (kind === CRITTER.sheep) a += (this.jit[i] - 0.5) * 1.8; // scatter
          else if (kind === CRITTER.deer) a += Math.sin(time * 2.3 + this.jit[i] * 9) * 0.25; // bounding zig
          else if (kind === CRITTER.ibex) a = this.uphill(i, a, w);
          dvx = Math.sin(a);
          dvz = Math.cos(a);
          spd = spec.run;
        }
      } else if (f >= 0.3) {
        st = CRITTER_STATE.alert;
        if (prev !== CRITTER_STATE.alert && kind === CRITTER.marmot && !(this.flags[i] & F_WHISTLED)) {
          this.flags[i] |= F_WHISTLED;
          w.cue?.('whistle', i, xi, zi);
        }
        dvx = this.srcX[i] - xi;
        dvz = this.srcZ[i] - zi;
      } else {
        if (kind === CRITTER.marmot) this.flags[i] &= ~F_WHISTLED;
        if (prev === CRITTER_STATE.run || prev === CRITTER_STATE.alert) {
          st = CRITTER_STATE.idle;
          this.timer[i] = 0;
        }
        const dh = Math.hypot(this.homeX[i] - xi, this.homeZ[i] - zi);
        if (st === CRITTER_STATE.walk) {
          dvx = this.tx[i] - xi;
          dvz = this.tz[i] - zi;
          const dl = Math.hypot(dvx, dvz);
          spd = dh > this.homeR[i] * 2 ? spec.walk * 2.4 : spec.walk;
          if (dl < 0.6) {
            st = CRITTER_STATE.idle;
            this.timer[i] = 2 + this.rng() * (kind === CRITTER.marmot ? 4 : 8);
          }
        } else {
          st = CRITTER_STATE.idle;
          this.timer[i] -= dt;
          if (this.timer[i] <= 0 || dh > this.homeR[i] * 1.6) {
            this.pickTarget(i, coN > 0 ? coX / coN : xi, coN > 0 ? coZ / coN : zi, coN, w);
            st = CRITTER_STATE.walk;
          }
        }
        // sheep shuffle out of the player's way
        if (kind === CRITTER.sheep && dp < 2.5) {
          dvx = xi - p.x;
          dvz = zi - p.z;
          spd = spec.walk * 1.8;
          st = CRITTER_STATE.walk;
        }
      }
      this.state[i] = st;
      this.move(i, dvx, dvz, spd, sepX, sepZ, dt, w);
    }
  }

  // ---------------------------------------------------------------- internals

  private bad(i: number, w: CritterWorld, x: number, z: number): boolean {
    if (x < -EDGE || x > EDGE || z < -EDGE || z > EDGE) return true;
    // ibex go where nothing else can; everything else keeps off cliffs and water
    return this.kind[i] === CRITTER.ibex ? false : w.blocked(x, z);
  }

  private pickTarget(i: number, cx: number, cz: number, cn: number, w: CritterWorld): void {
    const kind = this.kind[i];
    const hx = this.homeX[i];
    const hz = this.homeZ[i];
    const r = this.homeR[i];
    let bestS = -1e9;
    let bx = this.x[i];
    let bz = this.z[i];
    const tries = kind === CRITTER.ibex ? 4 : 3;
    for (let t = 0; t < tries; t++) {
      const a = this.rng() * TAU;
      const d = Math.sqrt(this.rng()) * r;
      let x = hx + Math.sin(a) * d;
      let z = hz + Math.cos(a) * d;
      if (kind === CRITTER.sheep && cn > 2) {
        // a tight flock: drift toward the neighbours as much as toward home
        x = (x + cx) * 0.5;
        z = (z + cz) * 0.5;
      }
      if (this.bad(i, w, x, z)) continue;
      let score = 0;
      if (kind === CRITTER.ibex) {
        const h = w.heightAt(x, z);
        const g = Math.abs(w.heightAt(x + 2, z) - w.heightAt(x - 2, z)) + Math.abs(w.heightAt(x, z + 2) - w.heightAt(x, z - 2));
        score = h + g * 4;
      } else score = this.rng();
      if (score > bestS) {
        bestS = score;
        bx = x;
        bz = z;
      }
    }
    this.tx[i] = bx;
    this.tz[i] = bz;
  }

  /** Ibex flight: of the ways leading away, take the one that climbs most. */
  private uphill(i: number, away: number, w: CritterWorld): number {
    const x = this.x[i];
    const z = this.z[i];
    const h0 = w.heightAt(x, z);
    let best = away;
    let bestS = -1e9;
    for (let k = 0; k < FAN.length; k++) {
      const a = away + FAN[k];
      const h = w.heightAt(x + Math.sin(a) * 8, z + Math.cos(a) * 8) - h0;
      const s = h - Math.abs(FAN[k]) * 2;
      if (s > bestS) {
        bestS = s;
        best = a;
      }
    }
    return best;
  }

  private move(i: number, dvx: number, dvz: number, spd: number, sepX: number, sepZ: number, dt: number, w: CritterWorld): void {
    const X = this.x;
    const Z = this.z;
    let yaw = this.yaw[i];
    let hd = yaw;
    if (dvx * dvx + dvz * dvz > 1e-8) hd = Math.atan2(dvx, dvz);
    if (spd > 0.3) {
      const L = 1.5 + spd * 0.4;
      if (this.bad(i, w, X[i] + Math.sin(hd) * L, Z[i] + Math.cos(hd) * L)) {
        const sign = this.jit[i] < 0.5 ? 1 : -1;
        for (let k = 0; k < AVOID.length; k++) {
          const a = hd + AVOID[k] * sign;
          if (!this.bad(i, w, X[i] + Math.sin(a) * L, Z[i] + Math.cos(a) * L)) {
            hd = a;
            break;
          }
        }
      }
    }
    const kind = this.kind[i];
    const spec = SPEC[kind];
    const err = angleDelta(yaw, hd);
    const step = (kind === CRITTER.deer ? 6 : 5) * dt;
    yaw = wrapAngle(yaw + clamp(err, -step, step));
    if (Math.abs(err) > 1.4) spd *= 0.4;
    let sp = this.speed[i];
    const acc = spec.run * 1.2;
    sp = spd > sp ? Math.min(spd, sp + acc * dt) : Math.max(spd, sp - acc * 1.5 * dt);
    const ox = X[i];
    const oz = Z[i];
    let nx = ox + Math.sin(yaw) * sp * dt + sepX * 2 * dt;
    let nz = oz + Math.cos(yaw) * sp * dt + sepZ * 2 * dt;
    if ((nx !== ox || nz !== oz) && this.bad(i, w, nx, nz)) {
      if (!this.bad(i, w, nx, oz)) nz = oz;
      else if (!this.bad(i, w, ox, nz)) nx = ox;
      else {
        nx = ox;
        nz = oz;
        sp = 0;
      }
    }
    X[i] = nx;
    Z[i] = nz;
    this.yaw[i] = yaw;
    this.speed[i] = sp;
    this.gait[i] = gaitFor(sp, spec.run / 13);
  }
}
