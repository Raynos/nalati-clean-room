// Packs what Blender built (build/<beast>.json, from blender/build.py) into
// the game's files: public/bodies/<beast>.glb, -mid.glb and -far.glb (the
// three levels, one skeleton), beside the maps blender/bake.py wrote into
// public/bodies/<beast>/, which are made lossless WebP here (the load budget,
// docs/FEEL.md: a 1.4 MB PNG held a frame half a second as it was read). The
// fur's locks are one file for every beast whose locks are the same
// (public/bodies/pelt-f.webp). files.json records what was made, by its bytes.
//
// A beast's younger or lesser kin are made here from the same build: the
// body and its skeleton are carried through one smooth change of shape
// (KIN below), so they share its maps and its rig and are not it scaled.
//
//   node tools/beasts/room/pack.mjs wolf
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
      const ear = sstep(0.958, 0.998, y) * sstep(0.50, 0.56, z);
      const e = [Math.sign(x) * 0.05, 0.958, 0.60];
      x = e[0] + (x - e[0]) * (1 + 0.16 * ear);
      y = e[1] + (y - e[1]) * (1 + 0.18 * ear);
      z = e[2] + (z - e[2]) * (1 + 0.16 * ear);
      return [x, y, z];
    },
  }],
};

const made = existsSync(join(root, 'files.json')) ? JSON.parse(readFileSync(join(root, 'files.json'), 'utf8')) : {};
// ---- the maps: each PNG the bake wrote becomes a lossless WebP of the same pixels (-exact keeps the colour under
// a clear texel: the relief's and the coat's fourth channel is not a cut-out), and the PNG goes
for (const m of ['n', 'c', 'f']) for (const ext of ['png', 'webp']) delete made[`${name}/${name}-${m}.${ext}`];
// The phone's maps: the relief and the coat at half the size each way (512), a quarter of the memory. Each of the
// four channels is halved by itself (a mean of four texels): the fourth is not a cut-out, so nothing is weighed by it.
const SMALL = 512;
function small(webp) {
  const to = webp.replace(/\.webp$/, `-${SMALL}.webp`), png = to.replace(/\.webp$/, '.png');
  execFileSync('/opt/homebrew/bin/magick', [webp, '-alpha', 'on', '-channel', 'RGBA', '-separate', '-scale', `${SMALL}x${SMALL}`, '-channel', 'RGBA', '-combine', '-set', 'colorspace', 'sRGB', png]);
  execFileSync('/opt/homebrew/bin/cwebp', ['-quiet', '-lossless', '-exact', png, '-o', to]);
  rmSync(png);
  return to;
}
const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const SHARED_FUR = 'pelt-f';
let fur;
for (const m of ['n', 'c', 'f']) {
  const png = join(out, `${name}/${name}-${m}.png`), webp = png.replace(/\.png$/, '.webp');
  if (existsSync(png)) {
    execFileSync('/opt/homebrew/bin/cwebp', ['-quiet', '-lossless', '-exact', png, '-o', webp]);
    rmSync(png);
  }
  if (!existsSync(webp)) {
    // a repack with no new bake: locks that were found the same as the shared file went into it then
    if (m === 'f' && existsSync(join(out, SHARED_FUR + '.webp'))) {
      fur = SHARED_FUR;
      made[SHARED_FUR + '.webp'] = sha(join(out, SHARED_FUR + '.webp'));
    }
    continue;
  }
  if (m === 'f') {
    // the locks: the first beast packed gives the shared file; one whose locks are the same wears it
    const shared = join(out, SHARED_FUR + '.webp');
    if (!existsSync(shared)) writeFileSync(shared, readFileSync(webp));
    if (sha(shared) === sha(webp)) {
      rmSync(webp);
      fur = SHARED_FUR;
      made[SHARED_FUR + '.webp'] = sha(shared);
      continue;
    }
  }
  made[`${name}/${name}-${m}.webp`] = sha(webp);
  if (m !== 'f') made[`${name}/${name}-${m}-${SMALL}.webp`] = sha(small(webp));
}

function pack(as, at, marks) {
  const FILES = { near: `${as}.glb`, mid: `${as}-mid.glb`, far: `${as}-far.glb` };
  const skeleton = { bones: doc.skeleton.bones.map((b) => ({ ...b, head: at(b.head) })) };
  for (const lv of doc.levels) {
    const body = { ...lv.body, position: [] };
    for (let i = 0; i < lv.body.position.length; i += 3) body.position.push(...at(lv.body.position.slice(i, i + 3)));
    const extras = {
      name: as, marks,
      // the maps: public/bodies/<dir>/<dir>-n.webp, -c.webp, and the fur's locks (-f.webp, or the shared file `fur`
      // names); and the other levels of this body, nearest first
      // (and `crown`: how many triangles at the end of this level are its antlers or horns, if it has any)
      pelt: { dir: doc.maps ?? doc.name, ...(fur ? { fur } : {}), levels: [FILES.mid.replace('.glb', ''), FILES.far.replace('.glb', '')], ...(lv.crown ? { crown: lv.crown } : {}) },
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
const sorted = {};
for (const k of Object.keys(made).sort()) sorted[k] = made[k];
writeFileSync(join(root, 'files.json'), JSON.stringify(sorted, null, 1) + '\n');
