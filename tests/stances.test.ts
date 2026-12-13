// The four stances (order 3.4, V2-BUILD 7.5). 7.5's check: each stance the
// sabre and the spear have, against each kind built so far (a charge, a
// blade, a pack, many small), finds heavy hits on its own kind only. The real
// Encounters and brains; each enemy is put in the state that makes its kind
// (src/game/ai/kinds.ts), and struck by every step of V1's combo for that
// weapon, shaped by the stance as src/play/combat.ts shapes it.
//
// Then each guard against what the table says it does (src/play/guards.ts):
// Falcon's parry takes nothing and the riposte cuts, only inside 0.18 s;
// Whirlwind steps aside, out of the line of the one coming, and turns to it;
// Impaler's set spear stops a rush in its cone with a heavy blow and lets one
// outside it by; Herder's steps back, and its sweeps push 2.5 m.
// Run: node tests/stances.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import { angleDelta } from '../src/core/math.ts';
import { resetBoards, setPose } from '../src/game/ai/common.ts';
import { FIRST_FOUR, type Kind, kindOf } from '../src/game/ai/kinds.ts';
import type { Actor } from '../src/game/ai/types.ts';
import type { GameEvents, WeaponClass } from '../src/game/contract.ts';
import { HERD_PUSH, PARRY_WINDOW, STANCES, type StanceDef, stanceFor } from '../src/game/data/stances.ts';
import { createLogic } from '../src/game/logic.ts';
import type { EncounterHost, PlayerHit } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';
import { type GuardRider, Guards } from '../src/play/guards.ts';

const DT = 1 / 60;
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
const host: EncounterHost = {
  heightAt: () => 0, blocked: () => false, roomAnchor: () => null, storm: () => 0, hitPlayer: () => true,
  onSpawn() {}, onRemove() {}, onDeath() {}, onActorHit() {}, onTelegraph() {}, onShot() {}, onImpact() {}, onStrike() {}, onCue() {},
};
function world(level = 8): Encounters {
  resetBoards();
  const bus = new Emitter<GameEvents>();
  let enc: Encounters;
  const logic = createLogic(bus, { phase: () => 'day', playerPos: () => enc.player, isMounted: () => false }, new MemStorage(), { seed: 2 });
  while (logic.level < level) logic.addXp(logic.xpToNext);
  enc = new Encounters(logic, bus, null, host, { seed: 2 });
  Object.assign(enc.player, { x: AT.x, z: AT.z, y: 0, alive: true, level });
  return enc;
}

/** V1's combo for each weapon (src/actors/player.ts COMBO): reach, arc, power. */
const COMBO: Record<string, Array<[number, number, number]>> = {
  sabre: [[2.3, 2.2, 1], [2.3, 2.4, 1.05], [2.6, 1.6, 1.5]],
  spear: [[3.4, 0.7, 1.1], [3.1, 3.0, 1.0], [3.7, 0.7, 1.6]],
};
/** V1's force of a plain blow (src/play/combat.ts playerMelee). */
const forceOf = (power: number): number => Math.min(1, Math.max(0.3, 0.32 + (power - 1) * 0.7));

/** Put one enemy straight ahead (+z) in the state of `kind`. */
function stage(enc: Encounters, kind: Kind): Actor {
  const put = (id: string, d: number): Actor => {
    const a = enc.spawn(id, AT.x, AT.z + d, { group: 't_st' }) as Actor;
    assert.ok(a, id);
    a.aggro = true;
    a.yaw = Math.PI;
    return a;
  };
  let a: Actor;
  if (kind === 'charge') {
    a = put('boar', 1.8);
    setPose(a, 'charge', 2, 'charge');
  } else if (kind === 'blade') {
    a = put('raider', 1.8);
    setPose(a, 'idle');
  } else if (kind === 'pack') {
    a = put('wolf', 1.8);
    setPose(a, 'stalk');
  } else {
    a = put('wolf', 3.2);
    setPose(a, 'stalk');
  }
  assert.equal(kindOf(a, AT.x, AT.z), kind, `staged a ${kind}`);
  return a;
}

/** One blow of a stance, as combat.ts playerMelee deals it. */
function strike(enc: Encounters, st: StanceDef, step: [number, number, number]) {
  const [range, arc, power] = step;
  const k = st.strike;
  const cls: WeaponClass = st.weapon;
  return enc.melee({
    x: AT.x, y: 0, z: AT.z, yaw: 0, range: range + k.reach, arc: k.arc, max: k.max, push: k.push, stance: st,
    hit: { weaponClass: cls, power, mounted: false, gallop: 0 }, force: forceOf(power),
  });
}

test('7.5: each stance of the sabre and the spear is heavy on its own kind only', () => {
  const rows: string[] = [];
  for (const st of Object.values(STANCES)) {
    const row: string[] = [];
    for (const kind of FIRST_FOUR) {
      let heavy = 0;
      let light = 0;
      for (const step of COMBO[st.weapon]) {
        const enc = world();
        const a = stage(enc, kind);
        for (const h of strike(enc, st, step)) {
          assert.equal(h.actor, a);
          assert.equal(h.kind, kind);
          if (h.heavy) heavy++;
          else light++;
        }
      }
      if (kind === st.strong) assert.ok(heavy >= 2 && light === 0, `${st.name} lands heavy on its own kind, ${kind} (${heavy} heavy, ${light} light)`);
      else assert.equal(heavy, 0, `${st.name} is never heavy on ${kind} (${heavy} heavy)`);
      row.push(`${kind} ${heavy}h/${light}l`);
    }
    rows.push(`${st.name}: ${row.join(', ')}`);
  }
  console.log('# ' + rows.join('; '));
});

test('a kind is what an enemy is doing: the same wolf is many beyond 3 m, a pack inside, a charge on the run in', () => {
  const enc = world();
  const w = enc.spawn('wolf', AT.x, AT.z + 5, { group: 't_k' }) as Actor;
  w.aggro = true;
  setPose(w, 'stalk');
  assert.equal(kindOf(w, AT.x, AT.z), 'many');
  w.z = AT.z + 2;
  assert.equal(kindOf(w, AT.x, AT.z), 'pack');
  setPose(w, 'run', 1.2, 'bite');
  assert.equal(kindOf(w, AT.x, AT.z), 'charge');
  setPose(w, 'leap', 0.5, 'lunge');
  assert.equal(kindOf(w, AT.x, AT.z), 'charge');
  const r = enc.spawn('raider', AT.x + 3, AT.z, { group: 't_k' }) as Actor;
  r.aggro = true;
  assert.equal(kindOf(r, AT.x, AT.z), 'blade');
  assert.equal(stanceFor('sk_riposte')?.id, 'falcon');
  assert.equal(stanceFor('sk_volley'), null, 'a skill that is not yet a stance stays a plain move');
});

test('a boss is not staggered by a stance; its own kind takes a quarter more and nothing else', () => {
  const st = STANCES.falcon;
  const deal = (useStance: boolean): { amount: number; pose: string } => {
    const enc = world(15);
    const k = enc.spawn('altyn_khan', AT.x, AT.z + 2, { group: 't_b' }) as Actor;
    assert.ok(k);
    Object.assign(k, { hidden: false, invulnerable: false, aggro: true });
    setPose(k, 'idle');
    assert.equal(kindOf(k, AT.x, AT.z), 'blade', 'the khan squared up is a blade');
    const before = k.pose;
    const h = enc.melee({
      x: AT.x, y: 0, z: AT.z, yaw: 0, range: 3, arc: 2, stance: useStance ? st : null,
      hit: { weaponClass: 'sabre', power: 1, mounted: false, gallop: 0 }, force: 0.4,
    })[0];
    assert.ok(h, 'the khan was struck');
    assert.equal(k.pose, before, 'not staggered');
    return { amount: h.amount, pose: k.pose };
  };
  const plain = deal(false).amount;
  const strong = deal(true).amount;
  const ratio = strong / plain;
  assert.ok(Math.abs(ratio - 1.25) < 0.06, `a quarter more (${plain} to ${strong})`);
});

// ------------------------------------------------------------ the guards

class Rider implements GuardRider {
  pos = { x: AT.x, y: 0, z: AT.z };
  yaw = 0;
  mounted = false;
  alive = true;
  blocking = false;
  room = '';
  canAct = true;
  hand: 'melee' | 'ranged' | 'none' = 'melee';
  meleeClass: WeaponClass;
  rushes: Array<{ yaw: number; dur: number; speed: number; turn: boolean }> = [];
  performed: string[] = [];
  constructor(cls: WeaponClass) { this.meleeClass = cls; }
  rush(dur: number, speed: number, turn = true): void { this.rushes.push({ yaw: this.yaw, dur, speed, turn }); }
  perform(clip: string): void { this.performed.push(clip); }
}
const blow = (a: Actor): PlayerHit => ({ amount: 10, from: a, def: a.def, fromX: a.x, fromZ: a.z, knock: 3, unhorse: false, kind: 'slash', blocked: true });

test('Falcon\'s: a guard pressed inside 0.18 s of the blow parries it, staggers the striker and the riposte cuts; later, it is a plain block', () => {
  for (const [late, want] of [[0.1, true], [PARRY_WINDOW + 0.05, false]] as const) {
    const enc = world();
    const g = new Guards();
    g.stance = STANCES.falcon;
    const r = new Rider('sabre');
    const a = enc.spawn('raider', AT.x, AT.z + 1.8, { group: 't_p' }) as Actor;
    a.aggro = true;
    setPose(a, 'strike', 0.3, 'slash');
    r.blocking = true;
    g.update(1, r, true, enc);
    g.update(1 + late, r, false, enc);
    const hp = a.hp;
    const parried = g.parry(blow(a), r, enc);
    assert.equal(parried, want, `pressed ${late.toFixed(2)} s before: ${want ? 'a parry' : 'a block'}`);
    if (want) {
      assert.equal(a.pose, 'stagger', 'the striker is thrown off his line');
      assert.ok(a.hp < hp, 'the riposte cut him');
      assert.deepEqual(g.log.map((e) => e.what), ['parried', 'riposte']);
      assert.deepEqual(r.performed, ['slash3']);
    } else assert.equal(g.log.length, 0);
  }
  // in another stance the same timing is a block
  const enc = world();
  const g = new Guards();
  g.stance = STANCES.whirlwind;
  const r = new Rider('sabre');
  const a = enc.spawn('raider', AT.x, AT.z + 1.8, { group: 't_p' }) as Actor;
  r.blocking = true;
  g.update(1, r, false, enc);
  assert.equal(g.parry(blow(a), r, enc), false, 'Whirlwind does not parry');
});

test('Whirlwind steps aside out of the line of the one coming and turns to it; Herder\'s steps back from it', () => {
  for (const st of [STANCES.whirlwind, STANCES.herder]) {
    const enc = world();
    const g = new Guards();
    g.stance = st;
    const r = new Rider(st.weapon);
    r.yaw = 1.0;
    const w = enc.spawn('wolf', AT.x + 4, AT.z, { group: 't_s' }) as Actor; // due east of him
    w.aggro = true;
    g.update(1, r, true, enc);
    assert.equal(r.rushes.length, 1, `${st.name} steps on the press`);
    assert.equal(r.rushes[0].turn, false, 'without turning his back to it');
    const to = Math.atan2(4, 0);
    const off = Math.abs(angleDelta(to, r.rushes[0].yaw));
    if (st.guard === 'sidestep') {
      assert.ok(Math.abs(off - Math.PI / 2) < 1e-6, `aside, at right angles to the wolf (${off.toFixed(2)} rad)`);
      assert.ok(Math.abs(angleDelta(r.yaw, to)) < 1e-6, 'and turned to face it');
    } else {
      assert.ok(Math.abs(off - Math.PI) < 1e-6, `back, straight away from the wolf (${off.toFixed(2)} rad)`);
      assert.equal(r.yaw, 1.0, 'facing as he was');
    }
    g.update(1.1, r, false, enc);
    assert.equal(r.rushes.length, 1, 'once a press');
  }
});

test('Impaler\'s: the set spear stops a rush in its 30° cone with a heavy blow, and lets one outside it by', () => {
  for (const [ang, want] of [[0.2, true], [0.5, false]] as const) {
    const enc = world();
    const g = new Guards();
    g.stance = STANCES.impaler;
    const r = new Rider('spear');
    r.blocking = true;
    const b = enc.spawn('boar', AT.x + Math.sin(ang) * 3, AT.z + Math.cos(ang) * 3, { group: 't_i' }) as Actor;
    b.aggro = true;
    setPose(b, 'charge', 2, 'charge');
    b.vx = -Math.sin(ang) * 9;
    b.vz = -Math.cos(ang) * 9;
    const hp = b.hp;
    g.update(1, r, false, enc);
    if (want) {
      assert.equal(b.pose, 'stagger', 'stopped on the point');
      assert.ok(b.vx === 0 && b.vz === 0, 'its run is over');
      assert.ok(hp - b.hp > 0, 'and it took the blow');
      assert.deepEqual(g.log.map((e) => e.what), ['set']);
    } else {
      assert.equal(b.pose, 'charge', `${(ang * 180 / Math.PI).toFixed(0)}° off: outside the cone, it runs on`);
      assert.equal(g.log.length, 0);
    }
  }
  // the spear is set only while the guard is held
  const enc = world();
  const g = new Guards();
  g.stance = STANCES.impaler;
  const r = new Rider('spear');
  const b = enc.spawn('boar', AT.x, AT.z + 3, { group: 't_i' }) as Actor;
  setPose(b, 'charge', 2, 'charge');
  g.update(1, r, false, enc);
  assert.equal(b.pose, 'charge', 'no guard held, no spear set');
});

test('Herder\'s sweeps push what they hit back 2.5 m', () => {
  const enc = world();
  const a = stage(enc, 'many');
  const z0 = a.z;
  const hits = strike(enc, STANCES.herder, COMBO.spear[1]);
  assert.equal(hits.length, 1);
  for (let i = 0; i < 40; i++) enc.update(DT, i * DT, 'day');
  const moved = a.z - z0;
  assert.ok(Math.abs(moved - HERD_PUSH) < 0.35, `pushed ${moved.toFixed(2)} m`);
  console.log(`# a wolf swept by Herder's slid ${moved.toFixed(2)} m`);
});

console.log(`# ${passed} stance tests passed`);
