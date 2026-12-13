// The races (order 5.5): three routes, named rivals, your own best as a ghost, rivals who better their times a
// little each day of the clock; V1's medals stay and win tack. Done when: a bot rides each, the ghost of its run
// is there on the second ride, and a rival's time has fallen after three days of the clock.
// The bot is the riding test's (tests/riding.test.ts): the steed's own turning, paces and wind.
// Run: node tests/races.test.ts

import assert from 'node:assert/strict';
import { angleDelta, clamp, wrapAngle } from '../src/core/math.ts';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { ACTIVITIES } from '../src/game/data/activities.ts';
import { DATA } from '../src/game/data/index.ts';
import { RIDERS } from '../src/game/data/riders.ts';
import { type Logic, SAVE_KEY, SAVE_VERSION, type SaveState, createLogic } from '../src/game/logic.ts';
import { RACE_RIVALS, RACE_ROUTES, Riding, rivalPace } from '../src/play/riding.ts';
import type { AbortReason, FinishResult, KokparCue, RiderState, RidingHost, RouteDef } from '../src/play/riding-types.ts';
import { HALF, getZone } from '../src/world/layout.ts';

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

class FakeHost implements RidingHost {
  frozen = false;
  placed: { x: number; z: number; yaw: number } | null = null;
  leaps = 0;
  bucks = 0;
  thrown: Array<{ damage: number; x: number; z: number }> = [];
  tamed = 0;
  asked: string[] | null = null;
  pendingName: ((n: string) => void) | null = null;
  countdown: number[] = [];
  checkpoints = 0;
  missed = 0;
  finishes: FinishResult[] = [];
  aborts: AbortReason[] = [];
  cues: KokparCue[] = [];
  herdCues: Record<string, number> = {};

  heightAt(x: number, z: number): number { return zone.heightAt(x, z); }
  blocked(x: number, z: number): boolean {
    return Math.abs(x) > HALF - 1 || Math.abs(z) > HALF - 1 || zone.waterDepthAt(x, z) > 0.6 || zone.slopeAt(x, z) > 0.7;
  }
  freeze(on: boolean): void { this.frozen = on; }
  placeRider(x: number, z: number, yaw: number): void { this.placed = { x, z, yaw }; }
  onLeap(): void { this.leaps++; }
  onBuck(): void { this.bucks++; }
  onThrown(damage: number, x: number, z: number): void { this.thrown.push({ damage, x, z }); }
  onTamed(): void { this.tamed++; }
  askName(s: string[], done: (n: string) => void): void {
    this.asked = s;
    this.pendingName = done;
  }
  onHerdCue(name: string): void { this.herdCues[name] = (this.herdCues[name] ?? 0) + 1; }
  onCountdown(_a: string, n: number): void { this.countdown.push(n); }
  onCheckpoint(): void { this.checkpoints++; }
  onMissed(): void { this.missed++; }
  onFinish(r: FinishResult): void { this.finishes.push({ ...r }); }
  onAbort(_a: string, reason: AbortReason): void { this.aborts.push(reason); }
  onCue(name: KokparCue): void { this.cues.push(name); }
}


/** The player's horse as the bots ride it: steed.drive turning and acceleration, player.ts stamina. */
class BotHorse {
  x = 0;
  z = 0;
  yaw = 0;
  speed = 0;
  yawRate = 0;
  stamina = 100;
  mounted = true;
  alive = true;
  frozen = false;
  readonly st: RiderState = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, speed: 0, mounted: true, alive: true };

  place(x: number, z: number, yaw: number): void {
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.speed = 0;
    this.yawRate = 0;
  }

  /** sprint: gallop if there is wind left (else canter). cap: m/s limit. */
  drive(dt: number, want: number, sprint: boolean, cap = 99): void {
    if (this.frozen) {
      this.speed = 0;
      return;
    }
    const sp = Math.abs(this.speed);
    const gal = sprint && this.stamina > 1;
    const target = Math.min(cap, gal ? 14.8 : 8.6);
    const d = wrapAngle(want - this.yaw);
    const rate = 3.0 + (1.05 - 3.0) * clamp(sp / 14.8, 0, 1);
    const turn = clamp(d * 3.2, -rate, rate);
    if (Math.abs(d) > 2.2 && sp > 4.4) this.speed += (1.9 - this.speed) * (1 - Math.exp(-2.2 * dt));
    this.yawRate += (turn - this.yawRate) * (1 - Math.exp(-9 * dt));
    this.yaw = wrapAngle(this.yaw + this.yawRate * dt);
    const accel = target > this.speed ? 6.5 + (3.2 - 6.5) * clamp(sp / 14.8, 0, 1) : 9.5;
    if (this.speed < target) this.speed = Math.min(target, this.speed + accel * dt);
    else this.speed = Math.max(target, this.speed - accel * dt);
    if (gal && this.speed > 8.6) this.stamina = Math.max(0, this.stamina - dt * 7);
    else this.stamina = Math.min(100, this.stamina + dt * (this.speed < 4.4 ? 14 : 7));
    this.x += Math.sin(this.yaw) * this.speed * dt;
    this.z += Math.cos(this.yaw) * this.speed * dt;
  }

  rider(): RiderState {
    const s = this.st;
    s.x = this.x;
    s.z = this.z;
    s.y = zone.heightAt(this.x, this.z);
    s.yaw = this.yaw;
    s.vx = Math.sin(this.yaw) * this.speed;
    s.vz = Math.cos(this.yaw) * this.speed;
    s.speed = this.speed;
    s.mounted = this.mounted;
    s.alive = this.alive;
    return s;
  }
}


function raceBot(r: Rig, bot: BotHorse, route: RouteDef, fast: boolean, recovering: { on: boolean }): void {
  const race = r.rd.race!;
  bot.frozen = r.host.frozen;
  if (race.state !== 'run' || race.index >= route.cps.length) {
    bot.drive(DT, bot.yaw, false, race.state === 'done' ? 0 : 99);
    return;
  }
  const i = race.index;
  const c = route.cps[i];
  const n = route.cps[i + 1];
  // aim through the inside of the post toward the next one
  let ax = c.x;
  let az = c.z;
  if (n) {
    const l = Math.hypot(n.x - c.x, n.z - c.z) || 1;
    ax += ((n.x - c.x) / l) * c.r * 0.45;
    az += ((n.z - c.z) / l) * c.r * 0.45;
  }
  const want = Math.atan2(ax - bot.x, az - bot.z);
  const d = Math.hypot(c.x - bot.x, c.z - bot.z);
  const theta = n ? Math.abs(angleDelta(Math.atan2(c.x - bot.x, c.z - bot.z), Math.atan2(n.x - c.x, n.z - c.z))) : 0;
  const allow = theta < 0.45 ? 14.8 : theta < 1.0 ? 12 : theta < 1.7 ? 9.5 : 7;
  const brake = Math.max(0, (bot.speed * bot.speed - allow * allow) / (2 * 9.5)) + 3;
  let cap = 14.8;
  if (d < brake + c.r) cap = allow;
  if (Math.abs(angleDelta(bot.yaw, want)) > 1.0) cap = Math.min(cap, 8.6);
  // stamina: gallop, ease to a canter to get his wind back, empty him on the run-in
  let remaining = d;
  for (let k = i + 1; k < route.cps.length; k++) remaining += Math.hypot(route.cps[k].x - route.cps[k - 1].x, route.cps[k].z - route.cps[k - 1].z);
  if (bot.stamina <= 2) recovering.on = true;
  if (bot.stamina >= 45) recovering.on = false;
  const finalSprint = remaining <= (bot.stamina / 7) * 14.8 + 10;
  const sprint = fast && cap > 8.6 && (!recovering.on || finalSprint);
  bot.drive(DT, want, sprint, fast ? cap : Math.min(cap, 6.5));
}


interface Rig { bus: Emitter<GameEvents>; logic: Logic; host: FakeHost; rd: Riding; storage: MemStorage }

function rig(storage?: MemStorage): Rig {
  const bus = new Emitter<GameEvents>();
  if (!storage) {
    storage = new MemStorage();
    const state: Partial<SaveState> = { flags: ['unlock:horse'], completions: { mq_horse: 1 } };
    storage.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state }));
  }
  const pos = { x: 0, y: 0, z: 0 };
  const logic = createLogic(bus, { phase: () => 'day', playerPos: () => pos, isMounted: () => true }, storage, { seed: 5 });
  assert.ok(logic.load(), 'save loads');
  const host = new FakeHost();
  const rd = new Riding(logic, bus, host, { seed: 5 });
  return { bus, logic, host, rd, storage };
}

interface Ride { result: FinishResult; ghostSeen: number; ghostAt0: { x: number; z: number } | null; rivalTimes: number[]; names: string[] }

/** One ride of a race by the bot (fast: gallop with his wind kept; else a canter), watching the ghost and rivals. */
function ride(r: Rig, id: string, fast: boolean): Ride {
  const route = RACE_ROUTES[id];
  const bot = new BotHorse();
  bot.place(route.start.x + 20, route.start.z, 0);
  r.rd.update(DT, bot.rider());
  assert.ok(r.rd.start(id), `${id} starts`);
  bot.place(r.host.placed!.x, r.host.placed!.z, r.host.placed!.yaw);
  r.host.finishes.length = 0;
  const rec = { on: false };
  let ghostSeen = 0;
  const g0 = r.rd.ghost;
  const ghostAt0 = g0 ? { x: g0.x, z: g0.z } : null;
  const names = r.rd.rivals.map((v) => v.name);
  const views = [...r.rd.rivals];
  for (let k = 0; k < 260 / DT && r.rd.race && !r.host.finishes.length; k++) {
    raceBot(r, bot, route, fast, rec);
    r.rd.update(DT, bot.rider());
    const g = r.rd.ghost;
    if (g && r.rd.race?.state === 'run' && g.speed > 1) ghostSeen++;
  }
  assert.ok(r.host.finishes.length, `${id} finished (aborts: ${r.host.aborts.join(',')})`);
  // let the rivals come in
  for (let k = 0; k < 4 / DT && r.rd.race; k++) r.rd.update(DT, bot.rider());
  return { result: r.host.finishes[0], ghostSeen, ghostAt0, rivalTimes: views.map((v) => v.time ?? Infinity), names };
}

/** The clock round a whole day. */
function nextDay(L: Logic): void {
  for (const h of [9, 15, 22]) L.clock(h);
  L.clock(1);
  L.clock(8);
}

for (const id of ['race_valley', 'race_dragon', 'race_sky']) {
  test(`${id}: named rivals; the bot rides it, its run is a ghost on the second ride; a rival is quicker after three days`, () => {
    const r = rig();
    r.logic.clock(8);
    const first = ride(r, id, false);
    assert.equal(first.ghostAt0, null, 'no ghost before a first run');
    const valley = new Set(RIDERS.map((x) => x.name));
    assert.ok(first.names.length >= 2 && first.names.every((n) => valley.has(n)), `the rivals are the valley's riders (${first.names.join(', ')})`);
    assert.deepEqual(first.names, RACE_RIVALS[id].slice(0, first.names.length).map((rid) => RIDERS.find((x) => x.id === rid)!.name));
    assert.ok(first.result.newBest);

    // the second ride, over a save: his first run rides beside him from the line
    r.logic.save();
    const r2 = rig(r.storage);
    r2.logic.clock(8.5);
    const second = ride(r2, id, true);
    assert.ok(second.ghostAt0, 'the ghost is there on the second ride');
    const st = RACE_ROUTES[id].start;
    assert.ok(Math.hypot(second.ghostAt0!.x - st.x, second.ghostAt0!.z - st.z) < 12, 'the ghost starts on the line');
    assert.ok(second.ghostSeen > 60, `the ghost rides the race (${second.ghostSeen} frames moving)`);
    assert.ok(second.result.score < first.result.score && second.result.newBest, 'a quicker run is the new best');

    // three days of the clock: the same ride (at a canter, so the rivals are in first), and the first rival has bettered his time
    const day0 = rig(); day0.logic.clock(8);
    const a = ride(day0, id, false);
    const day3 = rig(); day3.logic.clock(8);
    for (let d = 0; d < 3; d++) nextDay(day3.logic);
    assert.equal(day3.logic.day, 3);
    const b = ride(day3, id, false);
    const def = ACTIVITIES[id];
    assert.ok(rivalPace(def, 0, 3) < rivalPace(def, 0, 0), 'his pace is quicker');
    assert.ok(b.rivalTimes[0] < a.rivalTimes[0], `${first.names[0]}'s time has fallen (${a.rivalTimes[0]} s to ${b.rivalTimes[0]} s)`);
    console.log(`  ${id}: ${first.result.score.toFixed(1)} s then ${second.result.score.toFixed(1)} s (${second.result.medal}); ${first.names[0]} ${a.rivalTimes[0]} s on day 0, ${b.rivalTimes[0]} s on day 3`);
  });
}

test('the medals stay, and each one wins tack', () => {
  for (const id of ['race_valley', 'race_dragon', 'race_sky']) {
    const def = ACTIVITIES[id];
    assert.ok(def.medals.gold < def.medals.silver && def.medals.silver < def.medals.bronze);
    for (const m of ['bronze', 'silver', 'gold'] as const) {
      const items = def.rewards[m].items ?? [];
      assert.ok(items.some((it) => DATA.items[it.item]?.kind === 'tack'), `${id} ${m} wins tack (${items.map((i) => i.item).join(', ')})`);
    }
  }
});

console.log(`races: ${passed} ok`);
