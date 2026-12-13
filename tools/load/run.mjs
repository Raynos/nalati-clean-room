#!/usr/bin/env node
// The load test (order 3.1, V2-BUILD 7.8 and section 6 "The size of the run").
// One run: the wild herd of N horses at a full run on V1's Sky Meadow (the
// Running Ground), turned by a scripted rider (tools/load/page.js), with the
// game's own riding camera, bodies and the ?run probe's dust, for --secs
// seconds on the real clock. It measures:
//
//   - frames: every requestAnimationFrame of the page; 7.8's figure is the
//     fewest frames in any one second after the first --warm seconds (the bar
//     is 30), with the median and the 1st percentile of the per-second counts
//     and the longest frame;
//   - memory as the operating system counts the page (tools/gate/first-load.mjs's
//     way, DECISIONS 1.10a): macOS `footprint` of the page's renderer plus
//     what the GPU process grew by over a blank page that has drawn one WebGL
//     frame; the largest of readings at 60 s, half way and the end;
//   - draw calls and triangles: the engine's own counts (renderer.info over
//     the whole frame), sampled each second; the median and the largest.
//
// The phone view is proxy (section 6): headless Chromium at 402 by 874 at 2,
// touch, an iPhone's user agent, the processor slowed four times
// (Emulation.setCPUThrottlingRate), and ?tier=phone. The desktop view is 2560
// by 1440 at 1 on the desktop tier, unthrottled.
//
//   node tools/load/run.mjs --url http://127.0.0.1:26450/ --n 60 --view phone
//     [--secs 600] [--warm 60] [--session nalati-sound-1] [--cut dust,near=12]
//     (the page is opened at agent-browser's 60 fps, not its 30 default)
//     [--out <dir>] [--label <name>] [--shots] [--cpu <times slowed>]
//     [--storm] (7.4: the game's own storm forced over the rider for the whole run)
//
// Prints one line of figures and writes <out>/<label>.json. Ships nothing: it
// runs a build served from outside (a vite preview of a scratch build).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect } from '../media/cdp.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes('--' + n);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mb = (b) => (b / 1e6).toFixed(0);

const url = opt('url');
const N = Number(opt('n', '60'));
const view = opt('view', 'phone');
const SECS = Number(opt('secs', '600'));
const WARM = Number(opt('warm', '60'));
const session = opt('session', 'nalati-sound-1');
const cuts = (opt('cut', '') || '').split(',').filter(Boolean);
const label = opt('label', `${view}-${N}${cuts.length ? '-' + cuts.join('-') : ''}-${Date.now()}`);
const out = opt('out', '/private/tmp/claude-501/s/334591125334/scratchpad/load-out');
if (!url) { console.error('load: --url is needed'); process.exit(2); }
mkdirSync(out, { recursive: true });

const phone = view === 'phone';
/** the processor slowed this many times (section 6's proxy: 4 on the phone view) */
const CPU = Number(opt('cpu', phone ? '4' : '1'));
const VIEW = phone ? [402, 874, 2] : [2560, 1440, 1];
const q = [`fresh`, `tier=${phone ? 'phone' : 'desktop'}`, `run=${N}`, 'hour=11', 'freeze', 'notitle'];
for (const c of cuts) {
  if (c === 'dust') q.push('rundust=0');
  else if (c.startsWith('near=')) q.push('runnear=' + c.slice(5));
  else throw new Error('unknown cut ' + c);
}

/** pid -> bytes: macOS's phys_footprint (as tools/gate/first-load.mjs reads it) */
function footprint(pids) {
  const m = new Map();
  if (!pids.length) return m;
  const txt = execFileSync('/usr/bin/footprint', ['--noCategories', '-f', 'bytes', ...pids.flatMap((p) => ['-p', String(p)])],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 30000 });
  for (const x of txt.matchAll(/\[(\d+)\].*?Footprint:\s*(\d+)\s*B/g)) m.set(Number(x[1]), Number(x[2]));
  return m;
}

/** the browser's own DevTools socket: its processes */
async function browserSock(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = () => bad(new Error('cannot reach the browser')); });
  let id = 0;
  const wait = new Map();
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && wait.has(m.id)) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w.bad(new Error(m.error.message)) : w.ok(m.result); } };
  const send = (method, params = {}) => new Promise((ok, bad) => { const i = ++id; wait.set(i, { ok, bad }); ws.send(JSON.stringify({ id: i, method, params })); });
  return {
    async memory() {
      const { processInfo } = await send('SystemInfo.getProcessInfo');
      const r = processInfo.filter((p) => p.type === 'renderer').map((p) => p.id);
      const gp = processInfo.filter((p) => p.type === 'GPU').map((p) => p.id);
      const s = footprint([...r, ...gp]);
      return { renderer: Math.max(0, ...r.map((p) => s.get(p) ?? 0)), gpu: gp.reduce((t, p) => t + (s.get(p) ?? 0), 0) };
    },
    close() { try { ws.close(); } catch { /* gone */ } },
  };
}

const pct = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };

/**
 * The session's browser, opened at 60 frames a second. agent-browser's own config on this machine loads an init
 * script that holds every page it drives to 30 (/Users/Shared/agent-browser/fps-30.js); its README's way to 60 is
 * the fps-60 script named when the session opens. Every later agent-browser call names it too: a call without it
 * relaunches the browser at 30 (so tools/gate/probes/page.mjs, whose keep-alive drops it, is not used here).
 */
const AB_ENV = { ...process.env, AGENT_BROWSER_SESSION: session, AGENT_BROWSER_INIT_SCRIPTS: '/Users/Shared/agent-browser/fps-60.js' };
const ab = (...a) => execFileSync('agent-browser', a, { env: AB_ENV, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 60000 }).trim();

/** the game opened as tools/gate/probes/page.mjs opens it (no ?media: the real clock), in the 60 fps session */
async function openGame(gameUrl, o) {
  try { ab('close'); } catch { /* none open */ }
  ab('open', 'about:blank');
  const wsUrl = ab('get', 'cdp-url').split('\n').pop().trim();
  const P = await connect(wsUrl);
  const ping = setInterval(() => { try { ab('get', 'url'); } catch { /* next time */ } }, 30000);
  const errors = [];
  P.on((m) => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description?.split('\n')[0] || m.params.exceptionDetails?.text); });
  const [w, h, dpr] = o.view;
  if (o.phone) {
    await P.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: true, screenWidth: w, screenHeight: h });
    await P.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await P.send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', platform: 'iPhone' });
  } else await P.viewport(w, h, dpr);
  const ROOT = resolve(HERE, '../..');
  await P.initScript('window.__MEDIA_OPTS = ' + JSON.stringify({ touch: !!o.phone, fresh: false, virtualNow: true }) + ';\n' + readFileSync(join(ROOT, 'tools/media/init.js'), 'utf8'));
  if (o.before) await o.before(P, wsUrl);
  await P.open(gameUrl + '?' + o.query);
  for (let i = 0; ; i++) {
    if (await P.eval('!!(window.__game && window.__game.hud && window.__game.world && window.__game.hud.mapImage && document.readyState === "complete")', 10000).catch(() => false)) break;
    if (i > 800) throw new Error('the game did not boot' + (errors.length ? ': ' + errors[0] : ''));
    await sleep(500);
  }
  await P.eval(readFileSync(join(ROOT, 'tools/gate/probes/probe.js'), 'utf8') + '\n;0');
  /** a long page promise is started and polled, never awaited over the protocol (page.mjs's ev) */
  const ev = async (expr, ms = 120000) => {
    const id = await P.eval(`(() => { const id = (window.__prN = (window.__prN || 0) + 1); const box = (window.__prBox = window.__prBox || {}); box[id] = { s: 'run' }; Promise.resolve().then(() => ${expr}).then((v) => { box[id] = { s: 'ok', v }; }, (e) => { box[id] = { s: 'err', e: String(e && e.stack || e) }; }); return id; })()`, 10000);
    const t1 = Date.now();
    for (;;) {
      const r = await P.eval(`(() => { const b = window.__prBox[${id}]; if (b.s !== 'run') delete window.__prBox[${id}]; return b; })()`, 10000);
      if (r.s === 'ok') return r.v;
      if (r.s === 'err') throw new Error('page: ' + r.e.split('\n').slice(0, 3).join(' | '));
      if (Date.now() - t1 > ms) throw new Error('timed out: ' + expr.slice(0, 60));
      await sleep(40);
    }
  };
  const close = async () => { clearInterval(ping); try { P.close(); } catch { /* gone */ } try { ab('close'); } catch { /* closed */ } };
  return { P, ev, errors, close };
}

async function main() {
  let sock = null, gpuBlank = 0;
  const t0 = Date.now();
  const page = await openGame(url, {
    view: VIEW, phone, query: q.join('&'),
    before: async (P, wsUrl) => {
      sock = await browserSock(wsUrl);
      // the GPU process on the blank page, once it has drawn one WebGL frame (first-load.mjs's base)
      await P.eval(`(() => { const c = document.createElement('canvas'); c.width = c.height = 64; document.documentElement.appendChild(c);
        const gl = c.getContext('webgl2') || c.getContext('webgl'); if (gl) { gl.clearColor(0.2, 0.3, 0.4, 1); gl.clear(gl.COLOR_BUFFER_BIT); } return !!gl; })()`).catch(() => {});
      for (let i = 0; i < 3; i++) { await sleep(700); gpuBlank = Math.max(gpuBlank, (await sock.memory()).gpu); }
      if (CPU > 1) await P.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    },
  });
  const say = (s) => console.log(`load ${label} [${((Date.now() - t0) / 1000).toFixed(0)} s]: ${s}`);
  try {
    if (CPU > 1) await page.P.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    const cap = await page.P.eval('window.__agentFpsCap || 0');
    if (cap !== 60) throw new Error('the page is held to ' + cap + ' frames a second, not 60');
    say('booted; tier ' + (await page.P.eval('__game.engine.quality.name')) + ', herd ' + (await page.P.eval('__game.riding.herd.n - 1')) + ', drawn up to ' + (await page.P.eval('__game.rideViews.herd.capacity')));
    // to the saddle: tools/gate/first-load.mjs's way (the story moved to the horse by the game's own debugStep)
    await page.ev(`(async () => {
      const g = __game;
      await PROBE.toStep('mq_horse:3');
      g.steed.name = 'Aqboz'; g.logic.setBlob('horse.name', 'Aqboz'); g.logic.debugStep();
      await PROBE.start();
      g.weather.nextStorm = 1e9;
      return true; })()`, 120000);
    // on the Running Ground's open grass, 40 m from the herd, facing it, mounted (the game's own placeRider). The
    // plateau's spawn groups (two raider outriders by day) are taken out for the run, so the rider is not fought.
    const at = await page.ev(`(async () => {
      const g = __game, h = g.riding.herd, E = g.combat.enc;
      const gone = [];
      for (let i = E.groups.length - 1; i >= 0; i--) { const st = E.groups[i]; if (Math.hypot(st.g.x - 172, st.g.z + 138) < 150 && !st.g.room) { gone.push(st.g.id); E.groups.splice(i, 1); } }
      E.clear();
      const x = 150, z = -125, yaw = Math.atan2(h.cx - x, h.cz - z);
      g.riding.host.placeRider(x, z, yaw);
      await PROBE.frames(30);
      return { mounted: g.player.mounted, gallops: g.steed.gallops, x: +g.player.pos.x.toFixed(1), z: +g.player.pos.z.toFixed(1), herd: [+h.cx.toFixed(0), +h.cz.toFixed(0)], hour: +g.world.sky.hour.toFixed(1), gone }; })()`, 60000);
    say('placed: ' + JSON.stringify(at));
    if (!at.mounted) throw new Error('the rider is not mounted');
    await page.P.eval(readFileSync(join(HERE, 'page.js'), 'utf8') + '\n;0');
    await page.P.eval(`LOAD.begin({ secs: ${SECS}, storm: ${flag('storm')} })`);
    const mem = [];
    const readMem = async (at) => { const m = await sock.memory(); const r = { at, renderer: m.renderer, gpu: m.gpu, grew: Math.max(0, m.gpu - gpuBlank) }; r.page = r.renderer + r.grew; mem.push(r); say(`memory at ${at} s: ${mb(r.page)} MB (renderer ${mb(r.renderer)} + gpu grew ${mb(r.grew)})`); };
    const memAt = [WARM, Math.round(SECS / 2), SECS - 5];
    const shotAt = flag('shots') ? [WARM, Math.round(SECS / 2)] : [];
    for (;;) {
      await sleep(5000);
      const pr = await page.P.eval('LOAD.progress()', 60000);
      if (pr.t % 30 < 5) say(JSON.stringify(pr));
      while (memAt.length && pr.t >= memAt[0]) { memAt.shift(); await readMem(pr.t); }
      while (shotAt.length && pr.t >= shotAt[0]) { const s = shotAt.shift(); writeFileSync(join(out, `${label}-${s}s.jpg`), await page.P.shot(VIEW[0], VIEW[1], phone ? 1 : 0.5)); }
      if (!(await page.P.eval('LOAD.running()'))) break;
    }
    const res = await page.P.eval('LOAD.result()', 120000);
    // frames per wall-clock second, after the warm-up
    const bins = new Map();
    for (const t of res.frames) { const s = Math.floor(t / 1000); bins.set(s, (bins.get(s) || 0) + 1); }
    const per = [];
    for (let s = WARM; s < SECS; s++) per.push(bins.get(s) || 0);
    let gap = 0, gapAt = 0;
    for (let i = 1; i < res.frames.length; i++) { const d = res.frames[i] - res.frames[i - 1]; if (res.frames[i] >= WARM * 1000 && d > gap) { gap = d; gapAt = res.frames[i]; } }
    const after = res.secs.filter((r) => r[0] >= WARM);
    const dc = after.map((r) => r[1]), tri = after.map((r) => r[2]), run = after.map((r) => r[3]), near = after.map((r) => r[4]), drawn = after.map((r) => r[4] + r[5] + r[6]);
    const o = {
      label, view, cpu: CPU, n: N, cuts, secs: SECS, warm: WARM, proxy: true, at, url,
      minFps: Math.min(...per), p1Fps: pct(per, 0.01), medFps: pct(per, 0.5), secsUnder30: per.filter((x) => x < 30).length,
      longestFrameMs: +gap.toFixed(0), longestFrameAt: +(gapAt / 1000).toFixed(0),
      drawCallsMed: pct(dc, 0.5), drawCallsMax: Math.max(...dc), trianglesMed: pct(tri, 0.5), trianglesMax: Math.max(...tri),
      frameMsMed: pct(after.map((r) => r[10]), 0.5), herdMsMed: pct(after.map((r) => r[11]), 0.5), herdMsMax: Math.max(...after.map((r) => r[11])),
      runnersMed: pct(run, 0.5), drawnMed: pct(drawn, 0.5), nearMed: pct(near, 0.5), nearMax: Math.max(...near),
      memoryMax: Math.max(...mem.map((m) => m.page)), mem, gpuBlank,
      spooks: res.spooks, rescues: res.rescues, remounts: res.remounts ?? 0, runningShare: +(after.filter((r) => r[3] >= N / 3).length / Math.max(1, after.length)).toFixed(2), log: res.log, errors: page.errors.slice(0, 5), perSecond: per, samples: res.secs,
    };
    writeFileSync(join(out, label + '.json'), JSON.stringify(o));
    console.log(`load: ${label} n=${N} ${view}${cuts.length ? ' cuts ' + cuts.join(',') : ''}: fewest frames in a second ${o.minFps} (p1 ${o.p1Fps}, median ${o.medFps}, ${o.secsUnder30} s under 30), longest frame ${o.longestFrameMs} ms; draws ${o.drawCallsMed} (max ${o.drawCallsMax}), triangles ${(o.trianglesMed / 1e6).toFixed(2)} M (max ${(o.trianglesMax / 1e6).toFixed(2)} M); memory ${mb(o.memoryMax)} MB; main thread ${o.frameMsMed} ms a frame, the herd ${o.herdMsMed} ms (max ${o.herdMsMax}); running ${o.runnersMed}, drawn ${o.drawnMed}, near ${o.nearMed}; stampedes called ${o.spooks}, rescues ${o.rescues}, remounts ${o.remounts}, at a run ${Math.round(o.runningShare * 100)}% of seconds, errors ${o.errors.length}`);
  } finally {
    sock?.close();
    await page.close();
  }
}

main().catch((e) => { console.error('load: FAIL ' + (e.stack || e)); process.exit(1); });
