// The move up is an arcade game (Jake's play, 2026-12-15: "its mostly all the horse riding based quests that need
// to be arcadey"). Chapter 8's last beat (src/game/move-up.ts), Marat's flock taken up the Coiling Dragon road, is
// judged here by riders who ride it badly, from the river camp:
//
//  - the chaser: he rides straight at the middle of the flock still on the move, at a canter he never eases, turning
//    as wide as a horse does, and knows of the flock only what it was 0.4 s ago. He does not know the crossroads,
//    the brink, or that a horse coming on fast scatters sheep;
//  - the header: he rides at a place 8 m ahead of the flock's middle, on the road on (he "rides point", badly);
//  - the trotter: as the chaser, at a trot he never quickens.
//
// Each must bring the whole flock up to the high camp on every seed, in about four minutes (the string goes at a
// canter while he is with the flock); and a rider who takes the point and then sits there must lose some.
// Run: node tests/arcade-move-up.test.ts            (ARCADE=0 to see it without its assist; DEBUG=1 the ride each 20 s)

import assert from 'node:assert/strict';
import { MoveUp, UP } from '../src/game/move-up.ts';
import type { NoticeWorld } from '../src/game/notice.ts';
import { ARCADE } from '../src/game/pressure.ts';

declare const process: { env: Record<string, string | undefined> };
const DT = 1 / 30;
const DEBUG = !!process.env.DEBUG;
if (process.env.ARCADE === '0') ARCADE.on = false;
let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

const DUSK: NoticeWorld = { cover: () => 0, scent: () => 1, light: () => 0.6 };
const CANTER = 8.5;
const TROT = 4.4;
/** he knows the flock as it was this many steps ago (0.4 s) */
const LAG = 12;

type Way = 'chaser' | 'header' | 'trotter' | 'idle';
interface Out { done: boolean; secs: number; arrived: number; lost: string[] }

function ride(seed: number, way: Way, secs: number): Out {
  const m = new MoveUp(DUSK, 11 + seed * 7);
  const r = { x: m.route[0].x, z: m.route[0].z, yaw: Math.atan2(m.route[22].x - m.route[0].x, m.route[22].z - m.route[0].z), speed: 0 };
  const seen: Array<{ x: number; z: number }> = [];
  let logT = 0;
  for (; m.t < secs && !m.done; ) {
    const mid = m.middle();
    let x = mid.x, z = mid.z;
    if (way === 'header') {
      const p = m.route[Math.min(m.length, Math.round(m.flockAlong()) + 8)];
      x = p.x;
      z = p.z;
    }
    seen.push({ x, z });
    const c = seen[Math.max(0, seen.length - 1 - LAG)];
    // (the idle rider rides up to the flock to take the point, and sits there)
    const want = way === 'idle' ? (m.going ? 0 : TROT) : way === 'trotter' ? TROT : CANTER;
    if (Math.hypot(c.x - r.x, c.z - r.z) > 0.3) {
      const to = Math.atan2(c.x - r.x, c.z - r.z);
      const off = Math.atan2(Math.sin(to - r.yaw), Math.cos(to - r.yaw));
      r.yaw += Math.max(-2.2 * DT, Math.min(2.2 * DT, off));
    }
    r.speed += Math.max(-5 * DT, Math.min(3 * DT, want - r.speed));
    r.x += Math.sin(r.yaw) * r.speed * DT;
    r.z += Math.cos(r.yaw) * r.speed * DT;
    m.update(DT, { x: r.x, z: r.z, speed: r.speed, mounted: true });
    if (DEBUG && (logT += DT) >= 20) {
      logT = 0;
      console.log(`  ${way} t ${m.t.toFixed(0)} lead ${m.lead.toFixed(0)}/${m.length} flock ${m.flockAlong().toFixed(0)} arrived ${m.arrived().length} lost ${m.lost().join(',')} rider ${r.x.toFixed(0)},${r.z.toFixed(0)} sheep ${m.sheep.filter((s) => s.state === 'flock').map((s) => s.idx + (s.a.panic > 0 ? '!' : '')).join(',')}`);
    }
  }
  return { done: m.done, secs: m.t, arrived: m.arrived().length, lost: m.sheep.filter((s) => s.state === 'lost').map((s) => s.id.replace('sheep_', '') + ' ' + s.why) };
}

const say = (o: Out): string => `${o.done ? 'in' : 'not in'} at ${o.secs.toFixed(0)} s, ${o.arrived} of ${UP.sheep} arrived${o.lost.length ? ' (lost ' + o.lost.join(', ') + ')' : ''}`;
const SEEDS = process.env.SEED ? [Number(process.env.SEED)] : [1, 2, 3, 4, 5, 6];

for (const way of ['chaser', 'header', 'trotter'] as Way[]) {
  if (process.env.WAY && process.env.WAY !== way) continue;
  test(`the ${way} brings the whole flock up on every seed`, () => {
    const outs = SEEDS.map((seed) => ride(seed, way, 1500));
    const lines = outs.map((o, i) => `seed ${SEEDS[i]}: ${say(o)}`).join('; ');
    if (ARCADE.on && !process.env.SHOW) {
      for (const o of outs) {
        assert.ok(o.done, lines);
        assert.equal(o.arrived, UP.sheep, `the whole flock: ${lines}`);
        assert.ok(o.secs < 245, `in about four minutes, the string at a canter with him: ${lines}`);
      }
    }
    return lines;
  });
}

test('a rider who takes the point and sits there loses some', () => {
  const o = ride(1, 'idle', 1500);
  assert.ok(o.arrived < UP.sheep, say(o));
  return say(o);
});

console.log(`# ${passed} passed`);
