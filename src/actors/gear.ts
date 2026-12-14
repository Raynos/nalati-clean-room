// Weapons and carried gear: sabre, spear, axe, recurve bow, javelin, quiver,
// shield, and what a weapon is carried in: the sabre's scabbard, the bow's
// case. Rigid painted meshes that hang off a humanoid's hand, hip or back.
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
  /** a long pennon under a lance's head, this colour (the Host's lancers) */
  pennon?: number;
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
  spear_ghost: { metal: 0xbfe8ff, wood: 0x3a4a5a, accent: 0x9adcff, glow: 0.7, pennon: 0xc8dcea },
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
  if (L.pennon !== undefined && len > 2.6) {
    // (Gate 4, B5) a lancer of the Host flies a long swallow-tailed pennon under the head, streaming back down the
    // shaft: against the night sky his lance is a flag on a pole and not a rider's spear
    const at = base + 0.24, w = 0.26, l = 0.95, pen = L.pennon;
    const p = (y: number, z: number, k: number): number => b.vert(0, y, z, 1, 0, 0, col(pen, k), 0, 0.2);
    const ids = [0, 0.35, 0.7, 1].map((t) => [p(at + l * t, -0.01 - 0.03 * Math.sin(t * 6), 1 - 0.2 * t), p(at + l * t - 0.04 * t, -w * (1 - 0.2 * t) - 0.04 * Math.sin(t * 6 + 1), 0.8 - 0.2 * t)]);
    for (let i = 0; i < 2; i++) b.quad(ids[i][0], ids[i + 1][0], ids[i + 1][1], ids[i][1]);
    // the swallow tail: its last third two tongues with a notch cut between them
    const notch = p(at + l * 0.8, -w * 0.42, 0.7);
    b.tri(ids[2][0], ids[3][0], notch);
    b.tri(ids[2][1], notch, ids[3][1]);
    b.tri(ids[2][0], notch, ids[2][1]);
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

/** The sabre blade's middle line and half width at f (0 the guard .. 1 the point), in the sabre's own frame. */
const blade = (f: number): [number, number, number] => [0.085 + f * 0.82, -f * f * 0.17, 0.026 * (1 - f * f * 0.75) + 0.003];
const BRASS = 0xc8a050;

/** A run of flat six-sided rings, joined: each ring is [middle, across (half, unit), along the flat (half, unit), colour]. */
function sleeve(b: MeshBuilder, rings: Array<[THREE.Vector3, THREE.Vector3, number, THREE.Vector3, number, THREE.Color]>, capEnd = true): void {
  const rows: number[][] = [];
  for (const [c, ax, ht, ay, hw, colour] of rings) {
    const row: number[] = [];
    // round the flat's two edges
    for (const [sx, sy] of [[0, 1], [1, 0.55], [1, -0.55], [0, -1], [-1, -0.55], [-1, 0.55]]) {
      const p = c.clone().addScaledVector(ax, sx * ht).addScaledVector(ay, sy * hw);
      const n = ax.clone().multiplyScalar(sx * 1.6).addScaledVector(ay, sy).normalize();
      row.push(b.vert(p.x, p.y, p.z, n.x, n.y, n.z, colour));
    }
    rows.push(row);
  }
  for (let i = 0; i < rows.length - 1; i++) {
    for (let k = 0; k < 6; k++) {
      const k1 = (k + 1) % 6;
      b.tri(rows[i][k], rows[i][k1], rows[i + 1][k]);
      b.tri(rows[i][k1], rows[i + 1][k1], rows[i + 1][k]);
    }
  }
  if (capEnd) {
    const last = rows[rows.length - 1];
    for (let k = 1; k < 5; k++) b.tri(last[0], last[k], last[k + 1]);
  }
}

/**
 * A sabre's scabbard, in the sabre's own frame: it follows the blade's curve from the guard past the point, so a
 * sabre set at the same place lies in it to the guard, and it stays at the hip when the sabre is drawn. Dark
 * leather, a brass throat, two brass bands that its slings hang from, a brass chape.
 */
export function scabbardMesh(look: GearLook): THREE.Mesh {
  const b = new MeshBuilder();
  const leather = col(0x3a2114), lit = col(0x4c2c1a), brass = col(look.accent === 0xb8281e ? BRASS : look.accent);
  // (the rings run from the flat's upright round to -x, so their faces look out)
  const X = V(-1, 0, 0);
  const rings: Parameters<typeof sleeve>[1] = [];
  const stops: Array<[number, THREE.Color]> = [
    [-0.012, brass], [0.07, brass], [0.071, leather], [0.2, lit], [0.27, leather], [0.271, brass], [0.3, brass], [0.301, leather],
    [0.5, lit], [0.7, leather], [0.86, leather], [0.861, brass], [0.97, brass], [1.045, brass],
  ];
  for (const [f, colour] of stops) {
    const [z, y, hw] = blade(Math.min(f, 1));
    const [z1, y1] = blade(Math.min(f, 1) + 0.01);
    // the flat's own upright, square to the blade's line here
    const along = V(0, y1 - y, z1 - z).normalize();
    const ay = V(0, along.z, -along.y);
    const over = f > 1 ? (f - 1) * 0.82 : 0;
    const c = V(0, y, z).addScaledVector(along, over);
    const band = colour === brass ? 0.0025 : 0;
    rings.push([c, X, (f > 1 ? 0.007 : 0.0125 - f * 0.003) + band, ay, (f > 1 ? 0.012 : hw + 0.0085) + band, colour]);
  }
  sleeve(b, rings);
  return new THREE.Mesh(b.build(), gearMaterial());
}
/** Where a scabbard's two slings are tied to it (its bands, on the blade's back), in the sabre's own frame. */
export const SCABBARD_TIES: ReadonlyArray<THREE.Vector3> = [0.035, 0.285].map((f) => {
  const [z, y, hw] = blade(f);
  return V(0, y + hw + 0.006, z);
});

/**
 * A bow case (a saadak), in the bow's own frame: a flat leather pocket that takes the strung bow's lower limb to
 * just under the grip, so the grip and the upper limb stand out of it. It stays at the hip when the bow is drawn.
 */
export function bowCaseMesh(look: GearLook): THREE.Mesh {
  const b = new MeshBuilder();
  const leather = col(0x6a3d20), dark = col(0x4a2a16), trim = col(look.wrap), brass = col(BRASS);
  const X = V(1, 0, 0), Y = V(0, 1, 0);
  // z down the limb, then the pocket's two edges in y: the string's side is straight, the other follows the
  // limb's bend out and back in to its tip; the mouth is as wide as the widest of the limb, which goes in first
  const stops: Array<[number, number, number, THREE.Color]> = [
    [-0.1, 0.042, 0.2, trim], [-0.114, 0.042, 0.204, trim], [-0.115, 0.04, 0.206, brass], [-0.128, 0.04, 0.208, brass],
    [-0.129, 0.042, 0.207, leather], [-0.25, 0.046, 0.214, leather], [-0.33, 0.049, 0.218, dark], [-0.331, 0.047, 0.22, trim],
    [-0.345, 0.047, 0.22, trim], [-0.346, 0.049, 0.218, leather], [-0.45, 0.054, 0.214, leather], [-0.52, 0.058, 0.188, dark],
    [-0.565, 0.062, 0.152, dark], [-0.566, 0.06, 0.154, brass], [-0.6, 0.068, 0.122, brass], [-0.615, 0.08, 0.105, brass],
  ];
  const rings: Parameters<typeof sleeve>[1] = stops.map(([z, y0, y1, colour]) => [V(0, (y0 + y1) / 2, z), X, z < -0.59 ? 0.011 : 0.019, Y, (y1 - y0) / 2, colour]);
  sleeve(b, rings);
  return new THREE.Mesh(b.build(), gearMaterial());
}
/** Where a bow case's two slings are tied to it (its mouth, front and back), in the bow's own frame. */
export const BOW_CASE_TIES: ReadonlyArray<THREE.Vector3> = [V(0, 0.046, -0.108), V(0, 0.198, -0.108)];
/** Where a quiver's two slings are tied to it (under its mouth, at its two edges), in the quiver's own frame. */
export const QUIVER_TIES: ReadonlyArray<THREE.Vector3> = [V(-0.058, 0.42, 0), V(0.058, 0.42, 0)];

/** Slings: thin straps, each from a place on a thing to where it hangs from (both in the frame they are built in). */
export function slingMesh(runs: Array<[THREE.Vector3, THREE.Vector3]>, colour = 0x2e1a10): THREE.Mesh {
  const b = new MeshBuilder();
  const c = col(colour);
  for (const [from, to] of runs) {
    const dir = to.clone().sub(from).normalize();
    bar(b, from, to, 0.009, 0.0035, c, Math.abs(dir.x) > 0.9 ? UP : V(1, 0, 0));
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

/**
 * What a kind of the dead wears on its head (Gate 4, B5: Barrow Wight, Gilded Wight and the crowned of the Forty were
 * one outline, the body's own pointed helm): a ragged hood over the helm and down onto the shoulders (the barrow's
 * common dead), a crimson horsetail falling back from the helm's spike over a flared mail neck-guard (the gilded), a
 * crown of tall gold points round the helm (the crowned). In the head bone's frame (+y up, +z the face); the body's
 * helm stands 0.35 m over the bone, about 0.12 m round.
 */
export type DeadHead = 'hood' | 'plume' | 'crown';
const _headCache = new Map<string, THREE.BufferGeometry>();
export function deadHeadMesh(kind: DeadHead): THREE.Mesh {
  let g = _headCache.get(kind);
  if (!g) {
    g = kind === 'hood' ? hoodGeo() : kind === 'plume' ? plumeGeo() : crownGeo();
    _headCache.set(kind, g);
  }
  return new THREE.Mesh(g, gearMaterial());
}

/** a small hash of two numbers, 0..1 (a ragged edge's own) */
const rag = (i: number, s: number): number => {
  const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * A shell of rings round an axis: each ring [y, radius across, radius front to back, z offset], `n` round; a ring
 * may hang its own ragged edge down by `hem(k)` m; quads whose middle lies within `open` radians of the front are
 * left out (a face's opening) for the rings below `openY`.
 */
function shell(b: MeshBuilder, rings: Array<[number, number, number, number]>, n: number, c: (r: number, k: number) => THREE.Color, o: { hem?: (k: number) => number; open?: number; openY?: number } = {}): void {
  const ids: number[][] = [];
  rings.forEach(([y, rx, rz, zo], r) => {
    const row: number[] = [];
    for (let k = 0; k <= n; k++) {
      const a = (k / n) * Math.PI * 2;
      const sx = Math.sin(a), cz = Math.cos(a);
      const dy = r === rings.length - 1 && o.hem ? -o.hem(k % n) : 0;
      // (the normal: out from the axis, tipped up as the shell narrows above)
      const up = r > 0 ? (rings[r - 1][1] - rx) / Math.max(0.02, Math.abs(rings[r - 1][0] - y)) : 1;
      const nn = new THREE.Vector3(sx, up * 0.6, cz).normalize();
      row.push(b.vert(sx * rx, y + dy, cz * rz + zo, nn.x, nn.y, nn.z, c(r, k)));
    }
    ids.push(row);
  });
  for (let r = 0; r < rings.length - 1; r++) {
    for (let k = 0; k < n; k++) {
      const a = ((k + 0.5) / n) * Math.PI * 2;
      const front = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      if (o.open && rings[r + 1][0] < (o.openY ?? 0) && front < o.open) continue;
      b.quad(ids[r][k], ids[r + 1][k], ids[r + 1][k + 1], ids[r][k + 1]);
    }
  }
}

function hoodGeo(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  // grave-cloth gone grey-brown, darker inside the folds (every other panel)
  const c = (r: number, k: number): THREE.Color => col(0x4a4238, (k % 2 ? 0.82 : 1) * (r < 2 ? 0.9 : 1));
  // the peak droops back over the helm's spike; the face is open under the brow; the cape spreads onto the shoulders
  shell(b, [
    [0.44, 0.01, 0.01, -0.16], [0.38, 0.07, 0.08, -0.09], [0.3, 0.13, 0.14, -0.04], [0.18, 0.165, 0.175, -0.02],
    [0.04, 0.17, 0.18, -0.02], [-0.08, 0.2, 0.19, -0.03], [-0.15, 0.27, 0.22, -0.04], [-0.2, 0.33, 0.25, -0.05],
  ], 14, c, { hem: (k) => 0.03 + rag(k, 3) * 0.14, open: 0.55, openY: 0.2 });
  return b.build();
}

function plumeGeo(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  // the mail neck-guard: dark iron rings flaring from under the helm's rim onto the shoulders, open at the face
  shell(b, [[0.1, 0.13, 0.135, 0], [-0.04, 0.17, 0.17, -0.01], [-0.15, 0.25, 0.21, -0.03]], 12, (r, k) => col(0x5a5650, k % 2 ? 0.85 : 1), { hem: (k) => 0.02 + rag(k, 7) * 0.04, open: 0.6, openY: 0.12 });
  // the horsetail: a thick crimson tail from the spike, out over the back of the helm and down past the shoulders
  // (gathered tight at the cup and loosening as it falls, each lock its own length: a first try, nine even strands
  // spreading to 0.2 m, read as a red board on his back)
  for (let s = 0; s < 13; s++) {
    const sp = (s - 6) / 6, len = 0.8 + 0.35 * rag(s, 2);
    let p = V(sp * 0.008, 0.37, -0.01);
    for (let j = 1; j <= 6; j++) {
      const t = j / 6;
      const q = V(sp * (0.012 + 0.05 * t) + (rag(s, j) - 0.5) * 0.02 * t, 0.37 + 0.05 * Math.sin(t * 2.4) - 0.78 * len * t * t, -0.05 - 0.22 * Math.sin(t * 1.4) - rag(s, j + 9) * 0.04 * t);
      bar(b, p, q, 0.011 * (1 - 0.55 * t), 0.008 * (1 - 0.4 * t), col(0x6a1410, 0.8 + 0.4 * rag(s, 11)), V(0, 0, -1).add(V(0, 1, 0)).normalize());
      p = q;
    }
  }
  // its gold cup on the spike
  bar(b, V(0, 0.31, 0), V(0, 0.39, -0.01), 0.026, 0.026, col(0xd8a83a, 1.1), FWD);
  return b.build();
}

function crownGeo(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const gold = col(0xe0b040, 1.1), dark = col(0x9a7020);
  // the band round the helm, and seven tall points from it leaning out, the front one tallest
  const n = 7, r0 = 0.145, y0 = 0.12, y1 = 0.19;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2, am = (a + a1) / 2;
    const p = (an: number, y: number, r: number): number => b.vert(Math.sin(an) * r, y, Math.cos(an) * r, Math.sin(an), 0.1, Math.cos(an), y > y1 ? gold : dark, 0, y > y1 ? 0.25 : 0);
    b.quad(p(a, y0, r0), p(a1, y0, r0), p(a1, y1, r0), p(a, y1, r0));
    const tall = 0.2 + 0.12 * Math.cos(am) ** 2 + (k % 2 ? 0 : 0.04);
    const tip = p(am, y1 + tall, r0 + 0.05);
    b.tri(p(a, y1, r0), p(a1, y1, r0), tip);
  }
  return b.build();
}

/**
 * The long cloak of a rider of the Host (Gate 4, B5: a Host rider and a lancer were one shape against the night
 * sky): from across the shoulders it falls back and down a metre and a half, widening, its hem torn, so mounted it
 * trails off the horse's croup. In the chest bone's frame (+y up, +z forward). Pale, with a little light of its own.
 */
export function cloakMesh(): THREE.Mesh {
  let g = _headCache.get('cloak');
  if (!g) {
    const b = new MeshBuilder();
    const rows = 7, cols = 9;
    const ids: number[][] = [];
    for (let r = 0; r < rows; r++) {
      const t = r / (rows - 1);
      const row: number[] = [];
      for (let k = 0; k < cols; k++) {
        const u = k / (cols - 1) - 0.5;
        const w = 0.42 + 0.55 * t;
        // a fold every quarter of its width, deeper as it falls; round the back at the top
        const z = -0.11 - 0.5 * t * t - 0.07 * Math.cos(u * Math.PI) * (1 - t) + 0.05 * t * Math.sin(u * 22 + 1.3);
        const y = 0.24 - 1.25 * t - (r === rows - 1 ? 0.04 + rag(k, 5) * 0.22 : 0);
        const shade = 0.75 + 0.25 * (0.5 + 0.5 * Math.sin(u * 22 + 1.3));
        row.push(b.vert(u * w, y, z, 0, 0.3, -1, col(0xb8ccd8, shade * (1 - 0.25 * t)), 0, 0.15));
      }
      ids.push(row);
    }
    for (let r = 0; r < rows - 1; r++) for (let k = 0; k < cols - 1; k++) b.quad(ids[r][k], ids[r + 1][k], ids[r + 1][k + 1], ids[r][k + 1]);
    g = b.build();
    g.computeVertexNormals();
    _headCache.set('cloak', g);
  }
  return new THREE.Mesh(g, gearMaterial());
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
