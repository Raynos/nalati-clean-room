#!/usr/bin/env node
// Make the candidate bodies of order 2.7 and put each where the game loads
// it: public/horse/<letter>.glb. Which route made which letter is in a key
// file outside the repo, so the people who choose between them do not know.
//
//   node tools/horse/make.mjs --key /path/to/2.7-horse-body.json
//
// The key is { "a": "<route>", "b": "<route>" }, a route being the name of a
// folder here that holds a maker (tools/horse/<route>/). When the key file
// does not exist it is written, the letters dealt at random.
import { execFileSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { countsOf, writeHorseGlb } from './glb.mjs';
import { pack } from './pack.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const args = process.argv.slice(2);
const ki = args.indexOf('--key');
if (ki < 0 || !args[ki + 1]) {
  console.error('usage: node tools/horse/make.mjs --key <keyfile.json>');
  process.exit(2);
}
const keyPath = resolve(args[ki + 1]);
const ROUTES = ['blender', 'code'];

let key;
if (existsSync(keyPath)) key = JSON.parse(readFileSync(keyPath, 'utf8'));
else {
  const first = randomInt(2);
  key = { order: '2.7', what: 'which route made which candidate body of the horse', a: ROUTES[first], b: ROUTES[1 - first], dealt: new Date().toISOString() };
  mkdirSync(dirname(keyPath), { recursive: true });
  writeFileSync(keyPath, JSON.stringify(key, null, 2) + '\n');
  console.log('dealt the letters; the key is at ' + keyPath);
}

const makers = {
  /** the body built in code: lofted rings */
  async code(out) {
    const { buildHorse } = await import('./code/build.mjs');
    const model = buildHorse(1);
    writeFileSync(out, writeHorseGlb(model));
    return countsOf(model);
  },
  /** the body made by the Blender script, then packed into the game's layout */
  async blender(out) {
    const blender = process.env.BLENDER ?? (existsSync('/opt/homebrew/bin/blender') ? '/opt/homebrew/bin/blender' : '/Applications/Blender.app/Contents/MacOS/Blender');
    const dir = mkdtempSync(join(tmpdir(), 'horse-'));
    try {
      const raw = join(dir, 'raw.glb');
      execFileSync(blender, ['--background', '--factory-startup', '--python', join(HERE, 'blender/horse.py'), '--', raw], { stdio: ['ignore', 'pipe', 'pipe'] });
      return pack(raw, out);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
};

mkdirSync(join(ROOT, 'public/horse'), { recursive: true });
for (const letter of ['a', 'b']) {
  const route = key[letter];
  if (!makers[route]) throw new Error(`the key names no maker for ${letter}`);
  const out = join(ROOT, 'public/horse', letter + '.glb');
  const c = await makers[route](out);
  // the route is not printed: this output may be read by someone who must not know it
  console.log(`candidate ${letter.toUpperCase()}: public/horse/${letter}.glb, ${c.triangles} triangles, ${c.vertices} vertices, ${c.bones ?? 45} bones`);
}
