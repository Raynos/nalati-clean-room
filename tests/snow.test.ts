// The Leopard and the Snow (order 8.6, V2-BUILD 8.6). Done when a bot climbs it, meets the leopard and finds the
// lotus (the view's clip, 1.9's check, is the graphics lane's). V1's two quests on the crags as one climb on foot to
// the snow line: the White Leopard, the snow lotus, and the highest view in the valley.
//
//  - Apa Gulzhan gives it after chapter 6, and V1's two (Flower of the Snow, The White Leopard) are no longer
//    offered: they are told in it;
//  - the bot, on foot as the REAL Player in the real solid world, walks up the goat track to Lotus Ledge (the director
//    sees him reach it); meets Ak Bars there on the real Encounters, and cuts her down where she comes at him;
//  - climbs the Snow Crag by its marked ledges on the game's own stick and jump (the climb's code, as the eyrie's
//    bot does), and stands on its crown: the highest place in the valley a rider can stand, at the snow line;
//  - picks the snow lotus there, and brings it down to Apa Gulzhan.
// Run: node tests/snow.test.ts

import assert from 'node:assert/strict';
import { Player } from '../src/actors/player.ts';
import { Emitter } from '../src/core/events.ts';
import { QUALITIES } from '../src/core/engine.ts';
import { resetBoards } from '../src/game/ai/common.ts';
import type { Actor } from '../src/game/ai/types.ts';
import { lipAt, wayUp } from '../src/game/climb.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { SNOW_CRAG, climbRoutes, snowBase } from '../src/game/data/climbs.ts';
import { SIDE_FATES, sideOffered } from '../src/game/data/quests-side.ts';
import { type Logic, createLogic } from '../src/game/logic.ts';
import { Climbing } from '../src/play/climbing.ts';
import { Director } from '../src/play/director.ts';
import type { DirectorHost, DirectorPlayer } from '../src/play/director-types.ts';
import type { EncounterHost } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';
import { PICKUP_QUEST, VISTAS } from '../src/play/placements.ts';
import { SNOW_FLAG, SNOW_QUEST, Snow, onCrown } from '../src/play/snow.ts';
import { LEDGE_TRACK, getPoi } from '../src/world/layout.ts';
import { buildWorld, MemStorage } from './world-fixture.ts';

const W = await buildWorld('high');
const DT = 1 / 60;
let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}
const f1 = (v: number): string => v.toFixed(1);

// ---------------------------------------------------------------- the rider, the valley, the quest

const bus = new Emitter<GameEvents>();
const at: DirectorPlayer = { x: 0, y: 0, z: 0, yaw: 0, mounted: false, room: null, alive: true };
const L: Logic = createLogic(bus, { phase: () => 'day', playerPos: () => at, isMounted: () => false }, new MemStorage(), { seed: 5 });
L.reset();
for (let n = 0; n < 400 && L.questState('mq_eagle') !== 'done'; n++) L.debugStep();
assert.equal(L.questState('mq_eagle'), 'done', 'the story is past chapter 6');
while (L.level < 8) L.addXp(L.xpToNext);
L.clock(9);
const dir = new Director(L, bus, { travel() {}, restUntil() {} } as unknown as DirectorHost, { zone: W.zone, actors: [] });

const engine = { quality: QUALITIES.high, castShadow() {}, scene: { add() {}, remove() {} } } as any;
const input: any = { moveX: 0, moveY: 0, blocked: false, pressed: new Set<string>(), down: new Set<string>(),
  hit(b: string) { return this.pressed.has(b); }, held(b: string) { return this.down.has(b); } };
const rig: any = { yaw: 0, view: 0, fp: 0, pitch: -0.1, wantAim: false, wantFirst: false, cine: null, cam: { aspect: 16 / 9 },
  get bodyYaw() { return this.yaw + Math.PI; },
  aimDir(v: any) { v.x = -Math.sin(this.yaw); v.y = 0; v.z = -Math.cos(this.yaw); return v; },
  forward(v: any) { v.x = -Math.sin(this.yaw); v.y = 0; v.z = -Math.cos(this.yaw); return v; } };
const routes = climbRoutes((x, z) => W.zone.heightAt(x, z));
const R = routes.find((r) => r.id === 'snow')!;
const player = new Player(engine, W.physics, 'coat_blue', { tall: () => 0, water: (x, z) => W.water(x, z) });
player.setGear({ melee: { cls: 'sabre', look: 'sabre_iron' }, ranged: { cls: 'bow', look: 'bow_horn' } } as any);
const banners: string[] = [];
const climbing = new Climbing(player, routes, { setFlag: (f) => L.setFlag(f), hasFlag: (f) => L.hasFlag(f), banner: (t) => banners.push(t) }, W.physics, null);
player.climb = climbing;
const snow = new Snow(L);
const seen: string[] = [];
snow.onEvent = (e) => seen.push(e);

let time = 0;
function frame(): void {
  W.physics.step(DT);
  player.update(DT, input, rig);
  climbing.update(DT, rig);
  input.pressed.clear();
  time += DT;
  Object.assign(at, { x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.yaw });
  dir.update(DT, at);
  snow.update(at);
}
function put(x: number, z: number, yaw: number): void {
  player.teleport(x, W.ground(x, z) + 0.05, z, yaw);
  input.moveX = input.moveY = 0;
  for (let i = 0; i < 20; i++) frame();
}
/** The stick that walks him toward (x, z): the lens behind him. */
function walkTo(x: number, z: number): number {
  const dx = x - player.pos.x;
  const dz = z - player.pos.z;
  rig.yaw = Math.atan2(-dx, -dz);
  input.moveX = 0;
  input.moveY = 1;
  return Math.hypot(dx, dz);
}

// ---------------------------------------------------------------- the tests

test('Apa Gulzhan gives The Leopard and the Snow after chapter 6, and V1\'s two crag quests are told in it, no longer offered', () => {
  for (const id of ['sq_lotus', 'sq_ak_bars']) {
    assert.equal(SIDE_FATES[id].fate, 'story');
    assert.equal(SIDE_FATES[id].ref, SNOW_QUEST);
    assert.ok(!sideOffered(id), `${id} is not offered`);
  }
  const on = L.talk('healer').options.map((o) => o.id);
  assert.ok(on.includes('accept:' + SNOW_QUEST), `the healer offers it (${on.join(', ')})`);
  assert.ok(!on.includes('accept:sq_lotus') && !L.talk('eagle_hunter').options.some((o) => o.id === 'accept:sq_ak_bars'));
  L.talk('healer');
  L.choose('healer', 'accept:' + SNOW_QUEST);
  assert.equal(L.questState(SNOW_QUEST), 'active');
  assert.equal(PICKUP_QUEST.snow_lotus, undefined, 'the cirque\'s lotus is anyone\'s now');
});

test('a bot walks up the goat track on foot to Lotus Ledge, and the valley sees him reach it', () => {
  const t0 = LEDGE_TRACK[0];
  put(t0[0] - 3, t0[1] + 1, 0);
  const ledge = getPoi('lotus_ledge');
  const way: Array<[number, number]> = [...LEDGE_TRACK, [ledge.x + 2, ledge.z + 2]];
  let k = 0;
  let secs = 0;
  let stuck = 0;
  let last = { x: player.pos.x, z: player.pos.z };
  for (let i = 0; i < 120 * 60 && k < way.length; i++) {
    const d = walkTo(way[k][0], way[k][1]);
    if (d < 1.2) k++;
    frame();
    secs += DT;
    if (i % 60 === 59) {
      if (Math.hypot(player.pos.x - last.x, player.pos.z - last.z) < 0.5) stuck++;
      last = { x: player.pos.x, z: player.pos.z };
    }
  }
  input.moveY = 0;
  for (let i = 0; i < 30; i++) frame();
  assert.equal(k, way.length, `he walked the whole track (stopped at point ${k} of ${way.length}, at ${f1(player.pos.x)}, ${f1(player.pos.y)}, ${f1(player.pos.z)})`);
  assert.ok(player.pos.y > 83, `up on the ledge: y ${f1(player.pos.y)}`);
  assert.equal(L.progress(SNOW_QUEST)?.step, 1, 'the director saw him reach Lotus Ledge');
  return `${f1(secs)} s from ${f1(W.ground(t0[0], t0[1]))} m to ${f1(player.pos.y)} m, ${stuck} s held up`;
});

test('he meets Ak Bars on Lotus Ledge on the real Encounters, and cuts her down where she comes at him', () => {
  resetBoards();
  const host: EncounterHost = {
    heightAt: (x, z) => W.ground(x, z),
    // the crag is solid: nothing paths through it
    blocked: (x, z) => Math.hypot(x - SNOW_CRAG.x, z - SNOW_CRAG.z) < SNOW_CRAG.r + 0.3,
    roomAnchor: () => null, storm: () => 0, hitPlayer: () => true,
  };
  const enc = new Encounters(L, bus, null, host, { seed: 7 });
  let ak: Actor | undefined;
  let blows = 0;
  let cd = 0;
  let closest = Infinity;
  for (let i = 0; i < 90 / (1 / 30) && L.progress(SNOW_QUEST)?.step === 1; i++) {
    Object.assign(enc.player, { x: player.pos.x, y: player.pos.y, z: player.pos.z, room: '', alive: true, mounted: false, level: L.level });
    enc.update(1 / 30, time + i / 30, 'day');
    ak ??= enc.actors.find((a) => a.def.id === 'ak_bars' && a.alive);
    if (!ak) continue;
    const d = Math.hypot(ak.x - player.pos.x, ak.z - player.pos.z);
    closest = Math.min(closest, d);
    if (!ak.alive) continue;
    // she stands on the ledge, never in the crag
    assert.ok(Math.hypot(ak.x - SNOW_CRAG.x, ak.z - SNOW_CRAG.z) > SNOW_CRAG.r, 'Ak Bars outside the crag');
    cd -= 1 / 30;
    if (d < 3 && cd <= 0) {
      enc.damage(ak, ak.maxHp * 0.12, 'sabre', player.pos.x, player.pos.z, 3);
      blows++;
      cd = 0.7;
    }
  }
  assert.ok(ak, 'Ak Bars is on the ledge');
  assert.ok(closest < 3, `she came at him (${f1(closest)} m)`);
  assert.ok(!ak.alive, 'she falls');
  assert.equal(L.progress(SNOW_QUEST)?.step, 2, 'met: the quest goes on to the climb');
  enc.dispose();
  return `${blows} blows, Ak Bars at ${f1(Math.hypot(ak.x - getPoi('lotus_ledge').x, ak.z - getPoi('lotus_ledge').z))} m from the ledge's mark`;
});

test('he climbs the Snow Crag by its marked ledges, every one in order, to its crown at the snow line', () => {
  put(R.foot.x, R.foot.z, R.foot.yaw);
  const c = climbing.climber;
  const ledges: string[] = [];
  const events: string[] = [];
  let edged = 0;
  let secs = 0;
  let grabbed = false;
  let topped = false;
  for (let i = 0; i < 150 * 60; i++) {
    input.moveX = input.moveY = 0;
    if (c.on) {
      if (c.mode === 'hang' && c.hold) {
        const w = wayUp(c.hold);
        const p = lipAt(c.hold.ledge, c.hold.s);
        const along = Math.cos(rig.yaw) * p.tx - Math.sin(rig.yaw) * p.tz;
        input.moveX = w.side * (along < 0 ? -1 : 1);
        input.moveY = w.up;
        if (w.side) edged += DT;
        if (w.jump) input.pressed.add('jump');
      }
    } else if (!grabbed) {
      const d = walkTo(SNOW_CRAG.x, SNOW_CRAG.z);
      if (d < SNOW_CRAG.r + 0.9 && player.body.grounded) input.pressed.add('jump');
    }
    frame();
    secs += DT;
    if (c.event) events.push(c.event);
    if (c.event === 'grab') grabbed = true;
    if (c.hold && ledges[ledges.length - 1] !== c.hold.ledge.id) ledges.push(c.hold.ledge.id);
    if (c.event === 'top') topped = true;
    if (topped && player.body.grounded) break;
  }
  for (let i = 0; i < 30; i++) frame();
  assert.ok(topped, `he reaches the top (ledges ${ledges.join(' > ')})`);
  assert.deepEqual(ledges, R.ledges.map((l) => l.id), 'every ledge of the route in order');
  assert.ok(onCrown(player.pos), `on the crown (${f1(player.pos.x)}, ${f1(player.pos.z)})`);
  const top = snowBase((x, z) => W.zone.heightAt(x, z)) + SNOW_CRAG.top;
  assert.ok(Math.abs(player.pos.y - top) < 0.3 && player.body.grounded, `standing on it at ${f1(player.pos.y)} m`);
  assert.ok(L.hasFlag(SNOW_FLAG.top), 'the climb is paid');
  assert.ok(seen.includes('top'), 'the crown says what can be seen from it');
  // the highest place a rider stands in the valley: over every view, and at the snow line (layout.ts surfaceAt's snow
  // begins at 104 m)
  for (const v of VISTAS) assert.ok(top > W.zone.heightAt(v.x, v.z) + 30, `over ${v.poi}`);
  assert.ok(top > 104, `at the snow line: ${f1(top)} m`);
  assert.equal(L.progress(SNOW_QUEST)?.step, 3);
  return `${f1(secs)} s, ${ledges.length} ledges, ${f1(edged)} s edging along, crown at ${f1(top)} m`;
});

test('he finds the snow lotus on the crown, picks it, and brings it down to Apa Gulzhan', () => {
  assert.ok(snow.growing);
  assert.equal(snow.actHere({ x: SNOW_CRAG.x + 8, z: SNOW_CRAG.z + 8 }), null, 'not from the ledge below');
  assert.equal(snow.actHere(player.pos), 'Pick the snow lotus');
  assert.ok(snow.press(player.pos));
  assert.ok(!snow.growing && L.hasFlag(SNOW_FLAG.lotus));
  assert.equal(snow.actHere(player.pos), null, 'picked once');
  assert.equal(L.progress(SNOW_QUEST)?.step, 4);
  const xp = L.xp + L.level * 1e6;
  L.talk('healer');
  assert.equal(L.questState(SNOW_QUEST), 'done', 'Apa Gulzhan has her flower');
  assert.ok(L.xp + L.level * 1e6 > xp, 'and pays for it');
  return seen.join(', ');
});

console.log(`snow: ${passed} passed`);
