// Chapter 11, The Verse No One Sings (order 7.3). Proved here under node:
//   - the chain: it follows chapter 10 and chapter 12 follows it, Saule's line to Tengri's Table at its end;
//   - a node bot plays its beats on src/play/verse.ts: nightfall, Saule across the valley with the Host's outriders
//     met before they reach her, the climb, the verse read (the journal gains it), and back to her to hear it sung;
//   - left to the outriders she is thrown, and the escort starts again from the fire;
//   - the climb behind the Veil, the REAL Player in the real solid world on the game's stick: the first hold of each
//     reach is taken only in a gust, and he climbs to the top with the water parting now and then;
//   - saves: one past chapter 10 in V1 (in chapter 12 or after) has it behind it, read and sung; one with chapter 10
//     done takes it up; one in chapter 10 comes to it;
//   - every fixture kept loads and plays on to the end.
// Run: node tests/chapter11.test.ts

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { Player } from '../src/actors/player.ts';
import { Emitter } from '../src/core/events.ts';
import { QUALITIES } from '../src/core/engine.ts';
import { WindField } from '../src/core/wind.ts';
import { type ClimbRoute, WATER, lipAt, wayUp } from '../src/game/climb.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { VEIL, climbRoutes } from '../src/game/data/climbs.ts';
import { DATA } from '../src/game/data/index.ts';
import { SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import { Climbing } from '../src/play/climbing.ts';
import { Song } from '../src/play/song.ts';
import { CUT_VERSE, VERSE, VERSE_QUEST, Verse, type VerseRider } from '../src/play/verse.ts';
import { buildWorld } from './world-fixture.ts';
import { WARD } from '../src/game/ai/brains.ts';
import type { EncounterHost } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';

let passed = 0;
function test(name: string, fn: () => string | void): void {
  WATER.parted = true;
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

const Q = DATA.quests[VERSE_QUEST];
const TABLE_LINE = 'Go up to Tengri\'s Table';

test('it follows chapter 10, chapter 12 follows it, and Saule sends you to Tengri\'s Table at its end', () => {
  const main = DATA.mainOrder;
  assert.equal(main.indexOf(VERSE_QUEST), main.indexOf('mq_riders') + 1, 'after chapter 10');
  assert.equal(main.indexOf('mq_storm'), main.indexOf(VERSE_QUEST) + 1, 'before chapter 12');
  assert.equal(Q.title, 'The Verse No One Sings');
  assert.ok(!Q.giver, 'no giver: it is taken up as chapter 10 ends');
  assert.deepEqual(DATA.quests.mq_storm.requires, [VERSE_QUEST]);
  const said = (id: string) => DATA.quests[id].steps.flatMap((s) => s.outro ?? []).map((l) => l.text).join(' ');
  assert.ok(said(VERSE_QUEST).includes(TABLE_LINE), 'her line to the Table is at its end');
  assert.ok(!said('mq_riders').includes(TABLE_LINE), 'and no longer at chapter 10\'s');
  assert.deepEqual(Q.steps.map((s) => s.objectives[0].type === 'flag' ? s.objectives[0].flag : s.objectives[0].type), ['phase', 'verse:across', 'climb:veil', 'verse:read', 'verse:sung']);
});

const DT = 0.1;

/** Outriders as the node bot meets them: they ride at Saule, and one the rider passes within 3 m of falls. */
interface Toy { x: number; z: number; alive: boolean }

function escort(meet: boolean): { L: ReturnType<typeof logic>['L']; V: Verse; events: string[]; secs: number; r: VerseRider; song: Song } {
  const { L, bus } = logic();
  L.reset();
  const song = new Song(L, bus);
  for (let n = 0; n < 1500 && L.questState(VERSE_QUEST) !== 'active'; n++) L.debugStep();
  assert.equal(L.questState(VERSE_QUEST), 'active', 'chapter 11 is taken up after chapter 10');
  const V = new Verse(L);
  const events: string[] = [];
  let toys: Toy[] = [];
  V.onEvent = (e) => {
    events.push(e);
    if (e === 'outriders') toys = V.outriderSpots().map((p) => ({ ...p, alive: true }));
    if (e === 'thrown' || e === 'across') toys = [];
  };
  const r: VerseRider = { x: 0, y: 0, z: 0, mounted: true };
  const S = V.saule;
  V.update(DT, r, { outriders: [], gust: 0 });
  // nightfall (phase is night here): the escort begins
  for (let i = 0; i < 20 && V.beat !== 'escort'; i++) V.update(DT, r, { outriders: [], gust: 0 });
  assert.equal(V.beat, 'escort');
  assert.ok(S.shown && V.waiting, 'she waits by the fire');
  Object.assign(r, { x: S.x + 30, z: S.z });
  let t = 0;
  for (; t < 400 && V.beat === 'escort' && !events.includes('thrown'); t += DT) {
    // the rider: to her first; then on to the Veil at a canter she can keep, turning on any outrider near her
    const foe = meet ? toys.filter((o) => o.alive).sort((a, b) => Math.hypot(a.x - S.x, a.z - S.z) - Math.hypot(b.x - S.x, b.z - S.z))[0] : undefined;
    const goal = V.waiting ? S : foe && Math.hypot(foe.x - S.x, foe.z - S.z) < 40 ? foe : Math.hypot(r.x - S.x, r.z - S.z) > 9 ? S : VERSE.veil;
    const dx = goal.x - r.x;
    const dz = goal.z - r.z;
    const d = Math.hypot(dx, dz) || 1;
    const sp = goal === foe ? 13 : 9;
    r.x += (dx / d) * Math.min(d, sp * DT);
    r.z += (dz / d) * Math.min(d, sp * DT);
    for (const o of toys) {
      if (!o.alive) continue;
      if (Math.hypot(o.x - r.x, o.z - r.z) < 3) o.alive = false;
      const ox = S.x - o.x;
      const oz = S.z - o.z;
      const od = Math.hypot(ox, oz) || 1;
      o.x += (ox / od) * Math.min(od, 7 * DT);
      o.z += (oz / od) * Math.min(od, 7 * DT);
    }
    V.update(DT, r, { outriders: toys.filter((o) => o.alive), gust: 0 });
  }
  return { L, V, events, secs: t, r, song };
}

test('a bot plays its beats: nightfall, Saule across with the outriders met, the climb, the verse read, and sung', () => {
  const { L, V, events, secs, r, song } = escort(true);
  const step = () => L.progress(VERSE_QUEST)?.step;
  assert.equal(step(), 2, `she is across (${events.join(' ')})`);
  for (const e of ['escort', 'setoff', 'outriders', 'across']) assert.ok(events.includes(e), `the escort has ${e}`);
  assert.ok(!events.includes('thrown'), 'met before they reach her');
  V.update(DT, r, { outriders: [], gust: 0 });
  assert.equal(V.beat, 'climb');
  assert.ok(!V.saule.mounted && Math.hypot(V.saule.x - VERSE.foot.x, V.saule.z - VERSE.foot.z) < 0.1, 'she waits on foot by the pool');
  // the climb is the real one (below); its flag set as the climb sets it
  L.setFlag('climb:veil');
  V.update(DT, r, { outriders: [], gust: 0 });
  assert.equal(V.beat, 'read');
  // at the stone on foot: read in two seconds; not from the saddle, not from below
  Object.assign(r, { x: VERSE.read.x, y: VERSE.read.y + 1, z: VERSE.read.z, mounted: true });
  for (let i = 0; i < 40; i++) V.update(DT, r, { outriders: [], gust: 0 });
  assert.equal(V.beat, 'read', 'not read from the saddle');
  r.mounted = false;
  for (let i = 0; i < 40 && V.beat === 'read'; i++) V.update(DT, r, { outriders: [], gust: 0 });
  assert.equal(V.beat, 'sing', 'read on foot at the stone');
  const verse = song.lines.filter((l) => l.ch === 11).map((l) => l.text);
  assert.deepEqual(verse, [...CUT_VERSE], 'the journal has the cut verse, in chapter 11');
  // back down to her
  Object.assign(r, { x: VERSE.foot.x + 3, y: 46, z: VERSE.foot.z + 3 });
  V.update(DT, r, { outriders: [], gust: 0 });
  assert.equal(L.questState(VERSE_QUEST), 'done', 'she sings it');
  assert.equal(L.questState('mq_storm'), 'active', 'and chapter 12 follows');
  return `across in ${secs.toFixed(0)} s, ${events.join(' > ')}`;
});

test('left to the outriders she is thrown, and the escort starts again from the fire', () => {
  const { L, V, events } = escort(false);
  assert.ok(events.includes('thrown'), `thrown (${events.join(' ')})`);
  assert.equal(L.progress(VERSE_QUEST)?.step, 1, 'still the escort');
  assert.ok(V.waiting && V.progress === 0 && !V.outridersOut, 'begun again: she waits by the fire');
});

// ------------------------------------------------------------------ the climb behind the Veil, in the real world

const W = await buildWorld('high');
const engine = { quality: QUALITIES.high, castShadow() {}, scene: { add() {}, remove() {} } } as any;
const input: any = { moveX: 0, moveY: 0, blocked: false, pressed: new Set<string>(), down: new Set<string>(),
  hit(b: string) { return this.pressed.has(b); }, held(b: string) { return this.down.has(b); } };
const rig: any = { yaw: 0, view: 0, fp: 0, pitch: -0.1, wantAim: false, wantFirst: false, cine: null, cam: { aspect: 16 / 9 },
  get bodyYaw() { return this.yaw + Math.PI; },
  aimDir(v: any) { v.x = -Math.sin(this.yaw); v.y = 0; v.z = -Math.cos(this.yaw); return v; },
  forward(v: any) { v.x = -Math.sin(this.yaw); v.y = 0; v.z = -Math.cos(this.yaw); return v; } };
void THREE;
const routes: ClimbRoute[] = climbRoutes((x, z) => W.zone.heightAt(x, z));
const VR = routes.find((r) => r.id === 'veil')!;
const player = new Player(engine, W.physics, 'coat_blue', { tall: () => 0, water: (x, z) => W.water(x, z) });
player.setGear({ melee: { cls: 'sabre', look: 'sabre_iron' }, ranged: { cls: 'bow', look: 'bow_horn' } } as any);

function climbVeil(gust: (t: number) => boolean, secs: number): { topped: boolean; ledges: string[]; waits: number; shutGrabs: number; t: number } {
  const flags = new Set<string>();
  const climbing = new Climbing(player, routes, { setFlag: (f) => flags.add(f), hasFlag: (f) => flags.has(f), banner: () => {} }, W.physics, null);
  player.climb = climbing;
  const F = VR.foot;
  player.teleport(F.x, W.ground(F.x, F.z) + 0.05, F.z, F.yaw);
  Object.assign(player, { hp: player.maxHp, stamina: player.maxStamina, alive: true });
  const c = climbing.climber;
  const o = { topped: false, ledges: [] as string[], waits: 0, shutGrabs: 0, t: 0 };
  const first = VR.ledges[0];
  for (let i = 0; i < secs * 60; i++) {
    const t = i / 60;
    WATER.parted = gust(t);
    input.moveX = input.moveY = 0;
    input.pressed.clear();
    if (c.on && c.mode === 'hang' && c.hold) {
      const w = wayUp(c.hold);
      const p = lipAt(c.hold.ledge, c.hold.s);
      const along = Math.cos(rig.yaw) * p.tx - Math.sin(rig.yaw) * p.tz;
      input.moveX = w.side * (along < 0 ? -1 : 1);
      input.moveY = w.up;
      if (w.jump) input.pressed.add('jump');
      if (!w.jump && !w.side && !w.up) o.waits++;
    } else if (!c.on && !o.ledges.length) {
      // walk in under the first hold and spring at it (only in a gust: it is under the water)
      const tx = (first.kind === 'line' ? (first.ax + first.bx) / 2 : 0);
      const tz = (first.kind === 'line' ? (first.az + first.bz) / 2 : 0) + 0.5;
      const dx = tx - player.pos.x;
      const dz = tz - player.pos.z;
      const d = Math.hypot(dx, dz);
      rig.yaw = Math.atan2(-dx, -dz);
      if (d > 0.3) input.moveY = 1;
      if (player.body.grounded && d < 0.9) {
        if (WATER.parted) input.pressed.add('jump');
        else {
          // shut: no prompt and the button does nothing, where parted the prompt springs him up to it
          input.pressed.add('interact');
          if (climbing.prompt() === '') {
            WATER.parted = true;
            if (climbing.prompt() === 'Climb') o.shutGrabs++;
            WATER.parted = false;
          }
        }
      }
    }
    W.physics.step(1 / 60);
    player.update(1 / 60, input, rig);
    climbing.update(1 / 60, rig);
    if (c.hold && o.ledges[o.ledges.length - 1] !== c.hold.ledge.id) o.ledges.push(c.hold.ledge.id);
    if (c.event === 'top') o.topped = true;
    if (o.topped && player.body.grounded) {
      o.t = t;
      break;
    }
  }
  return o;
}

test('the first hold of each reach behind the Veil is taken only while a gust parts the water', () => {
  const gusts = VR.ledges.filter((L) => L.gust).map((L) => L.id);
  assert.equal(gusts.length, 3, 'three reaches');
  assert.equal(gusts[0], VR.ledges[0].id, 'the first hold is under the water');
  // shut: he cannot take the first hold however long he stands under it
  const shut = climbVeil(() => false, 12);
  assert.equal(shut.ledges.length, 0, `nothing taken with the water shut (${shut.ledges.join(' ')})`);
  assert.ok(shut.shutGrabs > 0, 'he stood where, parted, he would take it');
  return `under the water: ${gusts.join(', ')}`;
});

test('the real rider climbs behind the Veil to the top, waiting on the hold below each reach for a gust', () => {
  // a gust parts the water for 1.5 s in every 6
  const o = climbVeil((t) => t % 6 > 4.5, 180);
  assert.ok(o.topped, `he reaches the top (${o.ledges.join(' > ')})`);
  assert.deepEqual(o.ledges, VR.ledges.map((L) => L.id), 'every hold in order');
  assert.ok(o.waits > 30, 'he hung and waited for the water to part');
  const T = VR.top;
  assert.ok(Math.hypot(player.pos.x - T.x, player.pos.z - T.z) <= T.r + 0.6 && Math.abs(player.pos.y - T.y) < 0.6, `he stands on the shelf (${player.pos.x.toFixed(2)}, ${player.pos.y.toFixed(2)}, ${player.pos.z.toFixed(2)})`);
  assert.ok(Math.hypot(player.pos.x - VERSE.read.x, player.pos.z - VERSE.read.z) < VERSE.read.r + 1 && player.pos.y > VERSE.read.y, 'within a step of the verse stone');
  return `${o.t.toFixed(1)} s, ${o.ledges.length} holds, ${(o.waits / 60).toFixed(1)} s waiting`;
});

test('in the valley\'s wind the water parts every quarter minute or so, for long enough to take a hold', () => {
  const F = new WindField();
  const out: string[] = [];
  for (const angle of [0, Math.PI / 2, Math.PI, 4]) {
    let gaps = 0, gap = 0, worst = 0, runs = 0, run = 0, shortest = 1e9;
    for (let t = 0; t < 600; t += 0.05) {
      F.set(angle, 3, 0.8, t);
      if (F.gust(VERSE.veil.x, VERSE.veil.z) >= VERSE.gust) {
        if (gap) { gaps++; worst = Math.max(worst, gap); }
        gap = 0;
        run += 0.05;
      } else {
        if (run) { runs++; shortest = Math.min(shortest, run); }
        run = 0;
        gap += 0.05;
      }
    }
    assert.ok(runs >= 25, `at least 25 gusts in ten minutes (${runs})`);
    assert.ok(worst < 40, `never shut for 40 s (${worst.toFixed(0)} s)`);
    out.push(`${runs} gusts, longest shut ${worst.toFixed(0)} s`);
  }
  return out.join('; ');
});

test('the outriders ride for Saule, not only for you; one you strike turns on you a while, then goes for her again', () => {
  const bus = new Emitter<GameEvents>();
  const L = createLogic(bus, { phase: () => 'night', playerPos: () => enc.player, isMounted: () => true }, new MemStorage(), { seed: 4 });
  const host: EncounterHost = { heightAt: () => 0, blocked: () => false, roomAnchor: () => null, storm: () => 0, hitPlayer: () => true };
  const enc: Encounters = new Encounters(L, bus, null, host, { seed: 4 });
  // (flat ground inside the fight's zone: past FIGHT_EDGE, src/game/ai/common.ts, his marks are held at its edge)
  const Q0 = { x: 0, z: 100 };
  Object.assign(enc.player, { x: Q0.x - 40, z: Q0.z, y: 0, mounted: true, alive: true });
  // Saule 40 m the other way, riding on east at a canter
  Object.assign(WARD, { on: true, x: Q0.x + 40, z: Q0.z, vx: 0, vz: 0, mounted: true });
  const o = enc.spawn(VERSE.outriders.enemy, Q0.x, Q0.z + 20, { group: VERSE.outriders.group })!;
  o.mem.provoked = 1;
  o.mem.ward = 1;
  const toSaule = () => Math.hypot(o.x - WARD.x, o.z - WARD.z);
  const toYou = () => Math.hypot(o.x - enc.player.x, o.z - enc.player.z);
  let t = 0, reached = -1;
  for (; t < 20 && reached < 0; t += 1 / 60) {
    enc.update(1 / 60, t, 'night');
    if (toSaule() < VERSE.reach) reached = t;
  }
  assert.ok(reached >= 0, `he rides to her (${toSaule().toFixed(1)} m off her, ${toYou().toFixed(1)} m off you)`);
  // struck by you as he rides on past her, he turns on you
  for (let k = 0; k < 90; k++, t += 1 / 60) enc.update(1 / 60, t, 'night');
  Object.assign(enc.player, { x: o.x - 30, z: o.z });
  enc.damage(o, 1, 'sabre', enc.player.x, enc.player.z, 0.3);
  const d0 = toYou();
  let closest = d0;
  for (let k = 0; k < 60 * WARD.turn; k++, t += 1 / 60) {
    enc.update(1 / 60, t, 'night');
    closest = Math.min(closest, toYou());
  }
  assert.ok(closest < 10, `struck, he comes at you (${d0.toFixed(0)} m, then as near as ${closest.toFixed(1)} m)`);
  // and when it is over, back for her: he rides at her as he rode at you, as near as he passes (he gallops past at
  // 3.4 to 10 m, by the seed; asking 3.5 m of the moment the time ran out passed on 3 seeds in 10, and on seed 4 only
  // while the field's stones drew from the same stream: the swarm-faults lane, 2026-12-15)
  let back = Infinity, youThen = Infinity;
  for (let k = 0; k < 60 * (WARD.turn + 4) && back > VERSE.reach; k++, t += 1 / 60) {
    enc.update(1 / 60, t, 'night');
    if (toSaule() < back) {
      back = toSaule();
      youThen = toYou();
    }
  }
  assert.ok(back < 10 && back < youThen, `then back for her (as near as ${back.toFixed(1)} m to her, ${youThen.toFixed(1)} m from you)`);
  WARD.on = false;
  return `at her in ${reached.toFixed(1)} s`;
});

test('saves: past chapter 10 in V1 it is behind you, read and sung; with chapter 10 done it is taken up; in chapter 10 it comes next', () => {
  const main = DATA.mainOrder;
  const upTo = (id: string) => main.slice(0, main.indexOf(id)).filter((q) => q !== VERSE_QUEST);
  const load = (done: string[], active: string | null) => {
    const quests: Record<string, object> = Object.fromEntries(done.map((q) => [q, { id: q, step: 0, counts: [], done: true }]));
    if (active) quests[active] = { id: active, step: 0, counts: [], done: false };
    const state = { level: 11, completions: Object.fromEntries(done.map((q) => [q, 1])), quests, flags: ['unlock:bow', 'unlock:horse', 'unlock:eagle'] };
    const { L } = logic(saveOf(state));
    assert.ok(L.load());
    return L;
  };
  const storm = load(upTo('mq_storm'), 'mq_storm');
  assert.equal(storm.questState(VERSE_QUEST), 'done', 'a V1 save in chapter 12 has it behind it');
  for (const f of ['verse:across', 'climb:veil', 'verse:read', 'verse:sung']) assert.ok(storm.hasFlag(f), f);
  assert.equal(storm.questState('mq_storm'), 'active', 'and is still in chapter 12');
  const later = load(upTo('mq_khan'), 'mq_khan');
  assert.equal(later.questState(VERSE_QUEST), 'done', 'a save at the end has it behind it');
  const riders = load(upTo('mq_storm'), null);
  assert.equal(riders.questState(VERSE_QUEST), 'active', 'chapter 10 done: it is taken up');
  assert.ok(riders.progress(VERSE_QUEST)!.step <= 1, 'at its start (it is night here, so nightfall may be past)');
  assert.ok(riders.questState('mq_storm') !== 'active', 'chapter 12 waits on it');
  const inTen = load(upTo('mq_riders'), 'mq_riders');
  assert.equal(inTen.questState(VERSE_QUEST), 'locked', 'in chapter 10: not yet');
  for (let i = 0; i < 400 && inTen.questState(VERSE_QUEST) !== 'active'; i++) inTen.debugStep();
  assert.equal(inTen.questState(VERSE_QUEST), 'active', 'and it comes next');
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

void VEIL;
console.log(`\n${passed} passed`);
