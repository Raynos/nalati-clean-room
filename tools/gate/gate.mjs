#!/usr/bin/env node
// The gate (docs/V2-BUILD.md section 5, order 1.1). It runs the type check,
// the tests, the build and the gate's own self-test, then every machine
// registered in tools/gate/checks/, prints one line a check, and passes when
// the checks that fail are exactly the lines of tools/gate/expected-red.json.
// A new failure fails it; so does a listed check that now passes.
//
//   pnpm gate                       the branch: base steps, then the machines on dist/
//   pnpm gate --control             the machines on untouched V1 (.control/dist),
//                                   judged against tools/gate/v1-red.json
//   pnpm gate --control --record    write tools/gate/v1-red.json, once
//
// Test flags (the self-test uses them):
//   --checks <dir>     where the machines are (default tools/gate/checks)
//   --expected <file>  the expected red (default tools/gate/expected-red.json)
//   --no-base          skip the type check, tests, build and self-test
//   --one-lane         every browser check one at a time, `pair` or not (to compare)
//
// A machine is a module in the checks folder:
//   export const name = 'frame-log';        // one word, the line's name
//   export const item = 'A5';               // optional: its appendix A item
//   export const browser = false;           // optional: it opens no browser (default true)
//   export const timeout = 300;             // optional: seconds it may take (default 420)
//   export const alone = true;              // optional: it runs after every other lane has ended
//   export const pair = true;               // optional: it judges only state (no time, frame gap, draw,
//                                           // sound or memory figure), so it may run beside another such
//   export async function run(ctx) { return { ok: true, line: '...' }; }
// ctx: { mode: 'branch' | 'control', root, dist, serve, log, signal }
//   root   the repo (or the harness worktree) the machine belongs to
//   dist   the built game to look at: dist/ or .control/dist
//   serve  async () => url of dist under `vite preview` on a free port above
//          26184; started on first call, one a browser lane (two when two
//          checks run at once), stopped when the gate ends
//   log    (text) => appends to tools/gate/out/<name>.log
//   signal an AbortSignal the gate fires when the check runs past its time;
//          tools/gate/spawn.mjs's runChild kills its child on it
// A machine that throws has failed. The swarm is never a check.
//
// A machine that runs past its time, or throws an error marked `timeout`
// (runChild's, when its child runs too long), fails as `<name>:timeout`: its
// own failure, which no line of a red file can stand for (a listed `<name>`
// does not match it, and a listed `<name>:timeout` is ignored).
//
// Order, for speed (order 1.11): the tests run first, alone, because V1's tests
// hold wall-time budgets (performance.now in ai-herd, ai, physics, skylife) that the
// stuck scan's workers and the browsers would break: those that read the
// clock (tools/gate/tests.mjs --part timed). The rest of the tests, which read
// no clock, run four at once beside the machines, as the stuck scan does, and
// the one tests line comes when both parts are done. Then the type check, the
// self-test, the build and every machine that opens no browser start at once;
// the machines that open a browser run after the build: first those marked
// `pair`, two at a time, each on its own page and preview server; then every
// other, which measures, one at a time with no browser beside it. Lines print
// as each ends. Last, a machine marked
// `alone` (the first load's clock, order 1.10a) runs with nothing else beside it,
// for the same reason as the tests: a load timed beside the stuck scan's workers
// is the stuck scan's time, not the game's.

import { spawn, execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createServer } from 'node:net';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

let T0 = Date.now();
const LIMIT_MS = 10 * 60 * 1000;
/** seconds a machine may take unless it says */
const CHECK_SECS = 420;
const TIMEOUT = ':timeout';
const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const args = process.argv.slice(2);
const flag = (n) => args.includes('--' + n);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };

const control = flag('control');
const record = flag('record');
const noBase = flag('no-base');
const oneLane = flag('one-lane');
const OUT = join(here, 'out');
mkdirSync(OUT, { recursive: true });

const secs = (ms) => (ms / 1000).toFixed(1) + 's';
const elapsed = () => {
  const s = Math.round((Date.now() - T0) / 1000);
  return `${Math.floor(s / 60)}m${String(s % 60).padStart(2, '0')}s`;
};
const say = (s) => process.stdout.write(s + '\n');
const die = (s) => { say('gate: ' + s); process.exit(2); };

if (record && !control) die('--record works only with --control');

// One gate at a time on this machine: lanes share the checkout, and two gates
// side by side (each with an 8-worker stuck scan and its own browsers) doubled
// the load and skewed each other's clocks. A gate waits for the one running,
// then starts its own clock. A lock whose pid is gone is taken over.
// The gate's own self-test runs child gates; they inherit the parent's hold.
if (!flag('self-test') && !process.env.NALATI_GATE_HELD) {
  const LOCK = join(tmpdir(), 'nalati-gate.lock');
  const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
  const nap = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  let told = false;
  for (;;) {
    try { writeFileSync(LOCK, String(process.pid), { flag: 'wx' }); break; } catch {}
    const holder = Number(readFileSync(LOCK, 'utf8')) || 0;
    if (!holder || !alive(holder)) { try { unlinkSync(LOCK); } catch {} continue; }
    if (!told) { say(`gate: waiting for the gate already running (pid ${holder})`); told = true; }
    nap(5000);
  }
  const free = () => { try { if (readFileSync(LOCK, 'utf8') === String(process.pid)) unlinkSync(LOCK); } catch {} };
  process.on('exit', free);
  // a gate killed outright leaves its pid in the lock; the next gate sees it gone
  process.env.NALATI_GATE_HELD = String(process.pid);
  T0 = Date.now();
}

// The main repo's root, so a worktree finds the one .control folder.
const mainRoot = dirname(
  execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: repo })
    .toString().trim());
const controlDir = join(mainRoot, '.control');
const harness = join(controlDir, 'harness');
const hasHarness = existsSync(join(harness, 'tools/gate'));

const root = control && hasHarness ? harness : repo;
const checksDir = resolve(opt('checks', join(root, 'tools/gate/checks')));
const expectedFile = resolve(opt('expected', join(here, 'expected-red.json')));
const v1RedFile = join(here, 'v1-red.json');
const dist = control ? join(controlDir, 'dist') : join(repo, 'dist');

// ------------------------------------------------------------ red lists

/** The failing check names of a red file: a list of names, of {check}, or {failed: [...]}. */
function readRed(file) {
  if (!existsSync(file)) return null;
  const j = JSON.parse(readFileSync(file, 'utf8'));
  const list = Array.isArray(j) ? j : j.failed ?? [];
  // a timeout is never expected: such a line is ignored. A seed's line
  // (swarm:<seed>) is the swarm's to judge; the gate runs no swarm.
  return list.map((e) => (typeof e === 'string' ? e : e.check))
    .filter((n) => !String(n).endsWith(TIMEOUT) && !String(n).startsWith('swarm:'));
}

// ------------------------------------------------------------ the servers

/** a preview server a browser lane: lane 0, and lane 1 for the second of two checks run at once */
const servers = new Map();
async function freePort(from) {
  for (let p = from; p < from + 200; p++) {
    const ok = await new Promise((done) => {
      const s = createServer();
      s.once('error', () => done(false));
      s.listen(p, '127.0.0.1', () => s.close(() => done(true)));
    });
    if (ok) return p;
  }
  throw new Error('no free port above ' + from);
}
const serving = new Map();
let starting = Promise.resolve();
function serve(lane = 0) {
  // one server a lane for every check in it, even two asking at once; started one after another, so two lanes
  // never pick the same free port
  if (!serving.has(lane)) {
    const p = starting.then(() => startServer(lane));
    starting = p.catch(() => {});
    serving.set(lane, p.catch((e) => { serving.delete(lane); throw e; }));
  }
  return serving.get(lane);
}
async function startServer(lane) {
  if (servers.has(lane)) return servers.get(lane).url;
  const port = await freePort(26185);
  const vite = join(repo, 'node_modules/.bin/vite');
  // (--bypass-lock: vite 8 refuses a preview while another lane's preview of this checkout runs; this one has its
  // own port and serves only the gate's dist)
  const child = spawn(vite, ['preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'],
    { cwd: repo, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  const url = `http://127.0.0.1:${port}/`;
  servers.set(lane, { child, url });
  child.stdout.on('data', (d) => appendFileSync(join(OUT, 'preview.log'), d));
  child.stderr.on('data', (d) => appendFileSync(join(OUT, 'preview.log'), d));
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(url)).ok) return url; } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('vite preview did not answer on ' + url);
}
function stopServer() {
  for (const s of servers.values()) {
    try { process.kill(-s.child.pid, 'SIGTERM'); } catch {}
  }
  servers.clear();
  serving.clear();
}
process.on('exit', stopServer);
process.on('SIGINT', () => { stopServer(); process.exit(130); });

// ------------------------------------------------------------ base steps

function sh(name, cmd) {
  return new Promise((done) => {
    const logFile = join(OUT, name + '.log');
    writeFileSync(logFile, `$ ${cmd}\n`);
    const child = spawn('sh', ['-c', cmd], { cwd: repo, stdio: ['ignore', 'pipe', 'pipe'] });
    let tail = '';
    const take = (d) => { appendFileSync(logFile, d); tail = (tail + d).slice(-4000); };
    child.stdout.on('data', take);
    child.stderr.on('data', take);
    child.on('close', (code) => {
      const last = tail.split('\n').map((l) => l.trim()).filter(Boolean).pop() ?? 'ok';
      done({ ok: code === 0, line: code === 0 ? last : `exit ${code}: ${last} (tools/gate/out/${name}.log)` });
    });
  });
}

const BASE = [
  { name: 'typecheck', run: () => sh('typecheck', 'pnpm -s typecheck') },
  // every test file, as `pnpm test` (tools/gate/tests.mjs): those that read the clock first, alone (run); the rest
  // beside the machines (rest, its log tests-rest.log); the one line, tests, says both
  {
    name: 'tests',
    run: () => sh('tests', 'node tools/gate/tests.mjs --part timed'),
    rest: () => sh('tests-rest', 'node tools/gate/tests.mjs --part rest'),
  },
  { name: 'build', run: () => sh('build', 'pnpm -s exec vite build --logLevel warn && echo built dist/') },
  { name: 'gate-self-test', run: () => sh('gate-self-test', 'node tools/gate/self-test.mjs') },
];

// ------------------------------------------------------------ machines

async function loadChecks() {
  if (!existsSync(checksDir)) return [];
  const files = readdirSync(checksDir).filter((f) => f.endsWith('.mjs')).sort();
  const out = [];
  for (const f of files) {
    const m = await import(pathToFileURL(join(checksDir, f)).href);
    const c = m.default && typeof m.default.run === 'function' ? m.default : m;
    if (typeof c.run !== 'function') die(`${f} exports no run function`);
    out.push({
      name: c.name || basename(f, '.mjs'), item: c.item ?? null, run: c.run,
      browser: c.browser !== false, alone: c.alone === true, pair: c.pair === true, secs: Number(c.timeout) > 0 ? Number(c.timeout) : CHECK_SECS,
    });
  }
  return out;
}

async function runOne(c, ctx) {
  const t = Date.now();
  const stop = new AbortController();
  let timer;
  let r;
  try {
    const late = new Promise((_, bad) => {
      timer = setTimeout(() => {
        stop.abort();
        bad(Object.assign(new Error(`ran past its ${c.secs} s`), { timeout: true }));
      }, c.secs * 1000);
    });
    r = await Promise.race([c.run({ ...ctx, signal: stop.signal }), late]);
    if (!r || typeof r.ok !== 'boolean') r = { ok: false, line: 'returned no {ok, line}' };
  } catch (e) {
    const why = String(e?.message ?? e).split('\n')[0];
    if (e?.timeout) {
      stop.abort();
      return { name: c.name + TIMEOUT, item: c.item, ok: false, line: `timed out: ${why}`, ms: Date.now() - t };
    }
    r = { ok: false, line: 'threw: ' + why };
  } finally {
    clearTimeout(timer);
  }
  return { name: c.name, item: c.item, ok: r.ok, line: String(r.line ?? '').split('\n')[0], ms: Date.now() - t };
}

// ------------------------------------------------------------ the run

let expected;
let expectedLabel;
if (control) {
  if (!existsSync(join(dist, 'index.html'))) die(`no control at ${dist}`);
  say(hasHarness
    ? `control: the harness at ${harness} on ${dist}`
    : `control: no harness worktree at ${harness} yet, so this tree's machines run on ${dist}`);
  expected = record ? null : readRed(v1RedFile);
  expectedLabel = 'tools/gate/v1-red.json';
  if (record && existsSync(v1RedFile)) die('tools/gate/v1-red.json exists and is never rewritten');
  if (record && execFileSync('git', ['status', '--porcelain', '--', 'tools/gate'], { cwd: root }).toString().trim()) {
    die(`tools/gate has uncommitted changes in ${root}; commit the harness before recording`);
  }
} else {
  expected = readRed(expectedFile) ?? [];
  expectedLabel = !existsSync(expectedFile) ? 'no expected-red.json (empty list)'
    : expectedFile.startsWith(repo + '/') ? expectedFile.slice(repo.length + 1) : basename(expectedFile);
}

const listed = new Set((expected ?? []).filter((n) => !n.endsWith(TIMEOUT)));
const results = [];
function print(r) {
  const tag = r.ok ? 'pass' : 'FAIL';
  const exp = listed.has(r.name) ? (r.ok ? '  (listed red, now passes)' : '  (expected red)') : '';
  say(`${tag}  ${r.name.padEnd(18)} ${secs(r.ms).padStart(6)}  ${r.line}${exp}`);
}

const steps = control || noBase ? [] : BASE;
const runStep = async (s) => {
  const t = Date.now();
  const r = await s.run();
  const res = { name: s.name, item: null, ok: r.ok, line: r.line, ms: Date.now() - t };
  results.push(res);
  print(res);
  return res;
};

let checks = await loadChecks();
const missing = [];
if (control && !record && expected) {
  const v1 = JSON.parse(readFileSync(v1RedFile, 'utf8'));
  if (Array.isArray(v1.checks)) {
    checks = checks.filter((c) => v1.checks.includes(c.name));
    missing.push(...v1.checks.filter((n) => !checks.some((c) => c.name === n)));
    for (const n of missing) say(`FAIL  ${n.padEnd(18)}         named in v1-red.json, not in the harness`);
  }
}
const ctx = {
  mode: control ? 'control' : 'branch',
  root,
  dist,
  serve,
  log: null,
};
/** each check's time in the last gate, ms: the paired checks start longest first */
const TIMES_FILE = join(OUT, 'check-times.json');
let lastTimes = {};
try { lastTimes = JSON.parse(readFileSync(TIMES_FILE, 'utf8')); } catch { /* first run: the checks' own order */ }
const runCheck = async (c, lane = 0) => {
  const r = await runOne(c, { ...ctx, serve: () => serve(lane), log: (s) => appendFileSync(join(OUT, c.name + '.log'), s + '\n') });
  results.push(r);
  print(r);
};
// first, alone: the tests that time themselves, whose budgets must not share the machine with the heavy lanes.
// Then at once: the rest of the tests, the other base steps but the build, and the machines that open no
// browser; the build, then the browser machines one at a time. The tests' one line comes when both are done.
const tests = steps.find((s) => s.name === 'tests');
let testsLane = null;
if (tests) {
  const t = Date.now();
  const first = await tests.run();
  testsLane = (async () => {
    const second = await tests.rest();
    const res = {
      name: 'tests', item: null, ok: first.ok && second.ok,
      line: ([first, second].filter((r) => !r.ok).map((r) => r.line).join('; ') || `${first.line}; ${second.line}`).replace(/tests: /g, ''),
      ms: Date.now() - t,
    };
    results.push(res);
    print(res);
  })();
}
const build = steps.find((s) => s.name === 'build');
const lanes = [
  ...(testsLane ? [testsLane] : []),
  ...steps.filter((s) => s !== build && s !== tests).map(runStep),
  ...checks.filter((c) => !c.browser && !c.alone).map((c) => runCheck(c)),
  (async () => {
    if (build) await runStep(build);
    // the checks that judge only state, two at once, each on its own page and server; then each that measures
    // (time, frame gaps, draws, sound, memory) with no browser beside it
    // the longest first, by the last gate's times (tools/gate/out/check-times.json), so the two lanes end together
    const queue = checks.filter((k) => k.browser && !k.alone && k.pair).sort((a, b) => (lastTimes[b.name] ?? 0) - (lastTimes[a.name] ?? 0));
    await Promise.all((oneLane ? [0] : [0, 1]).map(async (lane) => {
      for (let c = queue.shift(); c; c = queue.shift()) await runCheck(c, lane);
    }));
    for (const c of checks.filter((k) => k.browser && !k.alone && !k.pair)) await runCheck(c);
  })(),
];
await Promise.all(lanes);
for (const c of checks.filter((k) => k.alone)) await runCheck(c);
stopServer();
try {
  const times = { ...lastTimes };
  for (const r of results) if (r.ms > 0) times[r.name] = r.ms;
  writeFileSync(TIMES_FILE, JSON.stringify(times, null, 1) + '\n');
} catch { /* the times are a hint only */ }
if (!checks.length) say(`      (no machines in ${checksDir.replace(root + '/', '')})`);

const overTime = Date.now() - T0 > LIMIT_MS;
if (overTime) {
  const r = { name: 'time', item: null, ok: false, line: `the gate took ${elapsed()}, over ten minutes`, ms: 0 };
  results.push(r);
  print(r);
}

const failed = results.filter((r) => !r.ok).map((r) => r.name);

if (record && failed.some((n) => n.endsWith(TIMEOUT))) {
  say(`gate: not recorded: ${failed.filter((n) => n.endsWith(TIMEOUT)).join(', ')} timed out, and a timeout is never V1's red; ${elapsed()}`);
  process.exit(1);
}
if (record) {
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root }).toString().trim();
  const file = {
    commit,
    harness: hasHarness ? '.control/harness' : 'this tree (no .control/harness yet)',
    dist: '.control/dist',
    recorded: new Date().toISOString(),
    checks: checks.map((c) => c.name),
    seeds: [],
    failed: results.filter((r) => !r.ok).map((r) => ({ check: r.name, item: r.item, line: r.line })),
  };
  writeFileSync(v1RedFile, JSON.stringify(file, null, 2) + '\n');
  say(`recorded tools/gate/v1-red.json at ${commit.slice(0, 12)}: ${file.checks.length} checks, ${failed.length} red`);
  say(`gate: recorded in ${elapsed()}`);
  process.exit(0);
}

if (control && !expected) {
  say(`gate: control shown, not judged: no tools/gate/v1-red.json yet (order 1.12 records it); ${failed.length} red; ${elapsed()}`);
  process.exit(0);
}

const timedOut = failed.filter((n) => n.endsWith(TIMEOUT));
const newRed = failed.filter((n) => !listed.has(n) && !n.endsWith(TIMEOUT));
// a listed check that timed out is not "now green": its timeout is the failure named
const nowGreen = [...listed].filter((n) => !failed.includes(n) && !missing.includes(n) && !timedOut.includes(n + TIMEOUT));
const parts = [];
if (timedOut.length) parts.push(`timed out: ${timedOut.join(', ')}`);
if (missing.length) parts.push(`missing: ${missing.join(', ')}`);
if (newRed.length) parts.push(`new red: ${newRed.join(', ')}`);
if (nowGreen.length) parts.push(`listed red that is not red: ${nowGreen.join(', ')}`);
const ok = parts.length === 0;
say(ok
  ? `gate: pass: ${results.length} checks, red exactly as ${expectedLabel} (${failed.length}); ${elapsed()}`
  : `gate: FAIL: ${parts.join('; ')} (against ${expectedLabel}); ${elapsed()}`);
process.exit(ok ? 0 : 1);
