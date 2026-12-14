// What the sky-life simulation looks like: the golden eagle, rain and
// lightning, sheep, deer, ibex and marmots, and the flocks that burst out of
// the grass.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { clamp, damp } from '../core/math.ts';
import { G, globalUniforms } from '../gfx/globals.ts';
import { WIND_GLSL } from '../core/wind.ts';
import { MeshBuilder, col, paintMaterial } from '../gfx/materials.ts';
import { QuadMesh, WOLF, newAnim, type CoatLook, type QuadSpec } from '../actors/quadruped.ts';
import { DEER_COATS, SHEEP_COATS, deerCoat, loadBeastFiles, makeBeast, sheepCoat, type BeastBody, type BeastFiles } from '../actors/beast-body.ts';
import type { PeltCoat } from '../actors/pelt-material.ts';
import type { Birds, Eagle, Weather, Wildlife } from './skylife.ts';

type Ring = QuadSpec['spine'][number];

/** A new animal from the wolf's frame: taller or squatter, fatter or leaner, hooves, horns. */
function derive(name: string, tall: number, fat: number, leg: number, extra: Partial<QuadSpec>): QuadSpec {
  const ring = (r: Ring, f: number): Ring => ({ ...r, y: r.y * tall, rx: r.rx * f, ry: r.ry * f, ryb: r.ryb !== undefined ? r.ryb * f : undefined });
  const limb = (l: QuadSpec['front']): QuadSpec['front'] => ({
    x: l.x * (1 + (fat - 1) * 0.6),
    hip: [l.hip[0] * tall, l.hip[1]],
    knee: [l.knee[0] * tall, l.knee[1]],
    fet: [l.fet[0] * tall, l.fet[1]],
    hoof: [0, l.hoof[1]],
    r: [l.r[0] * leg, l.r[1] * leg, l.r[2] * leg, l.r[3] * leg, l.r[4] * leg * 0.8],
  });
  return {
    ...WOLF,
    name,
    spine: WOLF.spine.map((r) => ring(r, fat)),
    neck: WOLF.neck.map((r) => ring(r, 1 + (fat - 1) * 0.7)),
    head: WOLF.head.map((r) => ring(r, 1 + (fat - 1) * 0.3)),
    front: limb(WOLF.front),
    hind: limb(WOLF.hind),
    tail: { ...WOLF.tail, y: WOLF.tail.y * tall, kind: 'stub', len: 0.12, r: 0.05 },
    ears: { ...WOLF.ears, y: WOLF.ears.y * tall },
    seat: [WOLF.seat[0] * tall, 0],
    stride: [WOLF.stride[0] * tall, WOLF.stride[1] * tall, WOLF.stride[2] * tall, WOLF.stride[3] * tall],
    paw: false,
    ...extra,
  };
}

const KINDS: { spec: QuadSpec; cap: number; scale: number; coats: CoatLook[]; graze: boolean }[] = [
  { spec: derive('sheep', 0.92, 1.5, 0.8, { pattern: 3, belly: 1.1 }), cap: 34, scale: 0.98, graze: true, coats: [{ coat: 0xe9e3d2, points: 0x2a2622, white: 0 }, { coat: 0xd9d0bc, points: 0x3a3028, white: 0 }, { coat: 0x4a4038, points: 0x1a1614, white: 0 }] },
  { spec: derive('deer', 1.5, 1.08, 0.72, { horns: 'antler', belly: 1.5 }), cap: 16, scale: 1.2, graze: true, coats: [{ coat: 0xa9784c, points: 0x4a3424, white: 0 }, { coat: 0x94683e, points: 0x3a2a1e, white: 0 }] },
  { spec: derive('ibex', 1.22, 1.32, 0.95, { horns: 'ibex', belly: 1.3 }), cap: 14, scale: 1.12, graze: true, coats: [{ coat: 0x8a7860, points: 0x2e2620, white: 0 }, { coat: 0x75654f, points: 0x241e1a, white: 0 }] },
  { spec: derive('marmot', 0.62, 1.55, 1.2, { belly: 1.25, tail: { ...WOLF.tail, y: WOLF.tail.y * 0.62, kind: 'bushy', len: 0.3, r: 0.07 } }), cap: 18, scale: 0.42, graze: false, coats: [{ coat: 0xb48c54, points: 0x5a4028, white: 0 }] },
];

const HALF_SPAN = 1.0;
const lead = (t: number): number => 0.13 - 0.04 * t - 0.1 * t * t;
const chord = (t: number): number => 0.4 - 0.08 * t;
const WRIST = 0.45;
const HAND_END = 0.78;

/** One part of a wing as a cambered sheet of feathers; `ox, oz` is its pivot. */
function wingSheet(side: number, s0: number, s1: number, strips: number, ox: number, oz: number, fingers: boolean): THREE.BufferGeometry {
  const w = new MeshBuilder();
  const rows = [0, 0.18, 0.46, 1];
  const camber = [0, 0.03, 0.028, 0];
  const nz = [0.6, 0.1, -0.08, -0.25];
  const tint = [0x5c4026, 0x74522e, 0x3a2818, 0x1c140e];
  const idx: number[][] = [];
  for (let i = 0; i <= strips; i++) {
    const t = s0 + ((s1 - s0) * i) / strips;
    const col0: number[] = [];
    for (let r = 0; r < rows.length; r++) {
      // trailing edge scalloped feather by feather; a pale patch at the base of the primaries
      const scallop = r === 3 ? (i % 2 ? -0.022 : 0.012) : 0;
      const pale = fingers && r === 2 && i < strips;
      const c = col(pale ? 0x9a8466 : tint[r], (r === 2 && i % 2 ? 0.86 : 1) * (1.08 - t * 0.2));
      const l = Math.hypot(nz[r], 1);
      col0.push(w.vert(side * t * HALF_SPAN - ox, camber[r] * (1 - t * 0.5), lead(t) - chord(t) * rows[r] + scallop - oz, 0, 1 / l, nz[r] / l, c));
    }
    idx.push(col0);
  }
  for (let i = 0; i < strips; i++) {
    for (let r = 0; r < rows.length - 1; r++) {
      const a = idx[i][r];
      const b = idx[i + 1][r];
      const c = idx[i + 1][r + 1];
      const d = idx[i][r + 1];
      if (side > 0) w.quad(a, b, c, d);
      else w.quad(a, d, c, b);
    }
  }
  if (fingers) {
    // the primaries: six separate fingers, the leading ones swept forward and curled up at the tip
    const dark = col(0x18110b);
    const root = col(0x2a1e14);
    for (let f = 0; f < 6; f++) {
      const cf = 0.07 + f * 0.165;
      const zb = lead(s1) - chord(s1) * cf;
      const xb = side * s1 * HALF_SPAN - ox;
      // fanned from just ahead of the span line to well swept back
      const th = -0.15 + f * 0.22;
      const len = 0.28 - f * 0.02;
      const xt = xb + side * len * Math.cos(th);
      const zt = zb - len * Math.sin(th);
      const yt = 0.05 - f * 0.008;
      const a = w.vert(xb, 0.012, zb + 0.034 - oz, 0, 1, 0, root);
      const b = w.vert(xt, yt, zt + 0.015 - oz, 0, 1, 0, dark);
      const c = w.vert(xt, yt, zt - 0.015 - oz, 0, 1, 0, dark);
      const d = w.vert(xb, 0.012, zb - 0.034 - oz, 0, 1, 0, root);
      if (side > 0) w.quad(a, b, c, d);
      else w.quad(a, d, c, b);
    }
  }
  return w.build();
}

interface EagleModel {
  root: THREE.Group;
  arms: THREE.Group[];
  hands: THREE.Group[];
  feet: THREE.Mesh;
  meshes: THREE.Mesh[];
}

/** The golden eagle, beak to +z: lofted body with a golden nape, two-part wings, banded tail, yellow feet. */
function buildEagle(mat: THREE.Material): EagleModel {
  const b = new MeshBuilder();
  const N = 9;
  const SEC = [
    [-0.26, 0.0, 0.03, 0.025, 0],
    [-0.16, 0.0, 0.08, 0.066, 0],
    [-0.02, 0.0, 0.112, 0.097, 0],
    [0.1, 0.012, 0.106, 0.093, 0.12],
    [0.19, 0.036, 0.07, 0.068, 0.7],
    [0.25, 0.052, 0.061, 0.063, 1],
    [0.3, 0.05, 0.042, 0.046, 0.92],
    [0.328, 0.042, 0.014, 0.018, 0.9],
  ];
  const dark = col(0x3a2616);
  const gold = col(0xc48e40);
  const rings: number[][] = [];
  for (const [z, y, rx, ry, g] of SEC) {
    const ring: number[] = [];
    for (let j = 0; j < N; j++) {
      const a = (j / N) * Math.PI * 2;
      const c = dark.clone().lerp(gold, g).multiplyScalar(Math.sin(a) < -0.3 ? 1.18 : 1);
      ring.push(b.vert(Math.cos(a) * rx, y + Math.sin(a) * ry, z, Math.cos(a), Math.sin(a), 0, c));
    }
    rings.push(ring);
  }
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < N; j++) {
      const k = (j + 1) % N;
      b.quad(rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]);
    }
  }
  // hooked beak: yellow cere, dark tip curling down; dark eyes under a heavy brow
  b.push().translate(0, 0.04, 0.338).rotate(Math.PI / 2 + 0.25, 0, 0).add(new THREE.ConeGeometry(0.024, 0.05, 6), col(0xe6bc3a)).pop();
  b.push().translate(0, 0.028, 0.362).rotate(Math.PI / 2 + 0.95, 0, 0).add(new THREE.ConeGeometry(0.013, 0.04, 5), col(0x2a2420)).pop();
  const ico = new THREE.IcosahedronGeometry(1, 0);
  for (const sx of [-1, 1]) {
    b.push().translate(sx * 0.044, 0.066, 0.282).scale(0.011, 0.011, 0.011).add(ico, col(0x140e0a)).pop();
    b.push().translate(sx * 0.04, 0.08, 0.28).scale(0.02, 0.008, 0.03).add(ico, col(0xa87a36)).pop();
  }
  // the tail: a fan of pale feathers with a dark band at the tip
  const pale = col(0xdccfb4);
  const band = col(0x1e1610);
  for (let k = -3; k <= 3; k++) {
    const a0 = (k - 0.5) * 0.15;
    const a1 = (k + 0.5) * 0.15;
    const at = (r: number, a: number, c: THREE.Color): number => b.vert(Math.sin(a) * r, -0.005 - r * 0.02 + Math.abs(k) * 0.004, -0.2 - Math.cos(a) * r, 0, 1, 0, c);
    const v0 = at(0.03, a0, pale);
    const v1 = at(0.03, a1, pale);
    const m0 = at(0.2, a0, pale);
    const m1 = at(0.2, a1, pale);
    const n0 = at(0.2, a0, band);
    const n1 = at(0.2, a1, band);
    const t0 = at(0.33, a0 * 0.96, band);
    const t1 = at(0.33, a1 * 0.96, band);
    b.quad(v0, m0, m1, v1);
    b.quad(n0, t0, t1, n1);
  }
  const body = new THREE.Mesh(b.build(), mat);

  // feathered legs and yellow feet, on their own pivot so they swing forward for the strike
  const f = new MeshBuilder();
  for (const sx of [-1, 1]) {
    f.push().translate(sx * 0.045, -0.05, 0).rotate(Math.PI, 0, 0).add(new THREE.ConeGeometry(0.04, 0.12, 6), col(0x4a321e)).pop();
    for (let t = -1; t <= 1; t++) {
      f.push().translate(sx * 0.045 + t * 0.016, -0.118, 0.022).rotate(Math.PI / 2 + 0.5, t * 0.45, 0).add(new THREE.ConeGeometry(0.009, 0.062, 4), col(0xe2b030)).pop();
    }
    f.push().translate(sx * 0.045, -0.118, -0.02).rotate(-Math.PI / 2 - 0.5, 0, 0).add(new THREE.ConeGeometry(0.009, 0.045, 4), col(0xe2b030)).pop();
  }
  const feet = new THREE.Mesh(f.build(), mat);
  feet.position.set(0, -0.045, 0.0);

  const root = new THREE.Group();
  root.add(body, feet);
  const arms: THREE.Group[] = [];
  const hands: THREE.Group[] = [];
  const meshes: THREE.Mesh[] = [body, feet];
  const wz = lead(WRIST) - chord(WRIST) * 0.25;
  for (const side of [1, -1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.06, 0.035, 0.03);
    arm.rotation.order = 'YZX';
    const am = new THREE.Mesh(wingSheet(side, 0, WRIST, 5, 0, 0, false), mat);
    const hand = new THREE.Group();
    hand.position.set(side * WRIST * HALF_SPAN, 0, wz);
    hand.rotation.order = 'YZX';
    const hm = new THREE.Mesh(wingSheet(side, WRIST, HAND_END, 4, side * WRIST * HALF_SPAN, wz, true), mat);
    hand.add(hm);
    arm.add(am, hand);
    root.add(arm);
    arms.push(arm);
    hands.push(hand);
    meshes.push(am, hm);
  }
  return { root, arms, hands, feet, meshes };
}

/** The sheep's frame (lost lambs use it too). */
export const SHEEP: QuadSpec = KINDS[0].spec;

/** a wild beast's number for its coat */
const coatSeed = (i: number): number => i * 0.173 + 0.5;

interface Near {
  cap: number;
  take: number;
  leave: number;
}
/** A kind of the valley's wild beasts that wears a body near the lens. */
interface Worn {
  /** the body's file: public/bodies/<file>.glb */
  file: string;
  desktop: Near;
  phone: Near;
  /** one beast's coat by its number; its size beside the body's own; whether it wears the kind's crown (a stag's antlers) */
  coat: (i: number) => PeltCoat;
  size: (i: number) => number;
  crown: (i: number) => boolean;
}
/**
 * The valley's sheep and deer near the lens wear their kind's own body (beast-body.ts: the coat, the ears, their own
 * gaits and grazing). One that comes inside `take` m of the lens is given one of `cap` bodies and keeps it until it
 * is `leave` m off; past that it is V1's block in the same coat. Inside `take` a block is never drawn (seen near,
 * V1's block is a smooth lump a quarter again the beast's size): while the body's files are on their way, and when
 * every body is on a nearer beast, it is not drawn. The phone has fewer bodies and nearer (and draws them at the
 * middle level: beast-body.ts).
 *
 * Sheep: the desktop's cap is the camp's flock of 18, so the fold is whole.
 * Deer: there are fifteen in the valley and they are seen from far off (they bolt at 32 m), so the desktop gives
 * every one in sight a body. One in three is a stag; the rest are hinds: the stag's body, smaller, without antlers.
 */
const WORN: (Worn | null)[] = [
  { file: 'sheep', desktop: { cap: 18, take: 70, leave: 80 }, phone: { cap: 5, take: 32, leave: 40 }, coat: (i) => sheepCoat(coatSeed(i)), size: () => 1, crown: () => true },
  { file: 'deer', desktop: { cap: 15, take: 150, leave: 162 }, phone: { cap: 6, take: 44, leave: 52 }, coat: (i) => deerCoat(coatSeed(i)), size: (i) => (i % 3 === 0 ? 1.06 : 0.92), crown: (i) => i % 3 === 0 },
  null,
  null,
];
/** every coat of the bodies', as V1's block wears it */
const BLOCKS = new Map<PeltCoat, CoatLook>([...Object.values(SHEEP_COATS), ...Object.values(DEER_COATS)].map((f) => [f, { coat: f.coat, points: f.points, white: 0 }]));

/** One kind's bodies, and which beast wears each. */
class Bodies {
  readonly bodies: BeastBody[] = [];
  /** which beast has each body (-1 none), and which body each beast has */
  private owner: number[] = [];
  private of: Int16Array;
  private seen: boolean[] = [];
  /** how far each body's beast is from the lens */
  private dist: number[] = [];
  private files: BeastFiles | null = null;
  private asked = false;
  private failed = false;
  private worn: Worn;
  private engine: Engine;
  private group: THREE.Group;

  constructor(worn: Worn, beasts: number, engine: Engine, group: THREE.Group) {
    this.worn = worn;
    this.engine = engine;
    this.group = group;
    this.of = new Int16Array(beasts).fill(-1);
  }

  /** the body's files have come (or will not) */
  get ready(): boolean {
    return !!this.files || this.failed;
  }

  /** Fetch the body's files (public/bodies/<file>.glb, its levels and maps), once. */
  fetch(): void {
    if (this.asked) return;
    this.asked = true;
    try {
      loadBeastFiles(this.worn.file).then((f) => (this.files = f), () => (this.failed = true));
    } catch {
      // (no page to fetch from)
      this.failed = true;
    }
  }

  /** V1's block in a beast's own coat */
  block(i: number, or: CoatLook): CoatLook {
    return BLOCKS.get(this.worn.coat(i)) ?? or;
  }

  /** how big a beast's body is beside the file's own */
  size(i: number): number {
    return this.worn.size(i);
  }

  /** The body a wild beast wears this frame, if it has or may take one; null and it is drawn as V1's block; false
   * and it is not drawn (inside the bodies' range with every body on a nearer beast). */
  take(i: number, d: number): BeastBody | null | false {
    const R = this.worn[this.engine.quality.tier];
    let b = this.of[i];
    if (b >= 0 && d > R.leave) {
      this.of[i] = -1;
      this.owner[b] = -1;
      this.bodies[b].root.visible = false;
      return null;
    }
    if (b < 0) {
      if (d > R.take) return null;
      // (a body that will never come leaves the block, not a gap)
      if (!this.files) return this.failed ? null : false;
      b = this.owner.indexOf(-1);
      if (b < 0 && this.bodies.length >= R.cap) {
        // every body is taken: the nearest beasts have them, so one further off than this gives its up (and is
        // not drawn from the next frame); a metre's grace keeps two at one distance from trading every frame
        let far = 0;
        for (let k = 1; k < this.bodies.length; k++) if (this.dist[k] > this.dist[far]) far = k;
        if (this.dist[far] < d + 1) return false;
        this.of[this.owner[far]] = -1;
        b = far;
      } else if (b < 0) {
        b = this.bodies.length;
        const body = makeBeast(this.files, this.engine, this.worn.coat(i), coatSeed(i));
        this.bodies.push(body);
        this.owner.push(-1);
        this.seen.push(false);
        this.dist.push(0);
        this.group.add(body.root);
      }
      this.bodies[b].setCoat(this.worn.coat(i));
      this.bodies[b].setCrown(this.worn.crown(i));
      this.owner[b] = i;
      this.of[i] = b;
    }
    this.seen[b] = true;
    this.dist[b] = d;
    return this.bodies[b];
  }

  /** After a frame's beasts: a body whose beast was not drawn (gone, or out of sight's range) is put back. */
  sweep(): void {
    for (let b = 0; b < this.bodies.length; b++) {
      if (!this.seen[b] && this.owner[b] >= 0) {
        this.of[this.owner[b]] = -1;
        this.owner[b] = -1;
        this.bodies[b].root.visible = false;
      }
      this.seen[b] = false;
    }
  }
}

const RAIN = 4400;
const BOX = new THREE.Vector3(26, 18, 26);

export class SkyViews {
  readonly group = new THREE.Group();
  private eagle: Eagle;
  private weather: Weather;
  private wild: Wildlife;
  private birds: Birds;
  private heightAt: (x: number, z: number) => number;
  private bird: EagleModel;
  private beat = 0;
  private fold = 0;
  private perch = 1;
  private pools: QuadMesh[] = [];
  private phase: Float32Array;
  private head: Float32Array;
  private anim = newAnim();
  private engine: Engine;
  /** the bodies of each kind that wears one (WORN), by the critter's kind */
  private worn: (Bodies | null)[];
  /** where the rider was first seen, and whether he has left it: the bodies are not asked for until he has (the title waits for nothing) */
  private home: { x: number; z: number } | null = null;
  private away = false;
  private flock: THREE.InstancedMesh;
  private flockFlap: THREE.InstancedBufferAttribute;
  private rain: THREE.LineSegments;
  private rainMat: THREE.ShaderMaterial;
  private readonly rainWind = { x: 0, z: 0 };
  private bolts: { mesh: THREE.Mesh; ring: THREE.Mesh; seed: number }[] = [];
  private boltMat: THREE.ShaderMaterial;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private s = new THREE.Vector3(1, 1, 1);
  private p = new THREE.Vector3();
  private time = 0;

  constructor(engine: Engine, eagle: Eagle, weather: Weather, wild: Wildlife, birds: Birds, heightAt: (x: number, z: number) => number) {
    this.eagle = eagle;
    this.weather = weather;
    this.wild = wild;
    this.birds = birds;
    this.heightAt = heightAt;
    this.engine = engine;
    this.worn = WORN.map((w) => (w ? new Bodies(w, wild.critters.cap, engine, this.group) : null));

    // ---- the eagle
    const feather = paintMaterial({ wrap: 0.55, sheen: 0.4, brush: 0.3, brushScale: 5, doubleSide: true });
    this.bird = buildEagle(feather);
    this.bird.root.visible = false;
    // (on the phone the body and the inner wings cast, not the feet and the wing tips: three draws, the load lane)
    const phone = engine.quality.tier === 'phone';
    for (const m of this.bird.meshes) {
      m.frustumCulled = false;
      if (!phone || m === this.bird.meshes[0] || this.bird.arms.some((a) => a === m.parent)) engine.castShadow(m);
    }
    this.group.add(this.bird.root);

    // ---- wildlife
    const C = wild.critters;
    this.phase = new Float32Array(C.cap);
    this.head = new Float32Array(C.cap);
    for (const k of KINDS) {
      const q = new QuadMesh(k.spec, k.cap, engine, { seed: 3 });
      this.pools.push(q);
      this.group.add(q.mesh);
    }

    // ---- flocks: one small dark bird, many times
    const fb = new MeshBuilder();
    const dark = col(0x2a2622);
    {
      const a = fb.vert(0, 0, 0.12, 0, 1, 0, dark, 0, 0);
      const c = fb.vert(0, 0, -0.14, 0, 1, 0, dark, 0, 0);
      for (const sgn of [-1, 1]) {
        const tip = fb.vert(sgn * 0.3, 0, -0.04, 0, 1, 0, col(0x4a443c), 1, 0);
        const mid = fb.vert(sgn * 0.02, 0, 0.02, 0, 1, 0, dark, 0, 0);
        fb.tri(mid, tip, c);
        fb.tri(a, mid, c);
      }
    }
    const fgeo = fb.build();
    this.flockFlap = new THREE.InstancedBufferAttribute(new Float32Array(birds.n), 1);
    this.flockFlap.setUsage(THREE.DynamicDrawUsage);
    fgeo.setAttribute('aFlap', this.flockFlap);
    const fmat = new THREE.ShaderMaterial({
      uniforms: { ...globalUniforms() },
      vertexShader: /* glsl */ `
        attribute vec3 aColor; attribute vec2 aData; attribute float aFlap;
        uniform float uTime;
        varying vec3 vColor; varying vec3 vWorld;
        void main() {
          vec3 p = position;
          // wings beat: tips swing through the body line
          p.y += aData.x * sin(uTime * 17.0 + float(gl_InstanceID) * 1.7) * 0.2 * aFlap + aData.x * (1.0 - aFlap) * 0.05;
          vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);
          vWorld = wp.xyz; vColor = aColor;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform vec3 uAmbSky; uniform vec3 uSunColor; uniform vec3 uFogColor; uniform vec4 uFog; uniform vec3 uCamPos;
        varying vec3 vColor; varying vec3 vWorld;
        void main() {
          vec3 c = vColor * (uAmbSky * 1.2 + uSunColor * 0.5);
          float f = 1.0 - exp(-length(vWorld - uCamPos) * uFog.x);
          gl_FragColor = vec4(mix(c, uFogColor, f * uFog.w), 1.0);
        }`,
      side: THREE.DoubleSide,
    });
    this.flock = new THREE.InstancedMesh(fgeo, fmat, birds.n);
    this.flock.frustumCulled = false;
    this.flock.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.group.add(this.flock);

    // ---- rain: streaks in a box that travels with the camera. (Gate 4, B11: it was white strokes of one length laid
    // over the frame at one angle, near and far, like scratches on the glass.) Each drop now leans by the one wind
    // where it falls, so a gust front crossing the grass lays the rain over with it; each has its own speed and so
    // its own streak, a few are bright and most are faint; those within a stride of the lens are gone (they would be
    // a blur); every third drop falls in a box twice as wide and half again as tall, so the rain goes on into the
    // distance, finer and fainter; and it takes the colour of the storm's air, not a fixed white. (No draw added.)
    const base = new Float32Array(RAIN * 2 * 3);
    const end = new Float32Array(RAIN * 2 * 2);
    for (let i = 0; i < RAIN; i++) {
      const x = Math.random() * BOX.x;
      const y = Math.random() * BOX.y;
      const z = Math.random() * BOX.z;
      base.set([x, y, z, x, y, z], i * 6);
      const far = i % 3 === 2 ? 1 : 0;
      end.set([0, far, 1, far], i * 4);
    }
    const rgeo = new THREE.BufferGeometry();
    rgeo.setAttribute('position', new THREE.BufferAttribute(base, 3));
    rgeo.setAttribute('aEnd', new THREE.BufferAttribute(end, 2));
    const RG = globalUniforms();
    this.rainMat = new THREE.ShaderMaterial({
      uniforms: { uTime: RG.uTime, uCamPos: RG.uCamPos, uWind: RG.uWind, uWindT: RG.uWindT, uFogColor: RG.uFogColor, uBox: { value: BOX }, uFall: { value: new THREE.Vector3(0, -19, 0) }, uFallOff: { value: new THREE.Vector3() }, uRain: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute vec2 aEnd;
        uniform float uTime; uniform vec3 uCamPos; uniform vec3 uBox; uniform vec3 uFall; uniform vec3 uFallOff;
        ${WIND_GLSL}
        varying float vA;
        void main() {
          // the drops fall at about 19 m/s and drift with the one wind where you stand (uFall); uFallOff is how far
          // they have come; the far third wrap in a box 2 x 1.5 x 2 the size
          vec3 box = uBox * mix(vec3(1.0), vec3(2.0, 1.5, 2.0), aEnd.y);
          vec3 p = position * (box / uBox) + uFallOff;
          p = mod(p - uCamPos + box * 0.5, box) - box * 0.5 + uCamPos;
          float r1 = fract(position.x * 3.7 + position.z * 1.3), r2 = fract(position.y * 5.3 + position.x * 0.7);
          float sp = 0.82 + 0.36 * r1;
          vec2 w = windAt(p.xz) * 1.14 + (vec2(r2, fract(r1 * 7.0)) - 0.5) * 1.6;
          vec3 fall = vec3(w.x, -19.0 * sp, w.y);
          // the streak is how far it falls in a sixtieth and a half of a second, the far ones drawn a little longer
          p += normalize(fall) * aEnd.x * length(fall) * (0.04 + 0.025 * r2) * (1.0 + 0.4 * aEnd.y);
          float d = distance(p, uCamPos);
          float bright = 0.45 + 0.55 * pow(r2, 2.0);
          vA = (1.0 - aEnd.x * 0.7) * bright * smoothstep(0.7, 2.2, d) * mix(1.0, 0.7, aEnd.y) * (1.0 - smoothstep(18.0, 34.0, d) * 0.4);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform float uRain; uniform vec3 uFogColor; varying float vA;
        void main() { gl_FragColor = vec4(mix(uFogColor, vec3(0.8, 0.86, 0.96), 0.55) * 1.3, min(1.0, uRain * 0.85 * vA)); }`,
      transparent: true,
      depthWrite: false,
    });
    this.rain = new THREE.LineSegments(rgeo, this.rainMat);
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    this.group.add(this.rain);

    // ---- lightning: a forked ribbon of light and the ring on the ground that warns of it
    this.boltMat = new THREE.ShaderMaterial({
      uniforms: { uTime: globalUniforms().uTime },
      vertexShader: /* glsl */ `attribute vec2 aData; varying float vE; void main() { vE = aData.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `precision highp float; varying float vE; void main() { float a = 1.0 - abs(vE); gl_FragColor = vec4(vec3(0.75, 0.86, 1.0) * (2.0 + 9.0 * a * a), 1.0); }`,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ringMat = new THREE.ShaderMaterial({
      uniforms: { uTime: globalUniforms().uTime, uFill: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); mv.z += 0.8; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */ `
        precision highp float; uniform float uTime; uniform float uFill; varying vec2 vUv;
        void main() {
          float r = length(vUv - 0.5) * 2.0;
          float edge = smoothstep(0.86, 0.95, r) * (1.0 - smoothstep(0.97, 1.0, r));
          float fill = (1.0 - smoothstep(uFill - 0.04, uFill, r)) * 0.4;
          float a = (edge + fill) * (0.7 + 0.3 * sin(uTime * 22.0));
          gl_FragColor = vec4(vec3(0.6, 0.8, 1.0) * a * 2.2, a);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    for (let i = 0; i < 4; i++) {
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.boltMat);
      mesh.frustumCulled = false;
      mesh.visible = false;
      const ring = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4).rotateX(-Math.PI / 2), ringMat.clone());
      ring.visible = false;
      this.bolts.push({ mesh, ring, seed: -1 });
      this.group.add(mesh, ring);
    }
  }

  /** A jagged ribbon from the cloud to the ground, with one fork. */
  private forge(mesh: THREE.Mesh, x: number, y: number, z: number, seed: number): void {
    const b = new MeshBuilder();
    let s = seed * 9301 + 49297;
    const rnd = (): number => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    const strand = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, w: number, n: number): void => {
      let px = x0;
      let py = y0;
      let pz = z0;
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        const j = 2.2 + (1 - t) * 2.6;
        const nx = x0 + (x1 - x0) * t + (i < n ? (rnd() - 0.5) * j : 0);
        const ny = y0 + (y1 - y0) * t;
        const nz = z0 + (z1 - z0) * t + (i < n ? (rnd() - 0.5) * j : 0);
        for (const [ox, oz] of [[w, 0], [0, w]]) {
          const a = b.vert(px - ox, py, pz - oz, 0, 1, 0, [1, 1, 1], -1);
          const c = b.vert(px + ox, py, pz + oz, 0, 1, 0, [1, 1, 1], 1);
          const d = b.vert(nx + ox, ny, nz + oz, 0, 1, 0, [1, 1, 1], 1);
          const e = b.vert(nx - ox, ny, nz - oz, 0, 1, 0, [1, 1, 1], -1);
          b.quad(a, c, d, e);
        }
        if ((i === Math.floor(n * 0.3) || i === Math.floor(n * 0.55)) && w > 0.12) strand(nx, ny, nz, nx + (rnd() - 0.5) * 34, ny - 24, nz + (rnd() - 0.5) * 34, w * 0.5, 8);
        px = nx;
        py = ny;
        pz = nz;
      }
    };
    strand(x + (rnd() - 0.5) * 24, y + 95, z + (rnd() - 0.5) * 24, x, y, z, 0.17, 24);
    mesh.geometry.dispose();
    mesh.geometry = b.build();
  }

  /** the wild beasts' bodies have come (a board waits for them before it shoots) */
  get ewesReady(): boolean {
    return this.worn.every((w) => !w || w.ready);
  }

  /**
   * Fetch the wild beasts' bodies (the sheep's and the deer's: WORN), once. update() asks when the rider has moved
   * off; the boards ask at once.
   */
  fetchEwes(): void {
    for (const w of this.worn) w?.fetch();
  }

  /** `rx, ry, rz, ryaw`: where the rider's shoulder is, for the perched eagle. */
  update(dt: number, cam: THREE.Vector3, rx: number, ry: number, rz: number, ryaw: number, underground: boolean, fp = 0): void {
    this.time += dt;
    if (!this.home) this.home = { x: rx, z: rz };
    else if (!this.away && Math.hypot(rx - this.home.x, rz - this.home.z) > 1) {
      // the rider has moved off (the title is behind him): the wild beasts' bodies are asked for now, not when the
      // first sheep is near, so a flock he rides up to is in its bodies and not missing while they come
      this.away = true;
      this.fetchEwes();
    }
    this.group.visible = !underground;
    if (underground) return;

    // ---- the eagle
    const E = this.eagle;
    const perched = E.state === 'perched';
    const root = this.bird.root;
    root.visible = E.unlocked && !(perched && fp > 0.5);
    if (root.visible) {
      const stoop = E.state === 'stoop' || E.state === 'strike';
      this.perch = damp(this.perch, perched ? 1 : 0, 9, dt);
      this.fold = damp(this.fold, stoop ? 1 : 0, 6, dt);
      const p = this.perch;
      const f = this.fold;
      if (perched) {
        // upright on the rider's left shoulder, looking where they look
        root.position.set(rx + Math.cos(ryaw) * 0.25, ry - 0.02, rz - Math.sin(ryaw) * 0.25);
        root.rotation.set(-1.0 + Math.sin(this.time * 0.7) * 0.03, ryaw + Math.sin(this.time * 0.43) * 0.12, 0, 'YXZ');
      } else {
        root.position.set(E.x, E.y, E.z);
        root.rotation.set(-E.pitch, E.yaw, -E.bank, 'YXZ');
      }
      root.scale.setScalar(1.25 - 0.6 * p);
      const amp = perched ? 0 : E.flap * (1 - f);
      this.beat += dt * (8 + amp * 8);
      const up = Math.sin(this.beat) * 0.72 * amp;
      const lag = Math.sin(this.beat - 1.0) * 0.62 * amp;
      for (let k = 0; k < 2; k++) {
        const side = k === 0 ? 1 : -1;
        this.bird.arms[k].rotation.set(0, side * (1.46 * p - 0.28 * f), side * (0.13 * (1 - p) + up - 0.36 * p));
        this.bird.hands[k].rotation.set(0, side * (0.12 * p + 1.5 * f), side * (0.1 * (1 - p) * (1 - f) + lag));
        this.bird.arms[k].scale.x = 1 - 0.5 * p;
        // primaries tucked short along the flank on the perch, not trailing past the tail
        this.bird.hands[k].scale.x = 1 - 0.55 * p;
      }
      // feet: tucked under the tail in flight, thrown forward for the strike, straight down on the perch
      this.bird.feet.rotation.x = damp(this.bird.feet.rotation.x, perched ? 0.9 : stoop ? -0.9 : 1.25, 8, dt);
    }

    // ---- wildlife
    const C = this.wild.critters;
    const counts = [0, 0, 0, 0];
    const an = this.anim;
    for (let i = 0; i < C.n; i++) {
      const kind = C.kind[i];
      const K = KINDS[kind];
      const pool = this.pools[kind];
      const st = C.state[i];
      if (st === 4) continue;
      const x = C.x[i];
      const z = C.z[i];
      if (Math.abs(x - cam.x) > 170 || Math.abs(z - cam.z) > 170) continue;
      const worn = this.worn[kind];
      const body = worn ? worn.take(i, Math.hypot(x - cam.x, z - cam.z)) : null;
      if (body === false) continue;
      if (!body && counts[kind] >= K.cap) continue;
      const k = body ? -1 : counts[kind]++;
      const sp = C.speed[i];
      if (sp > 0.1) this.phase[i] += (dt * sp) / (K.spec.stride[Math.min(3, Math.max(0, Math.round(C.gait[i]) - 1))] * K.scale);
      const alert = st === 2;
      const graze = K.graze && st === 0 && Math.sin(this.time * 0.31 + i * 2.3) > -0.2;
      this.head[i] = damp(this.head[i], graze ? -1 : alert ? 0.7 : 0.25, 3, dt);
      const size = K.scale * (0.9 + ((i * 37) % 10) * 0.02);
      if (body) {
        body.root.visible = true;
        body.pose({ dt, x, y: this.wild.y[i], z, yaw: C.yaw[i], ground: this.heightAt, scale: (size / K.scale) * worn!.size(i), graze: clamp(-this.head[i], 0, 1), alert: clamp((this.head[i] - 0.25) / 0.45, 0, 1) });
        continue;
      }
      an.phase = this.phase[i];
      an.gait = C.gait[i];
      an.turn = 0;
      an.head = this.head[i];
      // a marmot on watch stands bolt upright
      an.rear = kind === 3 && alert ? 0.85 : 0;
      pool.place(k, x, this.wild.y[i], z, C.yaw[i], size);
      pool.setAnim(k, an);
      const own = K.coats[i % K.coats.length];
      pool.setCoat(k, worn ? worn.block(i, own) : own, (i * 0.173) % 1);
    }
    for (const w of this.worn) w?.sweep();
    for (let k = 0; k < this.pools.length; k++) {
      this.pools[k].count = counts[k];
      if (counts[k]) this.pools[k].commit();
    }

    // ---- flocks
    const B = this.birds;
    const flap = this.flockFlap.array as Float32Array;
    for (let i = 0; i < B.n; i++) {
      this.e.set(0, B.yaw[i], Math.sin(this.time * 1.3 + i) * 0.25 * B.flap[i], 'YXZ');
      this.q.setFromEuler(this.e);
      this.p.set(B.x[i], B.y[i], B.z[i]);
      this.m.compose(this.p, this.q, this.s);
      this.flock.setMatrixAt(i, this.m);
      flap[i] = B.flap[i];
    }
    this.flock.instanceMatrix.needsUpdate = true;
    this.flockFlap.needsUpdate = true;

    // ---- weather
    const W = this.weather;
    G.uWeather.value.x = damp(G.uWeather.value.x, W.rain, 0.6, dt);
    G.uWeather.value.y = W.flash * 0.6;
    if (W.cell.active) G.uStorm.value.set(W.cell.x, W.cell.z, W.cell.r, W.cell.strength);
    else G.uStorm.value.w = 0;
    this.rain.visible = W.rain > 0.02;
    this.rainMat.uniforms.uRain.value = W.rain;
    {
      // rain slants with the wind over the camera and is carried by it
      W.windAt(cam.x, cam.z, this.rainWind);
      const fall = (this.rainMat.uniforms.uFall.value as THREE.Vector3).set(this.rainWind.x * 1.14, -19, this.rainWind.z * 1.14);
      const off = this.rainMat.uniforms.uFallOff.value as THREE.Vector3;
      off.addScaledVector(fall, dt);
      off.set(off.x % BOX.x, off.y % BOX.y, off.z % BOX.z);
    }
    this.rain.geometry.setDrawRange(0, Math.floor(RAIN * Math.min(1, 0.25 + W.rain)) * 2);
    for (let i = 0; i < this.bolts.length; i++) {
      const v = this.bolts[i];
      const bolt = W.bolts[i];
      if (!bolt) {
        v.mesh.visible = false;
        v.ring.visible = false;
        v.seed = -1;
        continue;
      }
      const gy = this.heightAt(bolt.x, bolt.z);
      const warn = bolt.state === 'warn';
      v.ring.visible = warn && bolt.aimed;
      if (warn) {
        v.ring.position.set(bolt.x, gy + 0.15, bolt.z);
        (v.ring.material as THREE.ShaderMaterial).uniforms.uFill.value = bolt.t / bolt.dur;
        v.mesh.visible = false;
        v.seed = -1;
      } else {
        const seed = Math.round(bolt.x * 13 + bolt.z * 7);
        if (v.seed !== seed) {
          v.seed = seed;
          this.forge(v.mesh, bolt.x, gy, bolt.z, Math.abs(seed) + 1);
        }
        // the stroke flickers twice, then dies
        const t = bolt.t / bolt.dur;
        v.mesh.visible = t < 0.42 || (t > 0.52 && t < 0.8);
      }
    }
  }
}
