#!/usr/bin/env node
// The first load's browser test (order 1.10a's "Done when"): a build that
// breaks the budget fails. On untouched V1 (.control/dist), over the slowed
// line, first-load-bytes passes as V1 is, and fails with each break put into
// the page from outside: 30 MB more fetched during the opening (`bytes`), and
// a 0.5 s hold of the main thread as a fetch made once riding lands
// (`stall`). The open line and the minute in the background are left out
// (quick), since neither figure is the one broken. Not part of the gate: about
// two minutes, one browser at a time. The judges' made-up readings are in the
// gate's self-test (tools/gate/probes/logic-test.mjs).
//
//   node tools/gate/probes/first-load-test.mjs [--dist <dir>]
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDist } from '../../replay/replay.mjs';
import { judgeBytes, measure } from '../first-load.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const mainRoot = dirname(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: ROOT }).toString().trim());
const dist = opt('dist') ? resolve(opt('dist')) : join(mainRoot, '.control/dist');

const cases = [
  { breaks: '', want: true, what: 'as it is' },
  { breaks: 'bytes', want: false, what: '30 MB more fetched' },
  { breaks: 'stall', want: false, what: 'a 0.5 s hold as a fetch lands' },
];
const server = await serveDist(dist);
let bad = 0;
try {
  for (const c of cases) {
    const ctx = { mode: 'control', root: ROOT, dist, serve: async () => server.url, breaks: c.breaks, log: (s) => console.log('   ' + s.slice(0, 300)) };
    const r = judgeBytes(await measure(ctx, { quick: true }));
    const good = r.ok === c.want;
    if (!good) bad++;
    console.log(`${good ? 'ok  ' : 'BAD '} first-load-bytes ${c.what.padEnd(30)} ${r.ok ? 'pass' : 'FAIL'} (want ${c.want ? 'pass' : 'FAIL'}): ${r.line}`);
  }
} finally {
  server.stop();
}
console.log(bad ? `first-load: ${bad} wrong` : 'first-load: passes as V1 is, and fails with 30 MB more and with a 0.5 s stall');
process.exit(bad ? 1 : 0);
