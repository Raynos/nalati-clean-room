#!/usr/bin/env node
// The fault probes' judges (order 1.11) on made-up readings: every check of
// tools/gate/checks/ that has a `judge` and a `selfTest` must pass each case
// marked ok and fail each case marked not ok. This is the pass case for the
// probes that have no honest pass before their fix (A1, A3, A4, A17), and a
// fail case for all. The browser half, each check failing on the control and
// passing with its stand-in, is tools/gate/probes/test.mjs.
// Run: node tools/gate/probes/logic-test.mjs (the gate's self-test runs it)

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const checks = join(dirname(fileURLToPath(import.meta.url)), '../checks');
const want = ['A1', 'A3', 'A4', 'A8', 'A9', 'A10', 'A12', 'A13', 'A14', 'A15', 'A16', 'A17'];
const seen = new Set();
let cases = 0;
for (const f of readdirSync(checks).filter((n) => n.endsWith('.mjs')).sort()) {
  const m = await import(pathToFileURL(join(checks, f)).href);
  if (typeof m.judge !== 'function' || !Array.isArray(m.selfTest)) continue;
  if (m.item) seen.add(m.item);
  assert.ok(m.selfTest.some((c) => c.ok), `${f}: a case that passes`);
  assert.ok(m.selfTest.some((c) => !c.ok), `${f}: a case that fails`);
  for (const c of m.selfTest) {
    const r = m.judge(c.obs);
    assert.equal(typeof r.line, 'string', `${f}: ${c.what}: a line`);
    assert.equal(r.ok, c.ok, `${f}: ${c.what}: ${r.line}`);
    cases++;
  }
}
for (const it of want) assert.ok(seen.has(it), `a judged probe for ${it}`);

// A1 reads a swarm's folders: a level-1 death in a run's log is found, a level-5 one is not
const sd = await import(pathToFileURL(join(checks, 'swarm-deaths.mjs')).href);
const tmp = mkdtempSync(join(tmpdir(), 'probes-test-'));
try {
  const dir = join(tmp, 'quick-x');
  const runs = [1, 2, 3, 4, 5].map((n) => ({ id: `r00${n}-s${n}`, folder: `r00${n}-s${n}` }));
  for (const r of runs) {
    mkdirSync(join(dir, r.folder), { recursive: true });
    writeFileSync(join(dir, r.folder, 'log.txt'), r.id === 'r002-s2'
      ? '[40.1s mq_wolves:0 L1] DIED (1) at -62,84 to wolf\n[900.0s mq_riders:3 L9] DIED (2) at 1,1\n'
      : '[949.3s mq_riders:3 L9] DIED (1) at -226,175 to ghost_bek\n');
  }
  writeFileSync(join(dir, 'summary.json'), JSON.stringify({ swarm: 'quick-x', size: 'quick', control: true, runs }));
  const o = sd.observe(tmp, true, join(dir, 'summary.json'));
  const r = sd.judge(o);
  assert.equal(r.ok, false, r.line);
  assert.match(r.line, /1 death before level 3/);
  writeFileSync(join(dir, 'r002-s2', 'log.txt'), '[900.0s mq_riders:3 L9] DIED (2) at 1,1\n');
  assert.equal(sd.judge(sd.observe(tmp, true, join(dir, 'summary.json'))).ok, true);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

console.log(`probes: ${cases} judged cases over ${seen.size} items, and A1's log reading`);
