// The camera on foot in a fight (order 3.3): the REAL CameraRig keeps him and
// what he fights in an upright picture, and the lens is inside nothing (rock,
// a trunk, a body behind him), against a real Rapier world.
// Run: node tests/fight-camera.test.ts

import assert from 'node:assert/strict';
import * as THREE from 'three';
import { type CameraTarget, CameraRig, FIGHT } from '../src/core/camera.ts';
import { GROUP, Physics } from '../src/core/physics.ts';

const DT = 1 / 60;
let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

interface Stick { lookX: number; lookY: number; wheel: number; moveX: number; moveY: number; lookScale: number }
function make(): { rig: CameraRig; cam: THREE.PerspectiveCamera; tg: CameraTarget; input: Stick } {
  const cam = new THREE.PerspectiveCamera(66, 402 / 874, 0.1, 2000);
  const rig = new CameraRig(cam);
  const tg: CameraTarget = {
    pos: new THREE.Vector3(0, 0, 0), eye: new THREE.Vector3(0, 1.6, 0), mounted: false, travelYaw: 0, speed: 0, rush: 0,
    indoors: false, turn: 0, herd: { x: 0, z: 0, r: 0 }, foe: { x: 0, y: 0, z: 0, r: 0 },
  };
  return { rig, cam, tg, input: { lookX: 0, lookY: 0, wheel: 0, moveX: 0, moveY: 0, lookScale: 1 } };
}
function run(o: ReturnType<typeof make>, secs: number, ph: Physics | null = null): void {
  for (let i = 0; i < secs / DT; i++) o.rig.update(DT, o.input as never, o.tg, ph);
}
/** Where a point falls in the picture: x and y from -1 to 1 inside it. */
function inPicture(cam: THREE.PerspectiveCamera, x: number, y: number, z: number): { x: number; y: number; ahead: boolean } {
  cam.updateMatrixWorld();
  cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  const v = new THREE.Vector3(x, y, z);
  const ahead = v.clone().applyMatrix4(cam.matrixWorldInverse).z < 0;
  v.project(cam);
  return { x: v.x, y: v.y, ahead };
}
const inside = (p: { x: number; y: number; ahead: boolean }): boolean => p.ahead && Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.95;

test('a foe to his side, or behind him, is brought into the upright picture with him', () => {
  const seen: string[] = [];
  for (const [name, fx, fz] of [['left', -6, 0], ['right', 5, 2], ['behind', 0, 7], ['behind left', -4, 4]] as const) {
    const o = make();
    // the lens behind him looking north; the foe where he is not in it
    Object.assign(o.tg.foe!, { x: fx, y: 0, z: fz, r: 0.6 });
    o.tg.foe!.r = 0;
    run(o, 1);
    const before = inPicture(o.cam, fx, 0.8, fz);
    o.tg.foe!.r = 0.6;
    run(o, 2.5);
    const foe = inPicture(o.cam, fx, 0.8, fz);
    const him = inPicture(o.cam, 0, 0.9, 0);
    assert.ok(!inside(before), `${name}: the foe starts out of the picture`);
    assert.ok(inside(foe), `${name}: the foe is in the picture (${foe.x.toFixed(2)}, ${foe.y.toFixed(2)})`);
    assert.ok(inside(him), `${name}: he is in the picture (${him.x.toFixed(2)}, ${him.y.toFixed(2)})`);
    seen.push(`${name}: foe at ${foe.x.toFixed(2)} across, he at ${him.x.toFixed(2)}`);
  }
  console.log('# ' + seen.join('; '));
});

test('a foe already in the picture does not swing it, and the look thumb overrides it while it moves', () => {
  const o = make();
  Object.assign(o.tg.foe!, { x: 0.5, y: 0, z: -6, r: 0.6 });
  run(o, 1);
  const y0 = o.rig.yaw;
  run(o, 2);
  assert.ok(Math.abs(o.rig.yaw - y0) < 1e-6, 'held still');
  // a foe behind him while the thumb looks about: the look wins until the thumb rests FIGHT.wait
  Object.assign(o.tg.foe!, { x: 0, y: 0, z: 7, r: 0.6 });
  o.input.lookX = 0.01;
  run(o, 1);
  const turnedByHand = o.rig.yaw - y0;
  assert.ok(Math.abs(turnedByHand + 0.01 * 60) < 0.05, `only the thumb turned it (${turnedByHand.toFixed(3)})`);
  o.input.lookX = 0;
  run(o, FIGHT.wait + 2.5);
  assert.ok(inside(inPicture(o.cam, 0, 0.8, 7)), 'then the foe is brought in');
});

const ph = await Physics.create();

test('in a fight on foot the lens is inside nothing: rock, a trunk, a body behind him', () => {
  const cases: Array<[string, number, (D: number) => void]> = [
    ['rock', 500, (D) => ph.addStaticBox(D, 1.5, D + 3, 3, 3, 0.5)],
    ['a trunk', 600, (D) => ph.addStaticCylinder(D + 0.6, 3, D + 3, 0.5, 3, GROUP.TRUNK)],
    ['a big body (a stone warrior)', 700, (D) => ph.addActor(1.0, 3.4, {}).setPosition(D + 0.4, 0, D + 3)],
  ];
  const seen: string[] = [];
  for (const [name, D, put] of cases) {
    const o = make();
    o.tg.pos.set(D, 0, D);
    o.tg.eye.set(D, 1.6, D);
    Object.assign(o.tg.foe!, { x: D, y: 0, z: D - 5, r: 0.6 });
    run(o, 1, ph);
    const free = Math.hypot(o.cam.position.x - D, o.cam.position.z - D);
    put(D);
    run(o, 1, ph);
    const p = o.cam.position;
    const back = Math.hypot(p.x - D, p.z - D);
    assert.ok(back < free - 0.5, `${name}: the boom came in (${free.toFixed(2)} m to ${back.toFixed(2)} m)`);
    assert.ok(p.z < D + 2.4, `${name}: the lens stays in front of it (z ${(p.z - D).toFixed(2)})`);
    assert.equal(ph.overlapsBall(p.x, p.y, p.z, 0.1, GROUP.STATIC | GROUP.TRUNK | GROUP.ACTOR), false, `${name}: the lens is not inside it`);
    seen.push(`${name}: ${free.toFixed(1)} m back in the open, ${back.toFixed(1)} m with it there`);
  }
  console.log('# ' + seen.join('; '));
});

console.log(`# ${passed} fight camera tests passed`);
