#!/usr/bin/env node
// The listening page's machine (order 1.10). It opens listen.html in a
// browser, presses "Check every sound" with a real click (the gesture that
// lets the page start its audio), and the page plays every entry through the
// game's own engine, listening at that entry's own node: a sound effect's
// voice, a loop's gain, a music state's section, the stinger bus. An entry is
// silent if its peak stays under -60 dBFS. Passes when no entry is silent.
// Prints one line a kind and a last line; exits 0 on a pass, 1 on a fail.
//
//   node tools/gate/listen.mjs                 build dist, serve it, check it
//   node tools/gate/listen.mjs --no-build      serve the dist that is there
//   node tools/gate/listen.mjs --url <address> check a served build (its root)
//
// Options: --port <n> (serving; default the first free port above 26184),
// --session <name> (the agent-browser session). The whole report, every
// entry's level, goes to tools/gate/out/listen.json. The browser is closed
// however the run ends.
//
// To prove it can fail: --mute <key>[,<key>...] zeroes, from outside the page,
// every rendered sound whose asset key starts with one of those (s:ui_tap,
// l:wind; see src/audio/synth/render.ts), and the check must name them silent.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes('--' + n);
const session = opt('session', 'nalati-bot-listen-' + process.pid);
const mute = (opt('mute', '') || '').split(',').filter(Boolean);
// Wraps the page's Worker so the renders it hands back for muted keys are all zeros.
const muteScript = (keys) => `(() => {
  const keys = ${JSON.stringify(keys)};
  const W = window.Worker;
  window.Worker = class extends W {
    set onmessage(fn) {
      super.onmessage = (e) => {
        const d = e.data;
        if (d && typeof d.key === 'string' && d.ch && keys.some((k) => d.key.startsWith(k))) for (const c of d.ch) c.fill(0);
        fn.call(this, e);
      };
    }
    get onmessage() { return super.onmessage; }
  };
})();`;
const KIND_NAMES = { sfx: 'sound effects', gait: 'gaits on grounds', loop: 'ambient loops', music: 'music states', stinger: 'stingers' };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
    const out = mkdtempSync(join(tmpdir(), 'listen-'));
    server = spawn(process.execPath, [join(ROOT, 'tools/media/serve.mjs'), '--dir', join(ROOT, 'dist'), '--port', String(port), '--out', out], { stdio: 'ignore' });
    base = `http://127.0.0.1:${port}/`;
    for (let i = 0; ; i++) {
      try { if ((await fetch(base, { method: 'HEAD' })).ok) break; } catch { /* not up yet */ }
      if (i > 100) return [false, 'the server did not answer at ' + base];
      await sleep(100);
    }
  }
  const url = base.replace(/[?#].*$/, '').replace(/\/?$/, '/') + 'listen.html';
  const page = await fetch(url).catch(() => null);
  if (!page || !page.ok || !(await page.text()).includes('Check every sound')) return [false, `no listening page at ${url}`];

  opened = true;
  P = await connect(await browserUrlAsync(session));
  const errors = [];
  P.on((m) => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description?.split('\n')[0] || m.params.exceptionDetails?.text); });
  await P.viewport(1280, 900, 1);
  if (mute.length) await P.initScript(muteScript(mute));
  await P.open(url);
  for (let i = 0; i < 100 && !(await P.eval('!!window.__listen', 5000)); i++) await sleep(100);
  const entries = await P.eval('window.__listen ? window.__listen.entries() : null', 5000);
  if (!entries) return [false, `the page has no __listen at ${url}${errors.length ? '; page error: ' + errors[0] : ''}`];

  // a real click on the page's own button
  const box = await P.eval(`(() => { const r = document.getElementById('check').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`, 5000);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await P.send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 });
  }
  const t0 = Date.now();
  const rep = await P.eval('window.__listen.report()', 8 * 60 * 1000);
  if (!rep) return [false, `pressing "Check every sound" started no check${errors.length ? '; page error: ' + errors[0] : ''}`];
  mkdirSync(join(ROOT, 'tools/gate/out'), { recursive: true });
  writeFileSync(join(ROOT, 'tools/gate/out/listen.json'), JSON.stringify({ url, ...rep }, null, 1) + '\n');

  const byKind = {};
  for (const e of entries) byKind[e.kind] = (byKind[e.kind] ?? 0) + 1;
  for (const [k, n] of Object.entries(byKind)) {
    const c = rep.counts[k] ?? { entries: 0, heard: 0 };
    const quiet = rep.results.filter((r) => r.kind === k && !r.heard).map((r) => `${r.id} (${r.why})`);
    console.log(`listen: ${KIND_NAMES[k] ?? k}: ${n} listed, ${c.entries} played, ${c.heard} heard` + (quiet.length ? `; silent: ${quiet.join(', ')}` : ''));
  }
  const played = rep.results.length;
  const counts = Object.entries(rep.counts).map(([k, c]) => `${c.entries} ${KIND_NAMES[k] ?? k}`).join(', ');
  if (played !== entries.length) return [false, `${played} of ${entries.length} entries played`];
  if (errors.length) return [false, `page error during the check: ${errors[0]}`];
  const secs = Math.round((Date.now() - t0) / 1000);
  if (!(rep.outputPeakDb > rep.floorDb)) return [false, `the game's output stayed under ${rep.floorDb} dBFS through ${played} entries`];
  if (rep.silent.length) return [false, `${rep.silent.length} of ${played} silent (under ${rep.floorDb} dBFS): ${rep.silent.join(', ')}; ${counts}; ${secs} s`];
  return [true, `all ${played} heard over ${rep.floorDb} dBFS: ${counts}; output peak ${rep.outputPeakDb} dBFS; ${secs} s`];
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
console.log(`listen: ${ok ? 'PASS' : 'FAIL'} ${msg}`);
process.exit(ok ? 0 : 1);
