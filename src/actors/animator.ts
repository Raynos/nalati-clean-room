// Procedural animation for the humanoid: locomotion synthesised from speed,
// stance poses per weapon, riding, and attacks authored as a few key poses.
//
// Angles are degrees, Euler order YXZ on every bone. With the arm hanging
// down in the bind pose: x < 0 raises a limb forward, y turns the raised limb
// about the vertical (+ toward the character's left), z spreads it sideways
// (+ for the left limb, - for the right). Forearm and shin flex with x
// (forearm negative, shin positive).

import * as THREE from 'three';
import { BONE, BONE_COUNT, LID_OPEN, REST, type Human } from './humanoid.ts';

const D = Math.PI / 180;
const NV = BONE_COUNT * 3 + 3; // 18 joints + hip offset (metres)
const MV = BONE_COUNT * 3;

const J = { hip: 1, sp: 2, ch: 3, nk: 4, hd: 5, aL: 6, fL: 7, hL: 8, aR: 9, fR: 10, hR: 11, tL: 12, sL: 13, ftL: 14, tR: 15, sR: 16, ftR: 17, mv: 18 } as const;
type JN = keyof typeof J;
type Pose = Partial<Record<JN, [number, number?, number?]>>;

interface Clip {
  t: Float32Array;
  v: Float32Array[];
  mask: Uint8Array;
}

function clip(keys: Array<[number, Pose]>): Clip {
  const mask = new Uint8Array(19);
  for (const [, p] of keys) for (const k of Object.keys(p) as JN[]) mask[J[k]] = 1;
  const v = keys.map(() => new Float32Array(NV));
  for (let j = 1; j <= 18; j++) {
    if (!mask[j]) continue;
    const name = (Object.keys(J) as JN[]).find((n) => J[n] === j)!;
    let last: [number, number?, number?] | undefined;
    for (const [, p] of keys) if (p[name]) { last = p[name]; break; }
    keys.forEach(([, p], i) => {
      if (p[name]) last = p[name];
      v[i][j * 3] = last![0];
      v[i][j * 3 + 1] = last![1] ?? 0;
      v[i][j * 3 + 2] = last![2] ?? 0;
    });
  }
  return { t: new Float32Array(keys.map((k) => k[0])), v, mask };
}

const GUARD: Pose = { ch: [0], sp: [0], aR: [-15, -10, -8], fR: [-75], hR: [0], aL: [0, 0, 8], fL: [-25] };

// Attack clips share a rhythm: the wind-up peaks at 0.3, the blow lands at
// 0.5, the follow-through holds to ~0.68, then the body recovers.
const CLIPS: Record<string, Clip> = {
  slash1: clip([
    [0, { ch: [0, -28], sp: [-4, -12], aR: [-105, -60], fR: [-95], hR: [-30], aL: [-20, 0, 20], fL: [-50], mv: [0, 0, 0] }],
    [0.3, { ch: [0, -38], sp: [-6, -14], aR: [-114, -70], fR: [-102], hR: [-36], mv: [0, 0, -0.03] }],
    [0.5, { ch: [8, 18], sp: [8, 8], aR: [-84, 8], fR: [-12], hR: [48], aL: [18, 0, 26], fL: [-40], mv: [0, -0.04, 0.1] }],
    [0.68, { ch: [8, 40], sp: [8, 16], aR: [-56, 48], fR: [-30], hR: [40], mv: [0, -0.04, 0.1] }],
    [1, { ...GUARD, mv: [0, 0, 0] }],
  ]),
  slash2: clip([
    [0, { ch: [4, 40], sp: [4, 16], aR: [-78, 78], fR: [-100], hR: [10], aL: [10, 0, 24], fL: [-40], mv: [0, 0, 0] }],
    [0.3, { ch: [4, 48], sp: [4, 18], aR: [-84, 86], fR: [-110], hR: [0] }],
    [0.5, { ch: [4, -12], sp: [4, -6], aR: [-84, -6], fR: [-8], hR: [50], aL: [-10, 0, 30], mv: [0, -0.03, 0.1] }],
    [0.68, { ch: [2, -36], sp: [2, -12], aR: [-72, -52], fR: [-28], hR: [40], mv: [0, -0.03, 0.1] }],
    [1, { ...GUARD, mv: [0, 0, 0] }],
  ]),
  slash3: clip([
    [0, { sp: [-12], ch: [-8, -10], aR: [-165, -10], fR: [-70], hR: [-30], aL: [-140, 10], fL: [-80], mv: [0, 0, 0], tL: [0], sL: [0], tR: [0], sR: [0] }],
    [0.3, { sp: [-18], ch: [-10, -12], aR: [-174, -10], fR: [-82], hR: [-42], mv: [0, 0.05, 0], tL: [-20], sL: [30] }],
    [0.5, { sp: [28], ch: [14, 8], aR: [-46, 8], fR: [-8], hR: [60], aL: [-30, 0, 18], fL: [-30], mv: [0, -0.12, 0.14], tL: [-52], sL: [62], tR: [20], sR: [25] }],
    [0.7, { sp: [32], ch: [14, 8], aR: [-28, 8], fR: [-12], hR: [62], mv: [0, -0.14, 0.14] }],
    [1, { ...GUARD, mv: [0, 0, 0], tL: [0], sL: [0], tR: [0], sR: [0] }],
  ]),
  thrust: clip([
    [0, { ch: [0, -40], sp: [0, -14], aR: [38, 0, -14], fR: [-105], hR: [0], aL: [-50, -35], fL: [-50], mv: [0, -0.03, -0.06], tL: [0], sL: [0], tR: [0], sR: [0] }],
    [0.3, { ch: [0, -48], sp: [0, -16], aR: [48, 0, -16], fR: [-114], mv: [0, -0.05, -0.1] }],
    [0.5, { ch: [10, 30], sp: [12, 12], aR: [-74, 14, -4], fR: [-8], aL: [-60, -20], fL: [-25], mv: [0, -0.1, 0.22], tL: [-48], sL: [50], tR: [24], sR: [18] }],
    [0.68, { ch: [10, 32], sp: [12, 12], aR: [-76, 14, -4], fR: [-6], mv: [0, -0.1, 0.22] }],
    [1, { ch: [0], sp: [0], aR: [20, 0, -10], fR: [-100], aL: [-45, -25], fL: [-45], mv: [0, 0, 0], tL: [0], sL: [0], tR: [0], sR: [0] }],
  ]),
  sweep: clip([
    [0, { ch: [0, -50], sp: [0, -20], aR: [-70, -80], fR: [-25], hR: [0], aL: [-60, -60], fL: [-50], mv: [0, -0.04, 0] }],
    [0.3, { ch: [0, -60], sp: [0, -24], aR: [-74, -95], fR: [-30] }],
    [0.5, { ch: [6, 30], sp: [6, 14], aR: [-78, 20], fR: [-12], aL: [-40, 30], fL: [-60], mv: [0, -0.08, 0.08] }],
    [0.68, { ch: [6, 50], sp: [6, 20], aR: [-74, 62], fR: [-20], mv: [0, -0.08, 0.08] }],
    [1, { ch: [0], sp: [0], aR: [20, 0, -10], fR: [-100], aL: [-45, -25], fL: [-45], mv: [0, 0, 0] }],
  ]),
  throw: clip([
    [0, { ch: [-4, -30], sp: [-4, -12], aR: [0, -25, -85], fR: [-105], hR: [0], aL: [-70, -10, 10], fL: [-20], mv: [0, 0, -0.04] }],
    [0.3, { ch: [-8, -44], sp: [-8, -16], aR: [0, -42, -88], fR: [-112], mv: [0, 0, -0.08] }],
    [0.5, { ch: [12, 32], sp: [14, 12], aR: [-96, 6, -10], fR: [-6], aL: [20, 0, 24], fL: [-40], mv: [0, -0.06, 0.14] }],
    [0.68, { ch: [16, 40], sp: [16, 14], aR: [-40, 36, 0], fR: [-20], mv: [0, -0.08, 0.14] }],
    [1, { ch: [0], sp: [0], aR: [0, 0, -80], fR: [-95], aL: [0, 0, 8], fL: [-25], mv: [0, 0, 0] }],
  ]),
  bash: clip([
    [0, { ch: [0, 30], sp: [0, 10], aL: [20, 0, 20], fL: [-110], mv: [0, 0, -0.05] }],
    [0.3, { ch: [0, 40], aL: [30, 0, 24], fL: [-120], mv: [0, -0.03, -0.08] }],
    [0.5, { ch: [8, -34], sp: [8, -10], aL: [-86, -12], fL: [-14], mv: [0, -0.06, 0.2] }],
    [0.68, { ch: [8, -36], aL: [-84, -12], fL: [-20], mv: [0, -0.06, 0.2] }],
    [1, { ch: [0], sp: [0], aL: [0, 0, 8], fL: [-25], mv: [0, 0, 0] }],
  ]),
  stomp: clip([
    [0, { tR: [-40], sR: [70], sp: [-6], mv: [0, 0, 0], aL: [-20, 0, 40], aR: [-20, 0, -40] }],
    [0.3, { tR: [-88], sR: [95], sp: [-12], mv: [0, 0.03, 0], aL: [-60, 0, 60], aR: [-60, 0, -60] }],
    [0.5, { tR: [-22], sR: [30], sp: [22], mv: [0, -0.16, 0.06], aL: [10, 0, 30], aR: [10, 0, -30] }],
    [0.7, { tR: [-20], sR: [32], sp: [24], mv: [0, -0.18, 0.06] }],
    [1, { tR: [0], sR: [0], sp: [0], mv: [0, 0, 0], aL: [0, 0, 8], aR: [0, 0, -8] }],
  ]),
  dash: clip([
    [0, { sp: [30], mv: [0, -0.16, 0], tL: [-66], sL: [84], tR: [28], sR: [58], aL: [46, 0, 16], aR: [46, 0, -16], fL: [-30], fR: [-30] }],
    [0.5, { sp: [38], mv: [0, -0.26, 0], tL: [30], sL: [60], tR: [-70], sR: [86] }],
    [1, { sp: [10], mv: [0, 0, 0], tL: [0], sL: [0], tR: [0], sR: [0], aL: [0, 0, 8], aR: [0, 0, -8], fL: [-25], fR: [-25] }],
  ]),
  // the flat of the hand on his neck, three times (order 2.8a: he can be patted)
  pat: clip([
    [0, { aR: [-55, 10, -10], fR: [-40], hd: [-6] }],
    [0.2, { aR: [-62, 10, -10], fR: [-22], hd: [-8] }],
    [0.35, { aR: [-56, 10, -10], fR: [-38] }],
    [0.5, { aR: [-62, 10, -10], fR: [-22] }],
    [0.65, { aR: [-56, 10, -10], fR: [-38] }],
    [0.8, { aR: [-62, 10, -10], fR: [-22] }],
    [1, { aR: [0, 0, -8], fR: [-25], hd: [0] }],
  ]),
  whistle: clip([
    [0, { aR: [-60, 40], fR: [-120], hd: [-4] }],
    [0.25, { aR: [-98, 56], fR: [-138], hd: [-10], sp: [-6] }],
    [0.75, { aR: [-98, 56], fR: [-138], hd: [-12], sp: [-8] }],
    [1, { aR: [0, 0, -8], fR: [-25], hd: [0], sp: [0] }],
  ]),
  cast: clip([
    [0, { aL: [-70, -10, 20], fL: [-80], ch: [0, 14] }],
    [0.3, { aL: [-30, 0, 34], fL: [-104], ch: [0, 24], sp: [-6] }],
    [0.5, { aL: [-128, -6, 18], fL: [-8], ch: [6, -16], sp: [8] }],
    [0.7, { aL: [-120, -6, 18], fL: [-12] }],
    [1, { aL: [0, 0, 8], fL: [-25], ch: [0], sp: [0] }],
  ]),
  wave: clip([
    [0, { aR: [-150, 0, -30], fR: [-30] }],
    [0.25, { aR: [-155, 0, -10], fR: [-50] }],
    [0.5, { aR: [-150, 0, -40], fR: [-20] }],
    [0.75, { aR: [-155, 0, -10], fR: [-50] }],
    [1, { aR: [0, 0, -8], fR: [-25] }],
  ]),
  // order 5.1, the gestures a rider makes and answers: thanks (a hand to the heart and a bow of the head), a point
  // (the arm level ahead), the raised whip (the arm straight up, shaken)
  thank: clip([
    [0, { aR: [0, 0, -8], fR: [-25], hd: [0], sp: [0] }],
    [0.3, { aR: [-48, 42, -4], fR: [-118], hd: [16], sp: [7] }],
    [0.72, { aR: [-46, 40, -4], fR: [-116], hd: [12], sp: [5] }],
    [1, { aR: [0, 0, -8], fR: [-25], hd: [0], sp: [0] }],
  ]),
  point: clip([
    [0, { aR: [0, 0, -8], fR: [-25], hd: [0] }],
    [0.25, { aR: [-88, -6, -6], fR: [-4], hd: [-3] }],
    [0.8, { aR: [-86, -6, -6], fR: [-4], hd: [-3] }],
    [1, { aR: [0, 0, -8], fR: [-25], hd: [0] }],
  ]),
  whip: clip([
    [0, { aR: [0, 0, -8], fR: [-25], ch: [0] }],
    [0.22, { aR: [-168, 0, -14], fR: [-22], ch: [-6] }],
    [0.42, { aR: [-178, 0, -6], fR: [-6], ch: [-8] }],
    [0.6, { aR: [-166, 0, -14], fR: [-20], ch: [-8] }],
    [0.78, { aR: [-176, 0, -8], fR: [-8], ch: [-6] }],
    [1, { aR: [0, 0, -8], fR: [-25], ch: [0] }],
  ]),
  pick: clip([
    [0, { sp: [20], mv: [0, -0.1, 0], tL: [-30], sL: [40], tR: [-10], sR: [30], aR: [-40], fR: [-20] }],
    [0.45, { sp: [58], mv: [0, -0.36, 0.04], tL: [-78], sL: [100], tR: [-34], sR: [86], aR: [-74], fR: [-8] }],
    [0.6, { sp: [58], mv: [0, -0.36, 0.04], aR: [-74], fR: [-8] }],
    [1, { sp: [0], mv: [0, 0, 0], tL: [0], sL: [0], tR: [0], sR: [0], aR: [0, 0, -8], fR: [-25] }],
  ]),
  cheer: clip([
    [0, { aL: [-150, 0, 30], aR: [-150, 0, -30], fL: [-30], fR: [-30], sp: [-8], hd: [-12] }],
    [0.5, { aL: [-170, 0, 20], aR: [-170, 0, -20], fL: [-10], fR: [-10], sp: [-12], mv: [0, 0.04, 0] }],
    [1, { aL: [0, 0, 8], aR: [0, 0, -8], fL: [-25], fR: [-25], sp: [0], hd: [0], mv: [0, 0, 0] }],
  ]),
  howl: clip([
    [0, { sp: [-10], ch: [-6], hd: [-14], aL: [-20, 0, 36], aR: [-20, 0, -36], fL: [-50], fR: [-50] }],
    [0.3, { sp: [-22], ch: [-12], hd: [-28], aL: [-34, 0, 52], aR: [-34, 0, -52], fL: [-40], fR: [-40] }],
    [0.8, { sp: [-20], ch: [-12], hd: [-26], aL: [-30, 0, 50], aR: [-30, 0, -50] }],
    [1, { sp: [0], ch: [0], hd: [0], aL: [0, 0, 8], aR: [0, 0, -8], fL: [-25], fR: [-25] }],
  ]),
  stagger: clip([
    [0, { sp: [-22], ch: [0, 20], hd: [-16], aL: [-10, 0, 34], aR: [10, 0, -38], mv: [0, -0.04, -0.1], tL: [-20], sL: [30] }],
    [0.5, { sp: [-14], ch: [0, 12], hd: [-8], mv: [0, -0.04, -0.08] }],
    [1, { sp: [0], ch: [0], hd: [0], aL: [0, 0, 8], aR: [0, 0, -8], mv: [0, 0, 0], tL: [0], sL: [0] }],
  ]),
  rise: clip([
    [0, { mv: [0, -1.5, 0], aL: [-160, 0, 20], aR: [-160, 0, -20], fL: [-30], fR: [-30], sp: [-10], hd: [-20] }],
    [0.55, { mv: [0, -0.5, 0], aL: [-100, 0, 30], aR: [-100, 0, -30], fL: [-70], fR: [-70], sp: [20] }],
    [1, { mv: [0, 0, 0], aL: [0, 0, 8], aR: [0, 0, -8], fL: [-25], fR: [-25], sp: [0], hd: [0] }],
  ]),
  wake: clip([
    [0, { hd: [14], sp: [6], aL: [0, 0, 4], aR: [0, 0, -4], fL: [0], fR: [0] }],
    [0.4, { hd: [-10, 30], sp: [-6], aL: [-10, 0, 20], aR: [-10, 0, -20], fL: [-30], fR: [-30] }],
    [0.7, { hd: [-14, -30], sp: [-12], aL: [-30, 0, 44], aR: [-30, 0, -44], fL: [-60], fR: [-60], mv: [0, 0.03, 0] }],
    [1, { hd: [0], sp: [0], aL: [0, 0, 8], aR: [0, 0, -8], fL: [-25], fR: [-25], mv: [0, 0, 0] }],
  ]),
  // the roll out of a fall (V2-BUILD 7.17): tucked tight while the body goes over (player.ts turns it), then up
  roll: clip([
    [0, { sp: [40], hd: [30], mv: [0, -0.2, 0], tL: [-80], sL: [100], tR: [-80], sR: [100], aL: [-40, 0, 30], aR: [-40, 0, -30], fL: [-100], fR: [-100] }],
    [0.25, { sp: [62], hd: [40], mv: [0, -0.42, 0], tL: [-120], sL: [140], tR: [-120], sR: [140], aL: [-30, 0, 20], aR: [-30, 0, -20], fL: [-120], fR: [-120] }],
    [0.65, { sp: [55], hd: [30], mv: [0, -0.4, 0], tL: [-110], sL: [135], tR: [-110], sR: [135] }],
    [1, { sp: [0], hd: [0], mv: [0, 0, 0], tL: [0], sL: [0], tR: [0], sR: [0], aL: [0, 0, 8], aR: [0, 0, -8], fL: [-25], fR: [-25] }],
  ]),
  mount: clip([
    [0, { tR: [-30, 0, -20], sR: [50], aL: [-110, 0, 10], aR: [-110, 0, -10], fL: [-30], fR: [-30], mv: [0, 0.1, 0] }],
    [0.5, { tR: [-60, 0, -80], sR: [40], mv: [0, 0.18, 0], sp: [20] }],
    [1, { tR: [0], sR: [0], aL: [0, 0, 8], aR: [0, 0, -8], fL: [-25], fR: [-25], mv: [0, 0, 0], sp: [0] }],
  ]),
};

/** Names used by enemy brains and skills, mapped to the clips above. */
const ALIAS: Record<string, string> = {
  slash: 'slash1', combo: 'slash1', side_slash: 'slash2', cleave: 'sweep', whirl: 'sweep', whirlwind: 'sweep', riposte: 'slash2',
  slam: 'slash3', heavy: 'slash3', chop: 'slash3', leap_slam: 'slash3', pillar: 'slash3', gold_wave: 'slash3', lightning: 'slash3',
  impale: 'thrust', lance: 'thrust', shield_bash: 'bash', kick: 'stomp', boulder: 'throw', javelin: 'throw', thunderspear: 'throw', barrage: 'throw',
  warcry: 'howl', roar: 'howl', awaken: 'wake', burst: 'howl', gale: 'howl', summon: 'howl',
};
export function hasClip(name: string): boolean {
  return !!(CLIPS[name] ?? CLIPS[ALIAS[name]]);
}

export type Stance = 'none' | 'sabre' | 'spear' | 'axe' | 'bow' | 'javelin';
export type LoopPose = 'idle' | 'sit' | 'hammer' | 'talk' | 'stir' | 'guard' | 'statue';

export interface HumanState {
  /** Ground speed in m/s (already divided by the figure's scale). */
  speed: number;
  /** Direction of travel relative to facing, radians (+ = to the character's left). */
  moveYaw: number;
  grounded: boolean;
  /** Vertical speed while airborne. */
  vy: number;
  crouch: number;
  /** 0..1 seated on a horse. */
  ride: number;
  rideGait: number;
  ridePhase: number;
  /** Look / aim pitch, radians, + up. */
  aimPitch: number;
  /** Head turn, radians. */
  lookYaw: number;
  stance: Stance;
  /** Current one-shot clip ('' for none) and its progress 0..1. */
  act: string;
  actT: number;
  /** Bow drawn 0..1 (third person). */
  draw: number;
  block: number;
  /** Flinch 0..1. */
  hit: number;
  dead: number;
  loop: LoopPose;
  /** How he sits in the 'sit' loop: 0 hands on his knees, 1 leaning back on his left hand, 2 a cup raised in his
   *  right, 3 both hands forward in his lap. */
  sitWay: number;
  /** Lean into turns while riding, -1..1. */
  lean: number;
  /** 0..1 swimming (V2-BUILD 7.17): the water over the chest, the body afloat. */
  swim: number;
}

export const newHumanState = (): HumanState => ({
  speed: 0, moveYaw: 0, grounded: true, vy: 0, crouch: 0, ride: 0, rideGait: 0, ridePhase: 0, aimPitch: 0, lookYaw: 0,
  stance: 'none', act: '', actT: 0, draw: 0, block: 0, hit: 0, dead: 0, loop: 'idle', sitWay: 0, lean: 0, swim: 0,
});

const sstep = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

export class HumanAnimator {
  readonly h: Human;
  readonly s: HumanState = newHumanState();
  /** Stride phase in cycles. */
  phase = 0;
  /** 1 or 2 on the frame the left / right foot lands, else 0. */
  step = 0;
  private time: number;
  private cur = new Float32Array(NV);
  private tgt = new Float32Array(NV);
  private tmp = new Float32Array(NV);
  private first = true;
  private lastSin = 0;
  private blinkT = 1;
  private clothP = new THREE.Vector3();
  private clothV = new THREE.Vector3();
  private clothO = new THREE.Vector3();
  private clothNew = true;
  private blinkN = 0;
  /** in the saddle: the gait he rode at a moment ago, and how hard he is being pulled up (0..1): he sits back against it */
  private rodeAt = 0;
  private brace = 0;

  constructor(h: Human, seed = Math.random()) {
    this.h = h;
    this.time = seed * 50;
    this.blinkT = 0.4 + (seed % 1) * 3;
    this.blinkN = Math.floor((seed % 1) * 11);
  }

  private set(j: number, x: number, y = 0, z = 0, w = 1): void {
    const t = this.tgt;
    const o = j * 3;
    t[o] += (x - t[o]) * w;
    t[o + 1] += (y - t[o + 1]) * w;
    t[o + 2] += (z - t[o + 2]) * w;
  }
  private add(j: number, x: number, y = 0, z = 0): void {
    const t = this.tgt;
    const o = j * 3;
    t[o] += x;
    t[o + 1] += y;
    t[o + 2] += z;
  }

  update(dt: number): void {
    const s = this.s;
    const t = this.tgt;
    t.fill(0);
    this.time += dt;
    const time = this.time;
    const riding = s.ride;
    // in the saddle what hangs at his hip lies out along the horse's side (a body that only borrows this animator has none)
    (this.h as Partial<Human>).rideGear?.(riding);

    // ---------------- locomotion
    const sp = s.speed * (1 - riding);
    const mv = sstep(0.1, 1.0, sp);
    const run = sstep(2.4, 5.6, sp);
    const stride = mix(1.45, 3.4, run);
    this.phase += (dt * sp) / stride;
    const p = this.phase * Math.PI * 2;
    const sn = Math.sin(p);
    const cs = Math.cos(p - 0.5);
    this.step = 0;
    if (mv > 0.3 && s.grounded) {
      if (this.lastSin <= 0.92 && sn > 0.92) this.step = 1;
      else if (this.lastSin >= -0.92 && sn < -0.92) this.step = 2;
    }
    this.lastSin = sn;
    const fw = Math.cos(s.moveYaw);
    const sd = Math.sin(s.moveYaw);
    const back = fw < -0.3 ? 0.6 : 1;
    const A = mv * mix(26, 46, run) * back;
    const thL = -sn * A;
    const thR = sn * A;
    const kL = mv * (mix(8, 18, run) + mix(38, 86, run) * Math.max(0, cs));
    const kR = mv * (mix(8, 18, run) + mix(38, 86, run) * Math.max(0, -cs));
    const lean = mv * mix(3, 15, run) * fw;
    this.set(J.tL, thL * fw - run * 8, 0, -thL * sd * 0.7 + 1.5);
    this.set(J.tR, thR * fw - run * 8, 0, -thR * sd * 0.7 - 1.5);
    this.set(J.sL, kL);
    this.set(J.sR, kR);
    this.set(J.ftL, Math.max(0, cs) * run * 22 - Math.max(0, sn) * mv * 10);
    this.set(J.ftR, Math.max(0, -cs) * run * 22 - Math.max(0, -sn) * mv * 10);
    t[MV + 1] = -mv * mix(0.02, 0.05, run) * sn * sn;
    this.set(J.hip, 0, -sn * 5 * mv, Math.cos(p) * 2.5 * mv * (1 - run));
    this.set(J.sp, lean + Math.sin(time * 1.4) * 0.8, sn * 5 * mv, -sd * mv * 6);
    this.set(J.ch, Math.sin(time * 1.4 + 0.6) * 1.0, sn * 5 * mv, 0);
    this.set(J.hd, -lean * 0.6, Math.sin(time * 0.31) * 7 * (1 - mv) + s.lookYaw / D, 0);
    const swing = mv * mix(18, 40, run);
    const fore = mv * mix(10, 68, run) + 14;
    this.set(J.aL, sn * swing, 0, 5 + run * 4 + Math.sin(time * 1.4) * 0.8);
    this.set(J.aR, -sn * swing, 0, -5 - run * 4 - Math.sin(time * 1.4) * 0.8);
    this.set(J.fL, -fore - Math.max(0, -sn) * run * 18);
    this.set(J.fR, -fore - Math.max(0, sn) * run * 18);
    // standing still, no one stands to attention: the weight settles on the left leg and the right knee eases,
    // the arms hang in close with the elbows soft, the chest turns a little off square
    const still = (1 - mv) * (1 - riding);
    if (still > 0.01) {
      const sway = Math.sin(time * 0.5) * 0.6;
      this.add(J.tR, -7 * still, 0, 0);
      this.add(J.sR, 13 * still);
      this.add(J.ftR, -6 * still);
      this.add(J.ch, 0, (5 + sway) * still, 0);
      this.add(J.aL, 4 * still, 0, -3.2 * still);
      this.add(J.aR, -3 * still, 0, 3.2 * still);
      this.add(J.fL, -12 * still);
      this.add(J.fR, -7 * still);
    }

    // ---------------- NPC loops
    if (s.loop !== 'idle' && riding < 0.5) {
      const w = 1 - mv;
      if (s.loop === 'sit') {
        // cross-legged on the ground: the seat 0.18 m up, each thigh laid out flat 45 degrees off his front and turned
        // so the knee bends level, the shins folded in under, the right over the left's foot. (The old loop folded the
        // shins upright over thighs half raised: a frog's squat with the hands held out.)
        const way = s.sitWay, breath = Math.sin(time * 1.2) * 1.5;
        t[MV + 1] = mix(t[MV + 1], -0.8, w);
        this.set(J.tL, -8, 136, -86, w);
        this.set(J.tR, -4, -137, 89, w);
        this.set(J.sL, 122, 0, 0, w);
        this.set(J.sR, 136, 0, 0, w);
        this.set(J.ftL, 10, 0, 0, w);
        this.set(J.ftR, 10, 0, 0, w);
        if (way === 1) {
          // leaning back on his left hand flat on the ground behind his hip, the right on its knee, the body rolled to the left
          this.set(J.sp, 4 + breath, 0, -12, w);
          this.set(J.ch, 0, 8, 0, w);
          this.set(J.aL, 9, 0, 22, w);
          this.set(J.fL, -4, 0, 0, w);
          this.set(J.hL, -60, 0, 10, w);
          this.set(J.aR, -24, 2, -8, w);
          this.set(J.fR, -30, 0, 0, w);
        } else if (way === 2) {
          // a cup raised in the right hand, the left on its knee
          this.set(J.sp, 8 + breath, 0, 0, w);
          this.set(J.aL, -21, -2, 9, w);
          this.set(J.fL, -36, 0, 0, w);
          this.set(J.aR, -55, 10, -14, w);
          this.set(J.fR, -95, 0, 0, w);
          this.set(J.hR, 20, 0, 0, w);
        } else if (way === 3) {
          // bent forward, both hands out before him in the lap
          this.set(J.sp, 24 + breath, 0, 0, w);
          this.set(J.aL, -62, -6, 4, w);
          this.set(J.fL, -40, 0, 0, w);
          this.set(J.aR, -60, 6, -4, w);
          this.set(J.fR, -44, 0, 0, w);
        } else {
          // a hand on each knee, the elbows soft and out
          this.set(J.sp, 12 + breath, 0, 0, w);
          this.set(J.aL, -21, -2, 9, w);
          this.set(J.fL, -36, 0, 0, w);
          this.set(J.hL, 10, 0, 0, w);
          this.set(J.aR, -19, 2, -10, w);
          this.set(J.fR, -42, 0, 0, w);
          this.set(J.hR, 10, 0, 0, w);
        }
      } else if (s.loop === 'hammer') {
        const k = Math.max(0, Math.sin(time * 5.2));
        this.set(J.aR, -40 - k * 80, 0, -12, w);
        this.set(J.fR, -80 + k * 20, 0, 0, w);
        this.set(J.sp, 16 - k * 10, 0, 0, w);
        this.set(J.aL, -40, -10, 10, w);
        this.set(J.fL, -50, 0, 0, w);
      } else if (s.loop === 'talk') {
        const k = Math.sin(time * 2.3);
        const k2 = Math.sin(time * 1.7 + 1);
        this.set(J.aR, -30 - k * 14, 14, -10, w);
        this.set(J.fR, -84 - k2 * 22, 0, 0, w);
        this.set(J.aL, -8, 0, 10, w);
        this.set(J.fL, -30 - k2 * 8, 0, 0, w);
        this.add(J.hd, k2 * 3 * w, k * 4 * w, 0);
      } else if (s.loop === 'stir') {
        this.set(J.sp, 22, 0, 0, w);
        this.set(J.aR, -50 + Math.sin(time * 2.6) * 10, Math.cos(time * 2.6) * 14, -6, w);
        this.set(J.fR, -50, 0, 0, w);
      } else if (s.loop === 'guard') {
        this.set(J.aL, -28, -40, 0, w);
        this.set(J.fL, -96, 0, 0, w);
        this.set(J.aR, -28, 40, 0, w);
        this.set(J.fR, -96, 0, 0, w);
      } else if (s.loop === 'statue') {
        t.fill(0);
        this.set(J.aL, -24, -34, 0);
        this.set(J.fL, -70);
        this.set(J.aR, -24, 34, 0);
        this.set(J.fR, -70);
      }
    }

    // ---------------- crouch (sneaking through tall grass)
    if (s.crouch > 0.001 && riding < 0.5) {
      const c = s.crouch;
      t[MV + 1] -= 0.27 * c;
      this.add(J.tL, -52 * c);
      this.add(J.tR, -52 * c);
      this.add(J.sL, 95 * c);
      this.add(J.sR, 95 * c);
      this.add(J.ftL, -40 * c);
      this.add(J.ftR, -40 * c);
      this.add(J.sp, 30 * c);
      this.add(J.hd, -22 * c);
    }

    // ---------------- air
    if (!s.grounded && riding < 0.5) {
      const up = sstep(-2, 3, s.vy);
      this.set(J.tL, mix(-20, -52, up), 0, 4);
      this.set(J.sL, mix(30, 74, up));
      this.set(J.tR, mix(-4, 10, up), 0, -4);
      this.set(J.sR, mix(20, 40, up));
      this.set(J.aL, mix(-60, -20, up), 0, mix(70, 40, up), 0.85);
      this.set(J.aR, mix(-60, -20, up), 0, mix(-70, -40, up), 0.85);
      this.set(J.fL, -35, 0, 0, 0.85);
      this.set(J.fR, -35, 0, 0, 0.85);
      this.set(J.sp, mix(6, -6, up));
      t[MV + 1] = 0;
    }

    // ---------------- swimming (V2-BUILD 7.17): a breaststroke on the walk's own phase, and treading water when still.
    // Laid forward from the hips, the head held up out of the water, the arms reach and sweep, the legs draw and kick.
    if (s.swim > 0.001 && riding < 0.5) {
      const w = s.swim;
      const go = sstep(0.15, 0.9, s.speed);
      const lean = mix(12, 48, go);
      // the stroke on the walk's phase while he goes; a slow scull of his own while he treads water
      const reach = Math.sin(p), sweep = Math.cos(p);
      const sc = time * 0.9 * Math.PI * 2, scull = Math.sin(sc), kick = Math.sin(sc + 1);
      const tread = 1 - go;
      this.set(J.hip, lean, 0, 0, w);
      this.set(J.sp, 4, 0, 0, w);
      this.set(J.ch, 2, 0, 0, w);
      this.set(J.hd, -lean * 0.85, 0, 0, w);
      // arms: reach forward together, part and sweep out and back, draw in under the chest (treading: a scull at the sides)
      const ax = mix(-95 - 55 * reach, -35 + 10 * scull, tread);
      const az = mix(30 + 32 * sweep, 48 + 12 * Math.cos(sc), tread);
      const fa = mix(-30 - 70 * Math.max(0, -reach), -60 - 20 * Math.cos(sc), tread);
      this.set(J.aL, ax, 0, az, w);
      this.set(J.aR, ax, 0, -az, w);
      this.set(J.fL, fa, 0, 0, w);
      this.set(J.fR, fa, 0, 0, w);
      this.set(J.hL, 0, 0, 0, w);
      this.set(J.hR, 0, 0, 0, w);
      // legs: drawn up as the arms sweep, kicked out straight as they reach
      const draw = Math.max(0, -reach);
      this.set(J.tL, mix(-8 - 55 * draw, -30 + 18 * kick, tread), 0, mix(10 + 18 * draw, 8, tread), w);
      this.set(J.tR, mix(-8 - 55 * draw, -30 - 18 * kick, tread), 0, -mix(10 + 18 * draw, 8, tread), w);
      this.set(J.sL, mix(15 + 95 * draw, 55 + 25 * kick, tread), 0, 0, w);
      this.set(J.sR, mix(15 + 95 * draw, 55 - 25 * kick, tread), 0, 0, w);
      this.set(J.ftL, 35, 0, 0, w);
      this.set(J.ftR, 35, 0, 0, w);
      t[MV + 1] = mix(t[MV + 1], 0.06, w);
    }

    // ---------------- stance: what the hands are doing at rest
    const moving = Math.max(mv, 0);
    switch (s.stance) {
      case 'sabre':
        this.set(J.aR, mix(-15, 8, run) - sn * swing * 0.3, -10, mix(-8, -14, run));
        this.set(J.fR, mix(-75, -48, run));
        this.set(J.hR, mix(0, 20, run));
        break;
      case 'axe':
        this.set(J.aR, mix(-22, 4, run) - sn * swing * 0.3, -6, -10);
        this.set(J.fR, mix(-118, -60, run));
        this.set(J.hR, mix(-24, 10, run));
        break;
      case 'spear':
        this.set(J.aR, 20 - sn * swing * 0.2, 0, -10);
        this.set(J.fR, -100);
        if (riding < 0.5) {
          // on foot it is held as a spear (clip QA D1): the wrist cocked back, so from the grip a third of the way
          // up the point stands forward and up and the butt trails behind, not the point in the grass
          this.set(J.hR, -38);
          this.set(J.aL, -45 + sn * swing * 0.2, -25, 0, 1 - run * 0.7);
          this.set(J.fL, -45, 0, 0, 1 - run * 0.7);
        }
        break;
      case 'javelin':
        this.set(J.aR, 0, 0, -80);
        this.set(J.fR, -95);
        break;
      case 'bow':
        this.set(J.aL, -35 + sn * swing * 0.2, -10, 5);
        this.set(J.fL, -42);
        this.set(J.aR, -20 - sn * swing * 0.3, 15, -5);
        this.set(J.fR, -70);
        break;
      default:
    }
    void moving;

    // ---------------- riding
    if (riding > 0.001) {
      const g = s.rideGait;
      const gal = sstep(2.4, 3.6, g);
      const p2 = s.ridePhase * Math.PI * 2;
      const post = sstep(1.3, 2, g) * (1 - gal) * (0.5 + 0.5 * Math.sin(p2 * 2 + 0.6));
      const roll = Math.cos(p2 - 0.63) * gal;
      const w = riding;
      t[MV + 1] = mix(t[MV + 1], -0.9 + gal * 0.07 + post * 0.05, w);
      t[MV + 2] = mix(t[MV + 2], -gal * 0.05, w);
      // pulled up, he sits back against the reins: a gait lost in under a second braces him full (V2-FINISH 8)
      const lost = dt > 0 ? (this.rodeAt - g) / dt : 0;
      this.rodeAt = g;
      this.brace += (Math.min(1, Math.max(0, lost * 0.9)) - this.brace) * Math.min(1, dt * (lost > 0.2 ? 7 : 2.5));
      const br = this.brace;
      // (low over the neck at a gallop: the back at 45 degrees where it was 34, V2-FINISH 8)
      this.set(J.hip, mix(0, -9, gal) - roll * 4 + br * 7, 0, 0, w);
      // the lower leg hangs back under the knee so the boot sits in the stirrup iron (quadruped.ts hangs it there)
      this.set(J.tL, mix(-63, -55, gal) - post * 8, 0, 30, w);
      this.set(J.tR, mix(-63, -55, gal) - post * 8, 0, -30, w);
      this.set(J.sL, mix(91, 88, gal) + post * 10, 0, 0, w);
      this.set(J.sR, mix(91, 88, gal) + post * 10, 0, 0, w);
      this.set(J.ftL, -12, 14, 0, w);
      this.set(J.ftR, -12, -14, 0, w);
      // into a turn the horse banks and the rider goes with it a little more: the head stays level over the turn and
      // the hands stay on the withers (rolled far over, the outside arm stuck out at the shoulder and the head lolled)
      this.set(J.sp, mix(6, 33, gal) + roll * 5 + Math.sin(p2 * 2) * 2 * (1 - gal) - br * 15, 0, -s.lean * 6, w);
      this.set(J.ch, mix(2, 12, gal) - br * 4, 0, -s.lean * 3, w);
      this.set(J.hd, mix(-4, -34, gal) + br * 8, s.lookYaw / D, s.lean * 11, w);
      // reins: both hands when unarmed, the left hand otherwise
      // (crouched over the neck at a gallop the arms come back toward the body, or the hands ride up to the shoulders)
      const bob = Math.sin(p2 * 2) * 3 * sstep(0.5, 2, g) + roll * 6;
      const reach = mix(-22, -4, gal) - br * 10;
      const bend = mix(-50, -42, gal);
      if (s.stance !== 'bow') {
        this.set(J.aL, reach + bob, -29, 3 - s.lean * 5, w);
        this.set(J.fL, bend - bob, 0, 0, w);
      }
      if (s.stance === 'none') {
        this.set(J.aR, reach + bob, 29, -3 - s.lean * 5, w);
        this.set(J.fR, bend - bob, 0, 0, w);
      } else if (s.stance === 'spear') {
        // couched under the arm at a gallop
        this.set(J.aR, mix(20, 10, gal), mix(0, 6, gal), -12, w);
        this.set(J.fR, mix(-100, -86, gal), 0, 0, w);
      }
    }

    // ---------------- block
    if (s.block > 0.001) {
      // an open guard: hilt out before the chest, the blade up and outward, the off hand tucked in behind it
      const w = s.block;
      this.set(J.aR, -64, 36, 0, w);
      this.set(J.fR, -78, 0, 0, w);
      this.set(J.hR, -20, 0, -40, w);
      this.set(J.aL, -34, -22, 0, w);
      this.set(J.fL, -96, 0, 0, w);
      this.add(J.sp, 8 * w);
    }

    // ---------------- drawn bow (third person)
    if (s.draw > 0.001) {
      const w = sstep(0, 0.35, s.draw);
      const d = s.draw;
      this.set(J.ch, 0, -78, 0, w);
      this.set(J.sp, 0, 0, 0, w);
      this.set(J.hd, 0, 70, 0, w);
      this.set(J.aL, -90, 78, 0, w);
      this.set(J.fL, -4, 0, 0, w);
      this.set(J.hL, 0, 0, 0, w);
      this.set(J.aR, 0, mix(40, -8, d), -100, w);
      this.set(J.fR, mix(118, 160, d), 0, 0, w);
    }

    // ---------------- one-shot action
    const c = s.act ? (CLIPS[s.act] ?? CLIPS[ALIAS[s.act]] ?? CLIPS.slash1) : null;
    if (c) {
      const u = Math.min(1, Math.max(0, s.actT));
      const n = c.t.length;
      let i = 0;
      while (i < n - 2 && u > c.t[i + 1]) i++;
      const f = sstep(0, 1, (u - c.t[i]) / (c.t[i + 1] - c.t[i]));
      const a = c.v[i];
      const b = c.v[i + 1];
      const w = sstep(0, 0.07, u) * (1 - sstep(0.86, 1, u));
      for (let j = 1; j <= 18; j++) {
        if (!c.mask[j]) continue;
        // in the saddle the legs and seat stay with the horse
        if (riding > 0.5 && (j >= J.tL || j === 18 || j === J.hip)) continue;
        const o = j * 3;
        const ww = j === 18 ? w : w;
        t[o] += (a[o] + (b[o] - a[o]) * f - t[o]) * ww;
        t[o + 1] += (a[o + 1] + (b[o + 1] - a[o + 1]) * f - t[o + 1]) * ww;
        t[o + 2] += (a[o + 2] + (b[o + 2] - a[o + 2]) * f - t[o + 2]) * ww;
      }
    }

    // ---------------- aim pitch through the spine
    if (s.aimPitch !== 0) {
      const a = (-s.aimPitch / D) * 0.5;
      this.add(J.sp, a);
      this.add(J.nk, a * 0.6);
    }

    // ---------------- flinch and death
    if (s.hit > 0.001) {
      const w = s.hit;
      this.add(J.sp, -16 * w, 10 * w, 0);
      this.add(J.hd, -12 * w);
      t[MV + 2] -= 0.06 * w;
    }
    if (s.dead > 0.001) {
      const w = sstep(0, 1, s.dead);
      const drop = riding > 0.5 ? 0 : 1;
      this.set(J.hip, -84 * drop - 20 * (1 - drop), 0, 0, w);
      t[MV + 1] = mix(t[MV + 1], t[MV + 1] * (1 - drop) - 0.84 * drop, w);
      t[MV + 2] = mix(t[MV + 2], -0.3 * drop, w);
      this.set(J.sp, -6 + 40 * (1 - drop), 0, 8, w);
      this.set(J.ch, 0, 0, 0, w);
      this.set(J.hd, 14, 28, 0, w);
      this.set(J.aL, -24, 0, 68, w);
      this.set(J.aR, -34, 0, -58, w);
      this.set(J.fL, -20, 0, 0, w);
      this.set(J.fR, -40, 0, 0, w);
      if (drop) {
        this.set(J.tL, -10, 0, 12, w);
        this.set(J.tR, -32, 0, -14, w);
        this.set(J.sL, 18, 0, 0, w);
        this.set(J.sR, 52, 0, 0, w);
      }
    }

    // ---------------- smooth and apply
    const cur = this.cur;
    if (this.first) {
      cur.set(t);
      this.first = false;
    } else {
      const k = 1 - Math.exp(-dt * (c ? 34 : 18));
      for (let i = 3; i < NV; i++) cur[i] += (t[i] - cur[i]) * k;
    }
    const bones = this.h.bones;
    for (let j = 1; j < BONE_COUNT; j++) {
      const o = j * 3;
      bones[j].rotation.set(cur[o] * D, cur[o + 1] * D, cur[o + 2] * D);
    }
    const hips = bones[BONE.hips];
    const r = REST[BONE.hips];
    hips.position.set(r[0] + cur[MV], r[1] + cur[MV + 1], r[2] + cur[MV + 2]);
    // cloth: skirt, sash ends and braid are dragged behind what the body does and swing back past rest when it stops
    if (dt > 1e-4) {
      const e = this.h.root.matrixWorld.elements;
      const cp = this.clothP;
      const cv = this.clothV;
      const co = this.clothO;
      if (this.clothNew) {
        cp.set(e[12], e[13], e[14]);
        this.clothNew = false;
      }
      let vx = (e[12] - cp.x) / dt;
      let vy = (e[13] - cp.y) / dt;
      let vz = (e[14] - cp.z) / dt;
      cp.set(e[12], e[13], e[14]);
      const sp = Math.hypot(vx, vy, vz);
      if (sp > 16) {
        // a teleport, not a stride
        vx = vy = vz = 0;
      }
      const lim = 0.19 / Math.max(0.19, Math.hypot(vx, vz) * 0.024);
      const tx = -vx * 0.024 * lim;
      const tz = -vz * 0.024 * lim;
      const ty = Math.max(-0.04, Math.min(0.15, -vy * 0.028));
      const h = Math.min(dt, 0.033);
      cv.x += ((tx - co.x) * 64 - cv.x * 6.5) * h;
      cv.y += ((ty - co.y) * 64 - cv.y * 6.5) * h;
      cv.z += ((tz - co.z) * 64 - cv.z * 6.5) * h;
      co.addScaledVector(cv, h);
      (this.h.material.uniforms.uCloth.value as THREE.Vector3).copy(co);
    }
    // eyes: a blink every few seconds (now and then two together), shut for good in death
    this.blinkT -= dt;
    if (this.blinkT < -0.14) {
      this.blinkN = (this.blinkN * 7 + 3) % 11;
      this.blinkT = this.blinkN === 4 ? 0.16 : 2.2 + this.blinkN * 0.37;
    }
    const shut = s.dead > 0 ? 1 : this.blinkT < 0 ? Math.sin((-this.blinkT / 0.14) * Math.PI) : 0;
    this.h.lid.scale.y = LID_OPEN + (1 - LID_OPEN) * Math.min(1, shut * 1.5);
    void this.tmp;
  }
}
