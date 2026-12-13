// Chapter 7, Riders in Red, in the chain (order 6.5). Done when: its beats play, a save holding Karabas's bounty loads
// with it paid and closed, and every earlier fixture still plays to the end. The beats are played by the bot in
// tests/mares.test.ts (from the horn to the mares' return); here: the chapter is a link of the chain and waits for the
// night, the horn begins it, his first, the four changes to Karabas, and the saves.
// Run: node tests/chapter7.test.ts

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents, TimePhase } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { CHAIN_INSERTS, MARES_QUEST, RETIRED_BOUNTIES } from '../src/game/data/quests-chapters.ts';
import { SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import type { NoticeWorld } from '../src/game/notice.ts';
import { learned } from '../src/play/firsts.ts';
import { Mares } from '../src/play/mares.ts';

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

const NOWHERE: NoticeWorld = { cover: () => 0, scent: () => 1, light: () => 0.7 };

function logic(storage = new MemStorage(), phase: { v: TimePhase } = { v: 'day' }) {
  const bus = new Emitter<GameEvents>();
  const L = createLogic(bus, { phase: () => phase.v, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, storage, { seed: 5 });
  return { L, bus, phase, storage };
}

function saveOf(state: object): MemStorage {
  const s = new MemStorage();
  s.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state }));
  return s;
}

const main = DATA.mainOrder;
const before = (id: string): Record<string, number> => Object.fromEntries(main.slice(0, main.indexOf(id)).map((q) => [q, 1]));
const doneQuests = (id: string): Record<string, object> =>
  Object.fromEntries(main.slice(0, main.indexOf(id)).map((q) => [q, { id: q, step: 0, counts: [], done: true }]));

test('chapter 7 is a link of the chain, between the eagle and the stones, and levels never fall along it', () => {
  const i = main.indexOf(MARES_QUEST);
  assert.equal(main[i - 1], 'mq_eagle');
  assert.equal(main[i + 1], 'mq_stones');
  const q = DATA.quests[MARES_QUEST];
  assert.equal(q.kind, 'main');
  assert.deepEqual(DATA.quests.mq_stones.requires, [MARES_QUEST]);
  for (let k = 1; k < main.length; k++) assert.ok(DATA.quests[main[k]].level >= DATA.quests[main[k - 1]].level, `${main[k]} falls`);
  return main.join(' > ');
});

test('chapter 6 ends and chapter 7 waits for the night; the horn begins it; on the chase he learns to run at night', () => {
  const w = logic();
  w.L.reset();
  for (let n = 0; n < 400 && w.L.questState('mq_eagle') !== 'done'; n++) w.L.debugStep();
  assert.equal(w.L.questState(MARES_QUEST), 'active', 'taken up as chapter 6 ends');
  assert.equal(w.L.progress(MARES_QUEST)?.step, 0);
  assert.equal(w.L.tracked, MARES_QUEST);
  const M = new Mares(w.L, NOWHERE);
  assert.equal(M.horn(false), false, 'no horn by day');
  assert.equal(M.beat, 'night');
  assert.ok(!learned(w.L, 'night'), 'shy of the dark');
  assert.equal(M.horn(true), true, 'the horn at night');
  assert.equal(w.L.progress(MARES_QUEST)?.step, 1);
  M.update(0.1, { x: 0, z: 0, speed: 0, mounted: true });
  assert.equal(M.beat, 'chase');
  assert.equal(M.horn(true), false, 'once');
  w.L.setFlag('mares:caught');
  assert.ok(learned(w.L, 'night'), 'his first: he runs at night');
  const player = readFileSync(new URL('../src/actors/player.ts', import.meta.url).pathname, 'utf8');
  const game = readFileSync(new URL('../src/play/game.ts', import.meta.url).pathname, 'utf8');
  assert.ok(player.includes('if (this.nightShy && !swim) top = Math.min(top, GAITS.canter);'), 'shy of the dark: no gallop at night');
  assert.ok(game.includes("player.nightShy = phase === 'night' && !learned(this.logic, 'night');"));
  // and the chain plays on past it to the end
  for (let n = 0; n < 900 && w.L.questState('mq_khan') !== 'done'; n++) w.L.debugStep();
  assert.equal(w.L.questState('mq_khan'), 'done', 'the chain plays to the end through chapter 7');
});

test('the four changes to Karabas: his bounty off the board, his camp and guard retired, his brand kept for the parley, his shot at the red camp', () => {
  assert.ok(RETIRED_BOUNTIES.has('b_karabas'));
  assert.ok(!DATA.spawns.some((s) => s.id === 'karabas_camp' || s.id === 'karabas_guard'), 'camp and guard retired');
  assert.ok(!DATA.spawns.some((s) => s.enemy === 'raider_bek' && !s.whenStep), 'Karabas is met only in the chapter');
  assert.ok(!DATA.enemies.raider_bek.loot?.some((l) => l.item === 'trophy_raider_bek'), 'the brand is not dropped');
  assert.ok(DATA.items.trophy_raider_bek, 'the brand is still an item, for the parley');
  const shots = readFileSync(new URL('../tools/media/shots.js', import.meta.url).pathname, 'utf8');
  const k = shots.slice(shots.indexOf("CB('elite-karabas'"), shots.indexOf("CB('elite-ak-bars'"));
  assert.ok(k.includes('foe: [180, -14]') && k.includes('red camp'), 'the shot at the red camp');
  // the board never deals it, whatever the level and the day
  const w = logic();
  w.L.reset();
  for (let n = 0; n < 900 && w.L.questState('mq_khan') !== 'done'; n++) {
    w.L.debugStep();
    assert.ok(!w.L.bountyBoard().some((q) => q.id === 'b_karabas'), 'b_karabas on the board');
  }
});

test('a save holding his bounty loads with it paid and closed', () => {
  const state = {
    level: 8, xp: 0, tenge: 50, completions: before('mq_stones'), quests: { ...doneQuests('mq_stones'), mq_stones: { id: 'mq_stones', step: 0, counts: [0], done: false }, b_karabas: { id: 'b_karabas', step: 0, counts: [0], done: false } },
    flags: ['unlock:bow', 'unlock:horse', 'unlock:eagle'], board: ['b_karabas'], tracked: 'b_karabas',
  };
  delete (state.completions as Record<string, number>)[MARES_QUEST];
  delete (state.quests as Record<string, object>)[MARES_QUEST];
  const w = logic(saveOf(state));
  assert.ok(w.L.load(), 'loads');
  assert.equal(w.L.questState('b_karabas'), 'done', 'closed');
  assert.equal(w.L.completions('b_karabas'), 1);
  const b = DATA.quests.b_karabas.reward!;
  assert.equal(w.L.tenge, 50 + (b.tenge ?? 0), 'paid');
  assert.ok(!w.L.bountyBoard().some((q) => q.id === 'b_karabas'), 'off the board');
  // the save was past chapter 7 (in chapter 8): it has chapter 7 done, all twelve home, and keeps its chapter 8
  assert.equal(w.L.questState(MARES_QUEST), 'done');
  for (const f of CHAIN_INSERTS[0].clean) assert.ok(w.L.hasFlag(f), f);
  assert.equal(w.L.questState('mq_stones'), 'active');
  assert.equal(w.L.tracked === 'b_karabas', false, 'not tracking a closed bounty');
  return `paid ${b.tenge} tenge and ${b.xp} xp`;
});

test('a save at the end of chapter 6 made before chapter 7 joined takes it up, at its first step', () => {
  const state = { level: 7, completions: before(MARES_QUEST), quests: doneQuests(MARES_QUEST), flags: ['unlock:bow', 'unlock:horse', 'unlock:eagle'] };
  const w = logic(saveOf(state));
  assert.ok(w.L.load());
  assert.equal(w.L.questState(MARES_QUEST), 'active');
  assert.equal(w.L.progress(MARES_QUEST)?.step, 0);
  assert.ok(!w.L.hasFlag('mares:home'));
});

test('every fixture kept loads in this build and plays on to the end', () => {
  const dir = new URL('../tools/fixtures/saves/', import.meta.url).pathname;
  const lines: string[] = [];
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
    const fx = JSON.parse(readFileSync(dir + f, 'utf8')) as { id: string; chapter: string; keys: Record<string, string> };
    const s = new MemStorage();
    for (const [k, v] of Object.entries(fx.keys)) s.setItem(k, v);
    const w = logic(s);
    assert.ok(w.L.load(), `${fx.id} loads`);
    const past = main.indexOf(fx.chapter) > main.indexOf(MARES_QUEST);
    if (past) assert.equal(w.L.questState(MARES_QUEST), 'done', `${fx.id} is past chapter 7: it has it done`);
    if (past) assert.equal(w.L.questState(fx.chapter), 'active', `${fx.id} keeps its chapter in hand`);
    let n = 0;
    for (; n < 1500 && w.L.questState('mq_khan') !== 'done'; n++) w.L.debugStep();
    assert.equal(w.L.questState('mq_khan'), 'done', `${fx.id} plays to the end`);
    lines.push(`${fx.id} ${n}`);
  }
  return `${lines.length} fixtures`;
});

console.log(`\n${passed} passed`);
