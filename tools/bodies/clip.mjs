#!/usr/bin/env node
// The clip of order 2.9: ten seconds of the running game, portrait 402 by 874,
// in which the mare's ears turn to the wolf and the wolf shows himself.
//
//   node tools/bodies/clip.mjs [--session nalati-media-61] [--out docs/look/bodies]
//       [--secs 10] [--fps 30] [--keep] [--no-build]
//       [--cam-turn 0.45] [--cam-pitch -0.06] [--zoom 0.55] [--heed-at 11.4] [--show-at 7.6] [--hud]
//
// The game is built from this checkout and opened under the media kit's ?media
// mode (fresh save, seeded Math.random, fixed 60 Hz clock), set up as the feel
// machines set it up (tools/feel: the horse unlocked, a clear sky at 10:30).
// tools/bodies/clip-page.js then stages the wolf in tall grass it finds, puts
// the rider on the mare twenty metres off and walks her toward him by the
// game's own input; the camera is the game's own, held behind her and to her
// off side at the nearest the player's own zoom allows, the HUD hidden so
// both can be seen (--hud leaves it on). The clock
// is stepped two frames a video frame and each is a screenshot of the frozen
// page. Nothing else is scripted: the mare heeds the wolf and he shows himself
// by the cast's own minds (src/play/corner-cast.ts).
//
// Writes <out>/wolf-and-mare.mp4 (H.264, 30 fps, muted), <out>/wolf-and-mare.jpg
// (a sheet of frames across the clip) and <out>/wolf-and-mare.json (what was
// seen when, in numbers). Exits 0 when, inside the clip, her ears turned to
// him before he showed, and he showed. The session and the server are closed.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { ROOT, openGame, serveDist } from '../feel/lib.mjs';
import { ffmpeg, serveBuild } from '../turntable/lib.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes('--' + n);
const say = (s) => console.log('clip: ' + s);
const session = opt('session', 'nalati-media-61');
const out = resolve(opt('out', join(ROOT, 'docs/look/bodies')));
const secs = Number(opt('secs', 10)), fps = Number(opt('fps', 30));
const W = 402, Hh = 874;
const begin = {
  camTurn: Number(opt('cam-turn', 0.45)), camPitch: Number(opt('cam-pitch', -0.06)), zoom: Number(opt('zoom', 0.55)), stickSign: Number(opt('stick-sign', 1)),
  heedAt: Number(opt('heed-at', 11.4)), showAt: Number(opt('show-at', 7.6)), hud: flag('hud'),
};

mkdirSync(out, { recursive: true });
const server = flag('no-build') ? await serveDist(join(ROOT, 'dist')) : await serveBuild('head', say);
let G = null, code = 1;
const frames = join(out, '.wolf-and-mare-frames');
try {
  G = await openGame(server.url, { view: 'p', session, pages: ['tools/feel/page.js', 'tools/bodies/clip-page.js'] });
  const start = await G.eval('CORNERCLIP.begin(' + JSON.stringify(begin) + ')', 180000);
  say('the wolf lies at ' + start.spot.wolf.x + ', ' + start.spot.wolf.z + ' (tall grass ' + start.spot.tall + '); the mare starts at ' + start.spot.start.x.toFixed(1) + ', ' + start.spot.start.z.toFixed(1)
    + '; the run-up rises ' + start.spot.rise + ' m; mounted ' + start.mounted + ", the horse's body " + start.body);
  rmSync(frames, { recursive: true, force: true });
  mkdirSync(frames, { recursive: true });
  const n = Math.round(secs * fps), per = 60 / fps;
  const name = (i) => join(frames, String(i).padStart(4, '0') + '.jpg');
  const track = [];
  for (let i = 0; i < n; i++) {
    writeFileSync(name(i), await G.P.shot(W, Hh, 1, 92));
    if (i % 5 === 0) track.push(await G.P.eval('CORNERCLIP.where()'));
    await G.eval('CORNERCLIP.step(' + per + ')', 60000);
  }
  track.push(await G.P.eval('CORNERCLIP.where()'));
  const file = join(out, 'wolf-and-mare.mp4');
  ffmpeg(['-framerate', String(fps), '-i', join(frames, '%04d.jpg'), '-vf', 'scale=' + W + ':' + Hh + ',format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-g', String(fps), '-an', '-movflags', '+faststart', file]);
  // a sheet: ten frames across the clip
  const picks = Array.from({ length: 10 }, (_, i) => Math.min(n - 1, Math.round(((i + 0.5) / 10) * n)));
  ffmpeg([...picks.flatMap((p) => ['-i', name(p)]), '-filter_complex', picks.map((_, i) => '[' + i + ':v]').join('') + 'hstack=inputs=' + picks.length, '-q:v', '3', join(out, 'wolf-and-mare.jpg')]);
  const heed = track.find((t) => t.heed > 0.3 && t.prick > 0.5), show = track.find((t) => t.wolf === 'show'), up = track.find((t) => t.wolf !== 'lie' && t.lie < 0.15), run = track.find((t) => t.wolf === 'run');
  const at = (t) => (t ? (t.k / 60).toFixed(2) + ' s' : 'never');
  const ok = !!heed && !!show && !!up && heed.k < show.k;
  writeFileSync(join(out, 'wolf-and-mare.json'), JSON.stringify({ made: 'node tools/bodies/clip.mjs', build: server.rev, secs, fps, size: [W, Hh], begin, start, earsTurned: heed?.k ?? null, wolfShowed: show?.k ?? null, wolfUp: up?.k ?? null, wolfRan: run?.k ?? null, track, pageErrors: G.errors.slice(0, 3) }, null, 1) + '\n');
  say((ok ? 'pass' : 'FAIL') + ': her ears turned to him at ' + at(heed) + ', he showed at ' + at(show) + ', he was on his feet at ' + at(up) + ', he ran at ' + at(run) + '; ' + relative(ROOT, file) + ', ' + n + ' frames');
  if (G.errors.length) say('page error: ' + G.errors[0]);
  code = ok ? 0 : 1;
} catch (e) {
  say('FAIL ' + (e?.stack || e));
} finally {
  if (!flag('keep')) rmSync(frames, { recursive: true, force: true });
  await G?.close();
  server.stop();
}
process.exit(code);
