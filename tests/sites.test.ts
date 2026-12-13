// The camp as sites (order 6.4; V2-BUILD 7.7, "A site"). Done when: a test moves the current site and finds rest,
// the board, the pole, each shop, the elder and the waking place all at the new one, and none at the old.
// The real Director and Logic over the real ground; the game's readers (the waking place, the quest marks, the
// people) are checked by the functions they call and, where the call is in game.ts, by its source.
// Run: node tests/sites.test.ts

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { SAVE_KEY, createLogic } from '../src/game/logic.ts';
import { CAMP_POIS, SITE, SITE_IDS, type SiteId, campPoi, currentSite, onSite, setSite } from '../src/game/site.ts';
import { Director } from '../src/play/director.ts';
import type { DirectorHost, DirectorPlayer } from '../src/play/director-types.ts';
import { campWake } from '../src/play/unstuck.ts';
import { POIS, getPoi, getZone } from '../src/world/layout.ts';

const zone = getZone();
let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

const host: DirectorHost = {
  travel() {}, restUntil() {}, onDoor() {}, onPickup() {}, onFall() {}, onVista() {}, startActivity() {}, onKhanBurst() {},
} as unknown as DirectorHost;

function rig(storage = new MemStorage()) {
  const bus = new Emitter<GameEvents>();
  const p: DirectorPlayer = { x: 36, y: 0, z: 96, yaw: 0, mounted: false, room: null, alive: true };
  const L = createLogic(bus, { phase: () => 'day', playerPos: () => p, isMounted: () => false }, storage, { seed: 5 });
  if (!L.load()) L.reset();
  const dir = new Director(L, bus, host, { zone, actors: [] });
  const at = (x: number, z: number, face?: { x: number; z: number }): void => {
    p.x = x;
    p.z = z;
    p.y = zone.heightAt(x, z);
    if (face) p.yaw = Math.atan2(face.x - x, face.z - z);
    dir.update(1 / 30, p);
  };
  return { L, dir, p, at, storage };
}

/** The camp's places the order names: rest, the board, the pole, each shop, the elder. */
const PLACES = ['campfire', 'bounty_board', 'ribbon_pole', 'smith', 'healer', 'trader', 'elder'];
const dist = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

function problem(x: number, z: number): string | null {
  if (zone.waterDepthAt(x, z) > 0.3) return 'in water';
  const h = zone.heightAt(x, z);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    if (Math.abs(zone.heightAt(x + Math.sin(a), z + Math.cos(a)) - h) >= 1.2) return 'too steep';
  }
  return null;
}

test('the camp starts at the river: its places are there', () => {
  const r = rig();
  r.at(36, 96);
  assert.equal(currentSite(r.L), 'river');
  for (const id of PLACES) {
    const it = r.dir.interactables.find((i) => i.id === id)!;
    assert.ok(it, id);
    assert.ok(dist(it, SITE.river) < SITE.river.r, `${id} at the river camp`);
  }
});

for (const site of SITE_IDS.filter((s): s is Exclude<SiteId, 'river'> => s !== 'river')) {
  test(`the camp moved to ${site}: rest, the board, the pole, each shop, the elder and the waking place are all there, none at the river`, () => {
    const r = rig();
    r.at(36, 96);
    setSite(r.L, site);
    r.at(SITE[site].x, SITE[site].z);
    assert.equal(r.dir.site, site);
    const S = SITE[site];
    const far: string[] = [];
    for (const id of PLACES) {
      const it = r.dir.interactables.find((i) => i.id === id)!;
      assert.ok(dist(it, S) < S.r + 2, `${id} at ${site}: ${dist(it, S).toFixed(1)} m from its middle`);
      assert.ok(dist(it, SITE.river) > SITE.river.r + 40, `${id} not at the river`);
      assert.ok(Math.abs(it.y - zone.heightAt(it.x, it.z)) < 1e-6, `${id} on the ground`);
      const bad = problem(it.x, it.z);
      if (bad) far.push(`${id} ${bad}`);
      // and it answers there: stand before it and the prompt is its own
      const a = it.kind === 'npc' ? it.yaw : 0;
      r.at(it.x + Math.sin(a) * 1.2, it.z + Math.cos(a) * 1.2, it);
      // (the pole answers only while the ribbons are being tied, and Aruzhan, who keeps by it, answers there otherwise)
      if (id === 'ribbon_pole') assert.ok(!r.dir.prompt || r.dir.prompt.id === 'child_aruzhan' || r.dir.prompt.id === 'trader', `only the pole's own people answer there (${r.dir.prompt?.id})`);
      else assert.equal(r.dir.prompt?.id, id, `${id} answers at ${site} (prompt ${r.dir.prompt?.id ?? 'none'})`);
    }
    // nothing of the camp answers at the river any more
    for (const id of PLACES) {
      const old = onSite('river', ...(() => { const it = r.dir.interactables.find((i) => i.id === id)!; const R = SITE.river, s = SITE[site]; return [R.x + (it.x - s.x) / s.scale, R.z + (it.z - s.z) / s.scale] as [number, number]; })());
      r.at(old.x, old.z + 1.2, old);
      assert.ok(r.dir.prompt?.id !== id, `${id} still answers at the river`);
    }
    // the waking place
    const wake = campWake(currentSite(r.L));
    assert.ok(dist(wake, S) < S.r && dist(wake, SITE.river) > SITE.river.r + 40, `wakes at ${site}`);
    assert.equal(problem(wake.x, wake.z), null, 'wakes on open ground');
    // the quest marks that point at the camp
    for (const id of CAMP_POIS) {
      const m = campPoi(currentSite(r.L), getPoi(id))!;
      assert.ok(dist(m, S) < S.r + 4, `the mark for ${id} at ${site}`);
    }
    assert.equal(campPoi(site, getPoi('kurgan_field')), null, 'a mark away from the camp stays where it is');
    assert.equal(far.length, 0, far.join(', '));
    return `${PLACES.length} places, the waking place and ${CAMP_POIS.size} marks at ${site}`;
  });
}

test('the site is kept in the save: a reload finds the camp where it was moved', () => {
  const r = rig();
  setSite(r.L, 'high');
  r.L.save();
  assert.ok(r.storage.getItem(SAVE_KEY));
  const r2 = rig(r.storage);
  r2.at(152, -146);
  assert.equal(currentSite(r2.L), 'high');
  assert.equal(r2.dir.site, 'high');
  const fire = r2.dir.interactables.find((i) => i.id === 'campfire')!;
  assert.ok(dist(fire, SITE.high) < SITE.high.r);
});

test('the game reads the site where it wakes the rider, marks the way and lives the camp\'s day', () => {
  const src = (f: string): string => readFileSync(new URL(f, import.meta.url).pathname, 'utf8');
  const game = src('../src/play/game.ts');
  // the one campWake() left is before the rider has come to the camp at all, when it can only be at the river
  assert.equal((game.match(/campWake\(\)/g) ?? []).length, 1, 'only the wake before arrival is the river camp\'s');
  assert.equal((game.match(/campWake\(currentSite\(this\.logic\)\)/g) ?? []).length, 2, 'the fall and the home both wake at the site');
  assert.ok(game.includes('if (p) return campPoi(currentSite(this.logic), p) ?? p;'), 'quest marks at the camp read the site');
  const people = src('../src/play/people.ts');
  assert.ok(people.includes('this.site = currentSite(this.logic);') && people.includes('const q = onSite(this.site, n.x, n.z, p.camp);'), 'the camp\'s people live at the site');
  // every camp POI is one the layout has
  for (const id of CAMP_POIS) assert.ok(POIS.some((p) => p.id === id), id);
});

console.log(`\n${passed} passed`);
