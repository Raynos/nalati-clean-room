// The board (order 5.7): three jobs a day from a pool, and the days of the clock they are dealt by.
// Done when: seven days of the clock give no day with fewer than three and no job twice in a day.
// Run: node tests/board.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents, QuestDef, TimePhase } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { JOBS } from '../src/game/data/jobs.ts';
import { type Logic, createLogic } from '../src/game/logic.ts';

class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

function make(seed: number, storage = new MemStorage(), fresh = true): { L: Logic; bus: Emitter<GameEvents> } {
  const bus = new Emitter<GameEvents>();
  const ph: TimePhase = 'day';
  const L = createLogic(bus, { phase: () => ph, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, storage, { seed });
  if (fresh) L.reset();
  return { L, bus };
}

/** Finish the main story up to and including `id`, the honest way the media kit does (debugStep). */
function storyTo(L: Logic, id: string): void {
  for (let n = 0; n < 400 && L.questState(id) !== 'done'; n++) L.debugStep();
  assert.equal(L.questState(id), 'done', `the story reaches the end of ${id}`);
}

/** Ride the clock round a whole day: through the hours and past midnight. */
function nextDay(L: Logic): void {
  for (const h of [9, 14, 19, 23.5]) L.clock(h);
  L.clock(0.25);
  L.clock(6);
}

/** Do a job on the board as a rider would: its goods brought, its place reached, its targets hit, its race ridden. */
function doJob(L: Logic, bus: Emitter<GameEvents>, q: QuestDef): void {
  for (const o of q.steps[0].objectives) {
    if (o.type === 'collect') L.add(o.item, o.count);
    else if (o.type === 'reach') bus.emit('poi:enter', { poi: o.poi });
    else if (o.type === 'hit_target') for (let i = 0; i < o.count; i++) bus.emit('target:hit', {});
    else L.debugStep(q.id);
  }
  if (L.questState(q.id) !== 'done') L.debugStep(q.id);
}

let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log('ok   ' + name);
}

test('every job is a repeatable bounty whose chapter, items, places and races exist', () => {
  for (const q of JOBS) {
    assert.equal(q.kind, 'bounty');
    assert.ok(q.repeatable, q.id);
    for (const r of q.requires ?? []) assert.ok(DATA.quests[r], `${q.id} needs ${r}`);
    for (const o of q.steps[0].objectives) {
      if (o.type === 'collect') assert.ok(DATA.items[o.item], `${q.id}: item ${o.item}`);
      if (o.type === 'activity') assert.ok(DATA.activities[o.activity], `${q.id}: activity ${o.activity}`);
    }
    assert.ok(DATA.quests[q.id] === q && DATA.everyday.has(q.id));
  }
});

test('the hour coming round past midnight is the next day; a result is kept for a day of the clock', () => {
  const { L } = make(3);
  assert.equal(L.day, 0);
  L.clock(10);
  L.clock(15);
  assert.equal(L.day, 0, 'the hour going forward is the same day');
  L.keep('call:flock', 'whole');
  L.clock(23.9);
  L.clock(0.1);
  assert.equal(L.day, 1, 'past midnight');
  assert.equal(L.kept('call:flock'), 'whole', 'kept through the night');
  L.clock(14.9);
  assert.equal(L.kept('call:flock'), 'whole', 'kept until the same hour the next day');
  L.clock(15.1);
  assert.equal(L.kept('call:flock'), undefined, 'gone a day after');
  L.clock(5);
  assert.equal(L.day, 2, 'a sleep from the afternoon to dawn is a night');
});

// at three points of the story, for three seeds: seven days, each one dealt, each job taken from it done
const POINTS = ['mq_arrival', 'mq_bow', 'mq_stones'];
for (const point of POINTS) {
  test(`seven days of the clock after ${point}: three jobs or more on the board each day, none twice in a day`, () => {
    for (const seed of [1, 2, 3]) {
      const storage = new MemStorage();
      const { L, bus } = make(seed, storage);
      storyTo(L, point);
      const seen = new Map<string, number>();
      for (let d = 0; d < 7; d++) {
        nextDay(L);
        const today: string[] = [];
        // take and do two jobs a day: each one done is replaced by one not yet up today
        for (let n = 0; n < 3; n++) {
          const board = L.bountyBoard();
          const open = board.filter((q) => L.questState(q.id) === 'available');
          assert.ok(board.length >= 3, `${point}, seed ${seed}, day ${L.day}: the board has ${board.length} (${board.map((q) => q.id).join(', ')})`);
          assert.equal(new Set(board.map((q) => q.id)).size, board.length, 'no job twice on the board');
          for (const q of board) if (!today.includes(q.id)) today.push(q.id);
          if (n === 2) break;
          const q = open[0];
          assert.ok(q, 'a job to take');
          assert.ok(L.accept(q.id), `${q.id} is taken`);
          doJob(L, bus, q);
          assert.equal(L.questState(q.id) === 'done' || L.completions(q.id) > 0, true, `${q.id} is done`);
          assert.ok(!L.bountyBoard().some((b) => b.id === q.id), `${q.id} is not put up again the day it was done`);
        }
        for (const id of today) seen.set(id, (seen.get(id) ?? 0) + 1);
      }
      assert.ok(seen.size > 3, `${point}, seed ${seed}: the week deals more than three jobs (${seen.size})`);
      // the board and the day survive a save
      L.save();
      const again = make(seed, storage, false).L;
      assert.ok(again.load());
      assert.equal(again.day, L.day, 'the day is kept in the save');
      assert.deepEqual(again.bountyBoard().map((q) => q.id), L.bountyBoard().map((q) => q.id), 'the day\'s board is kept in the save');
    }
  });
}

console.log(`board: ${passed} ok`);
