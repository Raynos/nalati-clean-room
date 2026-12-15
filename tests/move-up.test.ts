// The move up (order 6.6). Done when: a bot rides it well and badly, the two saves differ in which animals arrived,
// each plays on, and a save made half-way resumes there. Built from the Captain's fall: a save at chapter 8's end.
// The bots are riders in the saddle with the real pressure field over the real route (src/game/move-up.ts).
// Run: node tests/move-up.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { createLogic } from '../src/game/logic.ts';
import { MoveUp, UP, type UpRider, brinkDist } from '../src/game/move-up.ts';
import type { NoticeWorld } from '../src/game/notice.ts';
import { currentSite, SITE } from '../src/game/site.ts';
import { MOVE_UP_STEP, finishMoveUp, moveUpArrived, moveUpDue } from '../src/play/move-up-job.ts';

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

const DUSK: NoticeWorld = { cover: () => 0, scent: () => 1, light: () => 0.6 };
const DT = 1 / 10;

type Policy = (m: MoveUp, r: UpRider, dt: number) => void;

function toward(r: UpRider, x: number, z: number, pace: number, dt: number): void {
  const d = Math.hypot(x - r.x, z - r.z), step = Math.min(d, pace * dt);
  if (d > 1e-6) {
    r.x += ((x - r.x) / d) * step;
    r.z += ((z - r.z) / d) * step;
  }
  r.speed = d > 0.2 ? pace : 0;
}

/** Riding well: point, a little ahead of the flock at its pace; a sheep straying, ridden round on her far side and brought back. */
const well: Policy = (m, r, dt) => {
  const mid = m.middle();
  const strays = m.sheep.filter((s) => s.state === 'flock' && Math.hypot(s.a.x - mid.x, s.a.z - mid.z) > 14);
  if (strays.length) {
    const s = strays.sort((a, b) => Math.hypot(b.a.x - mid.x, b.a.z - mid.z) - Math.hypot(a.a.x - mid.x, a.a.z - mid.z))[0];
    const dx = s.a.x - mid.x, dz = s.a.z - mid.z, d = Math.hypot(dx, dz) || 1;
    toward(r, s.a.x + (dx / d) * 8, s.a.z + (dz / d) * 8, 4.5, dt);
    return;
  }
  const i = Math.min(m.length, Math.round(m.flockAlong()) + 18);
  toward(r, m.route[i].x, m.route[i].z, 2.2, dt);
};

/** Riding badly: at a gallop up and down through the flock, never minding a stray. */
const badly: Policy = (m, r, dt) => {
  const fa = Math.round(m.flockAlong());
  const k = Math.floor(m.t / 6) % 2;
  const i = Math.max(0, Math.min(m.length, fa + (k ? 35 : -25)));
  toward(r, m.route[i].x, m.route[i].z, 11, dt);
};

/** A move up without its assist (UP_ARCADE): riding well and badly are told apart by the field's own rules (the bad riders with the assist are tests/arcade-move-up.test.ts). */
function bare(): MoveUp {
  const m = new MoveUp(DUSK);
  m.arcade = false;
  return m;
}

function ride(policy: Policy, m = new MoveUp(DUSK), r: UpRider = { x: m.route[0].x, z: m.route[0].z, speed: 0, mounted: true }, until = (mm: MoveUp) => mm.done) {
  for (let n = 0; n < 40000 && !until(m); n++) {
    policy(m, r, DT);
    m.update(DT, r);
  }
  return { m, r };
}

/** A save at the Captain's fall: chapter 8 done, and the move up to come. */
function atTheCaptainsFall() {
  const bus = new Emitter<GameEvents>();
  const L = createLogic(bus, { phase: () => 'dusk', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, new MemStorage(), { seed: 5 });
  L.reset();
  // (order 6.7: the chapter ends in the move, its step after the seal is brought home)
  for (let n = 0; n < 900 && L.progress('mq_stones')?.step !== MOVE_UP_STEP; n++) L.debugStep();
  assert.ok(moveUpDue(L), 'the move is due at the Captain\'s fall');
  return L;
}

const results: Record<string, { arrived: string[]; lost: string[]; t: number; events: string[] }> = {};

test('the route goes from the river camp by the crossroads and above the brink to the high camp', () => {
  const m = new MoveUp(DUSK);
  assert.ok(Math.hypot(m.route[0].x - SITE.river.x, m.route[0].z - SITE.river.z) < 1);
  const end = m.route[m.length];
  assert.ok(Math.hypot(end.x - SITE.high.x, end.z - SITE.high.z) < 1);
  assert.ok(m.route.some((p) => Math.hypot(p.x - UP.cross.x, p.z - UP.cross.z) < 6), 'through the crossroads');
  assert.ok(Math.min(...m.route.map((p) => brinkDist(p.x, p.z))) < 12, 'above the brink');
  return `${m.length} m`;
});

for (const [name, policy] of [['well', well], ['badly', badly]] as const) {
  test(`a bot rides the move up ${name}, to the end`, () => {
    const { m } = ride(policy, bare());
    assert.ok(m.done, `done (t ${m.t.toFixed(0)} s, lead ${m.lead.toFixed(0)} of ${m.length})`);
    results[name] = { arrived: m.arrived(), lost: m.lost(), t: m.t, events: m.events.filter((e) => e.type !== 'arrived').map((e) => e.type + ('id' in e ? ':' + e.id : '') + ('why' in e ? ':' + e.why : '')) };
    return `${m.arrived().length} of ${UP.sheep} arrived in ${(m.t / 60).toFixed(1)} min; lost ${m.lost().join(', ') || 'none'}`;
  });
}

test('the two rides differ in which animals arrived; riding well brings more of them up', () => {
  const a = results.well, b = results.badly;
  assert.ok(JSON.stringify(a.arrived) !== JSON.stringify(b.arrived), "the same animals arrived");
  assert.ok(a.arrived.length > b.arrived.length, `well ${a.arrived.length}, badly ${b.arrived.length}`);
  assert.ok(b.events.some((e) => e === 'behind' || e.startsWith('behind:') || e === 'brink'), `a sign before a loss (${b.events.join(' ')})`);
  // nothing is lost without its sign before it
  for (const e of b.events.filter((x) => x.startsWith('lost:'))) {
    const [, id, why] = e.split(':');
    const sign = why === 'brink' ? 'brink' : 'behind:' + id;
    assert.ok(b.events.indexOf(sign) >= 0 && b.events.indexOf(sign) < b.events.indexOf(e), `${e} without its sign`);
  }
  return `well ${a.arrived.length}, badly ${b.arrived.length}`;
});

test('each save plays on: the camp stands at the high camp, what arrived is kept, and the chain goes on to the end', () => {
  for (const policy of [well, badly]) {
    const L = atTheCaptainsFall();
    const { m } = ride(policy);
    finishMoveUp(L, m);
    assert.equal(currentSite(L), 'high');
    assert.deepEqual(moveUpArrived(L), m.arrived());
    for (let n = 0; n < 900 && L.questState('mq_khan') !== 'done'; n++) L.debugStep();
    assert.equal(L.questState('mq_khan'), 'done');
    assert.equal(currentSite(L), 'high');
  }
});

test('a save made half-way resumes there', () => {
  const { m, r } = ride(well, undefined, undefined, (mm) => mm.lead > mm.length / 2);
  const snap = JSON.parse(JSON.stringify(m.save()));
  const m2 = new MoveUp(DUSK).load(snap);
  assert.equal(m2.lead, m.lead);
  for (let i = 0; i < m.sheep.length; i++) {
    assert.equal(m2.sheep[i].state, m.sheep[i].state);
    assert.ok(Math.hypot(m2.sheep[i].a.x - m.sheep[i].a.x, m2.sheep[i].a.z - m.sheep[i].a.z) < 1e-6);
  }
  const { m: end } = ride(well, m2, { ...r });
  assert.ok(end.done);
  return `half-way at ${m.lead.toFixed(0)} m; resumed and done with ${end.arrived().length} arrived`;
});

void DATA;
console.log(`\n${passed} passed`);
