#!/usr/bin/env node
// The lens assert's machine (order 1.3, appendix A item 6). Each frame of a
// test build, the lens (the camera's position, with its near plane) is
// inside no rock, animal, building or body. It opens the build under the
// media kit's ?media mode (fixed 60 Hz clock, seeded random, fresh save),
// puts the assert (tools/gate/lens/assert.js) and its scenarios
// (tools/gate/lens/scenarios.js) into the page from outside, through
// window.__game, and plays each scenario on a fresh load. Nothing in the
// game is changed, so the same run works on untouched V1 (.control/dist).
//
//   node tools/gate/lens.mjs                 our build: dist/ (build it first)
//   node tools/gate/lens.mjs --control       untouched V1: .control/dist
//   node tools/gate/lens.mjs --dist <dir>    any built game
//   node tools/gate/lens.mjs --url <addr>    a served build
//
// Options: --only <id,...> (scenario names after lens/), --view p|l|d (default
// p, the phone), --session <name>, --json <file> (every scenario's report).
// Prints a line a scenario and a last `lens:` line; exits 0 when every clean
// scenario is clean and the rock test is caught, 1 otherwise.
//
// The gate's check (tools/gate/checks/lens.mjs) calls lensRun() below.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const src = (p) => readFileSync(join(ROOT, p), 'utf8');

/** the first port above 26184 (26183 and 26184 are the game's) that nothing holds */
async function freePort(from = 26185) {
  for (let p = from; p < from + 200; p++) {
    const ok = await new Promise((r) => {
      const s = createServer().once('error', () => r(false)).once('listening', () => s.close(() => r(true)));
      s.listen(p, '127.0.0.1');
    });
    if (ok) return p;
  }
  throw new Error('no free port above ' + from);
}

/** serve a built game with the media kit's server; returns { url, stop } */
export async function serveDist(dist) {
  const port = await freePort();
  const out = mkdtempSync(join(tmpdir(), 'lens-'));
  const child = spawn(process.execPath, [join(ROOT, 'tools/media/serve.mjs'), '--dir', dist, '--port', String(port), '--out', out], { stdio: 'ignore' });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; ; i++) {
    try { if ((await fetch(url, { method: 'HEAD' })).ok) break; } catch { /* not up yet */ }
    if (i > 150) { child.kill(); throw new Error('the server did not answer at ' + url); }
    await sleep(100);
  }
  return { url, stop: () => child.kill() };
}

const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1);
const where = (a) => `(${a.map(f1).join(', ')})`;
/** what the frames were: in first person, mounted, in a talk */
const played = (rep) => {
  const p = [['first person', rep.fp], ['mounted', rep.mounted], ['in talk', rep.talk]].filter(([, n]) => n > 0).map(([k, n]) => `${n} ${k}`);
  return p.length ? ` (${p.join(', ')})` : '';
};

/** one scenario's line: what it found, and whether that is what it expects */
function judge(sc, rep) {
  const things = Object.entries(rep.things).sort((a, b) => b[1] - a[1]);
  const worst = rep.first.length ? rep.first[0] : null;
  const firstThing = worst ? worst.inside[0] : null;
  const desc = things.length
    ? `${rep.bad}/${rep.frames} frames inside ${things.map(([k, n]) => `${k} (${n})`).join(', ')}; first at frame ${worst.frame}, lens ${where(worst.lens)} in ${firstThing.what} at ${where(firstThing.at)}${worst.talk ? ', in talk' : ''}`
    : `${rep.frames} frames${played(rep)}, lens clean`;
  if (rep.error) return { ok: false, line: `${sc.name}: the assert threw: ${rep.error.split('\n')[0]}` };
  if (!rep.frames) return { ok: false, line: `${sc.name}: no frames were checked` };
  if (sc.expect === 'caught') {
    const hit = things.some(([k]) => k.startsWith(sc.inside));
    return { ok: hit, line: `${sc.name}: ${hit ? 'caught' : `NOT caught (wanted ${sc.inside})`}: ${desc}` };
  }
  return { ok: rep.bad === 0, line: `${sc.name}${sc.item ? ` [${sc.item}]` : ''}: ${desc}` };
}

/**
 * Play the scenarios on a served build. opts: url | dist, only [ids], view, session, log(text).
 * Returns { ok, line, results: [{ id, name, expect, item, ok, line, report, note }] }.
 */
export async function lensRun(opts = {}) {
  const log = opts.log || (() => {});
  let server = null;
  let url = opts.url;
  if (!url) {
    if (!opts.dist || !existsSync(join(opts.dist, 'index.html'))) throw new Error(`no built game at ${opts.dist}`);
    server = await serveDist(opts.dist);
    url = server.url;
  }
  const adapter = new Function('window', src('tools/media/adapter.js') + '\n;return window.MEDIA_ADAPTER;')({});
  const view = opts.view || 'p';
  const [w, h, dpr] = adapter.views[view];
  const init = 'window.__MEDIA_OPTS = ' + JSON.stringify(adapter.init || {}) + ';\n' + src('tools/media/init.js');
  const inject = [
    '(() => {' + src('tools/media/runner.js') + '\n})();',
    src('tools/media/adapter.js'),
    readFileSync(join(HERE, 'lens/assert.js'), 'utf8'),
    readFileSync(join(HERE, 'lens/scenarios.js'), 'utf8'),
    'MEDIA.shots = window.LENS_SCENARIOS; true;',
  ].join('\n');
  // the scenario list, read without a browser: names and expectations
  const list = new Function('window', readFileSync(join(HERE, 'lens/scenarios.js'), 'utf8') + '\n;return window.LENS_SCENARIOS;')({});
  const only = opts.only && opts.only.length ? opts.only : null;
  const pick = list.filter((s) => !only || only.includes(s.id.replace(/^lens\//, '')));
  if (!pick.length) throw new Error('no scenario matches ' + (only || []).join(','));

  const session = opts.session || 'nalati-bot-' + process.pid;
  const q = 'media&' + (adapter.query ? adapter.query({}, view) : 'q=medium&shots');
  const results = [];
  let P = null;
  try {
    P = await connect(await browserUrlAsync(session));
    const errors = [];
    P.on((m) => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description?.split('\n')[0] || m.params.exceptionDetails?.text); });
    await P.viewport(w, h, dpr);
    await P.initScript(init);
    for (const sc of pick) {
      errors.length = 0;
      const t0 = Date.now();
      await P.open(url + (url.includes('?') ? '&' : '?') + q);
      await P.eval(inject);
      const st = await P.eval(`MEDIA.start(${JSON.stringify(sc.id)}, ${JSON.stringify(view)}, { fast: true, real: 3 }), MEDIA.done`, 300000);
      const err = st === 'done' ? '' : await P.eval('MEDIA.error').catch(() => '');
      const report = await P.eval('window.__lens ? window.__lens.report() : null');
      const note = await P.eval('window.__lensNote || null');
      let r;
      if (st !== 'done') r = { ok: false, line: `${sc.name}: the scenario did not run: ${String(err).split('\n')[0]}` };
      else if (!report) r = { ok: false, line: `${sc.name}: no lens report` };
      else r = judge(sc, report);
      if (errors.length) r = { ok: false, line: `${r.line}; page error: ${errors[0]}` };
      results.push({ id: sc.id, name: sc.name, expect: sc.expect, item: sc.item || null, ok: r.ok, line: r.line, report, note, secs: (Date.now() - t0) / 1000 });
      log(`${r.ok ? 'pass' : 'FAIL'}  ${r.line}  (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
      if (note) log(`      note: ${JSON.stringify(note)}`);
      if (report && report.first.length) log(`      first: ${JSON.stringify(report.first[0])}`);
    }
  } finally {
    try { P?.close(); } catch { /* gone */ }
    await closeSession(session);
    server?.stop();
  }

  const ok = results.every((r) => r.ok);
  const bad = results.filter((r) => !r.ok);
  const good = results.filter((r) => r.ok).map((r) => (r.expect === 'caught' ? `${r.name} caught` : `${r.name} clean`));
  const line = ok
    ? `${good.join('; ')}`
    : `${bad.map((r) => r.line).join(' | ')}${good.length ? ` | passed: ${good.join('; ')}` : ''}`;
  return { ok, line, results };
}

// ------------------------------------------------------------ the command

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const args = process.argv.slice(2);
  const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
  const flag = (n) => args.includes('--' + n);
  const mainRoot = dirname(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: ROOT }).toString().trim());
  const dist = opt('dist') ? resolve(opt('dist')) : flag('control') ? join(mainRoot, '.control/dist') : join(ROOT, 'dist');
  let res;
  try {
    res = await lensRun({
      url: opt('url'), dist, view: opt('view', 'p'), session: opt('session'),
      only: opt('only') ? opt('only').split(',') : null,
      log: (s) => console.log(s),
    });
  } catch (e) {
    console.log(`lens: FAIL ${String(e?.message || e).split('\n')[0]}`);
    process.exit(1);
  }
  if (opt('json')) writeFileSync(opt('json'), JSON.stringify(res, null, 2) + '\n');
  console.log(`lens: ${res.ok ? 'PASS' : 'FAIL'} ${res.line} (on ${opt('url') || dist})`);
  process.exit(res.ok ? 0 : 1);
}
