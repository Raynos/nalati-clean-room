// People of the steppe, generated: the rider, the camp's folk, raiders, the
// restless dead, stone warriors, the Khan. One skinned body builder, dressed
// by a look table. The model faces +z, y up; the character's left is +x.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBuilder, col, paintMaterial } from '../gfx/materials.ts';
import type { Engine } from '../core/engine.ts';
import type { WeaponClass } from '../game/contract.ts';
import { BOW_CASE_TIES, Bow, type DeadHead, QUIVER_TIES, SCABBARD_TIES, bowCaseMesh, cloakMesh, deadHeadMesh, gearLook, quiverMesh, scabbardMesh, shieldMesh, slingMesh, weaponMesh } from './gear.ts';

export const BONE = {
  root: 0, hips: 1, spine: 2, chest: 3, neck: 4, head: 5,
  armL: 6, foreL: 7, handL: 8, armR: 9, foreR: 10, handR: 11,
  thighL: 12, shinL: 13, footL: 14, thighR: 15, shinR: 16, footR: 17,
} as const;
export const BONE_COUNT = 18;
/** One more bone, outside the animated set: the eyelids, squashed flat into the lash line until a blink lets them down. */
export const LID_BONE = 18;
export const LID_Y = 1.7122;
export const LID_OPEN = 0.03;
const PARENT = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 3, 9, 10, 1, 12, 13, 1, 15, 16];
/** Rest positions in model space. */
export const REST: Array<[number, number, number]> = [
  [0, 0, 0], [0, 0.98, 0], [0, 1.1, 0], [0, 1.27, 0], [0, 1.52, 0], [0, 1.6, 0.01],
  [0.2, 1.45, 0], [0.213, 1.18, 0], [0.225, 0.92, 0],
  [-0.2, 1.45, 0], [-0.213, 1.18, 0], [-0.225, 0.92, 0],
  [0.095, 0.93, 0], [0.1, 0.5, 0], [0.1, 0.09, 0],
  [-0.095, 0.93, 0], [-0.1, 0.5, 0], [-0.1, 0.09, 0],
];

export type HatKind = 'none' | 'kalpak' | 'fur' | 'helmet' | 'scarf' | 'cap' | 'crown' | 'hood';

export interface HumanLook {
  skin: number;
  hair: number;
  coat: number;
  trim: number;
  sash: number;
  trousers: number;
  boots: number;
  hat: HatKind;
  hatColor: number;
  hatTrim: number;
  /** 0 none, 1 short, 2 long. */
  beard?: number;
  /** Limb and torso thickness, 1 = average. */
  bulk?: number;
  /** Overall scale. */
  height?: number;
  /** Lamellar armour colour over the coat. */
  armor?: number;
  /** Glowing eyes (colour). */
  eyes?: number;
  /** Cloak colour. */
  cape?: number;
  /** Fur collar colour. */
  collar?: number;
  /** Carved from stone: flat-topped, heavy, no face detail. */
  stone?: boolean;
  /** A body made of weather (the Storm Walker). */
  storm?: boolean;
  /** See-through spirit. */
  ghost?: boolean;
  /** Coat hem: 0.5 = knee (default), higher = shorter. */
  hem?: number;
  /** A long braid down the back. */
  braid?: boolean;
  /** A tuft of owl feathers on the hat's crown (colour). */
  plume?: number;
}

const BASE: HumanLook = {
  skin: 0xc68a5e, hair: 0x1a1210, coat: 0x2f4a6e, trim: 0xd8a83a, sash: 0xa8281e, trousers: 0x3a2e28, boots: 0x3a2418,
  hat: 'fur', hatColor: 0x2f4a6e, hatTrim: 0x6a4a30,
};
const mk = (o: Partial<HumanLook>): HumanLook => ({ ...BASE, ...o });
/** The rider: a braid down the back and owl feathers in the hat, so the figure the camera follows is no one else. */
const hero = (o: Partial<HumanLook>): HumanLook => mk({ braid: true, plume: 0xf2ecdc, ...o });

export const LOOKS: Record<string, HumanLook> = {
  // the rider, by coat item
  coat_white: hero({ coat: 0xe8e0cc, trim: 0x8a2a1e, sash: 0x2f4a6e, hatColor: 0xe8e0cc, hatTrim: 0x7a5a3a }),
  coat_blue: hero({}),
  coat_brown: hero({ coat: 0x6a4428, trim: 0xd8c08a, sash: 0x2a5a4a, hatColor: 0x6a4428 }),
  coat_snow: hero({ coat: 0xf2f2f6, trim: 0x8ab4d8, sash: 0x3a5a8a, hatColor: 0xf2f2f6, hatTrim: 0xd8d8e0, collar: 0xe8e8ee }),
  coat_bronze: hero({ coat: 0x5a3a22, trim: 0xc89a58, sash: 0x7a1f1a, armor: 0xb88a4a, hatColor: 0x5a3a22 }),
  coat_gold: hero({ coat: 0x7a1a1a, trim: 0xffd060, sash: 0xffd060, armor: 0xe8b84a, hatColor: 0x7a1a1a, hatTrim: 0xffd060 }),
  // camp
  elder: mk({ coat: 0xe6dcc4, trim: 0x8a2a1e, sash: 0x8a2a1e, hat: 'kalpak', hatColor: 0xf0ead8, hatTrim: 0x1a1614, hair: 0xd8d8d8, beard: 2, skin: 0xb87a52, hem: 0.36 }),
  smith: mk({ coat: 0x4a3a30, trim: 0x2a2220, sash: 0x2a2220, hat: 'cap', hatColor: 0x2a2220, beard: 1, bulk: 1.22, skin: 0xb07048 }),
  healer: mk({ braid: true,  coat: 0x8a3a5a, trim: 0xe8d8a8, sash: 0xe8d8a8, hat: 'scarf', hatColor: 0xf4f0e6, hatTrim: 0xc8283a, bulk: 0.88, height: 0.94, hem: 0.2, skin: 0xd09a70 }),
  hunter: mk({ coat: 0x4a5a34, trim: 0x8a6a3a, sash: 0x3a2a1a, hatColor: 0x4a5a34, hatTrim: 0x9a5a2a, beard: 1 }),
  bard: mk({ coat: 0x8a2a4a, trim: 0xf0c85a, sash: 0x2a4a7a, hat: 'kalpak', hatColor: 0xf0ead8, hatTrim: 0x8a2a4a }),
  trader: mk({ coat: 0x2a6a5a, trim: 0xf0c85a, sash: 0xc85a1e, hat: 'cap', hatColor: 0xc85a1e, hatTrim: 0xf0c85a, bulk: 1.2, beard: 1 }),
  herder: mk({ coat: 0x7a5a3a, trim: 0x4a3626, sash: 0x4a6a8a, hatColor: 0x7a5a3a, hatTrim: 0x3a2a20 }),
  child: mk({ coat: 0xc8483a, trim: 0xf0d88a, sash: 0x2a4a7a, hat: 'cap', hatColor: 0x2a4a7a, hatTrim: 0xf0d88a, height: 0.68, bulk: 0.9, skin: 0xd8a078 }),
  kokpar: mk({ coat: 0x8a1f1a, trim: 0x1a1614, sash: 0x1a1614, hatColor: 0x1a1614, hatTrim: 0x4a3a30, bulk: 1.15, beard: 1 }),
  steward: mk({ coat: 0x3a3a5a, trim: 0xc8c8d8, sash: 0x8a2a1e, hat: 'kalpak', hatColor: 0xe8e4d8, hatTrim: 0x3a3a5a }),
  horsemaster: mk({ coat: 0x5a2a1a, trim: 0xd8a83a, sash: 0xd8a83a, hatColor: 0x5a2a1a, hatTrim: 0xb87a3a, beard: 1, bulk: 1.08 }),
  berkutchi: mk({ coat: 0x3a2a22, trim: 0xb8b0a0, sash: 0x6a1f1a, hatColor: 0x3a2a22, hatTrim: 0xc8c0b0, collar: 0xc8c0b0, hair: 0xb8b8b8, beard: 2 }),
  // raiders
  raider_brown: mk({ coat: 0x4a3426, trim: 0x2a1e18, sash: 0x6a1f1a, hatColor: 0x2a1e18, hatTrim: 0x5a4636, hair: 0x100c0a, beard: 1 }),
  raider_red: mk({ coat: 0x6a1a16, trim: 0x1a1412, sash: 0x1a1412, hatColor: 0x1a1412, hatTrim: 0x3a2a22, beard: 1 }),
  raider_black: mk({ coat: 0x1c1a1e, trim: 0x6a1a16, sash: 0x6a1a16, hat: 'hood', hatColor: 0x1c1a1e, hatTrim: 0x6a1a16 }),
  raider_dust: mk({ coat: 0x9a8260, trim: 0x4a3a2a, sash: 0x3a4a4a, hat: 'hood', hatColor: 0x9a8260, hatTrim: 0x4a3a2a }),
  raider_scar: mk({ coat: 0x3a2622, trim: 0xc8a050, sash: 0x8a1f1a, hat: 'helmet', hatColor: 0x6a6e76, hatTrim: 0x3a2622, armor: 0x5a5e66, bulk: 1.2, beard: 1 }),
  raider_wolfskin: mk({ coat: 0x4a4640, trim: 0xb8b4ac, sash: 0x2a2220, hatColor: 0x6a665e, hatTrim: 0xb8b4ac, collar: 0xb8b4ac, bulk: 1.15, beard: 1 }),
  // the dead
  wight_bone: mk({ skin: 0x9aa890, hair: 0x2a2a26, coat: 0x2e2a2a, trim: 0x5a5046, sash: 0x4a3a2a, trousers: 0x24201e, boots: 0x1e1a18, hat: 'helmet', hatColor: 0x5a5a56, hatTrim: 0x2e2a2a, armor: 0x4a4844, eyes: 0x7af0d0, bulk: 0.84 }),
  wight_gold: mk({ skin: 0xa8a888, hair: 0x2a2a26, coat: 0x3a2a1e, trim: 0xc8a050, sash: 0xc8a050, trousers: 0x24201e, boots: 0x1e1a18, hat: 'helmet', hatColor: 0xb8924a, hatTrim: 0x3a2a1e, armor: 0x9a7a3a, eyes: 0xffd060, bulk: 0.9 }),
  wight_crowned: mk({ skin: 0xb0b098, hair: 0x2a2a26, coat: 0x2a1a2a, trim: 0xe8c060, sash: 0xe8c060, trousers: 0x1e181e, boots: 0x1a1418, hat: 'crown', hatColor: 0xe8c060, hatTrim: 0x2a1a2a, armor: 0xb8964a, eyes: 0xff9a40, bulk: 1.0, height: 1.12 }),
  // stone warriors
  stone_grey: mk({ skin: 0x8a8c8e, hair: 0x7a7c7e, coat: 0x7c7e80, trim: 0x6a6c6e, sash: 0x66686a, trousers: 0x747678, boots: 0x6a6c6e, hat: 'none', hatColor: 0x7c7e80, hatTrim: 0x6a6c6e, eyes: 0xffb040, bulk: 1.42, stone: true, height: 1.18 }),
  stone_lichen: mk({ skin: 0x8a9080, hair: 0x7a8468, coat: 0x7a8468, trim: 0xa8a058, sash: 0x66705a, trousers: 0x70785e, boots: 0x666a58, hat: 'none', hatColor: 0x7a8468, hatTrim: 0x6a6c6e, eyes: 0xd8f060, bulk: 1.42, stone: true, height: 1.18 }),
  stone_moss: mk({ skin: 0x70806a, hair: 0x4a6a3a, coat: 0x5a7048, trim: 0x4a6a3a, sash: 0x4a5a3a, trousers: 0x5a6a4a, boots: 0x4a5a40, hat: 'none', hatColor: 0x5a7048, hatTrim: 0x4a6a3a, eyes: 0x8affa0, bulk: 1.5, stone: true, height: 1.3 }),
  stone_ember: mk({ skin: 0x5a5254, hair: 0x4a4244, coat: 0x4a4446, trim: 0xc85a28, sash: 0xc85a28, trousers: 0x443e40, boots: 0x3a3436, hat: 'none', hatColor: 0x4a4446, hatTrim: 0xc85a28, eyes: 0xff6a20, bulk: 1.55, stone: true, height: 1.5 }),
  // ghost riders
  ghost_pale: mk({ skin: 0xa8d8f0, hair: 0x88b8d8, coat: 0x6aa8d8, trim: 0xd8f4ff, sash: 0xd8f4ff, trousers: 0x5a90c0, boots: 0x4a80b0, hat: 'helmet', hatColor: 0x9ad0f0, hatTrim: 0x6aa8d8, eyes: 0xffffff, ghost: true, cape: 0x5a98c8 }),
  ghost_frost: mk({ skin: 0xd8f0ff, hair: 0xb8e0f8, coat: 0xa8d8f8, trim: 0xffffff, sash: 0xffffff, trousers: 0x8ac0e8, boots: 0x7ab0d8, hat: 'helmet', hatColor: 0xd0f0ff, hatTrim: 0xa8d8f8, eyes: 0xffffff, ghost: true, cape: 0x8ac8f0 }),
  ghost_void: mk({ skin: 0x6a5a9a, hair: 0x3a2a6a, coat: 0x3a2a6a, trim: 0xb89aff, sash: 0xb89aff, trousers: 0x2a1e5a, boots: 0x1e144a, hat: 'hood', hatColor: 0x2a1e5a, hatTrim: 0xb89aff, eyes: 0xff80ff, ghost: true, cape: 0x2a1e5a }),
  ghost_black: mk({ skin: 0x4a5a7a, hair: 0x1a2a4a, coat: 0x1a2440, trim: 0x7ab0ff, sash: 0x7ab0ff, trousers: 0x141c34, boots: 0x10182c, hat: 'crown', hatColor: 0x7ab0ff, hatTrim: 0x1a2440, eyes: 0xa0e0ff, ghost: true, cape: 0x141c34, bulk: 1.15, height: 1.15 }),
  // bosses
  guardian_gilded: mk({ skin: 0x8a9078, hair: 0x2a2a26, coat: 0x3a2a1a, trim: 0xe8c060, sash: 0xe8c060, trousers: 0x2a2018, boots: 0x9a7a3a, hat: 'helmet', hatColor: 0xd8a84a, hatTrim: 0x6a1a16, armor: 0xc89a48, eyes: 0xffc040, bulk: 1.5, height: 1.75 }),
  khan_gold: mk({ skin: 0xc8b070, hair: 0x1a1210, coat: 0x8a1a16, trim: 0xffd870, sash: 0xffd870, trousers: 0x5a1210, boots: 0xe8b84a, hat: 'crown', hatColor: 0xffd060, hatTrim: 0x8a1a16, armor: 0xf0c050, eyes: 0xfff0a0, bulk: 1.3, height: 1.45, cape: 0x7a1414, beard: 2 }),
  giant_storm: mk({ skin: 0x4a5670, hair: 0x2a3248, coat: 0x38425a, trim: 0x9ac8ff, sash: 0x9ac8ff, trousers: 0x2e3850, boots: 0x262e44, hat: 'none', hatColor: 0x38425a, hatTrim: 0x9ac8ff, eyes: 0xd8f0ff, bulk: 1.6, stone: true, storm: true, height: 8 }),
};

// ---------------------------------------------------------------- geometry

interface Ring {
  x: number;
  y: number;
  z: number;
  rx: number;
  rz: number;
  c: THREE.Color;
  bone: [number, number, number];
  em?: number;
  /** Radius multiplier by angle (0 = front): jaws, flat faces. */
  f?: (a: number) => number;
  /** Loose cloth, 0..1: how freely this ring hangs (see paintMaterial's cloth). */
  cl?: number;
}
/** Written to aData.x: 1 = not drawn in first person (everything but the arms). */
let fpHide = 1;
type Paint = (ri: number, k: number, a: number, r: Ring) => THREE.Color | undefined;
type BoneFn = (ri: number, k: number, a: number, r: Ring) => [number, number, number] | undefined;

/** A tube of horizontal rings ascending in y. a = 0 is the front (+z), a = pi/2 the left (+x). */
function tube(b: MeshBuilder, rings: Ring[], sides: number, capLo: boolean, capHi: boolean, paint?: Paint, boneFn?: BoneFn, a0 = 0, a1 = Math.PI * 2): void {
  const closed = a1 - a0 >= Math.PI * 2 - 1e-4;
  const n = closed ? sides : sides + 1;
  const starts: number[] = [];
  rings.forEach((r, ri) => {
    starts.push(b.count);
    // how fast the profile widens here: the normal tips up or down with it, so the form reads as round
    let lo = ri;
    let hi = ri;
    while (lo > 0 && Math.abs(r.y - rings[lo].y) < 0.018) lo--;
    while (hi < rings.length - 1 && Math.abs(rings[hi].y - r.y) < 0.018) hi++;
    const dy = rings[hi].y - rings[lo].y;
    const dr = (rings[hi].rx + rings[hi].rz - rings[lo].rx - rings[lo].rz) / 2;
    const ny = Math.abs(dy) < 1e-4 ? 0 : Math.max(-2.6, Math.min(2.6, -dr / dy));
    for (let k = 0; k < n; k++) {
      const a = a0 + ((a1 - a0) * k) / sides;
      const sa = Math.sin(a);
      const ca = Math.cos(a);
      const f = r.f ? r.f(a) : 1;
      const hx = sa / r.rx;
      const hz = ca / r.rz;
      const hl = Math.hypot(hx, hz) || 1;
      b.bone = boneFn?.(ri, k, a, r) ?? r.bone;
      b.vert(r.x + sa * r.rx * f, r.y, r.z + ca * r.rz * f, hx / hl, ny, hz / hl, paint?.(ri, k, a, r) ?? r.c, fpHide + (r.cl ?? 0), r.em ?? 0);
    }
  });
  const asc = rings[rings.length - 1].y >= rings[0].y;
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < sides; k++) {
      const k1 = closed ? (k + 1) % sides : k + 1;
      const p = starts[i] + k;
      const q = starts[i] + k1;
      const p2 = starts[i + 1] + k;
      const q2 = starts[i + 1] + k1;
      if (asc) {
        b.tri(p, q, p2);
        b.tri(q, q2, p2);
      } else {
        b.tri(q, p, p2);
        b.tri(q2, q, p2);
      }
    }
  }
  const cap = (ri: number, up: boolean): void => {
    const r = rings[ri];
    b.bone = r.bone;
    const c = b.vert(r.x, r.y + (up ? 1 : -1) * Math.min(r.rx, r.rz) * 0.35, r.z, 0, up ? 1 : -1, 0, r.c, fpHide + (r.cl ?? 0), r.em ?? 0);
    for (let k = 0; k < sides; k++) {
      const p = starts[ri] + k;
      const q = starts[ri] + ((k + 1) % n);
      if (up) b.tri(p, q, c);
      else b.tri(q, p, c);
    }
  };
  if (capLo) cap(0, false);
  if (capHi) cap(rings.length - 1, true);
}

/** A band of colour laid just proud of a tube's surface, centred on angle a. */
function stripe(b: MeshBuilder, rings: Ring[], a: number, da: number, c: THREE.Color, lift = 1.025): void {
  const asc = rings[rings.length - 1].y >= rings[0].y;
  let prev = -1;
  for (const r of rings) {
    b.bone = r.bone;
    const i0 = b.count;
    for (const aa of [a - da, a + da]) {
      const sa = Math.sin(aa);
      const ca = Math.cos(aa);
      b.vert(r.x + sa * r.rx * lift, r.y, r.z + ca * r.rz * lift, Math.sin(a), 0, Math.cos(a), c, fpHide + (r.cl ?? 0), r.em ?? 0);
    }
    if (prev >= 0) {
      if (asc) {
        b.tri(prev, prev + 1, i0);
        b.tri(prev + 1, i0 + 1, i0);
      } else {
        b.tri(prev + 1, prev, i0);
        b.tri(i0 + 1, prev + 1, i0);
      }
    }
    prev = i0;
  }
}

function box(b: MeshBuilder, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, c: THREE.Color, bone: number, em = 0, rx = 0): void {
  b.bone = [bone, bone, 0];
  b.push().translate(cx, cy, cz).rotate(rx, 0, 0);
  b.add(new THREE.BoxGeometry(sx, sy, sz), c, [fpHide, em]);
  b.pop();
}

const _ico = new THREE.IcosahedronGeometry(1, 1);
function blob(b: MeshBuilder, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, c: THREE.Color, bone: number, em = 0, rx = 0, ry = 0, rz = 0): void {
  b.bone = [bone, bone, 0];
  b.push().translate(cx, cy, cz).rotate(rx, ry, rz).scale(sx, sy, sz);
  b.add(_ico, c, [fpHide, em]);
  b.pop();
}

const gs = (x: number): number => Math.exp(-x * x);
const sm = (x: number): number => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};
/** How much the sides of the face draw in toward the chin (a bearded jaw is squarer). */
let headTaper = 0.12;
const HEAD_Z = 0.014;
const HEAD_S = 1.12;
/**
 * The head's surface at angle a (0 = front, pi/2 = the left ear) and height y: an egg with a face modelled into it
 * (sockets under a brow, cheekbones, the mound of the mouth, a chin). Features are set on this, never at fixed depths.
 */
function headAt(a: number, y: number, out: THREE.Vector3): THREE.Vector3 {
  const up = y >= 1.72;
  const t = Math.min(0.995, Math.abs(y - 1.72) / (up ? 0.115 : 0.155));
  const rx = 0.094 * HEAD_S * Math.sqrt(1 - t * t);
  const rz = rx * (up ? 1.15 : 1.15 + 0.06 * t);
  const zc = HEAD_Z + (y < 1.7 ? 0.03 * Math.pow((1.7 - y) / 0.128, 1.6) : -0.006 * sm((y - 1.74) / 0.08));
  const ca = Math.cos(a);
  const aa = Math.abs(Math.atan2(Math.sin(a), ca));
  const fr = Math.max(0, ca);
  let m = 1 - 0.05 * Math.pow(fr, 6) * sm((y - 1.6) / 0.03) * (1 - sm((y - 1.75) / 0.03));
  m -= 0.07 * (1 - ca) * (1 - sm((y - 1.63) / 0.05));
  m += 0.034 * gs((y - 1.729) / 0.011) * fr * fr;
  m -= 0.07 * gs((y - 1.704) / 0.012) * gs((aa - 0.36) / 0.19);
  m += 0.04 * gs((y - 1.672) / 0.02) * gs((aa - 0.78) / 0.3);
  m += 0.03 * gs((y - 1.636) / 0.018) * gs(aa / 0.42);
  m += 0.05 * gs((y - 1.592) / 0.014) * gs(aa / 0.5);
  m -= 0.025 * gs((y - 1.735) / 0.03) * gs((aa - 1.25) / 0.3);
  m -= headTaper * sm((1.675 - y) / 0.075) * Math.pow(Math.sin(a), 2) * (0.45 + 0.55 * fr);
  return out.set(Math.sin(a) * rx * m, y, zc + ca * rz * m);
}
const _h0 = new THREE.Vector3();
const _h1 = new THREE.Vector3();
const _h2 = new THREE.Vector3();
const _h3 = new THREE.Vector3();
const _h4 = new THREE.Vector3();
/** The outward normal of the head's surface there (into `out`). */
function headNormal(a: number, y: number, out: THREE.Vector3): THREE.Vector3 {
  headAt(a - 0.012, y, _h1);
  headAt(a + 0.012, y, _h2);
  headAt(a, Math.max(1.567, y - 0.003), _h3);
  headAt(a, Math.min(1.833, y + 0.003), _h4);
  return out.subVectors(_h2, _h1).cross(_h4.sub(_h3)).normalize();
}
const HEAD_Y = [1.568, 1.576, 1.586, 1.598, 1.611, 1.624, 1.636, 1.648, 1.66, 1.672, 1.684, 1.695, 1.704, 1.713, 1.722, 1.731, 1.741, 1.753, 1.767, 1.782, 1.797, 1.811, 1.822, 1.83];
const HEAD_N = 32;

export function buildHumanGeometry(L: HumanLook): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const k = L.bulk ?? 1;
  const B = BONE;
  const skin = col(L.skin);
  const hair = col(L.hair);
  const coat = col(L.coat);
  const coatD = col(L.coat, 0.82);
  const trim = col(L.trim);
  const sash = col(L.sash);
  const trous = col(L.trousers);
  const boots = col(L.boots);
  const armor = L.armor !== undefined ? col(L.armor) : null;
  const armorD = L.armor !== undefined ? col(L.armor, 0.72) : null;
  const S = 16;
  const stone = !!L.stone;

  // ---- legs and boots
  for (const s of [1, -1]) {
    const th = s > 0 ? B.thighL : B.thighR;
    const sh = s > 0 ? B.shinL : B.shinR;
    const ft = s > 0 ? B.footL : B.footR;
    const x = 0.1 * s;
    const leg: Ring[] = [
      { x, y: 0.06, z: 0, rx: 0.05 * k, rz: 0.058 * k, c: boots, bone: [sh, ft, 0.6] },
      { x, y: 0.14, z: 0, rx: 0.05 * k, rz: 0.055 * k, c: boots, bone: [sh, ft, 0.3] },
      { x, y: 0.3, z: -0.005, rx: 0.062 * k, rz: 0.068 * k, c: boots, bone: [sh, sh, 0] },
      { x, y: 0.405, z: -0.002, rx: 0.068 * k, rz: 0.072 * k, c: boots, bone: [sh, th, 0.08] },
      { x, y: 0.41, z: -0.002, rx: 0.07 * k, rz: 0.074 * k, c: L.stone ? boots : trim, bone: [sh, th, 0.08] },
      { x, y: 0.455, z: 0, rx: 0.072 * k, rz: 0.076 * k, c: L.stone ? boots : trim, bone: [sh, th, 0.15] },
      { x, y: 0.46, z: 0, rx: 0.064 * k, rz: 0.068 * k, c: trous, bone: [sh, th, 0.2] },
      { x, y: 0.51, z: 0.005, rx: 0.066 * k, rz: 0.07 * k, c: trous, bone: [sh, th, 0.5] },
      { x, y: 0.56, z: 0.005, rx: 0.07 * k, rz: 0.075 * k, c: trous, bone: [sh, th, 0.85] },
      { x, y: 0.74, z: 0, rx: 0.084 * k, rz: 0.09 * k, c: trous, bone: [th, th, 0] },
      { x: 0.097 * s, y: 0.9, z: 0, rx: 0.092 * k, rz: 0.1 * k, c: trous, bone: [th, B.hips, 0.35] },
      { x: 0.085 * s, y: 0.98, z: 0, rx: 0.09 * k, rz: 0.1 * k, c: trous, bone: [th, B.hips, 0.8] },
    ];
    tube(b, leg, 10, true, true);
    // a soft boot with an upturned toe
    blob(b, x, 0.042, 0.04, 0.05 * k, 0.042, 0.128, boots, ft);
    blob(b, x, 0.03, -0.03, 0.046 * k, 0.03, 0.05, col(L.boots, 0.8), ft);
    blob(b, x, 0.062, 0.158, 0.034 * k, 0.026, 0.05, boots, ft, 0, -0.6);
  }

  // ---- torso
  const tc = armor ?? coat;
  const tcD = armorD ?? coatD;
  const torso: Ring[] = [
    { x: 0, y: 0.9, z: 0, rx: 0.158 * k, rz: 0.118 * k, c: coat, bone: [B.hips, B.hips, 0] },
    { x: 0, y: 1.0, z: 0, rx: 0.158 * k, rz: 0.12 * k, c: coat, bone: [B.hips, B.spine, 0.25] },
    { x: 0, y: 1.035, z: 0, rx: 0.162 * k, rz: 0.126 * k, c: sash, bone: [B.hips, B.spine, 0.45] },
    { x: 0, y: 1.12, z: 0, rx: 0.158 * k, rz: 0.122 * k, c: sash, bone: [B.spine, B.chest, 0.15] },
    { x: 0, y: 1.125, z: 0, rx: 0.152 * k, rz: 0.114 * k, c: tcD, bone: [B.spine, B.chest, 0.2] },
    { x: 0, y: 1.2, z: 0.004, rx: 0.164 * k, rz: 0.122 * k, c: tc, bone: [B.spine, B.chest, 0.6] },
    { x: 0, y: 1.28, z: 0.008, rx: 0.178 * k, rz: 0.13 * k, c: armor ? tcD : tc, bone: [B.chest, B.chest, 0] },
    { x: 0, y: 1.37, z: 0.008, rx: 0.19 * k, rz: 0.134 * k, c: tc, bone: [B.chest, B.chest, 0] },
    { x: 0, y: 1.45, z: 0.002, rx: 0.166 * k, rz: 0.116 * k, c: armor ? tcD : tc, bone: [B.chest, B.chest, 0] },
    { x: 0, y: 1.5, z: 0, rx: 0.1 * k, rz: 0.085 * k, c: L.collar !== undefined ? col(L.collar) : trim, bone: [B.chest, B.neck, 0.3] },
    { x: 0, y: 1.535, z: 0.004, rx: 0.062 * k, rz: 0.064 * k, c: L.collar !== undefined ? col(L.collar) : trim, bone: [B.chest, B.neck, 0.6] },
    { x: 0, y: 1.54, z: 0.004, rx: 0.05, rz: 0.054, c: skin, bone: [B.neck, B.neck, 0] },
    { x: 0, y: 1.6, z: 0.008, rx: 0.048, rz: 0.052, c: skin, bone: [B.neck, B.head, 0.6] },
  ];
  tube(b, torso, S, true, false);
  if (!armor) stripe(b, torso.slice(4, 11), 0, 0.2, trim);
  if (L.collar !== undefined) {
    const cc = col(L.collar);
    tube(b, [
      { x: 0, y: 1.44, z: 0, rx: 0.17 * k, rz: 0.125 * k, c: cc, bone: [B.chest, B.chest, 0] },
      { x: 0, y: 1.5, z: 0, rx: 0.15 * k, rz: 0.12 * k, c: cc, bone: [B.chest, B.chest, 0] },
      { x: 0, y: 1.545, z: 0, rx: 0.095 * k, rz: 0.09 * k, c: col(L.collar, 0.85), bone: [B.chest, B.neck, 0.4] },
    ], S, false, false);
  }
  if (armor) {
    // pauldrons
    for (const s of [1, -1]) {
      const pb: [number, number, number] = [s > 0 ? B.armL : B.armR, B.chest, 0.4];
      tube(b, [
        { x: 0.212 * s * k, y: 1.37, z: 0, rx: 0.086 * k, rz: 0.094 * k, c: armorD!, bone: pb },
        { x: 0.208 * s * k, y: 1.45, z: 0, rx: 0.084 * k, rz: 0.09 * k, c: armor, bone: pb },
        { x: 0.19 * s * k, y: 1.5, z: 0, rx: 0.045 * k, rz: 0.055 * k, c: armor, bone: pb },
      ], 8, false, true);
    }
  }

  // ---- coat skirt: two halves, each riding its own thigh, split front and back. The cloth falls in folds that
  // deepen toward the hem, and the hem carries a broad band of ornament between two lines of piping
  const hem = L.hem ?? 0.5;
  const skirtTop = 1.05;
  const band = col(L.sash, 0.74);
  const coatV = col(L.coat, 0.52);
  const coatL = col(L.coat, 1.14);
  const skirtW = (y: number): number => Math.min(0.9, ((skirtTop - y) / (skirtTop - hem)) * 1.15);
  for (const s of [1, -1]) {
    const th = s > 0 ? B.thighL : B.thighR;
    const ys = [skirtTop, 0.93, 0.78, hem + 0.135, hem + 0.13, hem + 0.108, hem + 0.104, hem + 0.06, hem + 0.02, hem + 0.016, hem];
    const flare = [0.165, 0.185, 0.2, 0.211, 0.212, 0.214, 0.215, 0.218, 0.221, 0.222, 0.223];
    const fold = [0, 0.02, 0.042, 0.058, 0.058, 0.06, 0.06, 0.064, 0.068, 0.068, 0.068];
    const cs = [coat, coat, coatD, coat, trim, trim, band, band, band, trim, trim];
    // (no folds beside the front opening, where the piping runs)
    const wave = (a: number): number => Math.sin(a * 9 + s) * Math.min(1, Math.max(0, (Math.min(a, Math.PI * 2 - a) - 0.24) / 0.4));
    const rings: Ring[] = ys.map((y, i) => ({
      x: 0, y, z: 0, rx: flare[i] * k, rz: (flare[i] - 0.036) * k, c: cs[i],
      bone: [B.hips, th, skirtW(y)],
      f: stone ? undefined : (a: number): number => 1 + fold[i] * wave(a),
      cl: stone ? 0 : Math.pow(Math.max(0, (0.98 - y) / (0.98 - hem)), 1.5),
    }));
    const pleat: Paint = (ri, kk, a) => (stone ? undefined : ri === 7 ? (kk % 2 ? trim : undefined) : ri > 0 && ri < 4 ? (wave(a) < -0.4 ? coatV : wave(a) > 0.55 ? coatL : undefined) : undefined);
    tube(b, rings, 18, false, false, pleat, undefined, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI : Math.PI * 2);
    stripe(b, rings, s > 0 ? 0.11 : -0.11, 0.1, trim, 1.02);
  }
  if (!stone && !L.ghost) {
    // the sash is knotted over the left hip and its ends hang down the skirt
    const on = (y: number, a: number, lift: number): [number, number] => {
      const fl = y > 0.93 ? 0.165 + ((skirtTop - y) / 0.12) * 0.02 : y > 0.78 ? 0.185 + ((0.93 - y) / 0.15) * 0.015 : 0.2 + ((0.78 - y) / 0.3) * 0.012;
      return [Math.sin(a) * fl * k * lift, Math.cos(a) * (fl - 0.036) * k * lift];
    };
    const sashD = col(L.sash, 0.78);
    [[0.5, 0.3, 0.026], [0.74, 0.24, 0.022]].forEach(([a, len, w], ti) => {
      const n = 5;
      const rings: Ring[] = [];
      for (let i = 0; i <= n; i++) {
        const y = 1.07 - (i / n) * len;
        const [x, z] = on(y, a, 1.05 + i * 0.006);
        rings.push({ x, y, z, rx: w * (0.8 + (i / n) * 0.45), rz: 0.007, c: i === n ? trim : (i + ti) % 2 ? sashD : sash, bone: [B.hips, B.thighL, skirtW(y)], cl: Math.pow(i / n, 1.3) * 0.9 });
      }
      rings.reverse();
      tube(b, rings, 6, true, true);
    });
    const [kx, kz] = on(1.075, 0.62, 1.08);
    blob(b, kx, 1.078, kz, 0.036, 0.03, 0.026, sash, B.hips, 0, 0, 0.6);
    // a belt pouch and a knife on the right hip
    const [px, pz] = on(1.0, -1.15, 1.07);
    box(b, px, 0.985, pz, 0.03, 0.085, 0.07, col(0x4a3222), B.hips);
    box(b, px - 0.004, 1.012, pz, 0.036, 0.03, 0.074, col(0x3a2618), B.hips);
    const [nx, nz] = on(1.0, -0.62, 1.06);
    box(b, nx, 0.955, nz, 0.018, 0.16, 0.026, col(0x2e2018), B.hips, 0, 0.12);
    box(b, nx, 1.06, nz + 0.012, 0.016, 0.06, 0.02, col(0xd8c9a4), B.hips, 0, 0.12);
  }

  // ---- arms (the only part of the body seen in first person)
  fpHide = 0;
  for (const s of [1, -1]) {
    const up = s > 0 ? B.armL : B.armR;
    const fo = s > 0 ? B.foreL : B.foreR;
    const ha = s > 0 ? B.handL : B.handR;
    const arm: Ring[] = [
      { x: 0.226 * s, y: 0.915, z: 0, rx: 0.046 * k, rz: 0.05 * k, c: trim, bone: [fo, fo, 0] },
      { x: 0.225 * s, y: 0.955, z: 0, rx: 0.048 * k, rz: 0.052 * k, c: trim, bone: [fo, fo, 0] },
      { x: 0.225 * s, y: 0.96, z: 0, rx: 0.044 * k, rz: 0.048 * k, c: coatD, bone: [fo, fo, 0] },
      { x: 0.218 * s, y: 1.1, z: 0, rx: 0.05 * k, rz: 0.055 * k, c: coat, bone: [fo, up, 0.1] },
      { x: 0.214 * s, y: 1.18, z: -0.004, rx: 0.052 * k, rz: 0.056 * k, c: coatD, bone: [fo, up, 0.5] },
      { x: 0.21 * s, y: 1.26, z: 0, rx: 0.058 * k, rz: 0.062 * k, c: coat, bone: [up, up, 0] },
      { x: 0.2 * s, y: 1.38, z: 0, rx: 0.056 * k, rz: 0.065 * k, c: coat, bone: [up, B.chest, 0.2] },
      { x: 0.186 * s, y: 1.435, z: 0, rx: 0.046 * k, rz: 0.058 * k, c: coat, bone: [up, B.chest, 0.55] },
      { x: 0.172 * s, y: 1.468, z: 0, rx: 0.024 * k, rz: 0.042 * k, c: coat, bone: [up, B.chest, 0.7] },
    ];
    tube(b, arm, 10, false, true);
    // hand: a palm, four fingers a little curled toward it, the thumb forward and apart
    const hb2: [number, number, number] = [ha, ha, 0];
    const skinD = col(L.skin, 0.88);
    tube(b, [
      { x: 0.2285 * s, y: 0.858, z: 0.004, rx: 0.0125 * k, rz: 0.039 * k, c: skinD, bone: hb2 },
      { x: 0.229 * s, y: 0.868, z: 0.004, rx: 0.0165 * k, rz: 0.0415 * k, c: skin, bone: hb2 },
      { x: 0.228 * s, y: 0.893, z: 0.004, rx: 0.019 * k, rz: 0.04 * k, c: skin, bone: hb2 },
      { x: 0.227 * s, y: 0.918, z: 0.002, rx: 0.023 * k, rz: 0.033 * k, c: skin, bone: hb2 },
    ], 8, true, false);
    const fingers: Array<[number, number, number, number]> = [
      // z across the hand, knuckle height, length, thickness
      [0.0305, 0.866, 0.06, 0.0092],
      [0.0115, 0.862, 0.067, 0.0096],
      [-0.0075, 0.864, 0.062, 0.009],
      [-0.0255, 0.87, 0.049, 0.008],
    ];
    for (const [fzz, ky, len, r] of fingers) {
      const fx = (t: number): number => (0.2285 - 0.034 * t * t * len / 0.06) * s;
      tube(b, [
        { x: fx(1), y: ky - len, z: 0.004 + fzz * k * 0.96, rx: r * 0.72 * k, rz: r * 0.7 * k, c: skin, bone: hb2 },
        { x: fx(0.72), y: ky - len * 0.74, z: 0.004 + fzz * k * 0.98, rx: r * 0.92 * k, rz: r * 0.9 * k, c: skin, bone: hb2 },
        { x: fx(0.36), y: ky - len * 0.4, z: 0.004 + fzz * k, rx: r * k, rz: r * 0.96 * k, c: skin, bone: hb2 },
        { x: fx(0), y: ky + 0.006, z: 0.004 + fzz * k, rx: r * 1.08 * k, rz: r * k, c: skinD, bone: hb2 },
      ], 6, true, false);
    }
    tube(b, [
      { x: 0.2235 * s, y: 0.846, z: 0.062 * k, rx: 0.0078 * k, rz: 0.0078 * k, c: skin, bone: hb2 },
      { x: 0.2245 * s, y: 0.862, z: 0.057 * k, rx: 0.0102 * k, rz: 0.0102 * k, c: skin, bone: hb2 },
      { x: 0.226 * s, y: 0.882, z: 0.047 * k, rx: 0.0118 * k, rz: 0.0125 * k, c: skin, bone: hb2 },
      { x: 0.227 * s, y: 0.902, z: 0.032 * k, rx: 0.013 * k, rz: 0.015 * k, c: skinD, bone: hb2 },
    ], 6, true, false);
  }

  fpHide = 1;

  // ---- head
  const hz = HEAD_Z;
  const HS = HEAD_S;
  const hbn: [number, number, number] = [B.head, B.head, 0];
  // flesh and blood, or stone, bone-light and ghost-fire: only the living get colour in the cheeks and whites to the eyes
  const alive = !stone && L.eyes === undefined && !L.ghost;
  headTaper = stone ? 0.03 : L.beard || (L.bulk ?? 1) > 1.05 ? 0.06 : 0.13;
  const fz = hz + 0.115;
  {
    // gouache modelling painted in with the form: sockets and the turn under the jaw go down in value, cheeks warm
    const skinAt = (a: number, y: number): THREE.Color => {
      const ca = Math.cos(a);
      const aa = Math.abs(Math.atan2(Math.sin(a), ca));
      if (!stone && ((ca < 0.12 - 0.62 * sm((1.704 - y) / 0.05) && y > 1.6) || y > 1.769 - 0.014 * Math.abs(Math.sin(a)))) return hair;
      let f = y > 1.745 ? 0.88 : 1;
      f -= 0.2 * gs((y - 1.707) / 0.011) * gs((aa - 0.36) / 0.17);
      f -= 0.1 * gs((y - 1.653) / 0.007) * gs(aa / 0.13);
      f -= 0.12 * gs((y - 1.62) / 0.007) * gs(aa / 0.2);
      f -= 0.22 * (1 - sm((y - 1.582) / 0.034));
      f += 0.05 * gs((y - 1.74) / 0.012) * gs(aa / 0.5);
      const c = col(L.skin, f);
      if (alive) {
        const bl = 0.6 * gs((y - 1.664) / 0.017) * gs((aa - 0.62) / 0.26) + 0.3 * gs((y - 1.676) / 0.012) * gs(aa / 0.14);
        c.r *= 1 + 0.06 * bl;
        c.g *= 1 - 0.2 * bl;
        c.b *= 1 - 0.22 * bl;
      }
      return c;
    };
    b.bone = hbn;
    const P = new THREE.Vector3();
    const Nn = new THREE.Vector3();
    const starts: number[] = [];
    for (const y of HEAD_Y) {
      starts.push(b.count);
      for (let i = 0; i < HEAD_N; i++) {
        // finer toward the face
        const u = (i / HEAD_N) * Math.PI * 2;
        const a = u - 0.4 * Math.sin(u);
        headAt(a, y, P);
        headNormal(a, y, Nn);
        b.vert(P.x, P.y, P.z, Nn.x, Nn.y, Nn.z, skinAt(a, y), fpHide, 0);
      }
    }
    for (let r = 0; r < HEAD_Y.length - 1; r++) {
      for (let i = 0; i < HEAD_N; i++) {
        const i1 = (i + 1) % HEAD_N;
        b.tri(starts[r] + i, starts[r] + i1, starts[r + 1] + i);
        b.tri(starts[r] + i1, starts[r + 1] + i1, starts[r + 1] + i);
      }
    }
    const top = HEAD_Y.length - 1;
    const crown = b.vert(0, 1.838, hz - 0.006, 0, 1, 0, stone ? skin : hair, fpHide, 0);
    const under = b.vert(0, 1.562, hz + 0.03, 0, -1, 0, col(L.skin, 0.74), fpHide, 0);
    for (let i = 0; i < HEAD_N; i++) {
      const i1 = (i + 1) % HEAD_N;
      b.tri(starts[top] + i, starts[top] + i1, crown);
      b.tri(starts[0] + i1, starts[0] + i, under);
    }
  }
  const eyeC = L.eyes !== undefined ? col(L.eyes) : col(0x140e0c);
  const eyeEm = L.eyes !== undefined ? 1 : 0;
  {
    const E = new THREE.Vector3();
    const En = new THREE.Vector3();
    for (const s of [1, -1]) {
      const ea = 0.345 * s;
      headAt(ea, 1.704, E);
      headNormal(ea, 1.704, En);
      En.y = 0;
      En.normalize();
      if (alive) {
        // an eye: the white, a dark iris that nearly fills it, a point of light, and the lid's line over the top
        // tipped up at the outer corner
        const ex = E.x - En.x * 0.0035;
        const ez = E.z - En.z * 0.0035;
        blob(b, ex, 1.704, ez, 0.0162, 0.009, 0.0075, col(0xe6dfd2, 0.94), B.head, 0, 0, ea);
        blob(b, ex - 0.0012 * s + En.x * 0.0052, 1.7038, ez + En.z * 0.0052, 0.0066, 0.0074, 0.003, col(0x1c110b), B.head, 0, 0, ea);
        blob(b, ex - 0.0012 * s + 0.0022 + En.x * 0.0082, 1.7066, ez + En.z * 0.0082, 0.0017, 0.0017, 0.001, col(0xffffff), B.head, 0.6, 0, ea);
        blob(b, ex + En.x * 0.003, 1.7124, ez + En.z * 0.003, 0.0188, 0.0026, 0.0062, col(L.hair === 0xe8e4dc || L.hair > 0xb0b0b0 ? 0x3a2e28 : 0x120c0a), B.head, 0, 0, ea, 0.1 * s);
        b.bone = [LID_BONE, LID_BONE, 0];
        b.push().translate(ex + En.x * 0.0022, LID_Y - 0.0092, ez + En.z * 0.0022).rotate(0, ea, 0).scale(0.0172, 0.0098, 0.0082);
        b.add(_ico, col(L.skin, 0.9), [fpHide, 0]);
        b.pop();
        // the lower lid: a breath of shadow, so the white does not float
        blob(b, ex + En.x * 0.0026, 1.6958, ez + En.z * 0.0026, 0.015, 0.0015, 0.0055, col(L.skin, 0.66), B.head, 0, 0, ea, 0.04 * s);
      } else {
        blob(b, 0.04 * s, 1.704, E.z + 0.003, 0.0145, eyeEm ? 0.011 : 0.0072, 0.007, eyeC, B.head, eyeEm, 0, 0.3 * s);
      }
      if (!stone) {
        // brow: thick at the bridge, thinning as it arcs out and down
        headAt(0.3 * s, 1.7318, E);
        blob(b, E.x, 1.7318, E.z + 0.001, 0.0125, 0.0044, 0.006, hair, B.head, 0, 0, 0.3 * s, 0.02 * s);
        headAt(0.5 * s, 1.7302, E);
        blob(b, E.x, 1.7302, E.z + 0.001, 0.012, 0.0032, 0.0055, hair, B.head, 0, 0, 0.5 * s, -0.24 * s);
      }
      // ear, and the hollow of it (a scarf or a hood lies over them)
      if (L.hat !== 'scarf' && L.hat !== 'hood') {
        blob(b, 0.1 * HS * s, 1.684, hz - 0.004, 0.011, 0.028, 0.019, col(L.skin, 0.92), B.head);
        if (!stone) blob(b, 0.107 * HS * s, 1.686, hz - 0.001, 0.005, 0.017, 0.011, col(L.skin, 0.62), B.head);
      }
    }
  }
  {
    // nose: lofted from the bridge down to the tip and its wings, then turned under to the lip
    b.bone = hbn;
    const NP: Array<[number, number, number, number]> = [
      // y, half width, how far it stands off the face, value
      [1.726, 0.0085, 0.001, 1],
      [1.71, 0.0088, 0.0065, 1.03],
      [1.694, 0.0105, 0.0135, 1.04],
      [1.68, 0.0145, 0.0215, 1.02],
      [1.6705, 0.0172, 0.0262, 0.98],
      [1.664, 0.0165, 0.0235, 0.84],
      [1.6585, 0.011, 0.007, 0.7],
    ];
    const NS = 6;
    const T = new THREE.Vector3();
    const pts: THREE.Vector3[][] = NP.map(([y, w, d]) => {
      headAt(0, y, T);
      const row: THREE.Vector3[] = [];
      for (let j = 0; j <= NS; j++) {
        const th = (j / NS - 0.5) * Math.PI;
        // wings rounder than the ridge
        row.push(new THREE.Vector3(Math.sin(th) * w, y, T.z - 0.003 + (0.003 + d) * Math.pow(Math.cos(th), 0.8)));
      }
      return row;
    });
    const idx: number[][] = pts.map((row, r) => row.map((q, j) => {
      const up = pts[Math.max(0, r - 1)][j];
      const dn = pts[Math.min(pts.length - 1, r + 1)][j];
      const lf = row[Math.max(0, j - 1)];
      const rt = row[Math.min(NS, j + 1)];
      const n = new THREE.Vector3().subVectors(rt, lf).cross(new THREE.Vector3().subVectors(up, dn)).normalize();
      const c = col(L.skin, NP[r][3] * (j === 0 || j === NS ? 0.9 : 1));
      if (alive && r >= 3 && r <= 4) {
        c.g *= 0.93;
        c.b *= 0.92;
      }
      return b.vert(q.x, q.y, q.z, n.x, n.y, n.z, c, fpHide, 0);
    }));
    for (let r = 0; r < NP.length - 1; r++) {
      for (let j = 0; j < NS; j++) {
        b.tri(idx[r][j + 1], idx[r][j], idx[r + 1][j]);
        b.tri(idx[r + 1][j + 1], idx[r][j + 1], idx[r + 1][j]);
      }
    }
    if (!stone) {
      // nostrils, and a mouth: two lips and the line where they meet, its corners a little up
      for (const s of [1, -1]) blob(b, 0.0075 * s, 1.6625, pts[5][3].z - 0.0085, 0.0042, 0.0022, 0.004, col(L.skin, 0.4), B.head);
      headAt(0, 1.636, T);
      const lip = col(L.skin, 0.9);
      lip.g *= alive ? 0.74 : 0.9;
      lip.b *= alive ? 0.74 : 0.9;
      if (alive) {
        blob(b, 0, 1.6402, T.z + 0.0012, 0.0205, 0.0042, 0.006, col(L.skin, 0.8).lerp(lip, 0.8), B.head);
        blob(b, 0, 1.6312, T.z + 0.0006, 0.0158, 0.005, 0.0066, lip, B.head);
      }
      blob(b, 0, 1.636, T.z + 0.0042, 0.0195, 0.0013, 0.004, col(L.skin, 0.36), B.head);
      if (alive) for (const s of [1, -1]) blob(b, 0.0212 * s, 1.6378, T.z + 0.0002, 0.0036, 0.002, 0.004, col(L.skin, 0.5), B.head, 0, 0, 0.4 * s, 0.6 * s);
    }
  }
  if (L.beard) {
    const long = L.beard > 1;
    blob(b, 0, 1.59, hz + 0.088, 0.056, 0.04, 0.034, hair, B.head, 0, 0.1);
    if (long) blob(b, 0, 1.535, hz + 0.092, 0.03, 0.062, 0.024, hair, B.head, 0, 0.16);
    for (const s of [1, -1]) {
      b.bone = hbn;
      b.push().translate(0.022 * s, 1.639, hz + 0.113).rotate(0, 0.35 * s, -0.28 * s).scale(0.026, 0.008, 0.009);
      b.add(_ico, hair, [fpHide, 0]);
      b.pop();
    }
  }

  // ---- headgear
  const hc = col(L.hatColor);
  const ht = col(L.hatTrim);
  const hb: [number, number, number] = [B.head, B.head, 0];
  const hr = (y: number, rx: number, rz: number, c: THREE.Color, z = hz): Ring => ({ x: 0, y, z, rx: rx * HS, rz: rz * HS, c, bone: hb });
  switch (L.hat) {
    case 'kalpak':
      tube(b, [hr(1.752, 0.104, 0.118, ht), hr(1.8, 0.136, 0.148, ht), hr(1.802, 0.104, 0.116, hc), hr(1.9, 0.088, 0.098, hc), hr(1.975, 0.04, 0.045, hc)], 16, false, true);
      break;
    case 'fur':
    {
      // a borik: a thick roll of fur under a soft felt crown with a button, flaps of fur over ears and neck
      const htD = col(L.hatTrim, 0.74);
      const htL = col(L.hatTrim, 1.16);
      // tufts: the roll is not turned on a lathe, the pelt stands out in locks, light on top and dark between
      const lock = (seed: number) => (a: number): number => 1 + 0.035 * Math.sin(a * 11 + seed) + 0.02 * Math.sin(a * 23 + seed * 2.3);
      const fur = (y: number, rx: number, rz: number, c: THREE.Color, seed: number, z = hz): Ring => ({ ...hr(y, rx, rz, c, z), f: lock(seed) });
      const dapple: Paint = (ri, kk, _a, r) => (r.c === hc || r.c === hcD ? undefined : (kk * 7 + ri * 3) % 5 === 0 ? htD : (kk * 5 + ri) % 7 === 0 ? htL : undefined);
      const hcD = col(L.hatColor, 0.8);
      tube(b, [
        fur(1.716, 0.104, 0.118, htD, 0), fur(1.73, 0.126, 0.14, ht, 1.3), fur(1.756, 0.138, 0.152, htL, 2.1), fur(1.784, 0.134, 0.148, ht, 3.4), fur(1.806, 0.116, 0.13, htD, 4.2),
        hr(1.812, 0.102, 0.115, hcD), hr(1.85, 0.098, 0.11, hc), hr(1.888, 0.08, 0.09, hc), hr(1.914, 0.048, 0.054, hc), hr(1.926, 0.016, 0.018, hcD),
      ], 20, false, true, dapple);
      blob(b, 0, 1.938 * 1, hz, 0.02, 0.016, 0.02, ht, B.head);
      if (L.plume !== undefined) {
        // owl feathers stood in the button: pale, barred with brown, the tallest in the middle
        const pc = col(L.plume);
        const pd = col(0x6a4a30);
        [[0, 0.25, 0.04], [0.5, 0.2, 0.4], [-0.5, 0.2, -0.34], [0.2, 0.17, -0.12]].forEach(([yaw, len, tilt], fi) => {
          const back = fi === 3 ? 0.03 : 0;
          const at = (f: number, w: number, h: number, c: THREE.Color, lift: number): void => {
            b.bone = hb;
            b.push().translate(Math.sin(tilt) * len * f, 1.935 + len * f * Math.cos(tilt), hz - back - 0.02 * f * f + lift).rotate(-0.1, yaw, -tilt).scale(w, h, 0.005);
            b.add(_ico, c, [fpHide, 0]);
            b.pop();
          };
          // a slim blade, pale to a dark tip, on a dark quill
          at(0.54, 0.017, len * 0.48, pc, 0);
          at(0.93, 0.011, len * 0.1, pd, 0.001);
          at(0.1, 0.005, len * 0.12, pd, 0);
        });
      }
      // ear and neck flaps: wide under the roll, drawn in toward the collar
      tube(b, [
        fur(1.585, 0.092, 0.098, htD, 5, hz - 0.016), fur(1.62, 0.108, 0.114, ht, 6, hz - 0.013), fur(1.675, 0.114, 0.124, ht, 7, hz - 0.01), fur(1.735, 0.112, 0.126, htD, 8, hz - 0.006),
      ], 14, false, false, dapple, undefined, Math.PI * 0.42, Math.PI * 1.58);
      break;
    }
    case 'helmet':
      tube(b, [hr(1.735, 0.103, 0.117, ht), hr(1.752, 0.108, 0.122, hc), hr(1.82, 0.094, 0.106, hc), hr(1.885, 0.055, 0.062, hc), hr(1.92, 0.016, 0.016, hc), hr(2.0, 0.008, 0.008, ht)], 16, false, true);
      tube(b, [hr(1.56, 0.118, 0.12, col(L.hatColor, 0.7), hz - 0.012), hr(1.65, 0.11, 0.12, col(L.hatColor, 0.8), hz - 0.008), hr(1.745, 0.105, 0.12, col(L.hatColor, 0.7), hz - 0.004)], 10, false, false, undefined, undefined, Math.PI * 0.38, Math.PI * 1.62);
      break;
    case 'scarf':
      tube(b, [hr(1.735, 0.104, 0.118, hc), hr(1.78, 0.118, 0.13, ht), hr(1.782, 0.118, 0.13, hc), hr(1.85, 0.1, 0.112, hc), hr(1.89, 0.045, 0.05, hc)], 16, false, true);
      tube(b, [
        { x: 0, y: 1.42, z: -0.01, rx: 0.2 * k, rz: 0.15 * k, c: hc, bone: [B.chest, B.chest, 0] },
        { x: 0, y: 1.52, z: -0.006, rx: 0.14, rz: 0.125, c: hc, bone: [B.chest, B.head, 0.5] },
        hr(1.64, 0.11, 0.12, hc, hz - 0.01), hr(1.745, 0.106, 0.122, hc, hz - 0.006),
      ], 8, false, false, undefined, undefined, Math.PI * 0.3, Math.PI * 1.7);
      break;
    case 'cap':
      tube(b, [hr(1.755, 0.098, 0.112, ht), hr(1.785, 0.094, 0.108, hc), hr(1.83, 0.07, 0.08, hc), hr(1.85, 0.02, 0.024, hc)], 16, false, true);
      break;
    case 'crown': {
      tube(b, [hr(1.735, 0.104, 0.118, hc), hr(1.8, 0.1, 0.112, hc), hr(1.9, 0.07, 0.078, hc), hr(2.02, 0.03, 0.032, hc), hr(2.16, 0.006, 0.006, ht)], 16, false, true);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        box(b, Math.sin(a) * 0.105 * HS, 1.83, hz + Math.cos(a) * 0.118 * HS, 0.022, 0.13, 0.022, hc, B.head, 0.4);
      }
      tube(b, [hr(1.56, 0.118, 0.12, col(L.hatColor, 0.7), hz - 0.012), hr(1.745, 0.105, 0.12, col(L.hatColor, 0.8), hz - 0.004)], 10, false, false, undefined, undefined, Math.PI * 0.38, Math.PI * 1.62);
      break;
    }
    case 'hood': {
      // a raider's hood: a cowl over the crown and a wrap drawn up over the nose, the eyes looking out between
      // (it was a sack with a flat skin-coloured plate and two slots stuck on the front)
      const veil = (a: number): number => 1 + 0.17 * Math.pow(Math.max(0, Math.cos(a)), 4);
      const veilTop = (a: number): number => 1 + 0.075 * Math.pow(Math.max(0, Math.cos(a)), 4);
      const brow = (a: number): number => 1 + 0.045 * Math.pow(Math.max(0, Math.cos(a)), 2);
      tube(b, [
        { x: 0, y: 1.44, z: -0.01, rx: 0.19 * k, rz: 0.14 * k, c: hc, bone: [B.chest, B.chest, 0] },
        { x: 0, y: 1.53, z: 0, rx: 0.125, rz: 0.12, c: hc, bone: [B.chest, B.head, 0.5] },
        hr(1.6, 0.108, 0.125, ht), hr(1.602, 0.108, 0.125, hc),
        { ...hr(1.642, 0.11, 0.127, hc), f: veil }, { ...hr(1.676, 0.111, 0.128, hc), f: veil },
        { ...hr(1.688, 0.11, 0.126, ht), f: veilTop }, { ...hr(1.692, 0.106, 0.121, ht), f: veilTop },
      ], 16, false, false);
      tube(b, [hr(1.686, 0.111, 0.128, hc), hr(1.736, 0.112, 0.128, hc)], 12, false, false, undefined, undefined, 0.76, Math.PI * 2 - 0.76);
      tube(b, [{ ...hr(1.727, 0.109, 0.125, ht), f: brow }, { ...hr(1.731, 0.113, 0.13, ht), f: brow }, { ...hr(1.745, 0.113, 0.13, hc), f: brow }, hr(1.79, 0.1, 0.116, hc), hr(1.845, 0.05, 0.06, hc)], 16, false, true);
      break;
    }
    default:
      if (stone) tube(b, [hr(1.74, 0.1, 0.114, hc), hr(1.83, 0.1, 0.112, hc)], 8, false, true);
  }

  // ---- a long braid down the back, bound at the end
  if (L.braid) {
    const back = (y: number): number => (y > 1.56 ? 0.112 : y > 1.5 ? 0.098 : y > 1.44 ? 0.104 + ((1.5 - y) / 0.06) * 0.022 : y > 1.36 ? 0.134 : y > 1.2 ? 0.138 - ((1.36 - y) / 0.16) * 0.008 : 0.13) * (y > 1.5 ? 1 : k);
    const rings: Ring[] = [];
    const n = 15;
    const hairL = col(L.hair, 1.5);
    for (let i = 0; i <= n; i++) {
      const y = 1.19 + (i / n) * 0.44;
      const plait = i % 2 ? 1 : 0.72;
      const taper = 0.75 + (i / n) * 0.35;
      const tie = i === 1 || i === 2;
      rings.push({
        x: 0.004 * Math.sin(i * 1.57), y, z: -back(y) - 0.012 - (i === 0 ? 0.004 : 0), rx: (tie ? 0.014 : 0.021 * plait * taper) * (i === 0 ? 0.6 : 1), rz: (tie ? 0.013 : 0.017 * plait * taper) * (i === 0 ? 0.6 : 1),
        c: tie ? sash : i % 2 ? hairL : hair,
        bone: y > 1.54 ? [B.head, B.neck, 0.5] : y > 1.46 ? [B.chest, B.neck, 0.4] : y > 1.27 ? [B.chest, B.chest, 0] : [B.chest, B.spine, 0.6],
        cl: Math.pow(1 - i / n, 1.4) * 0.75,
      });
    }
    tube(b, rings, 7, true, true);
  }

  // ---- cloak
  if (L.cape !== undefined) {
    const cc = col(L.cape);
    const ccD = col(L.cape, 0.75);
    const ys = [1.47, 1.3, 1.05, 0.8, 0.52, 0.32];
    const ws = [0.17, 0.2, 0.23, 0.26, 0.29, 0.3];
    const rings: Ring[] = ys.map((y, i) => ({ x: 0, y, z: -0.02 - i * 0.012, rx: ws[i] * k, rz: (0.135 + i * 0.012) * k, c: i % 2 ? ccD : cc, bone: i < 2 ? [B.chest, B.chest, 0] : i < 4 ? [B.chest, B.hips, (i - 1) / 3] : [B.hips, B.hips, 0] }));
    tube(b, rings, 6, false, false, undefined, undefined, Math.PI * 0.55, Math.PI * 1.45);
  }
  return b.build(true);
}

// ---------------------------------------------------------------- the figure

const _geo = new Map<string, THREE.BufferGeometry>();
// What he carries when it is not in his hand, as a steppe rider carried it (fitted to the rider built in
// Blender: his sash is at 1.0 to 1.04 m, his hips 0.15 m to a side, his arm hangs at 0.2 to 0.25 m):
//  - the sabre in its scabbard, slung from the sash on his left hip, the hilt forward of his hand for a draw
//    across the body, the point down and back; an axe hangs there by its head;
//  - the bow in its case (a saadak) behind that hip: the lower limb in the case, the grip and the upper limb
//    standing up behind his left arm;
//  - the quiver at his right hip, behind his hand, its mouth up and a little back.
// Nothing is on his back but a spear or a javelin. Places are in the hips' own frame (the joint is at 0.98 m).
/** where the sabre's sling hangs from the sash, and the sabre's grip from there */
const SABRE_HANG = new THREE.Vector3(0.166, 0.03, 0.03);
const SABRE_AT = new THREE.Vector3(0.0005, 0.033, 0.086);
const SABRE_TURN = new THREE.Euler(2.3, 0.1, 0);
/** where the bow case hangs from, and the bow's grip from there: the bow nearly upright, leaning back and in */
const CASE_HANG = new THREE.Vector3(0.172, 0.03, -0.085);
const BOW_AT = new THREE.Vector3(0.028, 0.07, -0.045);
// the bow stands on its lower limb, its flat against his side and its string to the back: it leans back
// (0.35 rad) and its top in toward his shoulder (0.1 rad)
const BOW_TURN = new THREE.Euler(-(Math.PI / 2 + 0.35), 0, 0.1, 'ZYX');
/** where the quiver hangs from, and its foot from there: it leans back (0.3 rad), its flat against his side */
const QUIVER_HANG = new THREE.Vector3(-0.172, 0.03, -0.08);
const QUIVER_AT = new THREE.Vector3(-0.03, -0.33, 0.085);
const QUIVER_TURN = new THREE.Euler(-0.3, Math.PI / 2, 0);
// In the saddle each turns about where it hangs (rad): the scabbard's point lifts and swings out to lie along
// the horse's flank; the bow case and the quiver tip forward to lie along his thigh, as they were carried
// mounted, the bow's upper limb low behind him.
const SABRE_RIDE = { lift: 0.32, out: 0.28 };
const CASE_RIDE = { tip: 0.62, out: 0.06 };
const QUIVER_RIDE = { tip: 0.55, out: 0.06 };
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

export interface HumanGear {
  melee?: { cls: WeaponClass; look?: string };
  ranged?: { cls: WeaponClass; look?: string };
  shield?: boolean;
  lance?: boolean;
  /** what a kind of the dead wears over its helm (gear.ts deadHeadMesh) */
  head?: DeadHead;
  /** a long cloak from the shoulders (the Host's riders) */
  cloak?: boolean;
}

export class Human {
  /** Place and turn this. */
  readonly root = new THREE.Group();
  readonly mesh: THREE.SkinnedMesh;
  readonly bones: THREE.Bone[] = [];
  /** The eyelids: scale.y from LID_OPEN (open) to 1 (shut). */
  readonly lid = new THREE.Bone();
  readonly material: THREE.ShaderMaterial;
  readonly look: HumanLook;
  readonly scale: number;
  /** Grip points. */
  readonly gripR = new THREE.Group();
  readonly gripL = new THREE.Group();
  private back = new THREE.Group();
  private hipSide = new THREE.Group();
  private hipCase = new THREE.Group();
  private hipQuiver = new THREE.Group();
  private scabbard: THREE.Mesh | null = null;
  private bowCase: THREE.Mesh | null = null;
  private slings: THREE.Mesh[] = [];
  private meleeMesh: THREE.Mesh | null = null;
  private rangedMesh: THREE.Mesh | null = null;
  bow: Bow | null = null;
  /** Hide everything carried (first person draws its own hands). */
  setGearVisible(v: boolean): void {
    this.gripR.visible = this.gripL.visible = this.back.visible = this.hipSide.visible = this.hipCase.visible = this.hipQuiver.visible = v;
    if (this.shield) this.shield.visible = v;
  }
  private quiver: THREE.Mesh | null = null;
  private shield: THREE.Mesh | null = null;
  private headGear: THREE.Mesh | null = null;
  private cloak: THREE.Mesh | null = null;
  meleeClass: WeaponClass | null = null;
  rangedClass: WeaponClass | null = null;
  /** Which weapon is in the hands: 'melee', 'ranged' or 'none' (all stowed). */
  inHand: 'melee' | 'ranged' | 'none' = 'none';
  private engine: Engine | null;
  private shadowed: THREE.Mesh[] = [];

  constructor(lookKey: string | HumanLook, engine: Engine | null = null) {
    const look = typeof lookKey === 'string' ? (LOOKS[lookKey] ?? LOOKS.coat_blue) : lookKey;
    this.look = look;
    this.engine = engine;
    const key = typeof lookKey === 'string' ? lookKey : JSON.stringify(lookKey);
    let geo = _geo.get(key);
    if (!geo) {
      geo = buildHumanGeometry(look);
      _geo.set(key, geo);
    }
    this.material = paintMaterial({ skinned: true, cloth: !look.stone, doubleSide: true, nearFade: true, storm: !!look.storm, wrap: look.stone ? 0.05 : 0.2, sheen: look.ghost ? 0.9 : 0.22, brush: look.stone ? 0.3 : 0.12, brushScale: look.stone ? 2.5 : 0.9, emissive: 3.2, transparent: !!look.ghost, gloss: look.armor !== undefined ? 0.3 : 0 });
    if (look.ghost) {
      this.material.uniforms.uOpacity.value = 0.62;
      this.material.depthWrite = true;
    }
    for (let i = 0; i < BONE_COUNT; i++) {
      const bone = new THREE.Bone();
      bone.rotation.order = 'YXZ';
      const p = PARENT[i];
      const r = REST[i];
      if (p >= 0) bone.position.set(r[0] - REST[p][0], r[1] - REST[p][1], r[2] - REST[p][2]);
      this.bones.push(bone);
      if (p >= 0) this.bones[p].add(bone);
    }
    this.lid.position.set(0, LID_Y - REST[BONE.head][1], 0);
    this.bones[BONE.head].add(this.lid);
    this.bones.push(this.lid);
    this.mesh = new THREE.SkinnedMesh(geo, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.add(this.bones[0]);
    this.mesh.bind(new THREE.Skeleton(this.bones));
    // after the bind: the lids are modelled shut, and open by being squashed
    this.lid.scale.y = LID_OPEN;
    this.scale = look.height ?? 1;
    this.root.scale.setScalar(this.scale);
    this.root.add(this.mesh);
    this.gripR.position.set(0, -0.075, 0.012);
    this.gripL.position.set(0, -0.075, 0.012);
    this.bones[BONE.handR].add(this.gripR);
    this.bones[BONE.handL].add(this.gripL);
    this.back.position.set(0, 0.06, -0.15);
    this.bones[BONE.chest].add(this.back);
    this.hipSide.position.copy(SABRE_HANG);
    this.bones[BONE.hips].add(this.hipSide);
    this.hipCase.position.copy(CASE_HANG);
    this.bones[BONE.hips].add(this.hipCase);
    this.hipQuiver.position.copy(QUIVER_HANG);
    this.bones[BONE.hips].add(this.hipQuiver);
    if (engine) engine.castShadow(this.mesh, skinnedDepth());
  }

  private shadow(m: THREE.Mesh): void {
    // (on the phone what he carries casts none: a sabre's shadow is under a texel of its map there, and each is a
    // draw of its own, four for the player alone; the load lane, the phone's draw budget)
    if (!this.engine || this.engine.quality?.tier === 'phone') return;
    this.engine.castShadow(m);
    this.shadowed.push(m);
  }

  setGear(g: HumanGear): void {
    for (const m of [this.meleeMesh, this.rangedMesh, this.quiver, this.shield, this.scabbard, this.bowCase, this.headGear, this.cloak, ...this.slings]) m?.removeFromParent();
    this.headGear = this.cloak = null;
    this.bow?.group.removeFromParent();
    for (const m of this.shadowed) this.engine?.removeShadow(m);
    this.shadowed.length = 0;
    for (const m of this.slings) m.geometry.dispose();
    this.scabbard?.geometry.dispose();
    this.bowCase?.geometry.dispose();
    this.quiver?.geometry.dispose();
    this.meleeMesh = this.rangedMesh = this.quiver = this.shield = this.scabbard = this.bowCase = null;
    this.slings.length = 0;
    this.bow = null;
    this.meleeClass = g.melee?.cls ?? null;
    this.rangedClass = g.ranged?.cls ?? null;
    /**
     * a thing's slings: from its ties (in its own frame, as it hangs) up to the sash it hangs from. They are put into
     * the thing's own mesh (one material): a scabbard, a quiver and a bow case were six draws with their slings, three
     * now (the load lane, the phone's draw budget). Called before the thing is given its shadow, which shares its mesh.
     */
    const sling = (group: THREE.Group, thing: THREE.Mesh, ties: ReadonlyArray<THREE.Vector3>, to: Array<[number, number, number]>): void => {
      thing.updateMatrix();
      const m = slingMesh(ties.map((t, i) => [t.clone().applyMatrix4(thing.matrix), new THREE.Vector3(to[i][0], to[i][1], to[i][2]).sub(group.position)]));
      m.geometry.applyMatrix4(thing.matrix.clone().invert());
      const one = mergeGeometries([thing.geometry, m.geometry]);
      if (one) {
        one.computeBoundingSphere();
        thing.geometry.dispose();
        m.geometry.dispose();
        thing.geometry = one;
        return;
      }
      m.geometry.applyMatrix4(thing.matrix);
      group.add(m);
      this.slings.push(m);
      this.shadow(m);
    };
    if (g.melee) {
      this.meleeMesh = weaponMesh(g.melee.cls, g.melee.look, g.lance);
      this.shadow(this.meleeMesh);
      if (g.melee.cls === 'sabre') {
        // the scabbard stays at the hip, slung from the sash at the hip and behind it
        this.scabbard = scabbardMesh(gearLook(g.melee.look));
        this.scabbard.position.copy(SABRE_AT);
        this.scabbard.rotation.copy(SABRE_TURN);
        this.hipSide.add(this.scabbard);
        sling(this.hipSide, this.scabbard, SCABBARD_TIES, [[0.158, 0.045, 0.05], [0.15, 0.045, -0.06]]);
        this.shadow(this.scabbard);
      }
    }
    if (g.ranged?.cls === 'bow') {
      this.bow = new Bow(gearLook(g.ranged.look));
      this.quiver = quiverMesh(gearLook(g.ranged.look));
      this.quiver.position.copy(QUIVER_AT);
      this.quiver.rotation.copy(QUIVER_TURN);
      this.hipQuiver.add(this.quiver);
      sling(this.hipQuiver, this.quiver, QUIVER_TIES, [[-0.158, 0.045, -0.02], [-0.125, 0.045, -0.105]]);
      this.shadow(this.quiver);
      this.bowCase = bowCaseMesh(gearLook(g.ranged.look));
      this.bowCase.position.copy(BOW_AT);
      this.bowCase.rotation.copy(BOW_TURN);
      this.hipCase.add(this.bowCase);
      sling(this.hipCase, this.bowCase, BOW_CASE_TIES, [[0.158, 0.045, -0.02], [0.125, 0.045, -0.105]]);
      this.shadow(this.bowCase);
    } else if (g.ranged?.cls === 'javelin') {
      this.rangedMesh = weaponMesh('javelin', g.ranged.look);
      this.shadow(this.rangedMesh);
    }
    // (Gate 4, B5) the dead by kind: a hood, a horsetail or a crown over the helm, a long cloak on a rider of the Host
    // (one draw each, rigid on the head or the chest; the built body takes them with the rest of his gear)
    if (g.head) {
      this.headGear = deadHeadMesh(g.head);
      this.bones[BONE.head].add(this.headGear);
      this.shadow(this.headGear);
    }
    if (g.cloak) {
      this.cloak = cloakMesh();
      this.bones[BONE.chest].add(this.cloak);
      this.shadow(this.cloak);
    }
    if (g.shield) {
      this.shield = shieldMesh(0.42, 0x8a6a2a, 0xe8c060);
      this.shield.rotation.set(0, Math.PI / 2, 0);
      this.shield.position.set(0.07, 0.06, 0.02);
      this.bones[BONE.foreL].add(this.shield);
    }
    const hand = this.inHand;
    this.inHand = 'none';
    this.hold(hand, true);
  }

  /** Draw or stow. Weapons not in hand hang at the hip or across the back. */
  hold(what: 'melee' | 'ranged' | 'none', force = false): void {
    if (what === this.inHand && !force) return;
    this.inHand = what;
    const m = this.meleeMesh;
    if (m) {
      if (what === 'melee') {
        this.gripR.add(m);
        m.position.set(0, 0, 0);
        m.rotation.set(this.meleeClass === 'spear' ? 0 : 0.5, 0, 0);
      } else if (this.meleeClass === 'spear') {
        this.back.add(m);
        m.position.set(0.05, 0.1, -0.03);
        m.rotation.set(0, 0, 2.7);
      } else if (this.meleeClass === 'axe') {
        // an axe hangs by its head from the sash, the haft down and back
        this.hipSide.add(m);
        m.position.set(0.03, -0.42, -0.385);
        m.rotation.set(-0.85, 0, 0);
      } else {
        this.hipSide.add(m);
        m.position.copy(SABRE_AT);
        m.rotation.copy(SABRE_TURN);
      }
    }
    if (this.bow) {
      const g = this.bow.group;
      if (what === 'ranged') {
        this.gripL.add(g);
        g.position.set(0, 0, 0);
        g.rotation.set(0, 0, 0);
      } else {
        this.hipCase.add(g);
        g.position.copy(BOW_AT);
        g.rotation.copy(BOW_TURN);
        this.bow.setDraw(0);
        this.bow.arrow.visible = false;
      }
    }
    const j = this.rangedMesh;
    if (j) {
      if (what === 'ranged') {
        this.gripR.add(j);
        j.position.set(0, 0, 0);
        j.rotation.set(0, 0, 0);
      } else {
        this.back.add(j);
        j.position.set(-0.06, 0.05, -0.03);
        j.rotation.set(0, 0, -2.75);
      }
    }
  }

  /**
   * In the saddle (k 1; 0 on foot) what hangs at his hip swings out to lie along the horse's side and not in it.
   * His animator says so each frame.
   */
  rideGear(k: number): void {
    this.hipSide.rotation.set(SABRE_RIDE.lift * k, -SABRE_RIDE.out * k, 0);
    this.hipCase.rotation.set(-CASE_RIDE.tip * k, 0, CASE_RIDE.out * k);
    this.hipQuiver.rotation.set(-QUIVER_RIDE.tip * k, 0, -QUIVER_RIDE.out * k);
  }

  /** Hit flash 0..1 and tint. */
  flash(v: number): void {
    (this.material.uniforms.uTint.value as THREE.Vector4).w = v;
  }
  setOpacity(a: number): void {
    this.material.uniforms.uOpacity.value = a;
    this.material.transparent = a < 0.999 || !!this.look.ghost;
  }

  /** World position of a bone (after the scene graph has updated). */
  bonePos(i: number, out: THREE.Vector3): THREE.Vector3 {
    return out.setFromMatrixPosition(this.bones[i].matrixWorld);
  }

  dispose(): void {
    this.engine?.removeShadow(this.mesh);
    for (const m of this.shadowed) this.engine?.removeShadow(m);
    this.root.removeFromParent();
    this.material.dispose();
  }
}
