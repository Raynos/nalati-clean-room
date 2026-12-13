// The pressure field (docs/V2-BUILD.md 7.4): its four checks, each seeded, ten runs each, on level open ground
// under the one wind (core/wind.ts), with the noticing service of 7.6 deciding who presses.
//   1. A rider at a walk 6 m behind twelve sheep drives them 40 m, and no sheep strays more than 6 m from the line.
//   2. The same rider at a gallop scatters them wider than 15 m.
//   3. A wolf lying 20 m off, unnoticed, moves nothing. When he stands, one sheep and no more than two break.
//   4. A rider on foot, crouched in tall grass with the wind blowing from the herd to him, reaches 15 m from a
//      wild horse before it moves. Standing in the open, he moves it at 30 m.
// Run: node tests/pressure.test.ts

import assert from 'node:assert/strict';
import { WindField } from '../src/core/wind.ts';
import type { NoticeWorld } from '../src/game/notice.ts';
import { ANIMALS, FIELD, Field, flockOf, type Animal, type Source } from '../src/game/pressure.ts';

const DT = 1 / 60;
const RUNS = 10;
const GAIT = { walk: 1.9, gallop: 14.8 }; // the horse's own (actors/gait.ts GAIT_TABLE)
const f1 = (v: number): string => v.toFixed(1);
let passed = 0;
function test(name: string, fn: () => string): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}: ${line}`);
}

interface Ground extends NoticeWorld {
  wind: WindField;
  /** tall grass (1 m) stands where this says */
  grass: (x: number, z: number) => boolean;
}

/** Level ground under the one wind, blowing the way `angle` says (x = sin, z = cos) at `base` m/s. */
function ground(angle: number, base = 3, grass: (x: number, z: number) => boolean = () => false): Ground {
  const wind = new WindField();
  wind.set(angle, base, 0.8, 0);
  return { wind, grass, cover: (x, z) => (grass(x, z) ? 1 : 0), scent: (fx, fz, tx, tz) => wind.scentFactor(fx, fz, tx, tz), light: () => 1 };
}

/** Twelve sheep grazing in a flock round (0, 0), no two closer than they stand. */
function flock(F: Field, n = 12): Animal[] {
  const out: Animal[] = [];
  while (out.length < n) {
    const a = F.rand() * Math.PI * 2, r = Math.sqrt(F.rand()) * 3.2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (out.some((s) => Math.hypot(s.x - x, s.z - z) < FIELD.near + 0.1)) continue;
    out.push(F.add(ANIMALS.sheep, x, z, F.rand() * Math.PI * 2, out.length === 0));
  }
  return out;
}

const centre = (A: Animal[]): { x: number; z: number } => ({ x: A.reduce((s, a) => s + a.x, 0) / A.length, z: A.reduce((s, a) => s + a.z, 0) / A.length });

/** Move a source at `speed` along +z for one step. */
function ride(s: Source, speed: number): void {
  s.vx = 0;
  s.vz = speed;
  s.speed = speed;
  s.z += speed * DT;
}

/** A rider on the line x = 0, six metres behind the hindmost of twelve sheep, riding +z at `speed`. */
function drive(seed: number, speed: number, secs: number, stopAt = Infinity): { gone: number; stray: number; width: number; strays: number; panics: number; secs: number } {
  const F = new Field(ground(seed * 1.7), seed);
  const A = flock(F);
  for (let i = 0; i < 120; i++) F.step(DT); // they graze a moment first
  const c0 = centre(A);
  const rider = F.source('rider', 'rider', 0, Math.min(...A.map((a) => a.z)) - 6, 2.4);
  let stray = 0, t = 0;
  for (; t < secs; t += DT) {
    ride(rider, speed);
    F.step(DT);
    for (const a of A) stray = Math.max(stray, Math.abs(a.x));
    if (centre(A).z - c0.z >= stopAt) break;
  }
  const xs = A.map((a) => a.x);
  return { gone: centre(A).z - c0.z, stray, width: Math.max(...xs) - Math.min(...xs), strays: flockOf(A).strays.length, panics: F.events.filter((e) => e.type === 'panic').length, secs: t };
}

// ------------------------------------------------------------ 1. at a walk

test('1. a rider at a walk 6 m behind twelve sheep drives them 40 m, and no sheep strays more than 6 m from the line', () => {
  let worst = 0, longest = 0;
  for (let seed = 1; seed <= RUNS; seed++) {
    const r = drive(seed, GAIT.walk, 90, 40);
    assert.ok(r.gone >= 40, `seed ${seed}: the flock went ${f1(r.gone)} m in ${f1(r.secs)} s`);
    assert.ok(r.stray <= 6, `seed ${seed}: a sheep strayed ${f1(r.stray)} m from the line`);
    assert.equal(r.strays, 0, `seed ${seed}: ${r.strays} left the flock`);
    assert.equal(r.panics, 0, `seed ${seed}: ${r.panics} panicked`);
    worst = Math.max(worst, r.stray);
    longest = Math.max(longest, r.secs);
  }
  return `${RUNS} seeds, 40 m in ${f1(longest)} s at the longest, the widest stray ${f1(worst)} m, none left the flock, none panicked`;
});

// ------------------------------------------------------------ 2. at a gallop

test('2. the same rider at a gallop scatters them wider than 15 m', () => {
  let least = Infinity, most = 0;
  for (let seed = 1; seed <= RUNS; seed++) {
    const r = drive(seed, GAIT.gallop, 6);
    assert.ok(r.width > 15, `seed ${seed}: the flock is ${f1(r.width)} m wide`);
    assert.ok(r.panics >= 6, `seed ${seed}: ${r.panics} panicked`);
    least = Math.min(least, r.width);
    most = Math.max(most, r.width);
  }
  return `${RUNS} seeds, the flock ${f1(least)} to ${f1(most)} m wide across his line six seconds on`;
});

// ------------------------------------------------------------ 3. the wolf

test('3. a wolf lying 20 m off, unnoticed, moves nothing; when he stands, one sheep and no more than two break from the flock', () => {
  let ones = 0, twos = 0, shift = 0, heads = 0;
  for (let seed = 1; seed <= RUNS; seed++) {
    // the wind blows a different way each run; he lies in a stand of tall grass, the flock grazes in the open
    const bearing = seed * 2.399;
    const wx = Math.sin(bearing) * 20, wz = Math.cos(bearing) * 20;
    const G = ground(seed * 0.9 + 0.3, 2 + (seed % 3), (x, z) => Math.hypot(x - wx, z - wz) < 5);
    const F = new Field(G, seed);
    const A = flock(F);
    const wolf = F.source('wolf', 'wolf', wx, wz, 0.45);
    const c0 = centre(A);
    let pressed = 0, known = 0, up = false;
    for (let t = 0; t < 12; t += DT) {
      F.step(DT);
      for (const a of A) {
        pressed = Math.max(pressed, a.pressed);
        known = Math.max(known, F.notice.level(a.id, wolf.id));
        if (a.look === wolf.id) up = true;
      }
    }
    const c1 = centre(A);
    assert.equal(pressed, 0, `seed ${seed}: he lies still and presses ${pressed}`);
    assert.ok(known < 1, `seed ${seed}: he lies still and is noticed`);
    // with the wind from him a ewe may half scent him and lift her head: that is not noticing, and moves nothing
    if (up) heads++;
    assert.ok(Math.hypot(c1.x - c0.x, c1.z - c0.z) < 1.5, `seed ${seed}: the grazing flock moved ${f1(Math.hypot(c1.x - c0.x, c1.z - c0.z))} m`);
    assert.equal(flockOf(A).strays.length, 0, `seed ${seed}: the grazing flock is not one`);
    // he stands: he shows above the grass
    wolf.height = 1.05;
    for (let t = 0; t < 8; t += DT) F.step(DT);
    const broke = F.events.filter((e) => e.type === 'broke').length;
    const { flock: body, strays } = flockOf(A);
    assert.ok(broke >= 1 && broke <= 2, `seed ${seed}: ${broke} broke`);
    assert.equal(strays.length, broke, `seed ${seed}: ${strays.length} are out of the flock, ${broke} broke`);
    assert.equal(body.length, 12 - broke);
    for (const a of body) assert.ok(F.notice.level(a.id, wolf.id) >= 1, `seed ${seed}: one of the flock has not noticed him`);
    const c2 = centre(body);
    shift = Math.max(shift, Math.hypot(c2.x - c1.x, c2.z - c1.z));
    if (broke === 1) ones++;
    else twos++;
  }
  return `${RUNS} seeds, a wind from a different quarter each: lying he is noticed by none and presses nothing (in ${heads} runs a head came up to the scent of him); standing, one broke in ${ones} runs and two in ${twos}, and the rest gave ground together, ${f1(shift)} m at most`;
});

// ------------------------------------------------------------ 4. the wild horse

/** A man walks at a wild horse from 60 m; how far off he is when it first moves. */
function stalk(seed: number, crouched: boolean): number {
  const bearing = seed * 1.13;
  const ux = Math.sin(bearing), uz = Math.cos(bearing);
  // the wind blows from the horse to him; crouched, he is in tall grass all the way
  const F = new Field(ground(bearing, 2 + (seed % 4) * 0.5, () => crouched), seed);
  const horse = F.add(ANIMALS.wild, 0, 0, seed * 0.7);
  const speed = crouched ? 1 + (seed % 3) * 0.15 : 1.4;
  const man = F.source('rider', 'man', ux * 60, uz * 60, crouched ? 0.95 : 1.7);
  for (let t = 0; t < 90; t += DT) {
    // he walks at the horse, wherever its grazing has taken it
    const dx = horse.x - man.x, dz = horse.z - man.z, d = Math.hypot(dx, dz);
    man.vx = (dx / d) * speed;
    man.vz = (dz / d) * speed;
    man.speed = speed;
    man.x += man.vx * DT;
    man.z += man.vz * DT;
    F.step(DT);
    if (horse.speed > 0.3 && horse.pressed > 0) return Math.hypot(man.x - horse.x, man.z - horse.z);
  }
  return 0;
}

test('4. on foot, crouched in tall grass with the wind from the herd to him, he reaches 15 m from a wild horse before it moves; standing in the open he moves it at 30 m', () => {
  let c0 = Infinity, c1 = 0, s0 = Infinity, s1 = 0;
  for (let seed = 1; seed <= RUNS; seed++) {
    const c = stalk(seed, true);
    const s = stalk(seed, false);
    // (the wind is from where the horse stood to him; a few steps of its grazing put him a hair off that line)
    assert.ok(c > 11 && c <= 15.3, `seed ${seed}: crouched, it moved at ${c.toFixed(2)} m`);
    assert.ok(s >= 27 && s <= 33, `seed ${seed}: standing, it moved at ${f1(s)} m`);
    c0 = Math.min(c0, c);
    c1 = Math.max(c1, c);
    s0 = Math.min(s0, s);
    s1 = Math.max(s1, s);
  }
  return `${RUNS} seeds: crouched it moved at ${f1(c0)} to ${f1(c1)} m, standing at ${f1(s0)} to ${f1(s1)} m`;
});

console.log(`# ${passed} passed`);
