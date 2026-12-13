// The Forty (order 8.5). Done when a save with every hoard returned meets fewer riders in the chase than one with
// none. A bot finds a hoard and puts its gold back in its mound; then, on the real Encounters and the Khan's brain,
// the Khan out on the steppe calls the Forty who still ride, once from a save with none returned and once from a
// save with every hoard back, and the riders who come are counted.
// Run: node tests/forty.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import { resetBoards } from '../src/game/ai/common.ts';
import { khanAbroad } from '../src/game/ai/bosses.ts';
import type { Actor } from '../src/game/ai/types.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { type Logic, SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import type { EncounterHost } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';
import { FORTY_MOST, Forty, HOARDS, carried, fortyRiders, moundOf, returnedCount } from '../src/play/forty.ts';
import { PICKUPS } from '../src/play/placements.ts';
import { getZone, POIS } from '../src/world/layout.ts';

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
function logicWith(back: readonly string[]): { L: Logic; bus: Emitter<GameEvents> } {
  const bus = new Emitter<GameEvents>();
  const storage = new MemStorage();
  storage.setItem(SAVE_KEY, JSON.stringify({
    v: SAVE_VERSION, savedAt: 0, state: {
      level: 15, completions: { mq_barrow: 1 }, flags: ['khan:wake', 'khan:phase2', ...back.map((h) => 'forty:' + h)],
      pickups: [...HOARDS], quests: { mq_khan: { id: 'mq_khan', step: 2, counts: [0], done: false } },
    },
  }));
  const L = createLogic(bus, { phase: () => 'dawn', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, storage, { seed: 5 });
  assert.ok(L.load());
  return { L, bus };
}

test('each hoard\'s gold came from a mound on the Field of Kings; the more put back, the fewer of the Forty ride', () => {
  const field = POIS.find((p) => p.id === 'kurgan_field')!;
  assert.ok(HOARDS.length >= 12);
  for (const h of HOARDS) {
    const m = moundOf(h);
    assert.ok(Math.hypot(m.x - field.x, m.z - field.z) <= field.r + 20 && !m.great, `${h}: a mound of the Field`);
  }
  let last = Infinity;
  for (let n = 0; n <= HOARDS.length; n++) {
    const { L } = logicWith(HOARDS.slice(0, n));
    const f = fortyRiders(L);
    assert.ok(f <= last, 'never more for more returned');
    last = f;
    if (n === 0) assert.equal(f, FORTY_MOST);
    if (n >= 12) assert.equal(f, 0, 'every hoard back: none of the Forty ride');
  }
});

test('a bot finds a hoard and puts its gold back in its mound', () => {
  const bus = new Emitter<GameEvents>();
  const L = createLogic(bus, { phase: () => 'day', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, new MemStorage(), { seed: 5 });
  const f = new Forty(L);
  const events: string[] = [];
  f.onEvent = (e) => events.push(e);
  const h = PICKUPS.find((p) => p.id === HOARDS[3])!;
  const m = moundOf(h.id);
  assert.equal(f.actHere({ x: m.x, z: m.z + m.r + 2 }), null, 'nothing to put back before it is found');
  bus.emit('world:pickup', { id: h.id, kind: 'cache', x: h.x, z: h.z } as GameEvents['world:pickup']);
  assert.deepEqual(carried(L), [h.id]);
  assert.equal(f.actHere({ x: m.x + 60, z: m.z }), null, 'not away from its mound');
  assert.ok(f.actHere({ x: m.x, z: m.z + m.r + 2 }));
  assert.ok(f.press({ x: m.x, z: m.z + m.r + 2 }));
  assert.ok(L.hasFlag('forty:' + h.id) && returnedCount(L) === 1 && carried(L).length === 0);
  assert.deepEqual(events, ['returned:' + h.id]);
});

/** The Khan out on the steppe and the rider at his side: how many of the Forty come when he calls them. */
function chase(back: readonly string[]): number {
  resetBoards();
  const { L, bus } = logicWith(back);
  const host: EncounterHost = {
    heightAt: (x, z) => zone.heightAt(x, z), blocked: () => false, roomAnchor: () => null, storm: () => 0, hitPlayer: () => false,
  };
  const enc = new Encounters(L, bus, null, host, { seed: 7 });
  const k = enc.spawn('altyn_khan', 150, 20, { group: 'b_khan' }) as Actor;
  assert.ok(k);
  let t = 0;
  khanAbroad(k, t);
  k.hidden = false;
  const forty = new Forty(L);
  const called = new Set<number>();
  for (let i = 0; i < 20 / DT; i++) {
    t += DT;
    Object.assign(enc.player, { x: k.x + 9, y: zone.heightAt(k.x + 9, k.z), z: k.z, room: '', alive: true, mounted: true, level: 15 });
    forty.update(k);
    enc.update(DT, t, 'dawn');
    for (const a of enc.actors) if (a.group === 'b_khan+' && a.def.id === 'ghost') called.add(a.id);
  }
  assert.ok(k.mem.sumG === 1, 'he called them');
  enc.dispose();
  return called.size;
}

test('a save with every hoard returned meets fewer of the Forty in the chase than one with none', () => {
  const none = chase([]);
  const half = chase(HOARDS.slice(0, 6));
  const all = chase(HOARDS);
  console.log(`# the Forty in the chase: ${none} with none returned, ${half} with six, ${all} with every hoard`);
  assert.equal(none, FORTY_MOST);
  assert.ok(half < none && all < half);
  assert.equal(all, 0);
});

console.log(`forty: ${passed} passed`);
