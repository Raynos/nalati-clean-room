// The horse itself, arcade (V2-FINISH item 6; Jake, 2026-12-15: riding "needs to feel way easier, stickier, and
// arcadey"). Plain riding on no quest: the REAL Player and Steed in the real solid world (tests/world-fixture.ts),
// ridden by the sloppy rider of tests/arcade-ride-fixture.ts (sees the game 0.3 to 0.5 s late, oversteers, holds
// the gallop everywhere) down set lines across the valley a new player rides. Each line: time, the stops (pace under
// 1 m/s while he holds forward) and whether he arrived. And a rider holding forward at a cliff never goes over it.
// Run: node tests/arcade-horse.test.ts   (ARCADE_MEASURE=1 prints every figure and asserts nothing)

import assert from 'node:assert/strict';
import { MOUNT_REACH, Player, WAY } from '../src/actors/player.ts';
import { GAITS, Steed } from '../src/actors/steed.ts';
import { QUALITIES } from '../src/core/engine.ts';
import { GROUP } from '../src/core/physics.ts';
import { wrapAngle } from '../src/core/math.ts';
import { RIDE_BODY, rideSpot } from '../src/play/safe-ground.ts';
import { MIND } from '../src/play/horse-mind.ts';
import { HorseSense, senseGround } from '../src/play/horse-sense.ts';
import { buildWater } from '../src/world/water.ts';
import { FOLD, FORD, getPoi } from '../src/world/layout.ts';
import { GREEN } from '../src/play/firsts.ts';
import { waymark } from '../src/play/waymark.ts';
import { RACE_ROUTES } from '../src/play/riding.ts';
import { LateEyes, SEEDS, sloppy } from './arcade-ride-fixture.ts';
import { horseFromDisk } from './horse-fixture.ts';
import { buildWorld, done, test } from './world-fixture.ts';

const TRACE = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.TRACE ?? '';
const MEASURE = !!(globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.ARCADE_MEASURE;
const W = await buildWorld('high');
const engine = { quality: QUALITIES.high, castShadow() {}, scene: { add() {}, remove() {} } } as any;
const DT = 1 / 60;
const input: any = { moveX: 0, moveY: 0, blocked: false, pressed: new Set<string>(), down: new Set<string>(),
  hit(b: string) { return this.pressed.has(b); }, held(b: string) { return this.down.has(b); } };
const rig: any = { yaw: 0, bodyYaw: 0, view: 0, fp: 0, pitch: -0.1, wantAim: false, wantFirst: false,
  aimDir(v: any) { v.x = 0; v.y = 0; v.z = -1; return v; }, forward(v: any) { v.x = 0; v.y = 0; v.z = -1; return v; } };

horseFromDisk();
const player = new Player(engine, W.physics, 'coat_blue', { tall: () => 0, water: (x, z) => W.water(x, z) });
const steed = new Steed(engine, (x, z) => W.ground(x, z));
player.steed = steed;
// as game.ts wires them
player.groundAt = (x, z) => W.zone.heightAt(x, z);
player.topAt = (x, z) => W.ground(x, z);
player.rideAt = (x, z) => rideSpot(W.surface, x, z);
// (ARCADE_GREEN=1 measures him green, as he is until chapter 5's first: play/firsts.ts. Not GREEN: shells set
// that to a colour)
if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.ARCADE_GREEN) player.green = GREEN;
// (ARCADE_NIGHT=1 measures him shy of the dark, as he is at night until chapter 7's first)
if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.ARCADE_NIGHT) player.nightShy = true;

/** Mounted at rest at (x, z), facing (dx, dz). */
function put(x: number, z: number, yaw: number): void {
  const at = rideSpot(W.surface, x, z) ?? { x, y: W.ground(x, z), z };
  const P = player as any;
  if (!player.mounted) {
    player.mounted = true;
    player.body.setSize(RIDE_BODY.r, RIDE_BODY.h);
  }
  player.setUnderground(false);
  player.teleport(at.x, at.y + 0.05, at.z, yaw);
  for (const k of ['wedgeT', 'threadT', 'balkT', 'balkCd', 'brinkCd', 'coyote', 'dashT', 'slideHeld', 'slipT']) P[k] = 0;
  player.alive = true;
  player.frozen = false;
  Object.assign(steed, { x: at.x, y: at.y, z: at.z, yaw, speed: 0, yawRate: 0, air: 0, vy: 0, rearT: 0, stamina: steed.maxStamina, winded: false });
  steed.slack();
  P.slackT = 0;
  P.rimUsed = false;
  input.pressed.clear();
  input.down.clear();
}

function frame(): void {
  W.physics.step(DT);
  player.update(DT, input, rig);
  steed.update(DT, false);
  input.pressed.clear();
}

interface Line {
  name: string; pts: Array<{ x: number; z: number }>; crag?: boolean; trap?: boolean; wood?: boolean;
  /** the game draws him the way to the line's end (play/waymark.ts), as for a step's place */
  way?: boolean;
  /** a race: the way is the next gate (game.ts wayAt while a race runs), and the rider makes for it */
  gates?: boolean;
  /** with the way drawn, the rider still steers at the line's end, not at the mark */
  blind?: boolean;
  /** the rider steers this far (rad) off the way, and holds it */
  off?: number;
}
/** ARCADE_WAY=1 gives every line the way */
const WAY_ALL = !!(globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.ARCADE_WAY;
const NO_LEAN = !!(globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.ARCADE_NO_LEAN;
// (ARCADE_WAY_HOLD=<rad> tries another hold through the way's bends, for the figures)
const HOLD_TRY = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.ARCADE_WAY_HOLD;
if (HOLD_TRY) WAY.hold = Number(HOLD_TRY);
const LEAN_TRY = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.ARCADE_WAY_LEAN;
if (LEAN_TRY) WAY.lean = Number(LEAN_TRY);
const WAY_WORLD = { wade: (x: number, z: number) => W.water(x, z), flora: W.flora, props: W.props };
const at = (id: string): { x: number; z: number } => {
  const p = getPoi(id);
  return { x: p.x, z: p.z };
};
const fold = { x: FOLD.gate.x, z: FOLD.gate.z };
/** The lines a new player rides: from place to place, as the tracker points him, by the way he would take. */
const LINES: Line[] = [
  { name: 'the camp to the fold', pts: [at('campfire'), { x: 10, z: 125 }, fold] },
  { name: 'the fold over the ford to the road', pts: [fold, { x: FORD.x, z: FORD.north - 2 }, { x: FORD.x, z: FORD.south + 4 }, { x: FORD.x, z: 214 }] },
  { name: 'through the camp between the yurts', pts: [{ x: 14, z: 100 }, at('campfire'), { x: 70, z: 96 }] },
  { name: 'the camp to the crossroads', pts: [at('campfire'), at('crossroads')] },
  { name: 'the crossroads to the Wishing Elm', pts: [at('crossroads'), at('lone_tree')] },
  { name: 'the crossroads up Panlong to the shrine', pts: [at('crossroads'), at('panlong'), at('pass_shrine')] },
  { name: 'the camp to the barrow', pts: [at('campfire'), at('barrow_door')] },
  { name: 'the camp to the kokpar field', pts: [at('campfire'), at('kokpar_field')] },
  { name: 'across the spruce under the Lotus trail', pts: [{ x: -55, z: -112 }, { x: -80, z: -140 }, { x: -92, z: -168 }], wood: true },
  { name: 'across the spruce west of the pass road', pts: [{ x: -12, z: -148 }, { x: -30, z: -180 }, { x: -42, z: -208 }], wood: true },
  // (a wobble off the side of the bridge's south end took him down the bank in under its deck, where he stood for
  // good, 2 seeds of 6; the deck's side and the ground under it are a brink now: player.ts brinkAhead, topAt)
  { name: 'the road in over the bridge to the camp', pts: [at('start'), at('bridge'), at('campfire')] },
  { name: 'the camp to the corral and its pens', pts: [at('smith'), at('healer_yurt'), at('corral')] },
  { name: 'over the Künes off the ford, east and west', pts: [{ x: 30, z: 225 }, { x: 30, z: 140 }, { x: -60, z: 140 }, { x: -60, z: 225 }] },
  { name: 'across the red camp\'s ground, both ways', pts: [{ x: 150, z: -14 }, { x: 180, z: -14 }, { x: 210, z: -14 }, { x: 180, z: 16 }, { x: 180, z: -44 }] },
  // (deep water: he swims it, never stopped; the lake's 60 m take 16 to 21 s)
  { name: 'straight over Mirror Tarn', pts: [{ x: 118, z: -226 }, { x: 118, z: -166 }] },
  { name: 'straight over the Lake of the Sleeping Sky', pts: [{ x: -152, z: -206 }, { x: -152, z: -146 }] },
  { name: 'the Horse-Master\'s yurt to the Running Ground and back', pts: [at('herd_yurt'), at('herd_range'), at('herd_yurt')] },
  { name: 'the crossroads to the Snow Lotus mouth', pts: [at('crossroads'), at('lotus_mouth'), at('eagle_hut')] },
  { name: 'the crossroads over the Field of Kings', pts: [at('crossroads'), at('barrow_door'), at('great_mound')] },
  { name: 'up the Coiling Dragon Climb to the rim', pts: [{ x: 21, z: -140 }, { x: 44, z: -128 }, { x: 66, z: -104 }, { x: 84, z: -82 }, at('sky_rim')] },
  // (its end stands on a crag over him: no straight way gets there, but he is never stood at its foot)
  { name: 'straight at the climb from Panlong', pts: [at('panlong'), at('dragon_climb')], crag: true },
  // (the same with the way drawn him, as for a step's place there: he takes the road and arrives)
  { name: 'straight at the climb from Panlong, the way drawn', pts: [at('panlong'), at('dragon_climb')], way: true },
  // (and with the way drawn, the rider steering at the place itself, never at the mark: the horse finds the road)
  { name: 'straight at the climb from Panlong, the way drawn, steered at the place', pts: [at('panlong'), at('dragon_climb')], way: true, blind: true, crag: true },
  // (and steered 60 degrees off the way: he goes where he is steered, never pulled back onto it)
  { name: 'sixty degrees off the way from the camp to the crossroads', pts: [at('campfire'), at('crossroads')], way: true, off: 1.05, crag: true },
  // (a race's gates, the way being the next gate as game.ts gives it while a race runs)
  ...['race_valley', 'race_dragon'].map((id) => ({ name: `the gates of ${id}`, pts: [RACE_ROUTES[id].start, ...RACE_ROUTES[id].cps], gates: true })),
  { name: 'the crossroads to the Ridge of Riders', pts: [at('crossroads'), at('riders_ridge')] },
  { name: 'the camp to the Heron Marsh', pts: [at('campfire'), at('reed_marsh')] },
  { name: 'the camp to the Poplar Shallows', pts: [at('campfire'), at('poplar_grove')] },
];

interface Run { time: number; arrived: boolean; stops: number; longest: number; stopped: number; where: string; touches: number; pulled: number }

/** The sloppy rider down a line at a seed: steers late and too hard at the next point, the gallop held throughout. */
function rideLine(line: Line, seed: number): Run {
  const me = sloppy(seed);
  const eyes = new LateEyes<{ x: number; z: number; yaw: number }>(me.lag);
  const a = line.pts[0], b = line.pts[1];
  put(a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z));
  let len = 0;
  for (let i = 1; i < line.pts.length; i++) len += Math.hypot(line.pts[i].x - line.pts[i - 1].x, line.pts[i].z - line.pts[i - 1].z);
  const limit = len / 4 + 20;
  let k = 1;
  let t = 0, stopT = 0, stops = 0, longest = 0, stopped = 0, going = false, where = '', touches = 0, touching = false;
  input.down.add('sprint');
  const end = line.pts[line.pts.length - 1];
  // (the way drawn: the rider makes, late and sloppy, for the mark the game shows him, as a player does; the horse
  // is given it to lean onto, unless ARCADE_NO_LEAN=1, for the figures before)
  const drawn = line.way || WAY_ALL;
  const mark = (x: number, z: number): { x: number; z: number } => waymark(x, z, end, W.zone, WAY_WORLD);
  player.wayAt = drawn && !NO_LEAN ? () => mark(player.pos.x, player.pos.z) : null;
  if (line.gates && !NO_LEAN) player.wayAt = () => line.pts[Math.min(k, line.pts.length - 1)];
  let offSum = 0, offN = 0;
  while (t < limit) {
    const seen = eyes.push({ x: player.pos.x, z: player.pos.z, yaw: steed.yaw });
    const p = line.pts[k];
    if (Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < (k === line.pts.length - 1 ? 6 : 8)) {
      if (++k >= line.pts.length) return { time: t, arrived: true, stops, longest, stopped, where, touches, pulled: offN ? offSum / offN : 0 };
      continue;
    }
    const q = drawn && !line.blind && k === line.pts.length - 1 ? mark(seen.x, seen.z) : line.pts[k];
    const bearing = Math.atan2(q.x - seen.x, q.z - seen.z);
    // (he oversteers by half again, but never past the way round behind him)
    const err = wrapAngle(bearing - seen.yaw);
    let aim = seen.yaw + Math.sign(err) * Math.min(Math.abs(err) * 1.5, Math.max(Math.abs(err), 2.6)) + me.wobble(t);
    // (steering off the way: his line is the way's, turned `off`; the horse should go where he is steered)
    if (line.off !== undefined) {
      aim = bearing + line.off + me.wobble(t);
      if (t > 3) { offSum += Math.abs(wrapAngle(steed.yaw - aim)); offN++; }
    }
    if (TRACE === line.name + seed && Math.round(t * 60) % 30 === 0) {
      const P = player as any;
      console.log(`t ${t.toFixed(1)} at (${player.pos.x.toFixed(1)}, ${player.pos.z.toFixed(1)}) yaw ${steed.yaw.toFixed(2)} aim ${wrapAngle(aim).toFixed(2)} bearing ${bearing.toFixed(2)} sp ${steed.speed.toFixed(1)} side ${P.alongSide} alongT ${P.alongT.toFixed(2)} steep ${player.body.steep} refusing ${player.refusing} slideV ${P.slideV.toFixed(1)} wp ${k} wedge ${P.wedgeT.toFixed(2)} thread ${P.threadT.toFixed(2)} y ${player.pos.y.toFixed(2)} grounded ${player.body.grounded} vel ${player.vel.length().toFixed(1)}`);
    }
    input.moveX = Math.sin(aim);
    input.moveY = -Math.cos(aim);
    const bx = player.pos.x, bz = player.pos.z;
    frame();
    t += DT;
    const pace = Math.hypot(player.pos.x - bx, player.pos.z - bz) / DT;
    // a touch: his chest (0.8 m ahead of his middle, a metre up) comes against a trunk, a rock, a rail or a wall
    const chest = W.physics.overlapsBall(player.pos.x + Math.sin(steed.yaw) * 0.8, player.pos.y + 1, player.pos.z + Math.cos(steed.yaw) * 0.8, 0.45, SOLID);
    if (chest && !touching) touches++;
    touching = chest;
    if (pace > 3) going = true;
    if (going && pace < 1) {
      if (stopT === 0) stops++;
      stopT += DT;
      stopped += DT;
      if (stopT > longest) {
        longest = stopT;
        const P = player as any;
        where = `at (${player.pos.x.toFixed(1)}, ${player.pos.z.toFixed(1)})${player.refusedRise ? ' rise' : ''}${player.heldAtBrink ? ' brink' : ''}${player.refusing ? ' refusing' : ''}${P.threadT > 0 ? ' thread' : ''}${player.swimming ? ' swim' : ''}`;
      }
    } else stopT = 0;
  }
  return { time: t, arrived: false, stops, longest, stopped, touches, pulled: offN ? offSum / offN : 0, where: where + ` ended at (${player.pos.x.toFixed(0)}, ${player.pos.z.toFixed(0)})` };
}

const all: Array<{ line: string; runs: Run[] }> = [];
const TIMES: Array<[string, number]> = [];
const TOUCHES: Array<[string, number]> = [];
const SOLID = GROUP.STATIC | GROUP.EDGE | GROUP.TRUNK;
for (const line of LINES) {
  const runs = SEEDS.map((s) => rideLine(line, s));
  all.push({ line: line.name, runs });
  const f = (r: Run): string => `${r.arrived ? r.time.toFixed(1) + 's' : 'NOT ARRIVED'} touches ${r.touches} stops ${r.stops} (longest ${r.longest.toFixed(2)}s, all ${r.stopped.toFixed(1)}s)${line.off !== undefined ? ` off his line by ${r.pulled.toFixed(2)} rad` : ''} ${r.where}`;
  if (MEASURE) console.log(`# ${line.name}:\n#   ${runs.map(f).join('\n#   ')}`);
  TIMES.push([line.name, Math.max(...runs.map((r) => r.time))]);
  TOUCHES.push([line.name, runs.reduce((a, r) => a + r.touches, 0)]);
  test(`${line.name}: the sloppy rider ${line.crag ? 'is' : 'arrives at every seed,'} never stopped half a second`, () => {
    if (MEASURE || line.trap) return;
    for (const [i, r] of runs.entries()) {
      if (!line.crag) assert.ok(r.arrived, `seed ${SEEDS[i]} did not arrive: ${f(r)}`);
      assert.ok(r.longest <= 0.5, `seed ${SEEDS[i]} stopped ${r.longest.toFixed(2)} s: ${f(r)}`);
      // steered off the way, he goes on the rider's line (his heading off it by under 0.3 rad on the mean), never the way's
      if (line.off !== undefined) assert.ok(r.pulled < 0.3, `seed ${SEEDS[i]} pulled: ${f(r)}`);
    }
    // through the spruce he steers himself round the trunks (ROUND): 20 and 35 touches over six seeds before it,
    // 20 and 5 with it at the faster pace (PACE): the Lotus wood's are glances at the turns, never a stop
    if (line.wood) {
      const n = runs.reduce((a, r) => a + r.touches, 0);
      assert.ok(n <= 22, `${n} touches over six seeds`);
    }
  });
}

// ------------------------------------------------------------ the cliff: the safety stays

/** A brink: level ground at (x, z) and, `out` m on along (fx, fz), ground more than 8 m below it. */
function cliff(): { x: number; z: number; fx: number; fz: number } {
  for (let x = -200; x <= 200; x += 6) for (let z = -200; z <= 200; z += 6) {
    if (W.water(x, z) > 0) continue;
    const y = W.zone.heightAt(x, z);
    for (let a = 0; a < 8; a++) {
      const fx = Math.sin((a * Math.PI) / 4), fz = Math.cos((a * Math.PI) / 4);
      // level for 20 m back, then a fall of 8 m within 6 m of the edge
      let flat = true;
      for (let b = 4; b <= 20 && flat; b += 4) flat = Math.abs(W.zone.heightAt(x - fx * b, z - fz * b) - y) < 1.2 && W.water(x - fx * b, z - fz * b) === 0;
      if (!flat || y - W.zone.heightAt(x + fx * 6, z + fz * 6) < 8) continue;
      if (rideSpot(W.surface, x - fx * 20, z - fz * 20) === null) continue;
      return { x, z, fx, fz };
    }
  }
  throw new Error('no cliff');
}

const C = cliff();
// (over it is a fall steeper than the brink's own rule, a drop of more than 1.2 m a metre and 0.6 m, in any half
// second: a bank he can ride down, he may)
test(`a rider holding the gallop straight at the cliff at (${C.x}, ${C.z}) never goes over it, and is never stood at it`, () => {
  for (const seed of SEEDS) {
    const me = sloppy(seed);
    put(C.x - C.fx * 20, C.z - C.fz * 20, Math.atan2(C.fx, C.fz));
    const top = player.pos.y;
    input.down.add('sprint');
    let low = 0, stood = 0, longest = 0;
    const back: Array<{ x: number; y: number; z: number }> = [];
    for (let t = 0; t < 8; t += DT) {
      // he holds straight at the drop, with his wobble
      const aim = Math.atan2(C.fx, C.fz) + me.wobble(t);
      input.moveX = Math.sin(aim);
      input.moveY = -Math.cos(aim);
      const bx = player.pos.x, bz = player.pos.z;
      frame();
      if (TRACE === 'cliff' + seed && Math.round(t * 60) % 6 === 0) {
        const P = player as any;
        console.log(`t ${t.toFixed(2)} at (${player.pos.x.toFixed(1)}, ${player.pos.z.toFixed(1)}) y ${(player.pos.y - top).toFixed(2)} yaw ${steed.yaw.toFixed(2)} sp ${steed.speed.toFixed(1)} steep ${player.body.steep} slideV ${P.slideV.toFixed(1)} brink ${player.heldAtBrink} refusing ${player.refusing} alongT ${P.alongT.toFixed(2)} side ${P.alongSide} air ${steed.air.toFixed(2)}`);
      }
      back.push({ x: player.pos.x, y: player.pos.y, z: player.pos.z });
      if (back.length > 30) back.shift();
      const o = back[0];
      low = Math.max(low, o.y - player.pos.y - 1.2 * Math.hypot(player.pos.x - o.x, player.pos.z - o.z));
      const pace = Math.hypot(player.pos.x - bx, player.pos.z - bz) / DT;
      stood = t > 3 && pace < 1 ? stood + DT : 0;
      longest = Math.max(longest, stood);
    }
    if (MEASURE) console.log(`# cliff seed ${seed}: worst drop past the brink's rule ${low.toFixed(2)} m, longest stood ${longest.toFixed(2)} s`);
    else {
      assert.ok(low < 0.6, `seed ${seed}: went over the edge, ${low.toFixed(1)} m past the brink's rule`);
      assert.ok(longest <= 0.5, `seed ${seed}: stood ${longest.toFixed(2)} s at the edge`);
    }
  }
});

// ------------------------------------------------------------ the pace: the gallop at once, and kept through turns

/** From a stand at the crossroads, forward and the rim held toward the Wishing Elm: s to the gallop. */
function toGallop(): number {
  const a = at('crossroads'), b = at('lone_tree');
  const yaw = Math.atan2(b.x - a.x, b.z - a.z);
  put(a.x - 6, a.z + 2, yaw);
  input.down.add('sprint');
  input.moveX = Math.sin(yaw);
  input.moveY = -Math.cos(yaw);
  for (let t = 0; t < 8; t += DT) {
    frame();
    if (steed.speed >= GAITS.gallop - 0.05) return t;
  }
  return Infinity;
}
/** At the gallop on the Wolf Meadows, the stick swung 90 degrees one way then the other every 1.5 s, 12 s: his least pace. */
function weave(): number {
  const a = { x: -110, z: 60 };
  put(a.x, a.z, -Math.PI / 2);
  input.down.add('sprint');
  let low = Infinity;
  for (let t = 0; t < 14; t += DT) {
    const yaw = -Math.PI / 2 + (Math.floor(t / 1.5) % 2 ? 1 : -1) * (Math.PI / 2) * 0.9;
    input.moveX = Math.sin(yaw);
    input.moveY = -Math.cos(yaw);
    frame();
    if (t > 4) low = Math.min(low, steed.speed);
  }
  return low;
}
const gal = toGallop(), low = weave();
if (MEASURE) console.log(`# the gallop from a stand, forward and the rim held: ${gal.toFixed(2)} s; weaving at the gallop, his least pace ${low.toFixed(1)} m/s`);
test(`forward and the rim held, he gallops in ${gal.toFixed(2)} s; swung hard either way at the gallop he never drops under a canter (${low.toFixed(1)} m/s)`, () => {
  if (MEASURE) return;
  assert.ok(gal <= 2.2, 'the gallop in about two seconds');
  assert.ok(low >= GAITS.canter, 'turning at the gallop needs no brake');
});

// ------------------------------------------------------------ the whistle: he comes, at once

// (the horse-mind test's hardest places: the rider on the Leopard Crags, the horse 40 and 120 m off all round)
MIND.searchSlices = 30;
const G = senseGround(W.physics, { ground: W.ground, wade: W.water, fallFoot: buildWater(W.zone).fallFoot });
/** Whistled from (hx, hz) to the rider at (rx, rz), the camera 6 m behind him to the south: s until he can be mounted. */
function whistle(hx: number, hz: number, rx: number, rz: number, fetch: boolean): number {
  player.mounted = false;
  Object.assign(steed, { x: hx, y: W.ground(hx, hz), z: hz, yaw: 0, speed: 0, yawRate: 0, air: 0, vy: 0 });
  const s = new HorseSense(G, 7);
  if (fetch) {
    s.place = (x, z) => rideSpot(W.surface, x, z, 3);
    s.eye = () => ({ x: rx, z: rz + 6 });
  }
  s.call(steed, rx, rz);
  for (let t = 0; t < 110; t += DT) {
    s.update(DT, steed, false, rx, rz);
    steed.update(DT);
    const d = Math.hypot(steed.x - rx, steed.z - rz);
    // (game.ts: the reach while he comes, and at a stand)
    if (d < (s.mind.coming && Math.abs(steed.speed) > 2 ? MOUNT_REACH.coming : MOUNT_REACH.stand)) return t;
  }
  return Infinity;
}
test('whistled from 40 to 120 m off, round the Leopard Crags or on the open valley, he can be mounted within 8 s', () => {
  const was: number[] = [], now: number[] = [];
  for (const [rx, rz] of [[-135.6, -203.3], [-142.1, -200.3], [0, 0], [-120, 70]]) {
    for (let a = 0; a < 8; a++) {
      for (const d of [40, 120]) {
        const hs = rideSpot(W.surface, rx + Math.sin(a * 0.785) * d, rz + Math.cos(a * 0.785) * d, 1);
        if (!hs || W.water(hs.x, hs.z) > 0.3) continue;
        if (MEASURE) was.push(whistle(hs.x, hs.z, rx, rz, false));
        now.push(whistle(hs.x, hs.z, rx, rz, true));
      }
    }
  }
  const fig = (v: number[]): string => v.map((t) => (Number.isFinite(t) ? t.toFixed(1) : 'never')).join(', ');
  if (MEASURE) console.log(`# the whistle, s to be mounted, from ${now.length} places:\n#   without the fetch: ${fig(was)}\n#   with it: ${fig(now)}`);
  else for (const t of now) assert.ok(t <= 8, `came in ${t.toFixed(1)} s: ${fig(now)}`);
});

// A foe on his line (second list, item 2): a wolf (0.45 m, a metre high) or a raider on foot (0.35 m, 1.8 m) stood
// square in his way on the open valley, ridden at at a canter and at a gallop, the rider holding straight at it:
// he is never stood, and keeps most of his pace past it (the hit is combat.ts's; here only the body)
const foeFig: string[] = [];
let foeWorst = 99, foeStood = 0;
for (const [kind, r, h] of [['wolf', 0.45, 1], ['raider', 0.35, 1.8]] as const) {
  for (const pace of ['canter', 'gallop'] as const) {
    for (const s of SEEDS) {
      const me = sloppy(s);
      const x0 = -120, z0 = 70 + s * 3;
      put(x0, z0, 0);
      const foe = W.physics.addActor(r, h);
      foe.setPosition(x0 + me.wobble(1) * 0.5, W.ground(x0, z0 + 30), z0 + 30);
      input.down.clear();
      if (pace === 'gallop') input.down.add('sprint');
      input.moveX = 0;
      input.moveY = -1;
      let t = 0, least = 99, stood = 0, stoodT = 0;
      while (t < 6) {
        input.moveX = Math.sin(me.wobble(t) * 0.5);
        input.moveY = -Math.cos(me.wobble(t) * 0.5);
        const bx = player.pos.x, bz = player.pos.z;
        frame();
        t += DT;
        const moved = Math.hypot(player.pos.x - bx, player.pos.z - bz) / DT;
        const near = Math.abs(player.pos.z - (z0 + 30)) < 3;
        if (near) least = Math.min(least, moved);
        if (t > 1.5 && moved < 1) stoodT += DT;
        else stoodT = 0;
        stood = Math.max(stood, stoodT);
      }
      foe.remove();
      foeFig.push(`${kind} ${pace} seed ${s}: least ${least.toFixed(1)} m/s by it, stood ${stood.toFixed(2)} s, ${player.pos.z > z0 + 33 ? 'past' : 'NOT past'}`);
      if (player.pos.z <= z0 + 33) foeWorst = -1;
      else foeWorst = Math.min(foeWorst, least);
      foeStood = Math.max(foeStood, stood);
    }
  }
}
if (MEASURE) console.log(`# a foe on his line:\n#   ${foeFig.join('\n#   ')}`);
test(`a wolf or a raider on foot square on his line at a canter or a gallop never stands him: always past, least pace ${foeWorst.toFixed(1)} m/s by it, stood ${foeStood.toFixed(2)} s`, () => {
  if (MEASURE) return;
  // (no change was needed: the turn along what holds him, ALONG, slides him past a foe's body as past a post. At a
  // canter a wolf square ahead takes him down to 4.2 m/s for a stride, at a gallop to 11.6; a raider 5.4 and 8.7)
  assert.ok(foeWorst > 3, foeFig.join('; '));
  assert.ok(foeStood <= 0.5, foeFig.join('; '));
});

if (MEASURE) console.log(`# touches, six seeds: ${TOUCHES.map(([n, k]) => `${n} ${k}`).join('; ')}`);
if (MEASURE) console.log(`# slowest run of each line: ${TIMES.map(([n, s]) => `${n} ${s.toFixed(1)} s`).join('; ')}`);
done();
