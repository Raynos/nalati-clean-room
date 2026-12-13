// The cliffs and the scree (src/world/cliffs.ts; the graphics bible 5.13): the Veil's wall is covered, the cave
// behind the fall stays open, no wall comes down on a way you can walk, every wall faces out of its hill, the
// scree lies on ground it can rest on, and the counts stay inside what the load budget was measured with.
// Run: node tests/cliffs.test.ts

import assert from 'node:assert/strict';
import * as THREE from 'three';
import { cliffPlaces, screePlaces, steepBand, wallClear } from '../src/world/cliffs.ts';
import { getPoi, getZone, nearCorner, nearLedgeTrack, nearPad, skyRideDist } from '../src/world/layout.ts';
import { buildWater } from '../src/world/water.ts';
import { done, test } from './world-fixture.ts';

const zone = getZone();
// the world's own keep-out (src/world/world.ts)
const keepOut = (x: number, z: number): boolean => zone.roadDistAt(x, z) < 5 || nearPad(x, z, 2) || nearLedgeTrack(x, z, 5.5) || skyRideDist(x, z) < 5 || nearCorner(x, z, 2);
const walls = cliffPlaces(zone, keepOut);
const scree = screePlaces(zone, keepOut, walls);
const water = buildWater(zone);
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

test('every wall faces out of its hill, on a face over 52 degrees, in a steep band that rises 18 m: a cliff, not a bank on a hill', () => {
  for (const p of walls) {
    assert.ok(steepBand(zone, p.x, p.z) >= 18, `wall at ${p.x}, ${p.z} on a bank`);
    const [gx, gz] = grad(p.x, p.z);
    assert.ok(Math.hypot(gx, gz) >= 1.3, `wall at ${p.x}, ${p.z} on a slope of ${Math.hypot(gx, gz).toFixed(2)}`);
    p.m.decompose(o, q, s);
    const f = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    assert.ok(f.x * -gx + f.z * -gz > 0, `wall at ${p.x}, ${p.z} faces into its hill`);
  }
});

test('the scree lies on ground it can rest on, off the ways and the water', () => {
  for (const p of scree) {
    const [gx, gz] = grad(p.x, p.z);
    assert.ok(1 / Math.hypot(gx, 1, gz) >= 0.62, `scree at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} on a slope over 52 degrees`);
    assert.ok(!keepOut(p.x, p.z) && zone.waterDepthAt(p.x, p.z) <= 0, `scree at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} on a way or in water`);
  }
});

test('the counts the load budget was measured with', () => {
  assert.ok(walls.length > 800 && walls.length < 1300, `walls: ${walls.length}`);
  assert.ok(scree.length > 250 && scree.length < 700, `scree patches: ${scree.length}`);
});

done();
