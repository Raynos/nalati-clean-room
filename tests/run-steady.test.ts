// The screen holds steady as he runs (Jake, 2026-12-15: "When running the screen shakes or stutters"). The REAL
// Input, Player and CameraRig in the real world: he sprints across the meadow with the sprint held long past his
// wind, at a 120 Hz display's frames, a 60 Hz one's and uneven ones. His wind run out, the sprint went on and off
// every frame or two and the lens's rush with it: the field of view stepped 2.4 degrees between frames (82 to 146
// degrees a second of frame-to-frame noise), and the screen shook.
// Run: node tests/run-steady.test.ts

import assert from 'node:assert/strict';
import * as THREE from 'three';

const on = { addEventListener() {} };
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [] }, configurable: true });
const { Input } = await import('../src/core/input.ts');
const { Player } = await import('../src/actors/player.ts');
const { CameraRig } = await import('../src/core/camera.ts');
const { Steed } = await import('../src/actors/steed.ts');
const { QUALITIES } = await import('../src/core/engine.ts');
const { rideSpot } = await import('../src/play/safe-ground.ts');
const { horseFromDisk } = await import('./horse-fixture.ts');
const { buildWorld, done, test } = await import('./world-fixture.ts');

const W = await buildWorld('high');
const engine = { quality: QUALITIES.high, castShadow() {}, scene: { add() {}, remove() {} } } as any;
const G = globalThis as Record<string, unknown>;
G.window = on;
G.document = on;
const input = new Input(on as unknown as HTMLElement);
delete G.window;
delete G.document;
const key = (code: string, down: boolean): void => (input as unknown as { key(e: unknown, d: boolean): void }).key({ code, repeat: false, target: null, preventDefault() {} }, down);
const player = new Player(engine, W.physics, 'coat_blue', { tall: () => 0, water: (x: number, z: number) => W.water(x, z) });

/** He sprints east from (14, 0) for `secs` with the frames `seq`; what the sprint and the lens did. */
function run(seq: number[], secs: number): { toggles: number; fovStep: number; fovNoise: number; dist: number } {
  const cam = new THREE.PerspectiveCamera(50, 16 / 10, 0.1, 2000);
  const rig = new CameraRig(cam);
  rig.groundAt = (x, z) => W.ground(x, z);
  const x0 = 14, z0 = 0;
  const yaw = Math.PI / 2;
  player.teleport(x0, W.ground(x0, z0) + 0.05, z0, yaw);
  player.stamina = player.maxStamina;
  player.sprinting = false;
  rig.yaw = rig.view = rig.moveYaw = yaw - Math.PI;
  rig.snap(player.camera(), W.physics);
  input.stick.active = true;
  input.stick.x = 0;
  input.stick.y = -1;
  key('ShiftLeft', true);
  let t = 0, i = 0, toggles = 0, was = false, fovStep = 0, lastFov = cam.fov, lastRate = 0, n = 0, sum = 0;
  while (t < secs) {
    const dt = seq[i++ % seq.length];
    t += dt;
    input.update();
    W.physics.step(dt);
    player.update(dt, input as never, rig);
    rig.update(dt, input as never, player.camera(), W.physics);
    input.endFrame();
    if (player.sprinting !== was && i > 1) toggles++;
    was = player.sprinting;
    const rate = (cam.fov - lastFov) / dt;
    fovStep = Math.max(fovStep, Math.abs(cam.fov - lastFov) / dt);
    if (i > 1) {
      sum += (rate - lastRate) ** 2;
      n++;
    }
    lastRate = rate;
    lastFov = cam.fov;
  }
  key('ShiftLeft', false);
  input.stick.active = false;
  const dist = Math.hypot(player.pos.x - x0, player.pos.z - z0);
  return { toggles, fovStep, fovNoise: Math.sqrt(sum / Math.max(1, n)), dist };
}

test('the sprint held long past his wind does not go on and off, and the lens never steps its field of view', () => {
  const seen: string[] = [];
  for (const [name, seq] of [['120 Hz', [1 / 120]], ['60 Hz', [1 / 60]], ['8 and 25 ms', [0.008, 0.025]]] as const) {
    const r = run([...seq], 14);
    seen.push(`${name}: ${r.toggles} starts and stops, field of view at most ${r.fovStep.toFixed(1)} deg/s, ${r.dist.toFixed(0)} m`);
    assert.ok(r.dist > 80, `${name}: he ran ${r.dist.toFixed(0)} m`);
    // (his wind lasts about nine seconds; then a quarter of it back, and he sprints again: a few starts, not hundreds)
    assert.ok(r.toggles <= 6, `${name}: the sprint started and stopped ${r.toggles} times in 14 s`);
    assert.ok(r.fovStep < 8, `${name}: the field of view moved ${r.fovStep.toFixed(1)} deg/s in a frame`);
  }
  console.log('# ' + seen.join('; '));
});

// ------------------------------------------------------------ at a gallop

horseFromDisk();
const steed = new Steed(engine, (x: number, z: number) => W.ground(x, z));
player.steed = steed;
player.groundAt = (x: number, z: number) => W.zone.heightAt(x, z);
player.rideAt = (x: number, z: number) => rideSpot(W.surface, x, z);

/** Galloping 12 s from (x0, z0) along `yaw` (a body's, +z at 0), the thumb on the rim; the lens frame by frame. */
function gallop(x0: number, z0: number, yaw: number, seq: number[], secs = 12, speed = 0, stickY = -1): { step: number; lensY: number; bodyY: number; dist: number } {
  const cam = new THREE.PerspectiveCamera(50, 16 / 10, 0.1, 2000);
  const rig = new CameraRig(cam);
  rig.groundAt = (x, z) => W.ground(x, z);
  rig.grassAt = () => 0.6;
  player.onStep = (mounted, strength) => {
    if (mounted && strength > 0.9) rig.shake(0.035);
  };
  if (player.mounted) player.dismount();
  const y0 = W.ground(x0, z0);
  Object.assign(steed, { x: x0, y: y0, z: z0, yaw, speed, yawRate: 0, air: 0, vy: 0, rearT: 0, stamina: steed.maxStamina, winded: false, gallops: true });
  player.teleport(x0, y0 + 0.05, z0, yaw);
  player.mount();
  rig.yaw = rig.view = rig.moveYaw = yaw - Math.PI;
  rig.snap(player.camera(), W.physics);
  // (the thumb lifted a frame first: the gallop is asked for by a thumb that comes to the rim)
  input.stick.active = false;
  input.update();
  input.endFrame();
  input.stick.active = true;
  input.stick.x = 0;
  input.stick.y = stickY;
  const lens: number[] = [], body: number[] = [], ts: number[] = [];
  let t = 0, i = 0, step = 0, back = -1;
  while (t < secs) {
    const dt = seq[i++ % seq.length];
    t += dt;
    input.update();
    W.physics.step(dt);
    player.update(dt, input as never, rig);
    steed.update(dt);
    rig.update(dt, input as never, player.camera(), W.physics);
    input.endFrame();
    const b = Math.hypot(cam.position.x - player.pos.x, cam.position.z - player.pos.z);
    if (back >= 0 && t > Math.min(1, secs / 8)) step = Math.max(step, Math.abs(b - back) / dt);
    back = b;
    lens.push(cam.position.y);
    body.push(player.pos.y);
    ts.push(t);
  }
  input.stick.active = false;
  // the height's frame-to-frame noise, m/s: each frame's climb less the climb over the 0.2 s round it
  const noise = (ys: number[]): number => {
    let sum = 0, n = 0;
    for (let k = 1; k < ys.length - 1; k++) {
      if (ts[k] < 1) continue;
      const v = (ys[k] - ys[k - 1]) / (ts[k] - ts[k - 1]);
      let a = k, z = k;
      while (a > 0 && ts[k] - ts[a] < 0.1) a--;
      while (z < ys.length - 1 && ts[z] - ts[k] < 0.1) z++;
      sum += (v - (ys[z] - ys[a]) / (ts[z] - ts[a])) ** 2;
      n++;
    }
    return Math.sqrt(sum / n);
  };
  return { step, lensY: noise(lens), bodyY: noise(body), dist: Math.hypot(player.pos.x - x0, player.pos.z - z0) };
}

test('at a gallop over rolling land the lens does not jump in at a crest, and does not take every step of his feet', () => {
  const seen: string[] = [];
  // three lines over the valley's rises, and the flat meadow
  for (const [x, z, yaw] of [[-60, 40, 0], [0, -120, 0.8], [-120, -40, Math.PI / 2], [14, 0, Math.PI / 2]] as const) {
    for (const [name, seq] of [['120 Hz', [1 / 120]], ['8 and 25 ms', [0.008, 0.025]]] as const) {
      const r = gallop(x, z, yaw, [...seq]);
      seen.push(`(${x}, ${z}) ${name}: boom at most ${r.step.toFixed(0)} m/s, height noise ${r.lensY.toFixed(2)} m/s under his feet's ${r.bodyY.toFixed(2)}`);
      assert.ok(r.dist > 140, `(${x}, ${z}) ${name}: he galloped ${r.dist.toFixed(0)} m`);
      // (was 2.3 to 4.2 m in one frame over a crest: 280 to 500 m/s at 120 Hz)
      assert.ok(r.step < 60, `(${x}, ${z}) ${name}: the boom changed at ${r.step.toFixed(0)} m/s in a frame`);
      // (was the same as his feet's: the lens took every step; over the rises the boom's own drawing in and the lift
      // over the land are in the lens's height too, so the feet's steps are judged on the flat meadow)
      if (x === 14) assert.ok(r.lensY < r.bodyY * 0.6, `(${x}, ${z}) ${name}: the lens's height noise ${r.lensY.toFixed(2)} m/s, his feet's ${r.bodyY.toFixed(2)}`);
    }
  }
  console.log('# ' + seen.join('\n# '));
});

test('at a gallop past a tree the lens is drawn in before its trunk comes across the boom, not in one frame', () => {
  // (the spruce at (-253, -141), alone on the slope, passed 1.6 m to his left from 35 m back at a gallop: the trunk came
  // across the boom 1 to 3 m from him and drew the lens in 2.3 m in one frame, 280 m/s at 120 Hz)
  const t = W.flora.placed.filter((p: { kind: string }) => p.kind === 'spruce').sort((a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x + 253, a.z + 141) - Math.hypot(b.x + 253, b.z + 141))[0];
  assert.ok(Math.hypot(t.x + 253, t.z + 141) < 1, 'the spruce stands');
  const yaw = Math.atan2(1, 0.3);
  const x0 = t.x - Math.sin(yaw) * 35 - Math.cos(yaw) * 1.6, z0 = t.z - Math.cos(yaw) * 35 + Math.sin(yaw) * 1.6;
  // (and into the poplar wood at (-39, 124), the horse turning along the trunks it meets: two came across the boom
  // from the side and drew the lens in 2.5 m in one frame)
  for (const [where, sx, sz] of [['the spruce', x0, z0], ['the poplar wood', -39 - Math.sin(yaw) * 35, 124 - Math.cos(yaw) * 35]] as const) {
    for (const [name, seq] of [['120 Hz', [1 / 120]], ['8 and 25 ms', [0.008, 0.025]]] as const) {
      const r = gallop(sx, sz, yaw, [...seq], 4, 14);
      console.log(`# ${where}, ${name}: boom at most ${r.step.toFixed(0)} m/s, ${r.dist.toFixed(0)} m ridden`);
      assert.ok(r.dist > 40, `${where}, ${name}: he galloped ${r.dist.toFixed(0)} m`);
      assert.ok(r.step < 60, `${where}, ${name}: the boom changed at ${r.step.toFixed(0)} m/s in a frame`);
    }
  }
});

test('at a canter into the woods (the lens 6.5 m back) the lens is never drawn in faster than 0.25 m a frame at 120', () => {
  // (the wood the page's gallop met at (-74.5, 193) going east-north-east: at a canter the lens jumped 4.0 m in one frame
  // at (-50, 201); and the poplar wood at (-39, 124))
  const yaw = Math.atan2(1, 0.3);
  for (const [where, sx, sz] of [['the wood at (-74.5, 193)', -74.5, 193], ['the poplar wood', -39 - Math.sin(yaw) * 35, 124 - Math.cos(yaw) * 35]] as const) {
    for (const [name, seq] of [['120 Hz', [1 / 120]], ['60 Hz', [1 / 60]]] as const) {
      const r = gallop(sx, sz, yaw, [...seq], 4, 8.6, -0.75);
      const most = r.step * seq[0];
      console.log(`# canter, ${where}, ${name}: the boom at most ${most.toFixed(2)} m in a frame, ${r.dist.toFixed(0)} m ridden`);
      assert.ok(r.dist > 25, `${where}, ${name}: he rode ${r.dist.toFixed(0)} m`);
      assert.ok(most < (seq[0] < 0.01 ? 0.25 : 0.5), `${where}, ${name}: the boom moved ${most.toFixed(2)} m in a frame`);
    }
  }
});

done();
