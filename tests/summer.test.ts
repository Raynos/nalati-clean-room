// The summer after the Khan (order 8.7). Done when: three days of the clock after the ending give each of the
// summer's things. This file plays the story to the Khan's fall through the game's own debugStep, then rides the
// clock round three days and finds, each day: the herd's pasture by the hour, three jobs on the board, the rivals'
// times bettered, each call open to be answered, V1's rares on their places, and the barrow's dead at level 20.
// (The camp's moves and the Storm Walker's call are owed: docs/DECISIONS.md, 8.7.)
// Run: node tests/summer.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents, TimePhase } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { ENEMIES } from '../src/game/data/enemies.ts';
import { SPAWNS } from '../src/game/data/spawns.ts';
import { createLogic } from '../src/game/logic.ts';
import { pastureAt, summerPasture } from '../src/game/summer.ts';
import { RACE_RIVALS, rivalPace } from '../src/play/riding.ts';

class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

const bus = new Emitter<GameEvents>();
const ph: TimePhase = 'day';
const L = createLogic(bus, { phase: () => ph, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, new MemStorage(), { seed: 7 });
L.reset();
assert.equal(summerPasture(L, 7), null, 'before the Khan the herd keeps the Running Ground');
for (let n = 0; n < 600 && L.questState('mq_khan') !== 'done'; n++) L.debugStep();
assert.equal(L.questState('mq_khan'), 'done', 'the story reaches the Khan\'s fall');
assert.ok(L.hasFlag('khan:fallen'));

const active = (g: (typeof SPAWNS)[number]): boolean =>
  (!g.whenFlag || L.hasFlag(g.whenFlag)) && (!g.unlessFlag || !L.hasFlag(g.unlessFlag)) && !g.whenStep && (!g.afterQuest || L.questState(g.afterQuest) === 'done');

let checks = 0;
const day0 = L.day;
for (let d = 1; d <= 3; d++) {
  for (const h of [9, 14, 19, 23.5]) L.clock(h);
  L.clock(0.25);
  L.clock(6);
  assert.equal(L.day, day0 + d);
  // the herd moves pasture with the hour: the tarn at dawn and dusk, the Running Ground by day, the bed at night
  const seen = new Set([6, 12, 19, 23].map((h) => summerPasture(L, h)).map((p) => p && `${p.x},${p.z}`));
  assert.ok(seen.size >= 3, `day ${d}: the herd keeps ${seen.size} pastures`);
  assert.equal(pastureAt(12).name, 'the Running Ground');
  // the board deals three jobs a day
  assert.ok(L.bountyBoard().length >= 3, `day ${d}: ${L.bountyBoard().length} jobs on the board`);
  // the rivals better their times each day (riding.ts rivalPace: a share less each day down to a floor)
  for (const id of Object.keys(RACE_RIVALS)) {
    const def = DATA.activities[id];
    for (let i = 0; i < RACE_RIVALS[id].length; i++) assert.ok(rivalPace(def, i, L.day) < rivalPace(def, i, L.day - 1), `day ${d}: ${id}'s rival ${i} rides faster`);
  }
  // every call can be answered again (repeatable, open, within the rider's level)
  for (const [id, h] of Object.entries(DATA.happenings)) {
    assert.equal(L.questState(h.quest), 'available', `day ${d}: the call ${id} is open`);
    assert.ok(DATA.quests[h.quest].level <= L.level, `day ${d}: the call ${id} is within his level`);
  }
  // V1's rares are on their places and come back (respawn 900 and more)
  const rares = SPAWNS.filter((g) => ENEMIES[g.enemy]?.tier === 'rare' && !g.room);
  assert.ok(rares.length >= 6, `V1's rares: ${rares.length}`);
  for (const g of rares) assert.ok(active(g) && g.respawn >= 900, `day ${d}: the rare ${g.id} is out`);
  // the barrow can be entered again, and its dead stand at level 20
  const barrow = SPAWNS.filter((g) => g.room && active(g));
  assert.ok(barrow.length >= 6, `day ${d}: the barrow's rooms hold their dead`);
  for (const g of barrow) {
    if (g.enemy === 'tomb_guardian' || g.enemy === 'altyn_khan') continue;
    assert.equal(ENEMIES[g.enemy].level, 20, `day ${d}: ${g.id} is ${g.enemy} at ${ENEMIES[g.enemy].level}`);
  }
  checks++;
}
// a kill of a twin counts for a quest that asks for its own (Tolagai for the Forty)
assert.equal(ENEMIES.wight_rare_20.of, 'wight_rare');
console.log(`summer: ${checks} days of the clock after the Khan, each with the herd's pastures, the board, the rivals, the calls, the rares and the barrow at 20`);
