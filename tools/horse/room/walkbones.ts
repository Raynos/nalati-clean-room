// The walk as the skin sees it: every bone's place and turn (in the horse's own frame) at each of the deformation
// check's frames (tools/horse/deform.ts: 60 a second, two strides). blender/relax.py fits the skin's weights to these.
// The bones are the skeleton's and the helpers' (a rule, not a mesh), so any body built with the same helpers will do.
//   node tools/horse/room/walkbones.ts        -> build/walk-bones.json, build/walk-bones.bin (frames x bones x 3x4, float32)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GAIT_TABLE, Gait, setGaitSource, type GaitSource } from '../../../src/actors/gait.ts';
import { GAIT_FILES, HorseBody } from '../../../src/actors/horse-body.ts';
import { parseHorseGlb } from '../../../src/actors/horse-glb.ts';

const root = dirname(fileURLToPath(import.meta.url));
const game = join(root, '../../..');
const bytes = readFileSync(join(game, 'public/horse/horse.glb'));
const glb = parseHorseGlb(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
GAIT_FILES.forEach((file, i) => setGaitSource(i + 1, JSON.parse(readFileSync(join(game, 'public', file), 'utf8')) as GaitSource));
const body = new HorseBody([glb], null);
new THREE.Scene().add(body.root);
const bones = body.bones;
const row = GAIT_TABLE[0];
const g = new Gait(body.rig);
const DT = 1 / 60, SUB = 16, HDT = DT / SUB, FROM = 3, STRIDES = 2;
const out: number[] = [];
const inv = new THREE.Matrix4(), m = new THREE.Matrix4();
let z = 0, started = -1, frames = 0;
for (let n = 0; g.phase < FROM + STRIDES && n < 400000; n++) {
  const dist = row.speed * HDT;
  z += dist;
  g.step({ dt: HDT, x: 0, y: 0, z, yaw: 0, speed: row.speed, dist, turn: 0, ground: () => 0, pitch: 0 });
  body.poseBones(g, { dt: HDT, x: 0, y: 0, z, yaw: 0, pitch: 0, clock: n * HDT });
  if (g.phase < FROM - 2 / 60) continue;
  if (started < 0) started = n;
  if ((n - started) % SUB) continue;
  inv.copy(body.root.matrixWorld).invert();
  for (const b of bones) {
    m.multiplyMatrices(inv, b.matrixWorld);
    const e = m.elements; // column-major
    out.push(e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]);
  }
  frames++;
}
writeFileSync(join(root, 'build/walk-bones.bin'), Buffer.from(new Float32Array(out).buffer));
writeFileSync(join(root, 'build/walk-bones.json'), JSON.stringify({ frames, names: bones.map((b) => b.name) }));
console.log(`walk-bones: ${frames} frames of ${bones.length} bones`);
