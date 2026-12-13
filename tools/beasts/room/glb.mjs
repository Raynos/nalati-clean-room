// The layout a beast's body is written in: the bodies' own (tools/bodies/
// kit.mjs writeBodyGlb: one mesh, one primitive, one skin, bones as places
// only, weights as four bytes that sum to 255, what the game needs that is
// not a joint in asset.extras.body), with two texture places a vertex:
//   TEXCOORD_0  a vertex's place in its own map: the hide's maps for the
//               hide, the fur's map for a card of fur;
//   TEXCOORD_1  where it is rooted on the hide (a card wears the coat that
//               grows there; the hide's own place again for the hide).
// The primitive names its material `pelt`: the game's reader hands out
// texture places only to a file whose primitives name theirs.
//
// Vertex colour is four bytes, a mask; alpha is the kind of surface
// (blender/parts.py; src/actors/pelt-material.ts reads it the same way).

function weightBytes(w) {
  const sum = w[0] + w[1] + w[2] + w[3] || 1;
  const x = w.map((v) => (v / sum) * 255);
  const out = x.map(Math.floor);
  let left = 255 - out.reduce((a, b) => a + b, 0);
  const order = [0, 1, 2, 3].sort((a, b) => (x[b] - out[b]) - (x[a] - out[a]));
  for (let k = 0; left > 0; k = (k + 1) % 4, left--) out[order[k]]++;
  return out;
}

/** model: { position, normal, uv, uv2, color, joints, weights, index }; skeleton: { bones: [{ name, parent, head }] }. Returns the GLB as a Buffer. */
export function writeBeastGlb(model, skeleton, extras) {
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
  const aUv = acc({ bufferView: push(Float32Array.from(model.uv), 34962), componentType: 5126, count: n, type: 'VEC2' });
  const aUv2 = acc({ bufferView: push(Float32Array.from(model.uv2), 34962), componentType: 5126, count: n, type: 'VEC2' });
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
    const p = b.parent === null ? [0, 0, 0] : BONES[INDEX.get(b.parent)].head;
    const kids = BONES.map((c, i) => (c.parent === b.name ? i : -1)).filter((i) => i >= 0);
    return { name: b.name, translation: [b.head[0] - p[0], b.head[1] - p[1], b.head[2] - p[2]], ...(kids.length ? { children: kids } : {}) };
  });
  nodes.push({ name: extras.name, mesh: 0, skin: 0 });
  const roots = BONES.map((b, i) => (b.parent === null ? i : -1)).filter((i) => i >= 0);
  const json = {
    asset: { version: '2.0', generator: 'nalati tools/beasts/room', extras: { body: extras } },
    scene: 0,
    scenes: [{ nodes: [...roots, nodes.length - 1] }],
    nodes,
    meshes: [{ name: extras.name, primitives: [{ attributes: { POSITION: aPos, NORMAL: aNor, COLOR_0: aCol, TEXCOORD_0: aUv, TEXCOORD_1: aUv2, JOINTS_0: aJnt, WEIGHTS_0: aWgt }, indices: aIndex, mode: 4, material: 0 }] }],
    materials: [{ name: 'pelt' }],
    skins: [{ name: extras.name, joints: BONES.map((_, i) => i), skeleton: roots[0], inverseBindMatrices: aIbm }],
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
