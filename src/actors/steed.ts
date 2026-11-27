// The rider's own horse: gaits, steering with a real turning circle, slope
// pitch, jumps, and the seat the rider is pinned to.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { clamp, damp, dampAngle, lerp, wrapAngle } from '../core/math.ts';
import { HORSE, QuadMesh, gaitForSpeed, newAnim, strideLength, trunkTransform, legDown, type CoatLook, type QuadAnim } from './quadruped.ts';

export const GAITS = { walk: 1.9, trot: 4.4, canter: 8.6, gallop: 14.8 };

const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _hq = new THREE.Quaternion();
const _e = new THREE.Euler(0, 0, 0, 'YXZ');

export class Steed {
  readonly quad: QuadMesh;
  /** The same horse without tack: what he looks like before he is yours. */
  readonly bare: QuadMesh;
  wild = false;
  readonly anim: QuadAnim = newAnim();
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
  stamina = 100;
  maxStamina = 100;
  /** Blown: ran his wind out and will not gallop again until some of it is back. */
  winded = false;
  /** Top speed multiplier from tack. */
  speedMul = 1;
  name = '';
  /** Set on the frame a hoof lands: 1 light .. 4 gallop beat; 0 otherwise. */
  beat = 0;
  /** Seconds of rearing left (mounting flourish, hard stops, fright). */
  rearT = 0;
  visible = true;
  private lastDown = [true, true, true, true];
  private heightAt: (x: number, z: number) => number;

  constructor(engine: Engine, heightAt: (x: number, z: number) => number, coat: CoatLook = { coat: 0x2a1c16, points: 0x0c0a09, white: 0.9 }) {
    this.heightAt = heightAt;
    this.quad = new QuadMesh(HORSE, 1, engine, { tack: true, seed: 7 });
    this.quad.count = 1;
    this.quad.setCoat(0, coat, 0.37);
    this.bare = new QuadMesh(HORSE, 1, engine, { seed: 7 });
    this.bare.count = 1;
    this.bare.setCoat(0, coat, 0.37);
    this.bare.mesh.visible = false;
  }

  get gait(): number {
    return gaitForSpeed(Math.abs(this.speed), GAITS.walk, GAITS.trot, GAITS.canter, GAITS.gallop);
  }
  get top(): number {
    return GAITS.gallop * this.speedMul;
  }

  /**
   * Ridden: steer toward `wantYaw` (world heading, model yaw convention) at
   * `throttle` 0..1 of `maxSpeed`. Returns the ground displacement wanted this
   * frame in out (x, z); the caller moves the shared physics body.
   */
  drive(dt: number, throttle: number, wantYaw: number, maxSpeed: number, out: THREE.Vector3): THREE.Vector3 {
    const sp = Math.abs(this.speed);
    const target = throttle * maxSpeed;
    let turn = 0;
    if (throttle > 0.02) {
      const d = wrapAngle(wantYaw - this.yaw);
      // a horse cannot spin at a gallop: the turning circle widens with speed
      const rate = lerp(3.0, 1.05, clamp(sp / GAITS.gallop, 0, 1));
      turn = clamp(d * 3.2, -rate, rate);
      // asked to go the other way at speed: check hard before coming round
      if (Math.abs(d) > 2.2 && sp > GAITS.trot) this.speed = damp(this.speed, GAITS.walk, 2.2, dt);
    }
    this.yawRate = damp(this.yawRate, turn, 9, dt);
    this.yaw = wrapAngle(this.yaw + this.yawRate * dt);
    const accel = target > this.speed ? lerp(6.5, 3.2, clamp(sp / GAITS.gallop, 0, 1)) : 9.5;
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
    this.x += Math.sin(this.yaw) * this.speed * dt;
    this.z += Math.cos(this.yaw) * this.speed * dt;
    this.y = this.heightAt(this.x, this.z);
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
    const g = this.gait;
    a.gait = damp(a.gait, g, 10, dt);
    a.phase += (dt * sp) / strideLength(HORSE, Math.max(1, g));
    a.turn = damp(a.turn, clamp(this.yawRate / 1.5, -1, 1), 6, dt);
    a.head = damp(a.head, grazing && sp < 0.1 ? -1 : sp > GAITS.canter ? 0.2 : 0.35, 2.5, dt);
    // jump arc
    if (this.air > 0) {
      this.vy -= 17 * dt;
      this.air += this.vy * dt;
      if (this.air <= 0) {
        this.air = 0;
        this.vy = 0;
        this.beat = 4;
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
    this.pitch = damp(this.pitch, clamp(Math.atan2(hf - hb, 1.5), -0.5, 0.5), 8, dt);
    // hoof beats
    this.beat = this.beat === 4 && this.air === 0 ? 4 : 0;
    if (sp > 0.4 && this.air === 0) {
      for (let i = 0; i < 4; i++) {
        const down = legDown(a, i);
        if (down && !this.lastDown[i]) this.beat = Math.max(this.beat, g > 2.6 ? 3 : g > 1.5 ? 2 : 1);
        this.lastDown[i] = down;
      }
    }
    const q = this.wild ? this.bare : this.quad;
    this.quad.mesh.visible = this.visible && !this.wild;
    this.bare.mesh.visible = this.visible && this.wild;
    q.place(0, this.x, this.y + this.air, this.z, this.yaw, 1, this.pitch);
    q.setAnim(0, a);
    q.commit();
  }

  /** World transform of the saddle. */
  seat(pos: THREE.Vector3, quat: THREE.Quaternion): void {
    _p.set(0, HORSE.seat[0], HORSE.seat[1]);
    trunkTransform(HORSE, this.anim, _p, _q);
    _e.set(-this.pitch, this.yaw, 0);
    _hq.setFromEuler(_e);
    pos.copy(_p).applyQuaternion(_hq);
    pos.x += this.x;
    pos.y += this.y + this.air;
    pos.z += this.z;
    quat.copy(_hq).multiply(_q);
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
