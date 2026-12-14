// The world stamp and the open-ground checks a loaded save goes through, against the real world
// (docs/SAVES.md). Run: node tests/world-save.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import { GROUP } from '../src/core/physics.ts';
import { landNear, landTiles, packLand, unpackLand } from '../src/core/world-stamp.ts';
import { SHIPPED_LANDS } from '../src/game/shipped-lands.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { createLogic } from '../src/game/logic.ts';
import { readWhere } from '../src/game/saves.ts';
import { BURST_PLAYER, CHASM, ENTRY, SURFACE_OUT, VAULT_LANDING } from '../src/play/dungeon-plan.ts';
import { BUTTS, BUTT_Y, NPC_SPOTS } from '../src/play/placements.ts';
import { isOpen, nearestOpen, openAt, placeToSave, resumeAt } from '../src/play/safe-ground.ts';
import { campWake } from '../src/play/unstuck.ts';
import { getPoi } from '../src/world/layout.ts';
import { MemStorage, buildWorld, deepWater, done, test } from './world-fixture.ts';

const high = await buildWorld('high');
const stamp = high.physics.stamp();

test('the stamp is 16 hex digits', () => {
  assert.ok(/^[0-9a-f]{16}$/.test(stamp), stamp);
});
const again = await buildWorld('high');
test('a second build of the same world has the same stamp', () => {
  assert.equal(again.physics.stamp(), stamp);
});

test('the rider and the mobs are not the world: making and moving them leaves the stamp alone', () => {
  const ph = again.physics;
  const body = ph.createCharacter({ radius: 0.32, height: 1.76 });
  body.teleport(10, high.ground(10, 10) + 0.1, 10);
  body.move(0.5, -0.1, 0.2);
  const wolf = ph.addActor(0.5, 1.2);
  wolf.setPosition(30, high.ground(30, 30), 30);
  assert.equal(ph.stamp(), stamp);
  body.remove();
  wolf.remove();
});

test('the stamp changes when a static collider is added, moved or switched off', () => {
  const ph = again.physics;
  const rock = ph.addStaticBall(20, high.ground(20, 40), 40, 1);
  const added = ph.stamp();
  assert.ok(added !== stamp, 'a boulder added');
  rock.remove();
  assert.equal(ph.stamp(), stamp, 'removed: back to the same world');
  const moved = ph.addStaticBall(20.5, high.ground(20, 40), 40, 1);
  assert.ok(ph.stamp() !== added && ph.stamp() !== stamp, 'the boulder 0.5 m over');
  moved.remove();
  // the gold door is a progress switch: this is why the stamp is taken before the save is applied
  again.barrow.setGoldOpen(true, true);
  assert.ok(ph.stamp() !== stamp);
  again.barrow.setGoldOpen(false, true);
  assert.equal(ph.stamp(), stamp);
});

const low = await buildWorld('low');
const medium = await buildWorld('medium');
test('the graphics tier sets tree density, so each tier is its own world; the core stamp (no flora) is the same at every tier', () => {
  assert.ok(low.physics.stamp() !== stamp);
  const core = high.physics.stamp(undefined, true);
  assert.equal(low.physics.stamp(undefined, true), core, 'low');
  assert.equal(medium.physics.stamp(undefined, true), core, 'medium');
  assert.ok(core !== stamp, 'the full stamp holds the flora');
  // the core still sees the land and every non-flora solid move
  const w = high.physics.addStaticBox(0, 50, 0, 1, 1, 1);
  assert.ok(high.physics.stamp(undefined, true) !== core);
  w.remove();
  assert.equal(high.physics.stamp(undefined, true), core);
});

test('a graphics tier change keeps the save\'s place: every open spot of the high forest loads onto open ground near it in the medium and low forests, none at the camp fire', () => {
  const s = new MemStorage();
  const q = { phase: () => 'day' as const, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => false };
  const at = createLogic(new Emitter<GameEvents>(), q, s, { world: stamp, core: high.physics.stamp(undefined, true) });
  at.reset();
  at.setBlob('where', { x: 12, z: 34, yaw: 0, hour: 10, hp: 90 });
  at.save();
  const lo = createLogic(new Emitter<GameEvents>(), q, s, { world: low.physics.stamp(), core: low.physics.stamp(undefined, true) });
  assert.ok(lo.load());
  assert.ok(!lo.sameWorld && lo.samePlace, 'another forest, the same land: the place is kept');
  assert.deepEqual(readWhere(lo.getBlob('where')), { x: 12, z: 34, yaw: 0, hour: 10, hp: 90, mounted: false });
  // every 4 m of the map: open in the high forest -> resumeAt in the other forests
  let open = 0, kept = 0, moved = 0, home = 0;
  for (let x = -248; x <= 248; x += 4) for (let z = -248; z <= 248; z += 4) {
    if (!isOpen(high.surface, x, z)) continue;
    open++;
    for (const w of [medium, low]) {
      const to = resumeAt(w.surface, { x, z }, campWake());
      assert.ok(isOpen(w.surface, to.x, to.z));
      if (to.from === 'saved') kept++;
      else if (to.from === 'nearest') {
        moved++;
        assert.ok(Math.hypot(to.x - x, to.z - z) < 3, `a buried spot moves out from under the tree, not far (${x}, ${z})`);
      } else home++;
    }
  }
  console.log(`# ${open} open high-forest spots x 2 tiers: ${kept} kept, ${moved} moved beside a tree or rock, ${home} home`);
  assert.equal(home, 0);
});

// ---------------------------------------------------------------- designed spots

const SURFACE_SPOTS: Array<[string, { x: number; z: number }]> = [
  ['road in (start)', getPoi('start')], ['camp fire wake', campWake()], ['outside the barrow', SURFACE_OUT], ['the burst throw', BURST_PLAYER],
];
const BARROW_SPOTS: Array<[string, { x: number; z: number; room: string | null }]> = [
  ['barrow entry', ENTRY], ['chasm respawn', CHASM.respawn], ['vault landing', VAULT_LANDING],
];

test('every designed respawn and checkpoint is open ground in this world, at every graphics tier', () => {
  for (const w of [high, low]) {
    for (const [name, p] of SURFACE_SPOTS) {
      const o = openAt(w.surface, p.x, p.z);
      assert.equal(o.why, 'open', `${name} (${p.x}, ${p.z}): ${o.why}`);
    }
    for (const [name, p] of BARROW_SPOTS) {
      assert.ok(p.room, `${name} is in a room`);
      const o = openAt(w.room(p.room), p.x, p.z);
      assert.equal(o.why, 'open', `${name} in ${p.room}: ${o.why}`);
    }
  }
});

test('every designed spot is open at the EXACT height it is teleported to', () => {
  // the barrow's spots carry their own y (director travel and the respawns teleport to it): it is the room's floor
  for (const w of [high, low]) {
    for (const [name, p] of BARROW_SPOTS) {
      const sp = p as { x: number; y: number; z: number; room: string };
      const o = openAt(w.room(sp.room), sp.x, sp.z);
      assert.equal(o.why, 'open', name);
      assert.ok(Math.abs(o.y - sp.y) < 0.02, `${name}: teleported to y ${sp.y}, floor ${o.y.toFixed(3)}`);
    }
    // on the surface game.ts settles every teleport on the ground's own height (deck or land); the stand there is open
    for (const [name, p] of SURFACE_SPOTS) {
      const o = openAt(w.surface, p.x, p.z);
      assert.equal(o.y, w.ground(p.x, p.z), name);
      assert.equal(w.physics.overlapsCapsule(p.x, o.y + 0.1, p.z, 0.32, 1.76, w.surface.solids), false, `${name}: the full body stands free at y + 0.1`);
    }
  }
});

test('every NPC spot has open ground within 3 m (where a quest sends the rider to talk)', () => {
  for (const [id, s] of Object.entries(NPC_SPOTS)) assert.ok(nearestOpen(high.surface, s.x, s.z, 3), id);
});

// ---------------------------------------------------------------- loading a save

const boulders = high.flora.placed.filter((p) => p.kind === 'rock' && p.r > 0.6 && Math.abs(p.x) < 240 && Math.abs(p.z) < 240);

test('a save whose place is inside a boulder loads onto open ground beside it (home when on a cliff)', () => {
  assert.ok(boulders.length > 50);
  let near = 0;
  for (const b of boulders) {
    assert.equal(openAt(high.surface, b.x, b.z).why, 'buried', 'the saved spot is inside the rock');
    const to = resumeAt(high.surface, { x: b.x, z: b.z }, campWake());
    assert.ok(isOpen(high.surface, to.x, to.z), 'always onto open ground');
    if (to.from === 'nearest') {
      near++;
      assert.ok(Math.hypot(to.x - b.x, to.z - b.z) <= 10.01, 'beside the rock, not across the map');
    } else assert.equal(nearestOpen(high.surface, b.x, b.z, 10), null, 'home only when nothing within 10 m is open');
  }
  assert.ok(near >= boulders.length * 0.95, `${near} / ${boulders.length} beside the rock`);
});

test('a save inside a prop (tent, cart, stone) loads onto open ground', () => {
  let n = 0;
  for (const c of high.props.colliders) {
    if (c.kind === 'mesh' || Math.abs(c.x) > 240 || Math.abs(c.z) > 240) continue;
    if (openAt(high.surface, c.x, c.z).why !== 'buried') continue;
    n++;
    const to = resumeAt(high.surface, { x: c.x, z: c.z }, campWake());
    assert.ok(isOpen(high.surface, to.x, to.z), `${c.kind} at ${c.x}, ${c.z}`);
  }
  assert.ok(n > 20, `${n} props tested`);
});

test('a save in deep water, off the map or NaN never puts the rider there', () => {
  const deep = deepWater(high, 2);
  const a = resumeAt(high.surface, deep, campWake());
  assert.ok(isOpen(high.surface, a.x, a.z) && high.water(a.x, a.z) <= 1);
  const home = campWake();
  for (const bad of [{ x: 400, z: 0 }, { x: Number.NaN, z: 3 }]) {
    const b = resumeAt(high.surface, bad, home);
    assert.equal(b.from, 'home');
    assert.ok(isOpen(high.surface, b.x, b.z));
  }
});

test('a save written in another world keeps its progress and wakes the rider at the camp fire', () => {
  const s = new MemStorage();
  const bus = new Emitter<GameEvents>();
  const q = { phase: () => 'day' as const, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => false };
  const old = createLogic(bus, q, s, { world: low.physics.stamp() });
  old.reset();
  old.debugStep();
  old.setBlob('where', { x: 12, z: 34, yaw: 0, hour: 10, hp: 90 });
  old.save();
  const now = createLogic(new Emitter<GameEvents>(), q, s, { world: stamp });
  assert.ok(now.load());
  assert.equal(now.sameWorld, false);
  const to = resumeAt(high.surface, readWhere(now.getBlob('where')), campWake());
  assert.equal(to.from, 'home');
  assert.ok(Math.hypot(to.x - campWake().x, to.z - campWake().z) < 1);
});

// ---- a world that changed: the solids, not the land (docs/SAVES.md)
const land = high.physics.landTiles()!;
const landHere = (x: number, z: number): string => landNear(land, x, z);
const coreNow = high.physics.stamp(undefined, true);

test('the land tiles the game hashes are the ones tools/saves/land-table.ts reads off a build\'s heightfield', () => {
  const ph = high.physics as unknown as { world: { colliders: { forEach(f: (c: { handle: number; translation(): { x: number; z: number }; heightfieldScale(): { x: number; z: number }; heightfieldNCols(): number; heightfieldHeights(): Float32Array }) => void): void } }; entries: Map<number, { group: number }> };
  let line = '';
  ph.world.colliders.forEach((c) => {
    if (!((ph.entries.get(c.handle)?.group ?? 0) & GROUP.TERRAIN)) return;
    const t = c.translation(), s = c.heightfieldScale(), m = c.heightfieldNCols() + 1;
    line = packLand(landTiles({ heights: c.heightfieldHeights(), m, minX: t.x - s.x / 2, minZ: t.z - s.z / 2, cell: s.x / (m - 1) }));
  });
  assert.equal(line, packLand(land));
  assert.deepEqual(unpackLand(line), land);
  assert.equal(landNear(low.physics.landTiles()!, 12, 34), landHere(12, 34), 'the land is the same at every tier');
});

test('a save whose stamps both differ but whose land is the same keeps its place: inside a solid that is new there, it wakes on open ground beside it', () => {
  const q = { phase: () => 'day' as const, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => false };
  let nudged = 0;
  for (const b of BUTTS) {
    const s = new MemStorage();
    // written in a world without this butt: other stamps, and the land it stood on
    const old = createLogic(new Emitter<GameEvents>(), q, s, { world: 'another world', core: 'another core', land: landHere });
    old.reset();
    old.debugStep();
    old.setBlob('where', { x: b.x, z: b.z, yaw: 0.5, hour: 10, hp: 90, land: landHere(b.x, b.z) });
    old.save();
    const now = createLogic(new Emitter<GameEvents>(), q, s, { world: stamp, core: coreNow, land: landHere });
    assert.ok(now.load());
    assert.ok(!now.sameWorld && now.samePlace, 'the solids changed, the land did not: the place is kept');
    const to = resumeAt(high.surface, readWhere(now.getBlob('where')), campWake());
    assert.ok(to.from !== 'home', `a butt at (${b.x}, ${b.z}) sends no one home`);
    assert.ok(isOpen(high.surface, to.x, to.z));
    assert.ok(Math.hypot(to.x - b.x, to.z - b.z) <= 10);
    if (to.from === 'nearest') nudged++;
  }
  assert.ok(nudged > 0, 'standing where a butt now is, he is put beside it');
});

test('a save whose land round it changed goes home; one far from the change keeps its place', () => {
  const q = { phase: () => 'day' as const, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => false };
  // the land as it was: one tile (the one under (-15, 170)) raised since
  const was = { ...land, hashes: land.hashes.slice() };
  const span = land.cell * 31;
  const tile = Math.floor((-15 - land.minX) / span) * land.nt + Math.floor((170 - land.minZ) / span);
  was.hashes[tile] ^= 1;
  const load = (x: number, z: number): boolean => {
    const s = new MemStorage();
    const old = createLogic(new Emitter<GameEvents>(), q, s, { world: 'another world', core: 'another core' });
    old.reset();
    old.setBlob('where', { x, z, yaw: 0, hour: 10, hp: 90, land: landNear(was, x, z) });
    old.save();
    const now = createLogic(new Emitter<GameEvents>(), q, s, { world: stamp, core: coreNow, land: landHere });
    assert.ok(now.load());
    return now.samePlace && readWhere(now.getBlob('where')) !== null;
  };
  assert.equal(load(-15, 170), false, 'on the raised land: home');
  assert.equal(load(12, 34), true, 'far from it: kept');
  // a save with no land of its own, from no shipped build: home, as before
  const s = new MemStorage();
  const old = createLogic(new Emitter<GameEvents>(), q, s, { world: 'another world', core: 'unknown core' });
  old.reset();
  old.setBlob('where', { x: 12, z: 34, yaw: 0, hour: 10, hp: 90 });
  old.save();
  const now = createLogic(new Emitter<GameEvents>(), q, s, { world: stamp, core: coreNow, land: landHere });
  assert.ok(now.load());
  assert.equal(now.samePlace, false);
  assert.equal(readWhere(now.getBlob('where')), null);
});

test('a save ship 0 or ship 1 wrote (no land of its own) keeps its place wherever the land round it is the ship\'s', () => {
  const q = { phase: () => 'day' as const, playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => false };
  const SHIP = '8c4c6fc570500334'; // their core stamp (56de194, 9613381)
  const ship = unpackLand(SHIPPED_LANDS[SHIP])!;
  assert.ok(ship, 'the shipped line reads');
  let open = 0, kept = 0, home = 0, wrong = 0;
  for (let x = -248; x <= 248; x += 8) for (let z = -248; z <= 248; z += 8) {
    if (!isOpen(high.surface, x, z)) continue;
    open++;
    const s = new MemStorage();
    // exactly what a ship-1 save holds: its stamps, a place with no land
    s.setItem('nalati.save.v2', JSON.stringify({ v: 2, world: 'eb9634bc0942ed4b', core: SHIP, savedAt: 0, state: { blobs: { where: { x, z, yaw: 0, hour: 10, hp: 90 } } } }));
    const now = createLogic(new Emitter<GameEvents>(), q, s, { world: stamp, core: coreNow, land: landHere });
    assert.ok(now.load());
    const keep = landNear(ship, x, z) === landHere(x, z);
    if (now.samePlace !== keep) wrong++;
    if (now.samePlace) {
      kept++;
      const to = resumeAt(high.surface, readWhere(now.getBlob('where')), campWake());
      assert.ok(to.from !== 'home' && Math.hypot(to.x - x, to.z - z) <= 10);
    } else home++;
  }
  console.log(`# ${open} open spots saved by ship 1: ${kept} keep their place, ${home} home (the land round them changed)`);
  assert.equal(wrong, 0);
  assert.ok(kept >= open * 0.9, 'most of the map is the land ship 1 had');
});

test('save() never writes a buried spot: on top of a boulder or inside it, the last safe spot is written', () => {
  const safe = { x: SURFACE_OUT.x, y: high.ground(SURFACE_OUT.x, SURFACE_OUT.z), z: SURFACE_OUT.z };
  for (const b of boulders.slice(0, 30)) {
    const top = { x: b.x, y: b.y + b.r * 1.2, z: b.z };
    const w = placeToSave(high.surface, top, safe, campWake());
    assert.ok(isOpen(high.surface, w.x, w.z), 'written spot is open');
    assert.deepEqual(w, { x: safe.x, z: safe.z }, 'standing on the rock: the last safe spot');
    const w2 = placeToSave(high.surface, { x: b.x, y: high.ground(b.x, b.z), z: b.z }, null, campWake());
    assert.ok(isOpen(high.surface, w2.x, w2.z), 'inside it, no safe spot: home, and open');
  }
  const flat = campWake();
  const here = { x: flat.x + 1, y: high.ground(flat.x + 1, flat.z), z: flat.z };
  assert.deepEqual(placeToSave(high.surface, here, null, campWake()), { x: here.x, z: here.z }, 'open ground is written as it is');
});

test('the archery butts are part of the solid world', () => {
  // Director.targets puts the butts where play/solids.ts builds their colliders (WorldViews only draws them)
  for (const b of BUTTS) {
    let hit = 0;
    high.physics.overlapSphere(b.x, high.ground(b.x, b.z) + BUTT_Y, b.z, 0.1, GROUP.STATIC, () => hit++);
    assert.ok(hit > 0, `butt at ${b.x}, ${b.z}`);
  }
});

done();
