#!/usr/bin/env node
// The bake-off's walk clips (order 2.8): six seconds of the horse walking,
// ridden by the game's own stick in the running game (the hand, the default
// look), seen side-on (landscape) or by the riding camera turned to three
// quarters ahead of him (portrait). Every candidate is shot the same: same
// body, same ground, same hour, same lens.
//
//   node tools/horse/motion/clip.mjs --dist <built game> --view side|three
//        --out <file.mp4> [--port 26500] [--session nalati-horse-1] [--secs 6]
//        [--lens-dist 8] [--eye 1.1] [--at 0.9] [--fov 28] [--bearing 0]
//        [--every 2] [--gait walk|trot|canter|gallop] [--turn]
//
// --gait: the stick's tilt that asks for the gait (a gallop: the stick's edge
// pressed once, and held at the rim); --turn: at the canter, he sets off
// straight, is turned hard to the right, and is then let stop (the stick
// let go).
//
// --bearing turns the side lens toward his nose (degrees: 45 is a three-
// quarter view of the legs); --at is the height it looks at; --every is the
// frames of the clock between pictures (2: real time at 30 fps; 1: half speed).
//
// The game is not built here: build it into a folder of your own first
// (pnpm exec vite build --outDir <dir>). The page is opened under the media
// kit's ?media mode (seeded random, fixed 60 Hz clock). Each
// picture is a screenshot of the frozen page, two frames of the clock apart.
//
// Writes <out> (H.264, 30 fps, muted) and <out>.json: the stride's phase and
// the feet down at each picture (the board picks its pictures by phase).
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeSession } from '../../media/cdp.mjs';
import { openPage } from '../../fixtures/fixture.mjs';
import { serveDist } from '../../replay/replay.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const say = (s) => console.log('gait-clip: ' + s);
const ffmpeg = (a) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { stdio: ['ignore', 'ignore', 'inherit'] });

const DIST = opt('dist'), VIEW = opt('view', 'side'), OUT = opt('out');
if (!DIST || !OUT || !['side', 'three'].includes(VIEW)) throw new Error('--dist <dir> --view side|three --out <file.mp4>');
const session = opt('session', 'nalati-horse-1');
const FPS = 30, SECS = Number(opt('secs', 6)), EVERY = Number(opt('every', 2));
const [W, Hh] = VIEW === 'side' ? [874, 402] : [402, 874];
/** the shot: a dirt track east from (160, 0), where no tall grass stands between the lens and his hooves, at a walk (the stick at 0.22 is 1.9 m/s), 10:30 */
const num = (n, d) => Number(opt(n, d));
const GAIT = opt('gait', 'walk'), TURN = args.includes('--turn');
const GAITS = { walk: 1.9, trot: 4.4, canter: 8.6, gallop: 14.8 };
const GN = Object.keys(GAITS).indexOf(GAIT) + 1;
if (!GN) throw new Error('--gait walk|trot|canter|gallop');
// the tilt is the pace to a canter (8.6 m/s at the stick's edge, src/actors/player.ts); the gallop is the rim, held
const tilt = GAIT === 'gallop' ? 1 : GAIT === 'walk' ? 0.22 : GAITS[GAIT] / GAITS.canter;
const opts = {
  x: num('x', 160), z: num('z', 0), yaw: num('yaw', Math.PI / 2), tilt, rim: GAIT === 'gallop', hour: 10.5, lead: num('lead', 240),
  // --turn: straight to the first picture and a second on, a hard right for two seconds, then the stick let go
  plan: TURN ? [{ until: num('lead', 240) + 60, moveX: 0, moveY: tilt }, { until: num('lead', 240) + 180, moveX: 0.8, moveY: tilt * 0.6 }, { until: 1e9, moveX: 0, moveY: 0 }] : null,
  // side: 8 m off his right side, the lens at 1.1 m, 28 degrees tall
  dist: num('lens-dist', 8), eye: num('eye', 1.1), fov: num('fov', 28), at: num('at', 0.9), bearing: (num('bearing', 0) * Math.PI) / 180,
  // three: the look turned 135 degrees to the left of his heading: the lens ahead of him on his right
  aim: (3 * Math.PI) / 4,
};

const server = await serveDist(resolve(DIST), Number(opt('port', 26500)));
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { await closeSession(session); server.stop(); process.exit(130); });
let code = 1;
try {
  const out = resolve(OUT);
  const frames = out + '.frames';
  mkdirSync(dirname(out), { recursive: true });
  rmSync(frames, { recursive: true, force: true });
  mkdirSync(frames, { recursive: true });
  const page = await openPage(server.url, session, 'fresh');
  try {
    if (VIEW === 'side') await page.P.viewport(W, Hh, 2);
    await page.P.eval(readFileSync(join(ROOT, 'tools/media/adapter.js'), 'utf8') + '\n;0');
    await page.P.eval(readFileSync(join(ROOT, 'tools/gate/lens/assert.js'), 'utf8') + '\n;0');
    await page.P.eval(readFileSync(join(ROOT, 'tools/camera/page.js'), 'utf8') + '\n;0');
    await page.P.eval(readFileSync(join(HERE, 'page.js'), 'utf8') + '\n;0');
    const track = [];
    let w = await page.ev(`WALKCLIP.start(${JSON.stringify(VIEW)}, ${JSON.stringify(opts)})`, 180000);
    const n = Math.round(SECS * FPS);
    for (let i = 0; i < n; i++) {
      writeFileSync(join(frames, String(i).padStart(5, '0') + '.jpg'), await page.P.shot(W, Hh, 1, 92));
      track.push(w);
      w = await page.ev(`WALKCLIP.step(${EVERY})`, 60000);
    }
    ffmpeg(['-framerate', String(FPS), '-i', join(frames, '%05d.jpg'), '-vf', `scale=${W}:${Hh},format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-g', String(FPS), '-an', '-movflags', '+faststart', out]);
    // straight clips: he is at the gait and its pace the whole clip; the turn: he canters, turns, and comes to a stand
    const walking = TURN
      ? track[0].gait === GN && track[n - 1].speed < 0.2
      : track.every((t) => t.gait === GN) && track.every((t) => Math.abs(t.speed - GAITS[GAIT]) < 0.05 * GAITS[GAIT]);
    writeFileSync(out + '.json', JSON.stringify({
      made: 'node tools/horse/motion/clip.mjs', gait: GAIT, turn: TURN, view: VIEW, fps: FPS, every: EVERY, size: [W, Hh], secs: SECS, opts, walking,
      pageErrors: page.errors.slice(0, 5), track: track.map((t) => ({ phase: +t.phase.toFixed(4), gait: t.gait, down: t.down.join(''), x: +t.x.toFixed(3), z: +t.z.toFixed(3), speed: +t.speed.toFixed(3), yaw: +t.yaw.toFixed(3) })),
    }) + '\n');
    rmSync(frames, { recursive: true, force: true });
    say(`${walking && !page.errors.length ? 'ok' : 'FAIL'} ${out}: ${GAIT}${TURN ? ' turning and stopping' : ''}, ${VIEW}, ${SECS} s, strides ${track[0].phase.toFixed(2)} to ${track[n - 1].phase.toFixed(2)}, speed ${track[n - 1].speed.toFixed(2)} m/s` + (page.errors.length ? '; page error: ' + page.errors[0] : ''));
    code = walking && !page.errors.length ? 0 : 1;
  } finally {
    await page.close();
  }
} catch (e) {
  say('FAIL ' + (e?.stack || e));
} finally {
  await closeSession(session).catch(() => {});
  server.stop();
}
process.exit(code);
