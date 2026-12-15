// The riding camera's rules (V2-PLAN 4 "The camera rides with him", order 2.6): the REAL CameraRig, fed a
// target that walks, canters, gallops and turns, with no world round it. What the running game shows of it
// is measured by tools/camera/ride.mjs; here are the rules a browser is not needed for: the frame the stick
// is read in keeps V1's drift while the thumb gives a line, the picture is carried past it, a look by hand
// and a raised bow take the picture as it stands, and on foot nothing is changed.
// Run: node tests/ride-camera.test.ts

import assert from 'node:assert/strict';
import * as THREE from 'three';
import { type CameraTarget, CameraRig, RIDE } from '../src/core/camera.ts';
import { smoothstep, wrapAngle } from '../src/core/math.ts';

const DT = 1 / 60;
let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

interface Stick { lookX: number; lookY: number; wheel: number; moveX: number; moveY: number; lookScale: number }
function make(aspect = 402 / 874): { rig: CameraRig; cam: THREE.PerspectiveCamera; tg: CameraTarget; input: Stick } {
  const cam = new THREE.PerspectiveCamera(66, aspect, 0.1, 2000);
  const rig = new CameraRig(cam);
  const tg: CameraTarget = { pos: new THREE.Vector3(0, 0, 0), eye: new THREE.Vector3(0, 2.3, 0), mounted: true, travelYaw: 0, speed: 0, rush: 0, indoors: false, turn: 0, herd: { x: 0, z: 0, r: 0 } };
  const input: Stick = { lookX: 0, lookY: 0, wheel: 0, moveX: 0, moveY: 1, lookScale: 1 };
  return { rig, cam, tg, input };
}
/** One frame: he goes on at his speed along his heading, turning at `turn`; the rig follows. */
function step(o: ReturnType<typeof make>): void {
  const { rig, tg, input } = o;
  tg.travelYaw = wrapAngle(tg.travelYaw + tg.turn * DT);
  // a camera yaw of 0 looks north (-z); he travels the way it looks
  tg.pos.x += -Math.sin(tg.travelYaw) * tg.speed * DT;
  tg.pos.z += -Math.cos(tg.travelYaw) * tg.speed * DT;
  tg.eye.set(tg.pos.x, tg.pos.y + (tg.mounted ? 2.3 : 1.6), tg.pos.z);
  rig.update(DT, input as never, tg, null);
}
/** How far down the picture a point is: 0 its top, 1 its bottom. */
function down(cam: THREE.PerspectiveCamera, x: number, y: number, z: number): number {
  cam.updateMatrixWorld();
  cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  return (1 - new THREE.Vector3(x, y, z).project(cam).y) / 2;
}

test('at every gait his middle is in the lower third of an upright picture; the lens is wider the faster he goes, further back up to a canter, and at a gallop and a burst in close and low behind him', () => {
  let lastBack = 0;
  let lastUp = 0;
  let lastFov = 0;
  const seen: string[] = [];
  for (const [name, speed] of [['walk', 1.9], ['trot', 4.4], ['canter', 8.6], ['gallop', 14.8], ['burst', 17.8]] as const) {
    const o = make();
    o.tg.speed = speed;
    for (let i = 0; i < 600; i++) step(o);
    const y = down(o.cam, o.tg.pos.x, o.tg.pos.y + RIDE.mid, o.tg.pos.z);
    const back = Math.hypot(o.cam.position.x - o.tg.pos.x, o.cam.position.z - o.tg.pos.z);
    const up = o.cam.position.y - o.tg.pos.y;
    assert.ok(y > 2 / 3 && y < 0.8, `${name}: his middle ${y.toFixed(3)} down the picture`);
    // (V2-FINISH 8, the gallop's look: past a canter the lens comes in, and he rides 0.05 higher in the picture, which
    // brings it down behind him)
    const fast = name === 'gallop' || name === 'burst';
    const frame = RIDE.tall.frame - (fast ? 0.05 : 0);
    assert.ok(Math.abs(y - frame) < 0.01, `${name}: his middle ${y.toFixed(3)} down, the frame asks ${frame}`);
    assert.ok((fast ? back < lastBack - 0.2 : back > lastBack + 0.2) && o.cam.fov >= lastFov, `${name}: ${back.toFixed(1)} m back at ${o.cam.fov.toFixed(1)} degrees, after ${lastBack.toFixed(1)} m at ${lastFov.toFixed(1)}`);
    if (fast) assert.ok(up < lastUp - 0.1, `${name}: the lens is ${up.toFixed(2)} m up, a canter's is ${lastUp.toFixed(2)}`);
    assert.ok(Math.abs(o.rig.pitch - RIDE.tall.pitch) < 0.005, `${name}: the lens settles level (${o.rig.pitch.toFixed(3)})`);
    lastBack = back;
    if (!fast) lastUp = up;
    lastFov = o.cam.fov;
    seen.push(`${name} ${y.toFixed(3)} down, ${back.toFixed(1)} m back, ${(o.cam.position.y - o.tg.pos.y).toFixed(1)} m up, ${o.cam.fov.toFixed(0)} deg`);
  }
  console.log('# ' + seen.join('; '));
});

test('in a turn the lens is on the outside to either hand, and the frame the stick is read in keeps V1\'s drift', () => {
  for (const turn of [0.5, -0.5]) {
    const o = make();
    o.tg.speed = 8.6;
    for (let i = 0; i < 180; i++) step(o);
    o.tg.turn = turn;
    // V1's drift, kept beside the rig's own yaw: the look thumb at rest 0.9 s, he moving, 1.5 a second
    let v1 = o.rig.yaw;
    let worst = 0;
    for (let i = 0; i < 360; i++) {
      step(o);
      const dy = wrapAngle(o.tg.travelYaw - v1);
      v1 = wrapAngle(v1 + dy * (1 - Math.exp(-DT * 1.5 * smoothstep(1.2, 5, o.tg.speed))));
      worst = Math.max(worst, Math.abs(wrapAngle(o.rig.yaw - v1)));
    }
    assert.ok(worst < 1e-9, `the frame left V1's drift by ${worst} rad`);
    // his heading is (-sin, -cos) of travelYaw; his right hand is (cos, -sin); turning left is turn > 0
    const dx = o.cam.position.x - o.tg.pos.x;
    const dz = o.cam.position.z - o.tg.pos.z;
    const right = dx * Math.cos(o.tg.travelYaw) - dz * Math.sin(o.tg.travelYaw);
    const out = Math.sign(turn) * right;
    const into = Math.sign(turn) * wrapAngle(o.rig.view - o.tg.travelYaw);
    assert.ok(out > 1.5, `turning ${turn > 0 ? 'left' : 'right'}: the lens ${out.toFixed(2)} m to the outside`);
    assert.ok(into > 0.2 && into <= RIDE.leadMax + 1e-9, `the picture looks ${into.toFixed(2)} rad into the turn`);
    const y = down(o.cam, o.tg.pos.x, o.tg.pos.y + RIDE.mid, o.tg.pos.z);
    assert.ok(y > 2 / 3, `his middle ${y.toFixed(3)} down the picture in the turn`);
    console.log(`# turning ${turn > 0 ? 'left' : 'right'} at a canter: the lens ${out.toFixed(2)} m outside his line, the picture ${into.toFixed(2)} rad into the turn and ${Math.abs(wrapAngle(o.rig.view - o.rig.yaw)).toFixed(2)} rad ahead of the frame`);
  }
});

test('a look by hand takes the picture as it stands: nothing jumps, and the frame is the picture from then on', () => {
  const o = make();
  o.tg.speed = 8.6;
  for (let i = 0; i < 180; i++) step(o);
  o.tg.turn = 0.5;
  for (let i = 0; i < 240; i++) step(o);
  const before = o.rig.view;
  assert.ok(Math.abs(wrapAngle(o.rig.view - o.rig.yaw)) > 0.3, 'the picture is ahead of the frame in the turn');
  o.input.lookX = 0.01;
  step(o);
  assert.ok(Math.abs(wrapAngle(o.rig.view - (before - 0.01))) < 1e-9, `the picture moved ${wrapAngle(o.rig.view - before)} for a look of -0.01`);
  assert.equal(o.rig.view, o.rig.yaw);
  o.input.lookX = 0;
  for (let i = 0; i < 30; i++) {
    step(o);
    assert.equal(o.rig.view, o.rig.yaw, 'until the thumb has rested, the picture is the frame');
  }
});

test('with no line given the frame comes round to the picture, so a push from rest goes where the picture points', () => {
  const o = make();
  o.tg.speed = 8.6;
  for (let i = 0; i < 180; i++) step(o);
  o.tg.turn = 0.5;
  for (let i = 0; i < 240; i++) step(o);
  // he is halted, the thumb lifted
  o.tg.turn = 0;
  o.tg.speed = 0;
  o.input.moveX = 0;
  o.input.moveY = 0;
  for (let i = 0; i < 120; i++) step(o);
  assert.ok(Math.abs(wrapAngle(o.rig.view - o.rig.yaw)) < 0.002, `halted, the frame is ${wrapAngle(o.rig.view - o.rig.yaw)} rad from the picture`);
  assert.ok(Math.abs(wrapAngle(o.rig.view - o.tg.travelYaw)) < 0.01, 'and the picture is behind his heading still');
});

test('a bow in the saddle is a view over his shoulder, not first person, and its aim starts where the picture looked', () => {
  const o = make();
  o.tg.speed = 8.6;
  for (let i = 0; i < 180; i++) step(o);
  o.tg.turn = 0.5;
  for (let i = 0; i < 240; i++) step(o);
  const before = o.rig.view;
  o.rig.wantFirst = true;
  o.tg.turn = 0;
  step(o);
  assert.ok(Math.abs(wrapAngle(o.rig.yaw - before)) < 1e-9, 'the aim is where the picture looked');
  for (let i = 0; i < 60; i++) step(o);
  assert.equal(o.rig.fp, 0);
  assert.equal(o.rig.shoulder, 1);
  assert.equal(o.rig.view, o.rig.yaw);
  // behind his eye along the aim, to its right, above it
  const S = RIDE.shoulder.tall;
  const ex = o.cam.position.x - o.tg.eye.x;
  const ez = o.cam.position.z - o.tg.eye.z;
  const back = -(ex * -Math.sin(o.rig.yaw) + ez * -Math.cos(o.rig.yaw));
  const right = ex * Math.cos(o.rig.yaw) - ez * Math.sin(o.rig.yaw);
  assert.ok(Math.abs(back - S.back * Math.cos(o.rig.pitch)) < 0.05 && Math.abs(right - S.side) < 0.01 && o.cam.position.y - o.tg.eye.y > 0.4, `the lens ${back.toFixed(2)} m behind his eye, ${right.toFixed(2)} m to its right, ${(o.cam.position.y - o.tg.eye.y).toFixed(2)} m above`);
  const y = down(o.cam, o.tg.eye.x, o.tg.eye.y, o.tg.eye.z);
  assert.ok(y > 0.5 && y < 0.8, `his head ${y.toFixed(2)} down the picture, under the mark`);
  o.rig.wantFirst = false;
  for (let i = 0; i < 60; i++) step(o);
  assert.equal(o.rig.shoulder, 0);
});

test('on foot nothing is changed: the picture is the frame, and a bow is first person', () => {
  const o = make();
  o.tg.mounted = false;
  o.tg.speed = 3;
  for (let i = 0; i < 400; i++) {
    o.input.lookX = i % 50 === 0 ? 0.02 : 0;
    o.tg.turn = i > 200 ? 0.6 : 0;
    step(o);
    assert.equal(o.rig.view, o.rig.yaw);
  }
  o.rig.wantFirst = true;
  for (let i = 0; i < 60; i++) step(o);
  assert.equal(o.rig.fp, 1);
  assert.equal(o.rig.shoulder, 0);
  assert.ok(o.cam.position.distanceTo(o.tg.eye) < 1e-6, 'the lens is at his eye');
});

console.log(`# ${passed} passed`);
