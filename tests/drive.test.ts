// The drive as a step (docs/V2-BUILD.md 7.14) and the noticing service's wind (7.6).
//   7.14: a test fails the step and finds the world as it was at the beat's start, and passes it and finds it
//         paid once.
//   7.6:  a wolf walked toward a flock twice over the same ground, once with the wind from him to them and once
//         the other way, alarms the flock at a greater distance the first time.
// Run: node tests/drive.test.ts

import assert from 'node:assert/strict';
import { WindField } from '../src/core/wind.ts';
import { Drive, type DriveDef } from '../src/game/drive.ts';
import { NIGHT, SENSES, noticeReach, type NoticeWorld } from '../src/game/notice.ts';
import { ANIMALS, FIELD, Field, type Animal, type Source } from '../src/game/pressure.ts';

const DT = 1 / 60;
let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

function ground(angle: number, grass = false, light = 1): NoticeWorld {
  const wind = new WindField();
  wind.set(angle, 3, 0.8, 0);
  return { cover: () => (grass ? 1 : 0), scent: (fx, fz, tx, tz) => wind.scentFactor(fx, fz, tx, tz), light: () => light };
}

function flock(F: Field, n = 12): Animal[] {
  const out: Animal[] = [];
  while (out.length < n) {
    const a = F.rand() * Math.PI * 2, r = Math.sqrt(F.rand()) * 3.2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (out.some((s) => Math.hypot(s.x - x, s.z - z) < FIELD.near + 0.1)) continue;
    out.push(F.add(ANIMALS.sheep, x, z, F.rand() * Math.PI * 2, out.length === 0));
  }
  return out;
}

// ------------------------------------------------------------ 7.14: the drive

interface World {
  F: Field;
  A: Animal[];
  rider: Source;
  drive: Drive;
  paid: number;
}

/** Twelve sheep, a gate thirty metres up the line, a rider behind them; nine through passes, in forty seconds. */
function world(seed: number, over: Partial<DriveDef> = {}): World {
  const F = new Field(ground(1), seed);
  const A = flock(F);
  const gate = F.gate({ x: 0, z: 30, width: 3, fx: 0, fz: 1 });
  const rider = F.source('rider', 'rider', 0, -12, 2.4);
  const W: World = { F, A, rider, paid: 0, drive: null as unknown as Drive };
  W.drive = new Drive({ id: 'test', animals: A.map((a) => a.id), pass: 9, limit: 40, bounds: { x: 0, z: 30, r: 80 }, ...over }, F, gate, {
    save: () => F.save(),
    load: (s) => F.load(s),
    pay: () => { W.paid++; },
  });
  return W;
}

const step = (W: World, n = 1): void => {
  for (let i = 0; i < n; i++) {
    W.F.step(DT);
    W.drive.update(DT);
  }
};
/** Walk one sheep through the gate's line (or back through it), by hand. */
function put(W: World, a: Animal, through: boolean): void {
  a.x = (a.id % 3) - 1;
  a.z = through ? 29.9 : 30.1;
  step(W);
  a.z = through ? 30.2 : 29.8;
  step(W);
}
const places = (W: World): string => JSON.stringify([W.A.map((a) => [a.x, a.z, a.yaw, a.speed, a.panic, a.upset, a.out]), [W.rider.x, W.rider.z], W.F.time, W.F.events.length, W.F.notice.save()]);

test('7.14 a drive that runs out of time has failed, and the retry finds the world as it was at the beat\'s start', () => {
  const W = world(3);
  step(W, 90);
  W.drive.begin();
  const start = places(W);
  // the rider comes on at a trot and five go through; the time runs out
  for (let t = 0; t < 5; t += DT) {
    W.rider.vz = 4.4;
    W.rider.speed = 4.4;
    W.rider.z += 4.4 * DT;
    step(W);
  }
  W.rider.vz = 0;
  W.rider.speed = 0;
  for (const a of W.A.slice(0, 5)) put(W, a, true);
  assert.equal(W.drive.tally().through, 5);
  assert.ok(places(W) !== start, 'the world has moved on');
  for (let t = 0; W.drive.state === 'run' && t < 60; t += DT) step(W);
  assert.equal(W.drive.state, 'failed');
  assert.equal(W.drive.why, 'time');
  assert.equal(W.paid, 0, 'a failed drive pays nothing');
  W.drive.retry();
  assert.equal(places(W), start, 'the world is as it was at the beat\'s start');
  assert.equal(W.drive.state, 'run');
  assert.equal(W.drive.t, 0);
  assert.deepEqual(W.drive.tally(), { through: 0, calm: 0, panicked: 0, lost: 0, out: 12 });
  assert.equal(W.F.animals.length, 12, 'no animal is doubled');
  // and it plays out again as it did: the same field from the same start
  const again = world(3);
  step(again, 90);
  again.drive.begin();
  step(again, 300);
  step(W, 300);
  assert.equal(places(W), places(again), 'the retried beat runs as a first one does');
  return 'five through, time up, failed unpaid; the retry put back every place, heading, fright and notice, the gate\'s count and the clock';
});

test('7.14 a drive that loses too many to pass has failed', () => {
  const W = world(4);
  W.drive.begin();
  const start = places(W);
  for (const a of W.A.slice(0, 3)) a.x = 200;
  step(W);
  assert.equal(W.drive.state, 'run', 'three lost of twelve can still pass nine');
  W.A[3].x = -200;
  step(W);
  assert.equal(W.drive.state, 'failed');
  assert.equal(W.drive.why, 'lost');
  assert.equal(W.drive.tally().lost, 4);
  W.drive.retry();
  assert.equal(places(W), start);
  assert.equal(W.drive.tally().lost, 0);
  return 'four out of bounds, failed; the retry brought them back';
});

test('7.14 a drive that passes is paid once, whatever comes through or goes back after, and after a retry too', () => {
  const W = world(5);
  W.drive.begin();
  for (const a of W.A.slice(0, 4)) put(W, a, true);
  for (let t = 0; W.drive.state === 'run' && t < 60; t += DT) step(W);
  assert.equal(W.drive.state, 'failed');
  W.drive.retry();
  assert.equal(W.paid, 0);
  for (const a of W.A.slice(0, 8)) put(W, a, true);
  assert.equal(W.drive.state, 'run', 'eight is not nine');
  // the ninth comes through in a fright, and is marked so
  W.A[8].panic = 2;
  W.A[8].upset = true;
  put(W, W.A[8], true);
  assert.equal(W.drive.state, 'passed');
  assert.equal(W.paid, 1);
  assert.deepEqual(W.drive.tally(), { through: 9, calm: 8, panicked: 1, lost: 0, out: 3 });
  // one goes back and is uncounted, comes through again and is counted once; the rest follow
  put(W, W.A[2], false);
  assert.equal(W.drive.tally().through, 8);
  put(W, W.A[2], true);
  put(W, W.A[2], true);
  assert.equal(W.drive.tally().through, 9);
  for (const a of W.A.slice(9)) put(W, a, true);
  step(W, 600);
  assert.equal(W.drive.tally().through + W.drive.tally().out, 12);
  assert.equal(W.drive.state, 'passed');
  assert.equal(W.paid, 1, 'paid once');
  assert.equal(W.drive.retries, 1);
  return 'failed once and retried, then nine through (eight calm, one panicked): paid 1; one back and through again, three more through: paid 1';
});

// ------------------------------------------------------------ 7.6: noticing

test('7.6 a wolf stalking a flock through the same grass is noticed farther off with the wind from him to them than the other way', () => {
  let near = 0, far = Infinity;
  for (let seed = 1; seed <= 10; seed++) {
    const bearing = seed * 0.77;
    const ux = Math.sin(bearing), uz = Math.cos(bearing);
    const alarmedAt = (windTo: number): number => {
      const F = new Field(ground(windTo, true), seed);
      const A = flock(F);
      // crouched in the stalk, under the grass, at a walk
      const wolf = F.source('wolf', 'wolf', ux * 50, uz * 50, 0.6);
      for (let t = 0; t < 60; t += DT) {
        wolf.vx = -ux * 1.3;
        wolf.vz = -uz * 1.3;
        wolf.speed = 1.3;
        wolf.x += wolf.vx * DT;
        wolf.z += wolf.vz * DT;
        F.step(DT);
        if (A.some((a) => F.notice.level(a.id, wolf.id) >= 1)) return Math.min(...A.map((a) => Math.hypot(a.x - wolf.x, a.z - wolf.z)));
      }
      return 0;
    };
    // the wind blows the way its angle says: from him to them is the bearing turned about
    const down = alarmedAt(bearing + Math.PI);
    const up = alarmedAt(bearing);
    assert.ok(down > up + 5, `seed ${seed}: alarmed at ${down.toFixed(1)} m with the wind from him, ${up.toFixed(1)} m against it`);
    far = Math.min(far, down);
    near = Math.max(near, up);
  }
  return `10 seeds: the flock alarmed at ${far.toFixed(1)} m or more with the wind from him to them, at ${near.toFixed(1)} m or less the other way`;
});

test('7.6 cover, noise and light: grass taller than the body hides it, a faster gait is heard farther, night is 0.7 of the day', () => {
  const open = ground(0), grass = ground(0, true), night = ground(0, false, NIGHT);
  const S = SENSES.sheep;
  const man = (height: number, speed: number) => ({ kind: 'man' as const, x: 0, z: 100, speed, height });
  // across the wind, so scent is its still-air distance
  const at = (w: NoticeWorld, height: number, speed: number): number => noticeReach(S, 100, 100, man(height, speed), w);
  assert.ok(at(grass, 0.95, 1) < at(open, 0.95, 1), 'crouched in tall grass he is hidden: it is his scent that gives him away, not the sight of him');
  assert.equal(at(grass, 0.95, 1), 25);
  assert.equal(at(grass, 1.7, 1), at(open, 1.7, 1), 'standing shows above it');
  const rider = (speed: number): number => noticeReach(S, 100, 100, { kind: 'rider', x: 0, z: 100, speed, height: 0.5 }, grass);
  assert.ok(rider(14.8) > rider(8.6) && rider(8.6) > rider(4.4), 'a gallop is heard farther than a canter, a canter than a trot');
  assert.ok(Math.abs(at(night, 1.7, 0) / at(open, 1.7, 0) - NIGHT) < 1e-9, 'sight at night');
  return `a man standing in the open is seen at ${at(open, 1.7, 0)} m by day and ${at(night, 1.7, 0)} m at night; crouched in tall grass at a creep he is noticed at ${at(grass, 0.95, 1)} m`;
});

console.log(`# ${passed} passed`);
