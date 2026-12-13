// What a ridden horse wears (order 2.9): a felt blanket, a saddle with a high
// pommel and cantle, a girth, stirrups on their leathers, a headstall and
// reins. It is hung on a horse's body from outside (horse-body.ts is the
// horse lane's, and its body has no tack yet): each piece is cut to the body
// it is put on, by reading that body's own skin, so it fits whatever the
// horse's shape becomes, and each rides on one of his bones.
//
// It is also what a rider is placed by (figure.ts, `Mount`): the top of the
// saddle, the tread of each stirrup, and where each hand holds its rein.
// The reins run from the headstall to the rider's hands, slack and all, and
// lie knotted on the pommel when no one holds them.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { bodyMaterial } from './body-material.ts';
import type { Mount } from './figure.ts';
import type { HorseBody } from './horse-body.ts';

const KIND = { leather: 0.2, metal: 0.1, cloth: 0 };
type RGBA = [number, number, number, number];
const paint = (hex: number, kind: number, k = 1): RGBA => {
  const c = new THREE.Color(hex);
  return [Math.min(1, c.r * k), Math.min(1, c.g * k), Math.min(1, c.b * k), kind];
};

export interface TackLook {
  felt: number;
  trim: number;
  leather: number;
  strap: number;
  metal: number;
}
export const TACK: TackLook = { felt: 0x6e2a24, trim: 0xc9a04a, leather: 0x4a2e1c, strap: 0x24180f, metal: 0xa8a294 };

/** Triangles gathered for one bone. */
class Part {
  pos: number[] = [];
  col: number[] = [];
  idx: number[] = [];
  vert(p: number[], c: RGBA): number {
    this.pos.push(p[0], p[1], p[2]);
    this.col.push(c[0], c[1], c[2], c[3]);
    return this.pos.length / 3 - 1;
  }
  /** rows of points, each the same length: a sheet (closed: joined round) */
  sheet(rows: number[][][], color: RGBA | ((i: number, k: number) => RGBA), closed = false): void {
    const n = rows[0].length;
    const at = rows.map((r, i) => r.map((p, k) => this.vert(p, typeof color === 'function' ? color(i, k) : color)));
    const last = closed ? n : n - 1;
    for (let i = 0; i + 1 < at.length; i++) {
      for (let k = 0; k < last; k++) {
        const a = at[i][k], b = at[i][(k + 1) % n], c = at[i + 1][(k + 1) % n], d = at[i + 1][k];
        this.idx.push(a, b, c, a, c, d);
      }
    }
  }
  /** a tube along a path, r thick, m sides */
  tube(path: number[][], r: number | number[], color: RGBA, m = 6): void {
    const rows: number[][][] = [];
    const t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    path.forEach((p, i) => {
      const q0 = path[Math.max(0, i - 1)], q1 = path[Math.min(path.length - 1, i + 1)];
      t.set(q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]).normalize();
      a.set(1, 0, 0).addScaledVector(t, -t.x);
      if (a.lengthSq() < 1e-6) a.set(0, 1, 0).addScaledVector(t, -t.y);
      a.normalize();
      b.crossVectors(t, a);
      const rr = typeof r === 'number' ? r : r[i];
      const ring: number[][] = [];
      for (let k = 0; k < m; k++) {
        const u = (k / m) * Math.PI * 2, c = Math.cos(u) * rr, s = Math.sin(u) * rr;
        ring.push([p[0] + a.x * c + b.x * s, p[1] + a.y * c + b.y * s, p[2] + a.z * c + b.z * s]);
      }
      rows.push(ring);
    });
    this.sheet(rows, color, true);
  }
  mesh(material: THREE.Material): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('aColor', new THREE.Float32BufferAttribute(this.col, 4));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, material);
    m.frustumCulled = false;
    return m;
  }
}

/** The convex outline of points in a plane (u, v), counter-clockwise. */
function hull(pts: Array<[number, number]>): Array<[number, number]> {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: Array<[number, number]> = [], up: Array<[number, number]> = [];
  for (const q of p) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  lo.pop();
  up.pop();
  return lo.concat(up);
}

/** n points evenly along a line of points (closed: round and back to the start) */
function along(line: Array<[number, number]>, n: number, closed: boolean): Array<[number, number]> {
  const pts = closed ? line.concat([line[0]]) : line;
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = len[len.length - 1];
  const out: Array<[number, number]> = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const d = (total * k) / (closed ? n : n - 1);
    while (j < pts.length - 1 && len[j] < d) j++;
    const t = (d - len[j - 1]) / Math.max(1e-9, len[j] - len[j - 1]);
    out.push([pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * t, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * t]);
  }
  return out;
}

const _v = new THREE.Vector3(), _s = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const _q = new THREE.Quaternion();

export class Tack implements Mount {
  gait = 0;
  phase = 0;
  lean = 0;
  /** 0 seated .. 1 standing: the hands go forward and up with the rider */
  stand = 0;
  readonly meshes: THREE.Mesh[] = [];
  readonly material: THREE.ShaderMaterial;
  private body: HorseBody;
  private engine: Engine | null;
  private iSeat: number;
  private iHead: number;
  private rest: THREE.Vector3[];
  /** the saddle's top, the stirrups' treads, the pommel, the reins' ends at the headstall: rest space */
  private seatAt = new THREE.Vector3();
  private treadAt = [new THREE.Vector3(), new THREE.Vector3()];
  private holdAt = [new THREE.Vector3(), new THREE.Vector3()];
  private pommelAt = new THREE.Vector3();
  private bitAt = [new THREE.Vector3(), new THREE.Vector3()];
  private reins: THREE.Mesh;
  private reinPos: Float32Array;
  private static readonly SEG = 12;

  constructor(body: HorseBody, engine: Engine | null, look: TackLook = TACK) {
    this.body = body;
    this.engine = engine;
    const names = body.bones.map((b) => b.name);
    const inv = body.mesh.skeleton.boneInverses;
    this.rest = inv.map((m) => new THREE.Vector3(-m.elements[12], -m.elements[13], -m.elements[14]));
    this.iSeat = names.indexOf('spine3');
    this.iHead = names.indexOf('head');
    this.material = bodyMaterial({ coat: look.felt, points: look.trim, white: look.trim }, false);

    // ---- the body's skin at rest, each vertex with the bone that holds it most
    const g = body.mesh.geometry;
    const P = g.getAttribute('position'), J = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight');
    const trunk: number[][] = [], head: number[][] = [];
    for (let i = 0; i < P.count; i++) {
      let best = 0, bw = -1;
      for (let k = 0; k < 4; k++) {
        const w = W.getComponent(i, k);
        if (w > bw) { bw = w; best = J.getComponent(i, k); }
      }
      const n = names[best];
      const p = [P.getX(i), P.getY(i), P.getZ(i)];
      if (/^(spine|ribs|root|scapula|hip)/.test(n)) trunk.push(p);
      else if (n === 'head' || n === 'jaw') head.push(p);
    }
    /** the trunk's outline at z, as [x, y] */
    const trunkAt = (z: number): Array<[number, number]> => {
      const s = trunk.filter((p) => Math.abs(p[2] - z) < 0.05).map((p) => [p[0], p[1]] as [number, number]);
      return hull(s);
    };
    /** the arc of that outline over the back, from the right side at height y0 to the left, n points, pushed out by `out` */
    const overBack = (z: number, y0: number, n: number, out: number): number[][] => {
      const h = trunkAt(z);
      const cy = y0 - 0.25;
      const up: Array<[number, number]> = [];
      for (let i = 0; i < h.length; i++) {
        const a = h[i], b = h[(i + 1) % h.length];
        if (a[1] >= y0) up.push(a);
        if ((a[1] - y0) * (b[1] - y0) < 0) {
          const t = (y0 - a[1]) / (b[1] - a[1]);
          up.push([a[0] + (b[0] - a[0]) * t, y0]);
        }
      }
      up.sort((a, b) => Math.atan2(a[1] - cy, a[0]) - Math.atan2(b[1] - cy, b[0])); // from his left side round over the top to his right
      return along(up, n, false).map(([x, y]) => {
        const l = Math.hypot(x, y - 1.1) || 1;
        return [x + (x / l) * out, y + ((y - 1.1) / l) * out, z];
      });
    };
    const backTop = (z: number): number => Math.max(...trunkAt(z).map((p) => p[1]));

    const FELT = paint(look.felt, KIND.cloth), TRIM = paint(look.trim, KIND.cloth), LEATHER = paint(look.leather, KIND.leather);
    const STRAP = paint(look.strap, KIND.leather), METAL = paint(look.metal, KIND.metal);
    const seatPart = new Part();
    const seat = body.marks.seat;
    const z0 = seat[2];

    // ---- the blanket: felt over the back and down the sides, its edge in the trim
    const zs: number[] = [];
    for (let i = 0; i <= 8; i++) zs.push(z0 - 0.33 + i * 0.08);
    const NB = 17;
    seatPart.sheet(zs.map((z) => overBack(z, 1.02, NB, 0.009)), (i, k) => (i === 0 || i === zs.length - 1 || k === 0 || k === NB - 1 ? TRIM : (i + k) % 4 === 0 && k > 1 && k < NB - 2 && i > 1 && i < zs.length - 2 ? paint(look.trim, KIND.cloth, 0.8) : FELT));

    // ---- the saddle: a tree over the blanket, rising to a pommel in front and a cantle behind, a cushion between
    const sz: number[] = [];
    for (let i = 0; i <= 10; i++) sz.push(z0 - 0.25 + i * 0.05);
    const NS = 11;
    const rise = (z: number, k: number): number => {
      const mid = 1 - Math.abs(k / (NS - 1) - 0.5) * 2; // 0 at the sides .. 1 over the spine
      const horn = Math.exp(-(((z - (z0 + 0.235)) / 0.05) ** 2)) * 0.1 + Math.exp(-(((z - (z0 - 0.235)) / 0.06) ** 2)) * 0.085;
      return 0.02 + 0.012 * mid + horn * (0.25 + 0.75 * mid * mid);
    };
    seatPart.sheet(sz.map((z) => overBack(z, 1.2, NS, 0.012).map((p, k) => { const l = Math.hypot(p[0], p[1] - 1.1) || 1, r = rise(z, k); return [p[0] + (p[0] / l) * r * 0.4, p[1] + r, p[2]]; })),
      (i, k) => (i <= 1 || i >= sz.length - 2 ? (k === (NS - 1) / 2 ? METAL : LEATHER) : k >= 2 && k <= NS - 3 ? paint(look.felt, KIND.cloth, 0.6) : LEATHER));
    // close the saddle's ends down to the blanket
    for (const zi of [0, sz.length - 1]) {
      const top = overBack(sz[zi], 1.2, NS, 0.012).map((p, k) => { const l = Math.hypot(p[0], p[1] - 1.1) || 1, r = rise(sz[zi], k); return [p[0] + (p[0] / l) * r * 0.4, p[1] + r, p[2]]; });
      seatPart.sheet([top, overBack(sz[zi], 1.2, NS, 0.008)], LEATHER);
    }
    this.seatAt.set(0, backTop(z0 - 0.02) + 0.012 + 0.034, z0 - 0.02);
    this.pommelAt.set(0, backTop(z0 + 0.235) + 0.14, z0 + 0.235);

    // ---- the girth: a strap right round him behind the elbow
    for (const dz of [0.1]) {
      const zg = z0 + dz;
      const ring = along(trunkAt(zg), 28, true).map(([x, y]) => { const l = Math.hypot(x, y - 1.1) || 1; return [x + (x / l) * 0.006, y + ((y - 1.1) / l) * 0.006] as [number, number]; });
      seatPart.sheet([ring.map(([x, y]) => [x, y, zg - 0.028]), ring.map(([x, y]) => [x, y, zg + 0.028])], STRAP, true);
    }

    // ---- the stirrups: an iron on a leather each side, hung where a bent knee wants it
    for (let side = 0; side < 2; side++) {
      const sg = side === 0 ? 1 : -1;
      const zt = z0 + 0.11, yt = 0.8;
      const h = trunkAt(zt);
      const wide = Math.max(...h.filter((p) => Math.abs(p[1] - (yt + 0.1)) < 0.12).map((p) => Math.abs(p[0])), 0.25);
      const xt = sg * (wide + 0.075);
      this.treadAt[side].set(xt, yt, zt + 0.03);
      const hangX = sg * 0.2, hangY = backTop(zt) - 0.07;
      // the leather: two thin faces from under the saddle's skirt to the iron's eye
      const eye = [xt, yt + 0.15, zt + 0.03];
      seatPart.sheet([[[hangX, hangY, zt - 0.014], [hangX, hangY, zt + 0.014]], [[sg * (wide + 0.02), 1.08, zt - 0.014], [sg * (wide + 0.02), 1.08, zt + 0.014]], [[eye[0], eye[1], eye[2] - 0.014], [eye[0], eye[1], eye[2] + 0.014]]], STRAP);
      // the iron: an arch over a flat tread; the boot goes in from behind, so the arch stands across the horse
      const arch: number[][] = [];
      for (let i = 0; i <= 10; i++) {
        const a = (i / 10) * Math.PI;
        arch.push([xt - Math.cos(a) * 0.064, yt + Math.sin(a) * 0.15, zt + 0.03]);
      }
      seatPart.tube(arch, 0.007, METAL, 5);
      seatPart.sheet([[[xt - 0.064, yt, zt], [xt - 0.064, yt, zt + 0.06]], [[xt + 0.064, yt, zt], [xt + 0.064, yt, zt + 0.06]]], METAL);
      // where a seated hand holds its rein: over the withers, in front of the pommel
      this.holdAt[side].set(sg * 0.08, this.pommelAt.y + 0.11, z0 + 0.27);
    }

    // ---- the headstall: a noseband, a crown behind the ears, a brow band, cheek straps, a ring each side for the rein
    const headPart = new Part();
    const poll = [1.86, 1.0], muz = [1.42, 1.36];
    const ax = [muz[0] - poll[0], muz[1] - poll[1]];
    const hl = Math.hypot(ax[0], ax[1]);
    ax[0] /= hl; ax[1] /= hl;
    // a slice across the head at t along it: outline in (x, v) where v runs up and forward from the jaw to the brow
    const slice = (t: number, n: number, out: number): number[][] => {
      const cy = poll[0] + ax[0] * hl * t, cz = poll[1] + ax[1] * hl * t;
      const pts = head.filter((p) => Math.abs((p[1] - cy) * ax[0] + (p[2] - cz) * ax[1]) < 0.022).map((p) => [p[0], (p[1] - cy) * ax[1] - (p[2] - cz) * ax[0]] as [number, number]);
      const h = hull(pts);
      const mv = h.reduce((a, p) => a + p[1], 0) / h.length;
      return along(h, n, true).map(([x, v]) => {
        const l = Math.hypot(x, v - mv) || 1;
        const xo = x + (x / l) * out, vo = v + ((v - mv) / l) * out;
        return [xo, cy + vo * ax[1], cz - vo * ax[0]];
      });
    };
    const band = (t: number, w: number, color: RGBA): number[][] => {
      const ring = slice(t, 20, 0.005);
      headPart.sheet([ring.map((p) => [p[0], p[1] - ax[0] * w, p[2] - ax[1] * w]), ring.map((p) => [p[0], p[1] + ax[0] * w, p[2] + ax[1] * w])], color, true);
      return ring;
    };
    const nose = band(0.72, 0.011, STRAP);
    const crown = band(0.2, 0.009, STRAP);
    for (let side = 0; side < 2; side++) {
      const sg = side === 0 ? 1 : -1;
      const sidePoint = (ring: number[][]): number[] => ring.reduce((a, p) => (p[0] * sg > a[0] * sg ? p : a));
      const lowSide = (ring: number[][]): number[] => ring.filter((p) => p[0] * sg > 0).reduce((a, p) => (p[1] - Math.abs(p[0]) * 0.6 < a[1] - Math.abs(a[0]) * 0.6 ? p : a));
      // the cheek strap follows the cheek
      const path = [sidePoint(crown), sidePoint(slice(0.38, 20, 0.006)), sidePoint(slice(0.55, 20, 0.006)), sidePoint(nose)];
      headPart.sheet(path.map((p) => [[p[0], p[1] - ax[1] * 0.008, p[2] + ax[0] * 0.008], [p[0], p[1] + ax[1] * 0.008, p[2] - ax[0] * 0.008]]), STRAP);
      const ring = lowSide(nose);
      this.bitAt[side].set(ring[0] + sg * 0.006, ring[1], ring[2]);
      const loop: number[][] = [];
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        loop.push([ring[0] + sg * 0.008, ring[1] + Math.sin(a) * 0.02, ring[2] + Math.cos(a) * 0.02]);
      }
      headPart.tube(loop, 0.0045, METAL, 5);
    }

    const hang = (part: Part, bone: number): void => {
      const m = part.mesh(this.material);
      m.position.copy(this.rest[bone]).negate();
      body.bones[bone].add(m);
      this.meshes.push(m);
      engine?.castShadow(m);
    };
    hang(seatPart, this.iSeat);
    hang(headPart, this.iHead);

    // ---- the reins: two ribbons drawn each frame from the headstall to the hands
    const n = Tack.SEG + 1;
    this.reinPos = new Float32Array(2 * n * 2 * 3);
    const col = new Float32Array(2 * n * 2 * 4);
    for (let i = 0; i < 2 * n * 2; i++) col.set(STRAP, i * 4);
    const idx: number[] = [];
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < Tack.SEG; i++) {
        const a = (r * n + i) * 2;
        idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
      }
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(this.reinPos, 3));
    rg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(2 * n * 2 * 3), 3));
    rg.setAttribute('aColor', new THREE.BufferAttribute(col, 4));
    rg.setIndex(idx);
    this.reins = new THREE.Mesh(rg, this.material);
    this.reins.frustumCulled = false;
    body.root.parent?.add(this.reins);
    this.meshes.push(this.reins);
  }

  private carried(bone: number, p: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
    return out.copy(p).sub(this.rest[bone]).applyMatrix4(this.body.bones[bone].matrixWorld);
  }

  seat(pos: THREE.Vector3, quat: THREE.Quaternion): void {
    const bone = this.body.bones[this.iSeat];
    this.carried(this.iSeat, this.seatAt, pos);
    bone.matrixWorld.decompose(_v, quat, _s);
  }
  stirrup(side: number, out: THREE.Vector3): THREE.Vector3 {
    return this.carried(this.iSeat, this.treadAt[side], out);
  }
  rein(side: number, out: THREE.Vector3): THREE.Vector3 {
    _a.copy(this.holdAt[side]);
    _a.y += this.stand * 0.13;
    _a.z += this.stand * 0.1;
    // the hands give to the head's nod
    _a.z += Math.sin(this.phase * Math.PI * 2 * (this.gait > 1.5 && this.gait < 2.5 ? 2 : 1)) * 0.012 * Math.min(1, this.gait);
    return this.carried(this.iSeat, _a, out);
  }

  /** Draw the reins: to the hands that hold them, or knotted on the pommel. Call each frame, after the horse and his rider are posed. */
  update(hands: [THREE.Vector3, THREE.Vector3] | null): void {
    const vis = this.body.root.visible;
    for (const m of this.meshes) m.visible = vis;
    if (!this.reins.parent && this.body.root.parent) this.body.root.parent.add(this.reins);
    const n = Tack.SEG + 1;
    const P = this.reinPos;
    for (let r = 0; r < 2; r++) {
      const from = this.carried(this.iHead, this.bitAt[r], _a);
      const to = hands ? _b.copy(hands[r]) : this.carried(this.iSeat, _c.copy(this.pommelAt).setX(r === 0 ? 0.02 : -0.02), _b);
      const span = from.distanceTo(to);
      // a rein is a little longer than the reach: what is over hangs in a curve
      const sag = Math.max(0.02, 0.38 * Math.sqrt(Math.max(0, (span * 1.035) ** 2 - span * span)));
      this.body.bones[this.iSeat].matrixWorld.decompose(_v, _q, _s);
      _c.set(r === 0 ? 1 : -1, 0, 0).applyQuaternion(_q).multiplyScalar(0.007);
      for (let i = 0; i < n; i++) {
        const t = i / Tack.SEG;
        const x = from.x + (to.x - from.x) * t, y = from.y + (to.y - from.y) * t - sag * 4 * t * (1 - t), z = from.z + (to.z - from.z) * t;
        const o = (r * n + i) * 6;
        P[o] = x; P[o + 1] = y + 0.007; P[o + 2] = z;
        P[o + 3] = x + _c.x; P[o + 4] = y - 0.007 + _c.y; P[o + 5] = z + _c.z;
      }
    }
    const g = this.reins.geometry;
    g.getAttribute('position').needsUpdate = true;
    g.computeVertexNormals();
  }

  dispose(): void {
    for (const m of this.meshes) {
      this.engine?.removeShadow(m);
      m.removeFromParent();
      m.geometry.dispose();
    }
    this.material.dispose();
  }
}
