#!/usr/bin/env node
// Replay (order 1.7): record real input under ?media and play it back,
// frame-locked, so a run is repeatable.
//
//   node tools/replay/replay.mjs record [--script tools/replay/scripts/first-minute.mjs]
//        [--out tools/replay/rides/first-minute.json] [--control]
//   node tools/replay/replay.mjs play [tools/replay/rides/first-minute.json]
//        [--times 3] [--control] [--slow]
//
// Options: --dist <dir> (the built game; default dist/, or .control/dist with
// --control), --url <address> (a served build instead), --port <n>,
// --session <name> (default nalati-bot-replay-<pid>), --tol <metres> (0.5).
//
// Recording opens the game under ?media, waits for its first frame, and plays
// a script of device input into the page through the DevTools Input domain
// (key presses and touches, as the browser gets them from a person). The page
// side (page.js) writes down what the game read and on which frame, the
// game's own events, and the player's position each second. That is the ride
// file: { query, view, frames, input, events, track }.
//
// Playback opens the same page and dispatches the ride's input on its frames,
// before the game's own frame runs, then compares each run with the ride: the
// position at every second within --tol metres, and the same events in the
// same order. Prints one line; exits 0 on a pass.
//
// Built on the media kit (tools/media/README.md): an agent-browser session
// reached over its CDP client, its server and its ?media mode (init.js, with
// virtualNow), at the adapter's phone view. Every browser is closed.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** the query after ?media: the phone tier, and ?shots (no title card, no dynamic resolution) */
export const QUERY = 'q=medium&shots';

/** the adapter's views, read as shoot.mjs reads them */
function views() {
  const adapter = new Function('window', readFileSync(join(ROOT, 'tools/media/adapter.js'), 'utf8') + '\n;return window.MEDIA_ADAPTER;')({});
  return adapter.views;
}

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

/** serve a built game with the media kit's server; { url, stop } */
export async function serveDist(dist, port) {
  port = port || (await freePort());
  const out = mkdtempSync(join(tmpdir(), 'replay-'));
  const child = spawn(process.execPath, [join(ROOT, 'tools/media/serve.mjs'), '--dir', dist, '--port', String(port), '--out', out], { stdio: 'ignore' });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; ; i++) {
    try { if ((await fetch(url, { method: 'HEAD' })).ok) break; } catch { /* not up yet */ }
    if (i > 100) { child.kill(); throw new Error('the server did not answer at ' + url); }
    await sleep(100);
  }
  return { url, stop: () => child.kill() };
}

/** one page under ?media with page.js in record or play mode, started; { P, errors, frame, close } */
async function openPage(base, session, view, opts, extra = '') {
  const [w, h, dpr] = views()[view];
  const init = 'window.__MEDIA_OPTS = ' + JSON.stringify({ touch: true, virtualNow: true }) + ';\n'
    + readFileSync(join(ROOT, 'tools/media/init.js'), 'utf8') + '\n'
    + 'window.__REPLAY_OPTS = ' + JSON.stringify(opts) + ';\n'
    + readFileSync(join(HERE, 'page.js'), 'utf8') + '\n'
    + extra;
  const P = await connect(await browserUrlAsync(session));
  // agent-browser closes a browser idle for its idleTimeout, counting CLI calls only (the kit README)
  const ping = setInterval(() => { ab(session, 'get', 'url').catch(() => {}); }, 30000);
  const errors = [];
  let identifier = null;
  try {
    P.on((m) => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description?.split('\n')[0] || m.params.exceptionDetails?.text); });
    await P.viewport(w, h, dpr);
    ({ identifier } = await P.send('Page.addScriptToEvaluateOnNewDocument', { source: init }));
    await P.open(base + (base.includes('?') ? '&' : '?') + 'media&' + QUERY);
    for (let i = 0; ; i++) {
      if (await P.eval('!!(window.__replay && window.__replay.started)', 10000)) break;
      if (i > 900) throw new Error('the game did not start in 90 s' + (errors.length ? ': ' + errors[0] : ''));
      await sleep(100);
    }
  } catch (e) {
    clearInterval(ping);
    P.close();
    throw e;
  }
  return {
    P, errors, frame: () => P.eval('window.__media.frame', 10000),
    /** detach, taking the init script off the session's page so the next open starts clean */
    async close() {
      clearInterval(ping);
      try { await P.send('Page.removeScriptToEvaluateOnNewDocument', { identifier }); } catch { /* gone */ }
      P.close();
    },
  };
}

// ------------------------------------------------------------ device input

const VK = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68, KeyE: 69, KeyQ: 81, KeyR: 82, KeyF: 70, KeyC: 67, Space: 32, ShiftLeft: 16, ControlLeft: 17, Escape: 27 };
const KEYNAME = { Space: ' ', ShiftLeft: 'Shift', ControlLeft: 'Control', Escape: 'Escape' };
/** one script action, put in as the browser gets it from a device */
async function device(P, a) {
  if (a.key) {
    const key = KEYNAME[a.key] ?? a.key.replace(/^Key|^Digit/, '').toLowerCase();
    await P.send('Input.dispatchKeyEvent', { type: a.down ? 'rawKeyDown' : 'keyUp', code: a.key, key, windowsVirtualKeyCode: VK[a.key] ?? 0, location: a.key.endsWith('Left') ? 1 : 0 });
  } else if (a.touch) {
    const type = { start: 'touchStart', move: 'touchMove', end: 'touchEnd' }[a.touch];
    await P.send('Input.dispatchTouchEvent', { type, touchPoints: a.touch === 'end' ? [] : [{ x: a.x, y: a.y, id: a.id ?? 1, radiusX: 4, radiusY: 4, force: 1 }] });
  }
}

/**
 * Record a ride: the script is { name, frames, actions: [{ f, key, down } | { f, touch, x, y }], setup? }
 * in game frames. Each action goes in once the page has reached its frame. `setup`, if the script
 * has one, is a function run in the page once before the first frame (page.js); its source is kept
 * in the ride file, so playback starts from the same state.
 */
export async function record({ base, script, session, view = 'p' }) {
  const setup = script.setup ? '(' + String(script.setup) + ')();' : undefined;
  const page = await openPage(base, session, view, { mode: 'record', setup });
  const { P } = page;
  try {
    await P.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    const acts = script.actions.slice().sort((a, b) => a.f - b.f);
    let i = 0;
    for (;;) {
      const f = await page.frame();
      while (i < acts.length && acts[i].f <= f) await device(P, acts[i++]);
      if (f >= script.frames) break;
      await sleep(8);
    }
    await P.eval('window.__replay.stop()');
    const r = await P.eval('window.__replay.result()');
    return { name: script.name, query: QUERY, view, recorded: new Date().toISOString(), ...(setup ? { setup } : {}), ...r, pageErrors: page.errors };
  } finally {
    await page.close();
  }
}

/**
 * Play a ride once; the run's { frames, events, track, errors }; peek: an expression read at the end,
 * as run.peek; extra: more page source put in after page.js (a machine riding along, tools/notice/).
 */
export async function play({ base, ride, session, fast = true, peek = null, extra = '' }) {
  const page = await openPage(base, session, ride.view, { mode: 'play', ride: ride.input, frames: ride.frames, fast, setup: ride.setup }, extra);
  const { P } = page;
  try {
    const t0 = Date.now();
    for (;;) {
      if (await P.eval('window.__replay.done', 10000)) break;
      if (Date.now() - t0 > 600000) throw new Error('playback did not finish in 10 min');
      await sleep(250);
    }
    const r = await P.eval('window.__replay.result()');
    if (peek) r.peek = await P.eval(peek);
    return { ...r, pageErrors: page.errors, wallMs: Date.now() - t0 };
  } finally {
    await page.close();
  }
}

/** a short name of a logged event, for comparing and for a report */
const evName = (e) => e.e + (e.d === undefined ? '' : ' ' + JSON.stringify(e.d));

/** how far a run is from the ride: the worst second, and the first event that differs */
export function compare(ride, run, tol = 0.5) {
  let worst = 0;
  let worstS = 0;
  const bySec = new Map(run.track.map((t) => [t.f, t]));
  let missing = 0;
  for (const a of ride.track) {
    const b = bySec.get(a.f);
    if (!b) { missing++; continue; }
    const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    if (d > worst) { worst = d; worstS = a.s; }
  }
  const ea = ride.events.map(evName);
  const eb = run.events.map(evName);
  let diff = -1;
  for (let i = 0; i < Math.max(ea.length, eb.length); i++) if (ea[i] !== eb[i]) { diff = i; break; }
  const ok = worst <= tol && missing === 0 && diff < 0 && run.frames === ride.frames;
  return {
    ok, worst, worstS, missing, events: eb.length,
    diff: diff < 0 ? null : { i: diff, ride: ea[diff] ?? '(end)', run: eb[diff] ?? '(end)', f: (ride.events[diff] ?? run.events[diff])?.f },
  };
}

// ------------------------------------------------------------ the command

async function main() {
  const args = process.argv.slice(2);
  const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
  const flag = (n) => args.includes('--' + n);
  const cmd = args[0];
  const control = flag('control');
  const mainRoot = resolve(ROOT, (await import('node:child_process')).execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8' }).trim(), '..');
  const dist = resolve(opt('dist', control ? join(mainRoot, '.control/dist') : join(ROOT, 'dist')));
  const session = opt('session', 'nalati-bot-replay-' + process.pid);
  const tol = Number(opt('tol', '0.5'));
  const say = (s) => console.log('replay: ' + s);

  let server = null;
  let opened = false;
  let code = 1;
  try {
    let base = opt('url');
    if (!base) { server = await serveDist(dist, Number(opt('port', 0))); base = server.url; }
    opened = true;
    if (cmd === 'record') {
      const scriptFile = resolve(opt('script', join(HERE, 'scripts/first-minute.mjs')));
      const script = (await import(pathToFileURL(scriptFile).href)).default;
      const out = resolve(opt('out', join(HERE, 'rides', basename(scriptFile).replace(/\.m?js$/, '.json'))));
      const ride = await record({ base, script, session, view: opt('view', 'p') });
      ride.control = control;
      ride.script = relative(ROOT, scriptFile);
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, JSON.stringify(ride, null, 1) + '\n');
      const last = ride.track[ride.track.length - 1];
      say(`recorded ${relative(ROOT, out)}: ${ride.frames} frames, ${ride.input.length} inputs, ${ride.events.length} events, `
        + `ended at (${last?.x}, ${last?.z})${ride.errors.length || ride.pageErrors.length ? `, page errors: ${[...ride.errors, ...ride.pageErrors][0]}` : ''}`);
      code = 0;
    } else if (cmd === 'play') {
      const file = resolve(args[1] && !args[1].startsWith('--') ? args[1] : join(HERE, 'rides/first-minute.json'));
      const ride = JSON.parse(readFileSync(file, 'utf8'));
      const times = Number(opt('times', '3'));
      const results = [];
      for (let k = 0; k < times; k++) {
        const run = await play({ base, ride, session, fast: !flag('slow') });
        const c = compare(ride, run, tol);
        results.push(c);
        say(`run ${k + 1}: ${c.ok ? 'same' : 'DIFFERS'}: worst ${c.worst.toFixed(3)} m at ${c.worstS} s, ${c.events} events`
          + `${c.diff ? `, event ${c.diff.i} (frame ${c.diff.f}) ride "${c.diff.ride}" run "${c.diff.run}"` : ''}`
          + `${c.missing ? `, ${c.missing} seconds missing` : ''}${run.frames !== ride.frames ? `, ${run.frames} frames of ${ride.frames}` : ''}`
          + `${run.errors.length || run.pageErrors.length ? `, page errors: ${[...run.errors, ...run.pageErrors][0]}` : ''}; ${(run.wallMs / 1000).toFixed(1)} s`);
      }
      const ok = results.every((c) => c.ok);
      const worst = Math.max(...results.map((c) => c.worst));
      const shown = (f) => (f.startsWith(ROOT + '/') ? relative(ROOT, f) : f);
      say(`${ok ? 'PASS' : 'FAIL'} ${shown(file)} on ${control ? 'the control' : opt('url') ? 'the build at ' + opt('url') : shown(dist)}: ${times} playback${times === 1 ? '' : 's'} of ${ride.frames} frames`
        + ` (${(ride.frames / 60).toFixed(0)} s), worst ${worst.toFixed(3)} m from the ride (limit ${tol}), events ${ok ? 'the same' : 'checked'}: ${ride.events.length}`);
      code = ok ? 0 : 1;
    } else {
      say('usage: replay.mjs record|play (see the head of tools/replay/replay.mjs)');
      code = 2;
    }
  } catch (e) {
    say('FAIL ' + String(e?.message || e).split('\n')[0]);
  } finally {
    if (opened) await closeSession(session);
    server?.stop();
  }
  process.exit(code);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
