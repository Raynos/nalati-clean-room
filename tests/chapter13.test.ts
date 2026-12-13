// Chapter 13, What Was Taken (order 8.1). Its beats, played by a bot: a rider at the horse's own paces through
// src/play/gold.ts and the game's logic, from chapter 12's end to the lights on the ridge. The ride with Sarybai to the
// red camp, the parley (the mares named from the save, the brand handed over), the gold carried in the saddle to the
// small mound, the dead three times at the door (their kills as the encounter simulation gives them, Karabas's
// strikes among them), the lights out, and the riders in red with the valley. And it is a link of the chain: saves
// made before it carry on.
// Run: node tests/chapter13.test.ts

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Emitter } from '../src/core/events.ts';
import type { DialogueLine, GameEvents, TimePhase } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { CHAIN_INSERTS, GOLD_QUEST } from '../src/game/data/quests-chapters.ts';
import { type Logic, SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import { CAMP_MARES, GOLD_AT, GOLD_TUNE, Gold, type GoldRider, cameDown, parleyLines } from '../src/play/gold.ts';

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

const DT = 1 / 30;
const GALLOP = 14.8;
const main = DATA.mainOrder;

function logic(storage = new MemStorage()) {
  const bus = new Emitter<GameEvents>();
  const ph = { v: 'day' as TimePhase };
  const L = createLogic(bus, { phase: () => ph.v, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, storage, { seed: 5 });
  return { L, bus, ph, storage };
}

function saveOf(state: object): MemStorage {
  const s = new MemStorage();
  s.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state }));
  return s;
}
const before = (id: string): Record<string, number> => Object.fromEntries(main.slice(0, main.indexOf(id)).map((q) => [q, 1]));
const doneQuests = (id: string): Record<string, object> =>
  Object.fromEntries(main.slice(0, main.indexOf(id)).map((q) => [q, { id: q, step: 0, counts: [], done: true }]));

/** Move the rider toward a point at a pace this step; the distance left. */
function toward(r: GoldRider, x: number, z: number, pace: number): number {
  const d = Math.hypot(x - r.x, z - r.z);
  const step = Math.min(d, pace * DT);
  if (d > 1e-6) {
    r.x += ((x - r.x) / d) * step;
    r.z += ((z - r.z) / d) * step;
  }
  r.speed = d > 0.3 ? pace : 0;
  return d;
}

/** A logic at chapter 12's end, and the chapter's beats. */
function atChapter(): { L: Logic; bus: Emitter<GameEvents>; G: Gold; events: string[]; said: DialogueLine[][] } {
  const w = logic();
  w.L.reset();
  for (let n = 0; n < 900 && w.L.questState('mq_storm') !== 'done'; n++) w.L.debugStep();
  assert.equal(w.L.questState('mq_storm'), 'done');
  const G = new Gold(w.L);
  const events: string[] = [];
  const said: DialogueLine[][] = [];
  G.onEvent = (e) => events.push(e);
  G.onSay = (lines) => said.push(lines);
  return { L: w.L, bus: w.bus, G, events, said };
}

const killed = (bus: Emitter<GameEvents>, group: string, enemy: string): void =>
  bus.emit('enemy:killed', { def: DATA.enemies[enemy], group, x: GOLD_AT.door.x, y: 0, z: GOLD_AT.door.z, mounted: false, weaponClass: 'sabre' });

test('chapter 13 is a link of the chain, after chapter 12 and before the barrow, and levels never fall along it', () => {
  const i = main.indexOf(GOLD_QUEST);
  assert.equal(main[i - 1], 'mq_storm');
  assert.equal(DATA.quests[GOLD_QUEST].kind, 'main');
  assert.equal(DATA.quests[GOLD_QUEST].title, 'What Was Taken', 'the song finds it by its title');
  assert.ok(DATA.quests.mq_barrow.requires?.includes(main[main.indexOf('mq_barrow') - 1]));
  assert.ok(main.indexOf('mq_barrow') > i);
  for (let k = 1; k < main.length; k++) assert.ok(DATA.quests[main[k]].level >= DATA.quests[main[k - 1]].level, `${main[k]} falls`);
  return main.slice(i - 1, i + 3).join(' > ');
});

test('the bot plays its beats: the ride, the parley, the gold carried, the door three times, the lights on the ridge', () => {
  const { L, bus, G, events, said } = atChapter();
  assert.equal(L.questState(GOLD_QUEST), 'active', 'taken up as chapter 12 ends');
  assert.equal(L.tracked, GOLD_QUEST);
  const camp = { x: 36, z: 96 };
  const r: GoldRider = { x: camp.x, z: camp.z, speed: 0, mounted: true };
  let t = 0;
  // 1 the ride: Sarybai with you, at a gallop to the red camp
  G.update(DT, r);
  assert.equal(G.beat, 'ride');
  assert.ok(G.sarybai.shown && !G.karabas.shown);
  for (; t < 120 && G.beat === 'ride'; t += DT) {
    toward(r, GOLD_AT.camp.x, GOLD_AT.camp.z, GALLOP);
    G.update(DT, r);
  }
  assert.equal(G.beat, 'parley', `at the red camp (${t.toFixed(1)} s)`);
  assert.ok(Math.hypot(G.sarybai.x - r.x, G.sarybai.z - r.z) < 12, 'Sarybai rode with you');
  // 2 the parley: speak with Karabas at his tent
  assert.equal(G.actHere(r), null, 'not from the camp\'s edge');
  for (let n = 0; n < 200 && toward(r, GOLD_AT.karabas.x + 3, GOLD_AT.karabas.z + 3, 3) > 0.1; n++) G.update(DT, r);
  assert.equal(G.actHere(r), 'Speak with Karabas');
  G.update(DT, r, { act: true });
  assert.equal(said.length, 1, 'the parley is said');
  const words = said[0].map((l) => l.text).join(' ');
  assert.ok(words.includes('river pasture') && words.includes('winter'), 'his winter, and the river pasture for good');
  assert.ok(words.includes('Kerqula, Aqbas, Qaraqasqa and Sarytory'), 'four mares by name: ' + words);
  assert.ok(words.includes('Nurlan'), 'the four dead are spoken of');
  assert.equal(L.count('trophy_raider_bek'), 1, 'his brand handed over');
  G.update(DT, r);
  assert.equal(G.beat, 'carry');
  assert.ok(events.includes('carry'), 'the hour goes to dusk as the carry begins');
  // 3 the carry: in the saddle across the Field of Kings; the dead are let out for it
  assert.ok(DATA.spawns.some((g) => g.id === 'gold_dead' && g.whenStep === `${GOLD_QUEST}:2`));
  r.mounted = false;
  G.update(DT, r);
  assert.ok(events.includes('mount'), 'on foot with the gold: mount');
  r.mounted = true;
  for (; t < 400 && G.beat === 'carry'; t += DT) {
    toward(r, GOLD_AT.door.x, GOLD_AT.door.z + 8, GALLOP);
    G.update(DT, r);
  }
  assert.equal(G.beat, 'door', 'the gold at the door');
  assert.ok(Math.hypot(G.karabas.x - r.x, G.karabas.z - r.z) < 15 || G.karabas.shown, 'Karabas rode with you');
  // 4 the door: the dead come only once you are on your feet
  G.update(DT, r);
  assert.ok(!L.hasFlag('gold:wave1'), 'not while you sit your horse');
  assert.ok(events.includes('getdown'));
  r.mounted = false;
  G.update(DT, r);
  assert.ok(L.hasFlag('gold:wave1'), 'on foot at the door: the dead come');
  assert.ok(!L.hasFlag('gold:wave2'));
  // Karabas strikes the nearest of them
  const foe = { x: G.karabas.x + 1, z: G.karabas.z, name: 'a' };
  assert.equal(G.karabasStrike(DT, [foe, { x: G.karabas.x + 30, z: G.karabas.z, name: 'b' }]), foe, 'he strikes the one beside him');
  assert.equal(G.karabasStrike(DT, [foe]), null, 'and not again at once');
  const kinds = ['ghost', 'wight', 'ghost_lancer'];
  for (let wave = 1; wave <= 3; wave++) {
    assert.ok(L.hasFlag(`gold:wave${wave}`), `wave ${wave} let in`);
    for (let k = 0; k < GOLD_TUNE.waves[wave - 1]; k++) {
      killed(bus, `gold_wave${wave}`, kinds[wave - 1]);
      G.update(DT, r);
    }
    assert.equal(G.laid, wave, `a third more of the gold laid down (${wave})`);
  }
  assert.equal(G.beat, 'ridge', 'the third wave down: the gold is in');
  // 5 the ridge: the lights go out; the riders in red ride with the valley
  for (let n = 0; n < (GOLD_TUNE.lightsSecs + 1) / DT && G.beat === 'ridge'; n++) G.update(DT, r);
  assert.equal(L.questState(GOLD_QUEST), 'done');
  assert.ok(L.hasFlag('red:valley'));
  assert.equal(G.beat, 'done');
  assert.ok(!G.sarybai.shown && !G.karabas.shown);
  assert.equal(L.questState(main[main.indexOf(GOLD_QUEST) + 1]), 'active', 'the next chapter is taken up');
  return `${t.toFixed(0)} s of riding; events ${events.join(' ')}`;
});

test('the parley names the mares that came down with the camp, from the save: four, fewer, or none and his own horse', () => {
  const w = logic();
  w.L.reset();
  const set = (mares: string[] | null, phase = 'done') => w.L.setBlob('move', mares ? { v: 1, move: 'down', phase, mares } : undefined);
  set(null);
  assert.deepEqual(cameDown(w.L), [...CAMP_MARES], 'no move in the save: all came down');
  const say = (): string => parleyLines(w.L).map((l) => l.text).join(' | ');
  set(['Ala', 'Qasqa', 'Kokbie', 'Torybie', 'Aqbas']);
  assert.ok(say().includes('four mares, before both camps: Ala, Qasqa, Kokbie and Torybie'), say());
  set(['Ala', 'Qasqa']);
  assert.ok(say().includes('came down through the storm with us: Ala and Qasqa'), say());
  set(['Kokbie']);
  assert.ok(say().includes('And Kokbie, the one mare'), say());
  set([]);
  assert.ok(say().includes('take my horse'), say());
  set(['Ala'], 'road');
  assert.deepEqual(cameDown(w.L), [...CAMP_MARES], 'a move still under way is not read');
  for (const l of parleyLines(w.L)) assert.ok(l.text.length <= 140, 'fits a phone: ' + l.text);
});

test('a save past chapter 13 made before it joined has it done; one at chapter 12\'s end takes it up', () => {
  const st = { level: 13, completions: before('mq_barrow'), quests: { ...doneQuests('mq_barrow'), mq_barrow: { id: 'mq_barrow', step: 1, counts: [0, 0], done: false } }, flags: ['unlock:bow', 'unlock:horse', 'unlock:eagle'] };
  delete (st.completions as Record<string, number>)[GOLD_QUEST];
  delete (st.quests as Record<string, object>)[GOLD_QUEST];
  const w = logic(saveOf(st));
  assert.ok(w.L.load());
  assert.equal(w.L.questState(GOLD_QUEST), 'done');
  for (const f of CHAIN_INSERTS.find((c) => c.quest === GOLD_QUEST)!.clean) assert.ok(w.L.hasFlag(f), f);
  assert.equal(w.L.questState('mq_barrow'), 'active');
  assert.equal(w.L.progress('mq_barrow')?.step, 1, 'keeps its place in the barrow');
  const st2 = { level: 11, completions: before(GOLD_QUEST), quests: doneQuests(GOLD_QUEST), flags: ['unlock:bow', 'unlock:horse', 'unlock:eagle'] };
  const w2 = logic(saveOf(st2));
  assert.ok(w2.L.load());
  assert.equal(w2.L.questState(GOLD_QUEST), 'active');
  assert.equal(w2.L.progress(GOLD_QUEST)?.step, 0);
  // and a save mid-chapter resumes the beat from its start
  w2.L.setFlag('gold:camp');
  const G = new Gold(w2.L);
  G.update(DT, { x: GOLD_AT.camp.x, z: GOLD_AT.camp.z, speed: 0, mounted: true });
  assert.equal(G.beat, 'parley');
});

test('the riders in red stop opening the mounds once they ride with the valley', () => {
  const g = DATA.spawns.find((s) => s.id === 'mound_robbers')!;
  assert.equal(g.unlessFlag, 'red:valley');
  const game = readFileSync(new URL('../src/play/game.ts', import.meta.url).pathname, 'utf8');
  assert.ok(game.includes('this.endgame.update(dt, sr);'), 'the game steps the chapter');
});

test('every fixture kept loads in this build and plays on to the end', () => {
  const dir = new URL('../tools/fixtures/saves/', import.meta.url).pathname;
  const lines: string[] = [];
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
    const fx = JSON.parse(readFileSync(dir + f, 'utf8')) as { id: string; chapter: string; keys: Record<string, string> };
    const s = new MemStorage();
    for (const [k, v] of Object.entries(fx.keys)) s.setItem(k, v);
    const w = logic(s);
    assert.ok(w.L.load(), `${fx.id} loads`);
    if (main.indexOf(fx.chapter) > main.indexOf(GOLD_QUEST)) assert.equal(w.L.questState(GOLD_QUEST), 'done', `${fx.id} is past chapter 13`);
    let n = 0;
    for (; n < 1500 && w.L.questState('mq_khan') !== 'done'; n++) w.L.debugStep();
    assert.equal(w.L.questState('mq_khan'), 'done', `${fx.id} plays to the end`);
    lines.push(fx.id);
  }
  return `${lines.length} fixtures`;
});

console.log(`\n${passed} passed`);
