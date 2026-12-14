// The camera cuts with him (Gate 4 B26; the swarm's r001 and r002): put somewhere else at once (a travel, a room
// left, a rescue), the REAL CameraRig is put with him before another frame is drawn, and nothing it was easing toward
// the old place (a short boom under a low roof, the tilt down at him, a staged shot letting go) is carried over.
// Run: node tests/camera-cut.test.ts

import assert from 'node:assert/strict';
import * as THREE from 'three';
import { type CameraTarget, CameraRig } from '../src/core/camera.ts';
import { GROUP, Physics } from '../src/core/physics.ts';

const DT = 1 / 60;
let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

const still = { lookX: 0, lookY: 0, wheel: 0, moveX: 0, moveY: 0, lookScale: 1 };
function make(x: number, y: number, z: number): { rig: CameraRig; cam: THREE.PerspectiveCamera; tg: CameraTarget } {
  const cam = new THREE.PerspectiveCamera(66, 402 / 874, 0.1, 2000);
  const rig = new CameraRig(cam);
  const tg: CameraTarget = {
    pos: new THREE.Vector3(x, y, z), eye: new THREE.Vector3(x, y + 1.6, z), mounted: false, travelYaw: 0, speed: 0, rush: 0,
    indoors: true, turn: 0, herd: { x: 0, z: 0, r: 0 }, foe: { x: 0, y: 0, z: 0, r: 0 },
  };
  return { rig, cam, tg };
}
function run(o: ReturnType<typeof make>, secs: number, ph: Physics): void {
  for (let i = 0; i < secs / DT; i++) o.rig.update(DT, still as never, o.tg, ph);
}
/** him put at (x, y, z), out of the room, and the cut (as Player.teleport and game.ts onPlaced do it) */
function placeOut(o: ReturnType<typeof make>, x: number, y: number, z: number, ph: Physics): void {
  o.tg.pos.set(x, y, z);
  o.tg.eye.set(x, y + 1.6, z);
  o.tg.indoors = false;
  o.rig.snap(o.tg, ph);
}

const ph = await Physics.create();
// the steppe at y 20 (the Golden Mound's shoulder), and a room 30 m under it: a floor, a wall close behind him and a
// low roof, so the boom under the earth is short
ph.addStaticBox(0, 19.5, 0, 2000, 0.5, 2000, 0, GROUP.TERRAIN);
ph.addStaticBox(500, -10.5, 500, 20, 0.5, 20, 0, GROUP.DUNGEON);
ph.addStaticBox(500, -10, 502.2, 20, 6, 0.3, 0, GROUP.DUNGEON);
ph.addStaticBox(500, -6.2, 500, 20, 0.3, 20, 0, GROUP.DUNGEON);

test('out of a room under the earth, the lens is with him before another frame, not in the room he left', () => {
  const o = make(500, -10, 500);
  run(o, 2, ph);
  const under = o.cam.position.clone();
  assert.ok(under.y < -6, `under the earth first (lens y ${under.y.toFixed(2)})`);
  placeOut(o, 400, 20, 400, ph);
  const p = o.cam.position;
  const d = Math.hypot(p.x - 400, p.z - 400);
  assert.ok(d < 7, `the lens is ${d.toFixed(2)} m from him in the plane`);
  assert.ok(p.y > 20.2, `the lens is over the land (y ${p.y.toFixed(2)})`);
  console.log(`# under the earth at (${under.x.toFixed(1)}, ${under.y.toFixed(1)}, ${under.z.toFixed(1)}); after the cut ${d.toFixed(2)} m from him, y ${p.y.toFixed(2)}`);
});

test("the boom is its full length at once: the short boom under the room's roof is not eased out of", () => {
  const o = make(500, -10, 500);
  run(o, 2, ph);
  const short = Math.hypot(o.cam.position.x - 500, o.cam.position.z - 500);
  placeOut(o, 400, 20, 400, ph);
  const cut = Math.hypot(o.cam.position.x - 400, o.cam.position.z - 400);
  // the length it settles to in the open, from a rig that started there
  const q = make(400, 20, 400);
  q.tg.indoors = false;
  run(q, 3, ph);
  const open = Math.hypot(q.cam.position.x - 400, q.cam.position.z - 400);
  assert.ok(short < open - 1, `under the roof the boom was short (${short.toFixed(2)} m against ${open.toFixed(2)} m)`);
  assert.ok(Math.abs(cut - open) < 0.15, `after the cut the boom is ${cut.toFixed(2)} m, in the open ${open.toFixed(2)} m`);
  run(o, DT, ph);
  const next = Math.hypot(o.cam.position.x - 400, o.cam.position.z - 400);
  assert.ok(Math.abs(next - open) < 0.15, `and the next frame keeps it (${next.toFixed(2)} m)`);
});

test('a staged shot letting go in the room is dropped at the cut, not eased out of from 30 m away', () => {
  const o = make(500, -10, 500);
  o.rig.cine = { pos: new THREE.Vector3(505, -8, 505), look: new THREE.Vector3(500, -9, 500), fov: 50, blend: 1 };
  run(o, 2, ph);
  o.rig.cine = null;
  run(o, DT, ph);
  placeOut(o, 400, 20, 400, ph);
  run(o, DT, ph);
  const p = o.cam.position;
  assert.ok(p.y > 20.2 && Math.hypot(p.x - 400, p.z - 400) < 7, `the lens is with him (${p.toArray().map((v) => v.toFixed(1)).join(', ')})`);
});

test('a staged shot still held at the cut is kept', () => {
  const o = make(500, -10, 500);
  const shot = { pos: new THREE.Vector3(404, 22, 404), look: new THREE.Vector3(400, 21, 400), fov: 50, blend: 1 };
  o.rig.cine = shot;
  run(o, 2, ph);
  placeOut(o, 400, 20, 400, ph);
  run(o, DT, ph);
  assert.ok(o.cam.position.distanceTo(shot.pos) < 0.5, `the shot holds (${o.cam.position.distanceTo(shot.pos).toFixed(2)} m from its pose)`);
});

test('woken with his back to a pine, the lens is turned to the nearest side with room, not put in its boughs', () => {
  // a trunk 0.5 m behind him where the lens would go (the herders' fire under the kara-bek ridge, -131,-94)
  const x = 900, z = 900;
  ph.addStaticCylinder(x, 26, z + 0.75, 0.3, 6, GROUP.TRUNK);
  const o = make(x, 20, z);
  o.rig.yaw = 0;
  o.rig.view = 0;
  placeOut(o, x, 20, z, ph);
  const p = o.cam.position;
  const back = Math.hypot(p.x - x, p.z - z);
  assert.ok(back > 2.5, `the lens is ${back.toFixed(2)} m back from him`);
  assert.ok(Math.abs(o.rig.yaw) > 0.3 && Math.abs(o.rig.yaw) < 1.2, `turned the least way round (yaw ${o.rig.yaw.toFixed(2)})`);
  // and with room behind him the lens keeps the side it was given
  const q = make(x + 50, 20, z);
  q.rig.yaw = 0.2;
  q.rig.view = 0.2;
  placeOut(q, x + 50, 20, z, ph);
  assert.ok(Math.abs(q.rig.yaw - 0.2) < 1e-6, `kept its side (yaw ${q.rig.yaw.toFixed(3)})`);
});

console.log(`# ${passed} passed`);
