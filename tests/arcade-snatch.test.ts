// The snatch from the saddle, arcade (Jake's play, 2026-12-15: the riding quests "need to feel way easier, stickier,
// and arcadey"). A lost lamb (Five Lost Lambs), a ribbon, a feather: the game takes it up as he rides over it, no
// press (game.ts snatchFind each frame). Bad riders come at a lamb from 60 m on six bearings and steer at it as it
// was 0.4 s ago, turning 2.2 rad/s, aim off by 0.5-3 m to one side (the seed's), at one pace:
// - a galloper at a full gallop, 14.8 m/s;
// - a chaser at a canter, 8.6 m/s;
// - a trotter, 4.4 m/s.
// Done when each takes it on the first pass (before he is 10 m past it) at every seed; a rider who sits his horse
// 6 m off it never does; and on foot it is the walk-up pickup, not the snatch.
// Run: node tests/arcade-snatch.test.ts (ARCADE=0 for the snatch without its assist)

import assert from 'node:assert/strict';
import { ARCADE } from '../src/game/pressure.ts';
import { snatchFind } from '../src/play/finds.ts';

declare const process: { env: Record<string, string | undefined> };
if (process.env.ARCADE === '0') ARCADE.on = false;
const DT = 1 / 60;
const LAG = 24;
const PACE = { galloper: 14.8, chaser: 8.6, trotter: 4.4, idle: 0 } as const;
type Way = keyof typeof PACE;

let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

/** He rides at the lamb; the time he takes it, or null if he is 10 m past it (or 60 s go by) without. */
function pass(way: Way, seed: number): number | null {
  const lamb = { id: 'lamb_1', kind: 'lamb', x: 0, z: 0, taken: false, shown: true };
  const a = (seed - 1) * 1.05;
  const r = { x: Math.cos(a) * 60, z: Math.sin(a) * 60, yaw: 0, speed: PACE[way], mounted: true };
  if (way === 'idle') {
    r.x = Math.cos(a) * 6;
    r.z = Math.sin(a) * 6;
  }
  r.yaw = Math.atan2(-r.x, -r.z);
  // his aim: the lamb, off to one side by 0.5-3 m
  const side = (seed % 2 ? 1 : -1) * (0.5 + 0.5 * (seed - 1));
  const seen: { x: number; z: number }[] = [];
  let closest = Infinity;
  for (let t = 0; t < 60; t += DT) {
    const px = -Math.cos(r.yaw);
    const pz = Math.sin(r.yaw);
    seen.push({ x: lamb.x + px * side, z: lamb.z + pz * side });
    const g = seen[Math.max(0, seen.length - 1 - LAG)];
    const d = Math.hypot(g.x - r.x, g.z - r.z);
    if (d > 0.3 && closest > 12) {
      const to = Math.atan2(g.x - r.x, g.z - r.z);
      const off = Math.atan2(Math.sin(to - r.yaw), Math.cos(to - r.yaw));
      r.yaw += Math.max(-2.2 * DT, Math.min(2.2 * DT, off));
    }
    r.x += Math.sin(r.yaw) * r.speed * DT;
    r.z += Math.cos(r.yaw) * r.speed * DT;
    if (snatchFind([lamb], r)) return t;
    const dl = Math.hypot(lamb.x - r.x, lamb.z - r.z);
    closest = Math.min(closest, dl);
    if (closest < 12 && dl > closest + 10) return null;
  }
  return null;
}

for (const way of ['galloper', 'chaser', 'trotter'] as const) {
  test(`a ${way} takes the lamb up on his first pass, at every seed`, () => {
    const ts = [1, 2, 3, 4, 5, 6].map((seed) => pass(way, seed));
    const line = ts.map((t) => (t === null ? 'past it' : t.toFixed(1) + ' s')).join(', ');
    if (process.env.ARCADE === '0') return line;
    for (const [i, t] of ts.entries()) assert.ok(t !== null, `seed ${i + 1}: rode past it (${line})`);
    return line;
  });
}

test('a rider who sits his horse 6 m from it never takes it', () => {
  for (let seed = 1; seed <= 6; seed++) assert.equal(pass('idle', seed), null, `seed ${seed}`);
});

test('on foot it is the walk-up pickup, not the snatch; grave gold is never snatched', () => {
  const lamb = { id: 'l', kind: 'lamb', x: 0, z: 0, taken: false, shown: true };
  assert.equal(snatchFind([lamb], { x: 1, z: 0, speed: 1.9, mounted: false }), null);
  const gold = { id: 'g', kind: 'cache', x: 0, z: 0, taken: false, shown: true };
  assert.equal(snatchFind([gold], { x: 0.5, z: 0, speed: 6, mounted: true }), null);
});

console.log(`${passed} arcade snatch tests passed`);
