#!/usr/bin/env node
// The gate's own test (order 1.1's "Done when"): the gate is given one check
// that fails and is listed, one that fails and is not listed, and one listed
// check that passes, and must answer pass, fail, fail. The gate runs this as
// its `gate-self-test` line; run it alone with `node tools/gate/self-test.mjs`.
// It also checks that a missing expected-red.json is an empty list, that a
// check that runs past its time fails the gate as `<name>:timeout` whatever
// the red file lists (order 1.11), and runs the fault probes' judges on
// made-up readings (tools/gate/probes/logic-test.mjs).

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
/** A folder holding one machine that never ends, with a one-second time limit. */
function hangs(dir, name) {
  const d = join(tmp, dir);
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, name + '.mjs'),
    `export const name = ${JSON.stringify(name)};\nexport const timeout = 1;\n` +
    `export async function run() { await new Promise(() => {}); }\n`);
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
  { what: 'times out and is listed by name', want: 'fail', timeout: 'slow:timeout', dir: hangs('f', 'slow'), exp: red('f.json', ['slow']) },
  { what: 'times out and its timeout is listed', want: 'fail', timeout: 'slow2:timeout', dir: hangs('g', 'slow2'), exp: red('g.json', ['slow2:timeout']) },
];

let bad = 0;
const answers = [];
for (const c of cases) {
  const r = spawnSync(process.execPath, [gate, '--no-base', '--checks', c.dir, '--expected', c.exp], { encoding: 'utf8' });
  const got = r.status === 0 ? 'pass' : r.status === 1 ? 'fail' : `error ${r.status}`;
  const last = (r.stdout + r.stderr).trim().split('\n').pop();
  answers.push(got);
  const ok = got === c.want && (!c.timeout || r.stdout.includes(c.timeout));
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'BAD '} a check that ${c.what}: gate says ${got} (want ${c.want}): ${last}`);
}
rmSync(tmp, { recursive: true, force: true });

// the fault probes' judges
const probes = spawnSync(process.execPath, [join(dirname(gate), 'probes/logic-test.mjs')], { encoding: 'utf8' });
const pline = (probes.stdout + probes.stderr).trim().split('\n').pop();
if (probes.status !== 0) bad++;
console.log(`${probes.status === 0 ? 'ok  ' : 'BAD '} ${pline}`);
console.log(bad ? `self-test: ${bad} wrong` : `self-test: the gate answers ${answers.join(', ')}; ${pline}`);
process.exit(bad ? 1 : 0);
