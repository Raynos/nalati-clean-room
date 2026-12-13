#!/usr/bin/env node
// Pack a horse's body (order 2.7; docs/V2-BUILD.md 7.12): read the GLB a
// route wrote (Blender's exporter, or tools/horse/code/), check it is the
// skeleton of tools/horse/skeleton.json, and write it again in the one layout
// the game loads (tools/horse/glb.mjs), so the file does not say which route
// made it.
//
//   node tools/horse/pack.mjs <raw.glb> <out.glb>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseHorseGlb } from '../../src/actors/horse-glb.ts';
import { BONES, BONE_INDEX, countsOf, writeHorseGlb } from './glb.mjs';

export function pack(rawPath, outPath) {
  const raw = readFileSync(rawPath);
  const m = parseHorseGlb(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
  // the bones by name, in the skeleton's order
  const to = m.bones.map((b) => {
    const i = BONE_INDEX.get(b.name);
    if (i === undefined) throw new Error(`a bone the skeleton does not have: ${b.name}`);
    return i;
  });
  const missing = BONES.filter((b) => !m.bones.some((x) => x.name === b.name)).map((b) => b.name);
  if (missing.length) throw new Error('bones missing from the body: ' + missing.join(', '));
  let worst = 0;
  m.bones.forEach((b, j) => {
    const h = BONES[to[j]].head;
    worst = Math.max(worst, Math.hypot(b.head[0] - h[0], b.head[1] - h[1], b.head[2] - h[2]));
  });
  if (worst > 0.002) throw new Error(`a joint is ${(worst * 1000).toFixed(1)} mm from the skeleton's`);
  const joints = Uint16Array.from(m.joints, (j) => to[j]);
  const model = { ...m, joints };
  const out = writeHorseGlb(model);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, out);
  return { ...countsOf(model), bones: m.bones.length, bytes: out.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [rawPath, outPath] = process.argv.slice(2);
  if (!rawPath || !outPath) { console.error('usage: node tools/horse/pack.mjs <raw.glb> <out.glb>'); process.exit(2); }
  const c = pack(rawPath, outPath);
  console.log(`packed ${outPath}: ${c.triangles} triangles, ${c.vertices} vertices, ${c.bones} bones (${c.bonesWeighted} weighted, ${c.mostWeights} a vertex at most), ${(c.bytes / 1024).toFixed(0)} KB`);
}
