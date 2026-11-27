// The grey herons of Heron Marsh. They stand in the open shallows between the reed beds, stab at the water now
// and then, lift off on slow wings when a rider comes too near, circle the marsh and come down again when it is
// quiet. Scenery with manners: nothing here fights, drops loot or blocks the way.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { fbm, makeRng } from '../core/math.ts';
import { MeshBuilder, col, paintMaterial } from '../gfx/materials.ts';
import { MARSH, WATER_Y, marshAt, type Zone } from '../world/layout.ts';

const SIZE = 1.3;
const FLUSH_R = 13;
const SPEED = 9;
const STAND = 0;
const FLY = 1;
const LAND = 2;

const GREY = 0x9aa4b4;
const SLATE = 0x66718a;
const WHITE = 0xeceef0;
const BLACK = 0x20242c;
const BEAK = 0xe2a640;
const LEG = 0x8a8460;

interface Heron {
  root: THREE.Group;
  stand: THREE.Mesh;
  fly: THREE.Group;
  wl: THREE.Mesh;
  wr: THREE.Mesh;
  homeX: number;
  homeY: number;
  homeZ: number;
  homeYaw: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  state: number;
  /** Seconds in this state. */
  t: number;
  /** Next stab at the water (standing). */
  stab: number;
  phase: number;
  /** Orbit: radius, height above the water and sense. */
  rad: number;
  alt: number;
  dir: number;
  /** Seconds aloft before it will think of coming down. */
  air: number;
}

/** A round limb between two points. */
function limb(b: MeshBuilder, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r0: number, r1: number, c: THREE.Color, sides = 5): void {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const len = Math.hypot(dx, dy, dz);
  b.push().translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2).rotate(Math.acos(dy / len), Math.atan2(dx, dz), 0).add(new THREE.CylinderGeometry(r1, r0, len, sides, 1, false), c).pop();
}

function ball(b: MeshBuilder, x: number, y: number, z: number, sx: number, sy: number, sz: number, pitch: number, c: THREE.Color): void {
  b.push().translate(x, y, z).rotate(pitch, 0, 0).scale(sx, sy, sz).add(new THREE.SphereGeometry(1, 8, 6), c).pop();
}

/** Head, crest and bill at the end of a neck, looking along +z. */
function head(b: MeshBuilder, x: number, y: number, z: number): void {
  ball(b, x, y, z, 0.03, 0.03, 0.052, 0, col(WHITE));
  b.push().translate(x, y + 0.026, z - 0.07).rotate(0.28, 0, 0).add(new THREE.BoxGeometry(0.014, 0.012, 0.13), col(BLACK)).pop();
  b.push().translate(x, y - 0.006, z + 0.125).rotate(Math.PI / 2, 0, 0).add(new THREE.ConeGeometry(0.015, 0.17, 5), col(BEAK)).pop();
  for (const s of [1, -1]) b.push().translate(x + s * 0.027, y + 0.006, z + 0.022).add(new THREE.BoxGeometry(0.008, 0.012, 0.012), col(BLACK)).pop();
}

/** Standing: feet at the origin, the neck drawn up in its S, looking along +z. */
function standGeo(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  for (const s of [1, -1]) {
    limb(b, s * 0.045, 0, 0.0, s * 0.04, 0.3, 0.02, 0.011, 0.012, col(LEG));
    limb(b, s * 0.04, 0.3, 0.02, s * 0.045, 0.56, -0.02, 0.012, 0.018, col(LEG));
  }
  ball(b, 0, 0.64, 0, 0.105, 0.1, 0.2, -0.5, col(GREY));
  // folded wings: slate along the flanks and over the back, dark at the tips
  for (const s of [1, -1]) ball(b, s * 0.06, 0.63, -0.05, 0.06, 0.075, 0.2, -0.62, col(SLATE));
  b.push().translate(0, 0.5, -0.2).rotate(-0.9, 0, 0).add(new THREE.BoxGeometry(0.09, 0.02, 0.16), col(BLACK)).pop();
  // breast plumes, pale
  ball(b, 0, 0.66, 0.13, 0.07, 0.085, 0.07, -0.3, col(WHITE));
  const neck = col(0xdfe2e6);
  limb(b, 0, 0.72, 0.14, 0, 0.88, 0.22, 0.036, 0.027, neck);
  limb(b, 0, 0.88, 0.22, 0, 1.0, 0.15, 0.027, 0.023, neck);
  limb(b, 0, 1.0, 0.15, 0, 1.085, 0.19, 0.023, 0.022, neck);
  head(b, 0, 1.1, 0.215);
  return b.build();
}

/** Flying: the body's centre at the origin, neck folded back on the shoulders, legs trailing. */
function flyGeo(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  ball(b, 0, 0, 0, 0.1, 0.085, 0.23, 0, col(GREY));
  ball(b, 0, -0.01, 0.12, 0.075, 0.075, 0.1, 0, col(WHITE));
  const neck = col(0xdfe2e6);
  limb(b, 0, 0.02, 0.2, 0, 0.1, 0.25, 0.034, 0.026, neck);
  limb(b, 0, 0.1, 0.25, 0, 0.06, 0.34, 0.026, 0.023, neck);
  head(b, 0, 0.065, 0.37);
  for (const s of [1, -1]) limb(b, s * 0.03, -0.04, -0.18, s * 0.025, -0.06, -0.66, 0.014, 0.01, col(LEG));
  b.push().translate(0, 0.0, -0.27).add(new THREE.BoxGeometry(0.11, 0.02, 0.16), col(SLATE)).pop();
  return b.build();
}

/** One wing, reaching along +x from the shoulder at the origin (mirrored for the other side). */
function wingGeo(side: number): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const grey = col(GREY);
  const slate = col(SLATE);
  const dark = col(BLACK);
  // stations out along the wing: x, leading edge z, trailing edge z, lift of the arch
  const st: Array<[number, number, number, number]> = [
    [0.0, 0.14, -0.16, 0],
    [0.3, 0.17, -0.2, 0.035],
    [0.58, 0.13, -0.2, 0.03],
    [0.82, 0.06, -0.16, 0.0],
    [0.98, -0.02, -0.1, -0.03],
  ];
  let pl = -1;
  let pt = -1;
  for (let i = 0; i < st.length; i++) {
    const [x, lz, tz, up] = st[i];
    const l = b.vert(x * side, up, lz, 0, 1, 0, i < 3 ? grey : slate);
    const t = b.vert(x * side, up - 0.01, tz, 0, 1, 0, i < 2 ? slate : dark);
    if (pl >= 0) {
      if (side > 0) b.quad(pl, pt, t, l);
      else b.quad(pl, l, t, pt);
    }
    pl = l;
    pt = t;
  }
  return b.build();
}

export class Herons {
  readonly group = new THREE.Group();
  /** A heron took off here (wing clatter). */
  onFlush: ((x: number, y: number, z: number) => void) | null = null;
  private birds: Heron[] = [];
  private time = 0;

  constructor(engine: Engine, zone: Zone, count = 6) {
    const mat = paintMaterial({ wrap: 0.55, sheen: 0.25, brush: 0.08, brushScale: 2.5, doubleSide: true });
    const sg = standGeo();
    const fg = flyGeo();
    const wgl = wingGeo(-1);
    const wgr = wingGeo(1);
    const rng = makeRng(0x4e20);
    // standing places: open shallows between the reed beds (the reeds keep off where this noise runs low), well apart
    const spots: Array<{ x: number; z: number }> = [];
    for (let tries = 0; tries < 4000 && spots.length < count; tries++) {
      const x = MARSH.x + (rng() * 2 - 1) * MARSH.rx;
      const z = MARSH.z + (rng() * 2 - 1) * MARSH.rz;
      if (marshAt(x, z) < 0.75) continue;
      const depth = WATER_Y - zone.heightAt(x, z);
      if (depth < 0.06 || depth > 0.3) continue;
      if (fbm(x * 0.085 + 11, z * 0.085, 2, 73) > 0.4) continue;
      if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < 9)) continue;
      spots.push({ x, z });
    }
    for (const s of spots) {
      const root = new THREE.Group();
      root.scale.setScalar(SIZE);
      const stand = new THREE.Mesh(sg, mat);
      const fly = new THREE.Group();
      const body = new THREE.Mesh(fg, mat);
      const wl = new THREE.Mesh(wgl, mat);
      const wr = new THREE.Mesh(wgr, mat);
      wl.position.set(-0.07, 0.04, 0.05);
      wr.position.set(0.07, 0.04, 0.05);
      fly.add(body, wl, wr);
      fly.visible = false;
      root.add(stand, fly);
      this.group.add(root);
      engine.castShadow(stand);
      const y = zone.heightAt(s.x, s.z);
      const yaw = rng() * Math.PI * 2;
      this.birds.push({
        root, stand, fly, wl, wr,
        homeX: s.x, homeY: y, homeZ: s.z, homeYaw: yaw,
        x: s.x, y, z: s.z, yaw, state: STAND, t: rng() * 5, stab: 4 + rng() * 9, phase: rng() * 6.28,
        rad: 0, alt: 0, dir: 1, air: 0,
      });
    }
  }

  get count(): number {
    return this.birds.length;
  }

  /** Where each heron is and what it is doing (0 standing, 1 flying, 2 landing): for tests and debugging. */
  snapshot(): Array<{ x: number; y: number; z: number; state: number }> {
    return this.birds.map((h) => ({ x: h.x, y: h.y, z: h.z, state: h.state }));
  }

  update(dt: number, px: number, pz: number, hidden: boolean): void {
    this.group.visible = !hidden;
    if (hidden) return;
    this.time += dt;
    for (const h of this.birds) {
      h.t += dt;
      const near = Math.hypot(px - h.x, pz - h.z);
      if (h.state === STAND) {
        if (near < FLUSH_R) {
          h.state = FLY;
          h.t = 0;
          // away from whoever came, then round the marsh
          h.yaw = Math.atan2(h.x - px, h.z - pz) + (Math.sin(h.phase * 7) * 0.5);
          h.rad = 24 + (Math.sin(h.phase * 3) * 0.5 + 0.5) * 16;
          h.alt = 9 + (Math.sin(h.phase * 5) * 0.5 + 0.5) * 7;
          h.dir = Math.sin(h.phase * 11) > 0 ? 1 : -1;
          h.air = 20 + (Math.sin(h.phase * 13) * 0.5 + 0.5) * 12;
          h.y = h.homeY + 0.6 * SIZE;
          h.stand.visible = false;
          h.fly.visible = true;
          this.onFlush?.(h.x, h.y, h.z);
        } else {
          // the slow hunter: still, then a stab at the water
          h.stab -= dt;
          let pitch = 0;
          if (h.stab < 0) {
            const k = -h.stab / 0.7;
            pitch = Math.sin(Math.min(1, k) * Math.PI) * 0.85;
            if (k >= 1) h.stab = 5 + ((Math.sin(this.time * 1.3 + h.phase) * 0.5 + 0.5) * 10);
          }
          h.root.position.set(h.x, h.y, h.z);
          h.root.rotation.set(pitch, h.homeYaw + Math.sin(this.time * 0.23 + h.phase) * 0.25, 0, 'YXZ');
        }
        continue;
      }
      // in the air
      let flap = 2.6;
      let amp = 0.55;
      let climb = 0;
      let want = h.yaw;
      if (h.state === FLY) {
        const cx = h.x - MARSH.x;
        const cz = h.z - MARSH.z;
        const cr = Math.hypot(cx, cz) || 1;
        // follow the ring: along the tangent, corrected toward its radius
        const tang = Math.atan2(cx, cz) + h.dir * Math.PI / 2;
        const err = Math.max(-1, Math.min(1, (cr - h.rad) / 14));
        want = h.t < 1.3 ? h.yaw : tang + h.dir * err * 0.9;
        const top = WATER_Y + h.alt;
        climb = Math.max(-1.5, Math.min(h.t < 2 ? 4.2 : 2.4, (top - h.y) * 0.8));
        if (h.t < 2.2) {
          flap = 3.6;
          amp = 0.85;
        }
        const homeFar = Math.hypot(px - h.homeX, pz - h.homeZ);
        if (h.t > h.air && homeFar > FLUSH_R + 12) {
          h.state = LAND;
          h.t = 0;
        }
      } else {
        const dx = h.homeX - h.x;
        const dz = h.homeZ - h.z;
        const d = Math.hypot(dx, dz);
        want = Math.atan2(dx, dz);
        // down a long glide slope to the standing place, braking on spread wings at the last
        const aim = h.homeY + 0.62 * SIZE + Math.min(h.alt, d * 0.32);
        climb = Math.max(-3.2, Math.min(2, (aim - h.y) * 1.6));
        flap = d < 7 ? 3.4 : 1.2;
        amp = d < 7 ? 0.7 : 0.16;
        if (Math.hypot(px - h.homeX, pz - h.homeZ) < FLUSH_R) {
          // someone is standing where it meant to land: round again
          h.state = FLY;
          h.t = 2.3;
          h.air = h.t + 10;
        } else if (d < 0.8) {
          h.state = STAND;
          h.t = 0;
          h.x = h.homeX;
          h.y = h.homeY;
          h.z = h.homeZ;
          h.stab = 6;
          h.stand.visible = true;
          h.fly.visible = false;
          h.root.position.set(h.x, h.y, h.z);
          h.root.rotation.set(0, h.homeYaw, 0, 'YXZ');
          continue;
        }
      }
      let dy = want - h.yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const turn = Math.max(-1.3 * dt, Math.min(1.3 * dt, dy));
      h.yaw += turn;
      const landing = h.state === LAND ? Math.min(1, Math.hypot(h.homeX - h.x, h.homeZ - h.z) / 6) : 1;
      const sp = SPEED * (h.state === FLY && h.t < 1.5 ? 0.45 + h.t * 0.37 : 0.35 + 0.65 * landing);
      h.x += Math.sin(h.yaw) * sp * dt;
      h.z += Math.cos(h.yaw) * sp * dt;
      h.y += climb * dt;
      h.phase += dt * flap * Math.PI * 2;
      const beat = Math.sin(h.phase);
      h.wl.rotation.z = -(0.12 + beat * amp);
      h.wr.rotation.z = 0.12 + beat * amp;
      // the body rides the wingbeat, noses up on the climb and banks into the turn
      h.root.position.set(h.x, h.y - beat * 0.05 * amp, h.z);
      h.root.rotation.set(-Math.max(-0.5, Math.min(0.6, climb * 0.14)) - (1 - landing) * 0.5, h.yaw, -turn / Math.max(dt, 1e-3) * 0.35, 'YXZ');
    }
  }
}
