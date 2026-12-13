// The candidate bodies of the horse (docs/V2-BUILD.md 7.2, order 2.7): each
// file in public/horse/ is a body the game can wear (?horse=a or b). This
// test reads each one as the game does and fails when:
//   - it is not on the shared skeleton (tools/horse/skeleton.json): a bone
//     missing, out of order or out of place;
//   - it is over 7.2's nearest count, 14,000 triangles, or a vertex has no
//     weight;
//   - driven by the gait model at a stand and at a walk on level ground, a
//     leg cannot reach its footfall, a planted hoof's toe or heel leaves
//     the ground it was put down on, or a number is not a number.
// Run: node tests/horse-body.test.ts

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Gait } from '../src/actors/gait.ts';
import { HorseBody } from '../src/actors/horse-body.ts';
import { parseHorseGlb } from '../src/actors/horse-glb.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const skeleton = JSON.parse(readFileSync(join(root, 'tools/horse/skeleton.json'), 'utf8')) as { bones: { name: string; parent?: string | null; head: number[] }[] };

for (const letter of ['a', 'b']) {
  const path = join(root, 'public/horse', letter + '.glb');
  assert.ok(existsSync(path), `public/horse/${letter}.glb is there (node tools/horse/make.mjs --key <keyfile>)`);
  const bytes = readFileSync(path);
  const glb = parseHorseGlb(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);

  // the shared skeleton, bone for bone
  assert.equal(glb.bones.length, skeleton.bones.length, `${letter}: ${skeleton.bones.length} bones`);
  skeleton.bones.forEach((b, i) => {
    const have = glb.bones[i];
    assert.equal(have.name, b.name, `${letter}: bone ${i} is ${b.name}`);
    assert.equal(have.parent < 0 ? null : glb.bones[have.parent].name, b.parent ?? null, `${letter}: ${b.name} hangs from ${b.parent}`);
    for (let k = 0; k < 3; k++) assert.ok(Math.abs(have.head[k] - b.head[k]) < 2e-3, `${letter}: ${b.name} is where the skeleton has it`);
  });
  const triangles = glb.index.length / 3;
  assert.ok(triangles <= 14000, `${letter}: ${triangles} triangles is within 7.2's nearest count`);
  for (let v = 0; v < glb.weights.length / 4; v++) {
    const sum = glb.weights[v * 4] + glb.weights[v * 4 + 1] + glb.weights[v * 4 + 2] + glb.weights[v * 4 + 3];
    assert.ok(Math.abs(sum - 1) < 1e-3, `${letter}: vertex ${v} has its weights`);
  }

  // on the gait model: a stand, then a walk
  const body = new HorseBody(glb, null);
  const sole = [0, 0, 0];
  for (const [name, speed] of [['stand', 0], ['walk', 1.9]] as const) {
    const g = new Gait(body.rig);
    const dt = 1 / 60;
    let z = 0, worst = 0, short = 0;
    for (let i = 0; i < 60 * 8; i++) {
      z += speed * dt;
      g.step({ dt, x: 0, y: 0, z, yaw: 0, speed, dist: speed * dt, turn: 0 });
      body.pose(g, { dt, x: 0, y: 0, z, yaw: 0, pitch: 0 });
      if (i < 120) continue;
      for (let f = 0; f < 4; f++) {
        const F = g.feet[f];
        body.sole(f, sole);
        assert.ok(Number.isFinite(sole[0] + sole[1] + sole[2]), `${letter}: foot ${f} is somewhere at a ${name}`);
        short = Math.max(short, body.short[f]);
        // a planted hoof may roll onto its toe or heel, which moves the sole's middle by less than half a hoof
        if (F.down) worst = Math.max(worst, Math.hypot(sole[0] - F.ax, sole[1] - F.ay, sole[2] - F.az));
      }
    }
    assert.ok(short < 1e-3, `${letter}: every leg reaches its footfall at a ${name} (short by ${(short * 1000).toFixed(1)} mm)`);
    assert.ok(worst < (speed ? 0.045 : 0.002), `${letter}: a planted sole stays on its footfall at a ${name} (off by ${(worst * 1000).toFixed(1)} mm)`);
    console.log(`ok   candidate ${letter.toUpperCase()} at a ${name}: ${triangles} triangles, ${glb.bones.length} bones; every leg reaches; a planted sole within ${(worst * 1000).toFixed(1)} mm of its footfall`);
  }
}
