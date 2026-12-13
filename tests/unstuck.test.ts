// The runtime unstuck facility with the real controller in the real world (docs/SAVES.md):
// buried, wedged, crease, out of bounds, fallen through, deep water swum (no rescue), NaN, the last safe spot,
// and the Unstuck button. Run: node tests/unstuck.test.ts

import assert from 'node:assert/strict';
import { type CharacterBody, GROUP } from '../src/core/physics.ts';
import { CHASM, SURFACE_OUT } from '../src/play/dungeon-plan.ts';
import { NO_PROGRESS } from '../src/core/unstuck.ts';
import { RACE_ROUTES, KOKPAR_FIELD } from '../src/play/riding.ts';
import { buriedAt, isOpen, openAt, stepDownAt } from '../src/play/safe-ground.ts';
import { type BodyState, BUTTON_AGAIN, HOLD, type Rescue, type SafeSpot, Unstuck, campWake, leaveRide } from '../src/play/unstuck.ts';
import { HALF } from '../src/world/layout.ts';
import { buildWorld, deepWater, done, test } from './world-fixture.ts';

const W = await buildWorld('high');
const ALL = GROUP.TERRAIN | GROUP.STATIC | GROUP.TRUNK | GROUP.EDGE | GROUP.ACTOR | GROUP.DUNGEON;
const DT = 1 / 60;

function watch(home = campWake(), room = ''): Unstuck {
  return new Unstuck({
    ground: (r) => (r ? W.room(r) : W.surface),
    terrain: (x, z) => W.physics.terrainHeightAt(x, z),
    home: () => ({ x: home.x, y: W.ground(home.x, home.z), z: home.z, room }),
  });
}

function state(x: number, y: number, z: number, o: Partial<BodyState> = {}): BodyState {
  return { x, y, z, vx: 0, vy: 0, vz: 0, grounded: true, normalY: 1, push: 0, room: '', collides: ALL, ...o };
}

/** Run frames until the watch answers (or `secs` pass). */
function until(u: Unstuck, secs: number, frame: (i: number) => BodyState): { r: Rescue | null; t: number } {
  for (let i = 0; i < secs * 60; i++) {
    const r = u.update(DT, frame(i));
    if (r) return { r, t: (i + 1) * DT };
  }
  return { r: null, t: secs };
}

/** The player's foot controller, minus the animation: stick in, gravity, move. */
function body(x: number, z: number, y = W.ground(x, z) + 0.1): { b: CharacterBody; step(dx: number, dz: number): BodyState } {
  const b = W.physics.createCharacter({ radius: 0.32, height: 1.76, stepHeight: 0.4, maxSlope: 0.95, snap: 0.45 });
  b.teleport(x, y, z);
  let vy = 0;
  return {
    b,
    step(dx: number, dz: number): BodyState {
      vy -= 22 * DT;
      if (b.grounded && vy < 0) vy = -3;
      b.move(dx * 5.9 * DT, vy * DT, dz * 5.9 * DT);
      return state(b.position.x, b.position.y, b.position.z, { vy, grounded: b.grounded, normalY: b.groundNormal.y, push: Math.hypot(dx, dz), collides: b.collides });
    },
  };
}

// a flat open meadow by the camp, and a boulder
const camp = campWake();
const rock = W.flora.placed.find((p) => p.kind === 'rock' && p.r > 0.9 && p.r < 1.3 && Math.abs(p.x) < 230 && Math.abs(p.z) < 230 && W.zone.slopeAt(p.x, p.z) < 0.3)!;
assert.ok(rock, 'a boulder on gentle ground');

test('no false alarms: standing, walking and running about the camp meadow for 20 s', () => {
  const u = watch();
  const h = body(camp.x, camp.z);
  const { r } = until(u, 20, (i) => {
    const a = i / 200;
    return i < 120 ? h.step(0, 0) : h.step(Math.sin(a) * 0.9, Math.cos(a) * 0.9);
  });
  assert.equal(r, null, r ? r.kind : '');
  assert.ok(u.lastSafe, 'a last safe spot was recorded');
  assert.ok(isOpen(W.surface, u.lastSafe!.x, u.lastSafe!.z));
  h.b.remove();
});

test('buried: a body inside a boulder is put on open ground within half a second', () => {
  const u = watch();
  const h = body(rock.x, rock.z);
  const { r, t } = until(u, 3, () => h.step(0, 0));
  assert.ok(r, 'rescued');
  assert.equal(r!.kind, 'buried');
  assert.ok(t <= HOLD.buried + 0.1, `after ${t.toFixed(2)} s`);
  assert.ok(isOpen(W.surface, r!.x, r!.z));
  assert.ok(Math.hypot(r!.x - rock.x, r!.z - rock.z) < rock.r + 3, 'beside the rock');
  h.b.remove();
});

test('buried and pushing: every boulder ends with the rider out of it within 1 s (walked out, or put out)', () => {
  const S = GROUP.STATIC | GROUP.TRUNK | GROUP.EDGE | GROUP.DUNGEON;
  let put = 0;
  let walked = 0;
  const rocks = W.flora.placed.filter((p) => p.kind === 'rock' && p.r > 0.5 && Math.abs(p.x) < 240 && Math.abs(p.z) < 240);
  for (const b of rocks) {
    for (const [dx, dz] of [[1, 0], [0, -1]]) {
      const u = watch();
      const h = body(b.x, b.z);
      const { r } = until(u, 1, () => h.step(dx, dz));
      const p = h.b.position;
      if (r) {
        put++;
        assert.ok(isOpen(W.surface, r.x, r.z), `${r.kind} rescue onto open ground`);
      } else {
        walked++;
        assert.ok(!W.physics.overlapsCapsule(p.x, p.y + 0.05, p.z, 0.27, 1.66, S), `free of the rock at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`);
      }
      h.b.remove();
    }
  }
  console.log(`# ${rocks.length} boulders x 2 pushes: ${walked} walked out, ${put} put out`);
});

test('a horse threading trees (trunks left out of its mask) is not "buried" in a trunk', () => {
  const tree = W.flora.placed.find((p) => p.kind !== 'rock' && Math.abs(p.x) < 230 && Math.abs(p.z) < 230)!;
  const u = watch();
  const y = W.ground(tree.x, tree.z);
  const { r } = until(u, 1, () => state(tree.x, y, tree.z, { collides: ALL & ~GROUP.TRUNK, push: 1, vx: 3 }));
  assert.equal(r, null);
  const { r: r2 } = until(watch(), 1, () => state(tree.x, y, tree.z, { collides: ALL }));
  assert.equal(r2?.kind, 'buried', 'with trunks in the mask it is');
});

test('wedged: pushing the stick, not moving, no ground under the feet -> nearest open ground', () => {
  const u = watch();
  const y = W.ground(camp.x, camp.z) + 0.4;
  const { r, t } = until(u, 2, () => state(camp.x, y, camp.z, { grounded: false, push: 1, vy: -3 }));
  assert.equal(r?.kind, 'wedged');
  assert.ok(t <= HOLD.wedged + 0.05);
  assert.ok(isOpen(W.surface, r!.x, r!.z));
});

test('wedged on ground too steep to stand on counts too; on walkable ground against a wall it does not', () => {
  const y = W.ground(camp.x, camp.z);
  assert.equal(until(watch(), 2, () => state(camp.x, y, camp.z, { grounded: true, normalY: 0.3, push: 1 })).r?.kind, 'wedged');
  assert.equal(until(watch(), 2, () => state(camp.x, y, camp.z, { grounded: true, normalY: 1, push: 1 })).r, null, 'leaning on a wall is not stuck');
});

test('crease / V-notch: not standing and not falling, stick or none -> nearest open ground', () => {
  const y = W.ground(camp.x, camp.z) + 0.3;
  const { r, t } = until(watch(), 2, () => state(camp.x, y, camp.z, { grounded: false, push: 0 }));
  assert.equal(r?.kind, 'crease');
  assert.ok(t >= HOLD.crease - 0.05 && t <= HOLD.crease + 0.05);
  // a real jump is not a crease
  const u = watch();
  const h = body(camp.x, camp.z);
  for (let i = 0; i < 30; i++) h.step(0, 0);
  let vy = 7.2;
  let hit: Rescue | null = null;
  for (let i = 0; i < 90 && !hit; i++) {
    vy -= 22 * DT;
    h.b.move(0, vy * DT, 0);
    if (h.b.grounded && vy < 0) vy = -3;
    hit = u.update(DT, state(h.b.position.x, h.b.position.y, h.b.position.z, { grounded: h.b.grounded, vy }));
  }
  assert.equal(hit, null, 'a jump in place');
  h.b.remove();
});

test('out of the world bounds -> the last safe spot, else the respawn', () => {
  const u = watch();
  const h = body(camp.x, camp.z);
  // a spot is kept as safe once he walks off it
  until(u, 2, (i) => (i < 60 ? h.step(0.5, 0) : h.step(0, 0)));
  h.b.remove();
  const safe = u.lastSafe!;
  assert.ok(safe, 'walked off a spot: it is kept');
  const r = u.update(DT, state(HALF + 6, 10, 0));
  assert.equal(r?.kind, 'bounds');
  assert.deepEqual([r!.x, r!.z], [safe.x, safe.z]);
  const r2 = watch(SURFACE_OUT).update(DT, state(0, 10, -HALF - 6));
  assert.equal(r2?.kind, 'bounds');
  assert.ok(Math.hypot(r2!.x - SURFACE_OUT.x, r2!.z - SURFACE_OUT.z) < 1, 'no safe spot yet: the respawn');
});

test('fallen through the ground (or below the kill floor) -> last safe spot, else respawn', () => {
  const g = W.physics.terrainHeightAt(camp.x + 20, camp.z);
  const r = watch().update(DT, state(camp.x + 20, g - 3, camp.z, { grounded: false, vy: -20 }));
  assert.equal(r?.kind, 'fell');
  assert.ok(isOpen(W.surface, r!.x, r!.z));
  assert.equal(watch().update(DT, state(0, -200, 0))?.kind, 'fell');
  // feet on the terrain is not a fall (the check reads the heightfield, not the bridge deck, so wading under the bridge is fine)
  assert.equal(watch().update(DT, state(camp.x, W.physics.terrainHeightAt(camp.x, camp.z), camp.z)), null);
  // the barrow lies under the terrain: there only its own floor counts
  assert.equal(watch().update(DT, state(CHASM.respawn.x, CHASM.respawn.y, CHASM.respawn.z, { room: 'chasm' })), null);
});

test('deep water is swum, not rescued (V2-BUILD 7.17): afloat and still, or pushing, or wading across, no rescue comes', () => {
  const deep = deepWater(W, 2.2);
  const y = W.ground(deep.x, deep.z);
  // afloat at the line where the water is at his chest, ungrounded, still: neither a crease nor held under water
  const line = y + W.water(deep.x, deep.z) - 1.3;
  assert.equal(until(watch(), 10, () => state(deep.x, line, deep.z, { grounded: false, swimming: true })).r, null);
  assert.equal(until(watch(), 10, () => state(deep.x, line, deep.z, { grounded: false, swimming: true, push: 1, pushX: 1, pushZ: 0 })).r, null);
  // V1's case, a body on the bed under the water, is no longer one the watch answers: the body swims instead
  assert.equal(until(watch(), 6, () => state(deep.x, y, deep.z, { push: 1 })).r, null);
  // wading across, still making way: left alone
  let i = 0;
  assert.equal(until(watch(), 4, () => state(deep.x + (i++) * 0.05, y, deep.z, { push: 1 })).r, null);
});

test('NaN position or velocity -> the respawn', () => {
  for (const s of [state(Number.NaN, 0, 0), state(0, 0, 0, { vy: Number.POSITIVE_INFINITY })]) {
    const r = watch().update(DT, s);
    assert.equal(r?.kind, 'nan');
    assert.ok(Math.hypot(r!.x - camp.x, r!.z - camp.z) < 1.5);
  }
});

test('the last safe spot is only open ground: never on a boulder, buried, in a crease or in deep water', () => {
  const u = watch();
  const top = rock.y + rock.r * 1.2;
  // standing on top of the boulder, grounded on it
  until(u, 3, () => state(rock.x, top, rock.z));
  assert.equal(u.lastSafe, null, 'not on the rock');
  until(u, 0.6, () => state(camp.x, W.ground(camp.x, camp.z) + 0.3, camp.z, { grounded: false, vy: -1 + Math.random() }));
  assert.equal(u.lastSafe, null, 'not in the air');
  const h = body(camp.x, camp.z);
  until(u, 1.5, () => h.step(0, 0));
  assert.equal(u.lastSafe, null, 'standing still: the spot is pending, not yet kept (a trap is never walked off)');
  until(u, 1.5, () => h.step(0.3, 0));
  h.b.remove();
  const safe = u.lastSafe as SafeSpot | null;
  assert.ok(safe && Math.hypot(safe.x - camp.x, safe.z - camp.z) < 3, 'on the meadow, walked off');
  assert.ok(isOpen(W.surface, safe.x, safe.z));
});

test('the Unstuck button: nearest open ground (moved even when already free); twice within 5 s: home', () => {
  const u = watch();
  const r1 = u.button({ x: rock.x, z: rock.z, room: '' });
  assert.equal(r1.kind, 'button');
  assert.ok(isOpen(W.surface, r1.x, r1.z));
  u.clock += BUTTON_AGAIN + 1;
  const free = { x: camp.x + 12, z: camp.z };
  assert.ok(isOpen(W.surface, free.x, free.z));
  const r2 = u.button({ ...free, room: '' });
  assert.ok(Math.hypot(r2.x - free.x, r2.z - free.z) >= 1.9, 'a free rider is still moved');
  u.clock += 1;
  const r3 = u.button({ ...free, room: '' });
  assert.equal(r3.kind, 'home');
  assert.ok(Math.hypot(r3.x - camp.x, r3.z - camp.z) < 1.5, 'back at the fire');
});

test('the Unstuck button in the barrow finds the room\'s own open floor', () => {
  const u = watch(SURFACE_OUT);
  const r = u.button({ x: CHASM.respawn.x, z: CHASM.respawn.z, room: 'chasm' });
  assert.equal(r.kind, 'button');
  assert.equal(r.room, 'chasm');
  assert.equal(openAt(W.room('chasm'), r.x, r.z).why, 'open');
});

// ---------------------------------------------------------------- round two: what no geometric test sees

/** The foot controller with the stick in world space and a jump, as game.ts feeds the watch. */
function foot(x: number, z: number, y = W.ground(x, z) + 0.1): { b: CharacterBody; step(dx: number, dz: number, jump?: boolean): BodyState } {
  const b = W.physics.createCharacter({ radius: 0.32, height: 1.76, stepHeight: 0.4, maxSlope: 0.95, snap: 0.45 });
  b.teleport(x, y, z);
  let vy = 0;
  return {
    b,
    step(dx: number, dz: number, jump = false): BodyState {
      if (jump && b.grounded) vy = 7.2;
      vy -= 22 * DT;
      if (b.grounded && vy < 0) vy = -3;
      b.move(dx * 5.9 * DT, vy * DT, dz * 5.9 * DT);
      return state(b.position.x, b.position.y, b.position.z, { vy, grounded: b.grounded, normalY: b.groundNormal.y, push: Math.hypot(dx, dz), pushX: dx, pushZ: dz, jump, collides: b.collides });
    },
  };
}

/** A flat open clearing near the camp: every spot within `r` m is open and level. */
function clearing(r: number): { x: number; z: number } {
  for (let d = 10; d < 120; d += 3) for (let a = 0; a < 6.28; a += 0.4) {
    const x = camp.x + Math.cos(a) * d, z = camp.z + Math.sin(a) * d;
    let ok = true;
    for (let dx = -r; dx <= r && ok; dx += 1) for (let dz = -r; dz <= r && ok; dz += 1) {
      if (!isOpen(W.surface, x + dx, z + dz) || Math.abs(W.ground(x + dx, z + dz) - W.ground(x, z)) > 0.4) ok = false;
    }
    if (ok) return { x, z };
  }
  throw new Error('no clearing');
}
const C = clearing(7);
const GY = W.ground(C.x, C.z);

/** A ring of thin posts round (x, z) that holds the body: no overlap, footing under it, so no geometric check sees it. */
function cage(x: number, z: number, lid = false): Array<{ remove(): void }> {
  const hs: Array<{ remove(): void }> = [];
  const y = W.ground(x, z);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    hs.push(W.physics.addStaticCylinder(x + Math.cos(a) * 0.43, y + 1.5, z + Math.sin(a) * 0.43, 0.05, 1.6));
  }
  if (lid) hs.push(W.physics.addStaticBox(x, y + 0.1 + 1.76 + 0.06 + 0.1, z, 0.6, 0.1, 0.6));
  return hs;
}

test('no-progress: a post cage no geometric check sees is freed when the stick swings back (one way, then the other)', () => {
  const hs = cage(C.x, C.z);
  assert.equal(openAt(W.surface, C.x, C.z).why, 'open', 'the cage spot reads as open ground');
  const u = watch();
  const h = foot(C.x, C.z);
  const { r, t } = until(u, 6, (i) => (i < 45 ? h.step(1, 0) : h.step(-1, 0)));
  h.b.remove();
  for (const c of hs) c.remove();
  assert.ok(r, 'freed');
  assert.equal(r!.kind, 'trapped');
  assert.ok(t >= NO_PROGRESS.hold && t < NO_PROGRESS.hold + 0.6, `after ${t.toFixed(2)} s`);
  assert.ok(Math.hypot(r!.x - C.x, r!.z - C.z) > 0.5, 'out of the cage');
  assert.ok(isOpen(W.surface, r!.x, r!.z));
  assert.equal(u.lastSafe, null, 'the cage spot was never kept as safe');
});

test('no-progress: under a lid, dead jumps one way are a wall; the push back frees him', () => {
  const hs = cage(C.x, C.z, true);
  const u = watch();
  const h = foot(C.x, C.z);
  const one = until(u, 3, (i) => h.step(0, 1, i % 30 === 0));
  assert.equal(one.r, null, 'a dead jump alone is never a trap');
  const { r } = until(u, 3, (i) => h.step(0, -1, i % 30 === 0));
  h.b.remove();
  for (const c of hs) c.remove();
  assert.equal(r?.kind, 'trapped');
});

test('no-progress: a trap is never written as the save\'s place (suspect)', () => {
  const hs = cage(C.x, C.z);
  const u = watch();
  const h = foot(C.x, C.z);
  until(u, 0.6, () => h.step(1, 0));
  assert.ok(u.suspect, 'pushed and still: suspect');
  h.b.remove();
  for (const c of hs) c.remove();
});

/** Push for `secs` with `stick(i)`; returns the rescue (if any) and the farthest the body got from where it began. */
function push(x: number, z: number, secs: number, stick: (i: number) => [number, number, boolean?]): { r: Rescue | null; far: number } {
  const u = watch();
  const h = foot(x, z);
  let far = 0;
  const { r } = until(u, secs, (i) => {
    const [dx, dz, j] = stick(i);
    const s = h.step(dx, dz, j);
    far = Math.max(far, Math.hypot(s.x - x, s.z - z));
    return s;
  });
  h.b.remove();
  return { r, far };
}

test('no-progress: 10 s into a wall, into a corner both ways, and jumping at a wall never moves him', () => {
  // a wall 3 m tall along x, its face 0.4 m north of the rider; another along z, 0.4 m east (a corner)
  const wall = W.physics.addStaticBox(C.x, GY + 1.5, C.z + 0.4 + 0.32 + 0.2, 5, 1.5, 0.2);
  const side = W.physics.addStaticBox(C.x + 0.4 + 0.32 + 0.2, GY + 1.5, C.z, 0.2, 1.5, 5);
  try {
    const a = push(C.x, C.z, 10, () => [0, 1]);
    assert.equal(a.r, null, `into the wall: ${a.r?.kind}`);
    const b = push(C.x, C.z, 10, (i) => (i % 120 < 60 ? [0.707, 0.707] : i % 240 < 120 ? [0, 1] : [1, 0]));
    assert.equal(b.r, null, `into the corner, both ways: ${b.r?.kind}`);
    const c = push(C.x, C.z, 10, (i) => [0, 1, i % 40 === 0]);
    assert.equal(c.r, null, `jumping at the wall: ${c.r?.kind}`);
    // and a walk along the wall and away from it is never a trap either
    const d = push(C.x, C.z, 6, (i) => (i < 120 ? [0, 1] : i < 240 ? [-1, 0] : [0, -1]));
    assert.equal(d.r, null, `along and away: ${d.r?.kind}`);
  } finally {
    wall.remove();
    side.remove();
  }
});

test('rescues never cross a wall: buried in a walled yard with no open ground inside, he goes home, not over the wall', () => {
  // a solid block filling a yard, and a wall round it a hand's width off
  const block = W.physics.addStaticBox(C.x, GY + 1.5, C.z, 2, 1.5, 2);
  const walls = [
    W.physics.addStaticBox(C.x, GY + 2, C.z + 2.4, 2.6, 2, 0.3), W.physics.addStaticBox(C.x, GY + 2, C.z - 2.4, 2.6, 2, 0.3),
    W.physics.addStaticBox(C.x + 2.4, GY + 2, C.z, 0.3, 2, 2.6), W.physics.addStaticBox(C.x - 2.4, GY + 2, C.z, 0.3, 2, 2.6),
  ];
  try {
    const u = watch();
    const { r } = until(u, 2, () => state(C.x, GY, C.z));
    assert.equal(r?.kind, 'buried');
    assert.ok(Math.hypot(r!.x - camp.x, r!.z - camp.z) < 1.5, `home, not over the wall (${(r!.x - C.x).toFixed(1)}, ${(r!.z - C.z).toFixed(1)})`);
    // the button too
    const b = watch().button({ x: C.x, y: GY, z: C.z, room: '' });
    assert.equal(b.kind, 'home', 'the button never sends him over the wall');
  } finally {
    block.remove();
    for (const w of walls) w.remove();
  }
  // with the wall gone the nearest open ground beside the block is fine
  const block2 = W.physics.addStaticBox(C.x, GY + 1.5, C.z, 2, 1.5, 2);
  const { r } = until(watch(), 2, () => state(C.x, GY, C.z));
  block2.remove();
  assert.equal(r?.kind, 'buried');
  assert.ok(Math.hypot(r!.x - C.x, r!.z - C.z) < 4, 'beside the block');
});

test('the inside test: a body wholly inside a closed trimesh (Rapier sees only its surface) is buried', () => {
  // a 4 m closed cube as a trimesh round the rider
  const h = 2, cx = C.x, cy = GY + 1.9, cz = C.z;
  const v: number[] = [];
  for (const [x, y, z] of [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) v.push(cx + x * h, cy + y * h, cz + z * h);
  const t = [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 3, 2, 6, 3, 6, 7, 0, 3, 7, 0, 7, 4, 1, 5, 6, 1, 6, 2];
  const m = W.physics.addStaticTrimesh(new Float32Array(v), new Uint32Array(t));
  try {
    assert.equal(W.physics.overlapsCapsule(C.x, GY + 0.1, C.z, 0.27, 1.71, GROUP.STATIC), false, 'the capsule test alone reads it as open');
    assert.equal(openAt(W.surface, C.x, C.z).why, 'buried');
    const { r } = until(watch(), 2, () => state(C.x, GY, C.z));
    assert.equal(r?.kind, 'buried');
    assert.ok(Math.hypot(r!.x - C.x, r!.z - C.z) > 2, 'out of the mesh');
  } finally {
    m.remove();
  }
});

test('feet sunk under the land (a capsule never sees a heightfield): buried, freed within half a second', () => {
  const y = W.physics.terrainHeightAt(C.x, C.z) - 0.5;
  assert.ok(buriedAt(W.surface, C.x, y, C.z, W.surface.solids));
  const { r, t } = until(watch(), 2, () => state(C.x, y, C.z));
  assert.equal(r?.kind, 'buried');
  assert.ok(t <= HOLD.buried + 0.1);
  assert.ok(isOpen(W.surface, r!.x, r!.z));
});

test('the bronc ride: Unstuck mid-ride clears bronc, so the stuck watch is on again (riding.test.ts drives the ride)', () => {
  let released = 0;
  const player = { bronc: true };
  leaveRide(player, { releaseBronc: () => (released++, true) });
  assert.equal(player.bronc, false, 'bronc cleared: game.ts watches again (its gate is !player.bronc)');
  assert.equal(released, 1);
  leaveRide(player, { releaseBronc: () => (released++, true) });
  assert.equal(released, 1, 'not on a ride: nothing to release');
});

test('stepping down from the saddle lands on open ground he can reach, never in the boulder beside the horse', () => {
  let n = 0;
  for (const b of W.flora.placed.filter((p) => p.kind === 'rock' && p.r > 0.8 && Math.abs(p.x) < 230 && Math.abs(p.z) < 230).slice(0, 60)) {
    // the horse stands beside the rock, the near side steps into it
    const hx = b.x + b.r + 0.9, hz = b.z;
    if (!isOpen(W.surface, hx, hz)) continue;
    const to = stepDownAt(W.surface, hx - 1.25, hz, { x: hx, z: hz });
    assert.ok(to, 'somewhere to step');
    assert.ok(isOpen(W.surface, to!.x, to!.z), 'open');
    n++;
  }
  assert.ok(n > 10, `${n} rocks`);
});

test('every race start and the kokpar line-up (where placeRider teleports) is open ground', () => {
  for (const [id, r] of Object.entries(RACE_ROUTES)) assert.equal(openAt(W.surface, r.start.x, r.start.z).why, 'open', id);
  assert.equal(openAt(W.surface, KOKPAR_FIELD.x - 14, KOKPAR_FIELD.z).why, 'open', 'kokpar');
});

done();
