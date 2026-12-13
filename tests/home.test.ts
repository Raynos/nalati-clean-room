// Order 5.8 and 5.11: your name, your yurt, and tack.
// Run: node tests/home.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { createLogic, type Logic } from '../src/game/logic.ts';
import { DATA } from '../src/game/data/index.ts';
import {
  HORN_RIDERS, NAMES, YURT_BEAT, YURT_HOME, atYurt, calledName, chestPut, chestTake, giveName, hornRiders, nameRank, opens,
  pitchWhy, pitchYurt, rackHang, rackTake, raiseYurt, settleNames, strikeYurt, wallHang, wallTake, yurt,
} from '../src/game/home.ts';

class Mem {
  m = new Map<string, string>();
  getItem(k: string): string | null {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    this.m.set(k, v);
  }
  removeItem(k: string): void {
    this.m.delete(k);
  }
}
const world = { phase: () => 'day' as const, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => false };
const make = (store = new Mem()): Logic => createLogic(new Emitter<GameEvents>(), world, store, { seed: 5 });

let passed = 0;
const test = (name: string, fn: () => void): void => {
  fn();
  passed++;
  console.log('ok - ' + name);
};

// ---------------------------------------------------------------- the name

test("you arrive as Kenzhe's child; each name is given at its beat and opens what the plan says", () => {
  const L = make();
  assert.equal(calledName(L), "Kenzhe's child");
  assert.equal(hornRiders(L), HORN_RIDERS[0]);
  assert.ok(!opens(L, 'fire') && !opens(L, 'feast') && !opens(L, 'smith'));
  assert.ok(!L.talk('elder').options.some((o) => o.kind === 'rest'), "no seat at the elder's fire before the stallion");
  assert.equal(L.stockLeft('smith', 'saddle_silver'), 0, "the smith's best tack is under the cloth");
  assert.equal(L.buy('smith', 'saddle_silver').ok, false);
  // kills alone never move it: only a chapter's end does
  assert.equal(giveName(L, 'mq_wolves'), null);
  assert.equal(nameRank(L), 0);
  const steps: Array<[string, string, string]> = [['mq_horse', 'The One Who Stayed On', 'fire'], ['mq_eagle', 'Bringer of the Mares', 'feast'], ['mq_storm', 'Storm-Rider', 'smith']];
  for (const [q, name, what] of steps) {
    const n = giveName(L, q);
    assert.equal(n?.name, name);
    assert.equal(calledName(L), name);
    assert.ok(opens(L, what as 'fire'), `${name} opens ${what}`);
    assert.equal(giveName(L, q), null, 'a name is given once');
  }
  assert.ok(L.talk('elder').options.some((o) => o.kind === 'rest' && /elder/.test(o.label)), "the elder's fire is open");
  L.addTenge(1000);
  assert.equal(L.stockLeft('smith', 'saddle_silver'), 1);
  assert.equal(L.buy('smith', 'saddle_silver').ok, true, "the smith's best tack is sold to Storm-Rider");
  assert.equal(hornRiders(L), HORN_RIDERS[3]);
  assert.ok(HORN_RIDERS.every((v, i) => i === 0 || v > HORN_RIDERS[i - 1]), 'each name brings more riders to the horn');
});

test('a later beat gives every name before it; a save from before the names comes up to where it stands', () => {
  const L = make();
  giveName(L, 'mq_storm');
  assert.equal(nameRank(L), 3);
  for (const n of NAMES) if (n.rank) assert.ok(L.hasFlag('name:' + n.rank));
  const M = make();
  const done = (q: string): void => {
    (M as unknown as { completions(q: string): number }).completions = ((orig) => (id: string) => (id === q || id === 'mq_horse' ? 1 : orig(id)))(M.completions.bind(M));
  };
  done(YURT_BEAT);
  settleNames(M);
  assert.equal(nameRank(M), 2);
  assert.ok(yurt(M).raised, 'and its yurt is raised');
});

test('the names and the yurt survive a save and a reload', () => {
  const store = new Mem();
  const L = make(store);
  giveName(L, 'mq_eagle');
  raiseYurt(L);
  L.add('trophy_grey_mother', 1);
  wallHang(L, 'trophy_grey_mother');
  L.add('kumis', 3);
  chestPut(L, 'kumis', 2);
  L.save();
  const M = make(store);
  assert.equal(M.load(), true);
  assert.equal(calledName(M), 'Bringer of the Mares');
  const y = yurt(M);
  assert.ok(y.raised);
  assert.deepEqual(y.at, YURT_HOME);
  assert.deepEqual(y.wall, ['trophy_grey_mother']);
  assert.deepEqual(y.chest, { kumis: 2 });
});

// ---------------------------------------------------------------- the yurt

test('the yurt is raised at home, struck and pitched again; what is in it goes with it', () => {
  const L = make();
  assert.equal(yurt(L).raised, false);
  assert.equal(strikeYurt(L), false, 'nothing to strike before it is raised');
  assert.equal(raiseYurt(L), true);
  assert.equal(raiseYurt(L), false, 'raised once');
  assert.ok(atYurt(L, YURT_HOME.x + 1, YURT_HOME.z));
  L.add('saddle_plain', 1); // (the first saddle goes on him; the next is in the bag)
  L.add('saddle_red', 1);
  assert.equal(rackHang(L, 'saddle_red'), true);
  assert.equal(L.count('saddle_red'), 0, 'tack on the rack has left the bag');
  assert.equal(rackHang(L, 'kumis'), false, 'only tack hangs on the rack');
  assert.equal(strikeYurt(L), true);
  assert.equal(yurt(L).at, null);
  assert.equal(atYurt(L, YURT_HOME.x, YURT_HOME.z), false, 'struck, it is no longer there');
  assert.equal(rackTake(L, 'saddle_red'), false, 'and nothing comes off its rack while it is tied up');
  assert.equal(pitchYurt(L, { x: 120, z: -40, yaw: 1 }), true);
  assert.ok(atYurt(L, 120, -40));
  assert.deepEqual(yurt(L).rack, ['saddle_red'], 'the rack came with it');
  assert.equal(rackTake(L, 'saddle_red'), true);
  assert.ok(L.count('saddle_red') === 1 || L.equipped('saddle')?.id === 'saddle_red');
});

test('the chest and the wall take from the bag and give back', () => {
  const L = make();
  raiseYurt(L);
  L.add('kumis', 4);
  const had = L.count('kumis');
  assert.equal(chestPut(L, 'kumis', 3), true);
  assert.equal(L.count('kumis'), had - 3);
  assert.equal(chestPut(L, 'kumis', 99), false, 'not more than the bag holds');
  assert.equal(chestTake(L, 'kumis', 2), true);
  assert.equal(L.count('kumis'), had - 1);
  assert.deepEqual(yurt(L).chest, { kumis: 1 });
  L.add('trophy_kokzhal', 1);
  assert.equal(wallHang(L, 'kumis'), false, 'only what you have won goes on the wall');
  assert.equal(wallHang(L, 'trophy_kokzhal'), true);
  assert.equal(L.count('trophy_kokzhal'), 0);
  assert.equal(wallTake(L, 'trophy_kokzhal'), true);
  assert.equal(L.count('trophy_kokzhal'), 1);
});

test('the yurt is pitched only on dry, gentle ground clear of the camp yurts', () => {
  const flat = { slope: () => 0.05, wet: () => false };
  assert.equal(pitchWhy(120, -40, flat), '');
  assert.equal(pitchWhy(YURT_HOME.x, YURT_HOME.z, flat), '', 'home is clear');
  assert.ok(/another yurt/.test(pitchWhy(46, 82, flat)));
  assert.ok(/steep/.test(pitchWhy(120, -40, { slope: () => 0.4, wet: () => false })));
  assert.ok(/wet/.test(pitchWhy(120, -40, { slope: () => 0.05, wet: (x) => x > 121 })));
});

test('a spoiled yurt in a save reads as what can be kept', () => {
  const L = make();
  L.setBlob('yurt', { raised: true, at: { x: 'a' }, chest: { kumis: 2, nope: 4, kurt: -1 }, rack: ['saddle_red', 'kumis', 7], wall: ['trophy_kokzhal', 'saddle_red'] });
  const y = yurt(L);
  assert.equal(y.raised, true);
  assert.equal(y.at, null);
  assert.deepEqual(y.chest, { kumis: 2 });
  assert.deepEqual(y.rack, ['saddle_red']);
  assert.deepEqual(y.wall, ['trophy_kokzhal']);
});

// ---------------------------------------------------------------- tack (order 5.11)

test('each piece of tack changes one number of the ride, by no more than one part in twenty', () => {
  const want: Record<string, string> = { saddle: 'horseStamina', bridle: 'horseSpeed', blanket: 'horseRecover' };
  const tack = Object.values(DATA.items).filter((it) => it.kind === 'tack');
  assert.ok(tack.length >= 12);
  for (const it of tack) {
    const keys = Object.keys(it.bonus ?? {});
    assert.deepEqual(keys, [want[it.slot as string]], `${it.id}: one number, its slot's`);
    const v = (it.bonus as Record<string, number>)[keys[0]];
    assert.ok(v > 0 && v <= 0.05, `${it.id}: ${v} is more than nothing and at most 1/20`);
  }
  for (const slot of ['saddle', 'bridle', 'blanket']) assert.ok(tack.some((t) => t.slot === slot), `a ${slot}`);
});

test("each piece's number is read by the ride: the saddle his wind, the bridle his speed, the blanket his wind's return", () => {
  const L = make();
  const base = L.stats();
  assert.equal(base.horseRecover, 1);
  for (const [id, stat, v] of [['saddle_sky', 'horseStamina', 0.05], ['bridle_wind', 'horseSpeed', 0.05], ['blanket_snow', 'horseRecover', 0.05]] as const) {
    L.add(id, 1);
    // (an empty slot takes it as it comes into the bag)
    assert.ok(L.equipped(DATA.items[id].slot as 'saddle')?.id === id || L.equip(id), `${id} on him`);
    const st = L.stats() as unknown as Record<string, number>;
    assert.ok(Math.abs(st[stat] - (base as unknown as Record<string, number>)[stat] - v) < 1e-9, `${id} moves ${stat} by ${v}`);
  }
});

console.log(`# ${passed} passed`);
