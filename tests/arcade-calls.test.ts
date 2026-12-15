// The valley's riding calls are arcade games (Jake's play, 2026-12-15: "its mostly all the horse riding based quests
// that need to be arcadey"). The stampede, the caravan, the storm's foals and the procession (src/play/calls.ts) are
// judged here by riders who answer them badly, from 250 m off when the call goes up (as tests/calls.test.ts):
//
//  - the chaser: he rides straight at the call's thing (the herd's front, the camels, the nearest foal still out and
//    then the yurt, the procession's last rider), at a canter he never eases, turning as wide as a horse does, and
//    knows of it only what it was 0.4 s ago;
//  - the header: he rides at a place 8 m ahead of it, on the way it is going (the foals: 8 m past the foal, from
//    him; the procession, whose eyes he must keep out of: at its middle rider);
//  - the trotter: as the chaser, at a trot he never quickens.
//
// The raiders at the caravan are calls.test's stand-in: four wait by the road, ride at the camels once they are
// near, and fall to a rider who comes within 3 m. Each bad rider must answer each call on every seed, in his first
// try and in well under half its time (the procession walks its own pace: he must follow it to the mounds); and a
// rider who sits where he heard the call must lose it.
// Run: node tests/arcade-calls.test.ts            (ARCADE=0 to see them without their assist)

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents, TimePhase } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { type Logic, createLogic } from '../src/game/logic.ts';
import { ARCADE } from '../src/game/pressure.ts';
import { CALL, type CallRider, Calls } from '../src/play/calls.ts';
import { getPoi } from '../src/world/layout.ts';

declare const process: { env: Record<string, string | undefined> };
if (process.env.ARCADE === '0') ARCADE.on = false;
const DT = 1 / 30;
const CANTER = 8.6;
const TROT = 4.4;
/** he knows the call as it was this many steps ago (0.4 s) */
const LAG = 12;

class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

interface Foe { x: number; z: number; alive: boolean }
interface P { x: number; z: number }

let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

type Way = 'chaser' | 'header' | 'trotter' | 'idle' | 'face' | 'yurt';
interface Out { won: boolean; kept: string; secs: number }

/** The road's place `s` m along (the caravan's, the procession's path). */
function along(pts: P[], s: number): P {
  let rest = Math.max(0, s);
  for (let i = 1; i < pts.length; i++) {
    const L = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    if (rest <= L || i === pts.length - 1) {
      const t = Math.min(1, rest / L);
      return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, z: pts[i - 1].z + (pts[i].z - pts[i - 1].z) * t };
    }
    rest -= L;
  }
  return pts[pts.length - 1];
}

function answer(id: string, way: Way, seed: number): Out {
  const bus = new Emitter<GameEvents>();
  const ph = { v: 'day' as TimePhase };
  const storage = new MemStorage();
  const L: Logic = createLogic(bus, { phase: () => ph.v, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, storage, { seed: 5 });
  L.reset();
  for (let n = 0; n < 400 && L.questState('mq_stones') !== 'done'; n++) L.debugStep();
  while (L.level < 14) L.addXp(L.xpToNext);
  L.clock(9);
  const foes: Foe[] = [];
  const calls = new Calls(L, { foes: () => foes.filter((f) => f.alive) });
  const def = DATA.happenings[id];
  const at = (() => { try { return getPoi(def.poi!); } catch { return { x: def.x!, z: def.z! }; } })();
  if (def.phases && !def.phases.includes(ph.v)) ph.v = def.phases[0];
  // he is 250 m off when the call goes up, on one of six bearings
  const a = Math.PI + (seed - 1) * 0.35;
  const r = { x: at.x + Math.cos(a) * 250, z: at.z + Math.sin(a) * 250, yaw: 0, speed: 0 };
  assert.ok(L.startHappening(id), `${id} goes up`);
  calls.start(id, seed);
  const c = calls.on!;
  if (c.kind === 'caravan') for (let i = 0; i < 4; i++) foes.push({ x: 150 + i * 4 + (seed % 3), z: 20 + i - (seed % 2) * 3, alive: true });
  const yurt = getPoi('herd_yurt');
  const seen: P[] = [];
  let t = 0;
  for (; t < def.seconds + 5 && !c.done; t += DT) {
    // what he rides at
    let goal: P = { x: r.x, z: r.z };
    if (c.kind === 'stampede') {
      const f = c.front;
      goal = way === 'header' ? { x: f.x + Math.cos(f.heading) * 8, z: f.z + Math.sin(f.heading) * 8 } : { x: f.x, z: f.z };
    } else if (c.kind === 'caravan') goal = way === 'header' ? along(CALL.caravan.road, c.caravan.s + 8) : { x: c.caravan.x, z: c.caravan.z };
    else if (c.kind === 'storm') {
      const out = c.foals.filter((f) => !f.in && Math.hypot(f.x - r.x, f.z - r.z) > CALL.storm.followR);
      out.sort((p, q) => Math.hypot(p.x - r.x, p.z - r.z) - Math.hypot(q.x - r.x, q.z - r.z));
      const f = out[0];
      if (!f) goal = { x: yurt.x, z: yurt.z };
      else if (way === 'header') {
        const d = Math.hypot(f.x - r.x, f.z - r.z) || 1;
        goal = { x: f.x + ((f.x - r.x) / d) * 8, z: f.z + ((f.z - r.z) / d) * 8 };
      } else goal = { x: f.x, z: f.z };
    } else if (c.kind === 'procession') goal = way === 'header' ? c.column[Math.floor(c.column.length / 2)] : c.column[c.column.length - 1];
    // (the two who must still lose: one who rides into the procession's eyes, 8 m ahead of its head on its way; one who
    // rides to the yurt and waits there for the foals)
    if (way === 'face') goal = along(CALL.procession.path, c.s + 8);
    if (way === 'yurt') goal = { x: yurt.x, z: yurt.z };
    seen.push({ x: goal.x, z: goal.z });
    const g = seen[Math.max(0, seen.length - 1 - LAG)];
    const want = way === 'idle' ? 0 : way === 'trotter' ? TROT : CANTER;
    if (Math.hypot(g.x - r.x, g.z - r.z) > 0.3) {
      const to = Math.atan2(g.x - r.x, g.z - r.z);
      const off = Math.atan2(Math.sin(to - r.yaw), Math.cos(to - r.yaw));
      r.yaw += Math.max(-2.2 * DT, Math.min(2.2 * DT, off));
    }
    r.speed += Math.max(-5 * DT, Math.min(3 * DT, want - r.speed));
    r.x += Math.sin(r.yaw) * r.speed * DT;
    r.z += Math.cos(r.yaw) * r.speed * DT;
    // the stand-in raiders: they ride at the camels once near them, and fall to a rider who reaches them
    if (c.kind === 'caravan') {
      for (const f of foes) {
        if (!f.alive) continue;
        const d = Math.hypot(f.x - c.caravan.x, f.z - c.caravan.z);
        if (d < 45 && d > 1) {
          f.x += ((c.caravan.x - f.x) / d) * 3 * DT;
          f.z += ((c.caravan.z - f.z) / d) * 3 * DT;
        }
        if (Math.hypot(f.x - r.x, f.z - r.z) < 3) {
          f.alive = false;
          bus.emit('enemy:killed', { def: DATA.enemies.raider, group: 'hap_caravan', x: f.x, y: 0, z: f.z, mounted: true, weaponClass: 'sabre' });
        }
      }
    }
    const rider: CallRider = { x: r.x, z: r.z, speed: r.speed, mounted: true };
    L.update(DT);
    calls.update(DT, rider);
  }
  const kept = L.kept(`call:${id}`) ?? '-';
  return { won: L.completions(id) > 0, kept, secs: t };
}

const CALLS: Array<{ id: string; good: string; ways: Way[] }> = [
  { id: 'hap_stampede', good: 'turned', ways: ['chaser', 'header', 'trotter'] },
  { id: 'hap_caravan', good: 'through', ways: ['chaser', 'header', 'trotter'] },
  { id: 'hap_storm_front', good: 'in', ways: ['chaser', 'header', 'trotter'] },
  { id: 'hap_ghost_procession', good: 'followed', ways: ['chaser', 'header', 'trotter'] },
];
const SEEDS = process.env.SEED ? [Number(process.env.SEED)] : [1, 2, 3, 4, 5, 6];

for (const k of CALLS) {
  if (process.env.CALL && !k.id.includes(process.env.CALL)) continue;
  const limit = DATA.happenings[k.id].seconds;
  for (const way of k.ways) {
    test(`${DATA.quests[k.id].title}: the ${way} answers it on every seed`, () => {
      const outs = SEEDS.map((s) => answer(k.id, way, s));
      const lines = outs.map((o, i) => `${SEEDS[i]}: ${o.kept} ${o.secs.toFixed(0)} s`).join(', ');
      if (ARCADE.on && !process.env.SHOW) {
        for (const o of outs) {
          assert.ok(o.won && o.kept === k.good, lines);
          if (k.id !== 'hap_ghost_procession') assert.ok(o.secs < limit * 0.5, `in well under half its ${limit} s: ${lines}`);
        }
      }
      return lines;
    });
  }
  test(`${DATA.quests[k.id].title}: a rider who sits where he heard it loses it`, () => {
    const o = answer(k.id, 'idle', 1);
    assert.ok(!o.won, `${o.kept} at ${o.secs.toFixed(0)} s`);
    return `${o.kept} at ${o.secs.toFixed(0)} s`;
  });
  const loser: Way | null = k.id === 'hap_ghost_procession' ? 'face' : k.id === 'hap_storm_front' ? 'yurt' : null;
  if (loser) {
    test(`${DATA.quests[k.id].title}: ${loser === 'face' ? 'a rider who rides in its eyes is seen' : 'a rider who waits at the yurt does not bring them all in'}`, () => {
      const outs = SEEDS.map((s) => answer(k.id, loser, s));
      const lines = outs.map((o, i) => `${SEEDS[i]}: ${o.kept} ${o.secs.toFixed(0)} s`).join(', ');
      for (const o of outs) assert.ok(!o.won, lines);
      return lines;
    });
  }
}

console.log(`# ${passed} passed`);
