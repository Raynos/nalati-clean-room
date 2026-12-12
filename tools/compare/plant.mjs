#!/usr/bin/env node
// The fault planter (order 0.3; V2-BUILD.md section 8, "The controls"). It
// takes the same seeded capture twice from the game: once clean, and once
// with one known thing wrong, set from outside through window.__game
// (tools/compare/faults.js). Film is never altered, and neither is a picture:
// the game draws the fault itself.
//
//   node tools/compare/plant.mjs --fault sink|hoof|shadow --out <dir>
//     [--control | --dist <dir> | --url <addr>] [--cam side|three-quarter]
//     [--dist-m 10] [--fov 40] [--secs 5] [--size 960x540] [--fps 24]
//     [--repeat]   take the clean capture a second time and compare the two
//                  (the takes are repeatable when nothing differs)
//     [--walk '<json>']  scene options for tools/compare/walk.js (start, heading)
//     [--scene <id>] [--view d|p] [--hud] [--opts '<json>'] [--hour <h>]
//                  another scene (tools/compare/scenes.js), as capture.mjs
//     [--still]    the scene's first frame as a JPEG, not a clip
//
// Writes <dir>/clean.mp4, <dir>/<fault>.mp4, <dir>/diff-<fault>.png (where the
// two takes differ, the most any frame differs at each pixel, brightened) and
// <dir>/plant.json (how many frames and pixels differ, and the box round 99% of
// them, `core`, beside the box round all).
// With --repeat also <dir>/clean-2.mp4 and diff-repeat.png. Prints a line a
// comparison; exits 1 if the fault left no mark or the repeat differs (more
// than REPEAT_PIXELS in a frame).
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { capture, controlDist } from './capture.mjs';

/** the most pixels a frame of two clean takes may differ by: 0.01% of 960 x 540 */
const REPEAT_PIXELS = 52;

/** the gray pixels of every JPEG in dir, frame by frame */
function grayFrames(dir, w, h) {
  const files = readdirSync(dir).filter((f) => f.endsWith('.jpg')).sort();
  const raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-framerate', '60', '-i', join(dir, '%04d.jpg'), '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { maxBuffer: files.length * w * h + 1024 });
  const n = raw.length / (w * h);
  return Array.from({ length: n }, (_, i) => raw.subarray(i * w * h, (i + 1) * w * h));
}

/**
 * Where two takes' frames differ. A pixel differs when its gray level moves by
 * more than `tol` (JPEG at q92 of the same picture is byte-identical, so any
 * difference is the game's). Returns counts, the box, and writes a PNG of the
 * most each pixel moved, times 4.
 */
export function diffTakes(dirA, dirB, w, h, png, tol = 6) {
  const A = grayFrames(dirA, w, h);
  const B = grayFrames(dirB, w, h);
  const n = Math.min(A.length, B.length);
  const max = new Uint8Array(w * h);
  let frames = 0, pixels = 0, x0 = w, y0 = h, x1 = -1, y1 = -1, worst = 0;
  const hx = new Float64Array(w), hy = new Float64Array(h);
  const perFrame = [];
  for (let f = 0; f < n; f++) {
    const a = A[f], b = B[f];
    let c = 0;
    for (let i = 0; i < a.length; i++) {
      const d = Math.abs(a[i] - b[i]);
      if (d > max[i]) max[i] = d;
      if (d > tol) {
        c++;
        const x = i % w, y = (i / w) | 0;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        hx[x]++; hy[y]++;
      }
    }
    perFrame.push(c);
    if (c) frames++;
    pixels += c;
    if (c > worst) worst = c;
  }
  // the box round 99% of the differing pixels (the bloom spreads a changed
  // body's light a little across the frame: a few stray pixels pass tol)
  const q = (hist, lo) => {
    let acc = 0;
    const want = pixels * lo;
    if (lo < 0.5) { for (let i = 0; i < hist.length; i++) if ((acc += hist[i]) > want) return i; return hist.length - 1; }
    for (let i = hist.length - 1; i >= 0; i--) if ((acc += hist[i]) > pixels * (1 - lo)) return i;
    return 0;
  };
  const core = pixels ? [q(hx, 0.005), q(hy, 0.005), q(hx, 0.995), q(hy, 0.995)] : null;
  const img = Buffer.alloc(w * h);
  for (let i = 0; i < img.length; i++) img[i] = Math.min(255, max[i] * 4);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${w}x${h}`, '-i', '-', png], { input: img });
  return { frames: n, framesDiffering: frames, pixelsPerFrame: Math.round(pixels / Math.max(1, n)), worstFrame: worst, box: x1 < 0 ? null : [x0, y0, x1, y1], core, tol, png };
}

export async function plant(opts) {
  const log = opts.log || (() => {});
  const out = resolve(opts.out);
  mkdirSync(out, { recursive: true });
  const [w, h] = opts.size || (opts.view === 'p' ? [402, 874] : [960, 540]);
  const base = { url: opts.url, dist: opts.dist, cam: opts.cam, distM: opts.distM, fov: opts.fov, secs: opts.secs, size: [w, h], fps: opts.fps, walk: opts.walk, session: opts.session, log, scene: opts.scene, view: opts.view, hud: opts.hud, hour: opts.hour, angle: opts.angle, height: opts.height };
  const ext = opts.still ? '.jpg' : '.mp4';
  const fr = (k) => join(out, 'frames-' + k);
  const takes = [['clean', ''], [opts.fault, opts.fault]];
  if (opts.repeat) takes.push(['clean-2', '']);
  const info = {};
  // The game reports ready after a number of frames that the page's load sets
  // (one more or fewer, take to take), and everything it simulated before
  // then (the weather's gusts, which bend all the grass) is that many frames
  // on. Two takes are the same picture only when they were staged on the same
  // frame, so a take staged on another frame than the clean one is taken
  // again, up to five times.
  for (const [name, fault] of takes) {
    for (let t = 0; t < 5; t++) {
      info[name] = await capture({ ...base, fault, out: join(out, name + ext), frames: fr(name) });
      if (name === 'clean' || info[name].first.frame === info.clean.first.frame) break;
      log(`plant: ${name} staged at frame ${info[name].first.frame}, the clean take at ${info.clean.first.frame}: taken again`);
    }
    if (name !== 'clean' && info[name].first.frame !== info.clean.first.frame) throw new Error(`${name}: never staged on the clean take's frame (${info.clean.first.frame})`);
  }
  const report = { fault: opts.fault, planted: info[opts.fault].fault, cam: opts.cam, distM: opts.distM, fov: opts.fov, secs: opts.secs, at: new Date().toISOString() };
  report.diff = diffTakes(fr('clean'), fr(opts.fault), w, h, join(out, `diff-${opts.fault}.png`));
  let ok = report.diff.framesDiffering > 0;
  log(`plant: clean against ${opts.fault}: ${report.diff.framesDiffering}/${report.diff.frames} frames differ, ${report.diff.pixelsPerFrame} pixels a frame, 99% of them in the box ${JSON.stringify(report.diff.core)} (all in ${JSON.stringify(report.diff.box)})`);
  if (opts.repeat) {
    report.repeat = diffTakes(fr('clean'), fr('clean-2'), w, h, join(out, 'diff-repeat.png'));
    log(`plant: clean against clean-2: ${report.repeat.framesDiffering}/${report.repeat.frames} frames differ, at most ${report.repeat.worstFrame} pixels (allowed ${REPEAT_PIXELS})`);
    // the same take twice: no frame may differ by more than a few stray pixels
    // (seen: 6 frames in 120 with at most 4 pixels past tol, none on the horse)
    ok = ok && report.repeat.worstFrame <= REPEAT_PIXELS;
  }
  writeFileSync(join(out, 'plant.json'), JSON.stringify(report, null, 1) + '\n');
  if (!opts.keepFrames) for (const [name] of takes) rmSync(fr(name), { recursive: true, force: true });
  return { ok, report };
}

// ------------------------------------------------------------ the command

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const args = process.argv.slice(2);
  const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
  const flag = (k) => args.includes('--' + k);
  const fault = opt('fault');
  const out = opt('out');
  if (!fault || !out) { console.error('usage: plant.mjs --fault sink|hoof|shadow --out <dir> [--control | --dist <dir> | --url <addr>] [--cam side|three-quarter] [--repeat]'); process.exit(2); }
  const dist = opt('dist') ? resolve(opt('dist')) : flag('control') ? controlDist() : join(process.cwd(), 'dist');
  const [w, h] = opt('size', opt('view') === 'p' ? '402x874' : '960x540').split('x').map(Number);
  const scene = opt('scene');
  const walkScene = !scene || scene === 'compare/walk';
  const num = (k, d) => (opt(k) !== undefined ? Number(opt(k)) : d);
  try {
    const { ok, report } = await plant({
      url: opt('url'), dist, out, fault, cam: opt('cam', walkScene ? 'side' : undefined), distM: num('dist-m', walkScene ? 10 : undefined), fov: num('fov', walkScene ? 40 : undefined),
      secs: Number(opt('secs', 5)), size: [w, h], fps: Number(opt('fps', 24)), walk: opt('opts') || opt('walk') ? JSON.parse(opt('opts') || opt('walk')) : undefined,
      scene, view: opt('view', 'd'), hud: flag('hud'), hour: num('hour'), angle: num('angle'), height: num('height'), still: flag('still'),
      repeat: flag('repeat'), keepFrames: flag('keep-frames'), session: opt('session'), log: (s) => console.log(s),
    });
    console.log(`plant: ${ok ? 'PASS' : 'FAIL'} ${report.planted}; see ${join(resolve(out), 'plant.json')}`);
    process.exit(ok ? 0 : 1);
  } catch (e) {
    console.log(`plant: FAIL ${String(e?.message || e).split('\n')[0]}`);
    process.exit(1);
  }
}
