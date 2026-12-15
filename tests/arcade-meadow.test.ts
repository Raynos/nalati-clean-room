// Turning the Host's herd is an arcade game (Jake's play, 2026-12-15: "its mostly all the horse riding based quests
// that need to be arcadey"). Chapter 14's drive (src/play/meadow.ts) is judged here by riders who ride it badly, from
// 45 m off the herd as the drive begins (chapter 14's door save stands him there):
//
//  - the chaser: he rides straight at the middle of the mares and foals still driven, at a canter he never eases (the
//    night holds him to a canter), turning as wide as a horse does, and knows of the herd only what it was 0.4 s ago.
//    He does not know the Host's line, the riders on the flanks, the three places, or how a mare is turned;
//  - the header: he rides at a place 8 m ahead of the drive's middle, on the way it is going, at the same canter;
//  - the trotter: as the chaser, at a trot he never quickens.
//
// Each must pass the drive on every seed, in its first try and in well under the time the Host takes to the door; and
// a rider who sits where he starts must still pass none.
// Run: node tests/arcade-meadow.test.ts            (ARCADE=0 to see it without its assist; DEBUG=1 the ride each 2 s)

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents, TimePhase } from '../src/game/contract.ts';
import { createLogic } from '../src/game/logic.ts';
import type { NoticeWorld } from '../src/game/notice.ts';
import { ARCADE } from '../src/game/pressure.ts';
import { MEADOW_AT, MEADOW_TUNE, Meadow } from '../src/play/meadow.ts';

const DT = 1 / 30;
const DEBUG = !!(globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.DEBUG;
if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.ARCADE === '0') ARCADE.on = false;
let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

const NIGHT: NoticeWorld = { cover: () => 0, scent: () => 1, light: () => 0.7 };
/** the bad rider's one pace: a canter (the night holds a rider shy of the dark to it) */
const CANTER = 8.6;
/** he knows the drive as it was this many steps ago (0.4 s) */
const LAG = 12;
/** the careful one's one pace: a trot, never fast enough to scatter them */
const TROT = 4.4;

/** A logic at the drive: chapter 13 done, the horn and the ride up behind him, the riders in red with the valley. */
let saved: string | null = null;
function atDrive(seed: number): Meadow {
  const bus = new Emitter<GameEvents>();
  const ph = { v: 'night' as TimePhase };
  const store = new MemStorage();
  const L = createLogic(bus, { phase: () => ph.v, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, store, { seed: 5 });
  if (saved) {
    store.map = new Map(JSON.parse(saved) as Array<[string, string]>);
    L.load();
  } else {
    L.reset();
    for (let n = 0; n < 900 && L.questState('ch13_gold') !== 'done'; n++) L.debugStep();
    L.save();
    saved = JSON.stringify([...store.map]);
  }
  L.setFlag('red:valley');
  for (const f of ['horn', 'up']) L.setFlag('meadow:' + f);
  return new Meadow(L, NIGHT, seed);
}

type Way = 'chaser' | 'header' | 'trotter' | 'idle';
interface Out { passed: boolean; secs: number; tries: number; turned: number; all: number }

/** Ride the drive badly until it passes, or `secs` are up. */
function ride(seed: number, way: Way, secs: number): Out {
  const M = atDrive(14 + seed * 13);
  const S = MEADOW_AT.start;
  const r = { x: S.x + Math.sin(2.1) * 45, z: S.z + Math.cos(2.1) * 45, yaw: 2.1 + Math.PI, speed: 0 };
  M.update(DT, { x: r.x, z: r.z, speed: 0, mounted: true });
  const seen: Array<{ x: number; z: number; hx: number; hz: number }> = [];
  let t = 0;
  for (; t < secs && M.beat === 'drive'; t += DT) {
    const mid = M.middle();
    const hx0 = M.host.reduce((s, q) => s + q.x, 0) / (M.host.length || 1), hz0 = M.host.reduce((s, q) => s + q.z, 0) / (M.host.length || 1);
    const hl = Math.hypot(mid.x - hx0, mid.z - hz0) || 1;
    seen.push({ x: mid.x, z: mid.z, hx: (mid.x - hx0) / hl, hz: (mid.z - hz0) / hl });
    const c = seen[Math.max(0, seen.length - 1 - LAG)];
    let want = 0;
    if (way !== 'idle') {
      const tx = c.x + (way === 'header' ? c.hx * 8 : 0), tz = c.z + (way === 'header' ? c.hz * 8 : 0);
      const to = Math.atan2(tx - r.x, tz - r.z);
      const off = Math.atan2(Math.sin(to - r.yaw), Math.cos(to - r.yaw));
      r.yaw += Math.max(-2.2 * DT, Math.min(2.2 * DT, off));
      want = way === 'trotter' ? TROT : CANTER;
    }
    r.speed += Math.max(-5 * DT, Math.min(3 * DT, want - r.speed));
    r.x += Math.sin(r.yaw) * r.speed * DT;
    r.z += Math.cos(r.yaw) * r.speed * DT;
    M.update(DT, { x: r.x, z: r.z, speed: r.speed, mounted: true });
    if (DEBUG && Math.round(t / DT) % 60 === 0) console.log(t.toFixed(0), M.beat, M.tries, M.turned, 'place', M.place, M.turnedHere, 'mid', mid.x.toFixed(0), mid.z.toFixed(0), 'd', Math.hypot(r.x - mid.x, r.z - mid.z).toFixed(0), M.herd.filter((m) => m.state === 'herd' && m.kind !== 'stallion').map((m) => m.speed.toFixed(1)).join(','));
  }
  const c = M.counts();
  return { passed: M.beat === 'door', secs: t, tries: M.tries, turned: c.turned, all: c.all };
}

const say = (o: Out): string => `${o.passed ? 'passed' : 'not passed'} in ${o.secs.toFixed(0)} s, try ${o.tries}, ${o.turned} of ${o.all} turned`;
const SEEDS = [1, 2, 3, 4, 5, 6];

for (const way of ['chaser', 'header', 'trotter'] as Way[]) {
  test(`the ${way} turns the Host's herd on every seed, in his first try`, () => {
    const outs = SEEDS.map((seed) => ride(seed, way, 600));
    const lines = outs.map((o, i) => `seed ${SEEDS[i]}: ${say(o)}`).join('; ');
    if (ARCADE.on) {
      for (const o of outs) {
        assert.ok(o.passed, lines);
        assert.equal(o.tries, 1, `in the first try: ${lines}`);
        assert.ok(o.secs < 150, `in under two and a half minutes: ${lines}`);
        assert.ok(o.turned >= MEADOW_TUNE.pass, lines);
      }
    }
    return lines;
  });
}

test('a rider who sits where he starts does not pass it', () => {
  const o = ride(2, 'idle', 240);
  assert.ok(!o.passed, say(o));
  return say(o);
});

console.log(`# ${passed} passed`);
