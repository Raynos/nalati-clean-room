// Riding (src/play/riding.ts) against the real Logic, data and baked Zone,
// played by scripted bots: breaking the stallion, every race, the courier
// ride, kokpar, and the wild herd wrapper.
// Run: node tests/riding.test.ts

import assert from 'node:assert/strict';
import { angleDelta, clamp, wrapAngle } from '../src/core/math.ts';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents, Medal } from '../src/game/contract.ts';
import { ACTIVITIES } from '../src/game/data/activities.ts';
import { type Logic, SAVE_KEY, SAVE_VERSION, type SaveState, createLogic } from '../src/game/logic.ts';
import { BOLT_POINTS, HORSE_NAMES, KOKPAR_FIELD, RACE_ROUTES, RIDING, Riding, STALLIONS, STALLION_LOOP } from '../src/play/riding.ts';
import type { AbortReason, FinishResult, KokparCue, RiderState, RidingHost, RidingInput, RouteDef } from '../src/play/riding-types.ts';
import { HALF, getZone, newSurface } from '../src/world/layout.ts';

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

interface Rig {
  bus: Emitter<GameEvents>;
  logic: Logic;
  host: FakeHost;
  rd: Riding;
  events: Array<{ type: string; payload: unknown }>;
}

function rig(state: Partial<SaveState> = {}, seed = 5): Rig {
  const bus = new Emitter<GameEvents>();
  const storage = new MemStorage();
  storage.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state }));
  const pos = { x: 0, y: 0, z: 0 };
  const logic = createLogic(bus, { phase: () => 'day', playerPos: () => pos, isMounted: () => true }, storage, { seed });
  assert.ok(logic.load(), 'save loads');
  const host = new FakeHost();
  const rd = new Riding(logic, bus, host, { seed });
  const events: Rig['events'] = [];
  for (const t of ['horse:tamed', 'horse:named', 'activity:done'] as const) bus.on(t, (p) => events.push({ type: t, payload: p }));
  return { bus, logic, host, rd, events };
}

const HORSE_STATE = (): Partial<SaveState> => ({ flags: ['unlock:horse'], completions: { mq_horse: 1 } });

// ------------------------------------------------------------ bot bodies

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

/** On foot: player.ts moveFoot speeds (walk 2.5, jog 5.9, sprint 7.8), turning on the spot. */
class BotFoot {
  x = 0;
  z = 0;
  vx = 0;
  vz = 0;
  readonly st: RiderState = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, speed: 0, mounted: false, alive: true };
  move(dt: number, tx: number, tz: number, speed: number): void {
    const dx = tx - this.x;
    const dz = tz - this.z;
    const l = Math.hypot(dx, dz);
    const s = l > 0.05 ? Math.min(speed, l * 4) : 0;
    const wx = l > 0.05 ? (dx / l) * s : 0;
    const wz = l > 0.05 ? (dz / l) * s : 0;
    const k = 1 - Math.exp(-13 * dt);
    this.vx += (wx - this.vx) * k;
    this.vz += (wz - this.vz) * k;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
  }
  rider(): RiderState {
    const s = this.st;
    s.x = this.x;
    s.z = this.z;
    s.y = zone.heightAt(this.x, this.z);
    s.vx = this.vx;
    s.vz = this.vz;
    s.speed = Math.hypot(this.vx, this.vz);
    if (s.speed > 0.1) s.yaw = Math.atan2(this.vx, this.vz);
    return s;
  }
}

const input: RidingInput = { lean: 0, hold: false, pull: 0 };
const resetInput = (): void => {
  input.lean = 0;
  input.hold = false;
  input.pull = 0;
};

// ------------------------------------------------------------ ground

const surf = newSurface();
function walkable(x: number, z: number, what: string): void {
  assert.ok(Math.abs(x) <= 244 && Math.abs(z) <= 244, `${what} inside the zone (${x.toFixed(0)}, ${z.toFixed(0)})`);
  assert.ok(zone.waterDepthAt(x, z) < 0.4, `${what} dry (${x.toFixed(0)}, ${z.toFixed(0)})`);
  assert.ok(zone.slopeAt(x, z) < 0.6, `${what} not a cliff (${x.toFixed(0)}, ${z.toFixed(0)}) slope ${zone.slopeAt(x, z).toFixed(2)}`);
  zone.surfaceAt(x, z, surf);
  assert.ok(surf.forest < 0.35 || zone.roadDistAt(x, z) < 5.5, `${what} clear of trees (${x.toFixed(0)}, ${z.toFixed(0)})`);
}

test('every checkpoint, start line, kazan and stallion path point is on walkable dry ground', () => {
  for (const id in RACE_ROUTES) {
    const r = RACE_ROUTES[id];
    walkable(r.start.x, r.start.z, `${id} start`);
    r.cps.forEach((c, i) => {
      walkable(c.x, c.z, `${id} cp ${i}`);
      assert.ok(c.r >= 6 && c.r <= 8, 'checkpoint radius ~7 m');
    });
    // the line between checkpoints is rideable: dry, and almost all of it gentle
    let n = 0;
    let steep = 0;
    let px = r.start.x;
    let pz = r.start.z;
    for (const c of r.cps) {
      const d = Math.hypot(c.x - px, c.z - pz);
      for (let t = 0; t < d; t += 2) {
        const x = px + ((c.x - px) * t) / d;
        const z = pz + ((c.z - pz) * t) / d;
        assert.ok(zone.waterDepthAt(x, z) < 0.4, `${id} route dry at (${x.toFixed(0)}, ${z.toFixed(0)})`);
        if (zone.slopeAt(x, z) > 0.6) steep++;
        n++;
      }
      px = c.x;
      pz = c.z;
    }
    assert.ok(steep / n < 0.04, `${id}: ${steep}/${n} steep samples`);
  }
  for (const g of [KOKPAR_FIELD.goal, KOKPAR_FIELD.rivalGoal]) walkable(g.x, g.z, 'kazan');
  for (const [x, z] of STALLION_LOOP) walkable(x, z, 'stallion loop');
  for (const [x, z] of BOLT_POINTS) walkable(x, z, 'bolt point');
});

test('race routes: gold is reachable at a gallop, the medal times mean something', () => {
  for (const id of ['race_valley', 'race_dragon', 'race_sky', 'courier_lotus']) {
    const r = RACE_ROUTES[id];
    const m = ACTIVITIES[id].medals;
    assert.ok(r.length / 13 <= m.gold, `${id}: ${r.length.toFixed(0)} m / 13 m/s <= gold ${m.gold}`);
    if (id !== 'courier_lotus') assert.ok(r.length / m.gold >= 7, `${id}: gold needs ${(r.length / m.gold).toFixed(1)} m/s average`);
    assert.equal(r.cps.length % r.laps, 0);
    console.log(`  ${id}: ${r.length.toFixed(0)} m, ${r.cps.length} checkpoints, ${r.laps} lap(s), gold ${m.gold}s`);
  }
});

test('race routes: round the valley race\'s cairn each gate is its own, its ring clear of the next (Gate 4, race-valley)', () => {
  // gates 3, 4 and 5 were an 11 m loop of 7 m rings that overlapped, taken in a blur at a gallop
  const r = RACE_ROUTES.race_valley;
  for (let i = 2; i < 5; i++) {
    const a = r.cps[i - 1];
    const b = r.cps[i];
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    assert.ok(d > a.r + b.r + 2, `gates ${i} and ${i + 1} ${d.toFixed(1)} m apart, rings of ${a.r} m`);
  }
  assert.ok(Math.hypot(r.cps[4].x - r.cps[2].x, r.cps[4].z - r.cps[2].z) > r.cps[2].r * 2 + 2, 'gates 3 and 5 apart too');
});

test('race routes: every gate lies ahead of the last (no leg doubles back on the one before)', () => {
  // a gate that sits back along the previous leg flashes "Missed a gate" on a clean run
  for (const id in RACE_ROUTES) {
    const r = RACE_ROUTES[id];
    const p: Array<[number, number]> = [[r.start.x, r.start.z], ...r.cps.map((c): [number, number] => [c.x, c.z])];
    for (let i = 1; i < p.length - 1; i++) {
      const ax = p[i][0] - p[i - 1][0];
      const az = p[i][1] - p[i - 1][1];
      const bx = p[i + 1][0] - p[i][0];
      const bz = p[i + 1][1] - p[i][1];
      const la = Math.hypot(ax, az);
      const lb = Math.hypot(bx, bz);
      const turn = (Math.acos(clamp((ax * bx + az * bz) / (la * lb), -1, 1)) * 180) / Math.PI;
      assert.ok(!(turn > 120 && Math.min(la, lb) < 20), `${id}: gate ${i} turns back ${turn.toFixed(0)} deg within ${Math.min(la, lb).toFixed(0)} m`);
    }
  }
});

// ------------------------------------------------------------ races

interface RaceRun {
  result: FinishResult | null;
  aborted: AbortReason[];
  rig: Rig;
  maxRival: number;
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

function runRace(id: string, fast: boolean, state: Partial<SaveState> = HORSE_STATE()): RaceRun {
  const r = rig(state);
  const route = RACE_ROUTES[id];
  const bot = new BotHorse();
  bot.place(route.start.x + 20, route.start.z, 0);
  r.rd.update(DT, bot.rider());
  assert.ok(r.rd.start(id), `${id} starts`);
  assert.ok(r.host.placed, 'rider placed on the line');
  bot.place(r.host.placed!.x, r.host.placed!.z, r.host.placed!.yaw);
  const rec = { on: false };
  let maxRival = 0;
  for (let k = 0; k < 200 / DT; k++) {
    if (!r.rd.race) break;
    raceBot(r, bot, route, fast, rec);
    r.rd.update(DT, bot.rider());
    for (const rv of r.rd.rivals) maxRival = Math.max(maxRival, rv.speed);
    if (r.host.finishes.length) break;
  }
  return { result: r.host.finishes[0] ?? null, aborted: r.host.aborts, rig: r, maxRival };
}

const MEDAL_RANK: Record<Medal, number> = { none: 0, bronze: 1, silver: 2, gold: 3 };

for (const id of ['race_valley', 'race_dragon', 'race_sky']) {
  test(`${id}: a galloping bot with stamina management wins gold, a trotting bot gets bronze or nothing`, () => {
    const fast = runRace(id, true);
    assert.deepEqual(fast.aborted, []);
    assert.ok(fast.result, `${id} finished`);
    const gold = ACTIVITIES[id].medals.gold;
    console.log(`  ${id}: fast ${fast.result!.score.toFixed(1)}s (${fast.result!.medal}, place ${fast.result!.place}), gold ${gold}s`);
    assert.equal(fast.result!.medal, 'gold', `${id} fast bot ${fast.result!.score}s vs gold ${gold}s`);
    assert.ok(fast.result!.newBest);
    assert.equal(fast.rig.host.countdown.join(','), '3,2,1,0', 'countdown beats');
    assert.equal(fast.rig.host.frozen, false, 'released after the countdown');
    // (a gate cut inside gateCatch of the one after it is counted with it, in one call)
    assert.ok(fast.rig.host.checkpoints > 0 && fast.rig.host.checkpoints <= RACE_ROUTES[id].cps.length - 1);
    assert.equal(fast.rig.host.missed, 0, 'a clean run never hears "Missed a gate"');
    assert.equal(fast.rig.logic.medal(id), 'gold');
    assert.equal(fast.rig.logic.bestScore(id), fast.result!.score);
    const ev = fast.rig.events.find((e) => e.type === 'activity:done');
    assert.deepEqual(ev?.payload, { activity: id, score: fast.result!.score, medal: 'gold' });
    assert.ok(fast.rig.rd.rivals.length >= 2 && fast.rig.rd.rivals.length <= 3, 'two or three rivals');
    assert.ok(fast.maxRival <= 14.8 + 1e-6, 'rivals ride at horse speeds');

    const slow = runRace(id, false);
    assert.ok(slow.result, `${id} slow finished`);
    console.log(`  ${id}: slow ${slow.result!.score.toFixed(1)}s (${slow.result!.medal}, place ${slow.result!.place})`);
    assert.ok(MEDAL_RANK[slow.result!.medal] <= 1, `${id} slow bot: ${slow.result!.medal}`);
    assert.ok(slow.result!.place >= 2, 'the slow bot is beaten by the silver pacer');
  });
}

test('race rules: checkpoints in order, near misses and skipped gates count, abort when dismounted, off the route or out of time', () => {
  const route = RACE_ROUTES.race_valley;
  // arcade (2026-12-15): a gate reached before the one due counts the one skipped, with no "Missed a gate"; a gate
  // passed wide of its ring, within gateCatch of it, counts
  {
    const r = rig(HORSE_STATE());
    const bot = new BotHorse();
    bot.place(route.start.x, route.start.z, route.start.yaw);
    r.rd.update(DT, bot.rider());
    assert.ok(r.rd.start('race_valley'));
    for (let k = 0; k < 3.2 / DT; k++) r.rd.update(DT, bot.rider());
    assert.equal(r.rd.race!.state, 'run');
    assert.ok(r.rd.saddleBound, 'in a race interact never puts the rider down');
    const c2 = route.cps[1];
    bot.place(c2.x, c2.z, 0);
    r.rd.update(DT, bot.rider());
    r.rd.update(DT, bot.rider());
    assert.equal(r.rd.race!.index, 2, 'the gate skipped on the way to the next counts');
    assert.equal(r.host.missed, 0, 'no miss cue');
    const c3 = route.cps[2];
    const wide = c3.r * (RIDING.gateCatch - 0.3);
    const l = Math.hypot(c3.x - c2.x, c3.z - c2.z);
    bot.place(c3.x - ((c3.z - c2.z) / l) * wide, c3.z + ((c3.x - c2.x) / l) * wide, 0);
    r.rd.update(DT, bot.rider());
    assert.equal(r.rd.race!.index, 3, `a gate passed ${wide.toFixed(1)} m off its post counts`);
    bot.place(c3.x - ((c3.z - c2.z) / l) * 40, c3.z + ((c3.x - c2.x) / l) * 40, 0);
    r.rd.update(DT, bot.rider());
    assert.equal(r.rd.race!.index, 3, 'and one 40 m off does not');
    // on foot the right checkpoint does not count either
    bot.mounted = false;
    bot.place(route.cps[3].x, route.cps[3].z, 0);
    r.rd.update(DT, bot.rider());
    assert.equal(r.rd.race!.index, 3, 'must be mounted');
    for (let k = 0; k < 5.2 / DT; k++) r.rd.update(DT, bot.rider());
    assert.equal(r.rd.race, null, 'aborted after 5 s on foot');
    assert.deepEqual(r.host.aborts, ['dismounted']);
  }
  {
    const r = rig(HORSE_STATE());
    const bot = new BotHorse();
    bot.place(route.start.x, route.start.z, 0);
    r.rd.update(DT, bot.rider());
    assert.ok(r.rd.start('race_valley'));
    for (let k = 0; k < 3.2 / DT; k++) r.rd.update(DT, bot.rider());
    bot.place(route.start.x - 150, route.start.z, 0);
    r.rd.update(DT, bot.rider());
    assert.equal(r.rd.race, null);
    assert.deepEqual(r.host.aborts, ['off-route']);
  }
  // wedged: the clock runs out at 2.5x bronze, warned for the last 10 s, no medal
  {
    const r = rig(HORSE_STATE());
    const bot = new BotHorse();
    bot.place(route.start.x, route.start.z, 0);
    r.rd.update(DT, bot.rider());
    assert.ok(r.rd.start('race_valley'));
    const race = r.rd.race!;
    const limit = ACTIVITIES.race_valley.medals.bronze * 2.5;
    assert.equal(race.limit, limit);
    let warnedAt = -1;
    for (let k = 0; k < (limit + 10) / DT && r.rd.race; k++) {
      r.rd.update(DT, bot.rider());
      if (warnedAt < 0 && r.rd.race && race.abortIn >= 0) warnedAt = race.t;
    }
    assert.equal(r.rd.race, null, 'the run is over');
    assert.deepEqual(r.host.aborts, ['time']);
    assert.ok(Math.abs(warnedAt - (limit - 10)) < 0.1, `warned 10 s before the end (at ${warnedAt.toFixed(1)} of ${limit})`);
    assert.equal(r.host.finishes.length, 0, 'no result');
    assert.equal(r.logic.medal('race_valley'), 'none');
    assert.equal(r.events.filter((e) => e.type === 'activity:done').length, 0);
  }
  // no horse, no race
  {
    const r = rig({});
    assert.equal(r.rd.start('race_valley'), false);
  }
});

test('offers: near a start post with a horse, mounted or not', () => {
  const r = rig(HORSE_STATE());
  const bot = new BotHorse();
  const s = RACE_ROUTES.race_sky.start;
  bot.mounted = false;
  bot.place(s.x + 3, s.z, 0);
  r.rd.update(DT, bot.rider());
  assert.equal(r.rd.offer?.id, 'race_sky');
  assert.equal(r.rd.offer?.name, 'Sky Circuit');
  assert.equal(r.rd.offer?.medal, 'none');
  bot.place(KOKPAR_FIELD.x + 10, KOKPAR_FIELD.z, 0);
  r.rd.update(DT, bot.rider());
  assert.equal(r.rd.offer?.id, 'kokpar');
  bot.place(0, 200, 0);
  r.rd.update(DT, bot.rider());
  assert.equal(r.rd.offer, null);
  // the courier is not offered before its quest step
  const c = RACE_ROUTES.courier_lotus.start;
  bot.place(c.x, c.z, 0);
  r.rd.update(DT, bot.rider());
  assert.ok((r.rd.offer as { id: string } | null)?.id !== 'courier_lotus');
});

test('offers: a race just ended keeps its post quiet for 8 s and until the rider has moved 6 m', () => {
  const r = rig(HORSE_STATE());
  const bot = new BotHorse();
  const s = RACE_ROUTES.race_valley.start;
  bot.place(s.x, s.z, 0);
  const run = (sec: number): void => {
    for (let k = 0; k < sec / DT; k++) r.rd.update(DT, bot.rider());
  };
  const offerId = (): string | undefined => r.rd.offer?.id;
  const quitAtPost = (): void => {
    bot.place(s.x, s.z, 0);
    r.rd.update(DT, bot.rider());
    assert.ok(r.rd.start('race_valley'));
    run(3.2);
    r.rd.abort('cancelled');
    run(DT);
  };
  quitAtPost();
  assert.equal(r.rd.race, null);
  run(3);
  assert.equal(r.rd.offer, null, 'quiet right after the run');
  bot.place(s.x + 7, s.z, 0);
  run(DT);
  bot.place(s.x + 1, s.z, 0);
  run(DT);
  assert.equal(r.rd.offer, null, 'still quiet inside 8 s');
  run(5.5);
  assert.equal(offerId(), 'race_valley', 'offered again after 8 s and a move away');
  // standing still where it ended keeps it quiet; a few strides away and back brings it back
  quitAtPost();
  run(12);
  assert.equal(r.rd.offer, null, 'not moved: quiet');
  bot.place(s.x - 6.5, s.z, 0);
  run(DT);
  bot.place(s.x, s.z, 0);
  run(DT);
  assert.equal(offerId(), 'race_valley');
});

// ------------------------------------------------------------ the courier

test('courier: the Lotus Ride completes the mq_courier objective (any finish), medal is a bonus', () => {
  const state: Partial<SaveState> = {
    flags: ['unlock:horse'],
    completions: { mq_arrival: 1, mq_wolves: 1, mq_horse: 1, mq_bow: 1 },
    quests: { mq_courier: { id: 'mq_courier', step: 1, counts: [0], done: false } },
    tracked: 'mq_courier',
  };
  {
    const r = rig(state);
    const bot = new BotHorse();
    const c = RACE_ROUTES.courier_lotus.start;
    bot.place(c.x + 2, c.z, 0);
    r.rd.update(DT, bot.rider());
    assert.equal(r.rd.offer?.id, 'courier_lotus', 'offered at the camp during the quest step');
  }
  const slow = runRace('courier_lotus', false, state);
  assert.ok(slow.result, 'slow courier finished');
  assert.equal(slow.rig.rd.rivals.length, 0, 'no rivals on the courier ride');
  const p = slow.rig.logic.progress('mq_courier')!;
  assert.equal(p.step, 2, 'objective done: on to the raiders');
  const fast = runRace('courier_lotus', true, state);
  console.log(`  courier: fast ${fast.result!.score.toFixed(1)}s (${fast.result!.medal}), slow ${slow.result!.score.toFixed(1)}s (${slow.result!.medal})`);
  assert.equal(fast.result!.medal, 'gold');
  assert.equal(fast.rig.logic.progress('mq_courier')!.step, 2);
  // repeatable from the camp once the quest is done
  const after = rig({ flags: ['unlock:horse'], completions: { mq_horse: 1, mq_courier: 1 } });
  assert.ok(after.rd.available('courier_lotus'));
});

// ------------------------------------------------------------ breaking the stallion

const TAME_STATE = (): Partial<SaveState> => ({
  completions: { mq_arrival: 1, mq_wolves: 1 },
  quests: { mq_horse: { id: 'mq_horse', step: 2, counts: [0], done: false } },
  tracked: 'mq_horse',
});

/** Jog up behind him, come alongside, leap. Returns seconds taken (or -1). */
function approach(r: Rig, foot: BotFoot, limit = 60): number {
  for (let k = 0; k < limit / DT; k++) {
    const s = r.rd.stallion;
    const fx = Math.sin(s.yaw);
    const fz = Math.cos(s.yaw);
    const d = Math.hypot(s.x - foot.x, s.z - foot.z);
    let tx: number;
    let tz: number;
    let sp: number;
    if (d > 7) {
      // come in from behind him
      tx = s.x - fx * 5 + fz * 2;
      tz = s.z - fz * 5 - fx * 2;
      sp = 5.9;
    } else {
      // his left flank, matching his pace
      tx = s.x + fz * 1.6 + fx * 0.6;
      tz = s.z - fx * 1.6 + fz * 0.6;
      sp = Math.min(5.9, s.speed + 2);
    }
    foot.move(DT, tx, tz, sp);
    r.rd.update(DT, foot.rider());
    if (r.rd.canLeap && r.rd.interact()) return k * DT;
  }
  return -1;
}

/** A rider who reads the telegraph: PD on balance, lean against the buck, grip on the big ones. */
function rideWell(r: Rig, limit = 80, idleFirst = 0): { t: number; outcome: 'tamed' | 'thrown' | 'timeout' } {
  let prevB = r.rd.balance;
  const thrown0 = r.host.thrown.length;
  for (let k = 0; k < limit / DT; k++) {
    const b = r.rd.balance;
    const bv = (b - prevB) / DT;
    prevB = b;
    if (k * DT < idleFirst) {
      input.lean = 0;
      input.hold = false;
    } else {
      let lean = -(2.4 * b + 0.75 * bv);
      if (r.rd.buckT < 0.22) lean = -r.rd.buckDir;
      input.lean = clamp(lean, -1, 1);
      input.hold = r.rd.bigBuck && r.rd.buckT < 0.25 && r.rd.grip > 0.2;
    }
    r.rd.update(DT, foot0.rider(), input);
    if (r.rd.phase !== 'riding') {
      resetInput();
      return { t: k * DT, outcome: r.host.thrown.length > thrown0 ? 'thrown' : 'tamed' };
    }
  }
  resetInput();
  return { t: limit, outcome: 'timeout' };
}
const foot0 = new BotFoot();

test('stallion: sprinting straight at his head makes him bolt; a jog from behind gets you alongside', () => {
  const r = rig(TAME_STATE());
  const foot = new BotFoot();
  r.rd.update(DT, foot.rider());
  assert.equal(r.rd.phase, 'approach');
  assert.equal(r.rd.herd.active[0], 0, 'herd index 0 handed over to the riding sim');
  // let him get going, then charge him head-on
  foot.x = 0;
  foot.z = 200;
  for (let k = 0; k < 2 / DT; k++) r.rd.update(DT, foot.rider());
  const s = r.rd.stallion;
  foot.x = s.x + Math.sin(s.yaw) * 14;
  foot.z = s.z + Math.cos(s.yaw) * 14;
  let bolted = false;
  for (let k = 0; k < 4 / DT && !bolted; k++) {
    foot.move(DT, r.rd.stallion.x, r.rd.stallion.z, 7.8);
    r.rd.update(DT, foot.rider());
    bolted = r.rd.stallion.state === 'bolt';
    assert.equal(r.rd.canLeap && r.rd.stallion.state === 'bolt', false);
  }
  assert.ok(bolted, 'a sprint at his head sends him off');

  const r2 = rig(TAME_STATE());
  const f2 = new BotFoot();
  f2.x = 150;
  f2.z = -100;
  r2.rd.update(DT, f2.rider());
  const t = approach(r2, f2);
  assert.ok(t >= 0, 'got alongside and leapt');
  assert.equal(r2.rd.phase, 'riding');
  assert.equal(r2.host.leaps, 1);
  assert.ok(r2.rd.stallion.state !== 'bolt');
  console.log(`  approach from behind: leapt on after ${t.toFixed(1)}s`);
});

test('stallion: a good rider breaks him in 10-20 s (arcade, 2026-12-15; it was 25-40), then names him', () => {
  const r = rig(TAME_STATE());
  const foot = new BotFoot();
  foot.x = 150;
  foot.z = -100;
  r.rd.update(DT, foot.rider());
  assert.ok(approach(r, foot) >= 0);
  const x0 = r.rd.stallion.x;
  const z0 = r.rd.stallion.z;
  let maxSpeed = 0;
  let travelled = 0;
  let px = x0;
  let pz = z0;
  let bucked = 0;
  const res = (() => {
    let prevB = 0;
    for (let k = 0; k < 80 / DT; k++) {
      const b = r.rd.balance;
      const bv = (b - prevB) / DT;
      prevB = b;
      let lean = -(2.4 * b + 0.75 * bv);
      if (r.rd.buckT < 0.22) lean = -r.rd.buckDir;
      input.lean = clamp(lean, -1, 1);
      input.hold = r.rd.bigBuck && r.rd.buckT < 0.25 && r.rd.grip > 0.2;
      r.rd.update(DT, foot.rider(), input);
      const s = r.rd.stallion;
      maxSpeed = Math.max(maxSpeed, s.speed);
      travelled += Math.hypot(s.x - px, s.z - pz);
      px = s.x;
      pz = s.z;
      if (s.buck === 1) bucked++;
      assert.ok(Math.abs(r.rd.balance) <= 1 && r.rd.calm >= 0 && r.rd.calm <= 1);
      if (r.rd.phase !== 'riding') return k * DT;
    }
    return -1;
  })();
  resetInput();
  console.log(`  bronc ride: tamed in ${res.toFixed(1)}s, ${r.host.bucks} bucks, ${travelled.toFixed(0)} m, top ${maxSpeed.toFixed(1)} m/s`);
  assert.ok(res >= 10 && res <= 20, `ride took ${res.toFixed(1)} s`);
  assert.equal(r.host.thrown.length, 0);
  assert.equal(r.host.tamed, 1);
  assert.ok(r.host.bucks >= 4, 'he bucked');
  assert.ok(travelled > 80 && maxSpeed > 9, 'he bolted over the meadow');
  for (const e of r.events) assert.ok(e.type !== 'horse:named');
  assert.equal(r.events.filter((e) => e.type === 'horse:tamed').length, 1);
  assert.equal(r.rd.phase, 'naming');
  assert.equal(r.logic.progress('mq_horse')!.step, 3, 'quest on to naming');
  assert.ok(r.logic.hasFlag('unlock:horse'));
  assert.equal(r.rd.stallion.visible, false, 'the stallion is the player\'s horse now');
  assert.deepEqual(r.host.asked, HORSE_NAMES);
  assert.equal(HORSE_NAMES.length, 8);
  r.host.pendingName!('Tulpar');
  assert.deepEqual(r.events.find((e) => e.type === 'horse:named')?.payload, { name: 'Tulpar' });
  assert.equal(r.rd.phase, 'done');
  // his first (order 4.4): the chapter ends when he is taken on the run, coming to the whistle; at a stand is not it
  assert.equal(r.logic.progress('mq_horse')!.step, 4);
  r.bus.emit('player:mount', { mounted: true, run: 0 });
  assert.equal(r.logic.progress('mq_horse')!.done, false, 'mounted at a stand');
  r.bus.emit('player:mount', { mounted: true, run: 7.5 });
  assert.equal(r.logic.progress('mq_horse')!.done, true, 'taken as he came');
  assert.ok(r.logic.hasFlag('first:whistle'));
  assert.equal(r.logic.getBlob('horse.name'), 'Tulpar');
  r.rd.update(DT, foot.rider());
  assert.equal(r.rd.phase, 'done');
  assert.equal(r.rd.canLeap, false);
});

test('stallion: three look back (order 4.4); the one leapt on is chosen, the other two go back to the herd, and his coat is kept', () => {
  assert.equal(STALLIONS.length, 3);
  assert.equal(new Set(STALLIONS.map((t) => t.coat.coat)).size, 3, 'three coats');
  assert.equal(new Set(STALLIONS.map((t) => t.manner)).size, 3, 'three manners');
  for (const pick of [2, 1]) {
    const r = rig(TAME_STATE());
    const foot = new BotFoot();
    foot.x = 150;
    foot.z = -100;
    r.rd.update(DT, foot.rider());
    assert.equal(r.rd.stallions.length, 3);
    assert.ok(r.rd.stallions.every((v) => v.visible), 'all three on the meadow');
    assert.deepEqual(r.rd.stallions.map((v) => v.coat), [0, 1, 2]);
    // each looks back at a walker 20 m off, and stands to do it
    for (const v of r.rd.stallions) {
      const r2 = rig(TAME_STATE());
      const f2 = new BotFoot();
      const w = r2.rd.stallions[v.coat];
      f2.x = w.x - 20;
      f2.z = w.z;
      for (let k = 0; k < 0.5 / DT; k++) r2.rd.update(DT, f2.rider());
      assert.ok(r2.rd.stallions[v.coat].looking, STALLIONS[v.coat].id + ' looks back');
      assert.ok(r2.rd.stallions[v.coat].speed < 1.5, STALLIONS[v.coat].id + ' stands to look');
    }
    // come alongside the one picked, from behind, and leap
    let leapt = -1;
    for (let k = 0; k < 60 / DT && leapt < 0; k++) {
      const st = r.rd.stallions[pick];
      const fx = Math.sin(st.yaw);
      const fz = Math.cos(st.yaw);
      const d = Math.hypot(st.x - foot.x, st.z - foot.z);
      if (d > 7) foot.move(DT, st.x - fx * 5 + fz * 2, st.z - fz * 5 - fx * 2, 5.9);
      else foot.move(DT, st.x + fz * 1.6 + fx * 0.6, st.z - fx * 1.6 + fz * 0.6, Math.min(5.9, st.speed + 2));
      r.rd.update(DT, foot.rider());
      if (r.rd.canLeap && Math.hypot(st.x - foot.x, st.z - foot.z) < 2 && r.rd.interact()) leapt = k * DT;
    }
    assert.ok(leapt >= 0, 'leapt on ' + STALLIONS[pick].id);
    assert.equal(r.rd.chosen, pick);
    assert.equal(r.rd.stallion.coat, pick, 'the one ridden is the one chosen');
    const out = rideWell(r, 60);
    assert.equal(out.outcome, 'tamed', STALLIONS[pick].id + ' is broken by the same ride');
    assert.ok(r.rd.stallions.every((v) => !v.visible), 'the other two are back in the herd, and he is yours');
    assert.ok(r.logic.hasFlag('horse:coat:' + STALLIONS[pick].id), 'his coat is kept');
    console.log(`  chose ${STALLIONS[pick].id} (${STALLIONS[pick].manner}): leapt on after ${leapt.toFixed(1)} s, broken in ${out.t.toFixed(1)} s`);
  }
});

test('stallion: thrown off, he comes back within 12 s, the next try starts calmer and succeeds', () => {
  const r = rig(TAME_STATE());
  const foot = foot0;
  foot.x = 150;
  foot.z = -100;
  foot.vx = foot.vz = 0;
  r.rd.update(DT, foot.rider());
  assert.ok(approach(r, foot) >= 0);
  const first = rideWell(r, 30, 30);
  assert.equal(first.outcome, 'thrown', 'hands off: thrown');
  assert.ok(first.t < 12, `thrown after ${first.t.toFixed(1)} s`);
  assert.equal(r.host.thrown.length, 1);
  const th = r.host.thrown[0];
  assert.ok(th.damage > 0 && th.damage < r.logic.stats().maxHp * 0.2, 'a little damage');
  assert.equal(r.rd.phase, 'thrown');
  // the player stands up where he landed and waits
  foot.x = th.x;
  foot.z = th.z;
  foot.vx = foot.vz = 0;
  let back = -1;
  for (let k = 0; k < 25 / DT; k++) {
    r.rd.update(DT, foot.rider());
    if ((r.rd.phase as string) === 'approach') {
      back = k * DT;
      break;
    }
  }
  assert.ok(back > 0 && back <= RIDING.returnWithin, `back after ${back.toFixed(1)} s`);
  assert.ok(Math.hypot(r.rd.stallion.x - foot.x, r.rd.stallion.z - foot.z) < 25, 'he came back to the rider');
  assert.ok(approach(r, foot, 30) >= 0, 'second leap');
  assert.ok(r.rd.calm > 0, 'second try starts calmer');
  const second = rideWell(r, 60);
  console.log(`  thrown after ${first.t.toFixed(1)}s, back in ${back.toFixed(1)}s, second ride ${second.t.toFixed(1)}s`);
  assert.equal(second.outcome, 'tamed');
  assert.ok(second.t < 25);
  assert.equal(r.rd.phase, 'naming');
});

test('stallion: Unstuck mid-ride (releaseBronc) ends the ride with no throw, no hurt, no try; he comes back to try again', () => {
  const r = rig(TAME_STATE());
  const foot = new BotFoot();
  foot.x = 150;
  foot.z = -100;
  r.rd.update(DT, foot.rider());
  assert.ok(approach(r, foot) >= 0);
  assert.equal(r.rd.phase, 'riding');
  assert.equal(r.rd.busy, true, 'a minigame owns the rider');
  // two seconds on him, riding well (hands off, a buck can throw him that soon)
  assert.equal(rideWell(r, 2).outcome, 'timeout');
  const tries = r.rd.tries;
  // game.ts: the rescue puts the rider down elsewhere and calls leaveRide -> releaseBronc
  assert.equal(r.rd.releaseBronc(), true);
  assert.equal(r.rd.phase, 'thrown');
  assert.equal(r.rd.busy, false, 'the ride is over');
  assert.equal(r.host.thrown.length, 0, 'no throw, no hurt');
  assert.equal(r.rd.tries, tries, 'no try counted');
  assert.equal(r.rd.releaseBronc(), false, 'nothing left to release');
  foot.vx = foot.vz = 0;
  let back = -1;
  for (let k = 0; k < 25 / DT; k++) {
    r.rd.update(DT, foot.rider());
    if ((r.rd.phase as string) === 'approach') {
      back = k * DT;
      break;
    }
  }
  assert.ok(back > 0 && back <= RIDING.returnWithin, `back after ${back.toFixed(1)} s`);
  assert.ok(approach(r, foot, 30) >= 0, 'he can be ridden again');
});

test('stallion: nothing to do outside the quest step; naming is asked on load at the naming step', () => {
  const r = rig({});
  r.rd.update(DT, foot0.rider());
  assert.equal(r.rd.phase, 'none');
  const s = r.rd.stallion;
  foot0.x = s.x + 1;
  foot0.z = s.z;
  r.rd.update(DT, foot0.rider());
  assert.equal(r.rd.canLeap, false);
  const n = rig({ completions: { mq_arrival: 1, mq_wolves: 1 }, quests: { mq_horse: { id: 'mq_horse', step: 3, counts: [0], done: false } }, flags: ['unlock:horse'] });
  n.rd.update(DT, foot0.rider());
  assert.equal(n.rd.phase, 'naming');
  assert.ok(n.host.pendingName);
  n.host.pendingName!('');
  assert.deepEqual(n.events.find((e) => e.type === 'horse:named')?.payload, { name: HORSE_NAMES[0] });
  const d = rig({ completions: { mq_horse: 1 }, flags: ['unlock:horse'] });
  d.rd.update(DT, foot0.rider());
  assert.equal(d.rd.phase, 'done');
  assert.equal(d.rd.stallion.visible, false);
});

// ------------------------------------------------------------ kokpar

type KokparSkill = 'idle' | 'competent' | 'strong';

function kokparBot(r: Rig, bot: BotHorse, skill: KokparSkill, k: number): void {
  const kp = r.rd.kokpar!;
  bot.frozen = r.host.frozen;
  resetInput();
  if (skill === 'idle' || kp.state === 'countdown' || kp.state === 'done') {
    bot.drive(DT, bot.yaw, false, 0);
    return;
  }
  const strong = skill === 'strong';
  // pull: competent holds, strong mashes on top of holding most of the time
  if (kp.tug) input.pull = strong ? (k % 9 < 4 ? 1 : 0.4) : 1;
  let tx = kp.carcass.x;
  let tz = kp.carcass.z;
  let cap = 14.8;
  let sprint = true;
  if (kp.carrier === 'player') {
    tx = kp.goal.x;
    tz = kp.goal.z;
    cap = kp.speedCap;
    if (strong) {
      // swerve away from the nearest chaser
      let nd = Infinity;
      let nx = 0;
      let nz = 0;
      for (const rv of kp.rivals) {
        const d = Math.hypot(rv.x - bot.x, rv.z - bot.z);
        if (d < nd) {
          nd = d;
          nx = rv.x;
          nz = rv.z;
        }
      }
      if (nd < 4 && !kp.tug) {
        const gx = (kp.goal.x - bot.x) / (Math.hypot(kp.goal.x - bot.x, kp.goal.z - bot.z) || 1);
        const gz = (kp.goal.z - bot.z) / (Math.hypot(kp.goal.x - bot.x, kp.goal.z - bot.z) || 1);
        tx = bot.x + gx * 6 + ((bot.x - nx) / nd) * 4;
        tz = bot.z + gz * 6 + ((bot.z - nz) / nd) * 4;
      }
    }
  } else if (typeof kp.carrier === 'number') {
    const c = kp.rivals[kp.carrier];
    tx = c.x + Math.sin(c.yaw) * c.speed * 0.3;
    tz = c.z + Math.cos(c.yaw) * c.speed * 0.3;
    if (Math.hypot(c.x - bot.x, c.z - bot.z) < 2.5) input.pull = strong ? (k % 9 < 4 ? 1 : 0.4) : 1;
  } else if (kp.state === 'play') {
    const d = Math.hypot(tx - bot.x, tz - bot.z);
    if (d < 12) {
      cap = Math.max(4, Math.min(8, d * 0.7));
      sprint = false;
    }
    if (kp.canGrab) r.rd.grab();
  } else {
    // goat being thrown back in: wait near the middle
    tx = KOKPAR_FIELD.x - 6;
    tz = KOKPAR_FIELD.z;
    cap = 5;
    sprint = false;
  }
  // stamina: the strong rider saves wind for carrying
  if (strong && kp.carrier !== 'player' && bot.stamina < 50) sprint = false;
  const want = Math.atan2(tx - bot.x, tz - bot.z);
  bot.drive(DT, want, sprint, Math.min(cap, kp.speedCap));
}

function playKokpar(skill: KokparSkill, seed: number): { score: number; rig: Rig; tugs: number; result: FinishResult | null } {
  const r = rig(HORSE_STATE(), seed);
  const bot = new BotHorse();
  bot.place(KOKPAR_FIELD.x, KOKPAR_FIELD.z - 10, 0);
  r.rd.update(DT, bot.rider());
  assert.equal(r.rd.offer?.id, 'kokpar');
  assert.ok(r.rd.interact(), 'interact starts the offered match');
  bot.place(r.host.placed!.x, r.host.placed!.z, r.host.placed!.yaw);
  let tugs = 0;
  let wasTug = false;
  for (let k = 0; k < 130 / DT; k++) {
    if (!r.rd.kokpar || r.rd.kokpar.state === 'done') break;
    kokparBot(r, bot, skill, k);
    r.rd.update(DT, bot.rider(), input);
    const kp = r.rd.kokpar;
    if (kp) {
      const tug = !!kp.tug;
      if (tug && !wasTug) tugs++;
      wasTug = tug;
      for (const rv of kp.rivals) {
        assert.ok(Math.hypot(rv.x - KOKPAR_FIELD.x, rv.z - KOKPAR_FIELD.z) <= KOKPAR_FIELD.r + 0.5, 'rivals stay on the field');
        assert.ok(rv.speed <= 14.8 + 1e-6);
      }
    }
  }
  resetInput();
  return { score: r.host.finishes[0]?.score ?? -1, rig: r, tugs, result: r.host.finishes[0] ?? null };
}

test('kokpar: idle gets nothing, a competent rider wins every match with a rank, a strong one reaches the Champion (arcade, 2026-12-15)', () => {
  const idle = playKokpar('idle', 3);
  assert.equal(idle.score, 0);
  assert.ok(idle.rig.rd.kokpar!.rivalScore >= 3, 'rivals score when unopposed');
  const comp: number[] = [];
  const strong: number[] = [];
  const runs: Array<ReturnType<typeof playKokpar>> = [];
  for (const seed of [3, 11, 29, 41, 53, 71]) {
    const c = playKokpar('competent', seed);
    const s = playKokpar('strong', seed);
    comp.push(c.score);
    strong.push(s.score);
    runs.push(c, s);
    console.log(`  seed ${seed}: competent ${c.score} (tugs ${c.tugs}, rivals ${c.rig.rd.kokpar?.rivalScore}), strong ${s.score} (tugs ${s.tugs}, rivals ${s.rig.rd.kokpar?.rivalScore})`);
  }
  for (const run of runs) assert.ok(run.tugs > 0, 'there were tugs');
  {
    const c = runs[0];
    assert.ok(c.result);
    const M = ACTIVITIES.kokpar.medals;
    assert.equal(c.result!.medal, c.score >= M.gold ? 'gold' : c.score >= M.silver ? 'silver' : c.score >= M.bronze ? 'bronze' : 'none');
    assert.deepEqual(c.rig.events.find((e) => e.type === 'activity:done')?.payload, { activity: 'kokpar', score: c.score, medal: c.result!.medal });
    for (const cue of ['whistle', 'grab', 'goal', 'end'] as KokparCue[]) assert.ok(c.rig.host.cues.includes(cue), `cue ${cue}`);
    assert.equal(c.rig.logic.bestScore('kokpar'), c.score);
  }
  assert.ok(runs.some((run) => run.rig.host.cues.includes('lost')) && runs.some((run) => run.rig.host.cues.includes('steal')), 'goats lost and stolen');
  const mean = (a: number[]): number => a.reduce((x, y) => x + y, 0) / a.length;
  console.log(`  kokpar goals: competent ${comp.join(', ')} (mean ${mean(comp).toFixed(1)}); strong ${strong.join(', ')} (mean ${mean(strong).toFixed(1)})`);
  // (it asked that 6 goals be hard and the strong rider clear of the competent one: the arcade match is sticky, the
  // goat kept once taken, and both ride it to as many goals as the clock allows)
  for (const [i, run] of runs.entries()) {
    assert.ok(run.score > (run.rig.rd.kokpar?.rivalScore ?? 99), `run ${i}: ${run.score} to ${run.rig.rd.kokpar?.rivalScore}`);
    assert.ok(run.result!.medal !== 'none', `run ${i}: a rank with ${run.score}`);
  }
  assert.ok(Math.max(...strong) >= ACTIVITIES.kokpar.medals.gold, `strong best ${Math.max(...strong)}`);
  // skill earns (2026-12-15 finish): the strong bot's mean is clearly over the sloppy rider's of
  // tests/arcade-kokpar.test.ts, which that test holds under 11.5
  assert.ok(mean(strong) >= 12.5, `strong mean ${mean(strong).toFixed(1)}`);
});

test('kokpar rules: grab close at any pace, tug can be lost, abort when leaving the field', () => {
  const r = rig(HORSE_STATE());
  const bot = new BotHorse();
  bot.place(KOKPAR_FIELD.x, KOKPAR_FIELD.z, 0);
  r.rd.update(DT, bot.rider());
  assert.ok(r.rd.start('kokpar'));
  for (let k = 0; k < 3.1 / DT; k++) r.rd.update(DT, bot.rider());
  const kp = r.rd.kokpar!;
  assert.equal(kp.state, 'play');
  // out of reach: no grab, once the grab's grace has run
  bot.place(kp.carcass.x + RIDING.kokpar.grabReach * 3, kp.carcass.z, 0);
  bot.speed = 3;
  for (let k = 0; k < 1 / DT; k++) r.rd.update(DT, bot.rider());
  assert.equal(kp.canGrab, false);
  assert.equal(r.rd.grab(), false);
  // galloping over it (arcade, 2026-12-15: it was slower than 12 m/s only; at a gallop the reach is gallopReach,
  // under the checked horse's grabReach), and close by at a walk
  bot.place(kp.carcass.x + RIDING.kokpar.gallopReach - 0.5, kp.carcass.z, 0);
  bot.speed = 14.8;
  r.rd.update(DT, bot.rider());
  assert.ok(kp.canGrab, 'at a gallop');
  bot.speed = 3;
  r.rd.update(DT, bot.rider());
  assert.ok(kp.canGrab);
  assert.ok(r.rd.saddleBound, 'over the goat interact is a grab, never "get down"');
  assert.ok(r.rd.grab());
  assert.equal(kp.carrier, 'player');
  // stand still and let them wrestle it off you
  bot.speed = 0;
  let lost = false;
  let tugBound = true;
  for (let k = 0; k < 15 / DT && !lost; k++) {
    r.rd.update(DT, bot.rider(), input);
    if (kp.tug && !r.rd.saddleBound) tugBound = false;
    lost = typeof kp.carrier === 'number';
  }
  assert.ok(tugBound, 'in a tug interact pulls and never puts the rider down');
  assert.ok(lost, 'a rival took it in a tug');
  assert.ok(r.host.cues.includes('lost'));
  bot.place(KOKPAR_FIELD.x - 20, KOKPAR_FIELD.z + 20, 0);
  r.rd.update(DT, bot.rider());
  // (Gate 4, Codex: after a steal, E taken for the goat 8 m from its carrier put him on foot and lost the match)
  assert.ok(r.rd.saddleBound, 'far from the goat and its carrier, in the match, interact still never puts the rider down');
  // past the pennants he is told once each time he goes out, and the match goes on (Gate 4 B25)
  const edges = (): number => r.host.cues.filter((c) => c === 'edge').length;
  assert.equal(edges(), 0, 'inside the pennants nothing is said');
  for (const [d, want] of [[KOKPAR_FIELD.r + 8, 1], [KOKPAR_FIELD.r + 20, 1], [KOKPAR_FIELD.r - 5, 1], [KOKPAR_FIELD.r + 10, 2]] as const) {
    bot.place(KOKPAR_FIELD.x, KOKPAR_FIELD.z + d, 0);
    r.rd.update(DT, bot.rider());
    assert.equal(edges(), want, `at ${d} m from the middle, ${want} warnings`);
    assert.ok(r.rd.kokpar, 'warned, the match goes on');
  }
  bot.place(KOKPAR_FIELD.x + 200, KOKPAR_FIELD.z, 0);
  r.rd.update(DT, bot.rider());
  assert.equal(r.rd.kokpar, null);
  assert.deepEqual(r.host.aborts, ['left-field']);
});

// ------------------------------------------------------------ the herd

test('herd wrapper: steps the real Herd, stampede() scares it, near() finds horses', () => {
  const r = rig({});
  const bot = new BotHorse();
  bot.mounted = false;
  bot.place(186, -60, 0);
  for (let k = 0; k < 3 / DT; k++) r.rd.update(DT, bot.rider());
  const h = r.rd.herd;
  assert.equal(h.active[0], 0);
  assert.ok(r.rd.herdCoat.length === h.n && r.rd.herdCoat.every((c) => c >= 0 && c < 1));
  assert.equal(h.stampeding, false);
  const n = r.rd.near(h.cx, h.cz, 30);
  assert.ok(n > 20, `near the herd centre: ${n}`);
  for (let i = 0; i < n; i++) assert.ok(Math.hypot(h.x[r.rd.nearOut[i]] - h.cx, h.z[r.rd.nearOut[i]] - h.cz) <= 30);
  r.rd.stampede(h.cx - 20, h.cz, 1);
  for (let k = 0; k < 2 / DT; k++) r.rd.update(DT, bot.rider());
  assert.ok(h.stampeding && h.runners > 100, `stampede: ${h.runners} runners`);
  assert.ok((r.host.herdCues.stampede ?? 0) >= 1);
  // far away the herd still steps (slowly) and stays finite
  bot.place(-200, 200, 0);
  for (let k = 0; k < 5 / DT; k++) r.rd.update(DT, bot.rider());
  for (let i = 1; i < h.n; i++) assert.ok(Number.isFinite(h.x[i]) && Number.isFinite(h.z[i]));
});

console.log(`\n${passed} riding tests passed`);
