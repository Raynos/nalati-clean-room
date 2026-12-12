// The camera rig: third-person action camera on foot and in the saddle, and a
// first-person view whenever a ranged weapon is in hand. The switch between
// the two is one smooth, deliberate move, never a cut.

import * as THREE from 'three';
import type { Input } from './input.ts';
import type { Physics } from './physics.ts';
import { GROUP } from './physics.ts';
import { clamp, damp, lerp, smoothstep } from './math.ts';

export interface CameraTarget {
  /** Feet. */
  pos: THREE.Vector3;
  /** Eyes, world space (first person). */
  eye: THREE.Vector3;
  mounted: boolean;
  /** Heading the body is travelling, as a camera yaw. */
  travelYaw: number;
  /** Ground speed m/s. */
  speed: number;
  /** 0..1 of top speed, for the gallop FOV kick. */
  rush: number;
  /** Underground: tighter camera. */
  indoors: boolean;
}

const _d = new THREE.Vector3();
const _r = new THREE.Vector3();
const _p = new THREE.Vector3();
const _tp = new THREE.Vector3();
const _e = new THREE.Euler(0, 0, 0, 'YXZ');

export class CameraRig {
  readonly cam: THREE.PerspectiveCamera;
  /** Camera yaw: 0 looks north (-z); positive turns left. */
  yaw = 0;
  pitch = -0.1;
  /** 0 third person .. 1 first person (eased). */
  fp = 0;
  /** What the game wants: true while a ranged weapon is in hand. */
  wantFirst = false;
  /** 0..1 aim-down zoom. */
  aim = 0;
  wantAim = false;
  /** User zoom on the third-person distance. */
  zoom = 1;
  /** Trauma 0..1; shake is trauma squared. */
  trauma = 0;
  /** Extra pitch from recoil, radians; springs back. */
  recoil = 0;
  /** Cinematic override: when set, the rig eases to this pose. */
  cine: { pos: THREE.Vector3; look: THREE.Vector3; fov: number; blend: number } | null = null;
  private cineW = 0;
  private cineLast: { pos: THREE.Vector3; look: THREE.Vector3; fov: number; blend: number } | null = null;
  private dist = 5;
  private idle = 0;
  private fpRaw = 0;
  private eyeS = new THREE.Vector3();
  private eyeInit = false;
  private pivotY = 1.5;
  private lensShift = 0;
  private t = 0;
  private fovKick = 0;
  /** Seconds the transition takes. */
  switchTime = 0.34;
  groundAt: (x: number, z: number) => number = () => -1e9;

  constructor(cam: THREE.PerspectiveCamera) {
    this.cam = cam;
  }

  /** Unit forward on the ground plane. */
  forward(out: THREE.Vector3): THREE.Vector3 {
    return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }
  /** Full aim direction. */
  aimDir(out: THREE.Vector3): THREE.Vector3 {
    const cp = Math.cos(this.pitch + this.recoil);
    return out.set(-Math.sin(this.yaw) * cp, Math.sin(this.pitch + this.recoil), -Math.cos(this.yaw) * cp);
  }
  /** Yaw for a body (model faces +z) to face where the camera looks. */
  get bodyYaw(): number {
    return this.yaw + Math.PI;
  }
  shake(amount: number): void {
    this.trauma = Math.min(1, this.trauma + amount);
  }
  kick(pitch: number): void {
    this.recoil += pitch;
  }
  punchFov(deg: number): void {
    this.fovKick += deg;
  }

  update(dt: number, input: Input, tg: CameraTarget, physics: Physics | null): void {
    this.t += dt;
    const cam = this.cam;
    const portrait = cam.aspect < 1;

    // ---- look
    const lx = input.lookX;
    const ly = input.lookY;
    this.yaw -= lx;
    this.pitch += ly;
    if (lx !== 0 || ly !== 0) this.idle = 0;
    else this.idle += dt;
    const first = this.fp > 0.5;
    this.pitch = clamp(this.pitch, first ? -1.25 : -1.05, first ? 1.25 : 0.95);
    if (input.wheel) this.zoom = clamp(this.zoom + input.wheel * 0.08, 0.55, 1.7);
    // drift behind the direction of travel when the look thumb rests
    if (!first && this.idle > (tg.mounted ? 0.9 : 1.6) && tg.speed > 1.2) {
      let dy = tg.travelYaw - this.yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const rate = (tg.mounted ? 1.5 : 0.7) * smoothstep(1.2, 5, tg.speed) * (Math.abs(dy) > 2.6 ? 0 : 1);
      this.yaw += dy * (1 - Math.exp(-dt * rate));
      if (tg.mounted) this.pitch = damp(this.pitch, -0.12, 0.8, dt);
    }
    this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw));
    this.recoil = damp(this.recoil, 0, 9, dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.7);
    this.fovKick = damp(this.fovKick, 0, 7, dt);

    // ---- first/third blend
    this.fpRaw = clamp(this.fpRaw + ((this.wantFirst ? 1 : -1) * dt) / this.switchTime, 0, 1);
    this.fp = this.fpRaw * this.fpRaw * (3 - 2 * this.fpRaw);
    this.aim = damp(this.aim, this.wantAim && this.wantFirst ? 1 : 0, 14, dt);

    // ---- third-person pose
    const pitch = this.pitch + this.recoil;
    const cp = Math.cos(pitch);
    _d.set(-Math.sin(this.yaw) * cp, Math.sin(pitch), -Math.cos(this.yaw) * cp);
    _r.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const targetPivot = tg.mounted ? 2.25 : 1.5;
    this.pivotY = damp(this.pivotY, targetPivot, 6, dt);
    _p.set(tg.pos.x, tg.pos.y + this.pivotY, tg.pos.z);
    let want = (tg.mounted ? 6.4 : 4.5) * (portrait ? 1.22 : 1) * this.zoom * (tg.indoors ? 0.72 : 1);
    // looking up from below pulls in so the ground does not swallow the camera
    want *= lerp(1, 0.62, smoothstep(0.1, 0.9, pitch));
    const side = (portrait ? 0.32 : 0.62) * (tg.mounted ? 1.3 : 1);
    const rise = (portrait ? 0.95 : 0.42) * (tg.mounted ? 1.2 : 1);
    // collide
    let allowed = want;
    if (physics) {
      const hit = physics.sphereCast(_p.x, _p.y, _p.z, -_d.x, -_d.y, -_d.z, 0.26, want + 0.3, GROUP.TERRAIN | GROUP.STATIC | GROUP.DUNGEON);
      allowed = Math.min(want, Math.max(0.5, hit - 0.12));
    }
    if (allowed < this.dist) this.dist = allowed;
    else this.dist = Math.min(allowed, this.dist + dt * 7);
    const squeeze = clamp(this.dist / want, 0, 1);
    _tp.copy(_p).addScaledVector(_d, -this.dist).addScaledVector(_r, side * squeeze);
    _tp.y += rise * squeeze * Math.cos(pitch);
    const g = this.groundAt(_tp.x, _tp.z) + 0.3;
    if (!tg.indoors && _tp.y < g) _tp.y = g;

    // ---- first-person pose: a steadied head
    if (!this.eyeInit) {
      this.eyeS.copy(tg.eye);
      this.eyeInit = true;
    }
    // the eye rides the head exactly in the plane; only the bob is steadied
    this.eyeS.x = tg.eye.x;
    this.eyeS.z = tg.eye.z;
    this.eyeS.y += (tg.eye.y - this.eyeS.y) * (1 - Math.exp(-dt * 26));

    cam.position.lerpVectors(_tp, this.eyeS, this.fp);

    // ---- shake
    const sh = this.trauma * this.trauma;
    const t = this.t * 31;
    const sy = sh * 0.035 * (Math.sin(t * 1.3) + Math.sin(t * 2.7 + 1.1) * 0.5);
    const sx = sh * 0.03 * (Math.sin(t * 1.7 + 4.0) + Math.sin(t * 3.1) * 0.5);
    const sz = sh * 0.03 * Math.sin(t * 2.1 + 2.0);
    _e.set(pitch + sx, this.yaw + sy, sz);
    cam.quaternion.setFromEuler(_e);

    // ---- field of view
    const tpFov = (portrait ? 66 : 50) + tg.rush * (tg.mounted ? 11 : 4);
    const fpFov = lerp(portrait ? 74 : 60, portrait ? 52 : 40, this.aim);
    let fov = lerp(tpFov, fpFov, this.fp) + this.fovKick;

    // ---- cinematic override
    if (this.cine) this.cineLast = this.cine;
    const c = this.cineLast;
    const cw = this.cine ? this.cine.blend : 0;
    this.cineW = damp(this.cineW, cw, 4.5, dt);
    // ease, so the move starts and lands softly
    if (c && this.cineW > 0.001) {
      cam.position.lerp(c.pos, this.cineW);
      const q = cam.quaternion.clone();
      cam.lookAt(c.look);
      cam.quaternion.slerpQuaternions(q, cam.quaternion.clone(), this.cineW);
      fov = lerp(fov, c.fov, this.cineW);
    }
    // on a wide screen the hotbar sits under the rider: shift the lens so the whole figure, boots and
    // hooves included, stands clear above it (not in first person, where the centre is the aim, nor in staged shots)
    const shift = portrait ? 0 : 0.085 * (1 - this.fp) * (1 - this.cineW);
    if (Math.abs(shift - this.lensShift) > 0.0004 || (shift === 0 && this.lensShift !== 0)) {
      this.lensShift = shift;
      // setViewOffset sets aspect = fullWidth / fullHeight, so the full view is given the window's shape;
      // only the ratios of the view to the full view reach the projection, so a later resize keeps it true
      if (shift > 0) cam.setViewOffset(cam.aspect, 1, 0, shift, cam.aspect, 1);
      else cam.clearViewOffset();
    }
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
    input.lookScale = lerp(1, lerp(0.8, 0.42, this.aim), this.fp);
  }
}
