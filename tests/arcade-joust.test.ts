// The joust is an arcade game (Jake's play, 2026-12-15: "its mostly all the horse riding based quests that need to be
// arcadey"). Without its assist the couched lance wins only when pressed 7 to 15 m from a raider at a gallop (0.37 s),
// and a rider who presses late is thrown. Judged here, as tests/joust.test.ts rides it (the real raider brain in the
// real Encounters, on flat ground; the rider's lance as player.ts and combat.ts hold it, from pass.ts JOUST), by
// riders who joust badly: each gallops at the raider, steering onto him, and presses his lance when he sees the
// raider within his distance, but sees it 0.4 s late (10 m late at the closing speed of a head-on pass):
//
//  - the eager: he means to press at 25 m;
//  - the steady: at 15 m;
//  - the late: at 10 m (pressed as they meet).
//
// Six seeds: the rider's line 0 to 2.5 m off the raider's, the raider 50 to 75 m off. Each must throw the raider and
// keep his seat in his first pass on every seed; one who never presses must not throw him.
// Run: node tests/arcade-joust.test.ts            (ARCADE=0 to see it without its assist)

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import { MODE, resetBoards } from '../src/game/ai/common.ts';
import type { Actor } from '../src/game/ai/types.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { createLogic } from '../src/game/logic.ts';
import { ARCADE } from '../src/game/pressure.ts';
import type { EncounterHost } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';
import { GALLOP, THROW, bearing, joust, passForce, thrownBy } from '../src/play/pass.ts';
import { COUCH } from '../src/actors/player.ts';

declare const process: { env: Record<string, string | undefined> };
if (process.env.ARCADE === '0') ARCADE.on = false;
const DT = 1 / 60;
const AT = { x: 0, z: 100 };
/** he sees the raider as he was this many steps ago (0.4 s) */
const LAG = 24;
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

/** The lance's reach from the saddle (player.ts COMBO.spear[0] 3.4, +0.9 mounted, +0.7 combat's saddle reach). */
const LANCE_REACH = 3.4 + 0.9 + 0.7;

interface Out { threw: boolean; thrown: boolean; pressedAt: number; threwAt: number }

/** One pass: the raider `d` m off facing the rider at a canter, the rider at a gallop `offset` m off his line. */
function pass(seesAt: number | null, d: number, offset: number): Out {
  resetBoards();
  const J = joust();
  const hold = J ? [0, J.hold] : [COUCH.from * 0.46, COUCH.to * 0.46];
  const reach = LANCE_REACH + (J ? J.reach : 0);
  const bus = new Emitter<GameEvents>();
  let thrown = false;
  const host: EncounterHost = {
    heightAt: () => 0, blocked: () => false, roomAnchor: () => null, storm: () => 0,
    // (combat.ts hitPlayer: the rider has his lance in hand at a gallop)
    hitPlayer: (h) => { if (thrownBy(!!h.unhorse, true, GALLOP)) thrown = true; return true; },
    onSpawn() {}, onRemove() {}, onDeath() {}, onActorHit() {}, onTelegraph() {}, onShot() {}, onImpact() {}, onStrike() {}, onCue() {},
  };
  let enc: Encounters;
  const logic = createLogic(bus, { phase: () => 'day', playerPos: () => enc.player, isMounted: () => true }, new MemStorage(), { seed: 7 });
  enc = new Encounters(logic, bus, null, host, { seed: 7 });
  const P = enc.player;
  let yaw = 0;
  Object.assign(P, { x: AT.x + offset, z: AT.z, y: 0, alive: true, away: false, mounted: true, speed: 0, vx: 0, vz: 0, level: 6, yaw });
  const a = enc.spawn('raider_rider', AT.x, AT.z + d, { group: 't_joust' }) as Actor;
  let time = 0;
  enc.update(DT, time, 'day');
  a.aggro = true;
  a.mem.mode = MODE.combat;
  a.mem.hd = Math.PI;
  a.mem.spd = 7.5;
  a.mem.nextAtk = 1e9;
  const seen: number[] = [];
  let pressT = -1, pressedAt = -1, threwAt = -1, struck = false;
  for (let t = 0; t < 8 && !thrown; t += DT) {
    time += DT;
    const want = Math.atan2(a.x - P.x, a.z - P.z);
    // he steers onto the raider until they are close (a horse at a gallop does not turn on the spot)
    if (Math.hypot(a.x - P.x, a.z - P.z) > 12) {
      const dy = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
      yaw += Math.max(-1.2 * DT, Math.min(1.2 * DT, dy));
    }
    P.speed = GALLOP;
    P.yaw = yaw;
    P.vx = Math.sin(yaw) * GALLOP;
    P.vz = Math.cos(yaw) * GALLOP;
    P.x += P.vx * DT;
    P.z += P.vz * DT;
    const dist = Math.hypot(a.x - P.x, a.z - P.z);
    seen.push(dist);
    const sees = seen[Math.max(0, seen.length - 1 - LAG)];
    if (seesAt !== null && pressT < 0 && a.mounted && sees <= seesAt) {
      pressT = time;
      pressedAt = dist;
    }
    // the couched lance: held through its hold, striking the first frame the raider is in reach and on the line
    if (pressT >= 0 && !struck && a.mounted && time - pressT >= hold[0] && time - pressT <= hold[1] && dist <= reach) {
      const b = bearing(yaw, a.x - P.x, a.z - P.z);
      if (Math.abs(b) < 1.3) {
        struck = true;
        const f = passForce('lance', GALLOP, b);
        enc.damage(a, 30, 'spear', P.x, P.z, Math.min(1, J ? Math.max(THROW + 0.01, f) : f + 0.04));
        if (!a.mounted) threwAt = dist;
      }
    }
    enc.update(DT, time, 'day');
    if (!a.mounted && threwAt < 0) threwAt = dist;
  }
  return { threw: !a.mounted, thrown, pressedAt, threwAt };
}

const SEEDS = [1, 2, 3, 4, 5, 6];
const say = (o: Out): string => `${o.threw ? 'threw him' : 'did not throw him'}${o.thrown ? ', thrown' : ''} (pressed at ${o.pressedAt.toFixed(1)} m${o.threw ? ', struck at ' + o.threwAt.toFixed(1) + ' m' : ''})`;

for (const [who, at] of [['eager', 25], ['steady', 15], ['late', 10]] as const) {
  test(`the ${who} rider throws the raider and keeps his seat on every seed`, () => {
    const outs = SEEDS.map((s) => pass(at, 45 + s * 5, (s - 1) * 0.5));
    const lines = outs.map((o, i) => `${SEEDS[i]}: ${say(o)}`).join('; ');
    if (ARCADE.on && !process.env.SHOW) for (const o of outs) assert.ok(o.threw && !o.thrown, lines);
    return lines;
  });
}

test('a rider who never presses his lance does not throw the raider', () => {
  const o = pass(null, 60, 0);
  assert.ok(!o.threw, say(o));
  return say(o);
});

console.log(`# ${passed} passed`);
