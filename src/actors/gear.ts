// Weapons and carried gear: sabre, spear, axe, recurve bow, javelin, quiver,
// shield. Rigid painted meshes that hang off a humanoid's hand or back.
//
// Axes (in the hand bone's frame, arm hanging down): -y runs down the forearm
// to the fingers, +z is forward out of the fist. Blades and hafts held in the
// fist run along +z; spears and javelins lie along the forearm (-y forward).

import * as THREE from 'three';
import { MeshBuilder, col, paintMaterial } from '../gfx/materials.ts';
import type { WeaponClass } from '../game/contract.ts';

let _mat: THREE.ShaderMaterial | null = null;
let _glow: THREE.ShaderMaterial | null = null;
/** Shared material for all steel, wood and leather. */
export function gearMaterial(): THREE.ShaderMaterial {
  if (!_mat) _mat = paintMaterial({ wrap: 0.1, sheen: 0.3, gloss: 0.35, brush: 0.08, doubleSide: true, emissive: 2.5, nearFade: true });
  return _mat;
}
/** Spectral gear (ghost riders, the Khan's gold). */
export function glowGearMaterial(): THREE.ShaderMaterial {
  if (!_glow) _glow = paintMaterial({ wrap: 0.3, sheen: 0.6, gloss: 0.5, brush: 0.05, doubleSide: true, emissive: 2.5, transparent: true });
  return _glow;
}

export interface GearLook {
  metal: number;
  wood: number;
  wrap: number; // grip / binding
  accent: number; // tassel, fletching
  /** 0..1 emissive on the metal (legendary weapons). */
  glow?: number;
}

const LOOKS: Record<string, Partial<GearLook>> = {
  sabre_iron: { metal: 0xaab0b8 },
  sabre_steel: { metal: 0xd6dde6, wrap: 0x2a3a5a },
  sabre_damask: { metal: 0xb8c4d8, wrap: 0x6a1f2a, accent: 0xd8a83a },
  sabre_silver: { metal: 0xeef2f8, wrap: 0x30303a, accent: 0xc8d4e8, glow: 0.25 },
  sabre_bronze: { metal: 0xc89a58, wrap: 0x3a2a1a },
  sabre_dawn: { metal: 0xffe2a0, wrap: 0x8a2a1a, accent: 0xffc040, glow: 0.8 },
  spear_iron: { metal: 0xaab0b8 },
  spear_ash: { metal: 0xd0d6de, wood: 0xb89a6a },
  spear_red: { metal: 0xd6dde6, wood: 0x6a2a20, accent: 0xc8281e },
  spear_ghost: { metal: 0xbfe8ff, wood: 0x3a4a5a, accent: 0x9adcff, glow: 0.7 },
  spear_gold: { metal: 0xffd870, wood: 0x4a2a18, accent: 0xffb830, glow: 0.6 },
  axe_wood: { metal: 0x9aa0a8 },
  axe_bronze: { metal: 0xc89a58 },
  axe_saka: { metal: 0xd8c080, wrap: 0x6a1f2a, accent: 0xd8a83a },
  axe_stone: { metal: 0x8a8e94, wood: 0x4a4038 },
  axe_gold: { metal: 0xffd870, accent: 0xffb830, glow: 0.6 },
  bow_horn: { wood: 0x4a3626, wrap: 0x8a6a4a },
  bow_sinew: { wood: 0x6a4a2a, wrap: 0xc8b08a },
  bow_birch: { wood: 0xd8c8a8, wrap: 0x3a2a1a },
  bow_eagle: { wood: 0x3a2a20, wrap: 0xd8a83a, accent: 0xf0e8d8 },
  bow_forty: { wood: 0x28303a, wrap: 0x9adcff, accent: 0x9adcff, glow: 0.6 },
  jav_reed: { wood: 0xc8b078 },
  jav_iron: { metal: 0xaab0b8 },
  jav_ash: { wood: 0xb89a6a, accent: 0x2a5a8a },
  jav_thunder: { metal: 0xcfe8ff, accent: 0x7ac8ff, glow: 0.9 },
};

export function gearLook(key: string | undefined): GearLook {
  return { metal: 0xb8bec6, wood: 0x6a4a30, wrap: 0x3a2618, accent: 0xb8281e, ...(key ? LOOKS[key] : undefined) };
}

/** A square-section bar from a to b. */
function bar(b: MeshBuilder, a: THREE.Vector3, c: THREE.Vector3, w: number, h: number, colour: THREE.Color, up: THREE.Vector3, em = 0): void {
  const dir = c.clone().sub(a).normalize();
  const side = new THREE.Vector3().crossVectors(up, dir).normalize();
  const u = new THREE.Vector3().crossVectors(dir, side).normalize();
  const idx: number[] = [];
  for (const p of [a, c]) {
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const v = p.clone().addScaledVector(side, sx * w).addScaledVector(u, sy * h);
      const n = side.clone().multiplyScalar(sx).addScaledVector(u, sy).normalize();
      idx.push(b.vert(v.x, v.y, v.z, n.x, n.y, n.z, colour, 0, em));
    }
  }
  for (let k = 0; k < 4; k++) {
    const k1 = (k + 1) % 4;
    b.tri(idx[k], idx[k1], idx[4 + k]);
    b.tri(idx[k1], idx[4 + k1], idx[4 + k]);
  }
}
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const FWD = V(0, 0, 1);

function sabreGeo(L: GearLook): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const steel = col(L.metal);
  const edge = col(L.metal, 1.25);
  const em = L.glow ?? 0;
  // grip, guard, pommel
  bar(b, V(0, 0, -0.07), V(0, 0, 0.07), 0.014, 0.017, col(L.wrap), UP);
  bar(b, V(0, -0.055, 0.075), V(0, 0.055, 0.075), 0.016, 0.012, col(L.accent === 0xb8281e ? 0xc8a050 : L.accent), FWD);
  bar(b, V(0, -0.012, -0.095), V(0, 0.006, -0.07), 0.018, 0.018, col(0xc8a050), FWD);
  // blade: a curved ribbon, spine at the back, edge leading
  const n = 9;
  const pts: Array<[number, number, number, number]> = []; // z, y, half-width, half-thickness
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    pts.push([0.085 + f * 0.82, -f * f * 0.17, 0.026 * (1 - f * f * 0.75) + 0.003, 0.006 * (1 - f * 0.6)]);
  }
  const rows: number[][] = [];
  for (const [z, y, hw, ht] of pts) {
    rows.push([
      b.vert(0, y + hw, z, 0, 1, 0, steel, 0, em * 0.5), // spine
      b.vert(ht, y, z, 1, 0, 0, steel, 0, em * 0.5),
      b.vert(0, y - hw, z, 0, -1, 0, edge, 0, em), // edge
      b.vert(-ht, y, z, -1, 0, 0, steel, 0, em * 0.5),
    ]);
  }
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 4; k++) {
      const k1 = (k + 1) % 4;
      b.tri(rows[i][k], rows[i + 1][k], rows[i][k1]);
      b.tri(rows[i][k1], rows[i + 1][k], rows[i + 1][k1]);
    }
  }
  return b.build();
}

function spearGeo(L: GearLook, len: number, javelin: boolean): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const em = L.glow ?? 0;
  const butt = javelin ? 0.55 : 0.85;
  const tip = -(len - butt);
  bar(b, V(0, butt, 0), V(0, tip + 0.02, 0), javelin ? 0.011 : 0.015, javelin ? 0.011 : 0.015, col(L.wood), FWD);
  // leaf-shaped head
  const steel = col(L.metal);
  const hl = javelin ? 0.2 : 0.34;
  const hw = javelin ? 0.022 : 0.036;
  const base = tip + 0.02;
  const ring = [b.vert(hw, base - hl * 0.35, 0, 1, 0, 0, steel, 0, em), b.vert(0, base - hl * 0.35, 0.008, 0, 0, 1, steel, 0, em), b.vert(-hw, base - hl * 0.35, 0, -1, 0, 0, steel, 0, em), b.vert(0, base - hl * 0.35, -0.008, 0, 0, -1, steel, 0, em)];
  const top = b.vert(0, base + 0.01, 0, 0, 1, 0, steel, 0, em);
  const point = b.vert(0, base - hl, 0, 0, -1, 0, col(L.metal, 1.3), 0, em);
  for (let k = 0; k < 4; k++) {
    const k1 = (k + 1) % 4;
    b.tri(ring[k], ring[k1], top);
    b.tri(ring[k1], ring[k], point);
  }
  if (!javelin) {
    // horsehair tassel under the head
    const tc = col(L.accent);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const ox = Math.cos(a) * 0.035;
      const oz = Math.sin(a) * 0.035;
      bar(b, V(ox * 0.4, base + 0.03, oz * 0.4), V(ox * 1.6, base + 0.2, oz * 1.6), 0.014, 0.008, tc, V(ox, 0, oz).normalize());
    }
  } else {
    bar(b, V(0, base + 0.02, 0), V(0, base + 0.07, 0), 0.016, 0.016, col(L.accent), FWD);
  }
  return b.build();
}

function axeGeo(L: GearLook): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const em = L.glow ?? 0;
  bar(b, V(0, 0, -0.14), V(0, 0, 0.66), 0.014, 0.017, col(L.wood), UP);
  bar(b, V(0, 0, -0.06), V(0, 0, 0.06), 0.017, 0.02, col(L.wrap), UP);
  // crescent head: a fan of steel below the haft end, a spike above
  const steel = col(L.metal);
  const bright = col(L.metal, 1.3);
  const zc = 0.6;
  const root0 = b.vert(0.012, -0.01, zc - 0.05, 1, 0, 0, steel, 0, em * 0.4);
  const root1 = b.vert(-0.012, -0.01, zc - 0.05, -1, 0, 0, steel, 0, em * 0.4);
  const root2 = b.vert(0.012, -0.01, zc + 0.05, 1, 0, 0, steel, 0, em * 0.4);
  const root3 = b.vert(-0.012, -0.01, zc + 0.05, -1, 0, 0, steel, 0, em * 0.4);
  const n = 6;
  let prev = -1;
  for (let i = 0; i <= n; i++) {
    const a = lerpN(-0.95, 0.95, i / n);
    const e = b.vert(0, -0.2 * Math.cos(a) - 0.01, zc + Math.sin(a) * 0.17, 0, -1, 0, bright, 0, em);
    if (prev >= 0) {
      const ra = i <= n / 2 ? root0 : root2;
      const rb = i <= n / 2 ? root1 : root3;
      b.tri(ra, prev, e);
      b.tri(rb, e, prev);
    }
    prev = e;
  }
  b.tri(root0, root2, prev);
  b.tri(root1, prev, root3);
  bar(b, V(0, 0.0, zc), V(0, 0.09, zc), 0.012, 0.012, steel, FWD, em * 0.4);
  return b.build();
}
const lerpN = (a: number, c: number, t: number): number => a + (c - a) * t;

/** Arrow lying along +z, nock at the origin, head at z = len. */
export function arrowGeometry(L: GearLook = gearLook(undefined), len = 0.82): THREE.BufferGeometry {
  const b = new MeshBuilder();
  bar(b, V(0, 0, 0), V(0, 0, len - 0.05), 0.006, 0.006, col(0xc8b078), UP);
  const steel = col(0xb8bec6);
  const tip = b.vert(0, 0, len, 0, 0, 1, steel, 0, 0);
  const r = [b.vert(0.014, 0, len - 0.07, 1, 0, 0, steel), b.vert(0, 0.014, len - 0.07, 0, 1, 0, steel), b.vert(-0.014, 0, len - 0.07, -1, 0, 0, steel), b.vert(0, -0.014, len - 0.07, 0, -1, 0, steel)];
  for (let k = 0; k < 4; k++) b.tri(r[k], r[(k + 1) % 4], tip);
  const fl = col(L.accent);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const nx = Math.cos(a);
    const ny = Math.sin(a);
    const v0 = b.vert(0, 0, 0.02, -ny, nx, 0, fl);
    const v1 = b.vert(nx * 0.03, ny * 0.03, 0.035, -ny, nx, 0, fl);
    const v2 = b.vert(nx * 0.03, ny * 0.03, 0.12, -ny, nx, 0, fl);
    const v3 = b.vert(0, 0, 0.16, -ny, nx, 0, fl);
    b.tri(v0, v1, v2);
    b.tri(v0, v2, v3);
  }
  return b.build();
}

/** Recurve bow held in the left fist: limbs along z, belly toward -y (forward). */
function bowGeo(L: GearLook): { geo: THREE.BufferGeometry; tipY: number; tipZ: number } {
  const b = new MeshBuilder();
  const em = L.glow ?? 0;
  const n = 12;
  const curve = (u: number): [number, number] => {
    const a = Math.abs(u);
    // set-back grip, working limb bending toward the archer, tips recurving away
    const y = 0.02 + 0.17 * Math.sin(Math.min(1, a / 0.8) * Math.PI * 0.5) - 0.11 * Math.max(0, a - 0.72) / 0.28;
    return [y, u * 0.56];
  };
  let prev: THREE.Vector3 | null = null;
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1;
    const [y, z] = curve(u);
    const p = V(0, y, z);
    if (prev) {
      const a = Math.abs(u);
      const wrap = a < 0.14 || (a > 0.45 && a < 0.55);
      bar(b, prev, p, 0.014 - a * 0.006, 0.009 + (wrap ? 0.003 : 0), col(wrap ? L.wrap : L.wood), V(1, 0, 0), wrap ? em : 0);
    }
    prev = p;
  }
  const [ty, tz] = curve(1);
  return { geo: b.build(), tipY: ty, tipZ: tz };
}

export class Bow {
  readonly group = new THREE.Group();
  readonly arrow: THREE.Mesh;
  private string: THREE.BufferAttribute;
  private stringGeo: THREE.BufferGeometry;
  private tipY: number;
  private tipZ: number;
  /** Nock travel at full draw, metres toward the archer. */
  readonly drawLen = 0.5;
  private drawn = -1;

  constructor(look: GearLook) {
    const { geo, tipY, tipZ } = bowGeo(look);
    this.tipY = tipY;
    this.tipZ = tipZ;
    this.group.add(new THREE.Mesh(geo, gearMaterial()));
    // string: two thin quads tip -> nock -> tip
    const sb = new MeshBuilder();
    const c = col(0xe8e0d0);
    for (let i = 0; i < 6; i++) sb.vert(0, 0, 0, 1, 0, 0, c);
    sb.tri(0, 1, 2);
    sb.tri(1, 3, 2);
    sb.tri(2, 3, 4);
    sb.tri(3, 5, 4);
    this.stringGeo = sb.build();
    this.string = this.stringGeo.getAttribute('position') as THREE.BufferAttribute;
    const s = new THREE.Mesh(this.stringGeo, gearMaterial());
    s.frustumCulled = false;
    this.group.add(s);
    this.arrow = new THREE.Mesh(arrowGeometry(look), gearMaterial());
    this.arrow.rotation.x = Math.PI / 2; // +z -> -y (forward out of the fist)
    this.arrow.visible = false;
    this.group.add(this.arrow);
    this.setDraw(0);
  }

  /** 0 = braced, 1 = full draw. */
  setDraw(t: number): void {
    if (t === this.drawn) return;
    this.drawn = t;
    const ny = this.tipY + 0.0 + t * this.drawLen;
    const w = 0.003;
    const p = this.string;
    p.setXYZ(0, -w, this.tipY, this.tipZ);
    p.setXYZ(1, w, this.tipY, this.tipZ);
    p.setXYZ(2, -w, ny, 0);
    p.setXYZ(3, w, ny, 0);
    p.setXYZ(4, -w, this.tipY, -this.tipZ);
    p.setXYZ(5, w, this.tipY, -this.tipZ);
    p.needsUpdate = true;
    this.arrow.position.set(0, ny, 0.012);
  }
}

export function quiverMesh(look: GearLook): THREE.Mesh {
  const b = new MeshBuilder();
  const leather = col(0x5a3a22);
  const trim = col(look.wrap);
  const n = 7;
  const rings: number[][] = [];
  const ys = [0, 0.04, 0.4, 0.46];
  const rs = [0.035, 0.05, 0.06, 0.064];
  ys.forEach((y, i) => {
    const row: number[] = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      row.push(b.vert(Math.sin(a) * rs[i], y, Math.cos(a) * rs[i] * 0.7, Math.sin(a), 0, Math.cos(a), i === 3 || i === 0 ? trim : leather));
    }
    rings.push(row);
  });
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < n; k++) {
      const k1 = (k + 1) % n;
      b.tri(rings[i][k], rings[i][k1], rings[i + 1][k]);
      b.tri(rings[i][k1], rings[i + 1][k1], rings[i + 1][k]);
    }
  }
  // fletchings
  const fl = col(look.accent);
  for (let k = 0; k < 5; k++) {
    const ox = (k - 2) * 0.018;
    const oz = ((k * 7) % 3) * 0.012 - 0.012;
    bar(b, V(ox, 0.4, oz), V(ox * 1.2, 0.56 + (k % 2) * 0.03, oz), 0.004, 0.004, col(0xc8b078), FWD);
    bar(b, V(ox * 1.2, 0.5, oz), V(ox * 1.2, 0.6 + (k % 2) * 0.03, oz), 0.016, 0.003, fl, FWD);
  }
  return new THREE.Mesh(b.build(), gearMaterial());
}

export function shieldMesh(radius: number, face: number, rim: number): THREE.Mesh {
  const b = new MeshBuilder();
  const n = 14;
  const c0 = b.vert(0, 0, 0.09, 0, 0, 1, col(rim));
  const inner: number[] = [];
  const outer: number[] = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    inner.push(b.vert(Math.cos(a) * radius * 0.25, Math.sin(a) * radius * 0.25, 0.06, 0, 0, 1, col(rim)));
    outer.push(b.vert(Math.cos(a) * radius, Math.sin(a) * radius, 0, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.9, k % 2 ? col(face) : col(face, 0.8)));
  }
  for (let k = 0; k < n; k++) {
    const k1 = (k + 1) % n;
    b.tri(c0, inner[k], inner[k1]);
    b.tri(inner[k], outer[k], inner[k1]);
    b.tri(inner[k1], outer[k], outer[k1]);
  }
  return new THREE.Mesh(b.build(), gearMaterial());
}

const _geoCache = new Map<string, THREE.BufferGeometry>();

/** Mesh for a melee weapon or javelin, in hand-bone axes. */
export function weaponMesh(cls: WeaponClass, lookKey?: string, lance = false): THREE.Mesh {
  const key = `${cls}:${lookKey ?? ''}:${lance ? 1 : 0}`;
  let g = _geoCache.get(key);
  if (!g) {
    const L = gearLook(lookKey);
    g = cls === 'sabre' ? sabreGeo(L) : cls === 'axe' ? axeGeo(L) : cls === 'javelin' ? spearGeo(L, 1.5, true) : spearGeo(L, lance ? 2.9 : 2.3, false);
    _geoCache.set(key, g);
  }
  return new THREE.Mesh(g, gearMaterial());
}

/** How far the weapon reaches past the fist, metres (hit detection and trails). */
export const WEAPON_REACH: Record<WeaponClass, number> = { sabre: 0.95, axe: 0.8, spear: 1.5, bow: 0, javelin: 0.9 };
