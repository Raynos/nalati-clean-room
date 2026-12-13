#!/usr/bin/env node
// Make the bodies of order 2.9 and put each where the game loads it:
// public/bodies/<name>.glb (docs/V2-BUILD.md 7.12: a script to a GLB to the
// turntable). Every body is built in code from lofted rings; nothing here
// reads a mesh from anywhere.
//
//   node tools/bodies/make.mjs            all of them
//   node tools/bodies/make.mjs sheep wolf only these
//
// The rider is no longer made here: public/bodies/rider.glb and its maps in
// public/bodies/rider/ are built in Blender by script in the rider's room and
// put here by its tools/port.mjs (docs/look/rider/README.md). `all of them`
// leaves him be; naming him writes the old body built in code over him.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { countsOf, writeBodyGlb } from './kit.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** bodies that come from elsewhere now, which a run without names must not write over */
export const PORTED = ['rider', 'marat', 'far-rider', 'wolf', 'sheep'];

/** every body: its name and how it is built ({ model, skeleton, extras }) */
export const MAKERS = {
  sheep: async () => (await import('./sheep.mjs')).buildSheep(1),
  wolf: async () => (await import('./wolf.mjs')).buildWolf(1),
  rider: async () => (await import('./human.mjs')).buildPerson('rider'),
  marat: async () => (await import('./human.mjs')).buildPerson('marat'),
  'far-rider': async () => (await import('./human.mjs')).buildPerson('far-rider'),
};

export async function make(name) {
  const built = await MAKERS[name]();
  const bytes = writeBodyGlb(built.model, built.skeleton, built.extras);
  return { ...built, bytes, counts: countsOf(built.model, built.skeleton) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(MAKERS).filter((n) => !PORTED.includes(n));
  mkdirSync(join(ROOT, 'public/bodies'), { recursive: true });
  for (const name of names) {
    if (!MAKERS[name]) throw new Error('no body ' + name);
    const b = await make(name);
    writeFileSync(join(ROOT, 'public/bodies', name + '.glb'), b.bytes);
    const c = b.counts;
    console.log(`${name}: public/bodies/${name}.glb, ${c.triangles} triangles, ${c.vertices} vertices, ${c.bones} bones (${c.bonesWeighted} weighted, ${c.mostWeights} a vertex at most), ${(b.bytes.length / 1024).toFixed(0)} KB`);
  }
}
