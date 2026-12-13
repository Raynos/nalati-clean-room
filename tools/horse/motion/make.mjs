#!/usr/bin/env node
// The bake-off's walks (order 2.8): each route's stride, fitted to our horse
// (fit.mjs), dealt the numbers 1 and 2 at random and written to
// public/horse/walk-1.json and walk-2.json, where ?walk=1 or ?walk=2 puts
// them on every horse in the game. Which route has which number is the
// answer key, kept outside the repo (nalati-side/keys/2.8-horse-walk.json)
// so that whoever judges the clips does not know.
//
//   node tools/horse/motion/make.mjs            make the walks (a deal is kept once made)
//   node tools/horse/motion/make.mjs --check    are the walks what the numbers in the repo make? (the test runs it)
//   node tools/horse/motion/make.mjs --glb      read the library's stride again from its file first (refs/)
//
// The routes' strides are kept in data/: the library's as read from its file
// (library.mjs; the file itself is not in the repo), the film's as the points
// traced on the plate (film.mjs makes the stride from them each time).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { walkFile } from './fit.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '../../..');
const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const KEY = join(homedir(), 'projects/game-demos/nalati-side/keys/2.8-horse-walk.json');
const run = (script, out) => execFileSync(process.execPath, [join(HERE, script), '--out', out], { encoding: 'utf8' });

const tmp = mkdtempSync(join(tmpdir(), 'horse-walk-'));
const LIB = join(HERE, 'data/quaternius-walk.cycle.json');
if (args.includes('--glb')) process.stdout.write(run('library.mjs', LIB));
run('film.mjs', join(tmp, 'film.cycle.json'));
const walks = {
  library: walkFile(JSON.parse(readFileSync(LIB, 'utf8'))),
  film: walkFile(JSON.parse(readFileSync(join(tmp, 'film.cycle.json'), 'utf8'))),
};
const file = (n) => join(ROOT, 'public/horse/walk-' + n + '.json');

if (CHECK) {
  // as a set: the check does not need the key, and does not tell which is which
  const have = ['1', '2'].map((n) => (existsSync(file(n)) ? readFileSync(file(n), 'utf8') : '')).sort();
  const want = Object.values(walks).map((w) => w.text).sort();
  const same = have[0] === want[0] && have[1] === want[1];
  console.log(same ? 'make: same (public/horse/walk-1.json and walk-2.json)' : 'make: differs: run node tools/horse/motion/make.mjs');
  process.exit(same ? 0 : 1);
}

let key = existsSync(KEY) ? JSON.parse(readFileSync(KEY, 'utf8')) : null;
if (!key) {
  const flip = Math.random() < 0.5;
  key = {
    order: '2.8',
    what: 'which route made which candidate walk (public/horse/walk-N.json, docs/look/horse-walk/route-N-*.mp4)',
    1: flip ? 'film' : 'library',
    2: flip ? 'library' : 'film',
    routes: { library: 'route C: Quaternius Horse walk (CC0), tools/horse/motion/library.mjs', film: 'route E: Muybridge plate 574 traced by hand, tools/horse/motion/film.mjs' },
    dealt: new Date().toISOString(),
  };
  mkdirSync(dirname(KEY), { recursive: true });
  writeFileSync(KEY, JSON.stringify(key, null, 2) + '\n');
}
for (const n of ['1', '2']) writeFileSync(file(n), walks[key[n]].text);
console.log('make: walk-1.json and walk-2.json written (the deal is in nalati-side/keys/2.8-horse-walk.json)');
