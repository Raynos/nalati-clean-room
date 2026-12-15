// Fighting from the saddle, arcade (2026-12-15 finish: the wolf raid, the Storm Walker and the raiders on the road
// are passed by kills). The real Encounters and its brains on flat ground (as tests/arcade-joust.test.ts); the
// rider's sabre as player.ts and combat.ts swing it from the saddle (reach 2.3 + 0.9 + 0.7 m, arc 2.6; the pass's
// side and force, pass.ts), with pass.ts SADDLE's assist when it is on (the swing turns to the nearest foe in a
// wide arc (150 degrees either side of ahead) and reaches 3.5 m more, a wolf ridden over at a canter is bowled over, a single blow does not throw
// a rider who is moving). The sloppy rider gallops everywhere at the foe he saw 0.4 s ago, aims 15 degrees off his
// line, and swings when he saw one within 8 m 0.4 s ago, as often as the swing comes round (0.39 s).
// Done when, on every seed and never thrown, he brings down in under half the step's time: three wolves and three
// raiders (the wolf raid's 120 s; the iron sabre at level 3), three riders of the Host at night (the Damask sabre at
// level 12), and the Storm Walker (420 s; the Moon sabre at level 15). The blow from the saddle carries the horse's
// pace with the assist (pass.ts saddlePower). A rider who sits still brings down none. (A raider thrown and running
// on foot keeps inside a galloping horse's turn, 6 m off and behind his shoulder: the saddle's arc is 150 degrees.)
// The Khan's last ride (600 s; the Barrow sabre at level 20), from 28 in 100 of his health, held as above.
// The bow (mq_bow, the recurve bow at level 4): drawn full and loosed every 0.75 s at the foe he saw within 40 m, his
// aim 15 degrees off, the arrow bent to the step's foe first (the valley's own raiders ride near): three wolves, and a
// lone raider, held as above.
// Run: node tests/arcade-saddle.test.ts (ARCADE=0 for the saddle without its assist)

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import { MODE, resetBoards } from '../src/game/ai/common.ts';
import { KHAN_PHASE, khanAbroad } from '../src/game/ai/bosses.ts';
import type { Actor } from '../src/game/ai/types.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { createLogic } from '../src/game/logic.ts';
import { ARCADE } from '../src/game/pressure.ts';
import type { EncounterHost } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';
import { looseShot, type Shot } from '../src/play/bow.ts';
import { GALLOP, bearing, bowlWolves, passForce, passWeapon, saddle, saddleFoe, saddlePower, saddleRank, strikeSide, thrownBy } from '../src/play/pass.ts';

declare const process: { env: Record<string, string | undefined> };
if (process.env.ARCADE === '0') ARCADE.on = false;
const DT = 1 / 60;
const LAG = 24;
const OFF = (15 * Math.PI) / 180;
const SABRE = { range: 2.3 + 0.9, arc: 2.6, dur: 0.42 * 0.92 };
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

interface Out { killed: number; of: number; secs: number; thrown: number; hits: number }

/** Who he meets, how many, and what the story has given him by then: weapon, level, the hour, the step's time. */
interface Meet { kind: string; n: number; weapon: string; level: number; night: boolean; limit: number; name: string; bow?: boolean; ride?: boolean }
const WOLVES: Meet = { kind: 'wolf', n: 3, weapon: 'sabre_iron', level: 3, night: false, limit: 120, name: 'three wolves' };
const RAIDERS: Meet = { kind: 'raider_rider', n: 3, weapon: 'sabre_iron', level: 3, night: false, limit: 120, name: 'three raiders' };
// (the Host's riders, mq_riders at level 12: the Damask sabre of level 9 from the bazaar; they ride at night)
const GHOSTS: Meet = { kind: 'ghost', n: 3, weapon: 'sabre_damask', level: 12, night: true, limit: 120, name: 'three riders of the Host' };
// (the Storm Walker, mq_storm at level 15: the Moon sabre of level 13; the step is 420 s)
const WALKER: Meet = { kind: 'storm_walker', n: 1, weapon: 'sabre_moon', level: 15, night: false, limit: 420, name: 'the Storm Walker' };
// (the bow from the saddle, mq_bow at level 4: the recurve bow; "Wolves shot from the saddle", and a raider)
const BOW_WOLVES: Meet = { kind: 'wolf', n: 3, weapon: 'bow_recurve', level: 4, night: false, limit: 120, name: 'three wolves with the bow', bow: true };
// the Khan's last ride (mq_khan's phase 3, bosses.ts): out of the mound (khanAbroad) and just under KHAN_PHASE.ride,
// so his first think turns him onto his route at the gallop, exposed; the Barrow sabre at level 20
const KHAN: Meet = { kind: 'altyn_khan', n: 1, weapon: 'sabre_barrow', level: 20, night: false, limit: 600, name: 'the Khan on his last ride', ride: true };
const BOW_RAIDER: Meet = { kind: 'raider_rider', n: 1, weapon: 'bow_recurve', level: 4, night: false, limit: 120, name: 'a raider with the bow', bow: true };

function fight(m: Meet, seed: number, still = false): Out {
  const kind = m.kind;
  resetBoards();
  const bus = new Emitter<GameEvents>();
  let thrown = 0, hits = 0;
  let enc: Encounters;
  const host: EncounterHost = {
    heightAt: () => 0, blocked: () => false, roomAnchor: () => null, storm: () => 0,
    // (combat.ts hitPlayer: the rider has his sabre in hand)
    hitPlayer: (h) => { hits++; if (thrownBy(!!h.unhorse, false, enc.player.speed)) thrown++; return true; },
    onSpawn() {}, onRemove() {}, onDeath() {}, onActorHit() {}, onTelegraph() {}, onShot() {}, onImpact() {}, onStrike() {}, onCue() {},
  };
  const logic = createLogic(bus, { phase: () => (m.night ? 'night' : 'day'), playerPos: () => enc.player, isMounted: () => true }, new MemStorage(), { seed: 7 });
  // (the wolf raid comes from level 2 on: he has the plain sabre Sarybai hands up in chapter 1)
  logic.add(m.weapon);
  logic.equip(m.weapon);
  while (logic.level < m.level) logic.addXp(logic.xpToNext);
  enc = new Encounters(logic, bus, null, host, { seed: 7 + seed });
  const P = enc.player;
  let yaw = (seed - 1) * 1.05;
  Object.assign(P, { x: 0, z: 0, y: 0, alive: true, away: false, mounted: true, speed: 0, vx: 0, vz: 0, level: 6, yaw });
  const foes: Actor[] = [];
  for (let i = 0; i < m.n; i++) {
    const a = (seed - 1) * 1.05 + (i - 1) * 0.5;
    foes.push(enc.spawn(kind, Math.sin(a) * (40 + i * 4), Math.cos(a) * (40 + i * 4), { group: 't_saddle' }) as Actor);
  }
  if (m.ride) {
    logic.setFlag('khan:phase2');
    for (const a of foes) {
      khanAbroad(a, 0);
      a.hp = Math.round(a.maxHp * KHAN_PHASE.ride) - 1;
    }
  }
  let time = 0;
  enc.update(DT, time, m.night ? 'night' : 'day');
  for (const a of foes) {
    a.aggro = true;
    a.mem.mode = MODE.combat;
  }
  const seen: Array<{ x: number; z: number; d: number } | null> = [];
  let swingT = 0, speed = 0, t = 0;
  for (; t < m.limit / 2 && foes.some((a) => a.alive); t += DT) {
    time += DT;
    const live = foes.filter((a) => a.alive);
    let near: Actor | null = null;
    for (const a of live) if (!near || Math.hypot(a.x - P.x, a.z - P.z) < Math.hypot(near.x - P.x, near.z - P.z)) near = a;
    seen.push(near ? { x: near.x, z: near.z, d: Math.hypot(near.x - P.x, near.z - P.z) } : null);
    const g = seen[Math.max(0, seen.length - 1 - LAG)];
    if (!still && g) {
      // he steers at where it was, and gallops on (he rides through and comes round)
      const want = Math.atan2(g.x - P.x, g.z - P.z);
      const dy = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
      yaw += Math.max(-2.2 * DT, Math.min(2.2 * DT, dy));
      speed = Math.min(GALLOP, speed + 3 * DT);
    } else speed = Math.max(0, speed - 5 * DT);
    P.speed = speed;
    P.yaw = yaw;
    P.vx = Math.sin(yaw) * speed;
    P.vz = Math.cos(yaw) * speed;
    P.x += P.vx * DT;
    P.z += P.vz * DT;
    // the bow, as combat.ts playerShoot looses it: drawn full in 0.62 s (player.ts), loosed at the foe he saw within
    // 40 m, his aim 15 degrees off, bent by the aim's cone (SADDLE.cone with the assist; 0.032 rad without)
    swingT -= DT;
    if (m.bow) {
      if (!still && g && g.d < 40 && swingT <= 0) {
        swingT = 0.75;
        const SA = saddle();
        const ay = Math.atan2(g.x - P.x, g.z - P.z) + (seed % 2 ? OFF : -OFF);
        const ox = P.x, oy = 2.4, oz = P.z;
        const dx = Math.sin(ay), dz = Math.cos(ay), dy = (0.9 - oy) / Math.max(1, g.d);
        // (the step names his group: combat.ts ranks the cone's foes by pass.ts saddleRank)
        const rank = SA ? (a: Actor): number => saddleRank(a, NAMED) : undefined;
        const tgt = enc.aimTarget(ox, oy, oz, dx, dy, dz, 95, SA ? SA.cone : 0.032, aimAt, rank) ?? (SA ? enc.aimTarget(ox, oy, oz, dx, dy, dz, SA.nearR, SA.nearCone, aimAt, rank) : null);
        const mark = tgt ? aimAt : { x: ox + dx * g.d, y: 0.9, z: oz + dz * g.d };
        const sh = looseShot({ cls: 'bow', draw: 1, still: false, ox, oy, oz, ax: mark.x, ay: mark.y, az: mark.z, avx: tgt ? tgt.vx : 0, avz: tgt ? tgt.vz : 0 }, shot);
        enc.fire({
          kind: 'arrow', x: ox, y: oy, z: oz, dx: sh.dx, dy: sh.dy, dz: sh.dz, speed: sh.speed, gravity: sh.gravity,
          hit: { weaponClass: 'bow', power: sh.power, mounted: true, gallop: speed / GALLOP, still: false }, force: sh.force, radius: 0, pierce: 0,
        });
      }
    } else if (!still && g && g.d < 8 && swingT <= 0) {
      swingT = SABRE.dur;
      const SA = saddle();
      const pw = passWeapon('sabre', speed);
      let pf: Actor | null = null;
      let bd = SABRE.range + 2.5;
      for (const a of live) { const d = Math.hypot(a.x - P.x, a.z - P.z); if (d < bd) { bd = d; pf = a; } }
      // (his aim, the facing the blow is laid off, is 15 degrees off his line, to the seed's side)
      const aim = yaw + (seed % 2 ? OFF : -OFF);
      const b = pf ? bearing(aim, pf.x - P.x, pf.z - P.z) : 0;
      const side = pf ? strikeSide(b) : 0;
      const aimed = SA ? saddleFoe(P.x, P.z, aim, SABRE.range + 0.7 + SA.reach, SA.arc, live) : null;
      const sy = aimed ? Math.atan2(aimed.x - P.x, aimed.z - P.z) : side === 0 ? aim : aim - side * Math.PI * 0.5 * 0.85;
      enc.melee({
        x: P.x, y: 0, z: P.z, yaw: sy, range: SABRE.range + 0.7 + (SA ? SA.reach : 0), arc: Math.max(SABRE.arc, SA ? SA.hitArc : 0),
        hit: { weaponClass: 'sabre', power: saddlePower(true, speed), mounted: true, gallop: speed / GALLOP }, force: Math.max(0.3, Math.min(1, passForce(pw, speed, b))),
      });
    }
    bowlWolves(enc, { x: P.x, y: 0, z: P.z, yaw, speed, mounted: true }, time, (y, range) => ({
      x: P.x, y: 0, z: P.z, yaw: y, range, arc: 0.4, max: 1, force: 1, hit: { weaponClass: 'sabre' as const, power: 1, mounted: true, gallop: 1 },
    }));
    enc.update(DT, time, m.night ? 'night' : 'day');
  }
  return { killed: foes.filter((a) => !a.alive).length, of: foes.length, secs: t, thrown, hits };
}

const SEEDS = [1, 2, 3, 4, 5, 6];
const aimAt = { x: 0, y: 0, z: 0 };
const NAMED: ReadonlySet<string> = new Set(['t_saddle']);
const shot: Shot = { dx: 0, dy: 0, dz: 1, speed: 0, gravity: 0, power: 1, force: 0 };
const say = (o: Out): string => `${o.killed}/${o.of} in ${o.secs.toFixed(0)} s${o.thrown ? `, thrown ${o.thrown}` : ''} (hit ${o.hits})`;

for (const m of [WOLVES, RAIDERS, GHOSTS, WALKER, KHAN, BOW_WOLVES, BOW_RAIDER]) {
  test(`the sloppy rider brings down ${m.name} in under half of ${m.limit} s at a gallop on every seed, and keeps his seat`, () => {
    const outs = SEEDS.map((s) => fight(m, s));
    const lines = outs.map((o, i) => `${SEEDS[i]}: ${say(o)}`).join('; ');
    if (ARCADE.on) for (const o of outs) assert.ok(o.thrown === 0 && o.killed === o.of && o.secs < m.limit / 2, lines);
    return lines;
  });
}

test('a rider who sits still kills none', () => {
  const w = fight(WALKER, 1, true);
  assert.equal(w.killed, 0, say(w));
  const o = fight(WOLVES, 1, true);
  assert.equal(o.killed, 0, say(o));
  return say(o);
});

console.log(`# ${passed} passed`);
