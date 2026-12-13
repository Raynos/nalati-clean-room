// Chapter 9, Feast of Four Roads (order 7.1). Its beats played by a node bot on src/play/feast.ts with the game's part
// (the sky's hour, V1's kokpar match, Qaisar's strength) stood in by a host: the knots and the camps in, the feast
// and the household's words from the save, the bout to a yield, the council, down to the field, the truce match at
// dusk broken off by the Host at nightfall, the bolt ridden out, and Sarybai. It joins the chain (7.13).
// Run: node tests/chapter9.test.ts

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Emitter } from '../src/core/events.ts';
import type { DialogueLine, GameEvents } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { CHAIN_INSERTS, FEAST_QUEST } from '../src/game/data/quests-chapters.ts';
import { SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import { UP } from '../src/game/move-up.ts';
import { FEAST, Feast, type FeastHost, type FeastRider, herdPasture, householdLines } from '../src/play/feast.ts';
import { Herd, type HerdWorld } from '../src/game/ai/herd.ts';
import { HOUSES } from '../src/game/move.ts';
import { SITE_POIS } from '../src/game/site.ts';
import { HERDER_FIRES } from '../src/play/falling.ts';
import { HALF, STORM_TABLE, baseHeight, getPoi, getZone } from '../src/world/layout.ts';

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

const main = DATA.mainOrder;
function logic(storage = new MemStorage()) {
  const bus = new Emitter<GameEvents>();
  const pos = { x: 0, y: 0, z: 0 };
  const L = createLogic(bus, { phase: () => 'day', playerPos: () => pos, isMounted: () => true }, storage, { seed: 5 });
  return { L, bus, pos };
}

/** The game's part, stood in. */
class Host implements FeastHost {
  h = 10;
  live = false;
  started = 0;
  broken = 0;
  champ: number | null = null;
  said: DialogueLine[][] = [];
  banners: string[] = [];
  hour(): number { return this.h; }
  setHour(h: number): void { this.h = h; }
  startMatch(): boolean { this.live = true; this.started++; return true; }
  matchLive(): boolean { return this.live; }
  breakMatch(): void { if (this.live) this.broken++; this.live = false; }
  champion(): number | null { return this.champ; }
  yieldChampion(): void { this.champ = null; }
  say(lines: DialogueLine[]): void { this.said.push(lines); }
  banner(t: string, l: string): void { this.banners.push(t + ': ' + l); }
}

const DT = 0.1;
function run(f: Feast, r: FeastRider, secs: number, until?: () => boolean): number {
  let t = 0;
  for (; t < secs && !(until && until()); t += DT) f.update(DT, r);
  return t;
}

test('a link of the chain: after chapter 8 and the move up, before the Host on the Ridge, found by its title', () => {
  const i = main.indexOf(FEAST_QUEST);
  assert.equal(main[i - 1], 'mq_stones');
  assert.equal(main[i + 1], 'mq_riders');
  assert.deepEqual(DATA.quests.mq_riders.requires, [FEAST_QUEST]);
  assert.equal(DATA.quests[FEAST_QUEST].title, 'Feast of Four Roads');
  assert.ok(!DATA.quests[FEAST_QUEST].giver, 'taken up as chapter 8 ends');
});

test('a bot plays its beats, from the knots to Sarybai', () => {
  const { L, pos } = logic();
  L.reset();
  for (let n = 0; n < 900 && L.questState(FEAST_QUEST) !== 'active'; n++) L.debugStep();
  assert.equal(L.progress(FEAST_QUEST)?.step, 0);
  L.keep('moveUp:arrived', 'sheep_1,sheep_2,sheep_3,sheep_4,sheep_5,sheep_6,sheep_7,sheep_8,sheep_9,sheep_10,sheep_11', 1e6);
  const H = new Host();
  const f = new Feast(L, H);
  const r: FeastRider = { x: 150, z: -150, yaw: 0, mounted: false };
  const step = () => L.progress(FEAST_QUEST)?.step;
  // the camps come in by the four roads
  const t0 = run(f, r, 120, () => step() === 1);
  assert.equal(step(), 1, 'the camps are in');
  assert.ok(t0 >= FEAST.comeIn - 1 && H.banners.filter((b) => b.includes('road')).length === 4, 'each road said');
  assert.ok(H.banners.some((b) => b.includes('Erzhan')), 'the riders by name');
  // the feast: Marat says how the flock came up, from the save
  L.talk('shepherd');
  run(f, r, 1);
  assert.equal(step(), 2);
  assert.ok(H.said.length === 1 && H.said[0].some((l) => l.text.startsWith('11 of 14')), JSON.stringify(H.said[0]?.[1]));
  // the bout: on foot in the ring, he yields at a third of his strength
  r.x = FEAST.ring.x;
  r.z = FEAST.ring.z;
  H.champ = 1;
  run(f, r, 2);
  assert.equal(step(), 2, 'not yet');
  H.champ = 0.34;
  run(f, r, 1);
  assert.equal(step(), 3, 'Qaisar yields');
  assert.equal(H.champ, null, 'and leaves the ring');
  // the council
  L.talk('elder');
  assert.equal(step(), 4);
  // down to the field, in the saddle
  r.mounted = true;
  L.debugStep();
  assert.equal(step(), 5);
  // the match at dusk; at nightfall the Host breaks it off
  run(f, r, 1);
  assert.equal(H.started, 1);
  assert.ok(H.h >= 19 && H.h < 21, 'dusk');
  run(f, r, FEAST.live + 1, () => step() === 6);
  assert.equal(step(), 6, 'the Host');
  assert.equal(H.broken, 1, 'the match broken off, neither won nor lost');
  assert.ok(H.h >= 21, 'night');
  // the bolt: he runs from the ridge; held round toward the field he comes back
  run(f, r, 0.5);
  assert.ok(f.bolting);
  const away = f.boltYaw;
  r.x = FEAST.field.x + Math.sin(away) * 60;
  r.z = FEAST.field.z + Math.cos(away) * 60;
  r.yaw = away;
  run(f, r, 8);
  assert.equal(step(), 6, 'running away is not round');
  r.yaw = away + Math.PI; // turned round, against his line
  const held = run(f, r, 10, () => step() === 7);
  assert.equal(step(), 7, 'brought round');
  assert.ok(held >= FEAST.round - 0.2, `held ${held.toFixed(1)} s`);
  L.talk('elder');
  assert.equal(L.questState(FEAST_QUEST), 'done');
  void pos;
  return `${H.banners.length} banners`;
});

test('a bolt not brought round runs out', () => {
  const { L } = logic();
  L.reset();
  for (let n = 0; n < 900 && L.progress(FEAST_QUEST)?.step !== 6; n++) L.debugStep();
  const H = new Host();
  const f = new Feast(L, H);
  const r: FeastRider = { x: -74, z: 60, yaw: 0, mounted: true };
  f.update(DT, r);
  r.yaw = f.boltYaw; // he is let run on his own line
  const t = DT + run(f, r, 60, () => L.progress(FEAST_QUEST)?.step === 7);
  assert.equal(L.progress(FEAST_QUEST)?.step, 7);
  assert.ok(Math.abs(t - FEAST.spent) < 1, `ran out at ${t.toFixed(1)} s`);
});

test('the household says how the flock came: all, some, or none', () => {
  const words = (arrived: string): string => {
    const { L } = logic();
    L.keep('moveUp:arrived', arrived, 1e6);
    return householdLines(L)[1].text;
  };
  const all = Array.from({ length: UP.sheep }, (_, i) => `sheep_${i + 1}`).join(',');
  assert.ok(words(all).startsWith('Every one'));
  assert.ok(words('sheep_1,sheep_2').startsWith('2 of 14'));
  assert.ok(words('').startsWith('None'));
});

function saveOf(state: object): MemStorage {
  const s = new MemStorage();
  s.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state }));
  return s;
}

test('a save already past it (in chapter 10) has it done, with what a clean run sets', () => {
  const before = Object.fromEntries(main.slice(0, main.indexOf('mq_riders')).filter((q) => q !== FEAST_QUEST).map((q) => [q, 1]));
  const quests = Object.fromEntries(Object.keys(before).map((q) => [q, { id: q, step: 0, counts: [], done: true }]));
  const state = { level: 9, completions: before, quests: { ...quests, mq_riders: { id: 'mq_riders', step: 0, counts: [0], done: false } }, flags: ['unlock:bow', 'unlock:horse', 'unlock:eagle'] };
  const { L } = logic(saveOf(state));
  assert.ok(L.load());
  assert.equal(L.questState(FEAST_QUEST), 'done');
  for (const f of CHAIN_INSERTS.find((c) => c.quest === FEAST_QUEST)!.clean) assert.ok(L.hasFlag(f), f);
  assert.equal(L.questState('mq_riders'), 'active');
});

test('the ring stands on clear flat ground, and while the feast is on the herd grazes 40 m and more off its rope', () => {
  const R = FEAST.ring;
  // 15 m and more from its rope to any fire, yurt or camp place, and to the standing stones round the Table
  const places: Array<[string, { x: number; z: number }]> = [
    ...HERDER_FIRES.map((f) => [f.name, f] as [string, { x: number; z: number }]),
    ...Object.entries(SITE_POIS.high).map(([k, p]) => ['the high camp\'s ' + k, p] as [string, { x: number; z: number }]),
    ...Object.entries(HOUSES).map(([k, h]) => [k + '\'s yurt', h.high] as [string, { x: number; z: number }]),
    ['the Horse-Master\'s yurt', getPoi('herd_yurt')],
  ];
  for (const [name, p] of places) assert.ok(Math.hypot(p.x - R.x, p.z - R.z) - R.r - 3 >= 15, `${name} is 15 m off the rope`);
  const stones = Math.abs(Math.hypot(R.x - STORM_TABLE.x, R.z - STORM_TABLE.z) - (STORM_TABLE.r - 2.4)) - R.r;
  assert.ok(stones >= 15, `the Table's stones ${stones.toFixed(0)} m off the rope`);
  let lo = 1e9, hi = -1e9;
  for (let r = 0; r <= R.r + 3; r += 1.5) for (let a = 0; a < 24; a++) {
    const h = baseHeight(R.x + Math.cos((a / 24) * Math.PI * 2) * r, R.z + Math.sin((a / 24) * Math.PI * 2) * r);
    lo = Math.min(lo, h);
    hi = Math.max(hi, h);
  }
  assert.ok(hi - lo < 1, `flat: ${(hi - lo).toFixed(2)} m of rise under the ring and its row`);
  // the herd of the Running Ground: sent off while the feast is on, home once it is done
  const zone = getZone();
  const w = {
    time: 0, heightAt: (x: number, z: number) => zone.heightAt(x, z),
    blocked: (x: number, z: number) => Math.abs(x) > HALF - 1 || Math.abs(z) > HALF - 1 || zone.waterDepthAt(x, z) > 0.6 || zone.slopeAt(x, z) > 0.7,
    player: { x: 0, z: 0, speed: 0, mounted: false, concealed: false }, wolves: new Float32Array(16), wolfCount: 0, cue: () => {},
  } as unknown as HerdWorld;
  const herd = new Herd(300, { seed: 1234 });
  const { L } = logic(new MemStorage());
  for (let n = 0; n < 900 && L.questState(FEAST_QUEST) !== 'active'; n++) L.debugStep();
  const to = herdPasture(L)!;
  assert.deepEqual(to, FEAST.pasture, 'sent off while the feast is on');
  herd.homeX = herd.rangeX = to.x;
  herd.homeZ = herd.rangeZ = to.z;
  let near = 1e9;
  for (let t = 0; t < 180; t += 1 / 30) {
    (w as { time: number }).time = t;
    herd.update(1 / 30, w);
    if (t > 50) for (let i = 0; i < herd.n; i++) near = Math.min(near, Math.hypot(herd.x[i] - R.x, herd.z[i] - R.z) - R.r);
  }
  assert.ok(near >= 40, `the nearest horse ${near.toFixed(0)} m off the rope`);
  for (let n = 0; n < 900 && L.questState(FEAST_QUEST) === 'active'; n++) L.debugStep();
  assert.equal(herdPasture(L), null, 'home again once it is done');
  return `stones ${stones.toFixed(0)} m off, rise ${(hi - lo).toFixed(2)} m, nearest horse ${near.toFixed(0)} m off the rope`;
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
