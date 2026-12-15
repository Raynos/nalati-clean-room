// Things to find (order 5.9): every one of V1's finds has its meaning and at least two ways to be found, and each way
// is true in the game: the walk-up take, the snatch from the saddle, the horse turning his head, the eagle's mark,
// the saddle's height, the low sun. The two new kinds (a thing for the wall, a tune) are placed and shown to all.
// The noticing recorder's ride of each road is tools/notice/roads.mjs (a browser run). Run: node tests/finds.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { EAGLE_KINDS, FINDS_LOW_SUN, FINDS_SADDLE, FIND_KINDS, FIND_SENSE, SNATCH_KINDS, lowSun } from '../src/game/data/finds.ts';
import { SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import { ARCADE } from '../src/game/pressure.ts';
import { Director } from '../src/play/director.ts';
import type { DirectorHost, DirectorPlayer, PickupState } from '../src/play/director-types.ts';
import { FindSense, HORSE_NOTICE_GAP, eagleMarks, snatchFind } from '../src/play/finds.ts';
import { PICKUPS, PICKUP_QUEST, PICKUP_TEXT, VISTAS } from '../src/play/placements.ts';
import { getZone } from '../src/world/layout.ts';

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
const V1_KINDS = ['cache', 'ribbon', 'petroglyph', 'lamb', 'feather', 'snow_lotus', 'vista'];

test('each of V1\'s finds has its meaning and at least two ways to be found; the two new kinds are there', () => {
  for (const k of [...V1_KINDS, 'wall', 'tune']) {
    const f = FIND_KINDS[k];
    assert.ok(f, k);
    assert.ok(f.meaning.length > 20 && f.name.length > 2, `${k} means something`);
    assert.ok(new Set(f.ways).size >= 2, `${k} has two ways`);
  }
  for (const k of ['wall', 'tune']) {
    assert.ok(PICKUPS.filter((p) => p.kind === k).length >= 6, `${k} is placed`);
    assert.ok(k in PICKUP_QUEST && PICKUP_QUEST[k] === undefined, `${k} is open to all`);
    assert.ok(PICKUP_TEXT[k], `${k} has its prompt`);
  }
  assert.ok(VISTAS.length >= 5, 'V1\'s vistas stay');
  // each way a kind claims is made true by its table
  for (const [k, f] of Object.entries(FIND_KINDS)) {
    if (f.ways.includes('snatch')) assert.ok(SNATCH_KINDS.includes(k), `${k} snatch`);
    if (f.ways.includes('horse')) assert.ok((FIND_SENSE.kinds as readonly string[]).includes(k), `${k} horse`);
    if (f.ways.includes('eagle')) assert.ok(EAGLE_KINDS.includes(k), `${k} eagle`);
    if (f.ways.includes('saddle') && k !== 'vista') assert.ok([...FINDS_SADDLE].some((id) => id.startsWith(k + '_')), `${k} saddle`);
    if (f.ways.includes('sun')) assert.ok([...FINDS_LOW_SUN].some((id) => id.startsWith(k + '_')), `${k} sun`);
  }
  for (const id of [...FINDS_SADDLE, ...FINDS_LOW_SUN]) assert.ok(PICKUPS.some((p) => p.id === id), `${id} is placed`);
});

const state = (): Array<(typeof PICKUPS)[number] & { taken: boolean; shown: boolean }> => PICKUPS.map((p) => ({ ...p, taken: false, shown: true }));

test('the snatch takes a lamb, a ribbon, a feather and a thing for the wall at a canter; not grave gold, not at a gallop', () => {
  const S = state();
  for (const k of ['lamb', 'ribbon', 'feather', 'wall']) {
    const p = S.find((q) => q.kind === k)!;
    assert.equal(snatchFind(S, { x: p.x + 1.2, z: p.z, speed: 8.6, mounted: true })?.id, p.id, k);
    // (not at a gallop: the snatch's own rule; with its assist on, riding.ts SNATCH_ARCADE, a gallop takes it too)
    ARCADE.on = false;
    assert.equal(snatchFind(S, { x: p.x + 1.2, z: p.z, speed: 14.8, mounted: true }), null, `${k} at a gallop`);
    ARCADE.on = true;
    assert.equal(snatchFind(S, { x: p.x + 1.2, z: p.z, speed: 14.8, mounted: true })?.id, p.id, `${k} at a gallop, arcade`);
  }
  const c = S.find((q) => q.kind === 'cache')!;
  assert.equal(snatchFind(S, { x: c.x + 0.5, z: c.z, speed: 6, mounted: true })?.kind ?? null, null, 'gold is searched for, not snatched');
});

test('the horse turns his head to grave gold, a lamb, a thing for the wall and a tune within 30 m, once each, only ridden', () => {
  for (const k of FIND_SENSE.kinds) {
    // the one find out in the valley, so nothing else is nearer
    const S = state().map((q) => ({ ...q, shown: false }));
    const p = S.find((q) => q.kind === k)!;
    p.shown = true;
    const sense = new FindSense();
    assert.equal(sense.update(S, { x: p.x + 25, z: p.z, speed: 8, mounted: false }), null, `${k} on foot`);
    assert.equal(sense.update(S, { x: p.x + 25, z: p.z, speed: 8, mounted: true })?.id, p.id, k);
    assert.equal(sense.update(S, { x: p.x + 25, z: p.z, speed: 8, mounted: true })?.id === p.id, false, `${k} once`);
  }
});

test('the horse turns his head to one find, then lets the next go by unremarked for minutes (Gate 4, B17)', () => {
  // every kind he knows, shown, ridden past one after another a few seconds apart
  const S = state().map((q) => ({ ...q, shown: true }));
  const sense = new FindSense();
  let now = 0;
  sense.clock = () => now;
  const turned: Array<{ id: string; t: number }> = [];
  const ride = S.filter((q) => (FIND_SENSE.kinds as readonly string[]).includes(q.kind)).slice(0, 40);
  for (const p of ride) {
    now += 5;
    const got = sense.update(S, { x: p.x + 3, z: p.z, speed: 8, mounted: true });
    if (got) turned.push({ id: got.id, t: now });
  }
  assert.ok(ride.length >= 10, `${ride.length} finds ridden past`);
  for (let i = 1; i < turned.length; i++) assert.ok(turned[i].t - turned[i - 1].t >= HORSE_NOTICE_GAP, `turned again after ${turned[i].t - turned[i - 1].t} s`);
  assert.equal(turned.length, Math.floor(((ride.length - 1) * 5) / HORSE_NOTICE_GAP) + 1);
  // and once the minutes are past, the next one he comes to
  now += HORSE_NOTICE_GAP;
  const p = ride.find((q) => !sense.noticed.has(q.id))!;
  assert.equal(sense.update(S, { x: p.x + 3, z: p.z, speed: 8, mounted: true })?.id, p.id);
  return `${turned.length} of ${ride.length} finds remarked on in ${ride.length * 5} s`;
});

test('the eagle is given grave gold, the petroglyphs and the feathers to mark', () => {
  const m = eagleMarks(PICKUPS);
  for (const k of EAGLE_KINDS) assert.equal(m.filter((x) => x.id.startsWith('find:' + k + '_')).length, PICKUPS.filter((p) => p.kind === k).length, k);
  assert.ok(m.every((x) => x.tag === 'find'));
});

test('a find seen only from the saddle hides from a rider on foot; a glyph for the low sun is read only at dawn and dusk', () => {
  const bus = new Emitter<GameEvents>();
  const storage = new MemStorage();
  // the petroglyphs' quest is on, so its stones are wanted
  storage.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state: { flags: ['unlock:horse'], completions: { mq_arrival: 1, mq_horse: 1 }, quests: { sq_petroglyphs: { step: 0, counts: {}, done: false } }, active: ['sq_petroglyphs'] } }));
  const p: DirectorPlayer = { x: 0, y: 0, z: 0, yaw: 0, mounted: false, room: null, alive: true, hour: 12 };
  const logic = createLogic(bus, { phase: () => 'day', playerPos: () => p, isMounted: () => p.mounted }, storage, { seed: 5 });
  assert.ok(logic.load());
  const host = { travel() {}, restUntil() {}, onDoor() {}, onFall() {}, onVista() {}, startActivity() {}, onKhanBurst() {} } as unknown as DirectorHost;
  const dir = new Director(logic, bus, host, { zone: getZone(), actors: [] });
  const by = (id: string): PickupState => dir.pickups.find((q) => q.id === id)!;
  const wall = [...FINDS_SADDLE].find((id) => id.startsWith('wall_'))!;
  dir.update(0.016, p);
  assert.equal(by(wall).shown, false, 'on foot it is not seen');
  p.mounted = true;
  dir.update(0.016, p);
  assert.equal(by(wall).shown, true, 'from the saddle it is');
  const glyph = [...FINDS_LOW_SUN][0];
  const open = by('petroglyph_1').shown;
  assert.equal(open, true, 'an ordinary glyph is read at noon');
  assert.equal(by(glyph).shown, false, 'the raking glyph is not read at noon');
  for (const h of [6, 19]) {
    p.hour = h;
    dir.update(0.016, p);
    assert.ok(lowSun(h));
    assert.equal(by(glyph).shown, true, `read at ${h}h`);
  }
});

console.log(`finds: ${passed} ok`);
