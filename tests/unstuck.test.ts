// The runtime unstuck facility with the real controller in the real world (docs/SAVES.md):
// buried, wedged, crease, out of bounds, fallen through, held under water, NaN, the last safe spot,
// and the Unstuck button. Run: node tests/unstuck.test.ts

import assert from 'node:assert/strict';
import { type CharacterBody, GROUP } from '../src/core/physics.ts';
import { CHASM, SURFACE_OUT } from '../src/play/dungeon-plan.ts';
import { isOpen, openAt } from '../src/play/safe-ground.ts';
import { type BodyState, BUTTON_AGAIN, HOLD, type Rescue, type SafeSpot, Unstuck, campWake } from '../src/play/unstuck.ts';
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
  until(u, 2, () => h.step(0, 0));
  h.b.remove();
  const safe = u.lastSafe!;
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

test('held under water with no way out -> nearest dry open ground', () => {
  const deep = deepWater(W, 2.2);
  const y = W.ground(deep.x, deep.z);
  const { r, t } = until(watch(), 6, () => state(deep.x, y, deep.z, { push: 1 }));
  assert.equal(r?.kind, 'water');
  assert.ok(Math.abs(t - HOLD.water) < 0.05);
  assert.ok(isOpen(W.surface, r!.x, r!.z) && W.water(r!.x, r!.z) <= 1);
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
  h.b.remove();
  const safe = u.lastSafe as SafeSpot | null;
  assert.ok(safe && Math.hypot(safe.x - camp.x, safe.z - camp.z) < 0.5, 'on the meadow');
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

done();
