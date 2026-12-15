// The mounted body and the snags (docs/V2-BUILD.md 7.11, order 2.1e, appendix A item 5): the REAL Player
// and Steed in the real world, ridden by a held stick and watched by the unstuck watch exactly as game.ts
// feeds it. He passes a gap three metres wide and refuses one of 1.2 m; ground too steep to stand on
// slides him down it and nothing pins him there; a horse inside a trunk rides out; he is mounted where
// his body fits; and a ride at every place a swarm run was rescued ends with no rescue.
// Run: node tests/mounted-body.test.ts

import assert from 'node:assert/strict';
import { Player } from '../src/actors/player.ts';
import { GAITS, Steed } from '../src/actors/steed.ts';
import { QUALITIES } from '../src/core/engine.ts';
import { GROUP } from '../src/core/physics.ts';
import { MAX_SLOPE, RIDE_BODY, SURFACE_SOLIDS, openAt, rideFits, rideSpot } from '../src/play/safe-ground.ts';
import { type Rescue, Unstuck, campWake } from '../src/play/unstuck.ts';
import { getPoi } from '../src/world/layout.ts';
import { horseFromDisk } from './horse-fixture.ts';
import { buildWorld, done, test } from './world-fixture.ts';

const W = await buildWorld('high');
const engine = { quality: QUALITIES.high, castShadow() {}, scene: { add() {}, remove() {} } } as any;
const DT = 1 / 60;
const input: any = { moveX: 0, moveY: 0, blocked: false, pressed: new Set<string>(), down: new Set<string>(),
  hit(b: string) { return this.pressed.has(b); }, held(b: string) { return this.down.has(b); } };
const rig: any = { yaw: 0, bodyYaw: 0, view: 0, fp: 0, pitch: -0.1, wantAim: false, wantFirst: false,
  aimDir(v: any) { v.x = 0; v.y = 0; v.z = -1; return v; }, forward(v: any) { v.x = 0; v.y = 0; v.z = -1; return v; } };

// the steed wears the body of public/horse/ (order 2.7), read here as the game reads it at its start
horseFromDisk();
const player = new Player(engine, W.physics, 'coat_blue', { tall: () => 0, water: (x, z) => W.water(x, z) });
const steed = new Steed(engine, (x, z) => W.ground(x, z));
player.steed = steed;
// as game.ts wires them
player.groundAt = (x, z) => W.zone.heightAt(x, z);
player.rideAt = (x, z) => rideSpot(W.surface, x, z);
let un: Unstuck;

/** Put the rider at (x, z), mounted or on foot, at rest (or at `speed`), facing and pushing (dx, dz), a new watch on him. */
function put(mode: 'mounted' | 'foot', x: number, z: number, dx: number, dz: number, speed = 0, sprint = false): void {
  const y = W.ground(x, z);
  const yaw = Math.atan2(dx, dz);
  const P = player as any;
  if (mode === 'foot' && player.mounted) player.dismount();
  if (mode === 'mounted' && !player.mounted) {
    // (not through mount(): these rides start exactly where they are put)
    player.mounted = true;
    player.body.setSize(RIDE_BODY.r, RIDE_BODY.h);
  }
  player.setUnderground(false);
  player.teleport(x, y + 0.05, z, yaw);
  for (const k of ['wedgeT', 'threadT', 'balkT', 'balkCd', 'brinkCd', 'coyote', 'dashT', 'slideHeld', 'slipT']) P[k] = 0;
  P.knock.set(0, 0, 0);
  player.setUnderground(false);
  player.stamina = player.maxStamina;
  player.alive = true;
  player.frozen = false;
  Object.assign(steed, { x, y, z, yaw, speed, yawRate: 0, air: 0, vy: 0, rearT: 0, stamina: steed.maxStamina, winded: false });
  // the reins taken up afresh: no gait held over from the ride before (order 2.5)
  steed.slack();
  P.slackT = 0;
  P.rimUsed = false;
  un = new Unstuck({ ground: (r) => (r ? W.room(r) : W.surface), terrain: (px, pz) => W.physics.terrainHeightAt(px, pz),
    home: () => { const h = campWake(); return { x: h.x, y: W.ground(h.x, h.z), z: h.z, room: '' }; } });
  input.moveX = dx;
  input.moveY = -dz;
  input.pressed.clear();
  input.down.clear();
  if (sprint) input.down.add('sprint');
}

/** One game frame, the watch fed as game.ts feeds it (camera yaw 0: pushX = moveX, pushZ = -moveY). */
function frame(): Rescue | null {
  W.physics.step(DT);
  player.update(DT, input, rig);
  const b = player.body;
  const r = un.update(DT, {
    x: player.pos.x, y: player.pos.y, z: player.pos.z, vx: player.vel.x, vy: player.vel.y, vz: player.vel.z,
    grounded: b.grounded, normalY: b.groundNormal.y, push: Math.min(1, Math.hypot(input.moveX, input.moveY)),
    room: player.room, collides: b.collides, pushX: input.moveX, pushZ: -input.moveY,
    jump: player.jumped, mounted: player.mounted,
  });
  if (player.mounted) steed.update(DT, false);
  input.pressed.clear();
  return r;
}

/** Frames until a rescue (returned) or `secs` pass (null). */
function ride(secs: number): Rescue | null {
  for (let i = 0; i < secs * 60; i++) {
    const r = frame();
    if (r) return r;
  }
  return null;
}

/** Level open ground with no solid within `clear` m, searched outward from the road in. */
function meadow(clear: number): { x: number; z: number } {
  const start = getPoi('start');
  for (let ring = 1; ring < 60; ring++) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const x = Math.round(start.x + Math.cos(a) * ring * 4);
      const z = Math.round(start.z + Math.sin(a) * ring * 4);
      if (Math.abs(x) > 230 || Math.abs(z) > 230 || W.water(x, z) > 0) continue;
      const y = W.ground(x, z);
      let ok = true;
      for (let d = 2; d <= clear && ok; d += 2) {
        for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) {
          const px = x + ux * d;
          const pz = z + uz * d;
          if (openAt(W.surface, px, pz).why !== 'open' || Math.abs(W.ground(px, pz) - y) > 0.08 * d + 0.2 || W.water(px, pz) > 0) ok = false;
        }
      }
      if (ok && !W.physics.overlapsBall(x, y + 1.5, z, clear, SURFACE_SOLIDS)) return { x, z };
    }
  }
  throw new Error('no meadow');
}

// ------------------------------------------------------------ 7.11: the gap

const M = meadow(14);
/** Two standing stones across his way (he rides +x from the meadow's middle), `gap` m between their faces, 8 m on. */
function stones(gap: number): { remove(): void; x: number } {
  const r = 0.5;
  const x = M.x + 8;
  const y = W.ground(x, M.z);
  const hs = [-1, 1].map((s) => W.physics.addStaticCylinder(x, y + 1, M.z + s * (gap / 2 + r), r, 1.6));
  return { x, remove: () => hs.forEach((h) => h.remove()) };
}

for (const gait of ['walk', 'canter', 'gallop'] as const) {
  test(`7.11: at a ${gait} he rides through a gap three metres wide`, () => {
    const st = stones(3);
    put('mounted', M.x, M.z, 1, 0, GAITS[gait], gait === 'gallop');
    if (gait === 'walk') input.moveX = 0.4;
    let refused = 0;
    let through = -1;
    for (let i = 0; i < 6 * 60 && through < 0; i++) {
      assert.equal(frame(), null, 'no rescue');
      if (player.refusing) refused++;
      if (player.pos.x > st.x + 3) through = i * DT;
    }
    st.remove();
    assert.ok(through >= 0, `through the gap (he got to x ${(player.pos.x - M.x).toFixed(1)} m of ${(st.x + 3 - M.x).toFixed(0)})`);
    assert.equal(refused, 0, 'he never held');
    assert.ok(Math.abs(player.pos.z - M.z) < 0.6, 'straight through');
  });

  // (arcade, V2-FINISH 6: he held before it, stopped, until 2026-12-15; now he goes round the pair, never between)
  test(`7.11: at a ${gait} a gap of 1.2 m is not taken: he goes round the stones, never between them nor into them`, () => {
    const st = stones(1.2);
    put('mounted', M.x, M.z, 1, 0, GAITS[gait], gait === 'gallop');
    if (gait === 'walk') input.moveX = 0.4;
    let past = -1, between = false, near = Infinity;
    for (let i = 0; i < 8 * 60 && past < 0; i++) {
      assert.equal(frame(), null, 'no rescue');
      if (Math.abs(player.pos.x - st.x) < 0.5 && Math.abs(player.pos.z - M.z) < 0.6) between = true;
      for (const s of [-1, 1]) near = Math.min(near, Math.hypot(player.pos.x - st.x, player.pos.z - (M.z + s * 1.1)) - 0.5 - RIDE_BODY.r);
      if (player.pos.x > st.x + 3) past = i * DT;
    }
    st.remove();
    console.log(`  # ${gait}: round the 1.2 m gap in ${past.toFixed(2)} s, his body at least ${near.toFixed(2)} m off the stones`);
    assert.ok(past >= 0, 'he went on past them');
    assert.ok(!between, 'not through the gap');
    assert.ok(near > -0.05, `his body never came into the stones (${near.toFixed(2)} m)`);
  });
}

// (arcade, V2-FINISH 6: met square on he was held off it, stopped, until 2026-12-15; now he turns along it)
test('7.11: a wall met square on, he turns along it and goes on, never into it; met aslant he turns along it', () => {
  const x = M.x + 8;
  const y = W.ground(x, M.z);
  const wall = W.physics.addStaticBox(x, y + 1, M.z, 0.3, 1.6, 7);
  put('mounted', M.x, M.z, 1, 0, GAITS.canter);
  let into = -Infinity, slow = 0;
  for (let i = 0; i < 3 * 60; i++) {
    const bx = player.pos.x, bz = player.pos.z;
    assert.equal(frame(), null);
    // (beside the wall's 14 m: round its end he goes on east)
    if (Math.abs(player.pos.z - M.z) < 7) into = Math.max(into, player.pos.x + RIDE_BODY.r - (x - 0.3));
    slow = Math.hypot(player.pos.x - bx, player.pos.z - bz) / DT < 1 ? slow + DT : 0;
    assert.ok(slow <= 0.5, 'never stood at it');
  }
  assert.ok(into < 0.05, `never into the wall (${into.toFixed(2)} m)`);
  assert.ok(Math.abs(player.pos.z - M.z) > 4, `he went along it (${(player.pos.z - M.z).toFixed(1)} m)`);
  // aslant: 40 degrees off the wall's line, he slides along it
  put('mounted', M.x, M.z, Math.cos(0.87), Math.sin(0.87), GAITS.canter);
  let beside = -Infinity;
  for (let i = 0; i < 4 * 60 && player.pos.z - M.z < 6.5; i++) {
    assert.equal(frame(), null);
    beside = Math.max(beside, player.pos.x);
  }
  wall.remove();
  assert.ok(player.pos.z - M.z > 5, `he went along the wall (${(player.pos.z - M.z).toFixed(1)} m)`);
  assert.ok(beside < x - 0.3 - RIDE_BODY.r + 0.05, 'and not through it');
});

test('7.11: a post met square on is no wall: he bears off round it and rides on', () => {
  // a bridge's end post (0.16 m), dead ahead and a little to each side of his line, at a walk and at a gallop
  const x = M.x + 8;
  const y = W.ground(x, M.z);
  for (const off of [0, 0.12, -0.25]) {
    for (const gait of ['walk', 'gallop'] as const) {
      const post = W.physics.addStaticCylinder(x, y + 1, M.z + off, 0.16, 2);
      put('mounted', M.x, M.z, 1, 0, GAITS[gait], gait === 'gallop');
      let past = -1;
      for (let i = 0; i < 8 * 60 && past < 0; i++) {
        assert.equal(frame(), null, 'no rescue');
        if (player.pos.x > x + 3) past = i * DT;
      }
      post.remove();
      assert.ok(past >= 0, `the post ${off} m off his line, at a ${gait}: past it (he got to ${(player.pos.x - M.x).toFixed(1)} m of 11)`);
    }
  }
});

test('7.11: his length turns with him: turned beside a wall, his chest and croup stay out of it', () => {
  const x = M.x + 6;
  const y = W.ground(x, M.z);
  const wall = W.physics.addStaticBox(x, y + 1, M.z, 0.3, 1.6, 7);
  // standing along the wall, his body's capsule 0.1 m off it, then asked to turn into it and away
  put('mounted', x - 0.3 - RIDE_BODY.r - 0.1, M.z, 0, 1, 0);
  let worst = 0;
  for (let i = 0; i < 6 * 60; i++) {
    const a = (i / 360) * Math.PI * 2;
    input.moveX = Math.sin(a) * 0.5;
    input.moveY = -Math.cos(a) * 0.5;
    assert.equal(frame(), null);
    if (i < 30) continue;
    for (const end of [0.8, -0.8]) {
      const ex = player.pos.x + Math.sin(steed.yaw) * end;
      // (beside the wall's 14 m: at the arcade pace his circle can take him round its end, where there is no wall)
      const ez = player.pos.z + Math.cos(steed.yaw) * end;
      if (Math.abs(ez - M.z) < 7 && player.pos.x < x - 0.3) worst = Math.max(worst, ex + 0.4 - (x - 0.3));
    }
  }
  wall.remove();
  assert.ok(worst < 0.25, `his ends were at most ${worst.toFixed(2)} m into the wall`);
});

// ------------------------------------------------------------ ground too steep to stand on

/** The y of the terrain's normal at (x, z); 1 where a ray finds none. */
function normalY(x: number, z: number): number {
  return W.physics.raycast(x, W.ground(x, z) + 1, z, 0, -1, 0, 3, GROUP.TERRAIN)?.ny ?? 1;
}

/**
 * A spot in the middle of a face too steep to stand on, near (cx, cz): steeper than the controller stands on
 * there, for two metres up its fall line and three down, with no solid near. (nx, nz) is the way down.
 */
function steepSpot(cx: number, cz: number): { x: number; z: number; nx: number; nz: number } {
  const lim = Math.cos(MAX_SLOPE) - 0.02;
  for (let r = 0; r < 30; r += 0.5) {
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const x = cx + Math.cos(a) * r;
      const z = cz + Math.sin(a) * r;
      const h = W.physics.raycast(x, W.ground(x, z) + 1, z, 0, -1, 0, 3, GROUP.TERRAIN);
      if (!h || h.ny > lim || h.ny < 0.35) continue;
      const l = Math.hypot(h.nx, h.nz);
      const nx = h.nx / l;
      const nz = h.nz / l;
      if ([-2, -1, 1, 2, 3].some((t) => normalY(x + nx * t, z + nz * t) > lim)) continue;
      if (W.physics.overlapsBall(x, h.y + 1, z, 5, SURFACE_SOLIDS)) continue;
      return { x, z, nx, nz };
    }
  }
  throw new Error(`no steep face near ${cx}, ${cz}`);
}

const S = steepSpot(170, -80);
for (const mode of ['mounted', 'foot'] as const) {
  for (const [name, k] of [['up the slope', -1], ['down the slope', 1], ['nowhere', 0]] as const) {
    test(`ground too steep to stand on: ${mode}, the stick held ${name}, he slides down it and is not rescued`, () => {
      put(mode, S.x, S.z, S.nx * k || 0.001, S.nz * k);
      if (k === 0) input.moveX = input.moveY = 0;
      const y0 = player.pos.y;
      let r: Rescue | null = null;
      let slid = false;
      for (let i = 0; i < 3 * 60 && !r; i++) {
        r = frame();
        slid ||= player.sliding;
      }
      assert.equal(r, null, `no rescue (${r?.kind})`);
      assert.ok(slid, 'he slid');
      assert.ok(y0 - player.pos.y > 0.5, `he went down (${(y0 - player.pos.y).toFixed(2)} m)`);
    });
  }

  test(`ground too steep to stand on: ${mode}, an enemy's body below him does not pin him there`, () => {
    put(mode, S.x, S.z, S.nx, S.nz);
    // a ghost's body (r 0.8, 2.5 m) right below him on the fall line, holding its place against him as he moves
    const ghost = W.physics.addActor(0.8, 2.5, { ghost: true });
    const y0 = player.pos.y;
    let r: Rescue | null = null;
    for (let i = 0; i < 3 * 60 && !r; i++) {
      const gx = player.pos.x + S.nx * 1.3;
      const gz = player.pos.z + S.nz * 1.3;
      ghost.setPosition(gx, W.ground(gx, gz), gz);
      r = frame();
    }
    ghost.remove();
    assert.equal(r, null, `no rescue (${r?.kind})`);
    assert.ok(y0 - player.pos.y > 0.5, `he went down past it (${(y0 - player.pos.y).toFixed(2)} m)`);
  });
}

test('ground too steep to stand on: a slide held by a trunk below slips round it (the snag at (-101, 47, -206))', () => {
  for (const [dx, dz] of [[0, -1], [-1, 0], [0, 1], [-0.7, -0.7], [-0.7, 0.7]]) {
    put('foot', -101.1, -205.8, dx, dz);
    const r = ride(4);
    assert.equal(r, null, `pushing (${dx}, ${dz}): no rescue (${r?.kind})`);
    assert.ok(Math.hypot(player.pos.x + 101.1, player.pos.z + 205.8) > 1, `pushing (${dx}, ${dz}): he left the spot`);
  }
});

test('ground too steep to stand on: a slide shut in between the slope and a trunk passes the trunk (the pocket at (-228, -158))', () => {
  // V1 left this spot only by jumping; walked into from the east it ended in the watch's rescue
  for (const [fx, fz] of [[-226, -155], [-227, -154], [-228, -158]]) {
    const l = Math.hypot(-228 - fx, -157.9 - fz) || 1;
    put('foot', fx, fz, (-228 - fx) / l, (-157.9 - fz) / l);
    const r = ride(6);
    assert.equal(r, null, `from (${fx}, ${fz}): no rescue (${r?.kind})`);
  }
  // and from rest in it, walking gets out
  put('foot', -228, -158, 1, 0);
  assert.equal(ride(4), null);
  assert.ok(Math.hypot(player.pos.x + 228, player.pos.z + 158) > 2, 'two metres off in four seconds');
});

test('the horse holds at a rise he cannot stand on instead of climbing onto it and sliding back', () => {
  // ridden up at the steep spot from below it: he stops on footing, and never slides
  const from = { x: S.x + S.nx * 9, z: S.z + S.nz * 9 };
  let tried = 0;
  for (const off of [-1.5, 0, 1.5]) {
    const sx = from.x - S.nz * off;
    const sz = from.z + S.nx * off;
    if (openAt(W.surface, sx, sz).why !== 'open') continue;
    tried++;
    put('mounted', sx, sz, -S.nx, -S.nz, 0);
    let slides = 0;
    for (let i = 0; i < 8 * 60; i++) {
      const r = frame();
      assert.equal(r, null, `no rescue (${r?.kind})`);
      if (player.sliding) slides++;
    }
    // (arcade, V2-FINISH 6: he held below it, stopped, until 2026-12-15, and slid under 30 frames; now he turns along
    // its foot and works across it, and a hoof on its steep edge slides him off it for a moment: 61 frames from one
    // of these places. Held under a quarter of the ride, the climb-and-slide-back this test was made for stays out)
    assert.ok(slides < 120, `from (${sx.toFixed(0)}, ${sz.toFixed(0)}): he slid for ${slides} frames of 480`);
  }
  assert.ok(tried > 0, 'a place to ride up from');
});

test('a rise he cannot stand on met aslant he goes across, along the slope (Gate 4, act3-saddle: the knoll at (-106, -66))', () => {
  // put at the knoll's foot and asked up it 16 and 45 degrees off its fall line, he stood dead with the reins held
  for (const [tx, tz] of [[-76, -96], [-106, -96]]) {
    const l = Math.hypot(tx + 106.1, tz + 65.8);
    put('mounted', -106.1, -65.8, (tx + 106.1) / l, (tz + 65.8) / l, 0);
    assert.equal(ride(4), null, 'no rescue');
    const went = Math.hypot(player.pos.x + 106.1, player.pos.z + 65.8);
    assert.ok(went > 6, `toward (${tx}, ${tz}) he went ${went.toFixed(1)} m in 4 s`);
  }
});

// ------------------------------------------------------------ trunks, and where he is mounted

test('a horse standing 4 cm inside a trunk rides out (the stuck scan\'s trap at (-48, -202))', () => {
  for (const [dx, dz] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    put('mounted', -48, -202, dx, dz);
    let out = -1;
    for (let i = 0; i < 4 * 60 && out < 0; i++) {
      assert.equal(frame(), null);
      if (Math.hypot(player.pos.x + 48, player.pos.z + 202) >= 2) out = i * DT;
    }
    assert.ok(out >= 0, `pushing (${dx}, ${dz}): two metres off in four seconds`);
  }
});

test('he is mounted where his body fits: not in the camp fire\'s log seat, where a wake stood him (the burial at (36, 1, 98))', () => {
  const wake = campWake();
  const at = { x: wake.x + 3, z: wake.z - 3 };
  assert.ok(!rideFits(W.surface, at.x, W.ground(at.x, at.z), at.z), 'three metres off the wake his body does not fit (the log seat)');
  const sp = rideSpot(W.surface, at.x, at.z)!;
  assert.ok(sp && rideFits(W.surface, sp.x, sp.y, sp.z) && Math.hypot(sp.x - at.x, sp.z - at.z) < 2, 'a spot beside it where he does');
  // mounted where the wake used to stand him, and ridden off each way: he is never inside anything
  for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1], [0.7, 0.7]]) {
    put('foot', wake.x, wake.z, dx, dz);
    Object.assign(steed, { x: at.x, y: W.ground(at.x, at.z), z: at.z, yaw: 0, speed: 0 });
    player.mount();
    un.reset();
    assert.ok(rideFits(W.surface, player.pos.x, W.ground(player.pos.x, player.pos.z), player.pos.z), 'mounted clear of the seat');
    const r = ride(5);
    assert.equal(r, null, `riding off (${dx}, ${dz}): no rescue (${r?.kind})`);
  }
});

// ------------------------------------------------------------ the snags

/** Where swarm runs were rescued on V1 and on main (docs/FEEL.md, "The swarm"; tools/gate/expected-red.json). */
const SNAGS: Array<[number, number]> = [
  [104, -96], [102, -94], [156, -80], [154, -81], [158, -81], [167, -81], [170, -80], [150, -75],
  [-101, -211], [-120, -212], [-125, -163], [-214, -108], [-214, -142], [-200, -140], [-209, -140], [-105, -185],
  [-228, -158],
];
for (const [cx, cz] of SNAGS) {
  test(`the snag at (${cx}, ${cz}): ridden and walked at from eight ways, nobody is rescued`, () => {
    let tries = 0;
    for (const mode of ['mounted', 'foot'] as const) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        const R = 8;
        const sx = cx + Math.sin(a) * R;
        const sz = cz - Math.cos(a) * R;
        if (openAt(W.surface, sx, sz).why !== 'open') continue;
        for (const sp of mode === 'mounted' ? [0, GAITS.gallop] : [0]) {
          tries++;
          put(mode, sx, sz, (cx - sx) / R, (cz - sz) / R, sp, sp > 0);
          const r = ride(6);
          assert.equal(r, null, `${mode} from (${sx.toFixed(0)}, ${sz.toFixed(0)}) at ${sp} m/s: ${r?.kind} at (${player.pos.x.toFixed(1)}, ${player.pos.y.toFixed(1)}, ${player.pos.z.toFixed(1)})`);
        }
      }
    }
    assert.ok(tries >= 4, `${tries} rides`);
  });
}

done();
