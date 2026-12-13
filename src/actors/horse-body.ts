// The horse's body (docs/V2-BUILD.md 7.2, order 2.7): one skinned mesh on a
// skeleton of 45 bones, read from a GLB (horse-glb.ts; the files are made by
// the scripts in tools/horse/). It keeps no stride. It takes the gait model's
// pose (gait.ts) as the model's footfalls: where each sole is, whether it is
// down, how the hoof is turned, and the trunk's bounce, pitch, flex and nod.
//
// V1's leg could not span the gait table's stance, so the model let its top
// slide along the trunk, splay at the hip and lengthen. This body's legs
// reach by their own joints, and no bone lengthens:
//   - the shoulder blade turns with the leg and glides on the ribs, and the
//     hip bone turns on the croup;
//   - the upper arm and the forearm open and close at the elbow; the thigh,
//     gaskin and hind cannon fold together as a horse's do (stifle and hock
//     open and close as one);
//   - the knee folds in the swing by how far the hoof is turned back;
//   - the pastern takes whatever angle is left between the cannon and a hoof
//     flat on the ground, and late in the stance the heel leaves the ground
//     and he rolls over the toe.
//
// Bones are places only: a joint's axes are the body's own (+z his nose, +x
// his left, y up), so a turn about x is a turn in the leg's own plane. Angles
// here are the gait model's way round: positive swings a hanging leg forward.
//
// The light is the hand's (docs/look/hand/HAND.md, "Bodies"): coat in lit
// and shade with a soft join a third of the form wide, the shade taking the
// sky's fill and the underside sinking toward his own shadow, a thin found
// edge on the sun side, and one accent (the eye). No brush noise on a body.
// Vertex colour is not a colour: r coat, g points, b white, a the kind.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { GLSL_COMMON, GLSL_LIGHT, GLSL_SHADOW, globalUniforms } from '../gfx/globals.ts';
import { makeRig, type Gait, type GaitRig } from './gait.ts';
import { parseHorseGlb, type HorseGlb, type HorseMarks } from './horse-glb.ts';
import type { HumanAnimator } from './animator.ts';
import type { Human, HumanLook } from './humanoid.ts';

export interface HorseCoat {
  coat: THREE.ColorRepresentation;
  points: THREE.ColorRepresentation;
}

/** What the legs may do, and by how much. Starting values (docs/FEEL.md takes the tuned ones). */
export const REACH = {
  /** the shoulder blade turns by this share of the leg's swing, to at most bladeMax rad, and glides to at most glide m */
  blade: 0.42,
  bladeMax: 0.34,
  glide: 0.07,
  glideShare: 0.16,
  /** the hip bone turns by this share of the hind leg's swing, to at most hipMax rad */
  hip: 0.22,
  hipMax: 0.2,
  /** a planted leg is let no straighter than this share of its full length before the heel begins to leave the ground */
  straight: 0.985,
  /** a foot in the air lower than this may still roll over its toe or heel to reach, m */
  low: 0.1,
  /** the most the heel lifts (rolling over the toe) and the toe lifts (landing on the heel), rad */
  heelMax: 1.0,
  toeMax: 0.3,
  /** the knee folds by this much of the hoof's backward turn in the swing, to at most kneeMax rad */
  knee: 0.95,
  kneeMax: 1.75,
  /** the hock folds past the stifle's share by this much a metre the sole is lifted, to at most hockMax rad */
  hock: 2.6,
  hockMax: 0.7,
  /** a lifted hind hoof hangs toe down by this much a metre lifted, to at most droopMax rad */
  droop: 5.0,
  droopMax: 0.6,
};

type V2 = [number, number];

/** One leg's joints at rest, in its own plane: [y, z]. */
interface Leg {
  hind: boolean;
  /** bone indices: blade or hip, upper, middle, cannon, pastern, hoof; and the trunk bone they hang from */
  bones: [number, number, number, number, number, number];
  parent: number;
  /** x of the top pivot and of the sole */
  cx: number;
  sx: number;
  C: V2;
  P: V2;
  E: V2;
  K: V2;
  F: V2;
  /** the sole's middle, toe and heel, z (y is 0) */
  S: number;
  toe: number;
  heel: number;
  /** the leg's rest swing (the angle from the pivot to the fetlock) and rest splay */
  a0: number;
  splay0: number;
}

const _m = new THREE.Matrix4();
const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _qz = new THREE.Quaternion();
const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const sstep = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** The angle of a [y, z] vector from straight down, forward positive. */
const ang = (dy: number, dz: number): number => Math.atan2(dz, -dy);
/** Turn [y, z] by a, the gait model's way round. */
function turn(y: number, z: number, a: number, out: V2): V2 {
  const c = Math.cos(a), s = Math.sin(a);
  out[0] = y * c + z * s;
  out[1] = -y * s + z * c;
  return out;
}
const _a: V2 = [0, 0];
const _b: V2 = [0, 0];
const _f: V2 = [0, 0];

export class HorseBody {
  /** Place and turn this: his ground point, heading and the slope's tilt. */
  readonly root = new THREE.Group();
  readonly mesh: THREE.SkinnedMesh;
  readonly material: THREE.ShaderMaterial;
  readonly bones: THREE.Bone[] = [];
  /** The rig the gait model strides this body by. */
  readonly rig: GaitRig;
  readonly triangles: number;
  readonly marks: HorseMarks;
  /** How far the leg fell short of each sole's place this pose, m (0 when it reached). */
  readonly short = new Float32Array(4);
  /** A rider of the body's own (the turntable's), when one is seated. */
  rider: { human: Human; anim: HumanAnimator } | null = null;

  private rest: THREE.Vector3[] = [];
  private byName = new Map<string, number>();
  private legs: Leg[] = [];
  private spine: number[] = [];
  private neck: number[] = [];
  private tail: number[] = [];
  private iRoot: number;
  private iHead: number;
  private iSeat: number;
  /** what the last pose turned the trunk by at each end, for the hooves */
  private trunkFore = 0;
  private trunkHind = 0;
  private sway = 0;

  constructor(glb: HorseGlb, engine: Engine | null, coat: HorseCoat = { coat: 0x7a4526, points: 0x15100d }) {
    if (!glb.marks) throw new Error('the body has no marks (pack it with tools/horse/pack.mjs)');
    this.marks = glb.marks;
    this.triangles = glb.index.length / 3;
    glb.bones.forEach((b, i) => {
      const bone = new THREE.Bone();
      bone.name = b.name;
      this.byName.set(b.name, i);
      this.rest.push(new THREE.Vector3(b.head[0], b.head[1], b.head[2]));
      this.bones.push(bone);
    });
    glb.bones.forEach((b, i) => {
      const bone = this.bones[i];
      if (b.parent >= 0) {
        bone.position.copy(this.rest[i]).sub(this.rest[b.parent]);
        this.bones[b.parent].add(bone);
      } else bone.position.copy(this.rest[i]);
    });
    const at = (name: string): number => {
      const i = this.byName.get(name);
      if (i === undefined) throw new Error('the body has no bone ' + name);
      return i;
    };
    this.iRoot = at('root');
    this.iHead = at('head');
    this.iSeat = at('spine3');
    this.spine = ['spine1', 'spine2', 'spine3', 'spine4', 'spine5'].map(at);
    this.neck = ['neck1', 'neck2', 'neck3', 'neck4'].map(at);
    this.tail = ['tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6'].map(at);
    const yz = (i: number): V2 => [this.rest[i].y, this.rest[i].z];
    for (let f = 0; f < 4; f++) {
      const hind = f >= 2;
      const side = f % 2 === 0 ? 'L' : 'R';
      const names = hind
        ? ['hip_' + side, 'femur_' + side, 'tibia_' + side, 'cannon_h_' + side, 'pastern_h_' + side, 'hoof_h_' + side]
        : ['scapula_' + side, 'humerus_' + side, 'radius_' + side, 'cannon_f_' + side, 'pastern_f_' + side, 'hoof_f_' + side];
      const b = names.map(at) as Leg['bones'];
      const sole = hind ? this.marks.soleHind : this.marks.soleFore;
      const C = yz(b[0]), F = yz(b[4]);
      const sx = this.rest[b[5]].x, cx = this.rest[b[0]].x;
      this.legs.push({
        hind, bones: b, parent: at(hind ? 'spine1' : 'spine5'), cx, sx,
        C, P: yz(b[1]), E: yz(b[2]), K: yz(b[3]), F, S: sole.z, toe: sole.toe, heel: sole.heel,
        a0: ang(F[0] - C[0], F[1] - C[1]), splay0: Math.atan2(sx - cx, C[0]),
      });
    }
    // the gait model's rig: V1's kind of leg (hip, knee, fetlock, hoof) laid on this body's joints, so its feet land under these legs
    const fore = this.legs[0], hindL = this.legs[2];
    this.rig = makeRig({
      front: { x: fore.sx, hip: [fore.C[0] * 0.6 + fore.E[0] * 0.4, (fore.C[1] + fore.E[1]) / 2], knee: fore.K, fet: fore.F, hoof: [0, fore.S - 0.012] },
      hind: { x: hindL.sx, hip: [hindL.P[0], hindL.P[1] + 0.03], knee: hindL.K, fet: hindL.F, hoof: [0, hindL.S - 0.012] },
      spine: [{ z: -0.8 }, { z: 0.8 }],
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(glb.position, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(glb.normal, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(glb.color, 4));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(glb.joints, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(glb.weights, 4));
    geo.setIndex(new THREE.BufferAttribute(glb.index, 1));
    this.material = horseMaterial(coat);
    this.mesh = new THREE.SkinnedMesh(geo, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.add(this.bones[this.iRoot]);
    // bones are places only, so a bone's inverse at rest is a slide back to the origin
    this.mesh.bind(new THREE.Skeleton(this.bones, this.rest.map((r) => new THREE.Matrix4().makeTranslation(-r.x, -r.y, -r.z))));
    this.root.add(this.mesh);
    if (engine) engine.castShadow(this.mesh, skinnedDepth());
  }

  setCoat(coat: HorseCoat): void {
    (this.material.uniforms.uCoat.value as THREE.Color).set(coat.coat);
    (this.material.uniforms.uPoints.value as THREE.Color).set(coat.points);
  }

  /**
   * Seat a rider of the body's own: the figure of `look`, in the saddle, both
   * hands to the reins. The turntable's (there the player stands at the lens).
   */
  async seatRider(look: HumanLook | string | null, engine: Engine | null = null): Promise<void> {
    if (this.rider) {
      this.rider.human.dispose();
      this.rider = null;
    }
    if (!look) return;
    const [{ Human: H }, { HumanAnimator: A }] = await Promise.all([import('./humanoid.ts'), import('./animator.ts')]);
    const human = new H(look, engine);
    const anim = new A(human, 0.3);
    anim.s.ride = 1;
    this.root.parent?.add(human.root);
    this.rider = { human, anim };
  }

  /**
   * Take the gait model's pose. Call after the model's step, with his place as
   * the model was given it. `head`: -1 grazing .. 1 alert (V1's); `lean`: into
   * the turn, -1..1; `rear`: V1's rear or buck.
   */
  pose(g: Gait, o: { dt: number; x: number; y: number; z: number; yaw: number; pitch: number; head?: number; lean?: number; rear?: number; time?: number }): void {
    const R = this.rig, B = this.bones;
    this.root.position.set(o.x, o.y, o.z);
    this.root.rotation.set(-o.pitch, o.yaw, 0, 'YXZ');
    const T = g.trunk;
    const rear = o.rear ?? 0;
    const rearA = rear > 0 ? rear * 0.82 : rear * 0.5;

    // ---- the trunk: pitch about the body's middle, bounce, a rear about the hind feet, the lean about the ground line
    const h = this.rest[this.iRoot];
    turn(h.y - R.bodyY, h.z, T.pitch, _a);
    let ry = R.bodyY + _a[0] + T.bounce, rz = _a[1];
    if (rear !== 0) {
      const py = rear > 0 ? R.rearY : R.buckY, pz = rear > 0 ? R.rearZ : R.buckZ;
      turn(ry - py, rz - pz, rearA, _a);
      ry = py + _a[0];
      rz = pz + _a[1];
    }
    const root = B[this.iRoot];
    root.position.set(-ry * Math.sin(T.roll), ry * Math.cos(T.roll), rz);
    root.quaternion.setFromAxisAngle(Z, T.roll).multiply(_q.setFromAxisAngle(X, -(T.pitch + rearA)));
    // the flex: the loin and croup tuck under, the chest and withers answer by half
    const S = this.spine;
    B[S[1]].rotation.x = -T.flex * 0.5;
    B[S[0]].rotation.x = -T.flex * 0.4;
    B[S[3]].rotation.x = T.flex * 0.2;
    B[S[4]].rotation.x = T.flex * 0.25;
    this.trunkHind = T.pitch + rearA + T.flex * 0.9;
    this.trunkFore = T.pitch + rearA - T.flex * 0.45;

    // ---- neck and head: V1's carriage and nod, shared out along the neck; the head keeps its own angle to the ground
    const carry = (o.head ?? 0.35) - 0.35;
    const neckA = (carry < 0 ? carry * 0.9 : carry * 0.28) + g.pose[27] * 1.4 + Math.max(rear, 0) * 0.2;
    const lean = o.lean ?? 0;
    const N = this.neck;
    const share = [0.4, 0.3, 0.2, 0.1];
    for (let i = 0; i < 4; i++) B[N[i]].rotation.set(-neckA * share[i], lean * 0.55 * share[i], 0, 'YXZ');
    B[this.iHead].rotation.x = neckA * 0.55;

    // ---- the tail: carried a little at speed, swinging with the stride
    const lift = sstep(1.3, 2, g.number) * 0.35 + sstep(2.2, 3.2, g.number) * 0.65 + Math.max(rear, 0) * 0.5;
    this.sway += (Math.sin(g.ridePhase * Math.PI * 2) * 0.1 * Math.min(1, g.number) - this.sway) * Math.min(1, o.dt * 6);
    const tl = [0.5, 0.3, 0.15, 0.05, 0, 0];
    for (let i = 0; i < 6; i++) B[this.tail[i]].rotation.set(lift * tl[i], this.sway * (0.4 + i * 0.25), 0, 'YXZ');

    this.root.updateMatrixWorld(true);

    // ---- the legs: each sole to where the model has it, by the leg's own joints
    for (let f = 0; f < 4; f++) {
      const L = this.legs[f], F = g.feet[f];
      // the sole's place in the frame the leg hangs in at rest: back through the trunk bone it hangs from
      const pr = this.rest[L.parent];
      _m.copy(B[L.parent].matrixWorld).multiply(_q0.makeTranslation(-pr.x, -pr.y, -pr.z)).invert();
      _v.set(F.ax, F.ay, F.az).applyMatrix4(_m);
      const lifted = F.down ? 0 : Math.max(0, F.h);
      // the hoof's turn: flat to the ground it stands on, or the swing's own; a lifted hind hoof hangs toe down
      let th = (F.down ? F.slope - o.pitch : F.th) - (L.hind ? this.trunkHind : this.trunkFore);
      if (L.hind && !F.down) th -= Math.min(REACH.droopMax, REACH.droop * lifted);
      this.short[f] = this.solve(L, _v.x, _v.y, _v.z, th, F.down && !F.free, lifted);
    }
    this.root.updateMatrixWorld(true);

    const r = this.rider;
    if (r) {
      r.anim.s.ride = 1;
      r.anim.s.rideGait = g.number;
      r.anim.s.ridePhase = g.ridePhase;
      r.anim.s.lean = lean;
      r.anim.s.speed = 0;
      this.seat(r.human.root.position, r.human.root.quaternion);
      r.anim.update(o.dt);
      r.human.root.visible = this.root.visible;
      r.human.root.updateMatrixWorld(true);
    }
  }

  /**
   * One leg, in the frame it hangs in at rest: put the sole's middle at
   * (tx, ty, tz) with the hoof turned th. Returns how far it fell short, m.
   */
  private solve(L: Leg, tx: number, ty: number, tz: number, th: number, planted: boolean, lifted: number): number {
    const B = this.bones;
    // the leg works in one plane; the splay swings that plane about the top pivot to hold the sole
    const ex = tx - L.cx, ey = ty - L.C[0];
    const splay = clamp(Math.atan2(ex, -ey) - L.splay0, -0.6, 0.6);
    const Ty = L.C[0] - Math.hypot(ex, ey), Tz = tz;

    // the two long bones between the top bone's end and the fetlock
    const b = Math.hypot(L.E[0] - L.P[0], L.E[1] - L.P[1]);
    const r = Math.hypot(L.K[0] - L.E[0], L.K[1] - L.E[1]);
    const n = Math.hypot(L.F[0] - L.K[0], L.F[1] - L.K[1]);
    const up0 = ang(L.E[0] - L.P[0], L.E[1] - L.P[1]);
    const mid0 = ang(L.K[0] - L.E[0], L.K[1] - L.E[1]);
    const can0 = ang(L.F[0] - L.K[0], L.F[1] - L.K[1]);

    // the fold wanted of the swing: the knee by the hoof's backward turn, the hock by the lift
    let fold = 0;
    if (!planted) fold = L.hind ? Math.min(REACH.hockMax, REACH.hock * lifted) : clamp(REACH.knee * Math.max(0, -th), 0, REACH.kneeMax);
    // the fore leg: upper arm b, then forearm and cannon as one strut c that the knee's fold shortens.
    // the hind leg: thigh and cannon keep their angle to each other (stifle and hock open as one), so they are one
    // bone V, and the gaskin is the other; the hock's own fold turns the cannon within V.
    let one: number, two: number, one0: number;
    const knee0 = can0 - mid0;
    const strut = (k: number): number => Math.sqrt(Math.max(0, r * r + n * n + 2 * r * n * Math.cos(knee0 - k)));
    if (L.hind) {
      turn(L.F[0] - L.K[0], L.F[1] - L.K[1], fold, _a);
      const vy = L.E[0] - L.P[0] + _a[0], vz = L.E[1] - L.P[1] + _a[1];
      one = Math.hypot(vy, vz);
      one0 = ang(vy, vz);
      two = r;
    } else {
      one = b;
      one0 = up0;
      two = strut(fold);
    }
    const full = L.hind ? one + two : b + r + n;

    // where the fetlock is, with the foot turned `th` about the sole's middle and then `roll` more about the toe
    // (heel up, roll < 0) or the heel (toe up, roll > 0); and how far past the leg's reach that is
    let topA = 0, glide = 0, d = 0;
    const P: V2 = [0, 0];
    const reachGap = (roll: number): number => {
      let py = Ty, pz = Tz, rz = L.S;
      if (roll !== 0) {
        rz = roll < 0 ? L.toe : L.heel;
        turn(0, rz - L.S, th, _a);
        py += _a[0];
        pz += _a[1];
      }
      turn(L.F[0], L.F[1] - rz, th + roll, _f);
      _f[0] += py;
      _f[1] += pz;
      const sw = ang(_f[0] - L.C[0], _f[1] - L.C[1]) - L.a0;
      if (L.hind) {
        topA = clamp(REACH.hip * sw, -REACH.hipMax, REACH.hipMax);
        glide = 0;
      } else {
        topA = clamp(REACH.blade * sw, -REACH.bladeMax, REACH.bladeMax);
        glide = clamp(REACH.glideShare * (_f[1] - L.C[1] - (L.F[1] - L.C[1])), -REACH.glide, REACH.glide);
      }
      turn(L.P[0] - L.C[0], L.P[1] - L.C[1], topA, P);
      P[0] += L.C[0];
      P[1] += L.C[1] + glide;
      d = Math.hypot(_f[0] - P[0], _f[1] - P[1]);
      return d - (planted ? REACH.straight : 1) * (L.hind ? full : b + two);
    };
    let roll = 0;
    let over = reachGap(0);
    if (over > 0 && (planted || lifted < REACH.low)) {
      // the leg has run out: the heel leaves the ground behind him, or the toe ahead of him, by just as much as it needs
      // (and a hoof just off the ground, or about to land, is still rolled over its toe or heel)
      const most = Tz < L.C[1] ? -REACH.heelMax : REACH.toeMax;
      over = reachGap(most);
      if (over < 0) {
        let lo = 0, hi = most;
        for (let i = 0; i < 14; i++) {
          const mid = (lo + hi) / 2;
          if (reachGap(mid) > 0) lo = mid;
          else hi = mid;
        }
        roll = hi;
      } else roll = most;
      over = reachGap(roll);
    }
    let short = 0;
    if (!L.hind && d > b + two - 1e-4) {
      // in the air and out of reach: the knee folds less
      two = Math.min(r + n, d - b + 1e-4);
      fold = knee0 + Math.acos(clamp((two * two - r * r - n * n) / (2 * r * n), -1, 1));
    }
    if (d > one + two) {
      short = d - (one + two);
      d = one + two;
    }
    d = Math.max(d, Math.abs(one - two) + 1e-4);

    // two bones from P to the fetlock: the elbow lies behind the line, the stifle ahead of it
    const line = ang(_f[0] - P[0], _f[1] - P[1]);
    const corner = Math.acos(clamp((one * one + d * d - two * two) / (2 * one * d), -1, 1));
    const A = this.angles;
    A[0] = topA;
    const footA = th + roll;
    if (L.hind) {
      const swing = line + corner - one0;
      A[1] = swing;
      A[3] = swing + fold;
      // the gaskin runs from the stifle to the hock, which stands the cannon's length above the fetlock
      turn(L.E[0] - L.P[0], L.E[1] - L.P[1], swing, _a);
      turn(L.F[0] - L.K[0], L.F[1] - L.K[1], swing + fold, _b);
      A[2] = ang(_f[0] - _b[0] - (P[0] + _a[0]), _f[1] - _b[1] - (P[1] + _a[1])) - mid0;
    } else {
      const upper = line - corner;
      A[1] = upper - up0;
      const ey2 = P[0] - Math.cos(upper) * b, ez2 = P[1] + Math.sin(upper) * b;
      const toF = ang(_f[0] - ey2, _f[1] - ez2);
      const dd = Math.hypot(_f[0] - ey2, _f[1] - ez2);
      // the knee stands ahead of the line from elbow to fetlock by its fold
      const kneeCorner = fold > knee0 + 1e-4 ? Math.acos(clamp((r * r + dd * dd - n * n) / (2 * r * dd), -1, 1)) : 0;
      const fore = toF + kneeCorner;
      A[2] = fore - mid0;
      const ky = ey2 - Math.cos(fore) * r, kz = ez2 + Math.sin(fore) * r;
      A[3] = ang(_f[0] - ky, _f[1] - kz) - can0;
    }
    A[4] = footA;

    const bn = L.bones;
    const top = B[bn[0]];
    top.quaternion.setFromAxisAngle(Z, splay).multiply(_q.setFromAxisAngle(X, -A[0]));
    const pr = this.rest[L.parent], c = this.rest[bn[0]];
    top.position.set(c.x - pr.x, c.y - pr.y, c.z - pr.z + glide);
    B[bn[1]].rotation.x = -(A[1] - A[0]);
    B[bn[2]].rotation.x = -(A[2] - A[1]);
    B[bn[3]].rotation.x = -(A[3] - A[2]);
    B[bn[4]].rotation.x = -(A[4] - A[3]);
    return short;
  }
  private angles = new Float32Array(5);

  /** Where the rider's seat is, and how it is turned: it follows the back. */
  seat(pos: THREE.Vector3, quat: THREE.Quaternion): void {
    const s = this.marks.seat, r = this.rest[this.iSeat], bone = this.bones[this.iSeat];
    pos.set(s[0] - r.x, s[1] - r.y, s[2] - r.z).applyMatrix4(bone.matrixWorld);
    bone.matrixWorld.decompose(_v, quat, _s);
  }

  /** The middle of foot f's sole as the body is drawn, in the world (LF 0, RF 1, LH 2, RH 3). */
  sole(f: number, out: number[] = [0, 0, 0]): number[] {
    const L = this.legs[f], i = L.bones[5], r = this.rest[i];
    _v.set(L.sx - r.x, -r.y, L.S - r.z).applyMatrix4(this.bones[i].matrixWorld);
    out[0] = _v.x;
    out[1] = _v.y;
    out[2] = _v.z;
    return out;
  }

  /** Where a bone is, in the world. */
  bonePos(name: string, out: THREE.Vector3): THREE.Vector3 {
    return out.setFromMatrixPosition(this.bones[this.byName.get(name)!].matrixWorld);
  }

  dispose(engine: Engine | null): void {
    engine?.removeShadow(this.mesh);
    this.rider?.human.dispose();
    this.root.removeFromParent();
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
const _q0 = new THREE.Matrix4();
const _s = new THREE.Vector3();

// ---------------------------------------------------------------- the material

const HORSE_VERT = /* glsl */ `
${GLSL_COMMON}
attribute vec4 aColor;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vColor;
#include <skinning_pars_vertex>
void main() {
  vec3 transformed = position;
  vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 wp = modelMatrix * vec4(transformed, 1.0);
  vNormal = normalize(mat3(modelMatrix) * objectNormal);
  vWorld = wp.xyz;
  vColor = aColor;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const HORSE_FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_SHADOW}
${GLSL_LIGHT}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vColor;
uniform vec3 uCoat;
uniform vec3 uPoints;
uniform vec3 uWhite;
void main() {
  {
    // as V1's beasts: one between the lens and the rider opens up, and one the lens is pressed against dissolves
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
  if (!gl_FrontFacing) N = -N;
  // the kind: 1 coat, .8 long hair, .6 horn, .4 eye, .2 leather, 0 cloth. Coat and hair are masks; the rest are colours.
  float kind = vColor.a;
  float isHair = step(0.7, kind) * step(kind, 0.9);
  float isMask = step(0.7, kind);
  float isHorn = step(0.5, kind) * step(kind, 0.7);
  float isEye = step(0.3, kind) * step(kind, 0.5);
  float isLeather = step(0.1, kind) * step(kind, 0.3);
  vec3 alb = mix(vColor.rgb, uCoat * vColor.r + uPoints * vColor.g + uWhite * vColor.b, isMask);
  // long hair is lit as one soft mass, not lock by lock
  N = normalize(mix(N, vec3(N.x * 0.5, abs(N.y) * 0.6 + 0.55, N.z * 0.5), isHair));
  vec3 V = normalize(uCamPos - vWorld);
  float ndl = dot(N, uSunDir);
  float shadow = cloudShadow(vWorld) * sunShadow(vWorld + N * 0.05, ndl);
  // lit and shade, with a soft join a third of the form wide
  float lit = smoothstep(-0.2, 0.44, ndl) * shadow;
  float up = N.y * 0.5 + 0.5;
  // the shade takes the sky's fill; what faces the ground sinks toward his own shadow
  vec3 amb = mix(uAmbGround, uAmbSky, up) * mix(0.6, 1.0, smoothstep(-0.9, 0.15, N.y));
  amb += uSunColor * 0.06 * (1.0 - up) * shadow;
  vec3 col = alb * (amb + uSunColor * lit);
  // the found edge: a thin rim of the hour's light on the sun side, and the sky's on the shade side
  float rim = pow(1.0 - saturate(dot(N, V)), 3.0);
  float back = saturate(dot(-V, uSunDir) * 0.5 + 0.5);
  float sheen = mix(0.3, 0.1, isHair);
  col += alb * uSunColor * rim * sheen * (0.25 + back) * shadow;
  col += uAmbSky * rim * 0.2 * (1.0 - lit);
  // the accent: the eye's glint; horn and leather take a little, the coat almost none
  float gloss = 0.05 + isHorn * 0.2 + isEye * 0.85 + isLeather * 0.12 - isHair * 0.05 + uWeather.x * 0.3;
  vec3 H = normalize(V + uSunDir);
  float sp = pow(saturate(dot(N, H)), mix(24.0, 180.0, gloss));
  col += uSunColor * sp * gloss * 1.4 * shadow;
  col += alb * fireLight(vWorld, N, 0.2);
  col += alb * vec3(0.75, 0.82, 1.0) * uWeather.y * 2.2 * (0.4 + 0.6 * up);
  col += moonRim(alb, N, vWorld);
  gl_FragColor = vec4(applyHaze(col, vWorld), 1.0);
}`;

function horseMaterial(coat: HorseCoat): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...globalUniforms(),
      uCoat: { value: new THREE.Color(coat.coat) },
      uPoints: { value: new THREE.Color(coat.points) },
      uWhite: { value: new THREE.Color(0.9, 0.88, 0.84) },
    },
    vertexShader: HORSE_VERT,
    fragmentShader: HORSE_FRAG,
    side: THREE.DoubleSide,
  });
}

let _depth: THREE.ShaderMaterial | null = null;
function skinnedDepth(): THREE.ShaderMaterial {
  if (!_depth) {
    _depth = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        #include <skinning_pars_vertex>
        void main() {
          vec3 transformed = position;
          #include <skinbase_vertex>
          #include <skinning_vertex>
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(transformed, 1.0);
        }`,
      fragmentShader: `void main() { gl_FragColor = vec4(1.0); }`,
      side: THREE.DoubleSide,
      colorWrite: false,
    });
  }
  return _depth;
}

/** Load a body by name: public/horse/<name>.glb. */
export async function loadHorseBody(name: string, engine: Engine | null, coat?: HorseCoat): Promise<HorseBody> {
  const res = await fetch(`${import.meta.env.BASE_URL}horse/${name}.glb`);
  if (!res.ok) throw new Error(`no horse body ${name} (${res.status})`);
  return new HorseBody(parseHorseGlb(await res.arrayBuffer()), engine, coat);
}
