// The save envelope, the nuke of old saves, and what load() refuses to trust (docs/SAVES.md).
// Run: node tests/saves.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { LEGACY_SAVE_KEYS, type Logic, SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import { SETTINGS_KEY, clearOwnSaves, nukeLegacySaves, readWhere } from '../src/game/saves.ts';
import { MemStorage, done, test } from './world-fixture.ts';

function logic(storage: MemStorage, world = 'aaaaaaaaaaaaaaaa'): Logic {
  return createLogic(new Emitter<GameEvents>(), { phase: () => 'day', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => false }, storage, { seed: 3, world });
}

/** A save as the shipped V1 builds wrote it (nalati.save.v1: no world stamp, a raw x/z in blobs.where). */
const V1_SAVE = JSON.stringify({
  v: 1, savedAt: 1764400000000,
  state: { level: 6, xp: 40, tenge: 220, quests: {}, completions: { mq_arrival: 1 }, flags: ['unlock:horse'], blobs: { where: { x: -239.6, z: -136.4, yaw: 1, hour: 9, hp: 80 } } },
});

test('a pre-fix save (old key, no stamp) is removed on boot; settings and other rooms keep theirs', () => {
  const s = new MemStorage();
  s.setItem('nalati.save.v1', V1_SAVE);
  s.setItem(SETTINGS_KEY, '{"vol":0.4}');
  s.setItem('driftwood-save-v1', '{"x":1}');
  assert.deepEqual(LEGACY_SAVE_KEYS, ['nalati.save.v1']);
  assert.deepEqual(nukeLegacySaves(s), ['nalati.save.v1']);
  assert.equal(s.getItem('nalati.save.v1'), null, 'the v1 key is gone');
  assert.equal(s.getItem(SETTINGS_KEY), '{"vol":0.4}', 'preferences stay');
  assert.equal(s.getItem('driftwood-save-v1'), '{"x":1}', 'another room on the same origin is untouched');
  const L = logic(s);
  assert.equal(L.load(), false, 'nothing to continue: no stale Continue');
  assert.deepEqual(nukeLegacySaves(s), [], 'a second boot finds nothing');
});

test('a v1 envelope under the new key is dropped too (no stamp, old version)', () => {
  const s = new MemStorage();
  s.setItem(SAVE_KEY, V1_SAVE);
  assert.equal(logic(s).load(), false);
  assert.equal(s.getItem(SAVE_KEY), null, 'the key is removed, never half-loaded');
});

test('a save with an older or bad schema version, or that is not JSON, is dropped', () => {
  for (const raw of ['{"v":1,"state":{}}', '{"v":"3","state":{}}', 'garbage{', '[]', 'null', '{"v":2}', '{"v":2,"state":"x"}']) {
    const s = new MemStorage();
    s.setItem(SAVE_KEY, raw);
    assert.equal(logic(s).load(), false, raw);
    assert.equal(s.getItem(SAVE_KEY), null, `${raw} removed`);
  }
});

test('a NEWER build\'s save is left alone: not loaded, not removed, not written over, no Continue; New game keeps it', () => {
  const raw = JSON.stringify({ v: SAVE_VERSION + 1, world: 'future', savedAt: 1, state: { level: 30 } });
  const s = new MemStorage();
  s.setItem(SAVE_KEY, raw);
  const L = logic(s);
  assert.equal(L.load(), false, 'not loaded (so the title offers no Continue)');
  assert.equal(s.getItem(SAVE_KEY), raw, 'not removed by load');
  assert.ok(L.newerSave);
  L.reset();
  assert.equal(s.getItem(SAVE_KEY), raw, 'not removed by reset');
  assert.equal(L.save(), false, 'save() refuses');
  assert.equal(s.getItem(SAVE_KEY), raw, 'not written over');
  clearOwnSaves(s, SAVE_VERSION);
  assert.equal(s.getItem(SAVE_KEY), raw, 'not removed by a new journey');
  // an older one still goes
  s.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION - 1, state: {} }));
  clearOwnSaves(s, SAVE_VERSION);
  assert.equal(s.getItem(SAVE_KEY), null);
});

test('a graphics tier change (same core stamp, other flora): the place is kept; another core drops it', () => {
  const s = new MemStorage();
  const mk = (world: string, core: string) => createLogic(new Emitter<GameEvents>(), { phase: () => 'day', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => false }, s, { seed: 3, world, core });
  const a = mk('high-forest', 'land-1');
  a.reset();
  a.setBlob('where', { x: 10, z: 20, yaw: 1, hour: 9, hp: 50 });
  a.save();
  assert.equal(JSON.parse(s.getItem(SAVE_KEY)!).core, 'land-1', 'the core stamp is written');
  const low = mk('low-forest', 'land-1');
  assert.ok(low.load());
  assert.equal(low.sameWorld, false);
  assert.ok(low.samePlace);
  assert.deepEqual(low.getBlob('where'), { x: 10, z: 20, yaw: 1, hour: 9, hp: 50 }, 'kept: the load puts it on open ground');
  const moved = mk('low-forest', 'land-2');
  assert.ok(moved.load());
  assert.equal(moved.samePlace, false);
  assert.equal(moved.getBlob('where'), undefined, 'the land itself changed: dropped');
});

test('save() writes the envelope: version, world stamp, time, state', () => {
  const s = new MemStorage();
  const L = logic(s, '0123456789abcdef');
  L.reset();
  assert.ok(L.save());
  const env = JSON.parse(s.getItem(SAVE_KEY)!);
  assert.equal(env.v, SAVE_VERSION);
  assert.equal(env.world, '0123456789abcdef');
  assert.ok(typeof env.savedAt === 'number' && typeof env.state === 'object');
});

test('same world: progress and place load; another world: progress loads, the place is dropped', () => {
  const s = new MemStorage();
  const a = logic(s, 'world-a');
  a.reset();
  a.addXp(5000);
  a.setBlob('where', { x: 10, z: 20, yaw: 1, hour: 9, hp: 50 });
  a.setBlob('horse.name', 'Aqboz');
  a.save();
  const level = a.level;
  const same = logic(s, 'world-a');
  assert.ok(same.load());
  assert.ok(same.sameWorld);
  assert.deepEqual(same.getBlob('where'), { x: 10, z: 20, yaw: 1, hour: 9, hp: 50 });
  const other = logic(s, 'world-b');
  assert.ok(other.load(), 'progress still loads');
  assert.equal(other.sameWorld, false);
  assert.equal(other.level, level, 'level kept');
  assert.equal(other.getBlob('horse.name'), 'Aqboz', 'the horse keeps his name');
  assert.equal(other.getBlob('where'), undefined, 'the raw place from another world is gone');
});

test('a hostile or broken state never crashes load and is made safe', () => {
  const cases: unknown[] = [
    { bag: null }, { quests: { mq_arrival: { id: 'mq_arrival', step: 0 } } }, { quests: { mq_arrival: null } }, { quests: 'x' },
    { flags: 'x' }, { level: 'abc', tenge: 'lots', xp: null }, { gear: { melee: 42, hat: 'no_such_hat' } }, { buffs: [null, { stat: 'luck' }] },
    { medals: { race_valley: 'platinum' } }, { blobs: [] }, { discovered: [1, 2] }, { completions: { mq_arrival: 'yes' } }, { playTime: -5 },
  ];
  for (const state of cases) {
    const s = new MemStorage();
    s.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, world: 'w', savedAt: 0, state }));
    const L = logic(s, 'w');
    assert.ok(L.load(), JSON.stringify(state));
    assert.ok(Number.isFinite(L.level) && L.level >= 1, 'level');
    assert.ok(Number.isFinite(L.tenge) && L.tenge >= 0, 'tenge');
    assert.ok(Number.isFinite(L.xp), 'xp');
    L.stats();
    L.list();
    L.update(31);
    for (const q of L.active()) assert.ok(L.data.quests[q.id], 'only known quests');
  }
});

test('unknown items, quests and places are dropped; known ones kept', () => {
  const s = new MemStorage();
  s.setItem(SAVE_KEY, JSON.stringify({
    v: SAVE_VERSION, world: 'w', savedAt: 0,
    state: { bag: { nope: 3, kumis: 2 }, quests: { gone_quest: { id: 'gone_quest', step: 0, counts: [] }, mq_arrival: { id: 'mq_arrival', step: 99, counts: [] } }, discovered: ['camp', 'atlantis'], tracked: 'gone_quest' },
  }));
  const L = logic(s, 'w');
  assert.ok(L.load());
  assert.equal(L.count('nope'), 0);
  assert.equal(L.count('kumis'), 2);
  assert.equal(L.progress('gone_quest'), undefined);
  assert.ok(!L.isDiscovered('atlantis'));
  assert.ok(L.isDiscovered('camp'));
});

test('readWhere only accepts finite places', () => {
  assert.equal(readWhere(null), null);
  assert.equal(readWhere({ x: null, z: 'a' }), null);
  assert.equal(readWhere({ x: Number.NaN, z: 1 }), null);
  assert.deepEqual(readWhere({ x: 1, z: 2 }), { x: 1, z: 2, yaw: 0, hour: Number.NaN, hp: Number.NaN, mounted: false });
});

test('a save made in the saddle wakes in the saddle; an older save (no field) wakes on foot (Gate 4)', () => {
  assert.equal(readWhere({ x: 1, z: 2, mounted: true })?.mounted, true);
  assert.equal(readWhere({ x: 1, z: 2, mounted: false })?.mounted, false);
  assert.equal(readWhere({ x: 1, z: 2, yaw: 1, hour: 9, hp: 100 })?.mounted, false, 'a save from before the field');
  assert.equal(readWhere({ x: 1, z: 2, mounted: 'yes' })?.mounted, false, 'only true is true');
});

test('a new journey clears this room\'s saves only', () => {
  const s = new MemStorage();
  s.setItem(SAVE_KEY, '{}');
  s.setItem('nalati.save.v1', '{}');
  s.setItem(SETTINGS_KEY, '{"gfx":"low"}');
  s.setItem('sky-reach.save', '{}');
  clearOwnSaves(s);
  assert.equal(s.getItem(SAVE_KEY), null);
  assert.equal(s.getItem('nalati.save.v1'), null);
  assert.equal(s.getItem(SETTINGS_KEY), '{"gfx":"low"}', 'settings stay');
  assert.equal(s.getItem('sky-reach.save'), '{}', 'other rooms stay (the old build called localStorage.clear())');
});

done();
