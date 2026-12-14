// Chapter 14, The Empty Meadow (order 8.2). Its beats, played by a bot: a rider at the horse's own paces through
// src/play/meadow.ts and the game's logic, from the horn at night to Sarybai. The drive is in the pressure field at
// three places (the Running Ground, the Shepherds Ramp, the Field of Kings) with every rider in the valley on a flank;
// six in ten of the mares and foals turned passes, the stallions go under, and at the door he chooses you (his
// first). Also: a drive no rider works fails and starts again, and saves made before the chapter carry on.
// Run: node tests/chapter14.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents, TimePhase } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { CHAIN_INSERTS, MEADOW_QUEST } from '../src/game/data/quests-chapters.ts';
import { RIDERS } from '../src/game/data/riders.ts';
import { type Logic, SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import type { NoticeWorld } from '../src/game/notice.ts';
import { FIRSTS, learned } from '../src/play/firsts.ts';
import { MEADOW_AT, MEADOW_TUNE, Meadow, type MeadowRider, flankRiders, offWay } from '../src/play/meadow.ts';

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

const NIGHT: NoticeWorld = { cover: () => 0, scent: () => 1, light: () => 0.7 };
const DT = 1 / 30;
const CANTER = 8.6, GALLOP = 14.8;
const main = DATA.mainOrder;

function logic(storage = new MemStorage()) {
  const bus = new Emitter<GameEvents>();
  const ph = { v: 'night' as TimePhase };
  const L = createLogic(bus, { phase: () => ph.v, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, storage, { seed: 5 });
  return { L, bus };
}

function atChapter(): { L: Logic; bus: Emitter<GameEvents>; M: Meadow; events: string[] } {
  const { L, bus } = logic();
  L.reset();
  for (let n = 0; n < 900 && L.questState('ch13_gold') !== 'done'; n++) L.debugStep();
  assert.equal(L.questState('ch13_gold'), 'done');
  const M = new Meadow(L, NIGHT);
  const events: string[] = [];
  M.onEvent = (e) => events.push(e);
  return { L, bus, M, events };
}

function toward(r: MeadowRider, x: number, z: number, pace: number): number {
  const d = Math.hypot(x - r.x, z - r.z);
  const step = Math.min(d, pace * DT);
  if (d > 1e-6) {
    r.x += ((x - r.x) / d) * step;
    r.z += ((z - r.z) / d) * step;
  }
  r.speed = d > 0.3 ? pace : 0;
  return d;
}

/** The bot at the drive: ride wide round to the herd's head, then come back at it through its middle, and again. */
function drivePolicy(M: Meadow, r: MeadowRider): () => void {
  let phase: 'round' | 'at' = 'round';
  return () => {
    const ahead = M.herd.filter((m) => m.state === 'herd' && m.kind !== 'stallion');
    if (!ahead.length) return;
    const mid = M.middle();
    const hx = M.host.reduce((s, q) => s + q.x, 0) / M.host.length, hz = M.host.reduce((s, q) => s + q.z, 0) / M.host.length;
    const hd = Math.hypot(mid.x - hx, mid.z - hz) || 1, fx = (mid.x - hx) / hd, fz = (mid.z - hz) / hd;
    const along = (r.x - mid.x) * fx + (r.z - mid.z) * fz, across = (r.x - mid.x) * -fz + (r.z - mid.z) * fx;
    if (phase === 'round') {
      const side = across >= 0 ? 1 : -1;
      const tx = mid.x + fx * 22 + -fz * 16 * side, tz = mid.z + fz * 22 + fx * 16 * side;
      if (toward(r, tx, tz, GALLOP) < 4 || (along > 18 && Math.abs(across) < 20)) phase = 'at';
    } else {
      let near = ahead[0];
      for (const m of ahead) if (Math.hypot(m.x - r.x, m.z - r.z) < Math.hypot(near.x - r.x, near.z - r.z)) near = m;
      toward(r, near.x - fx * 4, near.z - fz * 4, CANTER);
      if (along < -MEADOW_TUNE.behind - 8) phase = 'round';
    }
  };
}

test('chapter 14 is a link of the chain, after chapter 13 and before the barrow', () => {
  const i = main.indexOf(MEADOW_QUEST);
  assert.equal(main[i - 1], 'ch13_gold');
  assert.equal(main[i + 1], 'mq_barrow');
  assert.deepEqual(DATA.quests.mq_barrow.requires, [MEADOW_QUEST]);
  assert.equal(DATA.quests[MEADOW_QUEST].title, 'The Empty Meadow', 'the song finds it by its title');
  for (let k = 1; k < main.length; k++) assert.ok(DATA.quests[main[k]].level >= DATA.quests[main[k - 1]].level, `${main[k]} falls`);
  const f = FIRSTS.find((x) => x.id === 'herd')!;
  assert.equal(f.quest, MEADOW_QUEST);
  assert.ok(DATA.quests[MEADOW_QUEST].steps[f.step].setOnDone?.includes('first:herd'), 'his first is set by the step the firsts name');
});

test('every rider in the valley takes a flank, the riders in red among them once they ride with it', () => {
  const { L } = logic();
  L.reset();
  assert.equal(flankRiders(L).length, RIDERS.length);
  L.setFlag('red:valley');
  assert.equal(flankRiders(L).length, RIDERS.length + 3);
});

test('the bot plays its beats: the horn, up to the herd, the drive at three places, the door, Sarybai', () => {
  const { L, bus, M, events } = atChapter();
  assert.equal(L.questState(MEADOW_QUEST), 'active', 'taken up as chapter 13 ends');
  const r: MeadowRider = { x: 152, z: -146, speed: 0, mounted: true };
  M.update(DT, r, { night: false });
  assert.equal(M.beat, 'night', 'waits for the night');
  M.update(DT, r, { night: true });
  M.update(DT, r, { night: true });
  assert.equal(M.beat, 'up', 'the horn');
  let t = 0;
  for (; t < 60 && M.beat === 'up'; t += DT) {
    toward(r, MEADOW_AT.start.x, MEADOW_AT.start.z, GALLOP);
    M.update(DT, r);
  }
  assert.equal(M.beat, 'drive');
  assert.equal(M.flanks.length, flankRiders(L).length, 'every rider on a flank');
  assert.equal(M.host.length, MEADOW_TUNE.host);
  assert.ok(!learned(L, 'herd'), 'before the door he goes to the herd');
  const policy = drivePolicy(M, r);
  for (t = 0; t < 900 && M.beat === 'drive'; t += DT) {
    policy();
    M.update(DT, r);
  }
  const c = M.counts();
  assert.equal(M.beat, 'door', `the drive passed (turned ${M.turned} of ${c.all}, tries ${M.tries})`);
  assert.ok(c.turned >= MEADOW_TUNE.pass, 'six in ten');
  const places = events.filter((e) => e.startsWith('place:'));
  assert.ok(places.includes('place:1') && places.includes('place:2'), 'the drive went by all three places: ' + places.join(' '));
  const turnedAt = events.filter((e) => e.startsWith('turned:')).length;
  assert.ok(turnedAt >= MEADOW_TUNE.pass);
  // the door: the stallions go under, and he stops, looks, and comes back
  assert.ok(M.herd.filter((h) => h.kind === 'stallion').every((h) => h.state === 'gone'), 'the stallions cannot be turned');
  for (let n = 0; n < 900 && M.beat === 'door'; n++) {
    toward(r, MEADOW_AT.door.x, MEADOW_AT.door.z + 20, GALLOP);
    M.update(DT, r);
  }
  assert.ok(events.includes('stops'));
  assert.equal(M.beat, 'camp');
  assert.ok(learned(L, 'herd'), 'his first: he chooses you over the herd');
  // Sarybai
  bus.emit('npc:talk', { npc: 'elder' });
  assert.equal(L.questState(MEADOW_QUEST), 'done');
  assert.equal(L.questState('mq_barrow'), 'active', 'you go down tonight');
  return `${c.turned} of ${c.all} turned in ${t.toFixed(0)} s, try ${M.tries}`;
});

test('a drive no rider works is lost at the door and begins again from the Running Ground', () => {
  const { L, M, events } = atChapter();
  for (const f of ['horn', 'up']) L.setFlag('meadow:' + f);
  const r: MeadowRider = { x: 0, z: 0, speed: 0, mounted: true };
  M.update(DT, r);
  assert.equal(M.beat, 'drive');
  let t = 0;
  for (; t < 400 && M.tries < 2; t += DT) M.update(DT, r);
  assert.ok(events.includes('again'), 'too few turned by the door');
  assert.equal(M.tries, 2);
  assert.ok(Math.hypot(M.middle().x - MEADOW_AT.start.x, M.middle().z - MEADOW_AT.start.z) < 15, 'from the Running Ground');
  assert.ok(!L.hasFlag('meadow:turned'));
  return `the Host reached the door in ${t.toFixed(0)} s`;
});

test('a drive pressed wide of its way is ridden back to it by the Host, and ends', () => {
  // the bot's own start at chapter 14's door save (178, -106 is 45 m off the herd); here from the south-south-east, as
  // in the run where the last mare and her foal ran 900 m west in a panic, the Host behind them, and the drive never
  // ended (8 of 10 turned, and neither at the door nor out of the riders' reach)
  const { L, M } = atChapter();
  L.setFlag('red:valley');
  for (const f of ['horn', 'up']) L.setFlag('meadow:' + f);
  const r: MeadowRider = { x: MEADOW_AT.start.x + Math.sin(2.1) * 45, z: MEADOW_AT.start.z + Math.cos(2.1) * 45, speed: 0, mounted: true };
  M.update(DT, r);
  assert.equal(M.beat, 'drive');
  const policy = drivePolicy(M, r);
  let t = 0, wide = 0;
  for (; t < 900 && M.beat === 'drive'; t += DT) {
    policy();
    M.update(DT, r);
    for (const h of M.herd) if (h.state === 'herd' && h.kind !== 'stallion') wide = Math.max(wide, offWay(h));
  }
  assert.equal(M.beat, 'door', `the drive ended (turned ${M.turned}, tries ${M.tries}, the middle at ${M.middle().x.toFixed(0)}, ${M.middle().z.toFixed(0)})`);
  // (a panic runs its five seconds first: at most some 45 m more)
  assert.ok(wide < MEADOW_TUNE.wide + 50, `none ran far wide of the way (${wide.toFixed(0)} m)`);
  return `ended in ${t.toFixed(0)} s, ${M.counts().turned} of ${M.counts().all} turned, the widest ${wide.toFixed(0)} m off the way`;
});

test('a save past chapter 14 made before it joined has it done and his first; one at chapter 13\'s end takes it up', () => {
  const before = (id: string): Record<string, number> => Object.fromEntries(main.slice(0, main.indexOf(id)).map((q) => [q, 1]));
  const doneQuests = (id: string): Record<string, object> => Object.fromEntries(main.slice(0, main.indexOf(id)).map((q) => [q, { id: q, step: 0, counts: [], done: true }]));
  const saveOf = (state: object): MemStorage => {
    const s = new MemStorage();
    s.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state }));
    return s;
  };
  const st = { level: 13, completions: before('mq_khan'), quests: { ...doneQuests('mq_khan'), mq_khan: { id: 'mq_khan', step: 0, counts: [0], done: false } }, flags: ['unlock:bow', 'unlock:horse', 'unlock:eagle'] };
  for (const id of ['ch13_gold', MEADOW_QUEST]) {
    delete (st.completions as Record<string, number>)[id];
    delete (st.quests as Record<string, object>)[id];
  }
  const { L } = logic(saveOf(st));
  assert.ok(L.load());
  assert.equal(L.questState(MEADOW_QUEST), 'done');
  for (const f of CHAIN_INSERTS.find((c) => c.quest === MEADOW_QUEST)!.clean) assert.ok(L.hasFlag(f), f);
  assert.ok(learned(L, 'herd'));
  assert.equal(L.questState('mq_khan'), 'active');
  const w2 = logic(saveOf({ level: 12, completions: before(MEADOW_QUEST), quests: doneQuests(MEADOW_QUEST), flags: [] }));
  assert.ok(w2.L.load());
  assert.equal(w2.L.questState(MEADOW_QUEST), 'active');
  assert.equal(w2.L.progress(MEADOW_QUEST)?.step, 0);
});

console.log(`\n${passed} passed`);
