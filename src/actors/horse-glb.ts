// Reading a horse's body from its file (docs/V2-BUILD.md 7.12): a GLB with
// one skin. It reads what tools/horse/room/glb.mjs writes (the body built in
// Blender by tools/horse/room/build.sh), and a GLB of the same skeleton from another
// exporter: every primitive of every mesh is joined into one, a joint's place
// is taken from the skin's inverse bind matrix, and its parent from the node
// tree.
//
// No imports: it runs in the game, in the tools and under plain node
// (tests/horse-body.test.ts).

export interface GlbBone {
  name: string;
  /** index of the parent bone, -1 for the root */
  parent: number;
  /** where the bone turns, in the body's space at rest (m) */
  head: [number, number, number];
}

/** Points the game needs that are not joints (tools/horse/skeleton.json `marks`). */
export interface HorseMarks {
  soleFore: { z: number; toe: number; heel: number };
  soleHind: { z: number; toe: number; heel: number };
  seat: [number, number, number];
  /** triangles in the file, in this order: the body, his tack, the reins laid to the pommel */
  parts?: { body: number; tack: number; reins: number };
  /** the left bit ring (the right is its mirror), the top of the pommel, the left stirrup: each at rest */
  bit?: [number, number, number] | null;
  pommel?: [number, number, number];
  stirrup?: [number, number, number];
  /**
   * Helper bones, after the skeleton's own in the file: each stands at the head of `of`, hangs from the bone `of`
   * hangs from, and takes `share` of `of`'s turn each pose, so a joint's skin keeps its girth.
   */
  helpers?: { bone: string; of: string; share: number }[];
}

export interface HorseGlb {
  /** 3 a vertex */
  position: Float32Array;
  normal: Float32Array;
  /** 4 a vertex: coat, points, white, kind (tools/horse/glb.mjs) */
  color: Float32Array;
  /** 4 a vertex: bone indices, and their weights (summing to 1) */
  joints: Uint16Array;
  weights: Float32Array;
  index: Uint32Array;
  bones: GlbBone[];
  marks: HorseMarks | null;
  /** 2 a vertex, when every primitive of the file has them (a body that carries maps: figure-material.ts) */
  uv?: Float32Array;
  /** a second texture place a vertex, when every primitive has one (a card of fur: where it is rooted on the hide) */
  uv2?: Float32Array;
  /** runs of the index by their material's name, when the file names its materials */
  groups?: { name: string; start: number; count: number }[];
}

const COMPONENTS: Record<number, { size: number; read: (v: DataView, o: number) => number; max: number }> = {
  5120: { size: 1, read: (v, o) => v.getInt8(o), max: 127 },
  5121: { size: 1, read: (v, o) => v.getUint8(o), max: 255 },
  5122: { size: 2, read: (v, o) => v.getInt16(o, true), max: 32767 },
  5123: { size: 2, read: (v, o) => v.getUint16(o, true), max: 65535 },
  5125: { size: 4, read: (v, o) => v.getUint32(o, true), max: 4294967295 },
  5126: { size: 4, read: (v, o) => v.getFloat32(o, true), max: 1 },
};
const WIDTH: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

interface Gltf {
  asset?: { extras?: { horse?: HorseMarks } };
  accessors: { bufferView?: number; byteOffset?: number; componentType: number; count: number; type: string; normalized?: boolean }[];
  bufferViews: { byteOffset?: number; byteLength: number; byteStride?: number }[];
  meshes: { primitives: { attributes: Record<string, number>; indices?: number; mode?: number; material?: number }[] }[];
  materials?: { name?: string }[];
  nodes: { name?: string; children?: number[]; mesh?: number; skin?: number }[];
  skins: { joints: number[]; inverseBindMatrices?: number }[];
}

/** The JSON and the binary chunk of a GLB. */
export function glbChunks(buf: ArrayBuffer): { json: Gltf; bin: DataView } {
  const v = new DataView(buf);
  if (v.getUint32(0, true) !== 0x46546c67) throw new Error('not a GLB');
  let json: Gltf | null = null;
  let bin: DataView | null = null;
  for (let o = 12; o < v.byteLength; ) {
    const len = v.getUint32(o, true);
    const kind = v.getUint32(o + 4, true);
    if (kind === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, o + 8, len))) as Gltf;
    else if (kind === 0x004e4942) bin = new DataView(buf, o + 8, len);
    o += 8 + len;
  }
  if (!json || !bin) throw new Error('a GLB needs a JSON chunk and a binary chunk');
  return { json, bin };
}

/** An accessor's numbers as floats (normalized integers scaled to 0..1), `width` a row. */
function read(g: Gltf, bin: DataView, i: number): { data: Float32Array; width: number; count: number } {
  const a = g.accessors[i];
  const c = COMPONENTS[a.componentType];
  const width = WIDTH[a.type];
  const out = new Float32Array(a.count * width);
  if (a.bufferView === undefined) return { data: out, width, count: a.count };
  const bv = g.bufferViews[a.bufferView];
  const stride = bv.byteStride || c.size * width;
  const base = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
  const k = a.normalized ? 1 / c.max : 1;
  for (let n = 0; n < a.count; n++) for (let j = 0; j < width; j++) out[n * width + j] = c.read(bin, base + n * stride + j * c.size) * k;
  return { data: out, width, count: a.count };
}

/** Where a joint is at rest: the translation of the inverse of its inverse bind matrix (column-major). */
function bindPlace(m: Float32Array, o: number): [number, number, number] {
  const a = m[o], b = m[o + 4], c = m[o + 8];
  const d = m[o + 1], e = m[o + 5], f = m[o + 9];
  const g = m[o + 2], h = m[o + 6], i = m[o + 10];
  const tx = m[o + 12], ty = m[o + 13], tz = m[o + 14];
  const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g;
  const det = a * A + b * B + c * C;
  const k = 1 / det;
  // the inverse of the 3 by 3, times the translation, negated
  const x = (A * tx + (c * h - b * i) * ty + (b * f - c * e) * tz) * k;
  const y = (B * tx + (a * i - c * g) * ty + (c * d - a * f) * tz) * k;
  const z = (C * tx + (b * g - a * h) * ty + (a * e - b * d) * tz) * k;
  return [-x, -y, -z];
}

export function parseHorseGlb(buf: ArrayBuffer): HorseGlb {
  const { json: g, bin } = glbChunks(buf);
  const skin = g.skins?.[0];
  if (!skin) throw new Error('the body has no skin');
  const parentOf = new Map<number, number>();
  g.nodes.forEach((n, i) => n.children?.forEach((c) => parentOf.set(c, i)));
  const jointOf = new Map<number, number>();
  skin.joints.forEach((n, j) => jointOf.set(n, j));
  const ibm = skin.inverseBindMatrices !== undefined ? read(g, bin, skin.inverseBindMatrices).data : null;
  const bones: GlbBone[] = skin.joints.map((n, j) => {
    // the nearest ancestor that is a joint
    let p = parentOf.get(n);
    while (p !== undefined && !jointOf.has(p)) p = parentOf.get(p);
    return { name: g.nodes[n].name ?? 'bone' + j, parent: p === undefined ? -1 : jointOf.get(p)!, head: ibm ? bindPlace(ibm, j * 16) : [0, 0, 0] };
  });

  const pos: number[] = [], nor: number[] = [], col: number[] = [], jnt: number[] = [], wgt: number[] = [], idx: number[] = [];
  const uvs: number[] = [], uvs2: number[] = [];
  let twice = true;
  const groups: { name: string; start: number; count: number }[] = [];
  let mapped = true;
  for (const node of g.nodes) {
    if (node.mesh === undefined || node.skin === undefined) continue;
    for (const prim of g.meshes[node.mesh].primitives) {
      if ((prim.mode ?? 4) !== 4) continue;
      const at = prim.attributes;
      if (at.POSITION === undefined || at.JOINTS_0 === undefined || at.WEIGHTS_0 === undefined) throw new Error('a primitive of the body has no place or no weights');
      const base = pos.length / 3;
      const P = read(g, bin, at.POSITION);
      const N = at.NORMAL !== undefined ? read(g, bin, at.NORMAL) : null;
      const C = at.COLOR_0 !== undefined ? read(g, bin, at.COLOR_0) : null;
      const J = read(g, bin, at.JOINTS_0);
      const W = read(g, bin, at.WEIGHTS_0);
      const U = at.TEXCOORD_0 !== undefined ? read(g, bin, at.TEXCOORD_0) : null;
      if (!U) mapped = false;
      const U2 = at.TEXCOORD_1 !== undefined ? read(g, bin, at.TEXCOORD_1) : null;
      if (!U2) twice = false;
      const start = idx.length;
      for (let v = 0; v < P.count; v++) {
        pos.push(P.data[v * 3], P.data[v * 3 + 1], P.data[v * 3 + 2]);
        if (N) nor.push(N.data[v * 3], N.data[v * 3 + 1], N.data[v * 3 + 2]);
        else nor.push(0, 1, 0);
        if (C) col.push(C.data[v * C.width], C.data[v * C.width + 1], C.data[v * C.width + 2], C.width > 3 ? C.data[v * C.width + 3] : 1);
        else col.push(1, 0, 0, 1);
        if (U) uvs.push(U.data[v * 2], U.data[v * 2 + 1]);
        else uvs.push(0, 0);
        if (U2) uvs2.push(U2.data[v * 2], U2.data[v * 2 + 1]);
        let sum = 0;
        for (let k = 0; k < 4; k++) sum += W.data[v * 4 + k];
        for (let k = 0; k < 4; k++) {
          jnt.push(J.data[v * 4 + k]);
          wgt.push(sum > 0 ? W.data[v * 4 + k] / sum : k === 0 ? 1 : 0);
        }
      }
      if (prim.indices !== undefined) {
        const I = read(g, bin, prim.indices);
        for (let k = 0; k < I.count; k++) idx.push(base + I.data[k]);
      } else for (let k = 0; k < P.count; k++) idx.push(base + k);
      const name = prim.material !== undefined ? g.materials?.[prim.material]?.name : undefined;
      if (name === undefined) mapped = false;
      else groups.push({ name, start, count: idx.length - start });
    }
  }
  if (!pos.length) throw new Error('the body has no skinned mesh');
  return {
    position: new Float32Array(pos), normal: new Float32Array(nor), color: new Float32Array(col),
    joints: new Uint16Array(jnt), weights: new Float32Array(wgt), index: new Uint32Array(idx),
    bones, marks: g.asset?.extras?.horse ?? null,
    ...(mapped ? { uv: new Float32Array(uvs), groups } : {}),
    ...(mapped && twice ? { uv2: new Float32Array(uvs2) } : {}),
  };
}
