// The fighting body (V2-BUILD 7.10, order 3.3): the player, a raider and a
// wight are V1's one human with one set of guards, hits and falls. The same
// guard, the same blow and the same fall, played on each, give the animator
// the same weights at every step (so the same pose for the same time). The
// raider and the wight are the real Encounters' actors, reacting by their
// brains' own rule (src/game/ai/common.ts react); the player's timers are his
// (src/actors/player.ts hurt and update), and all three go through
// src/game/fight-body.ts as the game does. And a strike shows inside a tenth
// of a second of the press (the rest of 7.10's check, the motion board and the
// planted feet, is the new motion's, order 3.4a).
// Run: node tests/fight-body.test.ts

import assert from 'node:assert/strict';
import * as THREE from 'three';
import { HumanAnimator } from '../src/actors/animator.ts';
import { Human } from '../src/actors/humanoid.ts';
import { Emitter } from '../src/core/events.ts';
import { resetBoards, setPose } from '../src/game/ai/common.ts';
import type { Actor } from '../src/game/ai/types.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { FIGHT_BODY, actorReaction, playerReaction, react, staggerSecs } from '../src/game/fight-body.ts';
import { createLogic } from '../src/game/logic.ts';
import type { EncounterHost } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';

const DT = 1 / 60;
const AT = { x: 2000, z: 2000 };
const PHASE = 'night';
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
  heightAt: () => 0, blocked: () => false, roomAnchor: () => null, storm: () => 0, hitPlayer: () => false,
  onSpawn() {}, onRemove() {}, onDeath() {}, onActorHit() {}, onTelegraph() {}, onShot() {}, onImpact() {}, onStrike() {}, onCue() {},
};

/** The script: a guard for 0.5 s from 0.1 s, a blow of force 0.6 at 1.0 s, the death blow at 2.2 s; to 3.2 s. */
const GUARD = [0.1, 0.6], BLOW = 1.0, FORCE = 0.6, DEATH = 2.2, END = 3.2;
type Trace = Array<[number, number, number]>;

/** The player: his own timers, as src/actors/player.ts keeps them. */
function playerTrace(): Trace {
  const s = { block: 0, hit: 0, dead: 0 };
  let hitT = 0, staggerT = 0, staggerDur = 0, alive = true;
  const out: Trace = [];
  for (let k = 0, t = 0; t < END; k++, t = k * DT) {
    if (Math.abs(t - BLOW) < DT / 2) {
      // hurt(): a knock of 3 m/s is a force of 0.6
      hitT = FIGHT_BODY.flinchSecs;
      staggerT = staggerDur = staggerSecs(Math.min(1, 3 / 5));
    }
    if (Math.abs(t - DEATH) < DT / 2) alive = false;
    react(s, playerReaction(t >= GUARD[0] && t < GUARD[1], hitT, staggerT, staggerDur, alive), DT);
    out.push([s.block, s.hit, s.dead]);
    hitT = Math.max(0, hitT - DT);
    staggerT = Math.max(0, staggerT - DT);
  }
  return out;
}

/** A raider or a wight in the real simulation, its brain's own reactions; the view's flinch as actorviews.ts keeps it. */
function actorTrace(enemy: string): { trace: Trace; poses: string[] } {
  resetBoards();
  const bus = new Emitter<GameEvents>();
  let enc: Encounters;
  const logic = createLogic(bus, { phase: () => PHASE, playerPos: () => enc.player, isMounted: () => false }, new MemStorage(), { seed: 3 });
  enc = new Encounters(logic, bus, null, host, { seed: 3 });
  // the player near but away (a minigame's rider: no one picks a fight with him): the brain does only what it is made to
  Object.assign(enc.player, { x: AT.x + 6, z: AT.z, y: 0, alive: true, away: true });
  const a = enc.spawn(enemy, AT.x, AT.z, { group: 't_body' }) as Actor;
  assert.ok(a, enemy);
  // the dead are up out of the ground already (risen; a sleeping wight is hidden and takes nothing)
  if (a.def.archetype === 'wight') Object.assign(a, { hidden: false, invulnerable: false, pose: 'idle' }).mem.risen = 1;
  const s = { block: 0, hit: 0, dead: 0 };
  let flinch = 0;
  const out: Trace = [];
  const poses: string[] = [];
  let time = 0;
  for (let k = 0, t = 0; t < END; k++, t = k * DT) {
    if (Math.abs(t - GUARD[0]) < DT / 2) setPose(a, 'block', GUARD[1] - GUARD[0]);
    if (Math.abs(t - BLOW) < DT / 2) {
      // squared up to him, so the blow is not an ambush (an ambush staggers a quarter second longer)
      a.aggro = true;
      enc.damage(a, 1, 'sabre', a.x - 1, a.z, FORCE);
      flinch = 1;
    }
    if (Math.abs(t - DEATH) < DT / 2) enc.damage(a, 1e6, 'sabre', a.x - 1, a.z, FORCE);
    time += DT;
    enc.update(DT, time, PHASE);
    const f = a.poseDur > 0.01 ? Math.min(1, Math.max(0, a.poseT / a.poseDur)) : 0;
    react(s, actorReaction(a.pose, f, flinch, a.alive), DT);
    out.push([s.block, s.hit, s.dead]);
    poses.push(a.alive ? a.pose : 'dead');
    flinch = Math.max(0, flinch - DT / FIGHT_BODY.flinchSecs);
  }
  return { trace: out, poses };
}

test('guard, stagger and fall: the player, a raider and a wight give the animator the same weights for the same time', () => {
  const player = playerTrace();
  const seen: string[] = [];
  for (const enemy of ['raider', 'wight']) {
    const { trace, poses } = actorTrace(enemy);
    assert.ok(poses.includes('block') && poses.includes('stagger'), `${enemy} guarded and staggered (${[...new Set(poses)].join(', ')})`);
    let worst = 0, at = 0;
    // the brain ends a pose on the step its clock reaches the pose's length, the player's timer a step either side
    // of that by rounding: each step is matched against the player's at the same time, give or take one step
    for (let i = 1; i < player.length - 1; i++) {
      let d = Infinity;
      for (const k of [i - 1, i, i + 1]) d = Math.min(d, Math.max(...[0, 1, 2].map((j) => Math.abs(player[k][j] - trace[i][j]))));
      if (d > worst) { worst = d; at = i; }
    }
    seen.push(`${enemy}: worst ${worst.toFixed(4)} at ${(at * DT).toFixed(2)} s`);
    assert.ok(worst < 0.02, `${enemy} differs from the player by ${worst.toFixed(4)} at ${(at * DT).toFixed(2)} s: ${JSON.stringify(trace[at])} against ${JSON.stringify(player[at])}`);
  }
  console.log('# ' + seen.join('; '));
});

test('the timings: the guard is up inside 0.2 s, a stagger is V1\'s length, the fall is down inside 0.6 s', () => {
  const p = playerTrace();
  const up = p.findIndex(([b], i) => i * DT >= GUARD[0] && b > 0.95) * DT - GUARD[0];
  assert.ok(up > 0 && up < 0.2, `guard up in ${up.toFixed(2)} s`);
  const st = staggerSecs(FORCE);
  assert.equal(st, 0.4);
  const endHit = p.findIndex(([, h], i) => i * DT > BLOW && h === 0) * DT - BLOW;
  assert.ok(Math.abs(endHit - st) < 2 * DT, `the stagger ends after ${endHit.toFixed(2)} s, V1's ${st}`);
  const down = p.findIndex(([, , d], i) => i * DT > DEATH && d > 0.95) * DT - DEATH;
  assert.ok(down > 0 && down < 0.6, `fallen in ${down.toFixed(2)} s`);
  console.log(`# guard up in ${up.toFixed(2)} s; stagger ${endHit.toFixed(2)} s; fallen in ${down.toFixed(2)} s`);
});

test('a strike shows inside a tenth of a second of the press: the sword hand is 5 cm on its way', () => {
  const seen: string[] = [];
  // the player's skill moves (src/play/skills.ts) and his plain cuts
  for (const [clip, dur] of [['slash1', 0.45], ['slash2', 0.62], ['slash3', 0.5], ['thrust', 0.58], ['sweep', 0.64]] as const) {
    const h = new Human('coat_blue', null);
    h.hold('melee');
    const an = new HumanAnimator(h, 0.5);
    an.s.stance = 'sabre';
    an.s.grounded = true;
    for (let i = 0; i < 60; i++) an.update(DT);
    const hand = new THREE.Vector3();
    const rest = new THREE.Vector3();
    h.root.updateMatrixWorld(true);
    h.gripR.getWorldPosition(rest);
    let shown = -1;
    for (let k = 1; k <= 30; k++) {
      // the press: perform() sets the act, and his update hands it to the animator the same frame
      an.s.act = clip;
      an.s.actT = (k * DT) / dur;
      an.update(DT);
      h.root.updateMatrixWorld(true);
      h.gripR.getWorldPosition(hand);
      if (hand.distanceTo(rest) > 0.05) { shown = k * DT; break; }
    }
    seen.push(`${clip} ${shown.toFixed(3)} s`);
    assert.ok(shown > 0 && shown <= 0.1 + 1e-9, `${clip} shows at ${shown.toFixed(3)} s`);
  }
  console.log('# ' + seen.join('; '));
});

console.log(`# ${passed} fighting body tests passed`);
