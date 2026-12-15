// The moves and the drive can be started and played by plain play, and the tracker says how (Gate 4, Part B move-up,
// move-down and drive-meadow: "No move or drive ever started for me"). src/game/move-up.ts (the camp waits for the
// point), src/play/move-guide.ts (the line and the mark), src/game/logic.ts (the elder answers to a told crossing).
// Run: node tests/move-guide.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { TABLE } from '../src/game/data/quests-chapters.ts';
import { createLogic } from '../src/game/logic.ts';
import type { MoveDown } from '../src/game/move.ts';
import { MoveUp, UP, type UpRider } from '../src/game/move-up.ts';
import type { NoticeWorld } from '../src/game/notice.ts';
import { meadowGuide, moveDownGuide, moveUpGuide } from '../src/play/move-guide.ts';
import type { Meadow } from '../src/play/meadow.ts';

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
const d = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

function toward(r: UpRider, x: number, z: number, pace: number): void {
  const k = d(r, { x, z }), step = Math.min(k, pace * DT);
  if (k > 1e-6) {
    r.x += ((x - r.x) / k) * step;
    r.z += ((z - r.z) / k) * step;
  }
  r.speed = k > 0.2 ? pace : 0;
}

test('the move up waits on the road out until the rider takes the point, and the tracker sends him to the flock', () => {
  const m = new MoveUp(DUSK);
  const start = m.middle();
  // he stands at the fire, on foot, 60 m off: a minute and a half goes by
  const r: UpRider = { x: start.x + 60, z: start.z, speed: 0, mounted: false };
  for (let t = 0; t < 90; t += DT) m.update(DT, r);
  assert.equal(m.going, false);
  assert.equal(m.lead, 0, 'the string has not gone');
  assert.equal(m.lost().length, 0, 'nothing is lost while the camp waits');
  assert.ok(d(m.middle(), start) < 15, `the flock grazes where it was gathered (${d(m.middle(), start).toFixed(1)} m off)`);
  const g = moveUpGuide(m)!;
  assert.ok(/take the point/.test(g.line.text));
  assert.ok(d(g.goal, m.middle()) < 1, 'the mark is on the flock');
  // on foot beside the flock is not the point: he is asked to be in the saddle
  r.x = start.x + 5;
  m.update(DT, r);
  assert.equal(m.going, false);
  r.mounted = true;
  m.update(DT, r);
  assert.equal(m.going, true);
  assert.ok(m.events.some((e) => e.type === 'go'), 'the camp moving off is an event (its banner and call)');
  for (let t = 0; t < 20; t += DT) m.update(DT, r);
  assert.ok(m.lead > 10, `the string goes once he has the point (lead ${m.lead.toFixed(1)} m)`);
  assert.ok(/Ride point/.test(moveUpGuide(m)!.line.text));
  return `waited 90 s with lead 0; on the point the string went ${m.lead.toFixed(0)} m in 20 s`;
});

test('following only the tracker\'s mark, a rider brings the camp up to the high camp', () => {
  const m = new MoveUp(DUSK);
  const r: UpRider = { x: m.route[0].x + 40, z: m.route[0].z + 20, speed: 0, mounted: true };
  for (let n = 0; n < 40000 && !m.done; n++) {
    const g = moveUpGuide(m)!;
    toward(r, g.goal.x, g.goal.z, m.going ? 2.4 : 6);
    m.update(DT, r);
  }
  assert.ok(m.done, `done (lead ${m.lead.toFixed(0)} of ${m.length})`);
  assert.ok(m.arrived().length >= UP.sheep / 2, `${m.arrived().length} of ${UP.sheep} arrived`);
  return `${m.arrived().length} of ${UP.sheep} arrived in ${(m.t / 60).toFixed(1)} min`;
});

test('an older move-up save keeps loading: barely begun it waits for the point, well under way it goes on', () => {
  const a = new MoveUp(DUSK).save();
  delete (a as { going?: boolean }).going;
  assert.equal(new MoveUp(DUSK).load({ ...a, t: 3 }).going, false, 'the door save (t 3 s) waits');
  assert.equal(new MoveUp(DUSK).load({ ...a, t: 400 }).going, true);
  const b = new MoveUp(DUSK);
  b.going = true;
  assert.equal(new MoveUp(DUSK).load(JSON.parse(JSON.stringify(b.save()))).going, true, 'a new save keeps it');
});

test('the move down\'s tracker: the nearest load still to rope, then the herd (or the one out of it)', () => {
  const load = (id: string, x: number, z: number, roped = false) => ({ id, x, z, roped, state: 'dry' as const });
  const job = { phase: 'load', loads: [load('a', 10, 0, true), load('b', 30, 0), load('c', 5, 5), { ...load('d', 1, 1), state: 'lost' as const }], route: { at: () => ({ x: 0, z: 0 }) } } as unknown as MoveDown;
  const g = moveDownGuide(job, { x: 0, z: 0 })!;
  assert.deepEqual(g.goal, { x: 5, z: 5 }, 'the nearest unroped load');
  assert.equal(g.line.have, 1);
  assert.equal(g.line.need, 3, 'a load lost in an earlier move is not counted');
  assert.ok(/Rope the loads/.test(g.line.text));
  const herd = [{ state: 'with', animal: { x: 50, z: 0 } }, { state: 'with', animal: { x: 52, z: 0 } }, { state: 'with', animal: { x: 90, z: 9 } }, { state: 'lost', animal: { x: 0, z: 0 } }];
  const road = { phase: 'road', herd, lead: 0, route: { at: () => ({ x: 0, z: 0 }) }, gathered: () => ({ flock: herd.slice(0, 2), strays: herd.slice(2, 3) }) } as unknown as MoveDown;
  const h = moveDownGuide(road, { x: 0, z: 0 })!;
  assert.deepEqual(h.goal, { x: 90, z: 9 }, 'the stray first');
  assert.equal(h.line.have, 3);
  assert.equal(moveDownGuide({ ...road, gathered: () => ({ flock: herd.slice(0, 2), strays: [] }) } as unknown as MoveDown, { x: 0, z: 0 })!.goal.x, 51, 'else the body');
});

test('the drive\'s tracker: up to the herd, then the nearest mare or foal to push out, counted against six', () => {
  const herd = [
    { id: 's', kind: 'stallion', x: 1, z: 0, state: 'herd' },
    { id: 'm0', kind: 'mare', x: 20, z: 0, state: 'herd' },
    { id: 'm1', kind: 'mare', x: 3, z: 0, state: 'turned' },
    { id: 'f0', kind: 'foal', x: 9, z: 0, state: 'herd' },
  ];
  const md = { beat: 'drive', herd, turnedHere: 1, middle: () => ({ x: 14, z: 0 }), counts: () => ({ all: 3, turned: 1 }) } as unknown as Meadow;
  const g = meadowGuide(md, { x: 0, z: 0 })!;
  assert.deepEqual(g.goal, { x: 9, z: 0 }, 'the nearest mare or foal still with the herd (not a stallion, not one turned)');
  assert.equal(g.line.have, 1);
  assert.equal(g.line.need, 6);
  // (the assist, 2026-12-15: one he comes near turns; without it, he pushes her out to a rider on the flank)
  assert.ok(/each you come near turns/.test(g.line.text), g.line.text);
  assert.ok(/Ride up to the herd/.test(meadowGuide({ ...md, beat: 'up' } as unknown as Meadow, { x: 0, z: 0 })!.line.text));
  assert.equal(meadowGuide({ ...md, beat: 'camp' } as unknown as Meadow, { x: 0, z: 0 }), null);
});

test('the crossing told, the elder answers to it when talked to, and offers no second answer', () => {
  const bus = new Emitter<GameEvents>();
  const L = createLogic(bus, { phase: () => 'night', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, new MemStorage(), { seed: 5 });
  L.reset();
  for (let n = 0; n < 1500 && !(L.progress(TABLE.quest)?.step === TABLE.ask); n++) L.debugStep();
  assert.equal(L.progress(TABLE.quest)?.step, TABLE.ask, 'at the move down\'s step');
  const asked = L.talk('elder');
  assert.ok(asked.options.some((o) => o.id === 'via:bridge'), 'he asks the way');
  L.choose('elder', 'via:bridge');
  const t = L.talk('elder');
  assert.ok(!t.options.some((o) => o.id.startsWith('via:')));
  assert.ok(/The bridge, then/.test(t.lines.map((l) => l.text).join(' ')));
  return t.lines[0].text;
});

console.log(`\n${passed} passed`);
