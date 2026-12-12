#!/usr/bin/env node
// The fault probes' browser test (order 1.11's "Done when"): each probe fails
// on untouched V1 (.control/dist), and each that has a fault-free stand-in
// passes with it put into the page from outside. The probes without a stand-in
// (A3, A4, A17) and A1 (which reads a swarm, not a page) are shown passing by
// their judges' self-test on made-up readings (tools/gate/probes/logic-test.mjs).
// Not part of the gate: it takes a few minutes and opens a browser at a time.
//
//   node tools/gate/probes/test.mjs [<check> ...]
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { serveDist } from '../../replay/replay.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..');
const PROBES = ['overlevel', 'tracker', 'aim-toggle', 'escape', 'coat', 'loading', 'aspect', 'touch-keys', 'deep-water', 'wind', 'tier'];
const STAND_IN = new Set(['aim-toggle', 'escape', 'coat', 'loading', 'aspect', 'touch-keys', 'deep-water', 'wind']);
const pick = process.argv.slice(2).length ? process.argv.slice(2) : PROBES;

const mainRoot = dirname(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: ROOT }).toString().trim());
const server = await serveDist(join(mainRoot, '.control/dist'));
let bad = 0;
try {
  for (const n of pick) {
    const m = await import(pathToFileURL(join(ROOT, 'tools/gate/checks', n + '.mjs')).href);
    for (const standIn of STAND_IN.has(n) ? [false, true] : [false]) {
      const ctx = { mode: 'control', root: ROOT, dist: join(mainRoot, '.control/dist'), serve: async () => server.url, standIn, log: () => {} };
      let r;
      try { r = await m.run(ctx); } catch (e) { r = { ok: false, line: 'threw: ' + String(e?.message ?? e).split('\n')[0] }; }
      const want = standIn;
      const good = r.ok === want;
      if (!good) bad++;
      console.log(`${good ? 'ok  ' : 'BAD '} ${m.item.padEnd(4)} ${n.padEnd(11)} ${standIn ? 'stand-in' : 'control '} ${r.ok ? 'pass' : 'FAIL'} (want ${want ? 'pass' : 'FAIL'}): ${r.line}`);
    }
  }
} finally {
  server.stop();
}
console.log(bad ? `probes: ${bad} wrong` : `probes: each fails on the control${pick.some((n) => STAND_IN.has(n)) ? ', and each stand-in passes' : ''}`);
process.exit(bad ? 1 : 0);
