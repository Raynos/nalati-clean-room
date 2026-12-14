// The bodies watch's rule (tools/gate/bodies/watch.js, QA B; the lead's call of 2026-12-13): two horses of the wild
// herd jostling in a press are a warning, a fault only past 1.0 m or the same two over 0.3 m for more than 2 s; a
// herd horse in the rider's horse, and any two horses that are not both the herd's, are faults past 0.3 m as before.
// The page script is run here on a made-up page: a window, a game whose frame does nothing, a herd of arrays.
// Run: node tests/bodies-watch.test.ts

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

declare const process: { env: Record<string, string | undefined> };
const SRC = readFileSync(new URL('../tools/gate/bodies/watch.js', import.meta.url).pathname, 'utf8');
let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

interface Report { frames: number; bad: number; warn: number; warnWorst: number; things: Record<string, number> }
/** a page with the rider on foot at the origin and herd horses at the given places (all heading +z) */
function page(n: number): { herd: { n: number; x: Float32Array; z: Float32Array; yaw: Float32Array; active: Uint8Array; role: Uint8Array }; run(frames: number): Report; G: Record<string, unknown> } {
  const herd = { n, x: new Float32Array(n), z: new Float32Array(n), yaw: new Float32Array(n), active: new Uint8Array(n).fill(1), role: new Uint8Array(n) };
  const G: Record<string, unknown> = {
    frame: () => {},
    player: { alive: true, room: '', mounted: false, pos: { x: 0, y: 0, z: -30 } },
    steed: null,
    combat: { enc: { actors: [] } },
    riding: { herd },
  };
  const w = globalThis as unknown as { window: Record<string, unknown> };
  w.window = { __game: G };
  new Function(SRC)();
  const S = w.window.__bodies as { install(): string; report(): Report };
  S.install();
  return {
    herd,
    G,
    run(frames: number) {
      for (let k = 0; k < frames; k++) (G.frame as (dt: number) => void)(1 / 60);
      return S.report();
    },
  };
}
/** two herd horses side by side, `d` m into each other */
function pair(p: ReturnType<typeof page>, d: number): void {
  p.herd.x[0] = 0; p.herd.x[1] = 1.0 - d; // two capsules of radius 0.5 side by side touch at 1.0 m
}

test('two of the herd 0.5 m into each other for 1 s: a warning, not a fault', () => {
  const p = page(2);
  pair(p, 0.5);
  const r = p.run(60);
  assert.equal(r.bad, 0);
  assert.equal(r.warn, 60);
  return `${r.warn} frames warned, to ${r.warnWorst} m`;
});

test('the same two held 0.5 m into each other past 2 s: a fault from then on', () => {
  const p = page(2);
  pair(p, 0.5);
  const r = p.run(150);
  assert.equal(r.warn, 120);
  assert.equal(r.bad, 30);
  return `${r.warn} warned, ${r.bad} faults`;
});

test('apart a frame, the count starts again: 1.5 s, apart, 1.5 s is no fault', () => {
  const p = page(2);
  pair(p, 0.5);
  p.run(90);
  pair(p, -0.2);
  p.run(1);
  pair(p, 0.5);
  const r = p.run(90);
  assert.equal(r.bad, 0);
  assert.equal(r.warn, 180);
});

test('two of the herd 0.9 m into each other for a frame: a warning', () => {
  const p = page(2);
  pair(p, 0.9);
  const r = p.run(1);
  assert.equal(r.bad, 0);
  assert.equal(r.warn, 1);
});

test('two of the herd 1.0 m into each other (their spines crossing, the most there is): a fault at once', () => {
  const p = page(2);
  p.herd.yaw[1] = Math.PI / 2;
  const r = p.run(1);
  assert.equal(r.bad, 1);
  assert.equal(r.warn, 0);
});

test('a herd horse 0.4 m into the rider\'s horse: a fault at once, as before', () => {
  const p = page(1);
  p.herd.x[0] = 0.6; p.herd.z[0] = -30;
  p.G.player = { alive: true, room: '', mounted: true, pos: { x: 0, y: 0, z: -30 } };
  p.G.steed = { yaw: 0 };
  const r = p.run(1);
  assert.equal(r.bad, 1);
  assert.deepEqual(Object.keys(r.things), ['player-horse / herd']);
});

if (!process.env.QUIET) console.log(`# ${passed} bodies watch tests passed`);
