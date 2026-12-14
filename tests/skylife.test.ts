// The eagle, weather, happenings and wildlife (src/play/skylife.ts) against the
// real Logic, data and baked Zone; the strike against a real Encounters.
// Run: node tests/skylife.test.ts

import assert from 'node:assert/strict';
import { angleDelta } from '../src/core/math.ts';
import { Emitter } from '../src/core/events.ts';
import { CRITTER, CRITTER_STATE } from '../src/game/ai/critters.ts';
import type { Actor } from '../src/game/ai/types.ts';
import type { GameEvents, TimePhase } from '../src/game/contract.ts';
import { LEVELS_20, type Logic, SAVE_KEY, SAVE_VERSION, type SaveState, createLogic } from '../src/game/logic.ts';
import { DATA } from '../src/game/data/index.ts';
import { SITE } from '../src/game/site.ts';
import type { EncounterHost } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';
import {
  BIOME, BIRD_STATE, BIRDS, Birds, EAGLE, Eagle, Happenings, MAX_SLOPE, WAKING_STONES, WEATHER, Weather, Wildlife,
  dryGround, inShelter,
} from '../src/play/skylife.ts';
import { storyHold } from '../src/play/story-hold.ts';
import type { EagleHost, EagleState, MarkedThing, SkyEnemy, SkyRider, WeatherHost } from '../src/play/skylife-types.ts';
import { HALF, getPoi, getZone, newSurface } from '../src/world/layout.ts';

const DT = 1 / 60;
const zone = getZone();

let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

interface Rig {
  bus: Emitter<GameEvents>;
  logic: Logic;
  phase: TimePhase;
  rider: SkyRider & { vx: number; vz: number; speed: number; room: string };
}

/** A Logic loaded from a crafted save: main quests before `quest` done, `quest` at `step`. */
function rig(quest: string, step: number, flags: string[], level: number, seed = 3): Rig {
  const bus = new Emitter<GameEvents>();
  const r = { phase: 'day' } as Rig;
  r.rider = { x: 0, y: 0, z: 0, yaw: 0, mounted: true, vx: 0, vz: 0, speed: 0, room: '' };
  const storage = new MemStorage();
  const main: string[] = createLogic(new Emitter<GameEvents>(), { phase: () => 'day', playerPos: () => r.rider, isMounted: () => true }).data.mainOrder;
  const completions: Record<string, number> = {};
  for (const id of main) {
    if (id === quest) break;
    completions[id] = 1;
  }
  const quests: SaveState['quests'] = {};
  for (const id of main) {
    if (id === quest) break;
    quests[id] = { id, step: 0, counts: [], done: true };
  }
  if (quest) quests[quest] = { id: quest, step, counts: [0, 0, 0], done: false };
  const state: Partial<SaveState> = { level, quests, completions, flags: ['unlock:bow', 'unlock:horse', LEVELS_20, ...flags], tracked: quest || null };
  storage.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, state }));
  r.bus = bus;
  r.logic = createLogic(bus, { phase: () => r.phase, playerPos: () => r.rider, isMounted: () => r.rider.mounted }, storage, { seed });
  assert.ok(r.logic.load(), 'crafted save loads');
  return r;
}

function place(r: Rig, x: number, z: number): void {
  r.rider.x = x;
  r.rider.z = z;
  r.rider.y = zone.heightAt(x, z);
}

/** Flight monitor: per-state worst turn rate, smallest clearance, largest step. */
class Monitor {
  turn: Partial<Record<EagleState, number>> = {};
  clear: Partial<Record<EagleState, number>> = {};
  step = 0;
  stepState = '';
  flapSum: Partial<Record<EagleState, number>> = {};
  flapN: Partial<Record<EagleState, number>> = {};
  private px = 0;
  private py = 0;
  private pz = 0;
  private pyaw = 0;
  private pstate: EagleState = 'perched';
  private has = false;
  readonly e: Eagle;
  readonly ground: (x: number, z: number) => number;
  constructor(e: Eagle, g: (x: number, z: number) => number) {
    this.e = e;
    this.ground = g;
  }
  sample(dt: number, riderSpeed: number): void {
    const e = this.e;
    assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y) && Number.isFinite(e.z) && Number.isFinite(e.yaw), 'eagle finite');
    assert.ok(Number.isFinite(e.bank) && Number.isFinite(e.pitch) && e.flap >= 0 && e.flap <= 1, 'attitude sane');
    assert.ok(Math.abs(e.bank) <= 1.1 + 1e-6, `bank ${e.bank}`);
    if (this.has) {
      const d = Math.hypot(e.x - this.px, e.y - this.py, e.z - this.pz);
      const lim = (EAGLE.stoopSpeed * 1.15 + riderSpeed) * dt + 0.35;
      if (d > this.step) {
        this.step = d;
        this.stepState = `${this.pstate}->${e.state}`;
      }
      assert.ok(d <= lim, `teleport: ${d.toFixed(2)} m in one step (${this.pstate} -> ${e.state})`);
      if (e.state === this.pstate && e.state !== 'perched') {
        const w = Math.abs(angleDelta(this.pyaw, e.yaw)) / dt;
        this.turn[e.state] = Math.max(this.turn[e.state] ?? 0, w);
      }
    }
    if (e.state !== 'perched') {
      const c = e.y - this.ground(e.x, e.z);
      this.clear[e.state] = Math.min(this.clear[e.state] ?? Infinity, c);
      this.flapSum[e.state] = (this.flapSum[e.state] ?? 0) + e.flap;
      this.flapN[e.state] = (this.flapN[e.state] ?? 0) + 1;
    }
    this.px = e.x;
    this.py = e.y;
    this.pz = e.z;
    this.pyaw = e.yaw;
    this.pstate = e.state;
    this.has = true;
  }
  flap(s: EagleState): number {
    return (this.flapSum[s] ?? 0) / Math.max(1, this.flapN[s] ?? 0);
  }
}

class EagleTestHost implements EagleHost {
  strikes: Array<{ id: number; x: number; y: number; z: number }> = [];
  damage: Array<{ id: number; amount: number }> = [];
  marks: MarkedThing[] = [];
  reveals: MarkedThing[] = [];
  states: string[] = [];
  ground: (x: number, z: number) => number;
  onDamage?: (id: number, amount: number, x: number, z: number) => void;
  constructor(g: (x: number, z: number) => number, onDamage?: (id: number, amount: number, x: number, z: number) => void) {
    this.ground = g;
    this.onDamage = onDamage;
  }
  heightAt(x: number, z: number): number { return this.ground(x, z); }
  damageEnemy(id: number, amount: number, x: number, z: number): void {
    this.damage.push({ id, amount });
    this.onDamage?.(id, amount, x, z);
  }
  onStrike(id: number, x: number, y: number, z: number): void { this.strikes.push({ id, x, y, z }); }
  onMark(m: MarkedThing): void { this.marks.push({ ...m }); }
  onReveal(m: MarkedThing): void { this.reveals.push({ ...m }); }
  onState(s: EagleState): void { this.states.push(s); }
}

const ground = (x: number, z: number): number => zone.heightAt(x, z);

// ================================================================ eagle

test('eagle: locked until unlock:eagle; perched on the arm follows the rider', () => {
  const r = rig('mq_eagle', 1, [], 6);
  const h = new EagleTestHost(ground);
  const e = new Eagle(r.logic, r.bus, h);
  place(r, 150, 20);
  e.update(DT, r.rider);
  assert.equal(e.cast(null), false, 'locked');
  assert.equal(e.state, 'perched');
  assert.ok(Math.abs(e.y - (r.rider.y + 2.35)) < 1e-6, 'on the arm, mounted');
  r.logic.setFlag('unlock:eagle');
  assert.equal(e.cast(null), true);
});

test('eagle: cast climbs to a circle over a standing rider; smooth, clear of the ground, gliding', () => {
  const r = rig('mq_eagle', 3, ['unlock:eagle'], 6);
  const h = new EagleTestHost(ground);
  const e = new Eagle(r.logic, r.bus, h);
  place(r, -20, 40);
  e.update(DT, r.rider);
  const mon = new Monitor(e, ground);
  assert.ok(e.cast(null));
  let launchFlap = 0;
  let n = 0;
  let distSum = 0;
  let upSum = 0;
  let k = 0;
  let bankSum = 0;
  for (let t = 0; t < 45; t += DT) {
    e.update(DT, r.rider);
    mon.sample(DT, 0);
    if (e.state === 'launch') launchFlap = Math.max(launchFlap, e.flap);
    if (t > 20) {
      distSum += Math.hypot(e.x - r.rider.x, e.z - r.rider.z);
      upSum += e.y - r.rider.y;
      bankSum += Math.abs(e.bank);
      k++;
    }
    n++;
  }
  assert.equal(e.state, 'soar');
  assert.ok(h.states[0] === 'launch' && h.states[1] === 'soar', `states ${h.states.join(',')}`);
  const dist = distSum / k;
  const up = upSum / k;
  console.log(`# soar: radius ${dist.toFixed(1)} m, ${up.toFixed(1)} m up, bank ${(bankSum / k).toFixed(2)} rad, max turn ${mon.turn.soar?.toFixed(2)} rad/s, min clear ${mon.clear.soar?.toFixed(1)} m, flap ${mon.flap('soar').toFixed(2)}`);
  assert.ok(dist > 25 && dist < 48, `circle radius ${dist}`);
  assert.ok(up > 22 && up < 45, `height ${up}`);
  assert.ok((mon.turn.soar ?? 0) <= EAGLE.turnSoar + 1e-3, 'turn rate');
  assert.ok((mon.clear.soar ?? 0) >= EAGLE.minClear - 1e-3, 'clearance');
  assert.ok(launchFlap > 0.8, 'flaps on the launch');
  assert.ok(mon.flap('soar') < 0.35, `glides in the circle (${mon.flap('soar')})`);
  assert.ok(bankSum / k > 0.15, 'banks into the circle');
});

test('eagle: drifts with a rider galloping at 15 m/s', () => {
  const r = rig('mq_eagle', 3, ['unlock:eagle'], 6);
  const h = new EagleTestHost(ground);
  const e = new Eagle(r.logic, r.bus, h);
  place(r, -170, 30);
  e.update(DT, r.rider);
  e.cast(null);
  const mon = new Monitor(e, ground);
  for (let t = 0; t < 8; t += DT) {
    e.update(DT, r.rider);
    mon.sample(DT, 0);
  }
  r.rider.yaw = Math.PI / 2;
  r.rider.vx = 15;
  r.rider.speed = 15;
  let worst = 0;
  let sum = 0;
  let k = 0;
  for (let t = 0; t < 22; t += DT) {
    place(r, r.rider.x + 15 * DT, r.rider.z);
    e.update(DT, r.rider);
    mon.sample(DT, 15);
    const d = Math.hypot(e.x - r.rider.x, e.z - r.rider.z);
    if (t > 6) {
      worst = Math.max(worst, d);
      sum += d;
      k++;
    }
  }
  console.log(`# gallop: mean ${(sum / k).toFixed(1)} m, worst ${worst.toFixed(1)} m from the rider, max turn ${mon.turn.soar?.toFixed(2)}, min clear ${mon.clear.soar?.toFixed(1)}`);
  assert.ok(worst < 110 && sum / k < 80, 'stays over him');
  assert.ok((mon.turn.soar ?? 0) <= EAGLE.turnSoar + 1e-3);
  assert.ok((mon.clear.soar ?? 0) >= EAGLE.minClear - 1e-3);
});

test('eagle: scouting the Field of Kings marks three waking stones and completes the mq_eagle objective', () => {
  const r = rig('mq_eagle', 3, ['unlock:eagle'], 6);
  const h = new EagleTestHost(ground);
  const e = new Eagle(r.logic, r.bus, h);
  const tags: string[] = [];
  r.bus.on('eagle:mark', (ev) => tags.push(ev.tag));
  assert.equal(r.logic.objectiveLines('mq_eagle')[0].need, 3);
  place(r, 160, 80);
  e.update(DT, r.rider);
  const mon = new Monitor(e, ground);
  for (let s = 0; s < 3; s++) {
    const st = WAKING_STONES[s];
    e.cast({ x: st.x, z: st.z });
    let t = 0;
    for (; t < 30 && !e.isMarked(st.id); t += DT) {
      e.update(DT, r.rider);
      mon.sample(DT, 0);
    }
    assert.ok(e.isMarked(st.id), `stone ${s + 1} marked`);
    console.log(`# stone ${s + 1} marked after ${t.toFixed(1)} s`);
  }
  // stones close together may be marked on the same circle
  assert.ok(tags.length >= 3 && tags.every((v) => v === 'waking_stones'), `tags ${tags.join(',')}`);
  assert.equal(h.marks.length, tags.length);
  assert.ok(e.marked.filter((m) => m.kind === 'mark').length >= 1, 'marks on the HUD');
  const p = r.logic.progress('mq_eagle')!;
  assert.equal(p.step, 4, 'on to "tell the elder"');
  assert.ok((mon.turn.scout ?? 0) <= EAGLE.turnSoar + 1e-3);
  assert.ok((mon.clear.scout ?? 0) >= EAGLE.minClear - 1e-3);
  // circling the first stone again emits nothing new
  e.cast({ x: WAKING_STONES[0].x, z: WAKING_STONES[0].z });
  const before = tags.length;
  for (let t = 0; t < 12; t += DT) e.update(DT, r.rider);
  assert.equal(tags.length, before, 'once per mark id');
  // marks survive a save
  const e2 = new Eagle(r.logic, r.bus, h);
  e2.load(JSON.parse(JSON.stringify(e.save())));
  assert.ok(e2.isMarked(WAKING_STONES[0].id) && e2.isMarked(WAKING_STONES[2].id));
  assert.deepEqual(e2.save().marks.sort(), e.save().marks.sort());
  // shown for 20 s, then gone
  e.recall();
  for (let t = 0; t < EAGLE.markShow + 1; t += DT) e.update(DT, r.rider);
  assert.equal(e.marked.filter((m) => m.kind === 'mark').length, 0, 'faded from the HUD');
});

test('eagle: reveals enemies below her, follows them, forgets the dead; group tag once', () => {
  const r = rig('mq_eagle', 3, ['unlock:eagle'], 6);
  const h = new EagleTestHost(ground);
  const e = new Eagle(r.logic, r.bus, h, []);
  const tags: string[] = [];
  r.bus.on('eagle:mark', (ev) => tags.push(ev.tag));
  place(r, -20, 40);
  const wolf = r.logic.data.enemies.wolf;
  const enemies: SkyEnemy[] = [
    { id: 7, def: wolf, x: 0, z: 60, alive: true, hidden: false, group: 'wm_pack', room: '' },
    { id: 8, def: wolf, x: 10, z: 60, alive: true, hidden: true, group: 'wm_pack', room: '' },
    { id: 9, def: wolf, x: 200, z: -200, alive: true, hidden: false, group: '', room: '' },
  ];
  e.update(DT, r.rider, enemies);
  e.cast(null);
  for (let t = 0; t < 10; t += DT) e.update(DT, r.rider, enemies);
  const m = e.marked.find((v) => v.kind === 'enemy' && v.id === 7);
  assert.ok(m, 'wolf 7 revealed');
  assert.ok(!e.marked.some((v) => v.id === 8 || v.id === 9), 'hidden and far ones are not');
  assert.equal(m.tag, 'wolf');
  assert.deepEqual(tags, ['wm_pack']);
  enemies[0].x = 5;
  e.update(DT, r.rider, enemies);
  assert.equal(e.marked.find((v) => v.id === 7)!.x, 5, 'follows it');
  enemies[0].alive = false;
  e.update(DT, r.rider, enemies);
  assert.ok(!e.marked.some((v) => v.id === 7), 'dead: gone');
  assert.equal(h.reveals.length, 1);
});

test('eagle: recall brings her down onto the arm without a jump; auto recall after 60 s and underground', () => {
  const r = rig('mq_eagle', 3, ['unlock:eagle'], 6);
  const h = new EagleTestHost(ground);
  const e = new Eagle(r.logic, r.bus, h);
  place(r, -20, 40);
  e.update(DT, r.rider);
  e.cast(null);
  const mon = new Monitor(e, ground);
  for (let t = 0; t < 15; t += DT) {
    e.update(DT, r.rider);
    mon.sample(DT, 0);
  }
  e.recall();
  let t = 0;
  for (; t < 25 && e.state !== 'perched'; t += DT) {
    e.update(DT, r.rider);
    mon.sample(DT, 0);
  }
  console.log(`# recall: on the arm after ${t.toFixed(1)} s, max turn while returning ${mon.turn.return?.toFixed(2)} rad/s`);
  assert.equal(e.state, 'perched');
  assert.ok(t < 18, 'comes back quickly');
  assert.ok((mon.turn.return ?? 0) <= 3 + 1e-3);
  // left aloft: back by herself
  e.cast(null);
  e.update(DT, r.rider);
  t = DT;
  for (; t < 90 && e.state !== 'perched'; t += DT) {
    e.update(DT, r.rider);
    mon.sample(DT, 0);
  }
  assert.ok(t > EAGLE.maxAloft && t < EAGLE.maxAloft + 20, `auto recall at ${t.toFixed(1)} s`);
  // underground
  e.cast(null);
  for (let k = 0; k < 120; k++) e.update(DT, r.rider);
  assert.ok(e.state !== 'perched', 'aloft');
  r.rider.room = 'antechamber';
  e.update(DT, r.rider);
  assert.equal(e.state, 'perched');
  assert.equal(e.cast(null), true);
  e.update(DT, r.rider);
  assert.equal(e.state, 'perched', 'stays on the arm underground');
});

// ---------------------------------------------------------------- strike on a real Encounters

class FlatHost implements EncounterHost {
  heightAt(): number { return 0; }
  blocked(): boolean { return false; }
  roomAnchor(): null { return null; }
  storm(): number { return 0; }
  hitPlayer(): boolean { return false; }
}

test('eagle: a stoop on a wolf in a real Encounters lands, damages it, and starts the cooldown', () => {
  const r = rig('mq_eagle', 4, ['unlock:eagle'], 8, 5);
  const enc = new Encounters(r.logic, r.bus, null, new FlatHost(), { seed: 5 });
  const P = { x: 2000, z: 2000 };
  const p = enc.player;
  p.x = P.x;
  p.z = P.z;
  p.untouchable = true;
  r.rider.x = P.x;
  r.rider.z = P.z;
  r.rider.y = 0;
  const flat = (): number => 0;
  const h = new EagleTestHost(flat, (id, amount, x, z) => {
    const a = enc.actors.find((v) => v.id === id);
    if (a) enc.damage(a, amount, 'eagle', x, z, 0.6);
  });
  const e = new Eagle(r.logic, r.bus, h, []);
  let strikes = 0;
  r.bus.on('eagle:strike', () => strikes++);
  const wolf = enc.spawn('wolf', P.x + 40, P.z + 10)!;
  assert.ok(wolf, 'wolf spawned');
  wolf.hp = wolf.maxHp = 10_000; // survives a few strikes
  const mon = new Monitor(e, flat);
  let time = 0;
  const step = (): void => {
    time += DT;
    enc.update(DT, time, 'day');
    e.update(DT, r.rider, enc.actors);
    mon.sample(DT, 0);
  };
  e.update(DT, r.rider, enc.actors);
  e.cast(null);
  for (let t = 0; t < 10; t += DT) step();
  assert.equal(e.state, 'soar');
  const hp0 = wolf.hp;
  assert.ok(Math.hypot(wolf.x - P.x, wolf.z - P.z) < 60);
  assert.ok(e.strike(wolf), 'strike accepted');
  let t = 0;
  for (; t < 8 && h.strikes.length === 0; t += DT) step();
  console.log(`# stoop from the circle: hit after ${t.toFixed(2)} s, ${wolf.def.name} hp ${hp0} -> ${wolf.hp}; dive turn ${mon.turn.stoop?.toFixed(2)} rad/s, top speed ${EAGLE.stoopSpeed}`);
  assert.equal(h.strikes.length, 1, 'hit');
  assert.ok(t > 0.8 && t < 4.5, `hit timing ${t}`);
  const expect = r.logic.eagleDamage(wolf.def);
  assert.equal(h.damage[0].amount, expect);
  assert.equal(h.damage[0].id, wolf.id);
  assert.ok(wolf.hp < hp0, 'the wolf was hurt');
  assert.ok(Math.hypot(h.strikes[0].x - wolf.x, h.strikes[0].z - wolf.z) < 3, 'struck where the wolf is');
  assert.equal(strikes, 1, "'eagle:strike' emitted");
  assert.equal(e.cooldown, EAGLE.cooldown);
  assert.equal(e.cooldownMax, 9);
  assert.equal(e.strike(wolf), false, 'cooling down');
  assert.ok((mon.turn.stoop ?? 0) <= EAGLE.turnStoop + 0.3, `dive turn ${mon.turn.stoop}`);
  for (let k = 0; k < 60; k++) step();
  assert.ok((e.state as string) === 'soar', `climbs away (${e.state})`);
  for (let k = 0; k < Math.round(9 / DT); k++) step();
  assert.ok(e.canStrike);
  // from the arm
  e.recall();
  for (let k = 0; k < Math.round(20 / DT) && (e.state as string) !== 'perched'; k++) step();
  assert.equal(e.state, 'perched');
  assert.ok(e.strike(wolf));
  t = 0;
  for (; t < 10 && h.strikes.length === 1; t += DT) step();
  console.log(`# stoop from the arm: hit after ${t.toFixed(2)} s`);
  assert.equal(h.strikes.length, 2);
  assert.ok(t < 8);
  assert.ok((mon.clear.soar ?? 0) >= EAGLE.minClear - 1e-3);
  // a lost target breaks the stoop off
  for (let k = 0; k < Math.round(10 / DT); k++) step();
  assert.ok(e.strike(wolf));
  step();
  wolf.hidden = true;
  for (let k = 0; k < 30; k++) step();
  assert.ok((e.state as string) === 'soar', 'broke off');
  assert.equal(h.strikes.length, 2);
  enc.dispose();
});

// ================================================================ weather

class WeatherTestHost implements WeatherHost {
  bolts: Array<{ x: number; z: number }> = [];
  hurts: Array<{ amount: number; x: number; z: number }> = [];
  scares = 0;
  kinds: string[] = [];
  onBolt(x: number, z: number): void { this.bolts.push({ x, z }); }
  hurtRider(amount: number, x: number, z: number): void { this.hurts.push({ amount, x, z }); }
  onScare(): void { this.scares++; }
  onKind(k: string): void { this.kinds.push(k); }
}

test('weather: ambient storms every 8-12 minutes, drifting across, ~2.5 minutes each', () => {
  const r = rig('mq_eagle', 4, ['unlock:eagle'], 8);
  const h = new WeatherTestHost();
  const w = new Weather(r.logic, r.bus, h, { seed: 21 });
  place(r, 0, 0);
  const dt = 0.1;
  let storms = 0;
  let prev = '';
  let start = 0;
  const lens: number[] = [];
  const gaps: number[] = [];
  let lastEnd = 0;
  let maxStorm = 0;
  let maxCloud = 0;
  let cx = 0;
  let cz = 0;
  let moved = 0;
  for (let t = 0; t < 45 * 60; t += dt) {
    w.update(dt, r.rider);
    assert.ok(Number.isFinite(w.storm) && w.storm >= 0 && w.storm <= 1 && w.rain >= 0 && w.rain <= 1 && w.flash >= 0 && w.flash <= 1);
    assert.ok(Number.isFinite(w.wind.x) && Number.isFinite(w.wind.z) && w.wind.gust >= 0 && w.wind.gust <= 1);
    if (w.source === 'ambient' && prev !== 'ambient') {
      storms++;
      start = t;
      if (lastEnd) gaps.push(t - lastEnd);
      cx = w.cell.x;
      cz = w.cell.z;
    }
    if (w.source === 'ambient') moved = Math.max(moved, Math.hypot(w.cell.x - cx, w.cell.z - cz));
    if (w.source !== 'ambient' && prev === 'ambient') {
      lens.push(t - start);
      lastEnd = t;
    }
    prev = w.source;
    maxStorm = Math.max(maxStorm, w.storm);
    maxCloud = Math.max(maxCloud, w.cloud);
  }
  console.log(`# 45 min: ${storms} storms, lengths ${lens.map((v) => v.toFixed(0)).join('/')} s, gaps ${gaps.map((v) => (v / 60).toFixed(1)).join('/')} min, peak storm at rider ${maxStorm.toFixed(2)}, ${h.bolts.length} bolts, kinds ${[...new Set(h.kinds)].join(',')}`);
  assert.ok(storms >= 3 && storms <= 6, `${storms} storms`);
  assert.ok(lens.every((v) => v > 110 && v < 200), 'about 2.5 minutes each');
  assert.ok(gaps.every((v) => v >= 470 && v <= 760), '8-12 minutes apart');
  assert.ok(moved > 100, 'the cell drifts');
  assert.ok(maxCloud > 0.6, 'clouds gather');
  assert.ok(h.bolts.length > 5, 'lightning');
});

test('weather: lightning every 3-9 s in a storm; aimed bolts warn 1.2 s first and hurt only within 3.2 m', () => {
  const r = rig('mq_eagle', 4, ['unlock:eagle'], 8);
  const h = new WeatherTestHost();
  const w = new Weather(r.logic, r.bus, h, { seed: 4, firstStorm: 1e9 });
  place(r, -20, 40);
  assert.ok(!inShelter(r.rider.x, r.rider.z));
  w.force('storm', { x: -20, z: 40, r: 90 }, 400);
  const warned = new Map<object, number>();
  let aimedStrikes = 0;
  let near = 0;
  const times: number[] = [];
  const made: number[] = [];
  let tt = 0;
  for (let t = 0; t < 400; t += DT) {
    tt += DT;
    const nb = h.bolts.length;
    w.update(DT, r.rider);
    for (const b of w.bolts) {
      if (b.t === 0 && (b.state === 'warn' || !b.aimed)) made.push(tt);
      if (b.state === 'warn' && !warned.has(b)) warned.set(b, tt);
      if (b.state === 'strike' && b.t === 0 && b.aimed) {
        aimedStrikes++;
        const w0 = warned.get(b);
        assert.ok(w0 !== undefined && Math.abs(tt - w0 - WEATHER.warn) < 0.05, 'telegraphed 1.2 s');
        warned.delete(b);
      }
    }
    for (let k = nb; k < h.bolts.length; k++) {
      times.push(tt);
      const d = Math.hypot(h.bolts[k].x - r.rider.x, h.bolts[k].z - r.rider.z);
      if (d <= WEATHER.hurtR) near++;
    }
  }
  const gaps = made.slice(1).map((v, i) => v - made[i]);
  console.log(`# forced storm 400 s: ${times.length} bolts (${aimedStrikes} aimed), gaps ${Math.min(...gaps).toFixed(1)}..${Math.max(...gaps).toFixed(1)} s, ${h.hurts.length} hurt the rider`);
  assert.ok(w.kind === 'storm' && w.storm > 0.8, 'storm at the rider');
  assert.ok(times.length >= 400 / 9 - 4 && times.length <= 400 / 3 + 4, `${times.length} bolts`);
  assert.ok(Math.min(...gaps) >= 3 - 0.05 && Math.max(...gaps) <= 9 + 0.05, 'every 3-9 s');
  assert.ok(aimedStrikes / times.length > 0.1 && aimedStrikes / times.length < 0.45, 'about a quarter aimed');
  assert.equal(h.hurts.length, near, 'hurt exactly when within 3.2 m');
  assert.ok(h.hurts.length > 0 && h.hurts.every((v) => v.amount >= 8));
  assert.ok(h.scares >= times.length, 'bolts scare animals');
  w.dispose();
});

test('weather: lightning never hits a rider in camp', () => {
  const r = rig('mq_eagle', 4, ['unlock:eagle'], 8);
  const h = new WeatherTestHost();
  const w = new Weather(r.logic, r.bus, h, { seed: 9, firstStorm: 1e9 });
  const camp = getPoi('camp');
  place(r, camp.x + 4, camp.z - 3);
  assert.ok(inShelter(r.rider.x, r.rider.z));
  w.force('storm', { x: camp.x, z: camp.z, r: 100 }, 900);
  let aimed = 0;
  for (let t = 0; t < 900; t += 0.05) {
    w.update(0.05, r.rider);
    for (const b of w.bolts) if (b.aimed) aimed++;
  }
  console.log(`# camp storm 15 min: ${h.bolts.length} bolts, ${aimed} aimed, ${h.hurts.length} hurts`);
  assert.ok(h.bolts.length > 50, 'it did storm');
  assert.equal(aimed, 0);
  assert.equal(h.hurts.length, 0);
  assert.ok(h.bolts.every((b) => !inShelter(b.x, b.z)), 'no bolt inside the camp');
  // at an NPC's yurt too
  const yurt = getPoi('herd_yurt');
  place(r, yurt.x, yurt.z);
  w.force('storm', { x: yurt.x, z: yurt.z, r: 90 }, 300);
  for (let t = 0; t < 300; t += 0.05) w.update(0.05, r.rider);
  assert.equal(h.hurts.length, 0);
  w.dispose();
});

// Gate 4 (Codex, move-up): at the high camp, standing to pitch his yurt, a rider was struck for a fifth of his health
// every quarter minute: the shelter stood where the camp had been, at the river
test('weather: lightning never hits a rider in the camp where it stands now, the high camp once it has moved', () => {
  const r = rig('mq_eagle', 4, ['unlock:eagle'], 8);
  r.logic.keep('site', 'high', 1e6);
  const h = new WeatherTestHost();
  const w = new Weather(r.logic, r.bus, h, { seed: 9, firstStorm: 1e9 });
  const at = { x: SITE.high.x + 20, z: SITE.high.z };
  place(r, at.x, at.z);
  assert.ok(!inShelter(at.x, at.z), 'no shelter there while the camp is at the river');
  assert.ok(inShelter(at.x, at.z, 'high'));
  w.force('storm', { x: at.x, z: at.z, r: 100 }, 600);
  for (let t = 0; t < 600; t += 0.05) w.update(0.05, r.rider);
  console.log(`# high camp storm 10 min: ${h.bolts.length} bolts, ${h.hurts.length} hurts`);
  assert.ok(h.bolts.length > 30, 'it did storm');
  assert.equal(h.hurts.length, 0);
  assert.ok(h.bolts.every((b) => !inShelter(b.x, b.z, 'high')), 'no bolt inside the high camp');
  w.dispose();
});

test('weather: rain-only and breeze forcing; storm value feeds Encounters', () => {
  const r = rig('mq_eagle', 4, ['unlock:eagle'], 8);
  const h = new WeatherTestHost();
  const w = new Weather(r.logic, r.bus, h, { seed: 2, firstStorm: 1e9 });
  place(r, 0, 0);
  w.force('rain', { x: 0, z: 0, r: 80 }, 60);
  for (let t = 0; t < 40; t += 0.1) w.update(0.1, r.rider);
  assert.equal(w.kind, 'rain');
  assert.ok(w.rain > 0.4 && w.storm === 0 && h.bolts.length === 0);
  for (let t = 0; t < 60; t += 0.1) w.update(0.1, r.rider);
  assert.ok(w.rain < 0.1 && w.source === '', 'over');
  const host: EncounterHost = { ...new FlatHost(), storm: () => w.storm, heightAt: () => 0, blocked: () => false, roomAnchor: () => null, hitPlayer: () => false };
  w.force('storm', { x: 0, z: 0, r: 80 }, 60);
  for (let t = 0; t < 30; t += 0.1) w.update(0.1, r.rider);
  assert.ok(host.storm() > 0.6);
  w.dispose();
});

// chapter 12's steps onto the Table and at the Walker (order 7.7 put the move down and Kozhakhmet before them)
const STORM_STEPS = DATA.quests.mq_storm.steps;
const STORM_STEP = {
  reach: STORM_STEPS.findIndex((s) => s.objectives.some((o) => o.type === 'reach' && o.poi === 'storm_ground')),
  kill: STORM_STEPS.findIndex((s) => s.objectives.some((o) => o.type === 'kill' && o.enemy === 'storm_walker')),
};

test('weather: the storm coming is seen in the sky from chapter 12\'s first step, beyond the Table, and builds (Gate 4, B10)', () => {
  // before the chapter: nothing stands in the sky
  const q = rig('mq_verse', 0, ['unlock:eagle'], 11);
  const w0 = new Weather(q.logic, q.bus, new WeatherTestHost(), { seed: 6, firstStorm: 1e9 });
  place(q, 0, 0);
  for (let t = 0; t < 5; t += 0.1) w0.update(0.1, q.rider);
  assert.equal(w0.front.k, 0, 'no shelf before the chapter');
  // the chapter's first step: a third built at the first look, a wall four minutes on, coming in over the Table
  const r = rig('mq_storm', 0, ['unlock:eagle'], 11);
  assert.ok(STORM_STEP.reach > 0, 'the chapter has a step before the Table');
  const w = new Weather(r.logic, r.bus, new WeatherTestHost(), { seed: 6, firstStorm: 1e9 });
  const sg = getPoi('storm_ground');
  place(r, -100, -140);
  w.update(0.1, r.rider);
  assert.ok(Math.abs(w.front.k - 0.35) < 0.01, `at the first look: ${w.front.k}`);
  assert.equal(w.storm, 0, 'and no storm on him yet');
  const far = Math.hypot(w.front.x - sg.x, w.front.z - sg.z);
  assert.ok(far > 200 && Math.hypot(w.front.x, w.front.z) > Math.hypot(sg.x, sg.z), `it stands beyond the Table: ${far}`);
  let last = w.front.k;
  for (let t = 0; t < 260; t += 0.1) {
    w.update(0.1, r.rider);
    assert.ok(w.front.k >= last - 1e-6, 'it only builds');
    last = w.front.k;
  }
  assert.ok(w.front.k > 0.97, `a wall four minutes on: ${w.front.k}`);
  assert.ok(Math.hypot(w.front.x - sg.x, w.front.z - sg.z) < 75, 'and it has come in to the Table');
});

test('weather: the mq_storm storm sits on Tengri\'s Table, deepens when the rider enters, ends ~10 s after the Storm Walker', () => {
  const r = rig('mq_storm', STORM_STEP.reach, ['unlock:eagle', 'storm:summon', 'steps:mq_storm:7.7'], 11);
  const h = new WeatherTestHost();
  const w = new Weather(r.logic, r.bus, h, { seed: 6, firstStorm: 1e9 });
  const sg = getPoi('storm_ground');
  const yurt = getPoi('herd_yurt');
  place(r, yurt.x, yurt.z);
  for (let t = 0; t < 30; t += 0.1) w.update(0.1, r.rider);
  assert.equal(w.source, 'quest');
  assert.ok(Math.hypot(w.cell.x - sg.x, w.cell.z - sg.z) < 1, 'on the Table');
  assert.ok(Math.abs(w.cell.strength - 0.7) < 0.05, `outside: ${w.cell.strength}`);
  const outside = w.storm;
  // ride in: the quest step completes on poi:enter
  place(r, sg.x, sg.z);
  r.bus.emit('poi:enter', { poi: 'storm_ground' });
  assert.equal(r.logic.progress('mq_storm')!.step, STORM_STEP.kill);
  for (let t = 0; t < 10; t += 0.1) w.update(0.1, r.rider);
  assert.equal(w.source, 'quest');
  assert.ok(w.cell.strength > 0.95 && w.storm > 0.85 && w.storm > outside, `inside: ${w.cell.strength} / ${w.storm}`);
  assert.equal(w.kind, 'storm');
  // the walker summons its own lightning: no aimed ambient bolts here
  let aimed = 0;
  for (let t = 0; t < 60; t += 0.05) {
    w.update(0.05, r.rider);
    for (const b of w.bolts) if (b.aimed) aimed++;
  }
  assert.equal(aimed, 0);
  assert.ok(h.bolts.every((b) => Math.hypot(b.x - r.rider.x, b.z - r.rider.z) >= WEATHER.safeR - 1e-6));
  // the Storm Walker falls (from the saddle)
  r.bus.emit('enemy:killed', { def: r.logic.data.enemies.storm_walker, group: 'q_storm_walker', x: sg.x, y: 0, z: sg.z, mounted: true, weaponClass: 'spear' });
  assert.ok(r.logic.hasFlag('storm:broken'));
  for (let t = 0; t < 8; t += 0.1) w.update(0.1, r.rider);
  assert.equal(w.source, 'quest', 'still raging a few seconds');
  for (let t = 0; t < 25; t += 0.1) w.update(0.1, r.rider);
  assert.equal(w.source, '', 'gone');
  for (let t = 0; t < 20; t += 0.1) w.update(0.1, r.rider);
  assert.ok(w.storm < 0.05 && w.kind !== 'storm', `clears (${w.storm})`);
  w.dispose();
});

// ================================================================ happenings

test('happenings: start near their place, no more often than the gap, data-driven eligibility', () => {
  const r = rig('mq_eagle', 4, ['unlock:eagle'], 8);
  const started: string[] = [];
  const hap = new Happenings(r.logic, { onHappening: (_d, id) => started.push(id) }, { seed: 1 });
  const corral = getPoi('corral');
  place(r, corral.x + 30, corral.z);
  assert.ok(hap.eligible('hap_wolf_raid', 'day', r.rider.x, r.rider.z));
  assert.ok(!hap.eligible('hap_wolf_raid', 'night', r.rider.x, r.rider.z), 'phase');
  assert.ok(!hap.eligible('hap_ghost_procession', 'night', r.rider.x, r.rider.z), 'too far / requires mq_stones');
  assert.ok(!hap.eligible('hap_caravan', 'day', -200, -200), 'far from its place');
  // never over the rider's level: the level 2 wolf raid does not roll for a level 1 rider (V2-PLAN Appendix A1)
  const low = rig('mq_wolves', 0, [], 1);
  place(low, corral.x + 30, corral.z);
  const lowHap = new Happenings(low.logic, {}, { seed: 1 });
  assert.ok(!lowHap.eligible('hap_wolf_raid', 'day', low.rider.x, low.rider.z), 'the raid waits for level 2');
  let t = 0;
  for (; t < 400 && !started.length; t += 0.5) {
    hap.update(0.5, 'day', r.rider);
    r.logic.update(0.5);
  }
  assert.deepEqual(started, ['hap_wolf_raid']);
  assert.ok(t >= 180 && t < 190, `first after half the gap (${t})`);
  assert.ok(r.logic.happeningLeft('hap_wolf_raid')! > 0);
  // runs out; the next one waits for the gap
  for (let k = 0; k < 2 * 359; k++) {
    hap.update(0.5, 'day', r.rider);
    r.logic.update(0.5);
  }
  assert.equal(started.length, 1, 'not within 6 minutes');
  // the stampede happens at the Running Ground: go there
  const range = getPoi('herd_range');
  place(r, range.x, range.z + 60);
  for (let k = 0; k < 2 * 60 && started.length < 2; k++) {
    hap.update(0.5, 'day', r.rider);
    r.logic.update(0.5);
  }
  assert.equal(started.length, 2);
  const p2 = Happenings.place(r.logic.data.happenings[started[1]])!;
  assert.ok(started[1] !== 'hap_wolf_raid' && Math.hypot(p2.x - r.rider.x, p2.z - r.rider.z) <= 170, started[1]);
});

test('happenings: none starts while the rider is tied up or underground; the roll waits for him', () => {
  const r = rig('mq_eagle', 4, ['unlock:eagle'], 8);
  const started: string[] = [];
  let busy = true;
  const hap = new Happenings(r.logic, { onHappening: (_d, id) => started.push(id), busy: () => busy }, { seed: 1 });
  const corral = getPoi('corral');
  place(r, corral.x + 30, corral.z);
  const step = (sec: number): void => {
    for (let t = 0; t < sec; t += 0.5) {
      hap.update(0.5, 'day', r.rider);
      r.logic.update(0.5);
    }
  };
  step(400);
  assert.deepEqual(started, [], 'nothing while racing, at kokpar, in a boss fight or a conversation');
  busy = false;
  r.rider.room = 'barrow';
  step(60);
  assert.deepEqual(started, [], 'nothing underground');
  r.rider.room = '';
  step(3);
  assert.deepEqual(started, ['hap_wolf_raid'], 'free again: the held roll comes at once');
});

test('happenings: the story holds the valley\'s calls (the Khan, the barrow, a boss); a call up runs out', () => {
  const corral = getPoi('corral');
  // the beats that hold, and the ones that do not
  // (the move down's flag: the rig's save is of this build, not one from before order 7.7 put those steps in)
  const held = (quest: string, step: number): string => storyHold(rig(quest, step, ['steps:mq_storm:7.7'], 20).logic);
  assert.equal(held('mq_barrow', 0), '', 'the ride out to the barrow door is the valley\'s own');
  for (let s = 1; s <= 4; s++) assert.ok(held('mq_barrow', s), `barrow step ${s}`);
  for (let s = 0; s <= 3; s++) assert.ok(held('mq_khan', s), `khan step ${s}`);
  assert.equal(held('mq_khan', 4), '', 'the ride home is free');
  assert.equal(held('mq_storm', 2), '', 'before the Table');
  assert.ok(held('mq_storm', 3) && held('mq_storm', 4), 'onto the Table and the Walker');
  assert.equal(held('mq_eagle', 4), '');
  // the Khan's chase across the Field: nothing goes up by the corral in seven minutes
  const r = rig('mq_khan', 2, ['khan:wake', 'khan:phase2'], 20);
  const started: string[] = [];
  const hap = new Happenings(r.logic, { onHappening: (_d, id) => started.push(id) }, { seed: 1 });
  place(r, corral.x + 30, corral.z);
  assert.ok(hap.eligible('hap_wolf_raid', 'day', r.rider.x, r.rider.z), 'the raid would roll here');
  const step = (sec: number): void => {
    for (let t = 0; t < sec; t += 0.5) {
      hap.update(0.5, 'day', r.rider);
      r.logic.update(0.5);
    }
  };
  step(420);
  assert.deepEqual(started, [], 'no call or raid during the Khan\'s chase');
  // a call already up (taken from the board) is not cut short
  assert.ok(r.logic.startHappening('hap_wolf_raid'));
  const left = r.logic.happeningLeft('hap_wolf_raid')!;
  step(10);
  assert.ok(r.logic.happeningLeft('hap_wolf_raid')! > left - 11, 'the call up keeps its clock');
  step(left);
  assert.equal(r.logic.happeningLeft('hap_wolf_raid'), undefined, 'and runs out as it would have');
  // the Khan fallen, the ride home: the valley's calls come back
  const home = rig('mq_khan', 4, ['khan:wake', 'khan:phase2', 'khan:phase3', 'khan:fallen'], 20);
  const after: string[] = [];
  const hap2 = new Happenings(home.logic, { onHappening: (_d, id) => after.push(id) }, { seed: 1 });
  place(home, corral.x + 30, corral.z);
  for (let t = 0; t < 400 && !after.length; t += 0.5) {
    hap2.update(0.5, 'day', home.rider);
    home.logic.update(0.5);
  }
  assert.equal(after.length, 1, 'a call goes up on the ride home');
});

test('weather: the Storm Front happening brings a storm over the Running Ground', () => {
  const r = rig('mq_eagle', 4, ['unlock:eagle'], 8);
  const w = new Weather(r.logic, r.bus, {}, { seed: 1, firstStorm: 1e9 });
  const range = getPoi('herd_range');
  place(r, range.x, range.z);
  assert.ok(r.logic.startHappening('hap_storm_front'));
  for (let t = 0; t < 20; t += 0.1) w.update(0.1, r.rider);
  assert.equal(w.source, 'quest');
  assert.ok(w.storm > 0.5);
  w.dispose();
});

// ================================================================ wildlife

const blockedAt = (x: number, z: number): boolean =>
  Math.abs(x) > HALF - 1 || Math.abs(z) > HALF - 1 || zone.waterDepthAt(x, z) > 0.6 || zone.slopeAt(x, z) > 0.7;

test('wildlife: groups on dry ground in the right biome, stepping, scared by bolts', () => {
  const cues: Record<string, number> = {};
  const wl = new Wildlife({ heightAt: ground, blocked: blockedAt, cue: (n) => { cues[n] = (cues[n] ?? 0) + 1; } }, { seed: 11 });
  const c = wl.critters;
  const s = newSurface();
  const count: Record<number, number> = {};
  for (const g of wl.groups) {
    count[g.kind] = (count[g.kind] ?? 0) + 1;
    const pts = g.kind === CRITTER.marmot ? Array.from({ length: g.count }, (_, k) => ({ x: c.homeX[g.first + k], z: c.homeZ[g.first + k] })) : [{ x: g.x, z: g.z }];
    for (const p of pts) {
      assert.ok(dryGround(zone, p.x, p.z, MAX_SLOPE[g.biome], s), `${g.biome} at ${p.x.toFixed(0)},${p.z.toFixed(0)} on dry walkable ground`);
      assert.ok(BIOME[g.biome](s, zone.heightAt(p.x, p.z), zone.slopeAt(p.x, p.z)), `${g.biome} in its biome`);
    }
  }
  const sky = getPoi('sky_grasslands');
  for (const g of wl.groups.filter((v) => v.kind === CRITTER.marmot)) assert.ok(Math.hypot(g.x - sky.x, g.z - sky.z) <= sky.r, 'marmots on the Sky Grasslands');
  const corral = getPoi('corral');
  assert.ok(wl.groups.some((g) => g.kind === CRITTER.sheep && Math.hypot(g.x - corral.x, g.z - corral.z) < 25), 'sheep at the corral');
  console.log(`# wildlife: ${c.n} animals; groups sheep ${count[CRITTER.sheep]}, deer ${count[CRITTER.deer]}, ibex ${count[CRITTER.ibex]}, marmot ${count[CRITTER.marmot]}`);
  assert.ok(count[CRITTER.sheep] === 2 && count[CRITTER.deer] >= 3 && count[CRITTER.ibex] >= 2 && count[CRITTER.marmot] >= 2);

  const rider: SkyRider = { x: 0, y: 0, z: 0, yaw: 0, mounted: true, room: '' };
  let time = 0;
  for (let k = 0; k < 20 * 60; k++) wl.update(DT, (time += DT), rider);
  for (let i = 0; i < c.n; i++) {
    assert.ok(Number.isFinite(c.x[i]) && Number.isFinite(c.z[i]) && Number.isFinite(wl.y[i]), 'finite');
    assert.ok(Math.abs(wl.y[i] - zone.heightAt(c.x[i], c.z[i])) < 1e-3, 'y on the ground');
  }
  // a bolt by the deer
  const deer = wl.groups.find((g) => g.kind === CRITTER.deer)!;
  const i = deer.first;
  wl.scare(c.x[i] + 6, c.z[i], WEATHER.scareR);
  for (let k = 0; k < 20; k++) wl.update(DT, (time += DT), rider);
  assert.equal(c.state[i], CRITTER_STATE.run, 'the deer bolts');
  // wolves among the sheep (from Encounters actors)
  const sheep = wl.groups.find((g) => g.kind === CRITTER.sheep)!;
  const wolf = { id: 1, def: createLogic(new Emitter<GameEvents>(), { phase: () => 'day', playerPos: () => rider, isMounted: () => true }).data.enemies.wolf, x: c.x[sheep.first] + 4, z: c.z[sheep.first], alive: true, hidden: false, room: '' };
  rider.x = sheep.x + 60;
  rider.z = sheep.z;
  for (let k = 0; k < 30; k++) wl.update(DT, (time += DT), rider, [wolf as unknown as Actor]);
  assert.equal(c.state[sheep.first], CRITTER_STATE.run, 'sheep scatter from a wolf');
});

test('birds: sit in the grass, burst up at 9 m, wheel away and settle elsewhere after ~15 s', () => {
  let bursts = 0;
  const b = new Birds({ heightAt: ground, onBurst: () => bursts++ }, { seed: 4 });
  assert.ok(b.nFlocks === 5 && b.n >= 5 * BIRDS.min && b.n <= 5 * BIRDS.max);
  const s = newSurface();
  for (let f = 0; f < b.nFlocks; f++) {
    assert.ok(dryGround(zone, b.flockX[f], b.flockZ[f], MAX_SLOPE.birds, s) && BIOME.birds(s, 0, 0), `flock ${f} on grass`);
  }
  for (let i = 0; i < b.n; i++) assert.ok(b.state[i] === BIRD_STATE.sit && Math.abs(b.y[i] - zone.heightAt(b.x[i], b.z[i])) < 1e-3);
  const f = 0;
  const fx = b.flockX[f];
  const fz = b.flockZ[f];
  const rider: SkyRider = { x: fx + 30, y: 0, z: fz, yaw: -Math.PI / 2, mounted: true, room: '' };
  let time = 0;
  for (let k = 0; k < 60; k++) b.update(DT, (time += DT), rider);
  assert.equal(b.flockState[f], BIRD_STATE.sit, 'calm at 30 m');
  // ride in
  let flushedAt = -1;
  for (let k = 0; k < 6 * 60 && flushedAt < 0; k++) {
    rider.x -= 5 * DT;
    b.update(DT, (time += DT), rider);
    if (b.flockState[f] !== BIRD_STATE.sit) {
      let nearest = Infinity;
      const a0 = b.flock.indexOf(f);
      for (let i = a0; i < b.n && b.flock[i] === f; i++) nearest = Math.min(nearest, Math.hypot(b.x[i] - rider.x, b.z[i] - rider.z));
      flushedAt = nearest;
    }
  }
  assert.ok(flushedAt > 0 && flushedAt <= BIRDS.flushR + 0.2, `flushed at ${flushedAt.toFixed(1)} m`);
  assert.equal(bursts, 1);
  const first = b.flock.indexOf(f);
  const last = first + Array.from(b.flock).filter((v) => v === f).length;
  const px = new Float32Array(b.n);
  const py = new Float32Array(b.n);
  const pz = new Float32Array(b.n);
  for (let i = 0; i < b.n; i++) {
    px[i] = b.x[i];
    py[i] = b.y[i];
    pz[i] = b.z[i];
  }
  let maxUp = 0;
  let maxStep = 0;
  let flapSum = 0;
  let flapN = 0;
  let t = 0;
  for (; t < 60 && !(t > 5 && b.flockState[f] === BIRD_STATE.sit); t += DT) {
    b.update(DT, (time += DT), rider);
    for (let i = first; i < last; i++) {
      maxUp = Math.max(maxUp, b.y[i] - zone.heightAt(b.x[i], b.z[i]));
      maxStep = Math.max(maxStep, Math.hypot(b.x[i] - px[i], b.y[i] - py[i], b.z[i] - pz[i]));
      assert.ok(b.flap[i] >= 0 && b.flap[i] <= 1 && Number.isFinite(b.yaw[i]));
      if (b.state[i] === BIRD_STATE.fly) {
        flapSum += b.flap[i];
        flapN++;
      }
      px[i] = b.x[i];
      py[i] = b.y[i];
      pz[i] = b.z[i];
    }
  }
  const nx = b.flockX[f];
  const nz = b.flockZ[f];
  console.log(`# birds: up to ${maxUp.toFixed(1)} m, settled after ${t.toFixed(1)} s, ${Math.hypot(nx - fx, nz - fz).toFixed(0)} m away, max ${(maxStep / DT).toFixed(1)} m/s`);
  assert.equal(b.flockState[f], BIRD_STATE.sit, 'settled');
  assert.ok(t > BIRDS.settle && t < 50, 'after ~15 s aloft');
  assert.ok(maxUp > 6, 'wheels up high');
  assert.ok(maxStep / DT < 20, 'no jumps');
  assert.ok(flapSum / flapN > 0.3, 'flapping in flight');
  assert.ok(Math.hypot(nx - fx, nz - fz) > 30 && Math.hypot(nx - rider.x, nz - rider.z) > 30, 'somewhere else');
  assert.ok(dryGround(zone, nx, nz, MAX_SLOPE.birds, s) && BIOME.birds(s, 0, 0), 'new spot is grass');
  for (let i = first; i < last; i++) assert.ok(b.state[i] === BIRD_STATE.sit && Math.abs(b.y[i] - zone.heightAt(b.x[i], b.z[i])) < 1e-3, 'every bird on the ground');
  // a bolt flushes another flock
  const g = 1;
  b.scare(b.flockX[g] + 10, b.flockZ[g], WEATHER.scareR);
  assert.equal(b.flockState[g], BIRD_STATE.fly);
  assert.equal(bursts, 2);
});

test('soak: eagle + weather + wildlife + birds for 5 minutes are cheap and finite', () => {
  const r = rig('mq_eagle', 4, ['unlock:eagle'], 8);
  const e = new Eagle(r.logic, r.bus, new EagleTestHost(ground));
  const w = new Weather(r.logic, r.bus, {}, { seed: 3, firstStorm: 20 });
  const wl = new Wildlife({ heightAt: ground, blocked: blockedAt });
  const b = new Birds({ heightAt: ground });
  place(r, 40, 60);
  e.update(DT, r.rider);
  e.cast(null);
  const t0 = performance.now();
  let time = 0;
  const n = 5 * 60 * 60;
  for (let k = 0; k < n; k++) {
    time += DT;
    const a = time * 0.05;
    place(r, 40 + Math.sin(a) * 80, 60 + Math.cos(a) * 60);
    r.rider.yaw = a + Math.PI / 2;
    e.update(DT, r.rider);
    w.update(DT, r.rider);
    wl.update(DT, time, r.rider);
    b.update(DT, time, r.rider);
    if (e.state === 'perched' && k % 600 === 0) e.cast(null);
  }
  const ms = (performance.now() - t0) / n;
  console.log(`# soak: ${ms.toFixed(3)} ms per frame for all four`);
  assert.ok(ms < 1.5, `${ms} ms per frame`);
  for (let i = 0; i < b.n; i++) assert.ok(Number.isFinite(b.x[i] + b.y[i] + b.z[i]));
  assert.ok(Number.isFinite(e.x + e.y + e.z));
  w.dispose();
});

console.log(`# ${passed} skylife tests passed`);
