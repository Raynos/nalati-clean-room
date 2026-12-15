// Water, falls and slopes (docs/V2-BUILD.md 7.17, order 2.2a): the REAL Player and Steed in the real world, steered
// by a bot on the game's own stick and watched by the unstuck watch exactly as game.ts feeds it.
//
// The check: a bot crosses the river below the bridge and goes into the lake, mounted and on foot, and is never
// standing on the bed where the water is over its chest. A test drop and a test slide end as 7.17 says: a drop of
// more than three metres ends in a roll and costs health, one of more than eight wakes him at the fire; ground too
// steep to stand on slides him down it, and the horse refuses it. And by the way: wading slows him, more at the
// chest, where he cannot fight; he swims at half a walk on foot and the horse at a walk; nobody is rescued.
// Run: node tests/deep-water.test.ts

import assert from 'node:assert/strict';
import { FALL, Player } from '../src/actors/player.ts';
import { GAITS, Steed } from '../src/actors/steed.ts';
import { FOOT_WATER, RIDE_WATER, SWIM } from '../src/actors/swim.ts';
import { QUALITIES } from '../src/core/engine.ts';
import { wrapAngle } from '../src/core/math.ts';
import { GROUP } from '../src/core/physics.ts';
import { MAX_SLOPE, RIDE_BODY, SURFACE_SOLIDS, openAt, rideSpot } from '../src/play/safe-ground.ts';
import { type Rescue, Unstuck, campWake } from '../src/play/unstuck.ts';
import { LAKE, getPoi } from '../src/world/layout.ts';
import { horseFromDisk } from './horse-fixture.ts';
import { buildWorld, done, test } from './world-fixture.ts';

const W = await buildWorld('high');
const engine = { quality: QUALITIES.high, castShadow() {}, scene: { add() {}, remove() {} } } as any;
const DT = 1 / 60;
const input: any = { moveX: 0, moveY: 0, blocked: false, pressed: new Set<string>(), down: new Set<string>(),
  hit(b: string) { return this.pressed.has(b); }, held(b: string) { return this.down.has(b); } };
const rig: any = { yaw: 0, bodyYaw: 0, view: 0, fp: 0, pitch: -0.1, wantAim: false, wantFirst: false,
  aimDir(v: any) { v.x = 0; v.y = 0; v.z = -1; return v; }, forward(v: any) { v.x = 0; v.y = 0; v.z = -1; return v; } };

horseFromDisk();
const player = new Player(engine, W.physics, 'coat_blue', { tall: () => 0, water: (x, z) => W.water(x, z) });
player.setGear({ melee: { cls: 'sabre', look: 'sabre_iron' }, ranged: { cls: 'bow', look: 'bow_horn' } } as any);
const steed = new Steed(engine, (x, z) => W.ground(x, z));
player.steed = steed;
// as game.ts wires them
player.groundAt = (x, z) => W.zone.heightAt(x, z);
player.rideAt = (x, z) => rideSpot(W.surface, x, z);
steed.water = (x, z) => W.water(x, z);
let un: Unstuck;
let swings = 0;
player.onSwing = () => swings++;

const f2 = (v: number): string => v.toFixed(2);

/** Put the rider at (x, z), mounted or on foot, at rest, a new watch on him. */
function put(mode: 'mounted' | 'foot', x: number, z: number, yaw = 0, y = W.ground(x, z) + 0.05): void {
  const P = player as any;
  if (mode === 'foot' && player.mounted) player.dismount();
  if (mode === 'mounted' && !player.mounted) {
    player.mounted = true;
    player.body.setSize(RIDE_BODY.r, RIDE_BODY.h);
  }
  player.setUnderground(false);
  player.teleport(x, y, z, yaw);
  for (const k of ['wedgeT', 'threadT', 'balkT', 'balkCd', 'brinkCd', 'coyote', 'dashT', 'slideHeld', 'slipT']) P[k] = 0;
  P.knock.set(0, 0, 0);
  player.hp = player.maxHp;
  player.stamina = player.maxStamina;
  player.alive = true;
  player.frozen = false;
  player.lastFall = null;
  Object.assign(steed, { x, y: W.ground(x, z), z, yaw, speed: 0, yawRate: 0, air: 0, vy: 0, rearT: 0, stamina: steed.maxStamina });
  steed.slack();
  un = new Unstuck({ ground: (r) => (r ? W.room(r) : W.surface), terrain: (px, pz) => W.physics.terrainHeightAt(px, pz),
    home: () => { const h = campWake(); return { x: h.x, y: W.ground(h.x, h.z), z: h.z, room: '' }; } });
  input.moveX = input.moveY = 0;
  input.pressed.clear();
  input.down.clear();
}

/** One game frame, the watch fed as game.ts feeds it (camera yaw 0: pushX = moveX, pushZ = -moveY). */
function frame(): Rescue | null {
  W.physics.step(DT);
  player.update(DT, input, rig);
  const b = player.body;
  const r = player.alive ? un.update(DT, {
    x: player.pos.x, y: player.pos.y, z: player.pos.z, vx: player.vel.x, vy: player.vel.y, vz: player.vel.z,
    grounded: b.grounded, normalY: b.groundNormal.y, push: Math.min(1, Math.hypot(input.moveX, input.moveY)),
    room: player.room, collides: b.collides, pushX: input.moveX, pushZ: -input.moveY,
    jump: player.jumped, mounted: player.mounted, swimming: player.swimming,
  }) : null;
  if (player.mounted) steed.update(DT, false);
  input.pressed.clear();
  return r;
}

interface Crossing {
  arrived: boolean;
  secs: number;
  rescues: string[];
  /** frames standing on the bed where the water is over the chest, and the first of them */
  onBed: number;
  first: string;
  deepest: number;
  /** seconds swimming, the mean speed while swimming (past its first second), the bands met */
  swum: number;
  swimSpeed: number;
  bands: Set<string>;
  /** where the water was over his chest, the most the horse's ground point was under the line it floats at (the bed plus the water over his chest) */
  horseUnder: number;
  /** how far into his paddle the horse's pose was, most */
  paddle: number;
  /** the mean speed wading with the water at the chest, and dry */
  chestSpeed: number;
  drySpeed: number;
}

/** Steer by the stick through the waypoints (the bot), mounted or on foot; watch every frame. */
function cross(mode: 'mounted' | 'foot', pts: Array<[number, number]>, secs: number): Crossing {
  const [x0, z0] = pts[0];
  put(mode, x0, z0, Math.atan2(pts[1][0] - x0, pts[1][1] - z0));
  const o: Crossing = { arrived: false, secs: 0, rescues: [], onBed: 0, first: '', deepest: 0, swum: 0, swimSpeed: 0, bands: new Set(), horseUnder: 0, paddle: 0, chestSpeed: 0, drySpeed: 0 };
  let k = 1, sw = 0, swN = 0, ch = 0, chN = 0, dr = 0, drN = 0, swimFor = 0;
  let lx = player.pos.x, lz = player.pos.z;
  for (let i = 0; i < secs * 60; i++) {
    const [tx, tz] = pts[k];
    const dx = tx - player.pos.x, dz = tz - player.pos.z, d = Math.hypot(dx, dz);
    if (d < (mode === 'mounted' ? 2.5 : 1.2)) {
      if (++k >= pts.length) { o.arrived = true; o.secs = i / 60; break; }
      continue;
    }
    input.moveX = dx / d;
    input.moveY = -dz / d;
    const r = frame();
    if (r) { o.rescues.push(`${r.kind} at (${f2(player.pos.x)}, ${f2(player.pos.z)})`); player.teleport(r.x, r.y, r.z); un.reset(); }
    const p = player.pos;
    const depth = W.water(p.x, p.z), bed = W.zone.heightAt(p.x, p.z);
    const chest = (player.mounted ? RIDE_WATER : FOOT_WATER).chest;
    o.deepest = Math.max(o.deepest, depth);
    o.bands.add(player.band);
    const v = Math.hypot(p.x - lx, p.z - lz) / DT;
    lx = p.x; lz = p.z;
    // standing on the bed where the water is over the chest: the feet within 3 cm of the bed, the water more than 5 cm
    // over the chest (afloat, the feet are as far over the bed as the water is over the chest)
    if (depth > chest + 0.05 && p.y - bed < 0.03) {
      if (!o.onBed) o.first = `${f2(depth)} m deep at (${f2(p.x)}, ${f2(p.z)}), feet ${f2(p.y - bed)} m over the bed`;
      o.onBed++;
    }
    if (player.mounted && depth > chest) o.horseUnder = Math.max(o.horseUnder, bed + depth - chest - steed.y);
    o.paddle = Math.max(o.paddle, steed.swim);
    if (player.swimming) {
      o.swum += DT;
      if ((swimFor += DT) > 1) { sw += v; swN++; }
    } else swimFor = 0;
    if (player.band === 'chest' && i > 30) { ch += v; chN++; }
    if (player.band === 'dry' && i > 90) { dr += v; drN++; }
  }
  o.swimSpeed = swN ? sw / swN : 0;
  o.chestSpeed = chN ? ch / chN : 0;
  o.drySpeed = drN ? dr / drN : 0;
  return o;
}

const line = (o: Crossing): string =>
  `${o.arrived ? `across in ${o.secs.toFixed(1)} s` : 'NOT across'}, water to ${f2(o.deepest)} m, bands ${[...o.bands].join(' ')}, swam ${o.swum.toFixed(1)} s`
  + (o.swum ? ` at ${f2(o.swimSpeed)} m/s` : '') + `, on the bed over the chest ${o.onBed} frames, ${o.rescues.length} rescues`;

function checkCrossing(o: Crossing): void {
  assert.equal(o.rescues.length, 0, `rescued: ${o.rescues.join('; ')}`);
  assert.ok(o.arrived, 'he got across');
  assert.equal(o.onBed, 0, `standing on the bed where the water is over the chest: ${o.first}`);
}

// ------------------------------------------------------------ the river below the bridge

// Künes Bridge stands at (0, 176); the river runs east under it, so below it is east. At x = 20 it is 1.2 m deep
// at its deepest, from the north bank's foot (z 172) to the south bank's (z 204), each bank about one in two.
const RIVER: Array<[number, number]> = [[20, 150], [20, 188], [20, 222]];
{
  let deep = 0;
  for (let z = 150; z <= 222; z += 0.25) deep = Math.max(deep, W.water(20, z));
  assert.ok(deep > 1 && W.water(20, 150) === 0 && W.water(20, 222) === 0, `the crossing: dry banks, the river ${f2(deep)} m deep between them`);
}

for (const mode of ['foot', 'mounted'] as const) {
  test(`7.17: ${mode === 'foot' ? 'on foot' : 'mounted'}, the bot crosses the river below the bridge, never standing on the bed where the water is over its chest`, () => {
    const o = cross(mode, RIVER, 90);
    console.log(`     ${line(o)}`);
    checkCrossing(o);
    assert.ok(o.bands.has('chest'), 'the water came to his chest (the river is deeper than his knee)');
  });
}

// ------------------------------------------------------------ the lake

// The Lake of the Sleeping Sky: a bowl 2.8 m deep round (-170, -184), 25 m across its floor. Straight over it from
// the dry shore on its east to the dry shore on its west, through its deepest.
function shore(dir: number): number {
  for (let x = LAKE.x; Math.abs(x - LAKE.x) < 80; x += dir * 0.5) if (W.water(x, LAKE.z) === 0 && openAt(W.surface, x, LAKE.z).why === 'open') return x + dir * 4;
  throw new Error('no shore');
}
const LAKE_LINE: Array<[number, number]> = [[shore(1), LAKE.z], [LAKE.x, LAKE.z], [shore(-1), LAKE.z]];

for (const mode of ['foot', 'mounted'] as const) {
  test(`7.17: ${mode === 'foot' ? 'on foot' : 'mounted'}, the bot goes into the lake and over it, swimming wherever the water is over its chest, never on the bed`, () => {
    const o = cross(mode, LAKE_LINE, 150);
    console.log(`     ${line(o)}` + (mode === 'mounted' ? `; the horse afloat, his ground point at most ${f2(o.horseUnder)} m under his line, his paddle to ${f2(o.paddle)}` : ''));
    checkCrossing(o);
    assert.ok(o.deepest > 2.5, `the lake is ${f2(o.deepest)} m deep on the way`);
    assert.ok(o.swum > 10, `he swam ${o.swum.toFixed(1)} s`);
    if (mode === 'foot') {
      // on foot he swims at half a walk
      assert.ok(Math.abs(o.swimSpeed - SWIM.foot) < 0.15, `on foot he swims at ${f2(o.swimSpeed)} m/s, half a walk is ${SWIM.foot}`);
    } else {
      // he swims with you on his back at a walk's pace, his feet free and paddling, his body afloat
      assert.ok(Math.abs(o.swimSpeed - GAITS.walk) < 0.2, `mounted he swims at ${f2(o.swimSpeed)} m/s, a walk is ${GAITS.walk}`);
      assert.ok(o.paddle > 0.95, `his pose went into the paddle (${f2(o.paddle)})`);
      assert.ok(o.horseUnder < 0.1, `the horse afloat, never on the bed (${f2(o.horseUnder)} m under his line at most)`);
    }
  });
}

test('7.17: wading slows him, more with the water at his chest, and there he cannot fight; swimming neither', () => {
  const o = cross('foot', RIVER, 90);
  assert.ok(o.drySpeed > 5 && o.chestSpeed > 0 && o.chestSpeed < o.drySpeed * 0.75, `dry ${f2(o.drySpeed)} m/s, the water at his chest ${f2(o.chestSpeed)} m/s`);
  // at the river's deepest, the water at his chest: a blow is refused; on the dry bank it is struck
  const spots: Array<[string, number, number, boolean]> = [['dry', 20, 150, true], ['chest', 20, 178, false], ['swim', LAKE.x, LAKE.z, false]];
  for (const [band, x, z, can] of spots) {
    put('foot', x, z);
    for (let i = 0; i < 40; i++) frame();
    assert.equal(player.band, band, `at (${x}, ${z}) the band`);
    swings = 0;
    input.pressed.add('attack');
    for (let i = 0; i < 20; i++) frame();
    assert.equal(swings > 0, can, `${band}: a blow ${can ? 'struck' : 'refused'} (${swings} swings)`);
    assert.equal(player.canFight, can);
  }
});

// ------------------------------------------------------------ falls

const camp = campWake();
/** Dropped on foot from `h` m over (x, z), at rest: the frames until he stands again, or two seconds after. */
function drop(x: number, z: number, h: number): { stood: boolean; rolled: boolean } {
  put('foot', x, z, 0, W.ground(x, z) + h);
  let rolled = false, stood = false;
  for (let i = 0; i < 6 * 60; i++) {
    const r = frame();
    assert.equal(r, null, `no rescue (${r?.kind})`);
    rolled ||= player.rolling;
    if (player.body.grounded && i > 5) stood = true;
    if (stood && !player.rolling && i > 120) break;
  }
  return { stood, rolled };
}

test('7.17: a test drop of 4.5 m on foot ends in a roll and costs health, and he gets up', () => {
  const r = drop(camp.x, camp.z, 4.5);
  const f = player.lastFall;
  console.log(`     a drop of ${f ? f2(f.drop) : '?'} m: ${f?.cost} health of ${player.maxHp}, rolled ${r.rolled}, ${player.alive ? 'up again' : 'down'}`);
  assert.ok(r.stood && f && f.drop > FALL.roll && !f.wake, `the fall: ${JSON.stringify(f)}`);
  assert.ok(r.rolled, 'he rolled');
  assert.ok(f!.cost > 0 && player.hp < player.maxHp && player.alive, `it cost ${f!.cost} and he lives (${player.hp})`);
});

test('7.17: a drop of 2.5 m costs nothing; a test drop of 9 m wakes him at the fire', () => {
  drop(camp.x, camp.z, 2.5);
  assert.equal(player.lastFall, null, 'under three metres: no fall');
  assert.equal(player.hp, player.maxHp);
  let woke = false;
  player.onFall = (_d, _c, wake) => { woke = wake; };
  drop(camp.x, camp.z, 9);
  player.onFall = null;
  // (read again after the drop: the null asserted above is not what the drop left)
  const f = player.lastFall as Player['lastFall'];
  console.log(`     a drop of ${f ? f2(f.drop) : '?'} m: ${f?.wake ? 'he wakes at the fire (the game\'s fall: the grey, the banner, the camp)' : 'he did not wake at the fire'}`);
  assert.ok(f && f.wake && woke && !player.alive, `the fall: ${JSON.stringify(f)}`);
});

test('7.17: a drop of 9 m into the lake breaks nothing: he swims', () => {
  drop(LAKE.x, LAKE.z, 9 + W.water(LAKE.x, LAKE.z));
  assert.equal(player.lastFall, null);
  assert.ok(player.alive && player.hp === player.maxHp && player.swimming, `alive ${player.alive}, ${player.hp} health, swimming ${player.swimming}`);
});

// ------------------------------------------------------------ slopes

const normalY = (x: number, z: number): number => W.physics.raycast(x, W.ground(x, z) + 1, z, 0, -1, 0, 3, GROUP.TERRAIN)?.ny ?? 1;
/** A spot in a face too steep to stand on near (cx, cz), with two metres of it up its fall line and three down. (nx, nz) is the way down. */
function steepSpot(cx: number, cz: number): { x: number; z: number; nx: number; nz: number } {
  const lim = Math.cos(MAX_SLOPE) - 0.02;
  for (let r = 0; r < 30; r += 0.5) {
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      const h = W.physics.raycast(x, W.ground(x, z) + 1, z, 0, -1, 0, 3, GROUP.TERRAIN);
      if (!h || h.ny > lim || h.ny < 0.35) continue;
      const l = Math.hypot(h.nx, h.nz), nx = h.nx / l, nz = h.nz / l;
      if ([-2, -1, 1, 2, 3].some((t) => normalY(x + nx * t, z + nz * t) > lim)) continue;
      if (W.physics.overlapsBall(x, h.y + 1, z, 5, SURFACE_SOLIDS)) continue;
      return { x, z, nx, nz };
    }
  }
  throw new Error(`no steep face near ${cx}, ${cz}`);
}
const S = steepSpot(170, -80);

test('7.17: a test slide: on foot on ground too steep to stand on, pushing up it, he slides down it; nobody rescues him', () => {
  put('foot', S.x, S.z);
  input.moveX = -S.nx; input.moveY = S.nz;
  const y0 = player.pos.y;
  let slid = false;
  for (let i = 0; i < 3 * 60; i++) {
    const r = frame();
    assert.equal(r, null, `no rescue (${r?.kind})`);
    input.moveX = -S.nx; input.moveY = S.nz;
    slid ||= player.sliding;
  }
  console.log(`     at (${f2(S.x)}, ${f2(S.z)}): slid ${slid}, ${f2(y0 - player.pos.y)} m down in 3 s, pushing up`);
  assert.ok(slid && y0 - player.pos.y > 0.5, `he slid down (${f2(y0 - player.pos.y)} m)`);
  assert.equal(player.lastFall, null, 'a slide is no fall');
});

// Gate 4 (Codex, call-stampede, B23): walked down the escarpment west of the Running Ground at a run, he went from
// 210 to 11 health with no blow seen. The slope (about 50 degrees, 55 m down from x 100 to x 45 along z -250) is
// steeper than his feet keep to at a run, so he left it in hops, each counted a fall of 5 to 7 m from its top
test('7.17: a run down the escarpment west of the Running Ground is no fall: hops down a slope cost nothing', () => {
  put('foot', 100, -250, -Math.PI / 2);
  const y0 = player.pos.y;
  let falls = 0;
  player.onFall = () => falls++;
  for (let i = 0; i < 20 * 60 && player.pos.x > 50; i++) {
    input.moveX = -1; input.moveY = 0;
    const r = frame();
    assert.equal(r, null, `no rescue (${r?.kind})`);
  }
  player.onFall = null;
  console.log(`     down ${f2(y0 - player.pos.y)} m to (${f2(player.pos.x)}, ${f2(player.pos.z)}): ${falls} falls, ${player.hp} of ${player.maxHp} health`);
  assert.ok(player.pos.x <= 50 && y0 - player.pos.y > 40, 'he got down it');
  assert.equal(falls, 0, `no fall: ${JSON.stringify(player.lastFall)}`);
  assert.equal(player.hp, player.maxHp);
});

test('7.17: a drop of 6 m at a run is still a fall: he rolls and it costs', () => {
  // the drop tests let him fall from standing; this one is moving at a run, as he is going off a ledge
  put('foot', camp.x, camp.z, 0, W.ground(camp.x, camp.z) + 6);
  (player as any).vel.set(5.9, 0, 0);
  for (let i = 0; i < 4 * 60 && !player.lastFall; i++) frame();
  const f = player.lastFall;
  assert.ok(f && f.drop > 5 && f.cost > 0, `the fall: ${JSON.stringify(f)}`);
});

test('7.17: the horse refuses ground too steep to stand on: ridden up at it he holds below it', () => {
  const sx = S.x + S.nx * 9, sz = S.z + S.nz * 9;
  assert.equal(openAt(W.surface, sx, sz).why, 'open', 'a place below the face to ride up from');
  put('mounted', sx, sz, Math.atan2(-S.nx, -S.nz));
  let refused = false, slides = 0, top = -Infinity;
  for (let i = 0; i < 8 * 60; i++) {
    input.moveX = -S.nx; input.moveY = S.nz;
    const r = frame();
    assert.equal(r, null, `no rescue (${r?.kind})`);
    refused ||= player.refusing;
    if (player.sliding) slides++;
    top = Math.max(top, player.pos.y);
  }
  const face = W.ground(S.x, S.z);
  console.log(`     he held ${refused ? 'and refused' : 'without refusing'}, slid ${slides} frames of 480, his highest ${f2(face - top)} m under the face's middle`);
  // (arcade, V2-FINISH 6: he held below it, stopped, until 2026-12-15; now he turns along its foot and goes on.
  // What stays: he never gets onto the face)
  assert.ok(top < face, 'he never got onto the face');
});

// Gate 4 (Codex, boss-karabas): at the bank by the river, (200, -36), Tulpar stood at a drop of seven metres through
// Burst after Burst with the fight on, and nothing said why. The hold is ground, and the game says so in a fight too
// (game.ts onBalk reads heldAtBrink as it reads refusedRise)
// (arcade, V2-FINISH 6: until 2026-12-15 he held there, stopped, and balked; now he turns along the brink and goes
// on, down by a way he can ride. What stays: he never goes over it, a drop steeper than the brink's own rule, 1.2 m
// a metre and 0.6 m, in any half second. The balk's words for a brink are kept for where he is boxed in)
test('the horse never goes over a brink: ridden west at the bank by the river at (200, -36) he turns along it', () => {
  put('mounted', 216, -35.5, -Math.PI / 2);
  let balks = 0, worst = 0;
  player.onBalk = () => { balks++; return true; };
  const back: Array<{ x: number; y: number; z: number }> = [];
  for (let i = 0; i < 8 * 60; i++) {
    input.moveX = -1; input.moveY = 0;
    frame();
    back.push({ x: player.pos.x, y: player.pos.y, z: player.pos.z });
    if (back.length > 30) back.shift();
    worst = Math.max(worst, back[0].y - player.pos.y - 1.2 * Math.hypot(player.pos.x - back[0].x, player.pos.z - back[0].z));
  }
  player.onBalk = null;
  console.log(`     ended at (${f2(player.pos.x)}, ${f2(player.pos.z)}), ${f2(player.pos.y - W.ground(197, -35.5))} m over the foot of the bank; ${balks} balk; worst drop past the brink's rule ${f2(worst)} m`);
  // (0.50 m at the first arcade pace, 0.60 at the faster gather of PACE: a step down the bank's foot, a third of the
  // 3 m a fall on foot begins to hurt at; over the brink itself is a fall of 3.6 m in 2.5)
  assert.ok(worst < 1, 'he did not go over');
  assert.equal(balks, 0, 'never boxed in');
});

// Gate 4 B6 rerun (ctl-1): in a pack fight S turned him round to walk at the viewer, so the picture showed his face
// and his swings went at the camera. With a foe held in the picture he backs off from it, his face to it
test('in a fight on foot the stick drawn back backs him off at a walk with his face to the foe; out of one he turns round', () => {
  const seen: string[] = [];
  for (const fighting of [true, false]) {
    put('foot', camp.x, camp.z, 0);
    rig.fighting = fighting;
    const z0 = player.pos.z;
    for (let i = 0; i < 2 * 60; i++) {
      input.moveX = 0; input.moveY = -1;
      frame();
    }
    const face = Math.abs(wrapAngle(player.yaw - Math.PI));
    seen.push(`${fighting ? 'fighting' : 'not'}: ${f2(player.pos.z - z0)} m toward the camera, face ${f2(face)} rad off the picture's way`);
    assert.ok(player.pos.z - z0 > 3, 'he went back, toward the camera');
    if (fighting) {
      assert.ok(face < 0.2, 'his face is to the foe, along the picture');
      assert.ok(player.pos.z - z0 < 2 * 3.3, 'at a walk');
    } else assert.ok(face > 2.9, 'out of a fight he turns to the way he goes');
  }
  rig.fighting = false;
  console.log('     ' + seen.join('; '));
});

void getPoi;
done();
