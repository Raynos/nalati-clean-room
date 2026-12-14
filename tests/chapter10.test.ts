// Chapter 10, The Host on the Ridge (order 7.2). His first comes before the fight: the Host rides past along the ridge
// and does not turn on you while it passes, and held beside it he learns to stand for the dead; then the Host turns,
// and the fight is passes at a gallop. Proved here under node:
//   - the steps: the ride past before the fight, carrying his first; Kara Bek's spawn on his own step;
//   - a node bot plays the beats on src/play/host-ridge.ts, from nightfall to Saule;
//   - the real ghost-rider brain in the real Encounters: while the Host passes it keeps its line; a lance pass at a
//     gallop head on throws a rider of the Host and the dead unhorsed are laid (counted as unhorsed from the saddle);
//     a blow at a walk does not; a javelin thrown ahead into his charge stops him the same way;
//   - the javelin's pass (pass.ts javelinForce): ahead at a gallop or into a charge it throws, abeam or standing not;
//   - saves: one made in V1's chapter 10 keeps its step, with his first if it was at the fight or past it;
//   - every fixture kept loads and plays on to the end.
// The replay in the running game is tools/clips/host.mjs.
// Run: node tests/chapter10.test.ts

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Emitter } from '../src/core/events.ts';
import { MODE, resetBoards } from '../src/game/ai/common.ts';
import { HOST } from '../src/game/ai/riders.ts';
import type { Actor } from '../src/game/ai/types.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { SPAWNS } from '../src/game/data/spawns.ts';
import { FIGHT_BODY } from '../src/game/fight-body.ts';
import { SAVE_KEY, SAVE_VERSION, createLogic } from '../src/game/logic.ts';
import type { EncounterHost } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';
import { FIRSTS, learned } from '../src/play/firsts.ts';
import { BESIDE, HostRidge, RIDGE_QUEST, type HostSeen, type RidgeRider } from '../src/play/host-ridge.ts';
import { GALLOP, bearing, javelinForce, passForce } from '../src/play/pass.ts';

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
  let phase: 'day' | 'night' = 'night';
  const L = createLogic(bus, { phase: () => phase, playerPos: () => pos, isMounted: () => true }, storage, { seed: 5 });
  return { L, bus, pos, setPhase: (p: 'day' | 'night') => (phase = p) };
}

const Q = DATA.quests[RIDGE_QUEST];

test('the Host rides past before the fight, and that step carries his first; Kara Bek rides out on his own step', () => {
  assert.equal(Q.steps[2].objectives[0].type, 'flag');
  assert.deepEqual(Q.steps[2].setOnDone, ['first:dead']);
  const fight = Q.steps[3].objectives[0];
  assert.ok(fight.type === 'kill' && fight.archetype === 'ghostRider' && fight.mounted, 'the fight from the saddle is the next step');
  assert.ok(!Q.steps[3].setOnDone?.includes('first:dead'), 'not after it');
  const f = FIRSTS.find((x) => x.id === 'dead')!;
  assert.equal(f.quest, RIDGE_QUEST);
  assert.equal(f.step, 2);
  assert.equal(SPAWNS.find((s) => s.id === 'ridge_bek')!.whenStep, `${RIDGE_QUEST}:4`);
  const bek = Q.steps[4].objectives[0];
  assert.ok(bek.type === 'kill' && bek.enemy === 'ghost_bek');
});

const DT = 0.1;

test('a bot plays its beats: night, the ride up, the Host past him until he stands, the turn, the fight, Kara Bek, Saule', () => {
  const { L } = logic();
  L.reset();
  for (let n = 0; n < 900 && L.questState(RIDGE_QUEST) !== 'active'; n++) L.debugStep();
  const R = new HostRidge(L);
  const events: string[] = [];
  R.onEvent = (e) => events.push(e);
  const step = () => L.progress(RIDGE_QUEST)?.step;
  const r: RidgeRider = { x: -150, z: -74, mounted: true };
  if (step() === 0) L.debugStep(RIDGE_QUEST); // night falls (it is night already)
  R.update(DT, r, [], true);
  assert.equal(R.beat, 'up');
  assert.ok(R.passing(true) && !R.passing(false), 'on the ride up the Host keeps its line, by night');
  L.debugStep(RIDGE_QUEST); // on the ridge
  R.update(DT, r, [], true);
  assert.equal(R.beat, 'beside');
  assert.ok(R.passing(true), 'and while it rides past');
  // a file of six at the procession's pace along the ridge line, 12 m off the rider
  let t = 0;
  const file = (): HostSeen[] => Array.from({ length: 6 }, (_, i) => ({ x: -200 + 5.5 * t - 7 * i, z: -62, onLine: true }));
  // dismounted, or with the Host far off, nothing counts
  r.mounted = false;
  for (let k = 0; k < 100; k++, t += DT) R.update(DT, r, file(), true);
  assert.equal(R.heldT, 0, 'on foot it does not count');
  r.mounted = true;
  t = -40;
  for (let k = 0; k < 20; k++, t += DT) R.update(DT, r, file(), true);
  assert.equal(R.heldT, 0, 'nor the Host far down the ridge');
  // they come past him
  t = 0;
  let secs = 0;
  for (; secs < 40 && step() === 2; secs += DT, t += DT) R.update(DT, r, file(), true);
  assert.equal(step(), 3, 'held beside them, he stands');
  assert.ok(L.hasFlag('first:dead') && learned(L, 'dead'), 'his first, before the fight');
  assert.ok(secs >= BESIDE.secs && secs < BESIDE.secs + 8, `held ${secs.toFixed(1)} s`);
  R.update(DT, r, file(), true);
  assert.equal(R.beat, 'fight');
  assert.ok(!R.passing(true), 'the Host turns on you');
  assert.deepEqual(events, ['beside', 'near', 'turn']);
  // the fight, Kara Bek and Saule are V1's steps
  L.debugStep(RIDGE_QUEST);
  L.debugStep(RIDGE_QUEST);
  L.talk('bard');
  assert.equal(L.questState(RIDGE_QUEST), 'done');
  return `held ${secs.toFixed(1)} s beside the file`;
});

// ---------------------------------------------------------------- the Host in the real Encounters

// Flat ground inside the fight's zone (a rider's marks are held inside FIGHT_EDGE, src/game/ai/common.ts, so a fight
// stood in past it at 2000 m turns every rider of the Host for the middle), where no group of the night is near.
const AT = { x: 0, z: 100 };
function ridge() {
  resetBoards();
  const host: EncounterHost = {
    heightAt: () => 0, blocked: () => false, roomAnchor: () => null, storm: () => 0,
    hitPlayer: () => true,
    onSpawn() {}, onRemove() {}, onDeath() {}, onActorHit() {}, onTelegraph() {}, onShot() {}, onImpact() {}, onStrike() {}, onCue() {},
  };
  const { L, bus } = logic();
  L.reset();
  for (let n = 0; n < 900 && L.progress(RIDGE_QUEST)?.step !== 3; n++) L.debugStep();
  const enc = new Encounters(L, bus, null, host, { seed: 7 });
  const P = enc.player;
  Object.assign(P, { x: AT.x, z: AT.z, y: 0, alive: true, away: false, mounted: true, speed: 0, vx: 0, vz: 0, level: 10, yaw: 0 });
  let time = 0;
  const step = (n = 1) => {
    for (let i = 0; i < n; i++) {
      time += 1 / 60;
      enc.update(1 / 60, time, 'night');
    }
  };
  return { L, enc, P, step };
}

test('while the Host rides past it keeps its line; once it turns, a rider in the saddle near it is met', () => {
  const { enc, step } = ridge();
  const a = enc.spawn('ghost', AT.x + 12, AT.z, { group: 't_host' }) as Actor;
  assert.ok(a);
  const ridgeAt = { x: HOST.x, z: HOST.z };
  // (the ridge stood in on this flat ground)
  Object.assign(HOST, { x: AT.x, z: AT.z, passing: true });
  step(240);
  assert.equal(a.mem.mode, MODE.idle, 'passing, it does not turn on a rider 12 m off');
  HOST.passing = false;
  step(240);
  assert.ok(a.mem.mode !== MODE.idle, 'turned, it comes');
  // away from the ridge (the Procession on the Rim) the Host is its own
  const b = enc.spawn('ghost', AT.x - 12, AT.z, { group: 't_rim' }) as Actor;
  Object.assign(HOST, { ...ridgeAt, passing: true });
  step(240);
  HOST.passing = false;
  assert.ok(b.mem.mode !== MODE.idle, 'off the ridge, passing does not hold it');
});

/** A rider of the Host `d` m due north of the rider, in the fight and charging south. */
function charging(enc: Encounters, d: number): Actor {
  const a = enc.spawn('ghost', AT.x, AT.z + d, { group: 't_host' }) as Actor;
  a.aggro = true;
  a.mem.mode = MODE.combat;
  a.mem.hd = Math.PI;
  a.mem.spd = 8;
  a.mem.nextAtk = 1e9;
  return a;
}

test('a lance pass at a gallop head on throws a rider of the Host, and the dead unhorsed are laid; a blow at a walk does not', () => {
  const { L, enc, P, step } = ridge();
  const a = charging(enc, 30);
  step(1);
  Object.assign(P, { speed: GALLOP, vz: GALLOP });
  const f = passForce('lance', GALLOP, 0);
  assert.ok(f >= FIGHT_BODY.heavy);
  enc.damage(a, 10, 'spear', P.x, P.z, f);
  assert.equal(a.mounted, false, 'unhorsed');
  assert.equal(a.alive, false, 'and laid');
  assert.equal(L.progress(RIDGE_QUEST)!.counts[0], 1, 'one unhorsed from the saddle');
  const b = charging(enc, 30);
  step(1);
  Object.assign(P, { speed: 1.9, vz: 1.9 });
  const w = passForce('lance', 1.9, 0);
  enc.damage(b, 10, 'spear', P.x, P.z, w);
  assert.ok(b.mounted && b.alive, `a blow of ${w.toFixed(2)} at a walk leaves him in the saddle`);
  return `the lance at a gallop strikes ${f.toFixed(2)}, at a walk ${w.toFixed(2)} (heavy ${FIGHT_BODY.heavy})`;
});

test('a javelin thrown ahead into his charge stops a rider of the Host', () => {
  const { L, enc, P, step } = ridge();
  const a = charging(enc, 45);
  // the rider rides north at a canter, straight at him; the bot throws from close in (V2-PLAN 4), with him ahead
  const ride = () => {
    Object.assign(P, { speed: 7.5, vx: 0, vz: 7.5, yaw: 0 });
    P.z += 7.5 / 60;
    step(1);
  };
  for (let n = 0; n < 400 && !(Math.hypot(a.x - P.x, a.z - P.z) < 12 && Math.abs(bearing(0, a.x - P.x, a.z - P.z)) < 0.6); n++) ride();
  assert.ok(a.mounted && a.alive && a.z > P.z, 'he is ahead, coming');
  // led as combat.ts leads a shot (bow.ts looseShot): where he will be when it gets there
  const lead = Math.hypot(a.x - P.x, a.z - P.z) / 36;
  const tx = a.x + a.vx * lead - P.x;
  const tz = a.z + a.vz * lead - P.z;
  const tl = Math.hypot(tx, tz);
  // the force as combat.ts playerShoot gives it: his speed and the charge's along the throw, the throw's bearing
  const toward = Math.max(0, -(a.vx * tx + a.vz * tz) / tl);
  const b = bearing(0, tx, tz);
  const force = javelinForce(7.5 + toward, b);
  enc.fire({
    kind: 'javelin', x: P.x, y: 2.1, z: P.z, dx: tx / tl, dy: 0, dz: tz / tl, speed: 36, gravity: 0,
    hit: { weaponClass: 'javelin', power: 1.7, mounted: true, gallop: 0.5 }, force,
  });
  let n = 0;
  for (; n < 120 && a.alive; n++) ride();
  assert.equal(a.alive, false, `stopped (force ${force.toFixed(2)}, his speed toward ${toward.toFixed(1)} m/s, bearing ${b.toFixed(2)})`);
  assert.equal(a.mounted, false);
  assert.equal(L.progress(RIDGE_QUEST)!.counts[0], 1);
  return `thrown ahead (${b.toFixed(2)} rad) at a canter into his charge of ${toward.toFixed(1)} m/s: force ${force.toFixed(2)}, down ${(n / 60).toFixed(2)} s after the throw`;
});

test('the javelin\'s pass: ahead at a gallop or into a charge it throws; abeam, or from a stand at a rider standing, it does not', () => {
  const H = FIGHT_BODY.heavy;
  assert.ok(javelinForce(GALLOP, 0) >= H, 'ahead at a gallop');
  assert.ok(javelinForce(12, 0) >= H, 'from a stand into a charge of 12 m/s');
  assert.ok(javelinForce(GALLOP, Math.PI / 2) < H, 'abeam at a gallop');
  assert.ok(javelinForce(7.5, 0) < H, 'ahead at a canter at a rider standing');
  assert.ok(javelinForce(0, 0) < H, 'from a stand');
  return `ahead at a gallop ${javelinForce(GALLOP, 0).toFixed(2)}, abeam ${javelinForce(GALLOP, Math.PI / 2).toFixed(2)}, standing ${javelinForce(0, 0).toFixed(2)}`;
});

function saveOf(state: object): MemStorage {
  const s = new MemStorage();
  s.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state }));
  return s;
}

test('a save made in V1\'s chapter 10 keeps its step: at the fight or past it, with his first', () => {
  const main = DATA.mainOrder;
  const before = Object.fromEntries(main.slice(0, main.indexOf(RIDGE_QUEST)).map((q) => [q, 1]));
  const quests = Object.fromEntries(Object.keys(before).map((q) => [q, { id: q, step: 0, counts: [], done: true }]));
  const at = (step: number) => {
    const state = { level: 10, completions: before, quests: { ...quests, mq_riders: { id: RIDGE_QUEST, step, counts: [2], done: false } }, flags: ['unlock:bow', 'unlock:horse', 'unlock:eagle'] };
    const { L } = logic(saveOf(state));
    assert.ok(L.load());
    return L;
  };
  const up = at(1);
  assert.equal(up.progress(RIDGE_QUEST)!.step, 1, 'on the ride up: kept');
  assert.ok(!up.hasFlag('first:dead'));
  const fight = at(2);
  assert.equal(fight.progress(RIDGE_QUEST)!.step, 3, 'at V1\'s fight: still at the fight');
  assert.ok(fight.hasFlag('first:dead') && learned(fight, 'dead'), 'with his first');
  const bek = at(3);
  assert.equal(bek.progress(RIDGE_QUEST)!.step, 4, 'at Kara Bek: still at Kara Bek');
  // a chapter accepted since has the new order and is not moved
  const s = new MemStorage();
  const { L } = logic(s);
  L.reset();
  for (let n = 0; n < 900 && L.progress(RIDGE_QUEST)?.step !== 3; n++) L.debugStep();
  L.save();
  const { L: L2 } = logic(s);
  assert.ok(L2.load());
  assert.equal(L2.progress(RIDGE_QUEST)!.step, 3, 'a save made since keeps its step');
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
