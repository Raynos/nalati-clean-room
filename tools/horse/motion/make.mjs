#!/usr/bin/env node
// The horse's gaits (order 2.8): the free motion library's strides (route C,
// chosen after the bake-off), fitted to the gait table (fit.mjs) and written
// to public/horse/<gait>.json, which every horse in the game moves by.
//
//   node tools/horse/motion/make.mjs            write public/horse/{walk,trot,canter,gallop}.json
//   node tools/horse/motion/make.mjs --check    are they what the numbers in the repo make? (the test runs it)
//   node tools/horse/motion/make.mjs --glb      read the library's strides again from its file first (refs/)
//
// The library (Quaternius's horse) has two strides: a walk and a gallop on
// the left lead. Each gait keeps the table's footfalls (src/actors/gait.ts,
// GAIT_TABLE): the walk's four beats, the trot's two, the canter's three and
// the gallop's four with its moment in the air.
//   walk    the library's walk; a third of its pitch (a level back).
//   gallop  the library's gallop, put on the right lead (left and right
//           swapped; the left lead is the gait model's mirror of it).
//   canter  the same gallop, its trunk slid onto the canter's three beats
//           (the diagonal pair's footfall is its hind foot's), with 0.4 of
//           its pitch and 0.6 of its rise: a canter rocks less than a
//           gallop, and more of it has a hind leg run out before its time.
//   The quick gaits' swings go over the ground at the row's stride, off an
//   even pace by the library's own metres (fit.mjs, `stride`): the library's
//   gallop is a slow one, half our gallop's stride, and scaled to ours its
//   hoofs would fall far behind the body and reach far ahead of it. Their
//   swings are blurred over BLUR of themselves, and no hoof reaches past
//   where it will land (fit.mjs, REACH_ON).
//   trot    the library has none. Its legs are halfway between the
//           library's walk and its gallop (each foot's swing, curve by
//           curve, in its own time); its back is the walk's, which rises
//           and falls twice a stride as a trot's does, at twice the height,
//           with a third of its pitch and half its nod (a trotting horse
//           carries his head still).
// The library's strides are kept in data/ as read from its file (library.mjs;
// the file itself is not in the repo). The film route (film.mjs, the traced
// plate in data/) lost the bake-off; it is kept, and makes nothing the game uses.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAIT_TABLE } from '../../../src/actors/gait.ts';
import { MIRROR, fit, gaitText } from './fit.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '../../..');
const args = process.argv.slice(2);
const HOCK = 0.6;
const QUICK_LIFT = 0.55;
const QUICK_LAND = 0.4;
const BLUR = 0.04;
const DATA = (clip) => join(HERE, `data/quaternius-${clip.toLowerCase()}.cycle.json`);
if (args.includes('--glb')) {
  for (const clip of ['Walk', 'Gallop']) process.stdout.write(execFileSync(process.execPath, [join(HERE, 'library.mjs'), '--clip', clip, '--out', DATA(clip)], { encoding: 'utf8' }));
}
const walk = JSON.parse(readFileSync(DATA('Walk'), 'utf8'));
const gallop = JSON.parse(readFileSync(DATA('Gallop'), 'utf8'));
const row = (name) => GAIT_TABLE.find((r) => r.name === name);
const about = (what) => `${what} (order 2.8: the free motion library, fitted to the gait table), as the gait model takes it (src/actors/gait.ts, GaitSource). Made by tools/horse/motion/make.mjs.`;
/** two swings, curve by curve, halfway */
const between = (a, b) => a.map((w, j) => Object.fromEntries(Object.keys(w).map((k) => [k, w[k].map((v, i) => (v + b[j][k][i]) / 2)])));

const files = {};
// The quick gaits' trunk (`low`, m under its height at rest): the canter 0.06, the gallop 0.12. They were 0.28 and
// 0.2, and he ran crouched (the gaits board, docs/look/horse/gaits.jpg). The gallop goes no higher than 0.12: above
// it a hind leg just off the ground on a 15 degree slope falls short of its hoof (tests/horse-walks.test.ts).
{
  const f = fit(walk, { down: row('walk').down, pitch: 1 / 3 });
  files.walk = gaitText(about("The walk: the library's walk"), f.trunk, f.swing);
}
{
  const f = fit(gallop, { down: row('gallop').down, map: MIRROR, stride: row('gallop').stride, duty: row('gallop').duty, blur: BLUR, hockMax: HOCK, land: QUICK_LAND, low: 0.12, lift: QUICK_LIFT, quintic: true });
  files.gallop = gaitText(about("The gallop: the library's gallop, on the right lead"), f.trunk, f.swing);
}
{
  const f = fit(gallop, { down: row('canter').down, map: MIRROR, pitch: 0.4, bounce: 0.6, stride: row('canter').stride, duty: row('canter').duty, blur: BLUR, hockMax: HOCK, land: QUICK_LAND, low: 0.06, lift: QUICK_LIFT, quintic: true });
  files.canter = gaitText(about("The canter: the library's gallop on the canter's three beats, on the right lead"), f.trunk, f.swing);
}
{
  const back = fit(walk, { down: row('trot').down, pitch: 1 / 3, bounce: 2, nod: 0.5 });
  const legs = between(fit(walk, { legs: true, stride: row('trot').stride, duty: row('trot').duty, blur: BLUR, hockMax: HOCK, land: QUICK_LAND, landWay: QUICK_LAND }).swing, fit(gallop, { legs: true, map: MIRROR, stride: row('trot').stride, duty: row('trot').duty, blur: BLUR, hockMax: HOCK, land: QUICK_LAND, landWay: QUICK_LAND }).swing);
  files.trot = gaitText(about("The trot: legs halfway between the library's walk and gallop, the walk's back at twice its rise"), back.trunk, legs);
}

let same = true;
for (const [name, text] of Object.entries(files)) {
  const out = join(ROOT, 'public/horse', name + '.json');
  if (args.includes('--check')) {
    const ok = existsSync(out) && readFileSync(out, 'utf8') === text;
    same &&= ok;
    if (!ok) console.log(`make: public/horse/${name}.json differs: run node tools/horse/motion/make.mjs`);
  } else writeFileSync(out, text);
}
if (args.includes('--check')) {
  if (same) console.log('make: same (public/horse/walk, trot, canter, gallop)');
  process.exit(same ? 0 : 1);
}
console.log('make: public/horse/walk, trot, canter, gallop written');
