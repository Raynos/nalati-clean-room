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
const { QUALITIES } = await import('../src/core/engine.ts');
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

done();
