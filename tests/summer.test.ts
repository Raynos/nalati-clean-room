// The summer after the Khan (order 8.7). Done when: three days of the clock after the ending give each of the
// summer's things. This file plays the story to the Khan's fall through the game's own debugStep, then rides the
// clock round three days and finds, each day: the herd's pasture by the hour, three jobs on the board, the rivals'
// times bettered, each call open to be answered, V1's rares on their places, the barrow's dead at level 20, and the
// camp moving to the other camp at dawn, with him on point (days 1 and 3) or on its own (day 2). Then the sixth call:
// the Storm Walker on the Table, the riders gathered round him, and his kill. (The moves themselves, up and down by the
// summer's route, are ridden on the solid world in tests/move.test.ts.)
// Run: node tests/summer.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents, TimePhase } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { ENEMIES } from '../src/game/data/enemies.ts';
import { SPAWNS } from '../src/game/data/spawns.ts';
import { createLogic } from '../src/game/logic.ts';
import { POINT_FLAG, campDue, campMoved, campSetsOut, campWant, otherCamp, pastureAt, summerPasture } from '../src/game/summer.ts';
import { SITE, currentSite, setSite } from '../src/game/site.ts';
import { RACE_RIVALS, rivalPace } from '../src/play/riding.ts';
import { Calls } from '../src/play/calls.ts';
import { GATHER, HOUR_S, ValleyRiders } from '../src/play/valley-riders.ts';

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

// the camp came down to the road camp in chapter 12 (the game's move puts it there), and the summer keeps the day it
// began: the camp stays that day (the game asks each frame)
setSite(L, 'road');
assert.equal(campWant(L, 12, { x: -150, z: 0 }, false), null, 'the camp stays the day the summer begins');
const moves: string[] = [];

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
  // the camp moves with the grass, a day at each camp: on point (days 1 and 3), or on its own (day 2)
  const from = currentSite(L), camp = SITE[from], far = { x: -150, z: 0 };
  assert.ok(campDue(L, 6), `day ${d}: the camp moves today`);
  let w;
  if (d % 2) {
    assert.ok(L.talk('elder').options.some((o) => o.id === 'point:on'), `day ${d}: the elder asks who rides point`);
    assert.ok(L.choose('elder', 'point:on')?.lines.length, 'he answers');
    assert.ok(L.hasFlag(POINT_FLAG));
    assert.equal(campWant(L, 4, camp, false), null, `day ${d}: not before dawn`);
    assert.equal(campWant(L, 7, far, false), null, `day ${d}: the camp waits at dawn for the one on point`);
    w = campWant(L, 7, camp, false);
    assert.deepEqual(w, { go: otherCamp(from), point: true }, `day ${d}: he is at the camp, and it sets out with him`);
  } else {
    L.choose('elder', 'point:off');
    assert.ok(!L.hasFlag(POINT_FLAG));
    assert.equal(campWant(L, 7, camp, false), null, `day ${d}: it does not vanish while he is at it`);
    w = campWant(L, 7, far, false);
    assert.deepEqual(w, { go: otherCamp(from), point: false }, `day ${d}: out of his sight it goes on its own`);
  }
  campMoved(L);
  // (the game's move is staged: under way it asks nothing more; in, the site is the other camp)
  assert.equal(campWant(L, 8, far, true), null);
  setSite(L, w!.go);
  assert.equal(campWant(L, 15, far, false), null, `day ${d}: once a day`);
  assert.ok(!campDue(L, 15));
  moves.push(`${from}->${w!.go}${w!.point ? ' (on point)' : ''}`);
  checks++;
}
assert.deepEqual(moves, ['road->high (on point)', 'high->road', 'road->high (on point)']);
// who sets out: what came down in chapter 12; what it lost stays lost
const out = campSetsOut({ herd: { 'mare:ala': { state: 'arrived' }, 'mare:qasqa': { state: 'lost' } }, loads: { 'elder:door': { state: 'lost' }, 'elder:felt': { state: 'dry' } } });
assert.deepEqual(out, { herd: ['mare:ala'], loads: ['elder:felt'] });
// a kill of a twin counts for a quest that asks for its own (Tolagai for the Forty)
assert.equal(ENEMIES.wight_rare_20.of, 'wight_rare');

// the sixth call: the Storm Walker walks again on the Table at 20, the riders gather round him, and his kill answers it
{
  const id = 'hap_storm_walker';
  assert.equal(Calls.kind(id), 'walker');
  assert.ok(DATA.quests[id].requires?.includes('mq_khan'), 'only after the Khan');
  assert.equal(ENEMIES.storm_walker_20.level, 20);
  assert.equal(ENEMIES.storm_walker_20.archetype, 'giant', 'passes tell on him as on the first (table.ts walkerBlow)');
  const group = SPAWNS.find((g) => g.id === id)!;
  assert.equal(group.enemy, 'storm_walker_20');
  assert.ok(!L.spawnActive(group, 'day'), 'he is not out until the call goes up');
  const calls = new Calls(L, { foes: () => [] });
  bus.on('quest:done', (e) => calls.noteDone(e.quest.id));
  assert.ok(L.startHappening(id), 'the call goes up');
  calls.start(id);
  const ground = { x: 190, z: -184 };
  assert.ok(calls.sign && Math.hypot(calls.sign.x - ground.x, calls.sign.z - ground.z) < 1, 'its sign is on the Table');
  assert.ok(L.spawnActive(group, 'night'), 'he walks, by day or night');
  // the riders gather round him: those in the valley at noon ride to their places on the ring and hold them
  const R = new ValleyRiders();
  for (let t = 0; t < 2; t += 0.1) R.update(0.1, 12, 0, 0);
  const who = R.gather(id, ground.x, ground.z, () => L.happeningLeft(id) !== undefined);
  assert.ok(who.length >= 3, `${who.length} riders gather`);
  for (let t = 0; t < 90; t += 0.1) R.update(0.1, 12 + t / HOUR_S, 0, 0);
  const ring = R.gathered.map((r) => Math.hypot(r.x - ground.x, r.z - ground.z));
  assert.ok(ring.every((d) => Math.abs(d - GATHER.r) < 3), `they stand round him: ${ring.map((d) => d.toFixed(0))}`);
  // brought down: the quest is done by his kill, and the call is answered
  bus.emit('enemy:killed', { def: ENEMIES.storm_walker_20, group: id, x: ground.x, y: 0, z: ground.z, mounted: true, weaponClass: 'sabre' });
  assert.equal(L.kept(`call:${id}`), 'felled');
  assert.equal(L.questState(id), 'available', 'and he will walk again');
  R.update(0.1, 14, 0, 0);
  assert.equal(R.gathered.length, 0, 'the riders go back to their days');
  moves.push(`the Walker felled with ${who.length} riders`);
}
console.log(`summer: ${moves.join('; ')}`);
console.log(`summer: ${checks} days of the clock after the Khan, each with the herd's pastures, the board, the rivals, the calls, the rares and the barrow at 20`);
