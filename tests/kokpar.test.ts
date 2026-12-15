// Kokpar (order 5.6): the snatch at speed, the carry, the shoulder, the line to the goal; a second match against a
// team that plays differently (the Naiman, who shoulder a carrier off the goat); a lost lamb picked up by the same
// snatch; V1's ranks stay, and win tack. Done when: a bot wins both matches and snatches a lamb at a canter.
// The bot is the riding test's strong kokpar bot (tests/riding.test.ts), which also braces against a barge and
// shoulders a carrier. Run: node tests/kokpar.test.ts

import assert from 'node:assert/strict';
import { clamp, wrapAngle } from '../src/core/math.ts';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { ACTIVITIES } from '../src/game/data/activities.ts';
import { DATA } from '../src/game/data/index.ts';
import { type Logic, SAVE_KEY, SAVE_VERSION, type SaveState, createLogic } from '../src/game/logic.ts';
import { ARCADE } from '../src/game/pressure.ts';
import { KOKPAR_FIELD, KOKPAR_TEAMS, RIDING, Riding, snatchLamb } from '../src/play/riding.ts';
import type { AbortReason, FinishResult, KokparCue, RiderState, RidingHost, RidingInput } from '../src/play/riding-types.ts';
import { PICKUPS } from '../src/play/placements.ts';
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
const input: RidingInput = { lean: 0, hold: false, pull: 0 };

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


interface Rig { bus: Emitter<GameEvents>; logic: Logic; host: FakeHost; rd: Riding }
function rig(state: Partial<SaveState>, seed: number): Rig {
  const bus = new Emitter<GameEvents>();
  const storage = new MemStorage();
  storage.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 0, state }));
  const logic = createLogic(bus, { phase: () => 'day', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, storage, { seed });
  assert.ok(logic.load());
  const host = new FakeHost();
  return { bus, logic, host, rd: new Riding(logic, bus, host, { seed }) };
}
const HORSE = (medal = false): Partial<SaveState> => ({ flags: ['unlock:horse'], completions: { mq_horse: 1 }, ...(medal ? { medals: { kokpar: 'bronze' } } : {}) });
const end = (id: string): number => KOKPAR_FIELD.x + (id === 'kokpar' ? -10 : 10);

/** The strong bot: to the goat, snatch it, carry it on the line to the kazan, brace when a rival is alongside. */
function kokparBot(r: Rig, bot: BotHorse, k: number, shoulders: { n: number; barge: boolean }): void {
  const kp = r.rd.kokpar!;
  bot.frozen = r.host.frozen;
  input.lean = 0; input.hold = false; input.pull = 0;
  if (kp.state === 'countdown' || kp.state === 'done') return bot.drive(DT, bot.yaw, false, 0);
  if (kp.tug) input.pull = k % 9 < 4 ? 1 : 0.4;
  let tx = kp.carcass.x, tz = kp.carcass.z, cap = 14.8, sprint = true;
  let nd = Infinity, nx = 0, nz = 0;
  for (const rv of kp.rivals) {
    const d = Math.hypot(rv.x - bot.x, rv.z - bot.z);
    if (d < nd) { nd = d; nx = rv.x; nz = rv.z; }
  }
  if (kp.carrier === 'player') {
    tx = kp.goal.x; tz = kp.goal.z; cap = kp.speedCap;
    // brace against a shoulder, and swerve off the nearest chaser
    if (nd < 3) input.hold = true;
    if (nd < 4 && !kp.tug) {
      const gl = Math.hypot(kp.goal.x - bot.x, kp.goal.z - bot.z) || 1;
      tx = bot.x + ((kp.goal.x - bot.x) / gl) * 6 + ((bot.x - nx) / nd) * 4;
      tz = bot.z + ((kp.goal.z - bot.z) / gl) * 6 + ((bot.z - nz) / nd) * 4;
    }
  } else if (typeof kp.carrier === 'number') {
    const c = kp.rivals[kp.carrier];
    tx = c.x + Math.sin(c.yaw) * c.speed * 0.3;
    tz = c.z + Math.cos(c.yaw) * c.speed * 0.3;
    const d = Math.hypot(c.x - bot.x, c.z - bot.z);
    // ride up on him and take hold of the goat (pull); against the Naiman, who will not wrestle, a shoulder too
    // (hold, pressed) when alongside at his pace
    if (shoulders.barge && d < RIDING.kokpar.shoulderR && bot.speed + RIDING.kokpar.shoulderGive >= c.speed && k % 30 === 0) { input.hold = true; shoulders.n++; }
    else if (d < 2.5) input.pull = k % 9 < 4 ? 1 : 0.4;
  } else if (kp.state === 'play') {
    const d = Math.hypot(tx - bot.x, tz - bot.z);
    if (d < 12) { cap = Math.max(4, Math.min(8, d * 0.7)); sprint = false; }
    if (kp.canGrab) r.rd.grab();
  } else {
    tx = KOKPAR_FIELD.x - 6; tz = KOKPAR_FIELD.z; cap = 5; sprint = false;
  }
  if (kp.carrier !== 'player' && bot.stamina < 50) sprint = false;
  bot.drive(DT, Math.atan2(tx - bot.x, tz - bot.z), sprint, Math.min(cap, kp.speedCap));
}

interface Match { score: number; rivals: number; result: FinishResult | null; r: Rig; shoulders: number; lost: number; names: string[]; offered: { shoulder: number; brace: number } }
function play(id: string, seed: number): Match {
  const r = rig(HORSE(id !== 'kokpar'), seed);
  const bot = new BotHorse();
  // stood at the team's own end of the field: its match is the one offered
  bot.place(end(id), KOKPAR_FIELD.z - 2, 0);
  r.rd.update(DT, bot.rider());
  assert.equal(r.rd.offer?.id, id, `${id} is offered at its end of the field`);
  assert.ok(r.rd.interact());
  bot.place(r.host.placed!.x, r.host.placed!.z, r.host.placed!.yaw);
  const names = r.rd.kokpar!.rivals.map((v) => v.name);
  const shoulders = { n: 0, barge: KOKPAR_TEAMS[id].style === 'barge' };
  const offered = { shoulder: 0, brace: 0 };
  for (let k = 0; k < 130 / DT; k++) {
    if (!r.rd.kokpar || r.rd.kokpar.state === 'done') break;
    kokparBot(r, bot, k, shoulders);
    // the prompts the HUD shows: the shoulder alongside a rival carrier, the brace against a barging one
    if (r.rd.kokpar.canShoulder) offered.shoulder++;
    if (r.rd.kokpar.brace) offered.brace++;
    r.rd.update(DT, bot.rider(), input);
  }
  const kp = r.rd.kokpar;
  return { score: r.host.finishes[0]?.score ?? -1, rivals: kp?.rivalScore ?? -1, result: r.host.finishes[0] ?? null, r, shoulders: shoulders.n, lost: r.host.cues.filter((c) => c === 'lost').length, names, offered };
}

test('the Naiman are offered only to a rider with a rank at the camp\'s kokpar', () => {
  const r = rig(HORSE(false), 3);
  const bot = new BotHorse();
  bot.place(end('kokpar_naiman'), KOKPAR_FIELD.z - 2, 0);
  r.rd.update(DT, bot.rider());
  assert.equal(r.rd.offer?.id, 'kokpar', 'without a rank, only the camp\'s own match');
  assert.ok(!r.rd.available('kokpar_naiman'));
});

const SEEDS = [3, 11, 29, 41, 53, 71];
for (const id of ['kokpar', 'kokpar_naiman']) {
  test(`${id}: the bot wins the match against ${KOKPAR_TEAMS[id].style === 'barge' ? 'the barging Naiman' : 'the camp\'s wrestlers'}, at every seed`, () => {
    for (const seed of SEEDS) {
      const m = play(id, seed);
      console.log(`  ${id} seed ${seed}: ${m.score} to ${m.rivals} (${m.result?.medal}), shoulders tried ${m.shoulders}, goat lost ${m.lost}`);
      assert.ok(m.result, `${id} seed ${seed} finished`);
      assert.deepEqual(m.names, KOKPAR_TEAMS[id].names);
      assert.ok(m.score > m.rivals, `${id} seed ${seed}: ${m.score} to ${m.rivals}`);
      assert.ok(m.result!.medal !== 'none', 'a rank');
      assert.equal(m.r.logic.bestScore(id), m.score, 'its own best');
      assert.equal(m.result!.activity, id);
      assert.ok(m.offered.shoulder > 0, 'the shoulder is offered');
      if (KOKPAR_TEAMS[id].style === 'barge') assert.ok(m.offered.brace > 0, 'the brace is offered against the Naiman');
      else assert.equal(m.offered.brace, 0, 'the camp does not barge: no brace');
    }
  });
}

test('the Naiman play differently: they shoulder an unbraced carrier off the goat more than the camp takes it', () => {
  const lostTo = (id: string): number => {
    let n = 0;
    for (const seed of [3, 11, 29]) {
      const r = rig(HORSE(true), seed);
      const bot = new BotHorse();
      bot.place(end(id), KOKPAR_FIELD.z - 2, 0);
      r.rd.update(DT, bot.rider());
      assert.ok(r.rd.start(id));
      bot.place(r.host.placed!.x, r.host.placed!.z, r.host.placed!.yaw);
      for (let k = 0; k < 60 / DT && r.rd.kokpar && r.rd.kokpar.state !== 'done'; k++) {
        const kp = r.rd.kokpar;
        bot.frozen = r.host.frozen;
        input.hold = false;
        input.pull = kp.tug ? 1 : 0;
        const carrying = kp.carrier === 'player';
        const tx = carrying ? kp.goal.x : kp.carcass.x, tz = carrying ? kp.goal.z : kp.carcass.z;
        if (kp.canGrab) r.rd.grab();
        bot.drive(DT, Math.atan2(tx - bot.x, tz - bot.z), true, Math.min(carrying ? 14.8 : 8, kp.speedCap));
        r.rd.update(DT, bot.rider(), input);
      }
      n += r.host.cues.filter((c) => c === 'lost').length;
    }
    return n;
  };
  const camp = lostTo('kokpar'), naiman = lostTo('kokpar_naiman');
  console.log(`  an unbraced carrier lost the goat ${camp} times to the camp, ${naiman} to the Naiman`);
  assert.ok(naiman > camp, 'the Naiman knock the goat loose more');
});

test('the ranks (raised with the arcade match, 2026-12-15) each win tack', () => {
  for (const id of ['kokpar', 'kokpar_naiman']) {
    for (const m of ['bronze', 'silver', 'gold'] as const) {
      assert.ok((ACTIVITIES[id].rewards[m].items ?? []).some((it) => DATA.items[it.item]?.kind === 'tack'), `${id} ${m}`);
    }
    // (arcade, 2026-12-15: V1's 2, 4 and 6 goals rose with the arcade match's goals)
    assert.deepEqual(ACTIVITIES[id].medals, { gold: 11, silver: 7, bronze: 3 });
  }
});

test('a lost lamb is snatched up from the saddle at a canter, by the same snatch; not at a gallop, nor on foot', () => {
  const state = PICKUPS.filter((p) => p.kind === 'lamb').map((p) => ({ ...p, taken: false, shown: true }));
  assert.ok(state.length >= 5);
  // pass a lamb 1.4 m off at a pace, reaching for it each frame
  const pass = (pace: number, mounted: boolean, lamb: (typeof state)[number]): boolean => {
    for (let s = -20; s <= 20; s += pace * DT) {
      const got = snatchLamb(state, { x: lamb.x + s, z: lamb.z + 1.4, speed: pace, mounted });
      if (got) return got.id === lamb.id;
    }
    return false;
  };
  assert.ok(pass(8.6, true, state[0]), 'at a canter he has it');
  // (past him at a gallop by the snatch's own rule; with its assist on, riding.ts SNATCH_ARCADE, a gallop takes it)
  ARCADE.on = false;
  assert.ok(!pass(14.8, true, state[1]), 'at a gallop it is past him');
  ARCADE.on = true;
  assert.ok(pass(14.8, true, state[1]), 'at a gallop, arcade, he has it');
  assert.ok(!pass(1.9, false, state[1]), 'on foot it is the walk-up pickup, not the snatch');
  // the snatch counts as the lamb found, as the walk-up pickup does
  const r = rig({ ...HORSE(), completions: { mq_horse: 1, mq_arrival: 1 } }, 5);
  r.logic.accept('sq_lambs');
  r.bus.emit('world:pickup', { kind: 'lamb', id: state[0].id });
  assert.equal(r.logic.pickupCount('lamb'), 1);
  assert.ok(r.logic.pickedUp(state[0].id));
});

console.log(`kokpar: ${passed} ok`);
