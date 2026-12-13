// Climbing (docs/V2-BUILD.md order 6.1, and 7.14's *climb*): the REAL Player in the real solid world, on the
// eyrie's marked ledges (src/game/data/climbs.ts), moved by a bot on the game's own stick and jump.
//
//   7.14: a test fails the step and finds the world as it was at the beat's start, and passes it and finds it
//         paid once.
//   6.1:  jump, pull up, edge along, on marked ledges only; the camera keeps the climber and the next hold in a
//         portrait frame; a test finds no ledge that is not marked.
// Run: node tests/climb.test.ts

import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Player } from '../src/actors/player.ts';
import { QUALITIES } from '../src/core/engine.ts';
import { GROUP } from '../src/core/physics.ts';
import { CLIMB, type ClimbRoute, findGrab, ledgeLength, lipAt, topAt, wayUp } from '../src/game/climb.ts';
import { EYRIE, climbRoutes } from '../src/game/data/climbs.ts';
import { Climbing } from '../src/play/climbing.ts';
import { buildWorld, done, test } from './world-fixture.ts';

const W = await buildWorld('high');
const engine = { quality: QUALITIES.high, castShadow() {}, scene: { add() {}, remove() {} } } as any;
const DT = 1 / 60;
const input: any = { moveX: 0, moveY: 0, blocked: false, pressed: new Set<string>(), down: new Set<string>(),
  hit(b: string) { return this.pressed.has(b); }, held(b: string) { return this.down.has(b); } };
const rig: any = { yaw: 0, view: 0, fp: 0, pitch: -0.1, wantAim: false, wantFirst: false, cine: null, cam: { aspect: 16 / 9 },
  get bodyYaw() { return this.yaw + Math.PI; },
  aimDir(v: any) { v.x = -Math.sin(this.yaw); v.y = 0; v.z = -Math.cos(this.yaw); return v; },
  forward(v: any) { v.x = -Math.sin(this.yaw); v.y = 0; v.z = -Math.cos(this.yaw); return v; } };

const routes = climbRoutes((x, z) => W.zone.heightAt(x, z));
const R = routes.find((r) => r.id === 'eyrie')!;
const player = new Player(engine, W.physics, 'coat_blue', { tall: () => 0, water: (x, z) => W.water(x, z) });
player.setGear({ melee: { cls: 'sabre', look: 'sabre_iron' }, ranged: { cls: 'bow', look: 'bow_horn' } } as any);
const f2 = (v: number): string => v.toFixed(2);

interface Run {
  flags: Set<string>;
  paidCalls: number;
  banners: number;
  climbing: Climbing;
}
/** A fresh climb on the rider: no flag, nothing paid. */
function fresh(): Run {
  const run: Run = { flags: new Set(), paidCalls: 0, banners: 0, climbing: null as unknown as Climbing };
  run.climbing = new Climbing(player, routes, {
    setFlag: (f) => { if (!run.flags.has(f)) run.paidCalls++; run.flags.add(f); },
    hasFlag: (f) => run.flags.has(f),
    banner: () => { run.banners++; },
  }, W.physics, null);
  player.climb = run.climbing;
  return run;
}

function put(x: number, z: number, yaw: number): void {
  player.teleport(x, W.ground(x, z) + 0.05, z, yaw);
  player.hp = player.maxHp;
  player.stamina = player.maxStamina;
  player.alive = true;
  input.moveX = input.moveY = 0;
  input.pressed.clear();
  for (let i = 0; i < 20; i++) frame(null);
}

function frame(run: Run | null): void {
  W.physics.step(DT);
  player.update(DT, input, rig);
  run?.climbing.update(DT, rig);
  input.pressed.clear();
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

/** On the wall: the bot's stick for wayUp (side along the hold's s, read against the lens as the game reads it). */
function climbStick(run: Run): void {
  const c = run.climbing.climber;
  input.moveX = input.moveY = 0;
  if (c.mode !== 'hang' || !c.hold) return;
  const w = wayUp(c.hold);
  const p = lipAt(c.hold.ledge, c.hold.s);
  const along = Math.cos(rig.yaw) * p.tx - Math.sin(rig.yaw) * p.tz;
  input.moveX = w.side * (along < 0 ? -1 : 1);
  input.moveY = w.up;
  if (w.jump) input.pressed.add('jump');
}

const cam = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 500);
const _v = new THREE.Vector3();
/** Where a point falls in the climb's lens: NDC x and y. */
function inFrame(run: Run, x: number, y: number, z: number): [number, number] {
  const k = run.climbing.cam;
  cam.fov = k.fov;
  cam.aspect = rig.cam.aspect;
  cam.position.copy(k.pos);
  cam.lookAt(k.look);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  _v.set(x, y, z).project(cam);
  return [_v.x, _v.y];
}

interface Climb {
  grabbed: boolean;
  topped: boolean;
  secs: number;
  events: string[];
  ledges: string[];
  /** frames on the wall, and those with the climber or the next hold outside the frame (the worst NDC) */
  wallFrames: number;
  outFrames: number;
  worst: number;
  /** frames the lens was not the climb's while he was on the wall */
  notCine: number;
}

/**
 * The bot from the foot: walk at the crag and jump at the low lip, then the way up (wayUp) until he stands on top,
 * or `stopAt` (a ledge id: stop once he hangs there).
 */
function climb(run: Run, secs = 40, stopAt = ''): Climb {
  const c = run.climbing.climber;
  const o: Climb = { grabbed: false, topped: false, secs: 0, events: [], ledges: [], wallFrames: 0, outFrames: 0, worst: 0, notCine: 0 };
  for (let i = 0; i < secs * 60; i++) {
    if (c.on) {
      climbStick(run);
    } else if (!o.grabbed) {
      const d = walkTo(EYRIE.x, EYRIE.z);
      if (d < EYRIE.r + 0.9 && player.body.grounded) input.pressed.add('jump');
    } else {
      input.moveX = input.moveY = 0;
    }
    frame(run);
    if (c.event) o.events.push(c.event);
    if (c.event === 'grab') o.grabbed = true;
    if (c.hold && o.ledges[o.ledges.length - 1] !== c.hold.ledge.id) o.ledges.push(c.hold.ledge.id);
    if (c.event === 'top') {
      o.topped = true;
      o.secs = i / 60;
    }
    if (c.on && c.mode === 'hang') {
      o.wallFrames++;
      if (rig.cine !== run.climbing.cam) o.notCine++;
      const nx = c.next();
      const pts: Array<[number, number, number]> = [[c.x, c.y, c.z], [c.x, c.y + CLIMB.reach, c.z]];
      if (nx) pts.push([nx.x, nx.y, nx.z]);
      let w = 0;
      for (const [x, y, z] of pts) {
        const [sx, sy] = inFrame(run, x, y, z);
        w = Math.max(w, Math.abs(sx), Math.abs(sy));
      }
      o.worst = Math.max(o.worst, w);
      if (w > 0.95) o.outFrames++;
    }
    if (stopAt && c.mode === 'hang' && c.hold?.ledge.id === stopAt) break;
    if (o.topped && player.body.grounded) {
      // stand a breath on top, so the step reads him there
      for (let k = 0; k < 20; k++) {
        input.moveX = input.moveY = 0;
        frame(run);
      }
      break;
    }
  }
  return o;
}

// ------------------------------------------------------------------ 6.1: the climb

test('6.1 a bot climbs the eyrie by its marked ledges: jumps to the low lip, edges along, leaps, and pulls up beside the nest', () => {
  const run = fresh();
  put(R.foot.x, R.foot.z, R.foot.yaw);
  const o = climb(run);
  assert.ok(o.grabbed, 'he takes the low lip from a jump');
  assert.ok(o.topped, `he reaches the top (ledges ${o.ledges.join(' > ')}, events ${o.events.join(' ')})`);
  assert.deepEqual(o.ledges, ['eyrie-1', 'eyrie-2', 'eyrie-3', 'eyrie-rim'], 'every ledge of the route in order');
  for (const v of ['grab', 'leap', 'catch', 'pull', 'top']) assert.ok(o.events.includes(v), `the climb has a ${v}`);
  const T = R.top;
  assert.ok(Math.hypot(player.pos.x - T.x, player.pos.z - T.z) <= T.r && Math.abs(player.pos.y - T.y) < 0.3, `he stands on the top (${f2(player.pos.x)}, ${f2(player.pos.y)}, ${f2(player.pos.z)}) at ${f2(T.y)}`);
  assert.ok(player.body.grounded && !player.climbing, 'standing, off the wall');
  return `${o.secs.toFixed(1)} s, ${o.ledges.join(' > ')}`;
});

test('6.1 edge along: no hold of the eyrie is in a leap\'s reach of the next from where it is taken; each is edged along', () => {
  // from the place each is taken from below (the end nearest the last), the next is out of reach: the bot edged
  const run = fresh();
  put(R.foot.x, R.foot.z, R.foot.yaw);
  const c = run.climbing.climber;
  const along: Record<string, number> = {};
  let last = '';
  let s0 = 0;
  for (let i = 0; i < 40 * 60; i++) {
    if (c.on) climbStick(run);
    else if (!last) {
      const d = walkTo(EYRIE.x, EYRIE.z);
      if (d < EYRIE.r + 0.9 && player.body.grounded) input.pressed.add('jump');
    }
    frame(run);
    if (c.mode === 'hang' && c.hold) {
      if (c.hold.ledge.id !== last) {
        last = c.hold.ledge.id;
        s0 = c.hold.s;
      }
      along[last] = Math.max(along[last] ?? 0, Math.abs(c.hold.s - s0));
    }
    if (c.event === 'top') break;
  }
  for (const id of ['eyrie-1', 'eyrie-2']) assert.ok((along[id] ?? 0) > 0.5, `edged along ${id}: ${f2(along[id] ?? 0)} m`);
  return Object.entries(along).map(([k, v]) => `${k} ${f2(v)} m`).join(', ');
});

test('6.1 the camera keeps the climber and the next hold in a portrait frame on every frame he hangs', () => {
  const run = fresh();
  put(R.foot.x, R.foot.z, R.foot.yaw);
  const o = climb(run);
  assert.ok(o.topped);
  assert.ok(o.wallFrames > 60, `${o.wallFrames} frames on the wall`);
  assert.equal(o.notCine, 0, 'the climb\'s lens has the picture whenever he hangs');
  assert.equal(o.outFrames, 0, `the climber's feet and hands and the next hold inside the frame (worst |NDC| ${f2(o.worst)})`);
  // and the lens lets go when he is off the wall
  assert.ok(rig.cine !== run.climbing.cam, 'the lens is the rider\'s again on top');
  return `${o.wallFrames} frames, worst |NDC| ${f2(o.worst)}`;
});

test('6.1 the prompt: under the low lip it says Climb, and its button springs him up to the hold; on the rim it says Pull up', () => {
  const run = fresh();
  const L = R.ledges[0];
  const p = lipAt(L, ledgeLength(L) / 2);
  // a metre out from the lip, facing away from it
  put(p.x + p.nx * 1.0, p.z + p.nz * 1.0, Math.atan2(p.nx, p.nz));
  assert.equal(run.climbing.prompt(), 'Climb');
  input.pressed.add('interact');
  for (let i = 0; i < 40; i++) frame(run);
  const c = run.climbing.climber;
  assert.ok(c.on && c.mode === 'hang' && c.hold?.ledge.id === L.id, `he hangs on ${L.id} (${c.mode} ${c.hold?.ledge.id})`);
  assert.equal(run.climbing.steps.get('eyrie')!.state, 'run', 'the beat has begun');
  // out in the open, nothing
  c.release();
  put(R.foot.x + 12, R.foot.z + 12, 0);
  assert.equal(run.climbing.prompt(), '');
  // on the rim
  const rim = R.ledges.find((k) => k.top)!;
  c.take({ route: R, ledge: rim, s: ledgeLength(rim) / 2 });
  assert.equal(run.climbing.prompt(), 'Pull up');
  input.pressed.add('interact');
  for (let i = 0; i < 90 && c.on; i++) frame(run);
  assert.ok(!c.on && Math.abs(player.pos.y - rim.y) < 0.3, `the button pulls him up (${f2(player.pos.y)} at ${f2(rim.y)})`);
});

// ------------------------------------------------------------------ 7.14: the climb as a step

test('7.14 a fall from the climb fails the step, and the retry finds the world as it was at the beat\'s start', () => {
  const run = fresh();
  put(R.foot.x, R.foot.z, R.foot.yaw);
  const step = run.climbing.steps.get('eyrie')!;
  // the beat's start: the last moment he stood, before the jump to the first hold
  let snap: { x: number; y: number; z: number; yaw: number; hp: number; stamina: number } | null = null;
  const c = run.climbing.climber;
  for (let i = 0; i < 40 * 60 && !(c.mode === 'hang' && c.hold?.ledge.id === 'eyrie-3'); i++) {
    if (c.on) climbStick(run);
    else {
      const d = walkTo(EYRIE.x, EYRIE.z);
      if (d < EYRIE.r + 0.9 && player.body.grounded) {
        snap = { x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.yaw, hp: player.hp, stamina: player.stamina };
        input.pressed.add('jump');
      }
    }
    frame(run);
  }
  assert.equal(c.hold?.ledge.id, 'eyrie-3', 'he hangs on the third ledge');
  assert.equal(step.state as string, 'run');
  // let go: crouch
  input.moveX = input.moveY = 0;
  input.pressed.add('crouch');
  let failedAt = -1;
  for (let i = 0; i < 8 * 60 && failedAt < 0; i++) {
    frame(run);
    if ((step.state as string) === 'failed') failedAt = i;
  }
  assert.ok(failedAt >= 0, `the fall fails the step (state ${step.state}, at ${f2(player.pos.y)})`);
  assert.equal(step.why, 'fell');
  assert.ok(player.lastFall && player.lastFall.drop > CLIMB.fail, `a real fall: ${f2(player.lastFall?.drop ?? 0)} m`);
  const hurt = player.hp;
  assert.equal(run.banners, 1, 'the screen says so, once');
  // the retry comes by itself, as the drive's does
  for (let i = 0; i < 3 * 60 && step.retries === 0; i++) frame(run);
  assert.equal(step.retries, 1, 'the one retry');
  for (let i = 0; i < 10; i++) frame(run);
  assert.ok(snap);
  const d = Math.hypot(player.pos.x - snap.x, player.pos.z - snap.z);
  assert.ok(d < 0.08 && Math.abs(player.pos.y - snap.y) < 0.1, `put back where he stood: ${f2(d)} m off, ${f2(player.pos.y - snap.y)} m up`);
  assert.ok(Math.abs(player.yaw - snap.yaw) < 1e-6, 'facing as he was');
  assert.ok(player.hp >= snap.hp - 1e-6 && player.hp > hurt, `whole as he was: ${f2(player.hp)} of ${f2(snap.hp)} (the fall left ${f2(hurt)})`);
  assert.ok(!player.climbing && !c.on, 'off the wall');
  assert.equal(step.paid, 0, 'nothing paid');
  assert.equal(run.flags.size, 0, 'no flag set');
  assert.equal(step.state, 'idle', 'the beat waits for the first hold again');
  return `failed ${f2(player.lastFall?.drop ?? 0)} m fall, retried at (${f2(player.pos.x)}, ${f2(player.pos.z)})`;
});

test('7.14 the climb passed is paid once: the flag is set when he stands on the top, and not again however often he climbs', () => {
  const run = fresh();
  put(R.foot.x, R.foot.z, R.foot.yaw);
  const step = run.climbing.steps.get('eyrie')!;
  const o = climb(run);
  assert.ok(o.topped);
  assert.equal(step.state, 'passed');
  assert.equal(step.paid, 1);
  assert.equal(run.paidCalls, 1);
  assert.ok(run.flags.has(R.flag), R.flag);
  // off the top (a fall now fails nothing), and up again
  put(R.foot.x, R.foot.z, R.foot.yaw);
  const o2 = climb(run);
  assert.ok(o2.topped, 'climbed again');
  assert.equal(step.paid, 1, 'paid once');
  assert.equal(run.paidCalls, 1, 'the pay called once');
  // a save that holds the flag: the step is passed from the start, and is never paid
  const again = fresh();
  again.flags.add(R.flag);
  again.climbing = new Climbing(player, routes, { setFlag: () => { again.paidCalls++; }, hasFlag: (f) => again.flags.has(f), banner: () => {} }, W.physics, null);
  player.climb = again.climbing;
  assert.equal(again.climbing.steps.get('eyrie')!.state, 'passed');
  put(R.foot.x, R.foot.z, R.foot.yaw);
  assert.ok(climb(again).topped);
  assert.equal(again.paidCalls, 0, 'a loaded save is not paid again');
});

// ------------------------------------------------------------------ 6.1: marked ledges only

test('6.1 no ledge that is not marked: every ledge is marked its whole length, has rock behind it, and only marked ledges are taken', () => {
  const run = fresh();
  const all = routes.flatMap((r) => r.ledges.map((L) => ({ r, L })));
  assert.equal(run.climbing.marks.length, all.length, 'a mark for every ledge');
  for (const { r, L } of all) {
    const m = run.climbing.marks.find((k) => k.ledge === L.id && k.route === r.id);
    assert.ok(m, `${L.id} is marked`);
    assert.ok(m.s0 <= 0 && m.s1 >= ledgeLength(L) - 1e-6, `${L.id} marked its whole length`);
    // rock behind the lip all along it, and nothing in front of it
    for (let s = 0.1; s < ledgeLength(L); s += 0.4) {
      const p = lipAt(L, s);
      const hit = W.physics.raycast(p.x + p.nx * 0.8, L.y - 0.3, p.z + p.nz * 0.8, -p.nx, 0, -p.nz, 1.6, GROUP.TERRAIN | GROUP.STATIC);
      assert.ok(hit && hit.dist > 0.55 && hit.dist < 1.05, `${L.id} at ${f2(s)}: rock just behind the lip (${hit ? f2(hit.dist - 0.8) : 'none'} m)`);
    }
    if (L.top) {
      // ground to stand on over the lip
      for (let s = 0.3; s < ledgeLength(L) - 0.2; s += 0.5) {
        const t = topAt(L, s);
        const hit = W.physics.raycast(t.x, t.y + 1, t.z, 0, -1, 0, 2, GROUP.TERRAIN | GROUP.STATIC);
        assert.ok(hit && Math.abs(t.y + 1 - hit.dist - L.y) < 0.1, `${L.id} at ${f2(s)}: ground on top`);
      }
    }
  }
  // the grab, tried from every place a body could be round every route and over the steep ground: whatever is taken
  // is a marked ledge, at a marked place
  let tried = 0;
  let taken = 0;
  let seed = 7;
  const rnd = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 40000; i++) {
    const r = routes[i % routes.length];
    const x = r.top.x + (rnd() - 0.5) * 14;
    const z = r.top.z + (rnd() - 0.5) * 14;
    const y = W.ground(x, z) + rnd() * 9 - 1;
    const h = findGrab(routes, x, y, z, rnd() * Math.PI * 2);
    tried++;
    if (!h) continue;
    taken++;
    const m = run.climbing.marks.find((k) => k.ledge === h.ledge.id);
    assert.ok(m && h.s >= m.s0 && h.s <= m.s1, `a hold taken off its mark: ${h.ledge.id} at ${f2(h.s)}`);
  }
  assert.ok(taken > 0);
  return `${all.length} ledges marked; ${taken} of ${tried} tries took a hold, each marked`;
});

test('6.1 the real rider jumping at the eyrie from every side hangs only where a ledge is marked, and from the ground only on the low lip', () => {
  const run = fresh();
  const c = run.climbing.climber;
  let hung = 0;
  let jumps = 0;
  const spots: Array<{ x: number; z: number; tx: number; tz: number }> = [];
  for (let a = 0; a < 360; a += 15) {
    const t = (a * Math.PI) / 180;
    spots.push({ x: EYRIE.x + Math.sin(t) * 4.2, z: EYRIE.z + Math.cos(t) * 4.2, tx: EYRIE.x, tz: EYRIE.z });
  }
  for (const s of spots) {
    put(s.x, s.z, Math.atan2(s.tx - s.x, s.tz - s.z));
    let jumped = false;
    for (let i = 0; i < 3 * 60; i++) {
      const d = walkTo(s.tx, s.tz);
      if (!jumped && d < EYRIE.r + 0.9 && player.body.grounded) {
        input.pressed.add('jump');
        jumped = true;
        jumps++;
      }
      frame(run);
      if (c.on) {
        hung++;
        const h = c.hold!;
        assert.ok(run.climbing.marks.some((m) => m.ledge === h.ledge.id && h.s >= m.s0 && h.s <= m.s1), 'hangs at a mark');
        assert.equal(h.ledge.id, 'eyrie-1', 'from the ground only the low lip is in reach: the rest is climbed');
        c.release();
        player.letGo(0, 0, 0);
        break;
      }
    }
  }
  // the west side has no ledge: nothing is taken there
  assert.ok(hung > 0 && hung < spots.length, `${hung} of ${spots.length} sides have a ledge in reach of a jump`);
  return `${jumps} jumps, ${hung} took a marked hold`;
});

done();
