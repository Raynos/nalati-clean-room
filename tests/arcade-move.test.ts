// The move down is an arcade game (Jake's play, 2026-12-15: "its mostly all the horse riding based quests that need
// to be arcadey"). Chapter 12's move (src/game/move.ts) is judged here, on the real solid world under node, by riders
// who ride it badly from the high camp:
//
//  - at the high camp each rides to the nearest load not yet roped and pulls up at it (a player stands at a load);
//  - on the road the chaser rides straight at the middle of the herd still on the move, at a canter he never eases,
//    turning as wide as a horse does, and knows of the herd only what it was 0.4 s ago. He does not know the brink,
//    the river, the storm, or that a horse coming on fast scatters them;
//  - the header rides at a place 8 m ahead of the herd's middle, on the way on, at the same canter;
//  - the trotter rides as the chaser, at a trot he never quickens.
//
// Each must bring the whole herd and every load to the road camp, on every seed (odd seeds by the bridge, even by the
// ford), in about four minutes (the string goes at a canter while he is up with the herd); and a rider who sits at
// the high camp must lose some.
// Run: node tests/arcade-move.test.ts            (ARCADE=0 to see it without its assist; DEBUG=1 the ride each 20 s)

import assert from 'node:assert/strict';
import { WindField } from '../src/core/wind.ts';
import { HOUSES, MoveDown, type MoveWorld, type Via } from '../src/game/move.ts';
import { ARCADE } from '../src/game/pressure.ts';
import { newSurface } from '../src/world/layout.ts';
import { buildWorld } from './world-fixture.ts';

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

const W = await buildWorld('high');
const S = newSurface();
const wind = new WindField();
wind.set(Math.PI / 2, 6, 1.4, 0);
const world: MoveWorld = {
  physics: W.physics,
  ground: W.ground,
  water: W.water,
  deck: (x, z) => W.props.deckAt(x, z) !== undefined,
  tall: (x, z) => W.zone.surfaceAt(x, z, S).tall,
  scent: (fx, fz, tx, tz) => wind.scentFactor(fx, fz, tx, tz),
  light: () => 0.7,
};

const CANTER = 8.6;
const TROT = 4.4;
/** he knows the herd as it was this many steps ago (0.4 s) */
const LAG = 12;

type Way = 'chaser' | 'header' | 'trotter' | 'idle';
interface Out { done: boolean; secs: number; arrived: number; of: number; lost: string[]; loadsLost: number }

function ride(seed: number, way: Way, secs: number): Out {
  const via: Via = seed % 2 ? 'bridge' : 'ford';
  const m = new MoveDown(world, via, seed * 7 + 1);
  const hc = HOUSES.elder.high;
  const r = { x: hc.x, z: hc.z + 3, yaw: 0, speed: 0 };
  const seen: Array<{ x: number; z: number }> = [];
  let logT = 0;
  for (; m.time < secs && m.phase !== 'done'; ) {
    let tx = r.x, tz = r.z, want = 0;
    if (way !== 'idle' && m.phase === 'load') {
      const open = m.loads.filter((l) => !l.roped && !m.riders.some((q) => m.loads[q.load] === l));
      if (open.length) {
        open.sort((a, b) => Math.hypot(a.x - r.x, a.z - r.z) - Math.hypot(b.x - r.x, b.z - r.z));
        tx = open[0].x;
        tz = open[0].z;
        want = Math.hypot(tx - r.x, tz - r.z) < 1.5 ? 0 : way === 'trotter' ? TROT : CANTER;
      }
    } else if (way !== 'idle') {
      const live = m.moving;
      if (live.length) {
        const cx = live.reduce((s, h) => s + h.animal.x, 0) / live.length, cz = live.reduce((s, h) => s + h.animal.z, 0) / live.length;
        let x = cx, z = cz;
        if (way === 'header') {
          const p = m.route.at(m.route.find(cx, cz).s + 8);
          x = p.x;
          z = p.z;
        }
        seen.push({ x, z });
      } else seen.push(m.route.at(m.route.length));
      const c = seen[Math.max(0, seen.length - 1 - LAG)];
      tx = c.x;
      tz = c.z;
      want = way === 'trotter' ? TROT : CANTER;
    }
    if (Math.hypot(tx - r.x, tz - r.z) > 0.3) {
      const to = Math.atan2(tx - r.x, tz - r.z);
      const off = Math.atan2(Math.sin(to - r.yaw), Math.cos(to - r.yaw));
      r.yaw += Math.max(-2.2 * DT, Math.min(2.2 * DT, off));
    }
    r.speed += Math.max(-5 * DT, Math.min(3 * DT, want - r.speed));
    const vx = Math.sin(r.yaw) * r.speed, vz = Math.cos(r.yaw) * r.speed;
    r.x += vx * DT;
    r.z += vz * DT;
    m.step(DT, { x: r.x, z: r.z, vx, vz, mounted: true });
    if (DEBUG && (logT += DT) >= 20) {
      logT = 0;
      const res = m.result();
      console.log(`  ${way} t ${m.time.toFixed(0)} ${m.phase} lead ${m.lead.toFixed(0)}/${m.route.length} held ${m.held} moving ${m.moving.length} lost ${res.lostAnimals.map((l) => l.id + ':' + l.why).join(',')} arrived ${res.arrived.length} rider ${r.x.toFixed(0)},${r.z.toFixed(0)} herd ${m.moving.map((h) => m.along(h.animal).s.toFixed(0) + (h.animal.panic > 0 ? '!' : '')).join(',')}`);
      if (process.env.DEBUG === '2') for (const h of m.moving) console.log('   ', h.id, h.animal.x.toFixed(1), h.animal.z.toFixed(1), 'off', m.along(h.animal).off.toFixed(1), 'v', h.animal.speed.toFixed(2), 'to', h.animal.to ? h.animal.to.x.toFixed(0) + ',' + h.animal.to.z.toFixed(0) : '-', 'g', W.ground(h.animal.x, h.animal.z).toFixed(1), 'w', W.water(h.animal.x, h.animal.z).toFixed(2));
    }
  }
  const res = m.result();
  return { done: m.phase === 'done', secs: m.time, arrived: res.arrived.length, of: m.herd.length, lost: res.lostAnimals.map((l) => l.id.replace(/^(mare|foal):/, (k) => k[0] + ':') + ' ' + l.why), loadsLost: res.lost };
}

const say = (o: Out): string => `${o.done ? 'in' : 'not in'} at ${o.secs.toFixed(0)} s, ${o.arrived} of ${o.of} arrived${o.lost.length ? ' (lost ' + o.lost.join(', ') + ')' : ''}, ${o.loadsLost} loads lost`;
const SEEDS = process.env.SEED ? [Number(process.env.SEED)] : [1, 2, 3, 4, 5, 6];

for (const way of ['chaser', 'header', 'trotter'] as Way[]) {
  if (process.env.WAY && process.env.WAY !== way) continue;
  test(`the ${way} brings the whole camp down on every seed`, () => {
    const outs = SEEDS.map((seed) => ride(seed, way, 1500));
    const lines = outs.map((o, i) => `seed ${SEEDS[i]}: ${say(o)}`).join('; ');
    if (ARCADE.on && !process.env.SHOW) {
      for (const o of outs) {
        assert.ok(o.done, lines);
        assert.equal(o.arrived, o.of, `the whole herd: ${lines}`);
        assert.equal(o.loadsLost, 0, `every load: ${lines}`);
        assert.ok(o.secs < 245, `in about four minutes, the load and the string at a canter with him: ${lines}`);
      }
    }
    return lines;
  });
}

test('a rider who sits at the high camp loses loads and herd', () => {
  const o = ride(1, 'idle', 1500);
  assert.ok(o.loadsLost > 0 || o.arrived < o.of, say(o));
  return say(o);
});

console.log(`# ${passed} passed`);
