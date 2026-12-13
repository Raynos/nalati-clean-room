#!/usr/bin/env node
// The horse's walk (order 2.8): the free motion library's stride (route C,
// chosen after the bake-off), fitted to the gait table (fit.mjs) and
// written to public/horse/walk.json, which every horse in the game walks by.
//
//   node tools/horse/motion/make.mjs            write public/horse/walk.json
//   node tools/horse/motion/make.mjs --check    is it what the numbers in the repo make? (the test runs it)
//   node tools/horse/motion/make.mjs --glb      read the library's stride again from its file first (refs/)
//
// The library's stride is kept in data/ as read from its file (library.mjs;
// the file itself is not in the repo). The film route (film.mjs, the traced
// plate in data/) lost the bake-off; it is kept, and makes nothing the game uses.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { walkFile } from './fit.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '../../..');
const args = process.argv.slice(2);
const LIB = join(HERE, 'data/quaternius-walk.cycle.json');
if (args.includes('--glb')) process.stdout.write(execFileSync(process.execPath, [join(HERE, 'library.mjs'), '--out', LIB], { encoding: 'utf8' }));
const { text } = walkFile(JSON.parse(readFileSync(LIB, 'utf8')));
const OUT = join(ROOT, 'public/horse/walk.json');

if (args.includes('--check')) {
  const same = existsSync(OUT) && readFileSync(OUT, 'utf8') === text;
  console.log(same ? 'make: same (public/horse/walk.json)' : 'make: differs: run node tools/horse/motion/make.mjs');
  process.exit(same ? 0 : 1);
}
writeFileSync(OUT, text);
console.log('make: public/horse/walk.json written');
