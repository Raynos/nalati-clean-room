// Fair first (order 4.9, V2-PLAN 5; Appendix A1 and A2). The real Encounters,
// Logic and brains on flat ground, read each step by src/play/fair.ts as
// src/play/combat.ts reads them:
//   - below level 4 every windup lasts at least FAIR_WINDUP (wolves wound up
//     for 0.4 to 0.6 s); from level 4 V1's own lengths;
//   - every blow that lands from an enemy that began its attack out of the
//     picture was heard first, long enough before to turn and answer, and
//     nothing in the picture is heard;
//   - wolves on the move leave the grass pressed behind them, and the one
//     coming at him holds the first of the two pushers.
// Run: node tests/fair.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import { FAIR_WINDUP, resetBoards } from '../src/game/ai/common.ts';
import type { Actor } from '../src/game/ai/types.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { createLogic } from '../src/game/logic.ts';
import type { EncounterHost, PlayerHit } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';
import { FAIR, FairFirst } from '../src/play/fair.ts';

const DT = 1 / 60;
const AT = { x: 2000, z: 2000 };
/** the phone's portrait picture: 66 degrees high, 402 by 874 */
const HALF_W = Math.atan(Math.tan((66 * Math.PI) / 360) * (402 / 874));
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

interface Run {
  windups: Array<{ id: number; dur: number }>;
  /** blows landed: who, when, and whether its attack began out of the picture */
  blows: Array<{ id: number; t: number }>;
  heard: Array<{ id: number; t: number; kind: string }>;
  began: Array<{ id: number; t: number; off: boolean }>;
  prints: number;
  pushes: number;
  firstPushComing: number;
  pushSteps: number;
}

/**
 * Wolves round a standing rider of `level` for `secs`, the lens looking north (-z); `behind` puts them south of
 * him, out of the picture, else north, in it.
 */
function fight(level: number, secs: number, behind: boolean): Run {
  resetBoards();
  const bus = new Emitter<GameEvents>();
  const r: Run = { windups: [], blows: [], heard: [], began: [], prints: 0, pushes: 0, firstPushComing: 0, pushSteps: 0 };
  let time = 0;
  const host: EncounterHost = {
    heightAt: () => 0, blocked: () => false, roomAnchor: () => null, storm: () => 0,
    hitPlayer: (h: PlayerHit) => {
      if (h.from) r.blows.push({ id: h.from.id, t: time });
      return true;
    },
    onSpawn() {}, onRemove() {}, onDeath() {}, onActorHit() {}, onTelegraph() {}, onShot() {}, onImpact() {}, onStrike() {}, onCue() {},
  };
  let enc: Encounters;
  const logic = createLogic(bus, { phase: () => 'day', playerPos: () => enc.player, isMounted: () => false }, new MemStorage(), { seed: 5 });
  while (logic.level < level) logic.addXp(logic.xpToNext);
  enc = new Encounters(logic, bus, null, host, { seed: 5 });
  Object.assign(enc.player, { x: AT.x, z: AT.z, y: 0, vx: 0, vz: 0, speed: 0, mounted: false });
  const side = behind ? 1 : -1;
  for (let i = 0; i < 3; i++) enc.spawn('wolf_yearling', AT.x + (i - 1) * 2, AT.z + side * 9, { group: 't_fair' });
  const fair = new FairFirst();
  const yaw = 0; // looks along -sin(0), -cos(0): north
  const last = new Map<number, string>();
  const lastAttack = new Map<number, string>();
  for (let k = 0; k < secs / DT; k++) {
    time += DT;
    Object.assign(enc.player, { x: AT.x, z: AT.z, y: 0, alive: true });
    enc.update(DT, time, 'day');
    fair.update(DT, enc.actors, { x: AT.x, z: AT.z, room: '' }, yaw, HALF_W);
    for (const a of enc.actors as Actor[]) {
      const was = last.get(a.id) ?? '';
      if (a.pose === 'windup' && was !== 'windup') r.windups.push({ id: a.id, dur: a.poseDur });
      last.set(a.id, a.pose);
      // an attack begun: where it was in the picture
      const at = lastAttack.get(a.id) ?? '';
      if (a.aggro && a.attack !== '' && at === '' && a.pose !== 'recover' && lastAttack.has(a.id)) {
        const off = Math.abs(Math.atan2(-(a.x - AT.x), -(a.z - AT.z)) - yaw);
        r.began.push({ id: a.id, t: time, off: Math.min(off, 2 * Math.PI - off) > HALF_W + FAIR.offEdge });
      }
      lastAttack.set(a.id, a.attack);
    }
    for (const h of fair.heard) r.heard.push({ id: h.a.id, t: time, kind: h.kind });
    r.prints += fair.parting.prints.length;
    r.pushes = Math.max(r.pushes, fair.parting.pushes.length);
    if (fair.parting.pushes.length) {
      r.pushSteps++;
      const [x, , z, w] = fair.parting.pushes[0];
      const first = (enc.actors as Actor[]).find((a) => a.x === x && a.z === z);
      if (first && first.attack !== '' && w > FAIR.push) r.firstPushComing++;
    }
  }
  return r;
}

test('below level 4 every windup lasts at least FAIR_WINDUP; from level 4, V1\'s', () => {
  const low = fight(3, 40, false);
  const high = fight(5, 40, false);
  assert.ok(low.windups.length >= 5, `windups at level 3 (${low.windups.length})`);
  const lowMin = Math.min(...low.windups.map((w) => w.dur));
  const highMin = Math.min(...high.windups.map((w) => w.dur));
  assert.ok(lowMin >= FAIR_WINDUP - 1e-9, `the shortest windup at level 3 is ${lowMin.toFixed(2)} s`);
  assert.ok(highMin < FAIR_WINDUP, `at level 5 V1's own (${highMin.toFixed(2)} s)`);
  console.log(`# level 3: ${low.windups.length} windups, shortest ${lowMin.toFixed(2)} s; level 5: shortest ${highMin.toFixed(2)} s`);
});

test('a blow from behind is heard first, in time to answer; one begun in the picture is not heard', () => {
  const r = fight(3, 90, true);
  const off = r.began.filter((b) => b.off);
  const on = r.began.filter((b) => !b.off);
  assert.ok(off.length >= 5 && on.length >= 3, `attacks begun out of the picture (${off.length}) and in it (${on.length})`);
  for (const b of off) assert.ok(r.heard.some((h) => h.id === b.id && Math.abs(h.t - b.t) < 1e-9), `the attack begun at ${b.t.toFixed(2)} s out of the picture is heard as it begins`);
  for (const b of on) assert.ok(!r.heard.some((h) => h.id === b.id && Math.abs(h.t - b.t) < 1e-9), `the attack begun at ${b.t.toFixed(2)} s in the picture is not`);
  assert.equal(r.heard.length, off.length, 'nothing else is heard');
  assert.ok(r.heard.every((h) => h.kind === 'wolf'), 'a wolf is heard as a wolf');
  // each blow landed from an attack begun out of the picture: how long after its warning
  let worst = Infinity;
  let n = 0;
  for (const b of r.blows) {
    const start = r.began.filter((x) => x.id === b.id && x.t <= b.t).pop();
    if (!start || !start.off) continue;
    n++;
    worst = Math.min(worst, b.t - start.t);
  }
  assert.ok(n >= 3, `blows landed from behind (${n})`);
  assert.ok(worst >= 0.5, `each heard at least 0.5 s before it landed (the least was ${worst.toFixed(2)} s)`);
  console.log(`# ${off.length} attacks begun out of the picture, each heard; ${on.length} in it, none; ${n} landed from behind, the least ${worst.toFixed(2)} s after its warning`);
});

test('wolves moving press the grass behind them, and the one coming at him has the first pusher', () => {
  const r = fight(3, 40, true);
  assert.ok(r.prints > 50, `prints pressed (${r.prints})`);
  assert.ok(r.pushes <= FAIR.pushers, `at most ${FAIR.pushers} pushers (${r.pushes})`);
  assert.ok(r.firstPushComing > 0, 'a wolf coming at him took the first pusher');
  console.log(`# ${r.prints} prints in 40 s; the first pusher was the one coming in ${r.firstPushComing} of ${r.pushSteps} steps`);
});

test('a boss striking from off the picture is heard from as far as FAIR.hearBoss; any other enemy from FAIR.hear (Gate 4, B23)', () => {
  // the Storm Walker 40 m behind the rider begins a stroke: the mark goes up at the edge toward him
  const at = (id: number, z: number, tier: string, archetype: string, attack: string): Actor => ({
    id, x: 0, z, y: 0, alive: true, hidden: false, room: '', aggro: true, attack, pose: attack ? 'windup' : 'walk', def: { archetype, tier, scale: tier === 'boss' ? 6 : 1 },
  }) as unknown as Actor;
  const rider = { x: 0, z: 0, room: '' };
  // the lens looks along -z (yaw 0): +z is behind him
  const heard = (z: number, tier: string, archetype: string): boolean => {
    const f = new FairFirst();
    f.update(DT, [at(1, z, tier, archetype, '')], rider, 0, HALF_W);
    f.update(DT, [at(1, z, tier, archetype, 'lightning')], rider, 0, HALF_W);
    return f.heard.length === 1;
  };
  assert.ok(FAIR.hearBoss > FAIR.hear);
  assert.equal(heard(40, 'boss', 'giant'), true, 'the boss at 40 m');
  assert.equal(heard(FAIR.hearBoss - 1, 'boss', 'giant'), true, `the boss at ${FAIR.hearBoss - 1} m`);
  assert.equal(heard(FAIR.hearBoss + 1, 'boss', 'giant'), false, 'the boss past his reach');
  assert.equal(heard(40, 'normal', 'brute'), false, 'a man at 40 m');
  assert.equal(heard(FAIR.hear - 1, 'normal', 'brute'), true, `a man at ${FAIR.hear - 1} m`);
  // in the picture, not heard
  assert.equal(heard(-40, 'boss', 'giant'), false, 'the boss ahead');
  console.log(`# a boss heard from ${FAIR.hearBoss} m behind, any other from ${FAIR.hear} m`);
});

console.log(`# ${passed} fair first tests passed`);
