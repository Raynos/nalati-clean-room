// Chapter 2, Grass Taller Than a Saddle (order 4.3; V2-BUILD 10). Sarybai sends you west; at the Wolf Meadows' edge
// you get down; on foot one wolf, then three, one attacker at a time, and Whirlwind is shown; back at his yurt Marat
// takes his mare again, and "I have no horse, Grandfather" is said here. Proved here under node:
//   - the steps, the lines that changed (four, not six) and the ones that moved here from chapter 1;
//   - kills from the saddle do not count, on foot they do; the spawns on their own steps;
//   - the beats (src/play/opening.ts) on a stand-in game: down at the edge sets the step's flag only on foot and only
//     there; Whirlwind shown as the three come; the mare taken back puts him down from her;
//   - saves: one made in V1's chapter 2 resumes at the ride west with the mare lent, one with the six's kills made
//     comes back to the start of the chapter; one past the chapter is untouched; the chapter ends at level 3.
// The bot plays the chapter in the page: node tools/bot/run.mjs --stop-at mq_horse:0.
// Run: node tests/chapter2.test.ts

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { SPAWNS } from '../src/game/data/spawns.ts';
import { STEPS_REMADE, createLogic } from '../src/game/logic.ts';
import { FAIR_LEVEL } from '../src/game/ai/common.ts';
import { OPENING_AT, Opening, mareLent, openingBeat, type OpeningHost } from '../src/play/opening.ts';

const DT = 1 / 60;
let passed = 0;
async function test(name: string, fn: () => string | void | Promise<string | void>): Promise<void> {
  const line = await fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

function logic(storage = new MemStorage()) {
  const bus = new Emitter<GameEvents>();
  const pos = { x: 40, y: 0, z: 90 };
  let mounted = false;
  const L = createLogic(bus, { phase: () => 'day', playerPos: () => pos, isMounted: () => mounted }, storage, { seed: 5 });
  return { L, bus, pos, mount: (m: boolean) => { mounted = m; bus.emit('player:mount', { mounted: m }); } };
}
const wolf = DATA.enemies.wolf_yearling;
const kill = (bus: Emitter<GameEvents>, group: string, mounted: boolean) => bus.emit('enemy:killed', { def: wolf, group, x: 0, y: 0, z: 0, mounted, weaponClass: 'sabre' });

/** Chapter 1 played through, the rider in the saddle of the lent mare. */
function past1(R: ReturnType<typeof logic>) {
  R.bus.emit('npc:talk', { npc: 'shepherd' });
  R.mount(true);
  R.L.setFlag('drive:corral');
  R.bus.emit('npc:talk', { npc: 'elder' });
  kill(R.bus, 'ch1_wolf', true);
  kill(R.bus, 'ch1_pair', true);
  kill(R.bus, 'ch1_pair', true);
  assert.equal(R.L.questState('mq_wolves'), 'active');
}

const Q = DATA.quests.mq_wolves;
const lines = (q: typeof Q) => [q.intro ?? [], ...q.steps.map((s) => s.outro ?? [])].flat().map((l) => l.text);

await test('the steps: west and down, one wolf, then three on foot with Whirlwind, then Marat takes his mare back', () => {
  assert.deepEqual(Q.steps.map((s) => s.objectives[0].type), ['flag', 'kill', 'kill', 'talk']);
  assert.equal(Q.steps[0].objectives[0].type === 'flag' && Q.steps[0].objectives[0].flag, 'wolves:down');
  for (const [i, group, n] of [[1, 'q_wolves_one', 1], [2, 'q_wolves', 3]] as const) {
    const o = Q.steps[i].objectives[0];
    assert.ok(o.type === 'kill' && o.group === group && o.count === n && o.foot, `step ${i} on foot`);
    const sp = SPAWNS.find((s) => s.id === group)!;
    assert.equal(sp.whenStep, `mq_wolves:${i}`);
    assert.equal(sp.count, n);
    assert.ok(Math.hypot(sp.x! - OPENING_AT.edge.x, sp.z! - OPENING_AT.edge.z) < 20, 'in the grass by the edge');
  }
  assert.deepEqual(Q.steps[2].setOnStart, ['show:whirlwind']);
  assert.deepEqual(Q.steps[3].setOnDone, ['lent:back']);
  assert.ok(FAIR_LEVEL > 3, 'one at a time through the chapter (ai/common.ts attackLimit is 1 below FAIR_LEVEL)');
});

await test('the lines: four, not six; "I have no horse, Grandfather" and his answer said here, not in chapter 1', () => {
  const t = lines(Q);
  assert.ok(!t.some((l) => /\b[Ss]ix\b/.test(l)), 'no six');
  assert.ok(t.some((l) => /Four will teach the rest/.test(l)), 'the intro says four');
  assert.ok(t.some((l) => /Four, and you are still in one piece/.test(l)));
  assert.ok(t.some((l) => l === 'I have no horse, Grandfather.'));
  assert.ok(t.some((l) => /long summer ahead/.test(l)), 'his answer');
  assert.ok(Q.steps[3].outro!.some((l) => l.who === 'shepherd' && /mare/.test(l.text)), 'Marat asks for her back');
  const a = lines(DATA.quests.mq_arrival);
  assert.ok(!a.some((l) => /I have no horse/.test(l)), 'moved out of chapter 1');
});

await test('played in order: kills from the saddle do not count; the mare goes back; level 3 at the end', () => {
  const R = logic();
  past1(R);
  assert.ok(mareLent(R.L));
  R.L.setFlag('wolves:down');
  R.mount(false);
  kill(R.bus, 'q_wolves_one', true);
  assert.equal(R.L.progress('mq_wolves')!.step, 1, 'from the saddle: not counted');
  kill(R.bus, 'q_wolves_one', false);
  assert.equal(R.L.progress('mq_wolves')!.step, 2);
  assert.ok(R.L.hasFlag('show:whirlwind'));
  for (let i = 0; i < 3; i++) kill(R.bus, 'q_wolves', false);
  assert.equal(R.L.progress('mq_wolves')!.step, 3);
  assert.ok(R.L.level >= DATA.skills.sk_whirlwind.unlockLevel, 'Whirlwind is his');
  R.bus.emit('npc:talk', { npc: 'elder' });
  assert.equal(R.L.questState('mq_wolves'), 'done');
  assert.ok(!mareLent(R.L), 'Marat has his mare');
  assert.equal(R.L.level, 3);
  return `level ${R.L.level}, ${R.L.xp} xp`;
});

// ------------------------------------------------------------------ the beats on a stand-in game

function stage(L: ReturnType<typeof logic>['L']) {
  const banners: string[] = [];
  const player = { pos: { x: 40, z: 90 }, mounted: true, alive: true, dismount() { this.mounted = false; } };
  const host: OpeningHost = {
    logic: L,
    player,
    steed: { x: 0, z: 0, y: 0, yaw: 0, speed: 0, visible: true, wild: false },
    ground: () => 1,
    hud: { banner: (_k, t) => banners.push(t) },
    story: new Map(),
    post: () => ({ x: 46, z: 82, yaw: Math.PI }),
    stageRoad: async () => undefined,
    road: () => null,
    endRoad: () => undefined,
    ewe: async (at) => ({ ...at, lie: 0, graze: 0, alert: 0, visible: true }),
    dropEwe: () => undefined,
    doorJob: () => false,
  };
  return { op: new Opening(host), banners, player, story: host.story };
}

await test('down at the edge: on foot within it sets the flag; in the saddle or short of it does not', () => {
  const R = logic();
  past1(R);
  const T = stage(R.L);
  const E = OPENING_AT.edge;
  T.op.update(DT);
  assert.equal(T.op.beat, 'west');
  T.player.pos = { x: E.x + 5, z: E.z };
  T.op.update(DT);
  assert.ok(!R.L.hasFlag('wolves:down'), 'still in the saddle');
  T.player.mounted = false;
  T.player.pos = { x: E.x + E.r + 10, z: E.z };
  T.op.update(DT);
  assert.ok(!R.L.hasFlag('wolves:down'), 'down, but short of the grass');
  T.player.pos = { x: E.x + 5, z: E.z };
  T.op.update(DT);
  assert.ok(R.L.hasFlag('wolves:down'));
  assert.equal(R.L.progress('mq_wolves')!.step, 1);
  T.op.update(DT);
  assert.equal(T.op.beat, 'one');
});

await test('Whirlwind shown as the three come; Marat stands by Sarybai and takes the mare, and he is put down', () => {
  const R = logic();
  past1(R);
  const T = stage(R.L);
  R.L.setFlag('wolves:down');
  kill(R.bus, 'q_wolves_one', false);
  T.op.update(DT);
  assert.equal(T.op.beat, 'three');
  assert.ok(T.banners.includes('Steppe Whirlwind'));
  for (let i = 0; i < 3; i++) kill(R.bus, 'q_wolves', false);
  T.op.update(DT);
  assert.equal(T.op.beat, 'back');
  const m = T.story.get('shepherd');
  assert.ok(m && Math.hypot(m.x - 46, m.z - 82) < 2.5, 'Marat beside Sarybai');
  T.player.mounted = true;
  R.bus.emit('npc:talk', { npc: 'elder' });
  T.op.update(DT);
  assert.equal(T.player.mounted, false, 'off the mare');
  assert.ok(T.op.said.includes('back'));
  assert.equal(openingBeat(R.L), '');
});

// ------------------------------------------------------------------ saves

function fixture(id: string) {
  const fx = JSON.parse(readFileSync(new URL(`../tools/fixtures/saves/${id}.json`, import.meta.url).pathname, 'utf8')) as { keys: Record<string, string>; step: number; counts: number[] };
  const s = new MemStorage();
  for (const [k, v] of Object.entries(fx.keys)) s.setItem(k, v);
  return { s, fx };
}

await test("saves made in V1's chapter 2 resume at the ride west with the mare lent, the six's kills not kept", () => {
  const got: string[] = [];
  for (const id of ['start-mq_wolves', 'mid-kill']) {
    const { s, fx } = fixture(id);
    const { L } = logic(s);
    assert.ok(L.load(), id);
    const p = L.progress('mq_wolves')!;
    assert.equal(p.step, STEPS_REMADE.mq_wolves.to[fx.step]);
    assert.equal(p.step, 0, id);
    assert.deepEqual(p.counts.filter(Boolean), [], 'no kills carried into the new steps');
    assert.ok(mareLent(L), 'the mare lent, to ride west on');
    assert.equal(openingBeat(L), 'west');
    got.push(`${id} ${fx.step} (${fx.counts.join(',')})>0`);
  }
  return got.join(', ');
});

await test('a save past chapter 2 is untouched: its chapter and step, no mare lent', () => {
  const { s, fx } = fixture('start-mq_horse');
  const { L } = logic(s);
  assert.ok(L.load());
  assert.equal(L.questState('mq_wolves'), 'done');
  assert.equal(L.progress('mq_horse')!.step, fx.step);
  assert.ok(!mareLent(L));
  assert.equal(openingBeat(L), '');
});

console.log(`\n${passed} passed`);
