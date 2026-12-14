// Chapter 6's eagle as the guide (order 6.3). Done when: a bot casts her; the view from her height shows what is
// sought picked out below; she stoops on what is marked; and the arrow is gone from the screen once she is yours.
// The bot is a rider in the saddle with the real Eagle (skylife.ts) and the real logic, over the real ground; the
// goal she is sent for is the tracked quest's, as game.ts hands it. Also: the eyrie's leopards come one at a time.
// Run: node tests/eagle-guide.test.ts

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { DATA } from '../src/game/data/index.ts';
import { createLogic } from '../src/game/logic.ts';
import { EagleGuide, GUIDE, guides, showsArrow } from '../src/play/eagle-guide.ts';
import { Eagle } from '../src/play/skylife.ts';
import type { EagleHost, SkyEnemy, SkyRider } from '../src/play/skylife-types.ts';
import { getPoi, getZone } from '../src/world/layout.ts';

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

const zone = getZone();
const ground = (x: number, z: number): number => zone.heightAt(x, z);
const DT = 1 / 30;

function world() {
  const bus = new Emitter<GameEvents>();
  const rider: SkyRider = { x: 150, y: ground(150, 20), z: 20, yaw: 0, mounted: true };
  const L = createLogic(bus, { phase: () => 'day', playerPos: () => rider, isMounted: () => true }, new MemStorage(), { seed: 5 });
  L.reset();
  for (let n = 0; n < 300 && !L.hasFlag('unlock:eagle'); n++) L.debugStep();
  const states: string[] = [];
  const hits: number[] = [];
  const host: EagleHost & { onState(s: string): void } = {
    heightAt: ground,
    damageEnemy: (id) => { hits.push(id); },
    onState: (s) => { states.push(s); },
  };
  const eagle = new Eagle(L, bus, host);
  eagle.update(DT, rider, []);
  return { L, bus, rider, eagle, states, hits };
}

test('the arrow is on the screen until she is yours, and gone after', () => {
  const bus = new Emitter<GameEvents>();
  const L = createLogic(bus, { phase: () => 'day', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, new MemStorage(), { seed: 5 });
  L.reset();
  assert.ok(showsArrow(L) && !guides(L), 'before chapter 6: the arrow');
  for (let n = 0; n < 300 && !L.hasFlag('unlock:eagle'); n++) L.debugStep();
  assert.ok(!showsArrow(L) && guides(L), 'she is yours: no arrow');
  const game = readFileSync(new URL('../src/play/game.ts', import.meta.url).pathname, 'utf8');
  // (or under the mounds, where she cannot follow him: Gate 4, boss-guardian)
  assert.ok(game.includes("if (this.questMark && (showsArrow(this.logic) || player.room)) mk.push({ x: this.questMark.x, z: this.questMark.z, kind: 'quest' });"), 'game.ts draws the way-marker only while showsArrow, or in the barrow');
  assert.equal((game.match(/kind: 'quest' \}\)/g) ?? []).length, 1, 'and nowhere else');
});

test('a bot casts her for what is sought: she circles over it, and the view from her height has it picked out below', () => {
  const w = world();
  const sought = getPoi('kurgan_field');
  const guide = new EagleGuide();
  const aim = guide.cast({ x: sought.x, z: sought.z });
  assert.ok(aim && w.eagle.cast(aim), 'cast from the fist');
  let view = null as ReturnType<EagleGuide['update']>;
  let t = 0;
  for (; t < 60 && !view; t += DT) {
    w.eagle.update(DT, w.rider, []);
    view = guide.update(DT, w.eagle, ground);
  }
  assert.ok(view, `the view from her height (state ${w.eagle.state}, ${Math.hypot(w.eagle.x - sought.x, w.eagle.z - sought.z).toFixed(0)} m off)`);
  const v = view!;
  const below = v.pos.y - v.look.y;
  const off = Math.hypot(v.pos.x - v.look.x, v.pos.z - v.look.z);
  assert.ok(below > 12 && v.pos.y - 1 - ground(w.eagle.x, w.eagle.z) > GUIDE.up, `from her height: ${below.toFixed(1)} m over it`);
  assert.ok(off < 40, `over it: ${off.toFixed(1)} m out`);
  assert.deepEqual(v.sought, { x: sought.x, z: sought.z }, 'what is sought is what is picked out');
  assert.ok(Math.abs(v.look.y - ground(sought.x, sought.z)) < 1e-6, 'on the ground below');
  // it holds a few seconds, once a cast
  let held = 0;
  while (guide.update(DT, w.eagle, ground) && held < 20) {
    w.eagle.update(DT, w.rider, []);
    held += DT;
  }
  assert.ok(Math.abs(held - GUIDE.secs) < 0.2, `held ${held.toFixed(1)} s`);
  for (let i = 0; i < 90; i++) {
    w.eagle.update(DT, w.rider, []);
    assert.equal(guide.update(DT, w.eagle, ground), null, 'once a cast');
  }
  return `over it in ${t.toFixed(1)} s, ${below.toFixed(0)} m up, ${off.toFixed(0)} m out, held ${held.toFixed(1)} s`;
});

test('she stoops on what is marked', () => {
  const w = world();
  const wolf: SkyEnemy = { id: 77, def: DATA.enemies.wolf, x: w.rider.x + 30, y: ground(w.rider.x + 30, w.rider.z), z: w.rider.z, alive: true, hidden: false, room: '' };
  assert.ok(w.eagle.strike(wolf), 'marked: the eagle button on him');
  let t = 0;
  for (; t < 20 && !w.hits.length; t += DT) w.eagle.update(DT, w.rider, [wolf]);
  assert.ok(w.states.includes('stoop'), `she stoops (${w.states.join(', ')})`);
  assert.deepEqual(w.hits, [77], 'and strikes him');
  return `struck in ${t.toFixed(1)} s`;
});

test('the eyrie\'s leopards come one at a time while chapter 6 asks for them', () => {
  const g = DATA.spawns.find((s) => s.id === 'eyrie_leopards')!;
  assert.ok(g && g.count === 1 && g.whenStep === 'mq_eagle:1' && g.respawn > 0 && g.respawn <= 10);
  const pack = DATA.spawns.find((s) => s.id === 'crag_leopards')!;
  assert.equal(pack.afterQuest, 'mq_eagle', 'the pack only after the chapter');
  const step = DATA.quests.mq_eagle.steps[1];
  assert.ok(step.objectives.some((o) => o.type === 'kill' && o.archetype === 'leopard'));
});

console.log(`\n${passed} passed`);
