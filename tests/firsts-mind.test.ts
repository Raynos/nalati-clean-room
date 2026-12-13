// His firsts that change his mind (order 5.10a; V2-PLAN 3, "What he learns"): for each of the three, the behaviour
// is there before its chapter and gone after it, for good, and the song has its line.
//  - chapter 10 (mq_riders, the Host riding past him on the ridge, order 7.2): before, a rider of the Host going by within 30 m makes
//    him shy, under the rider and loose; after, he stands for them, his ears and head on them;
//  - chapter 12 (mq_storm, the camp brought down in the storm, order 7.7): before, thunder close makes him shy; after, he stands;
//  - chapter 14 (The Empty Meadow; not built yet, so its flag): before, whistled with the wild herd 30 m off, he goes
//    to the herd first; after, he comes straight to you.
// The mind is run on flat open ground (pure: no world); the chapters are played through the logic.
// Run: node tests/firsts-mind.test.ts

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAITS } from '../src/actors/steed.ts';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { createLogic } from '../src/game/logic.ts';
import { FIRSTS, learned } from '../src/play/firsts.ts';
import { HorseMind, MIND, type Thing } from '../src/play/horse-mind.ts';
import type { PathGround } from '../src/play/horse-path.ts';
import { Song } from '../src/play/song.ts';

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

const DT = 1 / 60;
MIND.searchSlices = 30;
const FLAT: PathGround = { ground: () => 0, fits: () => true, roomy: () => true, water: () => 0 };

/** A horse on flat ground: his place, walked toward the mind's target at its pace. */
function horse(learnedAs: { dead: boolean; thunder: boolean; herd: boolean }) {
  const m = new HorseMind(FLAT, GAITS, 7);
  m.learned = { ...learnedAs };
  const h = { x: 0, z: 0, yaw: 0, speed: 0 };
  const step = (mounted: boolean, rx: number, rz: number, things: Thing[]): void => {
    const i = { dt: DT, x: h.x, z: h.z, yaw: h.yaw, speed: h.speed, mounted, rx, rz, things };
    m.update(i);
    if (mounted) return;
    const dx = m.tx - h.x, dz = m.tz - h.z, d = Math.hypot(dx, dz);
    h.speed = d > m.arrive ? m.pace : 0;
    if (d > 1e-6 && h.speed > 0) {
      h.yaw = Math.atan2(dx, dz);
      const s = Math.min(d, h.speed * DT);
      h.x += (dx / d) * s;
      h.z += (dz / d) * s;
    }
  };
  return { m, h, step };
}

/** Seconds of him under the rider with these things about; whether he shied, and whether his ears went to them. */
function ridden(l: { dead: boolean; thunder: boolean; herd: boolean }, secs: number, things: () => Thing[]): { shied: boolean; heeded: boolean } {
  const { m, step } = horse(l);
  let shied = false, heeded = false;
  for (let t = 0; t < secs; t += DT) {
    step(true, 0, 0, things());
    if (m.act === 'shy' || m.kick !== 0) shied = true;
    if (m.attend) heeded = true;
  }
  return { shied, heeded };
}

function logic() {
  const bus = new Emitter<GameEvents>();
  const L = createLogic(bus, { phase: () => 'night', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, new MemStorage(), { seed: 5 });
  L.reset();
  return { L, bus, song: new Song(L, bus) };
}

/** Play the chain up to a quest's step (the logic's own step, as the debug key does). */
function playTo(L: ReturnType<typeof logic>['L'], quest: string, step: number): void {
  for (let k = 0; k < 400; k++) {
    const p = L.progress(quest);
    if (p && !p.done && p.step >= step) return;
    if (!p && L.completions(quest) === 0) {
      // the chain to it: the first main quest not done
      L.debugStep();
      continue;
    }
    L.debugStep(quest);
  }
  throw new Error(`could not reach ${quest} step ${step}`);
}

const GREEN = { dead: false, thunder: false, herd: false };

test('chapter 10: before, he shies from the Host riding by; after it has ridden past him on the ridge, he stands for them', () => {
  const { L, bus, song } = logic();
  void bus;
  // a rider of the Host coming past 12 m off, at a canter
  let t = 0;
  const host = (): Thing[] => {
    t += DT;
    return [{ kind: 'dead', x: -40 + 9 * t, z: 12 }];
  };
  playTo(L, 'mq_riders', 2);
  assert.ok(!learned(L, 'dead'), 'not yet learned as the Host rides past');
  t = 0;
  const before = ridden({ ...GREEN, dead: learned(L, 'dead') }, 8, host);
  assert.ok(before.shied, 'green, he shies from the dead');
  L.debugStep('mq_riders');
  assert.ok(learned(L, 'dead'), 'the Host gone by, he has learned it, before the fight');
  t = 0;
  const after = ridden({ ...GREEN, dead: learned(L, 'dead') }, 8, host);
  assert.ok(!after.shied, 'learned, he does not shy');
  assert.ok(after.heeded, 'his ears still go to them');
  const f = FIRSTS.find((x) => x.id === 'dead')!;
  assert.ok(song.verses().find((v) => v.n === 10)?.lines.includes(f.words), 'the song has it, in chapter 10');
  return `"${f.words}"`;
});

test('chapter 12: before, thunder close makes him shy; after the move down, he stands for it', () => {
  const { L, song } = logic();
  let t = 0;
  // a strike 40 m off, heard the frame it is made, every 3 s
  const storm = (): Thing[] => {
    t += DT;
    return Math.floor(t / 3) !== Math.floor((t - DT) / 3) ? [{ kind: 'sound', x: 40, z: 0, range: 400, startle: true, thunder: true }] : [];
  };
  playTo(L, 'mq_storm', FIRSTS.find((x) => x.id === 'thunder')!.step);
  t = 0;
  const before = ridden({ ...GREEN, thunder: learned(L, 'thunder') }, 10, storm);
  assert.ok(before.shied, 'green, he shies at the thunder');
  L.debugStep('mq_storm');
  assert.ok(learned(L, 'thunder'));
  t = 0;
  const after = ridden({ ...GREEN, thunder: learned(L, 'thunder') }, 10, storm);
  assert.ok(!after.shied, 'learned, he does not shy at thunder');
  // (a startling sound that is not thunder still startles him: only the thunder is learned)
  t = 0;
  const shout = ridden({ ...GREEN, thunder: true }, 10, () => (storm().map((s) => ({ ...s, thunder: false }))));
  assert.ok(shout.shied, 'a shot or a shout still startles him');
  const f = FIRSTS.find((x) => x.id === 'thunder')!;
  assert.ok(song.verses().find((v) => v.n === 12)?.lines.includes(f.words), 'the song has it, in chapter 12');
  return `"${f.words}"`;
});

test('chapter 14: before, whistled by the herd he goes to it first; after, he comes straight to you', () => {
  const { L, bus, song } = logic();
  void bus;
  const herd: Thing[] = [{ kind: 'herd', x: 30, z: 0 }];
  const run = (l: typeof GREEN): { towardHerd: number; at: number } => {
    const { m, h, step } = horse(l);
    // the rider whistles from 40 m the other way
    const rx = -40, rz = 0;
    m.call({ dt: 0, x: h.x, z: h.z, yaw: h.yaw, speed: 0, mounted: false, rx, rz, things: herd });
    let towardHerd = 0;
    for (let t = 0; t < 20; t += DT) {
      step(false, rx, rz, herd);
      towardHerd = Math.max(towardHerd, h.x);
    }
    return { towardHerd, at: Math.hypot(h.x - rx, h.z - rz) };
  };
  assert.ok(!learned(L, 'herd'));
  const before = run({ ...GREEN, herd: learned(L, 'herd') });
  assert.ok(before.towardHerd > 5, `green, he goes toward the herd first (${before.towardHerd.toFixed(1)} m)`);
  // chapter 14 is not built: its step sets the flag
  L.setFlag('first:herd');
  assert.ok(learned(L, 'herd'));
  const after = run({ ...GREEN, herd: learned(L, 'herd') });
  assert.ok(after.towardHerd < 0.5, `learned, not a step toward the herd (${after.towardHerd.toFixed(1)} m)`);
  assert.ok(after.at < 4, `he comes to the rider (${after.at.toFixed(1)} m off)`);
  const f = FIRSTS.find((x) => x.id === 'herd')!;
  assert.ok(song.lines.some((l) => l.text === f.words), 'the song has it');
  return `green ${before.towardHerd.toFixed(1)} m toward the herd; learned ${after.towardHerd.toFixed(1)} m, and at the rider`;
});

test('the game hands the mind his firsts from the save, and the Host to his notice', () => {
  const game = readFileSync(new URL('../src/play/game.ts', import.meta.url).pathname, 'utf8');
  for (const id of ['dead', 'thunder', 'herd']) assert.ok(game.includes(`ml.${id} = learned(this.logic, '${id}');`), `game.ts sets ${id}`);
  assert.ok(game.includes("a.def.archetype === 'ghostRider') T.push({ kind: 'dead'"), 'the Host is noticed');
  assert.ok(/horseSense\.sound\([^\n]*, true\);/.test(game), 'a strike is thunder');
});

console.log(`firsts-mind: ${passed} ok`);
