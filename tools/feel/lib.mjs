// The feel machines' node side (order 0.8): serve untouched V1, open it in a
// browser of its own under the media kit's ?media mode, load the page side
// (page.js) and hand back a handle to measure with.
//
// V1 is the control at <main repo>/.control/dist, served by `vite preview`
// on the first free port above 26184. Nothing is added to it: the page side
// is put in from outside, after the game has booted, and reaches the game
// only through window.__game (V2-BUILD section 5, "The control").
//
// The browser is an agent-browser session named nalati-bot-<n>, reached over
// the kit's CDP client (tools/media/cdp.mjs), in the adapter's phone view
// (402 by 874), with the kit's init.js (fresh save, seeded Math.random, fixed
// 60 Hz clock). The session and the server are closed however the run ends.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** the main repo's .control/dist, so a worktree finds the one control */
export function controlDist() {
  const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const dist = join(dirname(common), '.control/dist');
  if (!existsSync(join(dist, 'index.html'))) throw new Error('no control at ' + dist);
  return dist;
}

export async function freePort(from = 26185) {
  for (let p = from; p < from + 200; p++) {
    const ok = await new Promise((done) => {
      const s = createServer().once('error', () => done(false)).once('listening', () => s.close(() => done(true)));
      s.listen(p, '127.0.0.1');
    });
    if (ok) return p;
  }
  throw new Error('no free port above ' + from);
}

/** vite preview on the control; returns { url, stop } */
export async function serveControl() {
  return serveDist(controlDist());
}

/** vite preview on any built game (the control, or our build's dist/); returns { url, port, stop, rev } */
export async function serveDist(dist) {
  // a port found free can be taken by another machine before vite binds it
  // (strictPort then makes vite quit): try the next free one, five times at most
  let from = 26185;
  for (let attempt = 0; attempt < 5; attempt++) {
    const port = await freePort(from);
    from = port + 1;
    // --bypass-lock: vite 8 allows one preview a project unless told; two machines may serve at once
    const child = spawn(join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'],
      { cwd: ROOT, stdio: 'ignore', detached: true });
    let gone = false;
    child.once('exit', () => { gone = true; });
    const url = `http://127.0.0.1:${port}/`;
    const stop = () => { try { process.kill(-child.pid, 'SIGTERM'); } catch { /* gone */ } };
    process.once('exit', stop);
    for (let i = 0; i < 150 && !gone; i++) {
      try { if ((await fetch(url)).ok && !gone) return { url, port, stop, rev: existsSync(join(dist, 'REV')) ? readFileSync(join(dist, 'REV'), 'utf8').trim() : 'build' }; } catch { /* not up yet */ }
      await sleep(100);
    }
    stop();
    if (!gone) throw new Error('vite preview did not answer on ' + url);
  }
  throw new Error('vite preview could not hold a port above 26184');
}

/**
 * Open the control in a fresh browser session, boot it under ?media, load the
 * page side and run its setup. Returns { P, session, setup, eval, key, close }.
 * Other machines (the turntable, the motion boards) name their own session and
 * the page files to load after tools/feel/page.js, and run their own setup.
 */
export async function openGame(url, { view = 'p', run = 1, noSetup = false, session = `nalati-bot-${process.pid}-${run}`, pages = ['tools/feel/page.js'] } = {}) {
  const adapterSrc = readFileSync(join(ROOT, 'tools/media/adapter.js'), 'utf8');
  const adapter = new Function('window', adapterSrc + '\n;return window.MEDIA_ADAPTER;')({});
  const [w, h, dpr] = adapter.views[view];
  const init = 'window.__MEDIA_OPTS = ' + JSON.stringify(adapter.init || {}) + ';\n' + readFileSync(join(ROOT, 'tools/media/init.js'), 'utf8');
  let P = null;
  let ping = null;
  const close = async () => {
    clearInterval(ping);
    try { P?.close(); } catch { /* gone */ }
    await closeSession(session);
  };
  try {
    P = await connect(await browserUrlAsync(session));
    // agent-browser closes a browser idle for five minutes, counting CLI calls only
    ping = setInterval(() => { ab(session, 'get', 'url').catch(() => {}); }, 60000);
    const errors = [];
    P.on((m) => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description?.split('\n')[0] || m.params.exceptionDetails?.text); });
    await P.viewport(w, h, dpr);
    await P.initScript(init);
    await P.open(url + '?media&q=medium&shots');
    for (let i = 0; ; i++) {
      const ok = await P.eval('!!(window.__game && window.__game.hud && window.__game.world && window.__game.hud.mapImage)', 10000).catch(() => false);
      if (ok) break;
      if (i > 240) throw new Error('the game did not boot in 120 s' + (errors.length ? ': ' + errors[0] : ''));
      await sleep(500);
    }
    await P.eval(adapterSrc + '\n;0');
    for (const page of pages) await P.eval(readFileSync(join(ROOT, page), 'utf8') + '\n;0');
    // a long page promise is not awaited over the protocol (an awaited evaluate
    // can stall the frame pump); it is started, and its answer polled for
    const ev = async (expr, ms = 600000) => {
      const id = await P.eval(`(() => { const id = (window.__feelN = (window.__feelN || 0) + 1); const box = (window.__feelBox = window.__feelBox || {}); box[id] = { s: 'run' }; Promise.resolve().then(() => ${expr}).then((v) => { box[id] = { s: 'ok', v }; }, (e) => { box[id] = { s: 'err', e: String(e && e.message || e) }; }); return id; })()`, 10000);
      const t0 = Date.now();
      for (;;) {
        const r = await P.eval(`(() => { const b = window.__feelBox[${id}]; if (b.s !== 'run') delete window.__feelBox[${id}]; return b; })()`, 10000);
        if (r.s === 'ok') return r.v;
        if (r.s === 'err') throw new Error('page: ' + r.e);
        if (Date.now() - t0 > ms) throw new Error('timed out after ' + ms / 1000 + ' s: ' + expr.slice(0, 80));
        await sleep(r.s === 'run' ? 100 : 0);
      }
    };
    const setup = noSetup ? null : await ev('FEEL.setup()', 120000);
    /** a real key event, as a keyboard sends it */
    const key = async (type, code, keyName) => {
      await P.send('Input.dispatchKeyEvent', { type, code, key: keyName, windowsVirtualKeyCode: VK[code] || 0 });
    };
    /** lay the game out for another of the adapter's views (p, l, d), as the media kit does */
    const toView = async (v) => {
      const [vw, vh, vd] = adapter.views[v];
      await P.viewport(vw, vh, vd);
      await P.eval(`MEDIA_ADAPTER.layout(${JSON.stringify(v)}); 0`);
    };
    return { P, session, setup, eval: ev, key, view: toView, close, errors };
  } catch (e) {
    await close();
    throw e;
  }
}
const VK = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68, ShiftLeft: 16 };
