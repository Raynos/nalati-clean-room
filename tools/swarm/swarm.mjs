#!/usr/bin/env node
// The swarm (V2-BUILD section 5, order 1.4): many honest bot runs, each from a
// new save to the game's completion flag, each with its own seed, browser
// session and output folder, and one summary for the lot.
//
//   pnpm swarm quick|stage|full [--control] [--record] [--seeds a,b,c]
//   pnpm swarm bench [--jobs 1,2,4] [--secs 150]
//
//   quick, stage, full   5, 40 or 200 runs, on seeds 1..N
//   --control            untouched V1 (.control/dist), with the harness's bot
//                        built against V1's own tables (.control/src)
//   --record             (with --control) add each seed's end to
//                        tools/gate/v1-red.json if it exists, else write
//                        tools/gate/swarm-v1-red.json for order 1.12 to fold in
//   --seeds a,b,c        these seeds instead of 1..N
//   --jobs N             runs at once (default JOBS, measured in order 1.4)
//   --skip               test: start every run with the bot's --skip (each
//                        such run counts as failed)
//   --side yes|no        test: every run takes side work, or none
//   --hour H             test: every run starts at hour H
//   --game-limit S       test: game seconds a run may take (default by side)
//   --wall-limit M       test: wall minutes a run may take (default by side)
//   bench                one run alone, then N together, on the same seed,
//                        main quest only, for --secs wall seconds each: the
//                        game seconds each run plays per wall second
//
// Without --control the swarm builds HEAD with tools/bot/snapshot.sh into its
// own folder, so later merges cannot touch it, and runs on that.
//
// Each run: tools/swarm/out/<swarm-id>/<run-id>/ holds log.txt, report.json
// (the bot's report), summary.json (this run's verdict) and any screenshots.
// The swarm folder holds summary.json and summary.md, a row a run.
//
// A run passes when the game sets game:complete with no page error, no rescue
// by the unstuck watch, no debug step and no skip, inside its time limit, with
// three deaths at most. A run that times out has failed and is not run again.
// A run ends at game:complete. A failed run's causes, the first names it: skip
// (started with --skip, or any debug step), error (a page error, a bot error,
// or the harness), rescue, death (more than three), timeout, blocked (the bot's
// own step watchdog ended the honest run), stopped (ended short for any other
// reason).
//
// Each run is one agent-browser session, nalati-bot-<n> (n is 100 plus the run's
// number, 900 up in the bench: other lanes' bot runs use the low numbers),
// in Chromium, under the media kit's ?media mode (tools/media/init.js: a
// seeded Math.random). The swarm talks to it over CDP (tools/media/cdp.mjs)
// and closes every session at the end, on a failure and on Ctrl-C.
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync, appendFileSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');

// ------------------------------------------------------------ frozen at order 1.12

/** Runs a size starts, on seeds 1..N. */
const SIZES = { quick: 5, stage: 40, full: 200 };
/** Runs at once: the most that slow no one run by more than a quarter (docs/FEEL.md, "The swarm"). */
const JOBS = 2;
/**
 * Time limits from the control's runs in order 1.4 (docs/FEEL.md, "The swarm"):
 * game seconds are the rule, 1.5 times the slowest clean run (main: 1730 s;
 * side: no side run on V1 was clean, so the slowest side run to game:complete,
 * 4867 s). Wall minutes are the guard for a page that stops playing: the game
 * limit at 2 game seconds a wall second, a third of one run alone.
 */
const LIMITS = {
  main: { game: 2600, wall: 22 },
  side: { game: 7300, wall: 61 },
};
/** Route jitter, metres (tools/bot/bot.js jitterPath). */
const JITTER = 1.0;
/** Deaths a passing run may have. */
const MAX_DEATHS = 3;

// ------------------------------------------------------------ args

const args = process.argv.slice(2);
const flag = (n) => args.includes('--' + n);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 && i + 1 < args.length ? args[i + 1] : d; };
const size = args.find((a) => !a.startsWith('--') && (a in SIZES || a === 'bench'));
const say = (s) => process.stdout.write(s + '\n');
const die = (s) => { say('swarm: ' + s); process.exit(2); };
if (!size) die('usage: pnpm swarm quick|stage|full [--control] [--record] [--seeds a,b,c] | bench [--jobs 1,2,4]');
const bench = size === 'bench';
const control = flag('control');
const record = flag('record');
if (record && !control) die('--record works only with --control');
if (record && (flag('skip') || flag('side') || flag('hour') || flag('game-limit') || flag('wall-limit')))
  die('--record takes no test flags');

const sh = (cmd, a, o = {}) => execFileSync(cmd, a, { cwd: repo, encoding: 'utf8', ...o }).trim();
const mainRoot = dirname(sh('git', ['rev-parse', '--path-format=absolute', '--git-common-dir']));
const controlDir = join(mainRoot, '.control');
const harness = join(controlDir, 'harness');

// ------------------------------------------------------------ seeds

/**
 * What a seed sets. The hour steps 5 a seed from 11:00 (11, 16, 21, 2, 7, ...), so
 * any 24 seeds in a row start once at every whole hour and the quick five see
 * noon, afternoon, dusk, night and morning. Even seeds take side work. The jitter
 * on the routes is seeded by the seed itself (tools/bot/bot.js jitterPath), and so
 * is the page's Math.random (the media kit's ?media).
 */
function plan(seed) {
  const p = { seed, hour: (seed * 5 + 6) % 24, side: seed % 2 === 0, jitter: JITTER };
  if (flag('side')) p.side = opt('side', 'yes') !== 'no';
  if (flag('hour')) p.hour = Number(opt('hour', '10'));
  return p;
}

const seeds = bench ? [] : flag('seeds')
  ? opt('seeds', '').split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0)
  : Array.from({ length: SIZES[size] }, (_, i) => i + 1);
if (!bench && !seeds.length) die('no seeds');

// ------------------------------------------------------------ folders

const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-');
const rev = control ? 'control' : sh('git', ['rev-parse', '--short', 'HEAD']);
const swarmId = `${size}-${rev}-${stamp}`;
const swarmDir = join(here, 'out', swarmId);
mkdirSync(swarmDir, { recursive: true });
const swarmLog = join(swarmDir, 'swarm.log');
const log = (s) => { say(s); appendFileSync(swarmLog, s + '\n'); };

// ------------------------------------------------------------ the build

let dist, botUrl, botDir = null, builtFrom;
if (control) {
  dist = join(controlDir, 'dist');
  if (!existsSync(join(dist, 'index.html'))) die(`no control at ${dist}`);
  // the bot is harness, not game: the harness of order 1.12 if it is kept, else this tree's,
  // bundled against V1's own tables; nothing is added to .control/dist
  const botRoot = existsSync(join(harness, 'tools/bot/bot.js')) ? harness : repo;
  const src = join(controlDir, 'src');
  if (!existsSync(join(src, 'src'))) die(`no V1 source at ${src}`);
  botDir = join(swarmDir, 'bot');
  log(`swarm ${swarmId}: control ${dist} (V1 ${readFileSync(join(dist, 'REV'), 'utf8').trim()}), bot from ${botRoot === repo ? 'this tree' : botRoot}`);
  sh(join(repo, 'node_modules/.bin/vite'), ['build', '--config', join(botRoot, 'tools/bot/vite.bot.mjs'), '--logLevel', 'warn'],
    { cwd: botRoot, env: { ...process.env, BOT_SRC: src, BOT_DIST: swarmDir }, stdio: ['ignore', 'pipe', 'inherit'] });
  botUrl = '/swarm-bot/bot.js';
  builtFrom = { dist: '.control/dist', v1: readFileSync(join(dist, 'REV'), 'utf8').trim(), bot: botRoot === repo ? 'this tree' : '.control/harness' };
} else {
  const out = join(swarmDir, 'build');
  log(`swarm ${swarmId}: snapshot of HEAD ${rev} into ${out}`);
  if (sh('git', ['status', '--porcelain', '--', 'tools/bot'])) log('note: tools/bot has uncommitted changes; the snapshot bundles the bot as it is in the tree');
  sh('bash', ['tools/bot/snapshot.sh', 'HEAD'], { env: { ...process.env, BOT_OUT: out }, stdio: ['ignore', 'pipe', 'inherit'] });
  dist = join(out, 'dist');
  botUrl = '/bot/bot.js';
  builtFrom = { dist: `snapshot of ${rev}`, rev };
}

// ------------------------------------------------------------ the server

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary',
  '.ktx2': 'image/ktx2', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
};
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
let server = null;
async function serve() {
  const port = await freePort(26190);
  server = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    const p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
    let file = botDir && p.startsWith('/swarm-bot/') ? join(botDir, p.slice('/swarm-bot/'.length)) : join(dist, p);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) { res.writeHead(404); return res.end('not found'); }
    const hashed = /^\/assets\/(.+\/)?[^/]+-[\w-]{8,}\.\w+$/.test(url.pathname);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'Content-Length': statSync(file).size,
      'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : 'no-store' });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  });
  await new Promise((ok) => server.listen(port, '127.0.0.1', ok));
  return `http://127.0.0.1:${port}`;
}

// ------------------------------------------------------------ sessions

const live = new Set();
let closing = false;
async function closeAll() {
  closing = true;
  await Promise.all([...live].map((s) => closeSession(s)));
  live.clear();
  if (server) { server.close(); server = null; }
}
/** Set by runSwarm: writes the summary of what has ended, the rest marked cut short. */
let onInterrupt = null;
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, async () => {
    log(`\nswarm: ${sig}, closing ${live.size} sessions`);
    await closeAll();
    // a run cut short is not a verdict: it is listed, never recorded
    try { if (onInterrupt) onInterrupt(sig); } catch (e) { log('swarm: no summary: ' + e); }
    process.exit(130);
  });
}
/** Refuse to start on a session another swarm or bot run holds. */
function sessionsInUse(names) {
  let out = '';
  try { out = sh('agent-browser', ['session', 'list']); } catch { return []; }
  return names.filter((n) => new RegExp(`(^|\\s)${n}(\\s|$)`, 'm').test(out));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const initJs = readFileSync(join(repo, 'tools/media/init.js'), 'utf8');

// The watch put in from outside, ahead of the bot: every rescue the game's unstuck
// facility makes, and every debug step, whoever calls it.
const WATCH = `(() => {
  const g = window.__game;
  if (!g || window.__swarm) return 'no game';
  const W = window.__swarm = { rescues: [], debugSteps: [] };
  const rescue = g.rescue;
  if (typeof rescue === 'function') g.rescue = function (r) {
    const p = g.player.pos;
    W.rescues.push({ kind: r && r.kind, t: window.__bot ? +window.__bot.t.toFixed(1) : 0, at: [Math.round(p.x), Math.round(p.y), Math.round(p.z)], to: r ? [Math.round(r.x), Math.round(r.y), Math.round(r.z)] : null });
    return rescue.call(this, r);
  };
  const step = g.logic.debugStep;
  g.logic.debugStep = function (...a) {
    const out = step.apply(this, a);
    W.debugSteps.push({ t: window.__bot ? +window.__bot.t.toFixed(1) : 0, to: out });
    return out;
  };
  return typeof rescue === 'function' ? 'watching' : 'no rescue hook';
})()`;

/**
 * One run. Resolves with its verdict; never throws.
 * o: { n, id, seed, hour, side, jitter, skip, gameLimit, wallLimit, base, dir, until(st) }
 */
async function runOne(o) {
  const session = `nalati-bot-${o.n + (bench ? 900 : 100)}`;
  const dir = o.dir;
  mkdirSync(dir, { recursive: true });
  const lines = [];
  const L = (s) => { lines.push(s); appendFileSync(join(dir, 'log.txt'), s + '\n'); };
  const v = {
    id: o.id, seed: o.seed, hour: o.hour, side: o.side, jitter: o.jitter, skip: !!o.skip, session,
    result: 'fail', causes: [], cause: '', detail: '', wallSecs: 0, gameSecs: 0, deaths: 0, rescues: [], debugSteps: 0,
    pageErrors: [], botError: '', complete: false, step: '', level: 0, fpsCap: null, rate: 0,
  };
  const t0 = Date.now();
  let P = null;
  let ping = null;
  let last = null;
  try {
    live.add(session);
    await closeSession(session);
    P = await connect(await browserUrlAsync(session));
    ping = setInterval(() => { ab(session, 'get', 'url').catch(() => {}); }, 45000);
    P.on((m) => {
      if (m.method === 'Runtime.exceptionThrown') {
        const d = m.params.exceptionDetails;
        const text = (d.exception && (d.exception.description || d.exception.value)) || d.text;
        v.pageErrors.push(String(text).split('\n').slice(0, 3).join(' | ').slice(0, 400));
        L('PAGE ERROR ' + String(text).slice(0, 2000));
      }
    });
    await P.initScript(`window.__MEDIA_OPTS = ${JSON.stringify({ touch: false, seed: o.seed, fresh: false })};\n${initJs}`);
    await P.viewport(402, 874, 2);
    const q = ['media', 'notitle', 'fresh', `hour=${o.hour}`].join('&');
    await P.open(`${o.base}/?${q}`);
    let ok = false;
    for (let i = 0; i < 120 && !ok; i++) {
      ok = (await P.eval('typeof window.__game', 10000)) === 'object';
      if (!ok) await sleep(500);
    }
    if (!ok) throw new Error('window.__game never came');
    await sleep(1500);
    v.fpsCap = await P.eval('window.__agentFpsCap ?? null');
    L(`watch: ${await P.eval(WATCH)}; fps cap ${v.fpsCap}; seeded ${await P.eval('!!window.__media')}`);
    const opts = { skip: !!o.skip, speed: 16, stepTimeout: 900, side: o.side, seed: o.seed, jitter: o.jitter };
    const r = await P.eval(`import('${botUrl}?v=${Date.now()}').then((m) => m.start(${JSON.stringify(opts)})).catch((e) => 'ERR ' + e.stack)`);
    L(`bot: ${r} ${JSON.stringify(opts)} hour ${o.hour}`);
    if (String(r).startsWith('ERR')) throw new Error('bot did not start: ' + r);
    const tStart = Date.now();
    for (;;) {
      await sleep(2500);
      if (closing) throw new Error('swarm closing');
      const p = JSON.parse(await P.eval('window.__bot ? window.__bot.poll() : "{}"', 60000) || '{}');
      if (!p.status) throw new Error('the page lost the bot (reloaded?)');
      for (const l of p.lines) L(l);
      for (const s of p.shots) writeFileSync(join(dir, `${s.name}.jpg`), Buffer.from(s.data.split(',')[1], 'base64'));
      last = p.status;
      v.gameSecs = last.t;
      const complete = await P.eval(`window.__game.logic.hasFlag('game:complete')`);
      if (o.until) {
        if (o.until(last, (Date.now() - tStart) / 1000)) { v.complete = complete; break; }
      } else if (complete) {
        v.complete = true;
        L(`game:complete at ${last.t} game s`);
        break;
      }
      if (!last.running || last.done) break;
      if (!o.until && last.t > o.gameLimit) { v.causes.push('timeout'); v.detail = `over ${o.gameLimit} game s`; break; }
      if (!o.until && (Date.now() - t0) / 60000 > o.wallLimit) { v.causes.push('timeout'); v.detail = `over ${o.wallLimit} wall min`; break; }
    }
    await P.eval('window.__bot && window.__bot.stop()');
    await sleep(300);
    const rep = await P.eval('window.__bot ? window.__bot.report() : null');
    if (rep) writeFileSync(join(dir, 'report.json'), JSON.stringify(JSON.parse(rep), null, 2) + '\n');
    const report = rep ? JSON.parse(rep) : null;
    const W = await P.eval('window.__swarm || null');
    v.rescues = W ? W.rescues : [];
    v.debugSteps = W ? W.debugSteps.length : 0;
    if (report) {
      v.deaths = report.deaths;
      v.level = report.level;
      v.complete = v.complete || report.complete;
      const lastStep = report.steps[report.steps.length - 1];
      v.step = lastStep ? `${lastStep.key} ${lastStep.result}` : '';
      v.blocked = report.steps.filter((s) => /BLOCKED/.test(s.result)).map((s) => s.key);
    }
    v.botError = last && last.error ? String(last.error).split('\n')[0].slice(0, 300) : '';
  } catch (e) {
    v.causes.push('error');
    v.detail = 'harness: ' + String(e && e.message ? e.message : e).split('\n')[0].slice(0, 300);
    L('SWARM ERROR ' + (e && e.stack ? e.stack : e));
  } finally {
    clearInterval(ping);
    if (P) P.close();
    await closeSession(session);
    live.delete(session);
  }
  v.wallSecs = Math.round((Date.now() - t0) / 1000);
  v.rate = v.wallSecs ? +(v.gameSecs / v.wallSecs).toFixed(2) : 0;
  judge(v);
  writeFileSync(join(dir, 'summary.json'), JSON.stringify(v, null, 2) + '\n');
  return v;
}

/** The pass rule, and the failure's causes, first the one that names it. */
function judge(v) {
  const c = new Set(v.causes);
  if (v.skip) c.add('skip');
  if (v.debugSteps) c.add('skip');
  if (v.pageErrors.length || v.botError) c.add('error');
  if (v.rescues.length) c.add('rescue');
  if (v.deaths > MAX_DEATHS) c.add('death');
  if (!v.complete && !c.size) c.add(v.blocked && v.blocked.length ? 'blocked' : 'stopped');
  const order = ['skip', 'error', 'rescue', 'death', 'timeout', 'blocked', 'stopped'];
  v.causes = order.filter((k) => c.has(k));
  v.cause = v.causes[0] || '';
  v.result = v.complete && !v.causes.length ? 'pass' : 'fail';
  const why = [];
  if (v.skip) why.push('started with --skip');
  if (v.debugSteps) why.push(`${v.debugSteps} debug steps`);
  if (v.pageErrors.length) why.push(`page error: ${v.pageErrors[0]}`);
  if (v.botError) why.push(`bot error: ${v.botError}`);
  if (v.rescues.length) why.push(`${v.rescues.length} rescues, first ${v.rescues[0].kind} at ${v.rescues[0].at.join(',')} (${v.rescues[0].t} s)`);
  if (v.deaths > MAX_DEATHS) why.push(`${v.deaths} deaths`);
  if (v.blocked && v.blocked.length && !v.complete) why.push(`blocked at ${v.blocked[v.blocked.length - 1]}`);
  if (v.detail) why.push(v.detail);
  if (!v.complete && v.step) why.push(`last step ${v.step}`);
  v.detail = why.join('; ');
}

/** N workers on one queue. */
async function pool(items, n, work) {
  const queue = [...items];
  const out = [];
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async (_, w) => {
    await sleep(w * 2000); // stagger the launches
    for (let it = queue.shift(); it && !closing; it = queue.shift()) out.push(await work(it));
  }));
  return out;
}

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

// ------------------------------------------------------------ bench

async function runBench(base) {
  const jobs = opt('jobs', '1,2,4,6,8').split(',').map(Number).filter((n) => n > 0);
  const secs = Number(opt('secs', '150'));
  const warm = 20;
  const rows = [];
  let n0 = 0;
  for (const n of jobs) {
    log(`bench: ${n} at once, ${secs} s each after ${warm} s warm-up, seed 1, main quest only`);
    const marks = new Map();
    const runs = Array.from({ length: n }, (_, i) => ({ n: n0 + i + 1, id: `bench${n}-${i + 1}`, ...plan(1), side: false, hour: 10, dir: join(swarmDir, `bench${n}`, `run${i + 1}`), base,
      until: (st, wall) => {
        const m = marks.get(i) || {};
        if (wall >= warm && m.t0 === undefined) { m.t0 = st.t; m.w0 = wall; }
        if (m.t0 !== undefined) { m.t1 = st.t; m.w1 = wall; }
        marks.set(i, m);
        return wall >= warm + secs || !st.running;
      } }));
    n0 += n;
    // bench runs start together (no stagger): they are measured side by side
    await Promise.all(runs.map((r) => runOne(r)));
    const rates = [...marks.values()].filter((m) => m.w1 > m.w0).map((m) => (m.t1 - m.t0) / (m.w1 - m.w0));
    const row = { n, min: Math.min(...rates), mean: rates.reduce((a, b) => a + b, 0) / rates.length, rates: rates.map((r) => +r.toFixed(2)) };
    rows.push(row);
    log(`bench: ${n} at once: game s per wall s min ${row.min.toFixed(2)}, mean ${row.mean.toFixed(2)} [${row.rates.join(', ')}]`);
  }
  const alone = rows.find((r) => r.n === 1)?.mean ?? rows[0].mean;
  const md = ['| At once | Min rate | Mean rate | Slowest vs alone |', '|---------|----------|-----------|------------------|',
    ...rows.map((r) => `| ${String(r.n).padEnd(7)} | ${r.min.toFixed(2).padEnd(8)} | ${r.mean.toFixed(2).padEnd(9)} | ${(((r.min / alone) * 100).toFixed(0) + '%').padStart(4).padEnd(16)} |`)];
  writeFileSync(join(swarmDir, 'bench.json'), JSON.stringify({ alone, rows }, null, 2) + '\n');
  writeFileSync(join(swarmDir, 'bench.md'), md.join('\n') + '\n');
  for (const l of md) log(l);
  const ok = rows.filter((r) => r.min >= alone * 0.75).map((r) => r.n);
  log(`bench: most at once with none slowed past a quarter: ${ok.length ? Math.max(...ok) : 1}`);
}

// ------------------------------------------------------------ the swarm

async function runSwarm(base) {
  const jobs = Number(opt('jobs', JOBS));
  const names = seeds.map((_, i) => `nalati-bot-${i + 101}`);
  const busy = sessionsInUse(names);
  if (busy.length) die(`sessions in use: ${busy.join(', ')} (another swarm?)`);
  log(`swarm ${swarmId}: ${seeds.length} runs, ${jobs} at once, seeds ${seeds.join(',')}${flag('skip') ? ', --skip (each run counts as failed)' : ''}`);
  const runs = seeds.map((seed, i) => {
    const p = plan(seed);
    const lim = LIMITS[p.side ? 'side' : 'main'];
    const id = `r${String(i + 1).padStart(3, '0')}-s${seed}`;
    return { n: i + 1, id, ...p, skip: flag('skip'), gameLimit: Number(opt('game-limit', lim.game)), wallLimit: Number(opt('wall-limit', lim.wall)), base, dir: join(swarmDir, id) };
  });
  const T0 = Date.now();
  const ended = [];
  const going = new Map();
  onInterrupt = (sig) => {
    const cut = [...going.values()].map((r) => ({ id: r.id, seed: r.seed, hour: r.hour, side: r.side, skip: !!r.skip, result: 'cut', cause: 'stopped', causes: ['stopped'],
      wallSecs: Math.round((Date.now() - r.t0) / 1000), gameSecs: 0, deaths: 0, rescues: [], debugSteps: 0, pageErrors: [], level: 0, detail: `cut short by ${sig}; not a verdict` }));
    const notRun = runs.filter((r) => !going.has(r.id) && !ended.some((v) => v.id === r.id)).length;
    writeSummary([...ended, ...cut], T0, jobs, `interrupted by ${sig}: ${cut.length} runs cut short, ${notRun} never started`, false);
  };
  const done = await pool(runs, jobs, async (r) => {
    log(`start ${r.id}: seed ${r.seed}, hour ${r.hour}, side ${r.side ? 'yes' : 'no'}, session nalati-bot-${r.n + 100}`);
    going.set(r.id, { ...r, t0: Date.now() });
    const v = await runOne(r);
    going.delete(r.id);
    if (closing) return v;
    ended.push(v);
    log(`end   ${v.id}: ${v.result}${v.cause ? ' (' + v.cause + ')' : ''}, ${v.gameSecs} game s in ${mmss(v.wallSecs)}, deaths ${v.deaths}${v.detail ? '; ' + v.detail : ''}`);
    return v;
  });
  onInterrupt = null;
  return writeSummary(done, T0, jobs, '', record);
}

/** summary.json and summary.md in the swarm's folder; returns the failures. */
function writeSummary(done, T0, jobs, note, rec) {
  done.sort((a, b) => a.id.localeCompare(b.id));
  const wall = Math.round((Date.now() - T0) / 1000);
  const passed = done.filter((v) => v.result === 'pass').length;
  const failed = done.filter((v) => v.result === 'fail').length;
  const summary = {
    swarm: swarmId, size, control, built: builtFrom, jobs, started: new Date(T0).toISOString(), wallSecs: wall,
    limits: LIMITS, maxDeaths: MAX_DEATHS, jitter: JITTER, passed, failed, ...(note ? { interrupted: note } : {}),
    runs: done.map((v) => ({ id: v.id, seed: v.seed, hour: v.hour, side: v.side, result: v.result, cause: v.cause, causes: v.causes,
      wallSecs: v.wallSecs, gameSecs: v.gameSecs, deaths: v.deaths, rescues: v.rescues.length, debugSteps: v.debugSteps,
      pageErrors: v.pageErrors.length, level: v.level, detail: v.detail, folder: v.id })),
  };
  writeFileSync(join(swarmDir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
  const md = [
    `# Swarm ${swarmId}`, '',
    `${control ? 'Control (.control/dist, V1 ' + builtFrom.v1 + ')' : 'Snapshot of ' + rev}; ${done.length} runs, ${jobs} at once; ${passed} passed, ${failed} failed; ${mmss(wall)} wall.${note ? ' ' + note[0].toUpperCase() + note.slice(1) + '.' : ''}`, '',
    '| Run       | Seed | Hour | Side | Result | Cause   | Game s | Wall  | Deaths |',
    '|-----------|------|------|------|--------|---------|--------|-------|--------|',
    ...done.map((v) => `| ${v.id.padEnd(9)} | ${String(v.seed).padStart(4)} | ${String(v.hour).padStart(4)} | ${(v.side ? 'yes' : 'no').padEnd(4)} | ${v.result.padEnd(6)} | ${(v.cause || '-').padEnd(7)} | ${String(Math.round(v.gameSecs)).padStart(6)} | ${mmss(v.wallSecs).padStart(5)} | ${String(v.deaths).padStart(6)} |`),
    '', ...done.filter((v) => v.detail).map((v) => `- ${v.id}: ${v.detail}`), '',
  ];
  writeFileSync(join(swarmDir, 'summary.md'), md.join('\n'));
  for (const l of md.slice(4, 6 + done.length)) log(l);
  if (rec) recordRed(summary);
  log(`swarm: ${passed}/${done.length} passed in ${mmss(wall)}${note ? ', ' + note : ''}; tools/swarm/out/${swarmId}/summary.md`);
  return done.length - passed;
}

/** --record: each seed's end, into v1-red.json if order 1.12 wrote it, else a file of its own. */
function recordRed(summary) {
  const gate = join(repo, 'tools/gate');
  const v1 = join(gate, 'v1-red.json');
  const own = join(gate, 'swarm-v1-red.json');
  const ends = summary.runs.map((r) => ({ seed: r.seed, hour: r.hour, side: r.side, result: r.result, cause: r.cause, gameSecs: r.gameSecs, deaths: r.deaths }));
  const lines = summary.runs.filter((r) => r.result !== 'pass').map((r) => ({ check: `swarm:${r.seed}`, item: null, line: `${r.cause}: ${r.detail}` }));
  if (existsSync(v1)) {
    const j = JSON.parse(readFileSync(v1, 'utf8'));
    if ((j.seeds || []).length || (j.failed || []).some((f) => /^swarm:/.test(f.check))) die('tools/gate/v1-red.json already holds the swarm; it is never changed after');
    j.seeds = ends;
    j.swarm = summary.swarm;
    j.failed = [...(j.failed || []), ...lines];
    writeFileSync(v1, JSON.stringify(j, null, 2) + '\n');
    log(`recorded ${ends.length} seeds and ${lines.length} swarm lines into tools/gate/v1-red.json`);
  } else {
    const commit = sh('git', ['rev-parse', 'HEAD']);
    writeFileSync(own, JSON.stringify({ commit, swarm: summary.swarm, recorded: new Date().toISOString(), size, seeds: ends, failed: lines }, null, 2) + '\n');
    log(`no tools/gate/v1-red.json yet: wrote tools/gate/swarm-v1-red.json (${ends.length} seeds, ${lines.length} lines) for order 1.12 to fold in`);
  }
}

// ------------------------------------------------------------ main

let code = 0;
try {
  const base = await serve();
  log(`serving ${dist} at ${base}`);
  if (bench) await runBench(base);
  else code = (await runSwarm(base)) ? 1 : 0;
} catch (e) {
  log('swarm: ' + (e && e.stack ? e.stack : e));
  code = 2;
} finally {
  await closeAll();
}
process.exit(code);
