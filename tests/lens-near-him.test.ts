// The lens near him (Gate 4 B26; the B6 rerun's faults 6 and 8; the swarm's head frames): the REAL CameraRig and the
// REAL LensSolids against a real Rapier world. Under a crown's edge the lens goes into the leaves, not into his head;
// it keeps over the tall grass; in a fight on foot it does not look up from under him into the sky.
// Run: node tests/lens-near-him.test.ts

import assert from 'node:assert/strict';
import * as THREE from 'three';
import { type CameraTarget, CameraRig } from '../src/core/camera.ts';
import { GROUP, Physics } from '../src/core/physics.ts';
import { LensSolids } from '../src/play/lens-solids.ts';

const DT = 1 / 60;
let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

interface Stick { lookX: number; lookY: number; wheel: number; moveX: number; moveY: number; lookScale: number }
function make(x: number, z: number, mounted = false): { rig: CameraRig; cam: THREE.PerspectiveCamera; tg: CameraTarget; input: Stick } {
  const cam = new THREE.PerspectiveCamera(66, 402 / 874, 0.1, 2000);
  const rig = new CameraRig(cam);
  rig.groundAt = () => 0;
  const tg: CameraTarget = {
    pos: new THREE.Vector3(x, 0, z), eye: new THREE.Vector3(x, mounted ? 2.3 : 1.6, z), mounted, travelYaw: 0, speed: 0, rush: 0,
    indoors: false, turn: 0, herd: { x: 0, z: 0, r: 0 }, foe: { x: 0, y: 0, z: 0, r: 0 },
  };
  return { rig, cam, tg, input: { lookX: 0, lookY: 0, wheel: 0, moveX: 0, moveY: 0, lookScale: 1 } };
}
function run(o: ReturnType<typeof make>, secs: number, ph: Physics | null, each?: () => void): void {
  for (let i = 0; i < secs / DT; i++) {
    each?.();
    o.rig.update(DT, o.input as never, o.tg, ph);
  }
}

const ph = await Physics.create();
ph.addStaticBox(0, -0.5, 0, 2000, 0.5, 2000, 0, GROUP.TERRAIN);

test("in the saddle under a crown's edge, the lens goes into the leaves and stays off his head", () => {
  const D = 100;
  // a broad low crown whose side passes just behind and over his head, as at the road camp (-13, 224)
  const scene = new THREE.Group();
  const geo = new THREE.SphereGeometry(1, 16, 10).scale(0.5, 0.5, 0.5).translate(0, 0.5, 0);
  const trees = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), 1);
  trees.setMatrixAt(0, new THREE.Matrix4().compose(new THREE.Vector3(D, 0.5, D + 4.2), new THREE.Quaternion(), new THREE.Vector3(8, 8, 8)));
  scene.add(trees);
  scene.updateMatrixWorld(true);
  const solids = new LensSolids(ph, () => [], () => [scene]);
  solids.update(2.1, D, D);
  assert.equal(solids.stats().crowns, 1, 'the crown has its shell');
  const o = make(D, D, true);
  run(o, 2, ph);
  const p = o.cam.position;
  const head = Math.hypot(p.x - D, p.y - 2.3, p.z - D);
  assert.ok(head > 2.2, `the lens is ${head.toFixed(2)} m from his head, not on it (at ${p.toArray().map((v) => (v - D * 0).toFixed(2)).join(', ')})`);
  console.log(`# under the crown's edge: the lens ${head.toFixed(2)} m from his head`);
});

test('a pivot in something gives way to a point higher over his head, not to his eye', () => {
  const D = 200;
  // a pole's cross-bar through the pivot's place over his head (2.25 m up), in the lens's own group
  ph.addStaticBox(D, 2.3, D, 2, 0.25, 0.25, 0, GROUP.LENS);
  // and a wall behind him that draws the lens in
  ph.addStaticBox(D, 2, D + 2.2, 3, 3, 0.2, 0, GROUP.STATIC);
  const o = make(D, D, false);
  run(o, 2, ph);
  const p = o.cam.position;
  const head = Math.hypot(p.x - D, p.y - 1.7, p.z - D);
  assert.ok(head > 0.6, `the lens is ${head.toFixed(2)} m from his head (y ${p.y.toFixed(2)}, ${Math.hypot(p.x - D, p.z - D).toFixed(2)} m out)`);
});

test('in the tall grass the lens keeps over the blades, looking up from under him too', () => {
  const D = 300;
  const o = make(D, D, false);
  o.rig.grassAt = () => 1.2;
  // the look thumb held up
  run(o, 2, ph, () => { o.input.lookY = 0.05; });
  const p = o.cam.position;
  assert.ok(p.y >= 1.2 * 1.15 + 0.15 - 1e-6, `the lens is ${p.y.toFixed(2)} m up over blades 1.2 m tall`);
  // on its boom, back from him, not pushed up into his back
  const flat = Math.hypot(p.x - D, p.z - D);
  assert.ok(flat > 2.5, `the lens is ${flat.toFixed(2)} m back from him`);
  // and where no grass grows it looks up as far as before
  const q = make(D + 50, D, false);
  run(q, 2, ph, () => { q.input.lookY = 0.05; });
  assert.ok(q.rig.pitch > o.rig.pitch + 0.3, `on bare ground it looks up further (pitch ${q.rig.pitch.toFixed(2)} against ${o.rig.pitch.toFixed(2)})`);
  console.log(`# looking up: over tall grass ${p.y.toFixed(2)} m up and ${flat.toFixed(2)} m back (pitch ${o.rig.pitch.toFixed(2)}), on bare ground ${q.cam.position.y.toFixed(2)} m (pitch ${q.rig.pitch.toFixed(2)})`);
});

test('in a fight on foot the lens is not dragged up from under him into the sky', () => {
  const D = 400;
  const o = make(D, D, false);
  o.tg.foe = { x: D, y: 0, z: D - 4, r: 0.6 };
  // the look thumb dragged up and held there
  run(o, 2, ph, () => { o.input.lookY = 0.05; });
  assert.ok(o.rig.pitch <= 0.36, `pitch ${o.rig.pitch.toFixed(2)}`);
  o.cam.updateMatrixWorld();
  const foe = new THREE.Vector3(D, 0.5, D - 4).project(o.cam);
  assert.ok(Math.abs(foe.y) < 1 && foe.z < 1, `the foe is in the picture (${foe.y.toFixed(2)})`);
  // out of the fight the look goes up as far as before
  o.tg.foe = { x: 0, y: 0, z: 0, r: 0 };
  run(o, 2, ph, () => { o.input.lookY = 0.05; });
  assert.ok(o.rig.pitch > 0.9, `out of it, pitch ${o.rig.pitch.toFixed(2)}`);
});

test('on foot a body close behind him does not draw the lens into his back', () => {
  const D = 500;
  ph.addActor(0.45, 1.8, {}).setPosition(D, 0, D + 1.1);
  const o = make(D, D, false);
  run(o, 2, ph);
  const p = o.cam.position;
  // his back and head: a column 0.25 m wide from 0.9 m up to his head at 1.7 m
  const flat = Math.hypot(p.x - D, p.z - D);
  const y = Math.min(1.7, Math.max(0.9, p.y));
  const d = Math.hypot(flat, p.y - y);
  assert.ok(d > 0.6, `the lens is ${d.toFixed(2)} m from his back or head (${flat.toFixed(2)} m out, ${p.y.toFixed(2)} m up)`);
  console.log(`# a body 1.1 m behind him: the lens ${flat.toFixed(2)} m out and ${p.y.toFixed(2)} m up`);
});

test("a cliff's long face, its triangles' middles far off, is solid where it stands behind him, at once after a teleport", () => {
  const D = 600;
  // one face 60 m long and 12 m tall, 3 m behind him, of two triangles whose middles are 20 m and more off
  const g = new THREE.BufferGeometry();
  const x0 = D - 10, x1 = D + 50, z = D + 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, -1, z, x1, -1, z, x1, 11, z, x0, -1, z, x1, 11, z, x0, 11, z], 3));
  const face = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const scene = new THREE.Scene();
  scene.add(face);
  scene.updateMatrixWorld(true);
  const solids = new LensSolids(ph, () => [scene], () => []);
  // he is put there (a respawn): the solids round him are built then, not over the next second
  solids.placed(D, D);
  assert.ok(ph.overlapsBall(D, 2.5, z, 0.2, GROUP.LENS), 'the face is solid behind him at once');
  const o = make(D, D, true);
  run(o, 1, ph);
  const p = o.cam.position;
  assert.ok(p.z < z - 0.35, `the lens keeps off the face (${(z - p.z).toFixed(2)} m in front of it)`);
  // and the frame by frame build counts a square from the far reach of its triangles
  const s2 = new THREE.Scene();
  const f2 = face.clone();
  f2.position.set(0, 0, 40);
  s2.add(f2);
  s2.updateMatrixWorld(true);
  const solids2 = new LensSolids(ph, () => [s2], () => []);
  for (let i = 0; i < 400; i++) solids2.update(i % 130 === 0 ? 2.1 : DT, D, D + 40);
  assert.ok(ph.overlapsBall(D, 2.5, z + 40, 0.2, GROUP.LENS), 'built where it stands near him');
});

console.log(`# ${passed} passed`);
