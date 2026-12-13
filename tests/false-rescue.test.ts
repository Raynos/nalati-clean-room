// No false rescues (break-it round three, lane C): the REAL Player on foot in the real world, fed to the
// no-progress watch exactly as game.ts does. A jump pressed during a dodge or a swing is refused by the
// player; it was still fed to the watch as a dead jump, and a hero pushing into a boulder was teleported.
// Now the watch sees only jumps that really started, and a dead jump alone is never a trap.
// Run: node tests/false-rescue.test.ts

import assert from 'node:assert/strict';
import { Player } from '../src/actors/player.ts';
import { QUALITIES } from '../src/core/engine.ts';
import { type Rescue, Unstuck, campWake } from '../src/play/unstuck.ts';
import { buildWorld, done, test } from './world-fixture.ts';

const W = await buildWorld('high');
const engine = { quality: QUALITIES.high, castShadow() {}, scene: { add() {}, remove() {} } } as any;
const DT = 1 / 60;
const input: any = { moveX: 0, moveY: 0, blocked: false, pressed: new Set<string>(), down: new Set<string>(),
  hit(b: string) { return this.pressed.has(b); }, held(b: string) { return this.down.has(b); } };
const rig: any = { yaw: 0, bodyYaw: 0, view: 0, fp: 0, pitch: 0, wantAim: false, wantFirst: false,
  aimDir(v: any) { v.x = 0; v.y = 0; v.z = -1; return v; }, forward(v: any) { v.x = 0; v.y = 0; v.z = -1; return v; } };

let player: Player, un: Unstuck;
function fresh(x: number, y: number, z: number) {
  (player?.body as any)?.remove?.();
  player = new Player(engine, W.physics, 'coat_blue', { tall: () => 0, water: (x, z) => W.water(x, z) });
  player.setGear({ melee: { cls: 'sabre', look: 'sabre_iron' }, ranged: { cls: 'bow', look: 'bow_horn' } } as any);
  player.teleport(x, y, z, 0);
  un = new Unstuck({ ground: (r) => (r ? W.room(r) : W.surface), terrain: (x, z) => W.physics.terrainHeightAt(x, z),
    home: () => { const h = campWake(); return { x: h.x, y: W.ground(h.x, h.z), z: h.z, room: '' }; } });
  input.moveX = input.moveY = 0; input.pressed.clear(); input.down.clear();
}
/** one game frame, the watch fed as game.ts feeds it (camera yaw 0: pushX = moveX, pushZ = -moveY) */
function frame(): Rescue | null {
  W.physics.step(DT);
  player.update(DT, input, rig);
  const b = player.body;
  const r = un.update(DT, {
    x: player.pos.x, y: player.pos.y, z: player.pos.z, vx: player.vel.x, vy: player.vel.y, vz: player.vel.z,
    grounded: b.grounded, normalY: b.groundNormal.y, push: Math.min(1, Math.hypot(input.moveX, input.moveY)),
    room: player.room, collides: b.collides, pushX: input.moveX, pushZ: -input.moveY,
    jump: player.jumped, mounted: player.mounted,
  });
  input.pressed.clear();
  if (r) { player.teleport(r.x, r.y, r.z); un.reset(); }
  return r;
}

const SPOTS = [[229.36, 52.01, -202.03, 0, 1], [-111.70, 62.11, -197.68, 1, 0], [219.72, 52.07, -210.18, 0, -1], [-160.28, 57.23, -119.33, 0, -1]] as const;
for (const act of ['dodge', 'attack'] as const) {
  for (const [x, y, z, dx, dz] of SPOTS) {
    for (const jumpAt of [13, 14, 16]) {
      test(`${act} then a refused jump (f${jumpAt}), pushing into the boulder at (${x}, ${z}) 6 s: no rescue, and he walks away`, () => {
        fresh(x, y + 0.02, z);
        for (let i = 0; i < 30; i++) frame();
        const p0 = player.pos.clone();
        let rescues = 0;
        for (let i = 0; i < 360; i++) {
          input.moveX = dx; input.moveY = -dz;
          if (i === 10) input.pressed.add(act);
          if (i === jumpAt) input.pressed.add('jump');
          if (frame()) rescues++;
        }
        assert.equal(rescues, 0, 'rescues');
        // pushed off the slope, a drop of over 3 m ends in a roll (order 2.2a); he walks away once it is over
        for (let i = 0; i < 90 && player.rolling; i++) { if (frame()) rescues++; }
        const p1 = player.pos.clone();
        for (let i = 0; i < 60; i++) { input.moveX = -dx; input.moveY = dz; if (frame()) rescues++; }
        assert.equal(rescues, 0, 'rescues walking away');
        assert.ok(Math.hypot(player.pos.x - p1.x, player.pos.z - p1.z) > 3, 'walks away');
      });
    }
  }
}

done();
