#!/usr/bin/env node
// The hand slice's proof that it is off by default (docs/look/hand-slice/README.md; the graphics bible, 1.8b:
// "diff the shader text to prove it"). With no ?hand flag every shader the slice touched is the text it was before
// the slice: this builds the land's materials from two source trees in node (no `location`, so no hand) and compares
// their shader strings, their uniforms' starting values and the grass's blades.
//
//   git archive <commit before the slice> src package.json | tar -x -C <dir>; ln -s "$PWD/node_modules" <dir>/
//   node tools/look/hand-same.mjs <dir> "$PWD"
import { createHash } from 'node:crypto';
import { join } from 'node:path';
const [a, b] = process.argv.slice(2);
const h = (s) => createHash('sha1').update(s).digest('hex').slice(0, 10);
async function shaders(root) {
  const out = {};
  const imp = (p) => import(join(root, p));
  const { GLSL_LIGHT, GLSL_COMMON, GLSL_SHADOW, GLSL_GROUND } = await imp('src/gfx/globals.ts');
  out.light = GLSL_LIGHT; out.common = GLSL_COMMON; out.shadow = GLSL_SHADOW; out.ground = GLSL_GROUND;
  const { paintMaterial } = await imp('src/gfx/materials.ts');
  const opts = {
    spruce: { sway: 0.035, snow: true, wrap: 0.42, sheen: 0.3, brush: 0.22, brushScale: 0.55, vary: 0.4, doubleSide: true, seeThrough: true, prune: true, hand: 'leaf' },
    rock: { snow: true, wrap: 0.1, sheen: 0.05, brush: 0.2, brushScale: 0.5, vary: 0.25, hand: 'rock' },
    far: { wrap: 0.42, sheen: 0.2, brush: 0.22, brushScale: 0.55, vary: 0.4, doubleSide: true, hand: 'belt' },
    body: { skinned: true, cloth: true, doubleSide: true, nearFade: true, wrap: 0.2 },
    storm: { skinned: true, storm: true },
    plain: {},
  };
  for (const [k, o] of Object.entries(opts)) {
    const m = paintMaterial(o);
    out['paint.' + k] = m.vertexShader + '\n@@\n' + m.fragmentShader + '\n@@\n' + JSON.stringify(m.defines) + JSON.stringify(m.uniforms.uBrush.value);
  }
  const { Sky } = await imp('src/world/sky.ts');
  const sky = new Sky();
  out.sky = sky.mesh.material.vertexShader + sky.mesh.material.fragmentShader;
  const { Grass } = await imp('src/world/grass.ts');
  const g = new Grass({ heightAt: () => 0 }, { grass: 1, grassRange: 150 });
  g.group.children.forEach((m, i) => {
    const geo = m.geometry;
    out['grass.' + i] = m.material.vertexShader + m.material.fragmentShader + JSON.stringify(m.material.uniforms.uFade.value) + m.material.uniforms.uWidth.value
      + ' idx ' + geo.index.count + ' ' + h(Buffer.from(geo.getAttribute('aBlade').array.buffer).toString('base64'));
  });
  const { GRID_N } = await imp('src/world/layout.ts');
  const { buildTerrain } = await imp('src/world/terrain.ts');
  const t = buildTerrain({ heights: new Float32Array(GRID_N * GRID_N), heightAt: () => 0 }, 150);
  out.terrain = t.mesh.material.vertexShader + t.mesh.material.fragmentShader + t.mesh.material.uniforms.uGrassRange.value;
  out.back = t.backdrop.material.vertexShader + t.backdrop.material.fragmentShader;
  return out;
}
const A = await shaders(a), B = await shaders(b);
let bad = 0;
for (const k of Object.keys(A)) {
  const same = A[k] === B[k];
  if (!same) bad++;
  console.log((same ? 'same ' : 'DIFF ') + k.padEnd(14) + h(A[k]) + ' ' + h(B[k]) + ' ' + A[k].length + ' chars');
}
console.log(bad ? `same: FAIL ${bad} differ` : `same: OK ${Object.keys(A).length} shader sets are byte for byte HEAD's with no flag`);
