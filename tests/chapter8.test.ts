// Chapter 8, When the Stones Wake (order 6.7). As V1 with four changes: Temirkhan gives the axe before dusk; the circle
// is a puzzle of shadows at dusk (6.1a's circle, tests/puzzles.test.ts solves it); the Captain is fought on foot
// inside it; and the chapter ends in the move up (6.6, tests/move-up.test.ts rides it) and your yurt pitched at the
// high camp. The stone warriors are walls to ride outside of. The browser bot plays the beats (tools/bot/bot.js).
// Run: node tests/chapter8.test.ts

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents, TimePhase } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import { pitchYurt, raiseYurt, yurt } from '../src/game/home.ts';
import { MoveUp } from '../src/game/move-up.ts';
import { SITE, currentSite } from '../src/game/site.ts';
import { MOVE_UP_STEP, YURT_STEP, finishMoveUp, moveUpDue, yurtToPitch, yurtUpHigh } from '../src/play/move-up-job.ts';
import { CAPTAIN_STEP, CIRCLE, captainOnFoot, circleShut, stoneAhead } from '../src/play/stones.ts';
import { passForce } from '../src/play/pass.ts';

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

function logic(storage = new MemStorage(), phase: { v: TimePhase } = { v: 'day' }) {
  const bus = new Emitter<GameEvents>();
  const L = createLogic(bus, { phase: () => phase.v, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, storage, { seed: 5 });
  return { L, bus, phase };
}
const main = DATA.mainOrder;
const Q = DATA.quests.mq_stones;

/** A new game stepped to chapter 8's first step. */
function atChapter8() {
  const w = logic();
  w.L.reset();
  for (let n = 0; n < 900 && w.L.progress('mq_stones') === undefined; n++) w.L.debugStep();
  assert.equal(w.L.progress('mq_stones')?.step, 0);
  return w;
}

test('the beats in order: the axe, the circle at dusk, the balbals, the Captain on foot, the seal, the move up, your yurt', () => {
  const s = Q.steps;
  assert.equal(s.length, 7);
  assert.deepEqual(s[0].objectives[0], { type: 'talk', npc: 'smith', text: 'The axe from Temirkhan' });
  assert.deepEqual(s[0].give, [{ item: 'axe_bronze' }]);
  assert.equal(s[1].objectives[0].type === 'flag' && s[1].objectives[0].flag, 'puzzle:circle');
  assert.equal(s[2].objectives[0].type === 'kill' && s[2].objectives[0].archetype, 'stone');
  assert.equal(s[CAPTAIN_STEP].objectives[0].type === 'kill' && s[CAPTAIN_STEP].objectives[0].enemy, 'stone_captain');
  assert.equal(s[4].objectives[0].type, 'talk');
  assert.equal(s[MOVE_UP_STEP].objectives[0].type === 'flag' && s[MOVE_UP_STEP].objectives[0].flag, 'move:up');
  assert.equal(s[YURT_STEP].objectives[0].type === 'flag' && s[YURT_STEP].objectives[0].flag, 'yurt:high');
  assert.equal(DATA.spawns.find((g) => g.id === 'ring_captain')!.whenStep, `mq_stones:${CAPTAIN_STEP}`);
  assert.equal(Q.title, 'When the Stones Wake', 'the song finds it by its title');
});

test('Temirkhan gives the axe before dusk, once; the circle opens by the puzzle\'s flag', () => {
  const { L } = atChapter8();
  const had = L.count('axe_bronze');
  L.talk('smith');
  assert.equal(L.count('axe_bronze'), had + 1, 'the axe');
  assert.equal(L.progress('mq_stones')?.step, 1);
  L.setFlag('puzzle:circle');
  assert.equal(L.progress('mq_stones')?.step, 2, 'the circle opens: the balbals wake');
});

test('the Captain is fought on foot: in his step the horse will not go into the circle from outside, and may ride out', () => {
  const { L } = atChapter8();
  const inside = { x: CIRCLE.x + 4, z: CIRCLE.z }, outside = { x: CIRCLE.x + CIRCLE.r + 6, z: CIRCLE.z };
  for (let n = 0; n < 10 && L.progress('mq_stones')!.step < CAPTAIN_STEP; n++) L.debugStep();
  assert.ok(captainOnFoot(L));
  assert.ok(circleShut(L, inside.x, inside.z, outside.x, outside.z), 'refused from outside');
  assert.ok(!circleShut(L, outside.x, outside.z, inside.x, inside.z), 'out is open');
  assert.ok(!circleShut(L, inside.x + 1, inside.z, inside.x, inside.z), 'one inside may move');
  L.debugStep();
  assert.ok(!captainOnFoot(L) && !circleShut(L, inside.x, inside.z, outside.x, outside.z), 'open again once he falls');
});

test('a balbal is a wall: square ahead and close he checks; a pass by its side goes by; the axe strikes hardest of the blades at a walk', () => {
  // heading +z (yaw 0)
  assert.ok(stoneAhead(0, 8, 0, 2), 'square ahead');
  assert.ok(!stoneAhead(0, 8, 2.2, 1.5), 'abeam, the pass by its side');
  assert.ok(!stoneAhead(0, 8, 0, -2), 'behind');
  assert.ok(!stoneAhead(0, 3, 0, 6), 'far ahead');
  const walk = 1.8, side = Math.PI / 2;
  assert.ok(passForce('axe', walk, side) > passForce('sabre', walk, side), 'the axe at a walk, close by');
});

test('the chapter ends in the move up: due at its step, the yurt comes up struck, pitched at the high camp the chapter is done', () => {
  const { L } = atChapter8();
  for (let n = 0; n < 10 && L.progress('mq_stones')!.step < MOVE_UP_STEP; n++) L.debugStep();
  assert.ok(moveUpDue(L), 'due');
  raiseYurt(L); // (the game raises it when the mares come home)
  assert.ok(yurt(L).raised && yurt(L).at, 'his yurt stands at the river');
  const m = new MoveUp({ cover: () => 0, scent: () => 1, light: () => 0.6 });
  finishMoveUp(L, m);
  assert.equal(currentSite(L), 'high');
  assert.equal(L.progress('mq_stones')?.step, YURT_STEP);
  assert.ok(!yurt(L).at, 'struck, on the camels');
  assert.ok(!yurtUpHigh(L), 'not yet pitched');
  // the world offers it at the high camp, not off it (Gate 4, Codex move-up: it was found only in the bag)
  assert.ok(yurtToPitch(L, SITE.high.x + 20, SITE.high.z + 10), 'offered on the high camp\'s ground');
  assert.ok(!yurtToPitch(L, SITE.high.x + SITE.high.r + 5, SITE.high.z), 'not off it');
  assert.ok(pitchYurt(L, { x: SITE.high.x + 20, z: SITE.high.z + 10, yaw: 0 }));
  assert.ok(!yurtToPitch(L, SITE.high.x + 20, SITE.high.z + 10), 'pitched, no longer offered');
  assert.ok(yurtUpHigh(L));
  assert.equal(L.questState('mq_stones'), 'done');
  assert.equal(L.questState('ch9_feast'), 'active', 'chapter 9 next (order 7.1)');
});

function saveOf(state: object): MemStorage {
  const s = new MemStorage();
  s.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state }));
  return s;
}
const before = (id: string): Record<string, number> => Object.fromEntries(main.slice(0, main.indexOf(id)).map((q) => [q, 1]));
const doneQuests = (id: string): Record<string, object> =>
  Object.fromEntries(main.slice(0, main.indexOf(id)).map((q) => [q, { id: q, step: 0, counts: [], done: true }]));

test('a save made in V1\'s chapter 8 resumes at the same beat: waiting for dusk is the circle, the balbals, the Captain, the seal', () => {
  for (const [old, now] of [[0, 1], [1, 2], [2, 3], [3, 4]]) {
    const state = { level: 8, completions: before('mq_stones'), quests: { ...doneQuests('mq_stones'), mq_stones: { id: 'mq_stones', step: old, counts: [0], done: false } }, flags: ['unlock:bow', 'unlock:horse', 'unlock:eagle'] };
    const { L } = logic(saveOf(state));
    assert.ok(L.load());
    assert.equal(L.progress('mq_stones')?.step, now, `old step ${old}`);
  }
});

test('every fixture kept loads and plays on to the end', () => {
  const dir = new URL('../tools/fixtures/saves/', import.meta.url).pathname;
  let n = 0;
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const fx = JSON.parse(readFileSync(dir + f, 'utf8')) as { id: string; keys: Record<string, string> };
    const s = new MemStorage();
    for (const [k, v] of Object.entries(fx.keys)) s.setItem(k, v);
    const { L } = logic(s);
    assert.ok(L.load(), `${fx.id} loads`);
    for (let i = 0; i < 1500 && L.questState('mq_khan') !== 'done'; i++) L.debugStep();
    assert.equal(L.questState('mq_khan'), 'done', `${fx.id} plays to the end`);
    n++;
  }
  return `${n} fixtures`;
});

console.log(`\n${passed} passed`);
