// The kit the people and the animals are built with (order 2.9): the horse's
// lofted rings (tools/horse/code/loft.mjs) on any skeleton, a few shapes the
// horse did not need (a tube along a path, a ball, a tuft), and the horse's
// file layout written for any skeleton (tools/horse/glb.mjs is the horse's
// alone: it writes the 45 bones of tools/horse/skeleton.json).
//
// A body is one mesh of one primitive and one skin. Bones are places only, so
// a joint's axes are the body's own: +z its nose, +x its left, y up, the
// ground at y = 0. The points the game needs that are not joints ride in
// asset.extras.body.
//
// Vertex colour is four bytes. Alpha is the kind of surface, and says what
// r, g, b mean (src/actors/body-material.ts reads it the same way):
//   1.0 pelt       a mask: r coat, g points, b white (short hair)
//   0.8 long hair  the same mask (wool, a ruff, a tail): lit as one soft mass
//   0.7 skin       a colour
//   0.6 horn       a colour (hoof, claw, nail, tooth)
//   0.5 hair       a colour (a person's hair, beard, brow)
//   0.4 eye        a colour, wet
//   0.3 dyed cloth a mask: r coat, g trim, b sash (so a rider can change coats)
//   0.2 leather    a colour
//   0.1 metal      a colour, bright
//   0.0 cloth      a colour, matte
// Colours are linear.
import * as THREE from 'three';
import { Body as Loft, blendWeights, lerp, smoothRows, sstep, superPoint } from '../horse/code/loft.mjs';

export { blendWeights, lerp, smoothRows, sstep, superPoint };
export const TAU = Math.PI * 2;

export const KIND = { pelt: 1, long: 0.8, skin: 0.7, horn: 0.6, hair: 0.5, eye: 0.4, dyed: 0.3, leather: 0.2, metal: 0.1, cloth: 0 };

/** an sRGB hex as linear r, g, b with a kind: a colour of its own */
export function paint(hex, kind, k = 1) {
  const c = new THREE.Color(hex);
  return [Math.min(1, c.r * k), Math.min(1, c.g * k), Math.min(1, c.b * k), kind];
}
export const mixColor = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), t < 0.5 ? a[3] : b[3]];

/** a hash of two whole numbers, 0..1 */
export function hash2(i, j, seed = 0) {
  let h = (i * 374761393 + j * 668265263 + seed * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
/** smooth value noise over a plane, 0..1; `wrapU` makes u repeat after that many cells */
export function noise2(u, v, seed = 0, wrapU = 0) {
  const iu = Math.floor(u), iv = Math.floor(v);
  const fu = u - iu, fv = v - iv;
  const su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv);
  const w = (i) => (wrapU ? ((i % wrapU) + wrapU) % wrapU : i);
  const a = hash2(w(iu), iv, seed), b = hash2(w(iu + 1), iv, seed), c = hash2(w(iu), iv + 1, seed), d = hash2(w(iu + 1), iv + 1, seed);
  return lerp(lerp(a, b, su), lerp(c, d, su), sv);
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const V = (p) => new THREE.Vector3(p[0], p[1], p[2]);

/** A body on a skeleton: { bones: [{ name, parent, head: [x, y, z] }] }. Weights name bones. */
export class Body extends Loft {
  constructor(skeleton) {
    super();
    this.skeleton = skeleton;
    this.boneIndex = new Map(skeleton.bones.map((b, i) => [b.name, i]));
  }
  bone(name) {
    const i = this.boneIndex.get(name);
    if (i === undefined) throw new Error('no bone ' + name);
    return i;
  }
  head(name) { return this.skeleton.bones[this.bone(name)].head; }
  vert(p, color, weights) {
    return super.vert(p, color, weights.map(([b, w]) => [typeof b === 'number' ? b : this.bone(b), w]));
  }
  /** a vertex whose normal is known (a surface written as a field: its gradient), kept over the faces' own */
  setNormal(v, n) {
    (this.normals ||= new Map()).set(v, n);
  }
  /** drop every triangle whose three vertices all pass `drop(v)` (a mouth cut open in a closed skin) */
  cut(drop) {
    const keep = [];
    for (let t = 0; t < this.idx.length; t += 3) {
      const a = this.idx[t], b = this.idx[t + 1], c = this.idx[t + 2];
      if (drop(a) && drop(b) && drop(c)) continue;
      keep.push(a, b, c);
    }
    this.idx = keep;
  }
  finish() {
    const out = super.finish();
    if (this.normals) for (const [v, n] of this.normals) out.normal.set(n, v * 3);
    return out;
  }

  /**
   * A tube along a path. stations: [{ at: [x, y, z], r | [rx, ry], color, weights, e, up }].
   * Each ring lies square to the path; `side` is the ring's own x (default the world's x where it can be),
   * rx along `side`, ry along the third axis. m points a ring, the first on +ry, going round by +side.
   */
  tube(stations, { m = 8, flip = false, capStart = true, capEnd = true, side = [1, 0, 0], shape } = {}) {
    const n = stations.length;
    const rings = stations.map((s, i) => {
      const p = V(s.at);
      const prev = V(stations[Math.max(0, i - 1)].at), next = V(stations[Math.min(n - 1, i + 1)].at);
      const t = _a.copy(next).sub(prev).normalize();
      const sx = _b.fromArray(s.side || side);
      // the ring's x: `side` made square to the path
      sx.addScaledVector(t, -sx.dot(t));
      if (sx.lengthSq() < 1e-8) sx.set(0, 1, 0).addScaledVector(t, -t.y);
      sx.normalize();
      const sy = _c.crossVectors(t, sx).normalize();
      const [rx, ry] = Array.isArray(s.r) ? s.r : [s.r, s.r];
      const e = s.e ?? 2;
      const pts = [];
      for (let k = 0; k < m; k++) {
        const a = (k / m) * TAU;
        let [dy, dx] = superPoint(a, ry, rx, e);
        if (shape) { const f = shape(a, i, s); dx *= f; dy *= f; }
        pts.push([p.x + sx.x * dx + sy.x * dy, p.y + sx.y * dx + sy.y * dy, p.z + sx.z * dx + sy.z * dy]);
      }
      return { pts, color: s.color, weights: s.weights };
    });
    return this.loft(rings, { flip, capStart, capEnd });
  }

  /** A ball: radii [rx, ry, rz] about `at`; color(lat 0 top..1 bottom, lon 0..1 from +z round by +x, p) or a colour. */
  ball(at, radii, { m = 10, n = 7, color, weights, flip = false, tilt = 0 } = {}) {
    const rings = [];
    const c = Math.cos(tilt), s = Math.sin(tilt);
    for (let j = 1; j < n; j++) {
      const lat = (j / n) * Math.PI;
      const y = Math.cos(lat), r = Math.sin(lat);
      const pts = [];
      for (let k = 0; k < m; k++) {
        const a = (k / m) * TAU;
        const x = Math.sin(a) * r * radii[0], yy = y * radii[1], z = Math.cos(a) * r * radii[2];
        pts.push([at[0] + x, at[1] + yy * c - z * s, at[2] + yy * s + z * c]);
      }
      rings.push({ pts, color: typeof color === 'function' ? (k, p) => color(j / n, k / m, p) : color, weights });
    }
    return this.loft(rings, { flip, capStart: true, capEnd: true });
  }

  /** A flat tuft of hair: a leaf from `root` to `tip`, `w` wide at its widest, lying across `across`, a little thick. */
  tuft(root, tip, w, across, color, weights, { thick = 0.25, m = 4, belly = 0.38 } = {}) {
    const a = V(root), b = V(tip);
    const st = [];
    for (let i = 0; i <= m; i++) {
      const t = i / m;
      const k = t < belly ? sstep(-0.25, belly, t) : 1 - sstep(belly, 1.02, t) * 0.96;
      const p = a.clone().lerp(b, t);
      st.push({ at: [p.x, p.y, p.z], r: [Math.max(0.0015, (w / 2) * k), Math.max(0.001, (w / 2) * k * thick)], color: typeof color === 'function' ? color(t) : color, weights: typeof weights === 'function' ? weights(t) : weights });
    }
    return this.tube(st, { m: 6, side: across, capStart: false, capEnd: true });
  }
}

/** four weights as bytes that sum to 255 */
function weightBytes(w) {
  const sum = w[0] + w[1] + w[2] + w[3] || 1;
  const x = w.map((v) => (v / sum) * 255);
  const out = x.map(Math.floor);
  let left = 255 - out.reduce((a, b) => a + b, 0);
  const order = [0, 1, 2, 3].sort((a, b) => (x[b] - out[b]) - (x[a] - out[a]));
  for (let k = 0; left > 0; k = (k + 1) % 4, left--) out[order[k]]++;
  return out;
}

/**
 * A body as a GLB, in the horse's layout (tools/horse/glb.mjs) on this skeleton.
 * model: what Body.finish() gives. extras: what rides in asset.extras.body.
 */
export function writeBodyGlb(model, skeleton, extras = {}) {
  const BONES = skeleton.bones;
  const INDEX = new Map(BONES.map((b, i) => [b.name, i]));
  const n = model.position.length / 3;
  const wide = n > 65535;
  const parts = [], views = [], accessors = [];
  let at = 0;
  const push = (bytes, target) => {
    const pad = (4 - (bytes.byteLength % 4)) % 4;
    views.push({ buffer: 0, byteOffset: at, byteLength: bytes.byteLength, ...(target ? { target } : {}) });
    parts.push(Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength));
    if (pad) parts.push(Buffer.alloc(pad));
    at += bytes.byteLength + pad;
    return views.length - 1;
  };
  const acc = (a) => { accessors.push(a); return accessors.length - 1; };

  const index = wide ? Uint32Array.from(model.index) : Uint16Array.from(model.index);
  const aIndex = acc({ bufferView: push(index, 34963), componentType: wide ? 5125 : 5123, count: index.length, type: 'SCALAR' });
  const pos = Float32Array.from(model.position);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], pos[i * 3 + k]); max[k] = Math.max(max[k], pos[i * 3 + k]); }
  const aPos = acc({ bufferView: push(pos, 34962), componentType: 5126, count: n, type: 'VEC3', min, max });
  const nor = Float32Array.from(model.normal);
  for (let i = 0; i < n; i++) {
    const l = Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1;
    nor[i * 3] /= l; nor[i * 3 + 1] /= l; nor[i * 3 + 2] /= l;
  }
  const aNor = acc({ bufferView: push(nor, 34962), componentType: 5126, count: n, type: 'VEC3' });
  const col = new Uint8Array(n * 4);
  for (let i = 0; i < n * 4; i++) col[i] = Math.round(Math.min(1, Math.max(0, model.color[i])) * 255);
  const aCol = acc({ bufferView: push(col, 34962), componentType: 5121, normalized: true, count: n, type: 'VEC4' });
  const jnt = new Uint8Array(n * 4), wgt = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const w = weightBytes([model.weights[i * 4], model.weights[i * 4 + 1], model.weights[i * 4 + 2], model.weights[i * 4 + 3]]);
    for (let k = 0; k < 4; k++) {
      wgt[i * 4 + k] = w[k];
      jnt[i * 4 + k] = w[k] ? model.joints[i * 4 + k] : 0;
    }
  }
  const aJnt = acc({ bufferView: push(jnt, 34962), componentType: 5121, count: n, type: 'VEC4' });
  const aWgt = acc({ bufferView: push(wgt, 34962), componentType: 5121, normalized: true, count: n, type: 'VEC4' });
  const ibm = new Float32Array(BONES.length * 16);
  BONES.forEach((b, j) => ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b.head[0], -b.head[1], -b.head[2], 1], j * 16));
  const aIbm = acc({ bufferView: push(ibm), componentType: 5126, count: BONES.length, type: 'MAT4' });

  const nodes = BONES.map((b) => {
    const p = b.parent == null ? [0, 0, 0] : BONES[INDEX.get(b.parent)].head;
    const kids = BONES.map((c, i) => (c.parent === b.name ? i : -1)).filter((i) => i >= 0);
    return { name: b.name, translation: [b.head[0] - p[0], b.head[1] - p[1], b.head[2] - p[2]], ...(kids.length ? { children: kids } : {}) };
  });
  const name = skeleton.name || 'body';
  nodes.push({ name, mesh: 0, skin: 0 });
  const roots = BONES.map((b, i) => (b.parent == null ? i : -1)).filter((i) => i >= 0);
  const json = {
    asset: { version: '2.0', generator: 'nalati tools/bodies', extras: { body: { name, ...extras } } },
    scene: 0,
    scenes: [{ nodes: [...roots, nodes.length - 1] }],
    nodes,
    meshes: [{ name, primitives: [{ attributes: { POSITION: aPos, NORMAL: aNor, COLOR_0: aCol, JOINTS_0: aJnt, WEIGHTS_0: aWgt }, indices: aIndex, mode: 4 }] }],
    skins: [{ name, joints: BONES.map((_, i) => i), skeleton: roots[0], inverseBindMatrices: aIbm }],
    accessors,
    bufferViews: views,
    buffers: [{ byteLength: at }],
  };
  let text = Buffer.from(JSON.stringify(json), 'utf8');
  if (text.length % 4) text = Buffer.concat([text, Buffer.alloc(4 - (text.length % 4), 0x20)]);
  const bin = Buffer.concat(parts);
  const head = Buffer.alloc(12);
  head.writeUInt32LE(0x46546c67, 0);
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(12 + 8 + text.length + 8 + bin.length, 8);
  const jh = Buffer.alloc(8);
  jh.writeUInt32LE(text.length, 0);
  jh.writeUInt32LE(0x4e4f534a, 4);
  const bh = Buffer.alloc(8);
  bh.writeUInt32LE(bin.length, 0);
  bh.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([head, jh, text, bh, bin]);
}

/** What a body holds, for a README or a log. */
export function countsOf(model, skeleton) {
  const used = new Set();
  let most = 0;
  const n = model.position.length / 3;
  for (let i = 0; i < n; i++) {
    let k = 0;
    for (let j = 0; j < 4; j++) if (model.weights[i * 4 + j] > 0) { used.add(model.joints[i * 4 + j]); k++; }
    most = Math.max(most, k);
  }
  return { triangles: model.index.length / 3, vertices: n, bones: skeleton.bones.length, bonesWeighted: used.size, mostWeights: most };
}
