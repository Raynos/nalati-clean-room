// Photo mode (order 4.7b): from the pause screen, a free lens, the hour, the screen hidden, a picture saved.
//
// The world stands still (the menus pause it). The lens turns round a point that starts at the rider and can be
// walked up to PHOTO.roam metres from him; it is kept out of rock, walls, trunks and the ground by a sphere cast from
// that point, as the riding camera is (src/core/camera.ts), and out of bodies (the rider, his horse, every foe and
// beast near) by the balls the game gives it each frame, so the lens assert (tools/gate/lens/assert.js) stays clean.
//
//   mouse: drag to turn, the wheel to come nearer or go back, WASD to walk the point, Q and E to lower and raise it
//   touch: one finger turns, two pinch nearer or back and drag the point
//   pad:   the right stick turns, the left walks the point, the triggers nearer and back, the shoulders lower and raise
// `script` drives it by rates (radians, metres a second) for a probe; a person never sets it.

import * as THREE from 'three';
import type { Physics } from '../core/physics.ts';
import { GROUP } from '../core/physics.ts';

export const PHOTO = {
  /** how far the point walks from where the rider stood */
  roam: 12,
  /** the lens's nearest and farthest from the point */
  near: 1.2,
  far: 14,
  /** how low and how high it looks (radians; up is positive) */
  pitchLo: -0.35,
  pitchHi: 1.35,
  /** the lens ball kept clear of things (the lens assert's is about 0.15 m) */
  clear: 0.32,
  /** turn speeds: radians a pixel dragged, radians a second at a full stick */
  drag: 0.0055,
  stick: 1.8,
  /** metres a second the point walks */
  walk: 4,
};

/** A body the lens keeps out of: a ball. */
export interface Ball {
  x: number;
  y: number;
  z: number;
  r: number;
}

export interface PhotoScript {
  yaw?: number;
  pitch?: number;
  dist?: number;
  /** the point walked: across and ahead of the view, metres a second */
  mx?: number;
  mz?: number;
  my?: number;
}

const _o = new THREE.Vector3();
const _c = new THREE.Vector3();

export class PhotoMode {
  active = false;
  yaw = 0;
  pitch = 0.2;
  dist = 4;
  /** the point the lens turns round, and where the rider stood */
  readonly at = new THREE.Vector3();
  private readonly home = new THREE.Vector3();
  /** the hour before photo mode, put back after */
  hourWas = 0;
  script: PhotoScript | null = null;
  private keys = new Set<string>();
  private drag: { id: number; x: number; y: number } | null = null;
  private touches = new Map<number, { x: number; y: number }>();
  private pinch = 0;
  private readonly off: Array<() => void> = [];

  private readonly el: HTMLElement;
  constructor(el: HTMLElement) {
    this.el = el;
  }

  /** Into photo mode from where the camera is, turning round the rider's head. */
  enter(cam: THREE.Camera, head: { x: number; y: number; z: number }, hour: number): void {
    this.active = true;
    this.hourWas = hour;
    this.home.set(head.x, head.y, head.z);
    this.at.copy(this.home);
    _o.copy(cam.position).sub(this.at);
    this.dist = THREE.MathUtils.clamp(_o.length(), PHOTO.near, PHOTO.far);
    this.yaw = Math.atan2(_o.x, _o.z);
    this.pitch = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(_o.y / Math.max(1e-6, _o.length()), -1, 1)), PHOTO.pitchLo, PHOTO.pitchHi);
    this.listen();
  }

  exit(): number {
    this.active = false;
    this.script = null;
    for (const f of this.off.splice(0)) f();
    this.keys.clear();
    this.touches.clear();
    this.drag = null;
    return this.hourWas;
  }

  private listen(): void {
    const on = <K extends keyof WindowEventMap>(t: EventTarget, type: K, f: (e: WindowEventMap[K]) => void, opts?: AddEventListenerOptions): void => {
      t.addEventListener(type, f as EventListener, opts);
      this.off.push(() => t.removeEventListener(type, f as EventListener, opts));
    };
    const el = this.el;
    on(window, 'keydown', (e) => this.keys.add(e.code));
    on(window, 'keyup', (e) => this.keys.delete(e.code));
    on(window, 'blur', () => this.keys.clear());
    on(el, 'wheel', (e) => {
      e.preventDefault();
      this.dist = THREE.MathUtils.clamp(this.dist * Math.exp(e.deltaY * 0.0012), PHOTO.near, PHOTO.far);
    }, { passive: false });
    on(el, 'pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    on(window, 'pointermove', (e) => {
      const d = this.drag;
      if (!d || d.id !== e.pointerId) return;
      this.turn(e.clientX - d.x, e.clientY - d.y);
      d.x = e.clientX;
      d.y = e.clientY;
    });
    on(window, 'pointerup', () => (this.drag = null));
    on(el, 'touchstart', (e) => {
      for (const t of Array.from(e.changedTouches)) this.touches.set(t.identifier, { x: t.clientX, y: t.clientY });
      this.pinch = this.spread();
    }, { passive: true });
    on(el, 'touchmove', (e) => {
      const before = [...this.touches.values()].map((p) => ({ ...p }));
      for (const t of Array.from(e.changedTouches)) if (this.touches.has(t.identifier)) this.touches.set(t.identifier, { x: t.clientX, y: t.clientY });
      const now = [...this.touches.values()];
      if (now.length === 1 && before.length === 1) this.turn(now[0].x - before[0].x, now[0].y - before[0].y);
      else if (now.length >= 2 && before.length >= 2) {
        const s = this.spread();
        if (this.pinch > 0 && s > 0) this.dist = THREE.MathUtils.clamp(this.dist * (this.pinch / s), PHOTO.near, PHOTO.far);
        this.pinch = s;
        // the two fingers' middle dragged walks the point across and ahead
        const mx = (now[0].x + now[1].x - before[0].x - before[1].x) / 2, my = (now[0].y + now[1].y - before[0].y - before[1].y) / 2;
        this.walk(-mx * 0.02, my * 0.02, 0);
      }
    }, { passive: true });
    const end = (e: TouchEvent): void => {
      for (const t of Array.from(e.changedTouches)) this.touches.delete(t.identifier);
      this.pinch = this.spread();
    };
    on(el, 'touchend', end, { passive: true });
    on(el, 'touchcancel', end, { passive: true });
  }

  private spread(): number {
    const p = [...this.touches.values()];
    return p.length >= 2 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0;
  }

  private turn(dx: number, dy: number): void {
    this.yaw -= dx * PHOTO.drag;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * PHOTO.drag, PHOTO.pitchLo, PHOTO.pitchHi);
  }

  /** the point walked across (x) and ahead (z) of the view, and up (y); held to its roam */
  private walk(x: number, z: number, y: number): void {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    // ahead is away from the lens: the view looks along -(sin yaw, cos yaw)
    this.at.x += c * x - s * z;
    this.at.z += -s * x - c * z;
    this.at.y += y;
    _o.copy(this.at).sub(this.home);
    const h = Math.hypot(_o.x, _o.z);
    if (h > PHOTO.roam) {
      this.at.x = this.home.x + (_o.x / h) * PHOTO.roam;
      this.at.z = this.home.z + (_o.z / h) * PHOTO.roam;
    }
  }

  /**
   * One frame: read the hands, place the lens. `ground` is the height under a place; `bodies` the balls the lens
   * keeps out of this frame.
   */
  update(dt: number, cam: THREE.PerspectiveCamera, physics: Physics | null, ground: (x: number, z: number) => number, bodies: readonly Ball[]): void {
    if (!this.active) return;
    const was = _c.copy(this.at);
    // the keys
    const k = this.keys;
    const ax = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0), az = (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0), ay = (k.has('KeyE') ? 1 : 0) - (k.has('KeyQ') ? 1 : 0);
    if (ax || az || ay) this.walk(ax * PHOTO.walk * dt, az * PHOTO.walk * dt, ay * PHOTO.walk * 0.5 * dt);
    if (k.has('ArrowLeft') || k.has('ArrowRight')) this.yaw += ((k.has('ArrowLeft') ? 1 : 0) - (k.has('ArrowRight') ? 1 : 0)) * PHOTO.stick * dt;
    if (k.has('ArrowUp') || k.has('ArrowDown')) this.pitch = THREE.MathUtils.clamp(this.pitch + ((k.has('ArrowUp') ? 1 : 0) - (k.has('ArrowDown') ? 1 : 0)) * PHOTO.stick * dt, PHOTO.pitchLo, PHOTO.pitchHi);
    // a pad, by the standard mapping
    const pad = typeof navigator !== 'undefined' && navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g && g.connected) : null;
    if (pad) {
      const dz = (v: number): number => (Math.abs(v) < 0.15 ? 0 : v);
      const [lx, ly, rx, ry] = [0, 1, 2, 3].map((i) => dz(pad.axes[i] ?? 0));
      this.yaw -= rx * PHOTO.stick * dt;
      this.pitch = THREE.MathUtils.clamp(this.pitch - ry * PHOTO.stick * dt, PHOTO.pitchLo, PHOTO.pitchHi);
      const b = (i: number): number => pad.buttons[i]?.value ?? 0;
      this.walk(lx * PHOTO.walk * dt, -ly * PHOTO.walk * dt, (b(5) - b(4)) * PHOTO.walk * 0.5 * dt);
      const z = b(6) - b(7);
      if (z) this.dist = THREE.MathUtils.clamp(this.dist * Math.exp(z * 1.2 * dt), PHOTO.near, PHOTO.far);
    }
    const sc = this.script;
    if (sc) {
      this.yaw += (sc.yaw ?? 0) * dt;
      this.pitch = THREE.MathUtils.clamp(this.pitch + (sc.pitch ?? 0) * dt, PHOTO.pitchLo, PHOTO.pitchHi);
      this.dist = THREE.MathUtils.clamp(this.dist + (sc.dist ?? 0) * dt, PHOTO.near, PHOTO.far);
      this.walk((sc.mx ?? 0) * dt, (sc.mz ?? 0) * dt, (sc.my ?? 0) * dt);
    }
    // the point stays on this side of rock and above the ground
    const solid = GROUP.TERRAIN | GROUP.STATIC | GROUP.DUNGEON | GROUP.TRUNK;
    _o.copy(this.at).sub(was);
    const step = _o.length();
    if (physics && step > 1e-6) {
      const hit = physics.sphereCast(was.x, was.y, was.z, _o.x / step, _o.y / step, _o.z / step, PHOTO.clear, step + 0.05, solid);
      if (hit < step + 0.05) this.at.copy(was).addScaledVector(_o, Math.max(0, hit - 0.05) / step);
    }
    const g = ground(this.at.x, this.at.z);
    this.at.y = THREE.MathUtils.clamp(this.at.y, g + 0.5, g + 8);
    // the lens: back from the point along the view, as far as nothing is in the way
    const cp = Math.cos(this.pitch);
    _o.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp);
    let d = this.dist;
    if (physics) {
      const hit = physics.sphereCast(this.at.x, this.at.y, this.at.z, _o.x, _o.y, _o.z, PHOTO.clear, d + 0.3, solid);
      d = Math.min(d, Math.max(0.3, hit - 0.12));
    }
    cam.position.copy(this.at).addScaledVector(_o, d);
    // out of every body: pushed out of each ball it is in, along the line from the ball's middle
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const b of bodies) {
        const dx = cam.position.x - b.x, dy = cam.position.y - b.y, dz = cam.position.z - b.z;
        const r = b.r + PHOTO.clear;
        const l = Math.hypot(dx, dy, dz);
        if (l >= r) continue;
        const ux = l > 1e-4 ? dx / l : _o.x, uy = l > 1e-4 ? dy / l : _o.y, uz = l > 1e-4 ? dz / l : _o.z;
        cam.position.set(b.x + ux * r, b.y + uy * r, b.z + uz * r);
        moved = true;
      }
      if (!moved) break;
    }
    const lo = ground(cam.position.x, cam.position.z) + 0.35;
    if (cam.position.y < lo) cam.position.y = lo;
    cam.lookAt(this.at);
    cam.updateMatrixWorld();
  }
}
