// The rider's own horse: gaits, steering with a real turning circle, slope
// pitch, jumps, and the seat the rider is pinned to. His stride (gait, phase,
// lead, footfalls, the pose of his legs and trunk) is the gait model's
// (gait.ts); this file moves him and hands the model where he went.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { clamp, damp, dampAngle, lerp, wrapAngle } from '../core/math.ts';
import { GAIT_TABLE, Gait, LH, RH, gaitNumber, type FootEvent } from './gait.ts';
import { newAnim, type CoatLook, type QuadAnim } from './quadruped.ts';
import { HorseBody, horseFiles, type HorseIdle } from './horse-body.ts';
import type { Human } from './humanoid.ts';
import { RIDE_WATER, SWIM, paddle, strokeAt } from './swim.ts';

/** The four gaits' speeds, m/s: the gait table's (V1's own). */
export const GAITS = { walk: GAIT_TABLE[0].speed, trot: GAIT_TABLE[1].speed, canter: GAIT_TABLE[2].speed, gallop: GAIT_TABLE[3].speed };

/**
 * The burst (V2-PLAN 4, order 2.5): the one thing his wind pays for. A short surge over the gallop: it costs `cost`
 * of a wind of 100, lasts `secs`, lifts his top speed by `over` and gathers him at `gather` m/s2; he settles back
 * to the gallop at `settle` m/s2, and his wind starts to come back `wait` s after it ends. Starting values;
 * the measured ones are in docs/FEEL.md.
 */
export const BURST = { cost: 34, secs: 1.6, over: 1.2, gather: 11, settle: 3, wait: 1.5 };

/**
 * Ridden, how he gathers and turns (arcade, V2-FINISH 6; the legs are the gait model's and follow his speed):
 * he gathers at `gather[0]` m/s2 from a stand to `gather[1]` at the gallop (6.5 to 3.2 before: the gallop in 3.2 s,
 * now about 2); turns at `turnAtGallop` rad/s at the gallop (1.05 before); asked the other way at speed he checks to
 * `checkTo` m/s (a walk before), so a turn at the gallop never needs the ease.
 */
export const PACE = { gather: [9.5, 5.5], turnAtGallop: 1.6, checkTo: GAITS.canter };

export class Steed {
  /**
   * His body (horse-body.ts, order 2.7): a skinned body on 45 bones that takes the stride's pose by its own
   * joints. Tacked when he is yours; bare, the same horse, before.
   */
  readonly body: HorseBody;
  wild = false;
  /** His stride: gait, phase, lead, this step's footfalls, and the pose he is drawn in. It is made on his body's rig. */
  readonly stride: Gait;
  /** What the rider is handed besides the pose. Its phase and gait are the stride's, set each update. */
  readonly anim: QuadAnim = newAnim();
  /** Who holds his reins, and with both hands or the left alone; null when they lie on the pommel. */
  heldBy: { human: Human; both: boolean } | null = null;
  x = 0;
  y = 0;
  z = 0;
  yaw = 0;
  /** Signed ground speed along the heading, m/s. */
  speed = 0;
  /** Nose-up pitch from the slope underfoot. */
  pitch = 0;
  /** Height above the ground while jumping. */
  air = 0;
  vy = 0;
  yawRate = 0;
  /** His wind. The gallop is free; only the burst spends it (order 2.5). */
  stamina = 100;
  maxStamina = 100;
  /** His wind is short of one burst. */
  winded = false;
  /** He holds the gallop: asked for at the rim or by the burst, and kept with the thumb relaxed until he is eased. */
  holding = false;
  /** The fastest gait he has been eased back to: 3 a canter (the tilt's own top), down to 0, a stand. */
  cap = 3;
  /** The tilt that means a canter: where the thumb lay when he was eased out of the gallop (1: the stick's edge). */
  reach = 1;
  /** Will he gallop: Marat's lent mare will not. */
  gallops = true;
  /** Seconds of a burst left, and seconds until his wind starts to come back. */
  burstT = 0;
  windWait = 0;
  /** Top speed multiplier from tack. */
  speedMul = 1;
  /** How fast his wind comes back, a multiplier from tack (order 5.11: the blanket). */
  windBack = 1;
  name = '';
  /** Set on the step a hoof comes down, from the stride's footfalls: 1 walk, 2 trot, 3 canter and gallop, 4 landing a jump; 0 otherwise. */
  beat = 0;
  /** Where that hoof came down. */
  readonly hoof = new THREE.Vector3();
  /**
   * Strides a second as his footfalls give it: one over the time between the
   * last two times the stride's first foot came down. 0 when he is not
   * striding. The music takes its beat from it.
   */
  strideRate = 0;
  /**
   * Every footfall of his as it happens: the foot, down or up, and its place
   * in the world. The pressed grass is to read these; nothing does yet.
   */
  onFootfall: ((e: FootEvent) => void) | null = null;
  private sinceFirst = 9;
  /**
   * His mind's say in his pose (order 2.8a, play/horse-mind.ts): his carriage (-1 head down .. 1 alert; null, the
   * gait's own) and his small bones standing.
   */
  headWant: number | null = null;
  idle: HorseIdle | null = null;
  /** Seconds of rearing left (mounting flourish, hard stops, fright). */
  rearT = 0;
  visible = true;
  /**
   * He is swimming (V2-BUILD 7.17): the rider's body floats him (player.ts), or, loose, he floats himself (roam).
   * His feet are then let go and he paddles (swim.ts); `swim` is how far into the paddle his pose is, 0..1.
   */
  swimming = false;
  swim = 0;
  /** Water depth at a place (the game wires it): loose in deep water he floats instead of walking the bed. */
  water: ((x: number, z: number) => number) | null = null;
  /** Each fore foot's stroke as he swims, where it is: the game plays the ford's water there. */
  onStroke: ((x: number, y: number, z: number) => void) | null = null;
  private lastStroke = NaN;
  private time = 0;
  private lastX = NaN;
  private lastZ = NaN;
  private heightAt: (x: number, z: number) => number;

  constructor(engine: Engine, heightAt: (x: number, z: number) => number, coat: CoatLook = { coat: 0x4d2614, points: 0x120d0b, white: 0.9 }) {
    this.heightAt = heightAt;
    this.body = new HorseBody(horseFiles(), engine, coat);
    this.body.setCoat(coat, 0.37);
    this.stride = new Gait(this.body.rig);
  }

  /** Give him another coat. */
  setCoat(coat: CoatLook, seed = 0.37): void {
    this.body.setCoat(coat, seed);
  }

  get gait(): number {
    return gaitNumber(this.speed);
  }
  get top(): number {
    return GAITS.gallop * this.speedMul;
  }

  /** The reins are let go, or taken up afresh: he holds no gait and the tilt is the pace again. */
  slack(): void {
    this.holding = false;
    this.cap = 3;
    this.reach = 1;
  }

  /**
   * Ridden: steer toward `wantYaw` (world heading, model yaw convention) at
   * `throttle` 0..1 of `maxSpeed`. Returns the ground displacement wanted this
   * frame in out (x, z); the caller moves the shared physics body. `gather` (m/s2), when given, is how fast he
   * picks up (the burst's); `settle` how fast he comes back to a pace under the one he is at (off a burst).
   */
  drive(dt: number, throttle: number, wantYaw: number, maxSpeed: number, out: THREE.Vector3, gather = 0, settle = 0): THREE.Vector3 {
    const sp = Math.abs(this.speed);
    const target = throttle * maxSpeed;
    let turn = 0;
    if (throttle > 0.02) {
      const d = wrapAngle(wantYaw - this.yaw);
      // a horse cannot spin at a gallop: the turning circle widens with speed
      const rate = lerp(3.0, PACE.turnAtGallop, clamp(sp / GAITS.gallop, 0, 1));
      turn = clamp(d * 3.2, -rate, rate);
      // asked to go the other way at speed: he checks before coming round, to a canter (arcade; a walk before)
      if (Math.abs(d) > 2.2 && sp > GAITS.trot) this.speed = damp(this.speed, PACE.checkTo, 2.2, dt);
    }
    this.yawRate = damp(this.yawRate, turn, 9, dt);
    this.yaw = wrapAngle(this.yaw + this.yawRate * dt);
    const accel = target > this.speed ? gather || lerp(PACE.gather[0], PACE.gather[1], clamp(sp / GAITS.gallop, 0, 1)) : settle || 9.5;
    if (this.speed < target) this.speed = Math.min(target, this.speed + accel * dt);
    else this.speed = Math.max(target, this.speed - accel * dt);
    return out.set(Math.sin(this.yaw) * this.speed * dt, 0, Math.cos(this.yaw) * this.speed * dt);
  }

  /** Free (not ridden): walk toward a point, or stand. Moves itself over the terrain. */
  roam(dt: number, tx: number, tz: number, pace: number, arrive = 2.2): boolean {
    const dx = tx - this.x;
    const dz = tz - this.z;
    const d = Math.hypot(dx, dz);
    const near = d < arrive;
    const target = near ? 0 : Math.min(pace, Math.max(GAITS.walk, d * 1.4));
    const want = Math.atan2(dx, dz);
    if (!near) {
      const dd = wrapAngle(want - this.yaw);
      const rate = lerp(3.2, 1.6, clamp(Math.abs(this.speed) / GAITS.gallop, 0, 1));
      this.yawRate = damp(this.yawRate, clamp(dd * 3.5, -rate, rate), 8, dt);
    } else this.yawRate = damp(this.yawRate, 0, 8, dt);
    this.yaw = wrapAngle(this.yaw + this.yawRate * dt);
    this.speed = this.speed < target ? Math.min(target, this.speed + 7 * dt) : Math.max(target, this.speed - 10 * dt);
    // in water over his chest he swims, at a walk at most, the water at the point of his shoulder
    const deep = this.water ? this.water(this.x, this.z) : 0;
    this.swimming = deep > RIDE_WATER.chest || (this.swimming && deep > RIDE_WATER.chest - SWIM.out);
    if (this.swimming && this.speed > SWIM.ride) this.speed = SWIM.ride;
    this.x += Math.sin(this.yaw) * this.speed * dt;
    this.z += Math.cos(this.yaw) * this.speed * dt;
    const bed = this.heightAt(this.x, this.z);
    this.y = this.swimming ? Math.max(bed, bed + (this.water ? this.water(this.x, this.z) : 0) - RIDE_WATER.chest) : bed;
    return near;
  }

  jump(): boolean {
    if (this.air > 0 || Math.abs(this.speed) < GAITS.trot) return false;
    this.vy = 6.4;
    this.air = 0.001;
    return true;
  }

  /** Advance animation and place the mesh. Call after position is final. */
  update(dt: number, grazing = false): void {
    const a = this.anim;
    const sp = Math.abs(this.speed);
    this.time += dt;
    a.turn = damp(a.turn, clamp(this.yawRate / 1.5, -1, 1), 6, dt);
    this.swim = damp(this.swim, this.swimming ? 1 : 0, 5, dt);
    const own = grazing && sp < 0.1 ? -1 : sp > GAITS.canter ? 0.2 : 0.35;
    const want = this.swimming ? SWIM.head : (this.headWant ?? own);
    // (startled, his head comes up at once)
    a.head = damp(a.head, want, (this.idle?.shy ?? 0) > 0.2 ? 9 : 2.5, dt);
    // jump arc
    if (this.air > 0) {
      this.vy -= 17 * dt;
      this.air += this.vy * dt;
      if (this.air <= 0) {
        this.air = 0;
        this.vy = 0;
      }
    }
    this.rearT = Math.max(0, this.rearT - dt);
    const rearWant = this.rearT > 0 ? Math.min(1, this.rearT * 3) * 0.9 : this.air > 0 ? clamp(this.vy * 0.06, -0.3, 0.38) : 0;
    a.rear = damp(a.rear, rearWant, 8, dt);
    // slope under the horse
    const fx = Math.sin(this.yaw);
    const fz = Math.cos(this.yaw);
    const hf = this.heightAt(this.x + fx * 0.75, this.z + fz * 0.75);
    const hb = this.heightAt(this.x - fx * 0.75, this.z - fz * 0.75);
    // (halted on a slope he stands over his legs, his back nearer level than the hill: with his body laid along a steep
    // meadow and his hocks in the grass, a stand read as the start of a rear. At a walk and faster he takes the slope.)
    const stand = 0.55 + 0.45 * clamp(Math.abs(this.speed) / 2.5, 0, 1);
    this.pitch = damp(this.pitch, this.swimming ? SWIM.pitch : clamp(Math.atan2(hf - hb, 1.5), -0.5, 0.5) * stand, this.swimming ? 3 : 8, dt);
    // the stride: it goes by the ground he covered, not by the speed he was asked for
    const m = this.stride;
    const dist = Number.isNaN(this.lastX) ? 0 : Math.hypot(this.x - this.lastX, this.z - this.lastZ);
    this.lastX = this.x;
    this.lastZ = this.z;
    m.step({
      dt, x: this.x, y: this.y + this.air, z: this.z, yaw: this.yaw, speed: this.speed, dist, turn: this.yawRate,
      ground: this.heightAt, pitch: this.pitch, lean: a.turn, rear: a.rear, air: this.air > 0 || this.swim > 0.5, time: this.time,
    });
    // swimming, his feet are free and he paddles: the stroke laid over the step, on the stride clock (swim.ts)
    if (this.swim > 0.01) {
      const stroke = strokeAt(m, this.time);
      paddle(m, stroke, this.swim, this.x, this.y + this.air, this.z, this.yaw, this.pitch);
      // each fore stroke is heard where his chest is
      const k = Math.floor(stroke * 2);
      if (this.swimming && k !== this.lastStroke && !Number.isNaN(this.lastStroke)) {
        this.onStroke?.(this.x + Math.sin(this.yaw) * 0.9, this.y + RIDE_WATER.chest, this.z + Math.cos(this.yaw) * 0.9);
      }
      this.lastStroke = k;
    } else this.lastStroke = NaN;
    a.gait = m.number;
    a.phase = m.ridePhase;
    // hoof beats: the feet that came down this step
    this.beat = 0;
    const first = m.lead < 0 && m.gait >= 3 ? RH : LH;
    this.sinceFirst += dt;
    for (const e of m.events) {
      this.onFootfall?.(e);
      if (!e.down) continue;
      this.beat = Math.max(this.beat, e.landing ? 4 : e.gait >= 3 ? 3 : e.gait === 2 ? 2 : 1);
      this.hoof.set(e.x, e.y, e.z);
      if (e.foot === first) {
        this.strideRate = this.sinceFirst < 2 ? 1 / Math.max(this.sinceFirst, 0.2) : 0;
        this.sinceFirst = 0;
      }
    }
    if (this.sinceFirst > 2) this.strideRate = 0;
    // the body: the stride's pose, by the body's own joints; tack once he is yours
    const body = this.body;
    if (body.hasTack === this.wild) body.setTack(!this.wild);
    body.root.visible = this.visible;
    body.pose(m, { dt, x: this.x, y: this.y + this.air, z: this.z, yaw: this.yaw, pitch: this.pitch, head: a.head, lean: a.turn, rear: a.rear, time: this.time, speed: this.speed, idle: this.idle ?? undefined });
    // the reins run to the hands that hold them (the rider was posed before this, on the seat below)
    if (this.heldBy) body.holdReins(this.heldBy.human, this.heldBy.both);
  }

  /** World transform of the saddle: the seat on his back as he was last posed, carried to where he is now. */
  seat(pos: THREE.Vector3, quat: THREE.Quaternion): void {
    this.body.carry(this.x, this.y + this.air, this.z, this.yaw, this.pitch);
    this.body.seat(pos, quat);
  }

  /** World position of the head, for whistles and the first-person view. */
  headPos(out: THREE.Vector3): THREE.Vector3 {
    out.set(Math.sin(this.yaw) * 1.3, 1.75, Math.cos(this.yaw) * 1.3);
    out.x += this.x;
    out.y += this.y + this.air;
    out.z += this.z;
    return out;
  }
}
