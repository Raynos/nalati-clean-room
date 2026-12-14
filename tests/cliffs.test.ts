// The cliffs and the scree (src/world/cliffs.ts; the graphics bible 5.13): the Veil's wall is covered, the cave
// behind the fall stays open, no wall comes down on a way you can walk, every wall faces out of its hill, the
// scree lies on ground it can rest on, and the counts stay inside what the load budget was measured with.
// Run: node tests/cliffs.test.ts

import assert from 'node:assert/strict';
import * as THREE from 'three';
import { bedDip, cliffPlaces, inSheet, screePlaces, steepBand, talusPlaces, wallClear } from '../src/world/cliffs.ts';
import { getPoi, getZone, nearCorner, nearLedgeTrack, nearPad, skyRideDist } from '../src/world/layout.ts';
import { buildWater } from '../src/world/water.ts';
import { done, test } from './world-fixture.ts';

const zone = getZone();
// the world's own keep-out (src/world/world.ts)
const keepOut = (x: number, z: number): boolean => zone.roadDistAt(x, z) < 5 || nearPad(x, z, 2) || nearLedgeTrack(x, z, 5.5) || skyRideDist(x, z) < 5 || nearCorner(x, z, 2);
const water = buildWater(zone);
const fall = { top: water.fallTop, foot: water.fallFoot };
const walls = cliffPlaces(zone, keepOut, fall);
const scree = screePlaces(zone, keepOut, walls);
const grad = (x: number, z: number): [number, number] => [(zone.heightAt(x + 1, z) - zone.heightAt(x - 1, z)) / 2, (zone.heightAt(x, z + 1) - zone.heightAt(x, z - 1)) / 2];
const o = new THREE.Vector3();
const q = new THREE.Quaternion();
const s = new THREE.Vector3();

test('the Veil\'s wall is covered: walls stand either side of the fall and above the cave', () => {
  const t = water.fallTop;
  const near = walls.filter((p) => Math.hypot(p.x - t.x, p.z - t.z) < 14);
  assert.ok(near.length >= 8, `walls within 14 m of the lip: ${near.length}`);
});

test('the cave behind the Veil stays open, and no wall comes down on walkable ground that is a way', () => {
  // (the placement's own test, on every wall it kept: src/world/cliffs.ts wallClear)
  for (const p of walls) assert.ok(wallClear(zone, p.m, keepOut), `wall at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  // and by hand at the cave: no wall's front within its reach
  const cave = getPoi('veil_cave');
  const caveY = zone.heightAt(cave.x, cave.z);
  for (const p of walls) {
    for (const tx of [-4, -3, -2, -1, 0, 1, 2, 3, 4]) {
      for (const ty of [0, 0.6, 1.2, 1.8, 2.4]) {
        const v = new THREE.Vector3(tx, ty, 0.5).applyMatrix4(p.m);
        if (v.y < caveY + 3) assert.ok(Math.hypot(v.x - cave.x, v.z - cave.z) >= cave.r, `wall at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} reaches into the cave`);
      }
    }
  }
});

test('every wall faces out of its hill, on a face over 52 degrees, in a steep band that rises 18 m: a cliff, not a bank on a hill; a bank of 7 m takes the outcrops only', () => {
  let crops = 0;
  for (const p of walls) {
    // (3b: kinds 0 and 1 are the cliffs' walls, 2 and 3 the hills' outcrops)
    const band = steepBand(zone, p.x, p.z);
    assert.ok(band >= (p.kind >= 2 ? 7 : 18), `${p.kind >= 2 ? 'outcrop' : 'wall'} at ${p.x}, ${p.z} on a bank of ${band.toFixed(1)} m`);
    if (band < 18) assert.ok(p.kind >= 2, `wall at ${p.x}, ${p.z} on a bank`);
    if (p.kind >= 2) crops++;
    const [gx, gz] = grad(p.x, p.z);
    assert.ok(Math.hypot(gx, gz) >= 1.3, `wall at ${p.x}, ${p.z} on a slope of ${Math.hypot(gx, gz).toFixed(2)}`);
    p.m.decompose(o, q, s);
    const f = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    assert.ok(f.x * -gx + f.z * -gz > 0, `wall at ${p.x}, ${p.z} faces into its hill`);
  }
  // (measured: 599 outcrops of 1,316; the camp's east hill and the Wolf Meadows' bank are theirs)
  assert.ok(crops > 350 && crops < walls.length * 0.6, `outcrops: ${crops} of ${walls.length}`);
});

test('the walls stand as jointed rock does: near plumb with level beds, and most as their nearest neighbour stands', () => {
  const at = walls.map((p) => {
    p.m.decompose(o, q, s);
    const f = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    const a = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    // (off plumb: the face's pitch; the beds' dip: the wall's own x axis off level, less what its kind was built with)
    assert.ok(Math.asin(f.y) < 0.16, `wall at ${p.x}, ${p.z} leans ${Math.asin(f.y).toFixed(2)} rad back`);
    assert.ok(Math.abs(Math.asin(a.y) + Math.atan([0.05, -0.07, 0, 0.04][p.kind]) - bedDip(p.x, p.z)) < 0.01, `wall at ${p.x}, ${p.z}: its beds dip ${Math.asin(a.y).toFixed(3)}`);
    return { p, y: o.y, yaw: Math.atan2(f.x, f.z) };
  });
  let pairs = 0;
  let alike = 0;
  for (const w of at) {
    let best: (typeof at)[number] | null = null;
    let bd = 9;
    for (const v of at) {
      const d = Math.hypot(v.p.x - w.p.x, v.p.z - w.p.z, v.y - w.y);
      if (v !== w && d < bd) {
        bd = d;
        best = v;
      }
    }
    if (!best) continue;
    pairs++;
    if (Math.abs(Math.atan2(Math.sin(best.yaw - w.yaw), Math.cos(best.yaw - w.yaw))) < 0.02) alike++;
  }
  // (measured: 620 of 957. The first build, each wall on its own ground's bearing and pitch: 80 of 953)
  assert.ok(pairs > 700 && alike > pairs * 0.5, `${alike} of ${pairs} walls face as their nearest neighbour does`);
});

test('no wall stands in the Veil\'s falling water', () => {
  for (const p of walls) assert.ok(!inSheet(p.m, fall), `wall at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} stands in the fall`);
});

test('the scree lies on ground it can rest on, off the ways and the water', () => {
  for (const p of scree) {
    const [gx, gz] = grad(p.x, p.z);
    assert.ok(1 / Math.hypot(gx, 1, gz) >= 0.62, `scree at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} on a slope over 52 degrees`);
    assert.ok(!keepOut(p.x, p.z) && zone.waterDepthAt(p.x, p.z) <= 0, `scree at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} on a way or in water`);
  }
});

test('the blocks fallen off the walls lie sunk in ground that can hold them, by a wall, off the ways and the water', () => {
  const talus = talusPlaces(zone, keepOut, walls);
  // (measured: 678 blocks from 968 walls; with the banks' outcrops, whose feet stand on ground that holds a block,
  // 1,300 from 1,316. The game draws the nearest 200 of them, 120 on the phone)
  assert.ok(talus.length > 400 && talus.length < 1600, `fallen blocks: ${talus.length}`);
  for (const m of talus) {
    const e = m.elements;
    const x = e[12], z = e[14];
    const at = `block at ${x.toFixed(1)}, ${z.toFixed(1)}`;
    // its flat base (-0.35 of its height scale) under the ground on every side of it: none floats
    const r = 0.45 * 1.9 * Math.hypot(e[0], e[1], e[2]);
    const low = Math.min(...[[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([dx, dz]) => zone.heightAt(x + dx, z + dz)));
    assert.ok(e[13] - 0.35 * e[5] <= low + 1e-6, `${at} floats`);
    const [gx, gz] = grad(x, z);
    assert.ok(Math.hypot(gx, gz) < 0.75, `${at} on a slope it would roll down`);
    assert.ok(!keepOut(x, z) && zone.waterDepthAt(x, z) <= 0, `${at} on a way or in water`);
    assert.ok(walls.some((w) => Math.hypot(w.x - x, w.z - z) < 16), `${at} by no wall`);
  }
});

test('the counts the load budget was measured with', () => {
  // (3b: 1,316 with the banks' outcrops; 964 before them)
  assert.ok(walls.length > 800 && walls.length < 1500, `walls: ${walls.length}`);
  assert.ok(scree.length > 250 && scree.length < 700, `scree patches: ${scree.length}`);
});

done();
