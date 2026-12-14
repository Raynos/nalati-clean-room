#!/usr/bin/env node
// The gate's tests step: every tests/*.test.ts, as `pnpm test` runs them, in less of the gate's ten minutes.
//
// A test that times itself (it reads performance.now: V1's wall-time budgets in ai, ai-herd, physics, skylife,
// and the waymark's 25 ms a look), or imports a module of the game that reads it, is "timed": it runs one at a
// time with nothing beside it, as the gate has always run the tests. The rest run JOBS at once: each is its own
// node process over fixed seeds, reading no clock, so its verdict is the same beside others as alone (the gate
// runs them beside its browser checks, as it runs the stuck scan); the longest go first, by the last run's
// times. Every file runs, and a failure does not stop the rest; each file's output goes to stdout in file
// order, under "# <file>". The last line counts them; exit 1 on any failure.
//
//   node tools/gate/tests.mjs [--part timed|rest|all] [--jobs N]
//     --part   timed: only the timed files; rest: only the others; all (default): the timed, then the rest
//     --jobs   the rest at once (default: a quarter of the cores, 2 to 6)
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const JOBS = Number(opt('jobs', 0)) || Math.max(2, Math.min(6, Math.floor(availableParallelism() / 4)));
const PART = opt('part', 'all');
if (!['timed', 'rest', 'all'].includes(PART)) throw new Error('--part is timed, rest or all');

const files = readdirSync(join(ROOT, 'tests')).filter((f) => f.endsWith('.test.ts')).sort().map((f) => 'tests/' + f);
// the game's modules that slice their work by the clock (valley-riders, people-days, horse-mind, ...)
const clocked = new Set();
const walk = (dir) => {
  for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const p = dir + '/' + e.name;
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.ts') && readFileSync(join(ROOT, p), 'utf8').includes('performance.now(')) clocked.add(p);
  }
};
walk('src');
const timed = files.filter((f) => {
  const text = readFileSync(join(ROOT, f), 'utf8');
  if (text.includes('performance.now(')) return true;
  for (const m of text.matchAll(/from '\.\.\/(src\/[^']+\.ts)'/g)) if (clocked.has(m[1])) return true;
  return false;
});
const rest = files.filter((f) => !timed.includes(f));
const mine = PART === 'timed' ? timed : PART === 'rest' ? rest : files;

const t0 = Date.now();
/** one file: { file, ok, out, ms } */
const runFile = (file) => new Promise((done) => {
  const t = Date.now();
  const child = spawn(process.execPath, [file], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  child.stderr.on('data', (d) => { out += d; });
  child.on('close', (code) => done({ file, ok: code === 0, out, ms: Date.now() - t }));
});

const TIMES = join(ROOT, 'tools/gate/out/tests-times.json');
let last = {};
try { last = JSON.parse(readFileSync(TIMES, 'utf8')); } catch { /* first run: file order */ }
const results = new Map();
if (PART !== 'rest') for (const f of timed) results.set(f, await runFile(f));
if (PART !== 'timed') {
  const queue = [...rest].sort((a, b) => (last[b] ?? 0) - (last[a] ?? 0));
  await Promise.all(Array.from({ length: JOBS }, async () => {
    for (let f = queue.shift(); f; f = queue.shift()) results.set(f, await runFile(f));
  }));
}

let oks = 0;
const failed = [];
for (const f of mine) {
  const r = results.get(f);
  process.stdout.write(`# ${f} (${(r.ms / 1000).toFixed(1)} s${timed.includes(f) ? ', timed, alone' : ''})\n${r.out}`);
  oks += (r.out.match(/^ok /gm) || []).length;
  if (!r.ok) failed.push(f);
}
try {
  let now = {};
  try { now = JSON.parse(readFileSync(TIMES, 'utf8')); } catch { /* none yet */ }
  for (const f of mine) now[f] = results.get(f).ms;
  mkdirSync(dirname(TIMES), { recursive: true });
  writeFileSync(TIMES, JSON.stringify(now, null, 1) + '\n');
} catch { /* the order is only a speed-up */ }
const secs = ((Date.now() - t0) / 1000).toFixed(0);
const what = PART === 'timed' ? `${mine.length} timed files one at a time` : PART === 'rest' ? `${mine.length} files ${JOBS} at once` : `${files.length} files (${timed.length} timed one at a time, the rest ${JOBS} at once)`;
if (failed.length) {
  console.log(`tests: FAIL ${failed.join(', ')} (${failed.length} of ${what}; ${secs} s)`);
  process.exit(1);
}
console.log(`tests: ${what} pass, ${oks} ok; ${secs} s`);
