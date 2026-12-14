// The stolen mares, rough (order 3.6). Done when: a bot plays it from the horn to the mares' return.
// The bot is a rider at the horse's own paces (walk 1.9, canter 8.6, gallop 14.8 m/s) played through src/play/mares.ts
// and the game's logic: the horn at night, the chase, the drive in the pressure field (cut the driven mares out and
// turn them west), the red camp, the picket line on foot, Karabas, his tent, and all twelve brought home. The wolves'
// and Karabas's fights are stand-ins (their kills and his strength as the encounter simulation gives them).
// Also: the drive failed (no rider turns them) starts again, and the beat is read back from a save.
// Run: node tests/mares.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents, TimePhase } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { MARES_QUEST } from '../src/game/data/quests-chapters.ts';
import { type Logic, createLogic } from '../src/game/logic.ts';
import type { NoticeWorld } from '../src/game/notice.ts';
import { MARES, MARES_AT, MARES_TUNE, Mares, type MaresRider } from '../src/play/mares.ts';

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

const NIGHT: NoticeWorld = { cover: () => 0, scent: () => 1, light: () => 0.7 };
const DT = 1 / 30;
const WALK = 1.9, CANTER = 8.6, GALLOP = 14.8;

interface W { L: Logic; bus: Emitter<GameEvents>; M: Mares; r: MaresRider; storage: MemStorage; events: string[] }

function world(storage = new MemStorage()): W {
  const bus = new Emitter<GameEvents>();
  const ph = { v: 'night' as TimePhase };
  const L = createLogic(bus, { phase: () => ph.v, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, storage, { seed: 5 });
  L.reset();
  for (let n = 0; n < 400 && L.questState('mq_eagle') !== 'done'; n++) L.debugStep();
  assert.equal(L.questState('mq_eagle'), 'done');
  while (L.level < 8) L.addXp(L.xpToNext);
  L.clock(22);
  const M = new Mares(L, NIGHT);
  const events: string[] = [];
  M.onEvent = (e) => events.push(e);
  return { L, bus, M, storage, events, r: { x: MARES_AT.corral.x, z: MARES_AT.corral.z, speed: 0, mounted: true } };
}

/** Move the rider toward a point at a pace this step. */
function toward(r: MaresRider, x: number, z: number, pace: number): number {
  const d = Math.hypot(x - r.x, z - r.z);
  const step = Math.min(d, pace * DT);
  if (d > 1e-6) {
    r.x += ((x - r.x) / d) * step;
    r.z += ((z - r.z) / d) * step;
  }
  r.speed = d > 0.3 ? pace : 0;
  return d;
}

/** The bot at the drive: ride wide round to its head, then come back at it through its middle, and again. */
function drivePolicy(w: W): () => void {
  let phase: 'round' | 'at' = 'round';
  return () => {
    const mid = w.M.middle();
    const ahead = w.M.mares.filter((m) => m.state === 'driven');
    if (!ahead.length) return;
    // the drive's way: from the raiders to its middle
    const rx = w.M.raiders.reduce((s, q) => s + q.x, 0) / w.M.raiders.length, rz = w.M.raiders.reduce((s, q) => s + q.z, 0) / w.M.raiders.length;
    const hd = Math.hypot(mid.x - rx, mid.z - rz) || 1, fx = (mid.x - rx) / hd, fz = (mid.z - rz) / hd;
    const along = (w.r.x - mid.x) * fx + (w.r.z - mid.z) * fz, across = (w.r.x - mid.x) * -fz + (w.r.z - mid.z) * fx;
    if (phase === 'round') {
      // out to one side, 30 m off, and past the head by 22 m
      const side = across >= 0 ? 1 : -1;
      const tx = mid.x + fx * 22 + -fz * 30 * side, tz = mid.z + fz * 22 + fx * 30 * side;
      if (toward(w.r, tx, tz, GALLOP) < 4 || (along > 18 && Math.abs(across) < 34)) phase = 'at';
    } else {
      // straight back at the nearest mare still driven, at a canter, and on past the raiders
      let near = ahead[0];
      for (const m of ahead) if (Math.hypot(m.x - w.r.x, m.z - w.r.z) < Math.hypot(near.x - w.r.x, near.z - w.r.z)) near = m;
      toward(w.r, near.x - fx * 4, near.z - fz * 4, CANTER);
      if (along < -MARES_TUNE.behind - 8) phase = 'round';
    }
  };
}

function playDrive(w: W, limit = 600): number {
  const policy = drivePolicy(w);
  let t = 0;
  for (; w.M.beat === 'drive' && t < limit; t += DT) {
    policy();
    w.M.update(DT, w.r);
  }
  return t;
}

test('a bot plays the stolen mares from the horn to the mares\' return', () => {
  const w = world();
  const { L, M, r } = w;
  assert.equal(M.horn(false), false, 'no horn by day');
  assert.ok(M.horn(true), 'the horn at night');
  assert.equal(L.questState(MARES_QUEST), 'active');
  assert.equal(M.beat, 'chase');
  assert.equal(M.mares.length, 12);
  assert.ok(M.mares.find((m) => m.id === 'ak_bie')!.state === 'tied', 'Marat\'s old mare is led ahead to be tied');
  const log: string[] = [];
  // the chase: east along the floor at a gallop
  let t = 0;
  for (; M.beat === 'chase' && t < 120; t += DT) {
    const mid = M.middle();
    toward(r, mid.x, mid.z, GALLOP);
    M.update(DT, r);
  }
  assert.equal(M.beat, 'drive', 'up with the drive');
  log.push(`caught in ${t.toFixed(0)} s`);
  // the drive
  const td = playDrive(w);
  assert.equal(M.beat, 'follow', `the drive passed (turned ${M.turned}, tries ${M.tries})`);
  const kept = M.kept;
  assert.ok(M.turned >= MARES_TUNE.pass && M.turned + kept === 9);
  log.push(`${M.turned} turned, ${kept} kept, in ${td.toFixed(0)} s, try ${M.tries}`);
  // follow the raiders to their camp
  for (t = 0; M.beat === 'follow' && t < 120; t += DT) {
    toward(r, MARES_AT.camp.x, MARES_AT.camp.z, CANTER);
    M.update(DT, r);
  }
  assert.equal(M.beat, 'picket');
  const tied = M.mares.filter((m) => m.state === 'tied');
  assert.equal(tied.length, 3 + kept, 'the three and the kept on the picket line');
  // on foot: the wolves (stand-in: their kills), then each mare cut loose
  r.mounted = false;
  for (let i = 0; i < 3; i++) w.bus.emit('enemy:killed', { def: DATA.enemies.wolf, group: 'mares_wolves', x: 196, y: 0, z: -6, mounted: false, weaponClass: 'sabre' });
  for (const m of tied) {
    for (t = 0; Math.hypot(m.x - r.x, m.z - r.z) > 1.2 && t < 60; t += DT) {
      toward(r, m.x, m.z, WALK * 2);
      M.update(DT, r);
    }
    M.update(DT, r, { act: true });
  }
  assert.equal(M.beat, 'karabas', `every mare loose and the wolves dead (step ${L.progress(MARES_QUEST)?.step})`);
  // Karabas on foot: at half his strength he is gone
  for (const hp of [1, 0.8, 0.62, 0.48]) M.update(DT, r, { karabas: hp });
  assert.ok(M.karabasGone);
  assert.equal(M.beat, 'tent');
  // his tent
  for (t = 0; Math.hypot(MARES_AT.tent.x - r.x, MARES_AT.tent.z - r.z) > 1 && t < 60; t += DT) {
    toward(r, MARES_AT.tent.x, MARES_AT.tent.z, WALK * 2);
    M.update(DT, r);
  }
  M.update(DT, r, { act: true });
  assert.equal(M.beat, 'home');
  assert.equal(L.count('grave_gold'), 1, 'a plaque of grave gold');
  // home: back in the saddle by the picket line, and a trot to the corral with the mares behind
  r.mounted = true;
  for (t = 0; Math.hypot(MARES_AT.picket.x - r.x, MARES_AT.picket.z - r.z) > 2 && t < 60; t += DT) {
    toward(r, MARES_AT.picket.x, MARES_AT.picket.z, WALK);
    M.update(DT, r);
  }
  for (t = 0; M.beat === 'home' && t < 400; t += DT) {
    const lag = M.mares.filter((m) => m.state === 'loose').reduce((d, m) => Math.max(d, Math.hypot(m.x - r.x, m.z - r.z)), 0);
    toward(r, MARES_AT.corral.x, MARES_AT.corral.z, lag > 10 ? WALK : 4.4);
    M.update(DT, r);
  }
  assert.equal(M.beat, 'done', 'all twelve home');
  assert.equal(L.questState(MARES_QUEST), 'done');
  assert.ok(M.mares.every((m) => m.state === 'home'));
  log.push(`home in ${t.toFixed(0)} s`);
  return log.join('; ') + `; ${w.events.filter((e) => !e.startsWith('turned:') && !e.startsWith('cut:')).join(', ')}`;
});

test('a drive with nobody turning it reaches the Kings Road and starts again', () => {
  const w = world();
  w.M.horn(true);
  w.L.setFlag('mares:caught');
  w.M.update(DT, w.r);
  assert.equal(w.M.beat, 'drive');
  // the rider sits at the corral
  let t = 0;
  for (; w.M.tries < 2 && t < 300; t += DT) w.M.update(DT, w.r);
  assert.equal(w.M.tries, 2, 'it starts again');
  assert.ok(w.events.includes('again'));
  assert.equal(w.M.beat, 'drive');
  assert.ok(w.M.mares.filter((m) => m.state === 'driven').length === 9, 'the nine are driven again from the start');
  return `the drive reached the road in ${t.toFixed(0)} s`;
});

test('the beat is read back from a save: a game loaded at the picket line has the mares tied there', () => {
  const w = world();
  w.M.horn(true);
  for (const f of ['caught', 'turned', 'camp']) w.L.setFlag('mares:' + f);
  assert.ok(w.L.save());
  const copy = new MemStorage();
  for (const [k, v] of w.storage.map) copy.setItem(k, v);
  const L2 = createLogic(new Emitter<GameEvents>(), { phase: () => 'night', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, copy, { seed: 5 });
  assert.ok(L2.load());
  const M = new Mares(L2, NIGHT);
  M.update(DT, { ...w.r });
  assert.equal(M.beat, 'picket');
  assert.equal(M.mares.filter((m) => m.state === 'tied').length, MARES.length, 'with nothing kept of the drive, all twelve are on the line');
});

// Gate 4 (Codex, act2-foot): the wolves down, "Every mare cut loose" stayed open; at the rope no Cut came up, and the
// mark stood on the wolves' ground
test('at the picket a rider a step back from the rope cuts the mare nearest him, and the tracker leads to the next tied', () => {
  const w = world();
  w.M.horn(true);
  for (const f of ['caught', 'turned', 'camp']) w.L.setFlag('mares:' + f);
  const M = w.M;
  const r = { ...w.r, mounted: false };
  M.update(DT, r);
  assert.equal(M.beat, 'picket');
  assert.equal(M.picketGuide(r, false), null, 'while the wolves are up the step says the wolves');
  // the rope runs 1.4 m in front of the mares' middles (props.ts redCamp: z -18.6 against -20); a step back from it
  const m = M.mares[4];
  const at = { x: m.x + 0.4, z: m.z + 2.5, speed: 0, mounted: false };
  assert.equal(M.actHere(at), 'Cut her loose', `a step back from the rope at ${m.name}'s head`);
  M.update(DT, at, { act: true });
  assert.equal(m.state, 'loose', 'the mare nearest him is cut, not the first in the line within reach');
  assert.equal(M.mares.filter((q) => q.state === 'loose').length, 1);
  const g = M.picketGuide(at, true)!;
  assert.ok(g, 'the wolves down, the tracker has the mares');
  assert.equal(g.line.have, 1);
  assert.equal(g.line.need, MARES.length);
  const next = M.mares.filter((q) => q.state === 'tied').sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z))[0];
  assert.deepEqual(g.goal, { x: next.x, z: next.z }, 'the mark is on the nearest still tied');
  assert.equal(M.actHere({ ...at, z: m.z + 4 }), null, 'from 4 m off the line there is no cut');
});

console.log(`\n${passed} passed`);
