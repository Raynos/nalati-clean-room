// The first warning on the ground and the first blade's arc are linked before the title, not as first drawn: the
// effects hold one of each from the start, hidden, and the engine's warm walks hidden things too.
// Run: node tests/fx-warm.test.ts

import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { Fx } from '../src/gfx/fx.ts';

const fx = new Fx(64);
const meshes: THREE.Mesh[] = [];
fx.group.traverse((o) => {
  const m = o as THREE.Mesh;
  if (m.isMesh && (m.material as THREE.ShaderMaterial).isShaderMaterial && o !== fx.particles.mesh) meshes.push(m);
});
assert.equal(meshes.length, 2, `an arc and a warning from the start (${meshes.length})`);
assert.ok(meshes.every((m) => !m.visible), 'both hidden');
console.log('ok - the effects hold an arc and a warning from the start, hidden');

// the warm walks everything in the scene, hidden or not
const src = fs.readFileSync(new URL('../src/core/engine.ts', import.meta.url).pathname, 'utf8');
const warm = src.slice(src.indexOf('  warm(): Promise<unknown> {'), src.indexOf('  private blit('));
assert.ok(/scene\.traverse\(/.test(warm) && !/traverseVisible/.test(warm), 'warm() walks hidden things too');
console.log('ok - the engine warm walks hidden things');
console.log('# 2 passed');
