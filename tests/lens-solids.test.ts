// The lens is inside nothing (Gate 4, B26): the REAL CameraRig and the REAL LensSolids against a real Rapier world.
// What is drawn and holds still (a banner's pole, a tree's crown) is a solid to the lens alone; drawn in close on foot
// the lens goes over his head; and the stick drawn back turns the picture round behind him.
// Run: node tests/lens-solids.test.ts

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
function make(x: number, z: number): { rig: CameraRig; cam: THREE.PerspectiveCamera; tg: CameraTarget; input: Stick } {
  const cam = new THREE.PerspectiveCamera(66, 402 / 874, 0.1, 2000);
  const rig = new CameraRig(cam);
  const tg: CameraTarget = {
    pos: new THREE.Vector3(x, 0, z), eye: new THREE.Vector3(x, 1.6, z), mounted: false, travelYaw: 0, speed: 0, rush: 0,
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
// the ground, a plane at 0
ph.addStaticBox(0, -0.5, 0, 2000, 0.5, 2000, 0, GROUP.TERRAIN);

test('a banner pole drawn behind him, with no collider of its own, holds the lens off it by its near plane and more', () => {
  const D = 100;
  const scene = new THREE.Scene();
  // a pole 0.12 m across and 4 m tall, 3 m behind him (the lens looks north, so behind is +z), and its cloth
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 8), new THREE.MeshBasicMaterial());
  pole.position.set(D + 0.3, 2, D + 3);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  cloth.position.set(D + 1.0, 3.2, D + 3);
  scene.add(pole, cloth);
  scene.updateMatrixWorld(true);
  const solids = new LensSolids(ph, () => [scene], () => []);
  const o = make(D, D);
  // two walks of what is drawn (a thing gets solids once it has held still through one), then the building
  for (let i = 0; i < 400; i++) solids.update(i % 130 === 0 ? 2.1 : DT, D, D);
  assert.ok(solids.stats().built > 0, `the pole and cloth have solids (${JSON.stringify(solids.stats())})`);
  assert.equal(ph.sphereCast(D + 0.3, 2, D + 10, 0, 0, -1, 0.1, 20), 20, 'nothing walks into them: no query that does not name them meets them');
  run(o, 1.5, ph);
  const p = o.cam.position;
  // the pole's surface nearest the lens
  const d = Math.hypot(p.x - (D + 0.3), p.z - (D + 3)) - 0.06;
  assert.ok(p.z < D + 3, `the lens stays in front of the pole (z ${(p.z - D).toFixed(2)})`);
  assert.ok(d > 0.3, `the lens is ${d.toFixed(2)} m off the pole: its near plane and a clearance`);
  console.log(`# the lens ${(p.z - D).toFixed(2)} m behind him, ${d.toFixed(2)} m off the pole`);
});

test("a tree's crown is a shell round its leaves: a lens that would be in it stops at it", () => {
  const D = 200;
  const scene = new THREE.Group();
  // a crown of leaves from 2 m to 6 m, 2.4 m round, 4 m behind and over him
  const geo = new THREE.SphereGeometry(1, 12, 8).scale(0.4, 0.5, 0.4).translate(0, 0.5, 0);
  const trees = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), 1);
  trees.setMatrixAt(0, new THREE.Matrix4().compose(new THREE.Vector3(D, -1, D + 4.5), new THREE.Quaternion(), new THREE.Vector3(6, 8, 6)));
  scene.add(trees);
  scene.updateMatrixWorld(true);
  const solids = new LensSolids(ph, () => [], () => [scene]);
  solids.update(2.1, D, D);
  assert.equal(solids.stats().crowns, 1, 'the crown has its shell');
  const o = make(D, D);
  o.rig.pitch = -0.45;
  run(o, 1.5, ph, () => { o.rig.pitch = -0.45; });
  const p = o.cam.position;
  assert.equal(ph.overlapsBall(p.x, p.y, p.z, 0.2, GROUP.LENS), false, `the lens (${p.toArray().map((v) => v.toFixed(2))}) is not in the crown's shell`);
  assert.ok(Math.hypot(p.x - D, p.z - D) < 3.5, `the boom came in short of the crown (${Math.hypot(p.x - D, p.z - D).toFixed(2)} m)`);
});

test('on foot, drawn in close by a wall behind him, the lens goes over his head and not into it', () => {
  const D = 300;
  ph.addStaticBox(D, 2, D + 0.9, 3, 2, 0.2);
  const o = make(D, D);
  run(o, 1.5, ph);
  const p = o.cam.position;
  const flat = Math.hypot(p.x - D, p.z - D);
  // his head: a ball of 0.2 m at 1.7 m
  const head = Math.hypot(p.x - D, p.y - 1.7, p.z - D);
  assert.ok(head > 0.45, `the lens is ${head.toFixed(2)} m from his head (${flat.toFixed(2)} m out, ${p.y.toFixed(2)} m up)`);
  // and it looks down at him: his middle is in the picture, not under it
  o.cam.updateMatrixWorld();
  const mid = new THREE.Vector3(D, 1.1, D).project(o.cam);
  assert.ok(Math.abs(mid.x) < 0.9 && Math.abs(mid.y) < 0.9 && mid.z < 1, `his middle is in the picture (${mid.x.toFixed(2)}, ${mid.y.toFixed(2)})`);
  console.log(`# with a wall 0.7 m behind him: the lens ${flat.toFixed(2)} m out and ${p.y.toFixed(2)} m up, ${head.toFixed(2)} m from his head`);
});

test('the stick drawn back on foot walks him on one way while the picture comes round behind him', () => {
  const o = make(400, 400);
  run(o, 0.5, null);
  const y0 = o.rig.yaw;
  o.input.moveY = -1;
  // he walks toward the picture (south: a camera yaw of pi)
  o.tg.travelYaw = y0 + Math.PI;
  o.tg.speed = 3;
  run(o, 2, null);
  const turned = Math.abs(Math.atan2(Math.sin(o.rig.yaw - y0), Math.cos(o.rig.yaw - y0)));
  assert.ok(turned > 2.8, `the picture came round behind him (${turned.toFixed(2)} rad)`);
  assert.ok(Math.abs(o.rig.moveYaw - y0) < 1e-9, 'the stick is read in the frame it went down in, so he walks on the same way');
  // let go: the frame is the picture again
  o.input.moveY = 0;
  o.tg.speed = 0;
  run(o, 0.1, null);
  assert.ok(Math.abs(o.rig.moveYaw - o.rig.yaw) < 1e-9, 'let go, the stick is read in the picture');
  // in a fight it stays as it was: drawing back from a foe does not turn the picture from him
  const f = make(500, 500);
  Object.assign(f.tg.foe!, { x: 500, y: 0, z: 494, r: 0.6 });
  run(f, 0.5, null);
  const fy = f.rig.yaw;
  f.input.moveY = -1;
  f.tg.travelYaw = fy + Math.PI;
  f.tg.speed = 3;
  run(f, 2, null);
  assert.ok(Math.abs(f.rig.yaw - fy) < 0.2, `in a fight the picture keeps the foe (${(f.rig.yaw - fy).toFixed(2)} rad)`);
});

test("a staged shot (a talk's) set in a hill is kept out of it, on the line in from what it looks at", () => {
  const D = 600;
  // a bank of land behind him, its face 2 m off; the shot asks for a lens 3 m into it
  ph.addStaticBox(D, 2, D + 6, 6, 4, 4, 0, GROUP.TERRAIN);
  const o = make(D, D);
  run(o, 0.5, ph);
  o.rig.cine = { pos: new THREE.Vector3(D, 1.6, D + 5), look: new THREE.Vector3(D, 1.4, D), fov: 50, blend: 1 };
  run(o, 2, ph);
  const p = o.cam.position;
  assert.equal(ph.overlapsBall(p.x, p.y, p.z, 0.12, GROUP.TERRAIN), false, `the lens (z ${(p.z - D).toFixed(2)}) is out of the bank`);
  assert.ok(p.z > D + 0.8, `it stands as far toward the shot as the bank lets it (z ${(p.z - D).toFixed(2)})`);
});

console.log(`# ${passed} lens tests passed`);
