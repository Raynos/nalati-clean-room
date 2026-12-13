// The weather of the move down (docs/V2-BUILD.md order 7.6), on the game's own Weather (src/play/skylife.ts) and
// the real Logic: the storm begins with the move and lasts until the camp arrives; it comes again when the rider
// rides back up, and ends ten seconds after the Walker falls, as V1's does. The test rides the move's own route
// (src/game/move.ts) at the string's pace, with the main quest at Tengri's Table's step the whole time (its own
// storm would otherwise be over the Table), turns at the road camp and rides back up at a canter.
// Run: node tests/move-weather.test.ts

import assert from 'node:assert/strict';

declare const process: { env: Record<string, string | undefined> };
import { Emitter } from '../src/core/events.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { ENEMIES } from '../src/game/data/enemies.ts';
import { type Logic, SAVE_KEY, SAVE_VERSION, type SaveState, createLogic } from '../src/game/logic.ts';
import { MOVE, SITES, moveRoute, type MoveSave } from '../src/game/move.ts';
import { WEATHER, Weather } from '../src/play/skylife.ts';
import type { SkyRider } from '../src/play/skylife-types.ts';
import { getPoi, getZone } from '../src/world/layout.ts';

const DT = 0.1;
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

/** A Logic loaded from a crafted save: main quests before `quest` done, `quest` at `step`. */
function rig(quest: string, step: number, rider: SkyRider): { bus: Emitter<GameEvents>; logic: Logic } {
  const bus = new Emitter<GameEvents>();
  const storage = new MemStorage();
  const main: string[] = createLogic(new Emitter<GameEvents>(), { phase: () => 'night', playerPos: () => rider, isMounted: () => true }).data.mainOrder;
  const completions: Record<string, number> = {};
  const quests: SaveState['quests'] = {};
  for (const id of main) {
    if (id === quest) break;
    completions[id] = 1;
    quests[id] = { id, step: 0, counts: [], done: true };
  }
  quests[quest] = { id: quest, step, counts: [0, 0, 0], done: false };
  const state: Partial<SaveState> = { level: 11, quests, completions, flags: ['unlock:bow', 'unlock:horse', 'storm:summon', 'steps:mq_storm:7.7'], tracked: quest };
  storage.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, state }));
  const logic = createLogic(bus, { phase: () => 'night', playerPos: () => rider, isMounted: () => true }, storage, { seed: 5 });
  assert.ok(logic.load(), 'crafted save loads');
  return { bus, logic };
}

const blob = (phase: MoveSave['phase']): Partial<MoveSave> => ({ v: 1, move: 'down', via: 'bridge', phase });

test('the storm is on at every moment of the move, off the road camp, and found again on the ride back within a minute and a half, and once only after the kill', () => {
  const rider: SkyRider = { x: SITES.high.x, y: 0, z: SITES.high.z, yaw: 0, mounted: true };
  const reach = createLogic(new Emitter<GameEvents>(), { phase: () => 'night', playerPos: () => rider, isMounted: () => true }).data.quests.mq_storm.steps
    .findIndex((s) => s.objectives.some((o) => o.type === 'reach' && o.poi === 'storm_ground'));
  const { bus, logic } = rig('mq_storm', reach, rider);
  const w = new Weather(logic, bus, {}, { seed: 11, firstStorm: 1e9 });
  const at = (x: number, z: number): void => {
    rider.x = x;
    rider.z = z;
    rider.y = zone.heightAt(x, z);
  };
  // before the move: the quest's own storm stands over the Table, not over the high camp
  for (let t = 0; t < 30; t += DT) w.update(DT, rider);
  const before = w.kind;

  // the move: loaded in the storm at the high camp, then the route at the string's pace
  logic.setBlob('move', blob('load'));
  let moments = 0, clearOnMove = 0, weakest = 1;
  const check = (): void => {
    w.update(DT, rider);
    moments++;
    if (w.kind !== 'storm' || !w.cell.lightning) clearOnMove++;
    weakest = Math.min(weakest, w.intensityAt(rider.x, rider.z));
  };
  for (let t = 0; t < MOVE.loadSecs; t += DT) check();
  logic.setBlob('move', blob('road'));
  const R = moveRoute('bridge');
  for (let s = 0; s < R.length - 1; s += MOVE.pace * DT) {
    const i = Math.floor(s), f = s - i;
    at(R[i].x + (R[i + 1].x - R[i].x) * f, R[i].z + (R[i + 1].z - R[i].z) * f);
    check();
  }
  assert.equal(clearOnMove, 0, `${clearOnMove} of ${moments} moments of the move without the storm`);
  assert.ok(weakest > 0.9, `the storm at its weakest on the move: ${weakest.toFixed(2)}`);

  // the camp has arrived: the road camp's sky clears; he turns at once and rides back up the road at a canter
  logic.setBlob('move', blob('done'));
  // half a minute at the road camp first: the storm draws off north over the river
  let camp = 1;
  for (let s = 0; s < 30; s += DT) {
    w.update(DT, rider);
    if (s > 20) camp = Math.min(camp, w.kind === 'storm' ? 0 : 1 - w.intensityAt(rider.x, rider.z));
  }
  assert.ok(camp > 0.95, `the road camp under clear sky once the camp has arrived (${camp.toFixed(2)})`);
  let clearRun = 0, longestClear = 0, firstClear = -1, t = 0;
  const back = [...R].reverse();
  const table = getPoi('storm_ground');
  let k = 0;
  for (; k < back.length - 1 && Math.hypot(rider.x - table.x, rider.z - table.z) > 60; ) {
    // 5 m/s along the route back up, then straight across to the Table from the high camp
    const step = 5 * DT;
    const p = back[k + 1], dx = p.x - rider.x, dz = p.z - rider.z, d = Math.hypot(dx, dz);
    if (d <= step) k++;
    else at(rider.x + (dx / d) * step, rider.z + (dz / d) * step);
    w.update(DT, rider);
    t += DT;
    if (process.env.MW_LOG && Math.round(t * 10) % 50 === 0) console.log(`  ${t.toFixed(0)} s: rider ${rider.x.toFixed(0)},${rider.z.toFixed(0)} cell ${w.cell.x.toFixed(0)},${w.cell.z.toFixed(0)} r ${w.cell.r.toFixed(0)} ${w.source} at rider ${w.intensityAt(rider.x, rider.z).toFixed(2)} storm ${w.storm.toFixed(2)} ${w.kind}`);
    if (w.kind !== 'storm') {
      if (firstClear < 0) firstClear = t;
      clearRun += DT;
      longestClear = Math.max(longestClear, clearRun);
    } else clearRun = 0;
  }
  // from the high camp to the Table itself
  for (let n = 0; n < 4000 && Math.hypot(rider.x - table.x, rider.z - table.z) > 20; n++) {
    const dx = table.x - rider.x, dz = table.z - rider.z, d = Math.hypot(dx, dz);
    at(rider.x + (dx / d) * 5 * DT, rider.z + (dz / d) * 5 * DT);
    w.update(DT, rider);
    t += DT;
    if (w.kind !== 'storm') {
      clearRun += DT;
      longestClear = Math.max(longestClear, clearRun);
    } else clearRun = 0;
  }
  assert.ok(firstClear >= 0, 'the road camp is out of the storm once the camp has arrived');
  assert.ok(longestClear <= 90, `clear sky for ${longestClear.toFixed(0)} s between the move's end and the ride back`);
  assert.equal(w.kind, 'storm', 'on the Table, the storm');
  assert.equal(w.source, 'quest', "on the Table, the quest's own storm");

  // the Walker falls: the storm ends ten seconds after, and no other comes that night
  bus.emit('enemy:killed', { def: ENEMIES.storm_walker, x: rider.x, y: rider.y, z: rider.z, mounted: true, weaponClass: 'sabre' });
  logic.setFlag('storm:broken');
  let after = 0;
  for (; after < 60 && w.kind === 'storm'; after += DT) w.update(DT, rider);
  assert.ok(after >= WEATHER.questEnd - 1 && after <= WEATHER.questEnd + 6, `the storm ended ${after.toFixed(1)} s after the kill`);
  let again = 0, sources = new Set<string>();
  // twenty minutes after, riding about the valley
  for (let s = 0; s < 1200; s += DT) {
    at(table.x + Math.sin(s / 60) * 150, table.z + Math.cos(s / 60) * 150);
    w.update(DT, rider);
    if (w.kind === 'storm') again++;
    if (w.source) sources.add(w.source);
  }
  assert.equal(again, 0, `a second storm for ${(again * DT).toFixed(0)} s after the kill (${[...sources]})`);
  w.dispose();
  return `before the move ${before}; ${moments} moments of the move all in the storm (weakest ${weakest.toFixed(2)}); `
    + `the road camp clear, ${longestClear.toFixed(0)} s clear on the ride back from it; `
    + `over ${after.toFixed(1)} s after the kill; none in the twenty minutes after`;
});

console.log(`${passed} passed`);
