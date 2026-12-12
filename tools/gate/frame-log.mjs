#!/usr/bin/env node
// The frame log's machine (order 0.7). It opens the frame page in a browser
// and finds the build's commit, equal to `git rev-parse --short HEAD`, and a
// frame count above zero. Prints one line; exits 0 on a pass, 1 on a fail.
//
//   node tools/gate/frame-log.mjs                 build dist, serve it, check it
//   node tools/gate/frame-log.mjs --no-build      serve the dist that is there
//   node tools/gate/frame-log.mjs --url <address> check a served build (the live link)
//
// Options: --port <n> (serving; default the first free port above 26184),
// --wait <s> (how long frames may take to come, default 90), --hold <s> (keep
// the page open at least this long before the last read, default 0; the ship
// lane reads the live link after 30), --session <name> (the browser session).
//
// Built on the media kit (tools/media/README.md): an agent-browser session
// reached over the kit's CDP client (cdp.mjs), the kit's server (serve.mjs)
// and its ?media mode (init.js: fixed 60 Hz clock, seeded random, fresh save),
// at the adapter's phone view. The browser is closed however the run ends.
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, mkdtempSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes('--' + n);
const waitS = Number(opt('wait', '90'));
const holdS = Number(opt('hold', '0'));
const session = opt('session', 'frame-log-' + process.pid);

const say = (ok, msg) => { console.log(`frame-log: ${ok ? 'PASS' : 'FAIL'} ${msg}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

let server;
let P;
let opened = false;
async function main() {
  const head = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
  let base = opt('url');
  if (!base) {
    if (!flag('no-build')) {
      try {
        execFileSync(join(ROOT, 'node_modules/.bin/vite'), ['build', '--logLevel', 'error'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe'] });
      } catch (e) {
        return [false, 'vite build failed: ' + String(e.stderr || e).trim().split('\n').pop()];
      }
    }
    const port = Number(opt('port', 0)) || (await freePort());
    const out = mkdtempSync(join(tmpdir(), 'frame-log-'));
    server = spawn(process.execPath, [join(ROOT, 'tools/media/serve.mjs'), '--dir', join(ROOT, 'dist'), '--port', String(port), '--out', out], { stdio: 'ignore' });
    base = `http://127.0.0.1:${port}/`;
    for (let i = 0; ; i++) {
      try { if ((await fetch(base, { method: 'HEAD' })).ok) break; } catch { /* not up yet */ }
      if (i > 100) return [false, 'the server did not answer at ' + base];
      await sleep(100);
    }
  }
  const url = base + (base.includes('?') ? '&' : '?') + 'media&q=medium&frames';

  // the adapter read as shoot.mjs reads it: a stand-in window, the page side never run
  const adapter = new Function('window', readFileSync(join(ROOT, 'tools/media/adapter.js'), 'utf8') + '\n;return window.MEDIA_ADAPTER;')({});
  const [w, h, dpr] = adapter.views.p;
  const init = 'window.__MEDIA_OPTS = ' + JSON.stringify(adapter.init || {}) + ';\n' + readFileSync(join(ROOT, 'tools/media/init.js'), 'utf8');

  opened = true;
  P = await connect(await browserUrlAsync(session));
  const errors = [];
  P.on((m) => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description?.split('\n')[0] || m.params.exceptionDetails?.text); });
  await P.viewport(w, h, dpr);
  await P.initScript(init);
  const t0 = Date.now();
  await P.open(url);

  const read = () => P.eval(`(() => {
    const el = document.getElementById('frame-log');
    const meta = document.querySelector('meta[name="build-commit"]');
    return { commit: el?.dataset.commit ?? null, dirty: el?.dataset.dirty === 'true', frames: Number(el?.dataset.frames ?? 0), total: Number(el?.dataset.total ?? 0), meta: meta?.content ?? null };
  })()`, 10000);
  let r = await read();
  while (Date.now() - t0 < Math.max(waitS, holdS) * 1000) {
    if (r.commit && r.frames > 0 && Date.now() - t0 >= holdS * 1000) break;
    await sleep(500);
    r = await read();
  }
  const where = `at ${url}`;
  const err = errors.length ? `; page error: ${errors[0]}` : '';
  if (!r.commit) return [false, `no frame page (no #frame-log) after ${waitS} s ${where}${err}`];
  const dirty = r.dirty ? ' (built with uncommitted changes)' : '';
  if (r.commit !== head) return [false, `commit ${r.commit} is not HEAD ${head}${dirty}, ${r.frames} frames ${where}`];
  if (!(r.frames > 0)) return [false, `commit ${r.commit} = HEAD, but no frames in the log after ${waitS} s ${where}${err}`];
  return [true, `commit ${r.commit} = HEAD${dirty}, ${r.frames} frames in the log ${where}`];
}

let ok = false;
let msg;
try {
  [ok, msg] = await main();
} catch (e) {
  msg = String(e?.message || e).split('\n')[0];
} finally {
  try { P?.close(); } catch { /* gone */ }
  if (opened) await closeSession(session);
  server?.kill();
}
say(ok, msg);
process.exit(ok ? 0 : 1);
