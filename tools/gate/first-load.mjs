// The first load (docs/V2-BUILD.md 7.18, order 1.10a). One machine measures
// 7.18's four figures on the proxy phone (402 x 874 at 2, touch) over a line
// slowed to 10 megabits a second, and again on an open line; four gate checks
// judge them, one a figure (tools/gate/checks/first-load*.mjs), so that a
// figure V1 already fails does not hide a new break in another:
//
//   first-load          the title inside 5 s, and riding inside 20 s
//   first-load-bytes    the opening fetches under 25 MB, and no load holds the
//                       game for more than 0.25 s once playing
//   first-load-memory   page memory under 1,200 MB (Jake, 2026-12-13)
//   first-load-return   a minute in the background returns to play, and a
//                       lost drawing context is rebuilt without a reload
//
// The four share one measurement, made by whichever runs first and kept for
// the others (one gate, one build, one measurement). Budgets are judged on
// the slowed line; the open line is reported beside them. The slowed line is
// loaded three times (LOADS), and the title, riding and memory are judged on
// the median of the three, each reading printed: on clean builds of one
// commit riding memory read 1108 to 1225 MB and the title 4.8 to 6.2 s, by
// when V8 ran its full collection, so one reading passed or failed on noise.
// No collection is forced: the peak is what kills a phone's tab. The bytes,
// the stalls, the background and the lost context are read on the first; the
// other two loads run while the first is stopped in its minute in the
// background, each on a browser of its own, so the three cost no more time.
//
// How each figure is read, all from outside the game (nothing is added to it):
//
// - The line: Network.emulateNetworkConditions on the page and on every worker
//   it starts, 10 Mbit/s down (1,250,000 bytes a second) and up, 40 ms more
//   on each request, the cache and any service worker bypassed: a first visit.
//   A fresh save (V1's ?fresh), no ?media: the real clock and the real load.
// - Times are the page's own clock (performance.now, zero at navigation).
//   "The title" is the first frame on which the game's title card is up
//   (__game.front.open === 'title') with the game drawn behind it. The machine
//   then taps the card's ride button (a real mouse event at its centre), as a
//   player would at once. "Riding" is the first frame on which the rider is
//   mounted and in control (no card, no talk, input not held). The opening's
//   path to the saddle is the game's own: V1's horse comes after ten minutes of
//   chapter one, so the machine moves the story on by the game's own
//   logic.debugStep to the horse, leads him beside the rider and presses E. A
//   bot cannot play ten minutes in twenty seconds; what is timed is the load,
//   not the play. V2's opening puts the rider on Marat's mare in the first
//   minute; the order that lands it changes `toSaddle` below to its own path.
// - Bytes: the bytes on the wire (Network encodedDataLength, every request of
//   the page and its workers) from navigation until five seconds of riding
//   (W held) after the rider is first in the saddle. MB is 10^6 bytes.
// - A load holding the game: once playing (from the tap on the title), every
//   gap between two frames (requestAnimationFrame) over 50 ms is kept. A gap
//   is tied to a load if a fetch finished inside it or in the 100 ms before it
//   began (its body is then parsed or decoded on the main thread), or an image
//   or sound decode (createImageBitmap, img.decode, decodeAudioData) was in
//   flight across it. The longest tied gap is the figure; the longest gap of
//   any kind is reported beside it, since a busy shared machine also drops
//   frames that no load caused.
// - Memory: the operating system's own figure for the page, taken because a
//   phone kills a tab on its whole footprint, not on its script heap. On macOS
//   `footprint` (phys_footprint, what iOS's memory limit counts) of the page's
//   renderer process, plus what the GPU process grew by over its size on the
//   blank page before the game was opened, once that page has drawn one
//   WebGL frame (in the machine's own browser it
//   serves only this page, and the growth is the game's textures, buffers and
//   drawing surfaces; what it holds for any page at all is not the game's);
//   elsewhere the resident size from `ps`. The renderer is the browser's renderer process
//   with the largest footprint (SystemInfo.getProcessInfo lists them; this
//   session's browser has one page). The largest of three readings: at the
//   title, after five seconds of riding, and after the drawing context is
//   rebuilt. performance.memory's script heap is reported beside it: it leaves
//   out textures, buffers and the DOM, so it is not the figure.
// - The background: headless Chrome has no hidden tab to switch to (a second
//   tab and a minimised window both leave the page visible), and a lifecycle
//   freeze is refused for a visible page. So the page is told it is hidden
//   from outside (document.visibilityState and .hidden read "hidden", and
//   visibilitychange fires, as on a phone put away), then its main thread is
//   stopped for 60 s by the debugger (no frame, timer or script runs, as in a
//   frozen tab), then let go and told it is visible again. It has returned to
//   play when the page has not reloaded, frames run, a tap on the panel the
//   game put up closes it (V1's pause, "Ride on"; Escape where there is no
//   button), the rider is in control, and W held for
//   2 s moves him a metre or more, with no page error since it was hidden.
// - The drawing context: WEBGL_lose_context's loseContext on the game's
//   canvas, a second, then restoreContext. Rebuilt when the context is back,
//   the game draws on it again, frames run, the picture is not blank (a
//   screenshot's brightness varies across it), the page has not reloaded,
//   and no page error was thrown.
//
// Breaks put in from outside, to show the checks fail (FIRST_LOAD_BREAK, a
// list): `bytes` fetches 30 MB more from a side server as the page starts,
// and holds the game's frames until it lands (the opening needs it);
// `stall` holds the main thread 0.5 s when a fetch made once riding arrives.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { createServer as netServer } from 'node:net';
import { browserUrlAsync } from '../media/cdp.mjs';
import { openGame, sessionName, VIEWS } from './probes/page.mjs';

export const BUDGET = { title: 5000, riding: 20000, bytes: 25e6, stall: 250, memory: 1200e6 };
const LINE = { latency: 40, down: 1.25e6, up: 1.25e6 };
const BG_SECS = 60;
const RIDE_SECS = 5;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------ figures as words

export const mb = (b) => (b == null ? '?' : (b / 1e6).toFixed(1) + ' MB');
export const sec = (ms) => (ms == null ? 'never' : (ms / 1000).toFixed(1) + ' s');
const msx = (ms) => (ms == null ? '?' : Math.round(ms) + ' ms');

// ------------------------------------------------------------ the page side

// Put in before the game's own scripts: frames, draws, decodes and the moments
// the title, control and the saddle are first seen.
const WATCH = `(() => {
  const F = (window.__fl = { mark: Math.random(), frameN: 0, draws: 0, gameDraws: 0, firstDraw: null, title: null, control: null, riding: null,
    tapped: null, skip: null, saddled: null, gaps: [], decodes: [], gls: [] });
  try { performance.setResourceTimingBufferSize(10000); } catch (e) { /* old */ }
  const gameCanvas = () => {
    let best = null;
    for (const g of F.gls) if (!best || g.canvas.width * g.canvas.height > best.canvas.width * best.canvas.height) best = g;
    return best;
  };
  F.gameGl = () => gameCanvas() && gameCanvas().gl;
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...a) {
    const c = gc.call(this, type, ...a);
    if (c && /webgl/.test(type) && !F.gls.some((g) => g.gl === c)) F.gls.push({ canvas: this, gl: c });
    return c;
  };
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue;
    for (const fn of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) {
      const f = C.prototype[fn];
      if (!f) continue;
      C.prototype[fn] = function (...a) {
        F.draws++;
        if (F.firstDraw === null) F.firstDraw = performance.now();
        const g = gameCanvas();
        if (g && g.gl === this) F.gameDraws++;
        return f.apply(this, a);
      };
    }
  }
  const timed = (obj, fn) => {
    const f = obj && obj[fn];
    if (!f) return;
    obj[fn] = function (...a) {
      const d = [performance.now(), null, fn];
      F.decodes.push(d);
      const p = f.apply(this, a);
      if (p && p.then) p.then(() => { d[1] = performance.now(); }, () => { d[1] = performance.now(); });
      else d[1] = performance.now();
      return p;
    };
  };
  timed(window, 'createImageBitmap');
  timed(window.HTMLImageElement && HTMLImageElement.prototype, 'decode');
  timed(window.BaseAudioContext && BaseAudioContext.prototype, 'decodeAudioData');
  const raf = window.requestAnimationFrame.bind(window);
  const G = () => window.__game;
  const inControl = (g) => g.front && g.front.open === '' && !(g.input && g.input.blocked) && !(g.director && g.director.dialogue)
    && !(g.menus && g.menus.open) && !(g.player && g.player.alive === false);
  let last = null;
  function tick(t) {
    if (last !== null && t - last > 50) F.gaps.push([last, t]);
    last = t;
    F.frameN++;
    const g = G();
    if (g) {
      try {
        if (F.title === null && g.front && g.front.open === 'title' && F.draws > 0) F.title = t;
        if (F.title !== null && F.control === null && inControl(g)) F.control = t;
        if (F.control !== null && F.riding === null && g.player && g.player.mounted && inControl(g)) F.riding = t;
      } catch (e) { /* the game is still being built */ }
    }
    raf(tick);
  }
  raf(tick);
  F.inControl = () => !!G() && inControl(G());
  /** the centre of the title card's ride button, in CSS pixels */
  F.rideButton = () => {
    const b = document.querySelector('.fr-title.on button[data-a=ride]') || document.querySelector('.fr-title.on button');
    if (!b) return null;
    const r = b.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  /** the opening's path to the saddle (V1: the story moved on to the horse by the game's own debugStep, and the
   *  horse led beside the rider; the node side then presses E) */
  F.toSaddle = async () => {
    const g = G();
    F.skip = performance.now();
    await PROBE.toStep('mq_horse:3');
    // the stallion named (the media adapter's way) and the step done, so no naming panel waits
    g.steed.name = 'Aqboz';
    g.logic.setBlob('horse.name', 'Aqboz');
    g.logic.debugStep();
    await PROBE.start();
    const p = g.player, s = g.steed;
    s.x = p.pos.x + Math.cos(p.yaw) * 1.6; s.z = p.pos.z - Math.sin(p.yaw) * 1.6;
    s.y = g.world.ground(s.x, s.z); s.speed = 0; s.visible = true;
    await PROBE.frames(3);
    F.saddled = performance.now();
    return { canRide: p.canRide, horse: +Math.hypot(s.x - p.pos.x, s.z - p.pos.z).toFixed(1), panel: (g.menus && g.menus.open) || '' };
  };
  /** the centre of the button that closes the panel the game put up (V1's pause: "Ride on"), as a thumb would tap it */
  F.resumeButton = () => {
    const vis = (b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(b).visibility !== 'hidden' ? r : null; };
    const all = [...document.querySelectorAll('button')].filter(vis);
    const b = all.find((x) => /^(ride on|resume|continue|play)$/i.test((x.innerText || '').trim())) || all.find((x) => x.dataset.a === 'close');
    if (!b) return null;
    const r = vis(b);
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, text: (b.innerText || b.dataset.a || '').trim() };
  };
  F.where = () => { const p = G().player.pos; return [p.x, p.z]; };
  /** brightness mean and spread of a screenshot (a data URL), read through an image */
  F.picture = (src) => new Promise((ok, bad) => {
    const img = new Image();
    img.onload = () => {
      const w = 64, h = Math.max(1, Math.round(64 * img.height / img.width));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h);
      const d = x.getImageData(0, 0, w, h).data;
      let s = 0, s2 = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) { const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; s += l; s2 += l * l; n++; }
      const m = s / n;
      ok({ mean: +m.toFixed(1), sd: +Math.sqrt(Math.max(0, s2 / n - m * m)).toFixed(1) });
    };
    img.onerror = () => bad(new Error('the screenshot did not decode'));
    img.src = src;
  });
})();`;

// The breaks, put in from outside to show a check failing.
const BREAK_BYTES = (url) => `(() => {
  // 30 MB more that the opening needs: fetched from a side server as the page starts, and the game's frames held
  // until it has landed (as a model or a sound the first frame waits for)
  const raf = window.requestAnimationFrame.bind(window);
  let held = [];
  window.requestAnimationFrame = (cb) => { if (held) { held.push(cb); return 0; } return raf(cb); };
  const go = () => { const h = held; held = null; for (const cb of h) raf(cb); };
  fetch(${JSON.stringify(url)}, { cache: 'no-store' }).then((r) => r.arrayBuffer()).then((b) => { window.__flBreakBytes = b.byteLength; go(); }, go);
})();`;
const BREAK_STALL = `(() => {
  // once riding, a fetch whose arrival holds the main thread 0.5 s (a body decoded in one go)
  const iv = setInterval(() => {
    if (!window.__fl || window.__fl.riding === null) return;
    clearInterval(iv);
    fetch(location.origin + '/?first-load-stall=' + Date.now(), { cache: 'no-store' }).then((r) => r.text()).then(() => {
      const t = performance.now();
      while (performance.now() - t < 500) { /* held */ }
    });
  }, 50);
})();`;

// ------------------------------------------------------------ the browser side

/** A free port above 26184. */
async function freePort(from = 26185) {
  for (let p = from; p < from + 400; p++) {
    const ok = await new Promise((done) => {
      const s = netServer();
      s.once('error', () => done(false));
      s.listen(p, '127.0.0.1', () => s.close(() => done(true)));
    });
    if (ok) return p;
  }
  throw new Error('no free port above ' + from);
}

/** The side server for the bytes break: GET /blob answers 30 MB that will not compress. */
async function sideServer() {
  const body = randomBytes(30e6);
  const port = await freePort(26300);
  const srv = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': body.length, 'access-control-allow-origin': '*', 'cache-control': 'no-store' });
    res.end(body);
  });
  await new Promise((ok) => srv.listen(port, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${port}/blob`, stop: () => new Promise((ok) => srv.close(() => ok())) };
}

/**
 * The machine's own DevTools connection to the session's browser: the network
 * line and its bytes (the page and every worker it starts), the debugger's
 * stop, and the browser's processes. The game page itself is driven by
 * tools/gate/probes/page.mjs.
 */
async function monitor(session, { slow }) {
  const ws = new WebSocket(await browserUrlAsync(session));
  await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = () => bad(new Error('cannot reach the browser')); });
  let id = 0;
  const wait = new Map();
  const handlers = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && wait.has(m.id)) {
      const w = wait.get(m.id); wait.delete(m.id);
      if (m.error) w.bad(new Error(w.method + ': ' + m.error.message)); else w.ok(m.result);
    } else if (m.method) for (const h of [...handlers]) h(m);
  };
  ws.onclose = () => { for (const w of wait.values()) w.bad(new Error('browser connection closed')); wait.clear(); };
  const send = (method, params = {}, sessionId) => new Promise((ok, bad) => {
    if (ws.readyState !== 1) { bad(new Error('browser connection closed')); return; }
    const i = ++id;
    wait.set(i, { ok, bad, method });
    ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
  const { targetInfos } = await send('Target.getTargets');
  // the page tools/media/cdp.mjs's connect() drives: the same choice
  const page = targetInfos.find((t) => t.type === 'page' && !t.url.startsWith('chrome')) || targetInfos.find((t) => t.type === 'page');
  const { sessionId: pageSid } = await send('Target.attachToTarget', { targetId: page.targetId, flatten: true });

  const reqs = new Map(); // `${sid}|${requestId}` -> { url, data, done, t }
  const req = (sid, rid) => {
    const k = sid + '|' + rid;
    if (!reqs.has(k)) reqs.set(k, { url: '', data: 0, done: null });
    return reqs.get(k);
  };
  const sids = new Set([pageSid]);
  handlers.push((m) => {
    if (!sids.has(m.sessionId)) return;
    const p = m.params;
    if (m.method === 'Network.requestWillBeSent') req(m.sessionId, p.requestId).url = p.request.url;
    else if (m.method === 'Network.dataReceived') req(m.sessionId, p.requestId).data += p.encodedDataLength || 0;
    else if (m.method === 'Network.loadingFinished') req(m.sessionId, p.requestId).done = p.encodedDataLength;
  });
  const setup = async (sid) => {
    await send('Network.enable', {}, sid);
    await send('Network.setCacheDisabled', { cacheDisabled: true }, sid);
    if (slow) {
      await send('Network.emulateNetworkConditions', { offline: false, latency: LINE.latency, downloadThroughput: LINE.down, uploadThroughput: LINE.up }, sid);
    }
  };
  handlers.push((m) => {
    if (m.method !== 'Target.attachedToTarget' || !sids.has(m.sessionId)) return;
    const sid = m.params.sessionId;
    sids.add(sid);
    setup(sid).catch(() => {}).finally(() => send('Runtime.runIfWaitingForDebugger', {}, sid).catch(() => {}));
  });
  await setup(pageSid);
  await send('Network.setBypassServiceWorker', { bypass: true }, pageSid).catch(() => {});
  await send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, pageSid);
  const processMemory = async () => {
    const { processInfo } = await send('SystemInfo.getProcessInfo');
    const renderers = processInfo.filter((p) => p.type === 'renderer').map((p) => p.id);
    const gpus = processInfo.filter((p) => p.type === 'GPU').map((p) => p.id);
    const sizes = osMemory([...renderers, ...gpus]);
    const renderer = Math.max(0, ...renderers.map((pid) => sizes.get(pid) ?? 0));
    const gpu = gpus.reduce((t, pid) => t + (sizes.get(pid) ?? 0), 0);
    return { renderer, gpu, how: sizes.how };
  };
  // the GPU process before the page is opened (a blank page): what it holds for any page is not the game's
  // The GPU process starts its drawing stack lazily, so the blank page first draws one small WebGL frame (else the
  // stack itself would be counted as the game's); then the largest of three readings 0.7 s apart, which counts
  // less as the game's.
  await send('Runtime.evaluate', { expression: `(() => { const c = document.createElement('canvas'); c.width = c.height = 64;
    document.documentElement.appendChild(c); const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (gl) { gl.clearColor(0.2, 0.3, 0.4, 1); gl.clear(gl.COLOR_BUFFER_BIT); } return !!gl; })()` }, pageSid).catch(() => {});
  let gpuBlank = 0;
  for (let i = 0; i < 3; i++) { await sleep(700); gpuBlank = Math.max(gpuBlank, (await processMemory()).gpu); }

  return {
    /** bytes on the wire so far, and the largest requests */
    bytes() {
      let total = 0;
      const list = [];
      for (const r of reqs.values()) {
        const b = Math.max(r.done ?? 0, r.data);
        total += b;
        list.push([b, r.url.replace(/^https?:\/\/[^/]+/, '').slice(0, 60)]);
      }
      list.sort((a, b) => b[0] - a[0]);
      return { total, requests: reqs.size, top: list.slice(0, 3) };
    },
    /** stop the page's main thread for ms (the debugger's pause), and for as long as `during` runs, then let it go */
    async hold(ms, during) {
      await send('Debugger.enable', {}, pageSid);
      const paused = new Promise((ok, bad) => {
        const t = setTimeout(() => bad(new Error('the page did not stop')), 15000);
        const h = (m) => { if (m.method === 'Debugger.paused' && m.sessionId === pageSid) { clearTimeout(t); handlers.splice(handlers.indexOf(h), 1); ok(); } };
        handlers.push(h);
      });
      await send('Debugger.pause', {}, pageSid);
      await paused;
      const t0 = Date.now();
      await Promise.all([sleep(ms), during?.()]);
      await send('Debugger.resume', {}, pageSid);
      await send('Debugger.disable', {}, pageSid);
      return Date.now() - t0;
    },
    /** the page's renderer and the whole GPU process as the operating system counts them: { renderer, gpu, how } */
    memory: processMemory,
    /** the GPU process on the blank page before the game */
    gpuBlank,
    close() { try { ws.close(); } catch { /* gone */ } },
  };
}

/** pid -> bytes: macOS's phys_footprint by `footprint`, elsewhere the resident size by `ps` */
function osMemory(pids) {
  const out = new Map();
  if (!pids.length) return out;
  if (process.platform === 'darwin' && existsSync('/usr/bin/footprint')) {
    try {
      const txt = execFileSync('/usr/bin/footprint', ['--noCategories', '-f', 'bytes', ...pids.flatMap((p) => ['-p', String(p)])],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 30000 });
      for (const m of txt.matchAll(/\[(\d+)\].*?Footprint:\s*(\d+)\s*B/g)) out.set(Number(m[1]), Number(m[2]));
      if (out.size) { out.how = 'footprint'; return out; }
    } catch { /* fall back */ }
  }
  try {
    const txt = execFileSync('ps', ['-o', 'pid=,rss=', '-p', pids.join(',')], { encoding: 'utf8' });
    for (const l of txt.trim().split('\n')) { const [pid, rss] = l.trim().split(/\s+/).map(Number); out.set(pid, rss * 1024); }
  } catch { /* none */ }
  out.how = 'ps rss';
  return out;
}

// ------------------------------------------------------------ one load

/** wait for a page expression to be true, polling; false when ms run out */
async function until(page, expr, ms) {
  const t0 = Date.now();
  for (;;) {
    if (await page.P.eval(expr, 10000).catch(() => false)) return true;
    if (Date.now() - t0 > ms) return false;
    await sleep(50);
  }
}

async function tap(page, at) {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.P.send('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, button: 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: 1 });
  }
}

/**
 * One first load on a fresh browser. slow: over the 10 Mbit/s line. full: also
 * the minute in the background and the lost context; `during` runs while the
 * page is stopped in the background (the page is held until it ends). nth: the
 * load's number on its line (its own browser). Returns the readings.
 */
async function load(url, { slow, full, breaks, log, during, nth = 1 }) {
  const tag = (slow ? 'slow' : 'open') + (nth > 1 ? ' ' + nth : '');
  const say = (s) => log?.(`${tag}: ${s}`);
  const side = breaks.includes('bytes') ? await sideServer() : null;
  let mon = null;
  // FIRST_LOAD_SESSION names the session by hand (a run outside the gate)
  const session = (process.env.FIRST_LOAD_SESSION || sessionName('first-load-' + (slow ? 'slow' : 'open'))) + (nth > 1 ? '-' + nth : '');
  const page = await openGame(url, {
    session, view: VIEWS.p, media: false, query: 'fresh', ready: 'true',
    pre: WATCH + (side ? '\n' + BREAK_BYTES(side.url) : '') + (breaks.includes('stall') ? '\n' + BREAK_STALL : ''),
    before: async () => { mon = await monitor(session, { slow }); },
  });
  const o = { line: slow ? '10 Mbit/s' : 'open', title: null, control: null, riding: null };
  try {
    const memory = [];
    const readMem = async (at) => {
      const m = await mon.memory();
      const heap = await page.P.eval('performance.memory ? performance.memory.usedJSHeapSize : null').catch(() => null);
      memory.push({ at, ...m, heap });
      say(`memory at ${at}: renderer ${mb(m.renderer)}, gpu process ${mb(m.gpu)} (${m.how}), script heap ${mb(heap)}`);
    };
    // the title
    if (!(await until(page, '__fl.title !== null', 60000))) throw Object.assign(new Error('no title in 60 s'), { o });
    o.title = await page.P.eval('__fl.title');
    say(`title at ${sec(o.title)}`);
    await readMem('title');
    // tap it, as a player would at once
    for (let i = 0; i < 30 && !(await page.P.eval('__fl.control !== null')); i++) {
      const at = await page.P.eval('__fl.rideButton()');
      if (at) { if (i === 0) await page.P.eval('__fl.tapped = performance.now()'); await tap(page, at); }
      await until(page, '__fl.control !== null', 1000);
    }
    o.control = await page.P.eval('__fl.control');
    o.tapped = await page.P.eval('__fl.tapped');
    if (o.control === null) throw Object.assign(new Error('the title would not let the rider go'), { o });
    say(`in control at ${sec(o.control)} (tapped at ${sec(o.tapped)})`);
    // to the saddle
    say('saddle: ' + JSON.stringify(await page.ev('__fl.toSaddle()', 30000)));
    for (let i = 0; i < 20 && !(await page.P.eval('__fl.riding !== null')); i++) {
      await page.key('KeyE');
      await until(page, '__fl.riding !== null', 1000);
    }
    o.riding = await page.P.eval('__fl.riding');
    say(`riding at ${sec(o.riding)}`);
    // five seconds of riding, W held
    const from = await page.P.eval('__fl.where()');
    await page.key('KeyW', 'down');
    await sleep(RIDE_SECS * 1000);
    await page.key('KeyW', 'up');
    const to = await page.P.eval('__fl.where()');
    o.rode = +Math.hypot(to[0] - from[0], to[1] - from[1]).toFixed(1);
    // what the opening fetched, and what held it
    const b = mon.bytes();
    o.bytes = b.total;
    o.requests = b.requests;
    o.top = b.top;
    const end = await page.P.eval('performance.now()');
    const seen = await page.P.eval(`({ gaps: __fl.gaps, decodes: __fl.decodes, skip: [__fl.skip, __fl.saddled],
      loads: performance.getEntriesByType('resource').map((r) => [r.startTime, r.responseEnd, r.name.replace(location.origin, '').slice(0, 60)]) })`);
    Object.assign(o, stalls(seen, o.tapped ?? o.control, end));
    say('gaps over 100 ms once playing: ' + JSON.stringify(seen.gaps.filter(([a, b]) => b - a > 100 && b >= (o.tapped ?? o.control)).map(([a, b]) => [Math.round(a), Math.round(b - a)]))
      + '; skip ' + JSON.stringify(seen.skip.map(Math.round)) + '; loads after the tap ' + JSON.stringify(seen.loads.filter(([, re]) => re >= (o.tapped ?? o.control)).map(([st, re, n]) => [Math.round(st), Math.round(re), n])));
    say(`rode ${o.rode} m; bytes ${mb(o.bytes)} in ${o.requests} requests, largest ${JSON.stringify(o.top)}; load stall ${msx(o.stall)}${o.stallBy ? ' by ' + o.stallBy : ''}, longest gap ${msx(o.gap)} over ${sec(end - (o.tapped ?? o.control))} of play`);
    await readMem('riding');
    if (full) {
      o.background = await background(page, mon, say, during);
      o.context = await lostContext(page, say);
      await readMem('rebuilt');
    }
    // what the GPU process grew by over its size on the blank page before the game. (Its size on a blank page
    // after the game is no base: it keeps 300 MB or so of what the game freed.)
    const base = mon.gpuBlank;
    say(`gpu process on the blank page before: ${mb(base)}`);
    for (const m of memory) { m.gpuBlank = base; m.gpuGrew = Math.max(0, m.gpu - base); m.bytes = m.renderer + m.gpuGrew; }
    const top = memory.reduce((a, m) => (m.bytes > a.bytes ? m : a), memory[0]);
    o.memory = top.bytes;
    o.memoryAt = top.at;
    o.memoryHow = top.how;
    o.renderer = top.renderer;
    o.gpu = top.gpuGrew;
    o.gpuBlank = top.gpuBlank;
    o.heap = Math.max(...memory.map((m) => m.heap ?? 0)) || null;
    return o;
  } catch (e) {
    e.o = e.o || o;
    throw e;
  } finally {
    mon?.close();
    await page.close();
    await side?.stop();
  }
}

/**
 * The longest frame gap tied to a load once playing (from `from` to `end`), and
 * the longest of any kind. Gaps over `skip` ([start, end], the machine's own
 * jump through the story to the saddle, and 100 ms after) are not the game's.
 */
export function stalls({ gaps, decodes, loads, skip }, from, end) {
  let stall = 0, stallBy = null, gap = 0, tied = 0;
  const [s0, s1] = skip && skip[0] != null ? [skip[0], (skip[1] ?? end) + 100] : [Infinity, -Infinity];
  for (const [a, b] of gaps) {
    if (b < from || a > end) continue;
    if (a < s1 && b > s0) continue;
    const d = b - a;
    gap = Math.max(gap, d);
    const fetch = loads.find(([, re]) => re >= a - 100 && re <= b);
    const dec = decodes.find(([s, e]) => s <= b && (e ?? Infinity) >= a);
    if (!fetch && !dec) continue;
    tied++;
    if (d > stall) { stall = d; stallBy = fetch ? 'fetch ' + fetch[2] : 'decode ' + dec[2]; }
  }
  return { stall: Math.round(stall), stallBy, gap: Math.round(gap), tiedGaps: tied };
}

/** A minute in the background: told hidden, stopped 60 s, let go, told visible; then back to play. */
async function background(page, mon, say, during) {
  const r = { ok: false, held: null, why: '' };
  const errs = page.errors.length;
  await page.P.eval(`(() => {
    window.__flBg = { mark: __fl.mark, origin: performance.timeOrigin, frames: __fl.frameN };
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  })(); 0`);
  r.held = await mon.hold(BG_SECS * 1000, during);
  await page.P.eval(`(() => {
    delete document.visibilityState; delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  })(); 0`);
  const f0 = await page.P.eval('__fl.frameN');
  await sleep(1000);
  const panel = await page.P.eval('__game.menus && __game.menus.open || __game.front.open || ""');
  // back to play as a thumb would: tap the panel's own button (V1's Escape closes the pause panel and its own
  // key handler opens it again), or Escape where there is no button
  for (let i = 0; i < 3 && !(await page.P.eval('__fl.inControl()')); i++) {
    const at = await page.P.eval('__fl.resumeButton()');
    if (at) { r.tapped = at.text; await tap(page, at); } else await page.key('Escape');
    await until(page, '__fl.inControl()', 1500);
  }
  const from = await page.P.eval('__fl.where()');
  await page.key('KeyW', 'down');
  await sleep(2000);
  await page.key('KeyW', 'up');
  const to = await page.P.eval('__fl.where()');
  const after = await page.P.eval(`({ same: window.__flBg && __flBg.mark === __fl.mark && __flBg.origin === performance.timeOrigin,
    frames: __fl.frameN, control: __fl.inControl(), visible: document.visibilityState })`);
  r.frames = after.frames - f0;
  r.moved = +Math.hypot(to[0] - from[0], to[1] - from[1]).toFixed(1);
  r.reloaded = !after.same;
  r.control = after.control;
  r.panel = panel;
  r.errors = page.errors.slice(errs);
  const why = [];
  if (r.reloaded) why.push('the page reloaded');
  if (r.frames < 10) why.push(`${r.frames} frames in 3 s after`);
  if (!r.control) why.push('the rider is not in control');
  if (r.moved < 1) why.push(`W held 2 s moved ${r.moved} m`);
  if (r.errors.length) why.push('page error: ' + r.errors[0]);
  r.ok = why.length === 0;
  r.why = why.join('; ');
  say(`background: held ${sec(r.held)}; ${JSON.stringify(r)}`);
  return r;
}

/** A lost drawing context, and whether the game rebuilds it without a reload. */
async function lostContext(page, say) {
  const errs = page.errors.length;
  const r = await page.ev(`(async () => {
    const gl = __fl.gameGl();
    if (!gl) return { why: 'no drawing context found' };
    const ext = gl.getExtension('WEBGL_lose_context');
    if (!ext) return { why: 'no WEBGL_lose_context' };
    const cv = gl.canvas, mark = __fl.mark, origin = performance.timeOrigin;
    const ev = { lost: false, restored: false };
    cv.addEventListener('webglcontextlost', () => { ev.lost = true; }, { once: true });
    cv.addEventListener('webglcontextrestored', () => { ev.restored = true; }, { once: true });
    ext.loseContext();
    await new Promise((ok) => setTimeout(ok, 1000));
    const lostNow = gl.isContextLost();
    ext.restoreContext();
    for (let i = 0; i < 100 && !ev.restored; i++) await new Promise((ok) => setTimeout(ok, 50));
    const d0 = __fl.gameDraws, f0 = __fl.frameN;
    await new Promise((ok) => setTimeout(ok, 2000));
    return { lost: ev.lost && lostNow, restored: ev.restored, back: !gl.isContextLost(), draws: __fl.gameDraws - d0,
      frames: __fl.frameN - f0, same: mark === __fl.mark && origin === performance.timeOrigin };
  })()`, 30000).catch((e) => ({ why: String(e.message || e).slice(0, 120) }));
  if (!r.why) {
    const shot = await page.P.shot(402, 874, 0.5, 70);
    r.picture = await page.P.eval(`__fl.picture('data:image/jpeg;base64,${shot.toString('base64')}')`).catch(() => null);
  }
  r.errors = page.errors.slice(errs);
  const why = r.why ? [r.why] : [];
  if (!r.why) {
    if (!r.lost) why.push('the context was not lost');
    if (!r.restored || !r.back) why.push('the context did not come back');
    if (!(r.draws > 0)) why.push('the game did not draw on it again');
    if (!(r.frames >= 10)) why.push(`${r.frames} frames in 2 s after`);
    if (!r.same) why.push('the page reloaded');
    if (!(r.picture && r.picture.sd >= 4)) why.push(`the picture is blank (${JSON.stringify(r.picture)})`);
    if (r.errors.length) why.push('page error: ' + r.errors[0]);
  }
  r.ok = why.length === 0;
  r.why = why.join('; ');
  say(`context: ${JSON.stringify(r)}`);
  return r;
}

// ------------------------------------------------------------ the measurement

const memo = new Map();
/** loads of the slowed line: the title, riding and memory are judged on their median */
export const LOADS = 3;

/** The breaks asked for from outside: FIRST_LOAD_BREAK=bytes,stall (or ctx.breaks). */
export const breaksOf = (ctx) => String(ctx.breaks ?? process.env.FIRST_LOAD_BREAK ?? '').split(',').map((s) => s.trim()).filter(Boolean);

/**
 * Both loads, once per build and breaks: { slow, open } readings, or { error }.
 * opts.quick leaves out the open line and the minute in the background.
 */
export function measure(ctx, opts = {}) {
  const breaks = breaksOf(ctx);
  const key = `${ctx.dist}|${breaks.join(',')}|${opts.quick ? 'q' : 'f'}`;
  if (!memo.has(key)) {
    memo.set(key, (async () => {
      const url = await ctx.serve();
      const out = { breaks };
      // the title, riding and memory twice more, each on a fresh browser of its own, one after the other, while
      // the first is stopped in its minute in the background (its page's thread held, drawing nothing; held
      // until they end): the three are judged on their median, at no more time than the one took
      const more = [];
      let moreError = null;
      const during = async () => {
        for (let k = 2; k <= LOADS; k++) {
          try {
            more.push(await load(url, { slow: true, full: false, breaks, log: ctx.log, nth: k }));
          } catch (e) {
            more.push(e.o || { title: null, riding: null, memory: null });
            moreError ??= `slow line, load ${k}: ` + String(e?.message ?? e).split('\n')[0];
          }
        }
      };
      const slows = () => {
        if (more.length) out.slows = [out.slow, ...more];
        if (moreError) out.error ??= moreError;
      };
      try {
        out.slow = await load(url, { slow: true, full: !opts.quick, breaks, log: ctx.log, during: opts.quick ? null : during });
      } catch (e) {
        out.slow = e.o || null;
        out.error = 'slow line: ' + String(e?.message ?? e).split('\n')[0];
        slows();
        return out;
      }
      slows();
      if (!opts.quick) {
        try {
          out.open = await load(url, { slow: false, full: false, breaks, log: ctx.log });
        } catch (e) {
          out.open = e.o || null;
          out.error = 'open line: ' + String(e?.message ?? e).split('\n')[0];
        }
      }
      ctx.log?.('readings: ' + JSON.stringify(out));
      return out;
    })());
  }
  return memo.get(key);
}

// ------------------------------------------------------------ the judges

const opened = (o) => (o.open ? `; open line ${sec(o.open.title)}, ${sec(o.open.riding)}` : '');
/** the slowed line's loads (one in a self-test or an old reading) */
const slowsOf = (o) => (o.slows && o.slows.length ? o.slows : o.slow ? [o.slow] : []);
/** the median of the readings, a missing one (never, not read) counted as the worst */
export function median(vals) {
  const v = vals.map((x) => (x == null ? Infinity : x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
  return Number.isFinite(m) ? m : null;
}
/** each reading, in the order taken, when there is more than one */
const each = (runs, f) => (runs.length > 1 ? ` [${runs.map(f).join(', ')}]` : '');

/** figure 1: obs = { slow: { title, riding }, open?, error? } */
export function judgeTime(o) {
  const runs = slowsOf(o);
  const s = { title: median(runs.map((r) => r && r.title)), riding: median(runs.map((r) => r && r.riding)) };
  if (s.title == null) return { ok: false, line: `no title: ${o.error || 'not seen'}` };
  const bad = [];
  const of = runs.length > 1 ? 'the median ' : '';
  if (!(s.title <= BUDGET.title)) bad.push(`${of || 'the '}title at ${sec(s.title)}, over ${sec(BUDGET.title)}`);
  if (!(s.riding != null && s.riding <= BUDGET.riding)) bad.push(`${of}riding at ${sec(s.riding)}, over ${sec(BUDGET.riding)}`);
  const fig = `${runs.length > 1 ? `median of ${runs.length}: ` : ''}title ${sec(s.title)}${each(runs, (r) => sec(r && r.title))}, riding ${sec(s.riding)}${each(runs, (r) => sec(r && r.riding))} on 10 Mbit/s${opened(o)}`;
  return bad.length ? { ok: false, line: `${bad.join(' and ')} (${fig})` } : { ok: true, line: `${fig} (budget 5 s, 20 s)` };
}

/** figure 2: obs = { slow: { bytes, stall, stallBy, gap }, error? } */
export function judgeBytes(o) {
  const s = o.slow;
  if (!s || s.bytes == null) return { ok: false, line: `not measured: ${o.error || 'no riding'}` };
  const bad = [];
  if (!(s.bytes <= BUDGET.bytes)) bad.push(`the opening fetched ${mb(s.bytes)}, over 25 MB`);
  if (!(s.stall <= BUDGET.stall)) bad.push(`a load held the game ${msx(s.stall)} (${s.stallBy}), over 250 ms`);
  if (o.error && s.riding == null) bad.push(o.error);
  const fig = `${mb(s.bytes)} to the saddle, longest load stall ${msx(s.stall)}, longest frame gap ${msx(s.gap)} once playing`;
  return bad.length ? { ok: false, line: `${bad.join(' and ')} (${fig})` } : { ok: true, line: `${fig} (budget 25 MB, 250 ms)` };
}

/** figure 3: obs = { slow: { memory, heap, memoryHow }, open? } */
export function judgeMemory(o) {
  // three loads of the slowed line: their median (a load that read nothing counts as the worst), the open line
  // beside it; one load (a self-test, an old reading): the larger of it and the open line, as before
  const many = !!(o.slows && o.slows.length > 1);
  const runs = (many ? o.slows : [o.slow, o.open]).filter((r) => r && r.memory != null);
  if (!runs.length) return { ok: false, line: `not measured: ${o.error || 'no reading'}` };
  const m = many ? median(o.slows.map((r) => r && r.memory)) : null;
  if (many && m == null) return { ok: false, line: `not measured in most of ${o.slows.length} loads [${o.slows.map((r) => mb(r && r.memory)).join(', ')}]: ${o.error || 'no reading'}` };
  const top = many ? runs.find((r) => r.memory === m) : runs.reduce((a, r) => (r.memory > a.memory ? r : a));
  const fig = `page memory ${many ? `median of ${o.slows.length} ` : ''}${mb(top.memory)}${many ? ` [${o.slows.map((r) => mb(r && r.memory)).join(', ')}]` : ''} at ${top.memoryAt}`;
  const tail = many && o.open && o.open.memory != null ? `; open line ${mb(o.open.memory)}` : '';
  const figAll = `${fig} (renderer ${mb(top.renderer)} + gpu ${mb(top.gpu)} over its blank ${mb(top.gpuBlank)}, ${top.memoryHow}; script heap ${mb(top.heap)})${tail}`;
  return top.memory <= BUDGET.memory ? { ok: true, line: `${figAll} (budget ${BUDGET.memory / 1e6} MB)` } : { ok: false, line: `${figAll}, over ${BUDGET.memory / 1e6} MB` };
}

/** figure 4: obs = { slow: { background: { ok, why, held }, context: { ok, why } }, error? } */
export function judgeReturn(o) {
  const s = o.slow;
  const bg = s && s.background, cx = s && s.context;
  if (!bg || !cx) return { ok: false, line: `not measured: ${o.error || 'no background or context run'}` };
  const bad = [];
  if (!bg.ok) bad.push(`a minute in the background does not return to play: ${bg.why}`);
  if (!cx.ok) bad.push(`a lost drawing context is not rebuilt: ${cx.why}`);
  return bad.length ? { ok: false, line: bad.join('; ') }
    : { ok: true, line: `back to play after ${sec(bg.held)} hidden and stopped (W moved ${bg.moved} m), and a lost context rebuilt without a reload (${cx.draws} draws in 2 s)` };
}
