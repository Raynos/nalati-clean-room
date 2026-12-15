// His firsts (V2-PLAN 3, "What he learns"), and chapter 5's (order 6.2): he takes water and the steep path.
//  - each first is set by the end of its chapter's step, and a save from before its flag counts its chapter's place;
//  - chapter 5: before the Lotus Ride he is green (play/firsts.ts GREEN, the rule player.ts keeps); the ride sets
//    first:water and the rider says so; after it the game hands the player no green;
//  - the chapter's beats as V1, played by a scripted bot through the logic: the elder's word, the ride, the four
//    raiders cut down from the saddle, Old Bakyt and the lance.
// Run: node tests/firsts.test.ts

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { createLogic } from '../src/game/logic.ts';
import { FIRSTS, GREEN, learned, picksHisWay } from '../src/play/firsts.ts';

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

function logic(mounted = true) {
  const bus = new Emitter<GameEvents>();
  const L = createLogic(bus, { phase: () => 'day', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => mounted }, new MemStorage(), { seed: 5 });
  L.reset();
  return { L, bus };
}

test('each first is set by its chapter\'s step', () => {
  for (const f of FIRSTS) {
    // (a first whose chapter is not built yet, chapter 14's, is set by the order that builds it)
    if (!DATA.quests[f.quest]) continue;
    const st = DATA.quests[f.quest].steps[f.step];
    assert.ok(st.setOnDone?.includes('first:' + f.id), `${f.quest} step ${f.step} sets first:${f.id}`);
  }
  return FIRSTS.map((f) => `${f.id} (${f.quest}): "${f.words}"`).join('; ');
});

test('green: water over half his knee, or ground steeper than the grade, he picks his way; learned, never', () => {
  assert.ok(picksHisWay(true, GREEN.water + 0.01, 0));
  assert.ok(picksHisWay(true, 0, GREEN.grade + 0.01));
  assert.ok(picksHisWay(true, 0, -GREEN.grade - 0.01), 'down the steep path too');
  assert.ok(!picksHisWay(true, GREEN.water - 0.01, GREEN.grade - 0.01), 'dry and gentle ground');
  assert.ok(!picksHisWay(false, 1, 1), 'once learned, never');
  // player.ts keeps the same rule: GREEN's gait (a trot, arcade) is his top while the game hands him green
  assert.equal(GREEN.gait, 'trot', 'green, he goes there at a trot (arcade)');
  const src = readFileSync(new URL('../src/actors/player.ts', import.meta.url).pathname, 'utf8');
  assert.ok(/green && !swim && \(this\.wade > green\.water \|\| Math\.abs\(this\.grade\) > green\.grade\)\) top = Math\.min\(top, GAITS\[green\.gait\]\)/.test(src), 'player.ts caps him at the green gait');
  const game = readFileSync(new URL('../src/play/game.ts', import.meta.url).pathname, 'utf8');
  assert.ok(game.includes("player.green = learned(this.logic, 'water') ? null : GREEN;"), 'game.ts hands the player green until the first');
});

test('a bot plays chapter 5: the elder\'s word, the ride (his first), four raiders from the saddle, Bakyt and the lance', () => {
  const { L, bus } = logic(true);
  for (let n = 0; n < 200 && L.questState('mq_courier') !== 'active'; n++) L.debugStep();
  assert.equal(L.progress('mq_courier')?.step, 0);
  assert.ok(!learned(L, 'water'), 'green before the ride');
  const said: string[] = [];
  bus.on('dialogue', (e) => { for (const l of e.lines) said.push(l.text); });
  // the elder's word
  L.talk('elder');
  assert.equal(L.progress('mq_courier')?.step, 1);
  assert.ok(!learned(L, 'water'), 'still green on the way up');
  // the ride: the knot delivered at the hut
  bus.emit('activity:done', { activity: 'courier_lotus', score: 88, medal: 'silver' });
  assert.equal(L.progress('mq_courier')?.step, 2);
  assert.ok(L.hasFlag('first:water') && learned(L, 'water'), 'his first, on the ride');
  assert.ok(said.some((t) => t.includes('He takes water now')), 'the rider says it');
  // four raiders cut down from the saddle
  const def = DATA.enemies[DATA.spawns.find((g) => g.id === 'q_courier_raiders')!.enemy];
  for (let i = 0; i < 4; i++) bus.emit('enemy:killed', { def, group: 'q_courier_raiders', x: 0, y: 0, z: 0, mounted: true, weaponClass: 'sabre' });
  assert.equal(L.progress('mq_courier')?.step, 3);
  // Old Bakyt and the lance
  L.talk('eagle_hunter');
  assert.equal(L.questState('mq_courier'), 'done');
  assert.ok(L.count('spear_courier') + (L.equipped('melee')?.id === 'spear_courier' ? 1 : 0) + (L.equipped('ranged')?.id === 'spear_courier' ? 1 : 0) >= 1, 'the naiza');
  return said.filter((t) => t.includes('water') || t.includes('naiza')).join(' / ');
});

test('a save from before the flag counts his chapter\'s place', () => {
  const { L } = logic();
  for (let n = 0; n < 200 && L.questState('mq_courier') !== 'active'; n++) L.debugStep();
  L.debugStep(); // the elder
  L.debugStep(); // the ride
  assert.ok(L.hasFlag('first:water'));
  L.clearFlag('first:water');
  assert.ok(learned(L, 'water'), 'past the ride, the flag missing: learned');
  for (let n = 0; n < 50 && L.questState('mq_courier') !== 'done'; n++) L.debugStep();
  L.clearFlag('first:water');
  assert.ok(learned(L, 'water'), 'the chapter done, the flag missing: learned');
});

console.log(`\n${passed} passed`);
