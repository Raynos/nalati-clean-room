// The still moment (order 4.5; V2-PLAN 4, "The pass"; V2-BUILD 7.1): a galloping horse has a moment in every
// stride when no hoof is down, and a shot loosed then is at its best. The horse is the gait model's (gait.ts)
// at a gallop, the shot is bow.ts's, flown by the real Encounters (src/play/encounters.ts) over flat ground
// at a real wolf: a shot loosed in the suspension window scores higher than one loosed outside it, and both
// come down where they were aimed. Off the beat is a fair shot; at a canter every moment is the same.
// Run: node tests/still-moment.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import { GAIT_TABLE, Gait, SUSPENSION, makeRig } from '../src/actors/gait.ts';
import { HORSE } from '../src/actors/quadruped.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { createLogic } from '../src/game/logic.ts';
import type { ActorHit, EncounterHost, Projectile } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';
import { AIM_HOLD, STILL, WINDOW, aimSlow, looseShot, onStill, type Shot } from '../src/play/bow.ts';

const DT = 1 / 60;
const FAR = { x: 2000, z: 2000 };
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

class Host implements EncounterHost {
  hits: ActorHit[] = [];
  landed: Array<{ x: number; y: number; z: number; what: string }> = [];
  heightAt(): number { return 0; }
  blocked(): boolean { return false; }
  roomAnchor(): null { return null; }
  storm(): number { return 0; }
  hitPlayer(): boolean { return false; }
  onActorHit(h: ActorHit): void { this.hits.push({ ...h }); }
  onImpact(p: Projectile, what: string): void { this.landed.push({ x: p.x, y: p.y, z: p.z, what }); }
}

function encounters(seed = 11): { enc: Encounters; host: Host } {
  const bus = new Emitter<GameEvents>();
  let enc: Encounters | null = null;
  const logic = createLogic(bus, { phase: () => 'day', playerPos: () => enc!.player, isMounted: () => true }, new MemStorage(), { seed });
  const host = new Host();
  enc = new Encounters(logic, bus, null, host, { seed });
  // the rider, in the saddle where the shot leaves (an enemy far from him is let go)
  enc.player.x = FAR.x;
  enc.player.z = FAR.z;
  enc.player.mounted = true;
  return { enc, host };
}

/** A horse at the gallop by the gait model, stepped until `want` (aloft or not, well clear of the window). */
function gallopTo(g: Gait, want: 'still' | 'off'): { since: number; phase: number } {
  const v = GAIT_TABLE[3].speed;
  let since = 99;
  for (let i = 0; i < 600; i++) {
    g.step({ dt: DT, x: 0, y: 0, z: i * v * DT, yaw: 0, speed: v, dist: v * DT, turn: 0 });
    since = g.aloft ? 0 : since + DT;
    if (want === 'still' && g.aloft && i > 60) return { since, phase: g.phase };
    if (want === 'off' && !g.aloft && since > WINDOW.late + 0.05 && i > 60) return { since, phase: g.phase };
  }
  throw new Error('no ' + want);
}

/** Fly one shot from (ox, oy, oz), loosed `still` or not, at a mark; returns where it came down, and the hit. */
function fly(still: boolean, mark: { x: number; y: number; z: number }, wolf: boolean, seed = 11): { at: { x: number; y: number; z: number }; hit: ActorHit | null; shot: Shot } {
  const { enc, host } = encounters(seed);
  // a rider at the gallop, 2.4 m up in the saddle, loosing to his left at a mark 30 m off
  const o = { x: FAR.x, y: 2.4, z: FAR.z };
  let a = null;
  if (wolf) {
    a = enc.spawn('wolf', mark.x, mark.z, { group: 't_still' })!;
    assert.ok(a, 'a wolf');
    mark.y = a.y + 0.45;
  }
  const sh = looseShot({ cls: 'bow', draw: 1, still, ox: o.x, oy: o.y, oz: o.z, ax: mark.x, ay: mark.y, az: mark.z }, { dx: 0, dy: 0, dz: 0, speed: 0, gravity: 0, power: 0, force: 0 });
  enc.fire({ kind: 'arrow', x: o.x, y: o.y, z: o.z, dx: sh.dx, dy: sh.dy, dz: sh.dz, speed: sh.speed, gravity: sh.gravity, hit: { weaponClass: 'bow', power: sh.power, mounted: true, gallop: 1, still }, force: sh.force });
  for (let i = 0; i < 180 && !host.landed.length && !host.hits.length; i++) enc.update(DT, i * DT, 'day');
  const l = host.landed[0];
  return { at: l ? { x: l.x, y: l.y, z: l.z } : { x: NaN, y: NaN, z: NaN }, hit: host.hits[0] ?? null, shot: sh };
}

test('the window is the gait model\'s: at a gallop no hoof is down from 0.66 of the stride, and a shot there is on the beat', () => {
  const g = new Gait(makeRig(HORSE), { plant: false });
  const on = gallopTo(g, 'still');
  assert.ok(on.phase >= SUSPENSION[0] - 0.02, `aloft at phase ${on.phase.toFixed(2)}`);
  assert.equal(onStill(g.number, g.aloft, on.since), true);
  const off = gallopTo(g, 'off');
  assert.equal(onStill(g.number, g.aloft, off.since), false, `phase ${off.phase.toFixed(2)} is off the beat`);
  // at a canter there is no still moment to find, and none is missed: every shot is the same fair shot
  const c = new Gait(makeRig(HORSE), { plant: false });
  for (let i = 0; i < 240; i++) {
    const v = GAIT_TABLE[2].speed;
    c.step({ dt: DT, x: 0, y: 0, z: i * v * DT, yaw: 0, speed: v, dist: v * DT, turn: 0 });
    assert.equal(onStill(c.number, c.aloft, c.aloft ? 0 : 1), false);
  }
});

test('on the ground: a shot on the still moment and one off it both come down where they were aimed', () => {
  for (const [dx, dz] of [[-30, 4], [-22, -18], [0, 40], [25, 25]]) {
    const mark = { x: FAR.x + dx, y: 0, z: FAR.z + dz };
    const on = fly(true, { ...mark }, false);
    const off = fly(false, { ...mark }, false);
    for (const [k, r] of [['on', on], ['off', off]] as const) {
      const miss = Math.hypot(r.at.x - mark.x, r.at.z - mark.z);
      assert.ok(miss < 0.3, `${k} the beat, at (${dx}, ${dz}): came down ${miss.toFixed(2)} m from the mark`);
    }
    assert.ok(on.shot.speed > off.shot.speed, 'on the beat it flies harder and flatter');
  }
});

test('at a wolf: the shot loosed in the suspension window scores higher than the one outside it, and both strike him', () => {
  const at = { x: FAR.x - 28, y: 0, z: FAR.z + 6 };
  const on = fly(true, { ...at }, true);
  const off = fly(false, { ...at }, true);
  assert.ok(on.hit && off.hit, 'both strike the wolf');
  assert.ok(Math.hypot(on.hit!.x - at.x, on.hit!.z - at.z) < 1 && Math.hypot(off.hit!.x - at.x, off.hit!.z - at.z) < 1, 'where he stands');
  assert.ok(on.hit!.amount > off.hit!.amount, `on the beat ${on.hit!.amount} against ${off.hit!.amount}`);
  assert.ok(off.hit!.amount > 0, 'off the beat is still a fair shot');
  assert.ok(Math.abs(on.shot.power / off.shot.power - STILL.power) < 1e-9, 'the bonus is the still moment\'s and nothing else');
  console.log(`  a full draw at 29 m: ${on.hit!.amount} on the still moment, ${off.hit!.amount} off it`);
});

test('an aim a thumb can hold: the look slows on a beast and is its own off it', () => {
  assert.equal(aimSlow(0), AIM_HOLD.slow);
  assert.equal(aimSlow(AIM_HOLD.cone), 1);
  assert.equal(aimSlow(1), 1);
  let last = 0;
  for (let a = 0; a <= AIM_HOLD.cone; a += AIM_HOLD.cone / 10) {
    assert.ok(aimSlow(a) >= last - 1e-9, 'it eases off as the crosshair leaves him');
    last = aimSlow(a);
  }
});

console.log(`${passed} still-moment tests passed`);
