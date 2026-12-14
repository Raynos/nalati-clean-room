// Reward and falling (order 5.12). Done when: a bot that only herds and races gains a level, and a fall costs under
// a minute. The bot here is the logic's view of one: it finishes races to gold (as tests/races.test.ts's bot does)
// and wins the herding calls (the stampede and the storm, as tests/calls.test.ts's does), and never fights.
// Names are coloured by level (progression.ts levelTone). Run: node tests/reward.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { LEVELS_20, SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import { XP_TO_NEXT, levelTone, ridePay, xpForLevel } from '../src/game/progression.ts';
import { HERDER_FIRES, arenaWake, fallCost, wakeAt } from '../src/play/falling.ts';
import { DATA } from '../src/game/data/index.ts';
import { campWake } from '../src/play/unstuck.ts';
import { HALF, getPoi, getZone } from '../src/world/layout.ts';

let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}
class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

const MAIN = ['mq_arrival', 'mq_wolves', 'mq_horse', 'mq_bow', 'mq_courier', 'mq_eagle', 'mq_stones', 'mq_riders', 'mq_storm', 'mq_barrow', 'mq_khan'];

test('a rider who only races and herds gains a level, at the start, the middle and the end of the levels', () => {
  for (const level of [3, 8, 13, 18]) {
    const bus = new Emitter<GameEvents>();
    const storage = new MemStorage();
    // the story done, so its pull adds nothing: what he earns is what the work pays
    const completions = Object.fromEntries(MAIN.map((q) => [q, 1]));
    const medals = { race_valley: 'gold', race_dragon: 'gold', race_sky: 'gold' };
    storage.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state: { level, xp: 0, flags: ['unlock:horse', LEVELS_20], completions, medals } }));
    const L = createLogic(bus, { phase: () => 'day', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, storage, { seed: 3 });
    assert.ok(L.load());
    assert.equal(L.level, level);
    let rides = 0;
    let calls = 0;
    // an hour of it: a race a couple of minutes, and a herding call each four races
    while (L.level === level && rides < 30) {
      bus.emit('activity:done', { activity: ['race_valley', 'race_dragon', 'race_sky'][rides % 3], score: 60, medal: 'gold' });
      rides++;
      if (rides % 4 === 0) {
        const id = calls % 2 ? 'hap_storm_front' : 'hap_stampede';
        L.accept(id);
        L.setFlag(`call:${id}:won`);
        calls++;
      }
    }
    console.log(`  level ${level}: a level in ${rides} rides and ${calls} calls (${XP_TO_NEXT[level]} xp; a gold ride pays ${ridePay(level, 'gold')})`);
    assert.equal(L.level, level + 1, `level ${level} gains a level`);
    assert.ok(rides <= 13, `and in about an hour (${rides} rides)`);
  }
  assert.ok(xpForLevel(2) > 0);
});

test('a fall costs under a minute anywhere in the valley: he wakes at the nearest fire with his horse', () => {
  const zone = getZone();
  const camp = campWake();
  let worst = 0;
  let at = '';
  for (let x = -HALF + 10; x <= HALF - 10; x += 10) {
    for (let z = -HALF + 10; z <= HALF - 10; z += 10) {
      if (zone.waterDepthAt(x, z) > 0.3) continue;
      const c = fallCost(x, z, camp);
      if (c > worst) {
        worst = c;
        at = `(${x}, ${z})`;
      }
    }
  }
  console.log(`  the dearest fall: ${worst.toFixed(1)} s, at ${at}`);
  assert.ok(worst < 60, `a fall costs ${worst.toFixed(1)} s`);
  // the fires stand on dry ground inside the valley
  for (const f of HERDER_FIRES) {
    assert.ok(Math.abs(f.x) < HALF - 6 && Math.abs(f.z) < HALF - 6, f.id);
    assert.ok(zone.waterDepthAt(f.x, f.z) <= 0.1, `${f.id} is dry`);
  }
  // before he has come to the camp, the road in
  const road = getPoi('start');
  assert.deepEqual([wakeAt(200, -200, camp, road, false).x, wakeAt(200, -200, camp, road, false).z], [road.x, road.z]);
  assert.equal(wakeAt(camp.x + 2, camp.z, camp, road, true).name, 'the fire');
});

test('a fall fighting the Captain wakes at the edge of his circle, clear of the spearmen (Gate 4, boss-captain)', () => {
  // the places the valley's foes gather, as game.ts fallArena takes them: every surface group but the circle's own
  const ring = getPoi('stone_ring');
  const foes = DATA.spawns.filter((g) => !g.room && g.poi !== ring.id)
    .map((g) => (g.poi ? getPoi(g.poi) : g.x !== undefined ? { x: g.x, z: g.z ?? 0 } : null))
    .filter((p): p is { x: number; z: number } => !!p);
  const w = arenaWake(ring.x + 4, ring.z - 3, ring, foes)!;
  const out = Math.hypot(w.x - ring.x, w.z - ring.z);
  assert.ok(out > ring.r && out < ring.r + 5, `at the circle's edge (${out.toFixed(1)} m from its middle)`);
  // the nearest fire was 45 m off, the ring's guards (166, 138) between it and the circle
  const fire = wakeAt(ring.x, ring.z, campWake(), getPoi('start'), true);
  const guards = DATA.spawns.find((g) => g.id === 'ring_guard')!;
  const clear = Math.hypot(w.x - guards.x!, w.z - guards.z!);
  assert.ok(clear > Math.hypot(fire.x - guards.x!, fire.z - guards.z!) && clear > 20, `${clear.toFixed(0)} m from the ring's guards`);
  assert.equal(w.name, 'the Circle of the Watchers');
  // fallen away from it, the fire as before
  assert.equal(arenaWake(ring.x + 90, ring.z, ring, foes), null);
});

test('a name\'s colour says its level against his: grey, green, even, orange, red', () => {
  assert.deepEqual([1, 4, 8, 10, 13].map((l) => levelTone(l, 8)), ['grey', 'green', 'even', 'orange', 'red']);
});

console.log(`reward: ${passed} ok`);
