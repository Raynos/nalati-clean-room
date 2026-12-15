// A person of order 2.9 as the game moves him (the rider, Marat, the rider on
// the far bank; tools/bodies/human.mjs builds them).
//
// His first eighteen joints are V1's, in V1's order and at V1's places, so
// the game's own animator (animator.ts) moves him bone for bone: on his own
// (a person of the cast has an animator of his own) or as the shadow of a V1
// figure the game already moves (the player: `follow`).
//
// What V1's body could not do is done here, after the animator:
//  - In the saddle he is placed, not posed: his seat on the saddle, each boot
//    on its stirrup's tread and each hand at its rein, by the limb's own two
//    joints. He stands in the stirrups by `stand`: the seat leaves the
//    saddle, the boots stay where they are and the knees take it.
//  - His fingers close on what he holds, his skirts ride on his thighs, his
//    braid hangs and swings, his eyes blink and turn to what he looks at,
//    his jaw moves when he speaks.
//  - Marat's staff walks with him and his hand stays on it.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { HumanAnimator, type HumanState } from './animator.ts';
import { BONE, BONE_COUNT, LID_OPEN, type Human } from './humanoid.ts';
import { loadBodyFile, SkinBody, type BodyFile } from './skin-body.ts';
import type { BodyCoat } from './body-material.ts';

/**
 * What a rider sits on: the saddle's seat, the stirrups and the reins, in the world. The horse's body is one
 * (horse-body.ts: its own saddle, irons and pommel, order 2.7).
 */
export interface Mount {
  /** the top of the saddle where he sits, and how the back is turned */
  seat(pos: THREE.Vector3, quat: THREE.Quaternion): void;
  /** the tread of a stirrup: 0 his left, 1 his right */
  stirrup(side: number, out: THREE.Vector3): THREE.Vector3;
  /** where a seated hand holds its rein (standing in the stirrups, the rider carries his hands on from it) */
  rein(side: number, out: THREE.Vector3): THREE.Vector3;
  /** the horse's gait number and stride phase, and his lean into a turn */
  gait: number;
  phase: number;
  lean: number;
}

export interface FigureIn {
  dt: number;
  /** on foot: his ground point and heading (not read when he is mounted or follows) */
  x?: number;
  y?: number;
  z?: number;
  yaw?: number;
  mount?: Mount | null;
  /** 0 seated .. 1 standing in the stirrups */
  stand?: number;
  /** a place in the world his head and eyes turn to */
  look?: { x: number; y: number; z: number } | null;
  /** 0..1 speaking */
  talk?: number;
  /** what his face says while he listens or speaks (default 'calm') */
  mood?: Mood;
  /** 0..1 his lids held shut (over his own blinking) */
  shut?: number;
}

/** A face's few expressions: at rest, glad, hard, troubled. */
/** A body carved in stone (Figure.stone): its stone, what grows on it (how much, and how far it keeps to what
 * faces up, 0..1), and the fire in its carved trim and its cracks (by strength, and its colour). */
export interface Stone {
  stone: number;
  growth?: number;
  cover?: number;
  up?: number;
  trim?: number;
  cracks?: number;
  fire?: number;
}

export type Mood = 'calm' | 'warm' | 'stern' | 'worry';
/** a mood as the face's bones take it: the brows (lift m, inner ends' turn rad), the mouth's corners (up m, out m), the lower lids */
const MOODS: Record<Mood, [number, number, number, number, number]> = {
  calm: [0, 0, 0, 0, 0],
  warm: [0.0012, -0.02, 0.0034, 0.0024, 0.55],
  stern: [-0.0026, 0.16, -0.0014, -0.0004, 0.35],
  worry: [0.0022, -0.2, -0.0016, -0.0006, 0.1],
};

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const smooth = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const sstep = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _k = new THREE.Vector3(), _n = new THREE.Vector3();
const _dir = new THREE.Vector3(), _perp = new THREE.Vector3(), _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3(), _e3 = new THREE.Vector3();
const _f1 = new THREE.Vector3(), _f2 = new THREE.Vector3(), _f3 = new THREE.Vector3();
const _mA = new THREE.Matrix4(), _mB = new THREE.Matrix4();
const _qP = new THREE.Quaternion(), _qU = new THREE.Quaternion(), _qL = new THREE.Quaternion(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const _s = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3();
const ID = new THREE.Quaternion();
// the caller's own (limb() uses the ones above)
const cT = new THREE.Vector3(), cP = new THREE.Vector3(), cF = new THREE.Vector3(), cU = new THREE.Vector3(), cS = new THREE.Vector3(), cV = new THREE.Vector3(), cV2 = new THREE.Vector3();
const cQ = new THREE.Quaternion(), cQ2 = new THREE.Quaternion(), cQ3 = new THREE.Quaternion();

/** The turn that takes the frame (e1 along a bone, pole beside it) at rest to (f1, the plane's normal n) in the world. */
function frameQuat(along: THREE.Vector3, poleLocal: THREE.Vector3, f1: THREE.Vector3, n: THREE.Vector3, out: THREE.Quaternion): THREE.Quaternion {
  _e1.copy(along).normalize();
  _e3.crossVectors(_e1, poleLocal).normalize();
  _e2.crossVectors(_e3, _e1);
  _f3.copy(n);
  _f2.crossVectors(_f3, f1);
  _mA.makeBasis(_e1, _e2, _e3).transpose();
  _mB.makeBasis(f1, _f2, _f3).multiply(_mA);
  return out.setFromRotationMatrix(_mB);
}

/**
 * A limb of two bones: put `end` at `target` (the world), the middle joint toward `pole` (a world direction).
 * poleLocal: where the middle joint points at rest (a knee forward, an elbow back). endQuat: how the end is
 * turned in the world, if it is given. The bones above must have their world matrices. Returns how far it fell short.
 */
function limb(upper: THREE.Bone, lower: THREE.Bone, end: THREE.Bone, target: THREE.Vector3, pole: THREE.Vector3, poleLocal: THREE.Vector3, scale: number, endQuat: THREE.Quaternion | null): number {
  const parent = upper.parent!;
  parent.matrixWorld.decompose(_p, _qP, _s);
  _p.copy(upper.position).applyMatrix4(parent.matrixWorld);
  const a = lower.position.length() * scale, b = end.position.length() * scale;
  _dir.copy(target).sub(_p);
  const far = _dir.length();
  const d = clamp(far, Math.abs(a - b) + 1e-4, a + b - 1e-4);
  _dir.divideScalar(far || 1);
  const cosA = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
  const sinA = Math.sqrt(1 - cosA * cosA);
  _perp.copy(pole).addScaledVector(_dir, -pole.dot(_dir));
  if (_perp.lengthSq() < 1e-8) _perp.set(0, 0, 1).addScaledVector(_dir, -_dir.z);
  _perp.normalize();
  _n.crossVectors(_dir, _perp).normalize();
  // the middle joint, and the end as far along the line as the limb reaches
  _f1.copy(_dir).multiplyScalar(cosA).addScaledVector(_perp, sinA);
  _k.copy(_p).addScaledVector(_f1, a);
  _t.copy(_p).addScaledVector(_dir, d);
  frameQuat(lower.position, poleLocal, _f1, _n, _qU);
  upper.quaternion.copy(_qP).invert().multiply(_qU);
  _f1.copy(_t).sub(_k).normalize();
  frameQuat(end.position, poleLocal, _f1, _n, _qL);
  lower.quaternion.copy(_qU).invert().multiply(_qL);
  if (endQuat) end.quaternion.copy(_qL).invert().multiply(endQuat);
  return Math.max(0, far - d);
}

/** How far a rider standing in the stirrups carries his hands from where a seated hand holds its rein, m. */
export const STAND_HANDS = { up: 0.13, ahead: 0.1 };
/**
 * The forward seat at speed: it comes in between these gait numbers (3.2 is about 10 m/s), the seat lifted `rise`
 * and carried `ahead` (m, the hips bone's own), the trunk forward `lean` rad over spine and chest (24 degrees, of which the saddle's own tilt and the hips take back some).
 */
export const FORWARD_SEAT = { from: 3.2, full: 3.8, rise: 0.05, ahead: 0.03, lean: 0.42 };
/** The fist's middle from the wrist, in the hand's own frame (V1's grip, humanoid.ts), for a body of scale 1. */
const GRIP = new THREE.Vector3(0, -0.075, 0.012);
const POLE_KNEE = new THREE.Vector3(0, 0, 1);
const POLE_ELBOW = new THREE.Vector3(0, 0, -1);

export class Figure extends SkinBody {
  /** The animator's state: speed, stance, what he is doing (animator.ts). His own unless he follows. */
  readonly anim: HumanAnimator;
  readonly s: HumanState;
  /** Height as a scale on the body (his file says). */
  readonly scale: number;
  /** How far the last pose left a boot short of its stirrup, or a hand of its rein, m. */
  short = 0;
  /** Ground speed as measured from where he was put, m/s. */
  speed = 0;

  private puppet: Human | null = null;
  private lidOf = new THREE.Object3D();
  private cloth = new THREE.Vector3();
  private lastX = NaN;
  private lastZ = 0;
  private time: number;
  private stand = 0;
  private stoop: number;
  private lookYaw = 0;
  private lookPitch = 0;
  private iJaw: number;
  private iLid: number;
  private iLidLow: number;
  private iBrow: [number, number];
  private iCorner: [number, number];
  private iEye: [number, number];
  private lidShut: number;
  private lidLow: number;
  private jawOpen: number;
  private fingers: { fing1: number; second: number; third: number; thumb2: number; thumb3: number } | null = null;
  private iChain: { second: number[]; third: number[]; thumb2: number; thumb3: number }[] = [];
  private socketed: THREE.ShaderMaterial[] = [];
  /** the face's mood as it is now, eased toward the one asked */
  private face = [0, 0, 0, 0, 0];
  private said = 0;
  private iFing: number[][];
  private iSkirt: [number, number];
  private iBraid: number[];
  private iStaff: number;
  private braidX = 0;
  private braidZ = 0;

  constructor(file: BodyFile, engine: Engine | null, coat?: BodyCoat, seed = 0) {
    super(file, engine, coat, false);
    this.scale = typeof file.extras.height === 'number' ? file.extras.height : 1;
    this.root.scale.setScalar(this.scale);
    this.stoop = typeof file.extras.stoop === 'number' ? file.extras.stoop : 0;
    // a child's head is larger for the body than a grown head (his file says by how much)
    if (typeof file.extras.head === 'number') this.bones[BONE.head].scale.setScalar(file.extras.head);
    this.time = seed * 40;
    const opt = (n: string): number => (this.has(n) ? this.at(n) : -1);
    this.iJaw = this.at('jaw');
    this.iLid = this.at('lid');
    this.iLidLow = this.at('lidLow');
    this.iBrow = [this.at('browL'), this.at('browR')];
    this.iCorner = [this.at('cornerL'), this.at('cornerR')];
    const faceOf = file.extras.face as { lidShut?: number; lidLow?: number; jawOpen?: number; eye?: number[]; open?: number[] } | undefined;
    this.lidShut = faceOf?.lidShut ?? 0.62;
    this.lidLow = faceOf?.lidLow ?? this.lidShut * 2;
    this.jawOpen = faceOf?.jawOpen ?? 0.135;
    // a hand whose fingers have joints of their own (the rider built in Blender): what fing1 and fing2 are
    // given is shared out to them
    const fg = file.extras.fingers as Figure['fingers'] | undefined;
    if (fg && this.has('idx2L')) {
      this.fingers = fg;
      this.iChain = ['L', 'R'].map((sd) => ({
        second: ['idx', 'mid', 'rng', 'pnk'].map((n) => this.at(n + '2' + sd)),
        third: ['idx', 'mid', 'rng', 'pnk'].map((n) => this.at(n + '3' + sd)),
        thumb2: this.at('thumb2' + sd),
        thumb3: this.at('thumb3' + sd),
      }));
    }
    // the eye in its socket, for the materials that draw it (figure-material.ts)
    for (const m of this.materials) {
      if (!m.uniforms.uHeadInv) continue;
      this.socketed.push(m);
      if (faceOf?.eye) (m.uniforms.uEye.value as THREE.Vector4).fromArray(faceOf.eye);
      if (faceOf?.open) (m.uniforms.uEyeOpen.value as THREE.Vector4).fromArray(faceOf.open);
    }
    this.iEye = [this.at('eyeL'), this.at('eyeR')];
    this.iFing = [[this.at('fing1L'), this.at('fing2L'), this.at('thumbL')], [this.at('fing1R'), this.at('fing2R'), this.at('thumbR')]];
    this.iSkirt = [this.at('skirtL'), this.at('skirtR')];
    this.iBraid = ['braid1', 'braid2', 'braid3'].map(opt).filter((i) => i >= 0);
    this.iStaff = opt('staff');
    // the animator needs of a figure only its eighteen bones, its root, its lids and somewhere to leave the cloth's swing
    this.lidOf.scale.y = LID_OPEN;
    const duck = { bones: this.bones, root: this.root, lid: this.lidOf, material: { uniforms: { uCloth: { value: this.cloth } } } };
    this.anim = new HumanAnimator(duck as unknown as Human, seed);
    this.s = this.anim.s;
  }

  /** Be the body of a V1 figure the game already moves (the player): its place, its joints, its blink. Its own mesh is hidden. */
  follow(human: Human | null): void {
    if (this.puppet && this.puppet !== human) {
      this.gear('his');
      this.puppet.mesh.visible = true;
    }
    this.puppet = human;
    if (human) human.mesh.visible = false;
  }

  /**
   * What the followed figure carries (the weapon in his fist, the blade in its scabbard and the bow in its case at
   * his left hip, the quiver at his right, a shield on his arm) hangs from the same joint of this body ('mine'), or goes back to his own ('his'): in the
   * saddle this body's hands and seat are its own, and what he holds must go with them.
   */
  private gear(on: 'mine' | 'his'): void {
    const pup = this.puppet;
    if (!pup) return;
    const from = on === 'mine' ? pup.bones : this.bones, to = on === 'mine' ? this.bones : pup.bones;
    for (let j = 0; j < BONE_COUNT; j++) {
      const ch = from[j].children;
      for (let k = ch.length - 1; k >= 0; k--) if (!(ch[k] as THREE.Bone).isBone) to[j].add(ch[k]);
    }
  }

  /** The fire in the eyes of the dead: a colour the eye gives off by itself, in any light. */
  glow(hex: number): void {
    for (const m of this.materials) if (m.uniforms.uGlow) (m.uniforms.uGlow.value as THREE.Color).set(hex).multiplyScalar(1.6);
  }

  /** A spirit's body: his skin, hair and eyes take this colour, by their own light and dark (the cloth has its own map). */
  spirit(hex: number): void {
    const c = _col.set(hex);
    for (const m of this.materials) if (m.uniforms.uSpirit) (m.uniforms.uSpirit.value as THREE.Vector4).set(c.r, c.g, c.b, 0.85);
  }

  /** A balbal woken: the body one carved stone (figure-material.ts uStone), and what grows on it and burns in it. */
  stone(o: Stone): void {
    for (const m of this.materials) {
      if (!m.uniforms.uStone) continue;
      _col.set(o.stone);
      (m.uniforms.uStone.value as THREE.Vector4).set(_col.r, _col.g, _col.b, 1);
      _col.set(o.growth ?? o.stone);
      (m.uniforms.uGrowth.value as THREE.Vector4).set(_col.r, _col.g, _col.b, o.cover ?? 0);
      (m.uniforms.uStoneK.value as THREE.Vector4).set(o.up ?? 0, o.trim ?? 0, o.cracks ?? 0, 0);
      (m.uniforms.uVein.value as THREE.Color).set(o.fire ?? 0);
    }
  }

  /** He was moved as one piece (a turntable, a cut): no stride is owed for it. */
  warp(): void {
    this.lastX = NaN;
  }

  pose(o: FigureIn): void {
    const B = this.bones, dt = o.dt;
    this.time += dt;
    const mount = o.mount ?? null;
    const pup = this.puppet;
    let cloth = this.cloth;
    let shut = 0;

    // ---- the eighteen joints: the game's animator, his own or the one he follows
    if (pup) {
      this.root.position.copy(pup.root.position);
      this.root.quaternion.copy(pup.root.quaternion);
      this.root.visible = pup.root.visible;
      // in first person the game draws its own figure's arms close to the eye: that view stays V1's
      const fp = ((pup.material.uniforms.uNearClip?.value as number) ?? 0) > 0.5;
      pup.mesh.visible = fp;
      this.mesh.visible = !fp;
      this.gear(fp ? 'his' : 'mine');
      // a blow's flash and a fade are asked of the figure he follows
      const tint = pup.material.uniforms.uTint.value as THREE.Vector4, opacity = pup.material.uniforms.uOpacity.value as number;
      for (const m of this.materials) {
        (m.uniforms.uTint.value as THREE.Vector4).copy(tint);
        m.uniforms.uOpacity.value = opacity;
      }
      for (let j = 1; j < BONE_COUNT; j++) B[j].quaternion.copy(pup.bones[j].quaternion);
      B[BONE.hips].position.copy(pup.bones[BONE.hips].position);
      cloth = pup.material.uniforms.uCloth.value as THREE.Vector3;
      shut = (pup.lid.scale.y - LID_OPEN) / (1 - LID_OPEN);
      if (this.stoop) {
        B[BONE.spine].rotation.x += this.stoop;
        B[BONE.chest].rotation.x += this.stoop * 0.6;
        B[BONE.head].rotation.x -= this.stoop * 0.9;
      }
    } else {
      const s = this.s;
      if (mount) {
        mount.seat(this.root.position, this.root.quaternion);
        s.ride = 1;
        s.rideGait = mount.gait;
        s.ridePhase = mount.phase;
        s.lean = mount.lean;
        s.speed = 0;
        this.lastX = NaN;
      } else {
        const x = o.x ?? 0, z = o.z ?? 0;
        let v = 0;
        if (!Number.isNaN(this.lastX) && dt > 1e-5) v = Math.hypot(x - this.lastX, z - this.lastZ) / dt;
        if (v > 14) v = 0;
        this.lastX = x;
        this.lastZ = z;
        this.speed += (v - this.speed) * Math.min(1, dt * 12);
        this.root.position.set(x, o.y ?? 0, z);
        this.root.rotation.set(0, o.yaw ?? 0, 0);
        s.ride = 0;
        s.speed = this.speed / this.scale;
      }
      this.root.updateMatrixWorld(false);
      this.anim.update(dt);
      // an old back: bent a little, the head held up out of it
      if (this.stoop) {
        B[BONE.spine].rotation.x += this.stoop;
        B[BONE.chest].rotation.x += this.stoop * 0.6;
        B[BONE.head].rotation.x -= this.stoop * 0.9;
      }
      shut = (this.lidOf.scale.y - LID_OPEN) / (1 - LID_OPEN);
    }
    const riding = mount ? 1 : 0;
    this.stand += ((o.stand ?? 0) * riding - this.stand) * Math.min(1, dt * 5);
    const stand = this.stand;

    // ---- in the saddle: the seat on the saddle (or off it, standing), the trunk over the boots
    if (mount) {
      mount.seat(_v, _q);
      this.root.position.copy(_v);
      this.root.quaternion.copy(_q);
      const hips = B[BONE.hips];
      // the animator's seat is V1's (sunk in V1's back): his is on the saddle; it keeps the animator's bounce
      const bounce = hips.position.y - 0.08;
      hips.position.y = 0.118 + bounce * 0.6 + stand * 0.17;
      hips.position.z += stand * 0.075;
      B[BONE.hips].rotation.x += stand * 0.2;
      B[BONE.spine].rotation.x += stand * 0.16;
      B[BONE.head].rotation.x -= stand * 0.3;
      // the forward seat (the gaits board: he sat bolt upright at the gallop): from about 10 m/s (gait 3.2) he comes
      // up off the seat a hand and carries his trunk forward over the withers, FORWARD_SEAT.lean at the gallop, his
      // head held up out of it to look ahead (standing in the stirrups takes its place)
      const fwd = sstep(FORWARD_SEAT.from, FORWARD_SEAT.full, mount.gait) * (1 - stand);
      if (fwd > 0) {
        hips.position.y += fwd * FORWARD_SEAT.rise;
        hips.position.z += fwd * FORWARD_SEAT.ahead;
        B[BONE.spine].rotation.x += fwd * FORWARD_SEAT.lean * 0.6;
        B[BONE.chest].rotation.x += fwd * FORWARD_SEAT.lean * 0.4;
        B[BONE.head].rotation.x -= fwd * FORWARD_SEAT.lean * 0.8;
      }
    }
    this.root.updateMatrixWorld(true);
    this.short = 0;
    if (mount) {
      // he stands no higher than his legs are long: the seat comes down until both boots reach their treads
      let over = 0;
      for (let side = 0; side < 2; side++) {
        const thigh = B[side === 0 ? BONE.thighL : BONE.thighR], shin = B[side === 0 ? BONE.shinL : BONE.shinR], foot = B[side === 0 ? BONE.footL : BONE.footR];
        mount.stirrup(side, cT);
        cT.y += 0.088 * this.scale;
        thigh.getWorldPosition(cV);
        const d = cV.distanceTo(cT), most = (shin.position.length() + foot.position.length()) * this.scale * 0.975;
        if (d > most) over = Math.max(over, ((d - most) * d) / Math.max(0.05, cV.y - cT.y));
      }
      if (over > 0) {
        B[BONE.hips].position.y -= over / this.scale;
        this.root.updateMatrixWorld(true);
      }
    }

    if (mount) {
      // the horse's own axes at the saddle
      mount.seat(cV, cQ);
      cF.set(0, 0, 1).applyQuaternion(cQ);
      cU.set(0, 1, 0).applyQuaternion(cQ);
      for (let side = 0; side < 2; side++) {
        const sg = side === 0 ? 1 : -1;
        const thigh = B[side === 0 ? BONE.thighL : BONE.thighR], shin = B[side === 0 ? BONE.shinL : BONE.shinR], foot = B[side === 0 ? BONE.footL : BONE.footR];
        cS.set(sg, 0, 0).applyQuaternion(cQ);
        // the boot on the tread: toes out a little, heel down
        cQ2.copy(cQ).multiply(cQ3.setFromAxisAngle(Y, sg * 0.24)).multiply(cQ3.setFromAxisAngle(X, -0.14 - stand * 0.1));
        mount.stirrup(side, cT);
        // the ankle is above and behind the ball of the foot
        cT.add(cV.set(0, 0.088 * this.scale, -0.095 * this.scale).applyQuaternion(cQ2));
        cP.copy(cF).multiplyScalar(0.9).addScaledVector(cU, 0.25).addScaledVector(cS, 0.45);
        this.short = Math.max(this.short, limb(thigh, shin, foot, cT, cP, POLE_KNEE, this.scale, cQ2));
      }
      // the hands: both to the reins unless one is busy (a weapon in it, or something being done)
      const free = pup ? pup.inHand === 'none' : this.s.stance === 'none' && this.s.act === '';
      for (let side = 0; side < 2; side++) {
        if (!free) continue;
        const sg = side === 0 ? 1 : -1;
        const arm = B[side === 0 ? BONE.armL : BONE.armR], fore = B[side === 0 ? BONE.foreL : BONE.foreR], hand = B[side === 0 ? BONE.handL : BONE.handR];
        cS.set(sg, 0, 0).applyQuaternion(cQ);
        // the wrist is behind the fist
        mount.rein(side, cT);
        // standing in the stirrups his hands go forward and up with him
        cT.addScaledVector(cU, stand * STAND_HANDS.up).addScaledVector(cF, stand * STAND_HANDS.ahead);
        cT.addScaledVector(cF, -0.06 * this.scale).addScaledVector(cU, 0.012);
        cP.copy(cU).multiplyScalar(-0.8).addScaledVector(cS, 0.5).addScaledVector(cF, -0.45);
        this.short = Math.max(this.short, limb(arm, fore, hand, cT, cP, POLE_ELBOW, this.scale, null));
        hand.rotation.set(0.25, sg * 0.35, 0);
      }
    }

    // ---- the staff walks with him: lifted and tipped as he goes, set down when he stands
    let holdR = mount ? 1 : 0.3, holdL = mount ? 1 : 0.3;
    if (this.iStaff >= 0 && !mount) {
      const st = B[this.iStaff], rest = this.rest[this.iStaff];
      const mv = sstep(0.15, 0.9, this.speed);
      const ph = this.anim.phase * Math.PI * 2;
      st.position.set(rest.x, rest.y + mv * (0.07 + 0.035 * Math.sin(ph)), rest.z + mv * 0.05 * Math.sin(ph));
      st.rotation.set(mv * (0.08 + 0.07 * Math.sin(ph)), 0, -0.03);
      this.root.updateMatrixWorld(true);
      st.getWorldPosition(cT);
      this.root.matrixWorld.decompose(cV, cQ, cV2);
      cF.set(0, 0, 1).applyQuaternion(cQ);
      cS.set(-1, 0, 0).applyQuaternion(cQ);
      cT.addScaledVector(cF, -0.055 * this.scale).addScaledVector(cS, 0.01);
      cP.set(0, -0.8, 0).addScaledVector(cS, 0.5).addScaledVector(cF, -0.5);
      limb(B[BONE.armR], B[BONE.foreR], B[BONE.handR], cT, cP, POLE_ELBOW, this.scale, null);
      B[BONE.handR].rotation.set(0.1, -0.2, 0);
      holdR = 1;
    }

    // ---- fingers: closed on a rein or a staff or a weapon, loose otherwise
    const gripR = pup && pup.inHand !== 'none' ? 1 : holdR;
    for (let side = 0; side < 2; side++) {
      const sg = side === 0 ? 1 : -1, c = side === 0 ? holdL : gripR;
      const [f1, f2, th] = this.iFing[side];
      const fg = this.fingers;
      B[f1].rotation.set(0, 0, -sg * (0.15 + c * 1.25) * (fg ? fg.fing1 : 1));
      B[f2].rotation.set(0, 0, -sg * (0.2 + c * 1.35));
      B[th].rotation.set(c * 0.25, -sg * c * 0.5, -sg * c * 0.45);
      if (fg) {
        const ch = this.iChain[side], z2 = B[f2].rotation.z;
        for (const i of ch.second) B[i].rotation.z = z2 * fg.second;
        for (const i of ch.third) B[i].rotation.z = z2 * fg.third;
        B[ch.thumb2].rotation.z = -sg * c * fg.thumb2;
        B[ch.thumb3].rotation.z = -sg * c * fg.thumb3;
      }
    }

    // ---- skirts on the thighs; in the saddle they lie further out, over the horse
    for (let side = 0; side < 2; side++) {
      const th = B[side === 0 ? BONE.thighL : BONE.thighR], sk = B[this.iSkirt[side]];
      sk.quaternion.copy(ID).slerp(th.quaternion, mount ? 0.96 : 0.6);
      sk.scale.set(1, 1, 1);
      if (mount) continue;
      // A thigh laid out level (seated cross-legged on the ground) is also turned over about its own length, so the
      // knee bends level. A skirt that took part of that turn was wrung into blades of its pale lining standing over
      // the shins. From 60 degrees of lift on, the skirt goes where the thigh points and takes none of its turn: it
      // lies along the thigh, its front upward, as cloth lies over a knee; and it falls in on the thigh (the bell it
      // hangs in when he stands would lie out as a stiff board a hand over the leg), a little short of the knee.
      _v.set(0, -1, 0).applyQuaternion(th.quaternion);
      let flat = clamp((_v.y + 0.5) / 0.35, 0, 1);
      if (flat <= 0) continue;
      flat = flat * flat * (3 - 2 * flat);
      sk.quaternion.slerp(_q.setFromUnitVectors(_w.set(0, -1, 0), _v), flat);
      sk.scale.set(1 - 0.3 * flat, 1 - 0.08 * flat, 1 - 0.3 * flat);
    }

    // ---- the braid hangs from the head and is late for everything
    if (this.iBraid.length) {
      this.root.matrixWorld.decompose(_p, _q, _s);
      _v.copy(cloth).applyQuaternion(_q2.copy(_q).invert());
      const k = Math.min(1, dt * 9);
      this.braidX += (clamp(_v.x * 3.2, -0.7, 0.7) - this.braidX) * k;
      this.braidZ += (clamp(_v.z * 3.2, -0.9, 0.5) - this.braidZ) * k;
      const b1 = B[this.iBraid[0]];
      // undo the head's nod so the braid hangs from it rather than turns with it
      b1.parent!.getWorldQuaternion(_qP);
      _qU.copy(_q).multiply(_qL.setFromEuler(_eul.set(-this.braidZ * 0.5 - 0.04, 0, this.braidX * 0.5)));
      b1.quaternion.copy(_qP).invert().multiply(_qU);
      for (let i = 1; i < this.iBraid.length; i++) B[this.iBraid[i]].rotation.set(-this.braidZ * 0.35, 0, this.braidX * 0.35 + Math.sin(this.time * 2.1 + i) * 0.02);
    }

    // ---- the face: where he looks, the blink, the brow, the jaw
    let wantYaw = 0, wantPitch = 0;
    if (o.look) {
      B[BONE.chest].getWorldQuaternion(_qP);
      B[BONE.head].getWorldPosition(_p);
      _v.set(o.look.x - _p.x, o.look.y - _p.y, o.look.z - _p.z).applyQuaternion(_qP.invert());
      wantYaw = clamp(Math.atan2(_v.x, _v.z), -1.25, 1.25);
      wantPitch = clamp(Math.atan2(_v.y, Math.hypot(_v.x, _v.z)), -0.6, 0.6);
    }
    const lk = Math.min(1, dt * 5);
    this.lookYaw += (wantYaw - this.lookYaw) * lk;
    this.lookPitch += (wantPitch - this.lookPitch) * lk;
    if (!pup) {
      B[BONE.neck].rotation.y += this.lookYaw * 0.3;
      B[BONE.head].rotation.y += this.lookYaw * 0.5;
      B[BONE.head].rotation.x -= this.lookPitch * 0.6;
    }
    // the eyes go first and furthest, and never rest
    const dart = Math.sin(this.time * 0.7) * 0.04 + Math.sin(this.time * 1.9 + 1) * 0.02;
    const ey = clamp((wantYaw - this.lookYaw) * 0.9 + this.lookYaw * 0.25 + dart, -0.45, 0.45);
    const ex = clamp(-(wantPitch - this.lookPitch) * 0.8 - this.lookPitch * 0.2, -0.3, 0.3);
    for (const i of this.iEye) B[i].rotation.set(ex, ey, 0);
    // the mood comes over the face in a third of a second
    const want = MOODS[o.mood ?? 'calm'];
    const mk = Math.min(1, dt * 3.2);
    for (let i = 0; i < 5; i++) this.face[i] += (want[i] - this.face[i]) * mk;
    const [browUp, browTurn, cornerUp, cornerOut, squint] = this.face;
    // speech: syllables at about five a second, in phrases with a breath between; the jaw drops on each,
    // the corners draw in on the round sounds and out on the wide ones, and the brows mark a stress
    const talk = clamp(o.talk ?? 0, 0, 1);
    const t = this.time;
    const phrase = smooth(-0.55, -0.2, Math.sin(t * 0.83) + 0.6 * Math.sin(t * 1.71 + 2));
    const syl = Math.pow(Math.max(0, Math.sin(t * 15.5 + Math.sin(t * 3.1) * 1.4)), 0.7) * (0.55 + 0.45 * Math.sin(t * 2.3 + 1));
    const want2 = talk * phrase * Math.max(0, syl);
    this.said += (want2 - this.said) * Math.min(1, dt * 26);
    const open = this.said;
    const round = talk * phrase * Math.sin(t * 4.3 + 0.5);
    const stress = talk * phrase * Math.max(0, Math.sin(t * 1.9 + 0.7)) * 0.0012;
    // the lids: the upper comes down nine tenths of the way and the lower rises to meet it; they go with the
    // eye as it looks up or down, and a smile or a hard look narrows them from below
    const sh = clamp(Math.max(shut, o.shut ?? 0), 0, 1);
    B[this.iLid].rotation.x = sh * this.lidShut * 0.9 + ex * 0.55 + squint * 0.03;
    B[this.iLidLow].rotation.x = -(sh * 0.1 + squint * 0.11) * this.lidLow + ex * 0.3;
    // (the light is told how far the lid is down: figure-material.ts takes the drawn-out skin's normal as it lies)
    const lidDown = clamp(B[this.iLid].rotation.x / (this.lidShut * 0.9), 0, 1);
    for (const m of this.socketed) m.uniforms.uLid.value = lidDown;
    for (let k = 0; k < 2; k++) {
      const sd = k === 0 ? 1 : -1;
      const ib = this.iBrow[k], ic = this.iCorner[k];
      const rb = this.rest[ib], rc = this.rest[ic], rh = this.rest[BONE.head];
      B[ib].position.set(rb.x - rh.x, rb.y - rh.y + browUp + stress + (o.look ? 0.0008 : 0) - sh * 0.0014, rb.z - rh.z);
      B[ib].rotation.z = sd * browTurn;
      B[ic].position.set(
        rc.x - rh.x + sd * (cornerOut - round * 0.0022 * (0.4 + open)),
        rc.y - rh.y + cornerUp - open * 0.0032,
        rc.z - rh.z - cornerOut * 0.6 + Math.max(0, round) * 0.001,
      );
    }
    B[this.iJaw].rotation.x = open * this.jawOpen + talk * 0.008;

    this.root.updateMatrixWorld(true);
    if (this.socketed.length) {
      // the world into the head's own space at rest
      const rh = this.rest[BONE.head];
      _m.copy(B[BONE.head].matrixWorld).invert();
      for (const m of this.socketed) (m.uniforms.uHeadInv.value as THREE.Matrix4).makeTranslation(rh.x, rh.y, rh.z).multiply(_m);
    }
  }

  /** The middle of a fist, in the world: 0 his left, 1 his right. A rein he holds ends here. */
  grip(side: number, out: THREE.Vector3): THREE.Vector3 {
    const hand = this.bones[side === 0 ? BONE.handL : BONE.handR];
    return out.copy(GRIP).multiplyScalar(this.scale).applyQuaternion(hand.getWorldQuaternion(_q)).add(_v.setFromMatrixPosition(hand.matrixWorld));
  }

  override dispose(): void {
    this.follow(null);
    super.dispose();
  }
}
const _eul = new THREE.Euler();
const _col = new THREE.Color();
const _m = new THREE.Matrix4();

/** A person of order 2.9 by name: public/bodies/<name>.glb. */
export async function loadFigure(name: string, engine: Engine | null, coat?: BodyCoat, seed = 0): Promise<Figure> {
  return new Figure(await loadBodyFile(name), engine, coat, seed);
}

/**
 * Put a built body on a V1 figure the game already moves (a raider, a rival rider): its file is fetched, the body
 * is added to `parent` and follows him joint for joint, and his own mesh is hidden. `look`: the cloth it wears, if
 * its file has a map for it (SkinBody.wear). `glow`: the fire in his eyes, for the dead. `spirit`: the colour of a ghost's skin. `alive` is asked once the file is read: false, and no body is made
 * (he left the game meanwhile). Answers the body, or null if there is none: V1's figure stays. Whoever asked poses
 * it every frame after the figure's own animator, and disposes it with him.
 */
const nextFrame = (): Promise<void> => new Promise((r) => requestAnimationFrame(() => r()));
/** maps already sent (a body file's maps are shared by every body of it) */
const _sent = new WeakSet<THREE.Texture>();
/**
 * Make a body ready to be drawn before it is put in the world: its maps sent to the GPU one a frame, then its
 * shaders compiled off the frame (three's compileAsync). A body dressed mid-play (a valley rider ridden up to)
 * otherwise sends all its maps and compiles in the one frame it is first drawn: on the phone that held the game
 * over half a second (the gate's first-load-bytes, 2026-12-13).
 */
export async function warm(root: THREE.Object3D, engine: Engine): Promise<void> {
  const maps = new Set<THREE.Texture>();
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    for (const mat of Array.isArray(m) ? m : m ? [m] : []) {
      const u = (mat as THREE.ShaderMaterial).uniforms;
      if (u) for (const k in u) if (u[k].value instanceof THREE.Texture) maps.add(u[k].value);
      for (const v of Object.values(mat)) if (v instanceof THREE.Texture) maps.add(v);
    }
  });
  for (const t of maps) {
    if (!t.image || _sent.has(t)) continue;
    _sent.add(t);
    engine.renderer.initTexture(t);
    await nextFrame();
  }
  await engine.renderer.compileAsync(root, engine.camera, engine.scene).catch(() => undefined);
}

export async function dress(human: Human, name: string, engine: Engine | null, parent: THREE.Object3D, o: { seed?: number; look?: string; glow?: number; spirit?: number; stone?: Stone; alive?: () => boolean } = {}): Promise<Figure | null> {
  try {
    const body = await loadFigure(name, engine, undefined, o.seed ?? 0);
    if (o.look) await body.wear(o.look).catch(() => false);
    if (o.glow !== undefined) body.glow(o.glow);
    if (o.spirit !== undefined) body.spirit(o.spirit);
    if (o.stone) body.stone(o.stone);
    if (engine) await warm(body.root, engine);
    if (o.alive && !o.alive()) {
      body.dispose();
      return null;
    }
    parent.add(body.root);
    body.follow(human);
    body.pose({ dt: 0 });
    return body;
  } catch (e) {
    console.warn(`the body ${name} could not be read: the game's own figure stays`, e);
    return null;
  }
}
