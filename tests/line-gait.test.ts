// Line and gait (docs/V2-PLAN.md 4, docs/V2-BUILD.md order 2.5): the REAL Input, Player and Steed in the real
// world. The thumb gives the line; the gait is asked for and he holds it. He keeps the gallop with the thumb
// relaxed and it costs nothing; his wind pays only for the burst; ease brings him back one gait; a horse that will
// not gallop (Marat's lent mare) never goes above a canter. The same is shown in the running game by the replays
// of tools/replay/line-gait.mjs; this is the rule itself, by keys, by a stick's rim and by a pad.
// Run: node tests/line-gait.test.ts

import assert from 'node:assert/strict';

const on = { addEventListener() {} };
/** the pad a test holds, as the browser hands it over */
let pad: { connected: boolean; buttons: Array<{ pressed: boolean }>; axes: number[] } | null = null;
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => (pad ? [pad] : []) }, configurable: true });

const { Input } = await import('../src/core/input.ts');
const { Player } = await import('../src/actors/player.ts');
const { BURST, GAITS, Steed } = await import('../src/actors/steed.ts');
const { QUALITIES } = await import('../src/core/engine.ts');
const { rideSpot } = await import('../src/play/safe-ground.ts');
const { horseFromDisk } = await import('./horse-fixture.ts');
const { buildWorld, done, test } = await import('./world-fixture.ts');

const W = await buildWorld('high');
const engine = { quality: QUALITIES.high, castShadow() {}, scene: { add() {}, remove() {} } } as any;
const DT = 1 / 60;
// (a window only while the Input is made: with one left standing, the physics takes itself to be in a browser)
const G = globalThis as Record<string, unknown>;
G.window = on;
G.document = on;
const input = new Input(on as unknown as HTMLElement);
delete G.window;
delete G.document;
const rig: any = { yaw: 0, bodyYaw: 0, view: 0, fp: 0, pitch: -0.1, wantAim: false, wantFirst: false,
  aimDir(v: any) { v.x = 0; v.y = 0; v.z = -1; return v; }, forward(v: any) { v.x = 0; v.y = 0; v.z = -1; return v; } };

horseFromDisk();
const player = new Player(engine, W.physics, 'coat_blue', { tall: () => 0, water: (x, z) => W.water(x, z) });
const steed = new Steed(engine, (x, z) => W.ground(x, z));
player.steed = steed;
player.groundAt = (x, z) => W.zone.heightAt(x, z);
player.rideAt = (x, z) => rideSpot(W.surface, x, z);
let bursts = 0;
player.onBurst = () => bursts++;

/** The widest open level ground in the valley: 36 m round (44, 0), by a search of the whole zone. */
const C = { x: 44, z: 0, r: 36 };

const key = (code: string, down: boolean): void => (input as unknown as { key(e: unknown, d: boolean): void }).key({ code, repeat: false, target: null, preventDefault() {} }, down);
/** the phone's stick: a thumb at (x right, y up) of the stick's radius; null lifts it */
function thumb(v: { x: number; y: number } | null): void {
  const s = input.stick;
  s.active = !!v;
  s.x = v ? v.x : 0;
  s.y = v ? -v.y : 0;
}

/** On the horse at (x, z), standing, facing (dx, dz), his wind full, every hand off. */
function put(x: number, z: number, dx: number, dz: number, gallops = true): void {
  thumb(null);
  pad = null;
  for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ControlLeft']) key(c, false);
  input.update();
  input.endFrame();
  if (player.mounted) player.dismount();
  const y = W.ground(x, z);
  const yaw = Math.atan2(dx, dz);
  Object.assign(steed, { x, y, z, yaw, speed: 0, yawRate: 0, air: 0, vy: 0, rearT: 0, stamina: steed.maxStamina, winded: false, gallops });
  player.teleport(x, y + 0.05, z, yaw);
  player.mount();
  bursts = 0;
}

function frame(): void {
  input.update();
  W.physics.step(DT);
  player.update(DT, input as any, rig);
  if (player.mounted) steed.update(DT, false);
  input.endFrame();
}
const secs = (s: number, each?: () => void): void => {
  for (let i = 0; i < Math.round(s * 60); i++) {
    each?.();
    frame();
  }
};
/** the thumb toward a world heading (the test's camera looks north: stick right is +x, stick up is -z), at `tilt` of the stick's radius */
const toward = (hx: number, hz: number, tilt: number): void => {
  const l = Math.hypot(hx, hz) || 1;
  thumb({ x: (hx / l) * tilt, y: (-hz / l) * tilt });
};
const f1 = (v: number): string => v.toFixed(1);

// ------------------------------------------------------------ the gallop, held and free

test('he holds the gallop for thirty seconds with the thumb relaxed, steering, and his wind is unchanged', () => {
  put(C.x - 20, C.z, 0, 1);
  // the thumb to the rim asks for it; then it relaxes to a little over half and steers him round the meadow
  toward(0, 1, 1);
  secs(0.5);
  assert.ok(steed.holding, 'the rim asked for the gallop');
  const wind0 = steed.stamina;
  let t = 0, at = -1, low = 99, high = 0, turned = 0, far = 0, windLow = wind0, lastYaw = steed.yaw;
  secs(36, () => {
    // a point 60 degrees ahead of him on a circle round the meadow's middle, now a wide one and now a tight one
    const r = Math.floor(t / 6) % 2 === 0 ? 26 : 17;
    const a = Math.atan2(player.pos.z - C.z, player.pos.x - C.x) + 1.05;
    toward(C.x + Math.cos(a) * r - player.pos.x, C.z + Math.sin(a) * r - player.pos.z, 0.55);
    t += DT;
    if (at < 0 && steed.speed >= GAITS.gallop - 0.01) at = t;
    if (at >= 0 && t - at <= 30) {
      low = Math.min(low, steed.speed);
      high = Math.max(high, steed.speed);
      windLow = Math.min(windLow, steed.stamina);
      turned += Math.abs(Math.atan2(Math.sin(steed.yaw - lastYaw), Math.cos(steed.yaw - lastYaw)));
      far = Math.max(far, Math.hypot(player.pos.x - C.x, player.pos.z - C.z));
    }
    lastYaw = steed.yaw;
  });
  assert.ok(at >= 0 && t - at >= 30, `he reached the gallop (at ${f1(at)} s) with thirty seconds to keep it`);
  assert.ok(low >= GAITS.gallop - 0.4, `he kept the gallop: never under ${f1(low)} m/s`);
  assert.ok(high <= GAITS.gallop + 0.01, `and no burst was in it: never over ${f1(high)} m/s`);
  assert.equal(windLow, wind0, 'his wind is unchanged');
  assert.ok(turned > Math.PI * 4, `he was steered: his heading turned ${f1(turned)} rad`);
  assert.ok(far < C.r, `he stayed on the meadow (${f1(far)} m from its middle)`);
  console.log(`   gallop reached at ${f1(at)} s and kept 30 s at ${f1(low)} to ${f1(high)} m/s, the thumb at 0.55; heading turned ${f1(turned)} rad; wind ${f1(windLow)} of ${f1(steed.maxStamina)} throughout`);
});

test('a thumb lifted for a moment loses nothing; let go, the reins are slack and he stands', () => {
  put(C.x - 30, C.z, 1, 0);
  toward(1, 0, 1);
  secs(3.5);
  assert.ok(steed.holding && steed.speed > GAITS.gallop - 0.5);
  thumb(null);
  secs(0.3);
  toward(1, 0, 0.5);
  secs(0.5);
  assert.ok(steed.holding && steed.speed > GAITS.gallop - 0.5, 'a third of a second off the stick and he still gallops');
  thumb(null);
  secs(3);
  assert.ok(!steed.holding && steed.speed === 0, 'let go, he holds nothing and stands');
  // and the thumb back at half tilt is a trot, as V1's is
  toward(1, 0, 0.5);
  secs(2);
  assert.ok(Math.abs(steed.speed - 0.5 * GAITS.canter) < 0.05, `half a tilt is ${f1(steed.speed)} m/s`);
});

// ------------------------------------------------------------ the burst

test('his wind pays only for the burst: at the gallop it surges him and spends it; under the gallop it asks for the gallop and spends nothing', () => {
  put(C.x - 32, C.z, 1, 0);
  const wind0 = steed.stamina;
  // by keys: W is a canter
  key('KeyD', true);
  secs(3);
  assert.ok(Math.abs(steed.speed - GAITS.canter) < 0.05 && !steed.holding, `a held key is a canter (${f1(steed.speed)} m/s)`);
  // Shift under the gallop: the gallop, free
  key('ShiftLeft', true);
  frame();
  key('ShiftLeft', false);
  assert.ok(steed.holding && bursts === 0, 'the burst under the gallop asks for the gallop');
  secs(2.4);
  assert.ok(steed.speed > GAITS.gallop - 0.3, `he gallops (${f1(steed.speed)} m/s)`);
  assert.equal(steed.stamina, wind0, 'and it cost nothing');
  // Shift at the gallop: the surge
  key('ShiftLeft', true);
  frame();
  key('ShiftLeft', false);
  assert.equal(bursts, 1);
  assert.ok(Math.abs(wind0 - steed.stamina - BURST.cost) < 1e-6, `the burst spent ${f1(wind0 - steed.stamina)} of his wind`);
  let peak = 0;
  secs(BURST.secs, () => (peak = Math.max(peak, steed.speed)));
  assert.ok(peak > GAITS.gallop * 1.1, `he surged to ${f1(peak)} m/s`);
  assert.ok(Math.abs(wind0 - steed.stamina - BURST.cost) < 1e-6, 'his wind does not come back while he surges');
  console.log(`   a burst at the gallop: ${f1(BURST.cost)} of ${f1(wind0)} wind spent, ${f1(peak)} m/s at its peak`);
  key('KeyD', false);
  frame();
});

test('a burst he has not the wind for is not given, and his wind comes back', () => {
  put(C.x - 30, C.z, 1, 0);
  toward(1, 0, 1);
  secs(0.2);
  steed.stamina = BURST.cost - 1;
  input.press('burst');
  frame();
  input.release('burst');
  assert.equal(bursts, 0, 'no burst on a short wind');
  thumb(null);
  secs(8);
  assert.equal(steed.stamina, steed.maxStamina, 'standing, his wind is back');
});

// ------------------------------------------------------------ the ease

test('ease brings him back one gait: gallop, canter, trot, walk, stand', () => {
  put(C.x - 32, C.z, 1, 0);
  toward(1, 0, 1);
  secs(3.6);
  // the thumb relaxed to half: still the gallop
  toward(1, 0, 0.5);
  secs(0.4);
  assert.ok(steed.holding && steed.speed > GAITS.gallop - 0.3);
  const seen: string[] = [`gallop ${f1(steed.speed)}`];
  for (const [name, speed] of [['canter', GAITS.canter], ['trot', GAITS.trot], ['walk', GAITS.walk], ['stand', 0]] as Array<[string, number]>) {
    input.press('ease');
    frame();
    input.release('ease');
    secs(1.4);
    assert.ok(Math.abs(steed.speed - speed) < 0.05, `eased to a ${name}: ${f1(steed.speed)} m/s, wanted ${f1(speed)} (the thumb still at half)`);
    seen.push(`${name} ${f1(steed.speed)}`);
  }
  console.log(`   eased, the thumb at half tilt throughout: ${seen.join(' -> ')} m/s`);
  // the reins let go and taken up again: the tilt is the pace as before
  thumb(null);
  secs(0.6);
  toward(1, 0, 0.9);
  secs(3);
  assert.ok(Math.abs(steed.speed - GAITS.canter) < 0.05, 'taken up afresh, a full tilt is a canter again');
});

test('Ctrl is the ease in the saddle, by keys', () => {
  put(C.x - 32, C.z, 1, 0);
  key('KeyD', true);
  key('ShiftLeft', true);
  frame();
  key('ShiftLeft', false);
  secs(3.4);
  assert.ok(steed.speed > GAITS.gallop - 0.3);
  key('ControlLeft', true);
  frame();
  key('ControlLeft', false);
  secs(1.5);
  assert.ok(Math.abs(steed.speed - GAITS.canter) < 0.05 && !steed.holding, `Ctrl eased him to a canter (${f1(steed.speed)} m/s)`);
  key('KeyD', false);
  frame();
});

// ------------------------------------------------------------ the mare

test('a horse that will not gallop (the lent mare) never goes above a canter, and no burst is asked of her wind', () => {
  put(C.x - 32, C.z, 1, 0, false);
  const wind0 = steed.stamina;
  let top = 0;
  toward(1, 0, 1); // the rim
  secs(3, () => (top = Math.max(top, steed.speed)));
  for (let i = 0; i < 3; i++) {
    input.press('burst');
    frame();
    input.release('burst');
    secs(0.8, () => (top = Math.max(top, steed.speed)));
  }
  assert.ok(!steed.holding && bursts === 0);
  assert.ok(top <= GAITS.canter + 1e-6, `her fastest was ${f1(top)} m/s`);
  assert.equal(steed.stamina, wind0);
  console.log(`   the mare at the rim, the burst asked three times: ${f1(top)} m/s at her fastest, wind ${f1(steed.stamina)} of ${f1(wind0)}`);
  steed.gallops = true;
});

// ------------------------------------------------------------ the pad, and on foot

test('a pad: the stick gives the line, A is the burst and B the ease in the saddle', () => {
  put(C.x - 32, C.z, 1, 0);
  const wind0 = steed.stamina;
  pad = { connected: true, buttons: [{ pressed: false }, { pressed: false }], axes: [1, 0] };
  secs(3);
  assert.ok(Math.abs(steed.speed - GAITS.canter) < 0.05 && !steed.holding, `the stick at its edge is a canter (${f1(steed.speed)} m/s)`);
  const tap = (i: number): void => {
    pad!.buttons[i].pressed = true;
    frame();
    pad!.buttons[i].pressed = false;
    frame();
  };
  tap(0);
  assert.ok(steed.holding, 'A asked for the gallop');
  secs(2.4);
  tap(0);
  assert.ok(bursts === 1 && Math.abs(wind0 - steed.stamina - BURST.cost) < 1e-6, 'A at the gallop is the burst');
  tap(1);
  secs(1.6);
  assert.ok(!steed.holding && Math.abs(steed.speed - GAITS.canter) < 0.05, `B eased him to a canter (${f1(steed.speed)} m/s)`);
  pad = null;
  frame();
});

test('on foot Shift is the run and Ctrl the dodge, as V1 has them, and a pad\'s A is the jump', () => {
  put(C.x, C.z, 1, 0);
  player.dismount();
  secs(1);
  key('KeyD', true);
  key('ShiftLeft', true);
  secs(1);
  assert.ok(player.sprinting && player.speed > 7, `he runs (${f1(player.speed)} m/s)`);
  key('ShiftLeft', false);
  key('KeyD', false);
  secs(0.5);
  let dodged = 0, jumped = 0;
  player.onDodge = () => dodged++;
  player.onJump = () => jumped++;
  key('ControlLeft', true);
  frame();
  key('ControlLeft', false);
  secs(1);
  assert.equal(dodged, 1);
  pad = { connected: true, buttons: [{ pressed: true }, { pressed: false }], axes: [0, 0] };
  frame();
  pad = null;
  secs(1);
  assert.equal(jumped, 1);
  player.onDodge = player.onJump = null;
});

test('aiming from the saddle never stops him: the thumb let go with the aim up, he keeps his pace (Gate 4 B12)', () => {
  put(C.x - 20, C.z, 0, 1);
  const was = player.reinsFree;
  player.reinsFree = false;
  player.hand = 'ranged';
  const press = (b: string, down: boolean): void => (input as unknown as Record<string, (b: string) => void>)[down ? 'press' : 'release'](b);
  key('KeyW', true);
  secs(3);
  const going = Math.abs(steed.speed);
  assert.ok(going > 4, `he goes on the stick with the bow up (${f1(going)} m/s)`);
  press('aim', true);
  key('KeyW', false);
  secs(3);
  assert.ok(Math.abs(steed.speed) > going * 0.8, `aiming, the thumb let go, he keeps his pace (${f1(going)} to ${f1(Math.abs(steed.speed))} m/s)`);
  press('aim', false);
  secs(3);
  assert.ok(Math.abs(steed.speed) < 1, `the aim let go and no thumb, the reins are slack and he stands (${f1(Math.abs(steed.speed))} m/s)`);
  player.hand = 'none';
  player.reinsFree = was;
});

done();
