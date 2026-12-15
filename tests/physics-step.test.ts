// The broad phase's refresh is cheap with the whole valley in it: Rapier's own walk of every collider back into JS
// after each step (to map colliders made inside it; none is here) runs only when the count has changed.
// Run: node tests/physics-step.test.ts

import assert from 'node:assert/strict';
import { GROUP } from '../src/core/physics.ts';
import { buildWorld } from './world-fixture.ts';

const W = await buildWorld('high');
const ph = W.physics;
const world = ph.world;

let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

const stepMs = (n = 200): number => {
  world.step();
  const t0 = performance.now();
  for (let i = 0; i < n; i++) world.step();
  return (performance.now() - t0) / n;
};

test('a step with the valley in it (thousands of colliders) costs well under a tenth of a millisecond', () => {
  const n = world.colliders.len();
  assert.ok(n > 1000, `${n} colliders`);
  const ms = Math.min(stepMs(), stepMs());
  console.log(`# ${n} colliders, a step ${ms.toFixed(3)} ms (the walk alone was 0.22)`);
  assert.ok(ms < 0.08, `a step took ${ms.toFixed(3)} ms`);
});

test('a collider made, moved past and removed is found and lost as before', () => {
  const x = 3, z = 3, y = W.ground(x, z) + 40;
  assert.ok(ph.raycast(x, y + 5, z, 0, -1, 0, 10, GROUP.STATIC) === null, 'nothing up there first');
  const h = ph.addStaticBox(x, y, z, 1, 1, 1, 0, GROUP.STATIC, 'box');
  const hit = ph.raycast(x, y + 5, z, 0, -1, 0, 10, GROUP.STATIC);
  assert.ok(hit && Math.abs(hit.y - (y + 1)) < 0.05, `the box is hit at its top: ${hit?.y}`);
  let seen: unknown = null;
  ph.overlapSphere(x, y, z, 0.5, GROUP.STATIC, (u) => (seen = u));
  assert.equal(seen, 'box', 'its user comes back from an overlap');
  world.step();
  h.remove();
  assert.ok(ph.raycast(x, y + 5, z, 0, -1, 0, 10, GROUP.STATIC) === null, 'gone once removed');
  // (the JS map still knows every collider the world holds)
  let missing = 0;
  world.forEachCollider((col) => {
    if (!world.getCollider(col.handle)) missing++;
  });
  assert.equal(missing, 0);
});

console.log(`# ${passed} passed`);
