// minimal glTF skeleton + animation evaluator (node), using three's math
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
export function loadGlb(path) {
  const b = readFileSync(path);
  const len = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + len).toString());
  const binStart = 20 + len + 8;
  const bin = b.subarray(binStart, binStart + b.readUInt32LE(20 + len));
  const acc = (i) => {
    const a = j.accessors[i], bv = j.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const off = (bv.byteOffset || 0) + (a.byteOffset || 0);
    if (a.componentType !== 5126) throw new Error('ctype ' + a.componentType);
    const stride = bv.byteStride || n * 4;
    const out = new Float32Array(a.count * n);
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = bin.readFloatLE(off + k * stride + c * 4);
    return { n, data: out, count: a.count };
  };
  const parent = new Array(j.nodes.length).fill(-1);
  j.nodes.forEach((nd, i) => (nd.children || []).forEach((c) => (parent[c] = i)));
  const byName = new Map(j.nodes.map((nd, i) => [nd.name, i]));
  const anims = new Map();
  for (const a of j.animations || []) {
    const ch = a.channels.map((c) => {
      const s = a.samplers[c.sampler];
      return { node: c.target.node, path: c.target.path, t: acc(s.input).data, v: acc(s.output), interp: s.interpolation || 'LINEAR' };
    });
    let dur = 0; for (const c of ch) dur = Math.max(dur, c.t[c.t.length - 1]);
    anims.set(a.name, { ch, dur });
  }
  return { j, parent, byName, anims };
}
function sample(c, t) {
  const T = c.t, n = c.v.n, d = c.v.data;
  if (t <= T[0]) return Array.from(d.subarray(0, n));
  if (t >= T[T.length - 1]) return Array.from(d.subarray((T.length - 1) * n, T.length * n));
  let i = 0; while (T[i + 1] < t) i++;
  const w = (t - T[i]) / (T[i + 1] - T[i]);
  const a = d.subarray(i * n, i * n + n), b = d.subarray((i + 1) * n, (i + 1) * n + n);
  if (c.path === 'rotation') {
    const q = new THREE.Quaternion(...a).slerp(new THREE.Quaternion(...b), c.interp === 'STEP' ? 0 : w);
    return [q.x, q.y, q.z, q.w];
  }
  return Array.from(a, (x, k) => (c.interp === 'STEP' ? x : x + (b[k] - x) * w));
}
/** world matrices of every node at time t of animation name (null: rest) */
export function pose(G, name, t) {
  const { j, parent } = G;
  const trs = j.nodes.map((nd) => ({ t: nd.translation || [0, 0, 0], r: nd.rotation || [0, 0, 0, 1], s: nd.scale || [1, 1, 1] }));
  if (name) {
    const A = G.anims.get(name);
    for (const c of A.ch) {
      const v = sample(c, t);
      if (c.path === 'translation') trs[c.node].t = v;
      else if (c.path === 'rotation') trs[c.node].r = v;
      else if (c.path === 'scale') trs[c.node].s = v;
    }
  }
  const local = trs.map((x) => new THREE.Matrix4().compose(new THREE.Vector3(...x.t), new THREE.Quaternion(...x.r), new THREE.Vector3(...x.s)));
  const world = new Array(j.nodes.length);
  const get = (i) => {
    if (world[i]) return world[i];
    const m = parent[i] < 0 ? local[i].clone() : get(parent[i]).clone().multiply(local[i]);
    return (world[i] = m);
  };
  for (let i = 0; i < j.nodes.length; i++) get(i);
  return world;
}
export const posOf = (m) => new THREE.Vector3().setFromMatrixPosition(m);
