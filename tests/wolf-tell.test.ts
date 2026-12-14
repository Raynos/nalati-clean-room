// A wolf's tell (Gate 4, B6; DECISIONS fe6ea7e). The real Encounters, Logic and brains on flat ground, read each
// step as src/play/combat.ts reads them:
//   - a wolf holds its windup at least WOLF_TELL.first (0.6 s) for a first bite, lunge or snap and WOLF_TELL.next
//     (0.45 s) for a combo's next bite, at any level (below level 4 FAIR_WINDUP is longer still);
//   - it winds up where the picture shows it: src/play/fair.ts marks one the lens does not show, and it circles
//     round to the open side first, winding up off the picture only after WOLF_LENS.wait s of it;
//   - the `windup` plant of the controls (tools/compare/faults.js) takes the windup out: the blow comes on the
//     next step, and the frame drawn between shows no windup (no stare), where the game as it is holds it 0.6 s.
// Run: node tests/wolf-tell.test.ts

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Emitter } from '../src/core/events.ts';
import { wrapAngle } from '../src/core/math.ts';
import { FAIR_WINDUP, resetBoards } from '../src/game/ai/common.ts';
import { WOLF_LENS, WOLF_TELL } from '../src/game/ai/beasts.ts';
import type { Actor } from '../src/game/ai/types.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { createLogic } from '../src/game/logic.ts';
import type { EncounterHost } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';
import { FAIR, FairFirst, type Lens } from '../src/play/fair.ts';

const DT = 1 / 60;
const AT = { x: 2000, z: 2000 };
const HALF_W = Math.atan(Math.tan((66 * Math.PI) / 360) * (402 / 874));
let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}
class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

interface Windup { id: number; attack: string; dur: number; t: number; off: number; held: number; bearing: number }
interface Fight { enc: Encounters; windups: Windup[]; blows: number; drawnWindup: number }

/**
 * Wolves (and the Grey Mother, for her combo) round a standing rider of `level` for `secs`, the lens looking north
 * (-z, yaw 0). `lens`: the picture fair.ts is given, if any. `each`: called before each step (a plant's wrap).
 */
function fight(level: number, secs: number, opts: { lens?: Lens; kinds?: string[]; mounted?: boolean; plant?: (enc: Encounters) => { drawn: () => number } } = {}): Fight {
  resetBoards();
  const bus = new Emitter<GameEvents>();
  let blows = 0;
  const host: EncounterHost = {
    heightAt: () => 0, blocked: () => false, roomAnchor: () => null, storm: () => 0,
    hitPlayer: () => { blows++; return true; },
    onSpawn() {}, onRemove() {}, onDeath() {}, onActorHit() {}, onTelegraph() {}, onShot() {}, onImpact() {}, onStrike() {}, onCue() {},
  };
  let enc: Encounters;
  const logic = createLogic(bus, { phase: () => 'day', playerPos: () => enc.player, isMounted: () => !!opts.mounted }, new MemStorage(), { seed: 7 });
  while (logic.level < level) logic.addXp(logic.xpToNext);
  enc = new Encounters(logic, bus, null, host, { seed: 7 });
  const kinds = opts.kinds ?? ['wolf', 'wolf_yearling', 'wolf'];
  kinds.forEach((k, i) => enc.spawn(k, AT.x + (i - 1) * 3, AT.z - 9, { group: 't_tell' }));
  for (const a of enc.actors as Actor[]) {
    a.mem.provoked = 1;
    // the Grey Mother circles close, where she bites in combos (under 3.5 m)
    if (a.def.id === 'grey_mother') a.mem.ring = 2.8;
  }
  const drawn = opts.plant ? opts.plant(enc) : null;
  const fair = new FairFirst();
  const windups: Windup[] = [];
  const last = new Map<number, string>();
  const open = new Map<number, Windup>();
  let px = AT.x;
  const speed = opts.mounted ? 8 : 0;
  for (let k = 0, time = 0; k < secs / DT; k++) {
    time += DT;
    px += speed * DT;
    Object.assign(enc.player, { x: px, z: AT.z, y: 0, vx: speed, vz: 0, speed, mounted: !!opts.mounted, alive: true });
    enc.update(DT, time, 'day');
    fair.update(DT, enc.actors, { x: px, z: AT.z, room: '' }, 0, HALF_W, opts.lens);
    for (const a of enc.actors as Actor[]) {
      const was = last.get(a.id) ?? '';
      if (a.pose === 'windup' && was !== 'windup') {
        const w = { id: a.id, attack: a.attack, dur: a.poseDur, t: time, off: opts.lens ? opts.lens.at(a.x, 0.6, a.z) ? 0 : 1 : 0, held: 0, bearing: wrapAngle(Math.atan2(a.x - px, a.z - AT.z) - Math.PI) };
        windups.push(w);
        open.set(a.id, w);
      }
      if (a.pose === 'windup') { const w = open.get(a.id); if (w) w.held += DT; }
      last.set(a.id, a.pose);
    }
  }
  return { enc, windups, blows, drawnWindup: drawn ? drawn.drawn() : 0 };
}

test(`a wolf holds its windup at least ${WOLF_TELL.first} s for a first bite or lunge, ${WOLF_TELL.next} s for a combo's next bite`, () => {
  // level 5: no FAIR_WINDUP; the Grey Mother for the combo, wolves for bites and lunges
  const r = fight(5, 90, { kinds: ['wolf', 'grey_mother', 'wolf'] });
  const by = (atk: string): Windup[] => r.windups.filter((w) => w.attack === atk);
  const firsts = [...by('bite'), ...by('lunge')];
  assert.ok(by('bite').length >= 3 && by('lunge').length >= 3, `bites (${by('bite').length}) and lunges (${by('lunge').length})`);
  for (const w of firsts) assert.ok(w.dur >= WOLF_TELL.first - 1e-9, `${w.attack} wound up ${w.dur.toFixed(2)} s`);
  const combo = by('combo');
  assert.ok(combo.length >= 3, `the mother's combo (${combo.length} windups)`);
  for (const w of combo) assert.ok(w.dur >= WOLF_TELL.next - 1e-9, `a combo bite wound up ${w.dur.toFixed(2)} s`);
  assert.ok(combo.some((w) => w.dur < WOLF_TELL.first), 'a combo\'s next bite is the shorter');
  assert.ok(r.blows > 5, `the fight goes on (${r.blows} blows landed)`);
  // below level 4, FAIR_WINDUP still holds every windup longer
  const low = fight(3, 40);
  assert.ok(low.windups.length >= 3 && low.windups.every((w) => w.dur >= FAIR_WINDUP - 1e-9), 'below level 4 FAIR_WINDUP');
  console.log(`# level 5: ${firsts.length} first bites and lunges, shortest ${Math.min(...firsts.map((w) => w.dur)).toFixed(2)} s; ${combo.length} combo windups, shortest ${Math.min(...combo.map((w) => w.dur)).toFixed(2)} s`);
});

test(`a wolf snapping at a galloping horse winds up at least ${WOLF_TELL.first} s`, () => {
  const r = fight(5, 30, { mounted: true });
  const snaps = r.windups.filter((w) => w.attack === 'snap');
  assert.ok(snaps.length >= 2, `snaps (${snaps.length})`);
  for (const w of snaps) assert.ok(w.dur >= WOLF_TELL.first - 1e-9, `a snap wound up ${w.dur.toFixed(2)} s`);
  console.log(`# ${snaps.length} snaps, shortest ${Math.min(...snaps.map((w) => w.dur)).toFixed(2)} s`);
});

test('a wolf winds up where the picture shows it: one it hides circles round to the open side first', () => {
  // a picture that shows only the rider's left front (the lens looks north, -z: his left is -x): bearings from
  // straight ahead, 0.1 to 0.9 rad to the left; anything else is off it
  const lens: Lens = {
    at(x, _y, z) {
      const rel = wrapAngle(Math.atan2(x - lensRider.x, z - AT.z) - Math.PI);
      return rel > 0.1 && rel < 0.9 ? [0.4, 0.5, 6] : null;
    },
    rider: [0, 0, 0, 0], riderD: 4, upright: true,
  };
  const lensRider = { x: AT.x };
  const r = fight(3, 90, { lens });
  assert.ok(r.windups.length >= 6, `windups (${r.windups.length})`);
  // each began in the picture, or after the wolf had waited WOLF_LENS.wait for it
  const inSight = r.windups.filter((w) => w.bearing > 0.1 && w.bearing < 0.9);
  assert.ok(inSight.length >= r.windups.length * 0.7, `${inSight.length} of ${r.windups.length} wound up in the picture`);
  // and the open side is FAIR.open to the left of the lens's line
  const marked = (r.enc.actors as Actor[]).filter((a) => a.mem.lensOff);
  for (const a of marked) assert.ok(Math.abs(wrapAngle(a.mem.lensAng - (Math.PI + FAIR.open))) < 1e-6 || Math.abs(wrapAngle(a.mem.lensAng - (Math.PI - FAIR.open))) < 1e-6, 'the way round is to the open side');
  // the same fight with no lens: windups anywhere round him (most of them out of that sliver)
  const free = fight(3, 90);
  const freeIn = free.windups.filter((w) => w.bearing > 0.1 && w.bearing < 0.9);
  assert.ok(freeIn.length < free.windups.length * 0.5, `with no lens ${freeIn.length} of ${free.windups.length} in that sliver`);
  assert.ok(r.blows >= free.blows * 0.5, `the wolves still bite (${r.blows} blows against ${free.blows} with no lens)`);
  console.log(`# with the lens ${inSight.length} of ${r.windups.length} windups in the picture (wait ${WOLF_LENS.wait} s), ${r.blows} blows; with none ${freeIn.length} of ${free.windups.length}, ${free.blows} blows`);
});

test('the windup plant (tools/compare/faults.js) takes the windup out: the blow on the next step, no stare drawn', () => {
  (globalThis as unknown as { window: unknown }).window = globalThis;
  // the page script as the page runs it: it sets window.COMPARE_FAULTS
  new Function(readFileSync(new URL('../tools/compare/faults.js', import.meta.url).pathname, 'utf8'))();
  const F = (globalThis as unknown as { COMPARE_FAULTS: { plant(n: string, g: unknown): string } }).COMPARE_FAULTS;
  // a views stand-in with the method the plant wraps: what pose each beast is drawn in, each step
  class Views {
    windupDrawn = 0;
    beast(v: { a: Actor }): void { if (v.a.pose === 'windup') this.windupDrawn++; }
  }
  const plant = (enc: Encounters): { drawn: () => number } => {
    const views = new Views();
    F.plant('windup', { combat: { enc, views } });
    const update = enc.update;
    enc.update = function (dt: number, time: number, phase: 'day') {
      update.call(this, dt, time, phase);
      for (const a of this.actors as Actor[]) (views as unknown as { beast(v: { a: Actor }): void }).beast({ a });
    };
    return { drawn: () => views.windupDrawn };
  };
  const clean = fight(3, 40);
  const planted = fight(3, 40, { plant });
  assert.ok(clean.windups.length >= 3 && planted.windups.length >= 3, `windups (clean ${clean.windups.length}, planted ${planted.windups.length})`);
  for (const w of clean.windups) assert.ok(w.held >= WOLF_TELL.first - 1e-9, `as it is, a windup held ${w.held.toFixed(2)} s`);
  for (const w of planted.windups) assert.ok(w.held <= DT + 1e-9, `planted, a windup held ${(w.held / DT).toFixed(0)} steps`);
  assert.equal(planted.drawnWindup, 0, 'planted, no beast is drawn in its windup');
  console.log(`# as it is ${clean.windups.length} windups, held ${Math.min(...clean.windups.map((w) => w.held)).toFixed(2)} s at the least; planted ${planted.windups.length}, each one step, none drawn`);
});

console.log(`# ${passed} wolf tell tests passed`);
