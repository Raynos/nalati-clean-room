// A heavy blow throws a man in red from his horse, and breaks a wolf's bite
// already begun (order 4; V2-BUILD 7.14 "can be unhorsed", 7.5 "a heavy hit
// breaks a windup"). The real Encounters, Logic and brains on flat ground:
//   - a heavy blow (the fighting body's force of 0.7 or more) from the saddle
//     throws a raider: he is off the horse, lies a while, gets up and cuts on
//     foot; met on foot in his charge, he is thrown too;
//   - a light blow leaves him in the saddle, a man on foot does not cut him
//     out of it otherwise, and a named elite holds his seat;
//   - a heavy cut on a wolf in its lunge, before its teeth meet, puts it
//     down and no bite lands; a light one does not, and the bite lands.
// Run: node tests/thrown.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import { resetBoards, setPose } from '../src/game/ai/common.ts';
import { THROWN } from '../src/game/ai/riders.ts';
import type { Actor } from '../src/game/ai/types.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { createLogic } from '../src/game/logic.ts';
import type { EncounterHost, PlayerHit } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';

const DT = 1 / 60;
const AT = { x: 2000, z: 2000 };
const PHASE = 'day';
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

/** One enemy beside a rider on foot at level 6, and the blows that land on the rider. */
function scene(enemy: string, dx: number, mounted = false): { enc: Encounters; a: Actor; blows: PlayerHit[]; step: (secs: number) => void } {
  resetBoards();
  const bus = new Emitter<GameEvents>();
  const blows: PlayerHit[] = [];
  const host: EncounterHost = {
    heightAt: () => 0, blocked: () => false, roomAnchor: () => null, storm: () => 0,
    hitPlayer: (h) => { blows.push({ ...h }); return true; },
    onSpawn() {}, onRemove() {}, onDeath() {}, onActorHit() {}, onTelegraph() {}, onShot() {}, onImpact() {}, onStrike() {}, onCue() {},
  };
  let enc: Encounters;
  const logic = createLogic(bus, { phase: () => PHASE, playerPos: () => enc.player, isMounted: () => false }, new MemStorage(), { seed: 5 });
  enc = new Encounters(logic, bus, null, host, { seed: 5 });
  Object.assign(enc.player, { x: AT.x + dx, z: AT.z, y: 0, alive: true, away: false, mounted, speed: 0, vx: 0, vz: 0, level: 6 });
  const a = enc.spawn(enemy, AT.x, AT.z, { group: 't_thrown' }) as Actor;
  assert.ok(a, enemy);
  let time = 0;
  const step = (secs: number): void => {
    for (let t = 0; t < secs; t += DT) {
      time += DT;
      enc.update(DT, time, PHASE);
    }
  };
  step(DT);
  a.aggro = true;
  return { enc, a, blows, step };
}

test('a heavy blow from the saddle throws a raider: off the horse, down a while, then up and cutting on foot', () => {
  const { enc, a, blows, step } = scene('raider', 1.5, true);
  assert.equal(a.mounted, true);
  enc.damage(a, 1, 'sabre', a.x + 1, a.z, 0.9);
  assert.equal(a.mounted, false, 'thrown');
  enc.player.mounted = false;
  step(DT);
  assert.equal(a.pose, 'down');
  step(THROWN.downSecs - 0.2);
  assert.equal(a.pose, 'down', 'still lying');
  assert.equal(blows.length, 0, 'no blow from the ground');
  step(6);
  assert.ok(a.alive && !a.mounted, 'on foot');
  assert.ok(blows.length > 0, 'he cut at the rider on foot');
  assert.ok(blows.every((b) => b.kind === 'slash' && !b.unhorse), `on foot he slashes (${blows.map((b) => b.kind).join(', ')})`);
});

test('a heavy blow on foot throws him only in his charge', () => {
  const stand = scene('raider', 8);
  stand.enc.damage(stand.a, 1, 'sabre', stand.a.x + 1, stand.a.z, 1);
  assert.equal(stand.a.mounted, true, 'a cut from the ground leaves him up');
  const charge = scene('raider', 8);
  setPose(charge.a, 'charge', 3, 'lance');
  charge.enc.damage(charge.a, 1, 'spear', charge.a.x + 1, charge.a.z, 1);
  assert.equal(charge.a.mounted, false, 'met head on in his charge, he is thrown');
});

test('a light blow leaves him in the saddle, and Karabas holds his seat against a heavy one', () => {
  const light = scene('raider', 8, true);
  light.enc.damage(light.a, 1, 'sabre', light.a.x + 1, light.a.z, 0.4);
  light.step(1);
  assert.equal(light.a.mounted, true);
  const bek = scene('raider_bek', 8, true);
  bek.enc.damage(bek.a, 1, 'sabre', bek.a.x + 1, bek.a.z, 1);
  bek.step(1);
  assert.equal(bek.a.mounted, true);
});

/** A wolf leaping at the rider 3 m off: its bite lands 35% into the leap. */
function lunge(force: number): { pose: string; bites: number } {
  const { enc, a, blows, step } = scene('wolf', 3);
  a.faceYaw = Math.PI / 2;
  Object.assign(a.mem, { mode: 2, lv: 6, ly: Math.PI / 2 });
  setPose(a, 'leap', 0.5, 'lunge');
  step(0.05);
  enc.damage(a, 1, 'sabre', a.x + 1, a.z, force);
  const pose = a.pose;
  step(0.5);
  return { pose, bites: blows.filter((b) => b.kind === 'bite').length };
}

test('a heavy cut puts a wolf down in its lunge before its teeth meet; a light one does not', () => {
  const heavy = lunge(0.9);
  assert.equal(heavy.pose, 'down');
  assert.equal(heavy.bites, 0, 'no bite');
  const light = lunge(0.3);
  assert.equal(light.pose, 'leap');
  assert.equal(light.bites, 1, 'the bite lands');
});

console.log(`# ${passed} thrown tests passed`);
