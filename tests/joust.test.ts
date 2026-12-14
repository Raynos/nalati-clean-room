// Riders against riders (order 6.4b; V2-PLAN 4 "The pass"; V2-BUILD 7.11). The men in red meet a rider's line with
// a line of their own, the lance lowered head on, and fight on foot when they are unhorsed. The real raider brain
// in the real Encounters on flat ground, a rider driven at it as the saddle drives him (his place, speed and line):
//   - ridden straight at at a gallop, a raider in the fight lowers his lance and meets the line (he does not ride
//     alongside), and his pass throws the rider who keeps coming;
//   - a bot that couches its lance and strikes first at a gallop head on (the pass's own force, pass.ts) throws the
//     raider instead: he is off his horse, the pass never lands, and he gets up and fights on foot;
//   - ridden across, at a walk, or met standing, his lance does not throw the rider.
// The replay of both in the running game is tools/clips/joust.mjs.
// Run: node tests/joust.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import { MODE, isBusy, resetBoards, setPose } from '../src/game/ai/common.ts';
import { MEET, closing } from '../src/game/ai/riders.ts';
import type { Actor } from '../src/game/ai/types.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { createLogic } from '../src/game/logic.ts';
import type { EncounterHost, PlayerHit } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';
import { GALLOP, bearing, passForce } from '../src/play/pass.ts';
import { COUCH } from '../src/actors/player.ts';

const DT = 1 / 60;
// Flat ground inside the fight's zone: a rider's marks are held inside FIGHT_EDGE (src/game/ai/common.ts), so a
// raider stood in past it at 2000 m turns for the middle and never meets the rider.
const AT = { x: 0, z: 100 };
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

/** The lance's reach from the saddle (player.ts COMBO.spear[0] 3.4, +0.9 mounted, +0.7 combat's saddle reach). */
const LANCE_REACH = 3.4 + 0.9 + 0.7;
/** The couched lance's hold, s after the press (the thrust is 0.5 s, 0.92 of it mounted). */
const HOLD = [COUCH.from * 0.46, COUCH.to * 0.46];

interface Ride {
  enc: Encounters;
  a: Actor;
  blows: PlayerHit[];
  thrownAt: number;
  passedAt: number;
  poses: Set<string>;
  sides: number;
}

/**
 * A raider in the fight, `d` m due north, facing south at a canter, and a rider driven at `speed` m/s on heading
 * `yaw` (0 north). `strikeAt`: the bot presses its lance at this distance (the hold then strikes on the first frame a
 * foe is in reach). Runs `secs`.
 */
function ride(opts: { d?: number; speed: number; yaw?: number; offset?: number; strikeAt?: number; secs?: number; steer?: boolean; own?: boolean }): Ride {
  resetBoards();
  const bus = new Emitter<GameEvents>();
  const blows: PlayerHit[] = [];
  let unhorsed = false;
  const host: EncounterHost = {
    heightAt: () => 0, blocked: () => false, roomAnchor: () => null, storm: () => 0,
    hitPlayer: (h) => { blows.push({ ...h }); if (h.unhorse) unhorsed = true; return true; },
    onSpawn() {}, onRemove() {}, onDeath() {}, onActorHit() {}, onTelegraph() {}, onShot() {}, onImpact() {}, onStrike() {}, onCue() {},
  };
  let enc: Encounters;
  const logic = createLogic(bus, { phase: () => 'day', playerPos: () => enc.player, isMounted: () => true }, new MemStorage(), { seed: 7 });
  enc = new Encounters(logic, bus, null, host, { seed: 7 });
  const P = enc.player;
  let yaw = opts.yaw ?? 0;
  Object.assign(P, { x: AT.x + (opts.offset ?? 0), z: AT.z, y: 0, alive: true, away: false, mounted: true, speed: 0, vx: 0, vz: 0, level: 6, yaw });
  const a = enc.spawn('raider_rider', AT.x, AT.z + (opts.d ?? 60), { group: 't_joust' }) as Actor;
  assert.ok(a);
  let time = 0;
  enc.update(DT, time, 'day');
  a.aggro = true;
  a.mem.mode = MODE.combat;
  a.mem.hd = Math.PI;
  a.mem.spd = 7.5;
  if (!opts.own) a.mem.nextAtk = 1e9; // no pass of his own choosing: only what the rider's line asks of him
  const R: Ride = { enc, a, blows, thrownAt: -1, passedAt: -1, poses: new Set(), sides: 0 };
  let pressT = -1;
  for (let t = 0; t < (opts.secs ?? 6); t += DT) {
    time += DT;
    if (!unhorsed) {
      // the bot's line: straight on, or (steer) onto the raider as the rein turns a galloping horse
      if (opts.steer) {
        const want = Math.atan2(a.x - P.x, a.z - P.z);
        const dy = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
        yaw += Math.max(-1.2 * DT, Math.min(1.2 * DT, dy));
      }
      P.speed = opts.speed;
      P.yaw = yaw;
      P.vx = Math.sin(yaw) * opts.speed;
      P.vz = Math.cos(yaw) * opts.speed;
      P.x += P.vx * DT;
      P.z += P.vz * DT;
    } else {
      P.mounted = false;
      P.speed = P.vx = P.vz = 0;
    }
    const d = Math.hypot(a.x - P.x, a.z - P.z);
    // the bot's lance: pressed at strikeAt, held couched through its hold, striking the first frame he is in reach
    if (opts.strikeAt !== undefined && pressT < 0 && a.mounted && d <= opts.strikeAt) pressT = time;
    if (pressT >= 0 && a.mounted && P.mounted && time - pressT >= HOLD[0] && time - pressT <= HOLD[1] && d <= LANCE_REACH) {
      const b = bearing(yaw, a.x - P.x, a.z - P.z);
      if (Math.abs(b) < 1.3) {
        enc.damage(a, 30, 'spear', P.x, P.z, Math.min(1, passForce('lance', P.speed, b) + 0.04));
        if (!a.mounted && R.thrownAt < 0) R.thrownAt = d;
      }
    }
    // (own) he lines up a lance pass of his own whenever he is free to
    if (opts.own && a.mounted && !isBusy(a.pose) && a.attack === '') setPose(a, 'run', 4, 'lance');
    enc.update(DT, time, 'day');
    R.poses.add(a.pose + ':' + a.attack);
    if (R.passedAt < 0 && blows.length) R.passedAt = d;
  }
  return R;
}

test('ridden straight at at a gallop, a raider meets the line with his own, the lance lowered, and his pass throws the rider who keeps coming', () => {
  const R = ride({ speed: GALLOP, secs: 4 });
  assert.ok(R.poses.has('windup:lance') && R.poses.has('charge:lance'), `he lowered his lance and charged (${[...R.poses].join(', ')})`);
  const lance = R.blows.find((b) => b.kind === 'thrust');
  assert.ok(lance, `his lance met him (${R.blows.map((b) => b.kind).join(', ') || 'no blow'})`);
  assert.equal(lance!.unhorse, true, 'and threw him');
  return `struck at ${R.passedAt.toFixed(1)} m, the rider thrown`;
});

test('a bot couches its lance at a gallop head on and strikes first: the raider is thrown, his pass never lands, and he fights on foot', () => {
  const R = ride({ speed: GALLOP, strikeAt: 11, secs: 10, steer: true });
  assert.ok(R.thrownAt > 0, 'the raider was thrown');
  assert.ok(R.thrownAt > 3.2, `before his lance could reach (${R.thrownAt.toFixed(2)} m)`);
  assert.ok(!R.blows.some((b) => b.unhorse), 'the rider kept his seat');
  assert.equal(R.a.mounted, false);
  assert.ok(R.a.alive, 'he lived through it');
  assert.ok(R.poses.has('down:'), 'he lay a while');
  assert.ok([...R.poses].some((p) => p === 'windup:slash' || p === 'strike:slash' || p.startsWith('walk') || p.startsWith('run')), `and came on, on foot (${[...R.poses].join(', ')})`);
  const f = passForce('lance', GALLOP, 0);
  return `thrown at ${R.thrownAt.toFixed(1)} m by a blow of ${f.toFixed(2)}`;
});

test('struck too late (inside his reach), the rider is thrown: the moment is the rider\'s to pick', () => {
  const R = ride({ speed: GALLOP, strikeAt: 4, secs: 4, steer: true });
  assert.ok(R.blows.some((b) => b.unhorse), 'thrown');
});

test('his lance does not throw a rider it meets standing, at a walk, or ridden across', () => {
  const rows: string[] = [];
  for (const [what, o] of [
    ['standing', { speed: 0, d: 20 }],
    ['at a walk', { speed: 1.9, d: 20 }],
  ] as const) {
    const R = ride({ ...o, secs: 40, own: true });
    const thrown = R.blows.some((b) => b.unhorse);
    assert.ok(R.blows.filter((b) => b.kind === 'thrust').length >= 1, `${what}: his lance met him (${R.blows.map((b) => b.kind).join(', ')})`);
    assert.ok(!thrown, `${what}: thrown (${R.blows.map((b) => b.kind).join(', ')})`);
    rows.push(`${what}: ${R.blows.filter((b) => b.kind === 'thrust').length} lance blows of ${R.blows.length}, none threw him`);
  }
  // ridden across his line at a gallop the rider brings nothing toward him: only the raider's own gallop closes them
  const a = { x: 0, z: 0, mem: { spd: 11 } } as unknown as Actor;
  const across = closing(a, { player: { x: 0, z: 3, vx: GALLOP, vz: 0 } } as never);
  const head = closing(a, { player: { x: 0, z: 3, vx: 0, vz: -GALLOP } } as never);
  assert.ok(across < MEET.throws && head >= MEET.throws, `across ${across.toFixed(1)}, head on ${head.toFixed(1)}`);
  rows.push(`ridden across at a gallop: closing ${across.toFixed(1)} m/s (head on ${head.toFixed(1)}), under ${MEET.throws}`);
  assert.ok(MEET.throws > 12.1, 'a raider\'s own gallop alone (11, an elite\'s 12.1) does not throw a rider');
  return rows.join('; ');
});

console.log(`# ${passed} joust tests passed`);
