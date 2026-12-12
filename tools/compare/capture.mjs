#!/usr/bin/env node
// Takes one seeded capture of V1's horse at a walk (order 0.3), for the
// comparison pages. It opens a built game under the media kit's ?media mode
// (tools/media/init.js: fresh save, seeded Math.random, fixed 60 Hz clock),
// puts the walk scene (tools/compare/walk.js) and the faults
// (tools/compare/faults.js) into the page from outside, through
// window.__game, and records every simulation frame. Nothing in the game is
// changed, so it runs on untouched V1 (.control/dist).
//
//   node tools/compare/capture.mjs --out <file.mp4> [--control | --dist <dir> | --url <addr>]
//     [--cam side|three-quarter | --angle <deg>] [--dist-m 10] [--height 1.4]
//     [--fov 40] [--secs 5]
//     [--fault sink|hoof|shadow] [--size 960x540] [--fps 24] [--session <name>]
//     [--frames <dir>]   keep the 60 Hz frames there (JPEG) for checking
//     [--scene <id>]     another scene than the walk: tools/compare/scenes.js
//                        (order 0.9), e.g. compare/ride, compare/lens
//     [--view d|p]       d: a desktop page at --size (default 960x540); p: a
//                        phone, touch, at 402x874 unless --size says
//     [--hud]            keep V1's HUD (screens, play); scenes hide it otherwise
//     [--opts '<json>']  the scene's options (scenes.js names them; --hour,
//                        --angle and the rest are laid over them)
//     [--hour <h>]       the clock, frozen
//
// An --out ending .jpg or .png is a still: the scene's first frame, no clip.
//
// --angle turns the lens from side-on toward the horse's head: 0 side-on, 45
// three-quarter ahead (--cam three-quarter), 90 head-on, -45 three-quarter
// behind, 180 side-on from the other side. --height is the lens above the
// ground, in metres; --fov its vertical field of view, in degrees.
//
// The clip is H.264, muted, at --size and --fps: the 60 Hz frames, resampled
// to the nearest frame (tools/compare/README.md says why).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { serveDist } from '../gate/lens.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const src = (p) => readFileSync(join(ROOT, p), 'utf8');

/** the main checkout's .control/dist (this may be a worktree) */
export function controlDist() {
  const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: ROOT }).toString().trim();
  return join(dirname(common), '.control/dist');
}

/**
 * One capture. opts: url | dist, out (mp4), cam, distM, fov, secs, fault,
 * size [w, h], fps, session, frames (dir to keep the 60 Hz JPEGs), log.
 * Returns { out, frames, fault, steed: [{x, y, z}] first and last }.
 */
export async function capture(opts) {
  const log = opts.log || (() => {});
  const view = opts.view || 'd';
  const [w, h] = opts.size || (view === 'p' ? [402, 874] : [960, 540]);
  const still = /\.(jpe?g|png)$/i.test(opts.out);
  const fps = opts.fps || 24;
  const secs = still ? 1 / 60 : opts.secs || 5;
  let server = null;
  let url = opts.url;
  if (!url) {
    if (!opts.dist || !existsSync(join(opts.dist, 'index.html'))) throw new Error(`no built game at ${opts.dist}`);
    server = await serveDist(opts.dist);
    url = server.url;
  }
  const adapter = new Function('window', src('tools/media/adapter.js') + '\n;return window.MEDIA_ADAPTER;')({});
  // a desktop page (no touch HUD) or a phone (touch), the HUD hidden by the scene unless kept; the phone tier's quality
  const init = 'window.__MEDIA_OPTS = ' + JSON.stringify({ ...(adapter.init || {}), touch: view === 'p' }) + ';\n' + src('tools/media/init.js');
  const scene = opts.scene || 'compare/walk';
  // the walk's own defaults; another scene takes its options as given (scenes.js has its defaults)
  const base = scene === 'compare/walk' ? { cam: opts.cam || 'side', dist: opts.distM || 10, fov: opts.fov || 40 } : {};
  const given = { ...(opts.cam && scene !== 'compare/walk' ? { cam: opts.cam } : {}), ...(opts.distM !== undefined && scene !== 'compare/walk' ? { dist: opts.distM } : {}), ...(opts.fov !== undefined && scene !== 'compare/walk' ? { fov: opts.fov } : {}) };
  const walk = { ...base, ...(opts.walk || {}), ...given, fault: opts.fault || '', ...(opts.angle !== undefined ? { angle: opts.angle } : {}), ...(opts.height !== undefined ? { height: opts.height } : {}), ...(opts.hour !== undefined ? { hour: opts.hour } : {}), ...(opts.hud ? { hud: true } : {}) };
  const inject = [
    '(() => {' + src('tools/media/runner.js') + '\n})();',
    src('tools/media/adapter.js'),
    readFileSync(join(HERE, 'faults.js'), 'utf8'),
    readFileSync(join(HERE, 'walk.js'), 'utf8'),
    readFileSync(join(HERE, 'scenes.js'), 'utf8'),
    `window.COMPARE_WALK = ${JSON.stringify(walk)}; MEDIA.shots = window.COMPARE_SCENES; true;`,
  ].join('\n');
  const session = opts.session || 'nalati-media-' + process.pid;
  const q = 'media&' + adapter.query({}, view);
  const tmp = opts.frames ? resolve(opts.frames) : mkdtempSync(join(tmpdir(), 'compare-'));
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  let P = null;
  const errors = [];
  const n = Math.round(secs * 60);
  let info;
  try {
    P = await connect(await browserUrlAsync(session));
    P.on((m) => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description?.split('\n')[0] || m.params.exceptionDetails?.text); });
    await P.viewport(w, h, 1);
    await P.initScript(init);
    await P.open(url + (url.includes('?') ? '&' : '?') + q);
    await P.eval(inject);
    if (view === 'p') await P.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    const st = await P.eval(`MEDIA.start(${JSON.stringify(scene)}, ${JSON.stringify(view)}, { fast: true, real: 3 }), MEDIA.done`, 300000);
    if (st !== 'done') throw new Error('the scene did not stage: ' + String(await P.eval('MEDIA.error').catch(() => '')).split('\n')[0]);
    const where = () => P.eval('(() => { const s = window.__game.steed; return { x: +s.x.toFixed(3), y: +s.y.toFixed(3), z: +s.z.toFixed(3), speed: +s.speed.toFixed(3), gait: +s.anim.gait.toFixed(3), frame: window.__media.frame }; })()');
    const first = await where();
    const fault = await P.eval('window.__compareFault || ""');
    log(`staged at frame ${first.frame}; horse at (${first.x}, ${first.z}), ${first.speed} m/s, gait ${first.gait}${fault ? '; fault: ' + fault : ''}`);
    // every simulation frame, frozen between shots (runner.js MEDIA.step)
    for (let f = 0; f < n; f++) {
      if (!still) await P.eval('MEDIA.step(1)');
      writeFileSync(join(tmp, String(f).padStart(4, '0') + '.jpg'), await P.shot(w, h, 1, 92));
      // agent-browser closes an idle browser; the shots go over CDP, so ping it now and then
      if (f % 600 === 599) await browserUrlAsync(session);
    }
    const last = await where();
    info = { first, last, fault };
  } finally {
    try { P?.close(); } catch { /* gone */ }
    await closeSession(session);
    server?.stop();
  }
  if (errors.length) throw new Error('page error: ' + errors[0]);
  mkdirSync(dirname(resolve(opts.out)), { recursive: true });
  if (still) {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(tmp, '0000.jpg'), '-q:v', '2', resolve(opts.out)]);
    if (!opts.frames) rmSync(tmp, { recursive: true, force: true });
    log(`${opts.out}: a still at ${w}x${h}`);
    return { out: opts.out, frames: 1, ...info };
  }
  // 60 Hz frames to the clip's rate: the nearest frame to each output time
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '60', '-i', join(tmp, '%04d.jpg'),
    '-vf', `fps=${fps}:round=near,scale=${w}:${h},format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '16',
    '-g', String(fps), '-an', '-movflags', '+faststart', resolve(opts.out)]);
  if (!opts.frames) rmSync(tmp, { recursive: true, force: true });
  log(`${opts.out}: ${n} frames at 60 Hz, ${Math.round(secs * fps)} at ${fps} fps, horse (${info.first.x}, ${info.first.z}) to (${info.last.x}, ${info.last.z})`);
  return { out: opts.out, frames: n, ...info };
}

// ------------------------------------------------------------ the command

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const args = process.argv.slice(2);
  const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
  const flag = (k) => args.includes('--' + k);
  const out = opt('out');
  if (!out) { console.error('usage: capture.mjs --out <file.mp4> [--control | --dist <dir> | --url <addr>] [--cam side|three-quarter] [--fault sink|hoof|shadow]'); process.exit(2); }
  const dist = opt('dist') ? resolve(opt('dist')) : flag('control') ? controlDist() : join(ROOT, 'dist');
  const [w, h] = opt('size', opt('view') === 'p' ? '402x874' : '960x540').split('x').map(Number);
  const num = (k, d) => (opt(k) !== undefined ? Number(opt(k)) : d);
  try {
    await capture({
      url: opt('url'), dist, out, cam: opt('cam'), distM: num('dist-m'), fov: num('fov'),
      angle: opt('angle') !== undefined ? Number(opt('angle')) : undefined, height: opt('height') !== undefined ? Number(opt('height')) : undefined,
      secs: Number(opt('secs', 5)), fault: opt('fault', ''), size: [w, h], fps: Number(opt('fps', 24)),
      session: opt('session'), frames: opt('frames'), log: (s) => console.log(s),
      scene: opt('scene'), view: opt('view', 'd'), hud: flag('hud'), walk: opt('opts') ? JSON.parse(opt('opts')) : undefined,
      hour: opt('hour') !== undefined ? Number(opt('hour')) : undefined,
    });
  } catch (e) {
    console.log(`capture: FAIL ${String(e?.message || e).split('\n')[0]}`);
    process.exit(1);
  }
}
