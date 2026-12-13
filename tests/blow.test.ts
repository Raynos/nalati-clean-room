// A blow's weight and a foe's tell (order 4.9a, mechanics; the look of a blow
// is the Fable lane's). The hold of the picture on a hit is the graphics
// book's (9.7: light 50 ms, heavy 90, kill 80, boss 260), and every windup
// but a boss's is long enough to read: TELL_MIN at any level, FAIR_WINDUP
// below level 4, the wolf's run-in bite and the mother's combo too, which
// set their windup without a fresh turn.
// Run: node tests/blow.test.ts

import assert from 'node:assert/strict';
import { FAIR_WINDUP, tellSecs, windup } from '../src/game/ai/common.ts';
import type { Actor, AiWorld } from '../src/game/ai/types.ts';
import { HIT_STOP, TELL_MIN, hitStopFor } from '../src/game/fight-body.ts';

let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

const foe = (tier: string, solo = 0): Actor => ({ def: { tier }, mem: { solo }, pose: 'idle', poseT: 0, poseDur: 0, attack: '' }) as unknown as Actor;
const at = (level: number): AiWorld => ({ player: { level } }) as unknown as AiWorld;

test('the hold of the picture is the book\'s: light 50 ms, heavy 90, kill 80, boss 260', () => {
  assert.equal(hitStopFor({}), 0.05);
  assert.equal(hitStopFor({ heavy: true }), 0.09);
  assert.equal(hitStopFor({ killed: true }), 0.08);
  assert.equal(hitStopFor({ killed: true, heavy: true }), 0.09);
  assert.equal(hitStopFor({ killed: true, boss: true }), 0.26);
  assert.equal(hitStopFor({ crit: true }), 0.05 + HIT_STOP.crit);
});

test('a shot far off holds a breath; its head shot and its kill hold more', () => {
  assert.equal(hitStopFor({ shot: true }), HIT_STOP.shot);
  assert.ok(hitStopFor({ shot: true, crit: true }) > HIT_STOP.shot);
  assert.equal(hitStopFor({ shot: true, killed: true }), HIT_STOP.kill);
});

test('no foe but a boss winds up for less than TELL_MIN, at any level', () => {
  assert.equal(tellSecs(foe('normal'), at(8), 0.2), TELL_MIN);
  assert.equal(tellSecs(foe('elite'), at(8), 0.2), TELL_MIN);
  assert.equal(tellSecs(foe('normal'), at(8), 0.9), 0.9);
  assert.equal(tellSecs(foe('boss'), at(8), 0.2), 0.2);
});

test('below level 4 a windup is the fair first\'s, unless the foe is a story duel (solo)', () => {
  assert.equal(tellSecs(foe('normal'), at(2), 0.45), FAIR_WINDUP);
  assert.equal(tellSecs(foe('normal', 1), at(2), 0.2), TELL_MIN);
});

test('a windup set without a fresh turn (the run-in bite) is held to the same tell', () => {
  const a = foe('normal');
  windup(a, at(2), 0.45, 'bite');
  assert.equal(a.pose, 'windup');
  assert.equal(a.attack, 'bite');
  assert.equal(a.poseDur, FAIR_WINDUP);
  windup(a, at(6), 0.2, 'combo');
  assert.equal(a.poseDur, TELL_MIN);
});

console.log(`# ${passed} passed`);
