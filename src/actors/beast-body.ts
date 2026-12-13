// The sheep's and the wolf's bodies (order 2.9): a skinned body on a skeleton
// of its own (skin-body.ts; the files are made by tools/bodies/), moved by
// what the game does with it. It is handed a place and a heading each frame,
// and works out the rest:
//   - its ground speed, from how far it was moved;
//   - a stride that follows the ground (walk, trot, run), each foot coming
//     down where it will be wanted and staying there until it leaves, so no
//     foot skates; standing, a foot that is left too far out steps back;
//   - each leg reaching its foot by its own joints: the upper and lower
//     bones open and close, the cannon follows the leg and folds in the
//     swing, and the foot lies flat on the ground it stands on;
//   - the trunk's bounce, the spine's gather and reach at a run, the lean
//     into a turn;
//   - the head: down to graze, up when alarmed, turned to what it looks at;
//     ears and tail;
//   - for the wolf: lying (belly down in the grass, head low), the crouch of
//     a stalk (trunk low, shoulder blades standing above the back), and
//     standing to show himself.
// These are not horses and keep a stride clock of their own, as V1's sheep
// and wolves do (tests/gait-clock.test.ts lists it).
//
// Angles in a leg's plane are measured from straight down, forward positive
// (the horse's way, horse-body.ts).

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import type { BodyCoat } from './body-material.ts';
import { SkinBody, loadBodyFile, type BodyFile } from './skin-body.ts';

export interface BeastGait {
  /** m/s at which this gait is whole */
  speed: number;
  /** stride length there, m */
  stride: number;
  /** the share of a stride a foot stays down */
  duty: number;
  /** the phase each foot comes down at: LF, RF, LH, RH */
  down: [number, number, number, number];
  /** how high a foot is lifted, m */
  lift: number;
  /** the trunk's bounce, m, and how many a stride */
  bounce: number;
  beats: number;
  /** the spine's gather and reach, rad */
  flex: number;
}

export interface BeastKind {
  name: string;
  /** walk, trot, run */
  gaits: [BeastGait, BeastGait, BeastGait];
  /** standing: a foot farther than this from under it steps back, m */
  comfort: number;
  neck: string[];
  tail: string[];
  /** how much of the leg's swing the cannon takes, and how far it folds in the air (rad), fore and hind */
  cannon: { follow: [number, number]; fold: [number, number] };
  /** the head's carriage, rad a neck bone: grazing, alert */
  graze: number[];
  alert: number[];
  /** how the tail is carried at rest and at a run, rad a bone */
  tailRest: number;
  tailRun: number;
  /** ears: how far they turn to what it looks at (0..1), and how far back they lie at a run, rad */
  earTurn: number;
  earBack: number;
  /** lying: how far the trunk comes down (m), and each leg's bones as angles from straight down (fore, hind), the neck's and head's turn */
  lie?: { drop: number; fore: [number, number, number]; hind: [number, number, number]; neck: number[]; pitch: number };
  /** the stalk: how far the trunk comes down (m), how high the shoulder blades stand (m), the neck's turn */
  crouch?: { drop: number; blades: number; neck: number[] };
}

export const SHEEP: BeastKind = {
  name: 'sheep',
  gaits: [
    { speed: 0.9, stride: 0.78, duty: 0.64, down: [0.25, 0.75, 0, 0.5], lift: 0.045, bounce: 0.005, beats: 2, flex: 0 },
    { speed: 2.4, stride: 1.15, duty: 0.46, down: [0.5, 0, 0, 0.5], lift: 0.075, bounce: 0.014, beats: 2, flex: 0 },
    { speed: 6.0, stride: 2.0, duty: 0.3, down: [0.34, 0.46, 0, 0.1], lift: 0.13, bounce: 0.035, beats: 1, flex: 0.17 },
  ],
  comfort: 0.1,
  neck: ['neck1', 'neck2', 'head'],
  tail: ['tail1'],
  cannon: { follow: [0.85, 0.6], fold: [1.25, 0.55] },
  graze: [1.22, 0.56, -0.12],
  alert: [-0.2, -0.1, 0.12],
  tailRest: 0,
  tailRun: 0.25,
  earTurn: 0.2,
  earBack: 0.3,
};

export const WOLF: BeastKind = {
  name: 'wolf',
  gaits: [
    { speed: 1.3, stride: 1.05, duty: 0.62, down: [0.25, 0.75, 0, 0.5], lift: 0.05, bounce: 0.006, beats: 2, flex: 0 },
    { speed: 3.2, stride: 1.6, duty: 0.45, down: [0.5, 0, 0, 0.5], lift: 0.07, bounce: 0.012, beats: 2, flex: 0.03 },
    { speed: 9.0, stride: 3.0, duty: 0.26, down: [0.58, 0.48, 0, 0.1], lift: 0.16, bounce: 0.04, beats: 1, flex: 0.3 },
  ],
  comfort: 0.12,
  neck: ['neck1', 'neck2', 'head'],
  tail: ['tail1', 'tail2', 'tail3', 'tail4'],
  cannon: { follow: [0.8, 0.55], fold: [1.3, 0.7] },
  graze: [0.9, 0.4, 0.1],
  alert: [-0.42, -0.22, 0.34],
  tailRest: 0,
  tailRun: 0.42,
  earTurn: 0.75,
  earBack: 0.9,
  lie: { drop: 0.415, fore: [-1.05, 1.5, 1.52], hind: [1.2, -1.235, 1.5], neck: [0.5, 0.05, -0.3], pitch: 0 },
  crouch: { drop: 0.15, blades: 0.045, neck: [0.5, 0.05, -0.38] },
};

export interface BeastIn {
  dt: number;
  /** its ground point and heading */
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** the ground's height at a place, for the feet and the slope (flat at y without it) */
  ground?: (x: number, z: number) => number;
  /** 0..1 head down, grazing */
  graze?: number;
  /** 0..1 head up, alarmed */
  alert?: number;
  /** a place in the world the head and ears turn to */
  look?: { x: number; y: number; z: number } | null;
  /** 0..1 lying down (a kind that can) */
  lie?: number;
  /** 0..1 the crouch of a stalk (a kind that can) */
  crouch?: number;
}

type V2 = [number, number];
interface Leg {
  hind: boolean;
  /** bone indices: upper, lower, cannon, foot; and the trunk bone they hang from */
  bones: [number, number, number, number];
  parent: number;
  /** rest joints in the leg's plane, [y, z]: top pivot, middle joint, the cannon's top, the foot's joint */
  C: V2;
  E: V2;
  K: V2;
  F: V2;
  /** x of the top pivot and of the sole; the sole's z */
  cx: number;
  sx: number;
  sz: number;
  a: number;
  b: number;
  c: number;
  up0: number;
  mid0: number;
  can0: number;
  leg0: number;
  splay0: number;
}
class Foot {
  /** where the sole is, in the world */
  x = 0;
  y = 0;
  z = 0;
  down = true;
  /** where it left the ground */
  fx = 0;
  fy = 0;
  fz = 0;
  /** a step taken standing: 0..1, or -1 when none */
  step = -1;
  /** how far through its swing, 0..1 (0 when down) */
  w = 0;
}

const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);
const _m = new THREE.Matrix4();
const _t = new THREE.Matrix4();
const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const fract = (v: number): number => v - Math.floor(v);
const sstep = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const ang = (dy: number, dz: number): number => Math.atan2(dz, -dy);
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const damp = (k: number, dt: number): number => 1 - Math.exp(-k * dt);
const FEET = ['f_L', 'f_R', 'h_L', 'h_R'];
/** how much of a leg's slack (bent at rest to straight) a stride may use, and how much of the stance's half-length it must hold */
const SINK = { give: 0.55, reach: 1.0 };

export class BeastBody extends SkinBody {
  readonly kind: BeastKind;
  readonly feet: Foot[] = [new Foot(), new Foot(), new Foot(), new Foot()];
  /** ground speed as it was moved, m/s; the stride's phase, in strides; the gait: 0 stand, 1 walk, 2 trot, 3 run (a real number) */
  speed = 0;
  phase = 0;
  gait = 0;
  /** how far each leg fell short of its foot this pose, m */
  readonly short = new Float32Array(4);
  private sink = 0;

  private legs: Leg[] = [];
  private iRoot: number;
  private spine: [number, number, number];
  private neck: number[];
  private tail: number[];
  private ears: number[] = [];
  private blades: number[] = [];
  private iJaw = -1;
  private lastX = NaN;
  private lastZ = NaN;
  private lastYaw = 0;
  private dirX = 0;
  private dirZ = 1;
  private turn = 0;
  private pitch = 0;
  private downAt = new Float32Array(4);
  private pace = 0;
  private stood = 1;
  private time = 0;
  private lookYaw = 0;
  private lookPitch = 0;
  private carry = new Float32Array(3);
  private seed: number;

  constructor(file: BodyFile, engine: Engine | null, kind: BeastKind, coat?: BodyCoat, seed = 0) {
    super(file, engine, coat);
    this.kind = kind;
    this.seed = seed;
    this.time = seed * 17.3;
    this.iRoot = this.at('root');
    this.spine = [this.at('spine1'), this.at('spine2'), this.at('spine3')];
    this.neck = kind.neck.map((n) => this.at(n));
    this.tail = kind.tail.map((n) => this.at(n));
    for (const n of ['ear_L', 'ear_R']) if (this.has(n)) this.ears.push(this.at(n));
    for (const n of ['blade_L', 'blade_R']) if (this.has(n)) this.blades.push(this.at(n));
    if (this.has('jaw')) this.iJaw = this.at('jaw');
    const marks = (this.extras.marks ?? {}) as { soleFore?: number; soleHind?: number };
    const yz = (i: number): V2 => [this.rest[i].y, this.rest[i].z];
    FEET.forEach((sfx, f) => {
      const hind = f >= 2;
      const b = ['upper_', 'lower_', 'cannon_', 'foot_'].map((n) => this.at(n + sfx)) as Leg['bones'];
      const C = yz(b[0]), E = yz(b[1]), K = yz(b[2]), F = yz(b[3]);
      const sx = this.rest[b[3]].x, cx = this.rest[b[0]].x;
      const sz = (hind ? marks.soleHind : marks.soleFore) ?? F[1];
      this.legs.push({
        hind, bones: b, parent: hind ? this.spine[0] : this.spine[2], C, E, K, F, cx, sx, sz,
        a: Math.hypot(E[0] - C[0], E[1] - C[1]), b: Math.hypot(K[0] - E[0], K[1] - E[1]), c: Math.hypot(F[0] - K[0], F[1] - K[1]),
        up0: ang(E[0] - C[0], E[1] - C[1]), mid0: ang(K[0] - E[0], K[1] - E[1]), can0: ang(F[0] - K[0], F[1] - K[1]),
        leg0: ang(F[0] - C[0], F[1] - C[1]), splay0: Math.atan2(sx - cx, C[0] - F[0]),
      });
    });
    this.downAt.set(kind.gaits[0].down);
  }

  /** Put every foot under it where it stands (a body moved as one piece: a turntable, a teleport). */
  warp(): void {
    this.lastX = NaN;
  }

  /** The stride length at a ground speed, m. */
  strideAt(v: number): number {
    const G = this.kind.gaits;
    if (v <= G[0].speed) return G[0].stride * mix(0.6, 1, v / G[0].speed);
    if (v <= G[1].speed) return mix(G[0].stride, G[1].stride, (v - G[0].speed) / (G[1].speed - G[0].speed));
    if (v <= G[2].speed) return mix(G[1].stride, G[2].stride, (v - G[1].speed) / (G[2].speed - G[1].speed));
    return (G[2].stride * v) / G[2].speed;
  }

  pose(o: BeastIn): void {
    const K = this.kind, B = this.bones, G = K.gaits;
    const dt = Math.max(1e-4, o.dt);
    this.time += dt;
    const sy = Math.sin(o.yaw), cy = Math.cos(o.yaw);
    const ground = o.ground;
    const lie = K.lie ? clamp(o.lie ?? 0, 0, 1) : 0;
    const crouch = K.crouch ? clamp(o.crouch ?? 0, 0, 1) * (1 - lie) : 0;

    // ---- how it was moved
    let dist = 0;
    const fresh = !Number.isFinite(this.lastX) || Math.hypot(o.x - this.lastX, o.z - this.lastZ) > 3;
    if (!fresh) {
      const dx = o.x - this.lastX, dz = o.z - this.lastZ;
      dist = Math.hypot(dx, dz);
      if (dist > 1e-5) {
        this.dirX = dx / dist;
        this.dirZ = dz / dist;
      }
      const v = dist / dt;
      this.speed += (v - this.speed) * damp(14, dt);
      this.turn += (wrap(o.yaw - this.lastYaw) / dt - this.turn) * damp(6, dt);
    } else {
      this.speed = 0;
      this.turn = 0;
      this.dirX = sy;
      this.dirZ = cy;
    }
    this.lastX = o.x;
    this.lastZ = o.z;
    this.lastYaw = o.yaw;
    const v = this.speed;
    const moving = v > 0.06 && lie < 0.5;
    this.stood = moving ? 0 : Math.min(1, this.stood + dt * 3);

    // ---- the gait: its number, its measures at this speed, and each foot's place in the stride
    const g = v < G[0].speed ? v / G[0].speed : v < G[1].speed ? 1 + (v - G[0].speed) / (G[1].speed - G[0].speed) : 2 + clamp((v - G[1].speed) / (G[2].speed - G[1].speed), 0, 1);
    this.gait = g;
    // the pace it keeps is the nearer gait, held a little past the middle so it does not flutter
    if (this.pace === 0 && g > 1.56) this.pace = 1;
    if (this.pace === 1 && g > 2.56) this.pace = 2;
    if (this.pace === 2 && g < 2.44) this.pace = 1;
    if (this.pace === 1 && g < 1.44) this.pace = 0;
    const lo = clamp(Math.floor(g) - 1, 0, 2), hi = clamp(lo + 1, 0, 2), k = clamp(g - 1 - lo, 0, 1);
    const duty = mix(G[lo].duty, G[hi].duty, k);
    const lift = mix(G[lo].lift, G[hi].lift, k) * sstep(0, 0.5, g);
    const bounceA = mix(G[lo].bounce, G[hi].bounce, k) * sstep(0.2, 1, g);
    const flexA = mix(G[lo].flex, G[hi].flex, k);
    const beats = G[this.pace].beats;
    const stride = this.strideAt(v);
    for (let f = 0; f < 4; f++) {
      // a change of gait slides each foot's place in the stride the short way round
      const d = G[this.pace].down[f] - this.downAt[f];
      this.downAt[f] += (d - Math.round(d)) * damp(7, dt);
    }
    if (moving) this.phase += dist / stride;
    const ph = this.phase;
    const reach = (duty * stride) / 2;

    // ---- the trunk
    // it sinks into its stride: as far as its legs need to hold a foot on the ground from one end of its stance to the other
    let need = 0;
    if (moving) {
      for (const L of this.legs) {
        const h = L.C[0] - L.F[0], z0 = Math.abs(L.F[1] - L.C[1]);
        const d0 = Math.hypot(h, z0), most = d0 + (L.a + L.b + L.c - d0) * SINK.give;
        need = Math.max(need, h - Math.sqrt(Math.max(0.01, most * most - (z0 + reach * SINK.reach) ** 2)));
      }
    }
    this.sink += (Math.max(0, need) - this.sink) * damp(6, dt);
    const drop = lie * (K.lie?.drop ?? 0) + crouch * (K.crouch?.drop ?? 0) + this.sink * (1 - lie);
    const bounce = bounceA * Math.cos(ph * Math.PI * 2 * beats + 0.6);
    const gather = flexA * Math.sin(ph * Math.PI * 2 + 0.9);
    // the slope under it, fore to hind
    let slope = 0, mid = o.y;
    const fl = this.legs[0], hl = this.legs[2];
    if (ground) {
      const hf = ground(o.x + sy * fl.sz, o.z + cy * fl.sz), hh = ground(o.x + sy * hl.sz, o.z + cy * hl.sz);
      slope = Math.atan2(hf - hh, fl.sz - hl.sz);
      mid = hh + ((hf - hh) * -hl.sz) / (fl.sz - hl.sz);
    }
    this.pitch += (slope - this.pitch) * (fresh ? 1 : damp(8, dt));
    const graze = clamp(o.graze ?? 0, 0, 1) * (1 - lie);
    const alert = clamp(o.alert ?? 0, 0, 1);
    this.root.position.set(o.x, mid, o.z);
    this.root.rotation.set(-this.pitch, o.yaw, 0, 'YXZ');
    const lean = clamp(-this.turn * v * 0.035, -0.3, 0.3);
    const root = B[this.iRoot], rr = this.rest[this.iRoot];
    root.position.set(rr.x, rr.y - drop + bounce, rr.z);
    root.rotation.set(graze * 0.05 + gather * 0.25 + lie * (K.lie?.pitch ?? 0), 0, lean, 'YXZ');
    const bend = clamp(this.turn * 0.12, -0.25, 0.25);
    B[this.spine[0]].rotation.set(-gather, -bend, 0, 'YXZ');
    B[this.spine[1]].rotation.set(0, 0, 0);
    B[this.spine[2]].rotation.set(gather * 0.8, bend, 0, 'YXZ');
    // the shoulder blades: they stand above the back in a stalk, and each rises as its leg takes the weight
    this.blades.forEach((i, s) => {
      const r = this.rest[i], p = this.rest[this.spine[2]];
      const load = this.feet[s].down ? 1 : 0;
      B[i].position.set(r.x - p.x, r.y - p.y + (K.crouch?.blades ?? 0) * (crouch + lie * 0.7) + load * 0.008 * sstep(0.3, 1, g), r.z - p.z);
    });

    // ---- the head: down to graze, up when alarmed, turned to what it looks at
    let wantYaw = 0, wantPitch = 0;
    if (o.look) {
      const lx = o.look.x - o.x, lz = o.look.z - o.z;
      const fx = lx * cy - lz * sy, fz = lx * sy + lz * cy;
      const eyeY = mid + this.rest[this.neck[this.neck.length - 1]].y - drop;
      wantYaw = clamp(Math.atan2(fx, fz), -1.75, 1.75);
      wantPitch = clamp(Math.atan2(o.look.y - eyeY, Math.hypot(fx, fz)), -0.6, 0.6);
    }
    this.lookYaw += (wantYaw - this.lookYaw) * damp(5, dt);
    this.lookPitch += (wantPitch - this.lookPitch) * damp(5, dt);
    const nod = Math.sin(ph * Math.PI * 2 * beats + 1.4) * 0.035 * sstep(0.2, 1, g) * (1 - graze);
    const n = this.neck.length;
    const crop = graze * Math.sin(this.time * 5.2 + this.seed * 9) * 0.035;
    for (let i = 0; i < n; i++) {
      const cw = K.crouch ? crouch * K.crouch.neck[i] : 0;
      const lw = K.lie ? lie * K.lie.neck[i] : 0;
      const want = graze * K.graze[i] + alert * (1 - graze) * K.alert[i] + cw + lw;
      this.carry[i] += (want - this.carry[i]) * damp(6, dt);
      const share = i === n - 1 ? 0.4 : 0.6 / (n - 1);
      B[this.neck[i]].rotation.set(this.carry[i] + (i === 0 ? nod + crop : 0) - this.lookPitch * share * (1 - graze), this.lookYaw * share * (1 - graze * 0.7), 0, 'YXZ');
    }
    if (this.iJaw >= 0) B[this.iJaw].rotation.x = graze * (0.1 + 0.1 * Math.sin(this.time * 9 + this.seed * 5)) + sstep(2.2, 3, g) * 0.16;
    // ears: toward what it looks at; flat back at a run; a flick now and then
    const flick = Math.max(0, Math.sin(this.time * 1.3 + this.seed * 40) - 0.93) * 6;
    this.ears.forEach((i, s) => {
      const side = s === 0 ? 1 : -1;
      const back = sstep(2.2, 3, g) * K.earBack;
      B[i].rotation.set(back - alert * 0.12, clamp(this.lookYaw * 0.6, -0.9, 0.9) * K.earTurn + side * (flick * 0.5 - alert * 0.1), side * (alert * -0.12 + flick * 0.3), 'YXZ');
    });
    // the tail: carried out behind at a run, swinging with the stride
    const tailUp = K.tailRest + sstep(1.6, 3, g) * K.tailRun + alert * 0.1 - lie * 0.1;
    const wag = Math.sin(ph * Math.PI * 2 + 0.5) * 0.12 * sstep(0.3, 1.5, g) + Math.sin(this.time * 0.7 + this.seed * 3) * 0.04;
    this.tail.forEach((i, j) => B[i].rotation.set(-tailUp * (j === 0 ? 1 : 0.35), wag * (0.5 + j * 0.4) - bend * 0.5, 0, 'YXZ'));

    this.root.updateMatrixWorld(true);

    // ---- the feet: each comes down where it will be wanted, stays there, and leaves when its turn comes
    let stepping = 0;
    for (const F of this.feet) if (F.step >= 0) stepping++;
    for (let f = 0; f < 4; f++) {
      const L = this.legs[f], F = this.feet[f];
      // under it: where the sole rests when it stands
      const hx = o.x + cy * L.sx + sy * L.sz, hz = o.z - sy * L.sx + cy * L.sz;
      if (fresh) {
        F.x = hx;
        F.z = hz;
        F.y = ground ? ground(hx, hz) : o.y;
        F.down = true;
        F.step = -1;
        F.w = 0;
        continue;
      }
      if (moving) {
        F.step = -1;
        const u = fract(ph - this.downAt[f]);
        // where it will come down: ahead of where it rests by half of what the body covers while it is down
        const tx = hx + this.dirX * reach, tz = hz + this.dirZ * reach;
        if (u < duty) {
          if (!F.down) {
            F.down = true;
            F.w = 0;
            F.x = tx;
            F.z = tz;
            F.y = ground ? ground(tx, tz) : o.y;
          }
        } else {
          if (F.down) {
            F.down = false;
            F.fx = F.x;
            F.fy = F.y;
            F.fz = F.z;
          }
          const w = (u - duty) / (1 - duty);
          F.w = w;
          const e = w * w * (3 - 2 * w);
          F.x = mix(F.fx, tx, e);
          F.z = mix(F.fz, tz, e);
          F.y = mix(F.fy, ground ? ground(tx, tz) : o.y, e) + lift * Math.sin(Math.PI * w) * (1 - 0.35 * w);
        }
      } else {
        // standing: a foot in the air comes down under it; one left too far out steps back, one at a time
        const far = Math.hypot(F.x - hx, F.z - hz);
        if (!F.down && F.step < 0) {
          F.step = 0;
          F.fx = F.x;
          F.fy = F.y;
          F.fz = F.z;
          stepping++;
        } else if (F.down && F.step < 0 && far > K.comfort && stepping === 0 && lie < 0.3) {
          F.step = 0;
          F.down = false;
          F.fx = F.x;
          F.fy = F.y;
          F.fz = F.z;
          stepping++;
        }
        if (F.step >= 0) {
          F.step = Math.min(1, F.step + dt / 0.2);
          const e = F.step * F.step * (3 - 2 * F.step);
          const gy = ground ? ground(hx, hz) : o.y;
          F.x = mix(F.fx, hx, e);
          F.z = mix(F.fz, hz, e);
          F.y = mix(F.fy, gy, e) + 0.03 * Math.sin(Math.PI * F.step);
          F.w = F.step;
          if (F.step >= 1) {
            F.step = -1;
            F.down = true;
            F.w = 0;
          }
        }
      }
    }

    // ---- the legs: each foot's joint to where its sole is, by the leg's own joints
    for (let f = 0; f < 4; f++) {
      const L = this.legs[f], F = this.feet[f];
      // the foot's joint stands over the sole: square to the ground, turned with the body
      const fy = L.F[0], fz = L.F[1] - L.sz;
      const pr = this.rest[L.parent];
      _m.copy(B[L.parent].matrixWorld).multiply(_t.makeTranslation(-pr.x, -pr.y, -pr.z)).invert();
      _v.set(F.x + sy * fz, F.y + fy, F.z + cy * fz).applyMatrix4(_m);
      this.short[f] = this.solve(L, _v.x, _v.y, _v.z, F.down ? 0 : F.w, lie);
    }
    this.root.updateMatrixWorld(true);
  }

  /**
   * One leg, in the frame it hangs in at rest: the foot's joint to (tx, ty, tz).
   * w: how far through its swing (0 when planted). Returns how far it fell short, m.
   */
  private solve(L: Leg, tx: number, ty: number, tz: number, w: number, lie: number): number {
    const B = this.bones, K = this.kind;
    const h = L.hind ? 1 : 0;
    // the leg works in one plane; the splay swings that plane about the top pivot to hold the foot
    const ex = tx - L.cx, ey = ty - L.C[0];
    const splay = clamp(Math.atan2(ex, -ey) - L.splay0, -0.7, 0.7) * (1 - lie);
    const Ty = L.C[0] - Math.hypot(ex, ey), Tz = tz;
    // the cannon follows the leg's swing and folds in the air
    const legA = ang(Ty - L.C[0], Tz - L.C[1]);
    const fold = Math.sin(Math.PI * Math.min(1, w * 1.15)) * K.cannon.fold[h];
    let can = L.can0 + K.cannon.follow[h] * (legA - L.leg0) - fold;
    let ky = Ty + Math.cos(can) * L.c, kz = Tz - Math.sin(can) * L.c;
    let d = Math.hypot(ky - L.C[0], kz - L.C[1]);
    let short = 0;
    if (d > L.a + L.b) {
      // out of reach with the cannon so: stand it along the leg and try again
      can = legA;
      ky = Ty + Math.cos(can) * L.c;
      kz = Tz - Math.sin(can) * L.c;
      d = Math.hypot(ky - L.C[0], kz - L.C[1]);
      if (d > L.a + L.b) {
        short = d - (L.a + L.b);
        d = L.a + L.b;
      }
    }
    d = Math.max(d, Math.abs(L.a - L.b) + 1e-4);
    const line = ang(ky - L.C[0], kz - L.C[1]);
    const corner = Math.acos(clamp((L.a * L.a + d * d - L.b * L.b) / (2 * L.a * d), -1, 1));
    // the elbow lies behind the line from the shoulder to the knee; the stifle ahead of the line from hip to hock
    let up = L.hind ? line + corner : line - corner;
    const eyy = L.C[0] - Math.cos(up) * L.a, ezz = L.C[1] + Math.sin(up) * L.a;
    let midA = ang(ky - eyy, kz - ezz);
    let foot = w > 0 ? -Math.sin(Math.PI * w) * (L.hind ? 0.5 : 0.75) : 0;
    if (lie > 0 && K.lie) {
      const P = L.hind ? K.lie.hind : K.lie.fore;
      up = mix(up, P[0], lie);
      midA = mix(midA, P[1], lie);
      can = mix(can, P[2], lie);
      // the foot lies flat, on along the ground from the cannon
      foot = mix(foot, 0, lie);
    }
    const A0 = up - L.up0, A1 = midA - L.mid0, A2 = can - L.can0, A3 = foot;
    const bn = L.bones;
    B[bn[0]].quaternion.setFromAxisAngle(Z, splay).multiply(_q.setFromAxisAngle(X, -A0));
    B[bn[1]].quaternion.setFromAxisAngle(X, -(A1 - A0));
    B[bn[2]].quaternion.setFromAxisAngle(X, -(A2 - A1));
    B[bn[3]].quaternion.setFromAxisAngle(X, -(A3 - A2));
    return short;
  }

  /** The middle of foot f's sole as the body is drawn, in the world (LF 0, RF 1, LH 2, RH 3). */
  sole(f: number, out: number[] = [0, 0, 0]): number[] {
    const L = this.legs[f];
    this.carried(L.bones[3], L.sx, 0, L.sz, _v);
    out[0] = _v.x;
    out[1] = _v.y;
    out[2] = _v.z;
    return out;
  }
}

const KINDS: Record<string, BeastKind> = { sheep: SHEEP, wolf: WOLF };

/** A sheep or a wolf: public/bodies/<name>.glb. */
export async function loadBeast(name: 'sheep' | 'wolf', engine: Engine | null, coat?: BodyCoat, seed = 0): Promise<BeastBody> {
  return new BeastBody(await loadBodyFile(name), engine, KINDS[name], coat, seed);
}
