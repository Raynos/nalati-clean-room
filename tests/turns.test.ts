// Attack turns (order 3.3, V2-PLAN 5 "Fair first", Appendix A item 1): one
// set of turns shared by every group near the player, and one attacker at a
// time below level 4. The real Encounters, Logic and brains on flat ground.
// Run: node tests/turns.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import { isAttackPose, resetBoards } from '../src/game/ai/common.ts';
import type { Actor } from '../src/game/ai/types.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { createLogic } from '../src/game/logic.ts';
import type { EncounterHost } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';

const DT = 1 / 60;
const DEBUG = false;
/** Far outside the zone: no spawn group of the world is near. */
const AT = { x: 2000, z: 2000 };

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

/** Flat ground; every blow lands (the player neither blocks nor dodges, and does not die). */
class Host implements EncounterHost {
  hits = 0;
  heightAt(): number { return 0; }
  blocked(): boolean { return false; }
  roomAnchor(): null { return null; }
  storm(): number { return 0; }
  hitPlayer(): boolean { this.hits++; return true; }
  onSpawn(): void {}
  onRemove(): void {}
  onDeath(): void {}
  onActorHit(): void {}
  onTelegraph(): void {}
  onShot(): void {}
  onImpact(): void {}
  onStrike(): void {}
  onCue(): void {}
}

interface Fight {
  /** the most attacks in the air at once: enemies from windup to blow, and enemy shots in flight */
  most: number;
  /** steps with two or more in the air */
  overlapSteps: number;
  hits: number;
  attackers: Set<number>;
}

/** Two groups beside a standing player of `level` for `secs`; `mounted` puts him in the saddle. */
function fight(level: number, groups: Array<{ enemy: string; group: string; n: number; d: number; ang: number }>, secs = 90, mounted = false): Fight {
  resetBoards();
  const bus = new Emitter<GameEvents>();
  const host = new Host();
  let enc: Encounters;
  const logic = createLogic(bus, { phase: () => 'day', playerPos: () => enc.player, isMounted: () => mounted }, new MemStorage(), { seed: 7 });
  while (logic.level < level) logic.addXp(logic.xpToNext);
  assert.equal(logic.level, level);
  enc = new Encounters(logic, bus, null, host, { seed: 7 });
  const p = enc.player;
  Object.assign(p, { x: AT.x, z: AT.z, y: 0, vx: 0, vz: 0, speed: 0, mounted });
  for (const g of groups) {
    for (let i = 0; i < g.n; i++) {
      const a = g.ang + (i - (g.n - 1) / 2) * 0.5;
      const actor = enc.spawn(g.enemy, AT.x + Math.sin(a) * g.d, AT.z + Math.cos(a) * g.d, { group: g.group });
      assert.ok(actor, 'spawned ' + g.enemy);
    }
  }
  const out: Fight = { most: 0, overlapSteps: 0, hits: 0, attackers: new Set() };
  let t = 0;
  for (let k = 0; k < secs / DT; k++) {
    t += DT;
    enc.update(DT, t, 'day');
    let air = 0;
    for (const a of enc.actors as Actor[]) {
      if (!a.alive || !isAttackPose(a.pose)) continue;
      air++;
      out.attackers.add(a.id);
    }
    for (const s of enc.projectiles) if (s.owner !== null && s.flying) air++;
    if (air > out.most) {
      out.most = air;
      if (air > 1 && DEBUG) {
        const who = (enc.actors as Actor[]).filter((a) => a.alive && isAttackPose(a.pose)).map((a) => `${a.def.id}#${a.id} ${a.pose}/${a.attack}`);
        const shots = enc.projectiles.filter((s) => s.owner && s.flying).map((s) => `${s.kind} by #${s.owner?.id}`);
        console.log('# two at', t.toFixed(2), who.join('; '), shots.join(', '));
      }
    }
    if (air > 1) out.overlapSteps++;
  }
  out.hits = host.hits;
  return out;
}

const WOLVES_AND_YEARLINGS = [
  { enemy: 'wolf', group: 'q_wolves', n: 3, d: 7, ang: 0 },
  { enemy: 'wolf_yearling', group: 'wm_yearlings', n: 3, d: 9, ang: Math.PI },
];

test('two groups beside a level 3 player: never two attacks in the air', () => {
  const f = fight(3, WOLVES_AND_YEARLINGS);
  console.log(`# level 3: ${f.hits} blows landed, ${f.attackers.size} enemies took turns, at most ${f.most} in the air`);
  assert.ok(f.hits >= 10, 'the fight went on: ' + f.hits);
  assert.ok(f.attackers.size >= 3, 'turns went round: ' + f.attackers.size);
  assert.equal(f.most, 1);
});

test('wolves and raiders with bows beside a level 3 player: a shot in the air is a turn', () => {
  const f = fight(3, [
    { enemy: 'wolf_yearling', group: 'wm_yearlings', n: 3, d: 8, ang: 0 },
    { enemy: 'raider', group: 'q_courier_raiders', n: 3, d: 14, ang: Math.PI },
  ]);
  console.log(`# level 3, wolves and raiders: ${f.hits} blows landed, ${f.attackers.size} took turns, at most ${f.most} in the air`);
  assert.ok(f.hits >= 5, 'the fight went on: ' + f.hits);
  assert.equal(f.most, 1);
});

test('at level 4 the turns are shared too: no more than two on foot, of every group', () => {
  const f = fight(4, WOLVES_AND_YEARLINGS);
  console.log(`# level 4: ${f.hits} blows landed, at most ${f.most} in the air, ${f.overlapSteps} steps with two`);
  assert.ok(f.most <= 2, 'at most two: ' + f.most);
  assert.ok(f.overlapSteps > 0, 'two at once happens from level 4');
});

console.log(`# ${passed} turn tests passed`);
