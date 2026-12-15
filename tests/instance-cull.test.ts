// The instance culler draws a wood for the trees in the lens (and the shadow box), and each matrix copied whole.
// Run: node tests/instance-cull.test.ts

import assert from 'node:assert/strict';
import * as THREE from 'three';
import { InstanceCull } from '../src/core/instance-cull.ts';

let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

// a wood of 400 trees on a 20 x 20 grid 4 m apart (one in seven scaled to nothing: felled), a lens at the middle
// looking north (-z), 60 degrees
const N = 20;
const geo = new THREE.CylinderGeometry(0.3, 0.3, 6);
const wood = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), N * N);
const m = new THREE.Matrix4();
const at: Array<[number, number, number] | null> = [];
for (let i = 0; i < N * N; i++) {
  const x = (i % N) * 4 - 38, z = Math.floor(i / N) * 4 - 38, s = 1 + (i % 3) * 0.2;
  const felled = i % 7 === 0;
  m.makeScale(felled ? 0 : s, felled ? 0 : s, felled ? 0 : s).setPosition(x, 3, z);
  wood.setMatrixAt(i, m);
  at.push(felled ? null : [x, 3, z]);
}
wood.updateMatrixWorld();
const cam = new THREE.PerspectiveCamera(60, 1.5, 0.1, 30);
cam.position.set(0, 2, 0);
cam.lookAt(0, 2, -10);
cam.updateMatrixWorld();
const cull = new InstanceCull();
cull.add(wood);

test('the scene pass draws the trees whose sphere is in the lens, each matrix whole, and the owner gets its own back', () => {
  cull.begin(cam, () => true);
  const drawn = wood.count;
  const arr = wood.instanceMatrix.array as Float32Array;
  const planes = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const want: number[] = [];
  for (let i = 0; i < N * N; i++) {
    const p = at[i];
    if (p && planes.intersectsSphere(new THREE.Sphere(new THREE.Vector3(...p), geo.boundingSphere!.radius * (1 + (i % 3) * 0.2)))) want.push(i);
  }
  assert.ok(want.length > 10 && want.length < 200, `${want.length} in the lens`);
  assert.equal(drawn, want.length);
  const own = (cull as unknown as { byAttr: Map<unknown, { own: THREE.InstancedBufferAttribute }> }).byAttr.values().next().value!.own.array as Float32Array;
  for (let k = 0; k < want.length; k++) {
    for (let j = 0; j < 16; j++) assert.equal(arr[k * 16 + j], own[want[k] * 16 + j], `tree ${want[k]} element ${j}`);
  }
  cull.end();
  assert.equal(wood.count, N * N);
  assert.equal(wood.instanceMatrix.array, own);
});

// (the garbage it no longer makes, some 70 MB a second at a ride, was measured in the page with V8's sampling heap
// profiler: docs/DECISIONS.md; node's heap figures here read the same before and after, so it is not tested here)

console.log(`# ${passed} passed`);
