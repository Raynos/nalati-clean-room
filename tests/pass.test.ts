// The pass (order 4.5a; V2-PLAN 4 "The pass"; V2-BUILD 7.11). A fight from the saddle is a pass: the force of a
// blow is the speed of the pass, each weapon has the pass it wants, a miss costs the turning circle and a hard blow
// throws a rider. 7.11's check: ride each weapon's pass at each gait past a post and find the force rising with
// speed, highest for the lance head on at a gallop. Then the wolves, which come from behind for the hocks: the
// real wolf brain (src/game/ai/beasts.ts) in the real Encounters runs on a cantering rider's quarter, behind him,
// and a pass to its side (the sabre's cut, the bow's shot) stops it, on each side.
// Run: node tests/pass.test.ts

import assert from 'node:assert/strict';
import { Emitter } from '../src/core/events.ts';
import { GAIT_TABLE } from '../src/actors/gait.ts';
import type { GameEvents } from '../src/game/contract.ts';
import { createLogic } from '../src/game/logic.ts';
import { HOCKS } from '../src/game/ai/beasts.ts';
import { MODE } from '../src/game/ai/common.ts';
import type { ActorHit, EncounterHost } from '../src/play/encounter-types.ts';
import { Encounters } from '../src/play/encounters.ts';
import { GALLOP, MISS, PASS, THROW, bearing, carriedPast, passForce, passWeapon, strikeSide, throws, type PassWeapon } from '../src/play/pass.ts';

let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

const GAITS = GAIT_TABLE.map((g) => ({ name: g.name, speed: g.speed }));

/**
 * Ride a straight line north (yaw 0) past a post at `side` m off the line (0: dead on the line), and strike where
 * the weapon's pass wants it: abeam for a side pass, 4 m before it for a head-on one, 12 m out for the bow.
 */
function ridePast(w: PassWeapon, speed: number, side: number): number {
  const post = { x: -side, z: 30 };
  const DT = 1 / 60;
  let force = 0;
  for (let z = 0; z < 40; z += speed * DT) {
    const dx = post.x;
    const dz = post.z - z;
    const want = PASS[w].line === 'side' ? Math.abs(dz) < speed * DT : PASS[w].line === 'ahead' ? dz > 4 - speed * DT && dz <= 4 : Math.abs(dz - 12) < speed * DT;
    if (want) force = Math.max(force, passForce(w, speed, bearing(0, dx, dz)));
  }
  return force;
}

test('7.11: each weapon\'s pass at each gait past a post: the force rises with speed', () => {
  const rows: string[] = [];
  for (const w of ['lance', 'sabre', 'axe', 'bow', 'javelin'] as PassWeapon[]) {
    const side = PASS[w].line === 'side' ? 2 : PASS[w].line === 'ahead' ? 0 : 6;
    let last = 0;
    const row: string[] = [];
    for (const g of GAITS) {
      const f = ridePast(w, g.speed, side);
      assert.ok(f > last, `${w} at the ${g.name}: ${f.toFixed(3)} after ${last.toFixed(3)}`);
      last = f;
      row.push(`${g.name} ${f.toFixed(2)}`);
    }
    rows.push(`  ${w.padEnd(8)}${row.join(', ')}`);
  }
  console.log(rows.join('\n'));
});

test('7.11: the lance head on at a gallop is the heaviest blow there is', () => {
  const top = ridePast('lance', GALLOP, 0);
  for (const w of ['sabre', 'axe', 'bow', 'javelin'] as PassWeapon[]) {
    for (const g of GAITS) for (const side of [0, 2, 6]) assert.ok(ridePast(w, g.speed, side) < top, `${w} at the ${g.name}, ${side} m off`);
  }
  for (const g of GAITS.slice(0, 3)) assert.ok(ridePast('lance', g.speed, 0) < top);
  // and the lance taken across, not head on, is much less
  assert.ok(passForce('lance', GALLOP, Math.PI / 2) < top * 0.5);
  // the spear at a gallop is the lance; slower, it cuts as a sabre does
  assert.equal(passWeapon('spear', GALLOP), 'lance');
  assert.equal(passWeapon('spear', GAITS[1].speed), 'sabre');
});

test('the sabre and the bow strike to either side: the same on the left as on the right', () => {
  for (const w of ['sabre', 'bow'] as PassWeapon[]) {
    for (const g of GAITS) {
      const l = passForce(w, g.speed, -Math.PI / 2);
      const r = passForce(w, g.speed, Math.PI / 2);
      assert.ok(Math.abs(l - r) < 1e-9, `${w} at the ${g.name}`);
    }
  }
  // his right is +, his left -, and ahead is neither
  assert.equal(strikeSide(bearing(0, -2, 0.5)), 1);
  assert.equal(strikeSide(bearing(0, 2, 0.5)), -1);
  assert.equal(strikeSide(bearing(0, 0, 5)), 0);
  assert.equal(strikeSide(bearing(Math.PI / 2, 0, 2)), 1, 'facing +x, +z is to his right');
});

test('a miss costs the turn: he is carried past on his line; a hard blow throws a rider, a soft one does not', () => {
  const asked = carriedPast(0, Math.PI / 2, MISS.secs);
  assert.ok(Math.abs(asked - (Math.PI / 2) * MISS.turn) < 1e-9);
  assert.equal(carriedPast(0, Math.PI / 2, 0), Math.PI / 2, 'and turns as asked once it is spent');
  assert.ok(throws(ridePast('lance', GALLOP, 0)));
  assert.ok(throws(passForce('sabre', GALLOP, Math.PI / 2)), 'a sabre cut at the gallop, abeam');
  assert.ok(!throws(passForce('sabre', GAITS[0].speed, Math.PI / 2)), 'not at a walk');
  assert.ok(!throws(passForce('bow', GALLOP, 0)), 'an arrow throws nobody');
  assert.ok(THROW > 0.5);
});

// ------------------------------------------------------------ the wolves at the hocks

class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

class Host implements EncounterHost {
  hits: ActorHit[] = [];
  heightAt(): number { return 0; }
  blocked(): boolean { return false; }
  roomAnchor(): null { return null; }
  storm(): number { return 0; }
  hitPlayer(): boolean { return false; }
  onActorHit(h: ActorHit): void { this.hits.push({ ...h }); }
}

const AT = { x: 2000, z: 2000 };

/** A rider at a canter due north; a wolf on him, level and off his line. Returns the wolf's last 2 s. */
function hocks(seed: number, spawnSide: number): { enc: Encounters; wolf: NonNullable<ReturnType<Encounters['spawn']>>; side: number; along: number[]; lat: number[]; crossed: boolean } {
  const bus = new Emitter<GameEvents>();
  let enc: Encounters | null = null;
  const logic = createLogic(bus, { phase: () => 'day', playerPos: () => enc!.player, isMounted: () => true }, new MemStorage(), { seed });
  enc = new Encounters(logic, bus, null, new Host(), { seed });
  const P = enc.player;
  // a canter, the sabre's pass: over the 6 m/s at which wolves run with a horse, under what a wolf can hold
  // (8.5 m/s, a burst over it); at the gallop he outruns them
  const v = GAIT_TABLE[2].speed;
  P.x = AT.x;
  P.z = AT.z;
  P.mounted = true;
  P.yaw = 0;
  P.vx = 0;
  P.vz = v;
  P.speed = v;
  // a wolf of a pack already on him, off his line and level with him (`spawnSide`: + his left, - his right)
  const wolf = enc.spawn('wolf', AT.x + spawnSide * 4, AT.z + 1, { group: 't_hocks' })!;
  assert.ok(wolf, 'a wolf');
  wolf.aggro = true;
  wolf.mem.mode = MODE.combat;
  wolf.pose = 'run';
  const along: number[] = [];
  const lat: number[] = [];
  let crossed = false;
  const DT = 1 / 60;
  for (let i = 0; i < 60 * 5; i++) {
    P.z += v * DT;
    enc.update(DT, i * DT, 'day');
    const a = wolf.z - P.z;
    const l = -(wolf.x - P.x);
    // in front of the horse's chest (2 m ahead of the rider), within a metre of his line
    if (a > 2 && a < 5 && Math.abs(l) < 1) crossed = true;
    if (i >= 60 * 3) {
      along.push(a);
      lat.push(l);
    }
  }
  const side = Math.sign(lat.reduce((s, x) => s + x, 0));
  return { enc, wolf, side, along, lat, crossed };
}

test('wolves come from behind for the hocks: on a cantering rider\'s quarter, behind him, never across his front', () => {
  const sides = new Set<number>();
  for (let seed = 1; seed <= 6; seed++) {
    const r = hocks(seed, seed % 2 ? 1 : -1);
    const meanAlong = r.along.reduce((s, x) => s + x, 0) / r.along.length;
    const meanLat = r.lat.reduce((s, x) => s + Math.abs(x), 0) / r.lat.length;
    assert.ok(r.wolf.alive, `seed ${seed}: alive`);
    assert.ok(meanAlong < -0.8 && meanAlong > -HOCKS.back - 1.5, `seed ${seed}: behind the rider, at the hocks (${meanAlong.toFixed(2)} m)`);
    assert.ok(meanLat > 0.6 && meanLat < HOCKS.side + 1.2, `seed ${seed}: off his quarter (${meanLat.toFixed(2)} m out)`);
    assert.ok(!r.crossed, `seed ${seed}: never across his front`);
    sides.add(r.side);
  }
  assert.ok(sides.has(1) && sides.has(-1), 'on either side');
});

test('a pass on each side stops the wolf at the hocks: the sabre cut to its side, and the bow\'s shot', () => {
  const stopped: string[] = [];
  for (const w of ['sabre', 'bow'] as const) {
    for (const want of [1, -1]) {
      let done = false;
      for (let seed = 1; seed <= 12 && !done; seed++) {
        // (a wolf set on his left, +x at yaw 0, takes his left quarter: -1)
        const r = hocks(seed, -want);
        if (r.side !== want) continue;
        const P = r.enc.player;
        const b = bearing(P.yaw, r.wolf.x - P.x, r.wolf.z - P.z);
        assert.equal(strikeSide(b), want, `${w}: the wolf is on the side it holds`);
        const force = passForce(w, P.speed, b);
        const hp0 = r.wolf.hp;
        if (w === 'sabre') {
          // the cut goes to the side, back along his quarter: the strike's yaw is the heading less the bearing
          const hits = r.enc.melee({ x: P.x, y: 0, z: P.z, yaw: P.yaw - b, range: 3.2, arc: 1.4, hit: { weaponClass: 'sabre', power: 1.6, mounted: true, gallop: P.speed / GALLOP }, force: Math.min(1, force) });
          assert.ok(hits.some((h) => h.actor === r.wolf), `the sabre to the ${want > 0 ? 'right' : 'left'} meets it`);
        } else {
          const dx = r.wolf.x - P.x;
          const dz = r.wolf.z - P.z;
          const l = Math.hypot(dx, 0.4 - 2.4, dz);
          r.enc.fire({ kind: 'arrow', x: P.x, y: 2.4, z: P.z, dx: dx / l, dy: (0.4 - 2.4) / l, dz: dz / l, speed: 70, gravity: 0, hit: { weaponClass: 'bow', power: 1.6, mounted: true, gallop: P.speed / GALLOP }, force: Math.min(1, force) });
          for (let i = 0; i < 30; i++) {
            P.z += P.speed / 60;
            r.enc.update(1 / 60, 9 + i / 60, 'day');
          }
        }
        assert.ok(r.wolf.hp < hp0, `${w} to the ${want > 0 ? 'right' : 'left'}: struck (${hp0} -> ${r.wolf.hp})`);
        // stopped: down, or fallen away from the hocks as he runs on
        for (let i = 0; i < 90; i++) {
          P.z += P.speed / 60;
          r.enc.update(1 / 60, 10 + i / 60, 'day');
        }
        const behind = P.z - r.wolf.z;
        assert.ok(!r.wolf.alive || behind > 6, `${w}: stopped (alive ${r.wolf.alive}, ${behind.toFixed(1)} m behind)`);
        stopped.push(`${w} ${want > 0 ? 'right' : 'left'} (seed ${seed}): ${r.wolf.alive ? behind.toFixed(1) + ' m behind' : 'down'}`);
        done = true;
      }
      assert.ok(done, `${w}: a wolf at the hocks on the ${want > 0 ? 'right' : 'left'}`);
    }
  }
  console.log('  ' + stopped.join('; '));
});

console.log(`${passed} pass tests passed`);
