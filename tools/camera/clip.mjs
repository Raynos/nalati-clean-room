#!/usr/bin/env node
// A clip of the riding camera in the running game (order 2.6): about twelve
// seconds on a phone held upright, the Brass screen (?layout=2), of one ride
// through a walk, a canter, the gallop, a turn and a burst.
//
//   node tools/camera/clip.mjs [--no-build] [--out docs/look/ride]
//        [--x 100 --z 0 --yaw 1.5708] [--lean -0.5] [--port 26434]
//        [--session nalati-media-47] [--dry]
//
// The game is built from this checkout into dist/ and served, and opened
// under the media kit's ?media mode (seeded random, fixed 60 Hz clock). The
// rider has his own horse; the ride is ridden by the game's own stick and
// its burst button (tools/camera/page.js, RIDECAM.clip), and the camera is
// the game's own. The clock is stepped two frames a picture, each picture a
// screenshot of the frozen page.
//
// Writes <out>/camera.mp4 (H.264, 30 fps, muted, 402 by 874), <out>/camera.jpg
// (a sheet of eight of its frames) and <out>/camera.json (what was seen
// when). --dry rides it and writes only a sheet into the system's temp place.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeSession } from '../media/cdp.mjs';
import { openPage } from '../fixtures/fixture.mjs';
import { serveDist } from '../replay/replay.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes('--' + n);
const say = (s) => console.log('ride-clip: ' + s);
const ffmpeg = (a) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { stdio: ['ignore', 'ignore', 'inherit'] });
const W = 402, Hh = 874, FPS = 30;
const session = opt('session', 'nalati-media-47');
/** frames of the 60 Hz clock: two seconds at a walk, 2.5 at a canter, three at the gallop, 2.5 in the turn, two of the burst */
const plan = {
  x: Number(opt('x', 100)), z: Number(opt('z', 0)), yaw: Number(opt('yaw', Math.PI / 2)), lead: 200,
  walk: 120, canter: 150, gallop: 180, turn: 150, burst: 120, lean: Number(opt('lean', -0.5)),
  // out of the turn the thumb keeps this share of its lean, which is where the frame it is read in has got to: he straightens
  after: 0.7,
};
const total = plan.walk + plan.canter + plan.gallop + plan.turn + plan.burst;
const parts = [['a walk', 0], ['a canter', plan.walk], ['the gallop', plan.walk + plan.canter], ['a turn', plan.walk + plan.canter + plan.gallop], ['a burst', total - plan.burst]];

if (!flag('no-build')) {
  say('building this checkout into dist/ ...');
  execFileSync(join(ROOT, 'node_modules/.bin/vite'), ['build', '--logLevel', 'warn'], { cwd: ROOT, stdio: 'inherit' });
}
const rev = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
const server = await serveDist(join(ROOT, 'dist'), Number(opt('port', 26434)));
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { await closeSession(session); server.stop(); process.exit(130); });

let code = 1;
try {
  const out = flag('dry') ? mkdtempSync(join(tmpdir(), 'ride-clip-')) : resolve(opt('out', join(ROOT, 'docs/look/ride')));
  const frames = join(out, '.camera-frames');
  mkdirSync(out, { recursive: true });
  rmSync(frames, { recursive: true, force: true });
  mkdirSync(frames, { recursive: true });
  const page = await openPage(server.url, session, 'fresh&layout=2');
  try {
    await page.P.eval(readFileSync(join(ROOT, 'tools/gate/lens/assert.js'), 'utf8') + '\n;0');
    await page.P.eval(readFileSync(join(HERE, 'page.js'), 'utf8') + '\n;0');
    const first = await page.P.eval('RIDECAM.setup()');
    const name = (i) => join(frames, String(i).padStart(5, '0') + '.jpg');
    const track = [];
    let w = await page.ev(`RIDECAM.clip.start(${JSON.stringify(plan)})`, 120000);
    const n = total / 2;
    for (let i = 0; i < n; i++) {
      writeFileSync(name(i), await page.P.shot(W, Hh, 1, 90));
      track.push(w);
      w = await page.ev('RIDECAM.clip.step(2)', 60000);
    }
    const at = (k) => track[Math.min(n - 1, Math.round(k / 2))];
    const f1 = (v) => v.toFixed(1);
    const seen = {
      walk: at(plan.walk - 10).speed, canter: at(plan.walk + plan.canter - 10).speed, gallop: at(plan.walk + plan.canter + plan.gallop - 10).speed,
      turn: Math.max(...track.map((t) => Math.abs(t.turn))), out: Math.min(...track.filter((t) => t.k >= total - plan.burst - plan.turn + 90 && t.k < total - plan.burst).map((t) => t.out)),
      burst: Math.max(...track.map((t) => t.speed)), wind: [track[0].wind, Math.min(...track.map((t) => t.wind))],
      mid: [Math.min(...track.map((t) => t.midY)), Math.max(...track.map((t) => t.midY))], inside: track.filter((t) => t.inside.length).length,
      slowed: track.filter((t, i) => i > 0 && t.speed < track[i - 1].speed - 0.05).length,
    };
    const ok = first.horse && Math.abs(seen.walk - 1.9) < 0.1 && Math.abs(seen.canter - 8.6) < 0.1 && Math.abs(seen.gallop - 14.8) < 0.1 && seen.turn > 0.3 && seen.out > 0.5 && seen.burst > 17
      && seen.wind[1] < seen.wind[0] - 30 && seen.mid[0] > 2 / 3 && seen.inside === 0 && !page.errors.length && track.every((t) => String(t.layout) === '2');
    const text = `a walk (${f1(seen.walk)} m/s), a canter (${f1(seen.canter)}), the gallop (${f1(seen.gallop)}), a turn (${seen.turn.toFixed(2)} rad/s, the lens ${f1(seen.out)} m or more to the outside), a burst (${f1(seen.burst)} m/s, his wind ${f1(seen.wind[0])} to ${f1(seen.wind[1])}); `
      + `his middle ${seen.mid[0].toFixed(2)} to ${seen.mid[1].toFixed(2)} down the picture on every frame; the lens inside nothing; he slowed on ${seen.slowed} pictures; from (${f1(track[0].x)}, ${f1(track[0].z)}) to (${f1(track[n - 1].x)}, ${f1(track[n - 1].z)})`
      + (page.errors.length ? '; page error: ' + page.errors[0] : '');
    // a sheet: eight frames, one or two of each part
    const picks = [60, 200, 330, 420, 520, 590, 640, 672].map((k) => Math.min(n - 1, Math.round(k / 2)));
    const sheet = join(out, 'camera.jpg');
    ffmpeg([...picks.flatMap((p) => ['-i', name(p)]), '-filter_complex', picks.map((_, i) => `[${i}:v]`).join('') + 'hstack=inputs=' + picks.length, '-q:v', '3', sheet]);
    if (flag('dry')) {
      say(`${ok ? 'pass' : 'FAIL'} (dry) ${text}; sheet ${sheet}`);
    } else {
      const file = join(out, 'camera.mp4');
      ffmpeg(['-framerate', String(FPS), '-i', join(frames, '%05d.jpg'), '-vf', `scale=${W}:${Hh},format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-g', String(FPS), '-an', '-movflags', '+faststart', file]);
      writeFileSync(join(out, 'camera.json'), JSON.stringify({
        made: 'node tools/camera/clip.mjs', build: rev, query: '?media&layout=2', fps: FPS, size: [W, Hh], secs: +(n / FPS).toFixed(2), plan,
        parts: parts.map(([label, k]) => ({ label, fromS: +(k / 60).toFixed(2) })), sheet: picks.map((p) => +(p / FPS).toFixed(2)), seen, track: track.filter((_, i) => i % 6 === 0), pageErrors: page.errors.slice(0, 5),
      }, null, 1) + '\n');
      rmSync(frames, { recursive: true, force: true });
      say(`${ok ? 'PASS' : 'FAIL'} ${relative(ROOT, file)}: ${(n / FPS).toFixed(1)} s, ${parts.map((p) => p[0]).join(', ')}: ${text}; build ${rev}`);
    }
    code = ok ? 0 : 1;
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
