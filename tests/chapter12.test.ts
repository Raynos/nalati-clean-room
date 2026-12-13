// Chapter 12, Tengri's Table (order 7.7). Proved here under node:
//   - the chain: it follows chapter 11 and chapter 13 follows it; the move down opens it, his first is on the way,
//     Kozhakhmet's lines, the Table, the Walker from the saddle, and Sarybai's "They were already broken." at its end;
//   - the elder asks the way over the river, once, and the move is begun by the crossing told; when the camp is in
//     the step is done (a staged move, or one kept done in the save); the beats are said in order;
//   - the Storm Walker on the real Encounters: a node bot wins it by passes alone (a gallop in under him between the
//     strokes, out the far side, wheel, again), every stroke of his that reaches the rider was shown on the ground
//     before it fell, and blows struck at a stand only glance;
//   - saves: one at V1's first step plays the move; one on the Table or past it has it behind it, and his first;
//   - every fixture kept loads and plays on to the end.
// Run: node tests/chapter12.test.ts

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Emitter } from '../src/core/events.ts';
import type { Actor } from '../src/game/ai/types.ts';
import type { GameEvents, TimePhase } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { GOLD_QUEST, VERSE_QUEST } from '../src/game/data/quests-chapters.ts';
import { type Logic, SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import type { EncounterHost, LiveTelegraph, PlayerHit } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';
import { FIRSTS, learned } from '../src/play/firsts.ts';
import { TABLE, Table, WALKER, crossingOf, moveWant, walkerBlow } from '../src/play/table.ts';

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

function logic(storage = new MemStorage()) {
  const bus = new Emitter<GameEvents>();
  const pos = { x: 0, y: 0, z: 0 };
  const L = createLogic(bus, { phase: () => 'night', playerPos: () => pos, isMounted: () => true }, storage, { seed: 5 });
  return { L, bus, pos };
}

function saveOf(state: object): MemStorage {
  const s = new MemStorage();
  s.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state }));
  return s;
}

const Q = DATA.quests[TABLE.quest];
const said = (step: number) => (Q.steps[step].outro ?? []).map((l) => l.text).join(' ');
const shape = (s: (typeof Q.steps)[number]): string => {
  const o = s.objectives[0];
  return o.type === 'flag' ? o.flag : o.type === 'talk' ? 'talk ' + o.npc : o.type === 'reach' ? 'reach ' + o.poi : o.type === 'kill' ? 'kill ' + o.enemy : o.type;
};

/** Chapter 12 taken up as chapter 11 ends, from a new game. */
function atChapter(): { L: Logic; bus: Emitter<GameEvents> } {
  const { L, bus } = logic();
  L.reset();
  for (let n = 0; n < 1500 && L.questState(TABLE.quest) !== 'active'; n++) L.debugStep();
  assert.equal(L.questState(TABLE.quest), 'active', 'chapter 12 is taken up after chapter 11');
  return { L, bus };
}

test('it follows chapter 11 and chapter 13 follows it: the move down, Kozhakhmet, the Table, the Walker, the Heart', () => {
  const main = DATA.mainOrder;
  assert.equal(main.indexOf(TABLE.quest), main.indexOf(VERSE_QUEST) + 1, 'after chapter 11');
  assert.equal(main.indexOf(GOLD_QUEST), main.indexOf(TABLE.quest) + 1, 'before chapter 13');
  assert.deepEqual(Q.steps.map(shape), ['talk elder', TABLE.down, 'talk horsemaster', 'reach storm_ground', 'kill storm_walker', 'talk elder']);
  assert.ok(said(0).includes('The bridge is slow') && said(0).includes('The ford is quick'), 'the elder asks the way');
  assert.ok(said(1).includes('Ride back up to him, and go alone'), 'he sends you back up alone');
  assert.ok(said(2).includes('Ride in, strike, ride away'), 'Kozhakhmet\'s lines, as V1');
  assert.ok(said(5).includes('They were already broken'), 'Sarybai, in V1\'s lines');
  const k = Q.steps[4].objectives[0];
  assert.ok(k.type === 'kill' && k.mounted, 'the Walker from the saddle');
  const f = FIRSTS.find((x) => x.id === 'thunder')!;
  assert.equal(f.step, TABLE.ask, 'his first, on the move down');
  assert.ok(Q.steps[TABLE.ask].setOnDone?.includes('first:thunder') && !Q.steps[4].setOnDone?.includes('first:thunder'));
});

test('the elder asks the way over the river, once; the move is begun by it; in at the road camp, the step is done', () => {
  const { L } = atChapter();
  const T = new Table(L);
  const beats: string[] = [];
  T.onEvent = (e) => beats.push(e);
  T.update();
  assert.equal(L.progress(TABLE.quest)!.step, 0);
  const choices = (r: ReturnType<Logic['talk']> | null) => (r ? r.options.filter((o) => o.kind === 'choice').map((o) => o.id) : []);
  assert.deepEqual(choices(L.talk('shepherd')), [], 'only the elder asks');
  const first = L.talk('elder');
  assert.equal(L.progress(TABLE.quest)!.step, TABLE.ask, 'the talk is the first step');
  assert.ok(first.lines.some((l) => l.text === 'You have the young eyes. Which way?'), 'he asks');
  assert.deepEqual(choices(first), ['via:bridge', 'via:ford'], 'and offers both, in the same talk');
  T.update();
  assert.equal(moveWant(L, null), null, 'no move until the way is told');
  assert.equal(L.choose('elder', 'via:ford'), null, 'told, the talk closes');
  assert.equal(crossingOf(L), 'ford');
  assert.deepEqual(choices(L.talk('elder')), [], 'and he does not ask again');
  T.update();
  assert.deepEqual(moveWant(L, null), { start: 'ford' }, 'the game begins the move by the ford');
  assert.equal(moveWant(L, 'load'), null, 'loading');
  assert.equal(moveWant(L, 'road'), null, 'on the road');
  assert.ok(!learned(L, 'thunder'), 'green at thunder on the way');
  assert.equal(moveWant(L, 'done'), 'done', 'in at the road camp');
  L.setFlag(TABLE.down);
  assert.equal(L.progress(TABLE.quest)!.step, 2, 'the step is done');
  assert.ok(learned(L, 'thunder'), 'and he has his first');
  assert.equal(moveWant(L, 'done'), null, 'once');
  T.update();
  L.talk('horsemaster');
  T.update();
  for (let n = 0; n < 3 && L.questState(TABLE.quest) === 'active'; n++) {
    L.debugStep(TABLE.quest);
    T.update();
  }
  assert.equal(L.questState(TABLE.quest), 'done');
  assert.equal(L.questState(GOLD_QUEST), 'active', 'chapter 13 is taken up as chapter 12 ends');
  assert.deepEqual(beats, ['storm', 'move', 'crossing', 'alone', 'table', 'walker', 'heart', 'done']);
  return beats.join(' > ');
});

test('a move kept done in the save finishes the step on load (a reload at the road camp)', () => {
  const { L } = atChapter();
  L.talk('elder');
  L.choose('elder', 'via:bridge');
  L.setBlob('move', { v: 1, move: 'down', via: 'bridge', phase: 'road' });
  assert.equal(moveWant(L, null), null, 'kept mid-move: it resumes from its blob (Game: startMove({ kept }))');
  L.setBlob('move', { v: 1, move: 'down', via: 'bridge', phase: 'done' });
  assert.equal(moveWant(L, null), 'done');
});

// ------------------------------------------------------------------ the Storm Walker on the real Encounters

const DT = 1 / 60;
const QUIET = { x: 2000, z: 2000 };

class Host implements EncounterHost {
  hits: Array<PlayerHit & { t: number; x: number; z: number }> = [];
  tels: Array<{ tel: LiveTelegraph; t: number; x: number; z: number; yaw: number; size: number; width: number; shape: string }> = [];
  now = 0;
  px = 0;
  pz = 0;
  heightAt(): number { return 0; }
  blocked(): boolean { return false; }
  roomAnchor(): null { return null; }
  storm(): number { return 1; }
  hitPlayer(h: PlayerHit): boolean {
    this.hits.push({ ...h, t: this.now, x: this.px, z: this.pz });
    return true;
  }
  onTelegraph(t: LiveTelegraph): void {
    this.tels.push({ tel: t, t: this.now, x: t.x, z: t.z, yaw: t.yaw, size: t.size, width: t.width, shape: t.shape });
  }
}

interface Fight { dealt: number; near: number; killed: boolean; secs: number; passes: number; under: number; blows: number; hits: number; shown: number; unshown: string[]; hp: number; maxHp: number }

/**
 * The rider against the Walker on flat ground (the Table is level). `passes`: the node bot rides passes at a gallop,
 * strikes only once under him, carries on out the far side to 30 m and wheels, and turns off a line a stroke shown on
 * the ground is about to fall on. Not `passes`: he sits his horse at a stand beside him and strikes.
 */
function fight(passes: boolean, secs: number, dodge = true): Fight {
  const bus = new Emitter<GameEvents>();
  const ph: { p: TimePhase } = { p: 'day' };
  const host = new Host();
  let enc!: Encounters;
  // the rider as chapter 12 finds him: level 14, the Damascened Sabre (chapter 10's lance would be quicker)
  const L = createLogic(bus, { phase: () => ph.p, playerPos: () => enc.player, isMounted: () => enc.player.mounted },
    saveOf({ level: 14, gear: { melee: 'sabre_damask', coat: 'coat_felt', boots: 'boots_felt' }, flags: ['unlock:horse'] }), { seed: 7 });
  assert.ok(L.load());
  enc = new Encounters(L, bus, null, host, { seed: 7 });
  const p = enc.player;
  Object.assign(p, { x: QUIET.x + 45, z: QUIET.z, y: 0, mounted: true, alive: true });
  const w = enc.spawn('storm_walker', QUIET.x, QUIET.z, { group: 't_walker' })! as Actor;
  w.mem.provoked = 1;
  let yaw = Math.atan2(w.x - p.x, w.z - p.z), speed = 0, out = 0, cool = 0, t = 0;
  const o: Fight = { dealt: 0, near: 0, killed: false, secs: 0, passes: 0, under: 0, blows: 0, hits: 0, shown: 0, unshown: [], hp: 0, maxHp: w.maxHp };
  for (; t < secs && w.alive; t += DT) {
    host.now = t;
    const dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz);
    let want = yaw, sp = passes ? 14.5 : 0;
    if (passes) {
      if (out > 0) {
        out -= DT;
        if (d > 30) out = 0;
      } else {
        const lead = Math.min(0.8, d / 16);
        want = Math.atan2(w.x + w.vx * lead - p.x, w.z + w.vz * lead - p.z);
        if (d < 1.5 || (d < 6 && Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - yaw), Math.cos(Math.atan2(dx, dz) - yaw))) > 1.4)) {
          o.passes++;
          out = 2.6;
          want = yaw;
        }
      }
      // a stroke shown on the line ahead: off it
      for (const tl of dodge ? enc.telegraphs : []) {
        if (tl.actor !== w) continue;
        const left = tl.dur - tl.t;
        const ax = p.x + Math.sin(yaw) * sp * left, az = p.z + Math.cos(yaw) * sp * left;
        const inCone = tl.shape !== 'cone' || Math.abs(Math.atan2(Math.sin(Math.atan2(ax - tl.x, az - tl.z) - tl.yaw), Math.cos(Math.atan2(ax - tl.x, az - tl.z) - tl.yaw))) < tl.width / 2 + 0.3;
        if (Math.hypot(ax - tl.x, az - tl.z) < tl.size + 1.5 && inCone) {
          const side = (ax - tl.x) * Math.cos(yaw) - (az - tl.z) * Math.sin(yaw) >= 0 ? 1 : -1;
          want = yaw + side * 1.0;
          break;
        }
      }
      const turn = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
      yaw += Math.sign(turn) * Math.min(Math.abs(turn), 1.4 * DT);
    } else {
      // at a stand at his side, keeping to it as he walks his round
      p.x = w.x - 4;
      p.z = w.z;
      yaw = Math.PI / 2;
    }
    speed += (sp - speed) * Math.min(1, 2 * DT);
    p.vx = Math.sin(yaw) * speed;
    p.vz = Math.cos(yaw) * speed;
    p.x += p.vx * DT;
    p.z += p.vz * DT;
    p.yaw = yaw;
    p.speed = speed;
    host.px = p.x;
    host.pz = p.z;
    // the blow: a sabre's cut from the saddle, to the side he is on; at a pass only once under him
    cool -= DT;
    const reach = passes ? d <= WALKER.under : d < 7;
    if (cool <= 0 && reach) {
      cool = 0.45;
      const bearing = Math.atan2(dx, dz);
      const gallop = Math.min(1, speed / 14.8);
      const before = w.hp;
      enc.melee({ x: p.x, y: 0, z: p.z, yaw: bearing, range: 3.2, arc: 2.4, hit: { weaponClass: 'sabre', power: 1, mounted: true, gallop }, force: 0.6 });
      o.blows++;
      o.dealt += before - w.hp;
      if (w.hp < before && d <= WALKER.under) o.under++;
    }
    enc.update(DT, t, ph.p);
  }
  o.killed = !w.alive;
  o.secs = t;
  o.hp = w.hp;
  // every stroke of his that reached the rider was shown first where it fell, at least half a second before
  for (const h of host.hits.filter((x) => x.from === w)) {
    o.hits++;
    const shown = host.tels.some((s) => {
      if (s.t > h.t - 0.5 || s.t < h.t - 4) return false;
      const dd = Math.hypot(h.x - s.x, h.z - s.z);
      if (s.shape === 'circle') return dd < s.size + 1.5;
      const ang = Math.abs(Math.atan2(Math.sin(Math.atan2(h.x - s.x, h.z - s.z) - s.yaw), Math.cos(Math.atan2(h.x - s.x, h.z - s.z) - s.yaw)));
      return dd < s.size + 1.5 && ang < s.width / 2 + 0.4;
    });
    if (shown) o.shown++;
    else o.unshown.push(`${h.kind} at ${h.t.toFixed(1)} s`);
  }
  return o;
}

test('only a pass tells on the Walker: a blow at a stand or on foot glances, and one under him tells most', () => {
  assert.equal(walkerBlow(false, 0, 2), WALKER.glance, 'on foot');
  assert.equal(walkerBlow(true, 0.1, 2), WALKER.glance, 'at a stand');
  assert.equal(walkerBlow(true, 0.9, 5), 1, 'a pass beside him');
  assert.equal(walkerBlow(true, 0.9, 2), WALKER.underMul, 'a pass under him');
});

test('a bot wins it by passes alone, in under him between the strokes, and turned off each stroke shown ahead', () => {
  const o = fight(true, 600);
  assert.ok(o.killed, `the Walker brought down (${Math.round(o.hp)}/${o.maxHp} left after ${o.secs.toFixed(0)} s, ${o.passes} passes)`);
  assert.ok(o.under >= o.blows - 2, `the blows were struck under him (${o.under} of ${o.blows})`);
  assert.deepEqual(o.unshown, [], 'no stroke fell on him unshown');
  return `${o.secs.toFixed(0)} s, ${o.passes} passes, ${o.under} blows under him, ${o.hits} strokes reached him`;
});

test('every stroke of his is shown on the ground before it falls: riding passes blind to them, each that reached him was shown', () => {
  const o = fight(true, 240, false);
  assert.ok(o.hits > 0, 'riding blind, strokes reach him');
  assert.deepEqual(o.unshown, [], 'and each was shown where it fell, half a second or more before');
  return `${o.hits} strokes reached him in ${o.secs.toFixed(0)} s, ${o.shown} shown first`;
});

test('struck at a stand from the saddle, a blow hardly tells: he is won by passes', () => {
  const pass = fight(true, 600);
  const stand = fight(false, pass.secs);
  const per = (f: Fight) => f.dealt / Math.max(1, f.blows);
  assert.ok(!stand.killed, 'at a stand, he stands');
  assert.ok(per(stand) < per(pass) * 0.2, `a blow at a stand tells a fifth or less of one in a pass (${per(stand).toFixed(0)} against ${per(pass).toFixed(0)})`);
  return `${per(stand).toFixed(0)} a blow at a stand, ${per(pass).toFixed(0)} in a pass; ${((stand.dealt / stand.maxHp) * 100).toFixed(0)}% of him in ${stand.blows} blows at a stand`;
});

// ------------------------------------------------------------------ saves

test('saves: at V1\'s first step it plays the move; on the Table or past it, the move is behind it and his first', () => {
  const main = DATA.mainOrder;
  const upTo = main.slice(0, main.indexOf(TABLE.quest));
  const load = (step: number, extra: string[] = []) => {
    const quests: Record<string, object> = Object.fromEntries(upTo.map((q) => [q, { id: q, step: 0, counts: [], done: true }]));
    quests[TABLE.quest] = { id: TABLE.quest, step, counts: [0], done: false };
    const state = { level: 14, completions: Object.fromEntries(upTo.map((q) => [q, 1])), quests, flags: ['unlock:bow', 'unlock:horse', 'unlock:eagle', ...extra] };
    const { L } = logic(saveOf(state));
    assert.ok(L.load());
    return L;
  };
  const kozha = load(0);
  assert.equal(kozha.progress(TABLE.quest)!.step, 0, 'V1\'s Kozhakhmet: the move down comes first');
  assert.ok(!learned(kozha, 'thunder'));
  for (const [v1, v2] of [[1, 3], [2, 4], [3, 5]]) {
    const L = load(v1, v1 >= 2 ? ['storm:summon'] : []);
    assert.equal(L.progress(TABLE.quest)!.step, v2, `V1's step ${v1} is ${v2}`);
    assert.ok(L.hasFlag(TABLE.down) && learned(L, 'thunder'), 'the move behind it, and his first');
  }
  // a save made since keeps its step
  const since = load(2, ['steps:mq_storm:7.7']);
  assert.equal(since.progress(TABLE.quest)!.step, 2, 'a V2 save is not moved');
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
