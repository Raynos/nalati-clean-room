// Chapter 16, The Sleeper in Gold: its end (order 8.4). Done when a bot plays a miss and then a turn, the horn brings
// as many riders as the player's name allows, and the camp unloads. On the real Encounters and the Khan's brain on
// the baked valley: the last ride is on, the bot blows the Host's horn, he leaves his loop for the South Road; the
// bot keeps off the herd and he comes to the ford with nothing across his path, wheels back onto the loop; the bot
// drives the herd onto the road at the ford and he comes again, and is turned and held at bay; he is broken; the
// camp unloads.
// Run: node tests/chapter16.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import { resetBoards } from '../src/game/ai/common.ts';
import { KHAN_BAY, KHAN_FORD, KHAN_ROUTE, khanAbroad } from '../src/game/ai/bosses.ts';
import type { Actor } from '../src/game/ai/types.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { HORN_RIDERS, hornRiders } from '../src/game/home.ts';
import { type Logic, SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import type { EncounterHost } from '../src/play/encounter-types.ts';
import { BURST_KHAN, roomAnchor } from '../src/play/dungeon-plan.ts';
import { Encounters, KHAN_BLOB } from '../src/play/encounters.ts';
import { SUNRISE_AT, SUNRISE_TUNE, Sunrise, answerers } from '../src/play/sunrise.ts';
import { getZone } from '../src/world/layout.ts';

const zone = getZone();
const DT = 1 / 30;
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

function logicAt(rank: number, red = true): Logic {
  const bus = new Emitter<GameEvents>();
  const storage = new MemStorage();
  const flags = ['khan:wake', 'khan:phase2', 'khan:phase3'];
  for (let k = 1; k <= rank; k++) flags.push('name:' + k);
  if (red) flags.push('red:valley');
  storage.setItem(SAVE_KEY, JSON.stringify({
    v: SAVE_VERSION, savedAt: 0, state: {
      level: 15, completions: { mq_barrow: 1 }, tracked: 'mq_khan', flags, bag: { horn_host: 1, golden_key: 1 },
      quests: { mq_khan: { id: 'mq_khan', step: 3, counts: [0], done: false } },
    },
  }));
  const p = { x: 0, y: 0, z: 0 };
  const L = createLogic(bus, { phase: () => 'dawn', playerPos: () => p, isMounted: () => true }, storage, { seed: 16 });
  assert.ok(L.load());
  return L;
}

test('the horn brings as many riders as your name allows, the riders in red among them', () => {
  for (let rank = 0; rank < HORN_RIDERS.length; rank++) {
    const L = logicAt(rank);
    assert.equal(hornRiders(L), HORN_RIDERS[rank]);
    const s = new Sunrise(L, { cover: () => 0, scent: () => 1, light: () => 1 });
    s.update(DT, { x: 100, z: 60, mounted: true, speed: 8 }, null);
    assert.equal(s.beat, 'chase');
    assert.ok(s.canHorn({ x: 0, z: 0, mounted: true, speed: 8 }) && !s.canHorn({ x: 0, z: 0, mounted: false, speed: 0 }));
    s.horn(null);
    assert.equal(s.riders.length, HORN_RIDERS[rank], `rank ${rank}: ${HORN_RIDERS[rank]} riders`);
    assert.ok(answerers(L).includes('karabas'), 'Karabas answers');
  }
});

test('a bot plays the end: the horn, a miss at the ford, a turn, the Khan broken, the camp unloads', () => {
  resetBoards();
  const L = logicAt(2);
  const bus = (L as unknown as { bus?: Emitter<GameEvents> }).bus ?? new Emitter<GameEvents>();
  const host: EncounterHost = {
    heightAt: (x, z) => zone.heightAt(x, z), blocked: () => false, roomAnchor: () => null, storm: () => 0, hitPlayer: () => false,
  };
  const enc = new Encounters(L, bus, null, host, { seed: 16 });
  const me = { x: KHAN_ROUTE[3].x, z: KHAN_ROUTE[3].z + 10, mounted: true, speed: 0 };
  const put = (): void => {
    Object.assign(enc.player, { x: me.x, y: zone.heightAt(me.x, me.z), z: me.z, room: '', alive: true, mounted: true, level: 15 });
  };
  put();
  const k = enc.spawn('altyn_khan', KHAN_ROUTE[2].x, KHAN_ROUTE[2].z, { group: 'b_khan' }) as Actor;
  assert.ok(k);
  let t = 0;
  khanAbroad(k, t);
  k.hidden = false;
  k.hp = Math.round(k.maxHp * 0.27);
  const events: string[] = [];
  const s = new Sunrise(L, { cover: () => 0, scent: () => 1, light: () => 1 });
  s.onEvent = (e) => events.push(e);
  const frame = (): void => {
    t += DT;
    put();
    enc.update(DT, t, 'dawn');
    s.update(DT, me, k);
  };
  for (let i = 0; i < 60; i++) frame();
  assert.equal(k.phase, 3, 'the last ride: he is on his loop');
  assert.equal(s.beat, 'chase');
  const loopFar = Math.min(...KHAN_ROUTE.map((p) => Math.hypot(p.x - KHAN_FORD.x, p.z - KHAN_FORD.z)));
  assert.ok(loopFar > 60, `V1's loop never nears the ford (${loopFar.toFixed(0)} m)`);

  // the horn
  assert.ok(s.canHorn(me));
  s.horn(k);
  assert.equal(s.riders.length, hornRiders(L));
  assert.equal(s.beat, 'ford');

  // the miss: the bot keeps off the herd, rides with him
  let tMiss = 0;
  for (let i = 0; i < 120 / DT && s.misses === 0; i++) {
    me.x += (k.x + 8 - me.x) * 0.05;
    me.z += (k.z - me.z) * 0.05;
    frame();
    tMiss = t;
  }
  assert.equal(s.misses, 1, 'he came to the ford with nothing across his path');
  assert.ok(s.across < SUNRISE_TUNE.need);
  assert.equal(k.mem.south, 0, 'and wheeled back onto the loop');
  assert.equal(s.beat, 'again');
  for (let i = 0; i < 3 / DT; i++) frame();
  const wp = KHAN_ROUTE[k.mem.wp];
  const toLoop = Math.hypot(wp.x - k.x, wp.z - k.z);

  // the turn: the bot rides up behind the herd, the riders close round it, and it is driven onto the road at the ford
  let turned = false;
  for (let i = 0; i < 150 / DT && !turned; i++) {
    let mx = 0, mz = 0;
    for (const h of s.herd) {
      mx += h.x;
      mz += h.z;
    }
    mx /= s.herd.length;
    mz /= s.herd.length;
    const dx = KHAN_FORD.x - mx, dz = KHAN_FORD.z - mz, d = Math.hypot(dx, dz) || 1;
    const tx = mx - (dx / d) * 12;
    const tz = mz - (dz / d) * 12;
    const ex = tx - me.x, ez = tz - me.z, e = Math.hypot(ex, ez);
    const v = Math.min(e / DT, 7);
    if (e > 0.01) {
      me.x += (ex / e) * v * DT;
      me.z += (ez / e) * v * DT;
    }
    me.speed = v;
    frame();
    turned = s.beat === 'bay';
  }
  assert.ok(turned, `he came again and was turned (${s.across} across, ${s.misses} misses, beat ${s.beat})`);
  assert.ok(L.hasFlag('khan:turned'));
  for (let i = 0; i < 4 / DT; i++) frame();
  assert.ok(Math.hypot(k.x - KHAN_BAY.x, k.z - KHAN_BAY.z) < KHAN_BAY.r + 8, 'held at bay at the ford');
  assert.ok(!k.mem.south || k.mem.south === 2);

  // broken at the gallop
  for (let i = 0; i < 400 && k.alive; i++) {
    enc.damage(k, k.maxHp * 0.05, 'spear', k.x - 2, k.z, 0.8);
    frame();
  }
  assert.ok(!k.alive, 'the Khan falls');
  if (!L.hasFlag('khan:fallen')) L.setFlag('khan:fallen'); // the step's own setOnDone, if this rig's kill was not mounted
  frame();
  assert.equal(s.beat, 'done');
  assert.ok(L.hasFlag('camp:stays'), 'the camp unloads');
  assert.deepEqual(events.filter((e) => e !== 'again'), ['horn', 'ford', 'miss', 'ford', 'turned', 'unload']);
  console.log(`# miss at ${tMiss.toFixed(0)} s, back to the loop (${toLoop.toFixed(0)} m from it), turned with ${s.across} across, ${s.riders.length} riders`);
  enc.dispose();
});

test('a save made in the last ride wakes to it: the Khan abroad and wounded as saved, held at bay if he was turned', () => {
  for (const turned of [true, false]) {
    resetBoards();
    const L = logicAt(2);
    L.setFlag('khan:horn');
    if (turned) L.setFlag('khan:turned');
    L.setBlob(KHAN_BLOB, { hp: 2400 });
    const bus = new Emitter<GameEvents>();
    // the director's anchor: the gold chamber stays anchored while he rides the steppe
    const host: EncounterHost = {
      heightAt: (x, z) => zone.heightAt(x, z), blocked: () => false, storm: () => 0, hitPlayer: () => false,
      roomAnchor: (room) => roomAnchor(room, { open: true, awake: false, khanOut: L.hasFlag('khan:phase2') && !L.hasFlag('khan:fallen') }),
    };
    const enc = new Encounters(L, bus, null, host, { seed: 16 });
    const me = { x: BURST_KHAN.x + 20, z: BURST_KHAN.z + 30, mounted: true, speed: 0 };
    Object.assign(enc.player, { x: me.x, y: zone.heightAt(me.x, me.z), z: me.z, room: '', alive: true, mounted: true, level: 15 });
    const s = new Sunrise(L, { cover: () => 0, scent: () => 1, light: () => 1 });
    let t = 0;
    let k: Actor | undefined;
    for (let i = 0; i < 40 / DT; i++) {
      t += DT;
      enc.update(DT, t, 'dawn');
      k = enc.actors.find((a) => a.def.archetype === 'khan' && a.alive);
      s.update(DT, me, k ?? null);
    }
    assert.ok(k, 'he is there after the load');
    assert.ok(k.room === '' && k.mounted && k.phase === 3, `in the last ride (room '${k.room}', phase ${k.phase})`);
    assert.ok(k.hp <= 2400 && k.hp > 2000, `as wounded as the save kept him (${k.hp})`);
    if (turned) {
      assert.equal(s.beat, 'bay');
      assert.equal(k.mem.south, 2, 'held at bay');
      assert.ok(Math.hypot(k.x - KHAN_BAY.x, k.z - KHAN_BAY.z) < KHAN_BAY.r + 8, `at the ford (${k.x.toFixed(0)}, ${k.z.toFixed(0)})`);
    } else {
      assert.ok(s.beat === 'ford' && k.mem.south === 1, `the horn was blown: he goes for the ford again (beat ${s.beat})`);
    }
    enc.dispose();
  }
});

console.log(`chapter16: ${passed} passed`);
