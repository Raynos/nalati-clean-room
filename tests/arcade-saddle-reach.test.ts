// What a rider does from the saddle without getting down, arcade (2026-12-15 finish: "a talk, a hand-in, a pick-up,
// a gate or bar opened, and a step's 'reach this place' are all taken from the saddle"). The real Director over the
// real zone. The sloppy rider canters (8.6 m/s) past each thing on the open ground a rider can be offered (a person,
// the fire, the board, the ribbon pole, the mares, a find, a high place's view), his line 0.5 to 3 m off it on six
// seeds, and presses when he sees its prompt, 0.4 s late: he has it in one pass if the prompt is still his when he
// presses. Then he rides by each place a step asks him to ride to (director.ts SADDLE_REACH.ridden), his line 8 m
// outside its edge: it counts if he is told he is there.
// Done when, with the assist, he has 97 in 100 in one pass (the camp's crowd round the fire is the rest) and every place
// counts; without it he must get down for most. A door into the ground (the barrow's) is offered in the saddle and the
// game gets him down at it.
// What the step under way names (its person, its find, its thing to press: director.ts stepWants) takes the prompt
// ahead of anything nearer: had in one pass on every seed, in the saddle at a canter and on foot at a run (4 m/s, his
// line 0.15 to 0.9 m off), crowd or none.
// Run: node tests/arcade-saddle-reach.test.ts (ARCADE=0 for the saddle without its assist)

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents, TimePhase } from '../src/game/contract.ts';
import { createLogic } from '../src/game/logic.ts';
import { ARCADE } from '../src/game/pressure.ts';
import { Director, SADDLE_REACH } from '../src/play/director.ts';
import type { DirectorHost, DirectorPlayer, PickupState, Spot } from '../src/play/director-types.ts';
import { POIS, getZone } from '../src/world/layout.ts';

declare const process: { env: Record<string, string | undefined> };
if (process.env.ARCADE === '0') ARCADE.on = false;
const zone = getZone();
const DT = 1 / 30;
const LAG = 12;
const CANTER = 8.6;
/** on foot he runs by */
const FOOT = 4;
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
class Host implements DirectorHost {
  travel(_to: Spot): void {}
  restUntil(_p: TimePhase): void {}
  onDoor(_id: string): void {}
  onPickup(_p: PickupState): void {}
  onFall(_to: Spot, _damage: number): void {}
  onVista(_poi: string): void {}
  startActivity(_a: string): void {}
  onKhanBurst(_k: Spot): void {}
  downs = 0;
  getDown(): void {
    this.downs++;
  }
}

function rig(): { dir: Director; p: DirectorPlayer; entered: string[]; host: Host; logic: ReturnType<typeof createLogic> } {
  const bus = new Emitter<GameEvents>();
  const p: DirectorPlayer = { x: 0, y: 0, z: 0, yaw: 0, mounted: true, room: null, alive: true };
  const logic = createLogic(bus, { phase: () => 'day', playerPos: () => p, isMounted: () => p.mounted }, new MemStorage(), { seed: 5 });
  const host = new Host();
  const dir = new Director(logic, bus, host, { zone, actors: [] });
  const entered: string[] = [];
  bus.on('poi:enter', (e) => entered.push(e.poi));
  return { dir, p, entered, host, logic };
}

/** One canter past (x, z), `off` m to its side, from 30 m before it to 30 m after; true if he had it in the pass. */
function pass(r: ReturnType<typeof rig>, id: string, x: number, z: number, off: number, a: number, pace = CANTER): boolean {
  const ux = Math.sin(a), uz = Math.cos(a);
  const seen: Array<string | null> = [];
  for (let s = -30; s <= 30; s += pace * DT) {
    r.p.x = x + ux * s - uz * off;
    r.p.z = z + uz * s + ux * off;
    r.p.y = zone.heightAt(r.p.x, r.p.z);
    r.p.yaw = a;
    r.dir.update(DT, r.p);
    seen.push(r.dir.prompt?.id ?? null);
    if (seen[Math.max(0, seen.length - 1 - LAG)] === id && r.dir.prompt?.id === id) return true;
  }
  return false;
}

const SEEDS = [1, 2, 3, 4, 5, 6];

test('from the saddle at a canter he has each thing in one pass', () => {
  const r = rig();
  r.dir.update(DT, r.p);
  const things = r.dir.interactables.filter((it) => it.room === null && !SADDLE_REACH.foot.has(it.kind) && (it.kind !== 'pickup' || r.dir.pickups.find((q) => q.id === it.id)?.shown));
  let got = 0, of = 0;
  const missed = new Map<string, number>();
  const where: string[] = [];
  for (const it of things) for (const seed of SEEDS) {
    // (only what is on offer: on foot, standing on it, its prompt shows)
    r.p.mounted = false;
    r.p.x = it.x; r.p.z = it.z; r.p.y = zone.heightAt(it.x, it.z);
    r.dir.update(DT, r.p);
    r.p.mounted = true;
    if (r.dir.prompt?.id !== it.id) continue;
    of++;
    // (each pass starts away from everything, so the last one's prompt is gone)
    r.p.x = it.x + 200;
    r.p.z = it.z + 200;
    r.dir.update(DT, r.p);
    if (pass(r, it.id, it.x, it.z, (seed % 2 ? 1 : -1) * (0.5 + 0.5 * (seed - 1)), seed * 1.05)) got++;
    else {
      missed.set(it.kind, (missed.get(it.kind) ?? 0) + 1);
      where.push(`${it.id}@${seed}`);
    }
  }
  const line = `${got} of ${of} passes (${of / SEEDS.length} things); must get down or come round: ${[...missed].map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}${where.length && ARCADE.on ? ` (${where.join(', ')})` : ''}`;
  // (the misses left are crowded: a person 1.5 m from the camp fire, where the nearer and the faced one wins, as on foot)
  if (ARCADE.on) assert.ok(got >= of * 0.97, line);
  return line;
});

test('the step\'s own person, find or thing is had in one pass, crowd or none, in the saddle and on foot', () => {
  const r = rig();
  r.dir.update(DT, r.p);
  // a step that names each in turn (director.ts stepWants reads the current step's talk, pickup and interact)
  const q = '__step_wants';
  const step = { text: '', objectives: [] as unknown[] };
  (r.logic.data.quests as Record<string, unknown>)[q] = { id: q, steps: [step] };
  r.logic.active = () => [{ id: q, step: 0, counts: [0], done: false }];
  const things = r.dir.interactables.filter((it) => it.room === null && !SADDLE_REACH.foot.has(it.kind) && (it.kind === 'npc' || it.kind === 'pickup' || it.kind === 'pole'));
  const outs: string[] = [];
  let got = 0, of = 0, before = 0;
  for (const mounted of [true, false]) for (const it of things) for (const seed of SEEDS) {
    step.objectives = [];
    r.p.mounted = mounted;
    r.p.x = it.x; r.p.z = it.z; r.p.y = zone.heightAt(it.x, it.z);
    r.dir.update(DT, r.p);
    if (r.dir.prompt?.id !== it.id) continue;
    // (without the step naming it, was it had? the crowd's misses)
    r.p.x = it.x + 200; r.p.z = it.z + 200;
    r.dir.update(DT, r.p);
    const off = (seed % 2 ? 1 : -1) * (0.5 + 0.5 * (seed - 1)) * (mounted ? 1 : 0.3);
    const pace = mounted ? CANTER : FOOT;
    // (a line along a bank above or below it, out of the reach's 3.6 m of height, is the ground's, not the crowd's)
    const ca = seed * 1.05;
    const cx = it.x - Math.cos(ca) * off, cz = it.z + Math.sin(ca) * off;
    if ([-2, 0, 2].some((k) => Math.abs(zone.heightAt(cx + Math.sin(ca) * k, cz + Math.cos(ca) * k) - it.y) > 3.6)) continue;
    if (pass(r, it.id, it.x, it.z, off, seed * 1.05, pace)) before++;
    step.objectives = [it.kind === 'npc' ? { type: 'talk', npc: it.ref } : it.kind === 'pickup' ? { type: 'pickup', kind: it.ref, count: 1 } : { type: 'interact', target: it.id }];
    r.p.x = it.x + 200; r.p.z = it.z + 200;
    r.dir.update(DT, r.p);
    of++;
    if (pass(r, it.id, it.x, it.z, off, seed * 1.05, pace)) got++;
    else outs.push(`${it.id}@${seed}${mounted ? '' : ' on foot'}`);
  }
  delete (r.logic.data.quests as Record<string, unknown>)[q];
  const line = `${got} of ${of} (not named by the step: ${before})${outs.length ? ` (missed: ${outs.join(', ')})` : ''}`;
  if (ARCADE.on) assert.equal(got, of, line);
  return line;
});

test('a place a step asks him to ride to counts as he rides by 8 m outside it', () => {
  const r = rig();
  const outs: string[] = [];
  let got = 0, of = 0;
  for (const poi of POIS.filter((q) => SADDLE_REACH.ridden.has(q.id))) for (const seed of SEEDS) {
    of++;
    r.p.x = poi.x + 400;
    r.p.z = poi.z + 400;
    r.dir.update(DT, r.p);
    r.entered.length = 0;
    pass(r, '-', poi.x, poi.z, poi.r + 8, seed * 1.05);
    if (r.entered.includes(poi.id)) got++;
    else outs.push(`${poi.id}@${seed}`);
  }
  const line = `${got} of ${of}${outs.length ? ` (not: ${outs.join(', ')})` : ''}`;
  if (ARCADE.on) assert.equal(got, of, line);
  return line;
});

test('the barrow door is offered in the saddle and the game gets him down at it', () => {
  const r = rig();
  const it = r.dir.interactables.find((i) => i.id === 'barrow_door')!;
  r.p.x = it.x + Math.sin(it.yaw) * 2;
  r.p.z = it.z + Math.cos(it.yaw) * 2;
  r.p.y = zone.heightAt(r.p.x, r.p.z);
  r.p.yaw = Math.atan2(it.x - r.p.x, it.z - r.p.z);
  r.dir.update(DT, r.p);
  const offered = r.dir.prompt?.id === 'barrow_door';
  if (ARCADE.on) assert.ok(offered, 'the door offered in the saddle');
  if (offered) r.dir.interact();
  if (ARCADE.on) assert.equal(r.host.downs, 1, 'got down at it');
  return `offered in the saddle: ${offered}; got down: ${r.host.downs}`;
});

console.log(`# ${passed} passed`);
