// Packs what Blender built (build/horse.json, from blender/build.py) into
// the game's own layout (glb.mjs here): one GLB a level, one mesh,
// one primitive, the body's triangles first, then his tack, then the laid
// reins; places-only bones; the marks in asset.extras.horse.
//
//   node tools/horse/room/pack.mjs
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeHorseGlb, countsOf } from './glb.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const out = join(root, '../../../public/horse');
const doc = JSON.parse(readFileSync(join(root, 'build/horse.json'), 'utf8'));
const FILES = { near: 'horse.glb', mid: 'horse-mid.glb', far: 'horse-far.glb' };
mkdirSync(out, { recursive: true });
const report = {};
for (const lv of doc.levels) {
  const model = { position: [], normal: [], uv: [], color: [], joints: [], weights: [], index: [], helpers: doc.helpers };
  const parts = { body: 0, tack: 0, reins: 0 };
  for (const name of ['body', 'tack', 'reins']) {
    const p = lv.parts[name];
    if (!p) continue;
    const at = model.position.length / 3;
    for (const k of ['position', 'normal', 'uv', 'color', 'joints', 'weights']) for (const v of p[k]) model[k].push(v);
    for (const i of p.index) model.index.push(i + at);
    parts[name] = p.index.length / 3;
  }
  model.marks = { parts, ...doc.marks };
  const glb = writeHorseGlb(model);
  writeFileSync(join(out, FILES[lv.name]), glb);
  report[lv.name] = { ...countsOf(model), parts, bytes: glb.length };
  console.log(`${FILES[lv.name]}: ${report[lv.name].triangles} triangles (body ${parts.body}, tack ${parts.tack}, reins ${parts.reins}), ${report[lv.name].vertices} vertices, ${report[lv.name].bonesWeighted} bones weighted, ${glb.length} bytes`);
}
writeFileSync(join(root, 'build/pack.json'), JSON.stringify(report, null, 1) + '\n');
// the skin as the game fetches it: the relief lossless WebP, half the PNG's bytes, and the phone's at 1024; the coat's
// tone and shade lossy at 92 with its alpha (the hair's cut) exact, 94 KB where lossless was 464 KB at 37-41 dB (the load
// budget, docs/FEEL.md: the title waits for these, and a 2048 map is 22 MB on the graphics side)
const SKIN = [['horse-n.png', 'horse-n.webp', 0], ['horse-m.png', 'horse-m.webp', 0, 92], ['horse-n.png', 'horse-n-1k.webp', 1024]];
for (const [src, dst, size, q] of SKIN) {
  const from = join(out, src);
  if (!existsSync(from)) continue;
  let png = from;
  if (size) {
    png = join(root, 'build', dst.replace('.webp', '.png'));
    execFileSync('/opt/homebrew/bin/magick', [from, '-resize', `${size}x${size}`, '-define', 'png:color-type=6', png]);
  }
  execFileSync('/opt/homebrew/bin/cwebp', ['-quiet', ...(q ? ['-q', String(q), '-alpha_q', '100'] : ['-lossless']), '-exact', png, '-o', join(out, dst)]);
}
// what was made, by its bytes: the game's test holds public/horse/ to this (Blender does not run in a test)
const made = {};
for (const name of [...Object.values(FILES), 'horse-n.png', 'horse-m.png', ...SKIN.map((s) => s[1])]) {
  const path = join(out, name);
  if (existsSync(path)) made[name] = createHash('sha256').update(readFileSync(path)).digest('hex');
}
writeFileSync(join(root, 'files.json'), JSON.stringify(made, null, 1) + '\n');
