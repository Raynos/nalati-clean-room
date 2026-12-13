// Packs what Blender built (build/<beast>.json, from blender/build.py) into
// the game's files: public/bodies/<beast>.glb, -mid.glb and -far.glb (the
// three levels, one skeleton), beside the maps blender/bake.py wrote into
// public/bodies/<beast>/. files.json records what was made, by its bytes.
//
// A beast's younger or lesser kin are made here from the same build: the
// body and its skeleton are carried through one smooth change of shape
// (KIN below), so they share its maps and its rig and are not it scaled.
//
//   node tools/beasts/room/pack.mjs wolf
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeBeastGlb } from './glb.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const name = process.argv[2] ?? 'wolf';
const out = join(root, '../../../public/bodies');
const doc = JSON.parse(readFileSync(join(root, 'build', name + '.json'), 'utf8'));

const sstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/**
 * The kin of a beast: a name and where a place of the grown body (x, y up, z to its nose, m) goes on this one.
 * The yearling wolf: a year old and nearly a wolf's height, but not yet filled out. Longer in the leg for its
 * trunk, the brisket not yet let down, narrow through the chest and the neck, a head a little big for it and ears
 * it has yet to grow into; then the whole of it smaller.
 */
const KIN = {
  wolf: [{
    name: 'wolf-yearling',
    size: 0.86,
    warp([x, y, z]) {
      // the legs longer: everything from the elbow down is stretched, and what stands on it rides up
      const leg = 0.42;
      y = y < leg ? y * 1.045 : y + leg * 0.045;
      // the brisket and the belly not let down: the trunk's under side comes up, most between the legs
      const under = sstep(0.66, 0.44, y) * sstep(-0.40, -0.24, z) * sstep(0.46, 0.30, z);
      y += 0.034 * under * sstep(0.16, 0.0, Math.abs(x) - 0.02);
      // narrow all through
      x *= 0.9;
      // the head a little big for it
      const head = sstep(0.54, 0.62, z) * sstep(0.60, 0.72, y);
      const c = [0, 0.868, 0.575];
      x = c[0] + (x - c[0]) * (1 + 0.07 * head);
      y = c[1] + (y - c[1]) * (1 + 0.05 * head);
      z = c[2] + (z - c[2]) * (1 + 0.04 * head);
      // and the ears it has yet to grow into
      const ear = sstep(0.945, 0.985, y) * sstep(0.50, 0.56, z);
      const e = [Math.sign(x) * 0.05, 0.945, 0.60];
      x = e[0] + (x - e[0]) * (1 + 0.16 * ear);
      y = e[1] + (y - e[1]) * (1 + 0.18 * ear);
      z = e[2] + (z - e[2]) * (1 + 0.16 * ear);
      return [x, y, z];
    },
  }],
};

const made = existsSync(join(root, 'files.json')) ? JSON.parse(readFileSync(join(root, 'files.json'), 'utf8')) : {};
function pack(as, at, marks) {
  const FILES = { near: `${as}.glb`, mid: `${as}-mid.glb`, far: `${as}-far.glb` };
  const skeleton = { bones: doc.skeleton.bones.map((b) => ({ ...b, head: at(b.head) })) };
  for (const lv of doc.levels) {
    const body = { ...lv.body, position: [] };
    for (let i = 0; i < lv.body.position.length; i += 3) body.position.push(...at(lv.body.position.slice(i, i + 3)));
    const extras = {
      name: as, marks,
      // the maps: public/bodies/<dir>/<dir>-n.png, -c.png, -f.png; and the other levels of this body, nearest first
      pelt: { dir: doc.maps ?? doc.name, levels: [FILES.mid.replace('.glb', ''), FILES.far.replace('.glb', '')] },
    };
    const glb = writeBeastGlb(body, skeleton, extras);
    writeFileSync(join(out, FILES[lv.name]), glb);
    made[FILES[lv.name]] = createHash('sha256').update(glb).digest('hex');
    console.log(`${FILES[lv.name]}: ${body.index.length / 3} triangles, ${body.position.length / 3} vertices, ${skeleton.bones.length} bones, ${(glb.length / 1024).toFixed(0)} kB`);
  }
}
pack(doc.name, (p) => p, doc.marks);
for (const kin of KIN[doc.name] ?? []) {
  const at = (p) => kin.warp(p).map((v) => +(v * kin.size).toFixed(5));
  // the marks: a place goes where the body went; a sole's z and a length by its size alone
  const marks = {};
  for (const [k, v] of Object.entries(doc.marks)) {
    marks[k] = Array.isArray(v) ? at(v) : typeof v === 'number' ? (k === 'height' ? at([0, v, 0.3])[1] : +(v * kin.size).toFixed(5)) : v;
  }
  pack(kin.name, at, marks);
}
for (const m of ['n', 'c', 'f']) {
  const file = `${name}/${name}-${m}.png`;
  if (existsSync(join(out, file))) made[file] = createHash('sha256').update(readFileSync(join(out, file))).digest('hex');
}
const sorted = {};
for (const k of Object.keys(made).sort()) sorted[k] = made[k];
writeFileSync(join(root, 'files.json'), JSON.stringify(sorted, null, 1) + '\n');
