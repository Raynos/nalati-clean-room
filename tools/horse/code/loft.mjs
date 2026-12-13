// A small kit for building a body out of lofted rings in code (order 2.7):
// rings of points joined into a skin, smooth normals worked out from the
// faces, and a vertex's colour mask and bone weights carried with it.
// Metres; +z his nose, +x his left, y up.
import * as THREE from 'three';
import { BONE_INDEX } from '../glb.mjs';

export class Body {
  constructor() {
    this.pos = [];
    this.col = [];
    this.wts = []; // a vertex: [[bone index, weight], ...]
    this.idx = [];
    /** vertex ranges whose normals are smoothed together */
    this.shells = [];
  }
  get count() { return this.pos.length / 3; }
  vert(p, color, weights) {
    this.pos.push(p[0], p[1], p[2]);
    this.col.push(color[0], color[1], color[2], color[3]);
    this.wts.push(weights);
    return this.count - 1;
  }
  tri(a, b, c) { this.idx.push(a, b, c); }
  quad(a, b, c, d) { this.idx.push(a, b, c, a, c, d); }
  /** turn every triangle from index `first` on to face the other way */
  turn(first, to = this.idx.length) {
    for (let t = first; t < to; t += 3) { const k = this.idx[t + 1]; this.idx[t + 1] = this.idx[t + 2]; this.idx[t + 2] = k; }
  }
  /** turn the triangles from index `first` on so that, summed, they look away from the point c */
  faceAway(first, c) {
    const P = this.pos;
    let outward = 0;
    for (let t = first; t < this.idx.length; t += 3) {
      const [a, b, d] = [this.idx[t], this.idx[t + 1], this.idx[t + 2]].map((v) => [P[v * 3] - c[0], P[v * 3 + 1] - c[1], P[v * 3 + 2] - c[2]]);
      outward += a[0] * (b[1] * d[2] - b[2] * d[1]) + a[1] * (b[2] * d[0] - b[0] * d[2]) + a[2] * (b[0] * d[1] - b[1] * d[0]);
    }
    if (outward < 0) this.turn(first);
  }
  /** mark the vertices from `from` to now as one smooth shell */
  shell(from, to = this.count) { this.shells.push([from, to]); }

  /**
   * Join rings into a skin. rings: [{ pts: [[x,y,z]...], color: (k) => rgba | rgba, weights }],
   * every ring the same length, closed round. flip turns the faces (a mirrored part).
   * capStart / capEnd: close the end with a fan to the ring's middle.
   * The faces are turned to look outward whatever order the rings came in: a closed loft's away from the middle
   * of each pair of rings, an open one's (a sheet's) away from the point `away`.
   */
  loft(rings, { flip = false, capStart = false, capEnd = false, open = false, away = null } = {}) {
    const from = this.count;
    const first = this.idx.length;
    const n = rings[0].pts.length;
    const rows = rings.map((r) => r.pts.map((p, k) => this.vert(p, typeof r.color === 'function' ? r.color(k, p) : r.color, typeof r.weights === 'function' ? r.weights(k, p) : r.weights)));
    const last = open ? n - 1 : n;
    for (let i = 0; i + 1 < rows.length; i++) {
      for (let k = 0; k < last; k++) {
        const a = rows[i][k], b = rows[i][(k + 1) % n], c = rows[i + 1][(k + 1) % n], d = rows[i + 1][k];
        if (flip) this.quad(a, b, c, d);
        else this.quad(a, d, c, b);
      }
    }
    const cap = (row, ring, turn) => {
      const mid = [0, 0, 0];
      for (const p of ring.pts) { mid[0] += p[0] / n; mid[1] += p[1] / n; mid[2] += p[2] / n; }
      const m = this.vert(mid, typeof ring.color === 'function' ? ring.color(0, mid) : ring.color, typeof ring.weights === 'function' ? ring.weights(0, mid) : ring.weights);
      for (let k = 0; k < n; k++) {
        if (turn) this.tri(m, row[k], row[(k + 1) % n]);
        else this.tri(m, row[(k + 1) % n], row[k]);
      }
    };
    if (capStart) cap(rows[0], rings[0], flip);
    if (capEnd) cap(rows[rows.length - 1], rings[rings.length - 1], !flip);
    this.shell(from);
    // which way do the side faces look? Summed over the loft: out of it, or into it
    let outward = 0;
    const P = this.pos;
    const sidesEnd = first + (rows.length - 1) * last * 6;
    for (let t = first; t < sidesEnd; t += 3) {
      const ring = Math.floor((t - first) / (last * 6));
      let c = away;
      if (!c) {
        c = [0, 0, 0];
        for (const row of [rows[ring], rows[ring + 1]]) for (const v of row) { c[0] += P[v * 3] / (2 * n); c[1] += P[v * 3 + 1] / (2 * n); c[2] += P[v * 3 + 2] / (2 * n); }
      }
      const [a, b, d] = [this.idx[t], this.idx[t + 1], this.idx[t + 2]].map((v) => [P[v * 3] - c[0], P[v * 3 + 1] - c[1], P[v * 3 + 2] - c[2]]);
      outward += a[0] * (b[1] * d[2] - b[2] * d[1]) + a[1] * (b[2] * d[0] - b[0] * d[2]) + a[2] * (b[0] * d[1] - b[1] * d[0]);
    }
    if ((!open || away) && outward < 0) this.turn(first);
    return rows;
  }

  /** the finished arrays: smooth normals a shell, four weights a vertex */
  finish() {
    const n = this.count;
    const nor = new Float32Array(n * 3);
    const P = this.pos;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    for (let i = 0; i < this.idx.length; i += 3) {
      const ia = this.idx[i], ib = this.idx[i + 1], ic = this.idx[i + 2];
      a.fromArray(P, ia * 3); b.fromArray(P, ib * 3); c.fromArray(P, ic * 3);
      e1.subVectors(b, a); e2.subVectors(c, a); e1.cross(e2); // area-weighted
      for (const v of [ia, ib, ic]) { nor[v * 3] += e1.x; nor[v * 3 + 1] += e1.y; nor[v * 3 + 2] += e1.z; }
    }
    // vertices of one shell that share a place share a normal (a ring's seam, a cap's rim)
    for (const [from, to] of this.shells) {
      const at = new Map();
      for (let v = from; v < to; v++) {
        const key = `${Math.round(P[v * 3] * 2e4)},${Math.round(P[v * 3 + 1] * 2e4)},${Math.round(P[v * 3 + 2] * 2e4)}`;
        const list = at.get(key);
        if (list) list.push(v); else at.set(key, [v]);
      }
      for (const list of at.values()) {
        if (list.length < 2) continue;
        let x = 0, y = 0, z = 0;
        for (const v of list) { x += nor[v * 3]; y += nor[v * 3 + 1]; z += nor[v * 3 + 2]; }
        for (const v of list) { nor[v * 3] = x; nor[v * 3 + 1] = y; nor[v * 3 + 2] = z; }
      }
    }
    const joints = new Uint16Array(n * 4);
    const weights = new Float32Array(n * 4);
    for (let v = 0; v < n; v++) {
      const merged = new Map();
      for (const [bone, w] of this.wts[v]) {
        const i = typeof bone === 'number' ? bone : BONE_INDEX.get(bone);
        if (i === undefined) throw new Error('no bone ' + bone);
        merged.set(i, (merged.get(i) ?? 0) + w);
      }
      const top = [...merged.entries()].filter(([, w]) => w > 1e-4).sort((p, q) => q[1] - p[1]).slice(0, 4);
      const sum = top.reduce((s, [, w]) => s + w, 0);
      if (!(sum > 0)) throw new Error('a vertex with no weight');
      top.forEach(([i, w], k) => { joints[v * 4 + k] = i; weights[v * 4 + k] = w / sum; });
    }
    return { position: Float32Array.from(this.pos), normal: nor, color: Float32Array.from(this.col), joints, weights, index: Uint32Array.from(this.idx) };
  }
}

/** superellipse: the point at angle t on a shape of half-sizes a, b and squareness e (2 is an ellipse; more is boxier) */
export function superPoint(t, a, b, e) {
  const c = Math.cos(t), s = Math.sin(t);
  return [a * Math.sign(c) * Math.abs(c) ** (2 / e), b * Math.sign(s) * Math.abs(s) ** (2 / e)];
}

/** Catmull-Rom through rows of numbers: `per` steps between each pair of rows; ends are held */
export function smoothRows(rows, per) {
  const out = [];
  const at = (i) => rows[Math.min(rows.length - 1, Math.max(0, i))];
  for (let i = 0; i + 1 < rows.length; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const steps = typeof per === 'function' ? per(i) : per;
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push(p1.map((_, k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  out.push(rows[rows.length - 1].slice());
  return out;
}

/** weights given at rows, blended the same way (straight lines, not curves, so none goes below zero) */
export function blendWeights(sets, per) {
  const out = [];
  for (let i = 0; i + 1 < sets.length; i++) {
    const steps = typeof per === 'function' ? per(i) : per;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const m = new Map();
      for (const [b, w] of sets[i]) m.set(b, (m.get(b) ?? 0) + w * (1 - t));
      for (const [b, w] of sets[i + 1]) m.set(b, (m.get(b) ?? 0) + w * t);
      out.push([...m.entries()]);
    }
  }
  out.push(sets[sets.length - 1]);
  return out;
}

export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
