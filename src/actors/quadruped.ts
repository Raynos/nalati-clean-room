// Four-legged creatures, generated and animated procedurally.
//
// One parametric body builder makes horses, wolves, leopards, deer, ibex,
// sheep and boar. One vertex shader animates all of them on the GPU from a
// handful of per-instance numbers (gait phase, gait, turn, head, rear, ...),
// so a herd of two hundred galloping horses is a single draw call.
//
// The same gait maths exists twice, in GLSL (to move vertices) and in
// TypeScript (to seat the rider, time hoof-beats and aim attacks). Keep the
// two in step: every constant below is shared through GAIT.
//
// The horse is the exception. It has no stride here: its stride, footfalls
// and pose are the gait model's (src/actors/gait.ts), and the shader only
// applies the pose it is handed (QUAD_POSED below).

import * as THREE from 'three';
import { GLSL_COMMON, GLSL_LIGHT, GLSL_SHADOW, globalUniforms } from '../gfx/globals.ts';
import { WIND_GLSL } from '../core/wind.ts';
import { HAND_QUAD_FRAG } from '../gfx/hand.ts';
import { MeshBuilder } from '../gfx/materials.ts';
import type { Engine } from '../core/engine.ts';
import { clamp01, lerp, makeRng } from '../core/math.ts';
import { POSE_SIZE, makeRig, type GaitRig } from './gait.ts';
import { BODY_STENCIL } from '../gfx/body-stencil.ts';

// ---------------------------------------------------------------- spec

interface Ring {
  z: number;
  y: number;
  rx: number;
  ry: number;
  /** Bottom radius if the section is not symmetric (belly). */
  ryb?: number;
}

interface LegSpec {
  x: number;
  hip: [number, number]; // y, z
  knee: [number, number];
  fet: [number, number];
  hoof: [number, number];
  /** radii: top, above knee, knee, fetlock, hoof */
  r: [number, number, number, number, number];
}

/** A body's shape. */
export interface QuadBody {
  name: string;
  sides: number;
  spine: Ring[]; // rear -> front
  neck: Ring[]; // base -> poll
  head: Ring[]; // poll -> muzzle
  front: LegSpec;
  hind: LegSpec;
  tail: { y: number; z: number; len: number; r: number; kind: 'hair' | 'bushy' | 'long' | 'stub'; droop: number };
  ears: { len: number; w: number; y: number; z: number; x: number; round?: boolean };
  mane?: { len: number; cards: number };
  horns?: 'antler' | 'ibex' | 'tusk';
  /** Belly/underside lightening (countershading). */
  belly: number;
  /** Where a rider sits: y, z. */
  seat: [number, number];
  /** 0 plain, 1 rosettes, 2 dapple, 3 wool. */
  pattern: number;
  /** Paw instead of hoof. */
  paw?: boolean;
  /** Has a saddle and bridle modelled (the player's mount). */
  tack?: boolean;
}

/** A body that strides by the shader's own clock: every animal but the horse. */
export interface QuadSpec extends QuadBody {
  /** Stride length in metres at walk, trot, canter, gallop (scale 1). */
  stride: [number, number, number, number];
}

/** The horse. No stride table: he strides by the gait model, and the type keeps V1's stride clock off him. */
export const HORSE: QuadBody = {
  name: 'horse',
  sides: 12,
  spine: [
    { z: -0.8, y: 1.13, rx: 0.11, ry: 0.14 },
    { z: -0.73, y: 1.17, rx: 0.25, ry: 0.235, ryb: 0.28 },
    { z: -0.52, y: 1.17, rx: 0.315, ry: 0.27, ryb: 0.32 },
    { z: -0.28, y: 1.13, rx: 0.31, ry: 0.27, ryb: 0.33 },
    { z: -0.02, y: 1.09, rx: 0.32, ry: 0.28, ryb: 0.375 },
    { z: 0.24, y: 1.07, rx: 0.32, ry: 0.305, ryb: 0.385 },
    { z: 0.46, y: 1.08, rx: 0.3, ry: 0.365, ryb: 0.38 },
    { z: 0.62, y: 1.09, rx: 0.275, ry: 0.33, ryb: 0.35 },
    { z: 0.76, y: 1.09, rx: 0.235, ry: 0.26, ryb: 0.28 },
    { z: 0.84, y: 1.08, rx: 0.14, ry: 0.16 },
  ],
  neck: [
    { z: 0.6, y: 1.18, rx: 0.21, ry: 0.32, ryb: 0.3 },
    { z: 0.79, y: 1.36, rx: 0.165, ry: 0.285, ryb: 0.25 },
    { z: 0.95, y: 1.52, rx: 0.13, ry: 0.24, ryb: 0.2 },
    { z: 1.08, y: 1.66, rx: 0.108, ry: 0.185, ryb: 0.16 },
    { z: 1.16, y: 1.75, rx: 0.095, ry: 0.14, ryb: 0.13 },
  ],
  head: [
    { z: 1.16, y: 1.805, rx: 0.09, ry: 0.105 },
    { z: 1.24, y: 1.705, rx: 0.112, ry: 0.14, ryb: 0.18 },
    { z: 1.33, y: 1.58, rx: 0.092, ry: 0.108, ryb: 0.135 },
    { z: 1.415, y: 1.46, rx: 0.072, ry: 0.086, ryb: 0.092 },
    { z: 1.465, y: 1.385, rx: 0.07, ry: 0.082 },
    { z: 1.495, y: 1.34, rx: 0.048, ry: 0.054 },
  ],
  front: { x: 0.185, hip: [1.03, 0.57], knee: [0.49, 0.6], fet: [0.16, 0.605], hoof: [0.0, 0.645], r: [0.16, 0.09, 0.06, 0.043, 0.072] },
  hind: { x: 0.2, hip: [1.09, -0.5], knee: [0.57, -0.74], fet: [0.17, -0.69], hoof: [0.0, -0.645], r: [0.22, 0.105, 0.064, 0.045, 0.072] },
  tail: { y: 1.33, z: -0.78, len: 0.98, r: 0.075, kind: 'hair', droop: 0.9 },
  ears: { len: 0.17, w: 0.045, y: 1.94, z: 1.14, x: 0.065 },
  mane: { len: 0.36, cards: 20 },
  belly: 1.0,
  seat: [1.43, 0.12],
  pattern: 2,
};

/** The horse's legs and trunk as the gait model moves them, with its pose table (V1's motion on 7.1's footfalls). */
export const HORSE_RIG: GaitRig = makeRig(HORSE);

export const WOLF: QuadSpec = {
  name: 'wolf',
  sides: 9,
  spine: [
    { z: -0.56, y: 0.6, rx: 0.06, ry: 0.07 },
    { z: -0.5, y: 0.62, rx: 0.14, ry: 0.16 },
    { z: -0.32, y: 0.63, rx: 0.165, ry: 0.17 },
    { z: -0.08, y: 0.62, rx: 0.155, ry: 0.16, ryb: 0.17 },
    { z: 0.16, y: 0.62, rx: 0.18, ry: 0.19, ryb: 0.24 },
    { z: 0.36, y: 0.64, rx: 0.19, ry: 0.21, ryb: 0.26 },
    { z: 0.5, y: 0.65, rx: 0.16, ry: 0.19 },
  ],
  neck: [
    { z: 0.42, y: 0.69, rx: 0.17, ry: 0.2 },
    { z: 0.55, y: 0.76, rx: 0.155, ry: 0.175 },
    { z: 0.64, y: 0.81, rx: 0.14, ry: 0.15 },
  ],
  head: [
    { z: 0.64, y: 0.83, rx: 0.13, ry: 0.13 },
    { z: 0.74, y: 0.84, rx: 0.14, ry: 0.125 },
    { z: 0.83, y: 0.8, rx: 0.08, ry: 0.075 },
    { z: 0.95, y: 0.775, rx: 0.055, ry: 0.052 },
    { z: 0.99, y: 0.765, rx: 0.036, ry: 0.038 },
  ],
  front: { x: 0.11, hip: [0.56, 0.36], knee: [0.31, 0.37], fet: [0.08, 0.36], hoof: [0.0, 0.42], r: [0.1, 0.06, 0.045, 0.038, 0.055] },
  hind: { x: 0.11, hip: [0.58, -0.36], knee: [0.33, -0.5], fet: [0.1, -0.44], hoof: [0.0, -0.38], r: [0.125, 0.065, 0.045, 0.038, 0.055] },
  tail: { y: 0.62, z: -0.52, len: 0.55, r: 0.1, kind: 'bushy', droop: 1.15 },
  ears: { len: 0.15, w: 0.07, y: 1.04, z: 0.7, x: 0.085 },
  belly: 1.35,
  seat: [0.8, 0],
  stride: [0.9, 1.3, 1.9, 2.7],
  pattern: 0,
  paw: true,
};

/** Long, low and heavy-tailed: the cat of the crags. */
export const LEOPARD: QuadSpec = {
  name: 'leopard',
  sides: 9,
  spine: [
    { z: -0.62, y: 0.6, rx: 0.05, ry: 0.06 },
    { z: -0.55, y: 0.62, rx: 0.13, ry: 0.15 },
    { z: -0.36, y: 0.62, rx: 0.16, ry: 0.165, ryb: 0.18 },
    { z: -0.1, y: 0.6, rx: 0.15, ry: 0.145, ryb: 0.17 },
    { z: 0.16, y: 0.61, rx: 0.16, ry: 0.155, ryb: 0.19 },
    { z: 0.38, y: 0.63, rx: 0.165, ry: 0.175, ryb: 0.2 },
    { z: 0.54, y: 0.64, rx: 0.13, ry: 0.15 },
  ],
  neck: [
    { z: 0.46, y: 0.67, rx: 0.13, ry: 0.15 },
    { z: 0.6, y: 0.72, rx: 0.12, ry: 0.135 },
    { z: 0.7, y: 0.75, rx: 0.115, ry: 0.125 },
  ],
  head: [
    { z: 0.7, y: 0.77, rx: 0.115, ry: 0.115 },
    { z: 0.8, y: 0.78, rx: 0.125, ry: 0.115 },
    { z: 0.89, y: 0.75, rx: 0.095, ry: 0.085 },
    { z: 0.97, y: 0.73, rx: 0.07, ry: 0.062 },
    { z: 1.01, y: 0.72, rx: 0.045, ry: 0.045 },
  ],
  front: { x: 0.115, hip: [0.56, 0.38], knee: [0.3, 0.4], fet: [0.08, 0.38], hoof: [0.0, 0.45], r: [0.1, 0.065, 0.05, 0.045, 0.062] },
  hind: { x: 0.115, hip: [0.57, -0.42], knee: [0.31, -0.55], fet: [0.09, -0.47], hoof: [0.0, -0.4], r: [0.125, 0.07, 0.05, 0.045, 0.062] },
  tail: { y: 0.6, z: -0.6, len: 0.98, r: 0.075, kind: 'long', droop: 0.45 },
  ears: { len: 0.085, w: 0.065, y: 0.945, z: 0.76, x: 0.09, round: true },
  belly: 1.5,
  seat: [0.7, 0],
  stride: [0.95, 1.4, 2.2, 3.4],
  pattern: 1,
  paw: true,
};

/** All shoulder and head: a barrel on short legs with a ridge of bristle. */
export const BOAR: QuadSpec = {
  name: 'boar',
  sides: 9,
  spine: [
    { z: -0.6, y: 0.62, rx: 0.08, ry: 0.1 },
    { z: -0.52, y: 0.64, rx: 0.2, ry: 0.21 },
    { z: -0.3, y: 0.66, rx: 0.25, ry: 0.25, ryb: 0.27 },
    { z: -0.02, y: 0.68, rx: 0.27, ry: 0.27, ryb: 0.3 },
    { z: 0.26, y: 0.72, rx: 0.29, ry: 0.32, ryb: 0.31 },
    { z: 0.46, y: 0.73, rx: 0.27, ry: 0.32, ryb: 0.28 },
    { z: 0.6, y: 0.7, rx: 0.2, ry: 0.25 },
  ],
  neck: [
    { z: 0.52, y: 0.68, rx: 0.22, ry: 0.26 },
    { z: 0.64, y: 0.64, rx: 0.19, ry: 0.22 },
    { z: 0.74, y: 0.6, rx: 0.17, ry: 0.19 },
  ],
  head: [
    { z: 0.74, y: 0.6, rx: 0.165, ry: 0.18 },
    { z: 0.86, y: 0.56, rx: 0.15, ry: 0.16 },
    { z: 1.0, y: 0.48, rx: 0.1, ry: 0.105 },
    { z: 1.14, y: 0.42, rx: 0.07, ry: 0.07 },
    { z: 1.19, y: 0.41, rx: 0.06, ry: 0.06 },
  ],
  front: { x: 0.16, hip: [0.56, 0.4], knee: [0.28, 0.41], fet: [0.08, 0.4], hoof: [0.0, 0.43], r: [0.12, 0.07, 0.05, 0.04, 0.05] },
  hind: { x: 0.15, hip: [0.56, -0.42], knee: [0.3, -0.52], fet: [0.09, -0.47], hoof: [0.0, -0.43], r: [0.14, 0.075, 0.05, 0.04, 0.05] },
  tail: { y: 0.66, z: -0.58, len: 0.26, r: 0.03, kind: 'stub', droop: 0.8 },
  ears: { len: 0.13, w: 0.075, y: 0.86, z: 0.76, x: 0.12 },
  mane: { len: 0.13, cards: 12 },
  horns: 'tusk',
  belly: 1.1,
  seat: [0.9, 0],
  stride: [0.8, 1.2, 1.7, 2.3],
  pattern: 0,
};

/** Coats per enemy: `<archetype>_<look>`. */
export const BEAST_COATS: Record<string, CoatLook> = {
  wolf_grey: { coat: 0x7d7a74, points: 0x35322f, white: 0 },
  wolf_dusk: { coat: 0x5a4f4a, points: 0x1f1a19, white: 0 },
  wolf_silver: { coat: 0xb4b2ae, points: 0x5a5a5e, white: 0 },
  wolf_blue: { coat: 0x66728a, points: 0x262c3c, white: 0 },
  wolf_bone: { coat: 0x8f9784, points: 0x282722, white: 0 },
  leopard_snow: { coat: 0xcbbf9f, points: 0x2c2620, white: 0 },
  leopard_white: { coat: 0xe2ded4, points: 0x4a463f, white: 0 },
  leopard_smoke: { coat: 0x7c7a82, points: 0x19181d, white: 0 },
  leopard_ghost: { coat: 0xc9d6e6, points: 0x5c6a80, white: 0 },
  boar_brown: { coat: 0x4c3626, points: 0x1c130d, white: 0 },
  boar_black: { coat: 0x29262a, points: 0x0d0c0d, white: 0 },
  boar_moss: { coat: 0x4a4a30, points: 0x1a1c10, white: 0 },
};

// ---------------------------------------------------------------- gait maths (TS mirror of the GLSL)

// The legs' footfall offsets and duty live in the shader alone (gaitOff, gaitPar): nothing in TypeScript times a
// beast's footfall. A horse's footfalls are the gait model's events.

const sstep = (a: number, b: number, v: number): number => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export interface QuadAnim {
  phase: number; // cycles
  gait: number; // 0 stand .. 4 gallop
  turn: number; // -1..1
  head: number; // -1 graze .. 1 alert
  rear: number; // -1 buck .. 1 rear
  act: number; // 0..1 lunge / bite
  dead: number; // 0..1
  flash: number; // 0..1 hit flash
}
export const newAnim = (): QuadAnim => ({ phase: 0, gait: 0, turn: 0, head: 0, rear: 0, act: 0, dead: 0, flash: 0 });

/** Body bounce (m), pitch (rad, nose up +) and spine flex for an anim state. */
export function bodyMotion(a: QuadAnim, out: { bounce: number; pitch: number; flex: number; roll: number }): void {
  const g = a.gait;
  const p2 = a.phase * Math.PI * 2;
  const wWalk = sstep(0.2, 1, g) * (1 - sstep(1.4, 2, g));
  const wTrot = sstep(1.3, 2, g) * (1 - sstep(2.2, 3, g));
  const wGal = sstep(2.2, 3.2, g);
  out.bounce = wWalk * 0.012 * Math.sin(p2 * 2) + wTrot * 0.04 * Math.sin(p2 * 2 + 0.6) + wGal * lerp(0.045, 0.075, sstep(3, 4, g)) * Math.cos(p2 - 5.97);
  out.pitch = wGal * lerp(0.045, 0.075, sstep(3, 4, g)) * Math.cos(p2 - 0.63);
  out.flex = sstep(2.6, 4, g) * 0.17 * Math.cos(p2 - 5.78);
  out.roll = -a.turn * 0.22 * sstep(0.5, 4, g);
}

const _bm = { bounce: 0, pitch: 0, flex: 0, roll: 0 };
const _e = new THREE.Euler();

/**
 * Transform a point fixed to the trunk (model space, e.g. the saddle) by the
 * same body motion the shader applies. Returns orientation as well. A horse
 * passes its gait model's trunk motion; other bodies' comes from their anim.
 */
export function trunkTransform(spec: QuadBody, a: QuadAnim, p: THREE.Vector3, quat?: THREE.Quaternion, motion?: { bounce: number; pitch: number; flex: number; roll: number }): THREE.Vector3 {
  if (motion) {
    _bm.bounce = motion.bounce;
    _bm.pitch = motion.pitch;
    _bm.flex = motion.flex;
    _bm.roll = motion.roll;
  } else bodyMotion(a, _bm);
  const half = spec.spine[spec.spine.length - 1].z;
  const sc = Math.max(-1, Math.min(1, p.z / half));
  const cy = (spec.front.hip[0] + spec.hind.hip[0]) * 0.5 + 0.08;
  // spine flex about the loin
  let ang = sc < 0 ? _bm.flex * -sc : -_bm.flex * 0.5 * sc;
  rotX(p, 0, cy, 0, ang);
  // pitch about the body centre, bounce
  let pitch = _bm.pitch;
  rotX(p, 0, cy, 0, pitch);
  p.y += _bm.bounce;
  // rear / buck
  if (a.rear > 0) {
    ang = a.rear * 0.82;
    rotX(p, 0, spec.hind.hip[0] * 0.5, spec.hind.hip[1], ang);
    pitch += ang;
  } else if (a.rear < 0) {
    ang = a.rear * 0.5;
    rotX(p, 0, spec.front.hip[0] * 0.5, spec.front.hip[1], ang);
    pitch += ang;
  }
  // lunge
  p.z += a.act * 0.3 * half;
  // lean into the turn
  const roll = _bm.roll;
  const c = Math.cos(roll);
  const s = Math.sin(roll);
  const x = p.x * c - p.y * s;
  const y = p.x * s + p.y * c;
  p.x = x;
  p.y = y;
  if (quat) {
    _e.set(-pitch, 0, roll, 'YXZ');
    quat.setFromEuler(_e);
  }
  return p;
}
function rotX(p: THREE.Vector3, _px: number, py: number, pz: number, a: number): void {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const dy = p.y - py;
  const dz = p.z - pz;
  p.y = py + dy * c + dz * s;
  p.z = pz - dy * s + dz * c;
}

/** Gait number for a ground speed (m/s) given the spec's top speed. */
export function gaitForSpeed(speed: number, walk: number, trot: number, canter: number, gallop: number): number {
  if (speed < 0.05) return 0;
  if (speed < walk) return speed / walk;
  if (speed < trot) return 1 + (speed - walk) / (trot - walk);
  if (speed < canter) return 2 + (speed - trot) / (canter - trot);
  return 3 + clamp01((speed - canter) / (gallop - canter));
}
export function strideLength(spec: QuadSpec, g: number): number {
  const s = spec.stride;
  if (g < 1) return s[0];
  if (g < 2) return lerp(s[0], s[1], g - 1);
  if (g < 3) return lerp(s[1], s[2], g - 2);
  return lerp(s[2], s[3], clamp01(g - 3));
}

// ---------------------------------------------------------------- mesh

type V3 = [number, number, number];
type Rig4 = [number, number, number, number];
interface TubeRing {
  c: V3;
  /** Tube direction in the yz plane (unit). */
  ay: number;
  az: number;
  rx: number;
  ry: number;
  ryb?: number;
  mask: V3; // coat, points, white
  /** Mask for the dorsal vertices only (a blaze down the face). */
  top?: V3;
  /** Hair flutter weight. */
  fl?: number;
  shade: number;
  rig: [number, number, number, number];
}

function tube(b: MeshBuilder, rings: TubeRing[], sides: number, capA: boolean, capB: boolean): void {
  const starts: number[] = [];
  for (const r of rings) {
    starts.push(b.count);
    b.rig = r.rig;
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const ry = sa < 0 && r.ryb !== undefined ? r.ryb : r.ry;
      // U = (0, az, -ay)
      const x = r.c[0] + ca * r.rx;
      const y = r.c[1] + r.az * sa * ry;
      const z = r.c[2] - r.ay * sa * ry;
      const nx = ca / r.rx;
      const ny = (r.az * sa) / ry;
      const nz = (-r.ay * sa) / ry;
      // underside reads lighter on countershaded animals: pack into shade
      b.vert(x, y, z, nx, ny, nz, sa > 0.8 && r.top ? r.top : r.mask, r.shade, r.fl ?? 0);
    }
  }
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < sides; k++) {
      const a0 = starts[i] + k;
      const a1 = starts[i] + ((k + 1) % sides);
      const b0 = starts[i + 1] + k;
      const b1 = starts[i + 1] + ((k + 1) % sides);
      b.tri(a0, a1, b0);
      b.tri(a1, b1, b0);
    }
  }
  const cap = (ri: number, flip: boolean): void => {
    const r = rings[ri];
    b.rig = r.rig;
    const dir = flip ? -1 : 1;
    const c = b.vert(r.c[0], r.c[1] + r.ay * dir * r.rx * 0.5, r.c[2] + r.az * dir * r.rx * 0.5, 0, r.ay * dir, r.az * dir, r.mask, r.shade, r.fl ?? 0);
    for (let k = 0; k < sides; k++) {
      const a0 = starts[ri] + k;
      const a1 = starts[ri] + ((k + 1) % sides);
      if (flip) b.tri(c, a1, a0);
      else b.tri(c, a0, a1);
    }
  };
  if (capA) cap(0, true);
  if (capB) cap(rings.length - 1, false);
}

/** A flat hair card (both faces), hanging from p0 toward p1. */
function card(b: MeshBuilder, p0: V3, p1: V3, w0: number, w1: number, side: V3, mask: V3, rig: Rig4, f0: number, f1: number, n: V3, rig1: Rig4 = rig): void {
  const vs: number[] = [];
  const add = (p: V3, w: number, s: number, fl: number, shade: number): void => {
    b.rig = p === p0 ? rig : rig1;
    vs.push(b.vert(p[0] + side[0] * w * s, p[1] + side[1] * w * s, p[2] + side[2] * w * s, n[0], n[1], n[2], mask, shade, fl));
  };
  add(p0, w0, -1, f0, 0.9);
  add(p0, w0, 1, f0, 0.9);
  add(p1, w1, -1, f1, 1.1);
  add(p1, w1, 1, f1, 1.1);
  b.tri(vs[0], vs[1], vs[2]);
  b.tri(vs[1], vs[3], vs[2]);
  b.tri(vs[0], vs[2], vs[1]);
  b.tri(vs[1], vs[2], vs[3]);
}

const dir2 = (y0: number, z0: number, y1: number, z1: number): [number, number] => {
  const l = Math.hypot(y1 - y0, z1 - z0) || 1;
  return [(y1 - y0) / l, (z1 - z0) / l];
};

export function buildQuadGeometry(spec: QuadBody, seed = 1): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const rng = makeRng(seed);
  const S = spec.sides;
  const half = spec.spine[spec.spine.length - 1].z;
  const COAT: V3 = [1, 0, 0];
  const POINTS: V3 = [0, 1, 0];
  const sc = (z: number): number => Math.max(-1, Math.min(1, z / half));

  // ---- trunk
  const sp = spec.spine;
  const trunk: TubeRing[] = sp.map((r, i) => {
    const a = sp[Math.max(0, i - 1)];
    const c = sp[Math.min(sp.length - 1, i + 1)];
    const [ay, az] = dir2(a.y, a.z, c.y, c.z);
    return { c: [0, r.y, r.z], ay, az, rx: r.rx, ry: r.ry, ryb: r.ryb, mask: COAT, shade: 1, rig: [0, 0, 0, sc(r.z)] };
  });
  tube(b, trunk, S, true, true);

  // ---- neck (part 5): weight climbs from base to poll
  const nk = spec.neck;
  const neckRings: TubeRing[] = nk.map((r, i) => {
    const a = nk[Math.max(0, i - 1)];
    const c = nk[Math.min(nk.length - 1, i + 1)];
    const [ay, az] = dir2(a.y, a.z, c.y, c.z);
    const w = i / (nk.length - 1);
    return { c: [0, r.y, r.z], ay, az, rx: r.rx, ry: r.ry, ryb: r.ryb, mask: COAT, shade: 1, rig: [5, i === 0 ? 0 : Math.min(1, 0.3 + 0.9 * w), 0, 1] };
  });
  tube(b, neckRings, S, false, false);

  // ---- head
  const hd = spec.head;
  const headRings: TubeRing[] = hd.map((r, i) => {
    const a = hd[Math.max(0, i - 1)];
    const c = hd[Math.min(hd.length - 1, i + 1)];
    const [ay, az] = dir2(a.y, a.z, c.y, c.z);
    const muzzle = i / (hd.length - 1);
    const dark = Math.max(0, muzzle - 0.55) * 1.5;
    const mask: V3 = [1 - dark, dark, 0];
    const top: V3 | undefined = i > 0 && i < hd.length - 1 ? [mask[0], mask[1], 1] : undefined;
    return { c: [0, r.y, r.z], ay, az, rx: r.rx, ry: r.ry, ryb: r.ryb, mask, top, shade: 1 - dark * 0.2, rig: [5, 1, 1, 1] };
  });
  tube(b, headRings, S, true, true);
  // eyes
  {
    const e = hd[1];
    for (const sx of [-1, 1]) {
      b.rig = [5, 1, 1, 1];
      const g = new THREE.IcosahedronGeometry(e.rx * 0.21, 1);
      b.push().translate(sx * e.rx * 0.86, e.y + e.ry * 0.3, e.z + e.ry * 0.25);
      b.add(g, new THREE.Color(0.02, 0.02, 0.02), [0.4, 0]);
      b.pop();
      // the builder's add() does not know about masks: eyes use "points" (dark)
    }
  }
  // ears
  {
    const er = spec.ears;
    for (const sx of [-1, 1]) {
      b.rig = [5, 1, 1, 1];
      const base: V3 = [sx * er.x, er.y - er.len * 0.75, er.z];
      const tip: V3 = [sx * (er.x + er.len * 0.25), er.y + er.len * 0.25, er.z - er.len * 0.1];
      const n: V3 = [sx * 0.3, 0.2, 0.9];
      const w = er.w;
      const v0 = b.vert(base[0] - w, base[1], base[2], n[0], n[1], n[2], COAT, 0.95, 0);
      const v1 = b.vert(base[0] + w, base[1], base[2], n[0], n[1], n[2], COAT, 0.95, 0);
      const v2 = b.vert(tip[0], tip[1], tip[2], n[0], n[1], n[2], er.round ? COAT : POINTS, 0.9, 0);
      const v3 = b.vert(base[0], base[1] + er.len * 0.3, base[2] - w * 1.2, -n[0], n[1], -n[2], COAT, 0.7, 0);
      b.tri(v0, v1, v2);
      b.tri(v1, v3, v2);
      b.tri(v3, v0, v2);
    }
  }

  // ---- legs (parts 1..4)
  const legs: Array<[LegSpec, number, number]> = [
    [spec.front, 1, 1],
    [spec.front, -1, 2],
    [spec.hind, 1, 3],
    [spec.hind, -1, 4],
  ];
  for (const [L, sx, part] of legs) {
    const x = sx * L.x;
    const spineC = sc(L.hip[1]);
    const hind = part > 2;
    const [uy, uz] = dir2(L.hip[0], L.hip[1], L.knee[0], L.knee[1]);
    const [ly, lz] = dir2(L.knee[0], L.knee[1], L.fet[0], L.fet[1]);
    const [hy, hz] = dir2(L.fet[0], L.fet[1], L.hoof[0], L.hoof[1]);
    const mid = (t: number): V3 => [x, lerp(L.hip[0], L.knee[0], t), lerp(L.hip[1], L.knee[1], t)];
    const UP: V3 = COAT;
    const LOW: V3 = [0.3, 0.7, 0];
    const SOCK: V3 = [0.3, 0.7, 1];
    const r = L.r;
    const at = (t: number, dz: number): V3 => {
      const m = mid(t);
      return [x, m[1], m[2] + dz];
    };
    const kf = (t: number): V3 => [x, lerp(L.knee[0], L.fet[0], t), lerp(L.knee[1], L.fet[1], t)];
    const rings: TubeRing[] = hind
      ? [
          // haunch: a big muscle buried in the croup that only half follows the leg
          { c: [x * 0.78, L.hip[0] + r[0] * 0.3, L.hip[1] + r[0] * 0.1], ay: uy, az: uz, rx: r[0] * 0.8, ry: r[0] * 1.5, mask: UP, shade: 1, rig: [part, 0.25, 0, spineC] },
          { c: at(0.26, r[0] * 0.42), ay: uy, az: uz, rx: r[0] * 0.68, ry: r[0] * 1.22, mask: UP, shade: 1, rig: [part, 0.8, 0, spineC] },
          { c: at(0.56, r[0] * 0.16), ay: uy, az: uz, rx: r[1], ry: r[1] * 1.55, mask: UP, shade: 0.98, rig: [part, 1, 0, spineC] },
          { c: at(0.86, 0), ay: uy, az: uz, rx: r[2] * 1.05, ry: r[2] * 1.5, mask: [0.7, 0.3, 0], shade: 0.95, rig: [part, 1, 0.25, spineC] },
          { c: [x, L.knee[0], L.knee[1] + r[2] * 0.15], ay: (uy + ly) / 2, az: (uz + lz) / 2, rx: r[2] * 1.05, ry: r[2] * 1.45, mask: LOW, shade: 0.92, rig: [part, 1, 0.6, spineC] },
        ]
      : [
          { c: [x * 0.85, L.hip[0] + r[0] * 0.45, L.hip[1]], ay: uy, az: uz, rx: r[0] * 0.8, ry: r[0] * 1.15, mask: UP, shade: 1, rig: [part, 0.25, 0, spineC] },
          { c: at(0.22, 0), ay: uy, az: uz, rx: r[0] * 0.6, ry: r[0] * 0.92, mask: UP, shade: 1, rig: [part, 0.8, 0, spineC] },
          { c: at(0.52, -r[1] * 0.1), ay: uy, az: uz, rx: r[1], ry: r[1] * 1.4, mask: UP, shade: 0.98, rig: [part, 1, 0, spineC] },
          { c: at(0.86, 0), ay: uy, az: uz, rx: r[2] * 1.0, ry: r[2] * 1.2, mask: [0.7, 0.3, 0], shade: 0.95, rig: [part, 1, 0.25, spineC] },
          { c: [x, L.knee[0], L.knee[1] + r[2] * 0.1], ay: (uy + ly) / 2, az: (uz + lz) / 2, rx: r[2] * 1.12, ry: r[2] * 1.25, mask: LOW, shade: 0.92, rig: [part, 1, 0.6, spineC] },
        ];
    rings.push(
      { c: kf(0.2), ay: ly, az: lz, rx: r[3], ry: r[3] * 1.2, mask: LOW, shade: 0.9, rig: [part, 1, 1, spineC] },
      { c: kf(0.5), ay: ly, az: lz, rx: r[3] * 0.96, ry: r[3] * 1.15, mask: LOW, shade: 0.9, rig: [part, 1, 1, spineC] },
      { c: kf(0.52), ay: ly, az: lz, rx: r[3] * 0.96, ry: r[3] * 1.15, mask: SOCK, shade: 0.9, rig: [part, 1, 1, spineC] },
      { c: kf(0.86), ay: ly, az: lz, rx: r[3], ry: r[3] * 1.2, mask: SOCK, shade: 0.9, rig: [part, 1, 1, spineC] },
      { c: [x, L.fet[0], L.fet[1] - r[3] * 0.15], ay: (ly + hy) / 2, az: (lz + hz) / 2, rx: r[3] * 1.25, ry: r[3] * 1.5, mask: SOCK, shade: 0.88, rig: [part, 1, 2.5, spineC] },
    );
    if (spec.paw) {
      rings.push({ c: [x, L.hoof[0] + L.r[4] * 0.7, L.hoof[1] - 0.01], ay: -1, az: 0.2, rx: L.r[4], ry: L.r[4] * 1.5, mask: COAT, shade: 0.9, rig: [part, 1, 3, spineC] });
      rings.push({ c: [x, L.hoof[0] + 0.005, L.hoof[1] + L.r[4] * 0.4], ay: -1, az: 0.1, rx: L.r[4] * 0.95, ry: L.r[4] * 1.6, mask: [0.5, 0.5, 0], shade: 0.75, rig: [part, 1, 3, spineC] });
    } else {
      rings.push({ c: [x, L.hoof[0] + L.r[4] * 1.15, L.hoof[1] - 0.012], ay: hy, az: hz, rx: L.r[3] * 1.1, ry: L.r[3] * 1.25, mask: SOCK, shade: 0.85, rig: [part, 1, 3, spineC] });
      // hoof: dark horn flaring to the ground
      rings.push({ c: [x, L.hoof[0] + L.r[4] * 0.95, L.hoof[1] - 0.008], ay: hy, az: hz, rx: L.r[4] * 0.86, ry: L.r[4] * 0.95, mask: [0, 1, 0], shade: 0.45, rig: [part, 1, 3, spineC] });
      rings.push({ c: [x, L.hoof[0] + 0.004, L.hoof[1] + 0.012], ay: -1, az: 0, rx: L.r[4], ry: L.r[4] * 1.25, mask: [0, 1, 0], shade: 0.4, rig: [part, 1, 3, spineC] });
    }
    tube(b, rings, Math.max(6, S - 4), false, true);
  }

  // ---- tail (part 6)
  {
    const t = spec.tail;
    if (t.kind === 'hair') {
      // a full fall of hair: one teardrop volume, arching out from the dock
      const n = 8;
      const rings: TubeRing[] = [];
      let py = t.y;
      let pz = t.z;
      for (let i = 0; i < n; i++) {
        const f = i / (n - 1);
        const ang = lerp(0.15, 1.5, sstep(0, 0.42, f)); // 0 = straight back, pi/2 = straight down
        const seg = i === 0 ? 0 : t.len / (n - 1);
        py -= Math.sin(ang) * seg;
        pz -= Math.cos(ang) * seg;
        const fat = lerp(0.8, 1.55, sstep(0.05, 0.5, f)) * (1 - sstep(0.62, 1, f) * 0.88);
        rings.push({ c: [0, py, pz], ay: -Math.sin(ang), az: -Math.cos(ang), rx: t.r * fat, ry: t.r * fat * 1.15, mask: POINTS, shade: 0.86 + 0.3 * f, fl: f, rig: [6, f, 0, -1] });
      }
      tube(b, rings, 7, false, true);
    } else {
      const n = t.kind === 'stub' ? 3 : 6;
      const rings: TubeRing[] = [];
      for (let i = 0; i < n; i++) {
        const f = i / (n - 1);
        const ang = lerp(0.35, t.droop, f);
        const y = t.y - Math.sin(ang) * t.len * f;
        const z = t.z - Math.cos(ang) * t.len * f;
        const fat = t.kind === 'bushy' ? Math.sin(Math.min(1, f * 1.5 + 0.25) * Math.PI) * 0.75 + 0.35 : t.kind === 'long' ? 1 - f * 0.25 : 1 - f * 0.7;
        const tipMask: V3 = f > 0.75 && t.kind !== 'stub' ? [0.4, 0.6, 0] : COAT;
        rings.push({ c: [0, y, z], ay: -Math.sin(ang), az: -Math.cos(ang), rx: t.r * fat, ry: t.r * fat, mask: tipMask, shade: 0.95, rig: [6, f, 0, -1] });
      }
      tube(b, rings, 6, false, true);
    }
  }

  // ---- mane and forelock
  if (spec.mane) {
    const m = spec.mane;
    const n = m.cards;
    for (let i = 0; i < n; i++) {
      const f = lerp(0.06, 1, i / (n - 1));
      const k = f * (nk.length - 1);
      const i0 = Math.min(nk.length - 2, Math.floor(k));
      const fr = k - i0;
      const cy = lerp(nk[i0].y, nk[i0 + 1].y, fr);
      const cz = lerp(nk[i0].z, nk[i0 + 1].z, fr);
      const ry = lerp(nk[i0].ry, nk[i0 + 1].ry, fr);
      const rx = lerp(nk[i0].rx, nk[i0 + 1].rx, fr);
      const [ay, az] = dir2(nk[i0].y, nk[i0].z, nk[i0 + 1].y, nk[i0 + 1].z);
      // crest point: perpendicular to the neck, on the top side
      const top: V3 = [0, cy + az * ry * 1.02, cz - ay * ry * 1.02];
      const w = Math.min(1, 0.3 + 0.9 * f);
      const along: V3 = [0, ay, az];
      for (const side of [1, -1]) {
        const hang = m.len * (side > 0 ? 0.8 + rng() * 0.45 : 0.3 + rng() * 0.2);
        const out = rx * 0.82 + 0.03;
        const midp: V3 = [side * out, top[1] - hang * 0.42 - az * 0.02, top[2] - hang * 0.1];
        const end: V3 = [side * (out * 0.92 + 0.015), top[1] - hang, top[2] - hang * 0.22];
        const nrm: V3 = [side * 0.8, 0.6, 0];
        const sh0 = 0.8 + rng() * 0.3;
        void sh0;
        card(b, [0, top[1] + 0.012, top[2]], midp, 0.06, 0.075, along, POINTS, [5, w, 0, 1], 0.04, 0.45, nrm);
        card(b, midp, end, 0.075, 0.05, along, POINTS, [5, w, 0, 1], 0.45, 1, [side, 0.15, 0]);
      }
    }
    // forelock, falling between the ears
    const p = hd[0];
    const q = hd[1];
    const [fy, fz] = dir2(p.y, p.z, q.y, q.z);
    const fTop: V3 = [0, p.y + fz * p.ry * 1.05 - fy * 0.03, p.z - fy * p.ry * 1.05 - fz * 0.03];
    const fEnd: V3 = [0.012, q.y + fz * q.ry * 1.12 + fy * 0.06, q.z - fy * q.ry * 1.12 + fz * 0.06];
    card(b, fTop, fEnd, 0.05, 0.022, [1, 0, 0], POINTS, [5, 1, 1, 1], 0.05, 0.6, [0, 0.5, 0.85]);
  }

  // ---- horns
  if (spec.horns === 'ibex' || spec.horns === 'antler' || spec.horns === 'tusk') {
    const p = hd[0];
    const HORN: V3 = [0.2, 0.2, 0.9];
    for (const sx of [-1, 1]) {
      const rings: TubeRing[] = [];
      const n = spec.horns === 'tusk' ? 3 : 7;
      for (let i = 0; i < n; i++) {
        const f = i / (n - 1);
        let y: number;
        let z: number;
        let x: number;
        let r: number;
        if (spec.horns === 'ibex') {
          const a = f * 2.3;
          y = p.y + p.ry * 0.7 + Math.sin(a) * 0.36;
          z = p.z - 0.02 - (1 - Math.cos(a)) * 0.36;
          x = sx * (0.045 + f * 0.1);
          r = 0.034 * (1 - f * 0.8);
        } else if (spec.horns === 'antler') {
          y = p.y + p.ry * 0.7 + f * 0.5;
          z = p.z - 0.02 - Math.sin(f * 2.2) * 0.2;
          x = sx * (0.05 + f * 0.26);
          r = 0.022 * (1 - f * 0.7);
        } else {
          const e = hd[hd.length - 2];
          y = e.y - 0.01 + f * 0.07;
          z = e.z + 0.02 + f * 0.03;
          x = sx * (e.rx * 0.9 + f * 0.035);
          r = 0.014 * (1 - f * 0.8);
        }
        rings.push({ c: [x, y, z], ay: 0.8, az: -0.6, rx: r, ry: r, mask: HORN, shade: 0.9, rig: [5, 1, 1, 1] });
      }
      tube(b, rings, 5, false, true);
      if (spec.horns === 'antler') {
        // tines
        for (const f of [0.35, 0.6, 0.85]) {
          const y = p.y + p.ry * 0.7 + f * 0.5;
          const z = p.z - 0.02 - Math.sin(f * 2.2) * 0.2;
          const x = sx * (0.05 + f * 0.26);
          tube(b, [
            { c: [x, y, z], ay: 0.6, az: 0.8, rx: 0.014, ry: 0.014, mask: HORN, shade: 0.9, rig: [5, 1, 1, 1] },
            { c: [x + sx * 0.03, y + 0.1, z + 0.14], ay: 0.6, az: 0.8, rx: 0.004, ry: 0.004, mask: HORN, shade: 1, rig: [5, 1, 1, 1] },
          ], 4, false, true);
        }
      }
    }
  }

  // ---- tack: saddle, blanket, girth, bridle (painted by the "white" mask as cloth/leather)
  if (spec.tack) {
    const TACK_L: V3 = [0, 0, 0.35]; // leather: low values of the white channel carry tack tints
    const sy = spec.seat[0];
    const sz = spec.seat[1];
    // blanket: a slightly larger shell over the barrel
    const blanket: TubeRing[] = [];
    for (const dz of [-0.36, -0.2, 0.0, 0.2, 0.34]) {
      const z = sz + dz;
      const k = sp.findIndex((r) => r.z > z);
      const a = sp[Math.max(0, k - 1)];
      const c2 = sp[Math.max(1, k)];
      const f = (z - a.z) / (c2.z - a.z);
      const y = lerp(a.y, c2.y, f);
      const rx = lerp(a.rx, c2.rx, f) + 0.014;
      const ry = lerp(a.ry, c2.ry, f) + 0.014;
      blanket.push({ c: [0, y, z], ay: 0, az: 1, rx, ry, ryb: 0.01, mask: [0, 0, 0.75], shade: 1, rig: [0, 0, 0, sc(z)] });
    }
    tube(b, blanket, S, true, true);
    // saddle seat with pommel and cantle
    const seatRings: TubeRing[] = [
      { c: [0, sy - 0.06, sz - 0.3], ay: 0.5, az: 0.86, rx: 0.14, ry: 0.1, mask: TACK_L, shade: 0.9, rig: [0, 0, 0, sc(sz - 0.3)] },
      { c: [0, sy - 0.035, sz - 0.2], ay: 0, az: 1, rx: 0.2, ry: 0.06, ryb: 0.1, mask: TACK_L, shade: 1, rig: [0, 0, 0, sc(sz - 0.2)] },
      { c: [0, sy - 0.08, sz], ay: 0, az: 1, rx: 0.21, ry: 0.03, ryb: 0.12, mask: TACK_L, shade: 1, rig: [0, 0, 0, sc(sz)] },
      { c: [0, sy - 0.05, sz + 0.2], ay: 0, az: 1, rx: 0.17, ry: 0.06, ryb: 0.1, mask: TACK_L, shade: 1, rig: [0, 0, 0, sc(sz + 0.2)] },
      { c: [0, sy + 0.02, sz + 0.28], ay: -0.5, az: 0.86, rx: 0.07, ry: 0.07, mask: TACK_L, shade: 0.9, rig: [0, 0, 0, sc(sz + 0.28)] },
    ];
    tube(b, seatRings, S, true, true);
    // stirrup leathers and irons
    for (const sx of [-1, 1]) {
      const x = sx * 0.34;
      b.rig = [0, 0, 0, sc(sz)];
      // hung where the rider's boot is (animator.ts): the iron faces forward, the foot goes through it
      card(b, [x, sy - 0.2, sz + 0.11], [x + sx * 0.02, sy - 0.47, sz + 0.17], 0.02, 0.02, [0, 0, 1], TACK_L, [0, 0, 0, sc(sz)], 0, 0, [sx, 0, 0]);
      const g = new THREE.TorusGeometry(0.062, 0.011, 4, 10);
      b.push().translate(x + sx * 0.02, sy - 0.53, sz + 0.175);
      b.add(g, new THREE.Color(0, 0, 0.2), [0.8, 0]);
      b.pop();
    }
    // bridle: a band round the brow and throat, a noseband, cheek straps down to the bit rings, and the reins back
    // along the neck to lie knotted on the withers under the rider's hands
    const HEAD_RIG: Rig4 = [5, 1, 1, 1];
    const TACK_C: V3 = [0, 0, 0.75];
    const TACK_R: V3 = [0, 0, 0.55];
    const loop = (i: number, f: number, half: number, mask: V3): V3 => {
      const h0 = hd[i];
      const h1 = hd[i + 1];
      const [ay, az] = dir2(h0.y, h0.z, h1.y, h1.z);
      const y = lerp(h0.y, h1.y, f);
      const z = lerp(h0.z, h1.z, f);
      const rx = lerp(h0.rx, h1.rx, f) + 0.007;
      const ry = lerp(h0.ry, h1.ry, f) + 0.007;
      const ryb = lerp(h0.ryb ?? h0.ry, h1.ryb ?? h1.ry, f) + 0.007;
      tube(b, [-half, half].map((d): TubeRing => ({ c: [0, y + ay * d, z + az * d], ay, az, rx, ry, ryb, mask, shade: 1, rig: HEAD_RIG })), S, false, false);
      return [rx, y, z];
    };
    const brow = loop(0, 0.62, 0.014, TACK_C);
    const nose = loop(2, 0.62, 0.013, TACK_R);
    for (const sx of [-1, 1]) {
      const along: V3 = [0, 0.58, 0.81];
      const bit: V3 = [sx * 0.077, 1.43, 1.402];
      const pb: V3 = [sx * (brow[0] + 0.002), brow[1] - 0.02, brow[2] - 0.016];
      const pn: V3 = [sx * (nose[0] + 0.002), nose[1] - 0.012, nose[2] - 0.01];
      card(b, pb, pn, 0.012, 0.012, along, TACK_R, HEAD_RIG, 0, 0, [sx, 0, 0]);
      card(b, pn, bit, 0.012, 0.01, along, TACK_R, HEAD_RIG, 0, 0, [sx, 0, 0]);
      b.rig = HEAD_RIG;
      const ring = new THREE.TorusGeometry(0.02, 0.006, 4, 8);
      b.push().translate(bit[0] + sx * 0.004, bit[1], bit[2]).rotate(0, Math.PI / 2, 0);
      b.add(ring, new THREE.Color(0, 0, 0.2), [0.8, 0]);
      b.pop();
      // the rein: under the jaw, up the side of the neck, over the crest to the knot
      const r1: V3 = [sx * 0.165, 1.55, 0.98];
      const r2: V3 = [sx * 0.075, 1.555, 0.54];
      const up: V3 = [0, 1, 0];
      const END: Rig4 = [0, 0, 0, sc(0.52)];
      card(b, bit, r1, 0.012, 0.013, up, TACK_R, HEAD_RIG, 0, 0, [sx, 0, 0], [5, 0.75, 0, 1]);
      card(b, r1, r2, 0.013, 0.013, up, TACK_R, [5, 0.75, 0, 1], 0, 0, [sx, 0, 0], END);
      // the two reins are one loop: it closes across the withers, a tassel at the join
      card(b, r2, [0, 1.555, 0.52], 0.013, 0.013, up, TACK_R, END, 0, 0, [0, 0, -1]);
    }
    b.rig = [0, 0, 0, sc(0.52)];
    b.push().translate(0, 1.538, 0.52);
    b.add(new THREE.IcosahedronGeometry(0.026, 0), new THREE.Color(0, 0, 0.75), [0.95, 0]);
    b.pop();
  }

  const geo = b.build(false, true);
  return geo;
}

// ---------------------------------------------------------------- shader

const QUAD_VERT_CORE = /* glsl */ `
attribute vec3 aColor;
attribute vec2 aData;
attribute vec4 aRig;
attribute vec4 aAnim;   // phase, gait, turn, head
attribute vec4 aAnim2;  // rear, act, dead, flash
attribute vec4 aCoat;   // rgb coat, a white markings
attribute vec4 aCoat2;  // rgb points, a seed
uniform vec3 uHip[4];
uniform vec3 uKnee[4];
uniform vec3 uFet[4];
uniform vec3 uNeckBase;
uniform vec3 uHeadPivot;
uniform vec3 uTailBase;
uniform vec4 uBody; // centre y, half length, hind pivot y, front pivot y
#ifdef QUAD_POSED
// A posed body (the horse) has no stride in here. Its legs and trunk come
// from the gait model (src/actors/gait.ts), a row of this texture an
// instance, seven texels: the four legs' (hip, knee, hoof, splay), how far
// the top of each leg slides along the trunk, how far each leg lengthens,
// then the trunk's (bounce, pitch, flex, nod). The model does this same
// arithmetic to know where a sole is: keep the two in step.
uniform highp sampler2D uPose;
#endif

void rX(inout vec3 p, inout vec3 n, vec3 piv, float a) {
  float c = cos(a), s = sin(a);
  vec3 d = p - piv;
  p = piv + vec3(d.x, d.y * c + d.z * s, -d.y * s + d.z * c);
  n = vec3(n.x, n.y * c + n.z * s, -n.y * s + n.z * c);
}
void rY(inout vec3 p, inout vec3 n, vec3 piv, float a) {
  float c = cos(a), s = sin(a);
  vec3 d = p - piv;
  p = piv + vec3(d.x * c + d.z * s, d.y, -d.x * s + d.z * c);
  n = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c);
}
void rZ(inout vec3 p, inout vec3 n, vec3 piv, float a) {
  float c = cos(a), s = sin(a);
  vec3 d = p - piv;
  p = piv + vec3(d.x * c - d.y * s, d.x * s + d.y * c, d.z);
  n = vec3(n.x * c - n.y * s, n.x * s + n.y * c, n.z);
}
vec4 gaitOff(float g) {
  vec4 w = vec4(.25, .75, 0., .5), t = vec4(.5, 0., 0., .5), c = vec4(.3, .6, 0., .3), l = vec4(.5, .62, 0., .12);
  if (g < 2.0) return mix(w, t, clamp(g - 1.0, 0.0, 1.0));
  if (g < 3.0) return mix(t, c, g - 2.0);
  return mix(c, l, clamp(g - 3.0, 0.0, 1.0));
}
vec3 gaitPar(float g) {
  vec3 s0 = vec3(.62, 0., 0.), w = vec3(.62, .26, .55), t = vec3(.5, .36, .85), c = vec3(.42, .46, 1.05), l = vec3(.32, .62, 1.35);
  if (g < 1.0) return mix(s0, w, max(g, 0.0));
  if (g < 2.0) return mix(w, t, g - 1.0);
  if (g < 3.0) return mix(t, c, g - 2.0);
  return mix(c, l, clamp(g - 3.0, 0.0, 1.0));
}
vec3 legAng(float off, float ph, vec3 gp, float hind) {
  float p = fract(ph + off);
  float d = gp.x;
  float s, lift;
  if (p < d) { s = mix(1.0, -1.0, p / d); lift = 0.0; }
  else { float u = (p - d) / (1.0 - d); float e = u * u * (3.0 - 2.0 * u); s = mix(-1.0, 1.0, e); lift = sin(3.14159 * u); }
  float upper = s * gp.y + lift * gp.z * mix(0.12, 0.26, hind);
  float lower = lift * gp.z * mix(-1.0, 0.9, hind);
  float hoof = -lift * gp.z * mix(0.75, 0.95, hind);
  return vec3(upper, lower, hoof);
}

// Animates the vertex in model space. Returns the rest-pose position for patterns.
void quadAnimate(inout vec3 p, inout vec3 n) {
  float part = aRig.x;
  float sc = aRig.w;
  float ph = aAnim.x, g = aAnim.y, turn = aAnim.z, headP = aAnim.w;
  float rear = aAnim2.x, act = aAnim2.y, dead = aAnim2.z;
  float seed = aCoat2.a;
  float p2 = ph * 6.2831853;
  float wWalk = smoothstep(0.2, 1.0, g) * (1.0 - smoothstep(1.4, 2.0, g));
  float wTrot = smoothstep(1.3, 2.0, g) * (1.0 - smoothstep(2.2, 3.0, g));
  float wGal = smoothstep(2.2, 3.2, g);
  float gFull = smoothstep(3.0, 4.0, g);
  float tIdle = uTime * (0.8 + seed * 0.5) + seed * 40.0;
#ifdef QUAD_POSED
  vec4 trunk = texelFetch(uPose, ivec2(6, gl_InstanceID), 0);
#endif

  if (part > 0.5 && part < 4.5) {
    int li = int(part - 0.5);
    float hind = step(1.5, float(li));
#ifdef QUAD_POSED
    // rear, buck and death are in the pose already
    vec4 leg = texelFetch(uPose, ivec2(li, gl_InstanceID), 0);
    vec3 ang = leg.xyz;
    float slide = texelFetch(uPose, ivec2(4, gl_InstanceID), 0)[li];
    float stretch = texelFetch(uPose, ivec2(5, gl_InstanceID), 0)[li];
    ang.x += act * mix(0.75, -0.6, hind);
    ang.y += act * mix(0.25, 0.0, hind);
#else
    vec3 gp = gaitPar(g);
    vec4 offs = gaitOff(g);
    float off = li == 0 ? offs.x : li == 1 ? offs.y : li == 2 ? offs.z : offs.w;
    vec3 ang = legAng(off, ph, gp, hind);
    // rearing: forelegs tuck and paw; bucking: hind legs kick out
    float rUp = max(rear, 0.0), rDn = max(-rear, 0.0);
    float paw = sin(uTime * 9.0 + float(li) * 2.0) * 0.3;
    if (hind < 0.5) {
      ang.x += rUp * (0.55 + paw * 0.4) - rDn * 0.25;
      ang.y -= rUp * (1.5 + paw);
      ang.z -= rUp * 0.6;
    } else {
      ang.x -= rUp * 0.5 + rDn * 0.85;
      ang.y += rUp * 0.35 - rDn * 0.3;
    }
    // lunge: reach with the forelegs, drive with the hind
    ang.x += act * mix(0.75, -0.6, hind);
    ang.y += act * mix(0.25, 0.0, hind);
    // death: legs go slack and fold
    ang.x = mix(ang.x, mix(0.5, -0.35, hind), dead);
    ang.y = mix(ang.y, mix(-0.9, 0.7, hind), dead);
#endif
    float fetW = step(1.5, aRig.z);
    float kneeW = aRig.z - 2.0 * fetW;
    float tipW = step(2.75, aRig.z);
    kneeW = clamp(aRig.z, 0.0, 1.0);
    vec3 hip = uHip[li], knee = uKnee[li], fet = uFet[li];
    rX(p, n, fet, ang.z * tipW + ang.z * 0.5 * (fetW - tipW));
    rX(p, n, knee, ang.y * kneeW);
#ifdef QUAD_POSED
    // the leg lengthens between hip and fetlock
    p.y += (stretch - 1.0) * (clamp(position.y, fet.y, hip.y) - hip.y) * aRig.y;
#endif
    rX(p, n, hip, ang.x * aRig.y);
#ifdef QUAD_POSED
    // it splays at the hip, and its top slides along the trunk
    rZ(p, n, vec3(hip.x, hip.y, 0.0), leg.w * aRig.y);
    p.z += slide * aRig.y;
#endif
  } else if (part > 4.5 && part < 5.5) {
    float w = aRig.y;
#ifdef QUAD_POSED
    float nod = trunk.w;
#else
    float nod = wWalk * 0.05 * sin(p2 * 2.0) + wGal * 0.13 * cos(p2 - 3.4);
#endif
    float idle = (1.0 - smoothstep(0.0, 0.6, g)) * (sin(tIdle * 0.5) * 0.03);
    float neckA = (headP < 0.0 ? headP * 1.2 : headP * 0.28) + nod + idle + act * -0.25 - dead * 0.8 + max(rear, 0.0) * 0.2;
    vec3 hp = uHeadPivot; vec3 hn = vec3(0.0, 1.0, 0.0);
    rX(p, n, uNeckBase, neckA * w);
    rX(hp, hn, uNeckBase, neckA);
    // the head keeps its own angle to the ground, and snaps on a bite
    float headA = -neckA * 0.55 + act * 0.35 * sin(uTime * 22.0);
    rX(p, n, hp, headA * aRig.z);
    // look into the turn
    rY(p, n, uNeckBase, turn * 0.55 * w);
    // mane streams
    float fl = aData.y;
    if (fl > 0.0) {
      // the one wind over the body: it combs the mane downwind, and a gust lifts it and sets it flying
      mat4 wm = modelMatrix * instanceMatrix;
      vec2 wo = wm[3].xz;
      float wg = windGust(wo);
      float wl = windLevel(windSpeed(wo));
      vec3 wd = transpose(mat3(wm)) * vec3(uWind.x, 0.0, uWind.y);
      wd /= max(length(wd), 1e-4);
      float sp = 0.3 + g * 0.5 + wg * 0.9;
      p.x += sin(uTime * (3.0 + g + wg * 4.0) + p.z * 6.0 + seed * 9.0) * 0.03 * fl * sp;
      p.z -= fl * fl * 0.07 * g * 0.5;
      p.xz += wd.xz * fl * fl * 0.1 * wl;
      p.y += fl * 0.035 * g * (0.6 + 0.4 * sin(uTime * 7.0 + p.z * 9.0)) + fl * 0.05 * wg * (0.7 + 0.3 * sin(uTime * 9.0 + p.z * 11.0));
    }
  } else if (part > 5.5) {
    float w = aRig.y;
    float lift = wGal * 1.0 + wTrot * 0.35 + max(rear, 0.0) * 0.5;
    float swish = (1.0 - wGal) * sin(tIdle * 1.3) * 0.35 + wGal * sin(uTime * 9.0 + seed * 5.0) * 0.12;
    rX(p, n, uTailBase, -lift * w * 0.95);
    rY(p, n, uTailBase, swish * w);
    float fl = aData.y;
    p.x += sin(uTime * 6.0 + p.y * 8.0 + seed * 3.0) * 0.03 * fl * (0.4 + g * 0.3);
  }

  // ---- whole-body motion (must match trunkTransform() in TypeScript)
  vec3 bc = vec3(0.0, uBody.x, 0.0);
#ifdef QUAD_POSED
  float flex = trunk.z;
  float pitch = trunk.y;
  float bounce = trunk.x;
  // breath lifts the trunk, not a planted leg
  float breath = part > 0.5 && part < 4.5 ? 1.0 - aRig.y : 1.0;
#else
  float flex = smoothstep(2.6, 4.0, g) * 0.17 * cos(p2 - 5.78);
  float pitch = wGal * mix(0.045, 0.075, gFull) * cos(p2 - 0.63);
  float bounce = wWalk * 0.012 * sin(p2 * 2.0) + wTrot * 0.04 * sin(p2 * 2.0 + 0.6) + wGal * mix(0.045, 0.075, gFull) * cos(p2 - 5.97);
  float breath = 1.0;
#endif
  rX(p, n, bc, sc < 0.0 ? flex * -sc : -flex * 0.5 * sc);
  rX(p, n, bc, pitch);
  // breathing
  bounce += breath * (1.0 - smoothstep(0.0, 0.6, g)) * sin(tIdle * 1.6) * 0.004;
  p.y += bounce;
  if (rear > 0.0) rX(p, n, vec3(0.0, uBody.z * 0.5, uHip[2].z), rear * 0.82);
  else if (rear < 0.0) rX(p, n, vec3(0.0, uBody.w * 0.5, uHip[0].z), rear * 0.5);
  p.z += act * 0.3 * uBody.y;
  p.y -= act * 0.06 * (1.0 - abs(sc)) * uBody.x;
  float roll = -turn * 0.22 * smoothstep(0.5, 4.0, g);
  rZ(p, n, vec3(0.0), roll);
  if (dead > 0.0) {
    // topple onto the flank and settle
    rZ(p, n, vec3(0.0, 0.0, 0.0), dead * 1.5);
    p.y += dead * uBody.x * 0.22;
  }
}
`;

const QUAD_VERT = /* glsl */ `
${GLSL_COMMON}
${QUAD_VERT_CORE}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vMask;
varying vec2 vData;
varying vec3 vRest;
varying vec4 vCoat;
varying vec4 vCoat2;
varying float vFlash;
void main() {
  vec3 p = position;
  vec3 n = normal;
  vRest = position;
  quadAnimate(p, n);
  mat4 m = modelMatrix * instanceMatrix;
  vec4 wp = m * vec4(p, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(m) * n);
  vMask = aColor;
  vData = aData;
  vCoat = aCoat;
  vCoat2 = aCoat2;
  vFlash = aAnim2.w;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const QUAD_DEPTH_VERT = /* glsl */ `
uniform float uTime;
${WIND_GLSL}
${QUAD_VERT_CORE}
void main() {
  vec3 p = position;
  vec3 n = normal;
  quadAnimate(p, n);
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(p, 1.0);
}`;

const QUAD_FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_SHADOW}
${GLSL_LIGHT}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vMask;
varying vec2 vData;
varying vec3 vRest;
varying vec4 vCoat;
varying vec4 vCoat2;
varying float vFlash;
uniform float uPattern;
uniform float uBelly;
uniform float uBodyY;
uniform vec3 uTack;   // saddle leather
uniform vec3 uCloth;  // blanket
uniform vec4 uSpirit; // rgb glow colour, a amount (ghost horses)
void main() {
  {
    // a beast between the lens and the rider opens up, and one the lens is pressed against dissolves
    // (never the part of a horse under its own rider: the cut stops short of the rider's seat)
    vec3 cf = uFocus.xyz - uCamPos;
    float fl = length(cf);
    vec3 cd = cf / max(fl, 0.001);
    vec3 rel = vWorld - uCamPos;
    float along = dot(rel, cd);
    float off = length(rel - cd * along);
    float hole = uFocus.w * (1.0 - smoothstep(0.7, 1.5 + along * 0.1, off)) * step(0.0, along) * (1.0 - smoothstep(fl - 2.6, fl - 1.7, along));
    hole = max(hole, uNearFade * (1.0 - smoothstep(0.5, 1.6, length(rel))));
    if (hole > fract(dot(gl_FragCoord.xy, vec2(0.7548777, 0.5698403)))) discard;
  }
  vec3 N = normalize(vNormal);
  // hair cards are lit as a soft mass, not as flat planes
  if (vData.y > 0.001) N = normalize(vec3(N.x * 0.45, abs(N.y) + 0.75, N.z * 0.45));
  else if (!gl_FrontFacing) N = -N;
  float seed = vCoat2.a;
  vec3 coat = vCoat.rgb;
  vec3 points = vCoat2.rgb;
  // countershading: lighter underneath
  float under = smoothstep(0.1, -0.7, normalize(vNormal).y);
  coat = mix(coat, coat * uBelly + (uBelly - 1.0) * 0.12, under * step(1.01, uBelly) );
  // coat patterns in the rest pose so they do not swim
  if (uPattern > 0.5 && uPattern < 1.5) {
    // rosettes
    vec2 q = vec2(atan(vRest.x, vRest.y - 0.6) * 0.5, vRest.z) * 9.0 + seed * 7.0;
    vec2 c = fract(q) - 0.5 + (vec2(hash12(floor(q)), hash12(floor(q) + 3.1)) - 0.5) * 0.5;
    float ring = smoothstep(0.34, 0.26, length(c)) * smoothstep(0.1, 0.17, length(c));
    coat = mix(coat, points, ring * 0.85 * step(0.25, hash12(floor(q) + 9.0)));
  } else if (uPattern > 1.5 && uPattern < 2.5) {
    // dapples and sun-bleach: big soft variation
    float d = texture2D(uNoiseTex, vRest.zy * 0.9 + seed * 3.0).g;
    coat *= 0.9 + d * 0.22;
  } else if (uPattern > 2.5) {
    float d = texture2D(uNoiseTex, vRest.zy * 3.0 + vRest.x).g;
    coat *= 0.82 + smoothstep(0.3, 0.7, d) * 0.3;
  }
  // markings: socks and blaze appear per animal
  float low = step(vRest.y, uBodyY * 0.5);
  float mkey = seed * 91.0 + low * (1.0 + step(0.0, vRest.x) * 3.0 + step(0.0, vRest.z) * 7.0);
  float white = step(0.9, vMask.b) * step(1.0 - vCoat.a, hash12(vec2(mkey, 1.7)));
  // loose brushwork in the rest pose: broad value strokes along the body
  float br = texture2D(uNoiseTex, vec2(vRest.z * 0.55 + vRest.x * 0.2, vRest.y * 1.4) + seed).b;
  coat *= 0.9 + br * 0.2;
  vec3 alb = coat * vMask.r + points * vMask.g;
  // tack reuses the white channel: 0.35 leather, 0.75 cloth, 1.0 true white
  float isTack = step(vMask.r + vMask.g, 0.01);
  vec3 tack = mix(uTack, uCloth, step(0.65, vMask.b));
  // bridle and reins: pale worked leather, or they are lost against a dark coat
  tack = mix(tack, vec3(0.74, 0.55, 0.3), step(0.45, vMask.b) * step(vMask.b, 0.65));
  alb = mix(alb, vec3(0.9, 0.88, 0.84), white * (1.0 - isTack));
  alb = mix(alb, tack, isTack);
  alb *= vData.x;
  Paint s;
  s.albedo = alb;
  s.N = N;
  s.shadow = cloudShadow(vWorld) * sunShadow(vWorld + N * 0.05, dot(N, uSunDir));
  s.ao = mix(0.75, 1.0, smoothstep(-0.9, 0.2, normalize(vNormal).y));
  s.wrap = 0.22;
  s.sheen = 0.32;
  s.gloss = 0.07 + uWeather.x * 0.3;
${HAND_QUAD_FRAG}  vec3 col = paintLight(s, vWorld);
  col += moonRim(s.albedo, N, vWorld);
  col = mix(col, vec3(2.4, 2.2, 1.9), vFlash);
  float alpha = 1.0;
  if (uSpirit.a > 0.0) {
    vec3 V = normalize(uCamPos - vWorld);
    float rim = pow(1.0 - saturate(dot(N, V)), 2.0);
    col = mix(col, uSpirit.rgb * (0.5 + rim * 2.6), uSpirit.a);
  }
  gl_FragColor = vec4(applyHaze(col, vWorld), alpha);
}`;

// ---------------------------------------------------------------- instanced herd

export interface CoatLook {
  coat: THREE.ColorRepresentation;
  points: THREE.ColorRepresentation;
  white: number; // 0..1 chance-ish of markings
}

export class QuadMesh {
  readonly spec: QuadBody;
  readonly mesh: THREE.InstancedMesh;
  readonly material: THREE.ShaderMaterial;
  readonly capacity: number;
  private aAnim: THREE.InstancedBufferAttribute;
  private aAnim2: THREE.InstancedBufferAttribute;
  private aCoat: THREE.InstancedBufferAttribute;
  private aCoat2: THREE.InstancedBufferAttribute;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private s = new THREE.Vector3();
  private p = new THREE.Vector3();
  private c = new THREE.Color();
  /** A posed body's poses (the gait model's), POSE_SIZE numbers an instance, and the texture the shader reads them from. */
  private pose: Float32Array | null = null;
  private poseTex: THREE.DataTexture | null = null;

  /** `posed`: the body is moved by the gait model's pose (setPose) and not by the shader's own stride: the horse. */
  constructor(spec: QuadBody, capacity: number, engine: Engine | null, opts: { tack?: boolean; spirit?: THREE.Vector4; seed?: number; posed?: boolean } = {}) {
    this.spec = spec;
    this.capacity = capacity;
    const geo = buildQuadGeometry({ ...spec, tack: opts.tack ?? spec.tack }, opts.seed ?? 1);
    this.aAnim = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    this.aAnim2 = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    this.aCoat = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    this.aCoat2 = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    for (const a of [this.aAnim, this.aAnim2, this.aCoat, this.aCoat2]) a.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aAnim', this.aAnim);
    geo.setAttribute('aAnim2', this.aAnim2);
    geo.setAttribute('aCoat', this.aCoat);
    geo.setAttribute('aCoat2', this.aCoat2);
    const F = spec.front;
    const H = spec.hind;
    const rig = {
      uHip: { value: [new THREE.Vector3(F.x, F.hip[0], F.hip[1]), new THREE.Vector3(-F.x, F.hip[0], F.hip[1]), new THREE.Vector3(H.x, H.hip[0], H.hip[1]), new THREE.Vector3(-H.x, H.hip[0], H.hip[1])] },
      uKnee: { value: [new THREE.Vector3(F.x, F.knee[0], F.knee[1]), new THREE.Vector3(-F.x, F.knee[0], F.knee[1]), new THREE.Vector3(H.x, H.knee[0], H.knee[1]), new THREE.Vector3(-H.x, H.knee[0], H.knee[1])] },
      uFet: { value: [new THREE.Vector3(F.x, F.fet[0], F.fet[1]), new THREE.Vector3(-F.x, F.fet[0], F.fet[1]), new THREE.Vector3(H.x, H.fet[0], H.fet[1]), new THREE.Vector3(-H.x, H.fet[0], H.fet[1])] },
      uNeckBase: { value: new THREE.Vector3(0, spec.neck[0].y, spec.neck[0].z) },
      uHeadPivot: { value: new THREE.Vector3(0, spec.head[0].y, spec.head[0].z) },
      uTailBase: { value: new THREE.Vector3(0, spec.tail.y, spec.tail.z) },
      uBody: { value: new THREE.Vector4((F.hip[0] + H.hip[0]) * 0.5 + 0.08, spec.spine[spec.spine.length - 1].z, H.hip[0], F.hip[0]) },
    } as Record<string, THREE.IUniform>;
    const defines: Record<string, string> = {};
    if (opts.posed) {
      this.pose = new Float32Array(capacity * POSE_SIZE);
      // the pose at rest: no joint turned, no leg lengthened
      for (let i = 0; i < capacity; i++) for (let f = 0; f < 4; f++) this.pose[i * POSE_SIZE + 20 + f] = 1;
      this.poseTex = new THREE.DataTexture(this.pose, POSE_SIZE / 4, capacity, THREE.RGBAFormat, THREE.FloatType);
      this.poseTex.minFilter = THREE.NearestFilter;
      this.poseTex.magFilter = THREE.NearestFilter;
      this.poseTex.generateMipmaps = false;
      this.poseTex.needsUpdate = true;
      rig.uPose = { value: this.poseTex };
      defines.QUAD_POSED = '';
    }
    this.material = new THREE.ShaderMaterial({
      ...BODY_STENCIL,
      defines,
      uniforms: {
        ...globalUniforms(),
        ...rig,
        uPattern: { value: spec.pattern },
        uBelly: { value: spec.belly },
        uBodyY: { value: (F.hip[0] + H.hip[0]) * 0.5 },
        uTack: { value: new THREE.Color(0x5a3320) },
        uCloth: { value: new THREE.Color(0x9a2a22) },
        uSpirit: { value: opts.spirit ?? new THREE.Vector4(0, 0, 0, 0) },
      },
      vertexShader: QUAD_VERT,
      fragmentShader: QUAD_FRAG,
      side: THREE.DoubleSide,
      transparent: false,
    });
    this.mesh = new THREE.InstancedMesh(geo, this.material, capacity);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (engine) {
      const depth = new THREE.ShaderMaterial({
        defines,
        uniforms: { uTime: globalUniforms().uTime, uWind: globalUniforms().uWind, uWindT: globalUniforms().uWindT, ...rig },
        vertexShader: QUAD_DEPTH_VERT,
        fragmentShader: `void main(){ gl_FragColor = vec4(1.0); }`,
        side: THREE.DoubleSide,
        colorWrite: false,
      });
      engine.castShadow(this.mesh, depth);
    }
  }

  get count(): number {
    return this.mesh.count;
  }
  set count(n: number) {
    this.mesh.count = n;
  }

  /** Place instance i. `pitch` tilts it to the slope (nose up +). */
  place(i: number, x: number, y: number, z: number, yaw: number, scale = 1, pitch = 0, roll = 0): void {
    this.e.set(-pitch, yaw, roll, 'YXZ');
    this.q.setFromEuler(this.e);
    this.p.set(x, y, z);
    this.s.set(scale, scale, scale);
    this.m.compose(this.p, this.q, this.s);
    this.mesh.setMatrixAt(i, this.m);
  }

  setAnim(i: number, a: QuadAnim): void {
    const A = this.aAnim.array as Float32Array;
    const B = this.aAnim2.array as Float32Array;
    const o = i * 4;
    A[o] = a.phase % 64;
    A[o + 1] = a.gait;
    A[o + 2] = a.turn;
    A[o + 3] = a.head;
    B[o] = a.rear;
    B[o + 1] = a.act;
    B[o + 2] = a.dead;
    B[o + 3] = a.flash;
  }

  /** The gait model's pose for instance i of a posed body (Gait.pose). */
  setPose(i: number, pose: Float32Array): void {
    this.pose!.set(pose, i * POSE_SIZE);
  }

  setCoat(i: number, look: CoatLook, seed: number): void {
    const A = this.aCoat.array as Float32Array;
    const B = this.aCoat2.array as Float32Array;
    const o = i * 4;
    this.c.set(look.coat);
    A[o] = this.c.r;
    A[o + 1] = this.c.g;
    A[o + 2] = this.c.b;
    A[o + 3] = look.white;
    this.c.set(look.points);
    B[o] = this.c.r;
    B[o + 1] = this.c.g;
    B[o + 2] = this.c.b;
    B[o + 3] = seed;
    this.aCoat.needsUpdate = true;
    this.aCoat2.needsUpdate = true;
  }

  commit(): void {
    this.mesh.instanceMatrix.needsUpdate = true;
    this.aAnim.needsUpdate = true;
    this.aAnim2.needsUpdate = true;
    if (this.poseTex) this.poseTex.needsUpdate = true;
  }
}

/** Horse coat colours of the steppe. */
export const HORSE_COATS: CoatLook[] = [
  { coat: 0x7a4526, points: 0x15100d, white: 0.45 }, // bay
  { coat: 0x9a5a2c, points: 0x8a5028, white: 0.6 }, // chestnut
  { coat: 0x3a2a22, points: 0x0e0b0a, white: 0.35 }, // dark bay
  { coat: 0x1c1a1b, points: 0x0a0909, white: 0.3 }, // black
  { coat: 0xc8a46a, points: 0x1c1512, white: 0.35 }, // buckskin
  { coat: 0xd8b878, points: 0xeee2c8, white: 0.5 }, // palomino
  { coat: 0xb9b6b0, points: 0x4a4848, white: 0.2 }, // grey
  { coat: 0x9c8468, points: 0x2a2018, white: 0.3 }, // dun
  { coat: 0x5c3a28, points: 0x241812, white: 0.7 }, // liver chestnut
];
