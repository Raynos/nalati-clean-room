// The five calls (order 5.4). Done when: a bot answers each both well and badly, and a test finds the result kept.
// The bot here is a scripted rider at the horse's own paces (walk 1.9, canter 8.6, gallop 14.8 m/s), played through
// src/play/calls.ts and the game's logic; the wolves and raiders are a small stand-in for the encounter simulation
// (they come at the flock or the camels, and fall to a rider who reaches them).
// Run: node tests/calls.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents, TimePhase } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { type Logic, createLogic } from '../src/game/logic.ts';
import { ARCADE } from '../src/game/pressure.ts';
import { CALL, type CallRider, Calls, SIGN_RANGE } from '../src/play/calls.ts';
import { getPoi } from '../src/world/layout.ts';

// the calls' own rules, well and badly, without their assist (CALLS_ARCADE: the bad riders are tests/arcade-calls.test.ts)
ARCADE.on = false;

class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

interface Foe { x: number; z: number; alive: boolean }
interface World { L: Logic; bus: Emitter<GameEvents>; calls: Calls; foes: Foe[]; ph: TimePhase; storage: MemStorage }

function world(storage = new MemStorage()): World {
  const bus = new Emitter<GameEvents>();
  const w = { ph: 'day' as TimePhase } as World;
  const L = createLogic(bus, { phase: () => w.ph, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, storage, { seed: 5 });
  L.reset();
  for (let n = 0; n < 400 && L.questState('mq_stones') !== 'done'; n++) L.debugStep();
  assert.equal(L.questState('mq_stones'), 'done');
  while (L.level < 10) L.addXp(L.xpToNext);
  Object.assign(w, { L, bus, storage, foes: [] as Foe[] });
  w.calls = new Calls(L, { foes: () => w.foes.filter((f) => f.alive) });
  bus.on('quest:done', (e) => w.calls.noteDone(e.quest.id));
  L.clock(9);
  return w;
}

const DT = 1 / 20;
const toward = (r: CallRider, x: number, z: number, pace: number, dt: number): void => {
  const d = Math.hypot(x - r.x, z - r.z);
  const step = Math.min(d, pace * dt);
  if (d > 1e-6) { r.x += ((x - r.x) / d) * step; r.z += ((z - r.z) / d) * step; }
  r.speed = d > 0.5 ? pace : 0;
};

/** Run a call to its end with a policy that moves the rider each step; also steps the stand-in foes. */
function play(w: World, id: string, policy: (r: CallRider, t: number) => void, foes?: (dt: number, r: CallRider) => void): string {
  const def = DATA.happenings[id];
  const at = (() => { try { return getPoi(def.poi!); } catch { return { x: def.x!, z: def.z! }; } })();
  // the rider is 250 m off when the call goes up: inside the sign's reach
  const r: CallRider = { x: at.x - 250, z: at.z, speed: 0, mounted: true };
  if (def.phases && !def.phases.includes(w.ph)) w.ph = def.phases[0];
  assert.ok(w.L.startHappening(id), `${id} goes up`);
  w.calls.start(id, 2);
  const sign = w.calls.sign!;
  assert.ok(sign && sign.range >= SIGN_RANGE && Math.hypot(sign.x - r.x, sign.z - r.z) < SIGN_RANGE, `${id}: its sign (${sign?.kind}) is in reach`);
  for (let t = 0; t < def.seconds + 5 && !w.calls.on!.done; t += DT) {
    policy(r, t);
    foes?.(DT, r);
    w.L.update(DT);
    w.calls.update(DT, r);
  }
  assert.ok(w.calls.on!.done, `${id} has ended`);
  assert.equal(w.L.happeningLeft(id), undefined, `${id}'s quest is over`);
  return w.L.kept(`call:${id}`)!;
}

/** Wolves: four come at the flock from the north-east; a rider within 3 m of one kills it. */
function wolfPack(w: World): (dt: number, r: CallRider) => void {
  const flock = getPoi('corral');
  w.foes = [0, 1, 2, 3].map((i) => ({ x: flock.x + 50 + i * 3, z: flock.z - 50 + i * 2, alive: true }));
  return (dt, r) => {
    for (const f of w.foes) {
      if (!f.alive) continue;
      const d = Math.hypot(f.x - flock.x, f.z - flock.z);
      if (d > 3) { f.x += ((flock.x - f.x) / d) * 4 * dt; f.z += ((flock.z - f.z) / d) * 4 * dt; }
      if (Math.hypot(f.x - r.x, f.z - r.z) < 3) {
        f.alive = false;
        w.bus.emit('enemy:killed', { def: DATA.enemies.wolf, group: 'hap_wolf_raid', x: f.x, y: 0, z: f.z, mounted: true, weaponClass: 'sabre' });
      }
    }
  };
}

/** Raiders: four wait by the road and ride at the camels once they come near; a rider within 3 m of one kills him. */
function raiders(w: World): (dt: number, r: CallRider) => void {
  w.foes = [0, 1, 2, 3].map((i) => ({ x: 150 + i * 4, z: 20 + i, alive: true }));
  return (dt, r) => {
    const cv = w.calls.on!.caravan;
    for (const f of w.foes) {
      if (!f.alive) continue;
      const d = Math.hypot(f.x - cv.x, f.z - cv.z);
      if (d < 45 && d > 1) { f.x += ((cv.x - f.x) / d) * 3 * dt; f.z += ((cv.z - f.z) / d) * 3 * dt; }
      if (Math.hypot(f.x - r.x, f.z - r.z) < 3) {
        f.alive = false;
        w.bus.emit('enemy:killed', { def: DATA.enemies.raider, group: 'hap_caravan', x: f.x, y: 0, z: f.z, mounted: true, weaponClass: 'sabre' });
      }
    }
  };
}

const firstFoe = (w: World): Foe | undefined => w.foes.find((f) => f.alive);
let passed = 0;
const results: string[] = [];
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log('ok   ' + name);
}

/** Each call, well and badly: what the valley keeps, and that it keeps it for a day of the clock and over a save. */
function both(id: string, good: string, bad: RegExp, well: (w: World) => [(r: CallRider, t: number) => void, ((dt: number, r: CallRider) => void)?],
  badly: (w: World) => [(r: CallRider, t: number) => void, ((dt: number, r: CallRider) => void)?]): void {
  test(`${DATA.quests[id].title}: answered well keeps '${good}', and badly keeps ${bad}; kept for a day and over a save`, () => {
    const a = world();
    const [p1, f1] = well(a);
    const k1 = play(a, id, p1, f1);
    assert.equal(k1, good, `${id} answered well`);
    assert.ok(a.L.completions(id) >= 1, `${id}'s quest is done`);
    a.L.clock(23); a.L.clock(2); a.L.clock(8.5);
    assert.equal(a.L.kept(`call:${id}`), good, 'kept the next morning');
    a.L.save();
    const back = createLogic(new Emitter<GameEvents>(), { phase: () => 'day', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, a.storage);
    assert.ok(back.load());
    back.clock(8.6);
    assert.equal(back.kept(`call:${id}`), good, 'kept over a save');
    back.clock(10);
    assert.equal(back.kept(`call:${id}`), undefined, 'gone a day after');

    const b = world();
    const [p2, f2] = badly(b);
    const k2 = play(b, id, p2, f2);
    assert.ok(bad.test(k2), `${id} answered badly: ${k2}`);
    assert.equal(b.L.completions(id), 0, `${id}'s quest is not done`);
    b.L.clock(20);
    assert.ok(bad.test(b.L.kept(`call:${id}`) ?? ''), 'kept that evening');
    results.push(`${id}: well '${k1}', badly '${k2}'`);
  });
}

const flock = getPoi('corral');
both('hap_wolf_raid', 'whole', /^short:\d+$/,
  // well: gallop to the flock, then meet each wolf before it is in
  (w) => [(r) => { const f = firstFoe(w); const d = Math.hypot(r.x - flock.x, r.z - flock.z); if (d > 6 || !f) toward(r, flock.x, flock.z, 14.8, DT); else toward(r, f.x, f.z, 8.6, DT); }, wolfPack(w)],
  // badly: he hangs back on the far side of the camp
  (w) => [(r) => toward(r, flock.x - 120, flock.z, 1.9, DT), wolfPack(w)]);

both('hap_stampede', 'turned', /^over$/,
  // well: ride for the front on the brink's side, alongside it at a gallop, and hold there until it turns
  (w) => [(r) => {
    const f = w.calls.on!.front, S = CALL.stampede;
    const side = Math.sign((S.brink.x - f.x) * -Math.sin(f.heading) + (S.brink.z - f.z) * Math.cos(f.heading)) || 1;
    toward(r, f.x + Math.cos(f.heading) * 5 - Math.sin(f.heading) * 8 * side, f.z + Math.sin(f.heading) * 5 + Math.cos(f.heading) * 8 * side, 14.8, DT);
    r.speed = 10;
  }],
  // badly: he watches from where he was
  () => [(r) => { r.speed = 0; }]);

both('hap_caravan', 'through', /^robbed$/,
  // well: ride to the camels and keep by them; meet any raider who comes within 40 m of them
  (w) => [(r) => {
    const cv = w.calls.on!.caravan;
    const f = w.foes.find((o) => o.alive && Math.hypot(o.x - cv.x, o.z - cv.z) < 40);
    if (f) toward(r, f.x, f.z, 14.8, DT);
    else toward(r, cv.x + 6, cv.z + 4, Math.hypot(r.x - cv.x, r.z - cv.z) > 20 ? 14.8 : 1.9, DT);
  }, raiders(w)],
  // badly: he never comes to the camels
  (w) => [(r) => { r.speed = 0; }, raiders(w)]);

const yurt = getPoi('herd_yurt');
both('hap_storm_front', 'in', /^out:5$/,
  // well: ride out to the nearest foal still out, then lead him in at a canter
  (w) => [(r) => {
    const c = w.calls.on!;
    const following = c.foals.find((f) => !f.in && Math.hypot(f.x - r.x, f.z - r.z) < CALL.storm.followR);
    if (following) toward(r, yurt.x, yurt.z, 8.6, DT);
    else {
      const out = c.foals.filter((f) => !f.in).sort((a, b) => Math.hypot(a.x - r.x, a.z - r.z) - Math.hypot(b.x - r.x, b.z - r.z))[0];
      if (out) toward(r, out.x, out.z, 14.8, DT);
    }
  }],
  // badly: he rides to the yurt and waits there
  () => [(r) => toward(r, yurt.x, yurt.z, 8.6, DT)]);

/** A place on the procession's path `s` m along it (before its start: back along its first leg). */
function onPath(s: number): { x: number; z: number } {
  const P = CALL.procession.path;
  if (s < 0) {
    const L = Math.hypot(P[1].x - P[0].x, P[1].z - P[0].z);
    return { x: P[0].x + ((P[1].x - P[0].x) / L) * s, z: P[0].z + ((P[1].z - P[0].z) / L) * s };
  }
  let rest = s;
  for (let i = 1; i < P.length; i++) {
    const L = Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
    if (rest <= L || i === P.length - 1) {
      const t = Math.min(1, rest / L);
      return { x: P[i - 1].x + (P[i].x - P[i - 1].x) * t, z: P[i - 1].z + (P[i].z - P[i - 1].z) * t };
    }
    rest -= L;
  }
  return P[P.length - 1];
}
both('hap_ghost_procession', 'followed', /^seen$/,
  // well: come up behind the column and keep 50 m behind its head along its way
  (w) => [(r) => { const p = onPath(w.calls.on!.s - 50); toward(r, p.x, p.z, 14.8, DT); }],
  // badly: he rides straight at its head
  (w) => [(r) => { const h = w.calls.on!.column[0]; toward(r, h.x, h.z, 8.6, DT); }]);

console.log(results.join('\n'));
console.log(`calls: ${passed} ok`);
