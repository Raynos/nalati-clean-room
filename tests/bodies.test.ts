// The people and the animals of order 2.9 (docs/V2-BUILD.md 7.2): each file in
// public/bodies/ is a body the game can draw. This test reads each one as the
// game does and fails when:
//   - it is over 7.2's nearest count, 14,000 triangles (the player's rider,
//     who is always near the lens, may have 28,000), a vertex has no
//     weight, or a bone its mover needs is missing;
//   - a person's first eighteen bones are not V1's, in V1's order and at V1's
//     places (the game's animator moves the body by them);
//   - one of the valley's people (src/play/people.ts, BODY_OF) has no body, or
//     theirs is not as the two lines above say, or cannot be walked;
//   - the sheep, the wolf or the boar, moved over level ground at a stand, a walk and a
//     run, leaves a planted foot off the ground or a leg short of its
//     footfall; or the wolf lying is not down in the grass;
//   - a person walked, then put in a saddle, has a number that is not a
//     number, a boot off its stirrup's tread or a hand off its rein, seated
//     or standing in the stirrups; or standing does not lift his seat;
//   - a rider put on the horse's own body (order 2.7) is not on its saddle,
//     a boot is off the tread of its iron or a fist off the end of its rein
//     (7.2: within 3 cm), at a stand and at every gait, seated and standing;
//   - the mare, given a place to heed, does not turn her ears to it before
//     her head, her head does not come round to it, her reins leave her bit,
//     or she does not let it go again.
// Run: node tests/bodies.test.ts

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { BeastBody, BOAR, DEER, IBEX, LEOPARD, SHEEP, WOLF } from '../src/actors/beast-body.ts';
import { GAIT_TABLE, Gait } from '../src/actors/gait.ts';
import { HorseBody } from '../src/actors/horse-body.ts';
import { FORWARD_SEAT, Figure, STAND_HANDS, type Mount } from '../src/actors/figure.ts';
import { BONE, BONE_COUNT, REST } from '../src/actors/humanoid.ts';
import { BODY_OF } from '../src/play/people.ts';
import { parseBody, type BodyFile } from '../src/actors/skin-body.ts';
import { G } from '../src/gfx/globals.ts';
import { horseFromDisk } from './horse-fixture.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const MOST = 14000;
/** the player's rider is always near the lens: the lead's budget for him alone (2026-12-13) */
const MOST_OF: Record<string, number> = { rider: 28000 };

function read(name: string): BodyFile {
  const path = join(root, 'public/bodies', name + '.glb');
  assert.ok(existsSync(path), `public/bodies/${name}.glb is there (node tools/bodies/make.mjs)`);
  const bytes = readFileSync(path);
  const file = parseBody(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
  const glb = file.glb;
  const triangles = glb.index.length / 3;
  assert.ok(triangles <= (MOST_OF[name] ?? MOST), `${name}: ${triangles} triangles is within 7.2's nearest count`);
  for (let v = 0; v < glb.weights.length / 4; v++) {
    const sum = glb.weights[v * 4] + glb.weights[v * 4 + 1] + glb.weights[v * 4 + 2] + glb.weights[v * 4 + 3];
    assert.ok(Math.abs(sum - 1) < 1e-3, `${name}: vertex ${v} has its weights`);
  }
  assert.equal(file.extras.name, name, `${name}: the file says whose body it is`);
  return file;
}
const finite = (body: { bones: THREE.Bone[] }, what: string): void => {
  for (const b of body.bones) for (const e of b.matrixWorld.elements) assert.ok(Number.isFinite(e), `${what}: ${b.name} is somewhere`);
};
const dt = 1 / 60;

// ---- the sheep, the wolf and the boar
for (const [name, kind, speeds] of [['sheep', SHEEP, [0, 0.9, 5]], ['wolf', WOLF, [0, 1.3, 8]], ['boar', BOAR, [0, 1.2, 7]], ['leopard', LEOPARD, [0, 1.3, 8.6]], ['deer', DEER, [0, 1.3, 10.5]], ['ibex', IBEX, [0, 1.0, 6.5]]] as const) {
  const file = read(name);
  const said: string[] = [];
  for (const speed of speeds) {
    const body = new BeastBody(file, null, kind);
    const sole = [0, 0, 0];
    let z = 0, off = 0, short = 0, downs = 0;
    for (let i = 0; i < 60 * 6; i++) {
      z += speed * dt;
      body.pose({ dt, x: 0, y: 0, z, yaw: 0 });
      if (i < 90) continue;
      for (let f = 0; f < 4; f++) {
        body.sole(f, sole);
        assert.ok(Number.isFinite(sole[0] + sole[1] + sole[2]), `${name}: foot ${f} is somewhere at ${speed} m/s`);
        if (body.feet[f].down) {
          downs++;
          short = Math.max(short, body.short[f]);
          off = Math.max(off, Math.abs(sole[1]));
        }
      }
    }
    finite(body, `${name} at ${speed} m/s`);
    assert.ok(downs > 0, `${name}: a foot is on the ground at ${speed} m/s`);
    assert.ok(off < 0.03, `${name}: a planted foot stays on the ground at ${speed} m/s (${(off * 100).toFixed(1)} cm off)`);
    assert.ok(short < 0.05, `${name}: every planted leg reaches its footfall at ${speed} m/s (${(short * 100).toFixed(1)} cm short)`);
    said.push(`${speed} m/s ${(off * 100).toFixed(1)} cm off, ${(short * 100).toFixed(1)} cm short`);
  }
  console.log(`ok   ${name}: ${file.glb.index.length / 3} triangles, ${file.glb.bones.length} bones; planted feet and reach: ${said.join('; ')}`);
}
{
  // the wolf lies: his back comes down into the grass, and he gets up again
  const body = new BeastBody(read('wolf'), null, WOLF);
  const p = new THREE.Vector3();
  for (let i = 0; i < 120; i++) body.pose({ dt, x: 0, y: 0, z: 0, yaw: 0 });
  const up = body.bonePos('spine2', p).y;
  for (let i = 0; i < 240; i++) body.pose({ dt, x: 0, y: 0, z: 0, yaw: 0, lie: 1 });
  const down = body.bonePos('spine2', p).y;
  finite(body, 'the wolf lying');
  for (let i = 0; i < 240; i++) body.pose({ dt, x: 0, y: 0, z: 0, yaw: 0, lie: 0 });
  const again = body.bonePos('spine2', p).y;
  assert.ok(down < up - 0.3, `the wolf lying is down in the grass (his back at ${down.toFixed(2)} m, standing ${up.toFixed(2)} m)`);
  assert.ok(Math.abs(again - up) < 0.02, 'the wolf gets up again');
  console.log(`ok   the wolf lies with his back at ${down.toFixed(2)} m (standing ${up.toFixed(2)} m) and gets up again`);
}

// ---- the people
const V1 = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
/** a saddle in the air: a seat, treads and reins about where a horse has them */
const saddle = (): Mount => ({
  gait: 1, phase: 0, lean: 0,
  seat(pos, quat) { pos.set(0, 1.42, 0.08); quat.identity(); },
  stirrup(side, out) { return out.set(side === 0 ? 0.36 : -0.36, 0.8, 0.24); },
  rein(side, out) { return out.set(side === 0 ? 0.08 : -0.08, 1.66, 0.37); },
});
/** a person's file, its first eighteen bones V1's */
const person = (name: string): BodyFile => {
  const file = read(name);
  assert.equal(V1.length, BONE_COUNT);
  V1.forEach((n, i) => {
    assert.equal(file.glb.bones[i].name, n, `${name}: bone ${i} is V1's ${n}`);
    for (let k = 0; k < 3; k++) assert.ok(Math.abs(file.glb.bones[i].head[k] - REST[i][k]) < 1e-4, `${name}: ${n} is where V1 has it`);
  });
  return file;
};
// ---- the valley's people, the riders he races (src/play/ridingviews.ts, RIVAL_BODY) and the people the zone
// fights (src/play/actorviews.ts, BUILT_BODY): each has a body, and it can be walked
{
  const said: string[] = [];
  for (const name of [...new Set([...Object.values(BODY_OF), 'racer', 'raider', 'raider-hood', 'raider-helm', 'wight', 'khan'])].sort()) {
    const file = person(name);
    const body = new Figure(file, null);
    let z = 0;
    for (let i = 0; i < 60 * 3; i++) {
      z += 1.2 * body.scale * dt;
      body.pose({ dt, x: 0, y: 0, z, yaw: 0, talk: 1 });
    }
    finite(body, `${name} walking`);
    said.push(`${name} ${file.glb.index.length / 3}`);
  }
  console.log(`ok   the valley's people, the rival riders and the people the zone fights, V1's eighteen bones first, each walked: ${said.join(', ')} triangles`);
}
for (const name of ['rider', 'marat', 'far-rider'] as const) {
  const file = person(name);
  const glb = file.glb;
  const body = new Figure(file, null);
  // on foot: a walk
  let z = 0;
  for (let i = 0; i < 60 * 4; i++) {
    z += 1.4 * dt;
    body.pose({ dt, x: 0, y: 0, z, yaw: 0 });
  }
  finite(body, `${name} walking`);
  assert.ok(body.speed > 1.2 && body.speed < 1.6, `${name}: he knows how fast he is walked (${body.speed.toFixed(2)} m/s)`);
  // in the saddle: seated, then standing in the stirrups
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  const seatY: number[] = [];
  for (const stand of [0, 1]) {
    const m = saddle();
    for (let i = 0; i < 180; i++) body.pose({ dt, mount: m, stand });
    finite(body, `${name} in the saddle`);
    assert.ok(body.short < 0.01, `${name}: boots and hands reach, stand ${stand} (${(body.short * 100).toFixed(1)} cm short)`);
    for (let side = 0; side < 2; side++) {
      // the ball of the foot is on the tread: under the ankle and ahead of it
      body.bonePos(side === 0 ? 'footL' : 'footR', p);
      m.stirrup(side, q);
      assert.ok(Math.abs(p.x - q.x) < 0.04 && p.y - q.y > 0.05 && p.y - q.y < 0.12 && q.z - p.z > 0.04 && q.z - p.z < 0.14, `${name}: boot ${side} is on its tread, stand ${stand}`);
      body.bonePos(side === 0 ? 'handL' : 'handR', p);
      // standing, his hands go forward and up from where a seated hand holds its rein
      m.rein(side, q);
      q.y += stand * STAND_HANDS.up;
      q.z += stand * STAND_HANDS.ahead;
      assert.ok(p.distanceTo(q) < 0.12, `${name}: hand ${side} is at its rein, stand ${stand} (${(p.distanceTo(q) * 100).toFixed(0)} cm)`);
    }
    seatY.push(body.bones[BONE.hips].getWorldPosition(p).y);
  }
  assert.ok(seatY[1] - seatY[0] > 0.12, `${name}: standing in the stirrups lifts his seat (${((seatY[1] - seatY[0]) * 100).toFixed(0)} cm)`);
  console.log(`ok   ${name}: ${glb.index.length / 3} triangles, ${glb.bones.length} bones, V1's eighteen first; walks, sits with boots on the treads and hands at the reins, and stands ${((seatY[1] - seatY[0]) * 100).toFixed(0)} cm off the saddle`);
}

// ---- the riders on the horse's own saddle (order 2.7's body, its own tack): the seat, the irons and the reins
{
  const files = horseFromDisk();
  const marks = files[0].marks!;
  const p = new THREE.Vector3(), q = new THREE.Vector3(), sp = new THREE.Vector3(), sq = new THREE.Quaternion();
  // the tread is the bar at the foot of the iron the file draws: the lowest of the tack beside the stirrup's mark, and a bar's width
  {
    const glb = files[0], parts = marks.parts!, st = marks.stirrup!;
    let low = Infinity;
    for (let i = parts.body * 3; i < (parts.body + parts.tack) * 3; i++) {
      const v = glb.index[i], x = glb.position[v * 3], y = glb.position[v * 3 + 1], z = glb.position[v * 3 + 2];
      if (Math.abs(x - st[0]) < 0.08 && Math.abs(z - st[2]) < 0.03 && y < st[1]) low = Math.min(low, y);
    }
    const horse = new HorseBody(files, null);
    horse.root.updateMatrixWorld(true);
    horse.stirrup(0, p);
    assert.ok(Math.abs(p.x - st[0]) < 1e-6 && Math.abs(p.z - st[2]) < 1e-6 && p.y - low > 0.005 && p.y - low < 0.025, `the tread is on the foot of the iron the file draws (${((p.y - low) * 1000).toFixed(0)} mm over its underside)`);
    horse.stirrup(1, q);
    assert.ok(Math.abs(q.x + p.x) < 1e-6 && Math.abs(q.y - p.y) < 1e-6, 'the right iron is the left one\'s mirror');
  }
  for (const name of ['rider', 'far-rider'] as const) {
    const horse = new HorseBody(files, null);
    horse.setTack(true);
    const man = new Figure(read(name), null);
    const scene = new THREE.Scene();
    scene.add(horse.root, man.root);
    let boots = 0, fists = 0, reach = 0, sitLow = Infinity, sitHigh = -Infinity, lift = 0;
    for (const stand of [0, 1]) {
      const seatUp: number[] = [];
      for (let gi = -1; gi < 4; gi++) {
        const speed = gi < 0 ? 0 : GAIT_TABLE[gi].speed;
        const g = new Gait(horse.rig);
        let z = 0, up = 0, n = 0;
        for (let i = 0; i < 60 * 5; i++) {
          z += speed * dt;
          // the lens rides beside him, so the body is its nearest level and its reins are the ones drawn to the hands
          G.uCamPos.value.set(3, 1.6, z);
          g.step({ dt, x: 0, y: 0, z, yaw: 0, speed, dist: speed * dt, turn: 0 });
          horse.pose(g, { dt, x: 0, y: 0, z, yaw: 0, pitch: 0 });
          man.pose({ dt, mount: horse, stand });
          horse.reinsTo(man.grip(0, p), man.grip(1, q));
          if (i < 120) continue;
          finite(man, `${name} on the horse`);
          reach = Math.max(reach, man.short);
          horse.seat(sp, sq);
          for (let side = 0; side < 2; side++) {
            // the boot: its ankle over the tread and a little behind it, in the saddle's own frame
            man.bonePos(side === 0 ? 'footL' : 'footR', p).sub(horse.stirrup(side, q)).applyQuaternion(sq.clone().invert());
            boots = Math.max(boots, Math.abs(p.x), Math.abs(p.y - 0.088 * man.scale), Math.abs(p.z + 0.095 * man.scale));
            // the fist: on the end of its rein as it is drawn
            fists = Math.max(fists, man.grip(side, p).distanceTo(horse.reinEnd[side]));
            assert.ok(horse.reins.visible, 'his reins are drawn');
          }
          // his seat: the hips over the top of the saddle
          const hips = man.bones[BONE.hips].getWorldPosition(p).sub(sp).applyQuaternion(sq.clone().invert());
          assert.ok(Math.abs(hips.x) < 0.02 && Math.abs(hips.z) < 0.12, `${name}: his hips are over the saddle (${hips.x.toFixed(2)}, ${hips.z.toFixed(2)})`);
          if (stand === 0) { sitLow = Math.min(sitLow, hips.y); sitHigh = Math.max(sitHigh, hips.y); }
          up += hips.y;
          n++;
        }
        seatUp.push(up / n);
      }
      if (stand === 0) lift = -seatUp[2];
      else lift += seatUp[2];
    }
    assert.ok(reach < 0.01, `${name}: his boots and hands reach the horse's irons and reins (${(reach * 100).toFixed(1)} cm short at the worst)`);
    assert.ok(boots < 0.04, `${name}: each boot is on its iron's tread (${(boots * 100).toFixed(1)} cm off at the worst)`);
    assert.ok(fists < 0.03, `${name}: each fist is within 3 cm of its rein's end (${(fists * 1000).toFixed(1)} mm)`);
    // (the forward seat at the gallop lifts him off the seat by FORWARD_SEAT.rise: a half seat, still seated)
    assert.ok(sitLow > 0.06 && sitHigh < 0.2 + FORWARD_SEAT.rise, `${name}: seated, his hips ride ${(sitLow * 100).toFixed(0)} to ${(sitHigh * 100).toFixed(0)} cm over the saddle's top`);
    assert.ok(lift > 0.08, `${name}: standing in the irons at a trot lifts his seat (${(lift * 100).toFixed(0)} cm)`);
    console.log(`ok   ${name} on the horse's own saddle, at a stand and at every gait, seated and standing: boots on the treads (${(boots * 100).toFixed(1)} cm), fists on the reins' ends (${(fists * 1000).toFixed(1)} mm), nothing short (${(reach * 100).toFixed(1)} cm); his hips ${(sitLow * 100).toFixed(0)} to ${(sitHigh * 100).toFixed(0)} cm over the saddle, ${(lift * 100).toFixed(0)} cm more standing at a trot`);
  }
}

// ---- the mare heeds: her ears to the place at once, her head after, by her body's own pose
{
  const files = horseFromDisk();
  const horse = new HorseBody(files, null);
  horse.setTack(true);
  const g = new Gait(horse.rig);
  const p = new THREE.Vector3(), q = new THREE.Vector3(), w = new THREE.Vector3();
  const pos = horse.reins.geometry.attributes.position as THREE.BufferAttribute;
  const head = horse.bones.find((b) => b.name === 'head')!;
  const nose = (out: THREE.Vector3): THREE.Vector3 => out.set(0, 0, 1).transformDirection(head.matrixWorld);
  const earOf = (side: number): THREE.Euler => horse.bones.find((b) => b.name === (side === 0 ? 'ear_L' : 'ear_R'))!.rotation;
  G.uCamPos.value.set(3, 1.6, 0);
  const frame = (): void => {
    g.step({ dt, x: 0, y: 0, z: 0, yaw: 0, speed: 0, dist: 0, turn: 0 });
    horse.pose(g, { dt, x: 0, y: 0, z: 0, yaw: 0, pitch: 0 });
  };
  for (let i = 0; i < 60; i++) frame();
  const ahead = nose(new THREE.Vector3()).x;
  assert.ok(horse.heed === 0 && horse.prick === 0, 'with nothing to heed, her ears and head are her own');
  // a wolf in the grass, ahead of her and to her left
  const wolf = { x: 6, y: 0.5, z: 7 };
  const bearing = Math.atan2(wolf.x, wolf.z - files[0].bones.find((b) => b.name === 'head')!.head[2]);
  horse.attend = wolf;
  let earsAt = -1, headAt = -1;
  for (let i = 0; i < 240; i++) {
    frame();
    if (earsAt < 0 && horse.prick > 0.5 && Math.abs(horse.ears[0] - bearing) < 0.5) earsAt = i;
    if (headAt < 0 && nose(p).x - ahead > 0.3) headAt = i;
  }
  finite(horse, 'the mare heeding');
  assert.ok(earsAt >= 0 && earsAt < 20, `her ears turn to it at once (${earsAt} frames)`);
  assert.ok(headAt > earsAt + 10, `her head comes round after her ears (${headAt} frames, her ears ${earsAt})`);
  const turned = Math.asin(nose(p).x) - Math.asin(ahead);
  assert.ok(turned > 0.5 && turned < bearing + 0.05, `her head has come round toward it (${turned.toFixed(2)} rad of a bearing of ${bearing.toFixed(2)})`);
  for (let side = 0; side < 2; side++) {
    assert.ok(Math.abs(turned + earOf(side).y - bearing) < 0.25, `ear ${side} is turned the rest of the way to it`);
    assert.ok(earOf(side).x > 0.25, `ear ${side} is pricked forward`);
    // the rein still leaves the bit, which has gone round with her head
    const bit = files[0].marks!.bit!, hd = files[0].bones.find((b) => b.name === 'head')!.head;
    p.set((side === 0 ? bit[0] : -bit[0]) - hd[0], bit[1] - hd[1], bit[2] - hd[2]).applyMatrix4(head.matrixWorld);
    q.set(0, 0, 0);
    for (let c = 0; c < 4; c++) q.add(w.fromBufferAttribute(pos, side * (pos.count / 2) + c));
    q.multiplyScalar(0.25).applyMatrix4(horse.root.matrixWorld);
    assert.ok(p.distanceTo(q) < 0.005, `rein ${side} leaves her bit where her head has taken it (${(p.distanceTo(q) * 1000).toFixed(1)} mm)`);
  }
  horse.attend = null;
  for (let i = 0; i < 300; i++) frame();
  assert.ok(horse.heed === 0 && horse.prick === 0 && Math.abs(nose(p).x - ahead) < 0.01, 'and she lets it go: her head and ears are her own again');
  console.log(`ok   the mare heeds a place ${bearing.toFixed(2)} rad to her left: her ears are on it in ${earsAt} frames, her head comes ${turned.toFixed(2)} rad round after them (${headAt} frames), her reins stay on her bit, and she lets it go`);
}
