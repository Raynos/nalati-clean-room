#!/usr/bin/env node
// The gate's own test (order 1.1's "Done when"): the gate is given one check
// that fails and is listed, one that fails and is not listed, and one listed
// check that passes, and must answer pass, fail, fail. The gate runs this as
// its `gate-self-test` line; run it alone with `node tools/gate/self-test.mjs`.
// It also checks that a missing expected-red.json is an empty list.

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const gate = join(dirname(fileURLToPath(import.meta.url)), 'gate.mjs');
const tmp = mkdtempSync(join(tmpdir(), 'gate-self-test-'));

/** A folder holding one machine that passes or fails. */
function checks(dir, name, ok) {
  const d = join(tmp, dir);
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, name + '.mjs'),
    `export const name = ${JSON.stringify(name)};\n` +
    `export async function run() { return { ok: ${ok}, line: ${JSON.stringify(ok ? 'fine' : 'broken on purpose')} }; }\n`);
  return d;
}
function red(file, list) {
  const f = join(tmp, file);
  writeFileSync(f, JSON.stringify(list));
  return f;
}

const cases = [
  { what: 'fails and is listed', want: 'pass', dir: checks('a', 'red-listed', false), exp: red('a.json', ['red-listed']) },
  { what: 'fails and is not listed', want: 'fail', dir: checks('b', 'red-unlisted', false), exp: red('b.json', []) },
  { what: 'is listed and passes', want: 'fail', dir: checks('c', 'green-listed', true), exp: red('c.json', ['green-listed']) },
  { what: 'fails, no expected-red.json', want: 'fail', dir: checks('d', 'red-no-file', false), exp: join(tmp, 'none.json') },
  { what: 'passes, no expected-red.json', want: 'pass', dir: checks('e', 'green-no-file', true), exp: join(tmp, 'none.json') },
];

let bad = 0;
const answers = [];
for (const c of cases) {
  const r = spawnSync(process.execPath, [gate, '--no-base', '--checks', c.dir, '--expected', c.exp], { encoding: 'utf8' });
  const got = r.status === 0 ? 'pass' : r.status === 1 ? 'fail' : `error ${r.status}`;
  const last = (r.stdout + r.stderr).trim().split('\n').pop();
  answers.push(got);
  const ok = got === c.want;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'BAD '} a check that ${c.what}: gate says ${got} (want ${c.want}): ${last}`);
}
rmSync(tmp, { recursive: true, force: true });
console.log(bad ? `self-test: ${bad} wrong` : `self-test: the gate answers ${answers.join(', ')}`);
process.exit(bad ? 1 : 0);
