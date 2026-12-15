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
import { G as GLOBALS } from '../gfx/globals.ts';
import type { BodyCoat } from './body-material.ts';
import { loadPeltMaps, peltDepth, peltMaterial, type PeltCoat, type PeltMaps } from './pelt-material.ts';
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
  /** how it carries its head when nothing has its eye, rad a neck bone (none: as its file has it) */
  carry?: number[];
  /**
   * the shoulder's glide: a fore leg's top joint slides fore and aft with its foot, as the blade it hangs from swings
   * over the ribs (the share of the foot's way it goes, and the most, m), and the most the trunk sinks into a stride, m
   */
  glide?: { share: number; most: number; sink: number };
  /** how big it is beside the kind it was made from (1: it is that kind) */
  size?: number;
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
  /** how far the jaw hangs open at a run, rad (a hunter pants: 0.16 unless said) */
  pant?: number;
  /** fallen on its side: how high its middle lies, m (none: a wolf's) */
  fallen?: number;
}

export const SHEEP: BeastKind = {
  name: 'sheep',
  gaits: [
    { speed: 0.9, stride: 0.78, duty: 0.64, down: [0.25, 0.75, 0, 0.5], lift: 0.045, bounce: 0.005, beats: 2, flex: 0 },
    { speed: 2.4, stride: 1.15, duty: 0.46, down: [0.5, 0, 0, 0.5], lift: 0.075, bounce: 0.014, beats: 2, flex: 0 },
    { speed: 6.0, stride: 1.6, duty: 0.3, down: [0.34, 0.46, 0, 0.1], lift: 0.13, bounce: 0.035, beats: 1, flex: 0.13 },
  ],
  comfort: 0.1,
  neck: ['neck1', 'neck2', 'head'],
  tail: ['tail1'],
  cannon: { follow: [0.85, 0.6], fold: [1.25, 0.55] },
  graze: [1.3, 0.5, -0.8],
  alert: [-0.2, -0.1, 0.12],
  tailRest: 0,
  tailRun: 0.25,
  earTurn: 0.2,
  earBack: 0.3,
  pant: 0.03,
};

export const WOLF: BeastKind = {
  name: 'wolf',
  gaits: [
    { speed: 1.3, stride: 0.92, duty: 0.62, down: [0.25, 0.75, 0, 0.5], lift: 0.05, bounce: 0.006, beats: 2, flex: 0 },
    { speed: 3.2, stride: 1.3, duty: 0.45, down: [0.5, 0, 0, 0.5], lift: 0.07, bounce: 0.012, beats: 2, flex: 0.03 },
    { speed: 9.0, stride: 3.0, duty: 0.2, down: [0.58, 0.48, 0, 0.1], lift: 0.16, bounce: 0.04, beats: 1, flex: 0.3 },
  ],
  comfort: 0.12,
  neck: ['neck1', 'neck2', 'head'],
  tail: ['tail1', 'tail2', 'tail3', 'tail4'],
  cannon: { follow: [0.8, 0.55], fold: [0.85, 0.6] },
  graze: [0.9, 0.4, 0.1],
  alert: [-0.42, -0.22, 0.34],
  carry: [0.2, 0.1, -0.2],
  glide: { share: 0.34, most: 0.09, sink: 0.06 },
  tailRest: 0,
  tailRun: 0.42,
  earTurn: 0.75,
  earBack: 0.9,
  lie: { drop: 0.4, fore: [-0.95, 1.5, 1.52], hind: [1.05, -1.3, 1.5], neck: [0.5, 0.05, -0.3], pitch: 0 },
  crouch: { drop: 0.15, blades: 0.045, neck: [0.5, 0.05, -0.38] },
};

/** The boar: all fore end on short fine legs. He trots stiffly, gallops in short bounds with his tail straight up, and roots with his snout. */
/**
 * The deer: a maral stag, long in the leg. He walks with his head carried a little forward of where he holds it to
 * look, trots high, and bounds away at a gallop the valley's life sets at 10.5 m/s. He reaches the grass by folding
 * his long neck down from its root.
 */
export const DEER: BeastKind = {
  name: 'deer',
  gaits: [
    { speed: 1.3, stride: 1.45, duty: 0.64, down: [0.25, 0.75, 0, 0.5], lift: 0.09, bounce: 0.008, beats: 2, flex: 0 },
    { speed: 3.6, stride: 2.2, duty: 0.44, down: [0.5, 0, 0, 0.5], lift: 0.16, bounce: 0.03, beats: 2, flex: 0.02 },
    { speed: 10.5, stride: 3.1, duty: 0.26, down: [0.58, 0.48, 0, 0.1], lift: 0.24, bounce: 0.03, beats: 1, flex: 0.14 },
  ],
  comfort: 0.18,
  neck: ['neck1', 'neck2', 'head'],
  tail: ['tail1', 'tail2'],
  cannon: { follow: [0.85, 0.6], fold: [1.2, 0.6] },
  graze: [1.9, 0.3, -1.15],
  alert: [-0.15, -0.08, 0.1],
  carry: [0.18, 0.08, -0.15],
  glide: { share: 0.3, most: 0.1, sink: 0.05 },
  tailRest: 0,
  tailRun: 0.3,
  earTurn: 0.6,
  earBack: 0.5,
  pant: 0.02,
  fallen: 0.3,
};

/**
 * The ibex: a goat of the crags, short in the leg and deep in the chest. He walks and trots as the deer does, in a
 * shorter stride, and goes off uphill at a bounding gallop the valley's life sets at 6.5 m/s. His horns sweep back
 * over his neck, so on the alert he lifts his head only a little.
 */
export const IBEX: BeastKind = {
  name: 'ibex',
  gaits: [
    { speed: 1.0, stride: 1.05, duty: 0.64, down: [0.25, 0.75, 0, 0.5], lift: 0.07, bounce: 0.006, beats: 2, flex: 0 },
    { speed: 2.8, stride: 1.55, duty: 0.46, down: [0.5, 0, 0, 0.5], lift: 0.12, bounce: 0.022, beats: 2, flex: 0.02 },
    { speed: 6.5, stride: 2.1, duty: 0.3, down: [0.58, 0.48, 0, 0.1], lift: 0.18, bounce: 0.03, beats: 1, flex: 0.12 },
  ],
  comfort: 0.14,
  neck: ['neck1', 'neck2', 'head'],
  tail: ['tail1', 'tail2'],
  cannon: { follow: [0.85, 0.6], fold: [1.2, 0.6] },
  graze: [1.4, 0.25, -0.7],
  alert: [-0.1, -0.05, 0.08],
  carry: [0.12, 0.06, -0.1],
  glide: { share: 0.3, most: 0.08, sink: 0.04 },
  tailRest: 0,
  tailRun: 0.6,
  earTurn: 0.6,
  earBack: 0.4,
  pant: 0.02,
  fallen: 0.3,
};

export const BOAR: BeastKind = {
  name: 'boar',
  gaits: [
    { speed: 1.2, stride: 0.86, duty: 0.62, down: [0.25, 0.75, 0, 0.5], lift: 0.05, bounce: 0.006, beats: 2, flex: 0 },
    { speed: 2.8, stride: 1.2, duty: 0.46, down: [0.5, 0, 0, 0.5], lift: 0.07, bounce: 0.014, beats: 2, flex: 0.02 },
    { speed: 7.2, stride: 2.1, duty: 0.26, down: [0.58, 0.48, 0, 0.1], lift: 0.13, bounce: 0.045, beats: 1, flex: 0.14 },
  ],
  comfort: 0.12,
  neck: ['neck1', 'neck2', 'head'],
  tail: ['tail1', 'tail2', 'tail3', 'tail4'],
  cannon: { follow: [0.85, 0.6], fold: [0.9, 0.55] },
  graze: [0.42, 0.3, 0.28],
  alert: [-0.2, -0.14, 0.1],
  carry: [0.05, 0.04, 0],
  glide: { share: 0.3, most: 0.08, sink: 0.05 },
  tailRest: 0,
  tailRun: 0.7,
  earTurn: 0.3,
  earBack: 0.5,
  lie: { drop: 0.34, fore: [-0.95, 1.5, 1.52], hind: [0.98, -1.2, 1.45], neck: [0.3, 0.1, -0.1], pitch: 0 },
  crouch: { drop: 0.07, blades: 0.02, neck: [0.34, 0.16, -0.1] },
  fallen: 0.2,
};

/**
 * The leopard: long and low on thick legs. He walks with his head carried level with his back and his tail in a long
 * low curve, bounds off his haunches, and stalks with his belly at the grass.
 */
export const LEOPARD: BeastKind = {
  name: 'leopard',
  gaits: [
    { speed: 1.3, stride: 0.9, duty: 0.66, down: [0.25, 0.75, 0, 0.5], lift: 0.045, bounce: 0.004, beats: 2, flex: 0 },
    { speed: 3.0, stride: 1.25, duty: 0.48, down: [0.5, 0, 0, 0.5], lift: 0.06, bounce: 0.01, beats: 2, flex: 0.04 },
    { speed: 8.6, stride: 2.4, duty: 0.22, down: [0.6, 0.48, 0, 0.12], lift: 0.14, bounce: 0.035, beats: 1, flex: 0.22 },
  ],
  comfort: 0.12,
  neck: ['neck1', 'neck2', 'head'],
  tail: ['tail1', 'tail2', 'tail3', 'tail4'],
  cannon: { follow: [0.8, 0.55], fold: [0.85, 0.6] },
  graze: [0.7, 0.35, 0.1],
  alert: [-0.3, -0.16, 0.22],
  carry: [0.1, 0.06, -0.1],
  glide: { share: 0.36, most: 0.09, sink: 0.07 },
  tailRest: 0,
  tailRun: 0.3,
  earTurn: 0.5,
  earBack: 0.9,
  lie: { drop: 0.36, fore: [-0.95, 1.5, 1.52], hind: [1.02, -1.25, 1.48], neck: [0.3, 0.05, -0.25], pitch: 0 },
  crouch: { drop: 0.17, blades: 0.05, neck: [0.42, 0.05, -0.34] },
};

/**
 * The coats a leopard wears, by an enemy's look. The points are the rings and spots; the white is under him, on his
 * chin and inside his legs; the warm is the buff along his back.
 */
export const LEOPARD_COATS: Record<string, PeltCoat> = {
  snow: { coat: 0xb9b09a, points: 0x1c1917, white: 0xe6e0d2, warm: 0xb89868 },
  white: { coat: 0xc9c5b9, points: 0x2c2926, white: 0xece8de, warm: 0xbfb08e },
  smoke: { coat: 0x86858a, points: 0x141317, white: 0xcfcdc6, warm: 0x8e826c },
  ghost: { coat: 0xb4c0d0, points: 0x3d4a62, white: 0xe4eaf0, warm: 0xa2b0c4 },
};

/**
 * The fleeces of a flock. The coat is the wool; the points are the bare head, the ears and the legs below the
 * fleece; the white is the wool's weathered tips along the back and the blaze down the nose; the warm is the
 * yellowed, soiled wool low on her and on the tail.
 */
export const SHEEP_COATS: Record<string, PeltCoat> = {
  cream: { coat: 0xcfc6ae, points: 0x2c2622, white: 0xece6d4, warm: 0xa89068 },
  rust: { coat: 0xc8bc9f, points: 0x6a4630, white: 0xe6dcc4, warm: 0xa0825a },
  russet: { coat: 0x8a6244, points: 0x2e1e16, white: 0xb08c66, warm: 0x70482c },
  black: { coat: 0x3a322d, points: 0x151211, white: 0x5c5148, warm: 0x4b3b2c },
};
/** A maral's summer coat: tawny or greyer; the points are the neck's mane, the legs' fronts and the muzzle; the white is the rump's patch and the belly. */
export const DEER_COATS: Record<string, PeltCoat> = {
  tawny: { coat: 0x86745a, points: 0x30251e, white: 0xd6c69e, warm: 0x96663e },
  grey: { coat: 0x857866, points: 0x2c2420, white: 0xd4c8a8, warm: 0x86684c },
};
/** A Siberian ibex's coat: brown or greyer; the points are the line down his back, his legs' fronts, his breast and his face; the white is his saddle, his belly and the backs of his thighs. */
export const IBEX_COATS: Record<string, PeltCoat> = {
  brown: { coat: 0x6c5540, points: 0x2a1d15, white: 0xdccfb2, warm: 0x7a5236 },
  grey: { coat: 0x73675a, points: 0x2c231b, white: 0xd8ceb8, warm: 0x76604a },
};
/** An ibex's coat by his own number. */
export function ibexCoat(seed: number): PeltCoat {
  return Math.abs(Math.sin(seed * 43.1 + 0.9) * 43758.5453) % 1 < 0.6 ? IBEX_COATS.brown : IBEX_COATS.grey;
}
/** A deer's coat by his own number. */
export function deerCoat(seed: number): PeltCoat {
  return Math.abs(Math.sin(seed * 57.3 + 1.7) * 43758.5453) % 1 < 0.6 ? DEER_COATS.tawny : DEER_COATS.grey;
}
/** A sheep's fleece by her own number: most of a flock is pale, with brown and black ones through it. */
export function sheepCoat(seed: number): PeltCoat {
  const r = Math.abs(Math.sin(seed * 91.7 + 3.1) * 43758.5453) % 1;
  return r < 0.46 ? SHEEP_COATS.cream : r < 0.7 ? SHEEP_COATS.rust : r < 0.88 ? SHEEP_COATS.russet : SHEEP_COATS.black;
}

/** The coats a boar wears, by an enemy's look. Dark bristle; the pale is the straw of its tips and the grizzle of the jowls. */
export const BOAR_COATS: Record<string, PeltCoat> = {
  brown: { coat: 0x5b4a3b, points: 0x1d1714, white: 0x9c8f78, warm: 0x7b5a3d },
  black: { coat: 0x39353a, points: 0x100f10, white: 0x7d7872, warm: 0x4d4038 },
  moss: { coat: 0x565640, points: 0x1c1e14, white: 0x9a9a78, warm: 0x6b6a3c },
};

/** The coats a wolf wears, by an enemy's look (src/game/data/enemies.ts). Quiet colours: the light makes them rich. */
export const WOLF_COATS: Record<string, PeltCoat> = {
  // (Gate 4, B6: the meadow's wolves had the sunlit grass's value and were read by their name plates; a grey wolf
  // reads by a dark saddle and back over a pale face, ruff and legs, so the coat is darker and its saddle near black,
  // and the pale and the legs' buff paler)
  grey: { coat: 0x62584a, points: 0x161310, white: 0xf0e9d8, warm: 0xc9a273 },
  yearling: { coat: 0x6a5f50, points: 0x1c1814, white: 0xf3ecdc, warm: 0xcda97c },
  dusk: { coat: 0x5f564d, points: 0x191513, white: 0xb3a892, warm: 0x7a5232 },
  silver: { coat: 0xb9b6ac, points: 0x55524f, white: 0xe9e5da, warm: 0xb4a184 },
  blue: { coat: 0x687388, points: 0x20263a, white: 0xc3cad6, warm: 0x5f6f8f },
  // the Forty's hounds, dead as the wights are: their pallor, no warmth left in the legs or ears, and their cold eye
  bone: { coat: 0x979f8c, points: 0x24231f, white: 0xcfd0bc, warm: 0x767e6c, glow: 0x7af0d0 },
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
  /** how big it is drawn (1 its file's own size) */
  scale?: number;
  /** below 0 the haunches sink and the forehand comes up (gathering to spring); above 0 it rears, nose up (a leap, a howl) */
  rear?: number;
  /** 0..1 the bite: the jaws open and the head goes out to it */
  act?: number;
  /** 0..1 lips drawn and ears flat */
  snarl?: number;
  /** 0..1 the stare before it springs: head up and level on what it looks at, ears up, haunches down, shoulders bunched */
  stare?: number;
  /** 0..1 the head thrown up to howl */
  howl?: number;
  /** off the ground: the legs reach out fore and aft and hold no footfall */
  air?: boolean;
  /** 0..1 fallen on its side */
  dead?: number;
}

/** What a furred body is made with besides its near file: its further levels (same skeleton) and its maps. */
export interface BeastMore {
  levels?: BodyFile[];
  maps?: PeltMaps | null;
}
/** how far the lens is when the middle and the far body take over, m (for a body of its file's own size) */
const LEVEL_AT = [16, 48];
const _geo = new WeakMap<BodyFile, THREE.BufferGeometry>();
/** A furred body's geometry: the hide's and the fur's texture places with the mask (skin-body.ts keeps one or the other). */
function peltGeometry(file: BodyFile): THREE.BufferGeometry {
  let geo = _geo.get(file);
  if (!geo) {
    const glb = file.glb;
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(glb.position, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(glb.normal, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(glb.uv!, 2));
    geo.setAttribute('uv2', new THREE.BufferAttribute(glb.uv2!, 2));
    geo.setAttribute('aColor', new THREE.BufferAttribute(glb.color, 4));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(glb.joints, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(glb.weights, 4));
    geo.setIndex(new THREE.BufferAttribute(glb.index, 1));
    _geo.set(file, geo);
  }
  return geo;
}
const _bare = new WeakMap<BodyFile, THREE.BufferGeometry>();
/**
 * The same geometry without its crown (a stag's antlers: the last `pelt.crown` triangles of its file, pack.mjs): a
 * hind's. It is the whole one's own buffers drawn short, so it costs no memory.
 */
function bareGeometry(file: BodyFile): THREE.BufferGeometry {
  let geo = _bare.get(file);
  if (!geo) {
    const whole = peltGeometry(file), crown = ((file.extras.pelt as { crown?: number } | undefined)?.crown ?? 0) * 3;
    geo = new THREE.BufferGeometry();
    for (const k of Object.keys(whole.attributes)) geo.setAttribute(k, whole.attributes[k]);
    geo.setIndex(whole.index);
    geo.setDrawRange(0, Math.max(0, file.glb.index.length - crown));
    _bare.set(file, geo);
  }
  return geo;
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
/** the bite and the howl: what each bone of the neck turns by, rad */
const BITE = [0.16, 0.06, -0.3];
const HOWL = [-0.42, -0.32, -0.42];
/**
 * gathered to spring: the head stays on what it will spring at as the forehand comes up. (Gate 4, B6: on a crouch
 * and the carry, the head stays forward at the shoulders' height with the muzzle level, a low wedge pointed at him,
 * where the crouch alone put it down in the grass nose first)
 */
const GATHER = [-0.35, -0.1, 0.23];
/**
 * The stare before the spring (Gate 4, B6: the gather's crouch sank a wolf below the grass tops, the same crouch it
 * circles in, and a reviewer saw no windup in about 25 bites): it stops with its head level over the grass,
 * turned on what it will spring at, ears up, its face to him; the body low behind the head,
 * the haunches sunk (`drop` m, the trunk pitched `pitch` rad nose up and taken `back` m over the hind feet), and the
 * shoulder blades bunched (`blades` m). (Second rerun: it stood tall on straight legs with its nose 15 degrees over
 * him, and read as a wolf standing. Now it is down on bent legs, the trunk level, the head carried out before the
 * shoulders at their height with the muzzle level, and `eyes` of the way up to his face is left to its eyes: the
 * grass round a wolf in its windup lies flat for a metre and a half, so low is seen.)
 */
const STARE = { neck: [0.2, 0.04, -0.18], drop: 0.13, pitch: 0.05, back: 0.08, blades: 0.05, eyes: 0.6 };
/**
 * A leap rears the trunk (`rise`): the neck gives it back, bone by bone, so the head goes out level at what it
 * springs at and does not go up with the forehand. (Gate 4, B6, second rerun: the leap threw the muzzle to the sky
 * with the jaws open, and a reviewer read each bite's last half second as a howl. A wolf that goes for him keeps
 * its head low and its eyes on him; one that throws its head back is calling.) They sum to the trunk's 0.85.
 */
const LEAP = [0.33, 0.2, 0.32];
/** fallen on its side: the trunk's height, its roll, and what each leg's bones are drawn up by (fore, hind), rad */
const DEAD = { y: 0.13, roll: 1.42, fore: [0.35, 0.25, 0.3], hind: [-0.3, 0.3, -0.25] };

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
  /** how far each fore leg's top joint has slid, m (left, right) */
  private glideAt = [0, 0];
  private seed: number;
  /** a furred body's levels, nearest first, and which is drawn */
  private levels: THREE.BufferGeometry[] = [];
  /** the levels with the kind's crown, and without it */
  private crowned: THREE.BufferGeometry[] = [];
  private bare: THREE.BufferGeometry[] = [];
  level = 0;
  /** triangles of each level */
  readonly counts: number[] = [];

  constructor(file: BodyFile, engine: Engine | null, kind: BeastKind, coat?: BodyCoat | PeltCoat, seed = 0, more: BeastMore = {}) {
    super(file, engine, coat);
    if (file.extras.pelt && file.glb.uv && file.glb.uv2) this.fur(file, engine, coat, more);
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

  /** A furred body: its own material and geometry in place of the plain ones, and its further levels. */
  private fur(file: BodyFile, engine: Engine | null, coat: BodyCoat | PeltCoat | undefined, more: BeastMore): void {
    const files = [file, ...(more.levels ?? []).filter((f) => f.glb.uv && f.glb.uv2 && f.glb.bones.length === file.glb.bones.length)];
    this.levels = this.crowned = files.map(peltGeometry);
    this.bare = files.map(bareGeometry);
    for (const f of files) this.counts.push(f.glb.index.length / 3);
    const mat = peltMaterial(coat ?? WOLF_COATS.grey, more.maps ?? null);
    for (const m of this.materials) m.dispose();
    // (the base made a plain body's material; this is the body's one material from here)
    const self = this as unknown as { material: THREE.ShaderMaterial; materials: THREE.ShaderMaterial[] };
    self.material = mat;
    self.materials = [mat];
    this.mesh.material = mat;
    this.mesh.geometry = this.levels[0];
    if (engine) {
      engine.removeShadow(this.mesh);
      engine.castShadow(this.mesh, peltDepth(), (proxy) => {
        proxy.geometry = this.mesh.geometry;
      });
    }
  }

  /** Whether it wears its kind's crown (a stag's antlers) or goes bare-headed (a hind): pose() draws it so from the next frame. */
  setCrown(on: boolean): void {
    if (this.crowned.length) this.levels = on ? this.crowned : this.bare;
  }

  /** The coat's colours (a furred body's four). */
  setCoat(coat: BodyCoat | PeltCoat): void {
    super.setCoat(coat);
    const warm = (coat as PeltCoat).warm, u = this.material.uniforms.uWarm;
    if (u && warm !== undefined) (u.value as THREE.Color).set(warm);
  }

  /** A flash of white over it (a blow landed), 0..1, and how much of it is there, 0..1 (it comes and goes as a dissolve). */
  show(flash: number, opacity: number): void {
    const u = this.material.uniforms;
    if (u.uTint) (u.uTint.value as THREE.Vector4).set(1, 1, 1, clamp(flash, 0, 1) * 0.7);
    if (u.uOpacity) u.uOpacity.value = clamp(opacity, 0, 1);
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
    const dead = clamp(o.dead ?? 0, 0, 1);
    const lie = K.lie ? clamp(o.lie ?? 0, 0, 1) * (1 - dead) : 0;
    const crouch = K.crouch ? clamp(o.crouch ?? 0, 0, 1) * (1 - lie) : 0;
    const S = o.scale ?? 1;
    const rear = clamp(o.rear ?? 0, -1, 1), sink = Math.max(0, -rear), rise = Math.max(0, rear);
    const act = clamp(o.act ?? 0, 0, 1), snarl = clamp(o.snarl ?? 0, 0, 1), howl = clamp(o.howl ?? 0, 0, 1);
    const stare = clamp(o.stare ?? 0, 0, 1) * (1 - lie) * (1 - dead);
    const air = !!o.air && dead < 0.5;
    if (this.levels.length > 1) {
      // the level by how far the lens is, held a little so it does not flutter at the line
      const d = Math.hypot(GLOBALS.uCamPos.value.x - o.x, GLOBALS.uCamPos.value.y - o.y, GLOBALS.uCamPos.value.z - o.z) / S;
      let lv = this.level;
      while (lv < this.levels.length - 1 && d > LEVEL_AT[lv] * 1.08) lv++;
      while (lv > 0 && d < LEVEL_AT[lv - 1] * 0.92) lv--;
      // the phone tier draws no body at its nearest level (the dense coat): the middle one is its nearest
      if (GLOBALS.uDetail.value < 0.5) lv = Math.max(lv, 1);
      if (lv !== this.level || this.mesh.geometry !== this.levels[lv]) {
        this.level = lv;
        this.mesh.geometry = this.levels[lv];
        if (this.material.uniforms.uShort) this.material.uniforms.uShort.value = lv === 0 ? 0 : lv === 1 ? 0.6 : 1;
      }
    }

    // ---- how it was moved
    let dist = 0;
    const fresh = !Number.isFinite(this.lastX) || Math.hypot(o.x - this.lastX, o.z - this.lastZ) > 3 * S;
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
    // (its stride is worked out at its file's own size: a small one strides as a small one does)
    const v = this.speed / S;
    const moving = v > 0.06 && lie < 0.5 && dead < 0.2 && !air;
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
    const lift = mix(G[lo].lift, G[hi].lift, k) * sstep(0, 0.5, g) * S;
    const bounceA = mix(G[lo].bounce, G[hi].bounce, k) * sstep(0.2, 1, g);
    const flexA = mix(G[lo].flex, G[hi].flex, k);
    const beats = G[this.pace].beats;
    const stride = this.strideAt(v) * S;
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
        const glide = K.glide && !L.hind ? Math.min(K.glide.most, (reach / S) * K.glide.share) : 0;
        need = Math.max(need, h - Math.sqrt(Math.max(0.01, most * most - (z0 + (reach / S) * SINK.reach - glide) ** 2)));
      }
      if (K.glide) need = Math.min(need, K.glide.sink);
    }
    this.sink += (Math.max(0, need) - this.sink) * damp(6, dt);
    const drop = lie * (K.lie?.drop ?? 0) + crouch * (K.crouch?.drop ?? 0) + this.sink * (1 - lie) + sink * 0.11 + stare * STARE.drop * (K.size ?? 1);
    const bounce = bounceA * Math.cos(ph * Math.PI * 2 * beats + 0.6);
    const gather = flexA * Math.sin(ph * Math.PI * 2 + 0.9);
    // the slope under it, fore to hind
    let slope = 0, mid = o.y;
    const fl = this.legs[0], hl = this.legs[2];
    if (ground) {
      const hf = ground(o.x + sy * fl.sz * S, o.z + cy * fl.sz * S), hh = ground(o.x + sy * hl.sz * S, o.z + cy * hl.sz * S);
      slope = Math.atan2(hf - hh, (fl.sz - hl.sz) * S);
      mid = hh + ((hf - hh) * -hl.sz) / (fl.sz - hl.sz);
      // (off the ground it is where it was put)
      if (air || o.y - mid > 0.3 * S) { mid = o.y; slope = 0; }
    }
    this.pitch += (slope - this.pitch) * (fresh ? 1 : damp(8, dt));
    const graze = clamp(o.graze ?? 0, 0, 1) * (1 - lie);
    const alert = clamp(o.alert ?? 0, 0, 1);
    this.root.position.set(o.x, mid, o.z);
    this.root.rotation.set(-this.pitch, o.yaw, 0, 'YXZ');
    this.root.scale.setScalar(S);
    const lean = clamp(-this.turn * v * 0.035, -0.3, 0.3);
    const root = B[this.iRoot], rr = this.rest[this.iRoot];
    // fallen: over on its side (which, by its seed), its trunk down on the ground
    const side = this.seed % 0.2 < 0.1 ? 1 : -1;
    const fall = dead * dead * (3 - 2 * dead);
    // (gathering, the trunk goes back over the hind feet on legs that stay planted: the forelegs reach out ahead, Gate 4 B6)
    root.position.set(rr.x, mix(rr.y - drop + bounce, (K.fallen ?? DEAD.y) * (K.size ?? 1), fall), rr.z + (act * 0.07 - sink * 0.1 - stare * STARE.back) * (K.size ?? 1));
    // gathering to spring the haunches sink and the forehand comes up; a leap or a howl rears him
    root.rotation.set(graze * 0.05 + gather * 0.25 + lie * (K.lie?.pitch ?? 0) - sink * 0.1 - stare * STARE.pitch - rise * 0.85, 0, lean + side * fall * DEAD.roll, 'YXZ');
    const bend = clamp(this.turn * 0.12, -0.25, 0.25);
    B[this.spine[0]].rotation.set(-gather, -bend, 0, 'YXZ');
    B[this.spine[1]].rotation.set(0, 0, 0);
    B[this.spine[2]].rotation.set(gather * 0.8, bend, 0, 'YXZ');
    // the shoulder blades: they stand above the back in a stalk, and each rises as its leg takes the weight
    this.blades.forEach((i, s) => {
      const r = this.rest[i], p = this.rest[this.spine[2]];
      const load = this.feet[s].down ? 1 : 0;
      B[i].position.set(r.x - p.x, r.y - p.y + (K.crouch?.blades ?? 0) * (crouch + lie * 0.7 + sink * 1.2 + stare * 1.1) + load * 0.008 * sstep(0.3, 1, g), r.z - p.z + this.glideAt[s] * 0.5);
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
      const easy = K.carry ? K.carry[i] * (1 - alert) * (1 - graze) * (1 - howl) * (1 - lie) * (1 - stare) : 0;
      const want = graze * K.graze[i] + alert * (1 - graze) * K.alert[i] + easy + cw + lw + act * BITE[i] + howl * HOWL[i] + sink * GATHER[i] + stare * STARE.neck[i] + fall * 0.12;
      // (the stare's head comes up at once: the eye takes the moment it rises)
      this.carry[i] += (want - this.carry[i]) * damp(6 + 14 * stare, dt);
      const share = i === n - 1 ? 0.4 : 0.6 / (n - 1);
      // (the leap's share is not eased with the carry: it goes with the trunk's rear, frame for frame, and the bite's
      // toss of the head, BITE's last, is held back in it; staring, the head stays level and the eyes go up to him)
      const level = rise * (LEAP[i] ?? 0) + (i === n - 1 ? -BITE[i] * act * Math.min(1, rise * 2.4) : 0);
      B[this.neck[i]].rotation.set(this.carry[i] + level + (i === 0 ? nod + crop : 0) - this.lookPitch * share * (1 - graze) * (1 - STARE.eyes * stare), this.lookYaw * share * (1 - graze * 0.7), 0, 'YXZ');
    }
    if (this.iJaw >= 0) B[this.iJaw].rotation.x = Math.max(graze * (0.1 + 0.1 * Math.sin(this.time * 9 + this.seed * 5)) + sstep(2.2, 3, g) * (K.pant ?? 0.16), act * 0.62, snarl * 0.2, howl * 0.34, fall * 0.22);
    // ears: toward what it looks at; flat back at a run; a flick now and then
    const flick = Math.max(0, Math.sin(this.time * 1.3 + this.seed * 40) - 0.93) * 6;
    this.ears.forEach((i, s) => {
      const side = s === 0 ? 1 : -1;
      // (staring, they stand up and forward, on him)
      const back = Math.max(sstep(2.2, 3, g), snarl, act, fall * 0.6) * K.earBack * (1 - stare) - stare * 0.2;
      B[i].rotation.set(back - alert * 0.12, clamp(this.lookYaw * 0.6, -0.9, 0.9) * K.earTurn + side * (flick * 0.5 - alert * 0.1), side * (alert * -0.12 + flick * 0.3), 'YXZ');
    });
    // the tail: carried out behind at a run, swinging with the stride
    const tailUp = K.tailRest + sstep(1.6, 3, g) * K.tailRun + alert * 0.1 - lie * 0.1 + snarl * 0.25 + rise * 0.3 + stare * 0.2;
    const wag = Math.sin(ph * Math.PI * 2 + 0.5) * 0.12 * sstep(0.3, 1.5, g) + Math.sin(this.time * 0.7 + this.seed * 3) * 0.04;
    this.tail.forEach((i, j) => B[i].rotation.set(-tailUp * (j === 0 ? 1 : 0.35), wag * (0.5 + j * 0.4) - bend * 0.5, 0, 'YXZ'));

    this.root.updateMatrixWorld(true);

    // ---- the feet: each comes down where it will be wanted, stays there, and leaves when its turn comes
    let stepping = 0;
    for (const F of this.feet) if (F.step >= 0) stepping++;
    for (let f = 0; f < 4; f++) {
      const L = this.legs[f], F = this.feet[f];
      // under it: where the sole rests when it stands
      const hx = o.x + (cy * L.sx + sy * L.sz) * S, hz = o.z + (-sy * L.sx + cy * L.sz) * S;
      if (air) {
        // off the ground: the fore legs reach out before it and the hind legs trail, and none holds a footfall
        const out = (L.hind ? -0.2 : 0.16) * S;
        F.x = hx + sy * out;
        F.z = hz + cy * out;
        F.y = o.y + (L.hind ? 0.05 : 0.16) * S;
        F.down = false;
        F.step = -1;
        F.w = 0.5;
        continue;
      }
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
        } else if (F.down && F.step < 0 && far > K.comfort * S && stepping === 0 && lie < 0.3 && dead < 0.1) {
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
          F.y = mix(F.fy, gy, e) + 0.03 * S * Math.sin(Math.PI * F.step);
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
      _v.set(F.x + sy * fz * S, F.y + fy * S, F.z + cy * fz * S).applyMatrix4(_m);
      this.short[f] = this.solve(L, _v.x, _v.y, _v.z, F.down || air ? 0 : F.w, lie, fall);
    }
    this.root.updateMatrixWorld(true);
  }

  /**
   * One leg, in the frame it hangs in at rest: the foot's joint to (tx, ty, tz).
   * w: how far through its swing (0 when planted). Returns how far it fell short, m.
   */
  private solve(L: Leg, tx: number, ty: number, tz: number, w: number, lie: number, fall = 0): number {
    const B = this.bones, K = this.kind;
    const h = L.hind ? 1 : 0;
    // the leg works in one plane; the splay swings that plane about the top pivot to hold the foot
    const G = K.glide && !L.hind ? K.glide : null;
    const gz = G ? clamp((tz - L.F[1]) * G.share, -G.most, G.most) * (1 - lie) * (1 - fall) : 0;
    const C1 = L.C[1] + gz;
    const ex = tx - L.cx, ey = ty - L.C[0];
    const splay = clamp(Math.atan2(ex, -ey) - L.splay0, -0.7, 0.7) * (1 - lie);
    const Ty = L.C[0] - Math.hypot(ex, ey), Tz = tz;
    // the cannon follows the leg's swing and folds in the air
    const legA = ang(Ty - L.C[0], Tz - C1);
    const fold = Math.sin(Math.PI * Math.min(1, w * 1.15)) * K.cannon.fold[h];
    let can = L.can0 + K.cannon.follow[h] * (legA - L.leg0) - fold;
    let ky = Ty + Math.cos(can) * L.c, kz = Tz - Math.sin(can) * L.c;
    let d = Math.hypot(ky - L.C[0], kz - C1);
    let short = 0;
    if (d > L.a + L.b) {
      // out of reach with the cannon so: stand it along the leg and try again
      can = legA;
      ky = Ty + Math.cos(can) * L.c;
      kz = Tz - Math.sin(can) * L.c;
      d = Math.hypot(ky - L.C[0], kz - C1);
      if (d > L.a + L.b) {
        short = d - (L.a + L.b);
        d = L.a + L.b;
      }
    }
    d = Math.max(d, Math.abs(L.a - L.b) + 1e-4);
    const line = ang(ky - L.C[0], kz - C1);
    const corner = Math.acos(clamp((L.a * L.a + d * d - L.b * L.b) / (2 * L.a * d), -1, 1));
    // the elbow lies behind the line from the shoulder to the knee; the stifle ahead of the line from hip to hock
    let up = L.hind ? line + corner : line - corner;
    const eyy = L.C[0] - Math.cos(up) * L.a, ezz = C1 + Math.sin(up) * L.a;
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
    if (fall > 0) {
      // fallen: the legs lie as they hang at rest, a little drawn up
      const P = L.hind ? DEAD.hind : DEAD.fore;
      up = mix(up, L.up0 + P[0], fall);
      midA = mix(midA, L.mid0 + P[1], fall);
      can = mix(can, L.can0 + P[2], fall);
      foot = mix(foot, P[2] + 0.3, fall);
    }
    const A0 = up - L.up0, A1 = midA - L.mid0, A2 = can - L.can0, A3 = foot;
    const bn = L.bones;
    if (G) {
      const pr = this.rest[L.parent], r = this.rest[bn[0]];
      B[bn[0]].position.z = r.z - pr.z + gz;
      this.glideAt[L.cx > 0 ? 0 : 1] = gz;
    }
    B[bn[0]].quaternion.setFromAxisAngle(Z, splay * (1 - fall)).multiply(_q.setFromAxisAngle(X, -A0));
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

/**
 * A kind at another size (its kin: tools/beasts/room/pack.mjs): its strides, its drops and its glide by the size, and
 * the speeds it changes gait at by the size's root (a smaller beast takes shorter, quicker strides).
 */
function sized(K: BeastKind, name: string, s: number): BeastKind {
  return {
    ...K, name, size: s, comfort: K.comfort * s,
    gaits: K.gaits.map((g) => ({ ...g, speed: g.speed * Math.sqrt(s), stride: g.stride * s, lift: g.lift * s, bounce: g.bounce * s })) as BeastKind['gaits'],
    lie: K.lie && { ...K.lie, drop: K.lie.drop * s },
    crouch: K.crouch && { ...K.crouch, drop: K.crouch.drop * s, blades: K.crouch.blades * s },
    glide: K.glide && { share: K.glide.share, most: K.glide.most * s, sink: K.glide.sink * s },
  };
}
const KINDS: Record<string, BeastKind> = { sheep: SHEEP, wolf: WOLF, 'wolf-yearling': sized(WOLF, 'wolf-yearling', 0.86), boar: BOAR, leopard: LEOPARD, deer: DEER, ibex: IBEX };

/** The kind a body's file is of, by the file's name. */
export function beastKind(name: string): BeastKind {
  const k = KINDS[name];
  if (!k) throw new Error('no kind of beast ' + name);
  return k;
}

/** What a beast's body is made from: its file, and a furred one's further levels and maps. */
export interface BeastFiles {
  kind: BeastKind;
  file: BodyFile;
  more: BeastMore;
}
const _beasts = new Map<string, Promise<BeastFiles>>();
/** A beast's files, fetched once: public/bodies/<name>.glb, and for a furred body its levels and public/bodies/<dir>/ maps. */
export function loadBeastFiles(name: string): Promise<BeastFiles> {
  let p = _beasts.get(name);
  if (!p) {
    p = loadBodyFile(name).then(async (file) => {
      const pelt = file.extras.pelt as { dir: string; fur?: string; levels?: string[] } | undefined;
      if (!pelt) return { kind: beastKind(name), file, more: {} };
      const [maps, ...levels] = await Promise.all([loadPeltMaps(`${import.meta.env.BASE_URL}bodies/`, pelt.dir, pelt.fur), ...(pelt.levels ?? []).map((n) => loadBodyFile(n))]);
      return { kind: beastKind(name), file, more: { maps, levels } };
    });
    _beasts.set(name, p);
    p.catch(() => _beasts.delete(name));
  }
  return p;
}
/** A body of a beast whose files are here. */
export function makeBeast(files: BeastFiles, engine: Engine | null, coat?: BodyCoat | PeltCoat, seed = 0): BeastBody {
  return new BeastBody(files.file, engine, files.kind, coat, seed, files.more);
}

/** A sheep or a wolf: public/bodies/<name>.glb. A sheep given no coat wears a fleece of the flock's by her number. */
export async function loadBeast(name: 'sheep' | 'wolf', engine: Engine | null, coat?: BodyCoat | PeltCoat | string, seed = 0): Promise<BeastBody> {
  // (a fleece may be asked for by its name: the boards do)
  const own = typeof coat === 'string' ? SHEEP_COATS[coat] ?? ((name as string) === 'ibex' ? IBEX_COATS[coat] : undefined) ?? DEER_COATS[coat] : coat;
  return makeBeast(await loadBeastFiles(name), engine, own ?? (name === 'sheep' ? sheepCoat(seed) : (name as string) === 'deer' ? deerCoat(seed) : (name as string) === 'ibex' ? ibexCoat(seed) : undefined), seed);
}
