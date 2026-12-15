// The horse's body (docs/V2-BUILD.md 7.2, order 2.7): a skinned body on a
// skeleton of 45 bones and the joints' helpers, read from GLBs (horse-glb.ts;
// the files are built in Blender by the scripts in tools/horse/room/, with
// two textures of his skin): the same body three times, for near, middle
// and far, on the one skeleton. It keeps no stride. It takes the gait model's
// pose (gait.ts) as the model's footfalls: where each sole is, whether it is
// down, how the hoof is turned, and the trunk's bounce, pitch, flex and nod.
//
// V1's leg could not span the gait table's stance, so the model let its top
// slide along the trunk, splay at the hip and lengthen. This body's legs
// reach by their own joints first, and lengthen only when those are spent
// (7.1's stance covers more ground than a horse of his height has leg for):
//   - the shoulder blade turns with the leg and glides on the ribs, and the
//     hip bone turns on the croup;
//   - the upper arm and the forearm open and close at the elbow; the thigh,
//     gaskin and hind cannon fold together as a horse's do (stifle and hock
//     open and close as one);
//   - the knee folds in the swing by how far the hoof is turned back;
//   - the pastern takes whatever angle is left between the cannon and a hoof
//     flat on the ground, and late in the stance the heel leaves the ground
//     and he rolls over the toe;
//   - last, the leg's long bones lengthen, by a few parts in a hundred at a
//     canter or a gallop (REACH.stretch is the most).
//
// The small bones are alive: the ears turn and flick, and go to what he
// heeds with his head after them (`attend`), the jaw works when he
// grazes, the ribs breathe (with the stride at a canter and a gallop), and
// the long hair of the mane and tail streams in the vertex shader. His tack
// follows the body in each file, so a bare horse leaves it undrawn. The
// reins run from the bit to the hands that hold them, or to the pommel.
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
import { pickQuality, type Engine } from '../core/engine.ts';
import { GLSL_COMMON, GLSL_LIGHT, GLSL_SHADOW, globalUniforms } from '../gfx/globals.ts';
import { makeRig, setGaitSource, type Gait, type GaitRig, type GaitSource } from './gait.ts';
import { parseHorseGlb, type HorseGlb, type HorseMarks } from './horse-glb.ts';
import type { HumanAnimator } from './animator.ts';
import type { Human, HumanLook } from './humanoid.ts';
import { unpacked } from '../core/packed.ts';
import { windSpeedAt } from '../core/wind.ts';
import { fetchMap, letGoOnceUploaded } from '../gfx/held-maps.ts';
import { BODY_STENCIL } from '../gfx/body-stencil.ts';
import type { TackLook } from './tack-looks.ts';

export interface HorseCoat {
  coat: THREE.ColorRepresentation;
  points: THREE.ColorRepresentation;
  /** how much white he carries, 0..1: none, a star, a blaze, socks (V1's CoatLook.white) */
  white?: number;
}

/**
 * The share of the white mask a horse shows: a marking is drawn where the mask is over this. `seed` (0..1) makes
 * two horses of one coat differ.
 */
export function whiteMark(white: number, seed = 0.5): number {
  return white <= 0 ? 2 : 1 - Math.min(0.98, white * (0.65 + 0.7 * ((seed * 7.31) % 1)));
}

/** What the legs may do, and by how much. Starting values (docs/FEEL.md takes the tuned ones). */
export const REACH = {
  /** the shoulder blade turns by this share of the leg's swing, to at most bladeMax rad, and glides to at most glide m */
  blade: 0.55,
  bladeMax: 0.5,
  glide: 0.12,
  glideShare: 0.25,
  /** the hip bone turns by this share of the hind leg's swing, to at most hipMax rad */
  hip: 0.3,
  hipMax: 0.3,
  /** a planted leg is let no straighter than this share of its full length before the heel begins to leave the ground */
  straight: 0.985,
  /**
   * when turn, glide and roll are spent, the leg's long bones lengthen to at most this (the stretch of a drawn
   * gallop: 7.1's stance covers more ground than a horse of his height has leg for)
   */
  stretch: 1.17,
  /** the most the heel lifts (rolling over the toe) and the toe lifts (landing on the heel), rad */
  heelMax: 1.0,
  toeMax: 0.3,
  /** the same for a hoof in the air: its toe trails further as it leaves, and leads further as it reaches to land */
  heelAir: 1.5,
  toeAir: 0.6,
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
/** How many numbers a leg's solve comes to (its joints' turns, the glide, the lengthening, the splay). */
const NA = 8;
/** How much of the swing (its share of the way through) lift-off's carried turn and place take to let go. */
const LIFT_LET_GO = 0.3;
/** How long (s) a joint's change of pace as the hoof leaves is kept up, at a trot and quicker (none at the walk). */
const LIFT_PACE = 0.008;
/** And over how much of it the hoof's place goes from where it stood to the swing's own. */
const LIFT_PLACE = 0.04;
/** How far short of its reach (a share of it) a leg starts to give its length to the hoof's roll. */
const REACH_EASE = 0.08;
/** How much of the swing's end the leg takes to come back to the reach it stands with. */
const LAND_HOLD = 0.25;
/** How far past its limit (a share of it) a hoof's roll is sought, before it is held softly within the limit. */
const ROLL_SEEK = 1.6;
/** What a millimetre of the leg's lack weighs against the hoof's whole roll, as the roll is found. */
const ROLL_MM = 0.002;
/** How far behind (seconds) a hoof's roll in the air follows the roll its leg asks for. */
const ROLL_LAG = 0.015;
/** How far short of straight (radians) a fore knee in the air stays, as it gives up its fold to reach. */
const KNEE_SLACK = 0.1;
/** Over how much of its reach (m, either side) a fore knee in the air comes to unfold for it. */
const KNEE_EASE = 0.05;
/** The more of a and b, joined over w either side by a bend that comes and goes gradually (2v³ - v⁴ across it). */
function softMore(a: number, b: number, w: number): number {
  const v = (b - a + w) / (2 * w);
  return v <= 0 ? a : v >= 1 ? b : a + w * (2 * v ** 3 - v ** 4);
}
/** How far short of its reach (share of it) a leg's long bones start to lengthen, softly, and are lengthened past it. */
const STRETCH_EASE = 0.02;
/** Over how much of its length (either side) the lengthening comes to REACH.stretch. */
const STRETCH_TOP = 0.03;
/** How near (m) the hoof may come to folding a leg's two long bones flat, and over how much that is met. */
const FOLD_FLOOR = 0.03, FOLD_FLOOR_SOFT = 0.04;
/** How much wider that soft start is for each gait past the walk (a canter's is 1 + 2 of these times the walk's). */
const STRETCH_WIDEN = 2;
/** How far behind (seconds) a leg's joints in the air follow its solve. */
const AIR_LAG = 0.012;
/** How far through its swing (of 1) a leg's joints start to come back to the solve's own, to be its own by landing. */
const AIR_LET_GO = 0.9;
/** And a fore hoof on the ground, whose roll behind its leg's need would lengthen the leg: less behind. */
const ROLL_LAG_FORE = 0.008;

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

const _identity = new THREE.Matrix4();
const _m = new THREE.Matrix4();
const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _qz = new THREE.Quaternion();
const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
/** A smoother step: its slope and its bend are both nothing at either end (a blend by it starts and ends without a jolt). */
const sstep5 = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * t * (t * (6 * t - 15) + 10);
};
const sstep = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/**
 * x held within -m..m without a corner: itself to 0.6 of m, then bending over smoothly toward m (its slope runs on
 * through the bend, so a blade or a hip that reaches its limit slows into it instead of stopping dead).
 */
const soft = (x: number, m: number): number => {
  const k = 0.6 * m, a = Math.abs(x);
  return a <= k ? x : Math.sign(x) * (k + (m - k) * Math.tanh((a - k) / (m - k)));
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

/**
 * The rig the gait model strides this body by: its kind of leg (hip, knee, fetlock, hoof) laid on the body's joints,
 * so its feet land under these legs. Its hip is the leg's top pivot (the shoulder blade's, the hip bone's): from
 * there its leg is long enough that the model holds every planted foot still at every gait, on the flat and on a slope.
 */
/** Grazing (head -1): what the root of the neck turns down, and the head opens, over the carriage's own turn, rad. */
const GRAZE = { neck: 1.36, head: 1.55 };
/** how far out the gait model's hock is put from the body's, m (see rigOf) */
const RIG_HOCK = 0.07;
export function rigOf(glb: HorseGlb): GaitRig {
  if (!glb.marks) throw new Error('the body has no marks');
  const yz = (name: string): V2 => {
    const b = glb.bones.find((x) => x.name === name);
    if (!b) throw new Error('the body has no bone ' + name);
    return [b.head[1], b.head[2]];
  };
  const x = (name: string): number => glb.bones.find((b) => b.name === name)!.head[0];
  // The model's leg is two bones, hip to hock to fetlock; the body's hind leg has a femur and a tibia between hip and
  // hock, which open as the leg reaches. So the model's hock is given RIG_HOCK further out from the line hip to
  // fetlock: its leg, straight, is then as long as the body's reaches (16 mm more), and at the canter on a slope the
  // model no longer finds a planted hind leg a few millimetres short and lifts it early. Standing is unchanged.
  const hip = yz('hip_L'), fet = yz('pastern_h_L'), hock = yz('cannon_h_L');
  const oy = hock[0] - (hip[0] + fet[0]) / 2, oz = hock[1] - (hip[1] + fet[1]) / 2, ol = Math.hypot(oy, oz) || 1;
  hock[0] += (oy / ol) * RIG_HOCK; hock[1] += (oz / ol) * RIG_HOCK;
  return makeRig({
    front: { x: x('hoof_f_L'), hip: yz('scapula_L'), knee: yz('cannon_f_L'), fet: yz('pastern_f_L'), hoof: [0, glb.marks.soleFore.z - 0.012] },
    hind: { x: x('hoof_h_L'), hip, knee: hock, fet, hoof: [0, glb.marks.soleHind.z - 0.012] },
    spine: [{ z: -0.8 }, { z: 0.8 }],
  });
}

/** What a pose is given besides the gait model: his place, and V1's head, lean, rear and death. */
export interface HorsePose {
  dt: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  head?: number;
  lean?: number;
  rear?: number;
  dead?: number;
  scale?: number;
  time?: number;
  speed?: number;
  /** a clock of the horse's own, s: given, the ears, jaw and breath are that clock's and keep nothing from the last pose */
  clock?: number;
  /** what he does standing, over the stride's pose (order 2.8a; play/horse-mind.ts says it) */
  idle?: HorseIdle;
}

/** Off the gait, as data (order 2.8a): each 0..1 (rest -1..1), each over the stride's pose. */
export interface HorseIdle {
  /** a hind leg rested on its toe, his hip dropped on that side: under 0 the left, over 0 the right */
  rest?: number;
  /** his weight shifting under him as he stands */
  shift?: number;
  /** his tail swished at the flies */
  swish?: number;
  /** drinking (with his head down): his jaw still, his ears turned out, a draw of the water now and then */
  drink?: number;
  /** patted: his ears turned back to the hand, his neck let go */
  pat?: number;
  /** startled: his head up, his weight back onto his hocks, his tail clamped */
  shy?: number;
}

/** The idle's numbers: the hip's drop to a rested leg (rad), the rested hoof's tip (rad) and how far it comes forward (m); the weight's sway (m, rad); the tail's swish (rad); the shy's crouch (m) and tuck (rad). */
const IDLE = { hip: 0.075, tip: 0.55, toeFwd: 0.07, sway: 0.012, roll: 0.012, swish: 0.55, crouch: 0.07, tuck: 0.05 };

/**
 * The tack as tools/horse/room/blender/parts.py hangs it, for a rider's boots and hands. A stirrup's mark is the middle of
 * its iron: the tread is the bar at its foot (a hoop of 62 mm in 8 mm bar). A hand holds its rein off the middle,
 * above and ahead of the pommel's top.
 */
/**
 * Heeding (order 2.9's numbers, tuned on the wolf-and-mare clip so the turn is seen from behind her): the rates
 * his head comes round and goes back, his ears prick and turn, 1/s; how far the neck turns of the bearing, and
 * the most, rad; how it is shared from the root of the neck to the poll, and lifts; the ears' forward tip and
 * most turn, rad.
 */
const HEED = { head: 1.6, away: 2.5, prick: 9, ear: 11, neck: 0.85, neckMax: 1.1, share: [0.2, 0.25, 0.25, 0.3], lift: 0.14, forward: 0.32, earMax: 2.3 };
const IRON_TREAD = 0.062 - 0.008;
const HOLD = { x: 0.08, up: 0.11, ahead: 0.13 };

/** Standing, the small bones' motion comes round every IDLE_SECS (the herd's table of standing poses is one such round). */
export const IDLE_SECS = 6.4;
const IDLE_TURN = (Math.PI * 2) / IDLE_SECS;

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
  /** How each hoof is rolled this pose, rad: under 0 the heel is up and it stands on its toe, over 0 on its heel. */
  readonly roll = new Float32Array(4);
  /** How much each leg's long bones are lengthened this pose (1 is not at all). */
  readonly stretch = new Float32Array(4);
  /** A rider of the body's own (the turntable's), when one is seated. */
  rider: { human: Human; anim: HumanAnimator } | null = null;
  /**
   * The stride he was last posed in, for a rider who is placed on him and not posed (figure.ts `Mount`: this body
   * is one): his gait number, the phase a rider moves by, and his lean into a turn.
   */
  gait = 0;
  phase = 0;
  lean = 0;
  /**
   * What he heeds, a place in the world (order 2.9: the mare and the wolf in the grass): his ears go to it at
   * once and his head after. Null, he heeds nothing and his ears are his own. A herd's horse, posed on a clock
   * of its own, heeds nothing.
   */
  attend: { x: number; y: number; z: number } | null = null;
  /** How far his head has come round to what he heeds, 0..1, and how far his ears are pricked at it, 0..1. */
  heed = 0;
  prick = 0;
  /** Each ear's turn to what he heeds, rad about its own length: left, right. */
  readonly ears: [number, number] = [0, 0];
  private bearing = 0;
  /** The body at each level, nearest first; `mesh` is the nearest. Which is drawn follows the lens (level). */
  readonly meshes: THREE.SkinnedMesh[] = [];
  readonly materials: THREE.ShaderMaterial[] = [];
  /** The level drawn now: 0 near, 1 middle, 2 far. */
  level = 0;
  /** The reins from the bit to the hands (or the pommel): a small mesh of its own, drawn with the near body. */
  readonly reins: THREE.Mesh;
  private levelFrom = -1;
  private levelT = 1;
  private tacked = false;
  private partsOf: { body: number; tack: number; reins: number }[] = [];
  private iJaw: number;
  private iRibs: number;
  private iEars: [number, number];
  private iSpine4: number;
  /** the clean room's helper bones: the helper, the bone whose turn it shares, and the share */
  private helpers: { h: number; of: number; share: number }[] = [];
  private clock = 0;
  private breath = 0;
  private hairWas = new THREE.Vector3();
  /** where his trunk rides at this gait, followed slowly: the hair lags the bounce about it */
  private rideWas = 0;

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

  /** `files`: the body's levels, nearest first (one is enough: then there is no change of level). */
  constructor(files: HorseGlb | HorseGlb[], engine: Engine | null, coat: HorseCoat = { coat: 0x7a4526, points: 0x15100d }) {
    const levels = Array.isArray(files) ? files : [files];
    const glb = levels[0];
    if (!glb.marks) throw new Error('the body has no marks (make it with tools/horse/room/build.sh)');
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
    this.iSpine4 = at('spine4');
    this.iJaw = at('jaw');
    this.iRibs = at('ribs');
    this.iEars = [at('ear_L'), at('ear_R')];
    this.helpers = (glb.marks.helpers ?? []).map((h) => ({ h: at(h.bone), of: at(h.of), share: h.share }));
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
    this.rig = rigOf(glb);

    this.material = horseMaterial(coat);
    // bones are places only, so a bone's inverse at rest is a slide back to the origin
    const skeleton = new THREE.Skeleton(this.bones, this.rest.map((r) => new THREE.Matrix4().makeTranslation(-r.x, -r.y, -r.z)));
    levels.forEach((lv, k) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(lv.position, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(lv.normal, 3));
      geo.setAttribute('aColor', new THREE.BufferAttribute(lv.color, 4));
      geo.setAttribute('uv', new THREE.BufferAttribute(lv.uv ?? new Float32Array((lv.position.length / 3) * 2), 2));
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(lv.joints, 4));
      geo.setAttribute('skinWeight', new THREE.BufferAttribute(lv.weights, 4));
      geo.setIndex(new THREE.BufferAttribute(lv.index, 1));
      // every level is lit by the one coat: the materials share their uniforms, all but the fade between levels
      const mat = k === 0 ? this.material : horseMaterial(coat, this.material);
      const mesh = new THREE.SkinnedMesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.userData.horse = true;
      if (k === 0) mesh.add(this.bones[this.iRoot]);
      mesh.bind(skeleton, _identity);
      mesh.visible = k === 0;
      this.root.add(mesh);
      this.meshes.push(mesh);
      this.materials.push(mat);
      this.partsOf.push(lv.marks?.parts ?? { body: lv.index.length / 3, tack: 0, reins: 0 });
      if (engine) engine.castShadow(mesh, skinnedDepth());
    });
    this.mesh = this.meshes[0];
    this.reins = makeReins(this.material);
    this.reins.visible = false;
    this.root.add(this.reins);
    this.setTack(false);
  }

  /** Tacked (pad, saddle, girth, stirrups, bridle, reins) or bare. */
  setTack(on: boolean): void {
    this.tacked = on;
    this.meshes.forEach((m, k) => {
      const p = this.partsOf[k];
      // the near body's reins are the ones that run to the hands; further off they lie to the pommel
      m.geometry.setDrawRange(0, (p.body + (on ? p.tack + (k > 0 ? p.reins : 0) : 0)) * 3);
    });
  }
  get hasTack(): boolean { return this.tacked; }

  /** The saddle, bridle and blanket he wears (tack-looks.ts); a slot left out is the body's own tack. */
  setTackLook(look: TackLook): void {
    const U = this.material.uniforms;
    const put = (u: string, hex: number | undefined, a: number): void => {
      const v = U[u].value as THREE.Vector4;
      if (hex === undefined) v.set(0, 0, 0, 0);
      else {
        _tackCol.set(hex);
        v.set(_tackCol.r, _tackCol.g, _tackCol.b, a);
      }
    };
    put('uTackS', look.saddle?.leather, 1);
    put('uTackSM', look.saddle?.metal, look.saddle?.bosses ?? 0);
    put('uTackB', look.bridle?.leather, 1);
    put('uTackBM', look.bridle?.metal, look.bridle?.studs ?? 0);
    put('uTackF', look.blanket?.field, 1);
    put('uTackT', look.blanket?.trim, look.blanket?.pattern ?? 0);
  }

  /** Draw the level that suits the lens's distance, m. A change is hidden in a cross-fade of a quarter of a second (7.2). */
  private setLevel(dist: number, dt: number): void {
    const n = this.meshes.length;
    const want = Math.min(n - 1, dist < (this.level === 0 ? 27 : 25) ? 0 : dist < (this.level <= 1 ? 74 : 70) ? 1 : 2);
    if (want !== this.level && this.levelT >= 1) {
      this.levelFrom = this.level;
      this.level = want;
      this.levelT = 0;
    }
    if (this.levelT < 1) this.levelT = Math.min(1, this.levelT + dt / 0.25);
    for (let k = 0; k < n; k++) {
      const fading = k === this.levelFrom && this.levelT < 1;
      this.meshes[k].visible = k === this.level || fading;
      // the one coming in is drawn where the screen's pattern is under its share, the one going where it is over
      (this.materials[k].uniforms.uFade.value as THREE.Vector2).set(k === this.level ? this.levelT : fading ? 1 - this.levelT : 1, fading ? 1 : 0);
    }
  }

  setCoat(coat: HorseCoat, seed = 0.37): void {
    (this.material.uniforms.uCoat.value as THREE.Color).set(coat.coat);
    (this.material.uniforms.uPoints.value as THREE.Color).set(coat.points);
    this.material.uniforms.uMark.value = whiteMark(coat.white ?? 0, seed);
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
   * Take the gait model's pose and draw him in it. Call after the model's step, with his place as the model was
   * given it. `head`: -1 grazing .. 1 alert (V1's); `lean`: into the turn, -1..1; `rear`: V1's rear or buck;
   * `dead`: 0..1 as he falls; `scale`: his size (the model was given the same); `speed`: m/s, for his hair.
   */
  pose(g: Gait, o: HorsePose): void {
    this.poseBones(g, o);
    this.gait = g.number;
    this.phase = g.ridePhase;
    this.lean = o.lean ?? 0;
    // ---- the level, and the long hair: it streams back with his speed, lags his bounce, and stirs in the wind
    const U = this.material.uniforms;
    const cam = U.uCamPos.value as THREE.Vector3;
    this.setLevel(Math.hypot(cam.x - o.x, cam.y - (o.y + 1.2), cam.z - o.z), o.dt);
    const speed = Math.abs(o.speed ?? g.number * 3.5);
    const wind = U.uWind.value as THREE.Vector4;
    const cy = Math.cos(o.yaw), sy = Math.sin(o.yaw);
    // the wind in his own frame (x his left, z his nose), by its speed where he stands (Gate 4, B11: it went by the
    // gust gain, the same calm or gale, so a gust front that laid the grass and the rain over passed his mane by): the
    // shaders' windLevel (speed / 5, at most 1.8) times 1.6, so a calm day's 2.5 m/s stirs it as before
    const lv = Math.min(windSpeedAt(o.x, o.z, U.uWindT.value as number, wind) / 5, 1.8) * 1.6;
    const wx = (wind.x * cy - wind.y * sy) * lv, wz = (wind.x * sy + wind.y * cy) * lv;
    // The lag is of the bounce about where the trunk rides: a canter and a gallop carry it low the whole stride (a
    // quarter of a metre, by their sources), and hair lifted by that stands over his neck as a comb.
    this.rideWas += (g.trunk.bounce - this.rideWas) * Math.min(1, o.dt * 3);
    _hair.set(wx * 0.03 - (o.lean ?? 0) * 0.04, -(g.trunk.bounce - this.rideWas) * 1.2 + Math.min(HAIR_RUN.lift, speed * 0.0036), wz * 0.03 - Math.min(HAIR_RUN.back, speed * 0.0165));
    this.hairWas.lerp(_hair, Math.min(1, o.dt * 5));
    (U.uHair.value as THREE.Vector4).set(this.hairWas.x, this.hairWas.y, this.hairWas.z, 0.012 + 0.012 * lv + Math.min(HAIR_RUN.flutter, speed * 0.0032));

    const r = this.rider;
    if (r) {
      r.anim.s.ride = 1;
      r.anim.s.rideGait = g.number;
      r.anim.s.ridePhase = g.ridePhase;
      r.anim.s.lean = o.lean ?? 0;
      r.anim.s.speed = 0;
      this.seat(r.human.root.position, r.human.root.quaternion);
      r.anim.update(o.dt);
      r.human.root.visible = this.root.visible;
      r.human.root.updateMatrixWorld(true);
      this.holdReins(r.human, true);
    } else this.reinsTo(null, null);
  }

  /**
   * The pose and nothing else: every bone where the gait model's step has it. A herd's horses are posed by this
   * on one skeleton, one after another (horse-herd.ts); `clock` is then each horse's own time, so the small bones
   * do not run on from the horse before.
   */
  poseBones(g: Gait, o: HorsePose): void {
    const R = this.rig, B = this.bones;
    this.root.position.set(o.x, o.y, o.z);
    this.root.rotation.set(-o.pitch, o.yaw, 0, 'YXZ');
    this.root.scale.setScalar(o.scale ?? 1);
    const T = g.trunk;
    const rear = o.rear ?? 0;
    const rearA = rear > 0 ? rear * 0.82 : rear * 0.5;
    // dying, his legs let go first, then he goes over onto his side about the line his feet stood on
    const dead = o.dead ?? 0;
    const fold = sstep(0, 0.3, dead);
    const over = T.roll + 1.5 * sstep(0.1, 1, dead);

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
    root.position.set(-ry * Math.sin(over), ry * Math.cos(over) + dead * 0.24, rz);
    root.quaternion.setFromAxisAngle(Z, over).multiply(_q.setFromAxisAngle(X, -(T.pitch + rearA)));
    // the flex: the loin and croup tuck under, the chest and withers answer by half
    const S = this.spine;
    B[S[1]].rotation.x = -T.flex * 0.5;
    B[S[0]].rotation.x = -T.flex * 0.4;
    B[S[3]].rotation.x = T.flex * 0.2;
    B[S[4]].rotation.x = T.flex * 0.25;
    this.trunkHind = T.pitch + rearA + T.flex * 0.9;
    this.trunkFore = T.pitch + rearA - T.flex * 0.45;
    // off the gait: a rested hind leg drops its hip; a fright sets him back on his hocks
    const I = o.idle;
    const restI = I?.rest ?? 0, shyI = I?.shy ?? 0;
    B[S[0]].rotation.z = -restI * IDLE.hip;
    if (shyI > 0) {
      root.position.y -= IDLE.crouch * shyI;
      root.position.z -= IDLE.crouch * 0.6 * shyI;
      root.quaternion.multiply(_q.setFromAxisAngle(X, -IDLE.tuck * shyI));
    }

    // ---- neck and head: V1's carriage and nod, shared out along the neck; the head keeps its own angle to the ground
    const carry = (o.head ?? 0.35) - 0.35;
    const neckA = (carry < 0 ? carry * 0.9 : carry * 0.28) + g.pose[27] * 1.4 + Math.max(rear, 0) * 0.2 - dead * 0.8;
    const lean = o.lean ?? 0;
    const N = this.neck;
    const share = [0.4, 0.3, 0.2, 0.1];
    // grazing, the neck goes down from its root, nearly straight, and the head opens from it: the muzzle is at the
    // grass a hand ahead of his fore feet (the carriage above alone leaves it 0.87 m up)
    const down = sstep(0.25, 1.35, -carry) * (1 - dead) * (1 - Math.min(1, Math.abs(rear) * 3));
    for (let i = 0; i < 4; i++) B[N[i]].rotation.set(-neckA * share[i] + (i === 0 ? GRAZE.neck * down : 0), lean * 0.55 * share[i], 0, 'YXZ');
    B[this.iHead].rotation.x = neckA * 0.55 - GRAZE.head * down;

    // ---- the tail: carried a little at speed, swinging with the stride
    // (at a full gallop it is carried out behind him: 1.0 rad up from its hang where it was 0.65, the hair streaming off it)
    const lift = sstep(1.3, 2, g.number) * 0.25 + sstep(2.2, 3.2, g.number) * 0.4 + sstep(3.2, 4, g.number) * TAIL_GALLOP + Math.max(rear, 0) * 0.5;
    const own = o.clock !== undefined;
    this.sway += (Math.sin(g.ridePhase * Math.PI * 2) * 0.1 * Math.min(1, g.number) - this.sway) * (own ? 1 : Math.min(1, o.dt * 6));
    const tl = [0.5, 0.3, 0.15, 0.05, 0, 0];
    const swishI = I?.swish ?? 0, tc = o.clock ?? this.clock;
    // at the flies the tail goes to one flank and the other, the tip last; startled it is clamped down
    const fly = swishI * IDLE.swish * Math.sin(tc * 3.1) * Math.max(0, Math.sin(tc * 0.9));
    for (let i = 0; i < 6; i++) B[this.tail[i]].rotation.set(lift * tl[i] + shyI * (i === 0 ? 0.25 : 0), this.sway * (0.4 + i * 0.25) + fly * (0.25 + i * 0.12) * Math.cos(tc * 3.1 - i * 0.5) / (1 + i * 0.1), 0, 'YXZ');

    // ---- the small bones: ears, jaw and ribs
    if (!own) this.clock += o.dt;
    const t = o.clock ?? this.clock;
    const gal = sstep(2.4, 3.6, g.number);
    const graze = sstep(-0.3, -0.8, o.head ?? 0.35);
    for (let e = 0; e < 2; e++) {
      // an ear turns to a sound now and then, lies back at a gallop and when he rears, and droops a little grazing
      const flick = Math.max(0, Math.sin(t * IDLE_TURN * (1 + e) + e * 2.1) - 0.9) * 6;
      const side = e === 0 ? 1 : -1;
      const drinkI = I?.drink ?? 0, patI = I?.pat ?? 0;
      B[this.iEars[e]].rotation.set(
        0.5 * gal + 0.35 * Math.max(rear, 0) - 0.12 * carry + 0.1 * graze + 0.25 * patI + 0.1 * drinkI,
        side * (0.35 * flick - 0.25 * gal + 0.35 * drinkI - 0.6 * patI),
        side * (0.12 * graze + 0.1 * flick + 0.15 * patI), 'YXZ');
    }
    // his weight shifting as he stands: a slow sway across and back, never in step with the breath
    const shiftI = I?.shift ?? 0;
    if (shiftI > 0) {
      root.position.x += shiftI * IDLE.sway * Math.sin(t * 0.37 + 0.6);
      root.position.z += shiftI * IDLE.sway * 0.5 * Math.sin(t * 0.23);
      root.quaternion.premultiply(_q.setFromAxisAngle(Z, shiftI * IDLE.roll * Math.sin(t * 0.37 + 0.6) - restI * 0.01));
    }
    if (!own) this.heedTo(o);
    // the jaw works as he grazes, and hangs a little open in a gallop's breath
    const drinkJ = I?.drink ?? 0;
    B[this.iJaw].rotation.x = graze * (1 - drinkJ) * (0.07 + 0.06 * Math.sin(t * IDLE_TURN * 7)) + drinkJ * 0.025 * Math.max(0, Math.sin(t * 2.4)) + gal * 0.035 * (0.5 + 0.5 * Math.sin(g.ridePhase * Math.PI * 2));
    // the ribs: a slow breath standing, one breath a stride at a canter and a gallop
    const strideBreath = sstep(2.2, 3, g.number);
    if (own) this.breath = t * IDLE_TURN * 2;
    else this.breath += o.dt * lerp(IDLE_TURN * 2, 6.9, sstep(0, 2.2, g.number));
    const air = lerp(Math.sin(this.breath), Math.sin(g.ridePhase * Math.PI * 2 - 1.2), strideBreath);
    const deep = lerp(0.06, 0.1, sstep(0.5, 3.5, g.number)) * (1 - dead);
    B[this.iRibs].scale.set(1 + deep * air, 1 + deep * 0.4 * air, 1);

    this.root.updateMatrixWorld(true);

    // ---- the legs: each sole to where the model has it, by the leg's own joints
    const dt = o.dt > 0 ? o.dt : 1 / 60;
    // (the quicker the gait, the sooner a leg comes to its reach: its soft start is as much wider, the walk's as it is)
    this.stretchEase = STRETCH_EASE * (1 + STRETCH_WIDEN * Math.max(0, g.number - 1));
    this.liftPace = LIFT_PACE * clamp(g.number - 1, 0, 1);
    for (let f = 0; f < 4; f++) {
      const L = this.legs[f], F = g.feet[f];
      // the sole's place in the frame the leg hangs in at rest: back through the trunk bone it hangs from
      const pr = this.rest[L.parent];
      _m.copy(B[L.parent].matrixWorld).multiply(_q0.makeTranslation(-pr.x, -pr.y, -pr.z)).invert();
      // a rested hind leg: its hoof tipped onto the toe, a little ahead of where it stood
      const restW = L.hind && F.down && !F.free && restI !== 0 && restI > 0 === (f === 3) ? Math.abs(restI) : 0;
      const tip = restW * IDLE.tip, fwd = restW * IDLE.toeFwd;
      _v.set(F.ax + Math.sin(o.yaw) * fwd, F.ay + Math.abs(L.toe - L.S) * Math.sin(tip), F.az + Math.cos(o.yaw) * fwd).applyMatrix4(_m);
      const lifted = F.down ? 0 : Math.max(0, F.h);
      // the hoof's turn: flat to the ground it stands on, or the swing's own; a lifted hind hoof hangs toe down
      let th = (F.down ? F.slope - o.pitch : F.th) - (L.hind ? this.trunkHind : this.trunkFore) - tip;
      // (a gait from a source gives the hoof's own turn and the knee's or hock's fold, and the hoof is not hung more)
      const fold0 = F.down ? NaN : F.fold;
      if (L.hind && !F.down && !Number.isFinite(fold0)) th -= Math.min(REACH.droopMax, REACH.droop * lifted);
      if (fold > 0) {
        // let go: the leg draws up half folded, where it will lie
        _v.set(lerp(_v.x, L.sx, fold), lerp(_v.y, L.hind ? 0.42 : 0.4, fold), lerp(_v.z, L.S + (L.hind ? 0.24 : 0.14), fold));
        th = lerp(th, L.hind ? -0.5 : -0.8, fold);
      }
      const planted = F.down && !F.free && fold === 0;
      let want = fold > 0 ? NaN : fold0;
      // (a leg first posed in the air has left no ground: it swings as the gait has it, and its next lift-off is its
      // first. Lifting off from a stance it never stood, it left from the world's origin with the joints at 0, its
      // length among them: the leg drawn at under half its length, or flung across the field)
      if (this.lastDt[f] === 0 && !planted) this.wasDown[f] = false;
      if (!planted && !F.free && fold === 0 && (this.wasDown[f] || this.liftSeen[f])) {
        if (this.wasDown[f]) {
          this.liftSeen[f] = 1;
          // lift-off: the hoof leaves from where it stood, at rest on the ground, its turn going on as the stance
          // left it (and its roll over the toe going on, sprung, from where it was); the swing takes it from
          // there over its first part. Place, pace and turn all run on through the moment it leaves.
          this.thFix[f] = this.lastDt[f] > 0 ? (this.footTh[f] - this.footTh0[f]) / this.lastDt[f] : 0;
          this.wasDown[f] = false;
          // and the joints go on turning as they were as the hoof left (their pace, from the stance's last two
          // poses), let go into the swing's own over its first part: no joint changes its pace in one frame
          // (and its change of pace, at a quick gait, let go within a few thousandths of a second: a joint slowing as
          // the stance ends goes on slowing a moment, not turning on at once at its last pace)
          for (let j = 0; j < NA; j++) {
            const q = f * NA + j, h = this.lastDt[f];
            this.liftV[q] = h > 0 ? (this.lastA[q] - this.prevA[q]) / h : 0;
            this.liftC[q] = h > 0 && this.liftPace > 0 ? (this.liftV[q] - (this.prevA[q] - this.prev2A[q]) / h) / h : 0;
          }
          this.liftA.set(this.lastA.subarray(f * NA, f * NA + NA), f * NA);
          this.liftT[f] = 0;
        }
        this.liftT[f] += dt;
        const a = 1 - sstep5(0, LIFT_LET_GO, F.u);
        // the leg keeps the stance's reach just after lift-off, and takes it up again as the hoof comes to land
        this.liftHold = Math.max(this.liftT[f] > 0 ? a : 0, sstep5(1 - LAND_HOLD, 1, F.u));
        th = lerp(th, this.footTh[f] + this.thFix[f] * this.liftT[f], a);
        // and the knee or hock, straight as the stance left it, takes up the swing's fold over the same part
        want = want * (1 - a);
        // (the place over a shorter part: the body goes on, and a hoof held back long would be out of the leg's reach)
        const aP = 1 - sstep5(0, LIFT_PLACE, F.u);
        if (aP > 0) {
          const w = f * 3;
          _v.set(lerp(F.ax, this.footAt[w], aP), lerp(F.ay, this.footAt[w + 1], aP), lerp(F.az, this.footAt[w + 2], aP)).applyMatrix4(_m);
        }
      }
      this.easeLeg = !planted && !F.free && fold === 0 && this.liftT[f] > 0 ? f : -1;
      this.solveDt = dt;
      this.rollHold = F.free || fold > 0 || !this.rollSet[f];
      this.rollSet[f] = true;
      this.rollLag = planted && !L.hind ? ROLL_LAG_FORE : ROLL_LAG;
      this.easeW = 1 - sstep5(0, LIFT_LET_GO, F.u);
      this.airW = planted || F.free || fold > 0 ? 0 : 1 - sstep5(AIR_LET_GO, 1, F.u);
      this.short[f] = this.solve(L, _v.x, _v.y, _v.z, th, planted, fold > 0 ? Math.max(lifted, 0.3 * fold) : lifted, want);
      this.liftHold = 0;
      this.easeLeg = -1;
      this.prev2A.set(this.prevA.subarray(f * NA, f * NA + NA), f * NA);
      this.prevA.set(this.lastA.subarray(f * NA, f * NA + NA), f * NA);
      this.lastA.set(this.angles, f * NA);
      this.lastDt[f] = dt;
      this.roll[f] = this.rolled;
      this.stretch[f] = this.stretched;
      if (planted) {
        this.wasDown[f] = true;
        this.footTh0[f] = this.footTh[f];
        this.footTh[f] = th;
        this.footAt[f * 3] = F.ax; this.footAt[f * 3 + 1] = F.ay; this.footAt[f * 3 + 2] = F.az;
      } else if (F.free || fold > 0) {
        this.wasDown[f] = false;
        this.liftT[f] = 0;
        this.thFix[f] = 0;
      }
    }
    this.poseHelpers();
    this.root.updateMatrixWorld(true);
  }

  /** A helper stands at its joint and takes its share of the lower bone's turn (tools/horse/room/glb.mjs). */
  private poseHelpers(): void {
    for (const k of this.helpers) {
      const h = this.bones[k.h], of = this.bones[k.of];
      h.position.copy(of.position);
      h.quaternion.copy(_qRest).slerp(of.quaternion, k.share);
    }
  }

  /**
   * His ears and his head to what he heeds (`attend`), over the pose his neck and ears already have: the ears at
   * once, pricked and both turned to it; the head after, as far as his neck brings it, lifted a little. With
   * nothing to heed they ease back to his own.
   */
  private heedTo(o: HorsePose): void {
    const at = this.attend;
    if (!at && this.heed < 1e-3 && this.prick < 1e-3) {
      this.heed = this.prick = this.ears[0] = this.ears[1] = 0;
      return;
    }
    if (at) {
      // its bearing from his poll, in his own frame (x his left, z his nose)
      const cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), poll = this.rest[this.iHead].z;
      const dx = at.x - (o.x + sy * poll), dz = at.z - (o.z + cy * poll);
      this.bearing = Math.atan2(dx * cy - dz * sy, dx * sy + dz * cy);
    }
    const up = at ? 1 : 0, B = this.bones;
    this.heed += (up - this.heed) * Math.min(1, o.dt * (up ? HEED.head : HEED.away));
    this.prick += (up - this.prick) * Math.min(1, o.dt * HEED.prick);
    const turn = clamp(this.bearing, -HEED.neckMax, HEED.neckMax) * HEED.neck * this.heed * this.heed;
    for (let e = 0; e < 2; e++) {
      // both ears to the thing, less what the head has already turned toward it
      this.ears[e] += ((at ? clamp(this.bearing - turn, -HEED.earMax, HEED.earMax) : 0) - this.ears[e]) * Math.min(1, o.dt * HEED.ear);
      const ear = B[this.iEars[e]].rotation;
      ear.set(ear.x + HEED.forward * this.prick, lerp(ear.y, this.ears[e], this.prick), ear.z * (1 - this.prick), 'YXZ');
    }
    for (let i = 0; i < 4; i++) {
      const n = B[this.neck[i]].rotation;
      n.y += turn * HEED.share[i];
      n.x -= this.heed * HEED.lift * HEED.share[i];
    }
  }

  /** A rider takes the reins: both hands, or the left hand alone when the right is armed. Call after the rider is posed. */
  holdReins(human: Human, both: boolean): void {
    human.gripL.getWorldPosition(_hl);
    if (both) human.gripR.getWorldPosition(_hr);
    this.reinsTo(_hl, both ? _hr : _hl);
  }

  /**
   * Run the reins from the bit to these places in the world (the hands); with none, to the pommel, where a
   * riderless horse's reins lie. Each rein hangs a little, more the nearer its ends.
   */
  reinsTo(left: THREE.Vector3 | null, right: THREE.Vector3 | null): void {
    const bit = this.marks.bit, pommel = this.marks.pommel;
    this.reins.visible = this.tacked && this.level === 0 && this.levelT >= 1 && !!bit && !!pommel;
    if (!this.reins.visible || !bit || !pommel) return;
    const hd = this.rest[this.iHead], s4 = this.rest[this.iSpine4];
    _m.copy(this.root.matrixWorld).invert();
    const pos = this.reins.geometry.attributes.position as THREE.BufferAttribute;
    const nor = this.reins.geometry.attributes.normal as THREE.BufferAttribute;
    for (let side = 0; side < 2; side++) {
      const sx = side === 0 ? 1 : -1;
      // both ends in the body's own frame (the reins are the body's child)
      _a3.set(sx * bit[0] - hd.x, bit[1] - hd.y, bit[2] - hd.z).applyMatrix4(this.bones[this.iHead].matrixWorld).applyMatrix4(_m);
      const hand = side === 0 ? left : right;
      if (hand) _b3.copy(hand).applyMatrix4(_m);
      else _b3.set(sx * 0.012 - s4.x, pommel[1] - 0.02 - s4.y, pommel[2] - s4.z).applyMatrix4(this.bones[this.iSpine4].matrixWorld).applyMatrix4(_m);
      this.reinEnd[side].copy(_b3).applyMatrix4(this.root.matrixWorld);
      const d = _a3.distanceTo(_b3);
      // the middle hangs, and stands off the neck
      _c3.addVectors(_a3, _b3).multiplyScalar(0.5);
      // with no hand on it a rein hangs in a loop round the neck's base to the pommel
      _c3.y -= hand ? clamp(0.07 + 0.3 * (1.15 - d), 0.03, 0.22) : 0.24;
      _c3.x += sx * (hand ? 0.07 : 0.42);
      for (let i = 0; i <= REIN_SEGS; i++) {
        const k = i / REIN_SEGS, u = 1 - k;
        const px = u * u * _a3.x + 2 * u * k * _c3.x + k * k * _b3.x;
        const py = u * u * _a3.y + 2 * u * k * _c3.y + k * k * _b3.y;
        const pz = u * u * _a3.z + 2 * u * k * _c3.z + k * k * _b3.z;
        // a flat strap, 16 mm wide, its face to the side: four corners a ring
        for (let c = 0; c < 4; c++) {
          const at = (side * (REIN_SEGS + 1) + i) * 4 + c;
          const oy = c < 2 ? 0.008 : -0.008, ox = c === 0 || c === 3 ? 0.0025 : -0.0025;
          pos.setXYZ(at, px + ox, py + oy, pz);
          nor.setXYZ(at, ox > 0 ? 1 : -1, oy > 0 ? 0.4 : -0.4, 0);
        }
      }
    }
    pos.needsUpdate = true;
    nor.needsUpdate = true;
  }
  /** Where each rein ends as drawn, in the world: left, right (7.2: the hands stay within 3 cm of these). */
  readonly reinEnd = [new THREE.Vector3(), new THREE.Vector3()];

  /**
   * One leg, in the frame it hangs in at rest: put the sole's middle at
   * (tx, ty, tz) with the hoof turned th. Returns how far it fell short, m.
   */
  private solve(L: Leg, tx: number, ty: number, tz: number, th: number, planted: boolean, lifted: number, want = NaN): number {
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
    if (!planted) {
      if (Number.isFinite(want)) fold = clamp(want, 0, L.hind ? REACH.hockMax : REACH.kneeMax);
      else fold = L.hind ? Math.min(REACH.hockMax, REACH.hock * lifted) : clamp(REACH.knee * Math.max(0, -th), 0, REACH.kneeMax);
    }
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
    // how far the leg may straighten: short of straight on the ground, all the way in the air (and just after
    // lift-off, as far as it stood, let go with the rest of what the stance left)
    const reachK = planted ? REACH.straight : lerp(1, REACH.straight, this.liftHold);
    let lim = 0;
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
        topA = soft(REACH.hip * sw, REACH.hipMax);
        glide = 0;
      } else {
        topA = soft(REACH.blade * sw, REACH.bladeMax);
        glide = soft(REACH.glideShare * (_f[1] - L.C[1] - (L.F[1] - L.C[1])), REACH.glide);
      }
      turn(L.P[0] - L.C[0], L.P[1] - L.C[1], topA, P);
      P[0] += L.C[0];
      P[1] += L.C[1] + glide;
      d = Math.hypot(_f[0] - P[0], _f[1] - P[1]);
      return d - lim;
    };
    // the leg's reach, met softly: the hoof starts to roll a little before the leg is straight, and the leg comes to
    // straight as the roll takes over, so the joints do not stop turning in one frame as the heel leaves the ground
    const reach = reachK * (L.hind ? full : b + r + n), w = REACH_EASE * reach;
    lim = reach;
    const d0 = reachGap(0) + lim;
    if (d0 > reach - w) lim = reach - w + w * Math.tanh((d0 - reach + w) / w);
    let roll = 0;
    let over = reachGap(0);
    if (over > 0) {
      // the leg has run out: the heel leaves the ground behind him, or the toe ahead of him, by just as much as it needs
      // (a hoof in the air rolls the same way: its toe trails as it leaves, and leads as it reaches to land)
      // (the hoof's limits in the air come to the ground's as the leg takes up its stance's reach, and leave them so)
      const hold = planted ? 1 : this.liftHold;
      const lim0 = Tz < L.C[1] ? -lerp(REACH.heelAir, REACH.heelMax, hold) : lerp(REACH.toeAir, REACH.toeMax, hold);
      // (sought past the hoof's limit, and then held within it softly: a roll that comes up to its limit slows into it)
      const most = ROLL_SEEK * lim0;
      // the least roll that reaches, or, when none does, the one that comes nearest: the roll that weighs what the
      // leg still lacks (by the millimetre) against the roll itself. Weighed so, the roll moves on smoothly as the
      // leg comes into reach and out of it, where taking the least that reaches would leap at the moment it can.
      const R = Math.abs(lim0);
      const cost = (r: number): number => {
        const gap = Math.max(0, reachGap(r)) / ROLL_MM;
        return gap * gap + (r / R) * (r / R);
      };
      let a = Math.min(0, most), c = Math.max(0, most);
      const gr = 0.381966;
      let x1 = a + gr * (c - a), x2 = c - gr * (c - a), g1 = cost(x1), g2 = cost(x2);
      for (let j = 0; j < 48; j++) {
        if (g1 < g2) { c = x2; x2 = x1; g2 = g1; x1 = a + gr * (c - a); g1 = cost(x1); }
        else { a = x1; x1 = x2; g1 = g2; x2 = c - gr * (c - a); g2 = cost(x2); }
      }
      roll = (a + c) / 2;
      roll = soft(roll, Math.abs(lim0));
    }
    // the roll a hoof takes follows the roll its leg asks for as a sprung weight does, a few hundredths of a second
    // behind: it can't change its pace in an instant (where the leg comes into reach, out of it, or to the ground)
    {
      const li = this.legs.indexOf(L), x0 = this.rollX[li], v0 = this.rollV[li], t = this.solveDt;
      if (this.rollHold || t <= 0) {
        this.rollX[li] = roll;
        this.rollV[li] = 0;
      } else if (this.rollLag <= 0) {
        // on the ground the hoof stands as its leg needs, at once (and its pace is kept, for when it leaves)
        this.rollV[li] = (roll - x0) / t;
        this.rollX[li] = roll;
      } else {
        const w = 1 / this.rollLag, e = Math.exp(-w * t), dx = x0 - roll, c = v0 + w * dx;
        this.rollX[li] = roll + (dx + c * t) * e;
        this.rollV[li] = (v0 - w * c * t) * e;
        roll = this.rollX[li];
      }
      over = reachGap(roll);
    }
    let short = 0;
    if (!L.hind && !planted) {
      // in the air and near the end of its reach: the knee folds no more than lets the hoof reach, and never quite
      // to straight (a knee coming to straight turns ever faster, and the leg lengthens instead). Taken as lengths,
      // softly (over a few centimetres, which a quick gait's hoof crosses in a few thousandths of a second): the
      // forearm and cannon reach at least as far as the hoof needs, up to their longest
      // (reach enough that the long bones need not lengthen: short of the leg's reach by more than their soft start)
      const need = d / (reachK * (1 - 2 * this.stretchEase)) - b, longest = strut(knee0 + KNEE_SLACK), w = KNEE_EASE;
      let want2 = softMore(two, need, w);
      if (want2 > longest - w) want2 = longest - w + w * Math.tanh((want2 - longest + w) / w);
      if (want2 > two) {
        two = want2;
        fold = knee0 + Math.acos(clamp((two * two - r * r - n * n) / (2 * r * n), -1, 1));
      }
    }
    // turn, glide and roll are spent: the long bones lengthen, to a limit; past it the leg is short. The lengthening
    // starts softly a little before the leg is straight (k ends up past what it needs, never short of it), and so
    // softly that the joints' pace and its change both run on smoothly into it: the share of its reach the leg takes
    // is x until near 1, then 1, joined by a curve whose bend comes and goes gradually (2v³ - v⁴, v across the join)
    let k = 1;
    const most = reachK * (one + two);
    const x = d / most, ew = this.stretchEase;
    if (x > 1 - ew) {
      const v = Math.min(1, (x - 1 + ew) / (2 * ew));
      const took = v >= 1 ? 1 : x - ew * (2 * v ** 3 - v ** 4);
      // (to at most REACH.stretch, come to softly; past it the hoof is short of where it is wanted, and the leg
      // keeps the bend it has there rather than snapping straight)
      k = -softMore(-x / took, -REACH.stretch, STRETCH_TOP);
      one *= k;
      two *= k;
      const reach = k * took * most;
      if (d > reach + 1e-9) {
        short = d - reach;
        d = reach;
      }
    }
    // (and never so near the top that the two bones fold flat on each other, where the elbow or stifle would swing
    // round in an instant: a hoof drawn that near is held off, softly)
    d = softMore(d, Math.abs(one - two) + FOLD_FLOOR + FOLD_FLOOR_SOFT, FOLD_FLOOR_SOFT);
    this.rolled = roll;
    this.stretched = k;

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
      A[2] = ang(_f[0] - _b[0] * k - (P[0] + _a[0] * k), _f[1] - _b[1] * k - (P[1] + _a[1] * k)) - mid0;
    } else {
      const upper = line - corner;
      A[1] = upper - up0;
      const bk = b * k, rk = r * k, nk = n * k;
      const ey2 = P[0] - Math.cos(upper) * bk, ez2 = P[1] + Math.sin(upper) * bk;
      const toF = ang(_f[0] - ey2, _f[1] - ez2);
      const dd = Math.hypot(_f[0] - ey2, _f[1] - ez2);
      // the knee stands ahead of the line from elbow to fetlock by its fold
      const kneeCorner = fold > knee0 + 1e-4 ? Math.acos(clamp((rk * rk + dd * dd - nk * nk) / (2 * rk * dd), -1, 1)) : 0;
      const fore = toF + kneeCorner;
      A[2] = fore - mid0;
      const ky = ey2 - Math.cos(fore) * rk, kz = ez2 + Math.sin(fore) * rk;
      A[3] = ang(_f[0] - ky, _f[1] - kz) - can0;
    }
    A[4] = footA;
    A[5] = glide;
    A[6] = k;
    A[7] = splay;
    if (this.easeLeg >= 0 && this.easeW > 0) {
      const e = this.easeLeg * NA, t = this.liftT[this.easeLeg];
      // (the change of pace dies away over liftPace s: t - liftPace (1 - e^(-t / liftPace)), times liftPace)
      const tp = this.liftPace, ct = tp > 0 ? tp * (t - tp * (1 - Math.exp(-t / tp))) : 0;
      for (let j = 0; j < NA; j++) A[j] = lerp(A[j], this.liftA[e + j] + this.liftV[e + j] * t + this.liftC[e + j] * ct, this.easeW);
    }
    {
      // in the air the leg's joints follow what the solve asks as sprung weights do, a hundredth of a second or so
      // behind: wherever the solve meets a limit (a leg near straight, a hoof at the end of its roll) they come round
      // it without a jolt. On the ground they are the solve's own, and they come back to it before the hoof lands.
      const li = this.legs.indexOf(L), o = li * NA, t = this.solveDt;
      // (a leg's first pose starts them where the solve has it: from nothing, the leg's length (A[6]) came from 0 and
      // a horse first posed with a hoof in the air had that leg drawn at under half its length)
      const seen = this.airSeen[li];
      this.airSeen[li] = 1;
      // (they follow its pace as well as its place: a joint the solve turns steadily, they turn with it exactly)
      for (let j = 0; j < NA; j++) {
        const x0 = this.airX[o + j], v0 = this.airV[o + j], a = A[j], aP = seen ? this.airT[o + j] : a;
        const va = t > 0 && !this.rollHold ? (a - aP) / t : 0;
        this.airT[o + j] = a;
        if (!seen || this.airW <= 0 || t <= 0 || this.rollHold) {
          this.airV[o + j] = va;
          this.airX[o + j] = a;
        } else {
          const w = 1 / AIR_LAG, ex = Math.exp(-w * t), e0 = x0 - aP, ev0 = v0 - va, c = ev0 + w * e0;
          this.airX[o + j] = a + (e0 + c * t) * ex;
          this.airV[o + j] = va + (ev0 - w * c * t) * ex;
          A[j] = lerp(a, this.airX[o + j], this.airW);
        }
      }
    }

    // (the long bones' length is a length, not a joint: the lift-off's run-on and the air's springs carry joints on
    // at their pace, and carried on, a length changing quickly went to 2.8 times the leg or 0.7 of it in a hard turn
    // (the stretch watch, tools/gate/stretch/watch.js). It stays between its rest and its most.)
    A[6] = clamp(A[6], 1, REACH.stretch);
    const bn = L.bones;
    const top = B[bn[0]];
    top.quaternion.setFromAxisAngle(Z, A[7]).multiply(_q.setFromAxisAngle(X, -A[0]));
    const pr = this.rest[L.parent], c = this.rest[bn[0]];
    top.position.set(c.x - pr.x, c.y - pr.y, c.z - pr.z + A[5]);
    B[bn[1]].rotation.x = -(A[1] - A[0]);
    B[bn[2]].rotation.x = -(A[2] - A[1]);
    B[bn[3]].rotation.x = -(A[3] - A[2]);
    B[bn[4]].rotation.x = -(A[4] - A[3]);
    // the long bones' lengths: a joint stands off its parent by its rest offset, lengthened
    for (let j = 2; j <= 4; j++) {
      const at = this.rest[bn[j]], up = this.rest[bn[j - 1]];
      B[bn[j]].position.set((at.x - up.x) * A[6], (at.y - up.y) * A[6], (at.z - up.z) * A[6]);
    }
    return short;
  }
  /** the leg's last solve: the top bone's turn, the next three joints', the hoof's, the top bone's glide, the long
   * bones' lengthening and the leg's splay */
  private angles = new Float32Array(NA);
  /** each foot: planted last pose; its hoof's turn and roll then; what lift-off carries into the swing (turn, sole y z) */
  private wasDown = [true, true, true, true];
  private footTh = new Float32Array(4);
  /** each hoof's turn its last two frames on the ground, the pace of that turn as it left, and where it stood */
  private footTh0 = new Float32Array(4);
  private thFix = new Float32Array(4);
  private footAt = new Float32Array(12);
  private rolled = 0;
  private stretched = 1;
  /** for the leg being solved: how much of the stance's reach it still keeps, just after lift-off */
  private liftHold = 0;
  /** each hoof's roll and its pace, as it follows what its leg asks; the time of this pose; and whether to jump to it */
  private rollX = new Float32Array(4);
  private rollV = new Float32Array(4);
  private solveDt = 0;
  private rollHold = true;
  private rollLag = 0;
  private rollSet = [false, false, false, false];
  /** each leg's joints (the solve's eight) as they follow it in the air, their pace, and how much of them is shown */
  private airX = new Float32Array(4 * NA);
  private airV = new Float32Array(4 * NA);
  private airT = new Float32Array(4 * NA);
  /** 1 once each leg has been posed (its joints above start from its first pose) */
  private airSeen = new Uint8Array(4);
  /** 1 once each leg has lifted off a stance it stood (the lift-off's ease has a stance to come from) */
  private liftSeen = new Uint8Array(4);
  private airW = 0;
  /** how far short of its reach a leg's long bones start to lengthen, at the gait he is in */
  private stretchEase = STRETCH_EASE;
  /** each leg's joint angles, glide, lengthening and splay (solve's eight) the last two poses, and the time between them */
  private lastA = new Float32Array(4 * NA);
  private prevA = new Float32Array(4 * NA);
  private prev2A = new Float32Array(4 * NA);
  /** each joint's change of pace as its hoof left the ground, and how long (s) that is kept up, at the gait he is in */
  private liftC = new Float32Array(4 * NA);
  private liftPace = 0;
  private lastDt = new Float32Array(4);
  /** each leg's joints as the hoof left the ground, their pace then, and the time since */
  private liftA = new Float32Array(4 * NA);
  private liftV = new Float32Array(4 * NA);
  private liftT = new Float32Array(4);
  /** the leg being solved, if it is just off the ground, and how much its joints still keep of lift-off's pace */
  private easeLeg = -1;
  private easeW = 0;

  /**
   * The part of foot f's hoof that is on the ground as the body is drawn, in the world: the sole's middle, or its
   * toe when the heel is up, or its heel when the toe is up.
   */
  contact(f: number, out: number[] = [0, 0, 0]): number[] {
    const L = this.legs[f], i = L.bones[5], r = this.rest[i];
    const z = this.roll[f] < -1e-4 ? L.toe : this.roll[f] > 1e-4 ? L.heel : L.S;
    _v.set(L.sx - r.x, -r.y, z - r.z).applyMatrix4(this.bones[i].matrixWorld);
    out[0] = _v.x;
    out[1] = _v.y;
    out[2] = _v.z;
    return out;
  }

  /**
   * His bones as a shader that skins by a table takes them (horse-herd.ts): the top three rows of each bone's skin
   * matrix in his own frame, 12 numbers a bone, written to `out` from `at`.
   */
  writeSkin(out: Float32Array, at: number): void {
    _m.copy(this.root.matrixWorld).invert();
    for (let i = 0; i < this.bones.length; i++) {
      const r = this.rest[i], e = _q0.multiplyMatrices(_m, this.bones[i].matrixWorld).elements, k = at + i * 12;
      for (let row = 0; row < 3; row++) {
        const a = e[row], b = e[row + 4], c = e[row + 8];
        out[k + row * 4] = a;
        out[k + row * 4 + 1] = b;
        out[k + row * 4 + 2] = c;
        // times the bone's slide back from its place at rest
        out[k + row * 4 + 3] = e[row + 12] - (a * r.x + b * r.y + c * r.z);
      }
    }
  }

  /** He has moved since his last pose and something asks where he is before the next: carry the whole pose there. */
  carry(x: number, y: number, z: number, yaw: number, pitch: number): void {
    this.root.position.set(x, y, z);
    this.root.rotation.set(-pitch, yaw, 0, 'YXZ');
    this.root.updateMatrixWorld(true);
  }

  /** Where the rider's seat is, and how it is turned: it follows the back. */
  seat(pos: THREE.Vector3, quat: THREE.Quaternion): void {
    // the seat lies over two bones of the back (the saddle is skinned to both), and rides between them
    const s = this.marks.seat, r = this.rest[this.iSeat], bone = this.bones[this.iSeat];
    const r4 = this.rest[this.iSpine4], bone4 = this.bones[this.iSpine4];
    const share = clamp((s[2] - r.z) / (r4.z - r.z), 0, 1);
    pos.set(s[0] - r.x, s[1] - r.y, s[2] - r.z).applyMatrix4(bone.matrixWorld);
    _a3.set(s[0] - r4.x, s[1] - r4.y, s[2] - r4.z).applyMatrix4(bone4.matrixWorld);
    pos.lerp(_a3, share);
    bone.matrixWorld.decompose(_v, quat, _s);
    bone4.matrixWorld.decompose(_v, _q, _s);
    quat.slerp(_q, share);
  }

  /**
   * The tread of a stirrup as the body is drawn, in the world: 0 his left, 1 his right. The iron hangs from the
   * saddle (spine3 alone carries it), and a boot goes to it; it does not come to the boot.
   */
  stirrup(side: number, out: THREE.Vector3): THREE.Vector3 {
    const st = this.marks.stirrup, r = this.rest[this.iSeat];
    if (!st) throw new Error('the body has no stirrup (make it with tools/horse/room/build.sh)');
    return out.set((side === 0 ? st[0] : -st[0]) - r.x, st[1] - IRON_TREAD - r.y, st[2] - r.z).applyMatrix4(this.bones[this.iSeat].matrixWorld);
  }

  /**
   * Where a seated rider's hand holds its rein, in the world: 0 his left, 1 his right. Over the withers, ahead of
   * the pommel and carried by its bone; it gives a little to the head's nod (twice a stride at a trot).
   */
  rein(side: number, out: THREE.Vector3): THREE.Vector3 {
    const pm = this.marks.pommel, r = this.rest[this.iSpine4];
    if (!pm) throw new Error('the body has no pommel (make it with tools/horse/room/build.sh)');
    const nod = Math.sin(this.phase * Math.PI * 2 * (this.gait > 1.5 && this.gait < 2.5 ? 2 : 1)) * 0.012 * Math.min(1, this.gait);
    return out.set((side === 0 ? HOLD.x : -HOLD.x) - r.x, pm[1] + HOLD.up - r.y, pm[2] + HOLD.ahead + nod - r.z).applyMatrix4(this.bones[this.iSpine4].matrixWorld);
  }

  /** The toe of foot f's hoof as the body is drawn, in the world: the point the hoof rolls over late in its stance. */
  toe(f: number, out: number[] = [0, 0, 0]): number[] {
    const L = this.legs[f], i = L.bones[5], r = this.rest[i];
    _v.set(L.sx - r.x, -r.y, L.toe - r.z).applyMatrix4(this.bones[i].matrixWorld);
    out[0] = _v.x;
    out[1] = _v.y;
    out[2] = _v.z;
    return out;
  }

  /** Triangles drawn at each level as he is now (tacked or bare), nearest first; the near level's count has the reins to the hands in it. */
  levelTriangles(): number[] {
    return this.meshes.map((m, k) => m.geometry.drawRange.count / 3 + (k === 0 && this.tacked ? this.reins.geometry.index!.count / 3 : 0));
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
    this.rider?.human.dispose();
    this.root.removeFromParent();
    for (const m of this.meshes) {
      engine?.removeShadow(m);
      m.geometry.dispose();
    }
    for (const m of this.materials) m.dispose();
    this.reins.geometry.dispose();
  }
}
const _q0 = new THREE.Matrix4();
const _s = new THREE.Vector3();
const _hair = new THREE.Vector3();
const _hl = new THREE.Vector3();
const _hr = new THREE.Vector3();
const _a3 = new THREE.Vector3();
const _b3 = new THREE.Vector3();
const _c3 = new THREE.Vector3();
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const REIN_SEGS = 8;
/** The reins' mesh: two straps of REIN_SEGS spans, placed each frame (HorseBody.reinsTo). Leather, by the body's own material. */
function makeReins(material: THREE.ShaderMaterial): THREE.Mesh {
  const rings = 2 * (REIN_SEGS + 1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rings * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(rings * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const col = new Float32Array(rings * 4 * 4);
  for (let i = 0; i < rings * 4; i++) col.set([0.06, 0.034, 0.02, 0.1], i * 4);
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 4));
  const idx: number[] = [];
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i < REIN_SEGS; i++) {
      const a = (side * (REIN_SEGS + 1) + i) * 4, b = a + 4;
      for (let c = 0; c < 4; c++) {
        const c2 = (c + 1) % 4;
        idx.push(a + c, b + c, b + c2, a + c, b + c2, a + c2);
      }
    }
  }
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  return mesh;
}

// ---------------------------------------------------------------- the material

/**
 * The long hair at speed (V2-FINISH 8): the most the mane's and tail's tips stream back and lift (m; they were 0.13 and
 * 0.035, and a gallop's 14.8 m/s now reaches 0.24 and 0.053), and the most their flutter grows by (m; it was 0.03).
 */
const HAIR_RUN = { back: 0.27, lift: 0.06, flutter: 0.05 };
/** rad: how much further the tail is carried from a canter to a full gallop */
const TAIL_GALLOP = 0.35;

/**
 * The long hair's stream, after the skin: a vertex of the mane or the tail moves by how free it is (its red), the
 * tip most. `stream` is the stream in the body's own frame (xyz, m at the tip) and the size of its flutter (w).
 */
export const HORSE_HAIR_GLSL = /* glsl */ `
vec3 horseHair(vec3 p, vec3 rest, vec4 mask, vec4 stream, float seed) {
  float free = mask.r * step(0.7, mask.a) * step(mask.a, 0.9);
  float f2 = free * free;
  vec3 flutter = vec3(sin(uTime * 5.3 + rest.z * 9.0 + rest.y * 5.0 + seed), 0.35 * sin(uTime * 4.1 + rest.y * 8.0 + seed), 0.5 * cos(uTime * 3.7 + rest.z * 6.0 + seed));
  return p + stream.xyz * f2 + flutter * stream.w * f2;
}`;

/**
 * The clean room's skin (public/horse/horse-n.png, horse-m.png; tools/horse/room/blender/bake.py): the sculpted relief on the game
 * mesh, and the coat's tone, the body's own shade and its dark skin. No tangents ride in the file: the frame is
 * made from the screen's own derivatives, so his mirrored half comes right on the same texels.
 */
export const HORSE_SKIN_GLSL = /* glsl */ `
vec3 horseRelief(vec3 N, vec3 world, vec2 uv, vec3 texel, float amount) {
  vec3 t = texel * 2.0 - 1.0;
  vec3 dp1 = dFdx(world), dp2 = dFdy(world);
  vec2 du1 = dFdx(uv), du2 = dFdy(uv);
  vec3 dp2perp = cross(dp2, N), dp1perp = cross(N, dp1);
  vec3 T = dp2perp * du1.x + dp1perp * du2.x;
  vec3 B = dp2perp * du1.y + dp1perp * du2.y;
  float inv = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12));
  // the bake's green is up the texture and the file's v runs down it
  return normalize(T * (t.x * inv * amount) - B * (t.y * inv * amount) + N * t.z);
}
vec3 horseSkin(vec3 alb, vec4 mask, vec4 skin, vec3 points, float amount) {
  float hide = step(0.9, mask.a);
  // the coat's tone about its own colour (the bake's middle, 0.416, leaves a coat as the game gave it), and dark
  // skin at the nostril, the eye and the lips
  alb *= mix(1.0, 0.542 + 1.1 * skin.r, hide * amount);
  alb = mix(alb, points * 0.55, skin.b * hide);
  // the long hair is not one black: each lock has its own tone, and the weathered ones show brown
  float hair = step(0.7, mask.a) * step(mask.a, 0.9);
  alb = mix(alb, alb * (0.6 + 1.4 * skin.r) + vec3(0.050, 0.026, 0.014) * skin.r * skin.r, hair * amount);
  // his own shade, where a leg meets the trunk and the jaw the throat
  return alb * mix(1.0, skin.g, 0.85 * amount);
}
// The coat's sheen: a broad soft light where the sun grazes the lie of the hair, in the coat's own colour (a
// horse in good coat is not chalk; and not glass: it is wide and never white).
vec3 horseSheen(vec3 alb, vec4 mask, vec3 N, vec3 world) {
  vec3 V = normalize(uCamPos - world);
  float ndl = dot(N, uSunDir);
  float s = pow(saturate(dot(N, normalize(V + uSunDir))), 9.0) * smoothstep(0.0, 0.35, ndl);
  return alb * uSunColor * s * 0.42 * step(0.9, mask.a) * cloudShadow(world) * sunShadow(world + N * 0.05, ndl);
}`;

/**
 * The body's light (docs/look/hand/HAND.md, "Bodies"). mask is the vertex colour: coat, points, white, kind.
 * mark is the share of the white mask this horse leaves coat (whiteMark).
 */
export const HORSE_LIGHT_GLSL = /* glsl */ `
vec3 horseAlbedo(vec4 mask, vec3 coat, vec3 points, vec3 white, float mark) {
  float kind = mask.a;
  float isHair = step(0.7, kind) * step(kind, 0.9);
  vec3 hide = coat * mask.r + points * mask.g;
  // a marking is where the white mask is over this horse's mark: a star before a blaze before a sock
  hide = mix(hide, white, smoothstep(mark - 0.025, mark + 0.025, mask.b) * step(0.001, mask.b));
  // below 0.7 the surface has its own colour; long hair is the points' colour, root to tip
  return kind < 0.7 ? mask.rgb : mix(hide, points, isHair);
}
vec3 horseLight(vec3 alb, vec4 mask, vec3 N, vec3 world) {
  // the kind: 1 coat, .8 long hair, .6 horn, .4 eye, .3 iron, .2 leather, .1 rein, 0 cloth
  float kind = mask.a;
  float isHair = step(0.7, kind) * step(kind, 0.9);
  float isHorn = step(0.5, kind) * step(kind, 0.7);
  float isEye = step(0.35, kind) * step(kind, 0.5);
  float isIron = step(0.25, kind) * step(kind, 0.35);
  float isLeather = step(0.05, kind) * step(kind, 0.25);
  // long hair is lit as one soft mass, not lock by lock
  N = normalize(mix(N, vec3(N.x * 0.5, abs(N.y) * 0.6 + 0.55, N.z * 0.5), isHair));
  // the zone's one light (docs/look/LIGHT.md): the hour's key and fill are its, so a horse is no brighter at night
  // than the grass he stands on
  Surface s = surface(alb, N);
  // the coat is matte to the light (its broad shine is the body's own, horseSheen: a smoother coat mirrors the sky
  // as a blue line round a dark horse); horn and leather are smoother, the bit dull iron, the eye wet
  s.rough = 0.8 + 0.1 * isHair - 0.38 * isHorn - 0.6 * isEye - 0.4 * isIron - 0.32 * isLeather;
  // lit and shade with a soft join a third of the form wide
  s.wrap = 0.2 + 0.3 * isHair;
  // the found edge: a thin rim of the hour's light on the sun side
  s.sheen = mix(0.3, 0.1, isHair);
  // and on the shade side the coat's own answer to the sky, not the sky's colour: a dark coat kept a blue line
  s.edge = 1.0;
  // what faces the ground sinks toward his own shadow
  s.ao = mix(0.6, 1.0, smoothstep(-0.9, 0.15, N.y));
  s.shadow = cloudShadow(world) * sunShadow(world + N * 0.05, dot(N, uSunDir));
  vec3 col = lightSurface(s, world);
  // the accent is the eye's glint: one small catch of light high on it, by the key that reaches it
  vec3 V = normalize(uCamPos - world);
  vec3 Hc = normalize(V + normalize(vec3(uSunDir.x * 0.6, 0.9, uSunDir.z * 0.6)));
  col += isEye * (vec3(0.5) + uSunColor * 0.5) * pow(saturate(dot(N, Hc)), 300.0) * lightKey(s);
  col += moonRim(alb, N, world);
  return col;
}
// The rider's window. Where a body stands between the lens and the rider, a hole his own size is opened in it, so
// he is never lost behind the herd: a cone from the lens that is 0.6 m wide and 0.9 m tall where he is (his head
// and trunk; narrower nearer the lens, as he is on the screen), open in its middle and soft over its outer part.
// Nothing within 1.7 m of him opens (his own horse), and nothing in a staged shot (uNearFade is 0 there).
float riderWindow(vec3 world) {
  vec3 cf = uFocus.xyz - uCamPos;
  float fl = max(length(cf), 0.001);
  vec3 cd = cf / fl;
  vec3 rel = world - uCamPos;
  float along = dot(rel, cd);
  vec3 off = rel - cd * along;
  vec3 across = normalize(vec3(cd.z, 0.0, -cd.x) + vec3(1e-4, 0.0, 0.0));
  vec3 up = cross(across, cd);
  float d = length(vec2(dot(off, across) / 0.30, dot(off, up) / 0.45)) / max(along / fl, 0.05);
  return min(uFocus.w, uNearFade) * (1.0 - smoothstep(0.55, 1.0, d)) * step(0.0, along) * (1.0 - smoothstep(fl - 2.6, fl - 1.7, along));
}
// A horse dissolves where the lens is pressed against him (from 1.5 m of it, and gone inside half a metre) and
// where he covers the rider. (V1's window to the rider was 1.4 to 3 m wide and grew with distance: in a herd it
// cut a hole 2 to 3 m wide through horses 9 m off.)
float horseHole(vec3 world) {
  return max(riderWindow(world), uNearFade * (1.0 - smoothstep(0.5, 1.5, length(world - uCamPos))));
}
// The dissolve's grain: interleaved gradient noise, a fine even scatter with no ruled rows in it.
float horseGrain() {
  return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
}
// a level's share of the screen while one level gives way to the next: fade.x its share, fade.y 1 when it is the one going
bool horseFaded(vec2 fade) {
  float pat = fract(dot(floor(gl_FragCoord.xy), vec2(0.7548777, 0.5698403)) + 0.37);
  return fade.y < 0.5 ? pat >= fade.x : pat < 1.0 - fade.x;
}`;

const HORSE_VERT = /* glsl */ `
${GLSL_COMMON}
attribute vec4 aColor;
uniform vec4 uHair;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vColor;
varying vec2 vUv;
varying vec3 vRest;
${HORSE_HAIR_GLSL}
#include <skinning_pars_vertex>
void main() {
  vUv = uv;
  vRest = position;
  vec3 transformed = position;
  vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  transformed = horseHair(transformed, position, aColor, uHair, 0.0);
  vec4 wp = modelMatrix * vec4(transformed, 1.0);
  vNormal = normalize(mat3(modelMatrix) * objectNormal);
  vWorld = wp.xyz;
  vColor = aColor;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

/**
 * The tack he wears, as paint on the body's own tack (order 5.11; the looks are src/actors/tack-looks.ts). The body
 * bakes its tack's materials into the colour's alpha (parts.py: felt 0, rein 0.1, leather 0.2, iron 0.3), and where a
 * vertex stands at rest says which piece it is: felt is the blanket, leather ahead of the shoulder is the bridle, the
 * rest is the saddle, its flaps, leathers and girth. A slot whose colour has no alpha keeps the baked tack.
 */
const HORSE_TACK_GLSL = /* glsl */ `
// A grey is dappled and a dun wears a dark stripe down his back (order 4.4: the three stallions told apart at 40 m).
// Which he is, is read from the coat's own colour: pale with no colour in it is a grey, pale and tan a dun. On the
// hide only, by where the place lies on him at rest.
vec3 coatMarks(vec3 alb, vec4 c, vec3 r, vec3 coat, vec3 points) {
  if (c.a < 0.9) return alb;
  float hi = max(coat.r, max(coat.g, coat.b));
  float sat = (hi - min(coat.r, min(coat.g, coat.b))) / max(hi, 1e-3);
  float grey = smoothstep(0.2, 0.3, hi) * (1.0 - smoothstep(0.14, 0.24, sat));
  float dun = smoothstep(0.24, 0.3, hi) * smoothstep(0.35, 0.5, sat);
  if (grey + dun < 0.01) return alb;
  // dapples: pale rounds in a darker net over the barrel, the quarters and the shoulder, gone on the legs and head
  vec2 q = vec2(r.z, r.y) * 10.0 + vec2(0.0, sign(r.x) * 0.37);
  vec2 id = floor(q);
  vec2 h = fract(sin(vec2(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)))) * 43758.5453);
  float d = length(fract(q) - 0.5 - (h - 0.5) * 0.62) / (0.75 + 0.5 * h.y);
  float onBody = smoothstep(0.8, 1.05, r.y) * (1.0 - smoothstep(0.7, 1.0, r.z)) * c.r;
  alb *= mix(1.0, mix(0.8, 1.15, smoothstep(0.5, 0.14, d)), grey * onBody * 0.9);
  // the dun's stripe: the points' dark, two fingers wide, from the withers to the tail
  float stripe = (1.0 - smoothstep(0.014, 0.045, abs(r.x))) * smoothstep(1.3, 1.4, r.y) * step(r.z, 0.42) * step(-1.08, r.z);
  return mix(alb, points * 1.3 + 0.008, stripe * dun * 0.9);
}
uniform vec4 uTackS;
uniform vec4 uTackSM;
uniform vec4 uTackB;
uniform vec4 uTackBM;
uniform vec4 uTackF;
uniform vec4 uTackT;
vec3 tackPaint(vec3 alb, vec4 c, vec3 r) {
  float kind = c.a;
  if (kind > 0.25) return alb;
  if (kind < 0.05) {
    if (uTackF.a < 0.5) return alb;
    // its border: 4 cm round the pad's edge, by where the pad lies on him at rest (the baked field is all under the
    // saddle, so the baked trim is no guide to what shows)
    float trim = max(max(step(r.z, -0.212), step(0.345, r.z)), step(r.y, 1.216));
    vec3 col = mix(uTackF.rgb, uTackT.rgb, trim);
    float pat = uTackT.a;
    if (trim < 0.5 && pat > 0.5) {
      // the pattern lies on the blanket's side, along him and down him
      vec2 q = vec2(r.z, r.y) * (pat > 2.5 ? 13.0 : 9.0);
      vec2 f = fract(q) - 0.5;
      vec2 id = floor(q);
      float m;
      if (pat < 1.5) {
        // ram's horns: two scrolls back to back on a stem, cell by cell
        float ring = abs(length(vec2(abs(f.x) - 0.2, f.y - 0.08)) - 0.13);
        m = max(1.0 - smoothstep(0.04, 0.07, ring), (1.0 - smoothstep(0.035, 0.06, abs(f.x))) * step(f.y, 0.08));
      } else if (pat < 2.5) {
        // diamonds, one in another
        float d = abs(f.x) + abs(f.y);
        m = max(step(d, 0.42) - step(d, 0.3), step(d, 0.14));
      } else {
        // a snow leopard's spots: a broken ring, each in its own place
        vec2 h = fract(sin(vec2(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)))) * 43758.5453);
        vec2 g = f - (h - 0.5) * 0.36;
        float d = length(g);
        m = (step(d, 0.3) - step(d, 0.15 + 0.06 * h.x)) * step(-0.75, cos(atan(g.y, g.x) * 2.0 + h.y * 6.283));
      }
      col = mix(col, pat > 2.5 ? vec3(0.04, 0.036, 0.032) : uTackT.rgb, m);
    }
    return mix(alb, col, uTackF.a);
  }
  // leather keeps its own light and dark (the baked leather is 0.053, the dark leather half of it)
  float tone = clamp(dot(c.rgb, vec3(0.3, 0.5, 0.2)) / 0.053, 0.5, 1.2);
  if (r.z > 0.62 || kind < 0.15) {
    if (uTackB.a < 0.5) return alb;
    // studs along every strap
    float stud = step(length(fract(r * 42.0) - 0.5), 0.33);
    return mix(uTackB.rgb * tone, uTackBM.rgb, stud * uTackBM.a);
  }
  if (uTackS.a < 0.5) return alb;
  // the pommel and the cantle are faced in the metal, with bosses on it
  float high = smoothstep(1.425, 1.45, r.y) * max(step(0.19, r.z), step(r.z, -0.09));
  float boss = step(length(fract(vec2(abs(r.x) + r.z, r.y) * 24.0) - 0.5), 0.3);
  return mix(uTackS.rgb * tone, uTackSM.rgb * (0.62 + 0.38 * boss), high * uTackSM.a);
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
uniform float uMark;
uniform vec2 uFade;
uniform sampler2D uSkinN;
uniform sampler2D uSkinM;
uniform vec2 uRelief;
varying vec2 vUv;
varying vec3 vRest;
${HORSE_LIGHT_GLSL}
${HORSE_SKIN_GLSL}
${HORSE_TACK_GLSL}
void main() {
  if (horseFaded(uFade)) discard;
  if (horseHole(vWorld) > horseGrain()) discard;
  vec4 skin = texture2D(uSkinM, vUv);
  float kind = vColor.a;
  float isHair = step(0.7, kind) * step(kind, 0.9);
  // a card of the mane or the tail is cut to its strands
  if (isHair > 0.5 && skin.a < 0.5) discard;
  vec3 N = normalize(vNormal);
  if (!gl_FrontFacing) N = -N;
  if (kind > 0.5) N = horseRelief(N, vWorld, vUv, texture2D(uSkinN, vUv).xyz, uRelief.x);
  vec3 alb = horseSkin(horseAlbedo(vColor, uCoat, uPoints, uWhite, uMark), vColor, skin, uPoints, uRelief.y);
  alb = coatMarks(alb, vColor, vRest, uCoat, uPoints);
  alb = tackPaint(alb, vColor, vRest);
  vec3 shine = vec3(0.0);
#ifdef HAIR_STRANDS
  // THE LONG HAIR'S STRANDS (V2-FINISH, the tail from behind): with the lens low and close the tail is at the foot of
  // every ride frame, and it read as one flat dark board with a comb's edge. Each finger's width of it is its own
  // strand, lighter or darker; the strands end at their own lengths, so the tip is ragged and not cut; and the sun
  // lies across them as a band (the light of hair: along a strand, not off a face). No texture; not on the phone.
  if (isHair > 0.5) {
    float c = vRest.x * 58.0 + vRest.z * 41.0;
    float ci = floor(c), cf = fract(c);
    float n = mix(fract(sin(ci * 12.9898) * 43758.5453), fract(sin((ci + 1.0) * 12.9898) * 43758.5453), cf * cf * (3.0 - 2.0 * cf));
    float fine = fract(sin(floor(c * 2.0) * 78.233) * 43758.5453);
    if (fine < smoothstep(0.62, 1.0, vColor.r) * 0.8) discard;
    alb *= 0.58 + 0.9 * n;
    vec3 dp1 = dFdx(vWorld), dp2 = dFdy(vWorld);
    vec3 Ng = normalize(cross(dp1, dp2));
    vec3 T = cross(dp2, Ng) * dFdx(vRest.y) + cross(Ng, dp1) * dFdy(vRest.y);
    T = normalize(T + vec3(0.0, 1e-6, 0.0));
    vec3 H = normalize(normalize(uCamPos - vWorld) + uSunDir);
    float th = dot(T, H) + (n - 0.5) * 0.3;
    float band = pow(max(0.0, 1.0 - th * th), 18.0);
    float lit = smoothstep(-0.35, 0.5, dot(N, uSunDir));
    shine = (min(alb * 2.4, vec3(0.45)) + vec3(0.030, 0.022, 0.014)) * uSunColor * (band * 0.3 * lit * cloudShadow(vWorld) * sunShadow(vWorld + N * 0.05, 0.5));
  }
#endif
  gl_FragColor = vec4(applyHaze(horseLight(alb, vColor, N, vWorld) + horseSheen(alb, vColor, N, vWorld) + shine, vWorld), 1.0);
}`;

const _qRest = new THREE.Quaternion();
const _tackCol = new THREE.Color();

/** The white of a marking: a warm off-white, linear. */
export const HORSE_WHITE = new THREE.Color(0.9, 0.88, 0.84);

/** `like`: a material whose coat, hair and light this one shares (another level of the same horse). */
function horseMaterial(coat: HorseCoat, like?: THREE.ShaderMaterial): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    ...BODY_STENCIL,
    uniforms: like
      ? { ...like.uniforms, uFade: { value: new THREE.Vector2(1, 0) } }
      : {
          ...globalUniforms(),
          uCoat: { value: new THREE.Color(coat.coat) },
          uPoints: { value: new THREE.Color(coat.points) },
          uWhite: { value: HORSE_WHITE },
          uMark: { value: whiteMark(coat.white ?? 0, 0.37) },
          uHair: { value: new THREE.Vector4() },
          uFade: { value: new THREE.Vector2(1, 0) },
          uSkinN: HORSE_SKIN.uSkinN,
          uSkinM: HORSE_SKIN.uSkinM,
          uRelief: { value: new THREE.Vector2(1.6, 1) },
          uTackS: { value: new THREE.Vector4() },
          uTackSM: { value: new THREE.Vector4() },
          uTackB: { value: new THREE.Vector4() },
          uTackBM: { value: new THREE.Vector4() },
          uTackF: { value: new THREE.Vector4() },
          uTackT: { value: new THREE.Vector4() },
        },
    vertexShader: HORSE_VERT,
    fragmentShader: HORSE_FRAG,
    // (the long hair's strands and band: not on the phone's tier; and a body built with no page, in a test, has none)
    defines: typeof location === 'undefined' || pickQuality().tier === 'phone' ? {} : { HAIR_STRANDS: '' },
    side: THREE.DoubleSide,
  });
}

/** A texture of one texel: what the body wears until its own are read (no relief, the coat's own tone, no shade). */
function plainTexture(r: number, g: number, b: number, a: number): THREE.DataTexture {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1, THREE.RGBAFormat);
  t.needsUpdate = true;
  return t;
}

/** The body's two textures, beside its files. */
export const HORSE_SKIN_FILES = ['horse-n.webp', 'horse-m.webp'];
/** The phone's relief, at half the size (the load budget, docs/FEEL.md): 17 MB less on the graphics side. */
export const HORSE_SKIN_PHONE_N = 'horse-n-1k.webp';

/** Read the body's textures and give them to a body (every level shares them). */
/**
 * The skin's two textures, one pair for every horse drawn (the bodies' and the herd's materials hold these very
 * uniforms): flat until loadHorseSkin has them.
 */
export const HORSE_SKIN: { uSkinN: { value: THREE.Texture }; uSkinM: { value: THREE.Texture } } = {
  uSkinN: { value: plainTexture(128, 128, 255, 255) },
  uSkinM: { value: plainTexture(128, 255, 0, 255) },
};
let _skin: Promise<void> | null = null;
/** Fetch the skin's textures, once (a browser's work: a test has no need of them). */
export function loadHorseSkin(base: string): Promise<void> {
  return (_skin ??= fetchHorseSkin(base));
}
function fetchHorseSkin(base: string): Promise<void> {
  // (decoded as a TextureLoader's image is uploaded: not premultiplied, no colour conversion; the decoded picture is
  // let go once it is on the card, the file's bytes kept to make it again, held-maps.ts)
  const one = (name: string): Promise<THREE.Texture> => fetchMap(base + 'horse/' + name).then(({ img, decode }) => {
    const t = new THREE.Texture(img);
    letGoOnceUploaded(t, decode);
    t.flipY = false;
    t.colorSpace = THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  });
  const files = pickQuality().tier === 'phone' ? [HORSE_SKIN_PHONE_N, HORSE_SKIN_FILES[1]] : HORSE_SKIN_FILES;
  return Promise.all(files.map(one)).then(([n, m]) => {
    HORSE_SKIN.uSkinN.value = n;
    HORSE_SKIN.uSkinM.value = m;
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

/** The horse's files, nearest level first (public/horse/, made by tools/horse/room/build.sh). */
export const HORSE_FILES = ['horse.glb', 'horse-mid.glb', 'horse-far.glb'];

let _files: Promise<HorseGlb[]> | null = null;
let _loaded: HorseGlb[] | null = null;
let _rig: GaitRig | null = null;
/** The body's three levels, fetched and read once for every horse in the game. The game waits for this as it starts. */
export function loadHorseFiles(): Promise<HorseGlb[]> {
  _files ??= Promise.all([
    ...HORSE_FILES.map(async (name) => {
      const res = await fetch(import.meta.env.BASE_URL + 'horse/' + name);
      if (!res.ok) throw new Error('no horse body ' + name + ' (' + res.status + ')');
      return parseHorseGlb(await unpacked(res));
    }),
    loadGaitSources(),
    loadHorseSkin(import.meta.env.BASE_URL),
  ]).then((all) => useHorseFiles(all.slice(0, HORSE_FILES.length) as HorseGlb[]));
  return _files;
}

/**
 * The gaits (order 2.8): the free motion library's strides (route C, chosen; tools/horse/motion/), fitted to the
 * gait table and written to public/horse/: the walk, trot, canter and gallop, in the gait table's order. Every horse
 * moves by them.
 */
export const GAIT_FILES = ['horse/walk.json', 'horse/trot.json', 'horse/canter.json', 'horse/gallop.json'] as const;
export const WALK_FILE = GAIT_FILES[0];
async function loadGaitSources(): Promise<void> {
  await Promise.all(
    GAIT_FILES.map(async (file, i) => {
      const res = await fetch(import.meta.env.BASE_URL + file);
      if (!res.ok) throw new Error('no ' + file + ' (' + res.status + ')');
      setGaitSource(i + 1, (await res.json()) as GaitSource);
    }),
  );
}
/** Hand the game the body's levels, already read (a test reads them from disk). */
export function useHorseFiles(files: HorseGlb[]): HorseGlb[] {
  _loaded = files;
  _rig = rigOf(files[0]);
  return files;
}
/** The body's levels, once the game has them. */
export function horseFiles(): HorseGlb[] {
  if (!_loaded) throw new Error('the horse\'s body is not loaded yet (loadHorseFiles)');
  return _loaded;
}
/** The rig every horse's stride is made on: the body's own (rigOf). */
export function horseRig(): GaitRig {
  if (!_rig) throw new Error('the horse\'s body is not loaded yet (loadHorseFiles)');
  return _rig;
}

/** A horse of his own skeleton: the rider's steed, a horse on the turntable. */
export async function loadHorseBody(engine: Engine | null, coat?: HorseCoat): Promise<HorseBody> {
  return new HorseBody(await loadHorseFiles(), engine, coat);
}
