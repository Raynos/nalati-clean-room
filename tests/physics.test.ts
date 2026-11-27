// Physics wrapper against the real zone terrain.
// Run: node tests/physics.test.ts

import assert from 'node:assert/strict';
import { type ActorCollider, type CharacterBody, GROUP, Physics } from '../src/core/physics.ts';
import { type Zone, getZone } from '../src/world/layout.ts';

const zone: Zone = getZone();
const ph = await Physics.create();
ph.addTerrain(zone);

let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

/** Deterministic PRNG so failures reproduce. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Frame loop with gravity, like the player controller will do. */
interface Sim {
  vy: number;
}
function frame(b: CharacterBody, s: Sim, vx: number, vz: number, dt: number): void {
  s.vy = b.grounded ? -1 : Math.max(-50, s.vy - 9.81 * dt);
  b.move(vx * dt, s.vy * dt, vz * dt);
}
function settle(b: CharacterBody, s: Sim, frames = 90): void {
  for (let i = 0; i < frames; i++) frame(b, s, 0, 0, 1 / 60);
}

/** A spot whose 2*r square neighbourhood is flat to within `maxSlope`. */
function flatSpot(r: number, maxSlope: number, skip = 0): { x: number; z: number; y: number } {
  for (let x = -200; x <= 200; x += 6) {
    for (let z = -200; z <= 200; z += 6) {
      let ok = true;
      for (let u = -r; u <= r && ok; u += 2) for (let v = -r; v <= r && ok; v += 2) if (zone.slopeAt(x + u, z + v) > maxSlope) ok = false;
      if (ok && skip-- <= 0) return { x, z, y: zone.heightAt(x, z) };
    }
  }
  throw new Error('no flat spot');
}

const flat = flatSpot(10, 0.06);
const flat2 = flatSpot(10, 0.06, 40);
console.log(`# flat test sites (${flat.x}, ${flat.z}) y=${flat.y.toFixed(2)} and (${flat2.x}, ${flat2.z})`);

// ---------------------------------------------------------------- terrain

test('terrain collider matches heightAt at 500 random points', () => {
  const r = rng(1);
  let maxExact = 0;
  let maxGentle = 0;
  let maxAll = 0;
  let sumAll = 0;
  for (let i = 0; i < 500; i++) {
    const x = -306 + r() * 612;
    const z = -306 + r() * 612;
    const hit = ph.raycast(x, 300, z, 0, -1, 0, 600, GROUP.TERRAIN);
    assert.ok(hit, `no terrain hit at ${x},${z}`);
    assert.equal(hit.group, GROUP.TERRAIN);
    const exact = Math.abs(hit.y - ph.terrainHeightAt(x, z));
    const bil = Math.abs(hit.y - zone.heightAt(x, z));
    maxExact = Math.max(maxExact, exact);
    maxAll = Math.max(maxAll, bil);
    sumAll += bil;
    if (zone.slopeAt(x, z) < 0.35) maxGentle = Math.max(maxGentle, bil);
  }
  console.log(`#   vs triangulated surface max ${maxExact.toFixed(5)} m; vs heightAt: gentle max ${maxGentle.toFixed(3)} m, all max ${maxAll.toFixed(3)} m, mean ${(sumAll / 500).toFixed(4)} m`);
  assert.ok(maxExact < 2e-3, `heightfield is not the zone grid (transposed/offset?): ${maxExact}`);
  assert.ok(maxGentle < 0.1, `gentle ground off by ${maxGentle}`);
  // orientation sanity at a strongly asymmetric spot: swapping x/z must not match
  let worstSwap = 0;
  for (let i = 0; i < 50; i++) {
    const x = -250 + r() * 500;
    const z = -250 + r() * 500;
    worstSwap = Math.max(worstSwap, Math.abs(zone.heightAt(x, z) - zone.heightAt(z, x)));
  }
  assert.ok(worstSwap > 5, 'zone too symmetric to detect transposition');
});

// ---------------------------------------------------------------- character

const body = ph.createCharacter({ radius: 0.35, height: 1.75 });
const sim: Sim = { vy: 0 };

test('character dropped above ground lands and reports grounded', () => {
  body.teleport(flat.x, flat.y + 5, flat.z);
  settle(body, sim, 120);
  assert.ok(body.grounded, 'not grounded');
  const g = zone.heightAt(flat.x, flat.z);
  assert.ok(Math.abs(body.position.y - g) < 0.08, `feet at ${body.position.y}, ground ${g}`);
  assert.ok(body.groundNormal.y > 0.99, `normal ${body.groundNormal.y}`);
});

test('walking 20 m across gentle ground follows the surface', () => {
  // pick a gentle but not flat stretch
  const r = rng(2);
  let sx = 0;
  let sz = 0;
  let found = false;
  for (let i = 0; i < 5000 && !found; i++) {
    sx = -200 + r() * 400;
    sz = -200 + r() * 400;
    let ok = true;
    let rise = 0;
    for (let t = 0; t <= 22; t += 1) {
      const s = zone.slopeAt(sx + t, sz);
      if (s > 0.3 || zone.waterDepthAt(sx + t, sz) > 0) ok = false;
      rise = Math.max(rise, Math.abs(zone.heightAt(sx + t, sz) - zone.heightAt(sx, sz)));
    }
    found = ok && rise > 1.5;
  }
  assert.ok(found, 'no gentle rolling stretch');
  body.teleport(sx, zone.heightAt(sx, sz) + 0.5, sz);
  settle(body, sim, 60);
  let maxDev = 0;
  for (let i = 0; i < 300; i++) {
    frame(body, sim, 4, 0, 1 / 60);
    maxDev = Math.max(maxDev, Math.abs(body.position.y - zone.heightAt(body.position.x, body.position.z)));
    assert.ok(body.grounded, `lost ground at step ${i}`);
  }
  const walked = body.position.x - sx;
  console.log(`#   walked ${walked.toFixed(2)} m, rise ${(body.position.y - zone.heightAt(sx, sz)).toFixed(2)} m, max |feet - heightAt| ${maxDev.toFixed(3)} m`);
  assert.ok(walked > 19.5, `only walked ${walked}`);
  console.log(`#   sideways drift ${(body.position.z - sz).toFixed(3)} m`);
  assert.ok(Math.abs(body.position.z - sz) < 0.05, 'drifted sideways');
  assert.ok(maxDev < 0.15, `feet left the surface by ${maxDev}`);
});

/** A run of terrain steeper than 1.1 rad for 10 m uphill. */
function steepRun(): { x: number; z: number; ux: number; uz: number } {
  for (let x = -240; x <= 240; x += 3) {
    for (let z = -240; z <= 240; z += 3) {
      const e = 1;
      const gx = zone.heightAt(x + e, z) - zone.heightAt(x - e, z);
      const gz = zone.heightAt(x, z + e) - zone.heightAt(x, z - e);
      const g = Math.hypot(gx, gz);
      if (g < 1e-3) continue;
      const ux = gx / g;
      const uz = gz / g;
      let ok = true;
      for (let t = -2; t <= 8 && ok; t += 0.5) if (zone.slopeAt(x + ux * t, z + uz * t) < 1.1) ok = false;
      if (ok) return { x, z, ux, uz };
    }
  }
  throw new Error('no steep run');
}

test('cannot climb a slope steeper than maxSlope (but can when the limit is raised)', () => {
  const s = steepRun();
  const climb = (): number => {
    body.teleport(s.x, zone.heightAt(s.x, s.z) + 0.3, s.z);
    settle(body, sim, 5);
    const y0 = zone.heightAt(s.x, s.z);
    for (let i = 0; i < 240; i++) frame(body, sim, s.ux * 4, s.uz * 4, 1 / 60);
    return body.position.y - y0;
  };
  const gain = climb();
  body.setOptions({ maxSlope: 1.45 });
  const gainRaised = climb();
  body.setOptions({ maxSlope: 0.9 });
  console.log(`#   slope ${zone.slopeAt(s.x, s.z).toFixed(2)} rad at (${s.x}, ${s.z}): height gain ${gain.toFixed(2)} m at maxSlope 0.9, ${gainRaised.toFixed(2)} m at 1.45`);
  assert.ok(gain < 0.5, `climbed ${gain} m up a too-steep slope`);
  assert.ok(gainRaised > 3, `with a raised limit it should climb, gained ${gainRaised}`);
});

test('climbs a 0.3 m box step, not a 0.6 m one', () => {
  const g = zone.heightAt(flat.x + 3, flat.z);
  const low = ph.addStaticBox(flat.x + 4, g + 0.3 - 1, flat.z, 1, 1, 1.5);
  body.teleport(flat.x, flat.y + 0.2, flat.z);
  settle(body, sim, 30);
  for (let i = 0; i < 90; i++) frame(body, sim, 3, 0, 1 / 60);
  const onTop = body.position.y - g;
  assert.ok(body.position.x > flat.x + 3.5, `blocked by the step at x=${body.position.x - flat.x}`);
  assert.ok(Math.abs(onTop - 0.3) < 0.08, `not standing on the step: ${onTop}`);
  low.remove();
  const high = ph.addStaticBox(flat.x + 4, g + 0.6 - 1, flat.z, 1, 1, 1.5);
  body.teleport(flat.x, flat.y + 0.2, flat.z);
  settle(body, sim, 30);
  for (let i = 0; i < 90; i++) frame(body, sim, 3, 0, 1 / 60);
  assert.ok(body.position.x < flat.x + 3 - 0.3, `walked through/onto a 0.6 m box: x=${body.position.x - flat.x}`);
  high.remove();
});

test('stopped by a static cylinder; slides around it when moving obliquely', () => {
  const cx = flat.x + 5;
  const cz = flat.z;
  const cyl = ph.addStaticCylinder(cx, zone.heightAt(cx, cz) + 3, cz, 0.5, 4, GROUP.STATIC, 'tree');
  body.teleport(flat.x, flat.y + 0.1, flat.z);
  settle(body, sim, 20);
  for (let i = 0; i < 120; i++) frame(body, sim, 4, 0, 1 / 60);
  const gap = cx - body.position.x;
  const radial = Math.hypot(gap, body.position.z - cz);
  console.log(`#   head-on: stopped ${gap.toFixed(3)} m short of the axis, ${radial.toFixed(3)} m radial (0.5 + 0.35 + skin)`);
  assert.ok(radial > 0.84 && radial < 0.9 && gap > 0.6, `head-on: not stopped at the trunk (gap ${gap}, radial ${radial})`);
  // oblique: aim slightly off-axis, should slide round and carry on past
  body.teleport(flat.x, flat.y + 0.1, flat.z + 0.3);
  settle(body, sim, 20);
  for (let i = 0; i < 150; i++) frame(body, sim, 4, 0.4, 1 / 60);
  assert.ok(body.position.x > cx + 1, `stuck on the trunk at x=${body.position.x - cx} past it`);
  cyl.remove();
});

test('stopped by an actor capsule and does not push it', () => {
  const wolf = ph.addActor(0.4, 1.0, { id: 'wolf' });
  const ax = flat.x + 5;
  const ay = zone.heightAt(ax, flat.z);
  wolf.setPosition(ax, ay, flat.z);
  ph.step(1 / 60);
  body.teleport(flat.x, flat.y + 0.1, flat.z);
  settle(body, sim, 20);
  for (let i = 0; i < 120; i++) frame(body, sim, 4, 0, 1 / 60);
  const gap = ax - body.position.x;
  const radial = Math.hypot(gap, body.position.z - flat.z);
  assert.ok(radial > 0.74 && radial < 0.8 && gap > 0.5, `not stopped at the actor (gap ${gap}, radial ${radial})`);
  const hit = ph.raycast(ax - 3, ay + 0.5, flat.z, 1, 0, 0, 10, GROUP.ACTOR);
  assert.ok(hit && Math.abs(hit.x - (ax - 0.4)) < 0.01, 'actor was moved');
  wolf.remove();
});

test('galloping at 16 m/s with 50 ms frames never falls through the terrain', () => {
  body.setSize(0.6, 2.2);
  const r = rng(3);
  let worst = Infinity;
  let travelled = 0;
  let frames = 0;
  const lifts0 = body.lifts;
  for (let run = 0; run < 6; run++) {
    const a = r() * Math.PI * 2;
    const ux = Math.cos(a);
    const uz = Math.sin(a);
    const sx = -ux * 150;
    const sz = -uz * 150;
    body.teleport(sx, zone.heightAt(sx, sz) + 1, sz);
    settle(body, sim, 30);
    const start = body.position.clone();
    for (let i = 0; i < 375; i++) {
      // 375 * 0.05 s * 16 m/s = 300 m of intended travel
      frame(body, sim, ux * 16, uz * 16, 0.05);
      frames++;
      const p = body.position;
      const under = p.y - ph.terrainHeightAt(p.x, p.z);
      worst = Math.min(worst, under);
      assert.ok(under > -0.06, `fell through at run ${run} frame ${i}: ${under}`);
    }
    travelled += Math.hypot(body.position.x - start.x, body.position.z - start.z);
  }
  console.log(`#   ${frames} frames, ${travelled.toFixed(0)} m covered of 1800 m intended, lowest feet-surface ${worst.toFixed(3)} m, safety lifts ${body.lifts - lifts0}`);
  body.setSize(0.35, 1.75);
});

test('safety net lifts a body found under the heightfield back onto the ground', () => {
  const lifts0 = body.lifts;
  body.teleport(flat.x, flat.y - 3, flat.z);
  body.move(0.1, 0, 0);
  assert.equal(body.lifts, lifts0 + 1);
  assert.ok(body.grounded && body.position.y >= ph.terrainHeightAt(body.position.x, body.position.z), 'not lifted');
  assert.ok(Math.abs(body.position.y - zone.heightAt(body.position.x, body.position.z)) < 0.05, 'not lifted onto heightAt');
  settle(body, sim, 10);
  assert.equal(body.lifts, lifts0 + 1, 'kept sinking after the lift');
});

test('setMask without TERRAIN stands on a DUNGEON trimesh 8 m under the terrain', () => {
  const x0 = flat2.x;
  const z0 = flat2.z;
  const fy = zone.heightAt(x0, z0) - 8;
  const s = 10;
  const verts = new Float32Array([x0 - s, fy, z0 - s, x0 + s, fy, z0 - s, x0 + s, fy, z0 + s, x0 - s, fy, z0 + s]);
  const idx = new Uint32Array([0, 2, 1, 0, 3, 2]);
  const floor = ph.addStaticTrimesh(verts, idx, GROUP.DUNGEON, 'barrow');
  body.setMask(GROUP.STATIC | GROUP.ACTOR | GROUP.DUNGEON);
  const lifts0 = body.lifts;
  body.teleport(x0, fy + 2, z0);
  settle(body, sim, 120);
  assert.ok(body.grounded, 'not grounded on the dungeon floor');
  assert.ok(Math.abs(body.position.y - fy) < 0.05, `feet ${body.position.y} vs floor ${fy}`);
  for (let i = 0; i < 120; i++) frame(body, sim, 3, 0, 1 / 60);
  assert.ok(Math.abs(body.position.y - fy) < 0.05 && body.position.x > x0 + 5.5, 'did not walk along the floor');
  assert.equal(body.lifts, lifts0, 'safety net fired under ground with TERRAIN masked out');
  // back to the surface world
  body.setMask(GROUP.TERRAIN | GROUP.STATIC | GROUP.ACTOR | GROUP.DUNGEON);
  body.teleport(flat.x, flat.y + 1, flat.z);
  settle(body, sim, 60);
  assert.ok(body.grounded && Math.abs(body.position.y - flat.y) < 0.08, 'did not return to the surface');
  floor.remove();
});

// ---------------------------------------------------------------- queries

test('raycast returns the actor user, same frame after step and lazily without it', () => {
  const user = { id: 'bandit' };
  const a = ph.addActor(0.4, 1.8, user);
  const x = flat.x + 10;
  const y = zone.heightAt(x, flat.z);
  a.setPosition(x, y, flat.z);
  ph.step(1 / 60);
  const hit = ph.raycast(x - 5, y + 1, flat.z, 1, 0, 0, 20);
  assert.ok(hit && hit.user === user && hit.group === GROUP.ACTOR, 'actor not hit');
  assert.ok(Math.abs(hit.dist - 4.6) < 0.01 && hit.nx < -0.99, `dist ${hit.dist} n ${hit.nx}`);
  // move it this frame, then query
  a.setPosition(x, y, flat.z + 3);
  ph.step(1 / 60);
  assert.equal(ph.raycast(x - 5, y + 1, flat.z, 1, 0, 0, 20, GROUP.ACTOR), null);
  const moved = ph.raycast(x - 5, y + 1, flat.z + 3, 1, 0, 0, 20);
  assert.ok(moved && moved.user === user, 'moved actor not seen after step');
  a.setPosition(x, y, flat.z + 6); // no step: the wrapper flushes lazily
  const lazy = ph.raycast(x - 5, y + 1, flat.z + 6, 1, 0, 0, 20);
  assert.ok(lazy && lazy.user === user, 'moved actor not seen without step');
  a.user = 'renamed';
  assert.equal(ph.raycast(x - 5, y + 1, flat.z + 6, 1, 0, 0, 20)?.user, 'renamed');
  let seen = 0;
  ph.overlapSphere(x, y + 1, flat.z + 6, 0.5, GROUP.ACTOR, (u) => {
    if (u === 'renamed') seen++;
  });
  assert.equal(seen, 1);
  a.setEnabled(false);
  assert.equal(ph.raycast(x - 5, y + 1, flat.z + 6, 1, 0, 0, 20, GROUP.ACTOR), null);
  a.remove();
  // the default mask skips the player
  const p = body.position;
  assert.ok(ph.raycast(p.x - 3, p.y + 1, p.z, 1, 0, 0, 5)?.group !== GROUP.PLAYER);
  assert.equal(ph.raycast(p.x - 3, p.y + 1, p.z, 1, 0, 0, 5, GROUP.PLAYER)?.user, body);
});

test('sphereCast stops short of a wall', () => {
  const wx = flat.x + 10;
  const y = zone.heightAt(wx, flat.z) + 1.5;
  const wall = ph.addStaticBox(wx, y, flat.z, 0.25, 2, 3);
  const d = ph.sphereCast(wx - 8, y, flat.z, 1, 0, 0, 0.3, 20);
  assert.ok(Math.abs(d - (8 - 0.25 - 0.3)) < 0.02, `sphere stopped at ${d}`);
  assert.equal(ph.sphereCast(wx - 8, y, flat.z, -1, 0, 0, 0.3, 5), 5);
  wall.remove();
  assert.equal(ph.sphereCast(wx - 8, y, flat.z, 1, 0, 0, 0.3, 20), 20);
});

test('removing and disabling statics works; triggers are sensors', () => {
  const x = flat.x - 6;
  const y = zone.heightAt(x, flat.z) + 1;
  const before = ph.stats().colliders;
  const rock = ph.addStaticBall(x, y, flat.z, 0.8, GROUP.STATIC, 'rock');
  const cap = ph.addStaticCapsule(x, y, flat.z + 4, x, y + 3, flat.z + 4, 0.3, GROUP.STATIC, 'post');
  const trig = ph.addStaticBox(x, y, flat.z + 8, 1, 1, 1, 0.5, GROUP.TRIGGER, 'gate');
  assert.equal(ph.stats().colliders, before + 3);
  const ray = () => ph.raycast(x, y + 10, flat.z, 0, -1, 0, 20, GROUP.STATIC);
  assert.equal(ray()?.user, 'rock');
  rock.setEnabled(false);
  assert.equal(ray(), null);
  rock.setEnabled(true);
  assert.equal(ray()?.user, 'rock');
  assert.equal(ph.raycast(x - 3, y + 2, flat.z + 4, 1, 0, 0, 6, GROUP.STATIC)?.user, 'post');
  // triggers: invisible to default queries, visible when asked for
  assert.ok(ph.raycast(x, y + 10, flat.z + 8, 0, -1, 0, 20)?.user !== 'gate');
  assert.equal(ph.raycast(x, y + 10, flat.z + 8, 0, -1, 0, 20, GROUP.TRIGGER)?.user, 'gate');
  rock.remove();
  rock.remove(); // idempotent
  assert.equal(ray(), null);
  cap.remove();
  trig.remove();
  assert.equal(ph.stats().colliders, before);
});

// ---------------------------------------------------------------- scale & timing

test('2000 statics + 60 actors: creation cost and per-call timing', () => {
  const r = rng(9);
  const handles = [];
  const t0 = performance.now();
  for (let i = 0; i < 2000; i++) {
    const x = -240 + r() * 480;
    const z = -240 + r() * 480;
    if (Math.abs(x - flat.x) < 15 && Math.abs(z - flat.z) < 15) continue;
    const y = zone.heightAt(x, z);
    if (i % 3 === 0) handles.push(ph.addStaticBall(x, y, z, 0.6 + r(), GROUP.STATIC, i));
    else handles.push(ph.addStaticCylinder(x, y + 4, z, 0.35, 4, GROUP.STATIC, i));
  }
  const tCreate = performance.now() - t0;
  const actors: ActorCollider[] = [];
  for (let i = 0; i < 60; i++) actors.push(ph.addActor(0.4, 1.6, i));
  const placeActors = (t: number): void => {
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 + t;
      const x = flat.x + Math.cos(a) * 40;
      const z = flat.z + Math.sin(a) * 40;
      actors[i].setPosition(x, zone.heightAt(x, z), z);
    }
  };
  placeActors(0);
  const t1 = performance.now();
  ph.step(1 / 60);
  const tFirstStep = performance.now() - t1;

  // per-frame cost: move 60 actors + step
  const N = 200;
  const t2 = performance.now();
  for (let f = 0; f < N; f++) {
    placeActors(f * 0.01);
    ph.step(1 / 60);
  }
  const tStep = (performance.now() - t2) / N;

  body.teleport(flat.x, flat.y + 0.1, flat.z);
  settle(body, sim, 30);
  const M = 2000;
  const t3 = performance.now();
  for (let i = 0; i < M; i++) frame(body, sim, Math.cos(i * 0.01) * 5, Math.sin(i * 0.01) * 5, 1 / 60);
  const tMove = (performance.now() - t3) / M;

  const R = 5000;
  let hits = 0;
  const t4 = performance.now();
  for (let i = 0; i < R; i++) {
    const a = i * 0.37;
    if (ph.raycast(flat.x, flat.y + 1.5, flat.z, Math.cos(a), -0.05, Math.sin(a), 60)) hits++;
  }
  const tRay = (performance.now() - t4) / R;
  const t5 = performance.now();
  for (let i = 0; i < R; i++) ph.sphereCast(flat.x, flat.y + 1.5, flat.z, Math.cos(i), 0.2, Math.sin(i), 0.2, 6);
  const tSphere = (performance.now() - t5) / R;

  const st = ph.stats();
  console.log(`#   ${st.colliders} colliders, ${st.bodies} bodies; created ${handles.length} statics in ${tCreate.toFixed(1)} ms; first step ${tFirstStep.toFixed(1)} ms`);
  console.log(`# timing: move ${(tMove * 1000).toFixed(1)} us, raycast ${(tRay * 1000).toFixed(1)} us (${hits}/${R} hit), sphereCast ${(tSphere * 1000).toFixed(1)} us, 60 actors + step ${(tStep * 1000).toFixed(0)} us per frame`);
  assert.ok(tCreate < 500, `statics too slow to create: ${tCreate} ms`);
  for (const h of handles) h.remove();
  for (const a of actors) a.remove();
});

test('character remove cleans up', () => {
  const before = ph.stats().colliders;
  body.remove();
  body.remove();
  assert.equal(ph.stats().colliders, before - 1);
});

console.log(`\n${passed} physics tests passed`);
