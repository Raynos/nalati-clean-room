// The layout the horse's body is written in (order 2.7, docs/V2-BUILD.md
// 7.12): a GLB with one mesh of one primitive and one skin on the 45 bones
// of tools/horse/skeleton.json, in that file's order. Bones are written as
// places only (no rest turn), so a joint's axes are the body's own: +z his
// nose, +x his left, y up. Weights are four bytes that sum to 255. What the
// game needs that is not a joint rides in asset.extras.horse: the soles and
// the seat (the skeleton's marks), and the model's own marks: `parts`, how
// many triangles are the body, then his tack, then the reins laid to the
// pommel (in that order in the file, so a bare horse draws the first run
// only); `bit`, the left bit ring; `pommel`; `stirrup`.
//
// The clean room's additions (Horse A's writer is tools/horse/glb.mjs):
//   - TEXCOORD_0, the place of a vertex in the body's textures
//     (public/horse/horse-n.png, horse-m.png);
//   - helper bones after the 45, in `model.helpers` ({ bone, of, parent,
//     head, share }): a helper stands at the head of `of`, is a child of
//     `parent` (the bone `of` hangs from), and each frame takes `share` of
//     `of`'s turn. The rule rides in asset.extras.horse.helpers.
//
// Vertex colour is four bytes, a mask and not a colour, so one body wears
// any coat. Alpha is the kind of surface: 1 coat, 0.8 long hair, 0.6 horn,
// 0.4 eye, 0.3 iron, 0.2 leather, 0.1 a rein, 0 cloth.
//   - coat: r coat, g points (legs, muzzle), and b the order of a white
//     marking: 0 none, and the higher the number the less white a horse
//     needs to show it (a star before a blaze before a sock). The game draws
//     white where b is over a mark it works out from the coat's `white` and
//     the horse's seed (whiteMark, src/actors/horse-body.ts);
//   - long hair (mane, forelock, tail): the points' colour; r is how free
//     the hair is to move, 0 at its root to 1 at its tip, and the vertex
//     shader streams it by that;
//   - below 0.7 (horn, eye, iron, leather, cloth) the surface has a colour
//     of its own whatever the coat, and r, g, b carry it, linear.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const SKELETON = JSON.parse(readFileSync(join(here, '../skeleton.json'), 'utf8'));
export const BONES = SKELETON.bones;
export const BONE_INDEX = new Map(BONES.map((b, i) => [b.name, i]));

/** four weights as bytes that sum to 255 (the largest remainders take what rounding left) */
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
 * model: { position, normal, color (4 a vertex, 0..1), joints (4 a vertex, indices into BONES), weights (4 a vertex), index }
 * Returns the GLB as a Buffer.
 */
export function writeHorseGlb(model) {
  const n = model.position.length / 3;
  const helpers = model.helpers ?? [];
  const BONES = [...SKELETON.bones, ...helpers.map((h) => ({ name: h.bone, parent: h.parent, head: h.head }))];
  const BONE_INDEX = new Map(BONES.map((b, i) => [b.name, i]));
  const wide = n > 65535;
  const parts = [];
  const views = [];
  const accessors = [];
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
  const aUv = model.uv ? acc({ bufferView: push(Float32Array.from(model.uv), 34962), componentType: 5126, count: n, type: 'VEC2' }) : -1;

  const jnt = new Uint8Array(n * 4);
  const wgt = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const w = weightBytes([model.weights[i * 4], model.weights[i * 4 + 1], model.weights[i * 4 + 2], model.weights[i * 4 + 3]]);
    for (let k = 0; k < 4; k++) {
      wgt[i * 4 + k] = w[k];
      // a joint with no weight is written as joint 0 (the glTF rule)
      jnt[i * 4 + k] = w[k] ? model.joints[i * 4 + k] : 0;
    }
  }
  const aJnt = acc({ bufferView: push(jnt, 34962), componentType: 5121, count: n, type: 'VEC4' });
  const aWgt = acc({ bufferView: push(wgt, 34962), componentType: 5121, normalized: true, count: n, type: 'VEC4' });

  const ibm = new Float32Array(BONES.length * 16);
  BONES.forEach((b, j) => {
    ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b.head[0], -b.head[1], -b.head[2], 1], j * 16);
  });
  const aIbm = acc({ bufferView: push(ibm), componentType: 5126, count: BONES.length, type: 'MAT4' });

  const nodes = BONES.map((b) => {
    const p = b.parent === null ? [0, 0, 0] : BONES[BONE_INDEX.get(b.parent)].head;
    const kids = BONES.map((c, i) => (c.parent === b.name ? i : -1)).filter((i) => i >= 0);
    return { name: b.name, translation: [b.head[0] - p[0], b.head[1] - p[1], b.head[2] - p[2]], ...(kids.length ? { children: kids } : {}) };
  });
  nodes.push({ name: 'horse', mesh: 0, skin: 0 });
  const roots = BONES.map((b, i) => (b.parent === null ? i : -1)).filter((i) => i >= 0);
  const json = {
    asset: { version: '2.0', generator: 'nalati horse clean room, blender/build.py and tools/pack.mjs', extras: { horse: { soleFore: SKELETON.marks.soleFore, soleHind: SKELETON.marks.soleHind, seat: SKELETON.marks.seat, ...(model.marks ?? {}), ...(helpers.length ? { helpers: helpers.map((h) => ({ bone: h.bone, of: h.of, share: h.share })) } : {}) } } },
    scene: 0,
    scenes: [{ nodes: [...roots, nodes.length - 1] }],
    nodes,
    meshes: [{ name: 'horse', primitives: [{ attributes: { POSITION: aPos, NORMAL: aNor, COLOR_0: aCol, JOINTS_0: aJnt, WEIGHTS_0: aWgt, ...(aUv >= 0 ? { TEXCOORD_0: aUv } : {}) }, indices: aIndex, mode: 4, material: 0 }] }],
    // one named material: the game's reader hands out texture places only to a file whose primitives name theirs
    materials: [{ name: 'horse' }],
    skins: [{ name: 'horse', joints: BONES.map((_, i) => i), skeleton: roots[0], inverseBindMatrices: aIbm }],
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
export function countsOf(model) {
  const used = new Set();
  let most = 0;
  const n = model.position.length / 3;
  for (let i = 0; i < n; i++) {
    let k = 0;
    for (let j = 0; j < 4; j++) if (model.weights[i * 4 + j] > 0) { used.add(model.joints[i * 4 + j]); k++; }
    most = Math.max(most, k);
  }
  return { triangles: model.index.length / 3, vertices: n, bonesWeighted: used.size, mostWeights: most };
}
